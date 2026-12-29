import {csvCell} from './reports.server';
import { requireActiveTeam } from "./team-scope.server";
import { teamQueue } from "./team-queues.server";
import { createHash } from "node:crypto";
import { AppwriteError, createDocument, getDocument, listDocuments, query } from "~/lib/appwrite.server";
import { allow, audit, field, leadFor, writableEnquiry, serialized, staffAccessLock } from "./crm.server";
import { canManage, canUseCRM, isRestrictedManager, type Lead, type Staff } from "./domain";

type Consultation = {
  $id: string;
  leadId: string;
  counselor: string;
  counselorName: string;
  destination: string;
  destinationKey: string;
  heldOn: string;
  recordedBy: string;
};
const collection = "consultations";
export const consultationPageSize = 25;

function destinationKey(value: string) {
  return value.normalize("NFKC").trim().replace(/\s+/gu, " ").toLowerCase();
}

export async function consultationStaff(teamId?: string) {
  const staff: Staff[] = [];
  let cursor: string | undefined;
  do {
    const { documents } = await listDocuments<Staff>("staff", [
      query("select", undefined, ["$id", "name", "role", "active", "revocationPending"]),
      ...(teamId ? [query("equal", "teamId", [teamId])] : []),
      query("orderAsc", "$id"), query("limit", undefined, [100]),
      ...(cursor ? [query("cursorAfter", undefined, [cursor])] : []),
    ]);
    staff.push(...documents);
    const next = documents.length === 100 ? documents.at(-1)?.$id : undefined;
    if (next && next === cursor) throw new Response("Could not load staff.", { status: 503 });
    cursor = next;
  } while (cursor);
  return staff.sort((a, b) => a.name.localeCompare(b.name));
}

async function listConsultations(filters: string[], page: number) {
  return listDocuments<Consultation>(collection, [
    ...filters, query("orderDesc", "heldOn"), query("orderDesc", "$id"),
    query("limit", undefined, [consultationPageSize]),
    query("offset", undefined, [(page - 1) * consultationPageSize]),
  ]);
}

export function consultationPage(params: URLSearchParams) {
  const page = Number(params.get("page"));
  return Number.isSafeInteger(page) && page > 0 ? Math.min(page, 10_000) : 1;
}

const submissionFormat = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function consultationId(actor: string, lead: string, submission: string) {
  if (!submissionFormat.test(submission)) throw new Response("Invalid consultation reference.", {status:400});
  return createHash("sha256").update(`consultation:${actor}:${lead}:${submission.toLowerCase()}`).digest("hex").slice(0,36);
}

async function currentConsultationStaff(staff: Staff, leadId?: string) {
  allow(staff.active && !staff.revocationPending && canUseCRM(staff));
  const actor = await getDocument<Staff>("staff", staff.$id);
  allow(actor.$id === staff.$id && actor.active && !actor.revocationPending && actor.role === staff.role &&
    canUseCRM(actor) && isRestrictedManager(actor) === isRestrictedManager(staff));
  if (isRestrictedManager(actor)) {
    allow(actor.teamId === staff.teamId);
    await requireActiveTeam(actor);
  }
  if (leadId !== undefined) await leadFor(actor, leadId);
  return actor;
}

// Lookup is scoped to the signed-in recorder and original enquiry.
// A missing row is inconclusive. It does not rule out a write in progress.
export async function checkConsultation(staff: Staff, leadId: string, submission: string) {
  const id = consultationId(staff.$id, leadId, submission);
  await currentConsultationStaff(staff, leadId);
  let saved: Consultation | undefined;
  try {
    saved = await getDocument<Consultation>(collection, id);
  } catch (error) {
    if (!(error instanceof AppwriteError && error.status === 404)) throw error;
  }
  await currentConsultationStaff(staff, leadId);
  if (!saved) return { status: "unconfirmed" as const };
  if (saved.$id !== id || saved.leadId !== leadId || saved.recordedBy !== staff.$id) {
    throw new Response("This consultation requires review. Check enquiry history before logging another.", {status:409});
  }
  return { status:"recorded" as const, record:{
    id: saved.$id, destination: saved.destination, heldOn: saved.heldOn, counselorName: saved.counselorName,
  } };
}

