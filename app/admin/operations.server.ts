import {leadServices} from '~/lib/lead-contact';
import {enforceCounselorAvailability} from './counselor-availability.server';
import {closedCaseStages} from "./reminder-policy";
import {requireActiveTeam} from "./team-scope.server";
import {createHash,randomUUID} from "node:crypto";
import {AppwriteError,createDocument,getDocument,listDocuments,query,updateDocument} from "~/lib/appwrite.server";
import {caseStagesFor,canManage,canUseCRM,isRestrictedManager,type Activity,type Staff} from "./domain";
import {allow,audit,dateField,definitiveWriteRejection,field,leadFor,writableEnquiry,scopedQueue,staffAccessLock,serialized,UnconfirmedMutation,withCurrentTeamManager} from "./crm.server";
export type CaseRecord={reminderOffsets?:string;reminderReviewer?:string;$id:string;leadId:string;owner:string;kind:string;institution:string;course:string;country:string;intake:string;stage:string;deadline:string;notes:string;version:number};
import {appointmentReminderSetting,appointmentCalendarLock,appointmentTime,assertCalendarAvailable,type Appointment} from "./calendar.server";
import {appointmentAttendeeData,appointmentAttendeesFromForm} from './appointment-attendees';
export type {Appointment} from "./calendar.server";

export const caseDeadlineFilters = ["overdue", "today", "week"] as const;
export type CaseDeadlineFilter = typeof caseDeadlineFilters[number];
const dayMs = 86_400_000;
const karachiOffset = 5 * 3_600_000;

export function caseDeadlineRange(filter: CaseDeadlineFilter,now: number) {
 const today = Math.floor((now + karachiOffset) / dayMs) * dayMs - karachiOffset;
 return filter === "overdue" ? {start: -Infinity,end:now} : {start:now,end:today+(filter === "today" ? 1 : 7)*dayMs};
}
export function matchesCaseDeadline(record: Pick<CaseRecord,"stage"|"deadline">, filter: CaseDeadlineFilter, now: number) {
 const deadline = Date.parse(record.deadline);
 const {start,end}=caseDeadlineRange(filter,now);
 return !closedCaseStages.includes(record.stage)&&deadline>=start&&deadline<end;
}

export async function leadAppointmentPage(staff:Staff,id:string,after=''){
 if(process.env.CRM_NEXT_ACTION_ENABLED!=="true")throw new Response("Appointment review is unavailable.",{status:404});
 const valid=(value:string)=>/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(value);
 if(!valid(id)||after&&!valid(after))throw new Response("Invalid appointment review.",{status:400});
 return serialized(`lead:${id}`,()=>serialized(staffAccessLock,async()=>{
  const actor=await getDocument<Staff>("staff",staff.$id);allow(actor.active&&!actor.revocationPending&&canUseCRM(actor)&&isRestrictedManager(actor)===isRestrictedManager(staff)&&(!isRestrictedManager(actor)||actor.teamId===staff.teamId));
  if(isRestrictedManager(actor))await requireActiveTeam(actor);
  const lead=await leadFor(actor,id);
  const page=await listDocuments<Appointment>("appointments",[query("equal","leadId",[id]),query("equal","status",["Booked"]),query("orderAsc","$id"),query("limit",undefined,[25]),...(after?[query("cursorAfter",undefined,[after])]:[])]);
  return {lead:{id:lead.$id,name:lead.name,version:lead.version},stale:canManage(actor)?page.documents.filter(row=>row.owner!==lead.owner||!lead.owner).map(row=>({id:row.$id,title:row.title,startsAt:row.startsAt,endsAt:row.endsAt,version:row.version})):[],appointments:page.documents.filter(row=>row.owner===lead.owner&&Boolean(lead.owner)).map(row=>({id:row.$id,title:row.title,startsAt:row.startsAt,endsAt:row.endsAt})),hidden:page.documents.some(row=>row.owner!==lead.owner||!lead.owner),next:page.documents.length===25?page.documents.at(-1)!.$id:""};
 }));
}

