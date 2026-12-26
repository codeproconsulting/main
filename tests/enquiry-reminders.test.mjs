import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { createServer } from 'vite';
import { exampleRecords } from './helpers/workspace-records.mjs';
import { previewAppwrite } from './helpers/preview-appwrite.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const now = Date.parse('2031-03-01T10:30:00Z');
const at = (delta) => new Date(now + delta).toISOString();
const midnight = '2031-03-01T19:00:00.000Z';
const next = new Date(Date.now() + 24 * 3600000).toISOString();
const nativeFetch = globalThis.fetch;
const { stores, authUsers } = exampleRecords(now);
const fixture = previewAppwrite({ stores, authUsers, projection: true });
let api, domain, crm, vite, owner, staff;
const baseId = 'enquiry-A';
const filters = (s) => new URLSearchParams(s);
const change = (extra = {}) => ({
  version: 1,
  previous: '',
  operation: 'set',
  reason: 'Agreed during review',
  dueAt: next,
  ...extra,
});
const fails = (work, status) =>
  assert.rejects(work, (error) => error instanceof Response && error.status === status);
const queue = (who, query = '', time = now) => api.reminderQueue(who, filters(query), time);

before(async () => {
  fixture.listen(0, '127.0.0.1');
  await once(fixture, 'listening');
  Object.assign(process.env, {
    NODE_ENV: 'test',
    APPWRITE_DATABASE_ID: 'preview',
    APPWRITE_PROJECT_ID: 'local',
    APPWRITE_API_KEY: randomUUID(),
    APPWRITE_ENDPOINT: 'http://127.0.0.1:' + fixture.address().port + '/v1',
  });
  vite = await createServer({
    configFile: false,
    root,
    resolve: { alias: { '~': root + 'app' } },
    server: { middlewareMode: true, hmr: false, ws: false },
    logLevel: 'error',
  });
  api = await vite.ssrLoadModule('/app/admin/enquiry-reminders.server.ts');
  domain = await vite.ssrLoadModule('/app/admin/enquiry-reminder.ts');
  crm = await vite.ssrLoadModule('/app/admin/crm.server.ts');
});
beforeEach(() => {
  globalThis.fetch = nativeFetch;
  Object.assign(stores, exampleRecords(now).stores);
  stores.lead_next_action_exceptions = new Map();
  owner = stores.staff.get('sample-owner');
  staff = stores.staff.get('sample-counselor');
  process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED = 'false';
});
after(async () => {
  globalThis.fetch = nativeFetch;
  await vite?.close();
  fixture.closeAllConnections();
  fixture.close();
});
function add(id, nextFollowUp, extra = {}) {
  stores.leads.set(id, { ...stores.leads.get(baseId), ...extra, $id: id, nextFollowUp });
}
test('partition at the second and PKT midnight, preserve independent tasks and keep other records private', async () => {
  add('yesterday', at(-86400000));
  add('old', at(-1));
  add('now', at(0).replace('.000', ''));
  add('last', new Date(Date.parse(midnight) - 1).toISOString());
  add('later', midnight);
  add('two', at(86400000));
  stores.leads.get(baseId).nextFollowUp = stores.tasks.get('task-A').dueAt;
  stores.leads.get('enquiry-B').nextFollowUp = at(-2);
  stores.leads.get('enquiry-C').nextFollowUp = at(-3);
  for (const stage of ['Lost', 'Archived', 'Not eligible'])
    add('end-' + stage.replace(' ', ''), at(-20), { stage });
  const past = await queue(staff, '', now + 432);
  assert.deepEqual(past.counts, { overdue: 2, today: 3, later: 2 });
  assert.equal(past.asOf, at(0));
  assert.equal(past.manager, false);
  assert.deepEqual(
    past.rows.map((x) => x.id),
    ['yesterday', 'old'],
  );
  const today = await queue(staff, 'window=today');
  assert.deepEqual(
    today.rows.map((x) => x.id),
    ['now', baseId, 'last'],
  );
  assert.equal(today.rows[1].dueAt, today.rows[1].taskAt);
  assert.deepEqual(Object.keys(today.rows[1]).sort(), [
    'assignment',
    'country',
    'dueAt',
    'id',
    'name',
    'service',
    'stage',
    'taskAt',
    'version',
  ]);
  assert.deepEqual(
    (await queue(staff, 'window=later')).rows.map((x) => x.id),
    ['later', 'two'],
  );
  assert.deepEqual((await queue(owner)).counts, { overdue: 4, today: 3, later: 2 });
  assert.equal((await queue(owner, 'scope=mine')).rows[0].id, 'enquiry-B');
  assert.equal((await queue(owner, 'scope=unassigned')).rows[0].id, 'enquiry-C');
  assert.equal((await queue(owner, 'scope=unassigned')).rows[0].assignment, 'unassigned');
  assert.equal((await queue(stores.staff.get('sample-admin'))).scope, 'all');
});
test('a bounded page and stable tie-breaker extend beyond the first 25 enquiries', async () => {
  for (let i = 51; i >= 1; i--) add('r' + String(i).padStart(2, '0'), at(i === 1 ? -180000 : -2000));
  const a = await queue(staff),
    b = await queue(staff, 'page=2&asOf=' + a.asOf, now + 60000),
    c = await queue(staff, 'page=3&asOf=' + a.asOf);
  assert.deepEqual([a.rows.length, b.rows.length, c.rows.length], [25, 25, 1]);
  assert.equal(b.hasMore, true);
  assert.equal(c.hasMore, false);
  assert.deepEqual(
    [...a.rows, ...b.rows, ...c.rows].map((x) => x.id),
    Array.from({ length: 51 }, (_, i) => 'r' + String(i + 1).padStart(2, '0')),
  );
  const empty = await queue(staff, 'page=4&asOf=' + a.asOf);
  assert.equal(empty.rows.length, 0);
  assert.equal(empty.hasMore, false);
});
test('cutoffs expire at midnight or after an hour. No broadening or unsafe returns', async () => {
  for (const query of [
    'page=0',
    'page=2',
    'page=1&page=2',
    'window=other',
    'asOf=bad',
    'scope=',
    'orderBy=x',
    'scope=mine&scope=all',
    'asOf=' + at(-3601000),
    'asOf=' + at(65000),
  ])
    await fails(queue(staff, query), 400);
  await fails(queue(staff, 'asOf=2031-03-01T18:59:59.000Z', Date.parse(midnight)), 400);
  assert.equal((await queue(staff, '', Date.parse(midnight))).day, '2031-03-02');
  for (const scope of ['all', 'unassigned']) await fails(queue(staff, 'scope=' + scope), 403);
  const ok = '?window=today&page=2&scope=mine&asOf=' + at(0);
  assert.match(
    domain.reminderReturn(ok),
    /^\/admin\/enquiry-reminders\?scope=mine&window=today&page=2&asOf=/,
  );
  for (const bad of [
    'https://example.invalid/',
    ok + '&return=external',
    '//admin',
    ok.replace('mine', '__proto__'),
  ])
    assert.equal(domain.reminderReturn(bad), undefined);
});
test('enforce fresh staff role and assignment on list, detail and mutation, including access changes mid-read', async () => {
  for (const other of [
    stores.staff.get('sample-editor'),
    stores.staff.get('sample-publisher'),
    stores.staff.get('sample-manager'),
    { ...staff, active: false },
    { ...staff, revocationPending: true },
    { ...staff, role: 'owner' },
  ]) {
    await fails(queue(other), 403);
    await fails(api.readReminder(other, baseId), 403);
    await fails(api.changeReminder(other, baseId, change()), 403);
  }
  await fails(api.readReminder(staff, 'enquiry-B'), 403);
  await fails(api.changeReminder(staff, 'enquiry-C', change()), 403);
  await fails(api.readReminder(owner, 'unknown'), 404);
  await fails(api.readReminder(owner, '/path'), 400);
  const original = { ...staff };
  globalThis.fetch = async (url, options) => {
    const result = await nativeFetch(url, options);
    if (String(url).includes('/leads/documents?'))
      stores.staff.set(staff.$id, { ...staff, revocationPending: true });
    return result;
  };
  await fails(queue(original), 403);
  assert.equal(stores.activities.size, 0);
});
test('one reviewed save at a time with a precise history and no changes to other work', async () => {
  const original = { ...stores.leads.get(baseId) };
  const tasks = structuredClone(stores.tasks);
  const results = await Promise.allSettled([
    api.changeReminder(staff, baseId, change()),
    api.changeReminder(owner, baseId, change({ dueAt: at(12000) })),
  ]);
  assert.equal(results[0].status, 'fulfilled');
  assert.equal(results[1].reason.status, 409);
  assert.deepEqual(results[0].value, { id: baseId, dueAt: next, version: 2, operation: 'set' });
  const due = new Date(Date.parse(next) + 60000).toISOString();
  await fails(api.changeReminder(staff, baseId, change({ version: 2, dueAt: due })), 409);
  await api.changeReminder(staff, baseId, change({ version: 2, previous: next, dueAt: due }));
  await api.changeReminder(
    owner,
    baseId,
    change({ version: 3, previous: due, operation: 'clear', dueAt: '' }),
  );
  assert.deepEqual(await api.readReminder(staff, baseId), {
    id: baseId,
    name: original.name,
    country: original.country,
    service: original.service,
    stage: original.stage,
    version: 4,
    dueAt: '',
    assignment: 'mine',
    taskAt: stores.tasks.get('task-A').dueAt,
  });
  const { $updatedAt, ...current } = stores.leads.get(baseId);
  assert.deepEqual({ ...current, $updatedAt: original.$updatedAt }, { ...original, version: 4 });
  assert.deepEqual(stores.tasks, tasks);
  const activities = await crm.activityFor(staff, stores.leads.get(baseId));
  assert.equal(activities.length, 3);
  for (const [event, from, to] of [
    ['set', '', next],
    ['rescheduled', next, due],
    ['cleared', due, ''],
  ]) {
    const entry = activities.find((x) => x.event === 'Enquiry reminder ' + event);
    assert.deepEqual(entry.reminder, { from, to });
    assert.equal(entry.reason, change().reason);
  }
});
test('legacy dates are editable without rewriting other fields. Only confirmed changes expose a history', async () => {
  const old = '2025-05-01T10:00:00Z';
  add('old', old);
  const item = await api.readReminder(staff, 'old');
  assert.equal(item.dueAt, '2025-05-01T10:00:00.000Z');
  await api.changeReminder(staff, 'old', change({ previous: item.dueAt }));
  assert.equal(stores.leads.get('old').nextFollowUp, next);
  const details = { before: { nextFollowUp: old }, after: { nextFollowUp: next } };
  assert.deepEqual(domain.reminderHistory('Lead updated', details), { from: item.dueAt, to: next });
  assert.equal(domain.reminderHistory('Enquiry reminder change requested', details), undefined);
  assert.equal(domain.reminderHistory('Enquiry reminder cleared', details), undefined);
  assert.equal(
    domain.reminderHistory('Lead updated', { ...details, before: { nextFollowUp: 'bad' } }),
    undefined,
  );
});
test('strict future dates, reviewed transitions and next-action protection fail before writes', async () => {
  for (const payload of [
    null,
    false,
    [],
    change({ owner: '' }),
    change({ reason: ' ' }),
    change({ reason: 'x'.repeat(501) }),
    change({ reason: '\u0000' }),
    change({ version: 0 }),
    change({ version: 1.1 }),
    change({ dueAt: '2031-02-29T01:00:00.000Z' }),
    change({ dueAt: '2020-01-01T00:00:00.000Z' }),
    change({ operation: 'clear', dueAt: '' }),
    change({ previous: next }),
    change({ operation: 'delete' }),
  ])
    await fails(api.changeReminder(staff, baseId, payload), 400);
  for (const [id, extra] of [
    ['archived', { stage: 'Archived' }],
    ['dup', { duplicateOf: 'other' }],
    ['lost', { stage: 'Lost' }],
  ]) {
    add(id, '', extra);
    await fails(api.changeReminder(owner, id, change()), 409);
    await fails(api.readReminder(owner, id), 409);
  }
  process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED = 'true';
  stores.tasks.clear();
  stores.appointments.clear();
  stores.leads.get(baseId).nextFollowUp = next;
  await fails(
    api.changeReminder(staff, baseId, change({ previous: next, operation: 'clear', dueAt: '' })),
    400,
  );
  assert.equal(stores.activities.size, 0);
  assert.equal(stores.leads.get(baseId).nextFollowUp, next);
});
test('lost acknowledgements reconcile once or retain only the affected enquiry lock', async () => {
  const requests = [];
  const original = process.env.NODE_ENV;
  try {
    process.env.NODE_ENV = 'development';
    globalThis.fetch = async (url, options) => {
      const response = await nativeFetch(url, options);
      if (options.method === 'PATCH') {
        requests.push(new URL(url).pathname.split('/')[5]);
        throw new Error('Interrupted');
      }
      return response;
    };
    assert.equal((await api.changeReminder(staff, baseId, change())).version, 2);
    assert.equal(requests.length, 2);
    assert.equal(stores.activities.size, 1);
    assert.equal(stores.locks.size, 0);
    globalThis.fetch = (url, options) =>
      options.method === 'PATCH' ? Promise.reject(new Error('Uncertain')) : nativeFetch(url, options);
    await fails(api.changeReminder(owner, 'enquiry-B', change()), 503);
    assert.deepEqual(
      [...stores.locks.values()].map((x) => x.key),
      ['lead:enquiry-B'],
    );
    assert.equal(stores.leads.get('enquiry-B').version, 1);
  } finally {
    process.env.NODE_ENV = original;
  }
});

