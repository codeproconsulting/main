import {
  SettingsDirectory,
  SettingsEditor,
  ReviewFacts,
  ChangeReason,
  Availability,
  type EditorContext,
  reviewAction,
} from './settings-review';
import { useState, useRef } from 'react';
import { fieldToken, enquiryFields, messagePreview } from './message-fields';
import { randomUUID } from 'node:crypto';
import { data, useLoaderData } from 'react-router';
import type { ActionFunctionArgs, LoaderFunctionArgs } from 'react-router';
import { requireStaff, sameOrigin } from './auth.server';
import { field, UnconfirmedMutation } from './crm.server';
import { messageTemplates, saveMessageTemplate, messageFieldsEnabled } from './message-templates.server';
import { Back, PageHeading } from './ui';
export async function loader({ request }: LoaderFunctionArgs) {
  const staff = await requireStaff(request);
  return data(
    {
      templates: await messageTemplates(staff, true),
      newId: randomUUID(),
      fieldsAvailable: messageFieldsEnabled(),
    },
    { headers: { 'Cache-Control': 'private, no-store' } },
  );
}
export async function action({ request }: ActionFunctionArgs) {
  const staff = await requireStaff(request);
  sameOrigin(request);
  try {
    const form = await request.formData();
    const active = field(form, 'active', 5);
    if (!['true', 'false'].includes(active))
      throw new Response('Choose a valid active state.', { status: 400 });
    const mode = field(form, 'format', 16);
    if (mode && !['plain', 'fields'].includes(mode))
      throw new Response('Choose the template format.', { status: 400 });
    await saveMessageTemplate(staff, field(form, 'id', 36), {
      version: Number(field(form, 'version', 16)),
      title: field(form, 'title', 100),
      channel: field(form, 'channel', 20),
      body: field(form, 'body', 4000),
      ...(mode ? { usesFields: mode === 'fields' } : {}),
      active: active === 'true',
      reason: field(form, 'reason', 1000),
    });
    return {
      success: true,
      error: '',
      reload: false,
      savedId: field(form, 'id', 36),
      savedVersion: Number(field(form, 'version', 16)) + 1,
    };
  } catch (error) {
    if (error instanceof Response && [400, 409, 503].includes(error.status))
      return data(
        {
          success: false,
          savedId: '',
          savedVersion: 0,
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
  usesFields?: boolean;
  id: string;
  title: string;
  channel: string;
  body: string;
  active: boolean;
  version: number;
};

export const clientAction = reviewAction;
const channels: Record<string, string> = { email: 'Email', whatsapp: 'WhatsApp', sms: 'SMS' };
function Editor({
  item,
  done,
  stale,
  fieldsAvailable,
}: EditorContext<Template> & { fieldsAvailable: boolean }) {
  const [title, setTitle] = useState(item.title);
  const [body, setBody] = useState(item.body);
  const [channel, setChannel] = useState(item.channel);
  const [fields, setFields] = useState(!!item.usesFields);
  const [active, setActive] = useState(item.active);
  const [reason, setReason] = useState('');
  const [insertError, showError] = useState('');
  const input = useRef<HTMLTextAreaElement>(null);
  const changed =
    title !== item.title ||
    body !== item.body ||
    channel !== item.channel ||
    active !== item.active ||
    fields !== !!item.usesFields;
  const blocked = !!item.usesFields && !fieldsAvailable;
  const preview = fields ? messagePreview(body) : { text: body.trim(), issue: '' };
  const issue = blocked
    ? 'Personalisation is unavailable. This template is read-only.'
    : !title.trim() || !body.trim()
      ? 'Enter a title and a message.'
      : preview.issue ||
        (!changed
          ? 'Change a template detail to continue.'
          : !reason.trim()
            ? 'Give a reason for this change.'
            : undefined);
  function insert(token: string) {
    const el = input.current;
    if (!el) return;
    const start = el.selectionStart;
    const next = body.slice(0, start) + token + body.slice(el.selectionEnd);
    if (next.length > 4000) {
      showError('Shorten your message to insert this field.');
      return;
    }
    setBody(next);
    showError('');
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + token.length, start + token.length);
    });
  }
  return (
    <SettingsEditor
      done={done}
      dirty={changed || !!reason}
      stale={stale}
      issue={issue}
      version={item.version}
      confirmLabel="Save template"
      receipt="Message template saved."
      summary={
        <>
          <ReviewFacts
            rows={[
              ['Template', title.trim()],
              ['Channel', channels[channel]],
              ['Format', fields ? 'Enquiry fields' : 'Plain text'],
              ['Message', body.trim()],
              ...(fields ? [['Example preview', preview.text] as const] : []),
              ['Availability', active ? 'Active' : 'Inactive'],
              ['Reason', reason.trim()],
            ]}
          />
          <p>Saving this template does not send a message.</p>
        </>
      }
    >
      <input type="hidden" name="id" value={item.id} />
      <input type="hidden" name="version" value={item.version} />
      <fieldset className="settings-fields" disabled={blocked}>
        <label>
          Template title
          <input
            name="title"
            required
            maxLength={100}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </label>
        <div className="settings-pair">
          <label>
            Channel
            <select name="channel" value={channel} onChange={(e) => setChannel(e.target.value)}>
              {Object.entries(channels).map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          {fieldsAvailable && (
            <label>
              Message format
              <select
                name="format"
                value={fields ? 'fields' : 'plain'}
                onChange={(e) => {
                  setFields(e.target.value === 'fields');
                  showError('');
                }}
              >
                <option value="plain">Plain text</option>
                <option value="fields">Personalise with enquiry fields</option>
              </select>
            </label>
          )}
        </div>
        {fields && fieldsAvailable && (
          <div className="settings-insert" role="group" aria-label="Insert an enquiry field">
            <span>Insert</span>
            {enquiryFields.map((f) => (
              <button
                key={f.key}
                type="button"
                className="crm-button secondary"
                onClick={() => insert(fieldToken(f.key))}
              >
                {f.label}
              </button>
            ))}
          </div>
        )}
        {insertError && (
          <p role="alert" className="crm-alert">
            {insertError}
          </p>
        )}
        <label>
          Message
          <textarea
            name="body"
            rows={6}
            ref={input}
            required
            maxLength={4000}
            value={body}
            onChange={(e) => {
              setBody(e.target.value);
              showError('');
            }}
            aria-describedby="message-length"
          />
        </label>
        <small id="message-length">{body.length.toLocaleString('en-GB')} / 4,000 characters</small>
        {fields && (
          <div className="settings-example">
            <strong>Preview with example details</strong>
            <p>{preview.issue || preview.text}</p>
          </div>
        )}
        {!fields && /\{\{|\}\}/.test(body) && (
          <p className="settings-issue">Plain text keeps braces and field names exactly as written.</p>
        )}
        <Availability active={active} change={setActive} />
        <ChangeReason value={reason} change={setReason} />
      </fieldset>
    </SettingsEditor>
  );
}
export default function MessageTemplates() {
  const { templates, newId, fieldsAvailable } = useLoaderData<typeof loader>();
  return (
    <>
      <Back to="/admin/settings">Workspace setup</Back>
      <PageHeading
        eyebrow="COMMUNICATION"
        title="Message templates"
        description="Prepare reusable replies for email, WhatsApp and SMS. Saving a template never sends it."
      />
      <SettingsDirectory<Template>
        title="Message templates"
        rows={templates}
        singular="template"
        addLabel="New template"
        describe={(item) => ({
          name: item.title,
          detail:
            channels[item.channel] +
            ' · ' +
            (item.usesFields
              ? fieldsAvailable
                ? 'Personalised'
                : 'Read-only · personalisation unavailable'
              : 'Plain text'),
          keywords: item.body,
        })}
        create={() => ({ id: newId, title: '', channel: 'email', body: '', active: true, version: 0 })}
      >
        {(item, done, stale) => (
          <Editor item={item} done={done} stale={stale} fieldsAvailable={fieldsAvailable} />
        )}
      </SettingsDirectory>
    </>
  );
}
