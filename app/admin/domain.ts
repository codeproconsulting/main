export const stages = ["New", "Attempting contact", "Contacted", "Counselling booked", "Counselled", "Qualified", "Converted", "Nurture", "Unresponsive", "Not eligible", "Lost", "Archived", "In Process", "Disqualified", "Not Interested", "Next Intake", "Interested", "Fully Funded", "PG", "Spouse Case", "UG", "Already Processing With Someone", "converted"] as const;
// Preserve the imported value on writes and in audit trails. The two labels
// describe one state in selection lists, queue filters and conversion metrics.
export function stageLabel(value: string) {
  return value === "converted" ? "Converted" : value;
}
export const stageChoices = stages.filter(value => value !== "converted");
export function stageFilterValues(value: string) {
  return stageLabel(value) === "Converted" ? ["Converted", "converted"] : [value];
}
export function editStageChoices(current: string) {
  return stageChoices.map(value => value === stageLabel(current) ? current : value);
}
export const noFirstContactStage = "@first-contact";
export const priorities = ["Normal", "High", "Urgent"] as const;
export const closureStages = ["Lost", "Not eligible", "Archived"] as const;
export const requiresClosureReason = (current: string, next: string) =>
  next !== current && closureStages.some(stage => stage === next);
export const roles = ["owner", "admin", "manager", "counselor", "editor", "publisher"] as const;
export type Role = typeof roles[number];
export type Staff = { routingSpecialties?:string; displayTimezone?:string; firstResponsePolicy?:string; overdueHours?:string; $id: string; name: string; role: Role; active: boolean; teamId?: string; managerScope?: string; routingAvailability?: string; routingCapacity?: string; revocationPending?: string };
export type Lead = { assignedAt?:string; offlineChangeId?:string; $id: string; $createdAt: string; name: string; teamId?: string; email: string; phone: string; phoneKey?: string; contactGroup?: string; intakeRouting?: string; firstContactState?: string; firstConnectedAt?:string; firstConnectedEvent?:string; duplicateOf?: string; duplicatePriorStage?: string; emailKey?: string; service: string; source: string; country: string; stage: string; owner: string; priority: string; nextFollowUp: string; details: string; version: number };
export const taskTypes=["General","Call","Email","WhatsApp","Document request","Counselling","Application review","Payment follow-up"] as const;
export type Task = { caseId?:string;offlineChangeId?:string;reminderOffsets?:string;delegatedFrom?:string;delegatedTeam?:string;delegatedBy?:string;delegatedAt?:string; taskType?:string;taskPriority?:string;completedAt?:string; recurrence?:string;recurrenceAnchor?:string;recurrenceParent?:string;recurrenceParentVersion?:number;recurrenceNext?:string; $id: string; leadId: string; title: string; owner: string; dueAt: string; status: string; outcome: string; version: number };
export type Activity = { $id: string; $createdAt: string; actor: string; entityId: string; entityType: string; event: string; details: string };
export type Post = { $id: string; $createdAt: string; title: string; slug: string; section: string; status: string; body: string; excerpt: string; image: string; publishedAt: string; metaTitle: string; metaDescription: string; author: string; legacyId: string; metadata?: string; version: number };
export const isRestrictedManager = (staff: Staff) =>
  staff.role === "manager" && Boolean(staff.managerScope && staff.managerScope !== "global");
export const canManage = (staff: Staff) => ["owner", "admin", "manager"].includes(staff.role) && !isRestrictedManager(staff);
export const canUseCRM = (staff: Staff) => canManage(staff) || staff.role === "counselor" ||
  (staff.managerScope === "team" && isRestrictedManager(staff) && Boolean(staff.teamId));
export const canEditContent = (staff: Staff) => ["owner", "admin", "editor", "publisher"].includes(staff.role);
export const canPublish = (staff: Staff) => ["owner", "admin", "publisher"].includes(staff.role);
export const canAccessLead = (staff: Staff, lead: Pick<Lead, "owner" | "teamId">) =>
  staff.active && canUseCRM(staff) && (canManage(staff) ||
    (isRestrictedManager(staff) ? lead.teamId === staff.teamId : lead.owner === staff.$id));
export function displayDate(value?: string, timezone = "Asia/Karachi") {
  if (!value) return "Not scheduled";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Invalid date";
  try { return new Intl.DateTimeFormat("en-PK", { dateStyle: "medium", timeStyle: "short", timeZone: timezone }).format(date); }
  catch { return new Intl.DateTimeFormat("en-PK", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Karachi" }).format(date); }
}

export const caseStages=["Shortlisted","Documents pending","Submitted","Conditional offer","Unconditional offer","Deposit paid","Visa preparation","Visa submitted","Approved","Refused","Enrolled","Withdrawn"];

// Shortlisted remains available for legacy immigration intake records.
export const caseStagesFor=(kind:string)=>kind==="Immigration"?caseStages.filter(stage=>!["Conditional offer","Unconditional offer","Deposit paid","Enrolled"].includes(stage)):caseStages;

export const bulkLeadLimit = 10;
