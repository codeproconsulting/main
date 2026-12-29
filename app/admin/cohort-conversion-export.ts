import type { LoaderFunctionArgs } from 'react-router';
import { requireStaff } from './auth.server';
import { exportCohortConversion } from './reports.server';
import { requestedVersion, selectedMonths } from './report-period.server';

export async function loader({ request }: LoaderFunctionArgs) {
  const refresh = () => requireStaff(request, true);
  const staff = await refresh();
  const q = new URL(request.url).searchParams;
  return exportCohortConversion(staff, refresh, selectedMonths(q, 'months', 12)!, requestedVersion(q));
}
