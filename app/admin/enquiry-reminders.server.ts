import { getDocument, listDocuments, query, updateDocument } from "~/lib/appwrite.server";
import {
  allow,
  audit,
  definitiveWriteRejection,
  leadFor,
  serialized,
  staffAccessLock,
  UnconfirmedMutation,
  writableEnquiry,
} from "./crm.server";
import {
  canAccessLead,
  canManage,
  canUseCRM,
  isRestrictedManager,
  stageLabel,
  type Activity,
  type Lead,
  type Staff,
} from "./domain";
import {
  canEditReminder,
  canonicalReminder,
  reminderChange,
  reminderInstant,
  reminderStages,
  reminderWindows,
  type ReminderScope,
  type ReminderWindow,
} from "./enquiry-reminder";
import { withOpenTasks } from "./lead-task-dates.server";
import { officeToday } from "./office-date";
import { requireNextAction } from "./next-action.server";

const pageSize = 25;
const idPattern = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/;
const invalid = (message: string) => new Response(message, { status: 400 });
const changed = () =>
  new Response("This enquiry changed. Reload before changing its reminder.", { status: 409 });
const unavailable = () =>
  new Response("Could not confirm this reminder list. Refresh to try again.", { status: 503 });

export function reminderAccess(staff: Staff) {
  return staff.active && !staff.revocationPending && canUseCRM(staff) && !isRestrictedManager(staff);
}

async function currentStaff(staff: Staff) {
  allow(reminderAccess(staff));
  const actor = await getDocument<Staff>("staff", staff.$id);
  allow(actor.$id === staff.$id && actor.role === staff.role && reminderAccess(actor));
  return actor;
}

function idFor(value: unknown) {
  if (typeof value !== "string" || !idPattern.test(value)) throw invalid("Invalid enquiry.");
  return value;
}

export function reminderQuery(params: URLSearchParams, manager: boolean, now = Date.now()) {
  for (const key of params.keys()) {
    if (!["scope", "window", "page", "asOf"].includes(key) || params.getAll(key).length !== 1)
      throw invalid("Invalid reminder filter.");
  }
  const window = params.get("window") ?? "overdue";
  const scope = params.get("scope") ?? (manager ? "all" : "mine");
  const rawPage = params.get("page") ?? "1";
  if (
    !reminderWindows.some((w) => window === w) ||
    !["all", "mine", "unassigned"].includes(scope) ||
    !/^[1-9]\d{0,3}$/.test(rawPage)
  )
    throw invalid("Invalid reminder filter.");
  allow(manager || scope === "mine");
  if (rawPage !== "1" && !params.has("asOf")) throw invalid("Start at the first reminder page.");
  const asOf = params.get("asOf") ?? new Date(Math.floor(now / 1000) * 1000).toISOString();
  if (
    !canonicalReminder(asOf) ||
    !asOf.endsWith(".000Z") ||
    Date.parse(asOf) > now + 60000 ||
    Date.parse(asOf) < now - 3600000 ||
    officeToday(new Date(asOf)) !== officeToday(new Date(now))
  ) {
    throw invalid("Refresh the first page for the current office day.");
  }
  const day = officeToday(new Date(asOf));
  const midnight = new Date(Date.parse(day + "T00:00:00+05:00") + 86400000).toISOString();
  return {
    window: window as ReminderWindow,
    scope: scope as ReminderScope,
    page: Number(rawPage),
    asOf,
    day,
    midnight,
  };
}

type Row = Pick<
  Lead,
  "$id" | "name" | "country" | "service" | "owner" | "stage" | "nextFollowUp" | "version" | "duplicateOf"
>;
const rowFields = [
  "$id",
  "name",
  "country",
  "service",
  "owner",
  "stage",
  "nextFollowUp",
  "version",
  "duplicateOf",
];

function present(row: Row & { openTaskDueAt?: string; checkTasks?: boolean }, staff: Staff) {
  const dueAt = reminderInstant(row.nextFollowUp);
  if (
    !idPattern.test(row.$id) ||
    !canAccessLead(staff, row) ||
    !canEditReminder(row) ||
    !Number.isSafeInteger(row.version) ||
    row.version < 1 ||
    typeof row.name !== "string" ||
    typeof row.owner !== "string" ||
    dueAt === undefined
  )
    throw unavailable();
  return {
    id: row.$id,
    name: row.name,
    country: row.country || "",
    service: row.service || "",
    stage: stageLabel(row.stage),
    version: row.version,
    dueAt,
    assignment: !row.owner
      ? ("unassigned" as const)
      : row.owner === staff.$id
        ? ("mine" as const)
        : ("assigned" as const),
    ...(row.openTaskDueAt ? { taskAt: row.openTaskDueAt } : {}),
    ...(row.checkTasks ? { checkTasks: true } : {}),
  };
}

