import {createHash,timingSafeEqual} from 'node:crypto';
import {AppwriteError,createDocument,getDocument,listDocuments,query,updateDocument} from '~/lib/appwrite.server';
import {allow,audit,definitiveWriteRejection,leadFor,serialized,staffAccessLock,UnconfirmedMutation} from './crm.server';
import {canUseFinance} from './finance.server';
import type {Staff} from './domain';

type PaymentReference={$id:string;leadId:string;reference:string;status:string;version:number;recordedBy:string;lastChangeReason?:string};
export const paymentStatuses=['Pending','Received','Cancelled'] as const;
type PaymentHistory={$id:string;$createdAt?:string;paymentId:string;leadId:string;actor:string;fromStatus:string;toStatus:string;reason:string;version:number;state:string};
const historyId=(id:string,version:number)=>createHash('sha256').update(`payment-history:${id}:${version}`).digest('hex').slice(0,36);
const enabled=()=>process.env.CRM_PAYMENT_REFERENCES_ENABLED==='true';
async function authorize(staff:Staff,leadId:string){allow(canUseFinance(staff));const actor=await getDocument<Staff>('staff',staff.$id);allow(canUseFinance(actor));await leadFor(actor,leadId);return actor;}
export async function listPaymentReferences(staff:Staff,leadId:string,page:number){
 if(!enabled())throw new Response('Payment references unavailable.',{status:404});
 if(!/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(leadId)||!Number.isSafeInteger(page)||page<1||page>10000)throw new Response('Invalid payment reference request.',{status:400});
 await authorize(staff,leadId);
 const result=await listDocuments<PaymentReference>('payment_references',[query('equal','leadId',[leadId]),query('orderDesc','$createdAt'),query('limit',undefined,[26]),query('offset',undefined,[(page-1)*25])]);
 await authorize(staff,leadId);return {records:result.documents.slice(0,25),hasMore:result.documents.length>25,page};
}
export async function createPaymentReference(staff:Staff,leadId:string,input:{submissionId:string;reference:string;status:string}){
 if(!enabled())throw new Response('Payment references unavailable.',{status:404});
 if(!/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(leadId)||!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(input.submissionId)||typeof input.reference!=='string'||!input.reference.trim()||input.reference.length>200||/[\u0000-\u001f\u007f]/.test(input.reference)||!paymentStatuses.includes(input.status as typeof paymentStatuses[number]))throw new Response('Enter a valid payment reference and status.',{status:400});
 const id=createHash('sha256').update(`payment-reference:${staff.$id}:${leadId}:${input.submissionId.toLowerCase()}`).digest('hex').slice(0,36),reference=input.reference.trim();
 return serialized(`lead:${leadId}`,()=>serialized(staffAccessLock,async()=>{
  const actor=await authorize(staff,leadId);let current:PaymentReference|null;
  try{current=await getDocument<PaymentReference>('payment_references',id);}catch(error){if(error instanceof AppwriteError&&error.status===404)current=null;else throw error;}
  if(current)throw new Response('This payment form was already used. Verify the payment and audit before retrying.',{status:409});
  let event;try{event=await audit(actor,leadId,'lead','Payment reference creation requested',{paymentId:id,state:'pending'});}catch(error){if(definitiveWriteRejection(error))throw error;throw new UnconfirmedMutation('Payment audit requires reconciliation.');}
  const history=historyId(id,1);try{await createDocument('payment_reference_history',{paymentId:id,leadId,actor:actor.$id,fromStatus:'',toStatus:input.status,reason:'',version:1,state:'pending'},history);}catch{throw new UnconfirmedMutation('Payment history requires reconciliation.');}
  let created:PaymentReference;try{created=await createDocument('payment_references',{leadId,reference,status:input.status,version:1,recordedBy:actor.$id},id) as PaymentReference;}catch(error){if(definitiveWriteRejection(error))throw new UnconfirmedMutation('Payment audit requires reconciliation.');throw new UnconfirmedMutation('Payment creation needs reconciliation before retrying.');}
  await updateDocument('payment_reference_history',history,{state:'completed'}).catch(()=>{throw new UnconfirmedMutation('Payment saved but its history needs reconciliation.');});
  await updateDocument('activities',event.$id,{event:'Payment reference recorded',details:JSON.stringify({paymentId:id,state:'completed'})}).catch(()=>{throw new UnconfirmedMutation('Payment saved but its audit needs reconciliation.');});return created;
 }));
}

