// Shared by server loaders and the Node reminder runner; no credentials or I/O.
export const closedLeadStages = ["Archived", "Lost", "Not eligible"];
export type ReminderTask = {delegatedFrom?:string;delegatedTeam?:string;delegatedBy?:string;delegatedAt?:string;$id:string;leadId:string;owner:string;status:string;dueAt:string;version:number;reminderOffsets?:string};
export type ReminderLead = {teamId?:string;$id:string;owner:string;stage:string};
export function dueTask(task:ReminderTask,lead:ReminderLead,now:string,delegationEnabled=false){
 const due=Date.parse(task.dueAt),time=Date.parse(now);
 return currentTaskAssignment(task,lead,delegationEnabled)&&!closedLeadStages.includes(lead.stage)&&task.status==="Open"&&Number.isInteger(task.version)&&task.version>0&&Number.isFinite(due)&&Number.isFinite(time)&&due<=time;
}
export function currentTaskNotice(notice:{kind:string;recipient:string;entityId:string;sourceId:string;sourceVersion:number;dueAt:string;reminderOffset?:string},task:ReminderTask,lead:ReminderLead,recipient:string,now:string,delegationEnabled=false,offsetsEnabled=false){
 const offset=notice.reminderOffset===undefined||notice.reminderOffset===''?0:Number(notice.reminderOffset);
 if(notice.reminderOffset&&!['0','60','1440'].includes(notice.reminderOffset))return false;
 return notice.kind==="task"&&notice.recipient===recipient&&task.owner===recipient&&notice.entityId===lead.$id&&notice.sourceId===task.$id&&notice.sourceVersion===task.version&&notice.dueAt===task.dueAt&&currentTaskReminderOffsets(task,lead,now,delegationEnabled,offsetsEnabled).includes(offset);
}

export const appointmentReminderLeadTime = 60 * 60 * 1000;
type ReminderAppointment = {$id:string;leadId:string;owner:string;status:string;startsAt:string;version:number};
export function appointmentReminderDueAt(appointment:ReminderAppointment,lead:ReminderLead,now:string,offset=60){
 if(![60,1440].includes(offset))return null;
 const starts=Date.parse(appointment.startsAt),time=Date.parse(now);
 const due=starts-offset*60000;
 if(appointment.leadId!==lead.$id||!lead.owner||appointment.owner!==lead.owner||
    closedLeadStages.includes(lead.stage)||appointment.status!=="Booked"||
    !Number.isInteger(appointment.version)||appointment.version<1||!Number.isFinite(time)||
    !Number.isFinite(due)||time<due||time>=starts)return null;
 return new Date(due).toISOString();
}

export const caseReminderLeadTime = 24 * 60 * 60 * 1000;
export const closedCaseStages = ["Approved", "Refused", "Enrolled", "Withdrawn"];
type ReminderCase = {$id:string;leadId:string;owner:string;stage:string;deadline:string;version:number};
export function caseReminderDueAt(record:ReminderCase,lead:ReminderLead,now:string,offset=1440){
 if(![1440,4320,10080].includes(offset))return null;
 const deadline=Date.parse(record.deadline),time=Date.parse(now);
 const due=deadline-offset*60000;
 if(record.leadId!==lead.$id||!lead.owner||record.owner!==lead.owner||
    closedLeadStages.includes(lead.stage)||!record.stage||closedCaseStages.includes(record.stage)||
    !Number.isInteger(record.version)||record.version<1||!Number.isFinite(time)||
    !Number.isFinite(due)||time<due||time>=deadline)return null;
 return new Date(due).toISOString();
}

