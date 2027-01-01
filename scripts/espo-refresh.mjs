// Protected inputs in memory only. Keep the accepted import and every source
// correction independently verifiable. Do not print candidates, plans or rows.
import { createHash } from 'node:crypto';
import { isDeepStrictEqual as equal } from 'node:util';
import { espoReview, replayEspoUpdates } from '../app/admin/enquiry-profile.ts';
import { closureStages, stageLabel } from '../app/admin/domain.ts';
import { sourceInstant } from './espo-source.mjs';
import { planEspoCsv } from './espo-lead-plan.mjs';
import { journalState } from './espo-inspect-journal.mjs';
import {
  eligible,
  leadPayload,
  sameSource,
  snapshotTarget,
  acquireWhenAvailable,
} from './espo-lead-import.mjs';

const digest = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const claimOf = (item) => JSON.parse(leadPayload(item).details).espo;
const rawOf = (item) => JSON.parse(item.source.raw);
const numbered = (name) => /^c?follow[ _-]*up[ _-]*([1-9]\d?)$/i.test(name.trim());
const contactFields = ['emailKey', 'phoneKey'];
const contactRestrictions =
  /^(?:doNotCall|targetListIsOptedOut|(?:phoneNumber|emailAddress)Is(?:OptedOut|Invalid))$/i;
const mutable = ['stage', 'name', 'email', 'phone', 'service', 'country', 'source'];
const identityFields = ['owner', ...mutable];
function differences(current, source) {
  return identityFields.filter((key) => !equalField(key, current[key], source[key]));
}
const equalField = (key, a, b) => (key === 'stage' ? stageLabel(a) === stageLabel(b) : a === b);
function requireSource(pass) {
  if (!pass) throw Error('Incomplete or inconsistent Espo export');
}

function validateColumns(header, mapping) {
  const expected = {
    id: 'id',
    name: 'name',
    status: 'status',
    createdAt: 'createdAt',
    updatedAt: 'modifiedAt',
    owner: 'assignedUserName',
    email: 'emailAddress',
    phone: 'phoneNumber',
  };
  for (const [key, label] of Object.entries(expected))
    requireSource(header[mapping.columns[key] - 1] === label);
  requireSource(header.includes('assignedUserId'));
  for (const level of [1, 2, 3]) requireSource(header.some((h) => h.toLowerCase() === 'cfollowup' + level));
}

function revision(previous, current) {
  const before = claimOf(previous),
    after = claimOf(current);
  const changes = after.raw.row.flatMap((value, i) => (value === before.raw.row[i] ? [] : [[i, value]]));
  requireSource(changes.length);
  return { from: before.fingerprint, fingerprint: after.fingerprint, changes, mapped: after.mapped };
}

function responseStats(summary, before, after) {
  let changed = false;
  const { header, row } = rawOf(after);
  const old = before ? rawOf(before).row : [];
  for (const [i, label] of header.entries()) {
    if (!numbered(label)) continue;
    const a = old[i] ?? '',
      b = row[i];
    if (!before || a === b) continue;
    if (!a.trim() && !b.trim()) continue;
    changed = true;
    if (!a.trim()) summary.filled++;
    else if (!b.trim()) summary.cleared++;
    else summary.edited++;
  }
  if (changed) summary.followUpChanges++;
}

