import { constants } from 'node:fs';
import { lstat, mkdir, open, realpath, rename, unlink } from 'node:fs/promises';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { randomUUID } from 'node:crypto';
import { readBounded } from './espo-lead-review.mjs';
import { planEspoCsv } from './espo-lead-plan.mjs';
import { coordinatedImport, sameSource } from './espo-lead-import.mjs';
import { createImportJournal } from './espo-import-journal.mjs';
import { appwriteTarget } from './espo-target-review.mjs';
import { apiMapping, espoSource } from './espo-source.mjs';
import { bindingFor, checkBaseline, checkFollowUpCoverage, compareEspo } from './espo-delta.mjs';

const project = dirname(dirname(fileURLToPath(import.meta.url)));
const decode = (bytes) => new TextDecoder('utf-8', { fatal: true }).decode(bytes);
const invalid = () => {
  throw Error('Invalid sync settings or private inputs');
};
const stringify = (value) => JSON.stringify(value) + '\n';

function options(args, env) {
  const opts = { delimiter: 'comma' };
  const seen = new Set();
  for (let i = 0; i < args.length; i++) {
    const flag = args[i];
    if (seen.has(flag)) invalid();
    seen.add(flag);
    if (flag === '--apply') opts.apply = true;
    else if (['--file', '--mapping', '--api-map', '--state', '--delimiter'].includes(flag) && args[i + 1]) {
      opts[flag.slice(2)] = args[++i];
    } else invalid();
  }
  if (!['comma', 'semicolon', 'tab'].includes(opts.delimiter)) invalid();
  opts.delimiter = { comma: ',', semicolon: ';', tab: '\t' }[opts.delimiter];
  for (const name of ['file', 'mapping', 'api-map', 'state'])
    if (!opts[name] || !isAbsolute(opts[name])) invalid();
  if (opts.apply && (env.CRM_ESPO_SYNC_ENABLED !== 'true' || env.CRM_ESPO_IMPORT_ENABLED !== 'true'))
    invalid();
  return opts;
}

export async function privatePath(path, directory = false) {
  const actual = await realpath(path);
  const location = relative(await realpath(project), actual);
  if (actual !== resolve(path) || (!location.startsWith('..' + sep) && location !== '..')) invalid();
  const info = await lstat(actual);
  if (
    (directory ? !info.isDirectory() : !info.isFile()) ||
    (info.mode & 0o077) !== 0 ||
    (process.getuid && info.uid !== process.getuid())
  )
    invalid();
  return actual;
}

async function exists(path) {
  try {
    await lstat(path);
    return true;
  } catch (error) {
    if (error.code === 'ENOENT') return false;
    throw error;
  }
}

async function flush(directory) {
  const dir = await open(directory, constants.O_RDONLY);
  try {
    await dir.sync();
  } finally {
    await dir.close();
  }
}

export async function saveNew(path, text) {
  const file = await open(
    path,
    constants.O_CREAT | constants.O_EXCL | constants.O_NOFOLLOW | constants.O_WRONLY,
    0o600,
  );
  try {
    await file.writeFile(text);
    await file.sync();
  } finally {
    await file.close();
  }
  await flush(dirname(path));
}

async function replace(path, value) {
  const temporary = path + '.' + randomUUID() + '.tmp';
  await saveNew(temporary, stringify(value));
  await rename(temporary, path);
  await flush(dirname(path));
}

async function loadState(path, { binding, mappingHash }, apply) {
  if (!(await exists(path))) {
    if (apply) throw Error('A successful read-only baseline check is required');
    return { seen: new Map(), reviewed: false };
  }
  const state = JSON.parse(decode(await readBounded(await privatePath(path), 2 * 1024 * 1024)));
  if (
    state.version !== 1 ||
    state.binding !== binding ||
    typeof state.reviewed !== 'boolean' ||
    !Array.isArray(state.seen) ||
    state.seen.length > 10000 ||
    state.seen.some(
      (pair) =>
        !Array.isArray(pair) ||
        pair.length !== 2 ||
        !/^es[a-f0-9]{34}$/.test(pair[0]) ||
        !/^[a-f0-9]{64}$/.test(pair[1]),
    ) ||
    new Map(state.seen).size !== state.seen.length
  )
    invalid();
  if (apply && mappingHash !== state.mappingHash) throw Error('Updated API mapping needs comparison');
  return { seen: new Map(state.seen), reviewed: state.reviewed && state.mappingHash === mappingHash };
}

