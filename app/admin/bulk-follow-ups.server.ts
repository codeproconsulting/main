import { createHash } from "node:crypto";
import { getDocument } from "~/lib/appwrite.server";
import { selectionGuard, readLeadPage, type LeadPageQuery } from "./lead-page.server";
import { parseTaskReminderOffsets } from "./reminder-policy";
import { officeDateTimeValue } from "./office-date";
import { canManage, type Staff } from "./domain";
import { allow, createTask, dateField } from "./crm.server";
type Entry = { id: string; leadVersion: number };
const idPattern = /^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/,
  uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function enabled() {
  if (process.env.CRM_BULK_FOLLOW_UPS_ENABLED !== "true")
    throw new Response("Bulk follow-ups are unavailable.", { status: 404 });
}
function submission(batch: string, id: string) {
  const bytes = createHash("sha256")
    .update(`bulk-follow-up:${batch.toLowerCase()}:${id}`)
    .digest()
    .subarray(0, 16);
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  const hex = bytes.toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
export function selectionEntries(form: FormData) {
  return form.getAll("scheduled").map((value) => {
    const match =
      typeof value === "string" && /^([A-Za-z0-9][A-Za-z0-9._-]{0,35}):([1-9][0-9]{0,14})$/.exec(value);
    if (!match) throw new Response("Check the selected enquiries.", { status: 400 });
    return { id: match[1], leadVersion: Number(match[2]) };
  });
}

export function scheduleDue(value: string) {
  // Validate the calendar day before Date.parse can normalise it into a different month.
  const wall = value.replace(/(Z|[+-]\d\d:\d\d)$/, "");
  if (!wall || wall === value) throw new Response("Enter a due date with timezone.", { status: 400 });
  officeDateTimeValue(wall);
  return dateField(value);
}

export async function bulkCreateFollowUps(
  staff: Staff,
  input: { batchId: string; entries: Entry[]; title: string; dueAt: string; reminderOffsets?: string },
  refresh?: () => Promise<Staff>,
  view?: LeadPageQuery,
) {
  enabled();
  allow(staff.active && canManage(staff));
  if (
    !input ||
    typeof input.batchId !== "string" ||
    !uuid.test(input.batchId) ||
    !Array.isArray(input.entries) ||
    !input.entries.length ||
    input.entries.length > 10 ||
    input.entries.some(
      (item) =>
        !item ||
        typeof item !== "object" ||
        Object.keys(item).sort().join(",") !== "id,leadVersion" ||
        typeof item.id !== "string" ||
        !idPattern.test(item.id) ||
        !Number.isSafeInteger(item.leadVersion) ||
        item.leadVersion < 1,
    ) ||
    new Set(input.entries.map((item) => item.id)).size !== input.entries.length ||
    typeof input.title !== "string" ||
    !input.title.trim() ||
    input.title.length > 300 ||
    typeof input.dueAt !== "string" ||
    input.dueAt.length > 40
  )
    throw new Response("Invalid bulk follow-up.", { status: 400 });
  const dueAt = scheduleDue(input.dueAt);
  if (input.reminderOffsets !== undefined) {
    if (!view || process.env.CRM_TASK_REMINDER_OFFSETS_ENABLED !== "true")
      throw new Response("Reminder preferences are unavailable.", { status: 400 });
    if (
      typeof input.reminderOffsets !== "string" ||
      !input.reminderOffsets ||
      !parseTaskReminderOffsets(input.reminderOffsets)
    )
      throw new Response("Choose valid reminder times.", { status: 400 });
  }
  const visible = view
    ? new Map((await readLeadPage(staff, view)).documents.map((row) => [row.$id, row]))
    : undefined;
  const checkFilters = view ? selectionGuard(view) : undefined;
  const results: {
    id: string;
    status: "saved" | "rejected" | "conflict" | "denied" | "unconfirmed" | "not-attempted";
  }[] = [];
  let stopped = false;
  for (const item of input.entries) {
    if (stopped) {
      results.push({ id: item.id, status: "not-attempted" });
      continue;
    }
    const reviewed = visible?.get(item.id);
    if (visible && (!reviewed || reviewed.version !== item.leadVersion)) {
      results.push({ id: item.id, status: "conflict" });
      continue;
    }
    try {
      const actor = refresh ? await refresh() : await getDocument<Staff>("staff", staff.$id);
      allow(actor.$id === staff.$id && actor.active && !actor.revocationPending && canManage(actor));
      const form = new FormData();
      form.set("submissionId", submission(input.batchId, item.id));
      form.set("title", input.title.trim());
      form.set("dueAt", dueAt);
      if (input.reminderOffsets !== undefined) form.set("reminderOffsets", input.reminderOffsets);
      await createTask(actor, item.id, form, {
        expectedLeadVersion: item.leadVersion,
        managerOnly: true,
        guard: reviewed
          ? async (lead) => {
              if (lead.owner !== reviewed.owner) throw new Response("Assignment changed.", { status: 409 });
              await checkFilters?.(lead);
            }
          : undefined,
      });
      results.push({ id: item.id, status: "saved" });
    } catch (error) {
      if (error instanceof Response && error.status === 409)
        results.push({ id: item.id, status: "conflict" });
      else if (error instanceof Response && error.status === 400)
        results.push({ id: item.id, status: "rejected" });
      else if (error instanceof Response && [401, 403, 404].includes(error.status)) {
        results.push({ id: item.id, status: "denied" });
        stopped = true;
      } else {
        results.push({ id: item.id, status: "unconfirmed" });
        stopped = true;
      }
    }
  }
  return { results };
}
