import { redirect, useLoaderData, type LoaderFunctionArgs } from 'react-router';
import { requireStaff } from './auth.server';
import {
  personalConsultations,
  personalConsultationSummary,
} from './consultations.server';
import { consultationView } from './consultation-navigation';
import ConsultationResults from './consultation-results';

export async function loader({ request }: LoaderFunctionArgs) {
  const refresh = () => requireStaff(request, true),
    staff = await refresh();
  const params = new URL(request.url).searchParams;
  if (params.get('export') === '1') {
    if (params.getAll('export').length !== 1) throw new Response('Invalid export request.', { status: 400 });
    params.delete('export');
    return redirect('/admin/my-consultations.csv' + (params.size ? '?' + params : ''));
  }
  const { history, incomplete, next } = await personalConsultations(staff, params, refresh);
  const view = consultationView(params, 'personal');
  const summaryAvailable = process.env.CRM_PERSONAL_CONSULTATION_SUMMARY_ENABLED === 'true';
  const summary =
    summaryAvailable && view.summary ? await personalConsultationSummary(staff, params, refresh) : null;
  return {
    view,
    history,
    incomplete,
    next,
    summary,
    summaryAvailable,
    exportAvailable: process.env.CRM_PERSONAL_CONSULTATION_SUMMARY_EXPORT_ENABLED === 'true',
  };
}
export default function MyConsultations() {
  const result = useLoaderData<typeof loader>();
  return <ConsultationResults {...result} />;
}
