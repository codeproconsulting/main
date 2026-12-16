import { Form, data, useActionData, useLoaderData, useNavigation } from 'react-router';
import type { ActionFunctionArgs, LoaderFunctionArgs } from 'react-router';
import { requireStaff, sameOrigin } from './auth.server';
import { field } from './crm.server';
import { messageTemplatesForLead, prepareMessageHandoff } from './message-templates.server';
import { Back, PageHeading } from './ui';
export async function loader({ request, params }: LoaderFunctionArgs) {
  const staff = await requireStaff(request);
  return data(
    { id: params.id!, ...(await messageTemplatesForLead(staff, params.id!)) },
    { headers: { 'Cache-Control': 'private, no-store' } },
  );
}
export async function action({ request, params }: ActionFunctionArgs) {
  const staff = await requireStaff(request);
  sameOrigin(request);
  try {
    const form = await request.formData();
    const result = await prepareMessageHandoff(staff, params.id!, {
      templateId: field(form, 'templateId', 36),
      templateVersion: Number(field(form, 'templateVersion', 16)),
      leadVersion: Number(field(form, 'leadVersion', 16)),
      preferencesVersion: Number(field(form, 'preferencesVersion', 16)),
    });
    return data(
      {
        url: result.url,
        channel: result.channel,
        error: '',
        templateId: field(form, 'templateId', 36),
        version: Number(field(form, 'templateVersion', 16)),
        leadVersion: Number(field(form, 'leadVersion', 16)),
        preferencesVersion: Number(field(form, 'preferencesVersion', 16)),
      },
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch (error) {
    if (error instanceof Response && [400, 403, 409].includes(error.status))
      return data(
        {
          url: '',
          channel: '',
          error: await error.text(),
          templateId: '',
          version: 0,
          leadVersion: 0,
          preferencesVersion: 0,
        },
        { status: error.status, headers: { 'Cache-Control': 'private, no-store' } },
      );
    throw error;
  }
}
export default function LeadMessageTemplates() {
  const { id, templates, leadVersion, preferencesVersion } = useLoaderData<typeof loader>(),
    result = useActionData<typeof action>(),
    navigation = useNavigation();
  return (
    <>
      <Back to={`/admin/leads/${id}`}>Enquiry</Back>
      <PageHeading
        eyebrow="ENQUIRY WORKSPACE"
        title="Communication templates"
        description="Review a message before opening your communication app."
      />
      <p>
        Opening an app prepares a message; you decide whether to send it there. This does not record delivery or
        establish consent.
      </p>
      {result?.error && (
        <p role="alert" className="crm-alert">
          {result.error}
        </p>
      )}
      {templates.length ? (
        templates.map((item) => (
          <section className="crm-panel crm-padded" key={item.id}>
            <h2>{item.title}</h2>
            <p>{item.channel}</p>
            {item.issue ? (
              <p role="alert" className="crm-alert">
                {item.issue}
              </p>
            ) : (
              <>
                {item.usesFields && <p>Personalised from this enquiry. Check the details before opening an app.</p>}
                <label>
                  Message
                  <textarea readOnly value={item.body} rows={6} />
                </label>
                <Form method="post">
                  <input type="hidden" name="templateId" value={item.id} />
                  <input type="hidden" name="templateVersion" value={item.version} />
                  <input type="hidden" name="leadVersion" value={leadVersion} />
                  <input type="hidden" name="preferencesVersion" value={preferencesVersion} />
                  <button className="crm-button secondary" disabled={navigation.state !== 'idle'}>
                    Prepare {item.channel} message
                  </button>
                </Form>
                {result?.url &&
                  navigation.state === 'idle' &&
                  result.templateId === item.id &&
                  result.version === item.version &&
                  result.leadVersion === leadVersion &&
                  result.preferencesVersion === preferencesVersion && (
                    <p>
                      <a className="crm-button" href={result.url} rel="noreferrer">
                        Open {result.channel} app
                      </a>
                    </p>
                  )}
              </>
            )}
          </section>
        ))
      ) : (
        <p>No active templates are available.</p>
      )}
    </>
  );
}
