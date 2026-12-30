import assert from 'node:assert/strict';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { createServer } from 'vite';
import { exampleRecords } from './helpers/workspace-records.mjs';
import { previewAppwrite } from './helpers/preview-appwrite.mjs';

const denied = (status) => (error) => error instanceof Response && error.status === status;
const when = new Date('2024-03-15T08:30:00.000Z');

test('CEO and team dashboard use the same isolated PKR ledger and activity history', async (t) => {
  const root = fileURLToPath(new URL('../', import.meta.url));
  const vite = await createServer({
    configFile: false,
    root,
    resolve: { alias: { '~': root + 'app' } },
    server: { middlewareMode: true, hmr: false, ws: false },
    logLevel: 'error',
  });
  const { stores, authUsers } = exampleRecords(when.getTime());
  const app = previewAppwrite({ stores, authUsers, projection: true });
  const env = { ...process.env };
  const originalFetch = globalThis.fetch;
  t.after(async () => {
    globalThis.fetch = originalFetch;
    process.env = env;
    app.closeAllConnections();
    app.close();
    await vite.close();
  });
  app.listen(0, '127.0.0.1');
  await once(app, 'listening');
  const origin = 'http://127.0.0.1:' + app.address().port;
  Object.assign(process.env, {
    APPWRITE_ENDPOINT: origin + '/v1',
    APPWRITE_PROJECT_ID: 'preview',
    APPWRITE_DATABASE_ID: 'preview',
    APPWRITE_API_KEY: 'preview',
    CRM_OFFICE_FUNDING_ENABLED: 'true',
  });
  delete process.env.CRM_OFFICE_CURRENCY;
  const { executiveReport } = await vite.ssrLoadModule('/app/admin/executive.server.ts');
  const { buildLedger, officeLedger, changeFunding, validateFunds, readRows } = await vite.ssrLoadModule(
    '/app/admin/office-ledger.server.ts',
  );
  const owner = stores.staff.get('sample-owner');
  const admin = stores.staff.get('sample-admin');
  const counselor = stores.staff.get('sample-counselor');
  const refresh = async () => owner;
  const month = '2024-03';
  const input = (report, fields = {}) => ({
    intent: 'receive',
    submissionId: report.submissionId,
    version: report.version,
    currency: 'PKR',
    month: report.month,
    amount: '20000.50',
    receivedOn: report.month + '-03',
    note: '',
    ...fields,
  });

  await t.test('counts all pages and credits the actor and the counsellor on the office day', async () => {
    const actor = counselor.$id;
    const at = (id, event, time, entityType = 'lead') =>
      stores.activities.set(id, {
        $id: id,
        actor,
        event,
        entityType,
        $createdAt: time,
        details: 'synthetic-private-detail',
      });
    for (let i = 1; i <= 104; i++) at('a' + i, 'Note added', '2024-03-14T19:00:00.000Z');
    at('prior', 'Follow-up created', '2024-03-14T18:59:59.999Z');
    at('next', 'Lead updated', '2024-03-15T19:00:00.000Z');
    at('other', 'Note added', '2024-03-15T10:00:00.000Z', 'article');
    at('failed', 'Lead update requested', '2024-03-15T10:00:00.000Z');
    at('last', 'Follow-up completed', '2024-03-15T18:59:59.999Z');
    at('repeat', 'Recurring follow-up completed', '2024-03-15T07:00:00.000Z');
    at('edit', 'Lead updated', '2024-03-15T07:05:00.000Z');
    stores.staff.set('quiet', { ...counselor, name: 'Preview second', $id: 'quiet' });
    stores.consultations.get('meeting-A').recordedBy = owner.$id;
    const today = await executiveReport(owner, refresh, 'today', when);
    assert.deepEqual([today.today, today.total, today.added, today.unassigned], ['2024-03-15', 3, 3, 1]);
    assert.equal(today.finance.cash.remainingMinor, -1300000);
    const row = today.team.find((r) => r.id === actor);
    assert.deepEqual(
      [row.assigned, row.scheduled, row.completed, row.notes, row.updates, row.consultations],
      [1, 0, 2, 104, 1, 1],
    );
    assert.equal(today.team.find((r) => r.id === 'quiet').assigned, 0);
    assert.doesNotMatch(
      JSON.stringify(today),
      /synthetic-private-detail|Office utilities|entityId|submissionId|entries/,
    );
    const report = await executiveReport(admin, async () => admin, 'month', when);
    assert.equal(report.team.find((r) => r.id === actor).scheduled, 1);
    assert.ok(!('finance' in report));
    await assert.rejects(readRows('activities', ['event'], [], 100), denied(409));
  });

  await t.test('no access after a role change, deactivation or session switch', async () => {
    const r = await officeLedger(owner, month, refresh);
    for (const staff of [
      admin,
      counselor,
      { ...owner, active: false },
      { ...owner, revocationPending: true },
    ]) {
      await assert.rejects(officeLedger(staff, month, refresh), denied(403));
      await assert.rejects(
        changeFunding(owner, input(r), async () => staff),
        denied(403),
      );
      await assert.rejects(
        executiveReport(owner, async () => staff, 'today', when),
        denied(403),
      );
    }
    await assert.rejects(executiveReport(counselor, refresh, 'today', when), denied(403));
    await assert.rejects(executiveReport(admin, refresh, 'week', when), denied(400));
    stores.staff.set(owner.$id, { ...owner, role: 'admin' });
    try {
      await assert.rejects(changeFunding(owner, input(r), refresh), denied(403));
    } finally {
      stores.staff.set(owner.$id, owner);
    }
    assert.equal(stores.office_funding.size, 0);
  });

  await t.test('only real calendar dates, exact rupees and expected fields', async () => {
    const r = await buildLedger(owner, month);
    for (const override of [
      { amount: '0' },
      { amount: '1.006' },
      { amount: '-7' },
      { amount: '1e3' },
      { amount: '10000000' },
      { amount: '10,000' },
      { receivedOn: '2024-03-16' },
      { receivedOn: '2024-02-29' },
      { receivedOn: '2024-03-00' },
      { receivedOn: '2024-02-30', month: '2024-02' },
      { note: '\n' },
      { recordedBy: 'other' },
      { version: 'invalid' },
    ]) {
      assert.throws(() => validateFunds(input(r, override), '2024-03-15'), denied(400));
    }
    assert.throws(() => validateFunds(input(r, { currency: 'GBP' })), denied(409));
    const leap = input(r, { month: '2024-02', receivedOn: '2024-02-29', amount: '0.01' });
    assert.deepEqual(validateFunds(leap, '2024-03-15'), leap);
  });

  await t.test('no fixed target, a lost response, retries, duplicate and stale forms', async () => {
    stores.expense_budgets.clear();
    const r = await officeLedger(owner, '2024-02', refresh);
    const body = input(r);
    let dropped = false;
    globalThis.fetch = async (url, options) => {
      assert.equal(new URL(url).origin, origin);
      const response = await originalFetch(url, options);
      if (
        options.method === 'POST' &&
        new URL(url).pathname.endsWith('/office_funding/documents') &&
        !dropped
      ) {
        dropped = true;
        await response.arrayBuffer();
        throw new Error('simulated lost reply');
      }
      return response;
    };
    let receipt;
    try {
      receipt = await changeFunding(owner, body, refresh);
    } finally {
      globalThis.fetch = originalFetch;
    }
    assert.ok(dropped);
    assert.deepEqual(await changeFunding(owner, body, refresh), receipt);
    assert.equal(stores.office_funding.size, 1);
    const next = await officeLedger(owner, r.month, refresh);
    assert.equal(next.budgetMinor, null);
    assert.equal(next.remainingMinor, 2000050);
    await assert.rejects(changeFunding(owner, input(next), refresh), denied(400));
    await assert.rejects(
      changeFunding(owner, input(next, { version: r.version, amount: '5' }), refresh),
      denied(409),
    );
    await assert.rejects(changeFunding(owner, { ...body, amount: '10' }, refresh), denied(409));
    await changeFunding(owner, input(next, { note: 'Second transfer' }), refresh);
    const march = await officeLedger(owner, month, refresh);
    assert.deepEqual(
      [march.openingMinor, march.receivedMinor, march.spentMinor, march.remainingMinor],
      [4000100, 0, 1300000, 2700100],
    );
    const latest = await officeLedger(owner, r.month, refresh);
    const cancel = {
      intent: 'void',
      id: receipt.id,
      reason: 'Recorded in error',
      month: r.month,
      currency: 'PKR',
      version: latest.version,
      submissionId: latest.submissionId,
    };
    await assert.rejects(changeFunding(owner, { ...cancel, reason: ' ' }, refresh), denied(400));
    const result = await changeFunding(owner, cancel, refresh);
    assert.deepEqual(await changeFunding(owner, cancel, refresh), result);
    await assert.rejects(changeFunding(owner, body, refresh), denied(409));
    const feb = await officeLedger(owner, r.month, refresh);
    assert.equal(feb.entries.length, 2);
    assert.equal(feb.transferCount, 1);
    assert.equal(feb.entries.find((x) => x.id === receipt.id).voidReason, cancel.reason);
    assert.equal((await officeLedger(owner, month, refresh)).remainingMinor, 700050);
    await assert.rejects(changeFunding(owner, input(march), refresh), denied(409));
  });

  await t.test(
    'legacy amounts are never converted, mixed totals withheld, team remains available',
    async () => {
      const cost = {
        ...stores.expenses.get('utilities'),
        $id: 'prior',
        spentOn: '2024-01-10',
        currency: 'GBP',
      };
      stores.expenses.set(cost.$id, cost);
      const prior = await buildLedger(owner, month);
      assert.equal(prior.previousCurrency, true);
      assert.equal(prior.remainingMinor, 700050);
      cost.spentOn = '2024-03-04';
      await assert.rejects(buildLedger(owner, month), denied(409));
      const deniedReport = await executiveReport(owner, refresh, 'today', when);
      assert.equal(deniedReport.finance.state, 'unavailable');
      assert.equal(deniedReport.total, 3);
      cost.currency = 'PKR';
      cost.voidedAt = '2024-03-11T08:00:00.000Z';
      assert.equal((await buildLedger(owner, month)).remainingMinor, 700050);
      delete process.env.CRM_OFFICE_FUNDING_ENABLED;
      const disabled = await executiveReport(owner, refresh, 'today', when);
      assert.equal(disabled.finance.state, 'disabled');
      assert.equal(disabled.finance.spentMinor, 1300000);
      assert.ok(!('cash' in disabled.finance));
      await assert.rejects(officeLedger(owner, month, refresh), denied(404));
      process.env.CRM_OFFICE_CURRENCY = 'GBP';
      assert.equal((await executiveReport(owner, refresh, 'today', when)).finance.state, 'legacy');
    },
  );
});