export function prepareCatchup({ baseline, checkpoints = [], latest, mapping, journal }) {
  requireSource(
    !mapping?.preset && mapping?.sourceSystem && Array.isArray(checkpoints) && checkpoints.length <= 64,
  );
  const history = planEspoCsv(baseline, mapping);
  requireSource(history.summary.rows && !history.summary.blocked);
  const original = journalState(journal, history);
  const header = rawOf(history.candidates[0]).header;
  validateColumns(header, mapping);
  const ownerColumn = header.indexOf('assignedUserId');
  const restrictions = header.flatMap((field, i) => (contactRestrictions.test(field) ? [i] : []));
  const owners = new Map(),
    ownerIds = new Map(),
    tracks = new Map();
  const contactCounts = { emailKey: new Set(), phoneKey: new Set() };
  let last = new Map(),
    plan;
  const summary = {
    baseline: history.summary.rows,
    priorConfirmed: original.confirmedIds.size,
    priorPending: original.pending?.stage ?? 'none',
    columns: header.length,
    rows: 0,
    owners: 0,
    statuses: 0,
    originalsAdded: 0,
    added: 0,
    changed: 0,
    equalTimeChanges: 0,
    stageChanges: 0,
    followUpChanges: 0,
    filled: 0,
    edited: 0,
    cleared: 0,
    responses: 0,
    withResponses: 0,
    contactRestrictions: 0,
    sharedEmailRows: 0,
    sharedPhoneRows: 0,
    earlierResponses: 0,
  };
  const sources = [baseline, ...checkpoints, latest];
  for (const [index, csv] of sources.entries()) {
    plan = index === 0 ? history : planEspoCsv(csv, mapping);
    requireSource(plan.summary.rows && !plan.summary.blocked && plan.summary.rows >= last.size);
    const next = new Map();
    for (const item of plan.candidates) {
      const raw = rawOf(item),
        previous = last.get(item.id),
        staff = raw.row[ownerColumn],
        owner = item.lead.owner;
      requireSource(equal(raw.header, header) && !next.has(item.id));
      const created = sourceInstant(item.source.createdAt),
        modified = sourceInstant(item.source.updatedAt);
      requireSource(created !== null && modified !== null && modified >= created);
      requireSource(
        staff &&
          staff === staff.trim() &&
          owner &&
          (!owners.has(staff) || owners.get(staff) === owner) &&
          (!ownerIds.has(owner) || ownerIds.get(owner) === staff),
      );
      // A new display name or a recycled name cannot silently claim another user's leads.
      if (index > 0) requireSource(owners.has(staff));
      owners.set(staff, owner);
      ownerIds.set(owner, staff);
      if (
        index === sources.length - 1 &&
        restrictions.some((i) => !['', '0', 'no', 'false'].includes(raw.row[i].trim().toLowerCase()))
      )
        summary.contactRestrictions++;
      if (previous) {
        requireSource(
          previous.source.createdAt === item.source.createdAt &&
            sourceInstant(previous.source.updatedAt) <= modified,
        );
        if (previous.source.raw !== item.source.raw) {
          if (index === sources.length - 1) {
            summary.changed++;
            if (previous.source.updatedAt === item.source.updatedAt) summary.equalTimeChanges++;
            if (previous.lead.stage !== item.lead.stage) summary.stageChanges++;
            responseStats(summary, previous, item);
          }
          const track = tracks.get(item.id);
          track.updates.push(revision(previous, item));
          track.changedAt.push(index);
        }
      } else {
        if (index === sources.length - 1) summary.added++;
        tracks.set(item.id, { base: item, updates: [], changedAt: [index] });
      }
      next.set(item.id, item);
    }
    for (const id of last.keys()) requireSource(next.has(id));
    last = next;
  }
  summary.rows = last.size;
  summary.owners = ownerIds.size;
  summary.statuses = new Set(plan.candidates.map((item) => item.source.status)).size;
  summary.originalsAdded = last.size - history.summary.rows;
  for (const item of last.values()) {
    const track = tracks.get(item.id);
    track.latest = item;
    track.fingerprint = claimOf(item).fingerprint;
    const payload = proposedPayload(track);
    const review = espoReview(payload.details);
    requireSource(!review.unavailable && matchesSnapshot({ $id: item.id, ...payload }, track));
    for (const key of contactFields) {
      if (!payload[key]) continue;
      if (contactCounts[key].has(payload[key]))
        summary[key === 'emailKey' ? 'sharedEmailRows' : 'sharedPhoneRows']++;
      contactCounts[key].add(payload[key]);
    }
    summary.earlierResponses += review.previous.length;
    summary.responses += review.followUps.length;
    if (review.followUps.length) summary.withResponses++;
  }
  // A completed receipt may predate the most recent export. Retain one
  // binding per valid source prefix so it can be checked against that exact
  // export, target and all preceding receipts, even after a newer snapshot.
  const hashes = sources.map(digest);
  const journalHash = digest(journal);
  const snapshotBindings = hashes.map((_, index) =>
    index === 0 ? null : digest([hashes.slice(0, index + 1), mapping, journalHash]),
  );
  return {
    summary,
    history,
    plan,
    tracks,
    original,
    confirmedIds: new Set(original.confirmedIds),
    minimumRevisions: new Map(),
    system: mapping.sourceSystem,
    snapshotBindings,
    binding: snapshotBindings.at(-1),
  };
}

