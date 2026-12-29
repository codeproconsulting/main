import { data, Link, useLoaderData, type LoaderFunctionArgs } from 'react-router';
import { requireStaff } from './auth.server';
import { workloadReport } from './reports.server';
import { number } from './report-display';
import { ownerList, reportLink, reportSelection, single, validOwner } from './enquiry-report-navigation';
import { SelectionNotice } from './enquiry-report-results';
import { PageHeading } from './ui';

export async function loader({ request }: LoaderFunctionArgs) {
  const refresh = () => requireStaff(request, true),
    q = new URL(request.url).searchParams;
  const selected = single(q, 'selected') === '-' ? '-' : reportSelection(q);
  return data(
    { ...(await workloadReport(await refresh(), refresh, single(q, 'owners'))), selected },
    { headers: { 'Cache-Control': 'private, no-store' } },
  );
}
export default function WorkloadReport() {
  const r = useLoaderData<typeof loader>();
  const drill = (owner: string) => reportLink({ kind: 'workload', owner, owners: r.page, page: 1 });
  const pages = Math.max(1, Math.ceil(r.owners / 20));
  return (
    <>
      <PageHeading
        eyebrow={r.teamScoped ? 'ASSIGNED TEAM' : 'WORKSPACE'}
        title="Enquiry workload"
        description="Open enquiries by current owner. This view measures assignments, separate from consultation credit."
      >
        <Link className="crm-button secondary" to="/admin/reports">
          Back to reports
        </Link>
      </PageHeading>
      <section className="crm-panel crm-padded crm-aggregate" aria-label="Open assignments">
        {r.truncated && (
          <p role="status" className="crm-alert">
            Partial counts from the first 10,000 enquiries by reference. Opening a live owner list can show
            more results.
          </p>
        )}
        <div className="crm-count-summary">
          <div>
            <span>Open enquiries</span>
            <strong>{number(r.active)}</strong>
          </div>
          <div>
            <span>Assigned</span>
            <strong>{number(r.active - r.unassigned)}</strong>
          </div>
          <div>
            <span>Unassigned</span>
            <strong>{number(r.unassigned)}</strong>
          </div>
          <div>
            <span>Unknown stage excluded</span>
            <strong>{number(r.invalidStage)}</strong>
          </div>
        </div>
        <p>
          Converted, lost, not eligible and archived enquiries are excluded. Open the unassigned queue to
          check who needs an owner.
        </p>
        <SelectionNotice
          owners
          selected={r.selected}
          found={r.selected === '-' || r.rows.some((row) => row.id === r.selected)}
        />
        <div className="flex flex-wrap gap-2">
          <Link id="review--" className="crm-button" to={drill('-')}>
            View unassigned enquiries
          </Link>
          <Link className="crm-button secondary" to="/admin/reports/aged-enquiries">
            Review older records
          </Link>
        </div>
      </section>
      <section className="crm-panel crm-padded crm-aggregate" aria-label="Owner breakdown">
        <header>
          <h2>Current owners</h2>
          <span>
            {number(r.owners)} owners · Page {r.page}
            {r.page <= pages && ' of ' + pages}
          </span>
        </header>
        <div className="crm-review-rows">
          {!r.rows.length && <p>{r.owners ? 'No owners on this page.' : 'No assigned open enquiries.'}</p>}
          {r.rows.map((row) => {
            const content = (
              <>
                <span>
                  <strong>{row.name}</strong>
                  {!row.active && <small>Inactive or unavailable</small>}
                </span>
                <span>{number(row.total)} open</span>
                <span aria-hidden="true">{validOwner(row.id) ? '›' : ''}</span>
              </>
            );
            return validOwner(row.id) ? (
              <Link
                key={row.id}
                id={'review-' + row.id}
                to={drill(row.id)}
                aria-current={r.selected === row.id ? 'true' : undefined}
                className="crm-review-link"
                aria-label={
                  'View enquiries for ' +
                  row.name +
                  ' · ' +
                  row.total +
                  ' open' +
                  (row.active ? '' : ' · Inactive or unavailable')
                }
              >
                {content}
              </Link>
            ) : (
              <div key={row.id} className="crm-review-link">
                {content}
              </div>
            );
          })}
        </div>
        {r.remainder > 0 && (
          <p>{number(r.remainder)} assigned open enquiries belong to owners on other pages.</p>
        )}
        <nav aria-label="Owner pages" className="crm-review-paging">
          <div>
            {r.page > 2 && (
              <Link className="crm-button secondary" to={ownerList(1)}>
                First
              </Link>
            )}
            {r.page > 1 && (
              <Link className="crm-button secondary" to={ownerList(r.page - 1)}>
                Previous owners
              </Link>
            )}
            {r.hasMore && (
              <Link className="crm-button" to={ownerList(r.page + 1)}>
                Next owners
              </Link>
            )}
          </div>
        </nav>
      </section>
    </>
  );
}
