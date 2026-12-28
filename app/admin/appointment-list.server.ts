import { AppwriteError, getDocument, query } from '~/lib/appwrite.server';
import { allow, field, leadsFor, queuePage, scopedQueue } from './crm.server';
import { canManage, canUseCRM, isRestrictedManager, type Staff } from './domain';
import type { Appointment } from './calendar.server';
import { teamQueue } from './team-queues.server';
import { requireActiveTeam } from './team-scope.server';
import type { AppointmentView } from './work-navigation';

// Use the enquiry index with the caller's existing permissions. Never return contact
// values or echo the query. A choice is checked again on entry and on submission.
export async function appointmentEnquiries(staff: Staff, form: FormData) {
  allow(staff.active && !staff.revocationPending && canUseCRM(staff) && !isRestrictedManager(staff));
  const search = field(form, 'q', 254);
  const rawPage = field(form, 'page', 5) || '1';
  const page = queuePage(rawPage);
  if (
    form.getAll('q').length !== 1 ||
    form.getAll('page').length > 1 ||
    search.length < 3 ||
    /[\u0000-\u001f\u007f]/.test(search) ||
    String(page) !== rawPage
  )
    throw new Response('Enter at least three characters and choose a valid page.', { status: 400 });
  const result = await leadsFor(staff, search, '', page);
  await confirmAccess(staff);
  return {
    page,
    hasMore: page < 10000 && page * 25 < result.total,
    matches: result.documents.map(({ $id, name, service, country, stage, owner }) => ({
      id: $id,
      name,
      service,
      country,
      stage,
      assigned: Boolean(owner),
    })),
  };
}

// Keep the same boundary across pages. Refreshing a view deliberately takes a new cut.
export function appointmentView(staff: Staff, params: URLSearchParams, now = Date.now()): AppointmentView {
  const team = isRestrictedManager(staff);
  const scope = params.get('scope') ?? (team ? 'team' : canManage(staff) ? 'all' : 'mine');
  // Old queue links did not include a time boundary.
  const window =
    params.get('window') ??
    (params.has('after') || (params.has('page') && params.get('page') !== '1') ? 'all' : 'upcoming');
  const page = queuePage(params.get('page'));
  const after = params.get('after') || '';
  if (
    ['scope', 'window', 'page', 'after', 'asOf'].some((key) => params.getAll(key).length > 1) ||
    (scope !== 'team' && scope !== 'all' && scope !== 'mine') ||
    (params.has('page') && String(page) !== params.get('page')) ||
    (team ? page !== 1 : !!after) ||
    (after && !/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(after)) ||
    (window !== 'upcoming' && window !== 'past' && window !== 'all')
  ) {
    throw new Response('Choose a valid appointment view.', { status: 400 });
  }
  allow(
    staff.active &&
      !staff.revocationPending &&
      canUseCRM(staff) &&
      (team ? scope === 'team' : scope === 'mine' || (scope === 'all' && canManage(staff))),
  );
  const at = params.get('asOf');
  if (
    at !== null &&
    (!Number.isFinite(Date.parse(at)) || new Date(at).toISOString() !== at || Date.parse(at) > now + 60000)
  )
    throw new Response('Invalid appointment time. Refresh the list.', { status: 400 });
  if (window !== 'all' && (page > 1 || !!after) && !at)
    throw new Response('Refresh the first page before changing pages.', { status: 409 });
  return { scope, window, page, after, asOf: window === 'all' ? '' : (at ?? new Date(now).toISOString()) };
}

async function confirmAccess(staff: Staff) {
  const actor = await getDocument<Staff>('staff', staff.$id);
  allow(
    actor.$id === staff.$id &&
      actor.active &&
      !actor.revocationPending &&
      canUseCRM(actor) &&
      actor.role === staff.role &&
      actor.teamId === staff.teamId &&
      actor.managerScope === staff.managerScope,
  );
  if (isRestrictedManager(actor)) await requireActiveTeam(actor);
}

export async function appointmentList(staff: Staff, params: URLSearchParams) {
  const view = appointmentView(staff, params);
  const { scope, page, after, asOf, window } = view;
  const expired = !!asOf && Date.parse(asOf) < Date.now() - 3600000;
  const base = {
    view,
    canViewAll: canManage(staff),
    expired,
    unavailable: false,
    hasMore: false,
    next: '',
    incomplete: false,
    records: [] as Appointment[],
  };
  if (expired) return base;
  const filters =
    window === 'all'
      ? []
      : [
          query(window === 'past' ? 'lessThanEqual' : 'greaterThan', 'endsAt', [asOf]),
          ...(window === 'upcoming' ? [query('equal', 'status', ['Booked'])] : []),
        ];
  try {
    if (scope === 'team') {
      const { records, next, incomplete } = await teamQueue<Appointment>(
        staff,
        'appointments',
        after,
        filters,
      );
      await confirmAccess(staff);
      // The cursor belongs to the original reference order, not the display order.
      records.sort(
        (a, b) =>
          (window === 'past' ? -1 : 1) * (Date.parse(a.startsAt) - Date.parse(b.startsAt)) ||
          a.$id.localeCompare(b.$id),
      );
      return { ...base, records, next, hasMore: !!next, incomplete: !!incomplete };
    }
    const order =
      window === 'all'
        ? query('orderDesc', '$createdAt')
        : query(window === 'past' ? 'orderDesc' : 'orderAsc', 'startsAt');
    const result = await scopedQueue<Appointment>(
      staff,
      'appointments',
      [...filters, order],
      page,
      25,
      scope === 'mine',
    );
    await confirmAccess(staff);
    return { ...base, ...result };
  } catch (error) {
    // A legacy installation may lack the composite filter. Keep the existing all-records list reachable.
    if (window !== 'all' && error instanceof AppwriteError && error.status === 400)
      return { ...base, unavailable: true };
    throw error;
  }
}