test('overview totals use ID-only projections and a current staff check for every scope', async () => {
  for (let i = 0; i < 33; i++) add('due-' + i, at(-5000));
  stores.leads.get('enquiry-B').nextFollowUp = midnight;
  const projections = [];
  globalThis.fetch = (url, options) => {
    if (String(url).includes('/leads/documents?'))
      projections.push(new URL(url).searchParams.getAll('queries[]').map(JSON.parse));
    return nativeFetch(url, options);
  };
  const personal = await api.enquiryReminderSummary(staff, now);
  assert.deepEqual(personal, {
    counts: { overdue: 33, today: 0, later: 0 },
    scope: 'mine',
    asOf: at(0),
    day: '2031-03-01',
  });
  assert.equal((await api.enquiryReminderSummary(owner, now)).counts.later, 1);
  await fails(api.enquiryReminderSummary(stores.staff.get('sample-manager'), now), 403);
  assert.equal(projections.length, 6);
  for (const query of projections) {
    assert.deepEqual(query.find((q) => q.method === 'select').values, ['$id']);
    assert.deepEqual(query.find((q) => q.method === 'limit').values, [1]);
  }
});

test('a generic edit preserves the date and rejects an old profile form attempting to clear it', async () => {
  const lead = stores.leads.get(baseId);
  lead.nextFollowUp = next;
  const fields = new FormData();
  for (const [key, value] of Object.entries({
    version: '1',
    stage: lead.stage,
    owner: lead.owner,
    priority: 'Normal',
  }))
    fields.set(key, value);
  fields.set('nextFollowUp', '');
  await fails(crm.updateLead(staff, baseId, fields), 409);
  assert.equal(stores.activities.size, 0);
  fields.delete('nextFollowUp');
  await crm.updateLead(staff, baseId, fields);
  assert.equal(stores.leads.get(baseId).nextFollowUp, next);
  assert.equal(stores.leads.get(baseId).version, 2);
  assert.equal((await crm.activityFor(staff, lead))[0].reminder, undefined);
});

