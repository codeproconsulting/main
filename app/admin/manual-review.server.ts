import { createHash } from "node:crypto";
import {
  AppwriteError,
  getDocument,
  listDocuments,
  query,
} from "~/lib/appwrite.server";
import { emailKey, leadServices, phoneKey } from "~/lib/lead-contact";
import { allow, field } from "./crm.server";
import {
  canAccessLead,
  canManage,
  canUseCRM,
  isRestrictedManager,
  stageLabel,
  type Lead,
  type Staff,
} from "./domain";

const validId = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/;
const digest = (value: string) =>
  createHash("sha256").update(value).digest("hex");
export const entryOptions = (mobile = false) => ({
  reviewAvailable: true,
  intakeAvailable:
    process.env.CRM_EDUCATION_PROFILE_ENABLED === "true" &&
    (!mobile || process.env.CRM_MOBILE_EDUCATION_PROFILE_ENABLED === "true"),
});

export function readEntry(staff: Staff, form: FormData) {
  allow(
    staff.active &&
      !staff.revocationPending &&
      canUseCRM(staff) &&
      !isRestrictedManager(staff),
  );
  const token = field(form, "submissionId", 36).toLowerCase();
  const expectedAssignment = field(form, "expectedAssignment", 12);
  if (
    expectedAssignment &&
    !["self", "unassigned"].includes(expectedAssignment)
  )
    throw new Response("Invalid assignment expectation.", { status: 400 });
  if (
    !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(
      token,
    )
  )
    throw new Response("Refresh the lead form before submitting.", {
      status: 400,
    });
  const name = field(form, "name", 200),
    email = emailKey(field(form, "email", 254)),
    phone = field(form, "phone", 80);
  const normalizedPhone = phoneKey(phone),
    service = field(form, "service", 100),
    country = field(form, "country", 150),
    notes = field(form, "notes", 4000);
  const intake = field(form, "intake", 200);
  if (intake && !entryOptions().intakeAvailable)
    throw new Response(
      "Education profiles are unavailable. Keep your draft and check with an administrator.",
      { status: 409 },
    );
  if (
    !name ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    !normalizedPhone ||
    !leadServices.includes(service)
  )
    throw new Response(
      "Enter a name, valid email and phone number, and choose a service.",
      { status: 400 },
    );
  if (
    intake &&
    (!["Study Abroad", "Education"].includes(service) ||
      /[\u0000-\u001f\u007f]/.test(intake))
  )
    throw new Response(
      "Choose Education or Study Abroad and enter the intake on one line.",
      { status: 400 },
    );
  const details = JSON.stringify({
    ...(notes ? { notes } : {}),
    ...(intake ? { targetIntake: intake } : {}),
  });
  return {
    id: digest("manual-lead:" + staff.$id + ":" + token).slice(0, 36),
    expectedAssignment,
    name,
    email,
    phone,
    normalizedPhone,
    service,
    country,
    notes,
    intake,
    details,
  };
}
type Entry = ReturnType<typeof readEntry>;

export async function entryActor(staff: Staff, entry: Entry) {
  const actor = await getDocument<Staff>("staff", staff.$id).catch((error) => {
    if (error instanceof AppwriteError && error.status === 404)
      throw new Response("Access changed.", { status: 403 });
    throw error;
  });
  allow(
    actor.$id === staff.$id &&
      actor.active &&
      !actor.revocationPending &&
      canUseCRM(actor) &&
      !isRestrictedManager(actor),
  );
  if (
    actor.role !== staff.role ||
    (entry.expectedAssignment &&
      (canManage(actor) ? "unassigned" : "self") !== entry.expectedAssignment)
  )
    throw new Response(
      "Your assignment role changed. Review this enquiry online.",
      { status: 409 },
    );
  return actor;
}
export async function optionalLead(id: string) {
  try {
    return await getDocument<Lead>("leads", id);
  } catch (error) {
    if (error instanceof AppwriteError && error.status === 404) return null;
    throw error;
  }
}
export function sameEntry(actor: Staff, existing: Lead, entry: Entry) {
  allow(canAccessLead(actor, existing));
  if (
    existing.$id !== entry.id ||
    existing.name !== entry.name ||
    existing.email !== entry.email ||
    existing.phone !== entry.phone ||
    existing.service !== entry.service ||
    existing.country !== entry.country ||
    existing.details !== entry.details
  )
    throw new Response(
      "This form was already used with different details. Review the existing enquiry before proceeding.",
      { status: 409 },
    );
}
const sampleSize = 6;
type Candidate = Pick<
  Lead,
  | "$id"
  | "$createdAt"
  | "owner"
  | "name"
  | "service"
  | "country"
  | "stage"
  | "emailKey"
  | "phoneKey"
  | "version"
