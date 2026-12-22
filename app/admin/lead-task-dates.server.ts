import { listDocuments, query } from "~/lib/appwrite.server";
import { canManage, canUseCRM, isRestrictedManager, type Lead, type Staff, type Task } from "./domain";
import { closedLeadStages } from "./reminder-policy";

type DateRow = Pick<Lead, "$id" | "owner" | "stage">;
export type TaskDate = { openTaskDueAt?: string; checkTasks?: boolean };

// One bounded, date-ordered lookup per visible page. Keep the enquiry's manually set
// reminder separate. Never copy task contents into an enquiry or into a URL.
export async function withOpenTasks<T extends DateRow>(
  staff: Staff,
  page: { documents: T[]; total: number },
): Promise<{ documents: (T & TaskDate)[]; total: number }> {
  if (!staff.active || staff.revocationPending || !canUseCRM(staff) || isRestrictedManager(staff))
    return page;
  const manager = canManage(staff);
  const rows = page.documents.filter(
    (row) => row.owner && !closedLeadStages.includes(row.stage) && (manager || row.owner === staff.$id),
  );
  if (!rows.length) return page;
  const byId = new Map(rows.map((row) => [row.$id, row]));
  const due = new Map<string, string>(),
    check = new Set<string>();
  let incomplete = false;
  try {
    const tasks = await listDocuments<Pick<Task, "owner" | "leadId" | "status" | "dueAt">>("tasks", [
      query("select", undefined, ["leadId", "owner", "status", "dueAt"]),
      query("equal", "leadId", [...byId.keys()]),
      query("equal", "status", ["Open"]),
      ...(!manager ? [query("equal", "owner", [staff.$id])] : []),
      query("orderAsc", "dueAt"),
      query("orderAsc", "$id"),
      query("limit", undefined, [100]),
    ]);
    incomplete = tasks.total > tasks.documents.length;
    for (const task of tasks.documents) {
      const parent = byId.get(task.leadId);
      if (!parent || task.status !== "Open") continue;
      if (task.owner !== parent.owner || !Number.isFinite(Date.parse(task.dueAt))) {
        check.add(task.leadId);
        continue;
      }
      const previous = due.get(task.leadId);
      if (!previous || Date.parse(task.dueAt) < Date.parse(previous)) due.set(task.leadId, task.dueAt);
    }
  } catch {
    // An optional summary failure must not present an empty task list as definitive.
    incomplete = true;
  }
  return {
    ...page,
    documents: page.documents.map((row) => {
      if (!byId.has(row.$id)) return row;
      const openTaskDueAt = due.get(row.$id);
      return {
        ...row,
        ...(openTaskDueAt ? { openTaskDueAt } : {}),
        ...(check.has(row.$id) || (incomplete && !openTaskDueAt) ? { checkTasks: true } : {}),
      };
    }),
  };
}