// Empty/zero disables delivery; malformed persisted settings also fail closed.
export function taskEscalationHours(staff:{active:boolean;role:string;managerScope?:string;revocationPending?:string;overdueHours?:string}){
 if(!staff.active||staff.revocationPending||!['owner','admin','manager'].includes(staff.role)||(staff.role==='manager'&&staff.managerScope&&staff.managerScope!=='global')||!staff.overdueHours||!/^\d{1,3}$/.test(staff.overdueHours))return null;
 const hours=Number(staff.overdueHours);return Number.isInteger(hours)&&hours>=1&&hours<=720?hours:null;
}
export function overdueTask(task:ReminderTask,lead:ReminderLead,now:string,hours:number,delegationEnabled=false){
 return Number.isInteger(hours)&&hours>=1&&hours<=720&&dueTask(task,lead,now,delegationEnabled)&&Date.parse(now)-Date.parse(task.dueAt)>=hours*3600000;
}

export function activeTaskAssignee(staff:{active:boolean;role:string;managerScope?:string;revocationPending?:string}){
 return staff.active===true&&!staff.revocationPending&&["owner","admin","manager","counselor"].includes(staff.role)&&!(staff.role==="manager"&&staff.managerScope&&staff.managerScope!=="global");
}
export function currentTaskAssignment(task:ReminderTask,lead:ReminderLead,delegationEnabled=false){
 if(task.leadId!==lead.$id||!lead.owner||!task.owner)return false;
 if(!task.delegatedFrom)return task.owner===lead.owner;
 return delegationEnabled&&task.owner!==lead.owner&&task.delegatedFrom===lead.owner&&typeof task.delegatedTeam==="string"&&task.delegatedTeam===(lead.teamId||"")&&Boolean(task.delegatedBy)&&Number.isFinite(Date.parse(task.delegatedAt||""))&&!closedLeadStages.includes(lead.stage);
}
export function delegatedTaskGrant(staff:{$id:string;active:boolean;role:string;managerScope?:string;revocationPending?:string},task:ReminderTask,lead:ReminderLead,delegationEnabled=false){
 return activeTaskAssignee(staff)&&task.owner===staff.$id&&task.status==="Open"&&Boolean(task.delegatedFrom)&&currentTaskAssignment(task,lead,delegationEnabled);
}

export const taskReminderOffsets = [0,60,1440] as const;
// Persist one bounded canonical string; absence preserves the legacy due-only policy.
export function parseTaskReminderOffsets(value:unknown):number[]|null {
 if(value===undefined||value==='')return [0];
 if(typeof value!=='string'||value.length>16||! /^(0|60|1440)(,(0|60|1440))*$/.test(value))return null;
 const values=value.split(',').map(Number);
 if(new Set(values).size!==values.length||!values.includes(0))return null;
 return values.sort((a,b)=>a-b);
}
export function currentTaskReminderOffsets(task:ReminderTask&{reminderOffsets?:string},lead:ReminderLead,now:string,delegationEnabled=false,offsetsEnabled=false){
 const offsets=offsetsEnabled?parseTaskReminderOffsets(task.reminderOffsets):[0];
 const due=Date.parse(task.dueAt),time=Date.parse(now);
 if(!offsets||!currentTaskAssignment(task,lead,delegationEnabled)||closedLeadStages.includes(lead.stage)||task.status!=='Open'||!Number.isInteger(task.version)||task.version<1||!Number.isFinite(due)||!Number.isFinite(time))return [];
 return offsets.filter(offset=>offset===0?time>=due:time>=due-offset*60000&&time<due);
}

export function parseAppointmentReminderOffsets(value:unknown):number[]|null {
 if(value===undefined||value==='')return [60,1440];
 if(typeof value!=='string'||! /^(60|1440)(,(60|1440))?$/.test(value))return null;
 const offsets=value.split(',').map(Number);
 return new Set(offsets).size===offsets.length?offsets.sort((a,b)=>a-b):null;
}
export function currentAppointmentReminderOffsets(appointment:ReminderAppointment&{reminderOffsets?:string},lead:ReminderLead,now:string,enabled=false){
 const offsets=enabled?parseAppointmentReminderOffsets(appointment.reminderOffsets):[60];
 return offsets?.filter(offset=>appointmentReminderDueAt(appointment,lead,now,offset)!==null)||[];
}

