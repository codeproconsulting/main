import type { LoaderFunctionArgs } from 'react-router';
import { requireStaff } from './auth.server';
import { allow } from './crm.server';
import { canEditContent } from './domain';
import { downloadFile, mediaBucket } from './storage.server';
import { mediaFor, imageTypes } from './media.server';
export async function loader({ request, params }: LoaderFunctionArgs) {
  const staff = await requireStaff(request);
  allow(staff.active && canEditContent(staff));
  const file = await mediaFor(params.id!);
  const preview = new URL(request.url).searchParams.get('preview') === '1';
  if (preview && !imageTypes.includes(file.mime)) throw new Response('Unsupported image.', { status: 400 });
  const response = await downloadFile(mediaBucket(), file.fileId, file.name);
  try {
    const current = await requireStaff(request);
    allow(current.active && current.$id === staff.$id && canEditContent(current));
  } catch (error) {
    await response.body?.cancel();
    throw error;
  }
  if (preview) {
    response.headers.set('Content-Type', file.mime);
    response.headers.set('Content-Disposition', 'inline');
    response.headers.set('Content-Security-Policy', "default-src 'none'; sandbox");
    response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  }
  return response;
}
