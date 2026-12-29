import { useEffect, useRef } from 'react';
import { Form, Link, useLocation } from 'react-router';
import { caseStages } from './domain';
import { closedCaseStages } from './reminder-policy';
import { useStaffDate, useStaffTimezone } from './display-timezone';
import { Badge, Empty, PageHeading } from './ui';
import { caseListLink, caseReturn, caseWindows, type CaseView } from './case-navigation';
import type { caseList } from './case-list.server';

export function CaseList({
  list,
  directory,
}: {
  list: Awaited<ReturnType<typeof caseList>>;
  directory: boolean;
}) {
  const { view, records, hasMore, next, canViewAll, unavailable, expired, incomplete } = list;
  const { scope, deadline, stage, asOf, page, after } = view;
  const location = useLocation(),
    format = useStaffDate(),
    zone = useStaffTimezone();
  const selected = new URLSearchParams(location.search).get('selected');
  const found = records.some((row) => row.$id === selected);
  const summary = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (!selected) return;
    const link = found ? document.getElementById('application-' + selected) : null;
    (link ?? summary.current)?.focus();
  }, [location.key, found, selected]);
  const fresh = (changes: Partial<CaseView> = {}) =>
    caseListLink({ ...view, page: 1, after: '', asOf: '', ...changes });
  const team = scope === 'team';
  const title = team ? 'Team applications' : scope === 'all' ? 'All counsellors' : 'My applications';
  const closed = closedCaseStages.includes(stage);
  return (
    <>
      <PageHeading
        eyebrow={title}
        title="Applications & cases"
        description="Find a student’s case, check the next deadline or start a separate application."
      >
        {directory && (
          <Link className="crm-button secondary" to="/admin/partners">
            Partner directory
          </Link>
        )}
        {!team && (
          <Link className="crm-button" to={'/admin/applications?new=1&' + caseReturn(view).slice(1)}>
            Create application
          </Link>
        )}
      </PageHeading>
      <section className="crm-panel crm-meetings" aria-label="Application list">
        <div className="crm-meeting-tools">
          <nav aria-label="Application deadlines" className="crm-actions">
            {(Object.keys(caseWindows) as (keyof typeof caseWindows)[]).map((key) => (
              <Link
                key={key}
                aria-current={key === deadline ? 'page' : undefined}
                to={fresh({ deadline: key, stage: key !== 'all' && closed ? '' : stage })}
              >
                {caseWindows[key]}
              </Link>
            ))}
          </nav>
          <Form key={location.key} method="get" className="crm-form crm-case-filters">
            <input type="hidden" name="deadline" value={deadline} />
            {canViewAll ? (
              <label>
                Ownership
                <select name="scope" defaultValue={scope}>
                  <option value="all">All counsellors</option>
                  <option value="mine">Assigned to me</option>
                </select>
              </label>
            ) : (
              <input type="hidden" name="scope" value={scope} />
            )}
            <label>
              Stage
              <select name="stage" defaultValue={stage}>
                <option value="">All stages</option>
                {caseStages.map((s) => (
                  <option key={s} disabled={deadline !== 'all' && closedCaseStages.includes(s)}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
            <button className="crm-button secondary" type="submit">
              Apply filters
            </button>
          </Form>
        </div>
        <p ref={summary} className="crm-meeting-summary" tabIndex={-1} role="status">
          {expired ? (
            'This deadline view expired. Load a fresh page.'
          ) : unavailable ? (
            'These filters are unavailable. Use the unfiltered list or try again.'
          ) : (
            <>
              {selected && !found
                ? 'The last application is outside this page or your current filters. '
                : ''}
              {team ? 'Team page' : 'Page ' + page} · {records.length} shown ·{' '}
              {stage || (asOf ? 'Active cases' : 'All stages')} · Times in {zone}
              {asOf && (
                <>
                  {' '}
                  · As of {format(asOf)}. Deadline windows use Pakistan time.
                  {team ? ' Team pages follow reference order. Dates are sorted within each page.' : ''}
                </>
              )}
            </>
          )}
        </p>
        {incomplete && (
          <p className="crm-padded crm-alert">
            Some records changed or could not be verified. Refresh before relying on this page.
          </p>
        )}
        {records.map((row) => {
          const path = '/admin/applications/' + encodeURIComponent(row.$id) + caseReturn(view, row.$id);
          const closedRow = closedCaseStages.includes(row.stage);
          return (
            <article
              key={row.$id}
              className={'crm-case-row' + (row.$id === selected ? ' crm-case-current' : '')}
            >
              <div>
                <h2>
                  <Link id={'application-' + row.$id} to={path}>
                    {row.institution || row.kind}
                  </Link>
                </h2>
                <span>{[row.course, row.intake, row.country].filter(Boolean).join(' · ')}</span>
                <p>
                  <Link
                    to={
                      '/admin/leads/' +
                      encodeURIComponent(row.leadId) +
                      caseReturn(view, row.$id) +
                      '&caseRef=' +
                      encodeURIComponent(row.$id)
                    }
                  >
                    {row.applicant}
                  </Link>{' '}
                  · {row.kind}
                </p>
                <small>
                  Case {row.$id}
                  {row.$id === selected ? ' · Last opened' : ''}
                </small>
              </div>
              <div>
                <Badge>{row.stage}</Badge>
                <p className={deadline === 'overdue' ? 'crm-case-overdue' : ''}>
                  {closedRow ? 'Closed' : row.deadline ? 'Due ' + format(row.deadline) : 'No deadline'}
                </p>
              </div>
            </article>
          );
        })}
        {!records.length && !expired && !unavailable && !incomplete && (
          <Empty title="No applications on this page">
            {hasMore
              ? 'Continue to the next page.'
              : asOf || stage
                ? 'Try another date or clear the filters.'
                : 'No accessible cases were found on this page.'}
          </Empty>
        )}
        <nav className="crm-meeting-tools" aria-label="Application pages">
          <div className="crm-actions">
            <Link to={fresh()}>Refresh list</Link>
            {(asOf || stage) && <Link to={fresh({ deadline: 'all', stage: '' })}>Clear filters</Link>}
          </div>
          {!expired && !unavailable && (
            <div className="crm-actions">
              {team && after && <Link to={fresh()}>First page</Link>}
              {page > 1 && <Link to={caseListLink({ ...view, page: page - 1 })}>Previous page</Link>}
              {hasMore && (
                <Link to={caseListLink(team ? { ...view, after: next } : { ...view, page: page + 1 })}>
                  Next page
                </Link>
              )}
            </div>
          )}
        </nav>
      </section>
    </>
  );
}
