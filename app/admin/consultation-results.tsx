import { useEffect, useRef } from 'react';
import { Form, Link } from 'react-router';
import { Back, Empty, PageHeading } from './ui';
import {
  allGroups,
  groupView,
  historyUrl,
  reportPath,
  reportUrl,
  type ConsultationView,
} from './consultation-navigation';

type Group = { counselorId?: string; counselor?: string; destination: string; count: number };
type Session = {
  id: string;
  leadId: string;
  leadName?: string;
  destination: string;
  counselorName?: string;
  heldOn: string;
};
type Results = {
  view: ConsultationView;
  history: Session[];
  people?: { id: string; name: string }[];
  incomplete: boolean;
  next: string;
  teamScoped?: boolean;
  total?: number;
  pageSize?: number;
  summaryAvailable: boolean;
  exportAvailable: boolean;
  summary: { count: number; incomplete: boolean; rows: Group[]; otherGroups?: number } | null;
};

function dayLabel(day: string) {
  const date = new Date(day + 'T00:00:00Z');
  return Number.isFinite(+date)
    ? date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
    : day;
}

export default function ConsultationResults({
  view,
  people = [],
  history,
  summary,
  teamScoped,
  total,
  pageSize = 25,
  incomplete,
  next,
  summaryAvailable,
  exportAvailable,
}: Results) {
  const personal = view.kind === 'personal';
  const cursor = personal || teamScoped;
  const { counselor, destination, from, through, after, page, selected, months } = view;
  const currentName = people.find((p) => p.id === counselor)?.name;
  const available = history.some((row) => row.id === selected && row.leadName);
  const anchor = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (!selected) return;
    const target = available ? document.getElementById('session-' + selected) : null;
    (target ?? anchor.current)?.focus();
  }, [selected, available]);
  const filters = [
    destination || 'All destinations',
    personal ? 'My credit' : counselor ? currentName || 'Recorded counsellor' : 'All counsellors',
    from || through
      ? (from ? dayLabel(from) : 'Beginning') + ' – ' + (through ? dayLabel(through) : 'Today')
      : 'All dates',
  ];
  const pageLink = (page: number, after = '') => reportUrl({ ...view, page, after, selected: undefined });
  const reset = reportPath(view.kind) + (months ? '?months=' + months : '');
  const coverage = personal
    ? 'Current assignments only. Credit stays with the recorded counsellor when an enquiry moves.'
    : teamScoped
      ? 'Enquiries in your team today. Credit stays with the counsellor who held each session.'
      : 'All enquiries. Credit stays with the counsellor who held each session, even after reassignment.';
  const limit = personal ? '5,000' : '10,000';
  return (
    <>
      {view.compare ? (
        <Back to={reportUrl(allGroups(view))}>Back to all matching groups</Back>
      ) : personal ? (
        <Back to="/admin">Workspace</Back>
      ) : (
        <Back to={'/admin/reports' + (months ? '?months=' + months : '')}>Operational reports</Back>
      )}
      <PageHeading
        eyebrow={personal ? 'MY WORK' : teamScoped ? 'TEAM REPORT' : 'WORKSPACE REPORT'}
        title={personal ? 'My consultations' : 'Consultation tracking'}
        description={coverage}
      />
      <section className="crm-panel crm-padded crm-credit-tools">
        <Form method="get" className="crm-form crm-case-filters" key={reportUrl(view)}>
          {months && <input type="hidden" name="months" value={months} />}
          {view.summary && summaryAvailable && <input type="hidden" name="summary" value="1" />}
          <label>
            Destination
            <input
              type="text"
              name="destination"
              aria-label="Filter by destination"
              maxLength={100}
              placeholder="All destinations"
              defaultValue={destination}
            />
          </label>
          {!personal && (
            <label>
              Recorded counsellor
              <select name="counselor" aria-label="Filter by counselor" defaultValue={counselor}>
                <option value="">All counsellors</option>
                {counselor && !currentName && <option value={counselor}>Recorded counsellor</option>}
                {people.map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label>
            From
            <input
              type="date"
              name="from"
              defaultValue={from}
              onChange={(event) => {
                const through = event.currentTarget.form?.elements.namedItem('through');
                if (through instanceof HTMLInputElement) through.min = event.currentTarget.value;
              }}
            />
          </label>
          <label>
            Through
            <input type="date" name="through" min={from || undefined} defaultValue={through} />
          </label>
          <button className="crm-button">Apply filters</button>
          {(destination || counselor || from || through || after || page > 1) && (
            <Link className="crm-button secondary" to={reset}>
              Clear filters
            </Link>
          )}
        </Form>
        <div className="crm-credit-toolbar">
          <p>{filters.join(' · ')}</p>
          {summaryAvailable && (
            <Link
              className="crm-button secondary"
              to={reportUrl({ ...view, summary: !summary, selected: undefined })}
            >
              {summary ? 'Hide breakdown' : personal ? 'Summarize by destination' : 'Compare credit'}
            </Link>
          )}
        </div>
      </section>
      {incomplete && (
        <p role="status" className="crm-alert">
          Some sessions could not be confirmed. Refresh or narrow the dates before using these figures.
        </p>
      )}
      {summary && (
        <section className="crm-panel crm-padded crm-credit-summary" aria-label="Consultation totals">
          {(summary.incomplete || incomplete) && (
            <p role="status" className="crm-alert">
              Partial results. Narrow the dates before exporting. The scan limit is {limit} records.
            </p>
          )}
          <div className="crm-credit-toolbar">
            <div>
              <h2>{personal ? 'Destination breakdown' : 'Consultation summary'}</h2>
              <p>
                {summary.count.toLocaleString('en-GB')} matching{' '}
                {summary.count === 1 ? 'session' : 'sessions'} across the selected period
              </p>
            </div>
            {exportAvailable && !incomplete && !summary.incomplete && (
              <a className="crm-button secondary" href={reportUrl(view, true)}>
                Download summary CSV
              </a>
            )}
          </div>
          {!!summary.otherGroups && (
            <p>
              Showing the first 100 groups. {summary.otherGroups} more are included in complete totals and
              downloads.
            </p>
          )}
          <ul className="crm-credit-groups">
            {summary.rows.map((row) => (
              <li key={JSON.stringify([row.counselorId, row.destination])}>
                <Link
                  to={reportUrl(groupView(view, row.destination, row.counselorId))}
                  aria-label={
                    'View ' +
                    row.count +
                    ' ' +
                    row.destination +
                    ' consultations' +
                    (row.counselor ? ' with ' + row.counselor : '')
                  }
                >
                  <span>
                    {row.counselor && <strong>{row.counselor}</strong>}
                    {row.destination}
                  </span>
                  <span className="crm-credit-amount">
                    <b>{row.count}</b> View sessions <span aria-hidden="true">→</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="crm-panel crm-credit-sessions" aria-label="Completed consultations">
        <div className="crm-credit-toolbar">
          <h2 tabIndex={-1} ref={anchor}>
            Dated sessions
          </h2>
          <span>{cursor ? history.length + ' on this page' : total + ' total · Page ' + page}</span>
        </div>
        {selected && !available && (
          <p role="status" className="crm-alert">
            The last session is outside this page or no longer available.
          </p>
        )}
        {!history.length ? (
          <Empty title="No matching consultations">Try another destination or date range.</Empty>
        ) : (
          <ul>
            {history.map((row) => (
              <li
                key={row.id}
                className={row.id === selected ? 'crm-credit-session crm-case-current' : 'crm-credit-session'}
              >
                <time dateTime={row.heldOn}>{dayLabel(row.heldOn)}</time>
                <div>
                  {row.leadName ? (
                    <Link id={'session-' + row.id} to={historyUrl(row.leadId, { ...view, selected: row.id })}>
                      {row.leadName}
                    </Link>
                  ) : (
                    'Enquiry unavailable'
                  )}
                  {row.id === selected && row.leadName && <small>Last opened</small>}
                </div>
                <span>{row.counselorName || 'My credit'}</span>
                <strong>{row.destination}</strong>
              </li>
            ))}
          </ul>
        )}
        <nav className="crm-pagination" aria-label="Consultation pages">
          {cursor ? (
            <>
              {after && <Link to={pageLink(1)}>First page</Link>}
              {next && <Link to={pageLink(1, next)}>Next</Link>}
            </>
          ) : (
            <>
              {page > 1 && <Link to={pageLink(page - 1)}>Previous</Link>}
              {page < 10000 && page * pageSize < (total ?? 0) && <Link to={pageLink(page + 1)}>Next</Link>}
            </>
          )}
        </nav>
      </section>
    </>
  );
}
