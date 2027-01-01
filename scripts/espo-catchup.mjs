import { createHash } from 'node:crypto';
import { constants } from 'node:fs';
import { open, lstat } from 'node:fs/promises';
import { basename, dirname, isAbsolute, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readBounded } from './espo-lead-review.mjs';
import { includeReceipt, examineInterrupted, resolveInterrupted } from './espo-catchup-recovery.mjs';
import { inspectJournal } from './espo-inspect-journal.mjs';
import { createImportJournal } from './espo-import-journal.mjs';
import { privatePath, saveNew } from './espo-sync.mjs';
import { appwriteTarget } from './espo-target-review.mjs';
import {
  applyCatchup,
  checkWriteWindow,
  recoveryContext,
  prepareCatchup,
  reviewCatchup,
} from './espo-refresh.mjs';

const oneMB = 1024 * 1024;
const hash = (value) => createHash('sha256').update(value).digest('hex');
function requireInput(valid) {
  if (!valid) throw Error('Invalid or incomplete catch-up request');
}
function parse(args, env) {
  const flags = ['offline', 'apply', 'exclusive-maintenance', 'confirm-stopped-and-requests-drained'];
  const paths = [
    'baseline',
    'latest',
    'mapping',
    'journal',
    'recovery-audit',
    'write-journal',
    'pause-file',
    'report-file',
    'inspect',
    'resolve-audit',
  ];
  const opts = { checkpoint: [], receipt: [], resolution: [] };
  const values = ['review', 'max-writes', 'stop-before'];
  for (let i = 0; i < args.length; i++) {
    const flag = args[i];
    requireInput(flag.startsWith('--'));
    const key = flag.slice(2);
    const multiple = ['checkpoint', 'receipt', 'resolution'].includes(key);
    requireInput(
      multiple ||
        (!Object.hasOwn(opts, key) && (flags.includes(key) || paths.includes(key) || values.includes(key))),
    );
    if (flags.includes(key)) {
      opts[key] = true;
      continue;
    }
    const value = args[++i];
    if (key === 'max-writes') {
      requireInput(/^[1-9]\d{0,4}$/.test(value));
      opts[key] = Number(value);
      continue;
    }
    if (key === 'stop-before') {
      requireInput(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(value));
      const cutoff = Date.parse(value);
      requireInput(
        Number.isSafeInteger(cutoff) &&
          new Date(cutoff).toISOString() === value.slice(0, -1) + '.000Z' &&
          cutoff > Date.now(),
      );
      opts[key] = cutoff;
      continue;
    }
    requireInput(
      value &&
        (key === 'review' ? /^[a-f0-9]{64}$/.test(value) : isAbsolute(value) && resolve(value) === value),
    );
    if (multiple) opts[key].push(value);
    else opts[key] = value;
  }
  checkWriteWindow(opts['max-writes'], opts['stop-before']);
  requireInput(opts.apply || (!opts['max-writes'] && !opts['stop-before']));
  if (opts['report-file'])
    requireInput(
      !opts.offline &&
        !opts.inspect &&
        !opts.apply &&
        !opts['resolve-audit'] &&
        basename(opts['report-file']) === 'catchup.json',
    );
  requireInput(
    opts.baseline &&
      opts.latest &&
      opts.mapping &&
      opts.journal &&
      opts.checkpoint.length <= 64 &&
      // Leave room to replay the receipt this batch would create.
      opts.receipt.length + (opts.apply || opts.inspect ? 1 : 0) <= 128 &&
      opts.resolution.length <= opts.receipt.length,
  );
  if (opts['resolve-audit']) {
    requireInput(
      opts.inspect &&
        !opts.apply &&
        !opts.offline &&
        !opts['write-journal'] &&
        !opts['pause-file'] &&
        opts.review &&
        opts['exclusive-maintenance'] &&
        opts['confirm-stopped-and-requests-drained'] &&
        env.CRM_ESPO_RECOVERY_ENABLED === 'true',
    );
  } else if (opts.apply) {
    requireInput(
      !opts.offline &&
        !opts['confirm-stopped-and-requests-drained'] &&
        !opts.inspect &&
        opts.review &&
        opts['write-journal'] &&
        opts['exclusive-maintenance'] &&
        env.CRM_ESPO_IMPORT_ENABLED === 'true',
    );
  } else
    requireInput(
      !opts.review &&
        !opts['confirm-stopped-and-requests-drained'] &&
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
    ...opts.resolution,
    opts['recovery-audit'],
    opts.inspect,
  ].filter(Boolean);
  const paths = [
    ...files,
    opts['resolve-audit'],
    opts['write-journal'],
    opts['write-journal'] && opts['write-journal'] + '.lock',
    opts['pause-file'],
    opts['report-file'],
  ].filter(Boolean);
  requireInput(new Set(paths).size === paths.length);
  if (opts['report-file']) {
    await privatePath(dirname(opts['report-file']), true);
    requireInput(!(await exists(opts['report-file'])));
  }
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
  if (opts['recovery-audit']) requireInput(audit && context.original.pending && recovered);
  const config = {
    endpoint: env.APPWRITE_ENDPOINT,
    project: env.APPWRITE_PROJECT_ID,
    key: env.APPWRITE_API_KEY,
    database: env.APPWRITE_DATABASE_ID,
  };
  const targetIdentity = hash(JSON.stringify([config.endpoint, config.project, config.database]));
  const resolutions = new Map();
  for (const path of opts.resolution) {
    const data = await loadFile(path, 64 * 1024),
      key = JSON.parse(data.split('\n')[0]).journal;
    requireInput(typeof key === 'string' && !resolutions.has(key));
    resolutions.set(key, data);
  }
  const accepted = new Set();
  for (const path of opts.receipt) {
    const receipt = await loadFile(path, 16 * oneMB);
    const checksum = includeReceipt(
      context,
      receipt,
      await exists(path + '.lock'),
      resolutions,
      targetIdentity,
    );
    requireInput(!accepted.has(checksum));
    accepted.add(checksum);
  }
  requireInput(!resolutions.size);
  if (opts.offline) return { mode: 'offline', ...context.summary, requiresRecovery: !recovered };
  const target = targetFactory(config);
  if (opts.inspect) {
    const text = await loadFile(opts.inspect, 16 * oneMB);
    requireInput(!accepted.has(hash(text)));
    if (opts['resolve-audit']) {
      requireInput(recovered);
      await privatePath(dirname(opts['resolve-audit']), true);
      return resolveInterrupted({
        text,
        context,
        target,
        targetIdentity,
        output: opts['resolve-audit'],
        review: opts.review,
        stoppedAndDrained: opts['confirm-stopped-and-requests-drained'],
        exclusive: opts['exclusive-maintenance'],
      });
    }
    const { report, review } = await examineInterrupted(text, context, target, targetIdentity);
    return {
      mode: 'inspect',
      ...report,
      eligible: recovered && report.eligible,
      ...(recovered && review ? { review } : {}),
    };
  }
  const inspection = await inspectJournal(journal, context.history, target);
  const review = await reviewCatchup(context, target, { targetIdentity, onProgress });
  const { report, token } = review;
  const blocked =
    report.blocked ||
    !recovered ||
    Boolean(inspection.pending && !inspection.pendingMatchesTarget) ||
    [inspection.importLock, inspection.leadLock, inspection.staffLock].some((v) => v !== 'absent');
  if (!opts.apply) {
    const preview = {
      mode: 'preview',
      ...report,
      blocked,
      requiresRecovery: !recovered,
      inspection,
      ...(!blocked && report.staged ? { review: token } : {}),
    };
    if (opts['report-file']) {
      await saveNew(opts['report-file'], JSON.stringify(snapshotReport(preview)) + '\n');
    }
    return preview;
  }
  requireInput(!blocked && report.staged && opts.review === token);
  if (opts['stop-before'] && Date.now() >= opts['stop-before'])
    return {
      mode: 'apply',
      created: 0,
      updated: 0,
      verified: 0,
      matched: report.matched,
      remaining: report.staged,
      paused: true,
      pauseReason: 'cutoff',
      journalStarted: false,
    };
  const dir = await privatePath(dirname(opts['write-journal']), true);
  const pause = opts['pause-file'];
  if (pause) requireInput(dirname(pause) === dir && !(await exists(pause)));
  const output = await createImportJournal(
    opts['write-journal'],
    context.system,
    recoveryContext(context, targetIdentity),
  );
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
      maxWrites: opts['max-writes'],
      stopBefore: opts['stop-before'],
      shouldPause: pause ? () => exists(pause) : undefined,
      onProgress,
    });
    // The cutoff or pause signal can arrive while the journal is syncing,
    // before the under-lock comparison has counted any documents.
    if (result.paused && result.remaining === undefined) {
      result.matched = report.matched;
      result.remaining = report.staged;
    }
    return { mode: 'apply', ...result, ...(result.paused ? { journalStarted: true } : {}) };
  } finally {
    await output.close();
  }
}