export async function leadConsultations(staff: Staff, leadId: string, page: number, selected = "") {
  if (selected && !/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(selected))
    throw new Response("Invalid consultation reference.", { status: 400 });
  allow(staff.active && canUseCRM(staff));
  const lead = await leadFor(staff, leadId);
  const teamScoped = isRestrictedManager(staff);
  const [history, people] = await Promise.all([
    listConsultations([query("equal", "leadId", [leadId])], page),
    teamScoped ? consultationStaff(staff.teamId) : canManage(staff) ? consultationStaff() : Promise.resolve([staff]),
  ]);
  // A report can point to an older session beyond the first history page.
  // Constrain the lookup to this enquiry and recheck access after the read.
  let focus = selected ? history.documents.find(row => row.$id === selected) : undefined;
  if (selected && !focus) {
    const { documents } = await listDocuments<Consultation>(collection, [
      query("equal", "leadId", [leadId]), query("equal", "$id", [selected]),
      query("select", undefined, ["$id", "leadId", "counselor", "destination", "counselorName", "heldOn"]),
      query("limit", undefined, [1]),
    ]);
    focus = documents[0];
  }
  const pinned = focus && focus.$id === selected && focus.leadId === leadId &&
    (staff.role !== "counselor" || focus.counselor === staff.$id)
    ? { id: focus.$id, destination: focus.destination, counselorName: focus.counselorName, heldOn: focus.heldOn }
    : undefined;
  await currentConsultationStaff(staff, leadId);
  return {
    teamScoped,
    ...(pinned ? { pinned } : {}),
    lead: { id: lead.$id, name: lead.name, country: lead.country },
    history: teamScoped ? { total: history.total, documents: history.documents.map(({ $id, destination, counselorName, heldOn }) => ({ $id, destination, counselorName, heldOn })) } : history,
    people: people.filter(person => person.active && !person.revocationPending && (teamScoped ? person.role === "counselor" : canUseCRM(person))).map(person => ({ id: person.$id, name: person.name })),
    manager: canManage(staff),
  };
}

export async function recordConsultation(staff: Staff, leadId: string, form: FormData) {
  allow(staff.active && canUseCRM(staff));
  const teamScoped = isRestrictedManager(staff);
  if (teamScoped) await leadFor(staff, leadId);
  const token = field(form, "submissionId", 36);
  const destination = field(form, "destination", 100).normalize("NFKC").replace(/\s+/gu, " ").trim();
  const key = destinationKey(destination);
  const heldOn = field(form, "heldOn", 10);
  const parsed = new Date(heldOn + "T00:00:00Z");
  const today = new Date(Date.now() + 5 * 60 * 60 * 1000).toISOString().slice(0, 10);
  if (!key || destination.length > 150 || key.length > 100 || !/^\d{4}-\d{2}-\d{2}$/.test(heldOn) ||
      !Number.isFinite(+parsed) || parsed.toISOString().slice(0, 10) !== heldOn || heldOn > today ||
      !submissionFormat.test(token)) {
    throw new Response("Enter a destination and a valid consultation date on or before today.", { status: 400 });
  }
  return serialized(`lead:${leadId}`, () => serialized(staffAccessLock, async () => {
    const actor = await getDocument<Staff>("staff", staff.$id);
    allow(actor.$id === staff.$id && actor.active && !actor.revocationPending && actor.role === staff.role && canUseCRM(actor) && isRestrictedManager(actor) === teamScoped);
    if (teamScoped) {
      allow(actor.teamId === staff.teamId);
      await requireActiveTeam(actor);
    }
    await writableEnquiry(actor, leadId);
    const counselor = (teamScoped || canManage(actor)) ? field(form, "counselor", 36) : actor.$id;
    if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(counselor)) {
      throw new Response("Choose the counselor who held the consultation.", { status: 400 });
    }
    const id = consultationId(actor.$id,leadId,token);
    const sameRecord = (row: Consultation) => row.leadId === leadId && row.counselor === counselor &&
      row.destinationKey === key && row.heldOn === heldOn && row.recordedBy === actor.$id;
    let person: Staff;
    try {
      person = counselor === actor.$id ? actor : await getDocument<Staff>("staff", counselor);
    } catch (error) {
      if (error instanceof AppwriteError && error.status === 404) throw new Response("Choose an active counselor.", { status: 400 });
      throw error;
    }
    if (teamScoped && (person.role !== "counselor" || person.teamId !== actor.teamId)) {
      throw new Response("Choose an active counselor from your team.", { status: 400 });
    }
    if (person.$id !== counselor || !person.active || person.revocationPending || !canUseCRM(person)) throw new Response("Choose an active counselor.", { status: 400 });
    try {
      return await createDocument(collection, {
        leadId, counselor, counselorName: person.name, destination, destinationKey: key, heldOn, recordedBy: actor.$id,
      }, id);
    } catch (error) {
      const saved = await getDocument<Consultation>(collection, id).catch(() => null);
      if (saved && sameRecord(saved)) return saved;
      if (saved) throw new Response("This form already recorded a consultation. Open a fresh form to record another.", { status: 409 });
      throw error;
    }
  }));
}