>;

// Only return record labels and which field matched. Avoid returning others' contact details.
// Two indexed exact lookups support existing databases without an OR index.
export async function currentReview(
  actor: Staff,
  entry: Entry,
  existing: Lead | null,
) {
  if (existing) sameEntry(actor, existing, entry);
  const seen = new Map<string, Candidate>();
  const totals: number[] = [];
  if (!existing) {
    const byKey = async (key: "emailKey" | "phoneKey", value: string) => {
      const result = await listDocuments<Candidate>("leads", [
        query("select", undefined, [
          "$id",
          "$createdAt",
          "owner",
          "name",
          "country",
          "service",
          "stage",
          "emailKey",
          "phoneKey",
          "version",
        ]),
        query("equal", key, [value]),
        ...(!canManage(actor) ? [query("equal", "owner", [actor.$id])] : []),
        query("orderDesc", "$createdAt"),
        query("orderAsc", "$id"),
        query("limit", undefined, [sampleSize + 1]),
      ]);
      if (
        !Number.isSafeInteger(result.total) ||
        result.total < 0 ||
        result.documents.length !== Math.min(sampleSize + 1, result.total) ||
        result.documents.some(
          (row) =>
            !validId.test(row.$id) ||
            !canAccessLead(actor, row) ||
            row[key] !== value,
        )
      )
        throw new Response(
          "Matching enquiries could not be checked. Try again.",
          { status: 503 },
        );
      return result;
    };
    const pages = await Promise.all([
      byKey("emailKey", entry.email),
      byKey("phoneKey", entry.normalizedPhone),
    ]);
    for (const page of pages) {
      totals.push(page.total);
      for (const row of page.documents) {
        const prev = seen.get(row.$id);
        if (
          prev &&
          (prev.version !== row.version ||
            prev.owner !== row.owner ||
            prev.emailKey !== row.emailKey ||
            prev.phoneKey !== row.phoneKey)
        )
          throw new Response("Enquiries changed during review. Check again.", {
            status: 409,
          });
        seen.set(row.$id, row);
      }
    }
  }
  const rows = [...seen.values()].sort(
    (a, b) =>
      (b.$createdAt || "").localeCompare(a.$createdAt || "") ||
      a.$id.localeCompare(b.$id),
  );
  const matches = rows.slice(0, sampleSize).map((row) => ({
    id: row.$id,
    name: row.name || "Unnamed enquiry",
    service: row.service || "",
    country: row.country || "",
    stage: stageLabel(row.stage || "Unspecified"),
    match:
      row.emailKey === entry.email
        ? row.phoneKey === entry.normalizedPhone
          ? "both"
          : "email"
        : "phone",
  }));
  const revision = digest(
    JSON.stringify([
      entry,
      actor.$id,
      actor.role,
      existing?.$id,
      totals,
      rows.map((row) => [
        row.$id,
        row.version,
        row.owner,
        row.emailKey,
        row.phoneKey,
        row.name,
        row.country,
        row.service,
        row.stage,
      ]),
    ]),
  );
  return {
    revision,
    matches,
    more: rows.length > sampleSize,
    submitted: Boolean(existing),
    assignment: canManage(actor) ? "unassigned" : "self",
  };
}
export type ManualReview = Awaited<ReturnType<typeof currentReview>>;

export async function reviewManualLead(staff: Staff, form: FormData) {
  const entry = readEntry(staff, form);
  const actor = await entryActor(staff, entry);
  const result = await currentReview(
    actor,
    entry,
    await optionalLead(entry.id),
  );
  await entryActor(staff, entry);
  return result;
}

export type EntryApproval = { revision: string; separate: boolean };
export async function requireCurrentReview(
  actor: Staff,
  entry: Entry,
  approval: EntryApproval,
) {
  const review = await currentReview(actor, entry, null);
  if (
    review.revision !== approval.revision ||
    (review.matches.length > 0 && !approval.separate)
  )
    throw new Response(
      "The details or matches changed. Review the enquiry again before creating it.",
      { status: 422 },
    );
  await entryActor(actor, entry);
  return review.matches.length > 0;
}
