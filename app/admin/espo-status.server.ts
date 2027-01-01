import { constants } from 'node:fs';
import { open, realpath } from 'node:fs/promises';
import { basename, isAbsolute, relative, sep } from 'node:path';
import type { Staff } from './domain';

const outcomes = {
  preview: 'Preview only',
  blocked: 'Review needed',
  paused: 'Paused',
  current: 'No new leads',
  applied: 'Import verified',
  failed: 'Check failed',
  uncertain: 'Confirmation needed',
} as const;

const countFields = [
  'sourceRows',
  'baselineRows',
  'baselineMissing',
  'missingSource',
  'matched',
  'sourceChanged',
  'versionUnknown',
  'identityConflicts',
  'newRows',
  'checked',
  'deferred',
  'ready',
  'unmappedOwner',
  'unmappedStatus',
  'rejected',
  'contactOrOwnerConflicts',
  'created',
  'uncertain',
] as const;
type Summary = Record<(typeof countFields)[number], number> & { locked: boolean };
export type EspoStatus = {
  label: string;
  detail: string;
  attention: boolean;
  checkedAt?: string;
  counts?: Summary;
  stale?: boolean;
  preview?: boolean;
};

function explanation(state: keyof typeof outcomes, c?: Summary) {
  if (state === 'uncertain' || c?.uncertain)
    return 'A write could not be confirmed. Keep the journal and locks for the VPS operator. Do not retry.';
  if (state === 'failed')
    return 'The last comparison failed. Ask the VPS operator to check access and connectivity.';
  if (state === 'paused') return 'The operator paused the bridge. Check again after it resumes.';
  if (c?.locked)
    return 'An import or staff lock is present. Keep it in place and ask the operator to check the previous run.';
  if (c?.baselineMissing)
    return 'The original import is incomplete. Reconcile it before adding new arrivals.';
  if (c?.identityConflicts || c?.missingSource)
    return 'Review source access and record identities before importing.';
  if (c?.rejected || c?.contactOrOwnerConflicts)
    return 'Check status and owner mappings, contact matches and the private review file on the VPS.';
  if (state === 'blocked') return 'The bridge needs a successful operator preview before it can run.';
  if (state === 'preview') return 'Read-only comparison. The operator controls imports on the VPS.';
  if (c?.deferred) return 'Another batch remains. The next comparison will pick it up.';
  if (c?.sourceChanged) return 'Later edits in Espo need review. Existing CRM records were left unchanged.';
  return 'The bridge only adds new leads. Existing records stay unchanged.';
}

// Validate and reconstruct an allowlisted view. No arbitrary log strings, paths, IDs or links.
export function espoStatusView(input: unknown, now = Date.now()): EspoStatus {
  const invalid = () => {
    throw Error('Invalid status');
  };
  if (!input || typeof input !== 'object') return invalid();
  const { version, state, mode, checkedAt, counts } = input as Record<string, unknown>;
  if (
    version !== 1 ||
    typeof state !== 'string' ||
    !Object.hasOwn(outcomes, state) ||
    (mode !== 'preview' && mode !== 'apply') ||
    typeof checkedAt !== 'string' ||
    !Number.isFinite(Date.parse(checkedAt)) ||
    new Date(checkedAt).toISOString() !== checkedAt ||
    Date.parse(checkedAt) > now + 60000
  )
    return invalid();
  const kind = state as keyof typeof outcomes;
  if (
    (mode === 'preview' && ['current', 'applied'].includes(kind)) ||
    (mode === 'apply' && kind === 'preview')
  )
    return invalid();
  let safe: Summary | undefined;
  if (counts !== undefined) {
    const row = counts as Record<string, unknown>;
    if (!row || typeof row.locked !== 'boolean') return invalid();
    const values = countFields.map((key) => {
      const number = row[key];
      if (typeof number !== 'number' || !Number.isSafeInteger(number) || number < 0 || number > 50000)
        return invalid();
      return [key, number];
    });
    safe = { ...Object.fromEntries(values), locked: row.locked } as Summary;
    if (
      safe.created > safe.checked ||
      safe.ready > safe.checked ||
      safe.checked + safe.deferred !== safe.newRows ||
      safe.baselineMissing > safe.baselineRows ||
      (mode === 'preview' && safe.created !== 0)
    )
      return invalid();
  } else if (!['failed', 'uncertain', 'paused'].includes(kind)) return invalid();
  const stale = now - Date.parse(checkedAt) > 15 * 60 * 1000;
  return {
    label: outcomes[kind],
    checkedAt,
    attention: stale || ['failed', 'uncertain', 'paused', 'blocked'].includes(kind),
    stale,
    preview: mode === 'preview',
    detail: explanation(kind, safe),
    counts: safe,
  };
}