function consultationFilters(params:URLSearchParams){
  const destination = (params.get("destination") ?? "").trim();
  if (["destination","counselor","from","through","page","after","summary","export"].some(key=>params.getAll(key).length>1)
      || destination.length > 100 || /[\x00-\x1F\x7F]/.test(destination)) {
    throw new Response("Invalid consultation filter.", { status: 400 });
  }
  const key = destinationKey(destination);
  const counselor = params.get("counselor") ?? "";
  if (key.length > 100 || (counselor && !/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(counselor))) {
    throw new Response("Invalid consultation filter.", { status: 400 });
  }
  const filters: string[] = [];
  if (key) filters.push(query("equal", "destinationKey", [key]));
  if (counselor) filters.push(query("equal", "counselor", [counselor]));
  const from = params.get("from") ?? "";
  const through = params.get("through") ?? "";
  for (const value of [from, through]) {
    if (!value) continue;
    const date = new Date(value + "T00:00:00Z");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(+date) || date.toISOString().slice(0, 10) !== value) {
      throw new Response("Invalid consultation date.", { status: 400 });
    }
  }
  if (from && through && from > through) throw new Response("Invalid consultation date range.", { status: 400 });
  if (from) filters.push(query("greaterThanEqual", "heldOn", [from]));
  if (through) filters.push(query("lessThanEqual", "heldOn", [through]));
  return {destination,counselor,from,through,filters};
}

export async function consultationReport(staff: Staff, params: URLSearchParams) {
  const teamScoped = isRestrictedManager(staff);
  allow(staff.active && (canManage(staff) || teamScoped));
  const {destination,counselor,from,through,filters}=consultationFilters(params);
  const page=consultationPage(params);
  const after = teamScoped ? params.get("after") ?? "" : "";
  const scoped = teamScoped ? await teamQueue<Consultation>(staff, collection, after, filters) : null;
  const history = scoped ? { documents: scoped.records, total: scoped.records.length } : await listConsultations(filters, page);
  const people = await consultationStaff(teamScoped ? staff.teamId : undefined);
  const names = new Map<string, string>();
  const ids = [...new Set(history.documents.map(row => row.leadId))];
  if (ids.length) {
    const leads = await listDocuments<Pick<Lead, "name">>("leads", [
      ...(teamScoped ? [query("equal", "teamId", [staff.teamId])] : []),
      query("equal", "$id", ids), query("select", undefined, ["$id", "name"]), query("limit", undefined, [ids.length]),
    ]);
    for (const lead of leads.documents) names.set(lead.$id, lead.name);
  }
  await currentConsultationStaff(staff);
  const visible = teamScoped ? history.documents.filter(row => names.has(row.leadId)) : history.documents;
  return {
    history: visible.map(({ $id, leadId, destination, counselorName, heldOn }) => ({
      $id, leadId, destination, counselorName, heldOn, leadName: names.get(leadId),
    })),
    total: history.total, page, destination, counselor, from, through, teamScoped, after,
    next: scoped?.next === visible.at(-1)?.$id ? scoped?.next ?? "" : "",
    incomplete: Boolean(scoped?.incomplete || visible.length !== history.documents.length || (scoped?.next && scoped.next !== visible.at(-1)?.$id)),
    people: people.filter(person => !teamScoped || person.role === "counselor")
      .map(person => ({ id: person.$id, name: person.name })),
  };
}

