import { getDocument, listDocuments, query } from '~/lib/appwrite.server';
import { allow, audit, leadFor } from './crm.server';
import { canManage, isRestrictedManager, type Lead, type Staff } from './domain';
import { snapshot } from './case-checklists.server';
import { documentChecklist, type ClientDocument } from './document-domain';
import { documentVersionLinks } from './document-version-store.server';
import { teamQueue } from './team-queues.server';
import { requireActiveTeam } from './team-scope.server';
import type { CaseRecord } from './operations.server';
import { csvCell } from './reports.server';
import { aggregateVersion, compareAggregate, reportCsv, reportTimestamp } from './report-period.server';
const id = /^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/;
function sameActor(original: Staff, current: Staff, team: boolean) {
  allow(
    current.active &&
      !current.revocationPending &&
      current.$id === original.$id &&
      (team
        ? isRestrictedManager(current) && current.teamId === original.teamId
        : canManage(current) && !isRestrictedManager(current)),
  );
}
async function documents(leadId: string) {
  const { documents } = await listDocuments<ClientDocument>('documents', [
    query('select', undefined, [
      '$id',
      'leadId',
      'category',
      'status',
      'expiresAt',
      'scannedAt',
      'reviewVersion',
    ]),
    query('equal', 'leadId', [leadId]),
    query('orderAsc', '$id'),
    query('limit', undefined, [101]),
  ]);
  if (
    documents.length > 101 ||
    new Set(documents.map((row) => row.$id)).size !== documents.length ||
    documents.some((row) => !id.test(row.$id || '') || row.leadId !== leadId)
  )
    throw new Response('Document inventory could not be reviewed safely.', { status: 503 });
  return documents;
}
export async function documentReadiness(staff: Staff, refresh: () => Promise<Staff>, after: string) {
  if (
    process.env.CRM_DOCUMENT_READINESS_REPORT_ENABLED !== 'true' ||
    process.env.CRM_CASE_CHECKLISTS_ENABLED !== 'true' ||
    process.env.CRM_DOCUMENT_VERSIONING_ENABLED !== 'true'
  )
    throw new Response('Document readiness is unavailable.', { status: 404 });
  if (after && !id.test(after)) throw new Response('Invalid report cursor.', { status: 400 });
  const team = isRestrictedManager(staff);
  if (team) {
    allow(staff.active && !staff.revocationPending);
    await requireActiveTeam(staff);
  } else {
    allow(staff.active && !staff.revocationPending && canManage(staff));
  }
  let cases: CaseRecord[],
    next = '',
    incomplete = false;
  if (team) {
    const result = await teamQueue<CaseRecord>(staff, 'cases', after);
    cases = result.records;
    next = result.next;
    incomplete = Boolean(result.incomplete);
  } else {
    const page = await listDocuments<CaseRecord>('cases', [
      query('select', undefined, ['$id', 'leadId', 'kind', 'institution', 'stage', 'version']),
      ...(after ? [query('greaterThan', '$id', [after])] : []),
      query('orderAsc', '$id'),
      query('limit', undefined, [26]),
    ]);
    if (page.documents.length > 26)
      throw new Response('Applications could not be paged safely.', { status: 503 });
    let previous = after;
    for (const row of page.documents) {
      if (!id.test(row.$id || '') || (previous && row.$id <= previous))
        throw new Response('Applications could not be paged safely.', { status: 503 });
      previous = row.$id;
    }
    cases = page.documents.slice(0, 25);
    next = page.documents.length > 25 ? cases.at(-1)?.$id || '' : '';
  }
  if (
    cases.length > 25 ||
    (next && (!id.test(next) || next === after || next !== cases.at(-1)?.$id)) ||
    new Set(cases.map((row) => row.$id)).size !== cases.length ||
    cases.some(
      (row, index) =>
        row.$id <= (index === 0 ? after : cases[index - 1].$id) ||
        !id.test(row.$id || '') ||
        !id.test(row.leadId || '') ||
        typeof row.institution !== 'string' ||
        typeof row.kind !== 'string' ||
        typeof row.stage !== 'string' ||
        !Number.isSafeInteger(row.version) ||
        row.version < 1,
    )
  )
    throw new Response('Application data needs review.', { status: 503 });
  const now = Date.now(),
    rows: {
      id: string;
      institution: string;
      kind: string;
      stage: string;
      state: string;
      ready: number;
      required: number;
      missing: number;
      review: number;
      attention: number;
    }[] = [];
  for (let start = 0; start < cases.length; start += 5) {
    rows.push(
      ...(await Promise.all(
        cases.slice(start, start + 5).map(async (item) => {
          const lead = await leadFor(staff, item.leadId),
            saved = await snapshot(item.$id);
          let state = 'no-checklist',
            ready = 0,
            required = 0,
            missing = 0,
            review = 0,
            attention = 0;
          if (saved) {
            const initialLinks = await documentVersionLinks(item.leadId),
              first = await documents(item.leadId);
            if (first.length > 100) state = 'document-limit';
            else {
              const second = await documents(item.leadId),
                links = await documentVersionLinks(item.leadId);
              if (
                JSON.stringify(first) !== JSON.stringify(second) ||
                links.version !== initialLinks.version ||
                JSON.stringify(links.links) !== JSON.stringify(initialLinks.links)
              )
                throw new Response('Documents changed while preparing the report. Refresh.', { status: 409 }); // Unverified, future or malformed evidence must never make a requirement ready.
              const byId = new Map(
                first.map((row) => {
                  const stamp = reportTimestamp(row.scannedAt);
                  const badExpiry = !!row.expiresAt && !Number.isFinite(reportTimestamp(row.expiresAt));
                  const checked = { ...row };
                  if (!Number.isFinite(stamp) || stamp > now || badExpiry) checked.scannedAt = '';
                  return [row.$id, checked] as const;
                }),
              );
              for (const link of links.links) {
                const previous = byId.get(link.previous),
                  following = byId.get(link.next);
                if (!previous || !following || previous.category !== following.category)
                  throw new Response('Document versions need review.', { status: 409 });
                previous.superseded = true;
              }
              const checks = documentChecklist([...byId.values()], now).filter((row) =>
                saved.selected.includes(row.category),
              );
              if (!checks.length || checks.length !== saved.selected.length)
                throw new Response('Checklist data needs review.', { status: 409 });
              required = checks.length;
              ready = checks.filter((row) => row.status === 'Ready').length;
              missing = checks.filter((row) => row.status === 'Not uploaded').length;
              review = checks.filter((row) => row.status === 'Awaiting review').length;
              attention = checks.filter((row) => row.status === 'Needs attention').length;
              state = ready === required ? 'ready' : 'incomplete';
            }
          }
          const [latest, latestLead, latestSnapshot] = await Promise.all([
            getDocument<CaseRecord>('cases', item.$id),
            leadFor(staff, item.leadId),
            snapshot(item.$id),
          ]);
          if (
            latest.$id !== item.$id ||
            lead.$id !== item.leadId ||
            latestLead.$id !== lead.$id ||
            latest.leadId !== item.leadId ||
            latest.version !== item.version ||
            latest.institution !== item.institution ||
            latest.kind !== item.kind ||
            latest.stage !== item.stage ||
            latestLead.version !== lead.version ||
            (saved?.version || 0) !== (latestSnapshot?.version || 0) ||
            JSON.stringify(saved?.selected || []) !== JSON.stringify(latestSnapshot?.selected || [])
          )
            throw new Response('Application or checklist changed. Refresh.', { status: 409 });
          return {
            id: item.$id,
            institution: item.institution,
            kind: item.kind,
            stage: item.stage,
            state,
            ready,
            required,
            missing,
            review,
            attention,
          };
        }),
      )),
    );
  }
  const current = await refresh();
  sameActor(staff, current, team);
  if (team) await requireActiveTeam(current);
  const result = { teamScoped: team, after, rows, next, incomplete };
  return {
    ...result,
    asOf: new Date(now).toISOString(),
    snapshot: aggregateVersion(staff, 'readiness', result),
  };
}

