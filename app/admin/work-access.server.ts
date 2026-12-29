import { getDocument } from '~/lib/appwrite.server';
import { allow, field, leadsFor, queuePage } from './crm.server';
import { canUseCRM, isRestrictedManager, type Staff } from './domain';
import { requireActiveTeam } from './team-scope.server';
// Use the enquiry index with the caller's existing permissions. Never return contact
// values or echo the query. A choice is checked again on entry and on submission.
export async function workEnquiries(staff: Staff, form: FormData) {
  allow(staff.active && !staff.revocationPending && canUseCRM(staff) && !isRestrictedManager(staff));
  const search = field(form, 'q', 254);
  const rawPage = field(form, 'page', 5) || '1';
  const page = queuePage(rawPage);
  if (
    form.getAll('q').length !== 1 ||
    form.getAll('page').length > 1 ||
    search.length < 3 ||
    /[\u0000-\u001f\u007f]/.test(search) ||
    String(page) !== rawPage
  )
    throw new Response('Enter at least three characters and choose a valid page.', { status: 400 });
  const result = await leadsFor(staff, search, '', page);
  await confirmAccess(staff);
  return {
    page,
    hasMore: page < 10000 && page * 25 < result.total,
    matches: result.documents.map(({ $id, name, service, country, stage, owner }) => ({
      id: $id,
      name,
      service,
      country,
      stage,
      assigned: Boolean(owner),
    })),
  };
}

export async function confirmAccess(staff: Staff) {
  const actor = await getDocument<Staff>('staff', staff.$id);
  allow(
    actor.$id === staff.$id &&
      actor.active &&
      !actor.revocationPending &&
      canUseCRM(actor) &&
      actor.role === staff.role &&
      actor.teamId === staff.teamId &&
      actor.managerScope === staff.managerScope,
  );
  if (isRestrictedManager(actor)) await requireActiveTeam(actor);
}
