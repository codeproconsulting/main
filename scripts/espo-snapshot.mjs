// One-shot, read-only Espo export. No Appwrite client, login cookie or writer is needed.
// The reviewed journal, export and mapping are local. Never print records or source errors.
import { constants } from 'node:fs';
import { open, link, unlink, lstat } from 'node:fs/promises';
import { basename, dirname, isAbsolute, join, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { isDeepStrictEqual as equal } from 'node:util';
import { privatePath } from './espo-sync.mjs';
import { readBounded, parseCsv } from './espo-lead-review.mjs';
import { csvRow, espoSource, sameWindow } from './espo-source.mjs';
import { prepareCatchup } from './espo-refresh.mjs';

const MB = 1024 * 1024;
const flags = /^(?:doNotCall|targetListIsOptedOut|(?:phoneNumber|emailAddress)Is(?:OptedOut|Invalid))$/i;
function check(ok, message = 'Invalid private Espo snapshot request') {
  if (!ok) throw Error(message);
}

function options(args) {
  const opts = { checkpoint: [] };
  const keys = ['baseline', 'mapping', 'journal', 'latest', 'checkpoint', 'out', 'expected-total'];
  for (let i = 0; i < args.length; i += 2) {
    const arg = args[i],
      key = arg.slice(2),
      value = args[i + 1];
    check(
      arg.startsWith('--') &&
        keys.includes(key) &&
        value &&
        (key === 'checkpoint' || !Object.hasOwn(opts, key)),
    );
    if (key === 'expected-total') {
      check(/^[1-9]\d{0,4}$/.test(value) && Number(value) <= 10000);
      opts[key] = Number(value);
    } else {
      check(isAbsolute(value) && resolve(value) === value);
      if (key === 'checkpoint') opts.checkpoint.push(value);
      else opts[key] = value;
    }
  }
  check(opts.baseline && opts.mapping && opts.journal && opts.latest && opts.checkpoint.length < 64);
  if (opts.out) check(basename(opts.out).endsWith('.csv') && opts['expected-total']);
  return opts;
}

async function inputs(opts) {
  const readSet = new Set();
  let bytes = 0;
  async function read(p, limit) {
    await privatePath(p);
    const st = await lstat(p),
      key = st.dev + '-' + st.ino;
    check(!readSet.has(key) && (bytes += st.size) <= 256 * MB);
    readSet.add(key);
    return new TextDecoder('utf-8', { fatal: true }).decode(await readBounded(p, limit));
  }
  if (opts.out) {
    await privatePath(dirname(opts.out), true);
    try {
      await lstat(opts.out);
      throw Error('Refuse to overwrite a previous snapshot');
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
  const baseline = await read(opts.baseline, 50 * MB);
  const checkpoints = [];
  for (const item of opts.checkpoint) checkpoints.push(await read(item, 50 * MB));
  const latest = await read(opts.latest, 50 * MB);
  const mapping = JSON.parse(await read(opts.mapping, 256 * 1024));
  const journal = await read(opts.journal, 16 * MB);
  return { baseline, checkpoints, latest, mapping, journal, bytes };
}

function exportedValue(field, record) {
  check(Object.hasOwn(record, field), 'Espo did not return every requested field');
  const value = record[field];
  if (value === null) return '';
  if (typeof value === 'string') {
    check(!value.includes('\0') && value.isWellFormed(), 'Invalid Espo text');
    return value;
  }
  // Espo exports unchecked contact flags as empty cells. Preserve true
  // restrictions explicitly. The catch-up review then blocks outreach.
  if (flags.test(field) && typeof value === 'boolean') return value ? '1' : '';
  if (['opportunityAmount', 'opportunityAmountConverted'].includes(field) && Number.isFinite(value))
    return String(value);
  throw Error('An API field cannot be represented safely in the Espo CSV');
}
function project(fields, record) {
  check(record && !record.deleted);
  return fields.map((field) => exportedValue(field, record));
}

async function savePrivate(output, csv) {
  const folder = dirname(output);
  const tmp = join(folder, '.snapshot-' + randomUUID() + '.part');
  const file = await open(
    tmp,
    constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL | constants.O_NOFOLLOW,
    0o600,
  );
  try {
    try {
      await file.writeFile(csv);
      await file.sync();
    } finally {
      await file.close();
    }
    // link fails if the operator or another comparison has used the same filename.
    await link(tmp, output);
  } finally {
    await unlink(tmp);
  }
  const handle = await open(folder, constants.O_RDONLY);
  try {
    await handle.sync();
  } finally {
    await handle.close();
  }
}

// Espo's list API may omit fields on a restricted role or shorten text.
// Never use a partial row, infer a date or substitute an earlier value.
export async function captureSnapshot(input, source, { expectedTotal, onProgress } = {}) {
  const verified = prepareCatchup(input);
  const [fields, ...previous] = parseCsv(input.latest);
  const idColumn = fields.indexOf('id');
  const before = new Map(previous.map((row) => [row[idColumn], row]));
  check(idColumn >= 0 && before.size === verified.summary.rows);
  const records = new Map();
  let bytes = Buffer.byteLength(csvRow(fields)) + 1;
  const first = await source.scanFields(fields, (record, id) => {
    const values = project(fields, record);
    check(id.id === values[idColumn] && !records.has(id.id));
    bytes += Buffer.byteLength(csvRow(values)) + 1;
    check(bytes <= 50 * MB && (input.bytes ?? 0) + bytes <= 256 * MB);
    records.set(id.id, values);
  });
  check(
    first.size === records.size &&
      first.size >= before.size &&
      first.size <= 10000 &&
      (expectedTotal === undefined || first.size === expectedTotal),
    'Lead count differs from the selected all-results total',
  );
  for (const id of before.keys()) check(first.has(id), 'Earlier source identity absent');
  onProgress?.({ phase: 'listed', rows: first.size });
  const changes = [];
  let clearedFields = 0,
    rowsWithClears = 0;
  for (const [id, row] of records) {
    const old = before.get(id);
    if (equal(row, old)) continue;
    changes.push(id);
    if (!old) continue;
    // Both API responses could agree because the role masks a field. Never
    // present previously populated cells that went blank as safe to apply.
    const blanks = old.filter((value, i) => value.trim() && !row[i].trim()).length;
    if (blanks) rowsWithClears++;
    clearedFields += blanks;
  }
  let confirmed = 0;
  // Only changes require extra detail reads. Compare the whole row, including
  // edits whose modifiedAt value was unchanged.
  for (const id of changes) {
    const detail = await source.read(first.get(id));
    check(equal(records.get(id), project(fields, detail)), 'Lead detail disagrees with the projected list');
    if (++confirmed % 100 === 0)
      onProgress?.({ phase: 'details', checked: confirmed, total: changes.length });
  }
  let compared = 0;
  const second = await source.scanFields(fields, (record, identity) => {
    check(equal(records.get(identity.id), project(fields, record)), 'Lead fields changed during export');
    compared++;
  });
  check(sameWindow(first, second) && compared === records.size, 'Lead population moved during export');
  const csv =
    [csvRow(fields), ...[...records.keys()].sort().map((id) => csvRow(records.get(id)))].join('\n') + '\n';
  check(bytes === Buffer.byteLength(csv));
  const next = prepareCatchup({
    ...input,
    checkpoints: [...(input.checkpoints ?? []), input.latest],
    latest: csv,
  });
  const s = next.summary;
  check(s.added + s.changed === confirmed && s.rows === compared);
  onProgress?.({ phase: 'verified', rows: compared });
  return {
    csv,
    report: {
      ...s,
      verifiedDetails: confirmed,
      fullScans: 2,
      clearedFields,
      rowsWithClears,
      requiresReview: s.contactRestrictions > 0 || clearedFields > 0,
    },
  };
}

export async function main(args, env = process.env, sourceFactory = espoSource, onProgress) {
  const opts = options(args);
  const input = await inputs(opts);
  const source = sourceFactory({ baseUrl: env.ESPO_API_BASE_URL, key: env.ESPO_API_KEY });
  const { csv, report } = await captureSnapshot(input, source, {
    expectedTotal: opts['expected-total'],
    onProgress,
  });
  if (opts.out) await savePrivate(opts.out, csv);
  return {
    mode: 'source-only',
    ...report,
    checkedPopulation: Boolean(opts['expected-total']),
    saved: Boolean(opts.out),
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2), process.env, espoSource, (p) => process.stderr.write(JSON.stringify(p) + '\n'))
    .then((report) => {
      console.log(JSON.stringify(report));
      if (report.requiresReview) process.exitCode = 2;
    })
    .catch(() => {
      console.error(
        'Espo snapshot stopped. Check private inputs, the current all-results total, API access, full fields and source stability. Keep previous exports. No CRM write was requested.',
      );
      process.exitCode = 1;
    });
}
