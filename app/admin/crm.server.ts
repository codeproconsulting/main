import {activityChanges} from "./activity-change";
import {canonicalReminder, reminderHistory} from "./enquiry-reminder";
import {prepareRecurringSuccessor,activateRecurringSuccessor} from "./task-recurrence.server";
import {nextRecurringDue,pendingRecurrenceStatus} from "./task-recurrence";
import {snoozedDue} from "./task-snooze";
import { emailKey, phoneKey } from "~/lib/lead-contact";
import { currentTaskAssignment,delegatedTaskGrant,closedLeadStages,firstContactStages } from "./reminder-policy";
import { requireActiveTeam } from "./team-scope.server";
import { appointmentCalendarLock, appointmentsForHandoff } from "./calendar.server";
import { createHash, randomUUID } from "node:crypto";
import { AppwriteError, appwrite, createDocument, getDocument, listDocuments, query, updateDocument } from "~/lib/appwrite.server";
import {parseTaskReminderOffsets} from "./reminder-policy";
import { canAccessLead, canManage, canUseCRM, isRestrictedManager, taskTypes, priorities, requiresClosureReason, stages, stageLabel, stageFilterValues, noFirstContactStage, type Activity, type Lead, type Staff, type Task } from "./domain";

export function allow(condition: boolean) { if (!condition) throw new Response("Access denied", { status: 403 }); }
export function field(form: FormData, name: string, max = 1000) {
  const value = form.get(name);
  if (value !== null && typeof value !== "string") throw new Response("Invalid field", { status: 400 });
  const result = (value ?? "").trim();
  if (result.length > max) throw new Response(`${name} is too long`, { status: 400 });
  return result;
}
export function dateField(value: string) {
  if (!value) return "";
  if (!/(Z|[+-]\d\d:\d\d)$/.test(value) || Number.isNaN(Date.parse(value))) throw new Response("A date with timezone is required", { status: 400 });
  return new Date(value).toISOString();
}
export async function audit(staff: Staff, entityId: string, entityType: string, event: string, details: unknown) {
  return createDocument("activities", { actor: staff.$id, entityId, entityType, event, details: JSON.stringify(details) });
}
export async function listStaff() { return (await listDocuments<Staff>("staff", [query("select", undefined, ["$id", "name", "role", "active", "teamId", "managerScope"]), query("equal", "active", [true]), query("limit", undefined, [100])])).documents; }
const leadListFields = ["$id", "$createdAt", "name", "email", "service", "country", "stage", "priority", "owner", "nextFollowUp", "version"] as const;

function leadScopeFilter(staff: Staff) {
  return isRestrictedManager(staff)
    ? query("equal", "teamId", [staff.teamId])
    : query("equal", "owner", [staff.$id]);
}

export async function leadsFor(staff: Staff, search = "", stage = "", page = 1, priority = "", ownerFilter = "", serviceFilter = "", destinationFilter = "", sourceFilter = "", receivedFrom = "", receivedThrough = "", teamFilter = "", leadIds?:string[], scan?: { after?: string }) {
  allow(staff.active && canUseCRM(staff));
  if(typeof serviceFilter!=="string"||typeof destinationFilter!=="string"||serviceFilter.length>100||destinationFilter.length>150||/[\u0000-\u001f\u007f]/.test(serviceFilter+destinationFilter))throw new Response("Invalid enquiry filters.",{status:400});
  const service=serviceFilter.trim(),destination=destinationFilter.trim();
  if((service||destination)&&process.env.CRM_LEAD_SERVICE_DESTINATION_FILTERS_ENABLED!=="true")throw new Response("Service and destination filters are unavailable.",{status:400});
  if(typeof sourceFilter!=="string"||sourceFilter.length>500||/[\u0000-\u001f\u007f]/.test(sourceFilter)||typeof receivedFrom!=="string"||typeof receivedThrough!=="string")throw new Response("Invalid source or received date.",{status:400});
  const source=sourceFilter.trim();
  if((source||receivedFrom||receivedThrough)&&process.env.CRM_LEAD_SOURCE_DATE_FILTERS_ENABLED!=="true")throw new Response("Source and date filters are unavailable.",{status:400});
  for(const value of [receivedFrom,receivedThrough])if(value){const date=new Date(value+"T00:00:00Z");if(!/^\d{4}-\d{2}-\d{2}$/.test(value)||value<"1900-01-01"||value>"9998-12-31"||!Number.isFinite(+date)||date.toISOString().slice(0,10)!==value)throw new Response("Invalid received date.",{status:400});}
  if(receivedFrom&&receivedThrough&&receivedFrom>receivedThrough)throw new Response("Invalid received date range.",{status:400});
  if(typeof teamFilter!=="string"||teamFilter&&!/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(teamFilter))throw new Response("Invalid team filter.",{status:400});
  if(teamFilter){if(process.env.CRM_LEAD_TEAM_FILTER_ENABLED!=="true")throw new Response("Team filtering is unavailable.",{status:400});allow(canManage(staff));}
  const queries = [query("select", undefined, [...leadListFields]), query("orderDesc", "$createdAt"), query("orderAsc", "$id"), query("limit", undefined, [leadIds || scan ? 100 : 25]), ...(scan?.after ? [query("cursorAfter", undefined, [scan.after])] : scan ? [] : [query("offset", undefined, [leadIds ? 0 : (page - 1) * 25])])];
  if(leadIds){if(!leadIds.length||leadIds.length>100||leadIds.some(id=>!/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(id)))throw new Response("Invalid enquiry references.",{status:400});queries.push(query("equal","$id",leadIds));}
  if (!canManage(staff)) queries.push(leadScopeFilter(staff));
  else if (ownerFilter) queries.push(query("equal", "owner", [ownerFilter === "-" ? "" : ownerFilter]));
  if (stage === noFirstContactStage) {
    queries.push(query("equal", "stage", [...firstContactStages]));
    if(process.env.CRM_FIRST_CONNECTED_PROJECTION_ENABLED==="true")for(const attribute of ["firstConnectedAt","firstConnectedEvent"])queries.push(query("or",undefined,[{method:"equal",attribute,values:[""]},{method:"isNull",attribute}]));
  }
  else if (stage && stages.includes(stage as typeof stages[number])) queries.push(query("equal", "stage", stageFilterValues(stage)));
  if (priorities.some(value => value === priority)) queries.push(query("equal", "priority", [priority]));
  if(teamFilter)queries.push(query("equal","teamId",[teamFilter]));
  if(service)queries.push(query("equal","service",[service]));
  if(destination)queries.push(query("equal","country",[destination]));
  if(source)queries.push(query("equal","source",[source]));
  if(receivedFrom)queries.push(query("greaterThanEqual","$createdAt",[receivedFrom+"T00:00:00.000Z"]));
  if(receivedThrough)queries.push(query("lessThan","$createdAt",[new Date(Date.parse(receivedThrough+"T00:00:00Z")+86400000).toISOString()]));
  const term = search.trim();
  const reference = /^ref:/i.test(term) ? term.slice(4).trim() : null;
  if(reference!==null&&!/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(reference))throw new Response("Enter a valid enquiry reference after ref:.",{status:400});
  const phone = phoneKey(term);
  if(reference!==null)queries.push(query("equal","$id",[reference]));
  else if (term.includes("@")) queries.push(query("equal", "emailKey", [emailKey(term.slice(0, 254))]));
  else if (phone) queries.push(query("equal", "phoneKey", [phone]));
  else if (term.length >= 3) queries.push(query("search", "name", [term.slice(0, 100)]));
  return listDocuments<Pick<Lead, typeof leadListFields[number]>>("leads", queries);
}
// A matching contact value is a review hint, never proof that two enquiries are one person.
export async function relatedEnquiries(staff: Staff, id: string, match: string, page = 1) {
  allow(staff.active && canUseCRM(staff));
  const lead = await leadFor(staff, id);
  if (!["email", "phone"].includes(match)) throw new Response("Choose email or phone matching.", { status: 400 });
  const value = match === "email" ? emailKey(lead.email) : phoneKey(lead.phone);
  const currentPage = queuePage(String(page));
  if (!value) return { documents: [], total: 0 };
  return listDocuments<Pick<Lead, typeof leadListFields[number]>>("leads", [
    query("select", undefined, [...leadListFields]),
    query("equal", match === "email" ? "emailKey" : "phoneKey", [value]),
    query("notEqual", "$id", [lead.$id]),
    ...(!canManage(staff) ? [leadScopeFilter(staff)] : []),
    query("orderDesc", "$createdAt"), query("orderAsc", "$id"),
    query("limit", undefined, [25]), query("offset", undefined, [(currentPage - 1) * 25]),
  ]);
}
export async function leadFor(staff: Staff, id: string) {
  allow(canUseCRM(staff));
  let lead;
  try { lead = await getDocument<Lead>("leads", id); } catch (error) { if (error instanceof AppwriteError && error.status === 404) throw new Response("Lead not found", { status: 404 }); throw error; }
  if (isRestrictedManager(staff) && !canAccessLead(staff, lead)) throw new Response("Lead not found", { status: 404 });
  allow(canAccessLead(staff, lead));
  return lead;
}
export function queuePage(value: string | null) {
  const page = Number(value);
  return Number.isSafeInteger(page) ? Math.min(10000, Math.max(1, page)) : 1;
}

export async function scopedQueue<T extends { leadId: string }>(
  staff: Staff, collection: "tasks" | "cases" | "appointments", filters: string[], page: number, size = 25, personal = false,
) {
  allow(canUseCRM(staff) && !isRestrictedManager(staff));
  const manager = canManage(staff);
  const offset = (page - 1) * size;
  const { documents, total } = await listDocuments<T>(collection, [
    ...filters, query("orderAsc", "$id"), query("limit", undefined, [size]), query("offset", undefined, [offset]),
    ...(!manager || personal ? [query("equal", "owner", [staff.$id])] : []),
  ]);
  const hasMore = offset + size < total && page < 10000;
  if (manager && !personal && collection === "tasks") return { records: documents, hasMore };
  // Filter after pagination so stale owner metadata cannot block navigation to the next raw page.
  const ids = [...new Set(documents.map(row => row.leadId))];
  const allowed = new Set<string>();
  const parents=new Map<string,Lead>();
  for (let i = 0; i < ids.length; i += 8) {
    await Promise.all(ids.slice(i, i + 8).map(async id => {
      try {
        const lead = await getDocument<Lead>("leads", id);
        parents.set(id,lead);
        if (canAccessLead(staff, lead) && (!personal || lead.owner === staff.$id)) allowed.add(id);
      } catch (error) {
        if (!(error instanceof AppwriteError && error.status === 404)) throw error;
      }
    }));
  }
  return { records: documents.filter(row => allowed.has(row.leadId)||(collection==="tasks"&&parents.has(row.leadId)&&delegatedTaskGrant(staff,row as unknown as Task,parents.get(row.leadId)!,process.env.CRM_TASK_DELEGATION_ENABLED==="true"))), hasMore };
}

export async function leadTaskPage(staff:Staff,id:string,status:string,page:number,personal=false){
 allow(staff.active&&canUseCRM(staff)&&!isRestrictedManager(staff));
 if(!Number.isSafeInteger(page)||page<1||page>10000||!/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(id)||!["Open","Completed","Cancelled"].includes(status))throw new Response("Invalid lead task view.",{status:400});
 const before=await leadFor(staff,id);
 const result=await listDocuments<Task>("tasks",[query("equal","leadId",[id]),query("equal","status",[status]),...(personal?[query("equal","owner",[staff.$id])]:[]),query("orderDesc","$updatedAt"),query("orderAsc","$id"),query("limit",undefined,[25]),query("offset",undefined,[(page-1)*25])]);
 const actor=await getDocument<Staff>("staff",staff.$id);allow(actor.active&&canUseCRM(actor)&&!isRestrictedManager(actor)&&!actor.revocationPending);
 const after=await leadFor(actor,id);if(canManage(actor)!==canManage(staff)||before.owner!==after.owner||before.teamId!==after.teamId)throw new Response("Lead assignment changed. Reload its tasks.",{status:409});
 return {records:result.documents,hasMore:page*25<result.total&&page<10000,lead:{id:after.$id,name:after.name},leadVersion:after.version,repairIds:process.env.CRM_NEXT_ACTION_ENABLED==="true"&&canManage(actor)&&status==="Open"?result.documents.filter(task=>!currentTaskAssignment(task,after,process.env.CRM_TASK_DELEGATION_ENABLED==="true")).map(task=>task.$id):[]};
}

export async function teamLeadFollowUps(staff:Staff,id:string,after=''){
 if(process.env.CRM_NEXT_ACTION_ENABLED!=="true")throw new Response("Follow-up review is unavailable.",{status:404});
 if(!enquiryIdPattern.test(id)||after&&!enquiryIdPattern.test(after))throw new Response("Invalid follow-up review.",{status:400});
 allow(isRestrictedManager(staff));
 return serialized(`lead:${id}`,()=>withCurrentTeamManager(staff,async()=>{
  const lead=await leadFor(staff,id);
  const page=await listDocuments<Task>("tasks",[query("equal","leadId",[id]),query("equal","status",["Open"]),query("orderAsc","$id"),query("limit",undefined,[25]),...(after?[query("cursorAfter",undefined,[after])]:[])]);
  const valid=(task:Task)=>currentTaskAssignment(task,lead,process.env.CRM_TASK_DELEGATION_ENABLED==="true");
  return {lead:{id:lead.$id,name:lead.name},tasks:page.documents.filter(valid).map(task=>({id:task.$id,title:task.title,dueAt:task.dueAt,version:task.version})),hidden:page.documents.some(task=>!valid(task)),next:page.documents.length===25?page.documents.at(-1)!.$id:""};
 }));
}

