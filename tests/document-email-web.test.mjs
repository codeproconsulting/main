import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import Module from 'node:module';
import React from 'react';
import Renderer, { act } from 'react-test-renderer';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
function load(name, mocks) {
  const m = new Module('web-document-mail');
  m.filename = '/synthetic/web-document-mail.js';
  m.paths = Module._nodeModulePaths(process.cwd());
  const original = m.require.bind(m);
  m.require = (id) => mocks[id] ?? original(id);
  m._compile(
    ts.transpileModule(fs.readFileSync(new URL('../app/admin/' + name, import.meta.url), 'utf8'), {
      fileName: name,
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
    }).outputText,
    m.filename,
  );
  return m.exports;
}
test('web checklist action requires same origin, staff, bounded JSON and returns no-store responses', async () => {
  const calls = [];
  const { action } = load('document-email.ts', {
    './auth.server': {
      requireStaff: async (request) => {
        if (!request.headers.has('X-Staff')) throw new Response(null, { status: 401 });
        return { $id: 'staff' };
      },
      sameOrigin: (request) => {
        if (request.headers.get('Origin') !== new URL(request.url).origin) throw new Response(null, { status: 403 });
      },
    },
    './document-email.server': {
      documentEmail: async (...args) => {
        calls.push(args);
        return { kind: 'status', category: 'Passport', status: 'none' };
      },
    },
    '~/lib/request-body.server': load('../lib/request-body.server.ts', {}),
  });
  const run = (body = '{}', origin = 'https://test.invalid', type = 'application/json', auth = true) =>
    action({
      params: { id: 'test' },
      request: new Request('https://test.invalid/admin/applications/test/checklist/email', {
        method: 'POST',
        headers: { Origin: origin, 'Content-Type': type, ...(auth ? { 'X-Staff': 'test' } : {}) },
        body,
      }),
    });
  await assert.rejects(run('{}', 'https://other.invalid'), (e) => e.status === 403);
  await assert.rejects(run('{}', undefined, undefined, false), (e) => e.status === 401);
  await assert.rejects(run('{}', undefined, 'text/plain'), (e) => e.status === 415);
  assert.equal((await run('x'.repeat(1600))).init.status, 413);
  assert.equal((await run('{')).init.status, 400);
  assert.equal(calls.length, 0);
  const response = await run('{"intent":"status","category":"Passport"}');
  assert.equal(response.data.result.status, 'none');
  assert.match(response.init.headers['Cache-Control'], /no-store/);
  assert.deepEqual(calls, [[{ $id: 'staff' }, 'test', { intent: 'status', category: 'Passport' }]]);
});
test('web approval is explicit, expires with the displayed preview and does not forward the address or content', async () => {
  const sent = [];
  let hide, view;
  const old = globalThis.document;
  globalThis.document = {
    visibilityState: 'visible',
    addEventListener: (_, fn) => (hide = fn),
    removeEventListener: () => {},
  };
  const fetcher = {
    state: 'idle',
    submit: (body, options) => {
      sent.push({ body, options });
      fetcher.state = 'submitting';
    },
  };
  const { DocumentEmailPanel } = load('document-email-panel.tsx', {
    'react-router': { useFetcher: () => fetcher },
    './display-timezone': { useStaffDate: () => (value) => value },
  });
  const category = 'Passport',
    approval = 'a'.repeat(64),
    expiresAt = Date.now() + 600000;
  const preview = {
    kind: 'preview',
    category,
    caseVersion: 1,
    version: 0,
    expiresAt,
    approval,
    previous: '',
    to: 'test@example.invalid',
    subject: 'Test request',
    text: 'Test content',
    zone: 'Asia/Karachi',
    scheduledAt: new Date().toISOString(),
  };
  const render = () =>
    React.createElement(DocumentEmailPanel, {
      id: 'case',
      caseVersion: 1,
      version: 0,
      disabled: false,
      checklist: [{ category, status: 'Not uploaded' }],
    });
  const result = async (value) => {
    fetcher.data = { result: value };
    fetcher.state = 'idle';
    await act(async () => view.update(render()));
  };
  const button = (label) => view.root.findAllByType('button').find((x) => x.props.children === label);
  const tap = async (label) => act(async () => button(label).props.onClick());
  try {
    await act(async () => {
      view = Renderer.create(render());
    });
    await act(async () => view.root.findByType('select').props.onChange({ target: { value: category } }));
    await tap('Preview email');
    assert.equal(sent.length, 1);
    assert.equal(sent[0].options.encType, 'application/json');
    await result(preview);
    assert.equal(button('Queue customer email').props.disabled, true);
    await act(async () => view.root.findByType('input').props.onChange({ target: { checked: true } }));
    globalThis.document.visibilityState = 'hidden';
    await act(async () => hide());
    assert.equal(button('Queue customer email'), undefined);
    globalThis.document.visibilityState = 'visible';
    await tap('Preview email');
    await result({ ...preview });
    assert.equal(button('Queue customer email').props.disabled, true);
    await act(async () => view.root.findByType('input').props.onChange({ target: { checked: true } }));
    await tap('Queue customer email');
    assert.deepEqual(sent.at(-1).body, {
      category,
      intent: 'queue',
      caseVersion: 1,
      version: 0,
      approval,
      previous: '',
      expiresAt,
      confirm: true,
    });
    await result({
      kind: 'status',
      status: 'queued',
      category,
      canRequest: false,
      canCancel: true,
      requestId: 'c'.repeat(32),
    });
    assert.equal(button('Preview email'), undefined);
    await tap('Cancel queued email');
    assert.equal(sent.length, 3);
    await tap('Confirm cancellation');
    assert.deepEqual(sent.at(-1).body, { intent: 'cancel', category, requestId: 'c'.repeat(32) });
  } finally {
    if (view) await act(async () => view.unmount());
    globalThis.document = old;
  }
});
