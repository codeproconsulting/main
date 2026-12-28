import {requireActiveTeam} from "./team-scope.server";
import {createHash} from "node:crypto";
import {parseFirstResponsePolicy,currentUnassignedEscalation,assignedFirstContactEligible,assignedFirstContactStart,workingTimeReached} from "./reminder-policy";
import {AppwriteError,getDocument,listDocuments,query,updateDocument} from "~/lib/appwrite.server";
import {allow,leadFor,serialized,staffAccessLock} from "./crm.server";
import {canManage,canUseCRM,isRestrictedManager,type Activity,type Lead,type Staff,type Task} from "./domain";
import type {CaseRecord} from "./operations.server";
import type {Appointment} from "./calendar.server";
import {appointmentReminderDueAt,currentAppointmentReminderOffsets,caseReminderDueAt,currentCaseReminderOffsets,eligibleCaseReviewer,currentTaskNotice,overdueTask,taskEscalationHours,delegatedTaskGrant} from "./reminder-policy";
export type Notice={$id:string;$createdAt:string;recipient:string;entityId:string;kind:string;title:string;body:string;read:boolean;sourceId:string;sourceVersion:number;dueAt:string;escalationHours?:string;reminderOffset?:string;policyHash?:string;assignedOwner?:string};
async function currentNotice(staff:Staff,notice:Notice,now:string){
 if(notice.recipient!==staff.$id||!["task","task-escalation","appointment","case","case-review","first-response","assigned-first-contact","handoff"].includes(notice.kind)||!notice.sourceId)return null;
 try{
  const delegation=process.env.CRM_TASK_DELEGATION_ENABLED==="true";
  const taskSource=notice.kind==="task"?await getDocument<Task>("tasks",notice.sourceId):null;
  const lead=taskSource?.delegatedFrom&&delegation?await getDocument<Lead>("leads",notice.entityId):await leadFor(staff,notice.entityId);
  if(notice.kind==="handoff"){
   if(process.env.CRM_LEAD_COLLABORATION_ENABLED!=="true")return null;const current=await getDocument<Staff>("staff",staff.$id);if(!current.active||current.revocationPending||!canUseCRM(current)||isRestrictedManager(current))return null;const currentLead=await leadFor(current,notice.entityId);if(currentLead.duplicateOf||currentLead.version!==lead.version)return null;const event=await getDocument<Activity>("activities",notice.sourceId);let details;try{details=JSON.parse(event.details);}catch{return null;}const expected=createHash('sha256').update(`handoff-notice:${event.$id}:${current.$id}`).digest('hex').slice(0,36);if(notice.$id!==expected||event.entityId!==lead.$id||event.entityType!=="lead"||event.event!=="Handoff note added"||!(details?.recipient===current.$id||Array.isArray(details?.recipients)&&details.recipients.includes(current.$id))||notice.sourceVersion!==1||notice.dueAt!==event.$createdAt)return null;return {...notice,eventAt:event.$createdAt,title:"Enquiry handoff note",body:"A team member mentioned you in an enquiry handoff."};
  }
  if(notice.kind==="first-response"){
   if(process.env.CRM_FIRST_RESPONSE_ESCALATION_ENABLED!=="true")return null;
   const current=await getDocument<Staff>('staff',staff.$id),raw=current.firstResponsePolicy||'',policy=parseFirstResponsePolicy(raw);
   const policyHash=createHash('sha256').update(raw).digest('hex').slice(0,32);if(!policy||notice.policyHash!==policyHash)return null;
   const due=currentUnassignedEscalation(lead,current,notice,now,policy);
   if(due===false)return null;
   if(due===null){
    const id=createHash('sha256').update(`first-response:${lead.$id}:${lead.version}:${current.$id}:${policyHash}`).digest('hex').slice(0,32);
    const progress=await getDocument<{leadId:string;leadVersion:number;recipient:string;policyHash:string;startAt:string;through:string;elapsedMs:string;reached:boolean}>('first_response_progress',id);
    if(notice.$id!==id||progress.leadId!==lead.$id||progress.leadVersion!==lead.version||progress.recipient!==current.$id||progress.policyHash!==policyHash||progress.startAt!==lead.$createdAt||progress.reached!==true||progress.elapsedMs!==String(policy.targetMinutes*60000)||!Number.isFinite(Date.parse(progress.through))||Date.parse(progress.through)<Date.parse(lead.$createdAt)||Date.parse(progress.through)>Date.parse(now))return null;
   }
   return {...notice,eventAt:lead.$createdAt,title:'Unassigned enquiry needs attention',body:'The enquiry has passed its working-hours response target. Assign a counselor.'};
  }
  if(notice.kind==="assigned-first-contact"){
   if(process.env.CRM_ASSIGNED_FIRST_CONTACT_ESCALATION_ENABLED!=="true"||process.env.CRM_FIRST_CONNECTED_PROJECTION_ENABLED!=="true"||!notice.assignedOwner)return null;
   const current=await getDocument<Staff>('staff',staff.$id),owner=await getDocument<Staff>('staff',notice.assignedOwner),raw=current.firstResponsePolicy||'',policy=parseFirstResponsePolicy(raw);
   const basis=assignedFirstContactStart(lead,process.env.CRM_ASSIGNED_FIRST_CONTACT_FROM_ASSIGNMENT_ENABLED==='true'&&process.env.CRM_ASSIGNMENT_TIMESTAMP_ENABLED==='true',now);if(!basis)return null;
   const policyHash=createHash('sha256').update(raw).digest('hex').slice(0,32),id=createHash('sha256').update(`assigned-first-contact:${lead.$id}:${lead.version}:${notice.assignedOwner}:${current.$id}:${policyHash}`).digest('hex').slice(0,32);
   if(!policy||notice.policyHash!==policyHash||notice.$id!==id||!assignedFirstContactEligible(lead,current,owner,{...notice,assignedOwner:notice.assignedOwner}))return null;
   const due=workingTimeReached(basis.at,now,policy);if(due===false)return null;
   if(due===null){const progressId=basis.assignmentBased?createHash('sha256').update(`assignment-progress:${id}:${basis.at}`).digest('hex').slice(0,32):id;const progress=await getDocument<{leadId:string;leadVersion:number;recipient:string;policyHash:string;startAt:string;through:string;elapsedMs:string;reached:boolean}>('first_response_progress',progressId);if(progress.leadId!==lead.$id||progress.leadVersion!==lead.version||progress.recipient!==current.$id||progress.policyHash!==policyHash||progress.startAt!==basis.at||progress.reached!==true||progress.elapsedMs!==String(policy.targetMinutes*60000)||!Number.isFinite(Date.parse(progress.through))||Date.parse(progress.through)<Date.parse(basis.at)||Date.parse(progress.through)>Date.parse(now))return null;}
   return {...notice,eventAt:basis.at,title:'Assigned enquiry needs contact review',body:'No connected contact is recorded. Review the enquiry and its contact history.'};
  }
  if(notice.kind==="appointment"){
   const booking=await getDocument<Appointment>("appointments",notice.sourceId);
   const offset=notice.reminderOffset?Number(notice.reminderOffset):60;
   if(notice.reminderOffset&&!["60","1440"].includes(notice.reminderOffset))return null;
   if(!currentAppointmentReminderOffsets(booking,lead,now,process.env.CRM_APPOINTMENT_REMINDER_OFFSETS_ENABLED==="true").includes(offset))return null;
   const dueAt=appointmentReminderDueAt(booking,lead,now,offset);
   if(!dueAt||lead.owner!==staff.$id||notice.sourceVersion!==booking.version||notice.dueAt!==dueAt)return null;
   return {...notice,eventAt:booking.startsAt,title:`Upcoming appointment: ${booking.title}`,body:`Starts ${booking.startsAt}.`};
  }
  if(notice.kind==="case"||notice.kind==="case-review"){
   const record=await getDocument<CaseRecord>("cases",notice.sourceId);
   const feature=process.env.CRM_CASE_REMINDER_OFFSETS_ENABLED==="true",offset=notice.reminderOffset?Number(notice.reminderOffset):1440;
   if(notice.reminderOffset&&!["1440","4320","10080"].includes(notice.reminderOffset))return null;
   if(!currentCaseReminderOffsets(record,lead,now,feature).includes(offset))return null;
   if(feature){const owner=await getDocument<Staff>("staff",record.owner);if(!owner.active||owner.revocationPending||!canUseCRM(owner))return null;}
   if(notice.kind==="case-review"){
    const reviewer=await getDocument<Staff>("staff",staff.$id),teamEnabled=process.env.CRM_TEAM_CASE_REVIEW_ENABLED==="true";
    let activeTeam=false;
    if(isRestrictedManager(reviewer)){if(!teamEnabled||!isRestrictedManager(staff)||reviewer.teamId!==staff.teamId)return null;await requireActiveTeam(reviewer);const currentLead=await leadFor(reviewer,notice.entityId);if(currentLead.teamId!==lead.teamId||currentLead.version!==lead.version)return null;activeTeam=true;}
    if(!feature||!eligibleCaseReviewer(reviewer,lead,activeTeam,teamEnabled)||record.reminderReviewer!==reviewer.$id||record.owner===reviewer.$id)return null;
   }
   else if(lead.owner!==staff.$id)return null;
   const dueAt=caseReminderDueAt(record,lead,now,offset);
   if(!dueAt||notice.sourceVersion!==record.version||notice.dueAt!==dueAt)return null;
   return {...notice,eventAt:record.deadline,title:notice.kind==="case-review"?"Application deadline review":"Upcoming application deadline",body:`Deadline ${record.deadline}.`};
  }
  const task=taskSource||await getDocument<Task>("tasks",notice.sourceId);
  if(notice.kind==='task-escalation'){
   if(process.env.ENABLE_TASK_ESCALATIONS!=="true")return null;
   const current=await getDocument<Staff>('staff',staff.$id),hours=taskEscalationHours(current);
   if(!hours||notice.escalationHours!==String(hours)||notice.entityId!==lead.$id||notice.sourceId!==task.$id||notice.sourceVersion!==task.version||notice.dueAt!==task.dueAt||!overdueTask(task,lead,now,hours,delegation))return null;
   return {...notice,eventAt:task.dueAt,title:`Overdue follow-up escalation: ${task.title}`,body:`Overdue by at least ${hours} hours. Review the enquiry with its assigned counselor.`};
  }
  if(task.delegatedFrom){const current=await getDocument<Staff>("staff",staff.$id);if(!delegatedTaskGrant(current,task,lead,delegation))return null;}
  if(!currentTaskNotice(notice,task,lead,staff.$id,now,delegation,process.env.CRM_TASK_REMINDER_OFFSETS_ENABLED==="true"))return null;
  return {...notice,eventAt:task.dueAt,title:`${notice.reminderOffset&&notice.reminderOffset!=="0"?"Upcoming follow-up":"Follow-up due"}: ${task.title}`,body:`Due ${task.dueAt}. Open ${task.delegatedFrom?"the follow-up":"the lead"} to record an outcome.`};
 }catch(error){if((error instanceof Response&&[403,404].includes(error.status))||(error instanceof AppwriteError&&error.status===404))return null;throw error;}
}
async function currentTeamReviewer(staff:Staff){
 if(process.env.CRM_TEAM_CASE_REVIEW_ENABLED!=="true"||!isRestrictedManager(staff))throw new Response("Team review reminders are unavailable.",{status:403});
 const current=await getDocument<Staff>('staff',staff.$id);allow(current.$id===staff.$id&&current.active&&!current.revocationPending&&isRestrictedManager(current)&&current.managerScope==='team'&&current.teamId===staff.teamId&&canUseCRM(current));await requireActiveTeam(current);return current;
}
const pageSize = 25;
const scanLimit = 4;
const cursorPattern = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/;