type TaskWindow={filter:'all'|'overdue'|'next-day';asOf:string};
type TaskClassification={type:string;priority:string};
export function taskQueueFilters(staff: Staff, due?:TaskWindow, classification?:TaskClassification, owner='') {
  const filters=[query("equal", "status", ["Open"])];
  if(due?.filter==='overdue')filters.push(query('lessThanEqual','dueAt',[due.asOf]));
  if(due?.filter==='next-day'){filters.push(query('greaterThan','dueAt',[due.asOf]));filters.push(query('lessThanEqual','dueAt',[new Date(Date.parse(due.asOf)+86400000).toISOString()]));}
  for(const [attribute,value,defaultValue] of [["taskType",classification?.type,"General"],["taskPriority",classification?.priority,"Normal"]] as const){
    if(!value)continue;
    if(value===defaultValue)filters.push(query("or",undefined,[{method:"equal",attribute,values:[value,""]},{method:"isNull",attribute}]));
    else filters.push(query("equal",attribute,[value]));
  }
  if(owner){allow(canManage(staff));if(owner!=='-'&&!/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(owner))throw new Response('Invalid follow-up owner.',{status:400});filters.push(owner==='-'?query('or',undefined,[{method:'equal',attribute:'owner',values:['']},{method:'isNull',attribute:'owner'}]):query('equal','owner',[owner]));}
  return filters;
}
export function taskPage(staff: Staff, page: number, size = 25, due?:TaskWindow, classification?:TaskClassification, owner='') {
  const filters=taskQueueFilters(staff,due,classification,owner);
  filters.splice(1,0,query("orderAsc","dueAt"));
  if(owner)return serialized(staffAccessLock,async()=>{
    const current=await getDocument<Staff>('staff',staff.$id);
    allow(current.active&&!current.revocationPending&&canManage(current));
    return scopedQueue<Task>(current,'tasks',filters,page,size);
  });
  return scopedQueue<Task>(staff, "tasks", filters, page, size);
}

async function taskLeadFor(staff:Staff,task:Task){
 const delegation=process.env.CRM_TASK_DELEGATION_ENABLED==="true";
 const lead=task.delegatedFrom&&delegation?await getDocument<Lead>("leads",task.leadId):await leadFor(staff,task.leadId);
 allow(canAccessLead(staff,lead)||delegatedTaskGrant(staff,task,lead,delegation));
 return lead;
}
export async function followUpFor(staff: Staff, id: string) {
  allow(staff.active && canUseCRM(staff) && !isRestrictedManager(staff));
  const task = await getDocument<Task>("tasks", id).catch(error => {
    if (error instanceof AppwriteError && error.status === 404) throw new Response("Follow-up not found", { status: 404 });
    throw error;
  });
  if(task.status===pendingRecurrenceStatus)throw new Response("Follow-up not found",{status:404});
  const delegation=process.env.CRM_TASK_DELEGATION_ENABLED==="true";
  const lead=await taskLeadFor(staff,task);
  allow(canManage(staff)||(task.owner===staff.$id&&lead.owner===staff.$id)||(delegation&&canAccessLead(staff,lead)&&lead.owner===staff.$id)||delegatedTaskGrant(staff,task,lead,delegation));
  return task;
}

export async function tasksFor(staff: Staff) {
  return (await taskPage(staff, 1, 100)).records;
}
// A remote write may commit after a timeout. Retain held locks until an operator verifies the outcome.
export class UnconfirmedMutation extends Response {
  constructor(message: string) { super(message, { status: 503 }); }
}
export function definitiveWriteRejection(error: unknown) {
  return error instanceof AppwriteError && [400, 401, 403, 404, 422].includes(error.status);
}

// Serialize mutations within the documented single dashboard process. Distributed CAS requires version-specific Appwrite transactions.
const mutations = new Map<string, Promise<unknown>>();
export async function serialized<T>(key: string, operation: () => Promise<T>): Promise<T> {
  const previous = mutations.get(key) ?? Promise.resolve();
  const pending = previous.catch(() => undefined).then(async () => {
    if (process.env.NODE_ENV === "test") return operation();
    const id = createHash("sha256").update(key).digest("hex").slice(0, 32);
    try { await createDocument("locks", { key, owner: randomUUID(), acquiredAt: new Date().toISOString() }, id); }
    catch (error) { if (error instanceof AppwriteError && error.status === 409) throw new Response("This record is being updated. Retry shortly; contact an administrator if it remains locked.", { status: 409 }); throw error; }
    let release = true;
    try {
      return await operation();
    } catch (error) {
      if (error instanceof UnconfirmedMutation) release = false;
      throw error;
    } finally {
      if (release) await appwrite(`/databases/${encodeURIComponent(process.env.APPWRITE_DATABASE_ID!)}/collections/locks/documents/${id}`, { method: "DELETE" });
    }
  });
  mutations.set(key, pending);
  try { return await pending; } finally { if (mutations.get(key) === pending) mutations.delete(key); }
}
export const staffAccessLock = "staff:access";

export async function withCurrentTeamManager<T>(staff: Staff, operation: () => Promise<T>) {
  return serialized(staffAccessLock, async () => {
    const actor = await getDocument<Staff>("staff", staff.$id);
    allow(actor.active && !actor.revocationPending && isRestrictedManager(actor) && actor.teamId === staff.teamId);
    await requireActiveTeam(actor);
    return operation();
  });
}

export function contactEnquiries(staff: Staff, lead: Lead, page: number, includeAnchor = false) {
  allow(staff.active && canManage(staff));
  if (!lead.contactGroup) return { documents: [], total: 0 };
  return listDocuments<Pick<Lead, typeof leadListFields[number]>>("leads", [
    query("select", undefined, [...leadListFields]),
    query("equal", "contactGroup", [lead.contactGroup]),
    ...(!includeAnchor ? [query("notEqual", "$id", [lead.$id])] : []),
    query("orderAsc", "$id"),
    query("limit", undefined, [25]),
    query("offset", undefined, [(page - 1) * 25]),
  ]);
}

export async function linkedContactProfile(staff: Staff, leadId: string, page: number) {
  allow(staff.active && canManage(staff));
  const lead = await leadFor(staff, leadId);
  if (!lead.contactGroup) throw new Response("This enquiry is no longer linked to a contact.", { status: 404 });
  const [enquiries, staffList] = await Promise.all([contactEnquiries(staff, lead, page, true), listStaff()]);
  const { $id, name, email, phone } = lead;
  return {
    anchor: { $id, name, email, phone },
    total: enquiries.total,
    enquiries: enquiries.documents.map(({ $id, name, service, country, stage, owner, $createdAt }) => ({
      $id, name, service, country, stage, $createdAt,
      counselor: staffList.find(member => member.$id === owner)?.name || (owner ? "Assigned counselor" : "Unassigned"),
    })),
  };
}

export async function changeContactGroup(staff: Staff, id: string, form: FormData) {
  allow(staff.active && canManage(staff));
  const operation = field(form, "contactOperation", 10);
  const targetId = field(form, "targetEnquiry", 36);
  if (!["create", "join", "unlink"].includes(operation) ||
      (operation === "join" && (!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(targetId) || targetId === id))) {
    throw new Response("Choose a valid contact action and enquiry reference.", { status: 400 });
  }

  return serialized(`lead:${id}`, () => serialized(staffAccessLock, async () => {
    const actor = await getDocument<Staff>("staff", staff.$id);
    allow(actor.active && canManage(actor));
    const lead = await writableEnquiry(actor, id);
    if (Number(field(form, "version")) !== lead.version) {
      throw new Response("This enquiry changed. Refresh before saving.", { status: 409 });
    }
    if (operation === "unlink" ? !lead.contactGroup : !!lead.contactGroup) {
      throw new Response("Refresh and check this enquiry’s current contact link.", { status: 409 });
    }
    let contactGroup = operation === "create" ? randomUUID() : "";
    if (operation === "join") {
      const target = await leadFor(actor, targetId);
      const expected = field(form, "targetVersion");
      if (expected && Number(expected) !== target.version) {
        throw new Response("The contact group changed. Refresh before linking.", { status: 409 });
      }
      if (!target.contactGroup) throw new Response("Start a contact group on the other enquiry first.", { status: 400 });
      contactGroup = target.contactGroup;
    }
    try { await audit(actor, id, "lead", "Contact link change requested", {
      operation, previousGroup: lead.contactGroup || "", contactGroup, version: lead.version + 1,
    }); } catch (error) {
      if (definitiveWriteRejection(error)) throw error;
      throw new UnconfirmedMutation("The contact link audit could not be confirmed. Ask an administrator to reconcile it.");
    }
    try {
      return await updateDocument("leads", id, { contactGroup, version: lead.version + 1 });
    } catch (error) {
      if (definitiveWriteRejection(error)) throw error;
      throw new UnconfirmedMutation("The contact change may have saved. Ask an administrator to reconcile it before retrying.");
    }
  }));
}

export async function writableEnquiry(staff: Staff, id: string) {
  const lead = await leadFor(staff, id);
  if (lead.duplicateOf) throw new Response("Restore this duplicate before adding or changing work.", { status: 409 });
  return lead;
}

const enquiryIdPattern = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/;

export function requireDuplicatePair(source: Lead, retained: Lead) {
  if (!source.contactGroup || source.contactGroup !== retained.contactGroup ||
      source.duplicateOf || retained.duplicateOf ||
      source.service.trim().toLowerCase() !== retained.service.trim().toLowerCase() ||
      source.country.trim().toLowerCase() !== retained.country.trim().toLowerCase()) {
    throw new Response("Choose two confirmed contact enquiries for the same service and destination.", { status: 400 });
  }
}

const openFollowUpLabel = "Open follow-up tasks";

const duplicateDependencies = [
  { collection: "leads", field: "duplicateOf", label: "Existing duplicate references",
    guidance: "Review each reference before repointing it to the retained enquiry." },
  { collection: "tasks", field: "leadId", status: "equal", label: openFollowUpLabel,
    guidance: "Review due dates with the retained counselor and preserve the task history." },
  { collection: "tasks", field: "leadId", status: "equal", value:pendingRecurrenceStatus,label:"Pending recurring follow-ups",
    guidance:"Recover or reconcile interrupted recurring completion before archiving or moving follow-ups." },
  { collection: "cases", field: "leadId", label: "Applications and cases",
    guidance: "Review overlapping applications and preserve each case's stage, deadline and history." },
  { collection: "appointments", field: "leadId", label: "Appointments",
    guidance: "Check the retained counselor's calendar before moving a booking. Keep past appointment outcomes." },
  { collection: "documents", field: "leadId", label: "Private documents",
    guidance: "Confirm the retained enquiry's access scope before relinking private documents." },
  { collection: "consultations", field: "leadId", label: "Consultations",
    guidance: "Keep the original counselor, destination and date for reporting." },
] as const;

const historicalDependencies = [
  { collection: "tasks", field: "leadId", status: "notEqual", label: "Closed follow-up tasks",
    guidance: "Keep closed tasks with their original enquiry." },
  { collection: "activities", field: "entityId", label: "Activity and audit history",
    guidance: "Keep each enquiry's activity and audit history with its original record." },
] as const;

type DuplicateDependency = typeof duplicateDependencies[number] | typeof historicalDependencies[number];

function duplicateDependencyQuery(dependency: DuplicateDependency, id: string) {
  return listDocuments(dependency.collection, [
    query("equal", dependency.field, [id]),
    ...("status" in dependency ? [query(dependency.status, "status", ["value" in dependency?dependency.value:"Open"])] : []),
    ...("status" in dependency&&dependency.status==="notEqual"?[query("notEqual","status",[pendingRecurrenceStatus])]:[]),
    query("select", undefined, ["$id"]),
    query("limit", undefined, [1]),
  ]);
}

async function duplicateArchiveChecks(lead: Lead) {
  const dependencies = await Promise.all(duplicateDependencies.map(async dependency => ({
    label: dependency.label,
    blocked: (await duplicateDependencyQuery(dependency, lead.$id)).documents.length > 0,
  })));
  return [{ label: "Next follow-up date", blocked: Boolean(lead.nextFollowUp) }, ...dependencies];
}

async function duplicateMergePlan(source: Lead, retained: Lead) {
  const rows = await Promise.all([...duplicateDependencies, ...historicalDependencies].map(async dependency => {
    const [before, after] = await Promise.all([
      duplicateDependencyQuery(dependency, source.$id),
      duplicateDependencyQuery(dependency, retained.$id),
    ]);
    return { label: dependency.label, guidance: dependency.guidance, sourceCount: before.total, retainedCount: after.total };
  }));
  return {
    rows,
    sourceFollowUp: Boolean(source.nextFollowUp),
    retainedFollowUp: Boolean(retained.nextFollowUp),
    differentCounselors: (source.owner || "") !== (retained.owner || ""),
    differentTeams: (source.teamId || "") !== (retained.teamId || ""),
  };
}

function taskMoveBlocker(source: Lead, retained: Lead, checks: Awaited<ReturnType<typeof duplicateArchiveChecks>>) {
  if (!source.owner || source.owner !== retained.owner || (source.teamId || "") !== (retained.teamId || "")) {
    return "Both enquiries must have the same assigned counselor and team.";
  }
  if (closedLeadStages.includes(retained.stage)) return "Retain an enquiry that is still open.";
  if (checks.some(check => check.blocked && check.label !== openFollowUpLabel)) {
    return "Resolve the other linked work before moving follow-ups.";
  }
  return null;
}

