import { isRestrictedManager } from "./domain";
import { Form, Link, data, useActionData, useLoaderData } from "react-router";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { requireStaff, sameOrigin } from "./auth.server";
import { field, leadFor } from "./crm.server";
import { documentCategories, documentChecklist, documentLimit, documentState, documentStatuses, expiryDay } from "./document-domain";
import { documentsFor, reviewClientDocument, uploadClientDocument } from "./documents.server";
import { boundedUploadForm } from "./storage.server";
import { ActionError, Back, Badge, Empty, PageHeading, Submit } from "./ui";

export async function loader({ request, params }: LoaderFunctionArgs) {
  const staff = await requireStaff(request, true);
  const { lead, documents } = await documentsFor(staff, params.id!);
  const teamScoped = isRestrictedManager(staff);
  return data({
    teamScoped,
    documentRequestsAvailable:!teamScoped&&process.env.CRM_DOCUMENT_REQUEST_HISTORY_ENABLED==="true",
    canUpload: !teamScoped || process.env.ENABLE_TEAM_DOCUMENT_UPLOADS === "true",
    lead: { $id: lead.$id, name: lead.name },
    documents: documents.map(({ $id, name, category, status, expiresAt, scannedAt, reviewVersion, reviewNotes }) =>
      ({ $id, category, status, expiresAt, scannedAt, name: teamScoped ? category : name,
        reviewVersion, ...(!teamScoped ? { reviewNotes } : {}) })),
  }, { headers: { "Cache-Control": "private, no-store" } });
}

export async function action({ request, params }: ActionFunctionArgs) {
  const staff = await requireStaff(request, true);
  const teamScoped = isRestrictedManager(staff);
  const canUpload = !teamScoped || process.env.ENABLE_TEAM_DOCUMENT_UPLOADS === "true";
  sameOrigin(request);
  const lead = await leadFor(staff, params.id!);
  try {
    const form = await boundedUploadForm(request, canUpload ? documentLimit + 256 * 1024 : 16 * 1024, "Document");
    const intent = field(form, "intent", 20);
    if (!canUpload && intent !== "review") throw new Response("Access denied", { status: 403 });
    if (intent === "review") {
      await reviewClientDocument(staff, lead.$id, field(form, "id", 36), field(form, "status", 30),
        field(form, "expiresAt", 10), teamScoped ? "" : field(form, "reviewNotes", 2000), field(form, "reviewVersion", 20));
    } else if (intent === "upload") {
      const file = form.get("file");
      if (!(file instanceof File)) throw new Response("Select a file.", { status: 400 });
      await uploadClientDocument(staff, lead.$id, file, field(form, "category", 100), field(form, "expiresAt", 10));
    } else {
      throw new Response("Unknown document action.", { status: 400 });
    }
    return { error: "", success: true };
  } catch (error) {
    if (error instanceof Response) {
      if ([400, 409, 413, 422, 503].includes(error.status)) {
        return data({ error: await error.text(), success: false }, { status: error.status });
      }
      throw error;
    }
    return data({ error: "Could not confirm this document change. Refresh and check the record before retrying.", success: false }, { status: 503 });
  }
}

export default function Documents() {
  const { lead, documents, teamScoped, canUpload, documentRequestsAvailable } = useLoaderData<typeof loader>();
  const result = useActionData<typeof action>();
  return <>
    <Back to={`/admin/leads/${lead.$id}`}>Back to {lead.name}</Back>
    <PageHeading eyebrow="PRIVATE CLIENT DOCUMENTS" title={teamScoped ? "Document checklist" : "Documents & review"}
      description={teamScoped ? "Document categories, scan status and expiry for this enquiry." : "Files are scanned before saving. Every download requires access to this lead."} />
    {documentRequestsAvailable&&<p><Link to={`/admin/leads/${lead.$id}/document-requests`}>Record or review document requests</Link></p>}
    <ActionError error={result?.error} />
    {result?.success && <p className="crm-success" role="status">Document record saved.</p>}
    {canUpload && <section className="crm-panel crm-padded">
      <Form method="post" encType="multipart/form-data" className="crm-form">
        <input name="intent" value="upload" type="hidden" />
        <label>Document category<select name="category">{documentCategories.map(category => <option key={category}>{category}</option>)}</select></label>
        <label>File (PDF, JPEG, PNG, WebP; maximum 20 MB)<input name="file" type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" required /></label>
        <label>Expiry date (optional, Pakistan time)<input name="expiresAt" type="date" /></label>
        <Submit>Upload private document</Submit>
      </Form>
    </section>}
    <section className="crm-panel crm-padded" aria-labelledby="document-checklist">
      <h2 id="document-checklist">Document checklist</h2>
      <p>Use the categories relevant to this client. A category is ready when it has an accepted document that has been scanned and has not expired.</p>
      <ul>
        {documentChecklist(documents).map(({category,status}) =>
          <li key={category}>{category} · <Badge>{status}</Badge></li>)}
      </ul>
    </section>
    <section className="crm-panel">
      {!documents.length && <Empty title="No documents uploaded">{teamScoped ? "No document records are available for this enquiry." : "Choose a relevant category and upload the first file."}</Empty>}
      {documents.map(doc => <article className="crm-followup" key={doc.$id}>
        <div>
          <h2>{doc.name}</h2>
          <p>{doc.category} · <Badge>{documentState(doc)}</Badge></p>
          {doc.expiresAt && <p>Expires {expiryDay(doc.expiresAt)} (Pakistan time)</p>}
          {Number.isFinite(Date.parse(doc.scannedAt||""))
            ? <a href={`/admin/documents/${doc.$id}/download`}>Download private file →</a>
            : !teamScoped && <p>Upload a scanned replacement to make this document available.</p>}
        </div>
        {Number.isFinite(Date.parse(doc.scannedAt||"")) && <Form method="post" className="crm-form" key={`${doc.$id}:${doc.reviewVersion ?? 0}`}>
          <input name="intent" value="review" type="hidden" />
          <input name="id" value={doc.$id} type="hidden" />
          <input name="reviewVersion" value={doc.reviewVersion ?? 0} type="hidden" />
          <label>Review outcome<select name="status" defaultValue={doc.status}>
            {documentStatuses.map(status => <option key={status}>{status}</option>)}
          </select></label>
          <label>Expiry date (optional, Pakistan time)<input name="expiresAt" type="date" defaultValue={expiryDay(doc.expiresAt)} /></label>
          {!teamScoped && <label>Review notes<textarea name="reviewNotes" defaultValue={doc.reviewNotes ?? ""} maxLength={2000} rows={2} /></label>}
          <Submit>Save review</Submit>
        </Form>}
      </article>)}
    </section>
  </>;
}