async function checkInboxAccess(staff: Staff) {
  if (isRestrictedManager(staff)) {
    await serialized(staffAccessLock, () => currentTeamReviewer(staff));
    return;
  }
  const current = await getDocument<Staff>('staff', staff.$id);
  allow(current.$id === staff.$id && current.active && !current.revocationPending &&
    current.role === staff.role && current.managerScope === staff.managerScope &&
    current.teamId === staff.teamId && canUseCRM(current) && !isRestrictedManager(current));
}

async function noticePage(staff: Staff, cursor: string, now: string, mode: 'page' | 'count' | 'seek') {
  allow(canUseCRM(staff));
  if (cursor && !cursorPattern.test(cursor)) throw new Response('Invalid reminder page', { status: 400 });
  const team = isRestrictedManager(staff);
  if (team) await checkInboxAccess(staff);
  const result = await listDocuments<Notice>('notifications', [
    query('equal', 'recipient', [staff.$id]), query('orderDesc', '$createdAt'), query('orderDesc', '$id'),
    query('limit', undefined, [pageSize]), ...(cursor ? [query('cursorAfter', undefined, [cursor])] : []),
  ]);
  const next = result.documents.length === pageSize ? result.documents.at(-1)!.$id : '';
  if (next && (next === cursor || !cursorPattern.test(next))) {
    throw new Response('Reminder page could not advance.', { status: 503 });
  }
  const notices = [];
  for (const notice of result.documents) {
    if ((team && notice.kind !== 'case-review') || (mode !== 'page' && notice.read)) continue;
    const current = team
      ? await serialized(`lead:${notice.entityId}`, () =>
          serialized(staffAccessLock, () => currentNotice(staff, notice, now)))
      : await currentNotice(staff, notice, now);
    if (current) {
      notices.push(current);
      if (mode === 'seek') break;
    }
  }
  if (team || (mode === 'page' && notices.length)) await checkInboxAccess(staff);
  return { notices, next };
}