export async function moveDuplicateTask(staff: Staff, sourceId: string, form: FormData) {
  allow(staff.active && !staff.revocationPending && canManage(staff));
  const retainedId = field(form, "retainedEnquiry", 36);
  const taskId = field(form, "taskId", 36);
  const reason = field(form, "reason", 2000);
  const sourceVersion = field(form, "version");
  const retainedVersion = field(form, "targetVersion");
  const taskVersion = field(form, "taskVersion");
  if (sourceId === retainedId || ![sourceId, retainedId, taskId].every(id => enquiryIdPattern.test(id)) ||
      ![sourceVersion, retainedVersion, taskVersion].every(version => /^[1-9][0-9]*$/.test(version)) || !reason) {
    throw new Response("Select an open follow-up and enter a reason.", { status: 400 });
  }
  const [first, second] = [sourceId, retainedId].sort();
  return serialized(`lead:${first}`, () => serialized(`lead:${second}`, () => serialized(staffAccessLock, async () => {
    const actor = await getDocument<Staff>("staff", staff.$id);
    allow(actor.active && !actor.revocationPending && canManage(actor));
    const [source, retained, task] = await Promise.all([
      leadFor(actor, sourceId), leadFor(actor, retainedId), getDocument<Task>("tasks", taskId).catch(error => {
        if (error instanceof AppwriteError && error.status === 404) throw new Response("Follow-up not found.", { status: 404 });
        throw error;
      }),
    ]);
    requireDuplicatePair(source, retained);
    if (String(source.version) !== sourceVersion || String(retained.version) !== retainedVersion ||
        String(task.version) !== taskVersion || task.leadId !== sourceId || task.owner !== source.owner || task.status !== "Open") {
      throw new Response("The enquiries or follow-up changed. Refresh before moving it.", { status: 409 });
    }
    if(task.caseId)throw new Response('This follow-up is linked to an application. Its application and follow-ups require a coordinated move.',{status:409});
    if(task.title==='Review enquiry: no recent recorded CRM activity'){
      let origin:Activity|null;try{origin=await getDocument<Activity>('activities',taskId);}catch(error){if(error instanceof AppwriteError&&error.status===404)origin=null;else throw error;}
      if(origin?.event==='Inactivity review task created'||origin?.event==='Inactivity review task requested')throw new Response('This inactivity review is tied to the original enquiry activity. Resolve it before moving duplicate work.',{status:409});
    }
    const blocker = taskMoveBlocker(source, retained, await duplicateArchiveChecks(source));
    if (blocker) throw new Response(blocker, { status: 409 });
    const assignee = await getDocument<Staff>("staff", source.owner);
    allow(assignee.active && !assignee.revocationPending && canUseCRM(assignee) && !isRestrictedManager(assignee));
    if(process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED==="true"){const {requireNextAction}=await import("./next-action.server");await requireNextAction(source,{taskId});}
    const changes = { leadId: retainedId, version: task.version + 1 };
    const details = { reason, taskId, before: { leadId: sourceId, version: task.version }, after: changes };
    let event;
    try { event = await audit(actor, sourceId, "lead", "Duplicate follow-up move requested", { ...details, state: "pending" }); }
    catch (error) {
      if (definitiveWriteRejection(error)) throw error;
      throw new UnconfirmedMutation("The follow-up move audit could not be confirmed. Ask an administrator to reconcile it.");
    }
    try {
      await updateDocument<Task>("tasks", taskId, changes);
    } catch (error) {
      if (definitiveWriteRejection(error)) throw error;
      throw new UnconfirmedMutation("The follow-up move could not be confirmed. Ask an administrator to reconcile it.");
    }
    try {
      await updateDocument("activities", event.$id, {
        event: "Duplicate follow-up moved", details: JSON.stringify({ ...details, state: "completed" }),
      });
    } catch {
      throw new UnconfirmedMutation("The follow-up moved but its audit could not be confirmed. Ask an administrator to reconcile it.");
    }
  })));
}

type DuplicateConsultation = { $id: string; leadId: string; counselor: string; counselorName: string; destination: string; heldOn: string };

export async function moveDuplicateConsultation(staff: Staff, sourceId: string, form: FormData) {
  if (process.env.CRM_DUPLICATE_CONSULTATION_MOVE_ENABLED !== "true") throw new Response("Consultation movement is not enabled.", { status: 404 });
  allow(staff.active && !staff.revocationPending && canManage(staff));
  const retainedId = field(form, "retainedEnquiry", 36), consultationId = field(form, "consultationId", 36), reason = field(form, "reason", 2000);
  const sourceVersion = field(form, "version"), retainedVersion = field(form, "targetVersion");
  if (sourceId === retainedId || ![sourceId, retainedId, consultationId].every(id => enquiryIdPattern.test(id)) ||
      ![sourceVersion, retainedVersion].every(version => /^[1-9][0-9]*$/.test(version)) || !reason) {
    throw new Response("Choose a consultation and enter a reason.", { status: 400 });
  }
  const [first, second] = [sourceId, retainedId].sort();
  return serialized(`lead:${first}`, () => serialized(`lead:${second}`, () => serialized(staffAccessLock, async () => {
    const actor = await getDocument<Staff>("staff", staff.$id);
    allow(actor.active && !actor.revocationPending && canManage(actor));
    const [source, retained, consultation] = await Promise.all([
      leadFor(actor, sourceId), leadFor(actor, retainedId), getDocument<DuplicateConsultation>("consultations", consultationId),
    ]);
    requireDuplicatePair(source, retained);
    if (String(source.version) !== sourceVersion || String(retained.version) !== retainedVersion || consultation.leadId !== sourceId) {
      throw new Response("The enquiries or consultation changed. Refresh before moving it.", { status: 409 });
    }
    if (!source.owner || source.owner !== retained.owner || (source.teamId || "") !== (retained.teamId || "") || closedLeadStages.includes(retained.stage)) {
      throw new Response("Both enquiries need the same counselor and team, and the retained enquiry must be open.", { status: 409 });
    }
    const details = { reason, consultationId, before: { leadId: sourceId }, after: { leadId: retainedId } };
    let event;
    try { event = await audit(actor, sourceId, "lead", "Duplicate consultation move requested", { ...details, state: "pending" }); }
    catch (error) { if (definitiveWriteRejection(error)) throw error; throw new UnconfirmedMutation("The consultation move audit could not be confirmed. Ask an administrator to reconcile it."); }
    try { await updateDocument("consultations", consultationId, { leadId: retainedId }); }
    catch (error) { if (definitiveWriteRejection(error)) throw error; throw new UnconfirmedMutation("The consultation move could not be confirmed. Ask an administrator to reconcile it."); }
    try { await updateDocument("activities", event.$id, { event: "Duplicate consultation moved", details: JSON.stringify({ ...details, state: "completed" }) }); }
    catch { throw new UnconfirmedMutation("The consultation moved but its audit could not be confirmed. Ask an administrator to reconcile it."); }
  })));
}

type DuplicateApplication = { $id: string; leadId: string; owner: string; version: number; kind: string; institution: string; course: string; stage: string };

async function hasCaseFollowUps(leadId:string,caseId:string){
 let cursor='';let scanned=0;
 do{const filters=[query('equal','leadId',[leadId]),query('orderAsc','$id'),query('limit',undefined,[100]),...(cursor?[query('cursorAfter',undefined,[cursor])]:[])];const {documents}=await listDocuments<Task>('tasks',filters);if(documents.some(task=>task.caseId===caseId))return true;scanned+=documents.length;if(documents.length<100)return false;const next=documents[documents.length-1].$id;if(!next||next===cursor||scanned>=1000)throw new Response('Too many follow-ups to verify this move. Contact an administrator.',{status:503});cursor=next;}while(true);
}
// Caller holds both enquiry locks and the staff lock. A partial write retains all three for operator reconciliation.
async function moveLinkedCaseFollowUps(actor:Staff,sourceId:string,retainedId:string,application:DuplicateApplication,reason:string){
 const rows:Task[]=[];let cursor='';let scanned=0;
 do{
  const {documents}=await listDocuments<Task>('tasks',[query('equal','leadId',[sourceId]),query('orderAsc','$id'),query('limit',undefined,[100]),...(cursor?[query('cursorAfter',undefined,[cursor])]:[])]);
  rows.push(...documents.filter(task=>task.caseId===application.$id));scanned+=documents.length;
  if(rows.length>100||scanned>=1000&&documents.length===100)throw new Response('Too many follow-ups for a coordinated move. Ask an administrator to reconcile this application.',{status:409});
  if(documents.length<100)break;const next=documents[documents.length-1].$id;if(!next||next===cursor)throw new Response('Follow-up scan could not be completed.',{status:503});cursor=next;
 }while(true);
 if(!rows.length)throw new Response('Application follow-ups changed. Refresh.',{status:409});
 const byId=new Map(rows.map(task=>[task.$id,task]));
 const journals:{id:string;details:string}[]=[];
 for(const task of rows){
  if(!Number.isSafeInteger(task.version)||task.version<1||task.version>=Number.MAX_SAFE_INTEGER||task.status===pendingRecurrenceStatus)throw new Response('A follow-up needs reconciliation before moving this application.',{status:409});
  if(task.recurrenceParent){const parent=byId.get(task.recurrenceParent);if(!parent||parent.recurrenceNext!==task.$id||task.recurrenceParentVersion!==parent.version)throw new Response('Recurring follow-up history needs reconciliation before moving.',{status:409});}
  if(!task.recurrenceNext)continue;
  const child=byId.get(task.recurrenceNext);if(!child||child.recurrenceParent!==task.$id||child.recurrenceParentVersion!==task.version||task.status!=='Completed')throw new Response('Recurring follow-up history needs reconciliation before moving.',{status:409});
  const journal=await getDocument<Activity>('activities',child.$id).catch(()=>null);let saved:Record<string,unknown>;
  try{saved=JSON.parse(journal?.details||'');}catch{throw new Response('Recurring follow-up journal needs reconciliation.',{status:409});}
  const savedChild=saved.child as Record<string,unknown>|undefined;
  if(!journal||journal.entityType!=='lead'||journal.entityId!==sourceId||journal.event!=='Recurring follow-up completed'||saved.parentId!==task.$id||saved.childId!==child.$id||saved.parentVersion!==task.version-1||!savedChild||savedChild.leadId!==sourceId||savedChild.recurrenceParentVersion!==task.version)throw new Response('Recurring follow-up journal needs reconciliation.',{status:409});
  const history=Array.isArray(saved.relocations)?saved.relocations:[];if(history.length>=20)throw new Response('Recurring follow-up history needs administrator review.',{status:409});
  const details=JSON.stringify({...saved,parentVersion:task.version,child:{...savedChild,leadId:retainedId,recurrenceParentVersion:task.version+1},relocations:[...history,{from:sourceId,to:retainedId,parentVersion:task.version-1}]});
  if(details.length>60000)throw new Response('Recurring follow-up journal is too large to move safely.',{status:409});journals.push({id:journal.$id,details});
 }
 if(process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED==='true'){const {requireNextAction}=await import('./next-action.server');const source=await getDocument<Lead>('leads',sourceId);await requireNextAction(source,{taskIds:rows.map(task=>task.$id)});}
 const details={reason,applicationId:application.$id,sourceId,retainedId,caseVersion:application.version,tasks:rows.map(task=>({id:task.$id,version:task.version,recurrenceParentVersion:task.recurrenceParentVersion||0})),journals:journals.map(j=>j.id)};
 let event:Activity;try{event=await audit(actor,sourceId,'lead','Coordinated application move requested',{...details,state:'pending'});}catch(error){if(definitiveWriteRejection(error))throw error;throw new UnconfirmedMutation('The coordinated move audit could not be confirmed. Ask an administrator to reconcile it.');}
 try{
  for(const task of rows)await updateDocument('tasks',task.$id,{leadId:retainedId,version:task.version+1,...(task.recurrenceParent?{recurrenceParentVersion:task.recurrenceParentVersion!+1}:{})});
  for(const journal of journals)await updateDocument('activities',journal.id,{entityId:retainedId,details:journal.details});
  await updateDocument('cases',application.$id,{leadId:retainedId,version:application.version+1});
  await updateDocument('activities',event.$id,{event:'Coordinated application moved',details:JSON.stringify({...details,state:'completed'})});
 }catch{throw new UnconfirmedMutation('The coordinated application move may be partial. Keep its locks and ask an administrator to reconcile the recorded application, tasks and journals.');}
}
export async function moveDuplicateApplication(staff: Staff, sourceId: string, form: FormData) {
  if (process.env.CRM_DUPLICATE_APPLICATION_MOVE_ENABLED !== "true") throw new Response("Application movement is not enabled.", { status: 404 });
  allow(staff.active && !staff.revocationPending && canManage(staff));
  const retainedId = field(form, "retainedEnquiry", 36), applicationId = field(form, "applicationId", 36), reason = field(form, "reason", 2000);
  const sourceVersion = field(form, "version"), retainedVersion = field(form, "targetVersion"), applicationVersion = field(form, "applicationVersion");
  if (sourceId === retainedId || ![sourceId, retainedId, applicationId].every(id => enquiryIdPattern.test(id)) ||
      ![sourceVersion, retainedVersion, applicationVersion].every(version => /^[1-9][0-9]*$/.test(version) && Number.isSafeInteger(Number(version))) || !reason) {
    throw new Response("Choose a current application and enter a reason.", { status: 400 });
  }
  const [first, second] = [sourceId, retainedId].sort();
  return serialized(`lead:${first}`, () => serialized(`lead:${second}`, () => serialized(staffAccessLock, async () => {
    const actor = await getDocument<Staff>("staff", staff.$id);
    allow(actor.active && !actor.revocationPending && canManage(actor));
    const [source, retained, application] = await Promise.all([
      leadFor(actor, sourceId), leadFor(actor, retainedId), getDocument<DuplicateApplication>("cases", applicationId),
    ]);
    requireDuplicatePair(source, retained);
    if (String(source.version) !== sourceVersion || String(retained.version) !== retainedVersion || application.leadId !== sourceId || String(application.version) !== applicationVersion || application.version >= Number.MAX_SAFE_INTEGER) {
      throw new Response("The enquiries or application changed. Refresh before moving it.", { status: 409 });
    }
    if (!source.owner || source.owner !== retained.owner || application.owner !== source.owner || (source.teamId || "") !== (retained.teamId || "") || closedLeadStages.includes(retained.stage)) {
      throw new Response("Both enquiries and the application need the same counselor and team, and the retained enquiry must be open.", { status: 409 });
    }
    if(await hasCaseFollowUps(sourceId,applicationId)){
      if(process.env.CRM_DUPLICATE_CASE_TASK_MOVE_ENABLED!=='true')throw new Response('This application has linked follow-ups and requires a coordinated move.',{status:409});
      await moveLinkedCaseFollowUps(actor,sourceId,retainedId,application,reason);return;
    }
    const changes = { leadId: retainedId, version: application.version + 1 };
    const details = { reason, applicationId, before: { leadId: sourceId, version: application.version }, after: changes };
    let event;
    try { event = await audit(actor, sourceId, "lead", "Duplicate application move requested", { ...details, state: "pending" }); }
    catch (error) { if (definitiveWriteRejection(error)) throw error; throw new UnconfirmedMutation("The application move audit could not be confirmed. Ask an administrator to reconcile it."); }
    try { await updateDocument("cases", applicationId, changes); }
    catch (error) { if (definitiveWriteRejection(error)) throw error; throw new UnconfirmedMutation("The application move could not be confirmed. Ask an administrator to reconcile it."); }
    try { await updateDocument("activities", event.$id, { event: "Duplicate application moved", details: JSON.stringify({ ...details, state: "completed" }) }); }
    catch { throw new UnconfirmedMutation("The application moved but its audit could not be confirmed. Ask an administrator to reconcile it."); }
  })));
}

type DuplicateAppointment = { $id: string; leadId: string; owner: string; version: number; title: string; startsAt: string; status: string };

