import { boundedBody } from "~/lib/request-body.server";
import { createManualLead } from "./manual-leads.server";
import { entryOptions, reviewManualLead } from "./manual-review.server";
import { allow } from "./crm.server";
import { canUseCRM, isRestrictedManager, type Staff } from "./domain";

export const privateEntryHeaders = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow",
};

export async function manualEntryRequest(
  staff: Staff,
  request: Request,
  mobile = false,
) {
  allow(
    staff.active &&
      !staff.revocationPending &&
      canUseCRM(staff) &&
      !isRestrictedManager(staff),
  );
  if (request.method !== "POST")
    throw new Response("Use POST.", { status: 405 });
  if (
    request.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase() !==
    "application/json"
  )
    throw new Response("Expected a JSON request.", { status: 415 });
  const raw = await (await boundedBody(request, 32768, "Enquiry")).text();
  const invalid = () =>
    new Response("Check the enquiry and try again.", { status: 400 });
  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    throw invalid();
  }
  const fields = [
    "submissionId",
    "expectedAssignment",
    "name",
    "email",
    "phone",
    "service",
    "country",
    "notes",
  ];
  if (
    !body ||
    !fields.every((key) => typeof body[key] === "string") ||
    !["self", "unassigned"].includes(body.expectedAssignment) ||
    !["review", "create"].includes(body.operation) ||
    (body.intake !== undefined && typeof body.intake !== "string") ||
    (body.offline !== undefined && typeof body.offline !== "boolean")
  )
    throw invalid();
  if (
    body.offline &&
    (!mobile ||
      process.env.CRM_OFFLINE_MANUAL_LEAD_ENABLED !== "true" ||
      process.env.CRM_OFFLINE_MANUAL_LEAD_QUEUE_ENABLED !== "true")
  )
    throw new Response("Pending enquiries are unavailable.", { status: 404 });
  if (body.intake && !entryOptions(mobile).intakeAvailable)
    throw new Response(
      "This CRM cannot store the intake right now. Keep your draft and check with an administrator.",
      { status: 409 },
    );
  const form = new FormData();
  for (const key of fields) form.set(key, body[key]);
  if (body.intake) form.set("intake", body.intake);
  if (body.operation === "review")
    return { review: await reviewManualLead(staff, form) };
  if (
    typeof body.revision !== "string" ||
    !/^[a-f0-9]{64}$/.test(body.revision) ||
    typeof body.separate !== "boolean"
  )
    throw invalid();
  const lead = await createManualLead(staff, form, {
    revision: body.revision,
    separate: body.separate,
  });
  return { id: lead.$id, confirmed: true as const };
}