async function reminderBuckets(actor: Staff, filter: ReturnType<typeof reminderQuery>, totalsOnly = false) {
  const { window, scope, page, asOf, midnight } = filter;
  const base = [
    query("equal", "stage", reminderStages),
    ...(scope === "all" ? [] : [query("equal", "owner", [scope === "mine" ? actor.$id : ""])]),
  ];
  const intervals = {
    overdue: ["0001-01-01T00:00:00.000Z", asOf],
    today: [asOf, midnight],
    later: [midnight, "9999-12-31T23:59:59.999Z"],
  };
  // All three buckets use the same cutoff and permissions. Only fetch personal
  // fields for the selected page. Never scan thousands of contacts in memory.
  const summaries = await Promise.all(
    reminderWindows.map(async (key) => {
      const selected = !totalsOnly && key === window;
      const [start, end] = intervals[key];
      const result = await listDocuments<Row>("leads", [
        ...base,
        query("greaterThanEqual", "nextFollowUp", [start]),
        query("lessThan", "nextFollowUp", [end]),
        query("select", undefined, selected ? rowFields : ["$id"]),
        ...(selected
          ? [
              query("orderAsc", "nextFollowUp"),
              query("orderAsc", "$id"),
              query("offset", undefined, [(page - 1) * pageSize]),
            ]
          : []),
        query("limit", undefined, [selected ? pageSize : 1]),
      ]);
      if (
        !Number.isSafeInteger(result.total) ||
        result.total < result.documents.length ||
        result.total < 0 ||
        result.documents.length !==
          (selected
            ? Math.min(pageSize, Math.max(0, result.total - (page - 1) * pageSize))
            : Math.min(1, result.total))
      )
        throw unavailable();
      return [key, result] as const;
    }),
  );
  const buckets = Object.fromEntries(summaries);
  const counts = { overdue: buckets.overdue.total, today: buckets.today.total, later: buckets.later.total };
  return { counts, selected: buckets[window], range: intervals[window] };
}

// Dashboard counts are separate from both the unread inbox and the task page.
// The server never fetches contact fields to populate this summary.
export async function enquiryReminderSummary(staff: Staff, now = Date.now()) {
  const actor = await currentStaff(staff);
  const filter = reminderQuery(new URLSearchParams(), canManage(actor), now);
  const { counts } = await reminderBuckets(actor, filter, true);
  await currentStaff(actor);
  return { scope: filter.scope, asOf: filter.asOf, day: filter.day, counts };
}

export async function reminderQueue(staff: Staff, params: URLSearchParams, now = Date.now()) {
  const actor = await currentStaff(staff);
  const manager = canManage(actor);
  const filter = reminderQuery(params, manager, now);
  const { window, scope, page, asOf, day } = filter;
  const {
    counts,
    selected,
    range: [start, end],
  } = await reminderBuckets(actor, filter);
  const seen = new Set<string>();
  for (const row of selected.documents) {
    const { dueAt } = present(row, actor);
    if (
      seen.has(row.$id) ||
      !dueAt ||
      dueAt < start ||
      dueAt >= end ||
      (scope === "mine" && row.owner !== actor.$id) ||
      (scope === "unassigned" && row.owner !== "")
    )
      throw unavailable();
    seen.add(row.$id);
  }
  const { documents } = await withOpenTasks(actor, selected);
  await currentStaff(actor);
  return {
    window,
    scope,
    page,
    pageSize,
    asOf,
    day,
    manager,
    counts,
    hasMore: page * pageSize < selected.total,
    rows: documents.map((row) => present(row, actor)),
  };
}

export async function readReminder(staff: Staff, id: string) {
  const actor = await currentStaff(staff),
    lead = await leadFor(actor, idFor(id));
  if (lead.$id !== id || !canEditReminder(lead)) throw changed();
  const { documents } = await withOpenTasks(actor, { total: 1, documents: [lead] });
  await currentStaff(actor);
  return present(documents[0], actor);
}

