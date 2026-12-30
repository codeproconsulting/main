// Optional deployment smoke test. Accept an already approved test session only.
// Never log errors, response bodies, headers, staff IDs, totals or session material.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

const approval = JSON.parse(
  readFileSync(new URL('../app/admin/staff-android-approved.json', import.meta.url)),
);
const endpoint = 'https://crm.proconsulting.uk/admin/mobile/v1/';
const supportedRoles = ['owner', 'admin', 'counselor', 'editor', 'publisher'];

export async function checkStaffSession({
  role,
  token,
  finance = false,
  installer = false,
  dashboard = false,
  emailDelivery = false,
  studio = false,
  request = fetch,
}) {
  const contentOnly = role === 'editor' || role === 'publisher';
  if (
    (contentOnly && (!studio || finance || dashboard || emailDelivery)) ||
    !supportedRoles.includes(role) ||
    typeof token !== 'string' ||
    !/^[A-Za-z0-9_-]{40,2048}$/.test(token)
  )
    return { ok: false, stage: 'input' };
  let stage = 'identity';
  async function read(path, expected = 200) {
    stage = path.split('?')[0];
    const headers = { Authorization: 'Bearer ' + token, Accept: 'application/json' };
    const options = { headers, redirect: 'error', signal: AbortSignal.timeout(30000) };
    if (path === 'leads') {
      // This endpoint only searches. It accepts filters in a POST body.
      headers['Content-Type'] = 'application/json';
      options.method = 'POST';
      options.body = JSON.stringify({ q: '', page: 1, stage: '', priority: '' });
    }
    if (path.startsWith('finance')) {
      headers['X-CRM-Finance-Client'] = 'currency-aware-v1';
      headers['X-CRM-Finance-Currency'] = 'PKR';
    }
    const response = await request(endpoint + path, options);
    const json = /^application\/json\b/i.test(response.headers.get('content-type') || '');
    const cache = response.headers.get('cache-control') || '';
    if (
      response.status !== expected ||
      !json ||
      !/\bprivate\b/i.test(cache) ||
      !/\bno-store\b/i.test(cache)
    ) {
      await response.body?.cancel();
      throw Error();
    }
    if (expected !== 200) {
      await response.body?.cancel();
      return;
    }
    return response.json();
  }
  try {
    const id = await read('identity');
    if (id?.role !== role || typeof id.staffId !== 'string' || !id.staffId) throw Error();
    const workspace = await read('workspace');
    if (
      workspace?.viewer?.role !== role ||
      workspace.viewer.staffId !== id.staffId ||
      !Array.isArray(workspace.leads)
    )
      throw Error();
    if (
      contentOnly &&
      (workspace.contentOnly !== true ||
        workspace.totalLeads !== 0 ||
        workspace.leads.length !== 0 ||
        !Array.isArray(workspace.tasks) ||
        workspace.tasks.length !== 0)
    )
      throw Error();
    if (studio) {
      const denied = role === 'counselor';
      const desk = await read('article-desk', denied ? 403 : 200);
      if (!denied) {
        const states = ['archived', 'draft', 'published', 'review', 'scheduled'];
        if (
          desk?.partial !== false ||
          desk.publisher !== (role !== 'editor') ||
          !Array.isArray(desk.groups) ||
          !Number.isSafeInteger(desk.total) ||
          desk.total < 0 ||
          !Number.isFinite(Date.parse(desk.asOf)) ||
          typeof desk.filters !== 'boolean' ||
          !isDeepStrictEqual(desk.groups.map((g) => g.status).sort(), states) ||
          desk.groups.some(
            (g) =>
              !Number.isSafeInteger(g.count) ||
              g.count < 0 ||
              !Array.isArray(g.items) ||
              g.items.length !== (['archived', 'published'].includes(g.status) ? 0 : Math.min(g.count, 3)) ||
              g.items.some((row) => !row.id || row.status !== g.status || 'body' in row || 'metadata' in row),
          ) ||
          desk.groups.reduce((n, g) => n + g.count, 0) !== desk.total
        )
          throw Error();
      }
      const library = await read('articles?page=1', denied ? 403 : 200);
      if (
        !denied &&
        (library?.page !== 1 ||
          !Array.isArray(library.articles) ||
          library.total !== desk.total ||
          library.filterAvailable !== desk.filters ||
          library.articles.some((row) => 'body' in row || 'metadata' in row) ||
          (role === 'editor' && library.bulkArchiveAvailable))
      )
        throw Error();
    }
    if (!contentOnly)
      for (const [route, field] of [
        ['leads', 'leads'],
        ['follow-ups?page=1', 'tasks'],
        ['appointments?page=1', 'appointments'],
        ['applications?page=1', 'applications'],
      ]) {
        const result = await read(route);
        if (!Array.isArray(result?.[field])) throw Error();
      }
    const info = await read('staff-release');
    if (
      info?.schema !== 1 ||
      !(isDeepStrictEqual(info.release, approval) || (!installer && info.release === null))
    )
      throw Error();
    if (emailDelivery) {
      const allowed = role === 'owner' || role === 'admin';
      if (workspace.emailDeliveryAvailable !== allowed) throw Error();
      for (const view of ['outbox', 'events']) {
        const result = await read('email-delivery?view=' + view, allowed ? 200 : 403);
        if (!allowed) continue;
        if (
          result?.staffId !== id.staffId ||
          result.role !== role ||
          result.view !== view ||
          result.filter !== 'all' ||
          result.page !== 1 ||
          !Number.isSafeInteger(result.total) ||
          result.total < 0 ||
          !Array.isArray(result[view]) ||
          result[view].length !== Math.min(25, result.total) ||
          !Array.isArray(result.queueCounts) ||
          result.queueCounts.length !== 6 ||
          !Array.isArray(result.eventCounts) ||
          result.eventCounts.length !== 3 ||
          [...result.queueCounts, ...result.eventCounts].some(
            (item) => !Number.isSafeInteger(item.total) || item.total < 0,
          ) ||
          result.outbox.some(
            (row) =>
              row.status === 'accepted' &&
              (row.history === null ||
                !row.providerId ||
                row.history.some((event) => event.providerId !== row.providerId)),
          ) ||
          /"(?:payload|to|recipientKey|noticeId|documentLeadId|documentCaseId|subject|text)"\s*:/.test(
            JSON.stringify(result),
          )
        )
          throw Error();
      }
    }
    if (finance) {
      if (role === 'owner') {
        const monthly = await read('finance');
        if (monthly?.currency !== 'PKR' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(monthly.month)) throw Error();
        const year = monthly.month.slice(0, 4);
        const annual = await read('finance-year?year=' + year);
        if (annual?.currency !== 'PKR' || annual.year !== year || !Array.isArray(annual.months))
          throw Error();
      } else {
        await read('finance', 403);
        await read('finance-year', 403);
      }
    }
    if (dashboard) {
      const authorized = role === 'admin' || role === 'owner';
      const positive = (n) => Number.isSafeInteger(n) && n >= 0;
      let today;
      for (const period of ['today', 'month']) {
        const r = await read('executive?period=' + period, authorized ? 200 : 403);
        if (!authorized) continue;
        if (
          r?.staffId !== id.staffId ||
          r.role !== role ||
          r.period !== period ||
          !/^\d{4}-(0[1-9]|1[0-2])-\d{2}$/.test(r.today) ||
          ![r.total, r.added, r.unassigned].every(positive) ||
          !Array.isArray(r.team) ||
          !r.activityAvailable ||
          !r.assignmentsAvailable ||
          !r.consultationsAvailable ||
          (role === 'admin' && 'finance' in r)
        )
          throw Error();
        if (role === 'owner') {
          const cash = r.finance?.cash;
          if (
            r.finance?.state !== 'ready' ||
            cash?.currency !== 'PKR' ||
            cash.through !== r.today ||
            cash.month !== r.today.slice(0, 7) ||
            'entries' in cash ||
            'submissionId' in cash ||
            ![cash.spentMinor, cash.receivedMinor, cash.transferCount].every(positive) ||
            !Number.isSafeInteger(cash.openingMinor) ||
            !Number.isSafeInteger(cash.remainingMinor) ||
            cash.openingMinor + cash.receivedMinor - cash.spentMinor !== cash.remainingMinor
          )
            throw Error();
          today = cash;
        }
      }
      if (role === 'owner') {
        const query = '?month=' + today.month;
        const ledger = await read('finance-funding' + query);
        if (
          ![
            'currency',
            'month',
            'through',
            'openingMinor',
            'receivedMinor',
            'spentMinor',
            'remainingMinor',
            'transferCount',
            'budgetMinor',
            'previousCurrency',
          ].every((key) => ledger?.[key] === today[key]) ||
          !Array.isArray(ledger.entries)
        )
          throw Error();
        const active = ledger.entries.filter((item) => !item.voidedAt);
        if (
          active.length !== today.transferCount ||
          active.reduce((sum, item) => sum + item.amountMinor, 0) !== today.receivedMinor
        )
          throw Error();
        const expenses = await read('finance' + query);
        if (
          !expenses?.fundingAvailable ||
          !expenses.marketingAvailable ||
          expenses.currency !== 'PKR' ||
          expenses.month !== today.month ||
          !Array.isArray(expenses.expenses) ||
          !Array.isArray(expenses.totals) ||
          expenses.expenses.reduce(
            (sum, item) =>
              item.voidedAt || item.spentOn > today.through ? sum : sum + Number(item.amountMinor),
            0,
          ) !== today.spentMinor
        )
          throw Error();
        const marketing = await read('finance-marketing' + query);
        if (
          marketing?.currency !== 'PKR' ||
          marketing.month !== today.month ||
          !positive(marketing.totalMinor) ||
          expenses.totals.find((x) => x.category === 'Marketing')?.amountMinor !== marketing.totalMinor
        )
          throw Error();
      } else {
        await read('finance-funding', 403);
        await read('finance-marketing', 403);
      }
    }
    const last = await read('identity');
    if (last?.staffId !== id.staffId || last.role !== role) throw Error();
    return { ok: true, installer: info.release !== null, finance };
  } catch {
    return { ok: false, stage };
  }
}