function proposedPayload(track) {
  const payload = leadPayload(track.latest);
  if (track.updates.length) {
    payload.details = JSON.stringify({ espo: claimOf(track.base), espoUpdates: track.updates });
    requireSource(Buffer.byteLength(payload.details) <= 65536);
  }
  return payload;
}

// A valid prefix permits resumption without treating a locally edited CRM
// attribute as evidence of the original Espo value.
function knownRevision(document, track) {
  if (document?.$id !== track.base.id || !sameSource(document, track.base)) return -1;
  const details = JSON.parse(document.details);
  if (!Object.hasOwn(details, 'espoUpdates')) return 0;
  const entries = details.espoUpdates;
  if (
    !Array.isArray(entries) ||
    !entries.length ||
    entries.length > track.updates.length ||
    !equal(entries, track.updates.slice(0, entries.length))
  )
    return -1;
  return entries.length;
}

// A prior accepted prefix identifies an unchanged record after a lost reply.
// Never treat this as a successful PATCH.
export function hasEarlierSnapshot(document, track) {
  if (!track) return false;
  const known = knownRevision(document, track);
  return known >= 0 && known < track.updates.length;
}

export function matchesSnapshot(document, track) {
  if (!track || knownRevision(document, track) !== track.updates.length) return false;
  try {
    const { espo, espoUpdates } = JSON.parse(document.details);
    const current = espoUpdates ? replayEspoUpdates(espo, espoUpdates).latest : espo;
    return equal(current, claimOf(track.latest));
  } catch {
    return false;
  }
}

// The original CSV, completed receipts and any recovered write set a lower
// bound. A rollback to an older snapshot must be investigated before replay.
export function rememberConfirmation(
  context,
  id,
  fingerprint,
  snapshot = context.snapshotBindings.length - 1,
) {
  const track = context.tracks.get(id);
  // An answer can change and then revert without the source clock advancing.
  // Use the confirmed snapshot position, never the first matching value.
  const index = track.changedAt.findLastIndex((source) => source <= snapshot);
  requireSource(index >= 0);
  const expected = index ? track.updates[index - 1].fingerprint : claimOf(track.base).fingerprint;
  requireSource(expected === fingerprint);
  context.confirmedIds.add(id);
  context.minimumRevisions.set(id, Math.max(index, context.minimumRevisions.get(id) ?? 0));
}
export function confirmedRevisionPresent(context, id, doc) {
  const track = context.tracks.get(id);
  return Boolean(track && doc && knownRevision(doc, track) >= (context.minimumRevisions.get(id) ?? 0));
}

function makePatch(document, track, index) {
  const details = JSON.parse(document.details);
  const before = index ? track.updates[index - 1].mapped : track.base.lead;
  const next = leadPayload(track.latest);
  if (
    document.duplicateOf ||
    document.owner !== before.owner ||
    before.owner !== next.owner ||
    !Number.isSafeInteger(document.version) ||
    document.version < 1 ||
    document.version >= Number.MAX_SAFE_INTEGER
  )
    return null;
  const patch = {
    details: JSON.stringify({ ...details, espoUpdates: track.updates }),
    version: document.version + 1,
  };
  if (Buffer.byteLength(patch.details) > 65536) return null;
  const oldPayload = leadPayload({ ...track.base, lead: before });
  for (const key of mutable) {
    if (equalField(key, before[key], next[key]) || equalField(key, document[key], next[key])) continue;
    if (!equalField(key, document[key], before[key])) return null;
    if (key === 'stage' && (closureStages.includes(document.stage) || closureStages.includes(next.stage)))
      return null;
    if (key === 'email' || key === 'phone') {
      if (
        document.contactGroup ||
        !next[key] ||
        document[key + 'Key'] !== oldPayload[key + 'Key'] ||
        !next[key + 'Key']
      )
        return null;
      patch[key + 'Key'] = next[key + 'Key'];
    }
    patch[key] = next[key];
  }
  return patch;
}

