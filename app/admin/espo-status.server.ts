import { constants } from 'node:fs';
import { open } from 'node:fs/promises';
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

export async function readEspoStatus(
  staff: Staff,
  path = process.env.CRM_ESPO_STATUS_FILE,
): Promise<EspoStatus | undefined> {
  if (!path || !staff.active || staff.revocationPending || !['admin', 'owner'].includes(staff.role)) return;
  try {
    if (
      !isAbsolute(path) ||
      basename(path) !== 'status.json' ||
      !relative(process.cwd(), path).startsWith('..' + sep)
    )
      throw Error();
    const file = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
    try {
      const stat = await file.stat();
      if (!stat.isFile() || stat.size > 4096 || (stat.mode & 0o077) !== 0) throw Error();
      const bytes = Buffer.alloc(4097);
      const { bytesRead } = await file.read(bytes);
      if (bytesRead !== stat.size) throw Error();
      return espoStatusView(JSON.parse(bytes.subarray(0, bytesRead).toString('utf8')));
    } finally {
      await file.close();
    }
  } catch {
    return {
      label: 'Status unavailable',
      attention: true,
      detail: 'Ask the VPS operator to check the bridge report. CSV review is still available.',
    };
  }
}