export async function moveDuplicateAppointment(staff: Staff, sourceId: string, form: FormData) {
  if (process.env.CRM_DUPLICATE_APPOINTMENT_MOVE_ENABLED !== "true") throw new Response("Appointment movement is not enabled.", { status: 404 });
  allow(staff.active && !staff.revocationPending && canManage(staff));
  const retainedId = field(form, "retainedEnquiry", 36), appointmentId = field(form, "appointmentId", 36), reason = field(form, "reason", 2000);
  const sourceVersion = field(form, "version"), retainedVersion = field(form, "targetVersion"), appointmentVersion = field(form, "appointmentVersion");
  if (sourceId === retainedId || ![sourceId, retainedId, appointmentId].every(id => enquiryIdPattern.test(id)) ||
      ![sourceVersion, retainedVersion, appointmentVersion].every(version => /^[1-9][0-9]*$/.test(version) && Number.isSafeInteger(Number(version))) || !reason) {
    throw new Response("Choose a current appointment and enter a reason.", { status: 400 });
  }
  const [first, second] = [sourceId, retainedId].sort();
  return serialized(`lead:${first}`, () => serialized(`lead:${second}`, () => serialized(staffAccessLock, () => serialized(appointmentCalendarLock, async () => {
    const actor = await getDocument<Staff>("staff", staff.$id);
    allow(actor.active && !actor.revocationPending && canManage(actor));
    const [source, retained, appointment] = await Promise.all([
      leadFor(actor, sourceId), leadFor(actor, retainedId), getDocument<DuplicateAppointment>("appointments", appointmentId),
    ]);
    requireDuplicatePair(source, retained);
    if (String(source.version) !== sourceVersion || String(retained.version) !== retainedVersion || appointment.leadId !== sourceId || String(appointment.version) !== appointmentVersion || appointment.version >= Number.MAX_SAFE_INTEGER) {
      throw new Response("The enquiries or appointment changed. Refresh before moving it.", { status: 409 });
    }
    if (!source.owner || source.owner !== retained.owner || appointment.owner !== source.owner || (source.teamId || "") !== (retained.teamId || "") || closedLeadStages.includes(retained.stage)) {
      throw new Response("Both enquiries and the appointment need the same counselor and team, and the retained enquiry must be open.", { status: 409 });
    }
    if(process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED==="true"){const {requireNextAction}=await import("./next-action.server");await requireNextAction(source,{appointmentId});}
    const changes = { leadId: retainedId, version: appointment.version + 1 };
    const details = { reason, appointmentId, before: { leadId: sourceId, version: appointment.version }, after: changes };
    let event;
    try { event = await audit(actor, sourceId, "lead", "Duplicate appointment move requested", { ...details, state: "pending" }); }
    catch (error) { if (definitiveWriteRejection(error)) throw error; throw new UnconfirmedMutation("The appointment move audit could not be confirmed. Ask an administrator to reconcile it."); }
    try { await updateDocument("appointments", appointmentId, changes); }
    catch (error) { if (definitiveWriteRejection(error)) throw error; throw new UnconfirmedMutation("The appointment move could not be confirmed. Ask an administrator to reconcile it."); }
    try { await updateDocument("activities", event.$id, { event: "Duplicate appointment moved", details: JSON.stringify({ ...details, state: "completed" }) }); }
    catch { throw new UnconfirmedMutation("The appointment moved but its audit could not be confirmed. Ask an administrator to reconcile it."); }
  }))));
}

type DuplicateDocument = { $id: string; leadId: string; name: string; category: string; status: string; scannedAt?: string; reviewVersion?: number };

export async function moveDuplicateDocument(staff: Staff, sourceId: string, form: FormData) {
  if (process.env.CRM_DUPLICATE_DOCUMENT_MOVE_ENABLED !== "true") throw new Response("Document movement is not enabled.", { status: 404 });
  allow(staff.active && !staff.revocationPending && canManage(staff));
  const retainedId = field(form, "retainedEnquiry", 36), documentId = field(form, "documentId", 36), reason = field(form, "reason", 2000);
  const sourceVersion = field(form, "version"), retainedVersion = field(form, "targetVersion"), documentVersion = field(form, "documentVersion");
  if (sourceId === retainedId || ![sourceId, retainedId, documentId].every(id => enquiryIdPattern.test(id)) ||
      ![sourceVersion, retainedVersion].every(version => /^[1-9][0-9]*$/.test(version) && Number.isSafeInteger(Number(version))) ||
      !/^(0|[1-9][0-9]*)$/.test(documentVersion) || !Number.isSafeInteger(Number(documentVersion)) || !reason) {
    throw new Response("Choose a current document and enter a reason.", { status: 400 });
  }
  const [first, second] = [sourceId, retainedId].sort();
  return serialized(`lead:${first}`, () => serialized(`lead:${second}`, () => serialized(staffAccessLock, async () => {
    const actor = await getDocument<Staff>("staff", staff.$id);
    allow(actor.active && !actor.revocationPending && canManage(actor));
    const [source, retained, document] = await Promise.all([
      leadFor(actor, sourceId), leadFor(actor, retainedId), getDocument<DuplicateDocument>("documents", documentId),
    ]);
    requireDuplicatePair(source, retained);
    const version = document.reviewVersion ?? 0;
    if (String(source.version) !== sourceVersion || String(retained.version) !== retainedVersion || document.leadId !== sourceId || String(version) !== documentVersion || !Number.isSafeInteger(version) || version < 0 || version >= Number.MAX_SAFE_INTEGER) {
      throw new Response("The enquiries or document changed. Refresh before moving it.", { status: 409 });
    }
    if (!source.owner || source.owner !== retained.owner || (source.teamId || "") !== (retained.teamId || "") || closedLeadStages.includes(retained.stage)) {
      throw new Response("Both enquiries need the same counselor and team, and the retained enquiry must be open.", { status: 409 });
    }
    if(process.env.CRM_DOCUMENT_VERSIONING_ENABLED==="true"){const {documentHasVersionLink}=await import('./document-version-store.server');if(await documentHasVersionLink(sourceId,documentId))throw new Response('Linked document versions must remain together. Review the version history before moving.',{status:409});}
    const changes = { leadId: retainedId, reviewVersion: version + 1 };
    const details = { reason, documentId, before: { leadId: sourceId, reviewVersion: version }, after: changes };
    let event;
    try { event = await audit(actor, sourceId, "lead", "Duplicate document move requested", { ...details, state: "pending" }); }
    catch (error) { if (definitiveWriteRejection(error)) throw error; throw new UnconfirmedMutation("The document move audit could not be confirmed. Ask an administrator to reconcile it."); }
    try { await updateDocument("documents", documentId, changes); }
    catch (error) { if (definitiveWriteRejection(error)) throw error; throw new UnconfirmedMutation("The document move could not be confirmed. Ask an administrator to reconcile it."); }
    try { await updateDocument("activities", event.$id, { event: "Duplicate document moved", details: JSON.stringify({ ...details, state: "completed" }) }); }
    catch { throw new UnconfirmedMutation("The document moved but its audit could not be confirmed. Ask an administrator to reconcile it."); }
  })));
}

export async function repointDuplicateReference(staff: Staff, sourceId: string, form: FormData) {
  if (process.env.CRM_DUPLICATE_REFERENCE_MOVE_ENABLED !== "true") throw new Response("Duplicate reference movement is not enabled.", { status: 404 });
  allow(staff.active && !staff.revocationPending && canManage(staff));
  const retainedId = field(form, "retainedEnquiry", 36), referenceId = field(form, "referenceId", 36), reason = field(form, "reason", 2000);
  const sourceVersion = field(form, "version"), retainedVersion = field(form, "targetVersion"), referenceVersion = field(form, "referenceVersion");
  if (new Set([sourceId, retainedId, referenceId]).size !== 3 || ![sourceId, retainedId, referenceId].every(id => enquiryIdPattern.test(id)) ||
      ![sourceVersion, retainedVersion, referenceVersion].every(version => /^[1-9][0-9]*$/.test(version) && Number.isSafeInteger(Number(version))) || !reason) {
    throw new Response("Choose a current duplicate reference and enter a reason.", { status: 400 });
  }
  const [first, second, third] = [sourceId, retainedId, referenceId].sort();
  return serialized(`lead:${first}`, () => serialized(`lead:${second}`, () => serialized(`lead:${third}`, () => serialized(staffAccessLock, async () => {
    const actor = await getDocument<Staff>("staff", staff.$id);
    allow(actor.active && !actor.revocationPending && canManage(actor));
    const [source, retained, reference] = await Promise.all([leadFor(actor, sourceId), leadFor(actor, retainedId), leadFor(actor, referenceId)]);
    requireDuplicatePair(source, retained);
    if (String(source.version) !== sourceVersion || String(retained.version) !== retainedVersion || String(reference.version) !== referenceVersion || reference.version >= Number.MAX_SAFE_INTEGER || reference.duplicateOf !== sourceId || reference.stage !== "Archived") {
      throw new Response("The enquiries or reference changed. Refresh before moving it.", { status: 409 });
    }
    if (!source.owner || source.owner !== retained.owner || source.owner !== reference.owner || (source.teamId || "") !== (retained.teamId || "") || (source.teamId || "") !== (reference.teamId || "") || closedLeadStages.includes(retained.stage) ||
        reference.contactGroup !== source.contactGroup || reference.service.trim().toLowerCase() !== source.service.trim().toLowerCase() || reference.country.trim().toLowerCase() !== source.country.trim().toLowerCase()) {
      throw new Response("All enquiries must have matching contact, service, destination, counselor and team, and the retained enquiry must be open.", { status: 409 });
    }
    const changes = { duplicateOf: retainedId, version: reference.version + 1 };
    const details = { reason, referenceId, before: { duplicateOf: sourceId, version: reference.version }, after: changes };
    let event;
    try { event = await audit(actor, referenceId, "lead", "Duplicate reference move requested", { ...details, state: "pending" }); }
    catch (error) { if (definitiveWriteRejection(error)) throw error; throw new UnconfirmedMutation("The reference move audit could not be confirmed. Ask an administrator to reconcile it."); }
    try { await updateDocument("leads", referenceId, changes); }
    catch (error) { if (definitiveWriteRejection(error)) throw error; throw new UnconfirmedMutation("The reference move could not be confirmed. Ask an administrator to reconcile it."); }
    try { await updateDocument("activities", event.$id, { event: "Duplicate reference moved", details: JSON.stringify({ ...details, state: "completed" }) }); }
    catch { throw new UnconfirmedMutation("The reference moved but its audit could not be confirmed. Ask an administrator to reconcile it."); }
  }))));
}

export async function reconcileDuplicateFollowUp(staff: Staff, sourceId: string, form: FormData) {
  if (process.env.CRM_DUPLICATE_FOLLOWUP_DATE_ENABLED !== "true") throw new Response("Follow-up date reconciliation is not enabled.", { status: 404 });
  allow(staff.active && !staff.revocationPending && canManage(staff));
  const retainedId = field(form, "retainedEnquiry", 36), reason = field(form, "reason", 2000), choice = field(form, "dateChoice", 20);
  const sourceVersion = field(form, "version"), retainedVersion = field(form, "targetVersion");
  if (sourceId === retainedId || ![sourceId, retainedId].every(id => enquiryIdPattern.test(id)) ||
      ![sourceVersion, retainedVersion].every(version => /^[1-9][0-9]*$/.test(version) && Number.isSafeInteger(Number(version))) || !["source", "retained"].includes(choice) || !reason) {
    throw new Response("Choose a follow-up date and enter a reason.", { status: 400 });
  }
  const [first, second] = [sourceId, retainedId].sort();
  return serialized(`lead:${first}`, () => serialized(`lead:${second}`, () => serialized(staffAccessLock, async () => {
    const actor = await getDocument<Staff>("staff", staff.$id);
    allow(actor.active && !actor.revocationPending && canManage(actor));
    const [source, retained] = await Promise.all([leadFor(actor, sourceId), leadFor(actor, retainedId)]);
    requireDuplicatePair(source, retained);
    if (String(source.version) !== sourceVersion || String(retained.version) !== retainedVersion || source.version >= Number.MAX_SAFE_INTEGER || retained.version >= Number.MAX_SAFE_INTEGER) {
      throw new Response("The enquiries changed. Refresh before reconciling dates.", { status: 409 });
    }
    if (!source.owner || source.owner !== retained.owner || (source.teamId || "") !== (retained.teamId || "") || closedLeadStages.includes(retained.stage)) {
      throw new Response("Both enquiries need the same counselor and team, and the retained enquiry must be open.", { status: 409 });
    }
    if (!source.nextFollowUp || (choice === "retained" && !retained.nextFollowUp)) throw new Response("Choose an existing follow-up date.", { status: 409 });
    dateField(source.nextFollowUp); if (retained.nextFollowUp) dateField(retained.nextFollowUp);
    const selected = choice === "source" ? source.nextFollowUp : retained.nextFollowUp;
    const targetChanges = selected !== (retained.nextFollowUp || "") ? { nextFollowUp: selected, version: retained.version + 1 } : null;
    const sourceChanges = { nextFollowUp: "", version: source.version + 1 };
    if(process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED==="true"){const {requireNextAction}=await import("./next-action.server");await requireNextAction({...source,...sourceChanges});await requireNextAction({...retained,...targetChanges});}
    const details = { reason, retainedId, choice, before: { source: source.nextFollowUp, retained: retained.nextFollowUp || "" }, after: { source: sourceChanges, retained: targetChanges } };
    let event;
    try { event = await audit(actor, sourceId, "lead", "Duplicate follow-up date reconciliation requested", { ...details, state: "pending" }); }
    catch (error) { if (definitiveWriteRejection(error)) throw error; throw new UnconfirmedMutation("The follow-up date audit could not be confirmed. Ask an administrator to reconcile it."); }
    if (targetChanges) {
      try { await updateDocument("leads", retainedId, targetChanges); }
      catch (error) { if (definitiveWriteRejection(error)) throw error; throw new UnconfirmedMutation("The retained follow-up date could not be confirmed. Ask an administrator to reconcile it."); }
    }
    try { await updateDocument("leads", sourceId, sourceChanges); }
    catch (error) {
      if (!targetChanges && definitiveWriteRejection(error)) throw error;
      throw new UnconfirmedMutation("The follow-up dates may be partly reconciled. Ask an administrator to check both enquiries before retrying.");
    }
    try { await updateDocument("activities", event.$id, { event: "Duplicate follow-up date reconciled", details: JSON.stringify({ ...details, state: "completed" }) }); }
    catch { throw new UnconfirmedMutation("The follow-up dates changed but their audit could not be confirmed. Ask an administrator to reconcile them."); }
  })));
}