export async function updatePaymentReferenceStatus(staff:Staff,leadId:string,id:string,version:number,status:string,reason:string){
 if(!enabled())throw new Response('Payment references unavailable.',{status:404});
 if(!/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(leadId)||!/^[a-f0-9]{36}$/.test(id)||!Number.isSafeInteger(version)||version<1||version>=Number.MAX_SAFE_INTEGER||!paymentStatuses.includes(status as typeof paymentStatuses[number])||typeof reason!=='string'||!reason.trim()||reason.length>1000||/[\u0000-\u001f\u007f]/.test(reason))throw new Response('Enter a valid status and reason.',{status:400});
 return serialized(`lead:${leadId}`,()=>serialized(staffAccessLock,async()=>{
  const actor=await authorize(staff,leadId),current=await getDocument<PaymentReference>('payment_references',id);
  if(current.leadId!==leadId||current.version!==version)throw new Response('Payment reference changed. Reload before saving.',{status:409});
  let event;try{event=await audit(actor,leadId,'lead','Payment status change requested',{paymentId:id,fromVersion:version,toVersion:version+1,state:'pending'});}catch(error){if(definitiveWriteRejection(error))throw error;throw new UnconfirmedMutation('Payment status audit requires reconciliation.');}
  const history=historyId(id,version+1);try{await createDocument('payment_reference_history',{paymentId:id,leadId,actor:actor.$id,fromStatus:current.status,toStatus:status,reason:reason.trim(),version:version+1,state:'pending'},history);}catch{throw new UnconfirmedMutation('Payment history requires reconciliation.');}
  let saved:PaymentReference;try{saved=await updateDocument<PaymentReference>('payment_references',id,{status,version:version+1,lastChangeReason:reason.trim()});}catch{throw new UnconfirmedMutation('Payment status needs reconciliation before retrying.');}
  await updateDocument('payment_reference_history',history,{state:'completed'}).catch(()=>{throw new UnconfirmedMutation('Payment status saved but its history needs reconciliation.');});
  await updateDocument('activities',event.$id,{event:'Payment status changed',details:JSON.stringify({paymentId:id,fromVersion:version,toVersion:version+1,state:'completed'})}).catch(()=>{throw new UnconfirmedMutation('Payment status saved but its audit needs reconciliation.');});return saved;
 }));
}

export async function paymentReferenceHistory(staff:Staff,leadId:string,id:string,page:number){
 if(!enabled())throw new Response('Payment references unavailable.',{status:404});
 if(!/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(leadId)||!/^[a-f0-9]{36}$/.test(id)||!Number.isSafeInteger(page)||page<1||page>10000)throw new Response('Invalid history request.',{status:400});
 await authorize(staff,leadId);const payment=await getDocument<PaymentReference>('payment_references',id);if(payment.leadId!==leadId)throw new Response('Payment not found.',{status:404});
 const result=await listDocuments<PaymentHistory>('payment_reference_history',[query('equal','paymentId',[id]),query('orderDesc','version'),query('limit',undefined,[26]),query('offset',undefined,[(page-1)*25])]);
 await authorize(staff,leadId);if(result.documents.some(row=>row.paymentId!==id||row.leadId!==leadId))throw new Response('Payment history requires review.',{status:409});return {records:result.documents.slice(0,25),page,hasMore:result.documents.length>25};
}