function ownerAllowed(staff, id) {
  return eligible(staff) && staff.$id === id && staff.role === 'counselor';
}

async function assess(track, context, target) {
  const id = track.latest.id,
    doc = await target.getLead(id);
  let patch, action;
  if (!doc) {
    if (context.confirmedIds.has(id)) return { action: 'missingConfirmed' };
    patch = proposedPayload(track);
    action = 'create';
  } else {
    const current = knownRevision(doc, track);
    if (current < 0) return { action: 'identityConflict' };
    if (current < (context.minimumRevisions.get(id) ?? 0)) return { action: 'missingConfirmed' };
    if (current === track.updates.length) return { action: 'matched' };
    patch = makePatch(doc, track, current);
    if (!patch) return { action: 'localConflict' };
    action = 'update';
  }
  for (const field of contactFields) {
    if (!patch[field]) continue;
    const matches = await target.findContacts(field, patch[field]);
    if (!Array.isArray(matches)) throw Error('Contact review unavailable');
    for (const row of matches) {
      const other = context.tracks.get(row.$id);
      if (!other || knownRevision(row, other) < 0) return { action: 'contactConflict' };
    }
  }
  const binding = digest([
    id,
    doc?.version,
    doc?.details,
    ...identityFields.map((k) => doc?.[k]),
    doc?.contactGroup,
    doc?.priority,
    doc?.nextFollowUp,
    doc?.duplicateOf,
    doc?.emailKey,
    doc?.phoneKey,
    patch,
  ]);
  return { action, patch, binding, before: leadState(doc), after: leadState({ ...doc, ...patch, $id: id }) };
}

// Appwrite assigns metadata and optional empty string defaults on create.
// Hash all business fields including local workflow data, ignoring only
// absent optional strings and server metadata. Keep access grants in scope.
export function leadState(doc) {
  if (!doc) return digest(null);
  const fields = Object.keys(doc)
    .filter((k) => !k.startsWith('$') && doc[k] !== null && doc[k] !== undefined && doc[k] !== '')
    .sort()
    .map((k) => [k, doc[k]]);
  return digest([doc.$id, doc.$permissions ?? [], fields]);
}
export function recoveryContext(context, targetIdentity) {
  return digest(['espo-write-v1', context.binding, targetIdentity]);
}