export async function reconcileDuplicatePriority(staff: Staff, sourceId: string, form: FormData) {
  if (process.env.CRM_DUPLICATE_FIELD_REVIEW_ENABLED !== "true") throw new Response("Duplicate field review is not enabled.", { status: 404 });
  allow(staff.active && !staff.revocationPending && canManage(staff));
  const retainedId = field(form, "retainedEnquiry", 36), reason = field(form, "reason", 2000), choice = field(form, "priorityChoice", 20);
  const sourceVersion = field(form, "version"), retainedVersion = field(form, "targetVersion");
  if (sourceId === retainedId || ![sourceId, retainedId].every(id => enquiryIdPattern.test(id)) ||
      ![sourceVersion, retainedVersion].every(version => /^[1-9][0-9]*$/.test(version) && Number.isSafeInteger(Number(version))) || !["source", "retained"].includes(choice) || !reason) {
    throw new Response("Choose a priority and enter a reason.", { status: 400 });
  }
  const [first, second] = [sourceId, retainedId].sort();
  return serialized(`lead:${first}`, () => serialized(`lead:${second}`, () => serialized(staffAccessLock, async () => {
    const actor = await getDocument<Staff>("staff", staff.$id);
    allow(actor.active && !actor.revocationPending && canManage(actor));
    const [source, retained] = await Promise.all([leadFor(actor, sourceId), leadFor(actor, retainedId)]);
    requireDuplicatePair(source, retained);
    if (String(source.version) !== sourceVersion || String(retained.version) !== retainedVersion || retained.version >= Number.MAX_SAFE_INTEGER) throw new Response("The enquiries changed. Refresh before reconciling priority.", { status: 409 });
    if (!source.owner || source.owner !== retained.owner || (source.teamId || "") !== (retained.teamId || "") || closedLeadStages.includes(retained.stage)) throw new Response("Both enquiries need the same counselor and team, and the retained enquiry must be open.", { status: 409 });
    if (!priorities.some(value => value === source.priority) || !priorities.some(value => value === retained.priority)) throw new Response("Review invalid priorities before continuing.", { status: 409 });
    const selected = choice === "source" ? source.priority : retained.priority;
    const changes = selected === retained.priority ? null : { priority: selected, version: retained.version + 1 };
    const details = { reason, retainedId, choice, before: { sourcePriority: source.priority, retainedPriority: retained.priority, retainedVersion: retained.version }, after: changes };
    let event;
    try { event = await audit(actor, sourceId, "lead", "Duplicate priority reconciliation requested", { ...details, state: "pending" }); }
    catch (error) { if (definitiveWriteRejection(error)) throw error; throw new UnconfirmedMutation("The priority audit could not be confirmed. Ask an administrator to reconcile it."); }
    if (changes) try { await updateDocument("leads", retainedId, changes); }
    catch (error) { if (definitiveWriteRejection(error)) throw error; throw new UnconfirmedMutation("The retained priority could not be confirmed. Ask an administrator to reconcile it."); }
    try { await updateDocument("activities", event.$id, { event: "Duplicate priority reconciled", details: JSON.stringify({ ...details, state: "completed" }) }); }
    catch { throw new UnconfirmedMutation("The priority decision was recorded but its audit could not be confirmed. Ask an administrator to reconcile it."); }
  })));
}

export async function reconcileDuplicateStage(staff: Staff, sourceId: string, form: FormData) {
  if (process.env.CRM_DUPLICATE_FIELD_REVIEW_ENABLED !== "true" || process.env.CRM_DUPLICATE_STAGE_REVIEW_ENABLED !== "true") throw new Response("Duplicate field review is not enabled.", { status: 404 });
  allow(staff.active && !staff.revocationPending && canManage(staff));
  const retainedId = field(form, "retainedEnquiry", 36), reason = field(form, "reason", 2000), choice = field(form, "stageChoice", 20);
  const sourceVersion = field(form, "version"), retainedVersion = field(form, "targetVersion");
  if (sourceId === retainedId || ![sourceId, retainedId].every(id => enquiryIdPattern.test(id)) ||
      ![sourceVersion, retainedVersion].every(version => /^[1-9][0-9]*$/.test(version) && Number.isSafeInteger(Number(version))) || !["source", "retained"].includes(choice) || !reason) {
    throw new Response("Choose a stage and enter a reason.", { status: 400 });
  }
  const [first, second] = [sourceId, retainedId].sort();
  return serialized(`lead:${first}`, () => serialized(`lead:${second}`, () => serialized(staffAccessLock, async () => {
    const actor = await getDocument<Staff>("staff", staff.$id);
    allow(actor.active && !actor.revocationPending && canManage(actor));
    const [source, retained] = await Promise.all([leadFor(actor, sourceId), leadFor(actor, retainedId)]);
    requireDuplicatePair(source, retained);
    if (String(source.version) !== sourceVersion || String(retained.version) !== retainedVersion || retained.version >= Number.MAX_SAFE_INTEGER) throw new Response("The enquiries changed. Refresh before reconciling stage.", { status: 409 });
    if (!source.owner || source.owner !== retained.owner || (source.teamId || "") !== (retained.teamId || "") || [...closedLeadStages, "Converted", "converted"].includes(retained.stage) || [...closedLeadStages, "Converted", "converted"].includes(source.stage)) throw new Response("Both enquiries need the same counselor and team, and both enquiries must be open and unconverted.", { status: 409 });
    if (!stages.some(value => value === source.stage) || !stages.some(value => value === retained.stage)) throw new Response("Review invalid stages before continuing.", { status: 409 });
    const selected = choice === "source" ? source.stage : retained.stage;
    const changes = selected === retained.stage ? null : { stage: selected, version: retained.version + 1, ...(retained.intakeRouting === "pending" && selected !== "New" ? { intakeRouting: "" } : {}) };
    const details = { reason, retainedId, choice, before: { sourceStage: source.stage, retainedStage: retained.stage, retainedVersion: retained.version }, after: changes };
    const commit = async () => {
    if (changes && process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED === "true") { const { assignmentNextAction } = await import("./next-action.server"); await assignmentNextAction(retained, {...retained,...changes}); }
    let event;
    try { event = await audit(actor, sourceId, "lead", "Duplicate stage reconciliation requested", { ...details, state: "pending" }); }
    catch (error) { if (definitiveWriteRejection(error)) throw error; throw new UnconfirmedMutation("The stage audit could not be confirmed. Ask an administrator to reconcile it."); }
    if (changes) try { await updateDocument("leads", retainedId, changes); }
    catch (error) { if (definitiveWriteRejection(error)) throw error; throw new UnconfirmedMutation("The retained stage could not be confirmed. Ask an administrator to reconcile it."); }
    try { await updateDocument("activities", event.$id, { event: "Duplicate stage reconciled", details: JSON.stringify({ ...details, state: "completed" }) }); }
    catch { throw new UnconfirmedMutation("The stage decision was recorded but its audit could not be confirmed. Ask an administrator to reconcile it."); }
    };
    if (changes && process.env.CRM_CUSTOM_FIELDS_ENABLED === "true") return serialized("custom-fields:definitions", async () => { const { requireCustomFieldsForStage } = await import("./custom-fields.server"); await requireCustomFieldsForStage(retainedId, selected, retained.stage); return commit(); });
    return commit();
  })));
}

export async function previewDuplicate(staff: Staff, sourceId: string, retainedId: string, includePlan = false, requestedPage = 1, requestedConsultationPage = 1, requestedApplicationPage = 1, requestedAppointmentPage = 1, requestedDocumentPage = 1, requestedReferencePage = 1) {
  allow(staff.active && !staff.revocationPending && canManage(staff));
  if (!enquiryIdPattern.test(sourceId) || !enquiryIdPattern.test(retainedId) || sourceId === retainedId) {
    throw new Response("Choose two different enquiries.", { status: 400 });
  }
  const [source, retained] = await Promise.all([leadFor(staff, sourceId), leadFor(staff, retainedId)]);
  requireDuplicatePair(source, retained);
  const summary = ({ $id, name, service, country, stage, version }: Lead) =>
    ({ $id, name, service, country, stage, version });
  const [checks, mergePlan] = await Promise.all([
    duplicateArchiveChecks(source),
    includePlan ? duplicateMergePlan(source, retained) : null,
  ]);
  const readiness = includePlan ? checks.map(check => {
    const entry = ({
      "Next follow-up date": ["date", "CRM_DUPLICATE_FOLLOWUP_DATE_ENABLED"],
      "Existing duplicate references": ["reference", "CRM_DUPLICATE_REFERENCE_MOVE_ENABLED"],
      "Open follow-up tasks": ["task", ""],
      "Pending recurring follow-ups": ["recurrence", "manual"],
      "Applications and cases": ["application", "CRM_DUPLICATE_APPLICATION_MOVE_ENABLED"],
      "Appointments": ["appointment", "CRM_DUPLICATE_APPOINTMENT_MOVE_ENABLED"],
      "Private documents": ["document", "CRM_DUPLICATE_DOCUMENT_MOVE_ENABLED"],
      "Consultations": ["consultation", "CRM_DUPLICATE_CONSULTATION_MOVE_ENABLED"],
    } as Record<string, [string, string]>)[check.label];
    const [kind, flag] = entry || ["unknown", "manual"];
    return { ...check, kind, webEnabled: flag !== "manual" && (!flag || process.env[flag] === "true"), manual: flag === "manual" };
  }) : [];
  const moveBlocker = includePlan ? taskMoveBlocker(source, retained, checks) : null;
  const taskPage = queuePage(String(requestedPage));
  const tasks = includePlan && !moveBlocker && checks.some(check => check.label === openFollowUpLabel && check.blocked)
    ? await listDocuments<Pick<Task, "$id" | "title" | "dueAt" | "version">>("tasks", [
        query("equal", "leadId", [source.$id]), query("equal", "owner", [source.owner]), query("equal", "status", ["Open"]),
        query("orderAsc", "$id"), query("select", undefined, ["$id", "title", "dueAt", "version"]),
        query("limit", undefined, [25]), query("offset", undefined, [(taskPage - 1) * 25]),
      ])
    : null;
  const consultationMoveAvailable = process.env.CRM_DUPLICATE_CONSULTATION_MOVE_ENABLED === "true" && includePlan;
  const consultationBlocker = !source.owner || source.owner !== retained.owner || (source.teamId || "") !== (retained.teamId || "") || closedLeadStages.includes(retained.stage)
    ? "Both enquiries need the same counselor and team, and the retained enquiry must be open." : null;
  const consultationPage = queuePage(String(requestedConsultationPage));
  const consultations = consultationMoveAvailable && !consultationBlocker
    ? await listDocuments<DuplicateConsultation>("consultations", [query("equal", "leadId", [source.$id]), query("orderAsc", "$id"), query("select", undefined, ["$id", "counselorName", "destination", "heldOn"]), query("limit", undefined, [25]), query("offset", undefined, [(consultationPage - 1) * 25])]) : null;
  const applicationMoveAvailable = process.env.CRM_DUPLICATE_APPLICATION_MOVE_ENABLED === "true" && includePlan;
  const applicationPage = queuePage(String(requestedApplicationPage));
  const applications = applicationMoveAvailable && !consultationBlocker
    ? await listDocuments<DuplicateApplication>("cases", [query("equal", "leadId", [source.$id]), query("orderAsc", "$id"), query("select", undefined, ["$id", "owner", "version", "kind", "institution", "course", "stage"]), query("limit", undefined, [25]), query("offset", undefined, [(applicationPage - 1) * 25])]) : null;
  const appointmentMoveAvailable = process.env.CRM_DUPLICATE_APPOINTMENT_MOVE_ENABLED === "true" && includePlan;
  const appointmentPage = queuePage(String(requestedAppointmentPage));
  const appointments = appointmentMoveAvailable && !consultationBlocker
    ? await listDocuments<DuplicateAppointment>("appointments", [query("equal", "leadId", [source.$id]), query("orderAsc", "$id"), query("select", undefined, ["$id", "owner", "version", "title", "startsAt", "status"]), query("limit", undefined, [25]), query("offset", undefined, [(appointmentPage - 1) * 25])]) : null;
  const documentMoveAvailable = process.env.CRM_DUPLICATE_DOCUMENT_MOVE_ENABLED === "true" && includePlan;
  const documentPage = queuePage(String(requestedDocumentPage));
  const documents = documentMoveAvailable && !consultationBlocker
    ? await listDocuments<DuplicateDocument>("documents", [query("equal", "leadId", [source.$id]), query("orderAsc", "$id"), query("select", undefined, ["$id", "name", "category", "status", "scannedAt", "reviewVersion"]), query("limit", undefined, [25]), query("offset", undefined, [(documentPage - 1) * 25])]) : null;
  const referenceMoveAvailable = process.env.CRM_DUPLICATE_REFERENCE_MOVE_ENABLED === "true" && includePlan;
  const referencePage = queuePage(String(requestedReferencePage));
  const references = referenceMoveAvailable && !consultationBlocker
    ? await listDocuments<Lead>("leads", [query("equal", "duplicateOf", [source.$id]), query("orderAsc", "$id"), query("select", undefined, ["$id", "name", "stage", "version"]), query("limit", undefined, [25]), query("offset", undefined, [(referencePage - 1) * 25])]) : null;
  return {
    source: summary(source), retained: summary(retained), checks, readiness, mergePlan, moveBlocker, taskPage, taskTotal: tasks?.total ?? 0,
    movableTasks: tasks?.documents.map(({ $id, title, dueAt, version }) => ({ $id, title, dueAt, version })) ?? [],
    consultationMoveAvailable, consultationBlocker, consultationPage, consultations: consultations?.documents ?? [], consultationTotal: consultations?.total ?? 0,
    applicationMoveAvailable, applicationPage, applications: applications?.documents ?? [], applicationTotal: applications?.total ?? 0,
    appointmentMoveAvailable, appointmentPage, appointments: appointments?.documents ?? [], appointmentTotal: appointments?.total ?? 0,
    documentMoveAvailable, documentPage, documents: documents?.documents ?? [], documentTotal: documents?.total ?? 0,
    referenceMoveAvailable, referencePage, references: references?.documents ?? [], referenceTotal: references?.total ?? 0,
    fieldReview: process.env.CRM_DUPLICATE_FIELD_REVIEW_ENABLED === "true" && includePlan ? {
      source: { name: source.name, email: source.email, phone: source.phone, stage: source.stage, priority: source.priority, attribution: source.source },
      retained: { name: retained.name, email: retained.email, phone: retained.phone, stage: retained.stage, priority: retained.priority, attribution: retained.source },
    } : null,
    stageReviewAvailable: process.env.CRM_DUPLICATE_FIELD_REVIEW_ENABLED === "true" && process.env.CRM_DUPLICATE_STAGE_REVIEW_ENABLED === "true" && includePlan,
    stageReviewBlocker: consultationBlocker || (![source.stage, retained.stage].every(stage => stages.some(valid => valid === stage)) ? "Review invalid stages before continuing." : [source.stage, retained.stage].some(stage => [...closedLeadStages, "Converted", "converted"].includes(stage)) ? "Both enquiries must be open and unconverted to reconcile stages." : null),
    followUpDateAvailable: process.env.CRM_DUPLICATE_FOLLOWUP_DATE_ENABLED === "true" && includePlan,
    sourceFollowUpDate: process.env.CRM_DUPLICATE_FOLLOWUP_DATE_ENABLED === "true" && includePlan ? source.nextFollowUp || "" : "",
    retainedFollowUpDate: process.env.CRM_DUPLICATE_FOLLOWUP_DATE_ENABLED === "true" && includePlan ? retained.nextFollowUp || "" : "",
  };
}

