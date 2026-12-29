import { partnerReturn } from './case-navigation';
import { randomUUID } from 'node:crypto';
import { Form, Link, data, useActionData, useLoaderData, useNavigation } from 'react-router';
import type { ActionFunctionArgs, LoaderFunctionArgs } from 'react-router';
import { requireStaff, sameOrigin } from './auth.server';
import { canManage } from './domain';
import { field, leadFor, UnconfirmedMutation } from './crm.server';
import { partnerFor, partners, savePartner } from './partners.server';
import { Back, PageHeading } from './ui';
export async function loader({ request }: LoaderFunctionArgs) {
  const staff = await requireStaff(request),
    url = new URL(request.url),
    leadId = url.searchParams.get('leadId') || '',
    manage = url.searchParams.get('manage') === '1',
    search = url.searchParams.get('q') || '';
  if (leadId) await leadFor(staff, leadId);
  const directory = await partners(staff, url.searchParams.get('after') || '', manage, search);
  const entry = leadId && !manage ? url.searchParams.get('selected') : null;
  let selected = null;
  if (entry) {
    if (url.searchParams.getAll('selected').length !== 1)
      throw new Response('Invalid directory selection.', { status: 400 });
    selected = await partnerFor(staff, entry).catch((error) => {
      if (error instanceof Response && [404, 409].includes(error.status)) return null;
      throw error;
    });
    await leadFor(staff, leadId);
  }
  return data(
    {
      ...directory,
      selected,
      changed: !!entry && !selected,
      leadId,
      manage,
      search,
      canManage: canManage(staff),
      newId: randomUUID(),
    },
    { headers: { 'Cache-Control': 'private, no-store' } },
  );
}
export async function action({ request }: ActionFunctionArgs) {
  const staff = await requireStaff(request);
  sameOrigin(request);
  try {
    const form = await request.formData(),
      active = field(form, 'active', 5);
    if (!['true', 'false'].includes(active))
      throw new Response('Choose a valid active state.', { status: 400 });
    await savePartner(staff, field(form, 'id', 36), {
      name: field(form, 'name', 300),
      country: field(form, 'country', 150),
      kind: field(form, 'kind', 20),
      requirements: field(form, 'requirements', 4000),
      active: active === 'true',
      version: Number(field(form, 'version', 16)),
      reason: field(form, 'reason', 1000),
    });
    return { success: true, error: '', reload: false };
  } catch (error) {
    if (error instanceof Response && [400, 409, 503].includes(error.status))
      return data(
        {
          success: false,
          error: await error.text(),
          reload: error instanceof UnconfirmedMutation || error.status === 409,
        },
        { status: error.status },
      );
    throw error;
  }
}
type Entry = {
  id: string;
  name: string;
  country: string;
  kind: string;
  requirements: string;
  active: boolean;
  version: number;
};
function Editor({ item, busy }: { item: Entry; busy: boolean }) {
  return (
    <Form method="post" className="crm-form" key={`${item.id}:${item.version}`}>
      <input type="hidden" name="id" value={item.id} />
      <input type="hidden" name="version" value={item.version} />
      <label>
        Name
        <input name="name" required maxLength={300} defaultValue={item.name} />
      </label>
      <label>
        Destination
        <input name="country" required maxLength={150} defaultValue={item.country} />
      </label>
      <label>
        Type
        <select name="kind" defaultValue={item.kind}>
          <option value="university">University</option>
          <option value="partner">Partner</option>
        </select>
      </label>
      <label>
        Entry requirements
        <textarea name="requirements" maxLength={4000} defaultValue={item.requirements} />
      </label>
      <label>
        Availability
        <select name="active" defaultValue={String(item.active)}>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
      </label>
      <label>
        Reason
        <input name="reason" required maxLength={1000} />
      </label>
      <button className="crm-button" disabled={busy}>
        Save entry
      </button>
    </Form>
  );
}
export default function Partners() {
  const { items, next, leadId, manage, search, canManage, newId, selected, changed } =
      useLoaderData<typeof loader>(),
    result = useActionData<typeof action>(),
    navigation = useNavigation(),
    busy = navigation.state !== 'idle' || Boolean(result?.reload);
  return (
    <>
      <Back to={leadId ? `/admin/leads/${leadId}` : '/admin/applications'}>Back</Back>
      <PageHeading
        eyebrow="APPLICATIONS"
        title="University & partner directory"
        description="Review locally maintained directory details and entry requirements."
      />
      {canManage && !manage && <Link to="?manage=1">Manage directory</Link>}
      {manage && <Link to="/admin/partners">View active directory</Link>}
      {result?.error && (
        <p role="alert" className="crm-alert">
          {result.error}
        </p>
      )}
      {result?.success && <p role="status">Directory entry saved.</p>}
      {result?.reload && <p>Reload and verify the entry before retrying.</p>}
      <p>Requirements are staff-maintained and should be verified with the institution.</p>
      <Form method="get" className="crm-form">
        {leadId && <input type="hidden" name="leadId" value={leadId} />}
        {manage && <input type="hidden" name="manage" value="1" />}
        <label>
          Search by name
          <input name="q" defaultValue={search} maxLength={100} placeholder="At least 3 characters" />
        </label>
        <button className="crm-button secondary">Search directory</button>
      </Form>
      {manage && (
        <section className="crm-panel crm-padded">
          <h2>New entry</h2>
          <Editor
            item={{
              id: newId,
              name: '',
              country: '',
              kind: 'university',
              requirements: '',
              active: true,
              version: 0,
            }}
            busy={busy}
          />
        </section>
      )}
      {changed && <p role="status">The selected partner is no longer available. Choose a current entry.</p>}
      {(selected
        ? [{ ...selected, active: true }, ...items.filter((item) => item.id !== selected.id)]
        : items
      ).map((item) => (
        <section
          key={item.id}
          className={'crm-panel crm-padded' + (item.id === selected?.id ? ' crm-case-context' : '')}
        >
          {item.id === selected?.id && <p role="status">Selected partner</p>}
          <h2>{item.name}</h2>
          <p>
            {item.country} · {item.kind} {!item.active && '· Inactive'}
          </p>
          <p style={{ whiteSpace: 'pre-wrap' }}>{item.requirements || 'No entry requirements recorded.'}</p>
          {leadId && (
            <Link
              className="crm-button secondary"
              to={`/admin/applications?new=1&leadId=${encodeURIComponent(leadId)}&partner=${encodeURIComponent(item.id)}&${partnerReturn(leadId, item.id).slice(1)}`}
            >
              Use for new application
            </Link>
          )}
          {manage && <Editor item={item} busy={busy} />}
        </section>
      ))}
      {next && (
        <Link
          to={`?${new URLSearchParams({ ...(manage ? { manage: '1' } : {}), ...(leadId ? { leadId } : {}), ...(search ? { q: search } : {}), after: next }).toString()}`}
        >
          Next directory page
        </Link>
      )}
    </>
  );
}
