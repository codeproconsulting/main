import { messagePreview } from './message-fields';
export const messageFieldsEnabled = () => process.env.CRM_MESSAGE_FIELDS_ENABLED === 'true';
import {
  AppwriteError,
  createDocument,
  getDocument,
  listDocuments,
  query,
  updateDocument,
} from '~/lib/appwrite.server';
import { canManage, canUseCRM, type Staff } from './domain';
import {
  allow,
  audit,
  definitiveWriteRejection,
  serialized,
  staffAccessLock,
  UnconfirmedMutation,
} from './crm.server';

type Template = {
  $id: string;
  templateFormat?: string;
  title: string;
  channel: string;
  body: string;
  active: boolean;
  version: number;
};
const idPattern = /^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/;
function enabled() {
  if (process.env.CRM_MESSAGE_TEMPLATES_ENABLED !== 'true')
    throw new Response('Communication templates are unavailable.', { status: 404 });
}
async function actor(staff: Staff) {
  const current = await getDocument<Staff>('staff', staff.$id);
  allow(current.active && !current.revocationPending && current.$id === staff.$id && canUseCRM(current));
  return current;
}
function validate(input: { title: string; channel: string; body: string; active: boolean }) {
  if (
    !input ||
    typeof input.title !== 'string' ||
    !input.title.trim() ||
    input.title.length > 100 ||
    /[\u0000-\u001f\u007f]/.test(input.title) ||
    typeof input.body !== 'string' ||
    !input.body.trim() ||
    input.body.length > 4000 ||
    /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(input.body) ||
    !['email', 'whatsapp', 'sms'].includes(input.channel) ||
    typeof input.active !== 'boolean'
  )
    throw new Response('Enter a valid template title, channel and message.', { status: 400 });
  return { title: input.title.trim(), channel: input.channel, body: input.body.trim(), active: input.active };
}
export async function messageTemplates(staff: Staff, includeInactive = false) {
  enabled();
  const current = await actor(staff);
  if (includeInactive) allow(canManage(current));
  const result = await listDocuments<Template>('message_templates', [
    ...(includeInactive ? [] : [query('equal', 'active', [true])]),
    query('orderAsc', '$id'),
    query('limit', undefined, [101]),
  ]);
  if (result.documents.length > 100)
    throw new Response('Template directory needs administrator review.', { status: 409 });
  for (const row of result.documents) {
    try {
      validate(row);
      if (
        (row.templateFormat && row.templateFormat !== 'fields-v1') ||
        !idPattern.test(row.$id) ||
        !Number.isSafeInteger(row.version) ||
        row.version < 1
      )
        throw Error();
    } catch {
      throw new Response('A communication template needs administrator review.', { status: 409 });
    }
  }
  const fresh = await actor(staff);
  if (includeInactive) allow(canManage(fresh));
  return result.documents.map(({ $id, title, channel, body, active, version, templateFormat }) => ({
    id: $id,
    title,
    channel,
    body,
    active,
    version,
    ...(templateFormat === 'fields-v1' ? { usesFields: true } : {}),
  }));
}
export async function saveMessageTemplate(
  staff: Staff,
  id: string,
  input: {
    title: string;
    channel: string;
    body: string;
    active: boolean;
    version: number;
    reason: string;
    usesFields?: boolean;
  },
) {
  enabled();
  if (
    !idPattern.test(id) ||
    !input ||
    !Number.isSafeInteger(input.version) ||
    input.version < 0 ||
    input.version >= Number.MAX_SAFE_INTEGER ||
    typeof input.reason !== 'string' ||
    !input.reason.trim() ||
    input.reason.length > 1000
  )
    throw new Response('Enter a valid template version and reason.', { status: 400 });
  const value = validate(input);
  return serialized('message-templates:write', () =>
    serialized(staffAccessLock, async () => {
      const current = await actor(staff);
      allow(canManage(current));
      let previous: Template | undefined;
      try {
        previous = await getDocument<Template>('message_templates', id);
      } catch (error) {
        if (!(error instanceof AppwriteError && error.status === 404)) throw error;
      }
      if ((previous?.version || 0) !== input.version)
        throw new Response('Template changed. Reload.', { status: 409 });
      if (previous?.templateFormat && previous.templateFormat !== 'fields-v1')
        throw new Response('Unknown template format. Ask an administrator to review it.', { status: 409 });
      if (previous?.templateFormat === 'fields-v1' && input.usesFields === undefined)
        throw new Response('Update the editor to review this personalised template.', { status: 409 });
      if (input.usesFields !== undefined && (typeof input.usesFields !== 'boolean' || !messageFieldsEnabled()))
        throw new Response('Enquiry fields are unavailable.', { status: 400 });
      if (input.usesFields) {
        const { issue } = messagePreview(value.body);
        if (issue) throw new Response(issue, { status: 400 });
      }
      if (!previous) {
        const page = await listDocuments<Template>('message_templates', [query('limit', undefined, [100])]);
        if (page.total >= 100) throw new Response('Template directory is full.', { status: 409 });
      }
      const record = {
        ...value,
        version: input.version + 1,
        ...(input.usesFields
          ? { templateFormat: 'fields-v1' }
          : previous?.templateFormat
            ? { templateFormat: '' }
            : {}),
      };
      let event;
      try {
        event = await audit(current, id, 'template', 'Communication template change requested', {
          version: input.version,
          reason: input.reason.trim(),
        });
      } catch (error) {
        if (definitiveWriteRejection(error)) throw error;
        throw new UnconfirmedMutation('Template audit could not be confirmed. Ask an administrator to reconcile it.');
      }
      try {
        if (previous) await updateDocument('message_templates', id, record);
        else await createDocument('message_templates', record, id);
        await updateDocument('activities', event.$id, { event: 'Communication template changed' });
      } catch {
        throw new UnconfirmedMutation(
          'Template change could not be confirmed. Ask an administrator to reconcile it.',
        );
      }
      return { id, ...value, version: record.version, ...(input.usesFields ? { usesFields: true } : {}) };
    }),
  );
}

