import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { once } from 'node:events';
import ts from 'typescript';
import { exampleRecords } from './helpers/workspace-records.mjs';
import { previewAppwrite } from './helpers/preview-appwrite.mjs';
import { connectionPage, previewConnection, rolePicker } from './helpers/paired-preview.mjs';

async function functions(name) {
  const source = await readFile(new URL('../app/admin/' + name + '.ts', import.meta.url), 'utf8');
  const output = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const exports = {};
  Function('exports', output.outputText)(exports);
  return exports;
}

test('the office calendar changes finance periods together at the Karachi boundary', async () => {
  const { officeToday } = await functions('office-date');
  for (const [instant, expected] of [
    ['2026-12-31T18:59:59.999Z', '2026-12-31'],
    ['2026-12-31T19:00:00Z', '2027-01-01'],
    ['2028-02-28T11:00:00-08:00', '2028-02-29'],
    ['2028-02-29T19:00:00Z', '2028-03-01'],
  ]) {
    const d = new Date(instant);
    assert.equal(officeToday(d), expected);
    const { stores } = exampleRecords(d.getTime());
    assert.ok(stores.expense_budgets.has(expected.slice(0, 7)));
    assert.ok([...stores.expenses.values()].every((row) => row.spentOn === expected));
  }
  assert.equal(officeToday(new Date('invalid')), '');
});

test('a review or archive never displays a draft label or a historic timestamp as a live publication', async () => {
  const { publicationLabel } = await functions('publication');
  const date = '2030-02-03T18:00:00Z',
    render = () => 'local time';
  assert.equal(publicationLabel('review', '', render), 'Awaiting approval');
  assert.equal(publicationLabel('archived', date, render), 'Archived');
  assert.equal(publicationLabel('draft', date, render), 'Private draft');
  assert.equal(publicationLabel('published', date, render), 'Published local time');
  assert.equal(publicationLabel('scheduled', date, render), 'Scheduled for local time');
  assert.equal(publicationLabel('scheduled', '', render), 'Check publication date');
});