async function writeDelta({ root, delta, report, target, system, confirmed, paused }) {
  const path = join(root, 'batch-' + randomUUID());
  await mkdir(path, { mode: 0o700 });
  await flush(root);
  await saveNew(join(path, 'delta.csv'), delta.csv);
  await saveNew(join(path, 'mapping.json'), stringify(delta.mapping));
  const journal = await createImportJournal(join(path, 'journal.jsonl'), system);
  try {
    await flush(path);
    const guarded = Object.create(target);
    const expected = new Map(delta.plan.candidates.map((item) => [item.id, item]));
    // A successful HTTP reply alone is not enough to release a write intent.
    guarded.createLead = async (id, data) => {
      await target.createLead(id, data);
      const stored = await target.getLead(id);
      if (stored?.$id !== id || !sameSource(stored, expected.get(id)))
        throw Error('Write could not be verified');
      confirmed.set(id, JSON.parse(stored.details).espo.fingerprint);
    };
    const result = await coordinatedImport(
      delta.plan,
      guarded,
      journal,
      target.importLock(system, journal.owner),
      { shouldPause: paused },
    );
    report.created = result.created;
    report.uncertain = result.uncertain;
    report.contactOrOwnerConflicts += result.conflicts;
    if (result.busy || result.conflicts || result.uncertain) {
      report.locked = Boolean(result.busy || result.uncertain || result.conflicts);
      // A busy per-row lock is a clean stop. No write was attempted for that row.
      if (result.busy && !result.conflicts && !result.uncertain) return 'busy';
      return result.uncertain ? 'uncertain' : 'blocked';
    }
    if (result.paused) return 'paused';
    for (const [id, candidate] of expected) {
      if (confirmed.has(id)) continue;
      const stored = await target.getLead(id);
      if (stored?.$id !== id || !sameSource(stored, candidate)) throw Error('Concurrent record changed');
      confirmed.set(id, JSON.parse(stored.details).espo.fingerprint);
    }
    return 'applied';
  } finally {
    await journal.close();
  }
}

export async function main(
  args,
  env = process.env,
  { sourceFactory = espoSource, targetFactory = appwriteTarget } = {},
) {
  const opts = options(args, env);
  const root = await privatePath(opts.state, true);
  const lock = join(root, 'reader.lock');
  const checkpoint = join(root, 'checkpoint.json');
  const status = join(root, 'status.json');
  const paused = () => exists(join(root, 'pause'));
  const storeReport = async (state, counts) => {
    const result = {
      version: 1,
      mode: opts.apply ? 'apply' : 'preview',
      state,
      checkedAt: new Date().toISOString(),
      counts,
    };
    await replace(status, result);
    return result;
  };
  await saveNew(lock, stringify({ startedAt: new Date().toISOString() }));
  let retain = false;
  try {
    if (await paused()) return await storeReport('paused');
    const paths = await Promise.all(
      [opts.file, opts.mapping, opts['api-map']].map((path) => privatePath(path)),
    );
    if (new Set(paths).size !== paths.length || paths.some((path) => path.startsWith(root + sep))) invalid();
    const [csv, mapping, apiMap] = await Promise.all(
      paths.map((path, i) => readBounded(path, i ? 256 * 1024 : 50 * 1024 * 1024)),
    );
    const scope = bindingFor({ csv, mapping, apiMap, delimiter: opts.delimiter, env });
    const { seen, reviewed } = await loadState(checkpoint, scope, opts.apply);
    const historical = JSON.parse(decode(mapping));
    const baseline = planEspoCsv(decode(csv), historical, { delimiter: opts.delimiter });
    const config = apiMapping(JSON.parse(decode(apiMap)), historical);
    const system = config.mapping.sourceSystem;
    checkBaseline(baseline, system);
    checkFollowUpCoverage(baseline, config);
    const source = sourceFactory({ baseUrl: env.ESPO_API_BASE_URL, key: env.ESPO_API_KEY });
    const target = targetFactory({
      endpoint: env.APPWRITE_ENDPOINT,
      project: env.APPWRITE_PROJECT_ID,
      key: env.APPWRITE_API_KEY,
      database: env.APPWRITE_DATABASE_ID,
    });
    const comparison = await compareEspo({ source, target, config, baseline, seen });
    const { report, blocked, review, confirmed } = comparison;
    // This private work list is never returned from the command or to the CRM.
    await replace(join(root, 'review.json'), { checkedAt: new Date().toISOString(), blocked, review });
    let state;
    if (blocked || (opts.apply && !reviewed)) state = 'blocked';
    else if (await paused()) state = 'paused';
    else if (!opts.apply) state = 'preview';
    else if (!report.checked) state = 'current';
    else {
      retain = true;
      state = await writeDelta({ root, ...comparison, target, system, paused });
    }
    if (!blocked && state !== 'uncertain' && state !== 'blocked') {
      await replace(checkpoint, {
        version: 1,
        ...scope,
        reviewed: reviewed || state === 'preview',
        seen: [...confirmed],
      });
    } else if (!opts.apply) {
      await replace(checkpoint, { version: 1, ...scope, reviewed: false, seen: [...seen] });
    }
    const output = await storeReport(state === 'busy' ? 'blocked' : state, report);
    retain = state === 'uncertain' || (retain && state === 'blocked' && report.locked);
    return output;
  } catch {
    await storeReport(retain ? 'uncertain' : 'failed');
    throw Error(retain ? 'Sync interrupted during write' : 'Comparison failed');
  } finally {
    if (!retain) {
      await unlink(lock);
      await flush(root);
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2))
    .then((result) => {
      console.log(JSON.stringify(result));
      if (['blocked', 'uncertain', 'paused'].includes(result.state)) process.exitCode = 2;
    })
    .catch(() => {
      console.error(
        'Espo comparison stopped. Check private settings, connectivity, access and retained locks. Reconcile any interrupted journal before another write.',
      );
      process.exitCode = 1;
    });
}
