import { listDocuments, query } from "~/lib/appwrite.server";
import {
  canAccessLead,
  canManage,
  canUseCRM,
  isRestrictedManager,
  type Lead,
  type Staff,
  type Task,
} from "./domain";
import { currentTaskAssignment } from "./reminder-policy";

type Identity = Pick<Lead, "$id" | "name" | "owner" | "teamId" | "stage">;
export type TaskEnquiries = Record<
  string,
  { leadName: string; leadReference: string }
>;

// Distinguish repeated titles in the current online queue. A delegated task grant
// alone does not grant access to the enquiry or its name.
export async function taskEnquiries(
  staff: Staff,
  tasks: Task[],
): Promise<TaskEnquiries> {
  if (
    !staff.active ||
    staff.revocationPending ||
    !canUseCRM(staff) ||
    isRestrictedManager(staff)
  )
    return {};
  const eligible = tasks.filter(
    (task) =>
      task.$id && task.leadId && (canManage(staff) || task.owner === staff.$id),
  );
  const ids = [...new Set(eligible.map((task) => task.leadId))];
  if (!ids.length || ids.length > 25) return {};
  const delegation = process.env.CRM_TASK_DELEGATION_ENABLED === "true";
  try {
    const { documents } = await listDocuments<Identity>("leads", [
      query("select", undefined, [
        "$id",
        "name",
        "owner",
        "stage",
        ...(delegation ? ["teamId"] : []),
      ]),
      query("equal", "$id", ids),
      query("limit", undefined, [ids.length]),
    ]);
    const leads = new Map(documents.map((lead) => [lead.$id, lead]));
    const labels: TaskEnquiries = {};
    for (const task of eligible) {
      const lead = leads.get(task.leadId);
      if (
        !lead ||
        !canAccessLead(staff, lead) ||
        !currentTaskAssignment(task, lead, delegation)
      )
        continue;
      if (typeof lead.name === "string" && lead.name.trim())
        labels[task.$id] = { leadName: lead.name, leadReference: lead.$id };
    }
    return labels;
  } catch {
    // An unavailable optional label must never hide the task itself.
    return {};
  }
}