// Reconcile the whole target, including source claims under unexpected IDs.
// The decision token binds private input content, target identity and exact
// changes. Only aggregate counts and the opaque decision token leave this layer.
export async function reviewCatchup(context, target, { targetIdentity = '', heldBy, onProgress } = {}) {
  const { tracks, original, system } = context;
  const report = {
    ...context.summary,
    matched: 0,
    create: 0,
    update: 0,
    missingConfirmed: 0,
    invalidOwner: 0,
    localConflict: 0,
    contactConflict: 0,
    identityConflict: 0,
    outsideExport: 0,
    staged: 0,
    locked: false,
    blocked: false,
    preservedCRMEdits: 0,
    localOwnerDifferences: 0,
    localStageDifferences: 0,
    matchedResponses: 0,
    matchedEarlier: 0,
  };
  const namespace = 'espo-import:' + system;
  const pending = original.pending;
  const locks = await Promise.all([
    target.getLock(namespace),
    target.getLock('staff:access'),
    pending ? target.getLock('lead:' + pending.id) : null,
  ]);
  if (heldBy) report.locked = locks[0]?.owner !== heldBy || locks[0]?.key !== namespace;
  else report.locked = Boolean(locks[0]);
  report.locked ||= Boolean(locks[1] || locks[2]);
  const cache = await snapshotTarget(
    { getStaff: (id) => target.getStaff(id), scanLeadPage: (cursor) => target.scanLeadPage(cursor, true) },
    {
      onDocument(doc) {
        if (tracks.has(doc.$id)) return;
        try {
          if (JSON.parse(doc.details)?.espo?.system === system) report.outsideExport++;
        } catch {
          /* unrelated legacy details */
        }
      },
    },
  );
  for (const id of new Set([...tracks.values()].map((track) => track.latest.lead.owner))) {
    if (!ownerAllowed(await cache.getStaff(id), id)) report.invalidOwner++;
  }
  const work = [],
    preserved = [];
  let checked = 0;
  for (const [id, track] of tracks) {
    const { action, binding, patch, before, after } = await assess(track, context, cache);
    report[action]++;
    if (action === 'matched' || action === 'update') {
      const doc = await cache.getLead(id);
      const current = { ...doc, ...patch };
      const affected = differences(current, track.latest.lead);
      if (affected.length) {
        report.preservedCRMEdits++;
        if (affected.includes('owner')) report.localOwnerDifferences++;
        if (affected.includes('stage')) report.localStageDifferences++;
        preserved.push(digest([id, current.version, ...affected.map((key) => [key, current[key]])]));
      }
      if (action === 'matched') {
        const view = espoReview(doc.details);
        if (view.unavailable) throw Error('Invalid target history');
        report.matchedResponses += view.followUps.length;
        report.matchedEarlier += view.previous.length;
      }
    }
    if (binding) work.push({ id, action, binding, before, after });
    if (++checked % 500 === 0 || checked === tracks.size)
      onProgress?.({ phase: 'review', checked, total: tracks.size });
  }
  report.staged = work.length;
  report.blocked = Boolean(
    report.contactRestrictions ||
    report.missingConfirmed ||
    report.invalidOwner ||
    report.localConflict ||
    report.contactConflict ||
    report.identityConflict ||
    report.outsideExport ||
    report.locked ||
    (pending && pending.stage !== 'confirmed'),
  );
  const preservedDigest = digest(preserved);
  const token = digest(['espo-catchup-1', context.binding, targetIdentity, report, work, preservedDigest]);
  return { report, token, work, preservedDigest };
}

function verifiedWrite(row, patch, track) {
  return (
    row &&
    Object.entries(patch).every(([field, value]) => row[field] === value) &&
    matchesSnapshot(row, track)
  );
}

// Guards are shared with the CRM and original importer. Keep all locks on an
// uncertain write. Never retry a POST/PATCH or treat a timeout as a rejection.
export function checkWriteWindow(maxWrites, stopBefore) {
  if (maxWrites !== undefined && (!Number.isSafeInteger(maxWrites) || maxWrites < 1 || maxWrites > 10000))
    throw Error('Invalid catch-up batch size');
  if (stopBefore !== undefined && (!Number.isSafeInteger(stopBefore) || stopBefore <= 0))
    throw Error('Invalid catch-up cutoff');
}

