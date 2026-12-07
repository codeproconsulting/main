import {stages} from './domain';
import {closedLeadStages, currentTaskAssignment, type ReminderLead, type ReminderTask} from './reminder-policy';

type Appointment = {$id:string;leadId:string;owner:string;status:string;startsAt:string;endsAt:string;version:number};
type Exception = {leadId:string;reason:string;expiresAt:string;version:number};
type Lead = ReminderLead & {nextFollowUp:string};
export type NextAction =
 | {status:'closed'|'unassigned'|'missing'|'needs-review'}
 | {status:'action';kind:'follow-up'|'appointment'|'scheduled-date';at:string}
 | {status:'exception';reason:string;expiresAt:string};

// Inputs must be a complete, scoped snapshot; callers must fail closed when a scan is truncated.
export function nextAction(lead:Lead,tasks:ReminderTask[],appointments:Appointment[],exception:Exception|null,now:number,delegationEnabled=false):NextAction {
 if(!Number.isFinite(now))return {status:'needs-review'};
 if(!stages.some(stage=>stage===lead.stage))return {status:'needs-review'};
 if(closedLeadStages.includes(lead.stage))return {status:'closed'};
 if(!lead.owner?.trim())return {status:'unassigned'};
 let invalid=false;
 for(const task of tasks){
  if(task.status!=='Open'||task.leadId!==lead.$id)continue;
  if(!currentTaskAssignment(task,lead,delegationEnabled)||!Number.isSafeInteger(task.version)||task.version<1||!Number.isFinite(Date.parse(task.dueAt))){invalid=true;continue;}
  return {status:'action',kind:'follow-up',at:task.dueAt};
 }
 for(const appointment of appointments){
  if(appointment.status!=='Booked'||appointment.leadId!==lead.$id)continue;
  const start=Date.parse(appointment.startsAt),end=Date.parse(appointment.endsAt);
  if(appointment.owner!==lead.owner||!Number.isSafeInteger(appointment.version)||appointment.version<1||!Number.isFinite(start)||!Number.isFinite(end)||end<=start){invalid=true;continue;}
  if(end>now)return {status:'action',kind:'appointment',at:appointment.startsAt};
 }
 if(lead.nextFollowUp){const due=Date.parse(lead.nextFollowUp);if(!Number.isFinite(due))invalid=true;else if(due>now)return {status:'action',kind:'scheduled-date',at:lead.nextFollowUp};}
 if(exception){
  const expiry=Date.parse(exception.expiresAt);
  if(exception.leadId!==lead.$id||typeof exception.reason!=='string'||!exception.reason.trim()||!Number.isFinite(expiry)||!Number.isSafeInteger(exception.version)||exception.version<1)invalid=true;
  else if(expiry>now)return {status:'exception',reason:exception.reason,expiresAt:exception.expiresAt};
 }
 return {status:invalid?'needs-review':'missing'};
}
