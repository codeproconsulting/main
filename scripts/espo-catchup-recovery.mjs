// Operator-only reconciliation for a catch-up interrupted after acquiring the
// source lock. Never create, patch or delete a lead here, even on a lost reply.
import { createHash } from 'node:crypto';
import { constants } from 'node:fs';
import { open } from 'node:fs/promises';
import { dirname } from 'node:path';
import { inspectJournal, journalState } from './espo-inspect-journal.mjs';
import { snapshotTarget } from './espo-lead-import.mjs';
import {
  confirmedRevisionPresent,
  hasEarlierSnapshot,
  leadState,
  matchesSnapshot,
  recoveryContext,
  rememberConfirmation,
} from './espo-refresh.mjs';

const digest = (s) => createHash('sha256').update(s).digest('hex');
const requireEvidence = (valid) => {
  if (!valid) throw Error('Incomplete catch-up evidence');
};
const stamp = () => new Date().toISOString();

function keysFor(context, state) {
  const entries = [];
  if (state.pending) entries.push(['staff', 'staff:access'], ['lead', 'lead:' + state.pending.id]);
  entries.push(['import', 'espo-import:' + context.system]);
  return entries;
}

// A completed audit only covers its original interrupted journal. Do not
// synthesize a confirmation or remove an old marker to make it look finished.
export function includeReceipt(context, text, marker, resolutions, targetIdentity) {
  const state = journalState(text, context.plan, { tracks: context.tracks });
  const checksum = digest(text);
  const snapshot = context.snapshotBindings.findIndex(
    (binding) => binding && recoveryContext({ binding }, targetIdentity) === state.run.context,
  );
  requireEvidence(snapshot > 0);
  const record = resolutions.get(checksum);
  if (!record) {
    requireEvidence(!state.pending && !marker);
  } else {
    const lines = record
      .trimEnd()
      .split('\n')
      .map((line) => JSON.parse(line));
    const [first] = lines,
      keys = keysFor(context, state);
    requireEvidence(
      state.run.context &&
        record.endsWith('\n') &&
        first.event === 'catchup-recovery' &&
        first.journal === checksum &&
        first.context === state.run.context &&
        first.target === targetIdentity &&
        first.stoppedAndDrained === true &&
        first.exclusive === true &&
        first.phase === (state.pending?.stage ?? 'none') &&
        first.confirmed === state.confirmedIds.size &&
        lines.length === keys.length + 2 &&
        lines.at(-1).event === 'recovery-complete' &&
        keys.every(
          ([kind], i) =>
            lines[i + 1].event === 'lock-checked' &&
            lines[i + 1].kind === kind &&
            ['released', 'absent'].includes(lines[i + 1].result),
        ) &&
        lines.at(-2).result === 'released',
    );
    if (state.pending) {
      requireEvidence(
        ['applied', 'unchanged'].includes(first.outcome) &&
          !(first.outcome === 'unchanged' && state.pending.stage === 'confirmed') &&
          !(first.outcome === 'applied' && state.pending.stage === 'begin'),
      );
      if (first.outcome === 'applied')
        rememberConfirmation(context, state.pending.id, state.pending.fingerprint, snapshot);
    } else requireEvidence(first.outcome === 'between-records');
    resolutions.delete(checksum);
  }
  for (const [id, fp] of state.confirmations) rememberConfirmation(context, id, fp, snapshot);
  // Later batches can repeat this export or use any newer one, but they
  // cannot skip a prior receipt or regress to an earlier source.
  context.snapshotBindings = context.snapshotBindings.map((binding, index) =>
    index < snapshot ? null : digest(binding + checksum),
  );
  context.binding = context.snapshotBindings.at(-1);
  return checksum;
}

