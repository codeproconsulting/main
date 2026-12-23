import { randomUUID } from 'node:crypto';
import { settings } from '../identity.mjs';
import { checkHealth, retry } from '../health.mjs';
import { writeFileSync } from 'node:fs';

const [action, port, sha] = process.argv.slice(2);
const config = settings(process.env.PC_SMOKE_SERVICE, '1');
if (process.env.GITHUB_ACTIONS !== 'true' || process.env.PC_REHEARSAL_PLATFORM !== 'github-hosted')
  throw Error('Hosted test only');
if (action === 'probe') {
  if (!/^[a-f0-9]{40}$/.test(sha) || !['3910', '3911', '3110', '3111', '3120', '3121'].includes(port))
    throw Error('Local test only');
  await retry(() => checkHealth(config, Number(port), sha), 20, 800);
} else {
  // One private pipe to a disposable fixture. No checked-in keys or log output.
  if (process.stdout.isTTY) throw Error('Redirect fixture to its private test file');
  const values = [];
  if (action === 'runtime' && config.service === 'crm') {
    values.push(
      'APPWRITE_ENDPOINT=https://fixture.invalid/v1',
      'DASHBOARD_URL=https://crm.proconsulting.uk',
      ...['APPWRITE_PROJECT_ID', 'APPWRITE_DATABASE_ID', 'APPWRITE_API_KEY', 'SESSION_SECRET'].map(
        (name) => name + '=' + randomUUID(),
      ),
    );
  }
  if (action === 'settings' && config.service === 'website')
    values.push('VITE_GHOST_API_URL=https://fixture.invalid', 'VITE_GHOST_CONTENT_API_KEY=' + randomUUID());
  writeFileSync(1, values.join('\n') + '\n');
}
