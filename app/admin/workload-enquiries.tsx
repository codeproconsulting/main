import { data, Link, useLoaderData, type LoaderFunctionArgs } from 'react-router';
import { requireStaff } from './auth.server';
import { workloadEnquiries } from './reports.server';
import { ownerList, reportPage, reportSelection, single } from './enquiry-report-navigation';
import { ReviewPages, ReviewRows } from './enquiry-report-results';
import { PageHeading } from './ui';

export async function loader({ request }: LoaderFunctionArgs) {
  const refresh = () => requireStaff(request, true),
    q = new URL(request.url).searchParams;
  const owner = single(q, 'owner') ?? '',
    owners = reportPage(single(q, 'owners'), 500),
    selected = reportSelection(q);
  return data(
    { ...(await workloadEnquiries(await refresh(), refresh, owner, single(q, 'page'))), owners, selected },
    { headers: { 'Cache-Control': 'private, no-store' } },
  );
}
export default function WorkloadEnquiries() {
  const r = useLoaderData<typeof loader>();
  const view = { kind: 'workload' as const, owner: r.owner, owners: r.owners, page: r.page };
  return (
    <>
      <PageHeading
        eyebrow={r.teamScoped ? 'TEAM ASSIGNMENTS' : 'WORKSPACE ASSIGNMENTS'}
        title={r.owner === '-' ? 'Unassigned open enquiries' : 'Assigned open enquiries'}
        description="Open an enquiry to review its current assignment. Changes to the owner or stage can move it off this page."
      >
        <Link className="crm-button secondary" to={ownerList(r.owners, r.owner)}>
          Back to workload
        </Link>
      </PageHeading>
      <section className="crm-panel crm-padded crm-aggregate" aria-label="Enquiries by owner">
        <header>
          <h2>{r.ownerName || 'Selected owner'}</h2>
          <span>Page {r.page} · Newest first</span>
        </header>
        <ReviewRows
          view={view}
          rows={r.records}
          selected={r.selected}
          detail={(row) => [row.country, row.service].filter(Boolean).join(' · ') || 'Service not recorded'}
        />
        <ReviewPages view={view} total={r.total} hasMore={r.hasMore} />
      </section>
    </>
  );
}