export async function exportDocumentReadiness(
  staff: Staff,
  refresh: () => Promise<Staff>,
  after: string,
  expected?: string,
) {
  const report = await documentReadiness(staff, refresh, after);
  if (report.incomplete || report.rows.some((row) => row.state === 'document-limit'))
    throw new Response('The page may be incomplete. Refresh before exporting.', { status: 409 });
  if (!report.rows.length) throw new Response('No applications on this page to export.', { status: 409 });
  compareAggregate(report.snapshot, expected);
  const current = await refresh();
  sameActor(staff, current, report.teamScoped);
  if (report.teamScoped) await requireActiveTeam(current);
  const lines = [
    [
      'Application reference',
      'Institution',
      'Type',
      'Current stage',
      'Checklist state',
      'Ready categories',
      'Required categories',
      'Missing categories',
      'Awaiting review',
      'Needs attention',
    ]
      .map(csvCell)
      .join(','),
  ];
  for (const row of report.rows)
    lines.push(
      [
        row.id,
        row.institution,
        row.kind,
        row.stage,
        row.state,
        row.state === 'no-checklist' || row.state === 'document-limit' ? '' : row.ready,
        row.state === 'no-checklist' || row.state === 'document-limit' ? '' : row.required,
        row.state === 'no-checklist' || row.state === 'document-limit' ? '' : row.missing,
        row.state === 'no-checklist' || row.state === 'document-limit' ? '' : row.review,
        row.state === 'no-checklist' || row.state === 'document-limit' ? '' : row.attention,
      ]
        .map(csvCell)
        .join(','),
    );
  await audit(current, current.$id, 'export', 'Document readiness page export requested', {
    count: report.rows.length,
    ...(report.teamScoped ? { scope: 'team', teamId: staff.teamId } : {}),
  });
  const latest = await refresh();
  sameActor(staff, latest, report.teamScoped);
  if (report.teamScoped) await requireActiveTeam(latest);
  return reportCsv(lines, 'document-readiness-page', report.snapshot);
}
