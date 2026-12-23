import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import { generateKeyPair, SignJWT } from 'jose';
import { authenticate, settings, route, ownerId, repository, workflowPath } from '../identity.mjs';
import { listener } from '../http.mjs';
import { validatePaths } from '../boundary.mjs';

const website = settings('website', '1'),
  crm = settings('crm', '1');
const sha = 'a'.repeat(40);
function claims(config) {
  const ref = 'refs/heads/' + config.branch;
  return {
    repository,
    repository_id: config.repositoryId,
    repository_owner_id: ownerId,
    ref,
    sha,
    ref_type: 'branch',
    runner_environment: 'github-hosted',
    event_name: 'push',
    workflow_ref: repository + '/' + workflowPath + '@' + ref,
    workflow_sha: sha,
    run_id: '12',
    run_attempt: '1',
    sub: 'repo:' + repository + ':ref:' + ref,
    jti: randomUUID(),
    iss: 'https://token.actions.githubusercontent.com',
    aud: config.audience,
  };
}
const keys = await generateKeyPair('RS256');
async function proof(config, overrides = {}, signer = keys.privateKey) {
  const now = Math.floor(Date.now() / 1000);
  const payload = { ...claims(config), iat: now, nbf: now - 1, exp: now + 240, ...overrides };
  const signed = await new SignJWT(payload).setProtectedHeader({ alg: 'RS256' }).sign(signer);
  return 'Bearer ' + signed;
}
test('each service only accepts the signed identity for its own delivery job', async () => {
  for (const config of [website, crm]) {
    const bearer = await proof(config);
    assert.deepEqual(await authenticate(bearer, config, keys.publicKey), { run: '12-1', sha });
    const manual = await proof(config, {
      event_name: 'workflow_dispatch',
      run_attempt: '2',
      job_workflow_ref: claims(config).workflow_ref,
      job_workflow_sha: sha,
    });
    assert.deepEqual(await authenticate(manual, config, keys.publicKey), { run: '12-2', sha });
    await assert.rejects(authenticate(bearer, config === website ? crm : website, keys.publicKey));
    await assert.rejects(authenticate(bearer, config, (await generateKeyPair('RS256')).publicKey));
  }
  assert.throws(() => settings('constructor', '1'));
  assert.throws(() => settings('crm', ''));
});

test('PR, cross-repository, delegated, expired and ambiguous identities are refused', async () => {
  const now = Math.floor(Date.now() / 1000);
  const invalid = [
    { repository: 'other/repo' },
    { repository_owner_id: '2' },
    { repository_id: '123' },
    { ref: 'refs/heads/crm-workspace' },
    { ref_type: 'tag' },
    { workflow_ref: 'other' },
    { event_name: 'pull_request_target' },
    { event_name: 'pull_request' },
    { event_name: 'workflow_run' },
    { runner_environment: 'self-hosted' },
    { workflow_sha: 'b'.repeat(40) },
    { job_workflow_ref: 'another' },
    { job_workflow_sha: 'b'.repeat(40) },
    { environment: 'unexpected' },
    { iss: 'https://other.example.invalid' },
    { aud: [crm.audience, website.audience] },
    { exp: now - 10 },
    { exp: now + 900 },
    { iat: now - 360 },
    { nbf: now + 120 },
    { jti: undefined },
    { sub: undefined },
    { run_id: '0' },
    { run_attempt: 1 },
    { sha: 'HEAD', workflow_sha: 'HEAD' },
  ];
  for (const patch of invalid) await assert.rejects(authenticate(await proof(crm, patch), crm, keys.publicKey));
  for (const invalid of [null, undefined, '', 'bad', 'Bearer ' + '.'.repeat(11000)])
    await assert.rejects(authenticate(invalid, crm, keys.publicKey));
});

test('authenticated empty POST can submit work, authenticated GET can only query its own run', async (t) => {
  const calls = [];
  let state = 'starting';
  const server = listener(
    crm,
    {
      request(job, submit) {
        calls.push({ job, submit });
        return state;
      },
    },
    (value, config) => authenticate(value, config, keys.publicKey),
  );
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const base = 'http://127.0.0.1:' + server.address().port + route;
  const authorization = await proof(crm);
  const ask = (method = 'POST', data = {}, suffix = '') =>
    fetch(base + suffix, { method, headers: { authorization }, ...data });
  assert.equal((await ask('POST', { headers: {} })).status, 403);
  assert.equal((await ask('POST', { headers: { authorization: await proof(website) } })).status, 403);
  assert.equal((await ask('GET', {}, '?other')).status, 404);
  assert.equal((await ask('DELETE')).status, 404);
  assert.equal((await ask('POST', { body: '{}' })).status, 400);
  assert.equal(calls.length, 0);
  const response = await ask();
  assert.equal(response.status, 202);
  assert.match(response.headers.get('cache-control'), /no-store/);
  assert.deepEqual(await response.json(), { state: 'starting' });
  for (const [name, code] of Object.entries({
    busy: 429,
    paused: 409,
    unknown: 404,
    stale: 409,
    running: 202,
    unchanged: 200,
    failed: 422,
    recovery_required: 503,
    rolled_back: 422,
    deployed: 200,
  })) {
    state = name;
    const status = await ask('GET');
    assert.equal(status.status, code);
    assert.deepEqual(await status.json(), { state: name });
  }
  assert.equal(calls.filter((c) => c.submit).length, 1);
  assert.ok(calls.every((c) => c.job.sha === sha && c.job.run === '12-1'));
});

test('the tracked tree guard checks paths excluded by sparse checkout, independent of case', () => {
  validatePaths(
    [
      'app/main.ts',
      'app/education/lib/applicants.server.ts',
      '.env.example',
      'deploy/env.example',
      'public/Logo_main.png',
      '',
    ].join('\0'),
  );
  for (const name of [
    'data/anything',
    'other/applicants.json.new',
    'migration-reports/sample',
    'x/.env',
    '.env.local',
    'public/Enquiries.CSV',
    'app/private.jks',
    'public/key.p12',
    'scripts/.npmrc',
    'id_ed25519',
    'other/backup.sql',
  ]) {
    assert.throws(() => validatePaths('app/routes.ts\0' + name + '\0'));
  }
});