// Bounded, live aggregate: matching records may change while pages are read.
export async function consultationSummary(staff:Staff,params:URLSearchParams,refresh:()=>Promise<Staff>,includeAll=false){
 if(process.env.CRM_CONSULTATION_SUMMARY_ENABLED!=='true')throw new Response('Consultation summary is unavailable.',{status:404});
 const teamScoped=isRestrictedManager(staff);allow(staff.active&&(canManage(staff)||teamScoped));const {filters}=consultationFilters(params);
 const check=async()=>{const current=await refresh();allow(current.$id===staff.$id&&current.active&&!current.revocationPending&&(teamScoped?isRestrictedManager(current)&&current.teamId===staff.teamId:canManage(current)));if(teamScoped)await requireActiveTeam(current);};
 const counts=new Map<string,{counselorId:string;counselor:string;destination:string;count:number}>();let cursor='',scanned=0,matched=0,truncated=false;
 while(true){await check();const limit=Math.min(100,10001-scanned),page=await listDocuments<Consultation>(collection,[...filters,query('select',undefined,['$id','leadId','counselor','counselorName','destination','destinationKey']),query('orderAsc','$id'),query('limit',undefined,[limit]),...(cursor?[query('cursorAfter',undefined,[cursor])]:[])]);if(page.documents.length>limit)throw new Response('Consultation summary could not be paged safely.',{status:503});
  const eligible=teamScoped&&page.documents.length?await listDocuments<Pick<Lead,'$id'|'teamId'>>('leads',[query('select',undefined,['$id','teamId']),query('equal','teamId',[staff.teamId]),query('equal','$id',[...new Set(page.documents.map(row=>row.leadId))]),query('limit',undefined,[100])]):null;const allowed=eligible?new Set(eligible.documents.filter(row=>row.teamId===staff.teamId).map(row=>row.$id)):null;
  for(const row of page.documents){if(typeof row.$id!=='string'||!row.$id||cursor&&row.$id<=cursor||typeof row.leadId!=='string'||typeof row.counselor!=='string'||typeof row.counselorName!=='string'||typeof row.destination!=='string'||typeof row.destinationKey!=='string'||row.destinationKey!==destinationKey(row.destination)||row.counselorName.length>200||row.destination.length>100)throw new Response('Consultation summary needs review.',{status:503});cursor=row.$id;if(scanned===10000){truncated=true;break;}scanned++;if(allowed&&!allowed.has(row.leadId))continue;const key=JSON.stringify([row.counselor,row.destinationKey]);const current=counts.get(key);if(current)current.count++;else counts.set(key,{counselorId:row.counselor,counselor:row.counselorName,destination:row.destination,count:1});matched++;}
  await check();if(truncated||page.documents.length<limit)break;
 }
 const groups=[...counts.values()].sort((a,b)=>b.count-a.count||a.counselor.localeCompare(b.counselor)||a.destination.localeCompare(b.destination));return {matched,...(!teamScoped?{scanned}:{}),truncated,rows:includeAll?groups:groups.slice(0,100),otherGroups:includeAll?0:Math.max(0,groups.length-100)};
}