test('a lost audit update keeps the enquiry locked without marking a request complete', async () => {
  const original = process.env.NODE_ENV;
  try {
    process.env.NODE_ENV = 'development';
    globalThis.fetch = (url, options) =>
      options.method === 'PATCH' && String(url).includes('/activities/documents/')
        ? Promise.reject(new Error('Unconfirmed activity'))
        : nativeFetch(url, options);
    await fails(api.changeReminder(staff, baseId, change()), 503);
    assert.equal(stores.leads.get(baseId).nextFollowUp, next);
    assert.deepEqual(
      [...stores.locks.values()].map((x) => x.key),
      ['lead:' + baseId],
    );
    const activity = (await crm.activityFor(staff, stores.leads.get(baseId)))[0];
    assert.equal(activity.event, 'Enquiry reminder change requested');
    assert.equal(activity.reminder, undefined);
  } finally {
    process.env.NODE_ENV = original;
  }
});

test('reopening with a next action is only available for one closed enquiry and a confirmed future instant', async () => {
  const lead = stores.leads.get(baseId);
  const fields = new FormData();
  for (const [key, value] of Object.entries({
    version: '1', stage: 'New', priority: 'High', reason: 'Next term', reopenReminderAt: next,
  })) fields.set(key, value);
  const update = () => crm.updateLead(staff, baseId, fields, 'stage-priority');
  await fails(update(), 409);
  lead.stage = 'Lost';
  await fails(crm.updateLead(staff, baseId, fields, 'bulk'), 403);
  for (const value of ['2030-02-31T13:00:00.000Z', '2020-01-01T01:00:00.000Z', 'not-a-date']) {
    fields.set('reopenReminderAt', value);
    await fails(update(), 400);
  }
  fields.set('reopenReminderAt', next);
  fields.set('reason', 'x'.repeat(501));
  await fails(update(), 400);
  fields.set('reason', 'Next term');
  stores.staff.set(staff.$id, { ...staff, active: false });
  await fails(update(), 403);
  stores.staff.set(staff.$id, staff);
  assert.equal(stores.activities.size, 0);
  const saved = await update();
  assert.equal(saved.version, 2);
  assert.equal(saved.stage, 'New');
  assert.equal(saved.nextFollowUp, next);
  await fails(update(), 409);
  const history = await crm.activityFor(staff, saved);
  assert.deepEqual(history[0].reminder, { from: '', to: next });
  assert.equal(history[0].reason, 'Next term');
});
