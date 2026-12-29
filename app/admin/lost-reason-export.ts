import type { LoaderFunctionArgs } from 'react-router';
import { requireStaff } from './auth.server';
import { exportLostReasons } from './reports.server';
import { requestedVersion, selectedMonths } from './report-period.server';

export async function loader({ request }: LoaderFunctionArgs) {
  const refresh = () => requireStaff(request, true);
  const query = new URL(request.url).searchParams;
  return exportLostReasons(await refresh(), refresh, selectedMonths(query), requestedVersion(query));
}