export async function resolveDuplicate(staff: Staff, id: string, form: FormData) {
  allow(staff.active && canManage(staff));
  const intent = field(form, "intent");
  const restore = intent === "restore-duplicate";
  const targetId = restore ? "" : field(form, "retainedEnquiry", 36);
  const reason = field(form, "reason", 2000);
  if (!reason || (!restore && (intent !== "mark-duplicate" || targetId === id ||
      !enquiryIdPattern.test(targetId)))) {
    throw new Response("Enter a reason and choose a different enquiry to retain.", { status: 400 });
  }

  const save = () => serialized(staffAccessLock, async () => {
    const actor = await getDocument<Staff>("staff", staff.$id);
    allow(actor.active && canManage(actor));
    const lead = await leadFor(actor, id);
    if (Number(field(form, "version")) !== lead.version || Boolean(lead.duplicateOf) !== restore) {
      throw new Response("This enquiry changed. Refresh before saving.", { status: 409 });
    }
    let stage = lead.duplicatePriorStage;
    if (restore) {
      if (!stages.some(value => value === stage)) {
        throw new Response("The previous stage needs administrator review.", { status: 409 });
      }
    } else {
      const target = await leadFor(actor, targetId);
      if (Number(field(form, "targetVersion")) !== target.version) {
        throw new Response("The retained enquiry changed. Refresh before saving.", { status: 409 });
      }
      requireDuplicatePair(lead, target);
      if ((await duplicateArchiveChecks(lead)).some(check => check.blocked)) {
        throw new Response("Resolve linked work or existing duplicate references before marking this enquiry.", { status: 409 });
      }
      stage = "Archived";
    }

    const commit = async () => {
    const changes = {
      ...(!restore && lead.intakeRouting === "pending" ? { intakeRouting: "" } : {}),
      stage, duplicateOf: targetId, duplicatePriorStage: restore ? "" : lead.stage,
      version: lead.version + 1,
    };
    if(restore&&process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED==="true"){const {requireNextAction}=await import("./next-action.server");await requireNextAction({...lead,stage:stage!});}
    try { await audit(actor, id, "lead", "Duplicate decision requested", {
      intent, reason, before: { stage: lead.stage, duplicateOf: lead.duplicateOf || "" }, after: changes,
    }); } catch (error) {
      if (definitiveWriteRejection(error)) throw error;
      throw new UnconfirmedMutation("The duplicate decision audit could not be confirmed. Ask an administrator to reconcile it.");
    }
    try {
      return await updateDocument("leads", id, changes);
    } catch (error) {
      if (definitiveWriteRejection(error)) throw error;
      throw new UnconfirmedMutation("The duplicate decision may have saved. Ask an administrator to reconcile it before retrying.");
    }
    };
    // Restoring a duplicate is a recovery operation; it must remain possible even if requirements changed.
    if(!restore&&stage!==lead.stage&&process.env.CRM_CUSTOM_FIELDS_ENABLED==='true')return serialized('custom-fields:definitions',async()=>{const {requireCustomFieldsForStage}=await import('./custom-fields.server');await requireCustomFieldsForStage(id,stage!,lead.stage);return commit();});
    return commit();
  });
  if (restore) return serialized(`lead:${id}`, save);
  const [first, second] = [id, targetId].sort();
  return serialized(`lead:${first}`, () => serialized(`lead:${second}`, save));
}

