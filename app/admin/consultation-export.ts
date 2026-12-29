import type { LoaderFunctionArgs } from 'react-router';
import { requireStaff } from './auth.server';
import { exportConsultationSummary } from './consultations.server';

export async function loader({ request }: LoaderFunctionArgs) {
  const refresh = () => requireStaff(request, true);
  return exportConsultationSummary(await refresh(), new URL(request.url).searchParams, refresh);
}