export async function reconcileAppointmentAssignment(staff:Staff,id:string,input:{appointmentId:string;leadVersion:number;appointmentVersion:number;reason:string}){
 if(process.env.CRM_NEXT_ACTION_ENABLED!=="true")throw new Response("Appointment review is unavailable.",{status:404});
 const valid=(value:unknown):value is string=>typeof value==="string"&&/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(value);
 if(!valid(id)||!input||!valid(input.appointmentId)||![input.leadVersion,input.appointmentVersion].every(value=>Number.isSafeInteger(value)&&value>0&&value<Number.MAX_SAFE_INTEGER)||typeof input.reason!=="string"||!input.reason.trim()||input.reason.length>2000)throw new Response("Enter a current appointment and reason.",{status:400});
 return serialized(`lead:${id}`,()=>serialized(staffAccessLock,()=>serialized(appointmentCalendarLock,async()=>{
  const actor=await getDocument<Staff>("staff",staff.$id);allow(actor.active&&!actor.revocationPending&&canManage(actor));
  const lead=await leadFor(actor,id);const appointment=await getDocument<Appointment>("appointments",input.appointmentId);
  if(lead.version!==input.leadVersion||appointment.version!==input.appointmentVersion||appointment.leadId!==id||appointment.status!=="Booked"||!lead.owner||appointment.owner===lead.owner)throw new Response("The enquiry or appointment changed. Reload.",{status:409});
  const owner=await getDocument<Staff>("staff",lead.owner);allow(owner.active&&!owner.revocationPending&&canUseCRM(owner)&&!isRestrictedManager(owner));
  await assertCalendarAvailable(lead.owner,[appointment],new Set([appointment.$id]));
  const changes={owner:lead.owner,version:appointment.version+1},details={appointmentId:appointment.$id,before:{owner:appointment.owner,version:appointment.version},after:changes,reason:input.reason.trim()};let event;
  try{event=await audit(actor,id,"lead","Appointment assignment repair requested",details);}catch(error){if(definitiveWriteRejection(error))throw error;throw new UnconfirmedMutation("Appointment repair audit needs reconciliation.");}
  try{await updateDocument("appointments",appointment.$id,changes);await updateDocument("activities",event.$id,{event:"Appointment assignment repaired"});}catch(error){if(definitiveWriteRejection(error))throw new UnconfirmedMutation("Appointment repair may be incomplete; reconcile before retrying.");throw new UnconfirmedMutation("Appointment repair needs administrator reconciliation.");}
  return {saved:true};
 })));
}

export function scopedRecords<T extends {leadId:string}>(staff: Staff, collection: "cases" | "appointments", page = 1) {
  return scopedQueue<T>(staff, collection, [query("orderDesc", "$createdAt")], page);
}
export async function caseWithEnquiry(staff: Staff, id: string) {
 allow(staff.active && !staff.revocationPending && canUseCRM(staff) && !isRestrictedManager(staff));
 const record = await getDocument<CaseRecord>("cases",id).catch(error=>{
  if(error instanceof AppwriteError && error.status===404)throw new Response("Application not found",{status:404});
  throw error;
 });
 const lead=await leadFor(staff,record.leadId);
 allow(record.$id===id && lead.$id===record.leadId && (canManage(staff)||(record.owner===staff.$id&&lead.owner===staff.$id)));
 return {record,lead};
}
export async function caseFor(staff: Staff,id: string) {
 return (await caseWithEnquiry(staff,id)).record;
}
export const caseDetailFields = ["institution", "course", "country", "intake"] as const;

function caseDetails(form: FormData, kind: string) {
 const details = { institution: field(form,"institution",300), course: field(form,"course",300),
   country: field(form,"country",150), intake: field(form,"intake",100) };
 if (!details.institution || !details.country || (kind === "Education" && !details.course)) {
  throw new Response(kind === "Education" ? "Enter an institution, course and destination." :
    "Enter a visa category and destination.", {status:400});
 }
 return details;
}