export async function applyCatchup(
  context,
  target,
  {
    journal,
    token,
    targetIdentity = '',
    exclusive = false,
    priorRecovered = false,
    shouldPause,
    onProgress,
    maxWrites,
    stopBefore,
    now = Date.now,
  } = {},
) {
  if (
    !journal?.owner ||
    !token ||
    exclusive !== true ||
    (context.original.pending && priorRecovered !== true)
  )
    throw Error('Missing supervised recovery, maintenance or review');
  checkWriteWindow(maxWrites, stopBefore);
  const expired = () => {
    if (stopBefore === undefined) return false;
    const at = now();
    return !Number.isSafeInteger(at) || at >= stopBefore;
  };
  const pauseRequested = async () => {
    if (expired()) return 'cutoff';
    if (await shouldPause?.()) return 'operator';
    return expired() ? 'cutoff' : undefined;
  };
  const result = {
    created: 0,
    updated: 0,
    matched: 0,
    verified: 0,
    uncertain: 0,
    paused: false,
    conflict: false,
    busy: false,
  };
  function pause(reason, total) {
    result.paused = true;
    result.pauseReason = reason;
    if (total !== undefined) result.remaining = total - result.created - result.updated;
    return result;
  }
  await journal.assertClear();
  const initial = await pauseRequested();
  if (initial) return pause(initial);
  const lock = target.importLock(context.system, journal.owner);
  await lock.acquire();
  let safe = false;
  try {
    safe = true;
    const reviewed = await reviewCatchup(context, target, {
      heldBy: journal.owner,
      targetIdentity,
      onProgress,
    });
    if (reviewed.report.blocked || token !== reviewed.token) throw Error('Review expired or blocked');
    result.matched = reviewed.report.matched;
    const total = reviewed.work.length;
    for (const job of reviewed.work) {
      const reason = result.created + result.updated === maxWrites ? 'limit' : await pauseRequested();
      if (reason) {
        pause(reason, total);
        break;
      }
      const track = context.tracks.get(job.id),
        hash = track.fingerprint;
      const lead = target.lockFor('lead:' + job.id, journal.owner),
        staff = target.lockFor('staff:access', journal.owner);
      safe = false;
      await journal.begin(job.id, hash, {
        action: job.action,
        before: job.before,
        after: job.after,
        context: recoveryContext(context, targetIdentity),
      });
      if (!(await acquireWhenAvailable(lead))) {
        await journal.finish(job.id, hash);
        result.busy = true;
        break;
      }
      if (!(await acquireWhenAvailable(staff))) {
        await lead.release();
        await journal.finish(job.id, hash);
        result.busy = true;
        break;
      }
      let release = false;
      try {
        const owner = track.latest.lead.owner;
        const [item, account] = await Promise.all([assess(track, context, target), target.getStaff(owner)]);
        if (
          item.binding !== job.binding ||
          item.action !== job.action ||
          item.before !== job.before ||
          item.after !== job.after ||
          !ownerAllowed(account, owner)
        ) {
          result.conflict = true;
          release = true;
          break;
        }
        // Acquiring the locks and reading contacts can take most of a short
        // window. A clean stop is still possible before the durable intent.
        // Once the intent starts always complete readback and confirmation,
        // or leave the exact journal and locks for supervised recovery.
        const beforeIntent = await pauseRequested();
        if (beforeIntent) {
          pause(beforeIntent, total);
          release = true;
          break;
        }
        try {
          await journal.intent(job.id, hash);
          if (job.action === 'create') await target.createLead(job.id, item.patch);
          else await target.refreshLead(job.id, item.patch);
          const observed = await target.getLead(job.id);
          if (!verifiedWrite(observed, item.patch, track) || leadState(observed) !== job.after)
            throw Error('Readback mismatch');
          await journal.confirm(job.id, hash);
          if (job.action === 'create') result.created++;
          else result.updated++;
          release = true;
        } catch {
          result.uncertain++;
          return result;
        }
      } finally {
        if (release) {
          await staff.release();
          await lead.release();
          await journal.finish(job.id, hash);
          safe = true;
        }
      }
      const processed = result.created + result.updated;
      if (processed % 25 === 0 || processed === total || processed === maxWrites)
        onProgress?.({
          phase: 'write',
          processed,
          total: reviewed.work.length,
          created: result.created,
          updated: result.updated,
        });
    }
    await journal.assertClear();
    safe = true;
    if (!result.paused && !result.conflict && !result.busy) {
      const final = await reviewCatchup(context, target, {
        heldBy: journal.owner,
        targetIdentity,
        onProgress,
      });
      if (
        final.report.blocked ||
        final.report.matched !== context.tracks.size ||
        final.report.matchedResponses !== context.summary.responses ||
        final.report.matchedEarlier !== context.summary.earlierResponses ||
        final.preservedDigest !== reviewed.preservedDigest
      )
        result.conflict = true;
      else {
        result.verified = final.report.matched;
        result.verifiedResponses = final.report.matchedResponses;
        result.verifiedEarlier = final.report.matchedEarlier;
        result.preservedCRMEdits = final.report.preservedCRMEdits;
      }
    }
    return result;
  } finally {
    if (safe) await lock.release();
  }
}