export function noticesFor(staff: Staff, cursor = '', now = new Date().toISOString()) {
  return noticePage(staff, cursor, now, 'page');
}

// A cursor identifies a stored page, even if none of its sources are still visible.
// Count and seek use the same access checks and never change a notification.
async function scanUnread(staff: Staff, cursor: string, now: string, mode: 'count' | 'seek') {
  const visited = new Set<string>();
  let unread = 0;
  for (;;) {
    visited.add(cursor);
    const result = await noticePage(staff, cursor, now, mode);
    if (result.next && visited.has(result.next)) throw new Response('Reminder pages repeated.', { status: 503 });
    unread += result.notices.length;
    if (!result.next || visited.size === scanLimit || (mode === 'seek' && unread)) {
      if (!isRestrictedManager(staff)) await checkInboxAccess(staff);
      return { after: cursor, unread, partial: Boolean(result.next) };
    }
    cursor = result.next;
  }
}

export async function findOlderUnread(staff: Staff, after: string, now = new Date().toISOString()) {
  if (!after) throw new Response('Choose an older reminder page.', { status: 400 });
  const { after: selected, unread, partial } = await scanUnread(staff, after, now, 'seek');
  return { after: selected, outcome: unread ? 'found' : partial ? 'more' : 'end' } as const;
}