export async function exportConsultationSummary(staff:Staff,params:URLSearchParams,refresh:()=>Promise<Staff>){
 const report=await consultationSummary(staff,params,refresh,true);if(report.truncated)throw new Response('Summary exceeds the 10,000-record export limit. Narrow the filters.',{status:413});
 const check=async()=>{const current=await refresh();allow(current.$id===staff.$id&&current.active&&!current.revocationPending&&(isRestrictedManager(staff)?isRestrictedManager(current)&&current.teamId===staff.teamId:canManage(current)));if(isRestrictedManager(staff))await requireActiveTeam(current);return current;};
 const rows=[['Counselor','Counselor reference','Destination','Consultations'].map(csvCell).join(','),...report.rows.map(row=>[row.counselor,row.counselorId,row.destination,row.count].map(csvCell).join(','))],csv='\uFEFF'+rows.join('\r\n')+'\r\n';if(Buffer.byteLength(csv)>5*1024*1024)throw new Response('Summary export exceeds the size limit.',{status:413});
 const current=await check();await audit(current,current.$id,'export','Consultation summary export requested',{count:report.matched,...(isRestrictedManager(staff)?{scope:'team',teamId:staff.teamId}:{})});await check();return new Response(csv,{headers:{'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="consultation-summary.csv"','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
}

export async function personalConsultations(staff:Staff,params:URLSearchParams,refresh:()=>Promise<Staff>){
 if(process.env.CRM_PERSONAL_CONSULTATIONS_ENABLED!=='true')throw new Response('Personal consultations are unavailable.',{status:404});
 const check=async()=>{const actor=await refresh();allow(actor.$id===staff.$id&&actor.active&&!actor.revocationPending&&actor.role==='counselor');};await check();
 const {destination,from,through,filters,counselor}=consultationFilters(params);if(counselor&&counselor!==staff.$id)throw new Response('Access denied.',{status:403});
 const after=params.get('after')||'';if(after&&!/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(after))throw new Response('Invalid consultation cursor.',{status:400});
 const found:{row:Consultation;name:string}[]=[];let cursor=after,scanned=0,limited=false;
 while(found.length<26&&scanned<5000){await check();const limit=Math.min(100,5000-scanned),batch=await listDocuments<Consultation>(collection,[...filters,query('equal','counselor',[staff.$id]),query('select',undefined,['$id','leadId','counselor','destination','heldOn']),query('orderAsc','$id'),query('limit',undefined,[limit]),...(cursor?[query('cursorAfter',undefined,[cursor])]:[])]);if(batch.documents.length>limit)throw new Response('Consultations could not be paged safely.',{status:503});
  for(const row of batch.documents){if(!/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(row.$id)||cursor&&row.$id<=cursor||row.counselor!==staff.$id||typeof row.destination!=='string'||row.destination.length>100||typeof row.heldOn!=='string'||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(row.heldOn)||!/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(row.leadId))throw new Response('Consultation data needs review.',{status:503});cursor=row.$id;}
  const parents=batch.documents.length?await listDocuments<Pick<Lead,'$id'|'owner'|'name'>>('leads',[query('equal','owner',[staff.$id]),query('equal','$id',[...new Set(batch.documents.map(row=>row.leadId))]),query('select',undefined,['$id','owner','name']),query('limit',undefined,[100])]):{documents:[]};const names=new Map(parents.documents.filter(lead=>lead.owner===staff.$id&&typeof lead.name==='string').map(lead=>[lead.$id,lead.name]));
  for(const row of batch.documents){if(found.length>=26)break;const name=names.get(row.leadId);if(name!==undefined)found.push({row,name});}scanned+=batch.documents.length;await check();if(found.length>=26||batch.documents.length<limit)break;if(scanned>=5000)limited=true;
 }
 const first=found.slice(0,25);return serialized(staffAccessLock,async()=>{await check();const parents=first.length?await listDocuments<Pick<Lead,'$id'|'owner'|'name'>>('leads',[query('equal','owner',[staff.$id]),query('equal','$id',[...new Set(first.map(item=>item.row.leadId))]),query('select',undefined,['$id','owner','name']),query('limit',undefined,[25])]):{documents:[]};const current=new Map(parents.documents.filter(lead=>lead.owner===staff.$id&&typeof lead.name==='string').map(lead=>[lead.$id,lead.name]));const visible=first.filter(item=>current.has(item.row.leadId));
 return {destination,from,through,after,history:visible.map(({row})=>({id:row.$id,leadId:row.leadId,leadName:current.get(row.leadId)!,destination:row.destination,heldOn:row.heldOn})),next:(found.length>25||limited)&&visible.length?visible.at(-1)!.row.$id:'',incomplete:limited||visible.length!==first.length};});
}

// Counts are a bounded live scan, not a historical ownership snapshot.
export async function personalConsultationSummary(staff:Staff,params:URLSearchParams,refresh:()=>Promise<Staff>){
 if(process.env.CRM_PERSONAL_CONSULTATION_SUMMARY_ENABLED!=='true'||process.env.CRM_PERSONAL_CONSULTATIONS_ENABLED!=='true')throw new Response('Personal consultation summary is unavailable.',{status:404});
 const {filters,counselor}=consultationFilters(params);if(counselor&&counselor!==staff.$id)throw new Response('Access denied.',{status:403});
 const check=async()=>{const actor=await refresh();allow(actor.$id===staff.$id&&actor.active&&!actor.revocationPending&&actor.role==='counselor');};
 const rows:{leadId:string;destination:string}[]=[];let cursor='',scanned=0,incomplete=false;
 while(true){
  await check();const limit=Math.min(100,5001-scanned),page=await listDocuments<Consultation>(collection,[...filters,query('equal','counselor',[staff.$id]),query('select',undefined,['$id','leadId','counselor','destination','heldOn']),query('orderAsc','$id'),query('limit',undefined,[limit]),...(cursor?[query('cursorAfter',undefined,[cursor])]:[])]);
  if(page.documents.length>limit)throw new Response('Consultations could not be paged safely.',{status:503});
  if(page.documents.some(row=>typeof row.leadId!=='string'||!/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(row.leadId)))throw new Response('Consultation data needs review.',{status:503});
  const leadIds=[...new Set(page.documents.map(row=>row.leadId))];const parents=leadIds.length?await listDocuments<Pick<Lead,'$id'|'owner'>>('leads',[query('equal','owner',[staff.$id]),query('equal','$id',leadIds),query('select',undefined,['$id','owner']),query('limit',undefined,[100])]):{documents:[]};const visible=new Set(parents.documents.filter(lead=>lead.owner===staff.$id).map(lead=>lead.$id));
  for(const row of page.documents){if(!/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(row.$id)||cursor&&row.$id<=cursor||row.counselor!==staff.$id||typeof row.destination!=='string'||row.destination.length>100||typeof row.heldOn!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(row.heldOn)||!/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(row.leadId))throw new Response('Consultation data needs review.',{status:503});cursor=row.$id;if(scanned===5000){incomplete=true;break;}scanned++;if(visible.has(row.leadId))rows.push({leadId:row.leadId,destination:row.destination});}
  await check();if(incomplete||page.documents.length<limit)break;
 }
 return serialized(staffAccessLock,async()=>{
  const actor=await refresh();allow(actor.$id===staff.$id&&actor.active&&!actor.revocationPending&&actor.role==='counselor');
  const ids=[...new Set(rows.map(row=>row.leadId))],owned=new Set<string>();
  for(let i=0;i<ids.length;i+=100){const page=await listDocuments<Pick<Lead,'$id'|'owner'>>('leads',[query('equal','owner',[staff.$id]),query('equal','$id',ids.slice(i,i+100)),query('select',undefined,['$id','owner']),query('limit',undefined,[100])]);for(const lead of page.documents)if(lead.owner===staff.$id)owned.add(lead.$id);}
  const current=await refresh();allow(current.$id===staff.$id&&current.active&&!current.revocationPending&&current.role==='counselor');
  const groups=new Map<string,{destination:string;count:number}>();for(const row of rows){if(!owned.has(row.leadId)){incomplete=true;continue;}const key=destinationKey(row.destination),old=groups.get(key);if(old)old.count++;else groups.set(key,{destination:row.destination,count:1});}
  return {count:[...groups.values()].reduce((sum,row)=>sum+row.count,0),incomplete,rows:[...groups.values()].sort((a,b)=>b.count-a.count||a.destination.localeCompare(b.destination))};
 });
}

export async function exportPersonalConsultationSummary(staff:Staff,params:URLSearchParams,refresh:()=>Promise<Staff>){
 if(process.env.CRM_PERSONAL_CONSULTATION_SUMMARY_EXPORT_ENABLED!=='true')throw new Response('Personal consultation export is unavailable.',{status:404});
 const first=await personalConsultationSummary(staff,params,refresh);if(first.incomplete)throw new Response('Summary is incomplete. Narrow the filters before exporting.',{status:413});
 const actor=await refresh();allow(actor.$id===staff.$id&&actor.active&&!actor.revocationPending&&actor.role==='counselor');
 await audit(actor,actor.$id,'export','Personal consultation summary export requested',{count:first.count});
 const confirmed=await personalConsultationSummary(staff,params,refresh);if(confirmed.incomplete||JSON.stringify(confirmed)!==JSON.stringify(first))throw new Response('Consultations changed while preparing the export. Refresh and try again.',{status:409});
 const current=await refresh();allow(current.$id===staff.$id&&current.active&&!current.revocationPending&&current.role==='counselor');
 const rows=[['Destination','Consultations'].map(csvCell).join(','),...confirmed.rows.map(row=>[row.destination,row.count].map(csvCell).join(','))];
 return new Response('\uFEFF'+rows.join('\r\n')+'\r\n',{headers:{'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="my-consultation-summary.csv"','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
}
