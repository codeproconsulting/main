import { useEffect, useRef, type ReactNode } from 'react';
import { Link } from 'react-router';
import { reportEnquiry, reportLink, type EnquiryReport } from './enquiry-report-navigation';
import { number } from './report-display';

export function SelectionNotice({
  selected,
  found,
  owners = false,
  application = false,
}: {
  selected: string;
  found: boolean;
  owners?: boolean;
  application?: boolean;
}) {
  const missing = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (!selected) return;
    const target = found ? document.getElementById('review-' + selected) : missing.current;
    if (!target) return;
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: 'center' });
  }, [found, selected]);
  if (!selected || found) return null;
  return (
    <p ref={missing} tabIndex={-1} role="status" className="crm-alert">
      {application
        ? 'That application is no longer on this page. The order or your access may have changed.'
        : owners
          ? 'That owner is no longer on this page. Assignments or the order may have changed.'
          : 'That enquiry is no longer on this page. Its details, assignment or your access may have changed.'}
    </p>
  );
}
type Row = { id: string; name: string; stage: string };
export function ReviewRows<T extends Row>({
  rows,
  selected,
  view,
  detail,
  grouped = false,
}: {
  rows: T[];
  selected: string;
  view: EnquiryReport;
  detail: (row: T) => ReactNode;
  grouped?: boolean;
}) {
  const groups = new Map<string, T[]>();
  for (const row of rows) {
    const title = grouped ? row.stage || 'Stage unknown' : '';
    const group = groups.get(title) ?? [];
    group.push(row);
    groups.set(title, group);
  }
  return (
    <>
      <SelectionNotice selected={selected} found={rows.some((r) => r.id === selected)} />
      {!rows.length && <p>No matching enquiries on this page.</p>}
      {[...groups].map(([name, group]) => (
        <div key={name} className="crm-review-rows">
          {name && (
            <h3>
              {name} · {number(group.length)} on this page
            </h3>
          )}
          {group.map((row) => (
            <Link
              key={row.id}
              to={reportEnquiry(row.id, view)}
              id={'review-' + row.id}
              className="crm-review-link"
              aria-current={selected === row.id ? 'true' : undefined}
            >
              <span>
                <strong>{row.name || 'Unnamed enquiry'}</strong>
                {!grouped && <small>{row.stage}</small>}
              </span>
              <span>{detail(row)}</span>
              <span aria-hidden="true">›</span>
            </Link>
          ))}
        </div>
      ))}
    </>
  );
}
export function ReviewPages({
  view,
  total,
  hasMore,
}: {
  view: EnquiryReport;
  total: number;
  hasMore: boolean;
}) {
  const last = Math.max(1, Math.min(view.kind === 'stages' ? 400 : 10000, Math.ceil(total / 25)));
  return (
    <nav aria-label="Enquiry pages" className="crm-review-paging">
      <span>
        {number(total)} matching · Page {number(view.page)}
        {view.page <= last && ' of ' + number(last)}
      </span>
      <div>
        {view.page > 2 && (
          <Link className="crm-button secondary" to={reportLink({ ...view, page: 1 })}>
            First
          </Link>
        )}
        {view.page > 1 && (
          <Link className="crm-button secondary" to={reportLink({ ...view, page: view.page - 1 })}>
            Previous
          </Link>
        )}
        {hasMore && (
          <Link className="crm-button" to={reportLink({ ...view, page: view.page + 1 })}>
            Next
          </Link>
        )}
      </div>
    </nav>
  );
}
