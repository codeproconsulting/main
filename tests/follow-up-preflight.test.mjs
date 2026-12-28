import { test, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { exampleRecords } from './helpers/workspace-records.mjs';
import { previewAppwrite } from './helpers/preview-appwrite.mjs';
import { followUpPreflight, preflightOptions } from '../scripts/follow-up-preflight.mjs';
const now = Date.parse('2031-06-15T18:59:00Z');
const { stores, authUsers } = exampleRecords(now);
const server = previewAppwrite({ stores, authUsers, projection: true });
let endpoint;
before(async () => {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  endpoint = 'http://127.0.0.1:' + server.address().port + '/v1';
});
beforeEach(() => Object.assign(stores, exampleRecords(now).stores));
after(() => {
  server.closeAllConnections();
  server.close();
});
const read = async (name, queries) => {
  assert.ok(name === 'tasks' || name === 'leads');
  const selected = queries.map((q) => JSON.parse(q)).find((q) => q.method === 'select');
  assert.ok(selected);
  assert.ok(
    !selected.values.some((field) =>
      ['name', 'email', 'phone', 'details', 'title', 'outcome', '*'].includes(field),
    ),
  );
  const url = new URL(endpoint + '/databases/preview/collections/' + name + '/documents');
  for (const q of queries) url.searchParams.append('queries[]', q);
  const r = await fetch(url);
  assert.equal(r.status, 200);
  return r.json();
};
test('office day preflight accepts legacy seconds and canonical timestamps without emitting identifiers', async () => {
  stores.leads.get('enquiry-A').nextFollowUp = '2031-06-15T19:00:00Z';
  stores.leads.get('enquiry-B').nextFollowUp = '2031-06-15T18:59:00.000Z';
  const report = await followUpPreflight(read, 100, now, true);
  assert.equal(report.ready, true);
  assert.equal(report.probes, 26);
  assert.equal(report.reminders.seconds, 1);
  assert.equal(report.reminders.canonical, 1);
  assert.equal(report.reminders.undated, 1);
  assert.equal(report.tasks.canonical, 2);
  assert.doesNotMatch(JSON.stringify(report), /enquiry-|sample-|2031|task-|phone|email/);
});
test('truncation, unsupported formats and dated invalid records block readiness', async () => {
  stores.leads.get('enquiry-B').nextFollowUp = '2031-02-30T19:00:00Z';
  Object.assign(stores.leads.get('enquiry-A'), {
    version: 0,
    nextFollowUp: '2031-06-15T19:00:00Z',
    owner: null,
    duplicateOf: 'duplicate',
  });
  stores.tasks.get('task-A').dueAt = '2031-06-15T19:00:00Z';
  const short = await followUpPreflight(read, 1, now);
  assert.equal(short.ready, false);
  assert.equal(short.tasks.truncated, true);
  assert.equal(short.reminders.truncated, true);
  const report = await followUpPreflight(read, 100, now);
  assert.equal(report.ready, false);
  for (const key of ['other', 'duplicates', 'invalidVersion', 'missingOwner'])
    assert.equal(report.reminders[key], 1);
  assert.equal(report.tasks.other, 1);
});
test('scan checks page coverage, malformed totals and option bounds', async () => {
  assert.equal(preflightOptions([]), 10000);
  assert.equal(preflightOptions(['--limit=100000']), 100000);
  for (const args of [['--write'], ['--limit=0'], ['--limit=100001'], ['--limit=20', '--limit=20']])
    assert.throws(() => preflightOptions(args));
  const row = stores.leads.get('enquiry-A');
  for (let i = 0; i < 145; i++) stores.leads.set('test' + i, { ...row, $id: 'test' + i });
  const full = await followUpPreflight(read, 148, now);
  assert.equal(full.reminders.scanned, 148);
  assert.equal(full.ready, true);
  await assert.rejects(
    followUpPreflight(async () => ({ documents: [], total: -1 })),
    /Unexpected/,
  );
  await assert.rejects(
    followUpPreflight(async (name, queries) => {
      const page = await read(name, queries);
      if (name === 'leads' && page.documents.length > 2) page.documents[1] = page.documents[0];
      return page;
    }),
    /Unexpected/,
  );
});
test('operator command reads only, returns 2 for a short scan, and hides errors and target identifiers', async () => {
  const run = async (args, db = 'preview') =>
    promisify(execFile)(process.execPath, ['scripts/follow-up-preflight.mjs', ...args], {
      env: {
        PATH: process.env.PATH,
        APPWRITE_ENDPOINT: endpoint,
        APPWRITE_PROJECT_ID: 'local',
        APPWRITE_API_KEY: 'synthetic',
        APPWRITE_DATABASE_ID: db,
        NODE_NO_WARNINGS: '1',
      },
    });
  let writes = 0;
  const capture = (req) => {
    if (req.method !== 'GET') writes++;
  };
  server.on('request', capture);
  try {
    const result = await run([]);
    assert.equal(JSON.parse(result.stdout).ready, true);
    assert.equal(result.stderr, '');
    await assert.rejects(run(['--limit=1']), (e) => e.code === 2 && JSON.parse(e.stdout).ready === false);
    await assert.rejects(
      run([], 'unknown-test-target'),
      (e) => e.code === 1 && !/unknown-test-target|http|sample-|enquiry-/.test(e.stderr) && !e.stdout,
    );
    assert.equal(writes, 0);
  } finally {
    server.removeListener('request', capture);
  }
});