async function main() {
  const [role, ...flags] = process.argv.slice(2);
  if (
    process.stdin.isTTY ||
    !supportedRoles.includes(role) ||
    flags.some(
      (f) => !['--finance', '--installer', '--dashboard', '--email-delivery', '--studio'].includes(f),
    )
  )
    throw Error();
  let value = '';
  for await (const part of process.stdin) {
    if (part.length + value.length > 2050) throw Error();
    value += part.toString('utf8');
  }
  const result = await checkStaffSession({
    role,
    token: value.trim(),
    installer: flags.includes('--installer'),
    finance: flags.includes('--finance'),
    dashboard: flags.includes('--dashboard'),
    emailDelivery: flags.includes('--email-delivery'),
    studio: flags.includes('--studio'),
  });
  if (result.ok) {
    console.log(
      'Staff reads passed for ' +
        role +
        '. Installer ' +
        (result.installer ? 'approved' : 'off') +
        '. Finance ' +
        (result.finance ? 'verified' : 'skipped') +
        '. Dashboard ' +
        (flags.includes('--dashboard') ? 'verified' : 'skipped') +
        '. Email report ' +
        (flags.includes('--email-delivery') ? 'verified' : 'skipped') +
        '. Studio ' +
        (flags.includes('--studio') ? 'verified' : 'skipped') +
        '.',
    );
  } else {
    console.error('Staff read check stopped at ' + result.stage + '. No response data retained.');
    process.exitCode = 1;
  }
}
if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1]))
  main().catch(() => {
    console.error(
      'Use owner, admin or counselor with optional --installer, --finance, --dashboard, --email-delivery and --studio. Editors and publishers require --studio and optionally --installer only. Supply an approved test session via a secure pipe.',
    );
    process.exitCode = 1;
  });
