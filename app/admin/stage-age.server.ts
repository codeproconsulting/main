import { getDocument, listDocuments, query } from '~/lib/appwrite.server';
import { allow } from './crm.server';
import { canManage, isRestrictedManager, stageLabel, type Activity, type Lead, type Staff } from './domain';
import { requireActiveTeam } from './team-scope.server';
import { reportId, reportPage } from './enquiry-report-navigation';
import { recordedStageEntry } from './stage-age';
export async function stageAgeReport(staff: Staff, refresh: () => Promise<Staff>, pageValue: string | null) {
  if (process.env.CRM_STAGE_AGE_REPORT_ENABLED !== 'true')
    throw new Response('Stage age report is unavailable.', { status: 404 });
  const team = isRestrictedManager(staff);
  allow(staff.active && !staff.revocationPending && (team || canManage(staff)));
  if (team) await requireActiveTeam(staff);
  const page = reportPage(pageValue, 400),
    size = 25,
    asOf = new Date().toISOString();
  const { documents, total } = await listDocuments<Lead>('leads', [
    query('select', undefined, ['$id', '$updatedAt', 'name', 'stage', 'teamId']),
    ...(team ? [query('equal', 'teamId', [staff.teamId])] : []),
    query('orderAsc', '$id'),
    query('limit', undefined, [size]),
    query('offset', undefined, [(page - 1) * size]),
  ]);
  if (
    new Set(documents.map((lead) => lead.$id)).size !== documents.length ||
    documents.length > size ||
    !Number.isSafeInteger(total) ||
    total < documents.length ||
    documents.some(
      (lead) =>
        !reportId(lead.$id) ||
        typeof lead.name !== 'string' ||
        typeof lead.stage !== 'string' ||
        !lead.$updatedAt ||
        (team && lead.teamId !== staff.teamId),
    )
  )
    throw new Response('Report data could not be scoped safely.', { status: 503 });
  const rows: { id: string; name: string; stage: string; enteredAt: string | null; days: number | null }[] =
    [];
  for (let offset = 0; offset < documents.length; offset += 5) {
    const batch = await Promise.all(
      documents.slice(offset, offset + 5).map(async (lead) => {
        const { documents: events } = await listDocuments<Activity>('activities', [
          query('equal', 'entityId', [lead.$id]),
          query('orderDesc', '$createdAt'),
          query('limit', undefined, [51]),
        ]);
        const entry = recordedStageEntry(lead.$id, lead.stage, events, asOf);
        const current = await getDocument<Lead>('leads', lead.$id);
        if (
          current.$id !== lead.$id ||
          current.name !== lead.name ||
          current.$updatedAt !== lead.$updatedAt ||
          current.stage !== lead.stage ||
          (team && current.teamId !== staff.teamId)
        )
          throw new Response('Enquiries changed while preparing the report. Refresh.', { status: 409 });
        return {
          id: lead.$id,
          name: lead.name,
          stage: stageLabel(lead.stage),
          enteredAt: entry?.enteredAt || null,
          days: entry?.days ?? null,
        };
      }),
    );
    rows.push(...batch);
  }
  const current = await refresh();
  allow(
    current.active &&
      !current.revocationPending &&
      current.$id === staff.$id &&
      (team
        ? isRestrictedManager(current) && current.teamId === staff.teamId
        : canManage(current) && !isRestrictedManager(current)),
  );
  if (team) await requireActiveTeam(current);
  return {
    teamScoped: team,
    asOf,
    page,
    total,
    hasMore: page < 400 && page * size < total,
    limited: total > 10000,
    rows,
  };
}
