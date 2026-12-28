/** Only construct links to known CRM routes. No user-provided URL is ever a redirect target. */
export type CalendarScope = 'mine' | 'all' | 'team';
export type CalendarView = { date: string; scope: CalendarScope; page?: number; after?: string; day?: string };
export type AppointmentSlot = { id: string; startsAt: string; endsAt: string; status: string; owner?: string };

const cursorPattern = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/;
const calendarDate = (value: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value < '1900-01-01' || value > '9998-12-31') return false;
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === value;
};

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
  if (from === 'digest') {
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
  } else return null;
  const details = new URLSearchParams(url.split('?')[1]);
  details.set('from', from);
  return {
    url,
    label:
      from === 'week'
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