type RoutingChoice = { routedCounselor: string; routedAt: string };
export async function updateLead(
  staff: Staff, id: string, form: FormData, mode: "full" | "stage-priority" | "bulk" = "full",
  route?: (lead: Lead) => Promise<RoutingChoice>,
  guard?: (lead: Lead) => Promise<void>,
  offline?: {submissionId:string},
) {
  if(offline&&(process.env.CRM_OFFLINE_LEAD_EDIT_ENABLED!=="true"||mode!=="stage-priority"||route||guard||typeof offline.submissionId!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(offline.submissionId)))throw new Response("Offline lead editing is unavailable or invalid.",{status:400});
  const offlineId=offline?createHash("sha256").update(`offline-lead:${staff.$id}:${id}:${offline.submissionId.toLowerCase()}`).digest("hex").slice(0,36):"";
  const offlineRequest=offline?{submissionId:offline.submissionId.toLowerCase(),version:Number(field(form,"version")),stage:field(form,"stage"),priority:field(form,"priority"),reason:field(form,"reason",2000)}:null;
  if(offlineRequest&&(!Number.isSafeInteger(offlineRequest.version)||offlineRequest.version<1||offlineRequest.version>=Number.MAX_SAFE_INTEGER))throw new Response("Invalid offline lead version.",{status:400});
  return serialized(`lead:${id}`, async () => {
    const apply = async () => {
      const lead = await writableEnquiry(staff, id);
      if(offlineRequest){
        allow(!isRestrictedManager(staff)&&lead.owner===staff.$id);
        let previous:Activity|null=null;try{previous=await getDocument<Activity>("activities",offlineId);}catch(error){if(!(error instanceof AppwriteError&&error.status===404))throw error;}
        if(previous){let details:unknown;try{details=JSON.parse(previous.details);}catch{throw new Response("Offline update needs reconciliation.",{status:409});}
          if(previous.actor!==staff.$id||previous.entityId!==id||previous.entityType!=="lead"||!["Lead update requested","Lead updated"].includes(previous.event)||!details||typeof details!=="object"||JSON.stringify((details as {offline?:unknown}).offline)!==JSON.stringify(offlineRequest))throw new Response("This submission belongs to another update.",{status:409});
          if(previous.event==="Lead updated"){
            if(lead.version<offlineRequest.version+1||(lead.version===offlineRequest.version+1&&(lead.offlineChangeId!==offlineId||lead.stage!==offlineRequest.stage||lead.priority!==offlineRequest.priority)))throw new UnconfirmedMutation("Offline lead update needs administrator reconciliation.");
            return lead;
          }
          if(lead.offlineChangeId!==offlineId||lead.version!==offlineRequest.version+1||lead.stage!==offlineRequest.stage||lead.priority!==offlineRequest.priority)throw new UnconfirmedMutation("Offline lead update needs administrator reconciliation.");
          try{await updateDocument("activities",offlineId,{event:"Lead updated"});}catch{const observed=await getDocument<Activity>("activities",offlineId).catch(()=>null);if(observed?.event!=="Lead updated"||observed.details!==previous.details)throw new UnconfirmedMutation("Offline lead audit needs reconciliation.");}return lead;
        }
      }
      if (Number(field(form, "version")) !== lead.version) throw new Response("This lead changed. Refresh before saving.", { status: 409 });
      const requestedStage = field(form, "stage");
      const requestedPriority = field(form, "priority");
      if ((mode !== "bulk" || requestedStage) && !stages.some(value => value === requestedStage)) {
        throw new Response("Invalid stage", { status: 400 });
      }
      if ((mode !== "bulk" || requestedPriority) && !priorities.some(value => value === requestedPriority)) {
        throw new Response("Invalid priority", { status: 400 });
      }
      // Converted and converted share one choice. Never re-label a legacy record
      // when another field in the same reviewed batch is the actual change.
      const stage = mode==="bulk" && stageLabel(requestedStage)===stageLabel(lead.stage)
        ? lead.stage : requestedStage || lead.stage;
      const priority = requestedPriority || lead.priority;
      const routing = await route?.(lead);
      const requestedOwner = canManage(staff) && (mode === "full" || (mode === "bulk" && form.has("owner")))
        ? field(form, "owner", 36)
        : lead.owner;
      const owner = routing?.routedCounselor ?? requestedOwner;
      const reason = field(form, "reason", 2000);
      if (requiresClosureReason(lead.stage, stage) || owner !== lead.owner) {
        if (!reason) throw new Response("A reason is required for closure or reassignment.", { status: 400 });
      }
      // An enquiry with no current next action must be able to reopen and
      // acquire one in a single versioned write. The open-enquiry editor cannot
      // act on it until then. Never accept a date through bulk or offline edits.
      const reopening = closedLeadStages.includes(lead.stage) && !closedLeadStages.includes(stage);
      const reopenAt = field(form, "reopenReminderAt", 40);
      if (reopenAt) {
        allow(staff.active && !staff.revocationPending && canUseCRM(staff) &&
          !isRestrictedManager(staff) && mode !== "bulk" && !offline && !route);
        if (!reopening || lead.duplicateOf || form.has("nextFollowUp") ||
            form.getAll("reopenReminderAt").length !== 1)
          throw new Response("Reload the closed enquiry before adding a reminder.", {status:409});
        if (!canonicalReminder(reopenAt) || Date.parse(reopenAt) <= Date.now() ||
            reopenAt >= "9999-01-01" || !reason || reason.length > 500 ||
            /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(reason))
          throw new Response("Choose a future reminder and give a reason of up to 500 characters.", {status:400});
      }
      // Older forms may echo the same date. Never silently clear or move it.
      if (mode === "full" && form.has("nextFollowUp") &&
          dateField(field(form, "nextFollowUp")) !== dateField(lead.nextFollowUp || "")) {
        throw new Response("Use the enquiry reminder editor for date changes. Refresh before saving this profile.", {status:409});
      }
      const clearQueue = lead.intakeRouting === "pending" && (Boolean(owner) || stage !== "New");
      const changes = { ...(clearQueue ? { intakeRouting: "" } : {}), ...(owner !== lead.owner && (process.env.CRM_ASSIGNMENT_TIMESTAMP_ENABLED === "true" || Boolean(lead.assignedAt)) ? {assignedAt:process.env.CRM_ASSIGNMENT_TIMESTAMP_ENABLED === "true"&&owner?new Date().toISOString():""} : {}), stage, owner, priority, nextFollowUp: reopenAt || lead.nextFollowUp, version: lead.version + 1, ...(offlineRequest?{offlineChangeId:offlineId}:{}), ...routing };
      const transferring = owner !== lead.owner;
      const closing=stage!==lead.stage&&closedLeadStages.includes(stage);
      const commit = async () => {
        if (owner) {
          const assignee = await getDocument<Staff>("staff", owner).catch(error => {
            if (mode === "bulk" && error instanceof AppwriteError && error.status === 404) {
              throw new Response("The selected counselor is no longer available.", { status: 400 });
            }
            throw error;
          });
          allow(assignee.active && !assignee.revocationPending && canUseCRM(assignee));
        }
        const appointments = transferring ? await appointmentsForHandoff(id, owner) : [];
        const policy=process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED==="true"?await import("./next-action.server"):null;
        const initialTask=policy?await policy.assignmentNextAction(lead,{...lead,...changes}):null;
        const committedChanges={...changes,...(initialTask&&lead.firstContactState==="pending"?{firstContactState:"skipped"}:{})};
        // Record intent before mutation; an unavailable audit store prevents unaudited writes.
        if (reopenAt && Date.parse(reopenAt) <= Date.now()) throw new Response("Choose a future reminder.", {status:400});
        const eventDetails={ before: { stage: lead.stage, owner: lead.owner, priority: lead.priority, nextFollowUp: lead.nextFollowUp || "" }, after: committedChanges, ...(initialTask?{initialTask}:{}), reason, state: "pending",...(offlineRequest?{offline:offlineRequest}:{}) };
        let event:{$id:string};try{event=offlineRequest?await createDocument("activities",{actor:staff.$id,entityId:id,entityType:"lead",event:"Lead update requested",details:JSON.stringify(eventDetails)},offlineId):await audit(staff,id,"lead","Lead update requested",eventDetails);}catch(error){if(!offlineRequest||definitiveWriteRejection(error))throw error;throw new UnconfirmedMutation("Offline lead audit needs reconciliation.");}
        let leadSaved=false;
        try {
          if(initialTask)await policy!.createAssignmentNextAction(initialTask);
          if (transferring||closing) {
            let cursor: string | undefined;
            do {
              const page = await listDocuments<Task>("tasks", [query("equal", "leadId", [id]), query("equal", "status", ["Open",pendingRecurrenceStatus]), query("orderAsc", "$id"), query("limit", undefined, [100]), ...(cursor ? [query("cursorAfter", undefined, [cursor])] : [])]);
              for (const task of page.documents) if ((transferring&&task.owner!==owner)||task.delegatedFrom) await updateDocument<Task>("tasks",task.$id,{owner,version:task.version+1,...(task.delegatedFrom?{delegatedFrom:"",delegatedTeam:"",delegatedBy:"",delegatedAt:""}:{})});
              cursor = page.documents.length === 100 ? page.documents[99].$id : undefined;
            } while (cursor);
          }
          if(transferring){
            // Transfer every linked application, including closed records, under the lead lock.
            let cursor:string|undefined;
            do {
              const page:{documents:{$id:string;owner:string;version:number}[];total:number}=await listDocuments<{ $id:string; owner:string; version:number }>("cases",[query("equal","leadId",[id]),query("orderAsc","$id"),query("limit",undefined,[100]),...(cursor?[query("cursorAfter",undefined,[cursor])]:[])]);
              for(const application of page.documents)if(application.owner!==owner)await updateDocument("cases",application.$id,{owner,version:application.version+1});
              cursor=page.documents.length===100?page.documents[99].$id:undefined;
            }while(cursor);
          }
          for (const appointment of appointments) {
            if (appointment.owner !== owner) await updateDocument("appointments", appointment.$id, { owner, version: appointment.version + 1 });
          }
          let updated;
          try {
            updated = await updateDocument<Lead>("leads", id, committedChanges);
            if (reopenAt && (updated.$id !== id || updated.version !== changes.version ||
                updated.nextFollowUp !== reopenAt || updated.owner !== owner || updated.stage !== stage))
              throw new Error("Unconfirmed reopening.");
          } catch (error) {
            if ((!transferring&&!closing&&!offlineRequest&&!reopenAt&&process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED!=="true") || definitiveWriteRejection(error)) throw error;
            const current = await getDocument<Lead & Partial<RoutingChoice>>("leads", id).catch(() => null);
            if (!current || current.$id !== id || Object.entries(committedChanges).some(([key, value]) => current[key as keyof (Lead & RoutingChoice)] !== value)) {
              throw new UnconfirmedMutation("The handoff outcome is uncertain. Ask an administrator to reconcile it before retrying.");
            }
            updated = current;
          }
          leadSaved=true;
          await updateDocument("activities", event.$id, { event: routing ? "Lead assigned by round robin" : "Lead updated" });
          return updated;
        } catch (error) {
          if ((transferring||closing||Boolean(offlineRequest)||Boolean(reopenAt&&leadSaved)||(process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED==="true"&&(leadSaved||!definitiveWriteRejection(error)))) && !(error instanceof UnconfirmedMutation)) {
            throw new UnconfirmedMutation("The enquiry change may be incomplete. An administrator must reconcile it before retrying.");
          }
          throw error;
        }
      };
      const save = async () => {if(guard)await guard(lead);return stage!==lead.stage&&process.env.CRM_CUSTOM_FIELDS_ENABLED==='true' ? serialized('custom-fields:definitions',async()=>{const {requireCustomFieldsForStage}=await import('./custom-fields.server');await requireCustomFieldsForStage(id,stage,lead.stage);return commit();}) : commit();};
      if (route) return serialized(appointmentCalendarLock, save);
      if (!transferring && mode !== "bulk") {
        if(!reopenAt&&(offlineRequest||process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED!=="true"||isRestrictedManager(staff)))return save();
        return serialized(staffAccessLock,async()=>{
          const actor=await getDocument<Staff>("staff",staff.$id);
          allow(actor.active&&!actor.revocationPending&&canAccessLead(actor,lead));
          if(reopenAt)allow(actor.$id===staff.$id&&actor.role===staff.role&&!isRestrictedManager(actor));
          return save();
        });
      }
      return serialized(staffAccessLock, async () => {
        const currentActor = await getDocument<Staff>("staff", staff.$id);
        allow(currentActor.active && !currentActor.revocationPending && canManage(currentActor));
        if(reopenAt)allow(currentActor.$id===staff.$id&&currentActor.role===staff.role);
        return transferring ? serialized(appointmentCalendarLock, save) : save();
      });
    };
    if(offlineRequest)return serialized(staffAccessLock,async()=>{const actor=await getDocument<Staff>("staff",staff.$id);allow(actor.$id===staff.$id&&actor.active&&!actor.revocationPending&&canUseCRM(actor)&&!isRestrictedManager(actor));staff=actor;return apply();});
    if (isRestrictedManager(staff)) {
      allow(mode === "stage-priority" && !route);
      return withCurrentTeamManager(staff, apply);
    }
    if (!route) return apply();
    return serialized(staffAccessLock, async () => {
      const actor = await getDocument<Staff>("staff", staff.$id);
      allow(actor.active && !actor.revocationPending && canManage(actor));
      return apply();
    });
  });
}
export async function addNote(staff: Staff, id: string, note: string, submissionId?: string, followUp=false) {
  note = note.trim();
  if (!note || note.length > 5000) throw new Response("Enter a note of up to 5,000 characters.", { status: 400 });
  return serialized(`lead:${id}`, () => serialized(staffAccessLock, async () => {
    const actor = await getDocument<Staff>("staff", staff.$id);
    allow(actor.active && !actor.revocationPending && !isRestrictedManager(actor));
    const current = await leadFor(actor, id);
    const marked = Boolean(followUp && current.duplicateOf);
    const blocked = () => new Response("This enquiry is marked as a duplicate. Reload the enquiry before logging another follow-up.", { status: 409 });
    if (marked && !submissionId) throw blocked();
    const details = followUp ? { note, followUp: true } : { note };
    if (!submissionId) return audit(actor, id, "lead", "Note added", details);

    const documentId = createHash("sha256").update(`note:${actor.$id}:${id}:${submissionId}`).digest("hex").slice(0, 36);
    const entry = { actor: actor.$id, entityId: id, entityType: "lead", event: "Note added", details: JSON.stringify(details) };
    async function previousNote() {
      const saved = await getDocument<Activity>("activities", documentId);
      if (saved.actor !== entry.actor || saved.entityId !== id || saved.entityType !== "lead" ||
          saved.event !== entry.event || saved.details !== entry.details) {
        throw new Response("This submission ID already belongs to another note.", { status: 409 });
      }
      return saved;
    }
    // An acknowledged write may have lost its reply before a duplicate decision.
    // Verify the exact prior event while holding both locks. Never create a new one.
    if (marked) {
      try { return await previousNote(); }
      catch (error) {
        if (error instanceof AppwriteError && error.status === 404) throw blocked();
        throw error;
      }
    }
    try {
      return await createDocument("activities", entry, documentId);
    } catch (error) {
      return previousNote().catch(cause => {
        if (cause instanceof Response) throw cause;
        throw error;
      });
    }
  }));
}
function taskReminderSetting(value:unknown){
 if(process.env.CRM_TASK_REMINDER_OFFSETS_ENABLED!=="true")throw new Response("Task reminder settings are not enabled.",{status:503});
 const offsets=parseTaskReminderOffsets(value);
 if(typeof value!=="string"||!offsets)throw new Response("Choose supported task reminder times.",{status:400});
 return {reminderOffsets:offsets.join(',')};
}
function taskClassification(taskType:unknown,taskPriority:unknown){
 if(typeof taskType!=="string"||!taskTypes.some(value=>value===taskType)||typeof taskPriority!=="string"||!priorities.some(value=>value===taskPriority))throw new Response("Choose a supported task type and priority.",{status:400});
 if(process.env.CRM_TASK_DETAILS_ENABLED!=="true")throw new Response("Task classification is not enabled.",{status:503});
 return {taskType,taskPriority};
}
export async function createTask(staff: Staff, id: string, form: FormData, options?:{expectedLeadVersion:number;managerOnly:boolean;guard?:(lead:Lead)=>Promise<void>},document?:{version:number;category:string}) {
  return serialized(`lead:${id}`, () => serialized(staffAccessLock, async () => {
    const actor = await getDocument<Staff>("staff", staff.$id);
    allow(actor.active && canUseCRM(actor) && !actor.revocationPending);
    if(options?.managerOnly)allow(canManage(actor));
    if (isRestrictedManager(actor)) await requireActiveTeam(actor);
    const lead = await writableEnquiry(actor, id);
    if(options&&(lead.version!==options.expectedLeadVersion||closedLeadStages.includes(lead.stage)))throw new Response("Enquiry changed or is closed. Reload.",{status:409});
    if (options?.guard) await options.guard(lead);
    const caseId=field(form,'caseId',36),caseVersion=field(form,'caseVersion',20);
    if(caseId||caseVersion){
      if(process.env.CRM_CASE_FOLLOWUPS_ENABLED!=='true')throw new Response('Application follow-ups are unavailable.',{status:404});
      if(!enquiryIdPattern.test(caseId)||!/^[1-9][0-9]*$/.test(caseVersion)||!Number.isSafeInteger(Number(caseVersion)))throw new Response('Choose a current application.',{status:400});
      const application=await getDocument<{leadId:string;owner:string;version:number}>('cases',caseId).catch(error=>{if(error instanceof AppwriteError&&error.status===404)throw new Response('Application not found.',{status:404});throw error;});
      if(application.leadId!==id||application.owner!==lead.owner||application.version!==Number(caseVersion)||closedLeadStages.includes(lead.stage))throw new Response('The application or enquiry changed. Reload.',{status:409});
    }
    const title = field(form, "title", 300), dueAt = dateField(field(form, "dueAt", 40));
    const classification=form.has("taskType")||form.has("taskPriority")?taskClassification(field(form,"taskType",40),field(form,"taskPriority",20)):undefined;
    const reminderSetting=form.has("reminderOffsets")?taskReminderSetting(field(form,"reminderOffsets",16)):undefined;
    const recurrence=field(form,"recurrence",20);
    if(recurrence&&!["daily","weekly","monthly"].includes(recurrence))throw new Response("Choose a supported follow-up recurrence.",{status:400});
    if(recurrence&&process.env.CRM_TASK_RECURRENCE_ENABLED!=="true")throw new Response("Recurring follow-ups are not enabled.",{status:503});
    const token = field(form, "submissionId", 36);
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(token)) {
      throw new Response("Reload the lead to open a fresh follow-up form.", { status: 400 });
    }
    if (!title || !dueAt || !lead.owner) throw new Response("Assign this lead and enter a task title and due date.", { status: 400 });
    const assignee = await getDocument<Staff>("staff", lead.owner);
    allow(assignee.active && canUseCRM(assignee) && !assignee.revocationPending && (process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED!=="true" || !isRestrictedManager(assignee)));
    const taskId = createHash("sha256").update(`follow-up:${actor.$id}:${id}:${token.toLowerCase()}`).digest("hex").slice(0, 36);
    if(document){
      if(process.env.CRM_DOCUMENT_FOLLOWUPS_ENABLED!=='true'||!caseId||!Number.isSafeInteger(document.version)||document.version<0||typeof document.category!=='string')throw new Response('Invalid document follow-up.',{status:400});
      let prior:Activity|null;try{prior=await getDocument<Activity>('activities',taskId);}catch(error){if(error instanceof AppwriteError&&error.status===404)prior=null;else throw error;}
      if(!prior){const {applicationChecklist}=await import('./case-checklists.server');const checklist=await applicationChecklist(actor,caseId);if(checklist.caseVersion!==Number(caseVersion)||checklist.version!==document.version||!checklist.checklist.some(row=>row.category===document.category&&row.status!=='Ready'))throw new Response('The application checklist changed or this document is ready. Reload.',{status:409});}
    }
    let event: Activity;
    try {
      event = await createDocument("activities", { actor: actor.$id, entityId: id, entityType: "lead",
        event: "Follow-up creation requested", details: JSON.stringify({ state: "pending", taskId, title, dueAt, ...(caseId?{caseId,caseVersion}:{}),...(document?{documentChecklist:document}:{}),...(recurrence?{recurrence}:{}),...classification,...reminderSetting, owner: lead.owner }),
      }, taskId);
    } catch (error) {
      event = await getDocument<Activity>("activities", taskId).catch(() => {
        if(document&&!definitiveWriteRejection(error))throw new UnconfirmedMutation("Document follow-up intent needs administrator reconciliation.");
        throw error;
      });
    }
    let original: { state?:string; title: string; dueAt: string; owner: string; taskId: string;caseId?:string;caseVersion?:string;documentChecklist?:{version:number;category:string};recurrence?:string;taskType?:string;taskPriority?:string;reminderOffsets?:string };
    try { original = JSON.parse(event.details); } catch { throw new Response("Follow-up creation needs administrator reconciliation.", { status: 409 }); }
    if (event.actor !== actor.$id || event.entityId !== id || event.entityType !== "lead" ||
        original?.taskId !== taskId || original.title !== title || original.dueAt !== dueAt || (original.caseId||'')!==caseId || (original.caseVersion||'')!==caseVersion || JSON.stringify(original.documentChecklist||null)!==JSON.stringify(document||null) || (original.recurrence||"")!==recurrence || (original.reminderOffsets||"0")!==(reminderSetting?.reminderOffsets||"0") || (original.taskType||"General")!==(classification?.taskType||"General") || (original.taskPriority||"Normal")!==(classification?.taskPriority||"Normal") || typeof original.owner !== "string") {
      throw new Response("This form already requested a different follow-up. Check its history before opening another form.", { status: 409 });
    }
    const readTask = () => getDocument<Task>("tasks", taskId).catch(error => {
      if (error instanceof AppwriteError && error.status === 404) return null;
      throw error;
    });
    let task = await readTask();
    if (!task) {
      if (original.owner !== lead.owner) throw new Response("The assignment changed before creation completed. Ask an administrator to reconcile the request.", { status: 409 });
      try {
        task = await createDocument("tasks", { leadId: id, title, dueAt, owner: lead.owner, status: "Open", outcome: "", version: 1,...(caseId?{caseId}:{}),...classification,...reminderSetting,...(recurrence?{recurrence,recurrenceAnchor:dueAt}:{}) }, taskId);
      } catch (error) {
        task = await readTask().catch(() => null);
        if (!task) {
          if (definitiveWriteRejection(error)) throw error;
          throw new UnconfirmedMutation("Follow-up creation is uncertain. An administrator must reconcile this request before its locks are released.");
        }
      }
    }
    if (task.leadId !== id || (task.caseId||'')!==caseId || (caseId&&(task.title!==title||task.dueAt!==dueAt||task.owner!==original.owner)) || (process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED==="true"&&original.state!=="completed"&&(task.owner!==original.owner||task.title!==title||task.dueAt!==dueAt||task.status!=="Open"||task.version!==1||(task.recurrence||"")!==recurrence||(task.recurrenceAnchor||"")!==(recurrence?dueAt:"")||(task.reminderOffsets||"0")!==(reminderSetting?.reminderOffsets||"0")||(task.taskType||"General")!==(classification?.taskType||"General")||(task.taskPriority||"Normal")!==(classification?.taskPriority||"Normal")))) throw new UnconfirmedMutation("Follow-up creation needs administrator reconciliation.");
    try { await updateDocument("activities", event.$id, {
      event: "Follow-up created", details: JSON.stringify({ state: "completed", taskId, title, dueAt,...(caseId?{caseId,caseVersion}:{}),...(document?{documentChecklist:document}:{}),...(recurrence?{recurrence}:{}),...classification,...reminderSetting, owner: original.owner }),
    }); } catch(error) { if(options||caseId||process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED==="true")throw new UnconfirmedMutation("Follow-up audit needs reconciliation before retrying.");throw error; }
    return task;
  }));
}
export async function changeTask(staff: Staff, id: string, intent: string, expectedVersion: string, outcome: string, dueAt = "",classification?:{taskType:unknown;taskPriority:unknown},reminderOffsets?:unknown,expectedCase?:{id:string;version:number},expectedLeadId?:string) {
  allow(staff.active && canUseCRM(staff));
  const teamManager = isRestrictedManager(staff);
  const delegation=process.env.CRM_TASK_DELEGATION_ENABLED==="true",staffLocked=teamManager||delegation||process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED==="true";
  const readTask = () => getDocument<Task>("tasks", id).catch(error => {
    if (error instanceof AppwriteError && error.status === 404) throw new Response("Follow-up not found", { status: 404 });
    throw error;
  });
  const readTeamLead = (id: string) => writableEnquiry(staff, id).catch(error => {
    if (error instanceof Response && error.status === 404) throw new Response("Follow-up not found", { status: 404 });
    throw error;
  });
  const initial = await readTask();
  if(expectedLeadId&&initial.leadId!==expectedLeadId)throw new Response("Follow-up not found.",{status:404});
  if (teamManager) await readTeamLead(initial.leadId);
  return serialized(`lead:${initial.leadId}`, async () => {
    const apply = async () => {
      if(staffLocked&&!teamManager){const actor=await getDocument<Staff>("staff",staff.$id);allow(actor.active&&canUseCRM(actor)&&!actor.revocationPending&&actor.role===staff.role&&actor.teamId===staff.teamId&&actor.managerScope===staff.managerScope);}
      const task = await readTask();
      allow(task.leadId === initial.leadId);
      const lead = teamManager ? await readTeamLead(task.leadId) : await taskLeadFor(staff,task);
      if(expectedCase){
        if(process.env.CRM_CASE_FOLLOWUPS_ENABLED!=='true'||!enquiryIdPattern.test(expectedCase.id)||!Number.isSafeInteger(expectedCase.version)||expectedCase.version<1||task.caseId!==expectedCase.id)throw new Response('Application follow-up changed. Reload.',{status:409});
        const application=await getDocument<{leadId:string;owner:string;version:number}>('cases',expectedCase.id).catch(error=>{if(error instanceof AppwriteError&&error.status===404)throw new Response('Application not found.',{status:404});throw error;});
        if(application.leadId!==task.leadId||application.owner!==lead.owner||application.version!==expectedCase.version)throw new Response('Application changed. Reload.',{status:409});
      }
      if (teamManager) {
        if (!currentTaskAssignment(task,lead,delegation)) throw new Response("This follow-up’s assignment needs reconciliation before editing.", { status: 409 });
      } else {
        allow(canManage(staff)||(task.owner===staff.$id&&lead.owner===staff.$id)||delegatedTaskGrant(staff,task,lead,delegation));
      }
      if (!expectedVersion || Number(expectedVersion) !== task.version || task.status !== "Open") {
        throw new Response("This follow-up changed. Refresh before saving.", { status: 409 });
      }
      if (!["complete", "cancel", "reschedule", "snooze", "classify", "reminders"].includes(intent)) throw new Response("Unknown follow-up action", { status: 400 });
      if (!outcome.trim() || outcome.length > 2000) {
        throw new Response("Record an outcome or change reason (up to 2000 characters).", { status: 400 });
      }
      const metadata=intent==="reminders"?taskReminderSetting(reminderOffsets):intent==="classify"?taskClassification(classification?.taskType,classification?.taskPriority):undefined;
      if((intent==="complete"||intent==="cancel")&&process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED==="true"){
        const {requireNextAction}=await import("./next-action.server");
        const due=intent==="complete"&&task.recurrence&&process.env.CRM_TASK_RECURRENCE_ENABLED==="true"?nextRecurringDue(task.recurrenceAnchor||"",task.recurrence,task.dueAt,Date.now()):null;
        await requireNextAction(lead,{taskId:task.$id,...(due?{task:{...task,dueAt:due,version:1}}:{})});
      }
      if(intent==="complete"&&task.recurrence){
        if(process.env.CRM_TASK_RECURRENCE_ENABLED!=="true")throw new Response("Recurring follow-ups are not enabled.",{status:503});
        const finish=async()=>{
          const actor=await getDocument<Staff>("staff",staff.$id);allow(actor.active&&canUseCRM(actor)&&!actor.revocationPending);
          const currentLead=await taskLeadFor(actor,task);
          allow(canManage(actor)||isRestrictedManager(actor)||(task.owner===actor.$id&&currentLead.owner===actor.$id)||delegatedTaskGrant(actor,task,currentLead,delegation));
          if(!currentLead.owner||closedLeadStages.includes(currentLead.stage)||!currentTaskAssignment(task,currentLead,delegation))throw new Response("Reconcile this follow-up assignment before completing it.",{status:409});
          const assignee=await getDocument<Staff>("staff",task.owner);allow(assignee.active&&canUseCRM(assignee)&&!assignee.revocationPending);
          try{
            const {child,completedAt}=await prepareRecurringSuccessor(task,actor.$id,outcome);
            const changes={status:"Completed",outcome:outcome.trim(),version:task.version+1,recurrenceNext:child.$id,...(process.env.CRM_TASK_DETAILS_ENABLED==="true"?{completedAt}:{})};
            let updated:Task;
            try{updated=await updateDocument<Task>("tasks",id,changes);}catch(error){const confirmed=await getDocument<Task>("tasks",id).catch(()=>null);if(!confirmed||Object.entries(changes).some(([key,value])=>confirmed[key as keyof Task]!==value))throw error;updated=confirmed;}
            await activateRecurringSuccessor(id,task.owner);return updated;
          }catch(error){if(error instanceof Response&&error.status===400)throw error;throw new UnconfirmedMutation("Recurring completion needs reconciliation. Check the parent and pending successor before retrying.");}
        };
        return staffLocked?finish():serialized(staffAccessLock,finish);
      }
      const save=async()=>{
       const nextDue = intent === "snooze" ? snoozedDue(task.dueAt,dueAt) : intent === "reschedule" ? dateField(dueAt) : task.dueAt;
       if (!nextDue) throw new Response("Enter a due date with timezone.", { status: 400 });
       const changes = { ...metadata,...(intent==="complete"&&process.env.CRM_TASK_DETAILS_ENABLED==="true"?{completedAt:new Date().toISOString()}:{}),status: intent === "complete" ? "Completed" : intent === "cancel" ? "Cancelled" : "Open",
         dueAt: nextDue, outcome: outcome.trim(), version: task.version + 1 };
       const event = await audit(staff, task.leadId, "lead", "Follow-up change requested", {
         state: "pending", taskId: id, intent, before: { ...(intent==="reminders"?{reminderOffsets:task.reminderOffsets||"0"}:metadata?{taskType:task.taskType||"General",taskPriority:task.taskPriority||"Normal"}:{}),status: task.status, dueAt: task.dueAt, version: task.version }, after: changes,
       });
       const updated = await updateDocument<Task>("tasks", id, changes).catch(async error => {
         if(task.delegatedFrom||["classify","reminders"].includes(intent)||(intent==="complete"&&"completedAt" in changes)){const current=await getDocument<Task>("tasks",id).catch(()=>null);if(current&&Object.entries(changes).every(([key,value])=>current[key as keyof Task]===value))return current;}
         if ((teamManager||["classify","reminders"].includes(intent)||Boolean(task.delegatedFrom)||process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED==="true") && !definitiveWriteRejection(error)) {
           throw new UnconfirmedMutation("The follow-up change may have saved. Ask an administrator to reconcile it before retrying.");
         }
         throw error;
       });
       const completion={
         event: intent === "reminders"?"Follow-up reminder times changed":intent === "classify"?"Follow-up classification changed":intent === "complete" ? "Follow-up completed" : intent === "cancel" ? "Follow-up cancelled" : intent === "snooze" ? "Follow-up snoozed" : "Follow-up rescheduled",
         details: JSON.stringify({ state: "completed", taskId: id, intent, after: changes }),
       };
       try{await updateDocument("activities",event.$id,completion);}catch(error){
        if(!teamManager&&!expectedCase&&!["classify","reminders"].includes(intent)&&!task.delegatedFrom&&process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED!=="true")throw error;
        const current=await getDocument<Activity>("activities",event.$id).catch(()=>null);
        if(current?.event!==completion.event||current.details!==completion.details)throw new UnconfirmedMutation("Task change saved but its audit needs reconciliation.");
       }
       return updated;
      };
      if(!["classify","reminders"].includes(intent))return save();
      const classify=async()=>{
       const actor=await getDocument<Staff>("staff",staff.$id);allow(actor.active&&canUseCRM(actor)&&!actor.revocationPending&&actor.role===staff.role&&actor.managerScope===staff.managerScope&&actor.teamId===staff.teamId);
       const currentLead=await taskLeadFor(actor,task);allow(canManage(actor)||isRestrictedManager(actor)||(task.owner===actor.$id&&currentLead.owner===actor.$id)||delegatedTaskGrant(actor,task,currentLead,delegation));
       if(!currentTaskAssignment(task,currentLead,delegation))throw new Response("Reconcile the task assignment before changing classification.",{status:409});
       return save();
      };
      return staffLocked?classify():serialized(staffAccessLock,classify);
    };
    return teamManager ? withCurrentTeamManager(staff, apply) : staffLocked?serialized(staffAccessLock,apply):apply();
  });
}
export async function completeTask(staff:Staff,id:string,outcome:string,expectedVersion:string){return changeTask(staff,id,"complete",expectedVersion,outcome);}
export async function activityFor(staff: Staff, lead: Lead) {
  allow(canAccessLead(staff, lead));
  if (isRestrictedManager(staff)) return [];
  const { documents } = await listDocuments<Activity>("activities", [
    query("equal", "entityId", [lead.$id]), query("orderDesc", "$createdAt"), query("limit", undefined, [100]),
  ]);
  return projectActivities(staff,documents);
}

