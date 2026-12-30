import { useState } from 'react';
import {
  SettingsDirectory,
  SettingsEditor,
  ReviewFacts,
  type EditorContext,
  reviewAction,
} from './settings-review';
import { data, useLoaderData } from 'react-router';
import type { ActionFunctionArgs, LoaderFunctionArgs } from 'react-router';
import { requireStaff, sameOrigin } from './auth.server';
import {
  createCustomDefinition,
  editCustomDefinition,
  listCustomDefinitions,
  setCustomFieldActive,
} from './custom-fields.server';
import { stageChoices } from './domain';
import { field, UnconfirmedMutation } from './crm.server';
import { Back, PageHeading } from './ui';
export async function loader({ request }: LoaderFunctionArgs) {
  const staff = await requireStaff(request);
  return data(
    { fields: await listCustomDefinitions(staff) },
    { headers: { 'Cache-Control': 'private, no-store' } },
  );
}
export async function action({ request }: ActionFunctionArgs) {
  const staff = await requireStaff(request);
  sameOrigin(request);
  try {
    const form = await request.formData(),
      intent = field(form, 'intent', 20);
    if (intent === 'create' || intent === 'edit') {
      const choiceText = field(form, 'choices', 4000),
        choices = choiceText
          ? choiceText
              .split('\n')
              .map((x) => x.trim())
              .filter(Boolean)
          : [],
        required = form.getAll('requiredStages');
      if (required.some((value) => typeof value !== 'string'))
        throw new Response('Invalid stage selection.', { status: 400 });
      const definition = {
        label: field(form, 'label', 100),
        visibility: field(form, 'visibility', 16),
        choices,
        requiredStages: required as string[],
      };
      if (intent === 'create')
        await createCustomDefinition(staff, { ...definition, kind: field(form, 'kind', 16) });
      else
        await editCustomDefinition(
          staff,
          field(form, 'id', 36),
          Number(field(form, 'version', 16)),
          definition,
        );
    } else if (intent === 'toggle') {
      const active = field(form, 'active', 5);
      if (!['true', 'false'].includes(active)) throw new Response('Invalid field change.', { status: 400 });
      await setCustomFieldActive(
        staff,
        field(form, 'id', 36),
        Number(field(form, 'version', 16)),
        active === 'true',
      );
    } else throw new Response('Invalid action.', { status: 400 });
    return { success: true, error: '', uncertain: false };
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

export const clientAction = reviewAction;
const types = { text: 'Text', number: 'Number', select: 'Single choice' };
const audiences = { all: 'Staff with enquiry access', managers: 'Global managers only' };
type Field = {
  id: string;
  label: string;
  kind: keyof typeof types;
  visibility: keyof typeof audiences;
  choices: string[];
  requiredStages: string[];
  active: boolean;
  version: number;
};
function Editor({ item, done, stale }: EditorContext<Field>) {
  const [label, setLabel] = useState(item.label);
  const [kind, setKind] = useState(item.kind);
  const [visibility, setVisibility] = useState(item.visibility);
  const [options, setOptions] = useState(item.choices.join('\n'));
  const [stages, setStages] = useState(item.requiredStages);
  const choices =
    kind === 'select'
      ? options
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean)
      : [];
  const removed = item.choices.filter((s) => !choices.includes(s));
  const changed =
    item.label !== label ||
    kind !== item.kind ||
    visibility !== item.visibility ||
    JSON.stringify(choices) !== JSON.stringify(item.choices) ||
    stages.length !== item.requiredStages.length ||
    stages.some((s) => !item.requiredStages.includes(s));
  const audienceChanged = !!item.version && visibility !== item.visibility;
  const issue = !label.trim()
    ? 'Enter a field label.'
    : kind === 'select' && (!choices.length || choices.length > 30)
      ? 'Add between 1 and 30 choices.'
      : new Set(choices).size !== choices.length
        ? 'Each choice must be unique.'
        : choices.some((s) => s.length > 100)
          ? 'Keep each choice within 100 characters.'
          : JSON.stringify(choices).length > 4000
            ? 'Shorten the list of choices.'
            : visibility !== 'all' && stages.length
              ? 'Clear the required stages or allow all staff with enquiry access.'
              : !changed
                ? 'Change a field detail to continue.'
                : undefined;
  const toggleLabel = item.active ? 'Archive field' : 'Restore field';
  return (
    <SettingsEditor
      done={done}
      dirty={changed || options !== item.choices.join('\n')}
      stale={stale}
      issue={issue}
      version={item.version}
      confirmLabel={item.version ? 'Save field' : 'Create field'}
      receipt={item.version ? 'Field saved.' : 'Field created.'}
      toggle={
        item.version
          ? {
              label: toggleLabel,
              input: {
                intent: 'toggle',
                id: item.id,
                version: String(item.version),
                active: String(!item.active),
              },
              summary: (
                <>
                  <ReviewFacts
                    rows={[
                      ['Field', item.label],
                      ['Availability', item.active ? 'Active → Archived' : 'Archived → Active'],
                      ['Visible to', audiences[item.visibility]],
                      ['Required stages', item.requiredStages.join(', ') || 'None'],
                    ]}
                  />
                  <p>
                    {item.active
                      ? 'Archiving hides the field and pauses its requirements. Existing answers are retained.'
                      : 'Restoring makes past answers visible again to permitted staff and resumes any stage requirements.'}
                  </p>
                </>
              ),
            }
          : undefined
      }
      summary={
        <>
          <ReviewFacts
            rows={[
              ['Field label', label.trim()],
              ['Type', types[kind]],
              ...(kind === 'select' ? [['Choices', choices.join('\n')] as const] : []),
              ['Visible to', audiences[visibility]],
              ['Required stages', stages.join(', ') || 'None'],
              ['Availability', item.active ? 'Active' : 'Archived'],
            ]}
          />
          {audienceChanged && (
            <p className="settings-issue">
              {visibility === 'all'
                ? 'Existing answers will be visible to all staff with access to the enquiry.'
                : 'Only global managers will have access to existing answers.'}
            </p>
          )}
          {removed.length > 0 && (
            <p className="settings-issue">
              Removed choices remain in past answers until edited. Removed · {removed.join(', ')}
            </p>
          )}
          {stages.length > 0 && (
            <p>
              Stage requirements apply to existing enquiries too. New enquiries can be created before
              completing required fields. Duplicate restoration remains available.
            </p>
          )}
        </>
      }
    >
      <input type="hidden" name="id" value={item.id} />
      <input type="hidden" name="version" value={item.version} />
      <input type="hidden" name="intent" value={item.version ? 'edit' : 'create'} />
      <label>
        Field label
        <input
          name="label"
          required
          maxLength={100}
          value={label}
          onChange={(e) => setLabel(e.target.value)}
        />
      </label>
      <div className="settings-pair">
        <label>
          Type
          <select
            disabled={!!item.version}
            name="kind"
            value={kind}
            onChange={(e) => setKind(e.target.value as Field['kind'])}
          >
            {Object.entries(types).map(([key, name]) => (
              <option key={key} value={key}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Visible to
          <select
            name="visibility"
            value={visibility}
            onChange={(e) => setVisibility(e.target.value as Field['visibility'])}
          >
            {Object.entries(audiences).map(([key, name]) => (
              <option key={key} value={key}>
                {name}
              </option>
            ))}
          </select>
        </label>
      </div>
      {kind === 'select' && (
        <label>
          Choices, one per line
          <textarea
            name="choices"
            required
            maxLength={4000}
            rows={4}
            value={options}
            onChange={(e) => setOptions(e.target.value)}
          />
        </label>
      )}
      {visibility === 'managers' && (
        <p>
          Manager-only fields cannot be required.{' '}
          {stages.length > 0 && (
            <button type="button" className="crm-button secondary" onClick={() => setStages([])}>
              Clear required stages
            </button>
          )}
        </p>
      )}
      {(visibility === 'all' || stages.length > 0) && (
        <fieldset className="settings-options">
          <legend>Required stages · {stages.length} selected</legend>
          <p>
            Staff must enter a value before moving to a selected stage. For New, the check runs before leaving
            that stage.
          </p>
          <div>
            {stageChoices.map((s) => (
              <label key={s}>
                <input
                  type="checkbox"
                  name="requiredStages"
                  value={s}
                  checked={stages.includes(s)}
                  disabled={visibility === 'managers' && !stages.includes(s)}
                  onChange={(e) =>
                    setStages(e.target.checked ? [...stages, s] : stages.filter((x) => x !== s))
                  }
                />
                {s}
              </label>
            ))}
          </div>
        </fieldset>
      )}
    </SettingsEditor>
  );
}
export default function CustomFieldSettings() {
  const { fields } = useLoaderData<typeof loader>();
  return (
    <>
      <Back to="/admin/settings">Workspace setup</Back>
      <PageHeading
        eyebrow="ENQUIRY WORKSPACE"
        title="Custom enquiry fields"
        description="Manage extra answers, visibility and stage requirements. The original submission stays unchanged."
      />
      <SettingsDirectory<Field>
        title="Fields"
        rows={fields}
        singular="field"
        addLabel="Add field"
        inactive="Archived"
        describe={(item) => ({
          name: item.label,
          detail: [
            types[item.kind],
            audiences[item.visibility],
            item.requiredStages.length
              ? item.requiredStages.length + ' required stage' + (item.requiredStages.length === 1 ? '' : 's')
              : 'Optional',
          ].join(' · '),
          keywords: [...item.choices, ...item.requiredStages].join(' '),
        })}
        create={() => ({
          id: '',
          label: '',
          kind: 'text',
          choices: [],
          visibility: 'all',
          active: true,
          version: 0,
          requiredStages: [],
        })}
      >
        {(item, done, stale) => <Editor item={item} done={done} stale={stale} />}
      </SettingsDirectory>
    </>
  );
}