test('local role selector takes no passwords and creates fresh fictional state for every run', () => {
  const html = rolePicker();
  assert.doesNotMatch(html, /type=.password|https?:\/\//i);
  assert.equal((html.match(/name="role"/g) || []).length, 6);
  assert.match(html, /value="admin"/);
  assert.match(html, /href="\/__preview\/connection"/);
  const a = exampleRecords(),
    b = exampleRecords();
  a.stores.expenses.clear();
  assert.equal(b.stores.expenses.size, 2);
  assert.equal(b.stores.posts.get('germany').status, 'draft');
  assert.equal(b.stores.staff.get('sample-manager').managerScope, 'team');
  assert.equal(b.stores.staff.get('sample-admin').role, 'admin');
});

test('Android rehearsals are temporary, local to one launcher and leave browser access alone', () => {
  let now = 0;
  const control = previewConnection(() => now);
  const workspace = '/admin/mobile/v1/workspace';
  const identity = '/admin/mobile/v1/identity';
  assert.equal(control.mode(), 'online');
  assert.match(connectionPage(control.mode()), /aria-pressed="true"/);
  assert.doesNotMatch(connectionPage(control.mode()), /type=.password|https?:\/\//i);
  for (const unknown of ['constructor', '__proto__', '', null, undefined, 'real'])
    assert.equal(control.select(unknown), false);
  assert.equal(control.select('offline'), true);
  assert.equal(control.plan(workspace, 'GET').error, 503);
  assert.equal(control.plan('/__preview/mobile', 'POST').error, 503);
  assert.equal(control.plan('/admin/finance', 'POST'), undefined);
  assert.equal(control.plan('/__preview/open', 'POST'), undefined);
  assert.equal(previewConnection().mode(), 'online');
  now = 600_000;
  assert.equal(control.mode(), 'online');
  assert.equal(control.plan(workspace, 'GET'), undefined);
  control.select('slow');
  assert.equal(control.plan(identity, 'GET').delay, 4000);
  assert.equal(control.plan(workspace, 'GET').delay, 4000);
  assert.equal(control.plan('/admin/mobile/v1/finance', 'POST'), undefined);
  control.select('denied');
  assert.equal(control.plan(identity, 'GET').error, 403);
  assert.equal(control.plan(identity, 'GET'), undefined);
});

test('only a matching successful submission can consume a simulated reply loss', () => {
  const control = previewConnection();
  const finance = '/admin/mobile/v1/finance';
  const body = JSON.stringify({ submissionId: 'example' });
  control.select('expense');
  for (const value of ['{', '{}', 'null', JSON.stringify({ intent: 'budget', submissionId: 'example' })])
    assert.equal(control.plan(finance, 'POST', value), undefined);
  assert.equal(control.plan(finance, 'GET'), undefined);
  assert.equal(control.plan('/admin/mobile/v1/finance-draft-inspect', 'POST', body), undefined);
  const first = control.plan(finance, 'POST', body);
  const second = control.plan(finance, 'POST', body);
  assert.equal(first.loseReply({ ok: false }), false);
  assert.equal(second.loseReply({ ok: true }), true);
  assert.equal(first.loseReply({ ok: true }), false);
  assert.equal(control.mode(), 'online');
  control.select('task');
  const canceled = control.plan('/admin/mobile/v1/offline-follow-up', 'POST', body);
  control.select('online');
  assert.equal(canceled.loseReply({ ok: true }), false);
});

test('legacy preview still handles manual roles, scoped projections, pagination and revocation', async (t) => {
  const records = exampleRecords();
  const server = previewAppwrite({
    ...records,
    userDirectory: true,
    projection: true,
    identify: (body) => (body.role === 'owner' ? 'sample-owner' : null),
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => {
    server.close();
    server.closeAllConnections();
  });
  const request = (path, init) => fetch('http://127.0.0.1:' + server.address().port + '/v1' + path, init);
  const login = (role) =>
    request('/account/sessions/email', { method: 'POST', body: JSON.stringify({ role }) });
  assert.equal((await login('other')).status, 401);
  const response = await login('owner');
  assert.equal(response.status, 201);
  const identity = () => request('/account', { headers });
  const headers = { 'x-appwrite-session': (await response.json()).secret };
  assert.equal((await identity()).status, 200);
  const queries = new URLSearchParams();
  for (const q of [
    { method: 'orderAsc', attribute: '$id' },
    { method: 'cursorAfter', values: ['enquiry-A'] },
    { method: 'limit', values: [1] },
    { method: 'select', values: ['$id'] },
  ]) {
    queries.append('queries[]', JSON.stringify(q));
  }
  const page = await request('/databases/preview/collections/leads/documents?' + queries);
  assert.deepEqual(await page.json(), { total: 3, documents: [{ $id: 'enquiry-B' }] });
  await request('/account/sessions/current', { method: 'DELETE', headers });
  assert.equal((await identity()).status, 401);
});

test('application simulations affect only the chosen mobile operation once', () => {
  const control = previewConnection();
  const path = '/admin/mobile/v1/application';
  const body = JSON.stringify({version:1,stage:'Submitted'});
  assert.equal(control.select('application'),true);
  assert.equal(control.plan(path,'POST',body),undefined);
  assert.equal(control.plan(path,'PATCH','{}'),undefined);
  assert.equal(control.plan('/admin/applications','PATCH',body),undefined);
  const lost = control.plan(path,'PATCH',body);
  assert.equal(lost.loseReply({ok:false}),false);
  assert.equal(lost.loseReply({ok:true}),true);
  assert.equal(lost.loseReply({ok:true}),false);
  assert.equal(control.select('checklist'),true);
  assert.equal(control.plan(path,'GET'),undefined);
  assert.equal(control.plan(path+'-documents','GET').error,403);
  assert.equal(control.plan(path+'-documents','GET'),undefined);
});

test('one failed follow-up refresh leaves the write, other reads and the next retry alone', () => {
  const connection = previewConnection();
  assert.equal(connection.select('taskList'), true);
  const list = '/admin/mobile/v1/follow-ups';
  assert.equal(connection.plan(list,'POST'), undefined);
  assert.equal(connection.plan('/admin/mobile/v1/workspace','GET'), undefined);
  assert.equal(connection.plan('/admin/tasks','GET'), undefined);
  assert.equal(connection.plan(list,'GET').error,503);
  assert.equal(connection.plan(list,'GET'),undefined);
  assert.equal(connection.mode(),'online');
});

test('losing the next inbox read leaves writes, work and the retry alone in both inboxes', () => {
  for (const endpoint of ['reminders','team-case-review-reminders']) {
    const connection = previewConnection();
    assert.equal(connection.select('reminderList'), true);
    const path = '/admin/mobile/v1/' + endpoint;
    assert.equal(connection.plan('/admin/mobile/v1/reminder-read','POST'), undefined);
    assert.equal(connection.plan('/admin/mobile/v1/follow-ups','GET'), undefined);
    assert.equal(connection.plan(path,'GET').error,503);
    assert.equal(connection.plan(path,'GET'),undefined);
    assert.equal(connection.mode(),'online');
  }
});
