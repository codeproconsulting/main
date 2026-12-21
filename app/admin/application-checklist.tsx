import { officeDateTimeValue } from './office-date';
import { DocumentEmailPanel } from "./document-email-panel";
import { Form, data, useActionData, useLoaderData, useNavigation } from "react-router";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { requireStaff, sameOrigin } from "./auth.server";
import { field, UnconfirmedMutation } from "./crm.server";
import { applicationChecklist, applyApplicationChecklist, createDocumentFollowUp } from "./case-checklists.server";
import { Back, PageHeading } from "./ui";
export async function loader({ request, params }: LoaderFunctionArgs) {
  const staff = await requireStaff(request);
  return data(
    { id: params.id!, ...(await applicationChecklist(staff, params.id!)) },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
export async function action({ request, params }: ActionFunctionArgs) {
  const staff = await requireStaff(request);
  sameOrigin(request);
  try {
    const form = await request.formData();
    if (field(form, "intent", 30) === "document-follow-up") {
      await createDocumentFollowUp(staff, params.id!, {
        caseVersion: Number(field(form, "caseVersion", 16)),
        version: Number(field(form, "version", 16)),
        category: field(form, "category", 40),
        dueAt: officeDateTimeValue(field(form, "dueAt", 40)),
        submissionId: field(form, "submissionId", 36),
      });
    } else {
      const [templateId, templateVersion, extra] = field(form, "template", 54).split(":");
      if (extra) throw new Response("Invalid checklist selection.", { status: 400 });
      await applyApplicationChecklist(staff, params.id!, {
        caseVersion: Number(field(form, "caseVersion", 16)),
        version: Number(field(form, "version", 16)),
        templateId,
        templateVersion: Number(templateVersion),
        reason: field(form, "reason", 1000),
      });
    }
    return {
      success: true,
      message: form.get("intent") === "document-follow-up" ? "Internal follow-up created." : "Checklist applied.",
      error: "",
      reload: false,
    };
  } catch (error) {
    if (error instanceof Response && [400, 409, 503].includes(error.status))
      return data(
        {
          success: false,
          message: "",
          error: await error.text(),
          reload: error instanceof UnconfirmedMutation || error.status === 409,
        },
        { status: error.status },
      );
    throw error;
  }
}
export default function ApplicationChecklist() {
  const {
      id,
      caseVersion,
      version,
      applied,
      checklist,
      templates,
      documentFollowUpsAvailable,
      documentEmailAvailable,
      submissionId,
    } = useLoaderData<typeof loader>(),
    result = useActionData<typeof action>(),
    navigation = useNavigation(),
    busy = navigation.state !== "idle" || Boolean(result?.reload);
  return (
    <>
      <Back to={`/admin/applications/${id}`}>Application</Back>
      <PageHeading
        eyebrow="APPLICATION"
        title="Document checklist"
        description="Requirements are matched against documents shared with this enquiry."
      />
      {result?.error && (
        <p role="alert" className="crm-alert">
          {result.error}
        </p>
      )}
      {result?.success && <p role="status">{result.message}</p>}
      {result?.reload && <p>Reload and check the current checklist before retrying.</p>}
      <section className="crm-panel crm-padded">
        <h2>{applied?.name || "General checklist"}</h2>
        <p>
          {applied
            ? "This application keeps a snapshot of the selected template."
            : "No template applied; all standard categories are shown."}{" "}
          Unscanned or expired documents are never shown as ready.
        </p>
        <ul>
          {checklist.map((row) => (
            <li key={row.category}>
              {row.category} · {row.status}
            </li>
          ))}
        </ul>
      </section>
      {documentEmailAvailable && (
        <DocumentEmailPanel
          key={JSON.stringify([id, caseVersion, version])}
          id={id}
          caseVersion={caseVersion}
          version={version}
          checklist={checklist}
          disabled={busy}
        />
      )}
      {documentFollowUpsAvailable && checklist.some((row) => row.status !== "Ready") && (
        <section className="crm-panel crm-padded">
          <h2>Schedule an internal document follow-up</h2>
          <p>This creates a staff task. It does not request a document or contact the customer.</p>
          <Form method="post" className="crm-form">
            <input type="hidden" name="intent" value="document-follow-up" />
            <input type="hidden" name="submissionId" value={submissionId} />
            <input type="hidden" name="caseVersion" value={caseVersion} />
            <input type="hidden" name="version" value={version} />
            <label>
              Incomplete document
              <select name="category" defaultValue="" required>
                <option value="" disabled>
                  Choose a category
                </option>
                {checklist
                  .filter((row) => row.status !== "Ready")
                  .map((row) => (
                    <option key={row.category} value={row.category}>
                      {row.category} · {row.status}
                    </option>
                  ))}
              </select>
            </label>
            <label>
              Due date and time (PKT)
              <input name="dueAt" type="datetime-local" step="any" required />
            </label>
            <button className="crm-button" disabled={busy}>
              Create internal follow-up
            </button>
          </Form>
        </section>
      )}
      <section className="crm-panel crm-padded">
        <h2>Apply a checklist</h2>
        {templates.length ? (
          <Form method="post" className="crm-form">
            <input type="hidden" name="caseVersion" value={caseVersion} />
            <input type="hidden" name="version" value={version} />
            <label>
              Matching checklist
              <select name="template" required defaultValue="">
                <option value="" disabled>
                  Choose a checklist
                </option>
                {templates.map((item) => (
                  <option key={item.id} value={`${item.id}:${item.version}`}>
                    {item.name} · {item.country}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Reason
              <input name="reason" required maxLength={1000} />
            </label>
            <button className="crm-button" disabled={busy}>
              Apply checklist
            </button>
          </Form>
        ) : (
          <p>No active checklist matches this service and destination.</p>
        )}
      </section>
    </>
  );
}
