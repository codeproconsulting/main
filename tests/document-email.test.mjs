import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { documentEmailService, documentEmailConfig } from '../scripts/document-email.mjs';
import { emailLock, deliverEmailPage, sendResend } from '../scripts/email-outbox.mjs';
import { schema } from '../scripts/appwrite-schema.mjs';

const optIn = {
  CRM_DOCUMENT_REQUEST_EMAIL_ENABLED: 'true',
  ENABLE_RESEND_OUTBOX: 'true',
  CRM_CASE_CHECKLISTS_ENABLED: 'true',
  CRM_COMMUNICATION_PREFERENCES_ENABLED: 'true',
  CRM_DOCUMENT_EMAIL_SECRET: 'synthetic'.repeat(5),
  RESEND_FROM: 'team@example.invalid',
  CRM_DOCUMENT_VERSIONING_ENABLED: 'true',
};
const statusCode = (code) => (e) => e instanceof Response && e.status === code;
const recipient = 'test@example.invalid';
const category = 'Passport';
const caseId = 'testcase';
const leadId = 'testlead';
const actorId = 'operator';
const config = documentEmailConfig(optIn);
const preview = { intent: 'preview', category, caseVersion: 2, version: 0 };
const status = { intent: 'status', category };
function confirm(item) {
  const { caseVersion, version, previous, expiresAt, approval } = item;
  return { intent: 'queue', category, caseVersion, version, previous, expiresAt, approval, confirm: true };
}
function setup() {
  const stores = Object.fromEntries(
    [
      'email_outbox',
      'email_events',
      'locks',
      'staff',
      'leads',
      'cases',
      'documents',
      'lead_communication',
      'case_document_checklists',
      'document_version_chains',
    ].map((name) => [name, new Map()]),
  );
  const actor = { $id: actorId, role: 'counselor', active: true };
  const item = { $id: caseId, owner: actorId, kind: 'Education', leadId, stage: 'Documents pending', version: 2 };
  const lead = { $id: leadId, owner: actorId, email: recipient, version: 4, stage: 'Qualified' };
  const preferences = {
    $id: leadId,
    leadId,
    channel: 'email',
    permission: 'permitted',
    doNotContact: false,
    timezone: 'Asia/Karachi',
    version: 1,
  };
  const context = { actorId, role: 'counselor', caseId, leadId };
  stores.leads.set(leadId, lead);
  stores.cases.set(caseId, item);
  stores.staff.set(actorId, actor);
  stores.lead_communication.set(leadId, preferences);
  stores.staff.set('manager', { $id: 'manager', role: 'manager', active: true });
  let now = Date.parse('2026-06-08T07:00:00Z');
  const clock = () => now,
    advance = (ms) => (now += ms);
  const flags = { loseWrite: false, loseAck: false, apiDown: false };
  const seen = [],
    outbound = [];
  const api = async (path, method = 'GET', body) => {
    const url = new URL(path, 'https://test.invalid');
    const [, name, id] = url.pathname.match(/collections\/([^/]+)\/documents(?:\/([^/]+))?$/) ?? [];
    const store = stores[name];
    assert.ok(store, name);
    seen.push({ name, method });
    if (flags.apiDown && name === 'lead_communication') throw Object.assign(Error(), { status: 503 });
    if (method === 'POST') {
      assert.deepEqual(body.permissions, []);
      if (store.has(body.documentId)) throw Object.assign(Error(), { status: 409 });
      const row = {
        ...body.data,
        $id: body.documentId,
        $createdAt: new Date(now).toISOString(),
        $updatedAt: new Date(now).toISOString(),
      };
      if (name === 'email_outbox')
        for (const key of Object.keys(body.data)) assert.ok(schema.email_outbox.fields[key], key);
      store.set(row.$id, row);
      if (name === 'email_outbox' && flags.loseWrite) {
        flags.loseWrite = false;
        throw Error('synthetic timeout');
      }
      return structuredClone(row);
    }
    if (id) {
      if (!store.has(id)) throw Object.assign(Error(), { status: 404 });
      const row = store.get(id);
      if (method === 'DELETE') {
        store.delete(id);
        return;
      }
      if (method === 'PATCH') Object.assign(row, body.data, { $updatedAt: new Date(now).toISOString() });
      return structuredClone(row);
    }
    const queries = url.searchParams.getAll('queries[]').map(JSON.parse);
    let rows = [...store.values()];
    for (const query of queries) {
      const field = query.attribute,
        value = query.values;
      if (query.method === 'equal') rows = rows.filter((row) => value.includes(row[field]));
      if (query.method === 'lessThanEqual') rows = rows.filter((row) => row[field] <= value[0]);
      if (query.method === 'orderDesc') rows.sort((a, b) => b[field].localeCompare(a[field]));
      if (query.method === 'orderAsc') rows.sort((a, b) => a[field].localeCompare(b[field]));
      if (query.method === 'limit') rows = rows.slice(0, value[0]);
    }
    return { documents: structuredClone(rows), total: rows.length };
  };
  const args = { api, database: 'test', clock, config };
  const service = documentEmailService(args);
  const call = (input, overrides = {}) => service.request({ ...context, ...overrides, input });
  const locked = emailLock(args);
  const transport = (message) =>
    sendResend({
      ...message,
      key: 'synthetic',
      request: async (url, opts) => {
        assert.equal(url, 'https://api.resend.com/emails');
        assert.equal(stores.locks.size, 3);
        outbound.push({ key: opts.headers['Idempotency-Key'], body: opts.body });
        if (flags.loseAck) {
          flags.loseAck = false;
          throw Error('synthetic network failure');
        }
        return Response.json({ id: 'synthetic-delivery' });
      },
    });
  const work = () => deliverEmailPage({ ...args, send: (message) => service.send(message, transport, { locked }) });
  const queue = async () => call(confirm(await call(preview)));
  const document = (id, status, extra = {}) =>
    stores.documents.set(id, { $id: id, leadId, category, status, scannedAt: '2026-06-01', ...extra });
  return {
    api,
    service,
    args,
    call,
    queue,
    seen,
    outbound,
    stores,
    actor,
    item,
    lead,
    preferences,
    flags,
    clock,
    advance,
    work,
    document,
    context,
  };
}

