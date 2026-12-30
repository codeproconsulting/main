// Metadata only. The target must already contain the private CRM expense register.
// Do not create a database, change permissions, or replay an unconfirmed write.
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
import { api, loadEnvironment, q } from './appwrite-client.mjs';
import { schema } from './appwrite-schema.mjs';
import { checkStaffSchema } from './check-staff-schema.mjs';

const name = 'office_funding';
const definition = schema[name];
const idPattern = /^[A-Za-z0-9][A-Za-z0-9_.-]{0,35}$/;

export async function prepareFunding({ database, currency, apply = false, request = api, wait = delay }) {
  if (currency !== 'PKR' || typeof database !== 'string' || !idPattern.test(database)) {
    throw Error('Confirm the PKR target first.');
  }
  const root = '/databases/' + encodeURIComponent(database);
  const info = await request(root, 'GET');
  if (info?.$id !== database || info.enabled !== true) throw Error('Unexpected database.');
  const finance = await checkStaffSchema({ database, groups: ['finance'], request });
  // Campaign reporting is optional and independent of the cash balance.
  if (
    finance.length !== 2 ||
    finance.some((r) =>
      r.issues.some((issue) => r.name !== 'expenses' || issue !== 'missing attribute marketing'),
    )
  ) {
    throw Error('Check the existing expense register and budget metadata.');
  }
  const base = root + '/collections/' + name;
  const inspect = async () => {
    const collection = await request(base, 'GET');
    if (
      collection?.$id !== name ||
      collection.enabled !== true ||
      collection.documentSecurity !== true ||
      !Array.isArray(collection.$permissions) ||
      collection.$permissions.length !== 0
    ) {
      throw Error('The funding collection is unavailable or not private.');
    }
  };
  try {
    await inspect();
  } catch (error) {
    if (error?.status !== 404) throw error;
    if (!apply) return 'missing';
    await request(root + '/collections', 'POST', {
      collectionId: name,
      name,
      enabled: true,
      documentSecurity: true,
      permissions: [],
    });
    await inspect();
  }

  async function inspectParts(kind) {
    const fields = kind === 'attributes';
    const expected = fields ? definition.fields : definition.indexes;
    const search = new URLSearchParams([['queries[]', q('limit', undefined, [100])]]);
    const page = await request(base + '/' + kind + '?' + search, 'GET');
    const items = page?.[kind];
    if (!Array.isArray(items) || items.length !== page.total || items.length > Object.keys(expected).length) {
      throw Error('Incomplete funding metadata.');
    }
    const seen = new Set();
    let pending = false;
    for (const item of items) {
      const key = item?.key;
      if (
        !Object.hasOwn(expected, key) ||
        seen.has(key) ||
        !['available', 'processing'].includes(item.status)
      ) {
        throw Error('Unexpected funding metadata.');
      }
      if (
        fields
          ? item.type !== 'string' ||
            item.required !== false ||
            item.array === true ||
            !Number.isSafeInteger(item.size) ||
            item.size < expected[key] ||
            (item.default != null && item.default !== '') ||
            item.format
          : item.type !== 'key' || JSON.stringify(item.attributes) !== JSON.stringify(expected[key])
      ) {
        throw Error('Review the funding definition.');
      }
      seen.add(key);
      if (item.status !== 'available') pending = true;
    }
    return { missing: Object.keys(expected).filter((k) => !seen.has(k)), pending };
  }

  // Check both kinds before making any additions to an existing collection.
  const attributes = await inspectParts('attributes');
  const indexes = await inspectParts('indexes');
  if (attributes.pending || indexes.pending) throw Error('Wait for the existing schema operation.');
  if (!apply && (attributes.missing.length || indexes.missing.length)) return 'missing';
  for (const [kind, plan] of [
    ['attributes', attributes],
    ['indexes', indexes],
  ]) {
    if (!plan.missing.length) continue;
    await inspect();
    for (const key of plan.missing) {
      if (kind === 'attributes') {
        await request(base + '/attributes/string', 'POST', {
          key,
          size: definition.fields[key],
          required: false,
          default: '',
        });
      } else {
        await request(base + '/indexes', 'POST', { key, type: 'key', attributes: definition.indexes[key] });
      }
    }
    for (let tick = 0; ; tick++) {
      const result = await inspectParts(kind);
      if (!result.pending && !result.missing.length) break;
      if (tick >= 59) throw Error('Check funding metadata before retrying.');
      await wait(1000);
    }
  }
  const confirmed = await checkStaffSchema({ database, groups: ['funding'], request });
  if (confirmed.length !== 1 || confirmed[0].issues.length) throw Error('Verify the funding register.');
  return 'ready';
}

async function main() {
  const args = process.argv.slice(2);
  if (args.length > 1 || (args.length && args[0] !== '--apply')) throw Error('Invalid option.');
  loadEnvironment();
  const result = await prepareFunding({
    database: process.env.APPWRITE_DATABASE_ID,
    currency: process.env.CRM_OFFICE_CURRENCY ?? 'PKR',
    apply: args.includes('--apply'),
  });
  if (result === 'missing') {
    console.log('Plan only. The private funding register needs additions. No changes made.');
    process.exitCode = 2;
  } else {
    console.log('Private CEO funding metadata verified. Activation and record checks are separate.');
  }
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(() => {
    console.error(
      'Could not verify the PKR funding schema. Check the existing database, access, private Finance metadata and pending changes before retrying.',
    );
    process.exitCode = 1;
  });
}
