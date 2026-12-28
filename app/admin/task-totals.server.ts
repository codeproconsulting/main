import { getDocument, listDocuments, query } from "~/lib/appwrite.server";
import { allow, taskQueueFilters } from "./crm.server";
import {
  canAccessLead,
  canManage,
  canUseCRM,
  isRestrictedManager,
  type Staff,
} from "./domain";
import {
  delegatedTaskGrant,
  type ReminderLead,
  type ReminderTask,
} from "./reminder-policy";
import { parseTaskDueFilter } from "./task-due-filter";

type Selection = {
  type: string;
  priority: string;
  owner: string;
  asOf: string;
};
export type TaskTotals = Selection & {
  scope: "all" | "mine";
  partial: boolean;
  open: number;
  overdue: number;
  nextDay: number;
};

const validId = (id: unknown): id is string =>
  typeof id === "string" && /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(id);
const unavailable = () =>
  new Response("Refresh follow-up counts.", { status: 503 });
const scanLimit = 1000;
const pageSize = 100;

function eligible(staff: Staff) {
  return (
    staff.active &&
    !staff.revocationPending &&
    canUseCRM(staff) &&
    !isRestrictedManager(staff)
  );
}

async function current(staff: Staff) {
  const actor = await getDocument<Staff>("staff", staff.$id);
  allow(
    eligible(actor) && actor.$id === staff.$id && actor.role === staff.role,
  );
  return actor;
}

// Global management can see every matching task, even when a handoff needs
// repair. A counsellor cannot rely on the raw owner count for that reason.
async function management(actor: Staff, selection: Selection) {
  const count = async (filter: "all" | "overdue" | "next-day") => {
    const result = await listDocuments<Pick<ReminderTask, "$id">>("tasks", [
      ...taskQueueFilters(
        actor,
        { filter, asOf: selection.asOf },
        selection,
        selection.owner,
      ),
      query("select", undefined, ["$id"]),
      query("limit", undefined, [1]),
    ]);
    if (
      !Number.isSafeInteger(result.total) ||
      result.total < 0 ||
      result.documents.length !== Math.min(1, result.total)
    )
      throw unavailable();
    return result.total;
  };
  const [open, overdue, nextDay] = await Promise.all([
    count("all"),
    count("overdue"),
    count("next-day"),
  ]);
  if (overdue + nextDay > open) throw unavailable();
  return { open, overdue, nextDay, partial: false, scope: "all" as const };
}

async function parentsFor(tasks: ReminderTask[]) {
  const ids = [...new Set(tasks.map((row) => row.leadId))].filter(validId);
  const parents = new Map<string, ReminderLead>();
  const batches = [];
  for (let i = 0; i < ids.length; i += 40) batches.push(ids.slice(i, i + 40));
  await Promise.all(
    batches.map(async (batch) => {
      const { total, documents } = await listDocuments<ReminderLead>("leads", [
        query("equal", "$id", batch),
        query("select", undefined, ["$id", "owner", "stage", "teamId"]),
        query("limit", undefined, [batch.length]),
      ]);
      if (total !== documents.length || documents.length > batch.length)
        throw unavailable();
      for (const row of documents) {
        if (
          !batch.includes(row.$id) ||
          parents.has(row.$id) ||
          typeof row.stage !== "string"
        )
          throw unavailable();
        parents.set(row.$id, row);
      }
    }),
  );
  return parents;
}

async function personal(actor: Staff, selection: Selection) {
  const delegation = process.env.CRM_TASK_DELEGATION_ENABLED === "true";
  const fields = [
    "$id",
    "leadId",
    "owner",
    "status",
    "dueAt",
    ...(delegation
      ? ["delegatedFrom", "delegatedTeam", "delegatedAt", "delegatedBy"]
      : []),
  ];
  const filters = [
    ...taskQueueFilters(actor, undefined, selection),
    query("equal", "owner", [actor.$id]),
    query("select", undefined, fields),
    query("orderAsc", "$id"),
    query("limit", undefined, [pageSize]),
  ];
  const end = new Date(Date.parse(selection.asOf) + 86400000).toISOString();
  let open = 0,
    overdue = 0,
    nextDay = 0,
    cursor = "";
  const seen = new Set<string>();
  let expected: number | undefined;
  while (seen.size < scanLimit) {
    const result = await listDocuments<ReminderTask>("tasks", [
      ...filters,
      ...(cursor ? [query("cursorAfter", undefined, [cursor])] : []),
    ]);
    if (expected === undefined) expected = result.total;
    const rows = result.documents;
    if (
      !Number.isSafeInteger(expected) ||
      expected < 0 ||
      (result.total !== expected && result.total !== expected - seen.size) ||
      rows.length !== Math.min(pageSize, expected - seen.size)
    )
      throw unavailable();
    const parents = await parentsFor(rows);
    for (const row of rows) {
      if (
        !validId(row.$id) ||
        seen.has(row.$id) ||
        row.owner !== actor.$id ||
        row.status !== "Open"
      )
        throw unavailable();
      seen.add(row.$id);
      const lead = parents.get(row.leadId);
      if (
        !lead ||
        !(
          canAccessLead(actor, lead) ||
          delegatedTaskGrant(actor, row, lead, delegation)
        )
      )
        continue;
      // These are the same canonical UTC string boundaries as taskPage.
      if (
        typeof row.dueAt !== "string" ||
        !Number.isFinite(Date.parse(row.dueAt)) ||
        new Date(row.dueAt).toISOString() !== row.dueAt
      )
        throw unavailable();
      open++;
      if (row.dueAt <= selection.asOf) overdue++;
      else if (row.dueAt <= end) nextDay++;
    }
    if (seen.size >= expected) break;
    cursor = rows[rows.length - 1].$id;
  }
  return {
    open,
    overdue,
    nextDay,
    partial: seen.size < (expected ?? 0),
    scope: "mine" as const,
  };
}

// Pass parsed filter values only. Recheck access before releasing even an aggregate.
// A summary outage must leave the normal paged queue usable.
export async function taskTotals(
  staff: Staff,
  selection: Selection = { type: "", priority: "", owner: "", asOf: "" },
): Promise<TaskTotals | null> {
  if (process.env.CRM_TASK_DUE_FILTER_ENABLED !== "true") return null;
  allow(
    eligible(staff) &&
      validId(staff.$id) &&
      (!selection.owner || canManage(staff)),
  );
  const { asOf } = parseTaskDueFilter("overdue", selection.asOf || null, 1);
  const filter = { ...selection, asOf };
  try {
    const actor = await current(staff);
    const counts = await (canManage(actor)
      ? management(actor, filter)
      : personal(actor, filter));
    await current(staff);
    return { ...filter, ...counts };
  } catch (error) {
    if (error instanceof Response && error.status < 500) throw error;
    return null;
  }
}