// Only this new file can be shared with the CRM. A CLI preview can also
// contain the operator's review token, target-specific metadata and lock state.
export function snapshotReport(preview) {
  requireInput(preview.mode === 'preview');
  const counts = {};
  for (const field of [
    'rows',
    'owners',
    'statuses',
    'matched',
    'create',
    'update',
    'withResponses',
    'responses',
    'earlierResponses',
    'matchedResponses',
    'matchedEarlier',
    'preservedCRMEdits',
    'missingConfirmed',
    'identityConflict',
    'localConflict',
    'contactConflict',
    'invalidOwner',
    'outsideExport',
    'contactRestrictions',
  ]) {
    requireInput(Number.isSafeInteger(preview[field]) && preview[field] >= 0);
    counts[field] = preview[field];
  }
  const locked =
    preview.locked || ['importLock', 'leadLock', 'staffLock'].some((k) => preview.inspection[k] !== 'absent');
  return {
    version: 1,
    kind: 'espo-catchup',
    checkedAt: new Date().toISOString(),
    counts,
    blocked: !!preview.blocked,
    locked: !!locked,
    requiresRecovery: !!preview.requiresRecovery,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2), process.env, appwriteTarget, (p) =>
    process.stderr.write(JSON.stringify(p) + '\n'),
  )
    .then((report) => {
      console.log(JSON.stringify(report));
      if (
        (report.mode === 'inspect' && !report.eligible) ||
        report.blocked ||
        report.uncertain ||
        report.paused ||
        report.conflict ||
        report.busy
      )
        process.exitCode = 2;
    })
    .catch((error) => {
      const status = Number.isInteger(error.status) ? ' HTTP ' + error.status + '.' : '';
      console.error(
        process.argv.includes('--resolve-audit')
          ? 'Recovery stopped. Check the private audit, journal and lock owners before any further action.' +
              status
          : process.argv.includes('--apply')
            ? 'Catch-up stopped. Check the private journal, readback and retained locks before resuming.' +
              status
            : 'Read-only Espo review stopped. Check protected inputs, target availability and prior recovery evidence.' +
              status,
      );
      process.exitCode = 1;
    });
}
