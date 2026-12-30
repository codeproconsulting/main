import { useState } from 'react';
import {
  SettingsDirectory,
  SettingsEditor,
  ReviewFacts,
  ChangeReason,
  Availability,
  type EditorContext,
  reviewAction,
} from './settings-review';
import { randomUUID } from 'node:crypto';
import { data, useLoaderData } from 'react-router';
import type { ActionFunctionArgs, LoaderFunctionArgs } from 'react-router';
import { requireStaff, sameOrigin } from './auth.server';
import { documentCategories } from './document-domain';
import { field, UnconfirmedMutation } from './crm.server';
import { checklistTemplates, saveChecklistTemplate } from './case-checklists.server';
import { Back, PageHeading } from './ui';
export async function loader({ request }: LoaderFunctionArgs) {
  const staff = await requireStaff(request);
  return data(
    { templates: await checklistTemplates(staff, true), newId: randomUUID() },
    { headers: { 'Cache-Control': 'private, no-store' } },
  );
}
export async function action({ request }: ActionFunctionArgs) {
  const staff = await requireStaff(request);
  sameOrigin(request);
  try {
    const form = await request.formData(),
      active = field(form, 'active', 5);
    if (!['true', 'false'].includes(active)) throw new Response('Invalid active state.', { status: 400 });
    await saveChecklistTemplate(staff, field(form, 'id', 36), {
      name: field(form, 'name', 100),
      kind: field(form, 'kind', 30),
      country: field(form, 'country', 150),
      categories: form.getAll('categories'),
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
          reload: error.status !== 400,
          uncertain: error instanceof UnconfirmedMutation || error.status === 503,
        },
        { status: error.status },
      );
    throw error;
  }
}
type Template = {
  id: string;
  name: string;
  kind: string;
  country: string;
  categories: string[];
  active: boolean;
  version: number;
};

export const clientAction = reviewAction;
function Editor({ item, done, stale }: EditorContext<Template>) {
  const [name, setName] = useState(item.name);
  const [kind, setKind] = useState(item.kind);
  const [country, setCountry] = useState(item.country);
  const [categories, setCategories] = useState(item.categories);
  const [active, setActive] = useState(item.active);
  const [reason, setReason] = useState('');
  const changed =
    name !== item.name ||
    kind !== item.kind ||
    country !== item.country ||
    active !== item.active ||
    categories.length !== item.categories.length ||
    categories.some((c) => !item.categories.includes(c));
  const issue =
    !name.trim() || !country.trim()
      ? 'Enter a name and a destination.'
      : !categories.length
        ? 'Choose at least one document category.'
        : !changed
          ? 'Change a checklist detail to continue.'
          : !reason.trim()
            ? 'Give a reason for this change.'
            : undefined;
  return (
    <SettingsEditor
      done={done}
      dirty={changed || !!reason}
      stale={stale}
      issue={issue}
      version={item.version}
      confirmLabel="Save checklist"
      receipt="Checklist saved."
      summary={
        <>
          <ReviewFacts
            rows={[
              ['Checklist', name.trim()],
              ['Service', kind],
              ['Destination', country.trim()],
              ['Required documents', documentCategories.filter((c) => categories.includes(c)).join(', ')],
              ['Availability', active ? 'Active' : 'Inactive'],
              ['Reason', reason.trim()],
            ]}
          />
          <p>Existing applications keep their current checklist until staff apply another one.</p>
        </>
      }
    >
      <input type="hidden" name="id" value={item.id} />
      <input type="hidden" name="version" value={item.version} />
      <label>
        Checklist name
        <input name="name" required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <div className="settings-pair">
        <label>
          Service
          <select name="kind" value={kind} onChange={(e) => setKind(e.target.value)}>
            <option>Education</option>
            <option>Immigration</option>
          </select>
        </label>
        <label>
          Destination
          <input
            name="country"
            required
            maxLength={150}
            value={country}
            onChange={(e) => setCountry(e.target.value)}
          />
        </label>
      </div>
      <fieldset className="settings-options">
        <legend>Required documents · {categories.length} selected</legend>
        <div>
          {documentCategories.map((c) => (
            <label key={c}>
              <input
                type="checkbox"
                name="categories"
                value={c}
                checked={categories.includes(c)}
                onChange={(e) =>
                  setCategories(e.target.checked ? [...categories, c] : categories.filter((x) => x !== c))
                }
              />
              {c}
            </label>
          ))}
        </div>
      </fieldset>
      <Availability active={active} change={setActive} />
      <ChangeReason value={reason} change={setReason} />
    </SettingsEditor>
  );
}
export default function ChecklistTemplates() {
  const { templates, newId } = useLoaderData<typeof loader>();
  return (
    <>
      <Back to="/admin/settings">Workspace setup</Back>
      <PageHeading
        eyebrow="APPLICATIONS"
        title="Checklist templates"
        description="Set document requirements by service and destination. Existing applications keep their current checklist."
      />
      <SettingsDirectory<Template>
        rows={templates}
        title="Checklists"
        singular="checklist"
        addLabel="New checklist"
        describe={(item) => ({
          name: item.name,
          detail: [
            item.kind,
            item.country,
            item.categories.length + ' document' + (item.categories.length === 1 ? '' : 's'),
          ].join(' · '),
          keywords: item.categories.join(' '),
        })}
        create={() => ({
          id: newId,
          name: '',
          kind: 'Education',
          country: '',
          categories: [],
          active: true,
          version: 0,
        })}
      >
        {(item, done, stale) => <Editor item={item} done={done} stale={stale} />}
      </SettingsDirectory>
    </>
  );
}
