export type TaskRecurrence = "daily" | "weekly" | "monthly";
const officeOffset=5*60*60*1000;
export function nextRecurringDue(anchor:string,frequency:string,currentDue:string,completedAt:number){
 const start=Date.parse(anchor),current=Date.parse(currentDue),after=Math.max(current,completedAt);
 if(!Number.isFinite(start)||!Number.isFinite(current)||!Number.isFinite(completedAt))return null;
 let next:number;
 if(frequency==="daily"||frequency==="weekly"){
  const interval=(frequency==="daily"?1:7)*24*60*60*1000;
  next=start+Math.max(1,Math.floor((after-start)/interval)+1)*interval;
 }else if(frequency==="monthly"){
  const origin=new Date(start+officeOffset),limit=new Date(after+officeOffset);
  if(!Number.isFinite(origin.getTime())||!Number.isFinite(limit.getTime()))return null;
  let months=Math.max(1,(limit.getUTCFullYear()-origin.getUTCFullYear())*12+limit.getUTCMonth()-origin.getUTCMonth());
  const occurrence=(offset:number)=>{
   const first=new Date(start+officeOffset);first.setUTCDate(1);first.setUTCMonth(origin.getUTCMonth()+offset);
   const last=new Date(first);last.setUTCMonth(last.getUTCMonth()+1);last.setUTCDate(0);
   first.setUTCDate(Math.min(origin.getUTCDate(),last.getUTCDate()));return first.getTime()-officeOffset;
  };
  next=occurrence(months);if(next<=after)next=occurrence(++months);
 }else return null;
 return Number.isFinite(next)&&Math.abs(next)<=8640000000000000?new Date(next).toISOString():null;
}

export const pendingRecurrenceStatus="Pending recurrence";
export function recurrenceCanActivate(parent:{ $id:string;status:string;version:number;leadId:string;recurrenceNext?:string;recurrence?:string;recurrenceAnchor?:string },child:{$id:string;status:string;leadId:string;recurrenceParent?:string;recurrenceParentVersion?:number;recurrence?:string;recurrenceAnchor?:string}){
 return parent.status==="Completed"&&child.status===pendingRecurrenceStatus&&parent.recurrenceNext===child.$id&&child.recurrenceParent===parent.$id&&child.recurrenceParentVersion===parent.version&&child.leadId===parent.leadId&&["daily","weekly","monthly"].includes(parent.recurrence||"")&&child.recurrence===parent.recurrence&&Number.isFinite(Date.parse(parent.recurrenceAnchor||""))&&child.recurrenceAnchor===parent.recurrenceAnchor;
}
