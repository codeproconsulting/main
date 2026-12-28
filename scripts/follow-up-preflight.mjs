// Read-only. Query a configured target only when invoked directly. Return aggregates only.
import { pathToFileURL } from 'node:url';
import { api, loadEnvironment, q } from './appwrite-client.mjs';
import { canonicalTaskDue, inspectTaskDueFormats } from './task-due-preflight.mjs';
import { stages, closureStages } from '../app/admin/domain.ts';
import { officeToday } from '../app/admin/office-date.ts';

const openStages = stages.filter((stage) => !closureStages.includes(stage));
const validId = (value) => typeof value === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(value);
const required = (ok) => {
  if (!ok) throw Error('Unexpected page or count.');
};
const queryId = 'preflight-no-staff';
const select = (...fields) => q('select', undefined, fields);
const limit = (n) => q('limit', undefined, [n]);
const asc = (attribute) => q('orderAsc', attribute);
const ownerFilter = (owner) => (owner === undefined ? [] : [q('equal', 'owner', [owner])]);
const open = [q('equal', 'status', ['Open'])];

export function preflightOptions(args) {
  if (args.length > 1 || (args.length && !/^--limit=[1-9]\d{0,5}$/.test(args[0])))
    throw Error('Invalid limit.');
  const max = args.length ? Number(args[0].slice(8)) : 10000;
  if (max > 100000) throw Error('Invalid limit.');
  return max;
}

function dateKind(value) {
  if (value == null || value === '') return 'undated';
  if (canonicalTaskDue(value)) return 'canonical';
  if (
    typeof value === 'string' &&
    /T\d\d:\d\d:\d\dZ$/.test(value) &&
    canonicalTaskDue(value.slice(0, -1) + '.000Z')
  )
    return 'seconds';
  return 'other';
}

