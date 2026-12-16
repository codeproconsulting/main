import { calendarDays, calendarLink, overlappingBookings, workOrigin, type CalendarView } from './work-navigation';
import { useLocation } from 'react-router';
import { useStaffDate, useStaffTimezone } from './display-timezone';
import { Link, useLoaderData } from 'react-router';
import type { LoaderFunctionArgs } from 'react-router';
import { requireStaff } from './auth.server';
import { appointmentWeekToday, personalAppointmentWeek, teamAppointmentWeek } from './appointment-week.server';
import { isRestrictedManager } from './domain';
import { PageHeading } from './ui';

export async function loader({ request }: LoaderFunctionArgs) {
  const staff = await requireStaff(request, true),
    url = new URL(request.url),
    day = url.searchParams.get('date') || appointmentWeekToday(),
    raw = url.searchParams.get('page') || '1';
  if (!/^(?:[1-9]|1\d|20)$/.test(raw)) throw new Response('Choose a valid calendar page.', { status: 400 });
  const scope = url.searchParams.get('scope') || (isRestrictedManager(staff) ? 'team' : 'mine');
  if (scope === 'team') return teamAppointmentWeek(staff, day, url.searchParams.get('after') || '');
  if (scope !== 'mine' && scope !== 'all') throw new Response('Choose a valid calendar scope.', { status: 400 });
  return personalAppointmentWeek(staff, day, Number(raw), scope);
}
export default function AppointmentWeek() {
  const displayDate = useStaffDate(),
    timezone = useStaffTimezone();
  const result = useLoaderData<typeof loader>();
  const { start, page, scope, canViewAll, hasMore, limited, appointments } = result;
  const params = new URLSearchParams(useLocation().search);
  const days = calendarDays(start, appointments);
  const selected = days.find((day) => day.key === params.get('day'));
  const view: CalendarView = {
    date: start,
    scope,
    page,
    day: selected?.key,
    after: scope === 'team' ? params.get('after') || '' : '',
  };
  const current = calendarLink(view);
  const detailSearch = workOrigin(current.split('?')[1] + '&from=week', true)?.detailSearch || '';
  const move = (offset: number) =>
    calendarLink({ date: new Date(Date.parse(start) + offset * 86400000).toISOString().slice(0, 10), scope });
  const conflicts = overlappingBookings(appointments, scope);
  const shown = selected ? selected.items : appointments;
  const more = 'next' in result ? result.next : '';
  const partial = page > 1 || !!view.after || hasMore || limited || !!more;
  return (
    <>
      <PageHeading
        eyebrow={scope === 'team' ? 'TEAM SCHEDULE' : scope === 'all' ? 'ALL COUNSELORS' : 'MY SCHEDULE'}
        title="Weekly appointments"
        description={`Office days follow Asia/Karachi. Start and end times use ${timezone}.`}
      >
        <Link className="crm-button secondary" to="/admin/appointments">
          Appointment list
        </Link>
      </PageHeading>
      <section className="crm-panel crm-padded">
        {canViewAll && (
          <nav aria-label="Calendar scope" className="crm-actions">
            {(['mine', 'all'] as const).map((choice) => (
              <Link
                className={scope === choice ? 'crm-button' : 'crm-button secondary'}
                key={choice}
                aria-current={scope === choice ? 'page' : undefined}
                to={calendarLink({ ...view, scope: choice, page: 1 })}
              >
                {choice === 'mine' ? 'My appointments' : 'All counselors'}
              </Link>
            ))}
          </nav>
        )}
        <nav aria-label="Calendar weeks" className="crm-pagination">
          <Link to={move(-7)}>Previous week</Link>
          <strong>
            {days[0]?.label} – {days[6]?.label} · {start.slice(0, 4)}
          </strong>
          <Link to={move(7)}>Next week</Link>
        </nav>
        <nav className="crm-actions" aria-label="Show bookings on an office day">
          <Link
            aria-current={!selected ? 'page' : undefined}
            className={!selected ? 'crm-button' : 'crm-button secondary'}
            to={calendarLink({ ...view, day: '' })}
          >
            Full week · {appointments.length}
          </Link>
          {days.map((day) => (
            <Link
              key={day.key}
              aria-current={day === selected ? 'page' : undefined}
              className={day === selected ? 'crm-button' : 'crm-button secondary'}
              to={calendarLink({ ...view, day: day.key })}
            >
              {day.label} · {day.items.length}
            </Link>
          ))}
        </nav>
        <p role="status">
          {selected?.label || 'Full week'} · {shown.length} shown{partial ? ' on this page' : ''}. Meetings crossing
          midnight appear on both days.
        </p>
        {partial && (
          <p className="crm-muted">
            Day counts and overlaps cover only the current page. Check additional pages before choosing a time.
          </p>
        )}
        {scope === 'team' && <p>Team appointments are paged by appointment reference.</p>}
        {shown.length ? (
          shown.map((item) => (
            <div className="crm-list-row" key={item.id}>
              <Link to={`/admin/appointments/${encodeURIComponent(item.id)}${detailSearch}`}>
                <strong>{item.title}</strong>
                <small>
                  {displayDate(item.startsAt)} – {displayDate(item.endsAt)} · {item.status}
                  {item.owner ? ` · Counselor reference ${item.owner}` : ''}
                </small>
                {conflicts.has(item.id) && <small>Overlaps another booking for this counselor</small>}
              </Link>
            </div>
          ))
        ) : (
          <p>No accessible appointments overlap this {selected ? 'day' : 'week'} on this page.</p>
        )}
        <nav aria-label="Calendar pages" className="crm-pagination">
          {scope === 'team' ? (
            <>
              {view.after && <Link to={calendarLink({ ...view, after: '' })}>First page</Link>}
              {more && <Link to={calendarLink({ ...view, after: more })}>Next page</Link>}
            </>
          ) : (
            <>
              {page > 1 && <Link to={calendarLink({ ...view, page: page - 1 })}>Previous page</Link>}
              <span>Page {page}</span>
              {hasMore && <Link to={calendarLink({ ...view, page: page + 1 })}>Next page</Link>}
            </>
          )}
        </nav>
        {limited && <p>Results may be incomplete. Refresh or use the appointment list.</p>}
      </section>
    </>
  );
}
