import type { LoaderFunctionArgs } from 'react-router';
import { requireStaff } from './auth.server';
import { requestedVersion, selectedMonths } from './report-period.server';
import { exportIntake } from './reports.server';

export async function loader({ request }: LoaderFunctionArgs) {
  const refresh = () => requireStaff(request, true);
  const query = new URL(request.url).searchParams;
  return exportIntake(
    await refresh(),
    refresh,
    selectedMonths(query, 'months', 12)!,
    requestedVersion(query),
  );
}