// Read-only evidence: an absence or matching record alone never proves the write outcome.
export async function inspectPaymentChange(staff:Staff,leadId:string,input:{paymentId?:string;submissionId?:string;version:number}){
 if(!enabled()||process.env.CRM_PAYMENT_REFERENCE_INSPECTION_ENABLED!=='true')throw new Response('Payment inspection unavailable.',{status:404});
 if(!/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(leadId)||!Number.isSafeInteger(input.version)||input.version<1||input.version>=Number.MAX_SAFE_INTEGER||Boolean(input.paymentId)===Boolean(input.submissionId))throw new Response('Invalid payment inspection.',{status:400});
 const actor=await authorize(staff,leadId);let id=input.paymentId;
 if(input.submissionId){if(!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(input.submissionId)||input.version!==1)throw new Response('Invalid payment inspection.',{status:400});id=createHash('sha256').update(`payment-reference:${actor.$id}:${leadId}:${input.submissionId.toLowerCase()}`).digest('hex').slice(0,36);}
 if(!id||!/^[a-f0-9]{36}$/.test(id))throw new Response('Invalid payment inspection.',{status:400});
 const read=async<T>(collection:string,key:string)=>{try{return await getDocument<T>(collection,key);}catch(error){if(error instanceof AppwriteError&&error.status===404)return null;throw error;}};
 const [payment,history,activities]=await Promise.all([read<PaymentReference>('payment_references',id),read<PaymentHistory>('payment_reference_history',historyId(id,input.version)),listDocuments<{ $id:string;entityId:string;event:string;details:string }>('activities',[query('equal','entityId',[leadId]),query('orderDesc','$createdAt'),query('limit',undefined,[100])])]);
 if(payment&&payment.leadId!==leadId||history&&(history.leadId!==leadId||history.paymentId!==id||history.version!==input.version))throw new Response('Payment evidence needs review.',{status:409});
 const matching=activities.documents.flatMap(row=>{try{const details=JSON.parse(row.details);return row.entityId===leadId&&details.paymentId===id&&(input.version===1?['Payment reference creation requested','Payment reference recorded'].includes(row.event):['Payment status change requested','Payment status changed'].includes(row.event)&&details.toVersion===input.version)?[{id:row.$id,event:row.event,state:typeof details.state==='string'?details.state:'unknown'}]:[];}catch{return [];}});
 await authorize(staff,leadId);return {paymentId:id,payment:payment?{reference:payment.reference,status:payment.status,version:payment.version}:null,history:history?{fromStatus:history.fromStatus,toStatus:history.toStatus,reason:history.reason,version:history.version,state:history.state}:null,audits:matching,auditScanComplete:activities.documents.length<100,warning:'Read-only evidence is not proof that a write cannot still finish. Do not remove locks or retry until a supervised review.'};
}

