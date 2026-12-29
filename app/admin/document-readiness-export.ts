import type { LoaderFunctionArgs } from 'react-router';
import { requireStaff } from './auth.server';
import { exportDocumentReadiness } from './document-readiness.server';
import { single } from './enquiry-report-navigation';
import { requestedVersion } from './report-period.server';

export async function loader({ request }: LoaderFunctionArgs) {
  const refresh = () => requireStaff(request, true);
  const staff = await refresh();
  const q = new URL(request.url).searchParams;
  return exportDocumentReadiness(staff, refresh, single(q, 'after') || '', requestedVersion(q));
}