type Change = {
  version: number;
  previous: string;
  dueAt: string;
  reason: string;
  operation: "set" | "clear";
};
function parseChange(input: unknown, now: number): Change {
  if (
    !input ||
    typeof input !== "object" ||
    Array.isArray(input) ||
    Object.keys(input).some((k) => !["version", "previous", "dueAt", "reason", "operation"].includes(k))
  )
    throw invalid("Invalid reminder change.");
  const { version, previous, dueAt, reason, operation } = input as Change;
  if (
    !Number.isSafeInteger(version) ||
    version < 1 ||
    version >= Number.MAX_SAFE_INTEGER ||
    (previous !== "" && !canonicalReminder(previous)) ||
    !["set", "clear"].includes(operation) ||
    typeof reason !== "string" ||
    reason.length > 500 ||
    /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(reason)
  )
    throw invalid("Invalid reminder change.");
  if (!reason.trim()) throw invalid("Give a short reason for the reminder change.");
  if (operation === "clear") {
    if (!previous || dueAt !== "") throw invalid("Review the existing reminder before clearing it.");
  } else if (
    !canonicalReminder(dueAt) ||
    Date.parse(dueAt) <= now ||
    dueAt >= "9999-01-01" ||
    dueAt === previous
  )
    throw invalid("Pick a different time in the future.");
  return { version, previous, dueAt, reason: reason.trim(), operation };
}

// Never mutate assignments, tasks, the original enquiry, or stage fields. On an
// uncertain acknowledgement compare the exact version and value before deciding.
export async function changeReminder(staff: Staff, rawId: unknown, input: unknown) {
  allow(reminderAccess(staff));
  const id = idFor(rawId);
  const change = parseChange(input, Date.now());
  return serialized("lead:" + id, async () => {
    const result = await serialized(staffAccessLock, async () => {
      const actor = await currentStaff(staff);
      const lead = await writableEnquiry(actor, id);
      if (
        lead.$id !== id ||
        !canEditReminder(lead) ||
        lead.version !== change.version ||
        reminderInstant(lead.nextFollowUp) !== change.previous
      )
        throw changed();
      const patch = { nextFollowUp: change.dueAt, version: lead.version + 1 };
      await requireNextAction({ ...lead, ...patch });
      if (change.dueAt && Date.parse(change.dueAt) <= Date.now()) throw invalid("Pick a time in the future.");
      const title = reminderChange(change.previous, change.dueAt);
      const details = {
        before: { nextFollowUp: change.previous, version: lead.version },
        after: patch,
        reason: change.reason,
      };
      const event = await audit(actor, id, "lead", "Enquiry reminder change requested", details);
      if (!event.$id || !idPattern.test(event.$id)) throw unavailable();
      try {
        const saved = await updateDocument<Lead>("leads", id, patch);
        if (
          saved.$id !== id ||
          saved.version !== patch.version ||
          saved.nextFollowUp !== change.dueAt ||
          saved.owner !== lead.owner
        )
          throw new Error("Unconfirmed reminder.");
      } catch (error) {
        if (definitiveWriteRejection(error)) throw error;
        const current = await getDocument<Lead>("leads", id).catch(() => null);
        if (
          !current ||
          current.$id !== id ||
          current.version !== patch.version ||
          current.nextFollowUp !== patch.nextFollowUp ||
          current.owner !== lead.owner
        )
          return new UnconfirmedMutation(
            "The reminder needs administrator review. Reload the enquiry before any further action.",
          );
      }
      try {
        const saved = await updateDocument<Activity>("activities", event.$id, { event: title });
        if (
          saved.$id !== event.$id ||
          saved.event !== title ||
          saved.entityId !== id ||
          saved.details !== JSON.stringify(details)
        )
          throw new Error("Unconfirmed reminder history.");
      } catch {
        const saved = await getDocument<Activity>("activities", event.$id).catch(() => null);
        if (
          saved?.$id !== event.$id ||
          saved.event !== title ||
          saved.entityId !== id ||
          saved.details !== JSON.stringify(details)
        )
          return new UnconfirmedMutation(
            "Check the saved reminder with an administrator. Its history could not be confirmed.",
          );
      }
      return { id, version: patch.version, dueAt: patch.nextFollowUp, operation: change.operation };
    });
    // Keep only this enquiry locked on an ambiguous write, never the staff directory.
    if (result instanceof UnconfirmedMutation) throw result;
    return result;
  });
}