export function parseCaseReminderOffsets(value:unknown):number[]|null {
 if(value===undefined||value==='')return [1440];
 if(typeof value!=='string'||value.length>32||! /^(1440|4320|10080)(,(1440|4320|10080)){0,2}$/.test(value))return null;
 const offsets=value.split(',').map(Number);
 return new Set(offsets).size===offsets.length?offsets.sort((a,b)=>a-b):null;
}
export function currentCaseReminderOffsets(record:ReminderCase&{reminderOffsets?:string},lead:ReminderLead,now:string,enabled=false){
 const offsets=enabled?parseCaseReminderOffsets(record.reminderOffsets):[1440];
 return offsets?.filter(offset=>caseReminderDueAt(record,lead,now,offset)!==null)||[];
}
export function activeCaseReviewer(staff:{active:boolean;role:string;managerScope?:string;revocationPending?:string}){
 return staff.active===true&&!staff.revocationPending&&['owner','admin','manager'].includes(staff.role)&&!(staff.role==='manager'&&staff.managerScope&&staff.managerScope!=='global');
}

// Team reviewers are allowed only for the enquiry's current active team; global escalation policy remains unchanged.
export function eligibleCaseReviewer(staff:{active:boolean;role:string;managerScope?:string;teamId?:string;revocationPending?:string},lead:{teamId?:string},teamActive:boolean,teamEnabled:boolean){
 return activeCaseReviewer(staff)||(teamEnabled&&teamActive&&staff.active===true&&!staff.revocationPending&&staff.role==='manager'&&staff.managerScope==='team'&&typeof staff.teamId==='string'&&/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(staff.teamId)&&staff.teamId===lead.teamId);
}

export type WorkingHoursPolicy = {timezone:string;days:number[];startMinute:number;endMinute:number;targetMinutes:number};
const workingTimeCache = new Map<string, {day:number;minute:number}>();
// Reuse local clock readings across enquiries while bounding worker memory.
function localWorkingMinute(formatter:Intl.DateTimeFormat,timezone:string,time:number){
 const key=`${timezone}:${Math.floor(time/60000)}`,cached=workingTimeCache.get(key);
 if(cached)return cached;
 const parts=formatter.formatToParts(time),day=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(parts.find(part=>part.type==='weekday')?.value||''),hour=Number(parts.find(part=>part.type==='hour')?.value),minute=Number(parts.find(part=>part.type==='minute')?.value);
 if(day<0||!Number.isInteger(hour)||!Number.isInteger(minute))return null;
 const value={day,minute:hour*60+minute};
 if(workingTimeCache.size>=65536)workingTimeCache.clear();
 workingTimeCache.set(key,value);return value;
}
const workingDayCache = new Map<string, Uint16Array>();
function workingDay(formatter:Intl.DateTimeFormat,policy:WorkingHoursPolicy,day:number){
 const key=JSON.stringify([policy.timezone,[...policy.days].sort(),policy.startMinute,policy.endMinute,day]),cached=workingDayCache.get(key);
 if(cached)return cached;
 const prefix=new Uint16Array(1441);
 for(let minute=0;minute<1440;minute++){
  const local=localWorkingMinute(formatter,policy.timezone,day*86400000+minute*60000);if(!local)return null;
  prefix[minute+1]=prefix[minute]+Number(policy.days.includes(local.day)&&local.minute>=policy.startMinute&&local.minute<policy.endMinute);
 }
 if(workingDayCache.size>=512)workingDayCache.delete(workingDayCache.keys().next().value!);
 workingDayCache.set(key,prefix);return prefix;
}
// Returns null when the policy or bounded evaluation cannot be trusted.
export function workingTimeReached(start:string,now:string,policy:WorkingHoursPolicy):boolean|null {
 const begin=Date.parse(start),end=Date.parse(now);
 if(!Number.isFinite(begin)||!Number.isFinite(end)||end<begin||!policy||typeof policy.timezone!=='string'||!Array.isArray(policy.days)||!policy.days.length||new Set(policy.days).size!==policy.days.length||policy.days.some(day=>!Number.isInteger(day)||day<0||day>6)||!Number.isInteger(policy.startMinute)||!Number.isInteger(policy.endMinute)||policy.startMinute<0||policy.endMinute>1440||policy.startMinute>=policy.endMinute||!Number.isInteger(policy.targetMinutes)||policy.targetMinutes<1||policy.targetMinutes>43200)return null;
 let formatter:Intl.DateTimeFormat;
 try{formatter=new Intl.DateTimeFormat('en-US',{timeZone:policy.timezone,weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});}catch{return null;}
 let elapsed=0,time=begin;
 // shortcut: scans at most 400 days, return indeterminate for older sparse schedules until optimized.
 const limit=Math.min(end,begin+400*86400000);
 while(time<limit){
  const day=Math.floor(time/86400000),dayEnd=(day+1)*86400000,nextMinute=(Math.floor(time/60000)+1)*60000;
  if(time%60000===0&&Math.min(limit,dayEnd)-time>=3600000){
   const last=Math.floor((Math.min(limit,dayEnd)-day*86400000)/60000),first=(time-day*86400000)/60000,prefix=workingDay(formatter,policy,day);
   if(!prefix)return null;
   elapsed+=(prefix[last]-prefix[first])*60000;time=day*86400000+last*60000;
  }else{
   const next=Math.min(limit,nextMinute),local=localWorkingMinute(formatter,policy.timezone,time);
   if(!local)return null;
   if(policy.days.includes(local.day)&&local.minute>=policy.startMinute&&local.minute<policy.endMinute)elapsed+=next-time;
   time=next;
  }
  if(elapsed>=policy.targetMinutes*60000)return true;
 }
 return limit<end?null:false;
}