export async function updateCaseProgress(staff: Staff,id: string,form: FormData){
 const initial=await caseFor(staff,id);
 return serialized(`lead:${initial.leadId}`,()=>serialized(staffAccessLock,async()=>{
  const actor=await getDocument<Staff>("staff",staff.$id);
  allow(actor.active&&canUseCRM(actor)&&!actor.revocationPending&&!isRestrictedManager(actor));
  const current=await caseFor(actor,id);
  const lead=await writableEnquiry(actor,current.leadId);
  if(current.leadId!==initial.leadId||current.owner!==lead.owner||Number(field(form,"version"))!==current.version)throw new Response("Application changed or assignment needs reconciliation. Reload before saving.",{status:409});
  const stage=field(form,"stage",80),deadline=dateField(field(form,"deadline",40));
  if(!caseStagesFor(current.kind).includes(stage))throw new Response("Invalid application stage",{status:400});
  const details = form.has("institution") ? caseDetails(form,current.kind) : {};
  const changes={...details,stage,deadline,version:current.version+1};
  const event=await audit(actor,current.leadId,"lead","Application save requested",{state:"pending",caseId:id,before:{stage:current.stage,deadline:current.deadline,version:current.version},after:changes});
  const updated=await updateDocument<CaseRecord>("cases",id,changes).catch(error=>{
   if(definitiveWriteRejection(error))throw error;
   throw new UnconfirmedMutation("Application update is uncertain. An administrator must reconcile it before releasing its locks.");
  });
  await updateDocument("activities",event.$id,{event:"Application updated",details:JSON.stringify({state:"completed",caseId:id,...changes})});
  return updated;
 }));
}
export async function saveCase(staff: Staff, form: FormData, submissionId?: string) {
 allow(staff.active&&!staff.revocationPending&&canUseCRM(staff)&&!isRestrictedManager(staff));
 const id = field(form, "id", 36), leadId = field(form, "leadId", 36);
 const save = async (staff: Staff) => {
 const lead=await writableEnquiry(staff,leadId);
 const current=id?await getDocument<CaseRecord>("cases",id):null;if(current){allow(current.leadId===leadId);if(current.version!==Number(field(form,"version")))throw new Response("Application changed. Refresh before saving.",{status:409});}
 if(current&&current.owner!==lead.owner)throw new Response("Application assignment changed. Review it before editing.",{status:409});
 const selectedVersion=field(form,"selectedLeadVersion",16);
 const staleSelection=form.has("selectedLeadVersion")&&(!Number.isSafeInteger(lead.version)||lead.version<1||String(lead.version)!==selectedVersion);
 if(staleSelection&&!submissionId)throw new Response("The enquiry changed. Check it before saving.",{status:409});
 const kind=field(form,"kind",30),stage=field(form,"stage",80);if(!["Education","Immigration"].includes(kind)||!caseStagesFor(kind).includes(stage))throw new Response("Invalid application type or stage",{status:400});
 if(current&&current.kind!==kind)throw new Response("Application service cannot be changed. Create a separate application for the other service.",{status:400});
 const payload={leadId,owner:lead.owner,kind,...caseDetails(form,kind),stage,deadline:dateField(field(form,"deadline",40)),notes:field(form,"notes",10000),version:(current?.version??0)+1};
 if(!lead.owner)throw new Response("Assign the lead before creating or updating an application.",{status:400});
 const assignee=await getDocument<Staff>("staff",lead.owner);allow(assignee.active&&!assignee.revocationPending&&canUseCRM(assignee)&&!isRestrictedManager(assignee));
 if (submissionId) {
   const caseId = createHash("sha256").update(`application:${staff.$id}:${leadId}:${submissionId}`).digest("hex").slice(0, 36);
   const { owner, ...submitted } = payload;
   const fingerprint = createHash("sha256").update(JSON.stringify(submitted)).digest("hex");
   const entry = { actor: staff.$id, entityId: leadId, entityType: "lead", event: "Application save requested",
     details: JSON.stringify({ caseId, fingerprint, state: "pending" }) };
   // A retry can read a completed submission after the lead changed. A stale
   // selection must never create a new intent, or resume an interrupted write.
   const intent = staleSelection ? await getDocument<Activity>("activities",caseId).catch(error=>{
     if(error instanceof AppwriteError && error.status===404)throw new Response("The enquiry changed. Choose it again.",{status:409});
     throw error;
   }) : await createDocument("activities", entry, caseId).catch(
     error => getDocument<Activity>("activities", caseId).catch(() => { throw error; }),
   );
   const saved = JSON.parse(intent.details);
   if (intent.actor !== staff.$id || intent.entityId !== leadId || intent.entityType !== "lead" ||
       saved.fingerprint !== fingerprint || !["pending", "completed"].includes(saved.state)) {
     throw new Response("This submission already belongs to another application.", { status: 409 });
   }
   if(staleSelection&&saved.state!=="completed")throw new Response("Check the previous application request before continuing.",{status:409});
   const record = saved.state === "completed" ? await caseFor(staff, caseId) :
     await createDocument("cases", payload, caseId).catch(
       error => caseFor(staff, caseId).catch(() => { throw error; }),
     );
   if (record.leadId !== leadId || record.owner !== owner) {
     throw new Response("Application assignment needs reconciliation.", { status: 409 });
   }
   if (saved.state === "pending") await updateDocument("activities", caseId, {
     event: "Application created", details: JSON.stringify({ caseId, fingerprint, state: "completed" }),
   });
   return record;
 }
 const caseId=current?.$id||randomUUID();
 const event=await audit(staff,leadId,"lead","Application save requested",{state:"pending",caseId,fromVersion:current?.version??0,toVersion:payload.version,stage});
 const record=current?await updateDocument<CaseRecord>("cases",caseId,payload):await createDocument("cases",payload,caseId);
 await updateDocument("activities",event.$id,{event:current?"Application updated":"Application created",details:JSON.stringify({state:"completed",caseId,stage,version:payload.version})});return record;
 };
 return serialized(`lead:${leadId}`, () => serialized(staffAccessLock, async () => {
   const actor = await getDocument<Staff>("staff", staff.$id);
   allow(actor.$id===staff.$id&&actor.active && !actor.revocationPending && !isRestrictedManager(actor) && canUseCRM(actor) && actor.role===staff.role);
   return save(actor);
 }));
}
export async function updateTeamCase(staff: Staff, id: string, form: FormData) {
  allow(staff.active && isRestrictedManager(staff) && !!id);
  const readCase = () => getDocument<CaseRecord>("cases", id).catch(error => {
    if (error instanceof AppwriteError && error.status === 404) throw new Response("Application not found", {status:404});
    throw error;
  });
  const readLead = (leadId: string) => writableEnquiry(staff, leadId).catch(error => {
    if (error instanceof Response && error.status === 404) throw new Response("Application not found", {status:404});
    throw error;
  });
  const initial = await readCase();
  await readLead(initial.leadId);
  return serialized(`lead:${initial.leadId}`, () => withCurrentTeamManager(staff, async () => {
    const current = await readCase();
    if (current.leadId !== initial.leadId) throw new Response("Application changed. Refresh before saving.", {status:409});
    const lead = await readLead(current.leadId);
    if (!lead.owner || current.owner !== lead.owner || Number(field(form, "version")) !== current.version) {
      throw new Response("The application changed or its assignment needs reconciliation. Refresh before saving.", {status:409});
    }
    const stage = field(form, "stage", 80);
    if (!caseStagesFor(current.kind).includes(stage)) throw new Response("Choose a valid application stage.", {status:400});
    const deadline = form.has("deadline") ? dateField(field(form, "deadline", 40)) : current.deadline;
    const changes = { stage, deadline, version: current.version + 1 };
    const event = await audit(staff, current.leadId, "lead", "Application save requested", {
      state:"pending", caseId:id, before:{stage:current.stage,deadline:current.deadline,version:current.version}, after:changes,
    });
    try {
      await updateDocument("cases", id, changes);
    } catch (error) {
      if (definitiveWriteRejection(error)) throw error;
      throw new UnconfirmedMutation("The application change may have saved. Ask an administrator to reconcile it before retrying.");
    }
    await updateDocument("activities", event.$id, {event:"Application updated",
      details:JSON.stringify({state:"completed",caseId:id,...changes})}).catch(() => undefined);
    return id;
  }));
}
export async function appointmentFor(staff: Staff,id: string){
 allow(staff.active&&canUseCRM(staff)&&!isRestrictedManager(staff));
 const record=await getDocument<Appointment>("appointments",id).catch(error=>{
  if(error instanceof AppwriteError&&error.status===404)throw new Response("Appointment not found",{status:404});
  throw error;
 });
 const lead=await leadFor(staff,record.leadId);
 allow(canManage(staff)||(record.owner===staff.$id&&lead.owner===staff.$id));
 return record;
}
export async function saveAppointment(staff: Staff, form: FormData, teamRecordId?: string, mobileEdit?: "outcome" | "reschedule" | "reminders") {
  const teamManager = isRestrictedManager(staff);
  allow(staff.active && canUseCRM(staff) && (!teamManager || Boolean(teamRecordId)));
  const id = teamManager ? teamRecordId! : field(form, "id", 36);
  if (mobileEdit && !id)throw new Response("Select an existing appointment.",{status:400});
  const readAppointment = () => getDocument<Appointment>("appointments", id).catch(error => {
    if (error instanceof AppwriteError && error.status === 404) throw new Response("Appointment not found", { status: 404 });
    throw error;
  });
  const leadId = teamManager ? (await readAppointment()).leadId : field(form, "leadId", 36);
  const readLead = () => writableEnquiry(staff, leadId).catch(error => {
    if (teamManager && error instanceof Response && error.status === 404) throw new Response("Appointment not found", { status: 404 });
    throw error;
  });
  if (teamManager) await readLead();
  const newBooking = !id && !teamManager;
  const reminderEdit=mobileEdit==="reminders"||form.has("reminderOffsets");
  const save = () => serialized(appointmentCalendarLock, async () => {
    if (newBooking||mobileEdit||reminderEdit||!teamManager&&(process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED==="true"||process.env.CRM_COUNSELOR_AVAILABILITY_ENFORCE_ENABLED==="true")) {
      staff=await getDocument<Staff>("staff",staff.$id);
      allow(staff.active&&canUseCRM(staff)&&!isRestrictedManager(staff)&&!staff.revocationPending);
    }
    const reminderSetting=reminderEdit?appointmentReminderSetting(field(form,"reminderOffsets",16)):undefined;
    if(reminderEdit)allow(canManage(staff)&&!teamManager);
    const lead = await readLead();
    if (newBooking && form.has("selectedLeadVersion") &&
        (form.getAll("selectedLeadVersion").length !== 1 || form.get("selectedLeadVersion") !== String(lead.version)))
      throw new Response("The enquiry changed. Choose it again before booking.", { status: 409 });
    if (!lead.owner) throw new Response("Assign the lead before booking an appointment.", { status: 400 });
    const assignee = await getDocument<Staff>("staff", lead.owner);
    allow(assignee.active && !assignee.revocationPending && canUseCRM(assignee) && (process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED!=="true" || !isRestrictedManager(assignee)));

    let current: Appointment | null = null;
    if (id) {
      current = await readAppointment();
      if (teamManager && current.leadId !== leadId) throw new Response("Appointment changed. Refresh before saving.", { status: 409 });
      allow(current.leadId === leadId);
      if (current.owner !== lead.owner) throw new Response("Reconcile the lead handoff before editing this appointment.", { status: 409 });
      if (current.version !== Number(field(form, "version"))) throw new Response("Appointment changed. Refresh before saving.", { status: 409 });
    }

    const startsAt = appointmentTime(mobileEdit === "outcome"||mobileEdit === "reminders" ? current!.startsAt : field(form, "startsAt", 40));
    const endsAt = appointmentTime(mobileEdit === "outcome"||mobileEdit === "reminders" ? current!.endsAt : field(form, "endsAt", 40));
    const status = mobileEdit === "reminders"?current!.status:field(form, "status", 30);
    const title = (teamManager || mobileEdit) ? current!.title : field(form, "title", 300);
    const reason = field(form, "reason", 2000),availabilityOverrideReason=field(form,"availabilityOverrideReason",1000);
    if(reminderEdit&&!reason)throw new Response("Record a reason for changing reminder times.",{status:400});
    if (!title || endsAt <= startsAt || !["Booked", "Completed", "Cancelled", "No show"].includes(status)) {
      throw new Response("Enter a title, a valid time range and a booking status.", { status: 400 });
    }
    const moved = !!current && (Date.parse(current.startsAt) !== Date.parse(startsAt) || Date.parse(current.endsAt) !== Date.parse(endsAt));
    if (mobileEdit === "reschedule" && !moved) {
      throw new Response("Change the start or end time to reschedule.", { status: 400 });
    }
    const changedStatus = current?.status !== status;
    if (!current && status !== "Booked") throw new Response("New appointments must start as Booked.", { status: 400 });
    if (current && current.status !== "Booked" && (reminderEdit || teamManager || mobileEdit || moved || changedStatus)) {
      throw new Response("This appointment is closed. Create a new booking to schedule another meeting.", { status: 400 });
    }
    if (moved && status !== "Booked") throw new Response("Save a reschedule separately from an outcome.", { status: 400 });
    if (changedStatus && ["Completed", "No show"].includes(status) && Date.parse(startsAt) > Date.now()) {
      throw new Response("Record the outcome after the appointment starts.", { status: 400 });
    }
    if ((moved || (changedStatus && ["Cancelled", "No show"].includes(status))) && !reason) {
      throw new Response("Enter a reason for rescheduling, cancellation or no-show.", { status: 400 });
    }
    if(availabilityOverrideReason&&(status!=="Booked"||current&&!moved))throw new Response("An availability override applies only to a new booking or reschedule.",{status:400});
    const availabilityOverrideUsed=status === "Booked" && (!current || moved) ? enforceCounselorAvailability(assignee,startsAt,endsAt,staff,availabilityOverrideReason):false;
    if (status === "Booked") await assertCalendarAvailable(lead.owner, [{ startsAt, endsAt }], new Set(id ? [id] : []));

    if(form.has('attendeesPresent')&&(current||teamManager||mobileEdit))throw new Response('Use the attendee editor for existing appointments.',{status:400});
    const attendeeSetting=form.has('attendeesPresent')?appointmentAttendeeData(appointmentAttendeesFromForm(form)):undefined;
    const serviceType=form.has('serviceType')?field(form,'serviceType',100):undefined;
    if(serviceType!==undefined&&(current||process.env.CRM_APPOINTMENT_SERVICE_TYPE_ENABLED!=='true'||(serviceType!==''&&!leadServices.includes(serviceType))))throw new Response('Appointment service is unavailable or invalid.',{status:400});
    const payload = { ...reminderSetting,...attendeeSetting,...(serviceType!==undefined?{serviceType}:{}),leadId, owner: lead.owner, title, startsAt, endsAt, status, location: teamManager || mobileEdit ? current!.location : field(form, "location", 1000), notes: teamManager || mobileEdit ? current!.notes : field(form, "notes", 10000), version: (current?.version ?? 0) + 1 };
    const appointmentId = current?.$id ?? randomUUID();
    if(current&&process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED==="true"){const {requireNextAction}=await import("./next-action.server");await requireNextAction(lead,{appointmentId:current.$id,appointment:{$id:appointmentId,...payload}});}
    const details = { appointmentId, fromVersion: current?.version ?? 0, toVersion: payload.version, status, startsAt, endsAt, reason,...(availabilityOverrideUsed?{availabilityOverrideReason}:{}),...(reminderSetting?{beforeReminderOffsets:current?.reminderOffsets||"60,1440",...reminderSetting}:{}) };
    const event = await audit(staff, leadId, "lead", "Appointment save requested", { ...details, state: "pending" });
    let record;
    try {
      record = current
        ? await updateDocument<Appointment>("appointments", appointmentId, teamManager || mobileEdit
          ? { ...reminderSetting,startsAt, endsAt, status, version: payload.version }
          : payload)
        : await createDocument("appointments", payload, appointmentId);
    } catch (error) {
      if((attendeeSetting||serviceType!==undefined)&&!current){if(definitiveWriteRejection(error))throw error;const confirmed=await getDocument<Appointment>("appointments",appointmentId).catch(()=>null);if(confirmed&&confirmed.leadId===leadId&&confirmed.owner===lead.owner&&confirmed.version===payload.version&&(!attendeeSetting||confirmed.attendees===attendeeSetting.attendees)&&(serviceType===undefined||confirmed.serviceType===serviceType)&&confirmed.startsAt===startsAt&&confirmed.endsAt===endsAt&&confirmed.title===title&&confirmed.status===status&&confirmed.location===payload.location&&confirmed.notes===payload.notes&&(!reminderSetting||confirmed.reminderOffsets===reminderSetting.reminderOffsets))record=confirmed;else throw new UnconfirmedMutation('Appointment booking needs reconciliation before retrying.');}
      else if(reminderEdit&&current){const confirmed=await getDocument<Appointment>("appointments",appointmentId).catch(()=>null);if(confirmed&&confirmed.version===payload.version&&confirmed.reminderOffsets===reminderSetting?.reminderOffsets&&confirmed.startsAt===startsAt&&confirmed.endsAt===endsAt&&confirmed.status===status)record=confirmed;else if(definitiveWriteRejection(error))throw error;else throw new UnconfirmedMutation("Appointment reminder settings need reconciliation before retrying.");}
      else if ((teamManager || mobileEdit || availabilityOverrideUsed || process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED==="true") && !definitiveWriteRejection(error)) {
        throw new UnconfirmedMutation("The appointment change may have saved. Ask an administrator to reconcile it before retrying.");
      }
      else throw error;
    }
    const complete = updateDocument("activities", event.$id, { event: "Appointment saved", details: JSON.stringify({ ...details, state: "completed" }) });
    if (teamManager&&process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED!=="true") await complete.catch(() => undefined);
    else if(teamManager||reminderEdit||attendeeSetting||serviceType!==undefined||availabilityOverrideUsed||process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED==="true")await complete.catch(()=>{throw new UnconfirmedMutation("Appointment saved but its audit needs reconciliation.");});
    else await complete;
    return record;
  });
  return serialized(`lead:${leadId}`, () => teamManager ? withCurrentTeamManager(staff, save) : newBooking||mobileEdit||reminderEdit||process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED==="true"||process.env.CRM_COUNSELOR_AVAILABILITY_ENFORCE_ENABLED==="true" ? serialized(staffAccessLock,save) : save());
}
