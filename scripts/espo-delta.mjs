import { createHash } from 'node:crypto';
import { replayEspoUpdates } from '../app/admin/enquiry-profile.ts';
import { espoLeadId } from './espo-lead-plan.mjs';
import { importEspoPlan, leadPayload, sameSource, snapshotTarget } from './espo-lead-import.mjs';
import { deltaPlan, sameWindow, sourceInstant } from './espo-source.mjs';

export const batchLimit = 200;
const digest = (value) => createHash('sha256').update(value).digest('hex');

function priorClaim(item, system) {
  let claim,details;
  try {
    details=JSON.parse(item.details);
    claim = details.espo;
  } catch {
    return;
  }
  if (claim?.system !== system) return;
  try {
    const original = { source: { system, id: claim.id, raw: JSON.stringify(claim.raw) }, lead: claim.mapped };
    if (
      espoLeadId(system, claim.id) === item.$id &&
      sameSource(item, original) &&
      Array.isArray(claim.raw.header) &&
      Array.isArray(claim.raw.row) &&
      claim.raw.header.length === claim.raw.row.length &&
      typeof claim.mapped === 'object'
    ){
      if(!Object.hasOwn(details,'espoUpdates'))return claim;
      const {latest}=replayEspoUpdates(claim,details.espoUpdates,(entry)=>sameSource(
        {details:JSON.stringify({espo:entry})},
        {source:{system,id:entry.id,raw:JSON.stringify(entry.raw)},lead:entry.mapped}
      ));
      // Journal identities stay pinned to the first import. Only compare
      // modification times against the latest accepted source snapshot.
      return {...claim,raw:latest.raw};
    }
  } catch {
    /* Count as invalid below. */
  }
  return null;
}

function countChange(report, identity, original) {
  const previous = sourceInstant(original);
  const latest = sourceInstant(identity.modifiedAt ?? identity.createdAt);
  if (previous === null) report.versionUnknown++;
  else if (latest !== previous) report.sourceChanged++;
}

export function checkBaseline(plan, system) {
  const rows = new Map();
  if (!plan.summary.rows || plan.summary.blocked || plan.summary.rows !== plan.candidates.length) {
    throw Error('Invalid historical snapshot');
  }
  for (const item of plan.candidates) {
    if (
      !item.lead ||
      item.source.system !== system ||
      rows.has(item.id) ||
      item.id !== espoLeadId(system, item.source.id)
    )
      throw Error('Invalid historical snapshot');
    rows.set(item.id, item);
  }
  return rows;
}
// All numbered columns in the reviewed source need a corresponding API field.
// The API may return null for a particular lead. An omitted field is different.
export function checkFollowUpCoverage(baseline, config) {
  const levels = (labels) =>
    labels.map((label) => /^c?follow[ _-]*up[ _-]*([1-9]\d?)$/i.exec(label.trim())?.[1]).filter(Boolean);
  const expected = levels(JSON.parse(baseline.candidates[0].source.raw).header);
  const actual = levels(config.fields);
  if (expected.some((level) => !actual.includes(level))) throw Error('Missing historical follow-up fields');
}

async function checkNewRecords(items, source, config, report, issues) {
  const records = [];
  let bytes = 0;
  for (const identity of items) {
    const record = await source.read(identity);
    if (
      record.id !== identity.id ||
      record.createdAt !== identity.createdAt ||
      record.modifiedAt !== identity.modifiedAt
    ) {
      throw Error('Source changed during comparison');
    }
    if ((bytes += Buffer.byteLength(JSON.stringify(record))) > 32 * 1024 * 1024)
      throw Error('Source batch too large');
    records.push(record);
  }
  const delta = deltaPlan(records, config);
  const { plan } = delta;
  report.unmappedOwner = plan.summary.unmappedOwner;
  report.unmappedStatus = plan.summary.unmappedStatus;
  const contacts = new Map();
  for (const [index, item] of plan.candidates.entries()) {
    if (!item.lead) {
      issues.set(index, item.reasons);
      continue;
    }
    let data;
    try {
      data = leadPayload(item);
    } catch {
      issues.set(index, ['size']);
      continue;
    }
    for (const field of ['emailKey', 'phoneKey']) {
      if (!data[field]) continue;
      const key = field + ':' + data[field];
      if (contacts.has(key)) {
        issues.set(contacts.get(key), ['shared-contact']);
        issues.set(index, ['shared-contact']);
      } else contacts.set(key, index);
    }
  }
  return delta;
}