export const firstContactStages = ['New','Attempting contact'] as const;
// Legacy assignments have no reliable assignment date; their timing remains based on receipt.
export function assignedFirstContactStart(lead:{$createdAt:string;assignedAt?:string},enabled:boolean,now:string){
 const received=Date.parse(lead.$createdAt),current=Date.parse(now);if(!Number.isFinite(received)||!Number.isFinite(current)||received>current)return null;
 if(!enabled||lead.assignedAt==null||lead.assignedAt==='')return {at:lead.$createdAt,assignmentBased:false};
 if(typeof lead.assignedAt!=='string')return null;const assigned=Date.parse(lead.assignedAt);if(!Number.isFinite(assigned)||assigned<received||assigned>current)return null;
 return {at:lead.assignedAt,assignmentBased:true};
}
export function unassignedEscalationEligible(lead:{$id:string;$createdAt:string;owner?:string;stage:string;duplicateOf?:string;firstConnectedAt?:string;firstConnectedEvent?:string;version:number},recipient:{$id:string;active:boolean;role:string;managerScope?:string;revocationPending?:string},notice:{recipient:string;entityId:string;sourceId:string;sourceVersion:number;dueAt:string}){
 return activeCaseReviewer(recipient)&&firstConnectedState(lead)==='unknown'&&!lead.owner&&firstContactStages.some(stage=>stage===lead.stage)&&!lead.duplicateOf&&Number.isSafeInteger(lead.version)&&lead.version>=1&&notice.recipient===recipient.$id&&notice.entityId===lead.$id&&notice.sourceId===lead.$id&&notice.sourceVersion===lead.version&&notice.dueAt===lead.$createdAt;
}
export function currentUnassignedEscalation(lead:Parameters<typeof unassignedEscalationEligible>[0],recipient:Parameters<typeof unassignedEscalationEligible>[1],notice:Parameters<typeof unassignedEscalationEligible>[2],now:string,policy:WorkingHoursPolicy){
 if(!unassignedEscalationEligible(lead,recipient,notice))return false;
 return workingTimeReached(lead.$createdAt,now,policy);
}

