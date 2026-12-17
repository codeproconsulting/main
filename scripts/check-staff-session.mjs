// Optional deployment smoke test. Accept an already approved test session only.
// Never log errors, response bodies, headers, staff IDs, totals or session material.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

const approval = JSON.parse(readFileSync(new URL('../app/admin/staff-android-approved.json', import.meta.url)));
const endpoint = 'https://crm.proconsulting.uk/admin/mobile/v1/';
const supportedRoles = ['owner', 'counselor'];

export async function checkStaffSession({ role, token, finance = false, installer = false, request = fetch }) {
  if (!supportedRoles.includes(role) || typeof token !== 'string' || !/^[A-Za-z0-9_-]{40,2048}$/.test(token))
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
    if (path.startsWith('finance')) headers['X-CRM-Finance-Client'] = 'currency-aware-v1';
    const response = await request(endpoint + path, options);
    const json = /^application\/json\b/i.test(response.headers.get('content-type') || '');
    const cache = response.headers.get('cache-control') || '';
    if (response.status !== expected || !json || !/\bprivate\b/i.test(cache) || !/\bno-store\b/i.test(cache)) {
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
    if (workspace?.viewer?.role !== role || workspace.viewer.staffId !== id.staffId || !Array.isArray(workspace.leads))
      throw Error();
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
    if (info?.schema !== 1 || !(isDeepStrictEqual(info.release, approval) || (!installer && info.release === null)))
      throw Error();
    if (finance) {
      if (role === 'owner') {
        const monthly = await read('finance');
        if (monthly?.currency !== 'PKR' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(monthly.month)) throw Error();
        const year = monthly.month.slice(0, 4);
        const annual = await read('finance-year?year=' + year);
        if (annual?.currency !== 'PKR' || annual.year !== year || !Array.isArray(annual.months)) throw Error();
      } else {
        await read('finance', 403);
        await read('finance-year', 403);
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
  if (process.stdin.isTTY || !supportedRoles.includes(role) || flags.some((f) => !['--finance', '--installer'].includes(f)))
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
  });
  if (result.ok) {
    console.log('Staff reads passed for ' + role + '. Installer ' + (result.installer ? 'approved' : 'off') +
      '. Finance ' + (result.finance ? 'verified' : 'skipped') + '.');
  } else {
    console.error('Staff read check stopped at ' + result.stage + '. No response data retained.');
    process.exitCode = 1;
  }
}
if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1]))
  main().catch(() => {
    console.error('Use owner or counselor with optional --installer and --finance. Supply an approved test session via a secure pipe.');
    process.exitCode = 1;
  });
