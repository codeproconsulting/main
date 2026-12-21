import {availabilityContains,parseAvailability,parseLeave} from './counselor-availability';
import {preferredIntakeLanguage} from './intake-language';
import {routingSpecialties,parseRoutingSpecialties,matchesRoutingSpecialties,type RoutingSpecialties} from './routing-specialties';
import { AppwriteError, getDocument, listDocuments, query, updateDocument } from "~/lib/appwrite.server";
import { allow, audit, definitiveWriteRejection, field, serialized, staffAccessLock, UnconfirmedMutation, updateLead } from "./crm.server";
import { canManage, closureStages, stageChoices as stages, type Lead, type Staff } from "./domain";

const activeStages = stages.filter(stage => stage !== "Converted" && !closureStages.some(closed => closed === stage));

export async function saveRoutingSettings(staff: Staff, form: FormData) {
  allow(staff.active && canManage(staff));
  const counselorId = field(form, "counselor", 36);
  const capacity = field(form, "capacity", 3);
  const availability = field(form, "availability", 12);
  if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(counselorId) ||
      !/^(?:[1-9][0-9]?|100)$/.test(capacity) || !["available", "paused"].includes(availability)) {
    throw new Response("Choose a counselor, availability and capacity from 1 to 100.", { status: 400 });
  }
  return serialized(staffAccessLock, async () => {
    const actor = await getDocument<Staff>("staff", staff.$id);
    allow(actor.active && !actor.revocationPending && canManage(actor));
    const counselor = await getDocument<Staff>("staff", counselorId);
    if (!counselor.active || counselor.revocationPending || counselor.role !== "counselor") {
      throw new Response("Choose an active counselor.", { status: 400 });
    }
    const changes = { routingAvailability: availability, routingCapacity: capacity };
    await audit(actor, counselorId, "staff", "Routing settings change requested", changes);
    try {
      await updateDocument("staff", counselorId, changes);
    } catch (error) {
      if (definitiveWriteRejection(error)) throw error;
      throw new UnconfirmedMutation("The routing settings may have saved. Ask an administrator to reconcile them before retrying.");
    }
  });
}

export async function routingStaff(staff:Staff){
 if(process.env.CRM_ROUTING_SPECIALTIES_ENABLED!=='true')throw new Response('Routing specialties are unavailable.',{status:404});
 const actor=await getDocument<Staff>('staff',staff.$id);allow(actor.$id===staff.$id&&actor.active&&!actor.revocationPending&&canManage(actor));
 const roster=await listDocuments<Staff>('staff',[query('select',undefined,['$id','name','role','active','teamId','managerScope','revocationPending','routingAvailability','routingCapacity','routingSpecialties']),query('equal','active',[true]),query('limit',undefined,[100])]);
 if(roster.total>100)throw new Response('Routing settings support up to 100 active staff.',{status:503});
 const fresh=await getDocument<Staff>('staff',staff.$id);allow(fresh.$id===actor.$id&&fresh.active&&!fresh.revocationPending&&canManage(fresh));return roster.documents;
}

export async function saveRoutingSpecialties(staff:Staff,id:string,input:{expected:string;value:Omit<RoutingSpecialties,"branches">&{branches?:string[]};reason:string}) {
 if(process.env.CRM_ROUTING_SPECIALTIES_ENABLED!=='true')throw new Response('Routing specialties are unavailable.',{status:404});
 if(!/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(id)||!input||typeof input.expected!=='string'||input.expected.length>4096||typeof input.reason!=='string'||!input.reason.trim()||input.reason.length>1000)throw new Response('Enter valid routing specialties and a reason.',{status:400});
 const hasBranches=Boolean(input.value&&Object.hasOwn(input.value,'branches'));if(hasBranches&&process.env.CRM_ROUTING_BRANCH_ENABLED!=='true')throw new Response('Branch matching is unavailable.',{status:404});
 const value=JSON.stringify(routingSpecialties(input.value));if(value.length>4096)throw new Response('Routing specialties are too long.',{status:400});
 return serialized(staffAccessLock,async()=>{const actor=await getDocument<Staff>('staff',staff.$id);allow(actor.$id===staff.$id&&actor.active&&!actor.revocationPending&&canManage(actor));const counselor=await getDocument<Staff>('staff',id);if(!counselor.active||counselor.revocationPending||counselor.role!=='counselor')throw new Response('Choose an active counselor.',{status:400});if((counselor.routingSpecialties||'')!==input.expected)throw new Response('Routing specialties changed. Reload.',{status:409});if(!hasBranches&&parseRoutingSpecialties(counselor.routingSpecialties).branches.length)throw new Response('Branch rules require an updated client. Reload before saving.',{status:409});
  try{await audit(actor,id,'staff','Routing specialties change requested',{reason:input.reason.trim(),before:counselor.routingSpecialties||'',after:value});await updateDocument('staff',id,{routingSpecialties:value});}catch(error){if(definitiveWriteRejection(error))throw error;throw new UnconfirmedMutation('Routing specialties may have changed. Ask an administrator to reconcile before retrying.');}return {value,expected:value};
 });
}