// Missing connection evidence means unknown history, not proof that contact did not occur.
// Bind each notice to the current owner so reassignment invalidates older alerts.
export function assignedFirstContactEligible(
 lead:Parameters<typeof unassignedEscalationEligible>[0],
 recipient:Parameters<typeof unassignedEscalationEligible>[1],
 owner:{$id:string;active:boolean;role:string;revocationPending?:string},
 notice:Parameters<typeof unassignedEscalationEligible>[2]&{assignedOwner:string},
){
 return activeCaseReviewer(recipient)&&activeTaskAssignee(owner)&&Boolean(lead.owner)&&owner.$id===lead.owner&&notice.assignedOwner===lead.owner&&
  firstConnectedState(lead)==='unknown'&&firstContactStages.some(stage=>stage===lead.stage)&&!lead.duplicateOf&&
  Number.isSafeInteger(lead.version)&&lead.version>=1&&notice.recipient===recipient.$id&&notice.entityId===lead.$id&&
  notice.sourceId===lead.$id&&notice.sourceVersion===lead.version&&notice.dueAt===lead.$createdAt;
}

export function parseFirstResponsePolicy(raw:string):WorkingHoursPolicy|null{
 if(!raw||raw.length>512)return null;
 try{const value=JSON.parse(raw);if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).sort().join(',')!=='days,endMinute,startMinute,targetMinutes,timezone')return null;
  return workingTimeReached('2030-01-01T00:00:00Z','2030-01-01T00:00:00Z',value)===false?value:null;
 }catch{return null;}
}

// Caller must bind persisted progress to the original enquiry, version, recipient and policy.
export function advanceWorkingTime(start:string,now:string,policy:WorkingHoursPolicy,alreadyMs=0,maxDays=30):{through:string;elapsedMs:number;reached:boolean;complete:boolean}|null {
 const begin=Date.parse(start),end=Date.parse(now);
 if(workingTimeReached(start,start,policy)!==false||!Number.isFinite(end)||end<begin||!Number.isSafeInteger(alreadyMs)||alreadyMs<0||alreadyMs>=policy.targetMinutes*60000||!Number.isInteger(maxDays)||maxDays<1||maxDays>30)return null;
 let formatter:Intl.DateTimeFormat;
 try{formatter=new Intl.DateTimeFormat('en-US',{timeZone:policy.timezone,weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});}catch{return null;}
 const limit=Math.min(end,begin+maxDays*86400000);let elapsed=alreadyMs,time=begin;
 while(time<limit){
  const day=Math.floor(time/86400000),dayEnd=(day+1)*86400000,nextMinute=(Math.floor(time/60000)+1)*60000;
  if(time%60000===0&&Math.min(limit,dayEnd)-time>=3600000){
   const last=Math.floor((Math.min(limit,dayEnd)-day*86400000)/60000),first=(time-day*86400000)/60000,prefix=workingDay(formatter,policy,day);if(!prefix)return null;
   elapsed+=(prefix[last]-prefix[first])*60000;time=day*86400000+last*60000;
  }else{
   const next=Math.min(limit,nextMinute),local=localWorkingMinute(formatter,policy.timezone,time);if(!local)return null;
   if(policy.days.includes(local.day)&&local.minute>=policy.startMinute&&local.minute<policy.endMinute)elapsed+=next-time;
   time=next;
  }
  if(elapsed>=policy.targetMinutes*60000)return {through:new Date(time).toISOString(),elapsedMs:policy.targetMinutes*60000,reached:true,complete:time===end};
 }
 return {through:new Date(time).toISOString(),elapsedMs:elapsed,reached:false,complete:time===end};
}

export function firstConnectedState(lead:{firstConnectedAt?:string;firstConnectedEvent?:string}):'unknown'|'connected'|'invalid'{
 const at=lead.firstConnectedAt||'',event=lead.firstConnectedEvent||'';
 if(!at&&!event)return 'unknown';
 return at&&event&&Number.isFinite(Date.parse(at))&&/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(event)?'connected':'invalid';
}