export async function unreadReminderSummary(staff: Staff, now = new Date().toISOString()) {
  allow(canUseCRM(staff) && !isRestrictedManager(staff));
  const { unread, partial } = await scanUnread(staff, '', now, 'count');
  return { unread, partial, asOf: now };
}
export async function readNotice(staff: Staff, id: string, now = new Date().toISOString()) {
  allow(canUseCRM(staff));
  if (!cursorPattern.test(id)) throw new Response('Invalid reminder.', { status: 400 });
  const team = isRestrictedManager(staff);
  if (team) await checkInboxAccess(staff);
  async function getNotice() {
    try {
      const notice = await getDocument<Notice>('notifications', id);
      allow(notice.$id === id && notice.recipient === staff.$id && (!team || notice.kind === 'case-review'));
      return notice;
    } catch (error) {
      if (error instanceof AppwriteError && error.status === 404) throw new Response('Reminder not found', { status: 404 });
      throw error;
    }
  }
  const initial = await getNotice();
  return serialized(`lead:${initial.entityId}`, () => serialized(staffAccessLock, async () => {
    if (team) await currentTeamReviewer(staff);
    const notice = await getNotice();
    if (notice.entityId !== initial.entityId || notice.kind !== initial.kind ||
        notice.sourceId !== initial.sourceId || notice.sourceVersion !== initial.sourceVersion ||
        !await currentNotice(staff, notice, now)) {
      throw new Response('This reminder is no longer current. Refresh the inbox.', { status: 409 });
    }
    if (!team) await checkInboxAccess(staff);
    if (!notice.read) await updateDocument('notifications', id, { read: true });
  }));
}

export type WorkerHealth={status:string;startedAt:string;finishedAt:string;lastSuccessAt:string;summary:string;errorCount:number};
export async function reminderHealth(staff:Staff,now=Date.now()){
 allow(canManage(staff));
 try{const health=await getDocument<WorkerHealth>("worker_health","reminders");const latest=Date.parse(health.finishedAt||health.startedAt);return {status:!Number.isFinite(latest)||now-latest>180000?"stale":health.status,lastSuccessAt:health.lastSuccessAt||"",errorCount:health.errorCount};}
 catch(error){if(error instanceof AppwriteError&&error.status===404)return {status:"not started",lastSuccessAt:"",errorCount:0};return {status:"unavailable",lastSuccessAt:"",errorCount:0};}
}
