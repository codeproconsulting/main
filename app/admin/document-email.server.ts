import { documentEmailConfig, documentEmailService } from "../../scripts/document-email.mjs";
import { appwrite } from "~/lib/appwrite.server";
import { allow, serialized, staffAccessLock } from "./crm.server";
import { canUseCRM, isRestrictedManager, type Staff } from "./domain";
import { caseFor } from "./operations.server";

export function documentEmailEnabled(mobile = false) {
  return (
    Boolean(documentEmailConfig(process.env)) &&
    (!mobile ||
      (process.env.CRM_MOBILE_CASE_CHECKLISTS_ENABLED === "true" &&
        process.env.CRM_MOBILE_DOCUMENT_REQUEST_EMAIL_ENABLED === "true"))
  );
}

// Same lock order as preference, document and ownership changes and the worker.
// A queue entry is itself the durable audit. Retries target one immutable key and
// never require a second write to an activity feed to decide if mail was queued.
export async function documentEmail(staff: Staff, caseId: string, input: unknown, mobile = false) {
  const config = documentEmailConfig(process.env);
  const database = process.env.APPWRITE_DATABASE_ID;
  if (!config || !documentEmailEnabled(mobile) || !database)
    throw new Response("Document email is unavailable.", { status: 404 });
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(caseId)) throw new Response("Invalid application.", { status: 400 });
  allow(staff.active && !staff.revocationPending && canUseCRM(staff) && !isRestrictedManager(staff));
  const application = await caseFor(staff, caseId);
  const service = documentEmailService({
    api: (path, method, body) => appwrite(path, { method, body }),
    database,
    config,
  });
  return serialized(`lead:${application.leadId}`, () =>
    serialized(staffAccessLock, () =>
      service.request({ actorId: staff.$id, role: staff.role, caseId, leadId: application.leadId, input }),
    ),
  );
}
