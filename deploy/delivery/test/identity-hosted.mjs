import { authenticate, repositoryId, route, settings } from '../identity.mjs';
import { requestIdentity } from '../trigger.mjs';
import { listener } from '../http.mjs';
import { once } from 'node:events';

// The audience is deliberately unusable by either live receiver. This check is
// restricted to review branches, and never contacts the production domains.
const branch = process.env.GITHUB_REF_NAME;
if (!['release-delivery', 'crm-workspace'].includes(branch)) throw Error('Review branch required');
const audience = 'urn:proconsulting:ci:identity';
const config = { ...settings('website', repositoryId), branch, audience };
let phase = 'request';
try {
  const bearer = await requestIdentity(audience);
  phase = 'verification';
  const result = await authenticate(bearer, config);
  phase = 'run binding';
  if (
    result.sha !== process.env.GITHUB_SHA ||
    result.run !== process.env.GITHUB_RUN_ID + '-' + process.env.GITHUB_RUN_ATTEMPT
  )
    throw Error();
  // Rehearse the actual transport and issuer validation against an in-memory
  // recorder. There is no deployment adapter and the port is loopback only.
  phase = 'loopback';
  let submissions = 0;
  const server = listener(config, {
    request(job, submit) {
      if (job.sha !== result.sha || job.run !== result.run) return 'unknown';
      if (submit) submissions++;
      return submit ? 'starting' : 'unchanged';
    },
  });
  try {
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const url = 'http://127.0.0.1:' + server.address().port + route;
    for (const [method, status, expected] of [
      ['POST', 202, 'starting'],
      ['GET', 200, 'unchanged'],
    ]) {
      const response = await fetch(url, {
        method,
        headers: { Authorization: bearer },
        redirect: 'error',
        signal: AbortSignal.timeout(8000),
      });
      if (response.status !== status || (await response.json()).state !== expected) throw Error();
    }
    if (submissions !== 1) throw Error();
  } finally {
    server.close();
  }
  console.log('GitHub signed identity verified for submission and polling with the test audience.');
} catch {
  console.error('Identity rehearsal stopped during ' + phase + '.');
  process.exitCode = 1;
}