// An authenticated owner can record a review of an already completed repair.
// This is an attestation only; it never releases locks or confirms device intent.
export async function acknowledgePaymentReview(staff:Staff,leadId:string,input:{paymentId:string;version:number;sourceAudit:string;reviewId:string;confirmed:boolean;deviceProof?:{digest:string;submissionId?:string}}){
 if(!enabled()||process.env.CRM_PAYMENT_REFERENCE_INSPECTION_ENABLED!=='true'||process.env.CRM_PAYMENT_REVIEW_ACK_ENABLED!=='true')throw new Response('Payment review unavailable.',{status:404});
 if(!/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(leadId)||!/^[a-f0-9]{36}$/.test(input.paymentId)||!Number.isSafeInteger(input.version)||input.version<1||input.version>=Number.MAX_SAFE_INTEGER||!/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(input.sourceAudit)||!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(input.reviewId)||input.confirmed!==true)throw new Response('Invalid payment review.',{status:400});
 if(input.deviceProof!==undefined&&(!input.deviceProof||typeof input.deviceProof!=='object'||Array.isArray(input.deviceProof)||Object.keys(input.deviceProof).some(key=>!['digest','submissionId'].includes(key))||typeof input.deviceProof.digest!=='string'||!/^[a-f0-9]{64}$/.test(input.deviceProof.digest)||input.deviceProof.submissionId!==undefined&&(typeof input.deviceProof.submissionId!=='string'||!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(input.deviceProof.submissionId))))throw new Response('Invalid device comparison.',{status:400});
 if(input.deviceProof&&process.env.CRM_PAYMENT_DEVICE_PROOF_ENABLED!=='true')throw new Response('Device comparison unavailable.',{status:404});
 return serialized(`lead:${leadId}`,()=>serialized(staffAccessLock,async()=>{
  const actor=await authorize(staff,leadId),repairId=createHash('sha256').update(`payment-reconciliation:${input.sourceAudit}:${input.version}`).digest('hex').slice(0,36);
  const read=async<T>(collection:string,id:string)=>{try{return await getDocument<T>(collection,id);}catch(error){if(error instanceof AppwriteError&&error.status===404)throw new Response('Payment review evidence is unavailable.',{status:409});throw error;}};
  const [payment,history,source,repair]=await Promise.all([read<PaymentReference>('payment_references',input.paymentId),read<PaymentHistory>('payment_reference_history',historyId(input.paymentId,input.version)),read<{ $id:string;actor:string;entityId:string;entityType:string;event:string;details:string }>('activities',input.sourceAudit),read<{ $id:string;actor:string;entityId:string;entityType:string;event:string;details:string }>('activities',repairId)]);
  let sourceDetails:any,repairDetails:any;try{sourceDetails=JSON.parse(source.details);repairDetails=JSON.parse(repair.details);}catch{throw new Response('Payment review evidence is inconsistent.',{status:409});}
  const event=input.version===1?'Payment reference recorded':'Payment status changed';
  if(payment.$id!==input.paymentId||payment.leadId!==leadId||payment.version!==input.version||!paymentStatuses.includes(payment.status as typeof paymentStatuses[number])||history.$id!==historyId(input.paymentId,input.version)||history.paymentId!==input.paymentId||history.leadId!==leadId||history.version!==input.version||history.state!=='completed'||!/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(history.actor)||history.toStatus!==payment.status||source.$id!==input.sourceAudit||source.actor!==history.actor||source.entityId!==leadId||source.entityType!=='lead'||source.event!==event||sourceDetails?.paymentId!==input.paymentId||sourceDetails?.state!=='completed'||(input.version===1?(history.fromStatus!==''||history.reason!==''||payment.recordedBy!==history.actor):(!paymentStatuses.includes(history.fromStatus as typeof paymentStatuses[number])||history.reason!==payment.lastChangeReason||sourceDetails.fromVersion!==input.version-1||sourceDetails.toVersion!==input.version))||repair.$id!==repairId||repair.actor!=='system-repair'||repair.entityId!==leadId||repair.entityType!=='lead'||repair.event!=='Payment reconciliation recorded'||repairDetails?.sourceAudit!==input.sourceAudit||repairDetails?.paymentId!==input.paymentId||repairDetails?.version!==input.version||repairDetails?.state!=='completed'||repairDetails?.operatorIdentityVerified!==false||typeof repairDetails?.declaredOperator!=='string'||!/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(repairDetails.declaredOperator))throw new Response('Payment review evidence changed or is incomplete.',{status:409});
  const evidenceValue=input.version===1?payment.reference:history.reason;
  if(typeof evidenceValue!=='string'||!evidenceValue.trim()||evidenceValue!==evidenceValue.trim()||evidenceValue.length>(input.version===1?200:1000)||/[\u0000-\u001f\u007f]/.test(evidenceValue))throw new Response('Payment review evidence is invalid.',{status:409});
  let proofDetails:string|undefined;
  if(input.deviceProof){
   let origin:string;try{const url=new URL(process.env.DASHBOARD_URL||'');if(url.protocol!=='https:'||url.username||url.password||url.pathname!=='/'||url.search||url.hash)throw Error();origin=url.origin;}catch{throw new Response('Device comparison is not configured.',{status:503});}
   const submission=input.deviceProof.submissionId?.toLowerCase()||'';
   if(history.actor!==actor.$id||(input.version===1?(!submission||createHash('sha256').update(`payment-reference:${actor.$id}:${leadId}:${submission}`).digest('hex').slice(0,36)!==input.paymentId):Boolean(submission)))throw new Response('Device comparison does not match this attempt.',{status:409});
   const expectedDigest=createHash('sha256').update(JSON.stringify(['payment-intent-v1',origin,actor.$id,leadId,input.version===1?'':input.paymentId,submission,input.version,payment.status,evidenceValue])).digest();
   if(!timingSafeEqual(expectedDigest,Buffer.from(input.deviceProof.digest,'hex')))throw new Response('Device comparison does not match this attempt.',{status:409});
   proofDetails=JSON.stringify({paymentId:input.paymentId,version:input.version,sourceAudit:input.sourceAudit,reviewId:input.reviewId.toLowerCase(),intentOrigin:origin,deviceDigest:input.deviceProof.digest,...(submission?{submissionId:submission}:{}),deviceIdentityVerified:false,writerDrainVerified:false,locksReleased:false});
  }
  const id=createHash('sha256').update(`payment-review:${actor.$id}:${input.reviewId.toLowerCase()}`).digest('hex').slice(0,36),details=JSON.stringify({paymentId:input.paymentId,version:input.version,sourceAudit:input.sourceAudit,repairId,deviceIntentVerified:false,writerDrainVerified:false,locksReleased:false});
  const expected={actor:actor.$id,entityId:leadId,entityType:'lead',event:'Payment reconciliation reviewed',details};
  let recorded;try{recorded=await createDocument('activities',expected,id);}catch(error){try{recorded=await getDocument<typeof expected>('activities',id);}catch{if(definitiveWriteRejection(error))throw error;throw new UnconfirmedMutation('Payment review acknowledgement requires reconciliation.');}}
  const current=recorded as typeof expected & {$id:string};if(current.$id!==id||current.actor!==expected.actor||current.entityId!==expected.entityId||current.entityType!==expected.entityType||current.event!==expected.event||current.details!==details)throw new UnconfirmedMutation('Payment review acknowledgement requires reconciliation.');
  if(proofDetails){const proofId=createHash('sha256').update(`payment-review-proof:${actor.$id}:${input.reviewId.toLowerCase()}`).digest('hex').slice(0,36),proof={actor:actor.$id,entityId:leadId,entityType:'lead',event:'Payment device intent compared',details:proofDetails};let saved;try{saved=await createDocument('activities',proof,proofId);}catch(error){try{saved=await getDocument<typeof proof>('activities',proofId);}catch{if(definitiveWriteRejection(error))throw error;throw new UnconfirmedMutation('Payment device comparison requires reconciliation.');}}const checked=saved as typeof proof & {$id:string};if(checked.$id!==proofId||checked.actor!==proof.actor||checked.entityId!==leadId||checked.entityType!=='lead'||checked.event!==proof.event||checked.details!==proofDetails)throw new UnconfirmedMutation('Payment device comparison requires reconciliation.');}
  await authorize(staff,leadId);return {reviewId:input.reviewId,recorded:true,locksReleased:false,deviceIntentVerified:false,writerDrainVerified:false,...(proofDetails?{deviceDigestMatched:true}:{})};
 }));
}

