// Narrow operator command. No document reads or database/collection creation.
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
import { api, loadEnvironment } from './appwrite-client.mjs';
import { schema } from './appwrite-schema.mjs';
import { checkStaffSchema } from './check-staff-schema.mjs';

const expected = schema.expenses.fields.marketing;
export async function prepareMarketing({ database, currency, apply = false, request = api, wait = delay }) {
  if (currency !== 'PKR') throw Error('Confirm the office PKR rollout first.');
  if (!database || !/^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,35}$/.test(database)) throw Error('Invalid database.');
  const read = async () => checkStaffSchema({ database, groups: ['finance'], request });
  const report = await read();
  if (report.length !== 2) throw Error('Incomplete Finance metadata.');
  const blocked = report.some((row) =>
    row.issues.some((issue) => !(row.name === 'expenses' && issue === 'missing attribute marketing')),
  );
  if (blocked) throw Error('Resolve Finance metadata issues first.');
  const path = '/databases/' + encodeURIComponent(database) + '/collections/expenses/attributes';
  if (report.some((row) => row.issues.length)) {
    if (!apply) return 'missing';
    await request(path + '/string', 'POST', {
      key: 'marketing',
      required: false,
      size: expected,
      default: '',
    });
  }
  // An ambiguous POST must never be repeated in this command. Read metadata
  // only until the expected string is available or the operator needs to check it.
  for (let i = 0; i < 60; i++) {
    const field = await request(path + '/marketing', 'GET');
    if (
      field?.key !== 'marketing' ||
      field.type !== 'string' ||
      field.required !== false ||
      field.array === true ||
      !Number.isSafeInteger(field.size) ||
      field.size < expected ||
      (field.default != null && field.default !== '') ||
      field.status === 'failed'
    )
      throw Error('Unexpected marketing metadata.');
    if (field.status === 'available') {
      if ((await read()).some((r) => r.issues.length)) throw Error('Check Finance metadata again.');
      return 'ready';
    }
    if (!apply) break;
    await wait(1000);
  }
  throw Error('Marketing attribute is not available yet.');
}
async function main() {
  const args = process.argv.slice(2);
  if (args.length > 1 || (args.length === 1 && args[0] !== '--apply')) throw Error('Unsupported option.');
  loadEnvironment();
  const result = await prepareMarketing({
    database: process.env.APPWRITE_DATABASE_ID,
    currency: process.env.CRM_OFFICE_CURRENCY ?? 'PKR',
    apply: args.includes('--apply'),
  });
  if (result === 'missing') {
    console.log(
      'Plan only. Missing one optional attribute on the private expenses collection, marketing (string, ' +
        expected +
        '). No changes made.',
    );
    process.exitCode = 2;
  } else
    console.log(
      'Finance metadata verified. The optional marketing attribute is available. Runtime activation is separate.',
    );
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(() => {
    console.error(
      'Could not verify the private PKR Finance schema. Check currency, permissions and pending attribute status. Inspect metadata before retrying any write.',
    );
    process.exitCode = 1;
  });
}
