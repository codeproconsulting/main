import { getDocument, listDocuments, query } from '~/lib/appwrite.server';
import { allow } from './crm.server';
import { canManage, type Staff } from './domain';

/** Only expose current, global management recipients to escalation settings. */
export async function escalationDirectory<T>(staff: Staff, project: (person: Staff) => T) {
  const check = async () => {
    const actor = await getDocument<Staff>('staff', staff.$id);
    allow(actor.$id === staff.$id && actor.active && canManage(actor) && !actor.revocationPending);
  };
  allow(staff.active && canManage(staff) && !staff.revocationPending);
  await check();
  const people: T[] = [];
  const seen = new Set<string>();
  let cursor: string | undefined;
  do {
    const page = await listDocuments<Staff>('staff', [
      query('equal', 'active', [true]),
      query('equal', 'role', ['owner', 'admin', 'manager']),
      query('orderAsc', '$id'),
      query('limit', undefined, [100]),
      ...(cursor ? [query('cursorAfter', undefined, [cursor])] : []),
    ]);
    for (const person of page.documents) {
      if (!person.$id || seen.has(person.$id))
        throw new Response('Escalation directory changed. Refresh to load it again.', { status: 503 });
      seen.add(person.$id);
      if (person.active && canManage(person) && !person.revocationPending) people.push(project(person));
    }
    cursor = page.documents.length === 100 ? page.documents.at(-1)?.$id : undefined;
    await check();
  } while (cursor);
  return people;
}