test('document email defaults off and validates one approved, fixed-content request', async () => {
  assert.equal(documentEmailConfig({}), null);
  for (const key of Object.keys(optIn).filter((key) => key !== 'CRM_DOCUMENT_VERSIONING_ENABLED')) {
    assert.equal(documentEmailConfig({ ...optIn, [key]: '' }), null);
  }
  assert.equal(documentEmailConfig({ ...optIn, RESEND_FROM: 'invalid\nsender' }), null);
  const f = setup();
  const draft = await f.call(preview);
  assert.equal(draft.kind, 'preview');
  assert.equal(draft.to, recipient);
  assert.match(draft.text, /Passport/);
  assert.doesNotMatch(draft.text, /testcase|testlead|operator|attachment|http/);
  assert.equal(f.seen.filter((x) => x.method !== 'GET').length, 0);
  const input = confirm(draft);
  for (const patch of [
    { confirm: false },
    { to: recipient },
    { body: 'override' },
    { approval: '' },
    { version: 0.5 },
    { intent: ['queue'] },
  ])
    await assert.rejects(f.call({ ...input, ...patch }), statusCode(400));
  for (const patch of [{ approval: 'a'.repeat(64) }, { category: 'Transcript' }, { version: 2 }, { caseVersion: 3 }])
    await assert.rejects(f.call({ ...input, ...patch }), statusCode(409));
  await assert.rejects(f.call(input, { actorId: 'manager', role: 'manager' }), statusCode(409));
  f.advance(601000);
  await assert.rejects(f.call(input), statusCode(409));
  assert.equal(f.stores.email_outbox.size, 0);
});
test('duplicate taps, parallel staff and a lost write resolve to one private outbox row', async () => {
  const f = setup();
  const input = confirm(await f.call(preview));
  const manager = { actorId: 'manager', role: 'manager' };
  const second = confirm(await f.call(preview, manager));
  f.flags.loseWrite = true;
  const [a, b] = await Promise.all([f.call(input), f.call(input)]);
  assert.deepEqual(a, b);
  assert.equal(a.status, 'queued');
  assert.doesNotMatch(JSON.stringify(a), /operator|example\.invalid|digest|approval|providerId|payload|testlead/);
  await assert.rejects(f.call(second, manager), statusCode(409));
  assert.equal(f.stores.email_outbox.size, 1);
  const row = f.stores.email_outbox.get(a.requestId);
  assert.deepEqual(JSON.parse(row.payload).to, [recipient]);
  assert.deepEqual(Object.keys(JSON.parse(row.payload)).sort(), ['from', 'subject', 'text', 'to']);
  assert.equal(f.outbound.length, 0);
  f.advance(601000);
  assert.equal((await f.call(input)).requestId, a.requestId);
});
test('retry preserves the exact Resend reference and payload, delivery is reported only from events', async () => {
  const f = setup();
  const queued = await f.queue();
  f.flags.loseAck = true;
  assert.equal((await f.work()).deferred, 1);
  const pending = await f.call(status);
  assert.equal(pending.started, true);
  assert.equal(pending.canCancel, false);
  await assert.rejects(f.call({ intent: 'cancel', category, requestId: queued.requestId }), statusCode(409));
  f.advance(120000);
  assert.equal((await f.work()).accepted, 1);
  assert.deepEqual(f.outbound[0], f.outbound[1]);
  assert.equal(f.outbound[0].key, 'crm/' + queued.requestId);
  assert.equal((await f.call(status)).status, 'accepted');
  f.stores.email_events.set('one', { providerId: 'synthetic-delivery', kind: 'email.delivered' });
  assert.equal((await f.call(status)).status, 'delivered');
  await assert.rejects(f.call(preview), statusCode(409));
  f.advance(86400010);
  const repeated = await f.queue();
  assert.notEqual(repeated.requestId, queued.requestId);
  assert.equal(f.stores.locks.size, 0);
});
test('a cancellation is idempotent, scoped to the selected row, and permits an explicit new preview', async () => {
  const f = setup(),
    first = await f.queue();
  const cancel = { intent: 'cancel', category, requestId: first.requestId };
  await assert.rejects(f.call({ ...cancel, requestId: 'b'.repeat(32) }), statusCode(409));
  await assert.rejects(f.call(cancel, { actorId: 'other' }), statusCode(403));
  assert.equal((await f.call(cancel)).status, 'cancelled');
  assert.equal((await f.call(cancel)).status, 'cancelled');
  f.advance(1000);
  await f.work();
  assert.equal(f.outbound.length, 0);
  const next = await f.queue();
  assert.notEqual(next.requestId, first.requestId);
  await assert.rejects(f.call(cancel), statusCode(409));
  await f.work();
  assert.equal(f.outbound.length, 1);
});
test('document state respects versions, approved items, pending scan, and case-specific checklist snapshots', async () => {
  const f = setup();
  for (const [state, extra] of [
    ['Accepted', {}],
    ['Pending review', {}],
    ['Needs replacement', { scannedAt: '' }],
    ['Accepted', { expiresAt: 'unknown' }],
  ]) {
    f.document('doc', state, extra);
    await assert.rejects(f.call(preview), statusCode(409));
  }
  f.document('doc', 'Accepted', { expiresAt: '2026-05-31' });
  assert.equal((await f.call(preview)).kind, 'preview');
  f.document('doc', 'Accepted');
  f.document('current', 'Needs replacement');
  f.stores.document_version_chains.set(leadId, {
    $id: leadId,
    leadId,
    version: 1,
    links: JSON.stringify([{ previous: 'doc', next: 'current' }]),
  });
  assert.equal((await f.call(preview)).kind, 'preview');
  const snapshot = {
    $id: caseId,
    caseId,
    templateId: 'template',
    templateVersion: 1,
    version: 1,
    categories: '["Transcript"]',
  };
  f.stores.case_document_checklists.set(caseId, snapshot);
  await assert.rejects(f.call({ ...preview, version: 1 }), statusCode(409));
  snapshot.categories = '["Passport"]';
  await assert.rejects(f.call(preview), statusCode(409));
  assert.equal((await f.call({ ...preview, version: 1 })).kind, 'preview');
});
test('worker suppresses withdrawn contact, changed recipient, lost scope, completed requirements and altered content', async () => {
  const changes = [
    (f) => (f.preferences.channel = 'sms'),
    (f) => (f.preferences.permission = 'withdrawn'),
    (f) => (f.preferences.permission = 'unknown'),
    (f) => (f.preferences.doNotContact = true),
    (f) => f.preferences.version++,
    (f) => (f.preferences.timezone = 'invalid'),
    (f) => (f.lead.email = 'other@example.invalid'),
    (f) => (f.lead.owner = 'another'),
    (f) => (f.lead.duplicateOf = 'other'),
    (f) => (f.actor.active = false),
    (f) => (f.actor.role = 'editor'),
    (f) => (f.actor.revocationPending = 'pending'),
    (f) => (f.item.stage = 'Withdrawn'),
    (f) => f.item.version++,
    (f) => f.document('arrival', 'Pending review'),
    (f) => f.document('accepted', 'Accepted'),
    (f) => f.stores.lead_communication.clear(),
    (f) => ([...f.stores.email_outbox.values()][0].payload = '{}'),
    (f) => ([...f.stores.email_outbox.values()][0].documentApproval = '0'.repeat(64)),
    (f) =>
      f.stores.email_events.set('event', {
        recipientKey: createHash('sha256').update(recipient).digest('hex'),
        kind: 'email.complained',
      }),
  ];
  for (const change of changes) {
    const f = setup();
    await f.queue();
    change(f);
    assert.equal((await f.work()).suppressed, 1, String(change));
    assert.equal(f.outbound.length, 0);
    assert.equal(f.stores.locks.size, 0);
  }
});
test('quiet hours use the recorded time zone and temporary outages do not trigger unverified delivery', async () => {
  const f = setup();
  f.advance(8 * 3600_000);
  const previewed = await f.call(preview);
  assert.equal(previewed.scheduledAt, '2026-06-09T04:00:00.000Z');
  await f.call(confirm(previewed));
  await f.work();
  assert.equal(f.outbound.length, 0);
  f.advance(13 * 3600_000);
  f.flags.apiDown = true;
  assert.equal((await f.work()).deferred, 1);
  f.flags.apiDown = false;
  f.preferences.permission = 'withdrawn';
  f.advance(120000);
  assert.equal((await f.work()).review, 1);
  assert.equal(f.outbound.length, 0);
});
test('staff scope and recipient confirmation are checked at preview and again before queuing', async () => {
  const f = setup();
  const input = confirm(await f.call(preview));
  f.preferences.permission = 'unknown';
  await assert.rejects(f.call(input), statusCode(409));
  f.preferences.permission = 'permitted';
  f.preferences.doNotContact = true;
  await assert.rejects(f.call(preview), statusCode(409));
  f.preferences.doNotContact = false;
  f.lead.email = 'one@example.invalid,another@example.invalid';
  await assert.rejects(f.call(preview), statusCode(409));
  f.lead.email = 'changed@example.invalid';
  await assert.rejects(f.call(input), statusCode(409));
  f.actor.managerScope = 'team';
  f.actor.role = 'manager';
  await assert.rejects(f.call(status, { role: 'manager' }), statusCode(403));
  assert.equal(f.stores.email_outbox.size, 0);
});

