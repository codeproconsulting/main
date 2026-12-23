// Standalone. No checkout-provided packages, shell interpolation or long-lived VPS credentials.
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const hosts = { 'refs/heads/main': 'proconsulting.uk', 'refs/heads/crm-production': 'crm.proconsulting.uk' };
const host = hosts[process.env.GITHUB_REF];
const destination = 'https://' + host + '/_pc/delivery/v1';
const options = () => ({ redirect: 'error', signal: AbortSignal.timeout(12000) });
let bearer,
  expires = 0;
export async function requestIdentity(audience) {
  const url = new URL(process.env.ACTIONS_ID_TOKEN_REQUEST_URL);
  if (
    url.protocol !== 'https:' ||
    !url.hostname.endsWith('.actions.githubusercontent.com') ||
    !process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN
  )
    throw Error();
  url.searchParams.set('audience', audience);
  const response = await fetch(url, {
    ...options(),
    headers: { Authorization: 'Bearer ' + process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN },
  });
  if (!response.ok) throw Error();
  const { value } = await response.json();
  if (typeof value !== 'string' || value.split('.').length !== 3) throw Error();
  return 'Bearer ' + value;
}
async function identity() {
  if (bearer && Date.now() < expires) return bearer;
  bearer = await requestIdentity(destination);
  expires = Date.now() + 120000;
  return bearer;
}
async function request(method) {
  const authorization = await identity();
  const res = await fetch(destination, { ...options(), method, headers: { Authorization: authorization } });
  if (!res.headers.get('content-type')?.startsWith('application/json')) throw Error();
  const { state } = await res.json();
  if (res.status === 200 && ['deployed', 'unchanged'].includes(state)) return state;
  if (res.status === 202 && ['starting', 'running'].includes(state)) return 'running';
  if (res.status === 429 && state === 'busy') return 'busy';
  if (
    [403, 404, 409, 422, 503].includes(res.status) &&
    ['denied', 'unknown', 'stale', 'paused', 'failed', 'rolled_back', 'recovery_required'].includes(state)
  )
    return state;
  throw Error();
}
async function run() {
  if (
    !host ||
    process.env.GITHUB_REPOSITORY !== 'codeproconsulting/main' ||
    !['push', 'workflow_dispatch'].includes(process.env.GITHUB_EVENT_NAME) ||
    !/^[a-f0-9]{40}$/.test(process.env.GITHUB_SHA)
  )
    throw Error();
  console.log('Verifying ' + host + ' at ' + process.env.GITHUB_SHA);
  const deadline = Date.now() + 29 * 60000;
  let accepted = false,
    errors = 0;
  while (Date.now() < deadline) {
    let state;
    try {
      state = await request(accepted ? 'GET' : 'POST');
      errors = 0;
    } catch {
      // A lost acknowledgement is safe to retry with the same GitHub run identity.
      if (++errors >= 4) throw Error();
      await sleep(5000);
      continue;
    }
    if (['deployed', 'unchanged'].includes(state)) {
      console.log('Production verified: ' + state);
      return;
    }
    if (!['running', 'busy'].includes(state)) {
      console.error('Release stopped: ' + state + '. Inspect the private delivery status on the VPS.');
      process.exitCode = 1;
      return;
    }
    if (!accepted && state === 'running') {
      accepted = true;
      console.log('VPS accepted the run. Waiting for deployment checks.');
    }
    await sleep(10000);
  }
  throw Error();
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  run().catch(() => {
    console.error(
      'Unable to confirm the deployment. Inspect VPS status before retrying. No automatic rollback is assumed.',
    );
    process.exitCode = 1;
  });