async function readReport(path: string, filename: string) {
  if (
    !isAbsolute(path) ||
    basename(path) !== filename ||
    !relative(process.cwd(), path).startsWith('..' + sep) ||
    !relative(process.cwd(), await realpath(path)).startsWith('..' + sep)
  )
    throw Error('Invalid comparison location');
  const file = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const stat = await file.stat();
    if (!stat.isFile() || stat.size > 4096 || (stat.mode & 0o077) !== 0 || stat.nlink !== 1)
      throw Error('Invalid comparison file');
    const bytes = Buffer.alloc(4097);
    const { bytesRead } = await file.read(bytes);
    if (bytesRead !== stat.size) throw Error('Incomplete comparison');
    return JSON.parse(bytes.subarray(0, bytesRead).toString('utf8')) as unknown;
  } finally {
    await file.close();
  }
}

function canRead(staff: Staff) {
  return staff.active && !staff.revocationPending && ['admin', 'owner'].includes(staff.role);
}

export async function readEspoStatus(
  staff: Staff,
  path = process.env.CRM_ESPO_STATUS_FILE,
): Promise<EspoStatus | undefined> {
  if (!path || !canRead(staff)) return;
  try {
    return espoStatusView(await readReport(path, 'status.json'));
  } catch {
    return {
      label: 'Status unavailable',
      attention: true,
      detail: 'Ask the VPS operator to check the bridge report. CSV review is still available.',
    };
  }
}

// This is a comparison against a finite, historical export. The independent
// arrival bridge has different semantics and cannot establish cutover readiness.
const catchupFields = [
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
] as const;
type CatchupCounts = Record<(typeof catchupFields)[number], number>;
export type EspoCatchup = {
  label: string;
  detail: string;
  attention: boolean;
  stale?: boolean;
  checkedAt?: string;
  counts?: CatchupCounts;
};

function exactKeys(value: unknown, keys: readonly string[]): value is Record<string, unknown> {
  return (
    !!value &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    Object.keys(value).length === keys.length &&
    keys.every((k) => Object.hasOwn(value, k))
  );
}
export function catchupView(raw: unknown, now = Date.now()): EspoCatchup {
  if (
    !exactKeys(raw, ['kind', 'version', 'checkedAt', 'blocked', 'locked', 'requiresRecovery', 'counts']) ||
    raw.kind !== 'espo-catchup' ||
    raw.version !== 1 ||
    typeof raw.checkedAt !== 'string' ||
    !Number.isFinite(Date.parse(raw.checkedAt)) ||
    new Date(raw.checkedAt).toISOString() !== raw.checkedAt ||
    Date.parse(raw.checkedAt) > now + 60000 ||
    !['blocked', 'locked', 'requiresRecovery'].every((k) => typeof raw[k] === 'boolean') ||
    !exactKeys(raw.counts, catchupFields)
  )
    throw Error('Invalid comparison');
  const c = {} as CatchupCounts;
  for (const key of catchupFields) {
    const value = raw.counts[key];
    if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0 || value > 100000000)
      throw Error('Invalid count');
    c[key] = value;
  }
  const conflicts = c.missingConfirmed + c.identityConflict + c.localConflict + c.contactConflict;
  const needsReview = conflicts + c.invalidOwner + c.outsideExport + c.contactRestrictions > 0;
  const pending = c.create + c.update;
  if (
    !c.rows ||
    c.rows > 10000 ||
    !c.owners ||
    !c.statuses ||
    c.owners > c.rows ||
    c.statuses > c.rows ||
    c.matched + pending + conflicts !== c.rows ||
    c.withResponses > c.rows ||
    c.withResponses > c.responses ||
    c.matchedResponses > c.responses ||
    c.matchedEarlier > c.earlierResponses ||
    c.preservedCRMEdits > c.matched + c.update ||
    c.invalidOwner > c.owners ||
    c.contactRestrictions > c.rows ||
    (c.matched === c.rows &&
      (c.matchedResponses !== c.responses || c.matchedEarlier !== c.earlierResponses)) ||
    (!raw.blocked && (raw.locked || raw.requiresRecovery || needsReview))
  )
    throw Error('Inconsistent comparison');
  const stale = now - Date.parse(raw.checkedAt) > 15 * 60 * 1000;
  const state = raw.requiresRecovery
    ? ['Recovery pending', 'The previous import needs a journal and lock check before any further writes.']
    : raw.locked
      ? ['Write lock present', 'The operator must check the active writer before continuing.']
      : raw.blocked
        ? ['Review required', 'Resolve the comparison issues before starting another batch.']
        : pending
          ? ['Changes pending', 'The migration operator must review the proposed changes before writing.']
          : [
              'Snapshot matched',
              'All exported records matched. Later edits in Espo still need a fresh export.',
            ];
  return {
    label: state[0],
    detail: state[1],
    attention: stale || !!raw.blocked || !!pending,
    checkedAt: raw.checkedAt,
    stale,
    counts: c,
  };
}

export async function readEspoCatchup(
  staff: Staff,
  path = process.env.CRM_ESPO_CATCHUP_STATUS_FILE,
): Promise<EspoCatchup | undefined> {
  if (!path || !canRead(staff)) return;
  try {
    return catchupView(await readReport(path, 'catchup.json'));
  } catch {
    return {
      label: 'Report unavailable',
      detail: 'Ask the migration operator for a new comparison. CSV review is still available.',
      attention: true,
    };
  }
}
