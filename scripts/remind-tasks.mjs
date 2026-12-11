import {createHash,randomUUID} from 'node:crypto';
import {appointmentReminderDueAt,currentAppointmentReminderOffsets,appointmentReminderLeadTime,caseReminderDueAt,currentCaseReminderOffsets,activeCaseReviewer,eligibleCaseReviewer,caseReminderLeadTime,currentTaskReminderOffsets,taskEscalationHours,overdueTask,activeTaskAssignee,parseFirstResponsePolicy,unassignedEscalationEligible,assignedFirstContactEligible,assignedFirstContactStart,advanceWorkingTime,firstContactStages,firstConnectedState} from '../app/admin/reminder-policy.ts';
const hash=key=>createHash('sha256').update(key).digest('hex').slice(0,32);
const q=(method,attribute,values)=>JSON.stringify({method,attribute,values});
export const reminderId=(task,offset=0)=>offset===0?hash(`task:${task.$id}:${task.version}:${task.owner}:${task.dueAt}`):hash(`task:${task.$id}:${task.version}:${task.owner}:${task.dueAt}:offset:${offset}`);

// In-app delivery is the durable notification write itself, not an external send.
export async function remindDueTasks({api,allDocuments,databaseId,now=new Date().toISOString(),clock=()=>new Date().toISOString(),onError=()=>{},signal,includeAppointments=false,includeCases=false,includeTaskEscalations=false,includeDelegatedTasks=false,includeTaskOffsets=false,includeAppointmentOffsets=false,includeCaseOffsets=false,includeTeamCaseReviews=false,includeFirstResponse=false,includeAssignedFirstContact=false,useAssignmentTime=false,firstResponseCursor,enqueueStaffReminder}){
 if(!Number.isFinite(Date.parse(now)))throw new Error('Invalid reminder cycle time');
 const base=`/databases/${encodeURIComponent(databaseId)}/collections`;
 const path=(collection,id)=>`${base}/${collection}/documents${id?'/'+encodeURIComponent(id):''}`;
 const result={checked:0,created:0,duplicate:0,skipped:0,failed:0,contended:false,stopped:false};
 if(signal?.aborted)return {...result,stopped:true};
 async function lock(key,work){
  const id=hash(key),owner=`reminder-${randomUUID()}`;let acquired=false,release=true;
  try{
   try{await api(path('locks'),'POST',{documentId:id,data:{key,owner,acquiredAt:now},permissions:[]});acquired=true;}
   catch(error){if(error.status===409)return false;throw error;}
   await work();return true;
  }catch(error){if(error?.retainProgressLocks)release=false;throw error;}finally{
   if(acquired&&release){const saved=await api(path('locks',id));if(saved.owner!==owner)throw new Error('Lock ownership changed');await api(path('locks',id),'DELETE');}
  }
 }
 async function health(data){
  try{await api(path('worker_health','reminders'),'PATCH',{data});}
  catch(error){if(error.status!==404)throw error;try{await api(path('worker_health'),'POST',{documentId:'reminders',data:{worker:'reminders',...data},permissions:[]});}catch(conflict){if(conflict.status!==409)throw conflict;await api(path('worker_health','reminders'),'PATCH',{data});}}
 }
 async function optional(collection,id){try{return await api(path(collection,id));}catch(error){if(error.status===404)return null;throw error;}}
 async function deliver(data,documentId){
  try{const notice=await api(path('notifications'),'POST',{documentId,data,permissions:[]});result.created++;return notice;}
  catch(error){
   if(error.status!==409)throw error;
   const saved=await api(path('notifications',documentId));
   if(saved.recipient!==data.recipient||saved.sourceId!==data.sourceId||saved.sourceVersion!==data.sourceVersion||saved.dueAt!==data.dueAt||saved.entityId!==data.entityId||saved.kind!==data.kind||(saved.reminderOffset||'')!==(data.reminderOffset||'')||(data.kind==='task-escalation'&&saved.escalationHours!==data.escalationHours)||(['first-response','assigned-first-contact'].includes(data.kind)&&saved.policyHash!==data.policyHash)||(data.kind==='assigned-first-contact'&&saved.assignedOwner!==data.assignedOwner))throw new Error('Notification identity conflict');
   result.duplicate++;return saved;
  }
 }
 const acquired=await lock('worker:reminders',async()=>{
  await health({status:'running',startedAt:now,finishedAt:'',summary:'',errorCount:0});
  try{
   const recipients=(includeTaskEscalations||includeFirstResponse||includeAssignedFirstContact)?await allDocuments('staff',[q('equal','active',[true])]).catch(()=>{result.failed++;onError({id:'escalation-roster',status:'roster_unavailable'});return [];}):[];
   const responseRecipients=(includeFirstResponse||includeAssignedFirstContact)?recipients.filter(person=>activeCaseReviewer(person)&&parseFirstResponsePolicy(person.firstResponsePolicy||'')):[];
   const tasks=await allDocuments('tasks',[q('equal','status',['Open']),q('lessThanEqual','dueAt',[includeTaskOffsets?new Date(Date.parse(now)+86400000).toISOString():now])]);
   const appointments=includeAppointments ? await allDocuments('appointments',[
    q('equal','status',['Booked']),q('greaterThan','startsAt',[now]),
    q('lessThanEqual','startsAt',[new Date(Date.parse(now)+(includeAppointmentOffsets?86400000:appointmentReminderLeadTime)).toISOString()]),
   ]).catch(() => { result.failed++; return []; }) : [];
   const cases=includeCases ? await allDocuments('cases',[
    q('greaterThan','deadline',[now]),
    q('lessThanEqual','deadline',[new Date(Date.parse(now)+(includeCaseOffsets?604800000:caseReminderLeadTime)).toISOString()]),
   ]).catch(() => { result.failed++; return []; }) : [];
   result.checked=tasks.length+appointments.length+cases.length;
   for(const [collection,candidate,offset=0] of [...tasks.flatMap(row=>(includeTaskOffsets?[0,60,1440]:[0]).map(offset=>['tasks',row,offset])),...appointments.flatMap(row=>(includeAppointmentOffsets?[60,1440]:[60]).map(offset=>['appointments',row,offset])),...cases.flatMap(row=>(includeCaseOffsets?[1440,4320,10080]:[1440]).map(offset=>['cases',row,offset]))]){
    if(signal?.aborted){result.stopped=true;break;}
    try{
     const done=await lock(`lead:${candidate.leadId}`,async()=>{
      const [source,lead]=await Promise.all([optional(collection,candidate.$id),optional('leads',candidate.leadId)]);
      const kind=collection==='appointments'?'appointment':collection==='cases'?'case':'task';
      if(!source||!lead){result.skipped++;return;}
      const dueAt=kind==='appointment' ? currentAppointmentReminderOffsets(source,lead,now,includeAppointmentOffsets).includes(offset)&&appointmentReminderDueAt(source,lead,now,offset)
       : kind==='case' ? currentCaseReminderOffsets(source,lead,now,includeCaseOffsets).includes(offset)&&caseReminderDueAt(source,lead,now,offset) : currentTaskReminderOffsets(source,lead,now,includeDelegatedTasks,includeTaskOffsets).includes(offset) && source.dueAt;
      if(!dueAt){result.skipped++;return;}
      const recipient=kind==='task'?source.owner:lead.owner;
      const staff=await optional('staff',recipient);
      if((kind==='case'&&includeCaseOffsets&&staff?.revocationPending)||!staff?.active||!['owner','admin','manager','counselor'].includes(staff.role)||(kind==='task'&&source.delegatedFrom&&!activeTaskAssignee(staff))){result.skipped++;return;}
      const documentId=kind==='task'?reminderId(source,offset):hash(`${kind}:${source.$id}:${source.version}:${source.owner}:${dueAt}`);
      const title=(kind==='appointment'?`Upcoming appointment: ${source.title}`:kind==='case'?'Upcoming application deadline':`${offset?"Upcoming follow-up":"Follow-up due"}: ${source.title}`).slice(0,300);
      const body=kind==='appointment'?`Starts ${source.startsAt}.`:kind==='case'?`Deadline ${source.deadline}.`:`Due ${dueAt}. Open ${source.delegatedFrom?"the follow-up":"the lead"} to record an outcome.`;
      const data={...((kind==='task'&&offset)||(kind==='appointment'&&offset!==60)||(kind==='case'&&offset!==1440)?{reminderOffset:String(offset)}:{}),recipient,entityId:lead.$id,kind,sourceId:source.$id,sourceVersion:source.version,dueAt,title,body,read:false};
      const notice=await deliver(data,documentId);
      if(kind==='task'&&offset===0&&includeTaskEscalations&&recipients.length){
       const sent=await lock('staff:access',async()=>{
        const assignee=await optional('staff',recipient);
        if(!assignee||!activeTaskAssignee(assignee))return;
        for(const candidateRecipient of recipients){
         if(signal?.aborted)break;
         try{
          const recipient=await optional('staff',candidateRecipient.$id),hours=recipient&&taskEscalationHours(recipient);
          if(!hours||!overdueTask(source,lead,now,hours,includeDelegatedTasks))continue;
          const escalation={...data,recipient:recipient.$id,kind:'task-escalation',escalationHours:String(hours),title:`Overdue follow-up escalation: ${source.title}`.slice(0,300),body:`Overdue by at least ${hours} hours. Review the enquiry with its assigned counselor.`};
          await deliver(escalation,hash(`escalation:${source.$id}:${source.version}:${source.owner}:${source.dueAt}:${recipient.$id}:${hours}`));
         }catch(error){result.failed++;onError({id:source.$id,status:error.status??'escalation_failed'});}
        }
       });
       if(!sent){result.failed++;onError({id:source.$id,status:'staff_lock_busy'});}
      }
      if(kind==='case'&&includeCaseOffsets&&source.reminderReviewer&&source.reminderReviewer!==recipient){
       try{const reviewed=await lock('staff:access',async()=>{
        const reviewer=await optional('staff',source.reminderReviewer);
        if(!reviewer)return;
        const team=includeTeamCaseReviews&&reviewer.role==='manager'&&reviewer.managerScope==='team'&&reviewer.teamId?await optional('crm_teams',reviewer.teamId):null;
        if(!eligibleCaseReviewer(reviewer,lead,team?.status==='active',includeTeamCaseReviews))return;
        const review={...data,kind:'case-review',recipient:reviewer.$id,reminderOffset:String(offset),title:'Application deadline review',body:`Deadline ${source.deadline}. Review this application with its assigned counselor.`};
        await deliver(review,hash(`case-review:${source.$id}:${source.version}:${source.owner}:${dueAt}:${reviewer.$id}`));
       });
       if(!reviewed){result.failed++;onError({id:source.$id,status:'staff_lock_busy'});}
       }catch(error){result.failed++;onError({id:source.$id,status:error.status??'case_review_failed'});}
      }
      if(enqueueStaffReminder&&!(kind==='task'&&(source.delegatedFrom||offset))&&!(kind==='appointment'&&offset!==60)&&!(kind==='case'&&offset!==1440)) await enqueueStaffReminder(notice,documentId);
     });
     if(!done){result.skipped++;result.failed++;onError({id:candidate.$id,status:'lead_lock_busy'});}
    }catch(error){result.failed++;onError({id:candidate.$id,status:error.status??'operation_failed'});}
   }
   if((includeFirstResponse||includeAssignedFirstContact)&&!signal?.aborted){
    const searches=[q('equal','stage',[...firstContactStages]),q('orderAsc','$id'),q('limit',undefined,[25]),...(firstResponseCursor?[q('cursorAfter',undefined,[firstResponseCursor])]:[])],params=new URLSearchParams();for(const item of searches)params.append('queries[]',item);
    const page=await api(`${path('leads')}?${params}`);result.firstResponseCursor=page.documents.length===25?page.documents.at(-1).$id:undefined;
    for(const candidate of page.documents){
     if(signal?.aborted){result.stopped=true;break;}
     try{let staffLocked=false,needsStaffLock=false;const acquired=await lock(`lead:${candidate.$id}`,async()=>{
      const lead=await optional('leads',candidate.$id);if(!lead||lead.duplicateOf||!firstContactStages.includes(lead.stage)||!responseRecipients.length||(!lead.owner&&!includeFirstResponse)||(lead.owner&&!includeAssignedFirstContact))return;
      if(firstConnectedState(lead)==='invalid'){result.failed++;onError({id:'first-connected-record',status:'invalid_connection_projection'});return;}
      needsStaffLock=true;staffLocked=await lock('staff:access',async()=>{
      for(const entry of responseRecipients){
       if(signal?.aborted){result.stopped=true;break;}
       try{const manager=await optional('staff',entry.$id),raw=manager?.firstResponsePolicy||'',policy=parseFirstResponsePolicy(raw);if(!policy)continue;
       const policyHash=hash(raw),assigned=Boolean(lead.owner),owner=assigned?await optional('staff',lead.owner):null,basis=assigned?assignedFirstContactStart(lead,useAssignmentTime,now):{at:lead.$createdAt,assignmentBased:false};if(!basis){result.failed++;onError({id:'assignment-time',status:'invalid_assignment_time'});continue;}
       const data={recipient:manager.$id,entityId:lead.$id,kind:assigned?'assigned-first-contact':'first-response',sourceId:lead.$id,sourceVersion:lead.version,dueAt:lead.$createdAt,policyHash,...(assigned?{assignedOwner:lead.owner}:{}),title:assigned?'Assigned enquiry needs contact review':'Unassigned enquiry needs attention',body:assigned?'No connected contact is recorded. Review the enquiry and its contact history.':'The enquiry has passed its working-hours response target. Assign a counselor.',read:false};
       if(assigned?!owner||!assignedFirstContactEligible(lead,manager,owner,data):!unassignedEscalationEligible(lead,manager,data))continue;
       let due=false;const noticeId=assigned?hash(`assigned-first-contact:${lead.$id}:${lead.version}:${lead.owner}:${manager.$id}:${policyHash}`):hash(`first-response:${lead.$id}:${lead.version}:${manager.$id}:${policyHash}`);
       {
        const progressId=basis.assignmentBased?hash(`assignment-progress:${noticeId}:${basis.at}`):noticeId,progress=await optional('first_response_progress',progressId),target=policy.targetMinutes*60000;
        if(progress&&(progress.leadId!==lead.$id||progress.leadVersion!==lead.version||progress.recipient!==manager.$id||progress.policyHash!==policyHash||progress.startAt!==basis.at||!/^\d{1,16}$/.test(progress.elapsedMs)||!Number.isSafeInteger(Number(progress.elapsedMs))||Number(progress.elapsedMs)<0||Number(progress.elapsedMs)>target||!Number.isFinite(Date.parse(progress.through))||Date.parse(progress.through)<Date.parse(basis.at)||Date.parse(progress.through)>Date.parse(now)||typeof progress.reached!=='boolean'||progress.reached!==(Number(progress.elapsedMs)===target)))throw new Error('Invalid first-response progress');
        if(progress?.reached)due=true;
        else{
         const slice=advanceWorkingTime(progress?.through||basis.at,now,policy,progress?Number(progress.elapsedMs):0);if(!slice)throw new Error('Invalid first-response working time');
         const saved={leadId:lead.$id,leadVersion:lead.version,recipient:manager.$id,policyHash,startAt:basis.at,through:slice.through,elapsedMs:String(slice.elapsedMs),reached:slice.reached};
         if(progress||(!slice.reached&&!slice.complete)){
          try{if(progress)await api(path('first_response_progress',progressId),'PATCH',{data:saved});else await api(path('first_response_progress'),'POST',{documentId:progressId,data:saved,permissions:[]});}
          catch(error){if([400,401,403,404,409,422].includes(error?.status))throw error;const uncertain=new Error('First-response progress write needs reconciliation');uncertain.retainProgressLocks=true;throw uncertain;}
         }
         due=slice.reached;
        }
       }
       if(due)await deliver(data,noticeId);
       }catch(error){if(error?.retainProgressLocks)throw error;result.failed++;onError({id:'first-response-recipient',status:error.status??'first_response_failed'});}
      }
     });});if(!acquired||(needsStaffLock&&!staffLocked)){result.failed++;onError({id:candidate.$id,status:acquired?'staff_lock_busy':'lead_lock_busy'});}}
     catch(error){result.failed++;onError({id:candidate.$id,status:error.status??'first_response_failed'});}
    }
   }
   const finishedAt=clock();
   await health({status:result.stopped?'stopped':result.failed?'degraded':'healthy',finishedAt,summary:JSON.stringify({...result,firstResponseCursor:undefined}),errorCount:result.failed,...(!result.failed&&!result.stopped?{lastSuccessAt:finishedAt}:{})});
  }catch(error){
   await health({status:'failed',finishedAt:clock(),summary:JSON.stringify({...result,firstResponseCursor:undefined}),errorCount:Math.max(1,result.failed)});
   throw error;
  }
 });
 if(!acquired)result.contended=true;
 return result;
}
