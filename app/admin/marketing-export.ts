import type { LoaderFunctionArgs } from 'react-router';
import { requireStaff } from './auth.server';
import { exportMarketing } from './marketing.server';

export async function loader({ request }: LoaderFunctionArgs) {
  const refresh = () => requireStaff(request);
  return exportMarketing(await refresh(), new URL(request.url).searchParams, refresh);
}