// Bounded live discovery only. Pending records may change while the list is open.
export async function pendingPaymentWork(staff:Staff,page:number){
 if(!enabled()||process.env.CRM_PAYMENT_REFERENCE_INSPECTION_ENABLED!=='true'||process.env.CRM_PAYMENT_RECOVERY_QUEUE_ENABLED!=='true')throw new Response('Payment recovery queue unavailable.',{status:404});
 if(!Number.isSafeInteger(page)||page<1||page>10000)throw new Response('Invalid page.',{status:400});
 allow(canUseFinance(staff));const actor=await getDocument<Staff>('staff',staff.$id);allow(canUseFinance(actor));
 const queries=[query('orderDesc','$createdAt'),query('limit',undefined,[26]),query('offset',undefined,[(page-1)*25])];
 const [histories,audits]=await Promise.all([listDocuments<PaymentHistory>('payment_reference_history',[query('equal','state',['pending']),...queries]),listDocuments<{$id:string;$createdAt?:string;entityId:string;entityType:string;event:string;details:string}>('activities',[query('equal','event',['Payment reference creation requested','Payment status change requested']),...queries])]);
 const history=histories.documents.slice(0,25).map(row=>{if(row.state!=='pending'||!/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(row.leadId)||!/^[a-f0-9]{36}$/.test(row.paymentId)||!Number.isSafeInteger(row.version)||row.version<1)throw new Response('Payment queue needs administrator review.',{status:409});return {id:row.$id,leadId:row.leadId,paymentId:row.paymentId,version:row.version,createdAt:row.$createdAt};});
 const audit=audits.documents.slice(0,25).map(row=>{let details;try{details=JSON.parse(row.details);}catch{throw new Response('Payment queue needs administrator review.',{status:409});}if(!details||typeof details!=='object'||Array.isArray(details))throw new Response('Payment queue needs administrator review.',{status:409});const version=row.event==='Payment reference creation requested'?1:details.toVersion;if(row.entityType!=='lead'||!/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(row.entityId)||!/^[a-f0-9]{36}$/.test(details.paymentId)||details.state!=='pending'||!Number.isSafeInteger(version)||version<1)throw new Response('Payment queue needs administrator review.',{status:409});return {id:row.$id,leadId:row.entityId,paymentId:details.paymentId,version,createdAt:row.$createdAt};});
 const current=await getDocument<Staff>('staff',staff.$id);allow(current.$id===actor.$id&&canUseFinance(current));return {history,audit,page,historyHasMore:histories.documents.length>25,auditHasMore:audits.documents.length>25,warning:'Live discovery is not a snapshot. Entries may overlap or be incomplete; do not retry or release locks without supervised review.'};
}
