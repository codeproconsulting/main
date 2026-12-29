import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import Module from 'node:module';
import * as navigation from '../app/admin/consultation-navigation.ts';

const id = 'd21265d0-363f-4a4c-b777-000000000001';
const leadId = 'test';
const staff = { $id: 'test-staff', role: 'counselor' };
const record = { id: 'a'.repeat(36), destination: 'Italy', heldOn: '2026-01-01', counselorName: 'Synthetic staff' };

function build() {
  const log = [];
  const m = new Module('consultation-form');
  m.filename = '/synthetic/form.js';
  m.paths = Module._nodeModulePaths(process.cwd());
  const original = m.require.bind(m);
  const service = {
    consultationPage: () => 1,
    consultationPageSize: 25,
    leadConsultations: async () => ({
      lead: { id: leadId, name: 'Synthetic', country: 'Italy' },
      history: {
        total: 1,
        documents: [
          {
            ...record,
            $id: record.id,
            recordedBy: 'internal',
            leadId,
            counselor: 'synthetic',
            destinationKey: 'italy',
          },
        ],
      },
      people: [{ id: staff.$id, name: 'Test staff' }],
      manager: false,
      teamScoped: false,
    }),
    recordConsultation: async (actor, key, form) => log.push(['record', actor.$id, key, form.get('submissionId')]),
    checkConsultation: async (actor, key, value) => {
      log.push(['check', actor.$id, key, value]);
      return { status: 'recorded', record };
    },
  };
  m.require = (name) =>
    name === './consultation-navigation' ? navigation : name === './auth.server'
      ? {
          requireStaff: async () => staff,
          sameOrigin: (request) => {
            if (request.headers.get('Origin') !== new URL(request.url).origin)
              throw new Response(null, { status: 403 });
          },
        }
      : name === './ui'
        ? {}
        : name === './consultations.server'
          ? service
          : original(name);
  m._compile(
    ts.transpileModule(fs.readFileSync(new URL('../app/admin/consultations.tsx', import.meta.url), 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
    }).outputText,
    m.filename,
  );
  const url = 'https://crm.example.invalid/admin/leads/test/consultations';
  const run = (intent, Origin = new URL(url).origin) =>
    m.exports.action({
      params: { id: leadId },
      request: new Request(url, {
        method: 'POST',
        headers: { Origin },
        body: new URLSearchParams({ intent, submissionId: id }),
      }),
    });
  return { run, log, service, load: () => m.exports.loader({ request: new Request(url), params: { id: leadId } }) };
}
test('web consultation checks never perform a write, and confirmation is private and scoped', async () => {
  const { run, log, load } = build();
  const page = await load();
  assert.match(page.attemptKey, /^consultation\.[a-f0-9]{64}$/);
  assert.deepEqual(Object.keys(page.history.documents[0]).sort(), ['$id', 'counselorName', 'destination', 'heldOn']);
  await assert.rejects(
    () => run('record', 'https://different.example.invalid'),
    (e) => e.status === 403,
  );
  assert.equal((await run('unknown')).init.status, 400);
  assert.equal(log.length, 0);
  const status = await run('check');
  assert.deepEqual(status.data, { submissionId: id, record });
  assert.match(status.init.headers['Cache-Control'], /no-store/);
  assert.deepEqual(log, [['check', staff.$id, leadId, id]]);
  const saved = await run('record');
  assert.deepEqual(saved.data, status.data);
  assert.deepEqual(log.slice(1), [
    ['record', staff.$id, leadId, id],
    ['check', staff.$id, leadId, id],
  ]);
});
test('web lost responses and revoked reads do not authorize a fresh attempt', async () => {
  const { run, service } = build();
  service.recordConsultation = async () => {
    throw new Error('synthetic timeout');
  };
  const failed = await run('record');
  assert.equal(failed.init.status, 503);
  assert.equal(failed.data.invalid, undefined);
  service.checkConsultation = async () => ({ status: 'unconfirmed' });
  assert.equal((await run('check')).data.unconfirmed, true);
  service.checkConsultation = async () => {
    throw new Response(null, { status: 403 });
  };
  await assert.rejects(
    () => run('check'),
    (e) => e.status === 403,
  );
});

test('the same browser tab can recover a lost reply without persisting or resending contact details', async () => {
  const React = (await import('react')).default;
  const { default: Renderer, act } = await import('react-test-renderer');
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const originalStorage = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');
  const storage = new Map();
  Object.defineProperty(globalThis, 'sessionStorage', {
    configurable: true,
    value: {
      getItem: (key) => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value),
      removeItem: (key) => storage.delete(key),
    },
  });
  const supplied = {
    lead: { id: leadId, name: 'Example lead', country: 'Italy' },
    history: { total: 0, documents: [] },
    people: [{ id: staff.$id, name: 'Test counsellor' }],
    manager: false,
    teamScoped: false,
    counselor: staff.$id,
    today: '2026-01-01',
    attemptKey: 'test-key',
    submissionId: id,
    pageSize: 25,
    page: 1,
  };
  const sent = [];
  let state = 'idle',
    response,
    screen;
  const router = {
    Link: 'a',
    useLoaderData: () => supplied,
    useFetcher: () => ({
      state,
      data: response,
      submit: (body) => {
        sent.push(body);
        state = 'submitting';
      },
    }),
  };
  const m = new Module('web-consultation-renderer');
  m.filename = '/synthetic/view.js';
  m.paths = Module._nodeModulePaths(process.cwd());
  const original = m.require.bind(m);
  m.require = (name) =>
    name === './consultation-navigation' ? navigation : name === 'react-router'
      ? router
      : name === './ui'
        ? { Back: 'div', PageHeading: 'div', Empty: 'span', ActionError: 'span' }
        : name.startsWith('./')
          ? {}
          : original(name);
  m._compile(
    ts.transpileModule(fs.readFileSync(new URL('../app/admin/consultations.tsx', import.meta.url), 'utf8'), {
      fileName: 'consultations.tsx',
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
    }).outputText,
    m.filename,
  );
  const create = () => React.createElement(m.exports.default);
  const button = (name) => screen.root.findAllByType('button').find((x) => x.props.children === name);
  try {
    await act(async () => {
      screen = Renderer.create(create());
    });
    await act(async () => screen.root.findByType('form').props.onSubmit({ preventDefault() {} }));
    assert.equal(sent.length, 0);
    await act(async () => {
      button('Record consultation').props.onClick();
      button('Record consultation').props.onClick();
      await new Promise((resolve) => setTimeout(resolve, 10));
    });
    assert.equal(sent.length, 1);
    assert.equal(sent[0].submissionId, id);
    assert.doesNotMatch(storage.get('test-key'), /Italy|Test counsellor|2026-01-01|Example lead/);
    await act(async () => screen.unmount());
    state = 'idle';
    supplied.submissionId = 'd21265d0-363f-4a4c-b777-000000000002';
    await act(async () => {
      screen = Renderer.create(create());
    });
    assert.equal(button('Record consultation'), undefined);
    await act(async () => button('Check save status').props.onClick());
    assert.deepEqual(sent[1], { intent: 'check', submissionId: id });
    response = { submissionId: id, record };
    state = 'idle';
    await act(async () => screen.update(create()));
    assert.equal(storage.size, 0);
    assert.ok(button('Log a different consultation'));
  } finally {
    if (screen) await act(async () => screen.unmount());
    if (originalStorage) Object.defineProperty(globalThis, 'sessionStorage', originalStorage);
    else delete globalThis.sessionStorage;
  }
});
