import { listDocuments, query } from '~/lib/appwrite.server';
import { allow, audit } from './crm.server';
import { caseStagesFor, canManage, isRestrictedManager, type Lead, type Staff } from './domain';
import { requireActiveTeam } from './team-scope.server';
import { csvCell, reportLimit, requireReportAccess, scanLeads } from './reports.server';
import { aggregateVersion, cohortWindow, compareAggregate, reportCsv } from './report-period.server';
type Count = { total: number; withCase: number; enrolled: number; unknownEnrolled: number };
type Cohort = Count & { sources: Map<string, Count>; caseStages: Map<string, number> };
type Candidate = { id: string; month: string; source: string; updatedAt: string };
type CaseRow = { $id: string; leadId: string; kind: string; stage: string };
const zero = (): Count => ({ total: 0, withCase: 0, enrolled: 0, unknownEnrolled: 0 });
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
export async function applicationCohorts(staff: Staff, refresh: () => Promise<Staff>, period = 12) {
  if (process.env.CRM_APPLICATION_COHORTS_ENABLED !== 'true')
    throw new Response('Application cohort reporting is unavailable.', { status: 404 });
  const team = isRestrictedManager(staff);
  if (team) {
    allow(staff.active && !staff.revocationPending);
    await requireActiveTeam(staff);
  } else {
    requireReportAccess(staff);
    allow(!staff.revocationPending);
  }
  const now = new Date(),
    window = cohortWindow(now, period),
    cohorts = new Map(
      window.months.map((month) => [
        month,
        { ...zero(), sources: new Map<string, Count>(), caseStages: new Map<string, number>() } as Cohort,
      ]),
    ),
    candidates: Candidate[] = [];
  const leadScan = await scanLeads(
    ['$id', '$createdAt', '$updatedAt', 'source', 'duplicateOf'],
    (lead) => {
      const month = window.include(lead);
      if (!month) return;
      if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(lead.$id) || !lead.$updatedAt)
        throw new Response('Enquiry data could not be reviewed safely.', { status: 503 });
      candidates.push({
        id: lead.$id,
        month,
        source: typeof lead.source === 'string' && lead.source.trim() ? lead.source.trim() : 'Unknown',
        updatedAt: lead.$updatedAt,
      });
    },
    team ? staff.teamId : undefined,
  );
  const candidateMonths = new Map(candidates.map((row) => [row.id, row.month]));
  const states = new Map(
      candidates.map((row) => [row.id, { withCase: false, enrolled: false, unknown: false }]),
    ),
    seen = new Set<string>(),
    caseEvidence = new Map<string, CaseRow>();
  let casesScanned = 0,
    casesTruncated = false,
    invalidCaseFields = 0;
  if (!leadScan.truncated) {
    outer: for (let start = 0; start < candidates.length; start += 50) {
      const ids = candidates.slice(start, start + 50).map((row) => row.id),
        allowed = new Set(ids);
      let cursor = '';
      while (true) {
        const limit = Math.min(100, reportLimit + 1 - casesScanned),
          { documents } = await listDocuments<CaseRow>('cases', [
            query('select', undefined, ['$id', 'leadId', 'kind', 'stage']),
            query('equal', 'leadId', ids),
            query('orderAsc', '$id'),
            query('limit', undefined, [limit]),
            ...(cursor ? [query('cursorAfter', undefined, [cursor])] : []),
          ]);
        if (documents.length > limit)
          throw new Response('Application data could not be paged safely.', { status: 503 });
        for (const row of documents) {
          if (
            !/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(row.$id || '') ||
            seen.has(row.$id) ||
            (cursor && row.$id <= cursor) ||
            !allowed.has(row.leadId)
          )
            throw new Response('Application data could not be scoped safely.', { status: 503 });
          if (casesScanned === reportLimit) {
            casesTruncated = true;
            break outer;
          }
          seen.add(row.$id);
          if (team) caseEvidence.set(row.$id, { ...row });
          cursor = row.$id;
          casesScanned++;
          const state = states.get(row.leadId)!;
          state.withCase = true;
          const valid =
              ['Education', 'Immigration'].includes(row.kind) && caseStagesFor(row.kind).includes(row.stage),
            key = valid ? `${row.kind}: ${row.stage}` : 'Unknown';
          const stageCounts = cohorts.get(candidateMonths.get(row.leadId)!)!.caseStages;
          stageCounts.set(key, (stageCounts.get(key) || 0) + 1);
          if (!valid) {
            invalidCaseFields++;
            state.unknown = true;
          } else if (row.kind === 'Education' && row.stage === 'Enrolled') state.enrolled = true;
        }
        if (documents.length < limit) break;
      }
    }
  }
  if (team) {
    for (let start = 0; start < candidates.length; start += 50) {
      const batch = candidates.slice(start, start + 50),
        { documents } = await listDocuments<Pick<Lead, '$id' | 'teamId'> & { $updatedAt: string }>('leads', [
          query('select', undefined, ['$id', '$updatedAt', 'teamId']),
          query('equal', 'teamId', [staff.teamId]),
          query(
            'equal',
            '$id',
            batch.map((row) => row.id),
          ),
          query('limit', undefined, [50]),
        ]);
      const current = new Map(documents.map((row) => [row.$id, row]));
      if (
        documents.length !== batch.length ||
        current.size !== batch.length ||
        batch.some(
          (row) =>
            current.get(row.id)?.teamId !== staff.teamId || current.get(row.id)?.$updatedAt !== row.updatedAt,
        )
      )
        throw new Response('Team enquiries changed while preparing the report. Refresh.', { status: 409 });
    }
    const evidence = [...caseEvidence.values()];
    for (let start = 0; start < evidence.length; start += 50) {
      const batch = evidence.slice(start, start + 50),
        { documents } = await listDocuments<CaseRow>('cases', [
          query('select', undefined, ['$id', 'leadId', 'kind', 'stage']),
          query(
            'equal',
            '$id',
            batch.map((row) => row.$id),
          ),
          query('limit', undefined, [50]),
        ]);
      const latest = new Map(documents.map((row) => [row.$id, row]));
      if (
        documents.length !== batch.length ||
        latest.size !== batch.length ||
        batch.some((row) => {
          const current = latest.get(row.$id);
          return (
            !current ||
            current.leadId !== row.leadId ||
            current.kind !== row.kind ||
            current.stage !== row.stage
          );
        })
      )
        throw new Response('Team applications changed while preparing the report. Refresh.', { status: 409 });
    }
  }
  for (const candidate of candidates) {
    const cohort = cohorts.get(candidate.month)!,
      state = states.get(candidate.id)!,
      source = cohort.sources.get(candidate.source) || zero();
    cohort.total++;
    source.total++;
    if (state.withCase) {
      cohort.withCase++;
      source.withCase++;
    }
    if (state.enrolled) {
      cohort.enrolled++;
      source.enrolled++;
    } else if (state.unknown) {
      cohort.unknownEnrolled++;
      source.unknownEnrolled++;
    }
    cohort.sources.set(candidate.source, source);
  }
  const current = await refresh();
  sameActor(staff, current, team);
  if (team) await requireActiveTeam(current);
  const result = {
    teamScoped: team,
    period,
    leadsScanned: leadScan.count,
    casesScanned,
    leadsTruncated: leadScan.truncated,
    casesTruncated,
    caseCountsAvailable: !leadScan.truncated && !casesTruncated,
    ...window.coverage(),
    invalidCaseFields,
    months: window.months.map((month) => {
      const value = cohorts.get(month)!,
        sorted = [...value.sources].sort(([a, x], [b, y]) => y.total - x.total || a.localeCompare(b)),
        remainder = sorted
          .slice(20)
          .reduce(
            (sum, [, row]) => ({
              total: sum.total + row.total,
              withCase: sum.withCase + row.withCase,
              enrolled: sum.enrolled + row.enrolled,
              unknownEnrolled: sum.unknownEnrolled + row.unknownEnrolled,
            }),
            zero(),
          );
      return {
        month,
        caseStages: [...value.caseStages]
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([stage, count]) => ({ stage, count })),
        total: value.total,
        withCase: value.withCase,
        enrolled: value.enrolled,
        unknownEnrolled: value.unknownEnrolled,
        sources: sorted.slice(0, 20).map(([source, row]) => ({ source, ...row })),
        remainder,
      };
    }),
  };
  return { ...result, asOf: now.toISOString(), snapshot: aggregateVersion(staff, 'applications', result) };
}
export async function exportApplicationCohorts(
  staff: Staff,
  refresh: () => Promise<Staff>,
  period = 12,
  expected?: string,
) {
  const report = await applicationCohorts(staff, refresh, period);
  if (report.leadsTruncated || report.casesTruncated)
    throw new Response('Export exceeds the reporting limit.', { status: 413 });
  compareAggregate(report.snapshot, expected);
  const current = await refresh();
  sameActor(staff, current, report.teamScoped);
  if (report.teamScoped) await requireActiveTeam(current);
  const lines = [
    [
      'UTC creation month',
      'Current source',
      'Source group',
      'Enquiries',
      'With linked case',
      'With current enrolled education case',
      'Enrolled state unknown',
      'Linked case percent',
      'Enrolled case percent among known',
      'Month total',
      'Marked duplicates excluded',
      'Invalid duplicate markers excluded',
      'Invalid dates excluded',
      'Future dates excluded',
      'Cases with invalid fields',
      'Current case-stage counts (all cases in cohort)',
      'Earlier excluded',
      'Period months',
      'Scope',
    ]
      .map(csvCell)
      .join(','),
  ];
  for (const month of report.months) {
    const rows = month.sources.map((row) => ({
      name: row.source,
      group: 'Source',
      total: row.total,
      withCase: row.withCase,
      enrolled: row.enrolled,
      unknownEnrolled: row.unknownEnrolled,
    }));
    if (month.remainder.total) rows.push({ name: '', group: 'Remaining sources', ...month.remainder });
    if (!rows.length) rows.push({ name: '', group: 'No enquiries', ...zero() });
    for (const row of rows)
      lines.push(
        [
          month.month,
          row.name,
          row.group,
          row.total,
          row.withCase,
          row.enrolled,
          row.unknownEnrolled,
          row.total ? ((100 * row.withCase) / row.total).toFixed(2) : '',
          row.total > row.unknownEnrolled
            ? ((100 * row.enrolled) / (row.total - row.unknownEnrolled)).toFixed(2)
            : '',
          month.total,
          report.markedDuplicates,
          report.invalidDuplicateMarkers,
          report.invalidDates,
          report.futureDates,
          report.invalidCaseFields,
          JSON.stringify(month.caseStages),
          report.earlier,
          report.period,
          report.teamScoped ? 'team' : 'workspace',
        ]
          .map(csvCell)
          .join(','),
      );
  }
  await audit(current, current.$id, 'export', 'Application cohort export requested', {
    period,
    leadsScanned: report.leadsScanned,
    casesScanned: report.casesScanned,
    ...(report.teamScoped ? { scope: 'team', teamId: staff.teamId } : {}),
  });
  const after = await refresh();
  sameActor(staff, after, report.teamScoped);
  if (report.teamScoped) await requireActiveTeam(after);
  return reportCsv(lines, 'application-cohorts', report.snapshot);
}
