import { createHash } from 'node:crypto';
import { constants } from 'node:fs';
import { open, lstat } from 'node:fs/promises';
import { dirname, isAbsolute, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readBounded } from './espo-lead-review.mjs';
import { journalState, inspectJournal } from './espo-inspect-journal.mjs';
import { createImportJournal } from './espo-import-journal.mjs';
import { privatePath } from './espo-sync.mjs';
import { appwriteTarget } from './espo-target-review.mjs';
import {
  applyCatchup,
  hasEarlierSnapshot,
  matchesSnapshot,
  prepareCatchup,
  reviewCatchup,
} from './espo-refresh.mjs';

const oneMB = 1024 * 1024;
const hash = (value) => createHash('sha256').update(value).digest('hex');
function requireInput(valid) {
  if (!valid) throw Error('Invalid or incomplete catch-up request');
}
function parse(args, env) {
  const flags = ['offline', 'apply', 'exclusive-maintenance'];
  const paths = [
    'baseline',
    'latest',
    'mapping',
    'journal',
    'recovery-audit',
    'write-journal',
    'pause-file',
    'inspect',
  ];
  const opts = { checkpoint: [], receipt: [] };
  for (let i = 0; i < args.length; i++) {
    const flag = args[i];
    requireInput(flag.startsWith('--'));
    const key = flag.slice(2);
    const multiple = ['checkpoint', 'receipt'].includes(key);
    requireInput(
      multiple ||
        (!Object.hasOwn(opts, key) && (flags.includes(key) || paths.includes(key) || key === 'review')),
    );
    if (flags.includes(key)) {
      opts[key] = true;
      continue;
    }
    const value = args[++i];
    requireInput(
      value &&
        (key === 'review' ? /^[a-f0-9]{64}$/.test(value) : isAbsolute(value) && resolve(value) === value),
    );
    if (multiple) opts[key].push(value);
    else opts[key] = value;
  }
  requireInput(
    opts.baseline &&
      opts.latest &&
      opts.mapping &&
      opts.journal &&
      opts.checkpoint.length <= 64 &&
      opts.receipt.length <= 128,
  );
  if (opts.apply) {
    requireInput(
      !opts.offline &&
        !opts.inspect &&
        opts.review &&
        opts['write-journal'] &&
        opts['exclusive-maintenance'] &&
        env.CRM_ESPO_IMPORT_ENABLED === 'true',
    );
  } else
    requireInput(
      !opts.review &&
        !opts['write-journal'] &&
        !opts['exclusive-maintenance'] &&
        !opts['pause-file'] &&
        !(opts.inspect && opts.offline),
    );
  return opts;
}

