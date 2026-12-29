import { redirect, useLoaderData, type LoaderFunctionArgs } from 'react-router';
import { requireStaff } from './auth.server';
import {
  consultationPageSize,
  consultationReport,
  consultationSummary,
} from './consultations.server';
import { consultationView } from './consultation-navigation';
import ConsultationResults from './consultation-results';

export async function loader({ request }: LoaderFunctionArgs) {
  const params = new URL(request.url).searchParams,
    refresh = () => requireStaff(request, true),
    staff = await refresh();
  const summaryAvailable = process.env.CRM_CONSULTATION_SUMMARY_ENABLED === 'true';
  if (params.get('export') === '1') {
    if (params.getAll('export').length !== 1) throw new Response('Invalid export request.', { status: 400 });
    params.delete('export');
    return redirect('/admin/reports/consultations.csv' + (params.size ? '?' + params : ''));
  }
  const report = await consultationReport(staff, params);
  const view = consultationView(params, 'tracking', report.teamScoped);
  const summary = summaryAvailable && view.summary ? await consultationSummary(staff, params, refresh) : null;
  return {
    view,
    teamScoped: report.teamScoped,
    pageSize: consultationPageSize,
    people: report.people,
    total: report.total,
    history: report.history.map(({ $id, ...row }) => ({ id: $id, ...row })),
    incomplete: report.incomplete,
    next: report.next,
    summaryAvailable,
    exportAvailable: summaryAvailable,
    summary: summary
      ? {
          count: summary.matched,
          incomplete: summary.truncated,
          rows: summary.rows,
          otherGroups: summary.otherGroups,
        }
      : null,
  };
}

export default function ConsultationReport() {
  const result = useLoaderData<typeof loader>();
  return <ConsultationResults {...result} />;
}