// Never compare CSV bytes to an API response or use current staff-edited fields as identity.
export async function compareEspo({ baseline, config, source, target, seen = new Map() }) {
  const system = config.mapping.sourceSystem;
  const history = checkBaseline(baseline, system);
  const report = {
    sourceRows: 0,
    baselineRows: history.size,
    baselineMissing: 0,
    missingSource: 0,
    matched: 0,
    sourceChanged: 0,
    versionUnknown: 0,
    identityConflicts: 0,
    newRows: 0,
    checked: 0,
    deferred: 0,
    ready: 0,
    unmappedOwner: 0,
    unmappedStatus: 0,
    rejected: 0,
    contactOrOwnerConflicts: 0,
    created: 0,
    uncertain: 0,
    locked: false,
  };
  const claims = new Map();
  const first = await source.list();
  report.sourceRows = first.size;
  const snapshot = await snapshotTarget(target, {
    onDocument(item) {
      const claim = priorClaim(item, system);
      if (claim === null) report.identityConflicts++;
      if (claim) claims.set(item.$id, claim);
    },
  });
  const confirmed = new Map();
  for (const item of history.values()) {
    const current = await snapshot.getLead(item.id);
    if (!current) report.baselineMissing++;
    else if (!sameSource(current, item)) report.identityConflicts++;
    else report.matched++;
    const identity = first.get(item.source.id);
    if (!identity) report.missingSource++;
    else {
      const raw=claims.get(item.id)?.raw;
      countChange(report, identity, raw?.row[raw.header.indexOf('modifiedAt')]??item.source.updatedAt);
    }
  }
  // Committed rows cannot become fresh arrivals after a target rollback.
  for (const [id, hash] of seen) if (claims.get(id)?.fingerprint !== hash) report.identityConflicts++;
  for (const [id, claim] of claims) {
    if (history.has(id)) continue;
    const identity = first.get(claim.id);
    if (!identity) report.missingSource++;
    else {
      const index = claim.raw.header.indexOf('modifiedAt');
      const prior = claim.raw.row[index] ?? '';
      countChange(report, identity, prior || claim.raw.row[claim.raw.header.indexOf('createdAt')]);
      report.matched++;
      confirmed.set(id, claim.fingerprint);
    }
  }
  const additions = [];
  for (const identity of first.values()) {
    const id = espoLeadId(system, identity.id);
    if (history.has(id) || claims.has(id) || seen.has(id)) continue;
    if (await snapshot.getLead(id)) {
      report.identityConflicts++;
      continue;
    }
    additions.push(identity);
  }
  additions.sort((a, b) => sourceInstant(a.createdAt) - sourceInstant(b.createdAt) || (a.id < b.id ? -1 : 1));
  report.newRows = additions.length;
  report.checked = Math.min(batchLimit, additions.length);
  report.deferred = report.newRows - report.checked;
  const issues = new Map();
  const delta = await checkNewRecords(additions.slice(0, batchLimit), source, config, report, issues);
  report.rejected = issues.size;
  if (report.checked && !report.rejected) {
    const assessment = await importEspoPlan(delta.plan, snapshot, {
      onAssessment(row, reason) {
        if (reason !== 'ready') issues.set(row - 2, [reason]);
      },
    });
    report.ready = assessment.ready;
    report.contactOrOwnerConflicts = assessment.conflicts;
  }
  // An offset is not a checkpoint. A second full comparison detects moving pages and lost visibility.
  if (!sameWindow(first, await source.list())) throw Error('Source changed during comparison');
  report.locked = !!(
    (await target.getLock('espo-import:' + system)) || (await target.getLock('staff:access'))
  );
  const blocked = Boolean(
    report.locked ||
    report.baselineMissing ||
    report.identityConflicts ||
    report.missingSource ||
    report.checked !== report.ready ||
    report.rejected ||
    report.contactOrOwnerConflicts,
  );
  const review = additions.slice(0, batchLimit).map(({ id }, index) => ({
    targetId: espoLeadId(system, id),
    reasons: issues.get(index) ?? [],
  }));
  return { report, blocked, delta, confirmed, review };
}

export function bindingFor({ csv, mapping, apiMap, delimiter, env }) {
  // Only non-secret configuration and content digests are bound to the private dry run.
  return {
    mappingHash: digest(apiMap),
    binding: digest(
      JSON.stringify([
        'espo-bridge-1',
        digest(csv),
        digest(mapping),
        delimiter,
        env.ESPO_API_BASE_URL,
        env.APPWRITE_ENDPOINT,
        env.APPWRITE_PROJECT_ID,
        env.APPWRITE_DATABASE_ID,
      ]),
    ),
  };
}
