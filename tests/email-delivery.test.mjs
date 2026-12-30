import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { fileURLToPath } from 'node:url';

test('delivery operations deny non-admin staff and never serialize private email fields', async () => {
  const root = fileURLToPath(new URL('../', import.meta.url));
  const vite = await createServer({
    configFile: false,
    root,
    resolve: { alias: { '~': root + 'app' } },
    server: { middlewareMode: true, hmr: false, ws: false },
    logLevel: 'error',
  });
  const originalFetch = globalThis.fetch,
    originalEnv = { ...process.env };
  try {
    Object.assign(process.env, {
      APPWRITE_ENDPOINT: 'http://127.0.0.1/v1',
      APPWRITE_PROJECT_ID: 'synthetic',
      APPWRITE_API_KEY: 'synthetic',
      APPWRITE_DATABASE_ID: 'synthetic',
    });
    const { emailDeliveryOverview } = await vite.ssrLoadModule('/app/admin/email-delivery.server.ts');
    let requests = 0;
    globalThis.fetch = async (input) => {
      requests++;
      const url = new URL(input);
      const filters = url.searchParams.getAll('queries[]').map(JSON.parse);
      const projection = filters.find((q) => q.method === 'select').values;
      assert.ok(!projection.some((field) => ['payload', 'recipientKey', 'noticeId'].includes(field)));
      const event = url.pathname.includes('/email_events/');
      return Response.json({
        total: projection.length === 1 ? 2 : 1,
        documents: [
          {
            $id: 'synthetic',
            providerId: 'provider-ref',
            ...(event
              ? {
                  kind: 'email.bounced',
                  occurredAt: '2034-01-01T01:00:00.000Z',
                  recipientKey: 'private-fixture-key',
                }
              : { status: 'queued', payload: 'staff@example.invalid', noticeId: 'private-notice' }),
          },
        ],
      });
    };
    for (const [role, active] of [
      ['manager', true],
      ['counselor', true],
      ['admin', false],
    ]) {
      await assert.rejects(emailDeliveryOverview({ role, active }), (error) => error.status === 403);
    }
    assert.equal(requests, 0);
    for (const role of ['owner', 'admin']) {
      const result = await emailDeliveryOverview({ role, active: true });
      assert.equal(result.outbox[0].status, 'queued');
      assert.deepEqual(result.events, []);
      const events = await emailDeliveryOverview(
        { role, active: true },
        new URLSearchParams('view=events'),
      );
      assert.equal(events.events[0].kind, 'email.bounced');
      assert.doesNotMatch(JSON.stringify(events), /example\.invalid|private-fixture|private-notice/);
      assert.ok(result.queueCounts.every((row) => row.total === 2));
      assert.doesNotMatch(JSON.stringify(result), /example\.invalid|private-fixture|private-notice/);
    }
  } finally {
    globalThis.fetch = originalFetch;
    for (const key of Object.keys(process.env)) if (!(key in originalEnv)) delete process.env[key];
    Object.assign(process.env, originalEnv);
    await vite.close();
  }
});