function currentlyAvailable(row:Staff,now:number){
 const profile=row as Staff&{availabilitySchedule?:string;availabilityLeave?:string};
 try{const schedule=profile.availabilitySchedule?parseAvailability(JSON.parse(profile.availabilitySchedule)):null,leave=parseLeave(profile.availabilityLeave?JSON.parse(profile.availabilityLeave):[]);return !!schedule&&!!leave&&availabilityContains(schedule,new Date(now).toISOString(),new Date(now+1).toISOString(),leave);}catch{return false;}
}

export function routeEnquiry(staff: Staff, id: string, form: FormData, automatic = false,guard?: (lead:Lead)=>Promise<void>) {
  allow(staff.active && canManage(staff));
  return updateLead(staff, id, form, "bulk", async lead => {
    if (automatic && (lead.intakeRouting !== "pending" || lead.stage !== "New")) {
      throw new Response("This enquiry is no longer queued for intake routing.", { status: 409 });
    }
    if (lead.owner || !activeStages.some(stage => stage === lead.stage)) {
      throw new Response("Round robin requires an unassigned enquiry in an active stage.", { status: 409 });
    }
    const [roster, history] = await Promise.all([
      listDocuments<Staff>("staff", [
        query("equal", "active", [true]), query("equal", "role", ["counselor"]), query("limit", undefined, [100]),
      ]),
      listDocuments<{ routedAt?: string; routedCounselor?: string }>("leads", [
        query("select", undefined, ["routedAt", "routedCounselor"]),
        query("orderDesc", "routedAt"), query("limit", undefined, [1]),
      ]),
    ]);
    if (roster.total > 100) throw new Response("Round robin supports up to 100 active counselors.", { status: 503 });
    const last = history.documents[0];
    let language='',branch='';
    if(process.env.CRM_ROUTING_SPECIALTIES_ENABLED==='true'){
      const rules=roster.documents.filter(row=>row.active&&!row.revocationPending&&row.routingAvailability==='available'&&/^(?:[1-9][0-9]?|100)$/.test(row.routingCapacity??'')).map(row=>parseRoutingSpecialties(row.routingSpecialties));
      if(rules.some(rule=>rule.branches.length)){if(process.env.CRM_ROUTING_BRANCH_ENABLED!=='true')throw new Response('Branch matching must be enabled to use existing rules.',{status:503});if(lead.teamId)try{const team=await getDocument<{status:string;branch:string}>('crm_teams',lead.teamId);if(team.status==='active'&&typeof team.branch==='string'&&team.branch.length<=150)branch=team.branch;}catch(error){if(!(error instanceof AppwriteError&&error.status===404))throw error;}}
      if(rules.some(rule=>rule.languages.length)){try{const preference=await getDocument<{leadId:string;language:string}>('lead_communication',lead.$id);if(preference.leadId!==lead.$id||typeof preference.language!=='string'||preference.language.length>100)throw new Response('Enquiry language needs review.',{status:503});language=preference.language;}catch(error){if(!(error instanceof AppwriteError&&error.status===404))throw error;language=preferredIntakeLanguage(lead.details);}}
    }
    if(process.env.CRM_ROUTING_AVAILABILITY_ENABLED==="true"&&process.env.CRM_COUNSELOR_AVAILABILITY_ENABLED!=="true")throw new Response("Counselor availability routing is not configured.",{status:503});
    const now=Date.now();
    const candidates = roster.documents
      .filter(row => !row.revocationPending && (process.env.CRM_ROUTING_AVAILABILITY_ENABLED!=="true"||currentlyAvailable(row,now)) && row.routingAvailability === "available" && /^(?:[1-9][0-9]?|100)$/.test(row.routingCapacity ?? "") && (process.env.CRM_ROUTING_SPECIALTIES_ENABLED!=="true"||matchesRoutingSpecialties(parseRoutingSpecialties(row.routingSpecialties),lead,language,branch)))
      .sort((a, b) => a.$id < b.$id ? -1 : a.$id > b.$id ? 1 : 0);
    const start = candidates.findIndex(row => row.$id > (last?.routedCounselor ?? ""));
    const split = Math.max(0, start);
    const ordered = [...candidates.slice(split), ...candidates.slice(0, split)];
    for (let offset = 0; offset < ordered.length; offset += 8) {
      const chunk = ordered.slice(offset, offset + 8);
      const workloads = await Promise.all(chunk.map(counselor => listDocuments("leads", [
        query("equal", "owner", [counselor.$id]), query("equal", "stage", [...activeStages]), query("limit", undefined, [1]),
      ])));
      const next = chunk.find((counselor, index) => workloads[index].total < Number(counselor.routingCapacity) && (process.env.CRM_ROUTING_AVAILABILITY_ENABLED!=="true"||currentlyAvailable(counselor,Date.now())));
      if (next) {
        const nextTime = Math.max(Date.now(), (Date.parse(last?.routedAt ?? "") || 0) + 1);
        return { routedCounselor: next.$id, routedAt: new Date(nextTime).toISOString() };
      }
    }
    throw new Response("No available counselors have capacity for this enquiry.", { status: 409 });
  },guard);
}
