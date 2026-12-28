/** Only construct links to known CRM routes. No user-provided URL is ever a redirect target. */
export type CalendarScope = 'mine' | 'all' | 'team';
export type CalendarView = {
  date: string;
  scope: CalendarScope;
  page?: number;
  after?: string;
  day?: string;
};
export type AppointmentSlot = {
  id: string;
  startsAt: string;
  endsAt: string;
  status: string;
  owner?: string;
};

const cursorPattern = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/;
const calendarDate = (value: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value < '1900-01-01' || value > '9998-12-31') return false;
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === value;
};

export type AppointmentView = {
  scope: CalendarScope;
  window: 'upcoming' | 'past' | 'all';
  page: number;
  after: string;
  asOf: string;
};

export function appointmentLink(view: AppointmentView, row = '') {
  const params = new URLSearchParams({ scope: view.scope, window: view.window });
  if (view.window !== 'all' && view.asOf) params.set('asOf', view.asOf);
  if (view.scope === 'team') {
    if (cursorPattern.test(view.after)) params.set('after', view.after);
  } else if (view.page > 1 && view.page <= 10000 && Number.isSafeInteger(view.page))
    params.set('page', String(view.page));
  if (cursorPattern.test(row)) params.set('meeting', row);
  return '/admin/appointments?' + params;
}

export function appointmentOrigin(search: string) {
  const params = new URLSearchParams(search);
  const id = params.get('booking');
  if (!id || !cursorPattern.test(id) || params.getAll('booking').length !== 1) return null;
  const source = workOrigin(search, true);
  return { url: '/admin/appointments/' + id + (source?.detailSearch || ''), label: 'Back to appointment' };
}

export function calendarLink(view: CalendarView) {
  const query = new URLSearchParams({ date: view.date, scope: view.scope });
  if (view.scope === 'team') {
    if (view.after && cursorPattern.test(view.after)) query.set('after', view.after);
  } else if (view.page && Number.isSafeInteger(view.page) && view.page > 1 && view.page <= 20)
    query.set('page', String(view.page));
  if (
    view.day &&
    calendarDate(view.day) &&
    view.day >= view.date &&
    Date.parse(view.day) < Date.parse(view.date) + 7 * 86400000
  )
    query.set('day', view.day);
  return '/admin/appointments/week?' + query;
}

export function inboxLink(after?: string, unread = false) {
  const params = new URLSearchParams();
  if (after && cursorPattern.test(after)) params.set('after', after);
  if (unread) params.set('view', 'unread');
  return '/admin/notifications' + (params.size ? '?' + params : '');
}

export function digestLink(page: number, after = '', unread = false, row = '') {
  const params = new URLSearchParams(inboxLink(after, unread).split('?')[1]);
  if (Number.isInteger(page) && page > 1 && page <= 10000) params.set('page', String(page));
  if (cursorPattern.test(row)) params.set('digestRow', row);
  return '/admin/notifications/overdue-digest' + (params.size ? '?' + params : '');
}

export function workOrigin(search: string, allowWeek: boolean) {
  const params = new URLSearchParams(search),
    after = params.get('after') || '';
  const from = params.get('from');
  if (params.getAll('from').length !== 1) return null;
  let url: string;
  const meeting = params.get('meeting') || '';
  if (allowWeek && from === 'appointments') {
    const window = params.get('window'),
      scope = params.get('scope'),
      page = params.get('page') || '1',
      asOf = params.get('asOf') || '';
    if (
      (window !== 'upcoming' && window !== 'past' && window !== 'all') ||
      (scope !== 'team' && scope !== 'mine' && scope !== 'all') ||
      ['window', 'page', 'scope', 'asOf', 'after', 'meeting'].some((key) => params.getAll(key).length > 1) ||
      !/^[1-9]\d{0,4}$/.test(page) ||
      Number(page) > 10000 ||
      (scope === 'team' ? page !== '1' : !!after) ||
      (after && !cursorPattern.test(after)) ||
      (window !== 'all' && (!Number.isFinite(Date.parse(asOf)) || new Date(asOf).toISOString() !== asOf))
    )
      return null;
    url = appointmentLink({ window, scope, page: Number(page), after, asOf }, meeting);
  } else if (from === 'digest') {
    const page = params.get('page') ?? '1';
    if (
      !/^[1-9]\d{0,4}$/.test(page) ||
      Number(page) > 10000 ||
      ['page', 'view', 'after', 'digestRow'].some((key) => params.getAll(key).length > 1)
    )
      return null;
    url = digestLink(Number(page), after, params.get('view') === 'unread', params.get('digestRow') || '');
  } else if (from === 'reminders') {
    url = inboxLink(after, params.get('view') === 'unread');
  } else if (allowWeek && from === 'week') {
    const date = params.get('date') || '',
      scope = params.get('scope'),
      day = params.get('day') || '';
    if (
      !calendarDate(date) ||
      date > '9998-12-24' ||
      new Date(date).getUTCDay() !== 1 ||
      !(scope === 'team' || scope === 'all' || scope === 'mine')
    )
      return null;
    url = calendarLink({ date, scope, page: Number(params.get('page')), day, after });
    if (cursorPattern.test(meeting) && params.getAll('meeting').length === 1)
      url += '&meeting=' + encodeURIComponent(meeting);
  } else return null;
  const details = new URLSearchParams(url.split('?')[1]);
  details.set('from', from);
  return {
    url,
    label:
      from === 'appointments'
        ? 'Back to appointments'
        : from === 'week'
          ? 'Back to weekly appointments'
          : from === 'digest'
            ? 'Back to overdue preview'
            : 'Back to reminders',
    detailSearch: '?' + details,
  };
}

export function calendarDays<T extends AppointmentSlot>(start: string, appointments: T[]) {
  const from = Date.parse(start + 'T00:00:00+05:00');
  if (!Number.isFinite(from)) return [];
  const date = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Karachi',
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
  return Array.from({ length: 7 }, (_, offset) => {
    const begins = from + offset * 86400000;
    return {
      key: new Date(begins + 5 * 3600000).toISOString().slice(0, 10),
      label: date.format(begins),
      items: appointments
        .filter((item) => Date.parse(item.startsAt) < begins + 86400000 && Date.parse(item.endsAt) > begins)
        .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt) || a.id.localeCompare(b.id)),
    };
  });
}

export function overlappingBookings(appointments: AppointmentSlot[], scope: CalendarScope) {
  const overlapping = new Set<string>();
  const active = appointments.filter((row) => row.status === 'Booked');
  for (const row of active) {
    for (const other of active) {
      if (other.id === row.id || (scope !== 'mine' && (!row.owner || row.owner !== other.owner))) continue;
      if (
        Date.parse(other.endsAt) > Date.parse(row.startsAt) &&
        Date.parse(other.startsAt) < Date.parse(row.endsAt)
      ) {
        overlapping.add(row.id);
        break;
      }
    }
  }
  return overlapping;
}
