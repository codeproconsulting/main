import { createRemoteJWKSet, jwtVerify } from 'jose';

const issuer = 'https://token.actions.githubusercontent.com';
const keys = createRemoteJWKSet(new URL(issuer + '/.well-known/jwks'), {
  timeoutDuration: 5000,
  cooldownDuration: 30000,
});

export const services = {
  website: {
    originalPort: 3000,
    host: 'proconsulting.uk',
    branch: 'main',
    ports: { blue: 3110, green: 3111 },
    control: 3190,
    surface: 'website',
  },
  crm: {
    originalPort: 3001,
    host: 'crm.proconsulting.uk',
    branch: 'crm-production',
    ports: { blue: 3120, green: 3121 },
    control: 3191,
    surface: 'dashboard',
  },
};
export const repository = 'codeproconsulting/main';
export const ownerId = '264601047';
export const repositoryId = '1222281986';
export const workflowPath = '.github/workflows/delivery.yml';
export const route = '/_pc/delivery/v1';
export const isCommit = (value) => typeof value === 'string' && /^[0-9a-f]{40}$/.test(value);
export const isSlot = (value) => value === 'blue' || value === 'green';
export const decimal = (value) => typeof value === 'string' && /^[1-9][0-9]{0,19}$/.test(value);

export function settings(service, repositoryId) {
  if (!Object.hasOwn(services, service) || !decimal(repositoryId)) throw Error('Invalid service configuration');
  const spec = services[service];
  return {
    ...spec,
    service,
    repositoryId,
    audience: 'https://' + spec.host + route,
    root: '/srv/proconsulting-delivery/' + service,
  };
}

// Bind the verified identity to one repository, workflow file, event, branch and exact commit.
// No input chosen by an HTTP caller specifies a repository, command or deployment path.
export async function authenticate(bearer, config, keySet = keys) {
  if (typeof bearer !== 'string' || bearer.length > 10000 || !/^Bearer [A-Za-z0-9_\-.]+$/.test(bearer))
    throw Error('Missing identity');
  const { payload: p } = await jwtVerify(bearer.slice(7), keySet, {
    algorithms: ['RS256'],
    issuer,
    audience: config.audience,
    requiredClaims: ['exp', 'sub', 'jti', 'nbf', 'iat'],
    maxTokenAge: '5m',
    clockTolerance: 5,
  });
  const ref = 'refs/heads/' + config.branch;
  if (
    p.repository_id !== config.repositoryId ||
    p.repository_owner_id !== ownerId ||
    p.repository !== repository ||
    p.aud !== config.audience ||
    p.ref !== ref ||
    p.ref_type !== 'branch' ||
    !['push', 'workflow_dispatch'].includes(p.event_name) ||
    p.workflow_ref !== repository + '/' + workflowPath + '@' + ref ||
    p.workflow_sha !== p.sha ||
    p.runner_environment !== 'github-hosted' ||
    !isCommit(p.sha) ||
    !decimal(p.run_id) ||
    !decimal(p.run_attempt) ||
    (p.job_workflow_ref !== undefined && p.job_workflow_ref !== p.workflow_ref) ||
    (p.job_workflow_sha !== undefined && p.job_workflow_sha !== p.sha) ||
    p.environment !== undefined ||
    p.exp <= p.iat ||
    p.exp - p.iat > 600
  )
    throw Error('Unexpected deployment identity');
  return { sha: p.sha, run: p.run_id + '-' + p.run_attempt };
}