// A template is available for an enquiry only while current scope and restrictions can be verified.
export async function messageTemplatesForLead(staff: Staff, id: string) {
  enabled();
  if (!idPattern.test(id)) throw new Response('Invalid enquiry.', { status: 400 });
  const { communicationFor } = await import('./communication-preferences.server');
  const { leadFor } = await import('./crm.server');
  const current = await actor(staff),
    lead = await leadFor(current, id);
  if (lead.duplicateOf) throw new Response('Archived enquiries cannot be contacted.', { status: 409 });
  const preferences = await communicationFor(current, id);
  if (preferences.value.doNotContact || preferences.value.permission === 'withdrawn')
    throw new Response('Contact is restricted for this enquiry.', { status: 403 });
  const templates = await messageTemplates(current);
  const fresh = await actor(staff),
    latest = await leadFor(fresh, id),
    rechecked = await communicationFor(fresh, id);
  if (
    latest.version !== lead.version ||
    latest.duplicateOf ||
    rechecked.version !== preferences.version ||
    rechecked.value.doNotContact ||
    rechecked.value.permission === 'withdrawn'
  )
    throw new Response('Contact access or preferences changed. Reload.', { status: 409 });
  const resolved = templates.map((template) => {
    if (!template.usesFields) return { ...template, issue: '' };
    if (!messageFieldsEnabled()) return { ...template, body: '', issue: 'Enquiry fields are temporarily disabled.' };
    const preview = messagePreview(template.body, latest);
    return { ...template, body: preview.issue ? '' : preview.text, issue: preview.issue };
  });
  return { leadVersion: latest.version, preferencesVersion: rechecked.version, templates: resolved };
}

export async function prepareMessageHandoff(
  staff: Staff,
  id: string,
  input: { templateId: string; templateVersion: number; leadVersion: number; preferencesVersion: number },
) {
  if (
    !input ||
    !idPattern.test(input.templateId) ||
    ![input.templateVersion, input.leadVersion, input.preferencesVersion].every(Number.isSafeInteger) ||
    input.templateVersion < 1 ||
    input.leadVersion < 1 ||
    input.preferencesVersion < 0
  )
    throw new Response('Invalid template selection.', { status: 400 });
  return serialized(`lead:${id}`, () =>
    serialized('message-templates:write', () =>
      serialized(staffAccessLock, async () => {
        const { communicationFor } = await import('./communication-preferences.server');
        const { leadFor } = await import('./crm.server');
        const { phoneKey } = await import('~/lib/lead-contact');
        const available = await messageTemplatesForLead(staff, id);
        if (available.leadVersion !== input.leadVersion || available.preferencesVersion !== input.preferencesVersion)
          throw new Response('Enquiry or preferences changed. Reload.', { status: 409 });
        const template = available.templates.find(
          (item) => item.id === input.templateId && item.version === input.templateVersion,
        );
        if (!template) throw new Response('Template changed. Reload.', { status: 409 });
        const current = await actor(staff),
          lead = await leadFor(current, id),
          preferences = await communicationFor(current, id);
        if (
          lead.version !== input.leadVersion ||
          lead.duplicateOf ||
          preferences.version !== input.preferencesVersion ||
          preferences.value.doNotContact ||
          preferences.value.permission === 'withdrawn'
        )
          throw new Response('Contact access or preferences changed. Reload.', { status: 409 });
        if (template.issue) throw new Response(template.issue, { status: 409 });
        let url: string;
        if (template.channel === 'email') {
          const email = lead.email.trim();
          if (!/^[A-Za-z0-9.!#$%&'*+\/=?^_`{|}~-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(email))
            throw new Response('A valid customer email is required.', { status: 400 });
          url = `mailto:${encodeURIComponent(email)}?body=${encodeURIComponent(template.body)}`;
        } else {
          const number = ((template.channel === 'whatsapp' && preferences.value.whatsapp) || lead.phone).trim();
          const digits = phoneKey(number);
          if (!digits || !/^\+|^00/.test(number))
            throw new Response('An international phone number with country code is required.', { status: 400 });
          url =
            template.channel === 'whatsapp'
              ? `https://wa.me/${digits}?text=${encodeURIComponent(template.body)}`
              : `sms:+${digits}?body=${encodeURIComponent(template.body)}`;
        }
        return { url, channel: template.channel };
      }),
    ),
  );
}
