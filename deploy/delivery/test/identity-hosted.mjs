import { authenticate, repositoryId, settings } from '../identity.mjs';
import { requestIdentity } from '../trigger.mjs';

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
  console.log('GitHub signed job identity verified with the test audience.');
} catch {
  console.error('Identity rehearsal stopped during ' + phase + '.');
  process.exitCode = 1;
}
