import { useState, useRef } from 'react';
import { fieldToken, enquiryFields, messagePreview } from './message-fields';
import { randomUUID } from 'node:crypto';
import { Form, data, useActionData, useLoaderData, useNavigation } from 'react-router';
import type { ActionFunctionArgs, LoaderFunctionArgs } from 'react-router';
import { requireStaff, sameOrigin } from './auth.server';
import { field, UnconfirmedMutation } from './crm.server';
import { messageTemplates, saveMessageTemplate, messageFieldsEnabled } from './message-templates.server';
import { Back, PageHeading } from './ui';
export async function loader({ request }: LoaderFunctionArgs) {
  const staff = await requireStaff(request);
  return data(
    { templates: await messageTemplates(staff, true), newId: randomUUID(), fieldsAvailable: messageFieldsEnabled() },
    { headers: { 'Cache-Control': 'private, no-store' } },
  );
}
export async function action({ request }: ActionFunctionArgs) {
  const staff = await requireStaff(request);
  sameOrigin(request);
  try {
    const form = await request.formData();
    const active = field(form, 'active', 5);
    if (!['true', 'false'].includes(active)) throw new Response('Choose a valid active state.', { status: 400 });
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
          reload: error instanceof UnconfirmedMutation || error.status === 409,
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
function Editor({
  item,
  busy,
  fieldsAvailable,
  saved,
}: {
  item: Template;
  busy: boolean;
  fieldsAvailable: boolean;
  saved?: boolean;
}) {
  const [baseline, setBaseline] = useState(item);

  const [body, setBody] = useState(item.body);
  const [mode, setMode] = useState(item.usesFields ? 'fields' : 'plain');
  const [review, setReview] = useState(false);
  const [title, setTitle] = useState(item.title);
  const [channel, setChannel] = useState(item.channel);
  const [active, setActive] = useState(String(item.active));
  const [reason, setReason] = useState('');
  const input = useRef<HTMLTextAreaElement>(null);
  const changed = item.version !== baseline.version;
  const dirty =
    review ||
    !!reason ||
    title !== baseline.title ||
    channel !== baseline.channel ||
    active !== String(baseline.active) ||
    body !== baseline.body ||
    (mode === 'fields') !== !!baseline.usesFields;
  if (changed && (saved || !dirty)) {
    setBaseline(item);
    setTitle(item.title);
    setChannel(item.channel);
    setActive(String(item.active));
    setReason('');
    setMode(item.usesFields ? 'fields' : 'plain');
    setReview(false);
    setBody(item.body);
  }
  const blocked = changed || (!!baseline.usesFields && !fieldsAvailable);
  const fields = mode === 'fields';
  const preview = fields ? messagePreview(body) : { text: body.trim(), issue: '' };
  const incomplete = blocked || !body.trim() || !reason.trim() || !title.trim() || !!preview.issue;
  function insert(token: string) {
    const el = input.current;
    if (!el) return;
    const start = el.selectionStart;
    const next = body.slice(0, start) + token + body.slice(el.selectionEnd);
    if (next.length > 4000) return;
    setBody(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + token.length, start + token.length);
    });
  }
  return (
    <Form
      method="post"
      className="crm-form"
      onSubmit={(event) => {
        if (!review || busy || incomplete) {
          event.preventDefault();
          if (!busy && !incomplete) setReview(true);
        }
      }}
    >
      <input type="hidden" name="id" value={item.id} />
      <input type="hidden" name="version" value={baseline.version} />
      {changed && (
        <p role="alert" className="crm-alert">
          This template changed while you were editing. Your draft is still visible. Copy any changes you need before
          reloading.
        </p>
      )}
      {!changed && blocked && (
        <p role="alert" className="crm-alert">
          Personalisation is unavailable. This template is read-only.
        </p>
      )}
      <div className="crm-form" hidden={review} style={review ? { display: 'none' } : undefined}>
        <label>
          Title
          <input
            name="title"
            required
            maxLength={100}
            value={title}
            readOnly={blocked || busy}
            onChange={(e) => setTitle(e.target.value)}
          />
        </label>
        <label>
          Channel
          <select name="channel" value={channel} disabled={blocked} onChange={(e) => setChannel(e.target.value)}>
            <option value="email">Email</option>
            <option value="whatsapp">WhatsApp</option>
            <option value="sms">SMS</option>
          </select>
        </label>
        {fieldsAvailable && (
          <label>
            Message format
            <select name="format" value={mode} onChange={(e) => setMode(e.target.value)}>
              <option value="plain">Plain text · keep all words as typed</option>
              <option value="fields">Personalise with enquiry fields</option>
            </select>
          </label>
        )}
        {fields && !blocked && (
          <div className="crm-actions" aria-label="Insert enquiry fields">
            {enquiryFields.map((field) => (
              <button
                type="button"
                key={field.key}
                disabled={busy || body.length + fieldToken(field.key).length > 4000}
                onClick={() => insert(fieldToken(field.key))}
                className="crm-button secondary"
              >
                Insert {field.label.toLowerCase()}
              </button>
            ))}
          </div>
        )}
        <label>
          Message
          <textarea
            ref={input}
            name="body"
            required
            rows={5}
            maxLength={4000}
            readOnly={blocked || busy}
            value={body}
            onChange={(e) => setBody(e.target.value)}
          />
        </label>
        <label>
          Availability
          <select name="active" value={active} disabled={blocked} onChange={(e) => setActive(e.target.value)}>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
        </label>
        <label>
          Reason
          <input
            name="reason"
            required
            maxLength={1000}
            readOnly={blocked || busy}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </label>
      </div>
      {review && (
        <>
          <h3>Review {title.trim()}</h3>
          <p>
            {channel} · {active === 'true' ? 'Active' : 'Inactive'} ·{' '}
            {baseline.version ? 'Editing version ' + baseline.version : 'New template'}
          </p>
          <p>Reason · {reason}</p>
        </>
      )}
      <div>
        <strong>{fields ? 'Preview with example values' : 'Plain text preview'}</strong>
        {!fields && /\{\{|\}\}/.test(body) && <p>Braces remain literal in plain text.</p>}
        <p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
          {preview.text || 'Enter a message to preview it here.'}
        </p>
        {preview.issue && (
          <p role="alert" className="crm-alert">
            {preview.issue}
          </p>
        )}
      </div>
      {review && (
        <button type="button" className="crm-button secondary" disabled={busy} onClick={() => setReview(false)}>
          Edit draft
        </button>
      )}
      <button className="crm-button" type="submit" disabled={busy || incomplete}>
        {review ? 'Save template' : 'Review template'}
      </button>
    </Form>
  );
}
export default function MessageTemplates() {
  const { templates, newId, fieldsAvailable } = useLoaderData<typeof loader>(),
    result = useActionData<typeof action>(),
    navigation = useNavigation(),
    busy = navigation.state !== 'idle' || Boolean(result?.reload);
  const [draftId, setDraftId] = useState(newId);
  if (result?.savedId === draftId && newId !== draftId) setDraftId(newId);
  return (
    <>
      <Back to="/admin/settings">Workspace setup</Back>
      <PageHeading
        eyebrow="WORKSPACE SETUP"
        title="Communication templates"
        description="Maintain reusable messages for staff to review before contacting a customer."
      />
      {result?.error && (
        <p role="alert" className="crm-alert">
          {result.error}
        </p>
      )}
      {result?.success && <p role="status">Template saved.</p>}
      {result?.reload && <p>Reload and check the current template before retrying.</p>}
      <p>Templates do not send messages or establish consent. Never store customer details in a reusable template.</p>
      <section className="crm-panel crm-padded">
        <h2>New template</h2>
        <Editor
          key={draftId}
          fieldsAvailable={fieldsAvailable}
          item={{ id: draftId, title: '', channel: 'email', body: '', active: true, version: 0 }}
          busy={busy}
        />
      </section>
      {templates.map((item) => (
        <section className="crm-panel crm-padded" key={item.id}>
          <h2>{item.title}</h2>
          <Editor
            saved={result?.success && result.savedId === item.id && result.savedVersion === item.version}
            fieldsAvailable={fieldsAvailable}
            item={item}
            busy={busy}
          />
        </section>
      ))}
    </>
  );
}
