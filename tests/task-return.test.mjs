import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const manager = { active: true, role: 'manager', managerScope: 'global' },
  adviser = { active: true, role: 'counselor' };
const team = { ...manager, managerScope: 'team', teamId: 'team-1' };
const flags = ['DUE_FILTER', 'DETAILS', 'CLASSIFICATION_FILTER', 'OWNER_FILTER', 'DELEGATION'].map(
  (k) => 'CRM_TASK_' + k + '_ENABLED',
);
const saved = flags.map((k) => process.env[k]);
const now = Date.parse('2030-01-03T12:00:00.000Z'),
  iso = (delta = 0) => new Date(now + delta).toISOString();
const scope = {
  status: 'Open',
  page: 3,
  classification: { type: 'Document request', priority: 'High' },
  owner: '-',
  due: { filter: 'overdue', asOf: iso(-60000) },
};
let server, taskOrigin, taskReturn;
before(async () => {
  flags.forEach((k) => {
    process.env[k] = 'true';
  });
  server = await createServer({
    root: fileURLToPath(new URL('../', import.meta.url)),
    configFile: false,
    envFile: false,
    logLevel: 'silent',
    appType: 'custom',
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  });
  ({ taskOrigin, taskReturn } = await server.ssrLoadModule('/app/admin/task-return.server.ts'));
});
after(async () => {
  await server?.close();
  flags.forEach((k, i) => {
    if (saved[i] === undefined) delete process.env[k];
    else process.env[k] = saved[i];
  });
});
const back = (search, user = manager, target = { task: 't1' }) => taskReturn(search, user, target, now);
const url = (result) => new URL(result.url, 'https://example.invalid');

test('returns only to the queue with validated filters and one precise control', () => {
  const original = taskOrigin(scope);
  const result = back(original + '&returnTo=//another.invalid&search=hidden');
  const dest = url(result);
  assert.equal(dest.pathname, '/admin/tasks');
  assert.equal(dest.hash, '#follow-up-detail-t1');
  assert.deepEqual(Object.fromEntries(dest.searchParams), {
    page: '3',
    due: 'overdue',
    asOf: scope.due.asOf,
    type: 'Document request',
    priority: 'High',
    owner: '-',
    resume: '1',
  });
  assert.equal(result.detailSearch, original);
  const enquiry = back(original + '&row=t1', manager, { enquiry: 'e1' });
  assert.equal(enquiry.url, result.url.replace('detail-t1', 'enquiry-t1'));
  assert.equal(enquiry.detailSearch, original + '&row=t1');
  assert.equal(back('?from=tasks', adviser).url, '/admin/tasks#follow-up-detail-t1');
});
test('cursors, per-enquiry review and historical pages stay in their own permitted scope', () => {
  const history = '?from=tasks&status=Completed&leadId=e1&page=4';
  assert.equal(
    back(history, adviser, { task: 't1', leadId: 'e1' }).url,
    '/admin/tasks?status=Completed&leadId=e1&page=4#follow-up-detail-t1',
  );
  assert.equal(back(history + '&row=t1', adviser, { enquiry: 'e1' }).label, 'Back to completed follow-ups');
  assert.equal(back(history, adviser, { task: 't1', leadId: 'e2' }), undefined);
  assert.equal(back(history + '&row=t1', adviser, { enquiry: 'e2' }), undefined);
  const cursor = '?from=tasks&status=Cancelled&after=t0&row=t1';
  assert.equal(
    back(cursor, team, { enquiry: 'e1' }).url,
    '/admin/tasks?status=Cancelled&after=t0#follow-up-enquiry-t1',
  );
  for (const search of [
    history,
    '?from=tasks&after=t0&page=1',
    '?from=tasks&owner=-',
    '?from=tasks&after=../',
  ])
    assert.equal(back(search, team), undefined);
  for (const more of ['&type=Call', '&owner=-', '&priority=High', '&due=all'])
    assert.equal(back(history + more), undefined);
});
test('duplicate or unsupported origins, roles, anchors and pages cannot override a normal return', () => {
  for (const params of [
    'page=1',
    'from=reminders',
    'from=tasks&from=tasks',
    'from=tasks&row=t1',
    'from=tasks&after=t0',
    'from=tasks&page=10001',
    'from=tasks&page=0',
    'from=tasks&page=1&page=2',
    'from=tasks&status=Missing',
    'from=tasks&leadId=..',
    'from=tasks&priority=No',
    'from=tasks&type=text',
    'from=tasks&owner=//test',
    'from=tasks&due=today',
    'from=tasks&due=next-day',
    'from=tasks&asOf=' + iso(),
    'from=tasks&due=overdue&asOf=' + iso(60001),
    'from=tasks&due=overdue&asOf=1990-01-01',
  ])
    assert.equal(back('?' + params), undefined, params);
  for (const user of [
    adviser,
    { ...manager, active: false },
    { ...manager, revocationPending: true },
    { ...manager, role: 'editor' },
    { ...team, teamId: '' },
  ])
    assert.equal(back(taskOrigin(scope), user), undefined);
  for (const suffix of ['', '&row=../', '&row=t1&row=t2'])
    assert.equal(back('?from=tasks' + suffix, manager, { enquiry: 'e1' }), undefined);
  assert.equal(back('?from=tasks', manager, { task: '../' }), undefined);
});
test('an expired, once valid due cutoff renews page one and retains the other filters', () => {
  const result = back(taskOrigin({ ...scope, due: { filter: 'next-day', asOf: iso(-86400001) } }));
  const dest = url(result);
  assert.equal(dest.hash, '#follow-up-renewed');
  assert.equal(dest.searchParams.has('page'), false);
  assert.equal(dest.searchParams.get('asOf'), iso());
  assert.equal(dest.searchParams.get('priority'), 'High');
  assert.equal(dest.searchParams.get('owner'), '-');
  assert.equal(dest.searchParams.get('due'), 'next-day');
  assert.equal(
    url(back(taskOrigin({ ...scope, due: { filter: 'next-day', asOf: iso(-86400000) } }))).searchParams.get(
      'page',
    ),
    '3',
  );
});
test('disabled capabilities drop the return override without blocking the record itself', () => {
  for (const key of flags.slice(0, -1)) {
    process.env[key] = 'false';
    try {
      assert.equal(back(taskOrigin(scope)), undefined, key);
    } finally {
      process.env[key] = 'true';
    }
  }
});
