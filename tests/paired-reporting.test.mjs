import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { once } from 'node:events';
import ts from 'typescript';
import { exampleRecords } from './helpers/workspace-records.mjs';
import { previewAppwrite } from './helpers/preview-appwrite.mjs';
import { rolePicker } from './helpers/paired-preview.mjs';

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
  assert.equal((html.match(/name="role"/g) || []).length, 5);
  const a = exampleRecords(),
    b = exampleRecords();
  a.stores.expenses.clear();
  assert.equal(b.stores.expenses.size, 2);
  assert.equal(b.stores.posts.get('germany').status, 'draft');
  assert.equal(b.stores.staff.get('sample-manager').managerScope, 'team');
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
