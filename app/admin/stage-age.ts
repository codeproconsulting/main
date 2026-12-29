import { reportTimestamp } from './report-period.server';
export type StageEvent = {
  $id: string;
  $createdAt: string;
  entityId: string;
  entityType: string;
  event: string;
  details: string;
};
// Only completed, recorded transitions establish a date; missing or ambiguous history stays unknown.
export function recordedStageEntry(leadId: string, stage: string, events: StageEvent[], asOf: string) {
  const now = reportTimestamp(asOf);
  if (!Number.isFinite(now) || events.length > 51) return null;
  let previous = Infinity;
  const ids = new Set<string>();
  for (const event of events) {
    const time = reportTimestamp(event.$createdAt);
    if (
      !event.$id ||
      ids.has(event.$id) ||
      event.entityId !== leadId ||
      event.entityType !== 'lead' ||
      !Number.isFinite(time) ||
      time > now ||
      time >= previous
    )
      return null;
    ids.add(event.$id);
    previous = time;
  }
  for (const event of events) {
    const time = reportTimestamp(event.$createdAt);
    if (
      ![
        'Lead updated',
        'Lead assigned by round robin',
        'Lead update requested',
        'Duplicate decision requested',
      ].includes(event.event)
    )
      continue;
    let details: unknown;
    try {
      details = JSON.parse(event.details);
    } catch {
      return null;
    }
    if (!details || typeof details !== 'object') return null;
    const value = details as { before?: { stage?: unknown }; after?: { stage?: unknown }; offline?: unknown };
    if (value.offline) return null;
    const before = value.before?.stage,
      after = value.after?.stage;
    if (typeof before !== 'string' || !before.trim() || typeof after !== 'string' || !after.trim())
      return null;
    if (event.event === 'Lead update requested' || event.event === 'Duplicate decision requested') {
      if (before !== after) return null;
      continue;
    }
    if (after !== stage) return null;
    if (before !== after) return { enteredAt: event.$createdAt, days: Math.floor((now - time) / 86400000) };
  }
  return null;
}