test('read-only delivery review binds events to one outbox reference and fails closed on partial history', async (t) => {
  const { once } = await import('node:events');
  const { exampleRecords } = await import('./helpers/workspace-records.mjs');
  const { previewAppwrite } = await import('./helpers/preview-appwrite.mjs');
  const root = fileURLToPath(new URL('../', import.meta.url));
  const vite = await createServer({
    configFile: false,
    root,
    resolve: { alias: { '~': root + 'app' } },
    server: { middlewareMode: true, hmr: false, ws: false },
    logLevel: 'error',
  });
  const original = globalThis.fetch,
    env = { ...process.env };
  const { stores, authUsers } = exampleRecords(Date.parse('2035-02-13T12:00:00Z'));
  const server = previewAppwrite({ stores, authUsers, projection: true });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(async () => {
    globalThis.fetch = original;
    process.env = env;
    server.closeAllConnections();
    server.close();
    await vite.close();
  });
  const origin = 'http://127.0.0.1:' + server.address().port;
  Object.assign(process.env, {
    APPWRITE_ENDPOINT: origin + '/v1',
    APPWRITE_DATABASE_ID: 'preview',
    APPWRITE_PROJECT_ID: 'local',
    APPWRITE_API_KEY: 'local',
  });
  const { emailDeliveryOverview: read } = await vite.ssrLoadModule('/app/admin/email-delivery.server.ts');
  const owner = stores.staff.get('sample-owner'),
    admin = stores.staff.get('sample-admin');
  const failed = (code) => (error) => error instanceof Response && error.status === code;
  const get = (query = '', refresh = async () => owner) => read(owner, new URLSearchParams(query), refresh);
  let calls = 0,
    bad = 0,
    mode = '';
  const fields = new Set(['$id', 'providerId', 'status', 'nextAt', 'attempts', 'kind', 'occurredAt']);
  globalThis.fetch = async (input, options) => {
    calls++;
    const url = new URL(input),
      queries = url.searchParams.getAll('queries[]').map(JSON.parse);
    const projection = queries.find((row) => row.method === 'select')?.values;
    if (
      url.origin !== origin ||
      options.method !== 'GET' ||
      !projection?.every((field) => fields.has(field))
    ) {
      bad++;
      throw Error('unexpected query');
    }
    const condition = queries.find((row) => row.method === 'equal');
    if (mode === 'count' && condition?.values[0] === 'queued') return new Response(null, { status: 503 });
    if (
      mode === 'truncated' &&
      condition?.attribute === 'providerId' &&
      url.pathname.includes('/email_events/')
    )
      return Response.json({ total: 101, documents: [] });
    if (mode === 'incomplete' && projection.includes('status'))
      return Response.json({ total: 4, documents: [] });
    return original(input, options);
  };
  await t.test('validate before fetching and recheck identity before returning', async () => {
    for (const invalid of [
      'page=0',
      'page=10000',
      'page=1&page=2',
      'view=events&filter=queued',
      'filter=bad',
      'view=no',
      'filter=review&filter=failed',
    ]) {
      await assert.rejects(get(invalid), failed(400));
    }
    await assert.rejects(read({ ...admin, revocationPending: true }), failed(403));
    await assert.rejects(read(stores.staff.get('sample-editor')), failed(403));
    assert.equal(calls, 0);
    for (const current of [
      admin,
      { ...owner, active: false },
      { ...owner, role: 'admin' },
      { ...owner, revocationPending: true },
    ]) {
      await assert.rejects(
        get('', async () => current),
        failed(403),
      );
    }
  });
  await t.test('separate accepted, suppressed, queued and signed outcomes with paging', async () => {
    const first = await get(),
      second = await get('page=2');
    assert.equal(first.total, 29);
    assert.equal(first.hasMore, true);
    assert.equal(second.outbox.length, 4);
    assert.equal(second.hasMore, false);
    assert.equal(new Set([...first.outbox, ...second.outbox].map((row) => row.$id)).size, 29);
    assert.deepEqual(
      first.outbox[0].history.map((row) => row.kind),
      ['email.complained', 'email.delivered'],
    );
    assert.deepEqual(first.outbox[7].history, []);
    assert.equal(first.outbox[1].nextAt, '2035-02-13T12:12:00.000Z');
    assert.equal(first.outbox[3].status, 'suppressed');
    assert.equal(first.outbox[3].nextAt, '');
    assert.equal(first.events.length, 0);
    assert.deepEqual(
      (await get('filter=attention')).outbox.map((r) => r.status),
      ['review', 'failed'],
    );
    const blocked = await get('view=events&filter=email.bounced');
    assert.equal(blocked.events.length, 1);
    assert.equal(blocked.events[0].providerId, 'provider-05');
    assert.deepEqual(blocked.outbox, []);
    assert.equal((await get('view=events&page=2')).events.length, 0);
  });
  await t.test('a delayed event outside the newest page is found without misattribution', async () => {
    for (let i = 0; i < 28; i++) {
      const id = 'distinct-' + i;
      stores.email_events.set(id, {
        $id: id,
        $createdAt: '2036-02-01T00:00:00.000Z',
        providerId: id,
        kind: 'email.delivered',
        occurredAt: '2036-02-01T00:00:00.000Z',
      });
    }
    const latest = await get('view=events');
    assert.equal(
      latest.events.some((e) => e.$id === 'event-later'),
      false,
    );
    assert.equal((await get()).outbox[0].history[0].kind, 'email.complained');
    const other = stores.email_outbox.get('outbox-29');
    const previous = other.providerId;
    other.providerId = stores.email_outbox.get('outbox-01').providerId;
    assert.equal((await get()).outbox[0].history, null);
    assert.equal((await get('page=2')).outbox[3].history, null);
    other.providerId = previous;
  });
  await t.test(
    'unknown counts and incomplete, malformed or excessive data cannot masquerade as zero',
    async () => {
      mode = 'count';
      const counts = (await get()).queueCounts;
      assert.equal(counts.find((r) => r.state === 'queued').total, null);
      assert.equal(counts.find((r) => r.state === 'failed').total, 1);
      mode = 'truncated';
      assert.equal((await get()).outbox[0].history, null);
      mode = 'incomplete';
      await assert.rejects(get(), failed(503));
      mode = '';
      stores.email_events.get('event-later').occurredAt = 'unknown';
      assert.equal((await get()).outbox[0].history, null);
      await assert.rejects(get('view=events&filter=email.complained'), failed(503));
      stores.email_outbox.get('outbox-01').status = 'unexpected';
      await assert.rejects(get(), failed(503));
    },
  );
  assert.equal(bad, 0);
});