export async function examineInterrupted(text, context, target, targetIdentity) {
  const options = { tracks: context.tracks };
  const state = journalState(text, context.plan, options);
  const { pending, run } = state;
  let earlierSnapshot = false,
    current = null;
  const inspection = await inspectJournal(
    text,
    context.plan,
    target,
    (doc, item) => {
      current = doc;
      const track = context.tracks.get(item.id);
      earlierSnapshot = hasEarlierSnapshot(doc, track);
      return matchesSnapshot(doc, track);
    },
    options,
  );
  const bound = Boolean(run.context && run.context === recoveryContext(context, targetIdentity));
  let outcome = 'unknown';
  if (bound && !pending) outcome = 'between-records';
  if (bound && pending) {
    const { proof, stage, id } = pending;
    const observed = leadState(current);
    if (stage !== 'begin' && inspection.pendingMatchesTarget && observed === proof.after) outcome = 'applied';
    if (
      stage !== 'confirmed' &&
      observed === proof.before &&
      (proof.action === 'create'
        ? !current && !context.confirmedIds.has(id)
        : earlierSnapshot && confirmedRevisionPresent(context, id, current))
    )
      outcome = 'unchanged';
  }
  let eligible =
    bound &&
    outcome !== 'unknown' &&
    inspection.importLock === 'this-run' &&
    inspection.leadLock !== 'other' &&
    inspection.staffLock !== 'other';
  if (eligible && !pending && (await target.getLock('staff:access'))) {
    inspection.staffLock = 'other';
    eligible = false;
  }
  // A matching pending row alone cannot establish that the rest of the
  // database survived an outage. Reconcile the full confirmed set first.
  let verificationFailures = 0;
  if (eligible) {
    const verified = {
      ...context,
      confirmedIds: new Set(context.confirmedIds),
      minimumRevisions: new Map(context.minimumRevisions),
    };
    for (const [id, fp] of state.confirmations) rememberConfirmation(verified, id, fp);
    const cache = await snapshotTarget({ scanLeadPage: (cursor) => target.scanLeadPage(cursor, true) });
    for (const id of verified.confirmedIds) {
      if (!confirmedRevisionPresent(verified, id, await cache.getLead(id))) verificationFailures++;
    }
    if (pending && leadState(await cache.getLead(pending.id)) !== leadState(current)) verificationFailures++;
    if (verificationFailures) eligible = false;
  }
  const report = { ...inspection, earlierSnapshot, bound, outcome, verificationFailures, eligible };
  const checksum = digest(text);
  const review = eligible
    ? digest(JSON.stringify(['recover-catchup-v1', checksum, run.context, targetIdentity, report]))
    : undefined;
  return { report, review, checksum, state };
}

export async function resolveInterrupted({
  text,
  context,
  target,
  targetIdentity,
  output,
  review,
  stoppedAndDrained,
  exclusive,
}) {
  requireEvidence(
    stoppedAndDrained === true && exclusive === true && typeof target.releaseOwnedLock === 'function',
  );
  const checked = await examineInterrupted(text, context, target, targetIdentity);
  requireEvidence(checked.report.eligible && checked.review && checked.review === review);
  const { state, report, checksum } = checked;
  const keys = keysFor(context, state);
  // An inspection can take multiple pages. Before any release, make sure
  // the pending outcome and every affected lock are still the ones reviewed.
  const locks = await Promise.all(keys.map(([, key]) => target.getLock(key)));
  for (const [i, [kind, key]] of keys.entries()) {
    const lock = locks[i];
    requireEvidence(
      report[kind + 'Lock'] === 'this-run'
        ? lock?.key === key && lock.owner === state.run.owner
        : !lock && kind !== 'import',
    );
  }
  if (state.pending) {
    const row = await target.getLead(state.pending.id);
    requireEvidence(
      leadState(row) === state.pending.proof[report.outcome === 'applied' ? 'after' : 'before'],
    );
  } else requireEvidence(!(await target.getLock('staff:access')));
  const handle = await open(
    output,
    constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL | constants.O_NOFOLLOW,
    0o600,
  );
  async function record(entry) {
    await handle.writeFile(JSON.stringify({ ...entry, at: stamp() }) + '\n');
    await handle.sync();
  }
  try {
    await record({
      event: 'catchup-recovery',
      journal: checksum,
      context: state.run.context,
      target: targetIdentity,
      phase: report.pendingPhase,
      confirmed: report.confirmed,
      outcome: report.outcome,
      stoppedAndDrained,
      exclusive,
    });
    const parent = await open(dirname(output), constants.O_RDONLY);
    try {
      await parent.sync();
    } finally {
      await parent.close();
    }
    for (const [kind, key] of keys) {
      const result = await target.releaseOwnedLock(key, state.run.owner);
      requireEvidence(result === (report[kind + 'Lock'] === 'this-run' ? 'released' : 'absent'));
      await record({ event: 'lock-checked', kind, result });
    }
    await record({ event: 'recovery-complete' });
    return { mode: 'recovery', outcome: report.outcome, released: true, leadWrites: 0 };
  } finally {
    await handle.close();
  }
}
