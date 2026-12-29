import type { LoaderFunctionArgs } from 'react-router';
import { requireStaff } from './auth.server';
import { exportPersonalConsultationSummary } from './consultations.server';

export async function loader({ request }: LoaderFunctionArgs) {
  const refresh = () => requireStaff(request, true);
  return exportPersonalConsultationSummary(await refresh(), new URL(request.url).searchParams, refresh);
}
