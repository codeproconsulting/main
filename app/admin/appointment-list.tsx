import { useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router';
import { useStaffDate, useStaffTimezone } from './display-timezone';
import { Badge, Empty, PageHeading } from './ui';
import { appointmentLink, type AppointmentView } from './work-navigation';
import type { Appointment } from './calendar.server';

const windows = { upcoming: 'Upcoming', past: 'Past', all: 'All records' } as const;

export default function AppointmentList({
  list,
  weeklyAvailable,
  serviceTypeAvailable,
}: {
  list: {
    view: AppointmentView;
    records: Pick<
      Appointment,
      '$id' | 'leadId' | 'title' | 'startsAt' | 'endsAt' | 'status' | 'location' | 'serviceType'
    >[];
    hasMore: boolean;
    next: string;
    incomplete: boolean;
    canViewAll: boolean;
    expired: boolean;
    unavailable: boolean;
  };
  weeklyAvailable: boolean;
  serviceTypeAvailable: boolean;
}) {
  const { view, records, hasMore, next, incomplete, canViewAll, expired, unavailable } = list;
  const { scope, window: period, page, asOf, after } = view;
  const team = scope === 'team';
  const fresh = (changes: Partial<AppointmentView> = {}) =>
    appointmentLink({ ...view, asOf: '', page: 1, after: '', ...changes });
  const location = useLocation();
  const selected = new URLSearchParams(location.search).get('meeting');
  const current = records.find((r) => r.$id === selected);
  const status = useRef<HTMLParagraphElement>(null);
  const displayDate = useStaffDate(),
    zone = useStaffTimezone();
  useEffect(() => {
    if (!selected) return;
    const target = current && document.getElementById('meeting-' + current.$id);
    (target ?? status.current)?.focus();
  }, [location.key, current, selected]);
  const link = (id: string) =>
    '/admin/appointments/' +
    encodeURIComponent(id) +
    '?' +
    appointmentLink(view, id).split('?')[1] +
    '&from=appointments';
  const scopeTitle = team ? 'Team schedule' : scope === 'all' ? 'All counsellors' : 'My schedule';
  return (
    <>
      <PageHeading
        eyebrow={scopeTitle}
        title="Appointments"
        description={
          period === 'upcoming'
            ? 'Booked meetings still in progress or yet to start.'
            : period === 'past'
              ? 'Meetings whose end time has passed.'
              : 'Bookings and outcomes, including future cancellations.'
        }
      >
        {weeklyAvailable && (
          <Link className="crm-button secondary" to={'/admin/appointments/week?scope=' + scope}>
            Weekly calendar
          </Link>
        )}
        {!team && (
          <Link
            className="crm-button"
            to={'/admin/appointments?new=1&' + appointmentLink(view).split('?')[1] + '&from=appointments'}
          >
            Create appointment
          </Link>
        )}
      </PageHeading>
      <section className="crm-panel crm-meetings">
        <div className="crm-meeting-tools">
          {canViewAll && (
            <nav aria-label="Appointments by counsellor" className="crm-actions">
              {(['mine', 'all'] as const).map((choice) => (
                <Link
                  key={choice}
                  aria-current={choice === scope ? 'page' : undefined}
                  to={fresh({ scope: choice })}
                >
                  {choice === 'mine' ? 'My appointments' : 'All counsellors'}
                </Link>
              ))}
            </nav>
          )}
          <nav aria-label="Appointment dates" className="crm-actions">
            {(['upcoming', 'past', 'all'] as const).map((choice) => (
              <Link
                key={choice}
                aria-current={choice === period ? 'page' : undefined}
                to={fresh({ window: choice })}
              >
                {windows[choice]}
              </Link>
            ))}
          </nav>
          <Link className="crm-button secondary" to={fresh()}>
            Refresh
          </Link>
        </div>
        <p className="crm-meeting-summary" ref={status} tabIndex={-1} role="status">
          {expired ? (
            'The previous time window expired. Refresh to load current appointments.'
          ) : unavailable ? (
            'This server cannot filter these dates. Use All records or the weekly calendar.'
          ) : (
            <>
              {team ? (after ? 'Later results' : 'First results') : 'Page ' + page} · {records.length} shown ·{' '}
              {asOf ? 'As of ' + displayDate(asOf) : zone}
              {selected && !current && ' The selected appointment is no longer on this page.'}
            </>
          )}
        </p>
        {team && (
          <p className="crm-muted crm-meeting-summary">
            Team pages use appointment reference order. Times are sorted within each page.
          </p>
        )}
        {!team && period === 'all' && (
          <p className="crm-muted crm-meeting-summary">
            Newest records first, including closed appointments.
          </p>
        )}
        {incomplete && (
          <p className="crm-alert">Access changed while loading. Refresh before relying on this page.</p>
        )}
        {!records.length && !expired && !unavailable && (
          <Empty title="No appointments on this page">
            {hasMore
              ? 'There are more results on the next page.'
              : page > 1 || after
                ? 'Check an earlier page.'
                : 'Choose another date view to see other bookings.'}
          </Empty>
        )}
        {records.map((item) => {
          const ongoing = period === 'upcoming' && Date.parse(item.startsAt) <= Date.parse(asOf);
          return (
            <article className="crm-meeting" key={item.$id} aria-labelledby={'meeting-' + item.$id}>
              <div>
                <h2>
                  <Link id={'meeting-' + item.$id} to={link(item.$id)}>
                    {item.title}
                  </Link>
                </h2>
                <span className="crm-meeting-time">
                  <time dateTime={item.startsAt}>{displayDate(item.startsAt)}</time>{' '}
                  <time dateTime={item.endsAt}>until {displayDate(item.endsAt)}</time>
                </span>
                {!!(item.location || (serviceTypeAvailable && item.serviceType)) && (
                  <small>
                    {[serviceTypeAvailable && item.serviceType, item.location].filter(Boolean).join(' · ')}
                  </small>
                )}
              </div>
              <div className="crm-actions">
                <Badge tone={ongoing ? 'positive' : 'neutral'}>{ongoing ? 'In progress' : item.status}</Badge>
                <Link
                  to={
                    '/admin/leads/' +
                    encodeURIComponent(item.leadId) +
                    '?' +
                    link(item.$id).split('?')[1] +
                    '&booking=' +
                    encodeURIComponent(item.$id)
                  }
                >
                  Open lead
                </Link>
              </div>
            </article>
          );
        })}
        {!expired && !unavailable && (page > 1 || after || hasMore) && (
          <nav aria-label="Appointment pages" className="crm-pagination">
            {(page > 2 || after) && (
              <Link to={appointmentLink({ ...view, page: 1, after: '' })}>First page</Link>
            )}
            {!team && page > 1 && (
              <Link to={appointmentLink({ ...view, page: page - 1 })}>Previous page</Link>
            )}
            {hasMore && (
              <Link to={appointmentLink({ ...view, page: team ? 1 : page + 1, after: next })}>Next page</Link>
            )}
          </nav>
        )}
      </section>
    </>
  );
}