function projectActivities(staff:Staff, documents:Activity[]) {
  return documents.filter(row => row.entityType === "lead" && (staff.role === "owner" || !/^Payment (?:reference|status|reconciliation|device intent)(?: |$)/.test(row.event)) && (canManage(staff) ||
    !["Contact link change requested", "Duplicate decision requested", "Handoff record repair requested", "Handoff record repaired", "Handoff record repair not applied", "Handoff record repair resolution requested", "Handoff record repair resolution recorded", "Handoff review closure requested", "Handoff review closure recorded", "Lead handoff review closed"].includes(row.event))).map(row => {
    let detail;
    try { detail = JSON.parse(row.details); } catch { /* Older entries can lack structured details. */ }
    const changes=activityChanges(row.event,detail);
    const reminder=reminderHistory(row.event,detail);
    return {
      id: row.$id, at: row.$createdAt, event: row.event, actor: row.actor,
      ...(row.event === "Note added" && detail?.followUp === true ? {followUp:true} : {}),
      ...(changes.length?{changes}:{}),
      ...(reminder?{reminder}:{}),
      note: row.event === "Offline follow-up changed" && typeof detail?.outcome === "string" ? detail.outcome : typeof detail?.note === "string" ? detail.note : "",
      ...(row.event === "Contact attempt logged" ? {channel:typeof detail?.channel === "string" ? detail.channel : "",outcome:typeof detail?.outcome === "string" ? detail.outcome : ""} : {}),
      reason: typeof detail?.reason === "string" ? detail.reason : "",
      title: typeof detail?.title === "string" ? detail.title : "",
      dueAt: typeof detail?.dueAt === "string" ? detail.dueAt : "",
    };
  });
}


export async function activityHistoryPage(staff:Staff,id:string,cursor:string){
 if(process.env.CRM_ACTIVITY_HISTORY_ENABLED!=="true")throw new Response("Activity history is unavailable.",{status:404});
 if(cursor&&!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(cursor))throw new Response("Invalid history cursor.",{status:400});
 return serialized(`lead:${id}`,()=>serialized(staffAccessLock,async()=>{
  const actor=await getDocument<Staff>("staff",staff.$id);allow(actor.$id===staff.$id&&actor.active&&!actor.revocationPending&&canUseCRM(actor)&&!isRestrictedManager(actor));
  const lead=await leadFor(actor,id);
  const {documents}=await listDocuments<Activity>("activities",[query("equal","entityId",[lead.$id]),query("equal","entityType",["lead"]),query("orderDesc","$createdAt"),query("orderDesc","$id"),query("limit",undefined,[26]),...(cursor?[query("cursorAfter",undefined,[cursor])]:[])]);
  if(documents.length>26||documents.some(row=>row.entityId!==id||row.entityType!=="lead"||!(/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/).test(row.$id)))throw new Response("Activity history could not be scoped safely.",{status:503});
  const page=documents.slice(0,25),next=documents.length>25?page.at(-1)!.$id:"";
  return {activities:projectActivities(actor,page),next};
 }));
}

export async function recoverRecurringTask(staff:Staff,id:string,expectedVersion:number){
 if(process.env.CRM_TASK_RECURRENCE_ENABLED!=="true")throw new Response("Recurring follow-ups are unavailable.",{status:503});
 allow(staff.active&&canManage(staff));
 const initial=await getDocument<Task>("tasks",id);
 return serialized(`lead:${initial.leadId}`,()=>serialized(staffAccessLock,async()=>{
  const actor=await getDocument<Staff>("staff",staff.$id);allow(actor.active&&canManage(actor)&&!actor.revocationPending);
  const parent=await getDocument<Task>("tasks",id),lead=await writableEnquiry(actor,parent.leadId);
  if(parent.leadId!==initial.leadId||parent.version!==expectedVersion||parent.status!=="Completed"||!parent.recurrenceNext||!lead.owner||closedLeadStages.includes(lead.stage))throw new Response("Recurring recovery context changed. Review the lead and task.",{status:409});
  const successor=await getDocument<Task>("tasks",parent.recurrenceNext);
  if(["Open",pendingRecurrenceStatus].includes(successor.status)){
   if(!currentTaskAssignment(successor,lead,process.env.CRM_TASK_DELEGATION_ENABLED==="true"))throw new Response("The successor assignment needs reconciliation.",{status:409});
   const assignee=await getDocument<Staff>("staff",successor.owner);allow(assignee.active&&canUseCRM(assignee)&&!assignee.revocationPending);
  }
  try{const child=await activateRecurringSuccessor(id,successor.owner||lead.owner);await audit(actor,parent.leadId,"lead","Recurring follow-up recovered",{taskId:id,successorId:child.$id});return child;}
  catch{throw new UnconfirmedMutation("Recurring recovery needs reconciliation before its locks can be released.");}
 }));
}
