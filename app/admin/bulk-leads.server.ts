import { readLeadPage, type LeadPageQuery } from "./lead-page.server";
import {requirePermissionSelection} from './permission-filter.server';
import {requireIntakeSelection,hasIntakeTag,intakeTagKey} from "./intake-tag-match.server";
import {requireReadyTagIndex} from "./lead-tag-index.server";
import { routeEnquiry } from "./lead-routing.server";
import { allow, field, updateLead } from "./crm.server";
import { canManage, bulkLeadLimit, priorities, stages, type Staff } from "./domain";

export async function bulkUpdateLeads(staff: Staff, form: FormData, options?: {refresh:()=>Promise<Staff>; view?:LeadPageQuery}) {
  allow(staff.active && canManage(staff));
  const intake=field(form,"intake",200).trim(),tag=field(form,"tag",40).trim();
  const permission=field(form,"permission",20);
  const guard=intake||tag||permission?async (lead:import("./domain").Lead)=>{if(intake)await requireIntakeSelection(lead.$id,intake,tag);else if(tag){await requireReadyTagIndex();if(!await hasIntakeTag(lead.$id,intakeTagKey(tag)))throw new Response('Tag changed. Reload the selection.',{status:409});}if(permission)await requirePermissionSelection(lead.$id,permission);}:undefined;
  const stage = field(form, "bulkStage", 50);
  const priority = field(form, "bulkPriority", 20);
  const assignee = field(form, "bulkOwner", 36);
  const roundRobin = assignee === "@round-robin";
  const reason = field(form, "reason", 2000);
  if ((!stage && !priority && !assignee) || (stage && !stages.some(value => value === stage)) ||
      (priority && !priorities.some(value => value === priority))) {
    throw new Response("Choose a counselor, stage, or priority change.", { status: 400 });
  }
  if (roundRobin && (stage || priority)) {
    throw new Response("Keep stage and priority unchanged for round robin.", { status: 400 });
  }
  if (assignee && ((!roundRobin && !/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(assignee)) || !reason)) {
    throw new Response("Choose a valid counselor and enter a handoff reason.", { status: 400 });
  }
  const selection = form.getAll("selected");
  if (!selection.length || selection.length > bulkLeadLimit) {
    throw new Response(`Select between 1 and ${bulkLeadLimit} enquiries.`, { status: 400 });
  }
  const entries = new Map<string, string>();
  for (const value of selection) {
    const match = typeof value === "string" && /^([a-zA-Z0-9][a-zA-Z0-9._-]{0,35}):([1-9][0-9]{0,14})$/.exec(value);
    if (!match || entries.has(match[1])) throw new Response("Invalid selection. Reload the list.", { status: 400 });
    entries.set(match[1], match[2]);
  }

  // Validate the page once, before any changes can move rows to another page.
  // The write path still checks each lead version and auxiliary filters under lock.
  const view = options?.view;
  const visible = view ? new Set((await readLeadPage(staff, view)).documents.map(row=>row.$id)) : undefined;
  const results = [];
  let stopped=false;
  for (const [id, version] of entries) {
    if(stopped){results.push({id,status:"not-attempted" as const,message:"Not attempted"});continue;}
    if (visible && !visible.has(id)) {
      results.push({id,status:"skipped" as const,message:"No longer on the reviewed page. Check the current filters."});
      continue;
    }
    const change = new FormData();
    for (const [key, value] of Object.entries({ stage, priority, reason, version })) change.set(key, value);
    if (assignee && !roundRobin) change.set("owner", assignee);
    try {
      const actor=options?await options.refresh():staff;
      allow(actor.$id===staff.$id&&actor.active&&!actor.revocationPending&&canManage(actor));
      if (roundRobin) await routeEnquiry(actor, id, change, false, guard);
      else await updateLead(actor, id, change, "bulk", undefined, guard);
      results.push({ id, status: "saved" as const, message: "Saved" });
    } catch (error) {
      const skipped = error instanceof Response && [400, 403, 404, 409].includes(error.status);
      if(!skipped || (options && error instanceof Response && [403,404].includes(error.status))) stopped=true;
      results.push({
        id, status: skipped ? "skipped" as const : "review" as const,
        message: skipped ? await error.text() : "Check the enquiry before retrying. The update could not be confirmed.",
      });
    }
  }
  return results;
}