async function loadFile(path, limit) {
  await privatePath(path);
  const buf = await readBounded(path, limit);
  return new TextDecoder('utf-8', { fatal: true }).decode(buf);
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

function auditMatches(text, journal, context) {
  if (!text || !text.endsWith('\n')) return false;
  const events = text
    .trimEnd()
    .split('\n')
    .map((line) => JSON.parse(line));
  const [start] = events;
  return (
    events.length === 5 &&
    start.event === 'recovery-start' &&
    start.journalHash === hash(journal) &&
    start.confirmedRecords === context.original.confirmedIds.size &&
    start.pendingPhase === 'confirmed' &&
    start.pendingTarget === 'matching' &&
    start.attestedStoppedAndDrained === true &&
    start.attestedExclusiveMaintenance === true &&
    ['staff', 'lead', 'import'].every(
      (kind, i) =>
        events[i + 1].event === 'lock-checked' &&
        events[i + 1].kind === kind &&
        ['released', 'absent'].includes(events[i + 1].result),
    ) &&
    events[3].result === 'released' &&
    events[4].event === 'recovery-complete'
  );
}

export async function main(args, env = process.env, targetFactory = appwriteTarget, onProgress) {
  const opts = parse(args, env);
  const files = [
    opts.baseline,
    ...opts.checkpoint,
    opts.latest,
    opts.mapping,
    opts.journal,
    ...opts.receipt,
    opts['recovery-audit'],
    opts.inspect,
  ].filter(Boolean);
  const paths = [
    ...files,
    opts['write-journal'],
    opts['write-journal'] && opts['write-journal'] + '.lock',
    opts['pause-file'],
  ].filter(Boolean);
  requireInput(new Set(paths).size === paths.length);
  const seen = new Set();
  let total = 0;
  for (const path of files) {
    const stat = await lstat(await privatePath(path));
    const id = stat.dev + '-' + stat.ino;
    total += stat.size;
    requireInput(!seen.has(id) && total <= 256 * oneMB);
    seen.add(id);
  }
  const [baseline, latest, rawMap, journal] = await Promise.all([
    loadFile(opts.baseline, 50 * oneMB),
    loadFile(opts.latest, 50 * oneMB),
    loadFile(opts.mapping, 256 * 1024),
    loadFile(opts.journal, 16 * oneMB),
  ]);
  const checkpoints = await Promise.all(opts.checkpoint.map((p) => loadFile(p, 50 * oneMB)));
  const context = prepareCatchup({ baseline, latest, mapping: JSON.parse(rawMap), journal, checkpoints });
  const audit = opts['recovery-audit'] && (await loadFile(opts['recovery-audit'], 64 * 1024));
  const recovered = !context.original.pending || Boolean(audit && auditMatches(audit, journal, context));
  if (audit) requireInput(context.original.pending && recovered);
  for (const path of opts.receipt) {
    const receipt = await loadFile(path, 16 * oneMB);
    const state = journalState(receipt, context.plan, { tracks: context.tracks });
    requireInput(!state.pending && !(await exists(path + '.lock')));
    for (const id of state.confirmedIds) context.confirmedIds.add(id);
    context.binding = hash(context.binding + hash(receipt));
  }
  if (opts.offline) return { mode: 'offline', ...context.summary, requiresRecovery: !recovered };
  const config = {
    endpoint: env.APPWRITE_ENDPOINT,
    project: env.APPWRITE_PROJECT_ID,
    key: env.APPWRITE_API_KEY,
    database: env.APPWRITE_DATABASE_ID,
  };
  const targetIdentity = hash(JSON.stringify([config.endpoint, config.project, config.database]));
  const target = targetFactory(config);
  if (opts.inspect) {
    const data = await loadFile(opts.inspect, 16 * oneMB);
    let earlierSnapshot = false;
    const inspection = await inspectJournal(data, context.plan, target, (doc, item) => {
      const track = context.tracks.get(item.id);
      earlierSnapshot = hasEarlierSnapshot(doc, track);
      return matchesSnapshot(doc, track);
    });
    return { mode: 'inspect', ...inspection, earlierSnapshot };
  }
  const inspection = await inspectJournal(journal, context.history, target);
  const review = await reviewCatchup(context, target, { targetIdentity, onProgress });
  const { report, token } = review;
  const blocked =
    report.blocked ||
    !recovered ||
    Boolean(inspection.pending && !inspection.pendingMatchesTarget) ||
    [inspection.importLock, inspection.leadLock, inspection.staffLock].some((v) => v !== 'absent');
  if (!opts.apply)
    return {
      mode: 'preview',
      ...report,
      blocked,
      requiresRecovery: !recovered,
      inspection,
      ...(!blocked && report.staged ? { review: token } : {}),
    };
  requireInput(!blocked && report.staged && opts.review === token);
  const dir = await privatePath(dirname(opts['write-journal']), true);
  const pause = opts['pause-file'];
  if (pause) requireInput(dirname(pause) === dir && !(await exists(pause)));
  const output = await createImportJournal(opts['write-journal'], context.system);
  try {
    const handle = await open(dir, constants.O_RDONLY);
    try {
      await handle.sync();
    } finally {
      await handle.close();
    }
    const result = await applyCatchup(context, target, {
      journal: output,
      targetIdentity,
      token,
      exclusive: true,
      priorRecovered: recovered,
      shouldPause: pause ? () => exists(pause) : undefined,
      onProgress,
    });
    return { mode: 'apply', ...result };
  } finally {
    await output.close();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2), process.env, appwriteTarget, (p) =>
    process.stderr.write(JSON.stringify(p) + '\n'),
  )
    .then((report) => {
      console.log(JSON.stringify(report));
      if (report.blocked || report.uncertain || report.paused || report.conflict || report.busy)
        process.exitCode = 2;
    })
    .catch((error) => {
      const status = Number.isInteger(error.status) ? ' HTTP ' + error.status + '.' : '';
      console.error(
        process.argv.includes('--apply')
          ? 'Catch-up stopped. Check the private journal, readback and retained locks before resuming.' +
              status
          : 'Read-only Espo review stopped. Check protected inputs, target availability and prior recovery evidence.' +
              status,
      );
      process.exitCode = 1;
    });
}