test('a cancellation committed after worker selection wins before the first attempt', async () => {
  const f = setup(),
    row = await f.queue();
  let cancelled = false;
  const api = async (path, method, body) => {
    const result = await f.api(path, method, body);
    if (!cancelled && path.includes('email_outbox/documents?')) {
      cancelled = true;
      await f.call({ intent: 'cancel', category, requestId: row.requestId });
    }
    return result;
  };
  let sent = 0;
  const result = await deliverEmailPage({
    ...f.args,
    api,
    send: async () => {
      sent++;
      return { id: 'never' };
    },
  });
  assert.equal(result.accepted, 0);
  assert.equal(sent, 0);
  const latest = f.stores.email_outbox.get(row.requestId);
  assert.equal(latest.status, 'cancelled');
  assert.equal(latest.attempts, 0);
  assert.equal(f.stores.locks.size, 0);
});
test('document-only processing leaves staff outbox rows untouched even if the list returns them', async () => {
  const f = setup();
  f.stores.email_outbox.set('staff', {
    $id: 'staff',
    noticeId: 'a'.repeat(32),
    status: 'queued',
    attempts: 0,
    nextAt: new Date(f.clock()).toISOString(),
    $createdAt: new Date(f.clock()).toISOString(),
  });
  const result = await deliverEmailPage({
    ...f.args,
    documentOnly: true,
    send: async () => {
      throw Error('staff transport');
    },
  });
  assert.equal(result.deferred, 0);
  assert.equal(f.stores.email_outbox.get('staff').attempts, 0);
});
