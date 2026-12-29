import { data, Link, useLoaderData, type LoaderFunctionArgs } from 'react-router';
import { requireStaff } from './auth.server';
import { documentReadiness } from './document-readiness.server';
import { readinessLink, readinessSelection } from './case-navigation';
import { useStaffDate } from './display-timezone';
import { PageHeading } from './ui';
import { Stat } from './cohort-display';
import { SelectionNotice } from './enquiry-report-results';

export async function loader({ request }: LoaderFunctionArgs) {
  const refresh = () => requireStaff(request, true);
  const staff = await refresh(),
    view = readinessSelection(new URL(request.url).searchParams);
  if (!view) throw new Response('Invalid readiness page.', { status: 400 });
  return data(
    { ...(await documentReadiness(staff, refresh, view.after)), view },
    { headers: { 'Cache-Control': 'private, no-store' } },
  );
}
export default function DocumentReadiness() {
  const r = useLoaderData<typeof loader>(),
    date = useStaffDate(),
    { after, history, selected } = r.view;
  const ready = r.rows.filter((row) => row.state === 'ready' && row.required > 0).length;
  const gaps = r.rows.filter((row) => row.state === 'incomplete').length;
  const limited = r.rows.some((row) => row.state === 'document-limit');
  const prior = readinessLink({ after: history.at(-1) || '', history: history.slice(0, -1), selected: '' });
  const following = readinessLink({
    after: r.next,
    history: after ? [...history, after] : history,
    selected: '',
  });
  const csv = '/admin/reports/document-readiness.csv?' + new URLSearchParams({ after, snapshot: r.snapshot });
  return (
    <>
      <PageHeading
        eyebrow={r.teamScoped ? 'ASSIGNED TEAM' : 'WORKSPACE'}
        title="Document checklist readiness"
        description="A category is ready when it has a current, accepted scan that has not expired. Applications can share documents on the same enquiry. A complete checklist alone cannot confirm admission."
      >
        <Link className="crm-button secondary" to="/admin/reports">
          Back to reports
        </Link>
      </PageHeading>
      <section className="crm-panel crm-padded crm-aggregate" aria-label="Checklist coverage">
        <header>
          <h2>Current page</h2>
          <span>Checked at {date(r.asOf)}</span>
        </header>
        <div className="crm-count-summary">
          <Stat label="Applications" value={r.rows.length} />
          <Stat label="Checklist ready" value={ready} />
          <Stat label="With gaps" value={gaps} />
          <Stat label="Unassessed" value={r.rows.length - ready - gaps} />
        </div>
        <p>
          Unassessed applications have no applied checklist or exceed the 100-document review limit. A missing
          checklist gives no evidence of readiness.
        </p>
        {r.incomplete && (
          <p className="crm-alert" role="status">
            Team access changed during the scan. Refresh before exporting.
          </p>
        )}
        {limited && (
          <p className="crm-alert" role="status">
            The document limit left some applications unchecked. CSV is unavailable.
          </p>
        )}
        {!limited && !r.incomplete && r.rows.length > 0 && (
          <div className="flex flex-wrap items-center gap-3">
            <a className="crm-button" href={csv}>
              Export current page CSV
            </a>
            <small>
              Contains application references and institutions. Share only with a trusted recipient.
            </small>
          </div>
        )}
      </section>
      <section aria-label="Application requirements" className="crm-panel crm-padded crm-aggregate">
        <h2>Applications and requirements</h2>
        <SelectionNotice selected={selected} found={r.rows.some((row) => row.id === selected)} application />
        {!r.rows.length && <p>No accessible applications on this page.</p>}
        <div className="crm-review-rows">
          {r.rows.map((row) => (
            <Link
              key={row.id}
              id={'review-' + row.id}
              className="crm-review-link"
              aria-current={selected === row.id ? 'true' : undefined}
              to={
                '/admin/applications/' +
                encodeURIComponent(row.id) +
                readinessLink({ ...r.view, selected: row.id }, true)
              }
            >
              <span>
                <strong>{row.institution || 'Institution unavailable'}</strong>
                <small>
                  {row.kind} · {row.stage}
                </small>
              </span>
              <span>
                {row.state === 'no-checklist' ? (
                  'No applied checklist'
                ) : row.state === 'document-limit' ? (
                  'Unknown · document limit'
                ) : row.required > 0 ? (
                  <>
                    {row.ready}/{row.required} categories ready
                    <small>
                      {row.missing} missing · {row.review} awaiting review · {row.attention} need attention
                    </small>
                  </>
                ) : (
                  'Requirements unknown'
                )}
              </span>
              <span aria-hidden="true">›</span>
            </Link>
          ))}
        </div>
        <nav aria-label="Application report pages" className="crm-review-paging">
          <div>
            {history.length > 0 && (
              <Link className="crm-button secondary" to="/admin/reports/document-readiness">
                First page
              </Link>
            )}
            {after && (
              <Link className="crm-button secondary" to={prior}>
                Previous
              </Link>
            )}
            {r.next && (
              <Link className="crm-button" to={following}>
                Next page
              </Link>
            )}
          </div>
        </nav>
      </section>
    </>
  );
}