export async function followUpPreflight(read, max = 10000, now = Date.now(), delegation = false) {
  required(Number.isSafeInteger(max) && max >= 1 && max <= 100000);
  const asOf = new Date(Math.floor(now / 1000) * 1000).toISOString();
  const tomorrow = new Date(
    Date.parse(officeToday(new Date(now)) + 'T00:00:00+05:00') + 86400000,
  ).toISOString();
  const end = new Date(Date.parse(asOf) + 86400000).toISOString();
  async function page(collection, queries, take) {
    const result = await read(collection, [...queries, limit(take)]);
    required(Number.isSafeInteger(result.total) && result.total >= 0 && Array.isArray(result.documents));
    required(result.documents.length <= take && result.documents.length <= result.total);
    required(result.documents.every((item) => item && validId(item.$id)));
    return result;
  }
  const cursor = (id) => (id ? [q('cursorAfter', undefined, [id])] : []);
  const tasks = await inspectTaskDueFormats(async ({ cursor: last, limit: take }) => {
    const result = await page('tasks', [...open, asc('$id'), select('$id', 'dueAt'), ...cursor(last)], take);
    return result.documents;
  }, max);
  const reminders = {
    scanned: 0,
    canonical: 0,
    seconds: 0,
    other: 0,
    undated: 0,
    missingOwner: 0,
    invalidVersion: 0,
    duplicates: 0,
    truncated: false,
  };
  const seen = new Set();
  const active = [q('equal', 'stage', openStages)];
  let after = '',
    expected;
  while (reminders.scanned < max) {
    const take = Math.min(100, max - reminders.scanned);
    const result = await page(
      'leads',
      [
        ...active,
        asc('$id'),
        select('$id', 'stage', 'owner', 'version', 'duplicateOf', 'nextFollowUp'),
        ...cursor(after),
      ],
      take,
    );
    expected ??= result.total;
    required(result.documents.length === Math.min(take, expected - seen.size));
    for (const row of result.documents) {
      required(!seen.has(row.$id) && openStages.includes(row.stage));
      seen.add(row.$id);
      const kind = dateKind(row.nextFollowUp);
      reminders.scanned++;
      reminders[kind]++;
      if (kind !== 'undated') {
        if (typeof row.owner !== 'string') reminders.missingOwner++;
        if (!Number.isSafeInteger(row.version) || row.version < 1) reminders.invalidVersion++;
        if (row.duplicateOf) reminders.duplicates++;
      }
      after = row.$id;
    }
    if (expected === seen.size) break;
  }
  reminders.truncated = seen.size < expected;

  // Exercise the actual count and sort shapes with ID-only projections.
  // Use no real staff identifier, name or contact field in the query.
  let probes = 0;
  async function count(collection, queries) {
    const result = await page(collection, [...queries, select('$id')], 1);
    required(result.documents.length === Math.min(result.total, 1));
    probes++;
    return result.total;
  }
  const ranges = [
    ['0001-01-01T00:00:00.000Z', asOf],
    [asOf, tomorrow],
    [tomorrow, '9999-12-31T23:59:59.999Z'],
  ];
  let returnedDates = 0,
    returnedTasks = 0;
  for (const owner of [undefined, '', queryId]) {
    for (const [from, to] of ranges) {
      const base = [
        ...active,
        ...ownerFilter(owner),
        q('greaterThanEqual', 'nextFollowUp', [from]),
        q('lessThan', 'nextFollowUp', [to]),
      ];
      const total = await count('leads', base);
      if (owner === undefined) returnedDates += total;
      required(
        (await count('leads', [...base, asc('nextFollowUp'), asc('$id'), q('offset', undefined, [0])])) ===
          total,
      );
    }
  }
  for (const owner of [undefined, queryId]) {
    const base = [...open, ...ownerFilter(owner)];
    const all = await count('tasks', base);
    if (owner === undefined) returnedTasks = all;
    const due = await count('tasks', [...base, q('lessThanEqual', 'dueAt', [asOf])]);
    const future = await count('tasks', [
      ...base,
      q('greaterThan', 'dueAt', [asOf]),
      q('lessThanEqual', 'dueAt', [end]),
    ]);
    required(due + future <= all);
  }
  await page(
    'tasks',
    [
      ...open,
      ...ownerFilter(queryId),
      asc('$id'),
      select(
        '$id',
        'leadId',
        'owner',
        'status',
        'dueAt',
        ...(delegation ? ['delegatedFrom', 'delegatedTeam', 'delegatedAt', 'delegatedBy'] : []),
      ),
    ],
    1,
  );
  await page('leads', [q('equal', '$id', [queryId]), select('$id', 'owner', 'stage', 'teamId')], 1);
  const matchingCounts =
    tasks.scanned === returnedTasks && reminders.canonical + reminders.seconds === returnedDates;
  const ready =
    matchingCounts &&
    !reminders.truncated &&
    !tasks.truncated &&
    !tasks.other &&
    !reminders.other &&
    !reminders.missingOwner &&
    !reminders.invalidVersion &&
    !reminders.duplicates;
  return { ready, matchingCounts, reminders, tasks, probes: probes + 2, liveScan: true };
}

async function main() {
  const max = preflightOptions(process.argv.slice(2));
  loadEnvironment();
  const endpoint = new URL(process.env.APPWRITE_ENDPOINT);
  required(
    !endpoint.username &&
      !endpoint.password &&
      (endpoint.protocol === 'https:' ||
        (endpoint.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(endpoint.hostname))),
  );
  required(!!process.env.APPWRITE_DATABASE_ID);
  const base = '/databases/' + encodeURIComponent(process.env.APPWRITE_DATABASE_ID) + '/collections/';
  const report = await followUpPreflight(
    async (collection, queries) => {
      const params = new URLSearchParams();
      for (const item of queries) params.append('queries[]', item);
      return api(base + collection + '/documents?' + params, 'GET');
    },
    max,
    Date.now(),
    process.env.CRM_TASK_DELEGATION_ENABLED === 'true',
  );
  console.log(JSON.stringify(report));
  if (!report.ready) process.exitCode = 2;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  main().catch(() => {
    console.error('Read-only follow-up checks failed. Verify the limit, access and query support privately.');
    process.exitCode = 1;
  });
