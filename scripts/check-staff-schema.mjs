// Read-only discovery. Only schema metadata is requested. Never reads documents,
// prints endpoint details, changes a collection or assumes a missing feature is safe.
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { api, loadEnvironment, q } from './appwrite-client.mjs';
import { schema } from './appwrite-schema.mjs';

export const staffGroups = {
  workspace: [
    'staff',
    'crm_teams',
    'leads',
    'tasks',
    'activities',
    'locks',
    'appointments',
    'cases',
    'notifications',
    'consultations',
  ],
  finance: ['expenses', 'expense_budgets'],
  funding: ['office_funding'],
  documents: ['documents', 'document_version_chains'],
  studio: ['posts', 'revisions', 'media', 'content_sources', 'article_recovery'],
};
async function list(path, kind, request) {
  const values = [];
  const keys = new Set();
  for (let page = 0; page < 32; page++) {
    const search = new URLSearchParams();
    search.append('queries[]', q('limit', undefined, [100]));
    if (values.length) search.append('queries[]', q('offset', undefined, [values.length]));
    const result = await request(path + '/' + kind + '?' + search, 'GET');
    const items = result?.[kind];
    if (!Array.isArray(items) || !Number.isSafeInteger(result.total) || result.total < 0)
      throw Error('Unexpected schema response');
    for (const item of items) {
      if (!item?.key || keys.has(item.key)) throw Error('Incomplete schema response');
      keys.add(item.key);
      values.push(item);
    }
    if (values.length === result.total) return new Map(values.map((item) => [item.key, item]));
    if (!items.length || values.length > result.total) break;
  }
  throw Error('Incomplete schema response');
}
export async function checkStaffSchema({ database, request = api, groups = ['workspace', 'finance'] }) {
  if (
    !database ||
    !Array.isArray(groups) ||
    !groups.length ||
    groups.some((name) => name !== 'all' && !Object.hasOwn(staffGroups, name))
  )
    throw Error('Invalid schema check settings');
  const names = groups.includes('all')
    ? Object.keys(schema)
    : [...new Set(groups.flatMap((g) => staffGroups[g]))];
  const results = [];
  for (const name of names) {
    const base = '/databases/' + encodeURIComponent(database) + '/collections/' + name;
    const definition = schema[name];
    const issues = [];
    let phase = 'collection';
    try {
      const collection = await request(base, 'GET');
      if (
        collection?.enabled !== true ||
        collection?.documentSecurity !== true ||
        !Array.isArray(collection?.$permissions) ||
        collection.$permissions.length
      )
        issues.push('disabled or non-private');
      phase = 'metadata';
      const [attributes, indexes] = await Promise.all([
        list(base, 'attributes', request),
        list(base, 'indexes', request),
      ]);
      for (const [key, expected] of Object.entries(definition.fields)) {
        const field = attributes.get(key);
        if (!field) {
          issues.push('missing attribute ' + key);
          continue;
        }
        const type = typeof expected === 'number' ? 'string' : expected;
        if (
          field.status !== 'available' ||
          field.type !== type ||
          field.array === true ||
          (name === 'expenses' && (key.startsWith('receipt') || key === 'marketing' || key === 'reference') && field.required === true) ||
          (name === 'office_funding' && (field.required === true || (field.default != null && field.default !== '') || !!field.format)) ||
          (type === 'string' && (!Number.isSafeInteger(field.size) || field.size < expected))
        )
          issues.push('review attribute ' + key);
        if (
          ((name === 'notifications' && key === 'read') || (name === 'media' && key === 'published')) &&
          field.default !== false
        )
          issues.push('review default ' + key);
      }
      for (const [key, expected] of Object.entries(definition.indexes)) {
        const index = indexes.get(key);
        if (!index) {
          issues.push('missing index ' + key);
          continue;
        }
        const attributes = Array.isArray(expected) ? expected : expected.attributes;
        if (
          index.status !== 'available' ||
          index.type !== (Array.isArray(expected) ? 'key' : expected.type) ||
          JSON.stringify(index.attributes) !== JSON.stringify(attributes)
        )
          issues.push('review index ' + key);
      }
    } catch (error) {
      const status = error?.status;
      const problem =
        phase === 'collection' && status === 404
          ? 'collection unavailable'
          : [401, 403].includes(status)
            ? 'metadata access denied'
            : 'metadata incomplete';
      results.push({ name, issues: [...issues, problem] });
      // Identical permission failures on every table do not help the operator.
      if ([401, 403].includes(status)) break;
      continue;
    }
    results.push({ name, issues });
  }
  return results;
}
async function main() {
  const args = process.argv.slice(2);
  if (args.some((a) => !a.startsWith('--group='))) throw Error('Invalid option');
  loadEnvironment();
  const results = await checkStaffSchema({
    database: process.env.APPWRITE_DATABASE_ID,
    groups: args.length ? args.map((a) => a.slice(8)) : undefined,
  });
  for (const { name, issues } of results) console.log(name + ' · ' + (issues.join(', ') || 'metadata ready'));
  if (results.some((r) => r.issues.length)) process.exitCode = 1;
}
if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1]))
  main().catch(() => {
    console.error(
      'Read-only Staff schema check unavailable. Verify configuration and use --group=workspace, finance, funding, documents, studio or all.',
    );
    process.exitCode = 1;
  });
