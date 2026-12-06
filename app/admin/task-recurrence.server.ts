import {createHash} from "node:crypto";
import {AppwriteError,createDocument,getDocument,updateDocument} from "~/lib/appwrite.server";
import type {Activity,Lead,Task} from "./domain";
import {currentTaskAssignment} from "./reminder-policy";
import {nextRecurringDue,pendingRecurrenceStatus,recurrenceCanActivate} from "./task-recurrence";

// Caller must hold the lead/staff locks and verify the current actor, lead and task version.
export async function prepareRecurringSuccessor(task:Task,actorId:string,outcome:string,now=Date.now()){
 if(task.status!=="Open"||!task.recurrence||!task.recurrenceAnchor||!outcome.trim()||outcome.length>2000)throw new Response("Invalid recurring completion.",{status:400});
 const childId=createHash("sha256").update(`task-recurrence:${task.$id}:${task.version}`).digest("hex").slice(0,36);
 const dueAt=nextRecurringDue(task.recurrenceAnchor,task.recurrence,task.dueAt,now);
 if(!dueAt)throw new Response("Invalid recurrence schedule.",{status:400});
 const candidate={...(task.caseId?{caseId:task.caseId}:{}),...(task.reminderOffsets?{reminderOffsets:task.reminderOffsets}:{}),...(task.delegatedFrom?{delegatedFrom:task.delegatedFrom,delegatedTeam:task.delegatedTeam,delegatedBy:task.delegatedBy,delegatedAt:task.delegatedAt}:{}),...(task.taskType?{taskType:task.taskType}:{}),...(task.taskPriority?{taskPriority:task.taskPriority}:{}),leadId:task.leadId,title:task.title,owner:task.owner,dueAt,status:pendingRecurrenceStatus,outcome:"",version:1,recurrence:task.recurrence,recurrenceAnchor:task.recurrenceAnchor,recurrenceParent:task.$id,recurrenceParentVersion:task.version+1};
 let journal:Activity;
 try{journal=await createDocument("activities",{actor:actorId,entityId:task.leadId,entityType:"lead",event:"Recurring completion requested",details:JSON.stringify({parentId:task.$id,parentVersion:task.version,requestedAt:now,outcome:outcome.trim(),childId,child:candidate})},childId);}
 catch(error){journal=await getDocument<Activity>("activities",childId).catch(()=>{throw error;});}
 let saved:{parentId:string;parentVersion:number;requestedAt:number;outcome:string;childId:string;child:typeof candidate};
 try{saved=JSON.parse(journal.details);}catch{throw new Error("Recurring completion journal needs reconciliation.");}
 if(journal.actor!==actorId||journal.entityId!==task.leadId||journal.entityType!=="lead"||journal.event!=="Recurring completion requested"||saved.parentId!==task.$id||saved.parentVersion!==task.version||saved.outcome!==outcome.trim()||saved.childId!==childId||!saved.child)throw new Response("This completion already requested a different occurrence.",{status:409});
 for(const key of Object.keys(candidate) as (keyof typeof candidate)[]){if(key!=="dueAt"&&saved.child[key]!==candidate[key])throw new Response("The recurring completion context changed. Reconcile before retrying.",{status:409});}
 if(!Number.isFinite(saved.requestedAt)||nextRecurringDue(task.recurrenceAnchor,task.recurrence,task.dueAt,saved.requestedAt)!==saved.child.dueAt)throw new Error("Invalid journaled recurrence deadline.");
 let child:Task|null;
 try{child=await getDocument<Task>("tasks",childId);}catch(error){if(error instanceof AppwriteError&&error.status===404)child=null;else throw error;}
 if(!child){
  try{child=await createDocument("tasks",saved.child,childId);}
  catch(error){child=await getDocument<Task>("tasks",childId).catch(()=>{throw error;});}
 }
 if(Object.entries(saved.child).some(([key,value])=>child![key as keyof Task]!==value))throw new Error("Pending recurrence needs reconciliation.");
 return {child,journalId:childId,completedAt:new Date(saved.requestedAt).toISOString()};
}

// Caller must hold the lead/staff locks and validate current lead ownership.
export async function activateRecurringSuccessor(parentId:string,owner:string){
 const parent=await getDocument<Task>("tasks",parentId);
 if(!parent.recurrenceNext||!owner)throw new Error("Recurring successor needs reconciliation.");
 let child=await getDocument<Task>("tasks",parent.recurrenceNext);
 const journal=await getDocument<Activity>("activities",child.$id);
 const saved=JSON.parse(journal.details);
 if(journal.entityId!==parent.leadId||journal.entityType!=="lead"||saved.parentId!==parentId||saved.childId!==child.$id||saved.parentVersion+1!==parent.version||parent.status!=="Completed"||child.leadId!==parent.leadId||(child.caseId||'')!==(parent.caseId||'')||child.recurrenceParent!==parentId||child.recurrenceParentVersion!==parent.version)throw new Error("Recurring successor linkage needs reconciliation.");
 if(child.status===pendingRecurrenceStatus){
  const lead=await getDocument<Lead>("leads",parent.leadId);
  const assignmentFields=["owner","delegatedFrom","delegatedTeam","delegatedBy","delegatedAt"] as const;
  const unchanged=assignmentFields.every(key=>(child[key]||"")===(saved.child[key]||""));
  const handedOff=child.owner===lead.owner&&!child.delegatedFrom&&!child.delegatedTeam&&!child.delegatedBy&&!child.delegatedAt;
  if(child.owner!==owner||!currentTaskAssignment(child,lead,process.env.CRM_TASK_DELEGATION_ENABLED==="true")||(!unchanged&&!handedOff))throw new Error("Pending recurrence assignment needs reconciliation.");
  if(!recurrenceCanActivate(parent,child)||Object.entries(saved.child).some(([key,value])=>!["owner","version","delegatedFrom","delegatedTeam","delegatedBy","delegatedAt"].includes(key)&&child[key as keyof Task]!==value))throw new Error("Pending recurrence payload changed.");
  const changes={status:"Open",owner,version:child.version+1};
  try{child=await updateDocument<Task>("tasks",child.$id,changes);}
  catch(error){const current=await getDocument<Task>("tasks",child.$id).catch(()=>null);if(!current||Object.entries(changes).some(([key,value])=>current[key as keyof Task]!==value))throw error;child=current;}
 }else if(!["Open","Completed","Cancelled"].includes(child.status))throw new Error("Unexpected recurrence state.");
 await updateDocument("activities",journal.$id,{event:"Recurring follow-up completed",details:JSON.stringify({...saved,state:"completed"})});
 return child;
}
