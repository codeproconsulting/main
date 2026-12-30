import { listDocuments, query } from '~/lib/appwrite.server';
import { allow } from './crm.server';
import { type Activity, type Staff } from './domain';
import { officeToday, officeDateTimeValue } from './office-date';
import { expenseMonth, officeCurrency } from './finance.server';
import { buildLedger, cashOnly, dayValid, fundingEnabled, readRows } from './office-ledger.server';
import type { ExecutiveReport, TeamRow, TeamPeriod } from './ceo';

const eligible = (s: Staff) =>
  s.active && !s.revocationPending && (s.role === 'owner' || s.role === 'admin');
const events = new Map([
  ['Follow-up created', 'scheduled'],
  ['Follow-up completed', 'completed'],
  ['Recurring follow-up completed', 'completed'],
  ['Note added', 'notes'],
  ['Lead updated', 'updates'],
] as const);
async function count(filters: string[]) {
  const { total } = await listDocuments('leads', [
    query('select', undefined, ['$id']),
    ...filters,
    query('limit', undefined, [1]),
  ]);
  if (!Number.isSafeInteger(total) || total < 0) throw Error('Count unavailable');
  return total;
}
async function finance(staff: Staff, today: string): Promise<NonNullable<ExecutiveReport['finance']>> {
  const month = today.slice(0, 7);
  const unavailable = { month, spentMinor: null, budgetMinor: null };
  try {
    if (officeCurrency() !== 'PKR') return { ...unavailable, state: 'legacy' };
    if (fundingEnabled()) return { state: 'ready', cash: cashOnly(await buildLedger(staff, month, today)) };
    const r = await expenseMonth(staff, month);
    const spentMinor = r.expenses.reduce(
      (n, x) => n + (x.spentOn <= today && !x.voidedAt ? Number(x.amountMinor) : 0),
      0,
    );
    return {
      month,
      state: 'disabled',
      spentMinor,
      budgetMinor: r.budget ? Number(r.budget.amountMinor) : null,
    };
  } catch {
    return { ...unavailable, state: 'unavailable' };
  }
}

async function teamRows(start: string, today: string, from: string, until: string) {
  const [people, activity, visits] = await Promise.all([
    readRows<Staff>('staff', ['name', 'role', 'active', 'revocationPending'], [], 500),
    readRows<Activity>(
      'activities',
      ['actor', 'entityType', 'event', '$createdAt'],
      [
        query('greaterThanEqual', '$createdAt', [from]),
        query('lessThan', '$createdAt', [until]),
        query('equal', 'event', [...events.keys()]),
      ],
      10000,
    ).catch(() => null),
    readRows<{ $id: string; counselor: string; heldOn: string }>(
      'consultations',
      ['counselor', 'heldOn'],
      [query('greaterThanEqual', 'heldOn', [start]), query('lessThanEqual', 'heldOn', [today])],
      10000,
    ).catch(() => null),
  ]);
  const staff = new Map(people.map((person) => [person.$id, person]));
  const group = new Map<string, TeamRow>();
  function row(id: string) {
    const person = staff.get(id),
      key = person ? id : 'unknown-staff';
    let record = group.get(key);
    if (!record) {
      record = {
        id: key,
        name: person?.name?.trim() || 'Former staff',
        counselor: person?.role === 'counselor',
        active: !!person?.active && !person.revocationPending,
        assigned: null,
        completed: activity ? 0 : null,
        scheduled: activity ? 0 : null,
        notes: activity ? 0 : null,
        updates: activity ? 0 : null,
        consultations: visits ? 0 : null,
      };
      group.set(key, record);
    }
    return record;
  }
  for (const p of people) if (p.active && !p.revocationPending && p.role === 'counselor') row(p.$id);
  for (const item of activity ?? []) {
    if (item.entityType !== 'lead') continue;
    if (
      !item.actor ||
      !(Date.parse(item.$createdAt) >= Date.parse(from) && Date.parse(item.$createdAt) < Date.parse(until))
    )
      throw Error('Invalid event');
    const metric = events.get(item.event as Parameters<typeof events.get>[0]);
    if (metric) {
      const target = row(item.actor);
      target[metric] = (target[metric] ?? 0) + 1;
    }
  }
  for (const item of visits ?? []) {
    if (!item.counselor || !dayValid(item.heldOn) || item.heldOn < start || item.heldOn > today)
      throw Error('Invalid consultation');
    const target = row(item.counselor);
    target.consultations = (target.consultations ?? 0) + 1;
  }
  // Use indexed counts for normal-sized offices. Never scan thousands of full lead profiles at sign-in.
  const candidates = people.filter(
    (p) =>
      ['owner', 'admin', 'manager', 'counselor'].includes(p.role) &&
      ((p.active && !p.revocationPending) || group.has(p.$id)),
  );
  let assignmentsAvailable = candidates.length <= 60;
  if (assignmentsAvailable) {
    for (let startIndex = 0; startIndex < candidates.length; startIndex += 8) {
      await Promise.all(
        candidates.slice(startIndex, startIndex + 8).map(async (person) => {
          const assigned = await count([query('equal', 'owner', [person.$id])]).catch(() => null);
          if (assigned === null) assignmentsAvailable = false;
          if (assigned || group.has(person.$id)) row(person.$id).assigned = assigned;
        }),
      );
    }
  }
  const team = [...group.values()].sort(
    (a, b) =>
      Number(b.counselor) - Number(a.counselor) ||
      Number(b.active) - Number(a.active) ||
      (b.completed ?? 0) - (a.completed ?? 0) ||
      (b.consultations ?? 0) - (a.consultations ?? 0) ||
      a.name.localeCompare(b.name) ||
      a.id.localeCompare(b.id),
  );
  return { team, assignmentsAvailable, activityAvailable: !!activity, consultationsAvailable: !!visits };
}
export async function executiveReport(
  staff: Staff,
  refresh: () => Promise<Staff>,
  period: TeamPeriod = 'today',
  now = new Date(),
): Promise<ExecutiveReport> {
  allow(eligible(staff));
  if (period !== 'today' && period !== 'month')
    throw new Response('Choose today or this month.', { status: 400 });
  const today = officeToday(now),
    start = period === 'month' ? today.slice(0, 7) + '-01' : today;
  const from = new Date(officeDateTimeValue(start + 'T00:00')).toISOString();
  const until = new Date(
    new Date(officeDateTimeValue(today + 'T00:00')).getTime() + 86400000,
  ).toISOString();
  const [total, added, unassigned, rows, money] = await Promise.all([
    count([]).catch(() => null),
    count([
      query('greaterThanEqual', '$createdAt', [from]),
      query('lessThan', '$createdAt', [until]),
    ]).catch(() => null),
    count([
      query('or', undefined, [
        { method: 'equal', attribute: 'owner', values: [''] },
        { method: 'isNull', attribute: 'owner' },
      ]),
    ]).catch(() => null),
    teamRows(start, today, from, until).catch(() => ({
      team: null,
      assignmentsAvailable: false,
      activityAvailable: false,
      consultationsAvailable: false,
    })),
    staff.role === 'owner' ? finance(staff, today) : undefined,
  ]);
  const actor = await refresh();
  allow(eligible(actor) && actor.$id === staff.$id && actor.role === staff.role);
  return {
    staffId: staff.$id,
    role: staff.role === 'owner' ? 'owner' : 'admin',
    today,
    period,
    total,
    added,
    unassigned,
    ...rows,
    ...(money ? { finance: money } : {}),
  };
}
