import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "vite";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";

test("mobile sign-in, shared lead edits, scoped snapshot and revocation", async () => {
  const root = fileURLToPath(new URL("../", import.meta.url));
  const vite = await createServer({
    configFile: false, root, resolve: { alias: { "~": root + "app" } },
    server: { middlewareMode: true, hmr: false, ws: false }, logLevel: "error",
  });
  const originalFetch = globalThis.fetch;
  Object.assign(process.env, {
    NODE_ENV: "test", APPWRITE_ENDPOINT: "http://127.0.0.1/v1", APPWRITE_PROJECT_ID: "fixture",
    APPWRITE_DATABASE_ID: "fixture", APPWRITE_API_KEY: "fixture",
    SESSION_SECRET: "synthetic-session-key-for-mobile-test", DASHBOARD_URL: "https://crm.example.invalid",
  });
  let accountId="staff",targetRevocation="";
  let revoked = false;
  let reassignDuringChecklist = false,documentForcePending=false;
  const reviewRecord={$id:"passport",leadId:"owned",name:"Synthetic passport",category:"Passport",status:"Pending review",expiresAt:"",scannedAt:"2020-01-01",reviewVersion:0,reviewNotes:""};
  let active = true;
  let role = "counselor";
  let changeAccessOnRead = 0;
  let managerScope = "";
  let overdueHours="0",firstResponsePolicy="",digestEmail="",displayTimezone="",availabilitySchedule="",availabilityLeave="";
  const events = [];
  const activities = new Map();
  const financeFixtures = new Map(),paymentFixtures=new Map(),paymentHistory=new Map();
  const additionalStaff = [];
  const notifications=[];
  const immigrationProfiles=new Map();
  const nextActionExceptions=new Map();
  const qualifications=new Map();
  const tagSets=new Map(),educationProfiles=new Map();
  let tagReady=false;
  const savedViews=new Map();
  const caseTracking=new Map(),inactivityPolicies=new Map();
  const checklistSnapshots=new Map(),checklistTemplate={$id:"checklist-template",name:"Synthetic Germany",kind:"Education",country:"Germany",categories:JSON.stringify(["Passport"]),active:true,version:1};
  const partner={$id:"partner-one",name:"Synthetic University",country:"Germany",kind:"university",requirements:"Synthetic requirements",active:true,version:1};
  const partnerRecords=new Map([[partner.$id,partner]]);let reassignDuringPartner=false;
  let templateRestricted=false;const template={$id:"synthetic-template",title:"Synthetic",channel:"email",body:"Synthetic & message",active:true,version:1};
  const checklistTemplates=new Map([[checklistTemplate.$id,checklistTemplate]]);
  let viewsUnavailable=false;
  let loseNoteReply = false;
  let failCreationFinish = false;
  const consultations = [];
  let lostConsultationAck = false, duplicateDoc=null;
  let lostTaskAck = false;
  let lostManualAck = false;
  let assignmentAuditFailure=false;
  let changeContactDuringRead=false;
  let lostCaseAck = false;
  let lostAppointmentAck = false;
  let agendaFailure = 0, deadlineFailure = 0, deadlineStageFailure = 0;
  let failCaseCreateAudit = false, loseCaseCreateAck = false;
  let failBookingAudit = false, loseBookingCreateAck = false;
  const leads = [
    { $id: "owned", owner: "staff", name: "Synthetic lead", email: "fixture@example.invalid", stage: "New", priority: "Normal", nextFollowUp: "2027-01-01T10:00:00.000Z", version: 1 },
    { $id: "foreign", owner: "other", name: "Other lead" },
  ];
  const appointments=[{$id:"appointment",leadId:"owned",owner:"staff",title:"Synthetic appointment",startsAt:"2020-01-01T10:00:00Z",endsAt:"2020-01-01T11:00:00Z",status:"Booked",location:"Synthetic office",notes:"private appointment notes",version:1}];
  const cases=[{$id:"case",leadId:"owned",owner:"staff",kind:"Education",institution:"Synthetic university",course:"Synthetic course",country:"Germany",intake:"2027",stage:"Shortlisted",deadline:"",notes:"private",version:1}];
  const tasks = [
    { $id: "task", owner: "staff", leadId: "owned", title: "Follow up", status: "Open", dueAt: "2026-12-01T10:00:00Z", outcome: "", version: 1 },
    { $id: "transferred", owner: "staff", leadId: "foreign", title: "Private task", status: "Open", dueAt: "2026-12-01T10:00:00Z", outcome: "", version: 1 },
  ];
  const documentEmails=new Map();
  let testingMail=false;
  globalThis.fetch = async (input, options) => {
    const url = new URL(input);
    if(testingMail){
      if(url.pathname.endsWith('/lead_communication/documents/owned'))
        return Response.json({$id:'owned',leadId:'owned',version:1,permission:'permitted',doNotContact:false,channel:'email',timezone:''});
      if(url.pathname.endsWith('/email_events/documents')||url.pathname.endsWith('/documents/documents'))
        return Response.json({documents:[],total:0});
      if(url.pathname.includes('/email_outbox/documents')){
        const id=url.pathname.split('/documents/')[1];
        if(options.method==='POST'){
          const {documentId,data,permissions}=JSON.parse(options.body);
          assert.deepEqual(permissions,[]);
          if(documentEmails.has(documentId))return Response.json({},{status:409});
          const row={$id:documentId,$createdAt:new Date().toISOString(),...data};
          documentEmails.set(documentId,row);return Response.json(row);
        }
        if(options.method==='PATCH')Object.assign(documentEmails.get(id),JSON.parse(options.body).data);
        if(id)return Response.json(documentEmails.get(id));
        return Response.json({documents:[...documentEmails.values()],total:documentEmails.size});
      }
    }
    if(url.pathname.includes('/payment_references/documents')||url.pathname.includes('/payment_reference_history/documents')){const store=url.pathname.includes('/payment_reference_history/')?paymentHistory:paymentFixtures,id=url.pathname.split('/documents/')[1];if(options.method==='POST'){const {documentId,data}=JSON.parse(options.body),row={$id:documentId,...data};store.set(documentId,row);return Response.json(row);}if(id&&options.method==='PATCH'){const row={...store.get(id),...JSON.parse(options.body).data};store.set(id,row);return Response.json(row);}if(id)return store.has(id)?Response.json(store.get(id)):Response.json({}, {status:404});const filters=url.searchParams.getAll('queries[]').map(JSON.parse),rows=[...store.values()].filter(row=>filters.every(q=>q.method!=='equal'||q.values.includes(row[q.attribute])));return Response.json({documents:rows,total:rows.length});}
    if(url.pathname.includes('/expenses/documents/')){const row=financeFixtures.get(url.pathname.split('/').at(-1));return row?Response.json(row):Response.json({}, {status:404});}
    if(url.pathname.endsWith('/expenses/documents'))return Response.json({documents:[],total:0});
    if(url.pathname.includes('/expense_budgets/documents/'))return Response.json({}, {status:404});
    if(url.pathname.includes('/lead_next_action_exceptions/documents/')){const id=url.pathname.split('/documents/')[1];if(options.method==='POST'){const {data,documentId}=JSON.parse(options.body),row={$id:documentId,...data};nextActionExceptions.set(documentId,row);return Response.json(row);}if(options.method==='PATCH'){const row={...nextActionExceptions.get(id),...JSON.parse(options.body).data};nextActionExceptions.set(id,row);return Response.json(row);}return nextActionExceptions.has(id)?Response.json(nextActionExceptions.get(id)):Response.json({}, {status:404});}
    if(url.pathname.includes('/inactivity_review_policy/documents')){const id=url.pathname.split('/documents/')[1];if(options.method==='POST'){const {data,documentId}=JSON.parse(options.body),row={$id:documentId,...data};inactivityPolicies.set(documentId,row);return Response.json(row);}if(options.method==='PATCH'){const row={...inactivityPolicies.get(id),...JSON.parse(options.body).data};inactivityPolicies.set(id,row);return Response.json(row);}return inactivityPolicies.has(id)?Response.json(inactivityPolicies.get(id)):Response.json({}, {status:404});}
    if(url.pathname.endsWith('/worker_health/documents/inactivity-review'))return Response.json({}, {status:404});
    if(url.pathname.includes('/document_checklist_templates/documents')){const id=url.pathname.split('/documents/')[1];if(options.method==='POST'){const {data,documentId}=JSON.parse(options.body),row={$id:documentId,...data};checklistTemplates.set(documentId,row);return Response.json(row);}if(options.method==='PATCH'){const row=checklistTemplates.get(id);if(!row)return Response.json({}, {status:404});Object.assign(row,JSON.parse(options.body).data);return Response.json(row);}if(id)return checklistTemplates.has(id)?Response.json(checklistTemplates.get(id)):Response.json({}, {status:404});const filters=url.searchParams.getAll('queries[]').map(JSON.parse),active=filters.some(q=>q.attribute==='active');const rows=[...checklistTemplates.values()].filter(row=>!active||row.active);return Response.json({documents:rows,total:rows.length});}
    if(url.pathname.includes('/case_document_checklists/documents')){const id=url.pathname.split('/documents/')[1];if(options.method==='POST'){const {data,documentId}=JSON.parse(options.body);const row={$id:documentId,...data};checklistSnapshots.set(documentId,row);return Response.json(row);}if(options.method==='PATCH'){const row={...checklistSnapshots.get(id),...JSON.parse(options.body).data};checklistSnapshots.set(id,row);return Response.json(row);}return checklistSnapshots.has(id)?Response.json(checklistSnapshots.get(id)):Response.json({}, {status:404});}
    if(url.pathname.includes('/case_tracking_details/documents')){const id=url.pathname.split('/documents/')[1];if(options.method==='POST'){const {data,documentId}=JSON.parse(options.body);const record={$id:documentId,...data};caseTracking.set(documentId,record);return Response.json(record);}if(options.method==='PATCH'){const record={...caseTracking.get(id),...JSON.parse(options.body).data};caseTracking.set(id,record);return Response.json(record);}return caseTracking.has(id)?Response.json(caseTracking.get(id)):Response.json({}, {status:404});}
    if (url.pathname.endsWith("/sessions/email")) {
      return Response.json({ secret: "synthetic-appwrite-session", expire: new Date(Date.now() + 3600000).toISOString() });
    }
    if (url.pathname.endsWith("/sessions/current")) {
      assert.equal(options.headers["X-Appwrite-Session"], "synthetic-appwrite-session");
      revoked = true;
      return new Response(null, { status: 204 });
    }
    if (url.pathname.endsWith("/account")) {
      assert.equal(options.headers["X-Appwrite-Session"], "synthetic-appwrite-session");
      return Response.json({ $id: accountId }, { status: revoked ? 401 : 200 });
    }
    if(url.pathname.includes("/article_recovery/documents/"))return Response.json({}, {status:404});
    if(url.pathname.endsWith("/custom_field_definitions/documents"))return Response.json({documents:[],total:0});
    if(url.pathname.includes("/immigration_profiles/documents")){
      const id=url.pathname.split("/documents/")[1];
      if(options.method==="POST"){const {data,documentId}=JSON.parse(options.body);immigrationProfiles.set(documentId,{...data,$id:documentId});return Response.json(immigrationProfiles.get(documentId));}
      if(options.method==="PATCH"){const {data}=JSON.parse(options.body);immigrationProfiles.set(id,{...immigrationProfiles.get(id),...data});return Response.json(immigrationProfiles.get(id));}
      return immigrationProfiles.has(id)?Response.json(immigrationProfiles.get(id)):Response.json({}, {status:404});
    }
    if(url.pathname.includes("/lead_qualifications/documents")){
      const id=url.pathname.split("/documents/")[1];
      if(options.method==="POST"){const {data,documentId}=JSON.parse(options.body);qualifications.set(documentId,{...data,$id:documentId});return Response.json(qualifications.get(documentId));}
      if(options.method==="PATCH"){const {data}=JSON.parse(options.body);qualifications.set(id,{...qualifications.get(id),...data});return Response.json(qualifications.get(id));}
      return qualifications.has(id)?Response.json(qualifications.get(id)):Response.json({}, {status:404});
    }
    if(url.pathname.endsWith("/lead_tag_index_epoch/documents/epoch"))return Response.json({version:1});
    if(url.pathname.endsWith("/lead_tag_index_progress/documents/backfill"))return Response.json({status:"scan_complete"});
    if(url.pathname.endsWith("/lead_tag_index_verification/documents/verification"))return Response.json({phase:"complete",ready:tagReady,missing:0,stale:0,orphaned:0});
    if(url.pathname.includes("/lead_tag_memberships/documents/")){const id=url.pathname.split('/').at(-1),tag='synthetic',leadId=['owned','foreign'].find(lead=>createHash('sha256').update(JSON.stringify([lead,tag])).digest('hex').slice(0,36)===id);return leadId?Response.json({$id:id,leadId,tag,active:true}):Response.json({}, {status:404});}
    if(url.pathname.endsWith("/lead_tag_memberships/documents")){const tag="synthetic";const docs=["owned","foreign"].map(leadId=>({$id:createHash("sha256").update(JSON.stringify([leadId,tag])).digest("hex").slice(0,36),leadId,tag,active:true}));return Response.json({documents:docs,total:docs.length});}
    if(url.pathname.includes("/lead_tag_sets/documents")){
      const id=url.pathname.split("/documents/")[1];
      if(options.method==="POST"){const {data,documentId}=JSON.parse(options.body);tagSets.set(documentId,{...data,$id:documentId});return Response.json(tagSets.get(documentId));}
      if(options.method==="PATCH"){const {data}=JSON.parse(options.body);tagSets.set(id,{...tagSets.get(id),...data});return Response.json(tagSets.get(id));}
      return tagSets.has(id)?Response.json(tagSets.get(id)):Response.json({}, {status:404});
    }
    if(url.pathname.endsWith("/education_profiles/documents")){if(options.method==='POST'){const {data,documentId}=JSON.parse(options.body);educationProfiles.set(documentId,{$id:documentId,...data});return Response.json(educationProfiles.get(documentId));}const docs=["foreign","owned"].map(id=>({$id:id,leadId:id,intake:"Autumn 2030"}));return Response.json({documents:docs,total:docs.length});}
    if(url.pathname.includes("/education_profiles/documents/")){const id=url.pathname.split('/').at(-1);if(options.method==='PATCH'){educationProfiles.set(id,{...educationProfiles.get(id),...JSON.parse(options.body).data});return Response.json(educationProfiles.get(id));}return educationProfiles.has(id)?Response.json(educationProfiles.get(id)):Response.json({}, {status:404});}
    if(url.pathname.endsWith("/lead_communication/documents"))return Response.json({documents:[],total:0});
    if(url.pathname.includes("/lead_communication/documents/"))return templateRestricted?Response.json({leadId:"owned",version:1,preferredName:"",whatsapp:"",channel:"",language:"",timezone:"",permission:"withdrawn",doNotContact:false,restrictionNote:""}):Response.json({}, {status:404});
    if(url.pathname.includes("/partner_directory/documents")){const id=url.pathname.split("/documents/")[1];if(options.method==='POST'){const {data,documentId}=JSON.parse(options.body);const row={$id:documentId,...data};partnerRecords.set(documentId,row);return Response.json(row);}if(options.method==='PATCH'){const row=partnerRecords.get(id);if(!row)return Response.json({}, {status:404});Object.assign(row,JSON.parse(options.body).data);return Response.json(row);}if(id)return partnerRecords.has(id)?Response.json(partnerRecords.get(id)):Response.json({}, {status:404});const queries=url.searchParams.getAll('queries[]').map(JSON.parse),active=queries.some(q=>q.attribute==='active');const rows=[...partnerRecords.values()].filter(row=>!active||row.active);if(reassignDuringPartner)leads[0].owner='other';return Response.json({documents:rows,total:rows.length});}
    if(url.pathname.endsWith("/message_templates/documents"))return Response.json({documents:template.active?[template]:[],total:template.active?1:0});
    if(url.pathname.endsWith("/message_templates/documents/synthetic-template")){if(options.method==="PATCH")Object.assign(template,JSON.parse(options.body).data);return Response.json(template);}

    if(url.pathname.includes("/lead_custom_values/documents/"))return Response.json({}, {status:404});
    if(url.pathname.endsWith("/posts/documents/synthetic-article"))return Response.json({$id:"synthetic-article",title:"Synthetic article",slug:"synthetic-article",section:"education",status:"draft",excerpt:"Synthetic excerpt",author:"Synthetic author",version:1,metaTitle:"Synthetic SEO",metaDescription:"Synthetic description",publishedAt:"",body:"<p>Synthetic body</p>",metadata:JSON.stringify({private:"private metadata",tags:[{name:"Synthetic",slug:"synthetic",visibility:"public"}]})});
    if(url.pathname.endsWith("/posts/documents/missing"))return Response.json({}, {status:404});
    if(url.pathname.endsWith("/posts/documents")){const queries=url.searchParams.getAll("queries[]").map(JSON.parse),select=queries.find(q=>q.method==="select");assert.ok(select&&!select.values.includes("body")&&!select.values.includes("metadata"));return Response.json({documents:[{$id:"synthetic-article",title:"Synthetic article",slug:"synthetic-article",section:"education",status:"draft",excerpt:"Synthetic excerpt",author:"Synthetic author",version:1}],total:1});}
    if(url.pathname.endsWith("/crm_teams/documents"))return Response.json({documents:[{$id:"synthetic-team",name:"Synthetic team",branch:"Synthetic branch",status:"active"}],total:1});
    if (url.pathname.endsWith("/crm_teams/documents/synthetic-team")) return Response.json({$id:"synthetic-team",name:"Synthetic team",status:"active"});
    if(url.pathname.endsWith("/staff/documents/other"))return Response.json({$id:"other",name:"Former counselor",active:false});
    if(url.pathname.endsWith("/staff/documents/mention-target"))return Response.json({$id:"mention-target",role:"admin",active:true,name:"Synthetic manager"});
    if(url.pathname.endsWith("/staff/documents/assignment-target"))return Response.json({$id:"assignment-target",role:"counselor",active:true,revocationPending:targetRevocation,name:"Synthetic target"});
    if (url.pathname.endsWith("/staff/documents/staff")) {
      if(options.method==="PATCH"){const {data}=JSON.parse(options.body);if("overdueHours" in data)overdueHours=data.overdueHours;else if("firstResponsePolicy" in data)firstResponsePolicy=data.firstResponsePolicy;else if("digestEmail" in data)digestEmail=data.digestEmail;else if("displayTimezone" in data)displayTimezone=data.displayTimezone;else if("availabilitySchedule" in data)availabilitySchedule=data.availabilitySchedule;else if("availabilityLeave" in data)availabilityLeave=data.availabilityLeave;else assert.fail("Unexpected staff update");}
      if (changeAccessOnRead > 0 && --changeAccessOnRead === 0) role = "counselor";
      return Response.json({ overdueHours,firstResponsePolicy,digestEmail,displayTimezone,availabilitySchedule,availabilityLeave,$id: "staff", role, managerScope, teamId: "synthetic-team", name: "Synthetic counselor", active });
    }
    if (url.pathname.endsWith("/staff/documents")) return Response.json({documents:[
      {$id:"staff",role,managerScope,overdueHours,firstResponsePolicy,name:"Synthetic counselor",active},
      {$id:"other",role:"counselor",name:"Former counselor",active:false}, ...additionalStaff,
    ]});
    if(url.pathname.includes("/lead_views/documents")){
      if(viewsUnavailable)return Response.json({}, {status:404});
      const id=url.pathname.split("/documents/")[1];
      if(options.method==="POST"){
        const {data,documentId,permissions}=JSON.parse(options.body);assert.deepEqual(permissions,[]);
        if(savedViews.has(documentId))return Response.json({}, {status:409});
        savedViews.set(documentId,{...data,$id:documentId});return Response.json(savedViews.get(documentId));
      }
      if(options.method==="DELETE")return new Response(null,{status:savedViews.delete(id)?204:404});
      const filters=url.searchParams.getAll("queries[]").map(JSON.parse);
      const staffFilter=filters.find(q=>q.method==="equal"&&q.attribute==="staffId");assert.ok(staffFilter);
      const rows=[...savedViews.values()].filter(row=>row.staffId===staffFilter.values[0]);return Response.json({documents:rows,total:rows.length});
    }
    if (url.pathname.includes("/notifications/documents")) {
      if(options.method==="POST"){const {data,documentId}=JSON.parse(options.body);const row={...data,$id:documentId,$createdAt:"2026-12-05T00:00:00.000Z"};notifications.push(row);return Response.json(row);}
      const id=url.pathname.split("/documents/")[1];
      if(id){
        const row=notifications.find(item=>item.$id===id);
        if(!row)return Response.json({}, {status:404});
        if(options.method==="PATCH"){
          const {data}=JSON.parse(options.body);assert.deepEqual(data,{read:true});Object.assign(row,data);
        }
        return Response.json(row);
      }
      const filters=url.searchParams.getAll("queries[]").map(JSON.parse);
      assert.ok(filters.some(q=>q.method==="equal" && q.attribute==="recipient" && q.values[0]==="staff"));
      const rows=notifications.filter(row=>row.recipient==="staff");
      const after=filters.find(q=>q.method==="cursorAfter")?.values[0];
      const index=after?rows.findIndex(row=>row.$id===after)+1:0;
      return Response.json({documents:rows.slice(index,index+25),total:rows.length});
    }
    if (url.pathname.includes("/activities/documents")) {
      const id=url.pathname.split("/documents/")[1];
      if (options.method === "POST") {
        const {data,documentId}=JSON.parse(options.body);
        if(activities.has(documentId))return Response.json({}, {status:409});
        if(assignmentAuditFailure&&data.event==="Lead update requested")return Response.json({}, {status:503});
        events.push(data);const row={...data,$id:documentId,$createdAt:"2026-12-05T00:00:00.000Z"};activities.set(documentId,row);
        if (loseNoteReply && data.event === "Note added") throw Error("Synthetic lost note reply");
        return Response.json(row);
      }
      if(options.method === "PATCH") {
        const {data}=JSON.parse(options.body);
        if(failCaseCreateAudit && data.event==="Application created")return Response.json({}, {status:503});
        if(failBookingAudit && data.event==="Appointment booked")return Response.json({}, {status:503});
        if(failCreationFinish&&data.event==='Follow-up created')return Response.json({}, {status:503});
        Object.assign(activities.get(id),data);return Response.json(activities.get(id));
      }
      if (!id) {
        const filters = url.searchParams.getAll("queries[]").map(JSON.parse);
        const idFilter=filters.find(f=>f.method==="equal" && f.attribute==="$id");
        if(idFilter){const rows=[...activities.values()].filter(row=>idFilter.values.includes(row.$id));return Response.json({documents:rows,total:rows.length});}
        const eventFilter=filters.find(f=>f.method==='equal'&&f.attribute==='event');if(eventFilter){const rows=[...activities.values()].filter(row=>eventFilter.values.includes(row.event));return Response.json({documents:rows,total:rows.length});}
        const leadId = filters.find(f => f.method === "equal" && f.attribute === "entityId").values[0];
        if(filters.some(f=>f.method==="limit"&&f.values[0]===1)){const rows=[...activities.values()].filter(row=>row.entityId===leadId);return Response.json({documents:rows.slice(0,1),total:rows.length});}
        if(filters.some(f=>f.method==='orderAsc'&&f.attribute==='$id')){const rows=[...activities.values()].filter(row=>row.entityId===leadId).sort((a,b)=>a.$id.localeCompare(b.$id));const cursor=filters.find(f=>f.method==='cursorAfter')?.values[0],start=cursor?rows.findIndex(row=>row.$id===cursor)+1:0;return Response.json({documents:rows.slice(start,start+101),total:rows.length});}
        assert.ok(filters.some(f => f.method === "orderDesc" && f.attribute === "$createdAt"));
        assert.ok(filters.some(f => f.method === "limit" && [26,51,100].includes(f.values[0])));
        const limit=filters.find(f=>f.method==="limit").values[0];
        const rows = [...activities.values()].filter(row => row.entityId === leadId && (!filters.some(f=>f.method==='equal'&&f.attribute==='entityType')||row.entityType==='lead'))
          .sort((a,b) => b.$createdAt.localeCompare(a.$createdAt)||(limit===26?b.$id.localeCompare(a.$id):0));
        const cursor=filters.find(f=>f.method==='cursorAfter')?.values[0],start=cursor?rows.findIndex(row=>row.$id===cursor)+1:0;
        return Response.json({documents: rows.slice(start,start+limit), total: rows.length});
      }
      return activities.has(id)?Response.json(activities.get(id)):Response.json({}, {status:404});
    }
    if (url.pathname.includes("/consultations/documents")) {
      const id = url.pathname.split("/documents/")[1];
      if (options.method === "POST") {
        const { data, documentId, permissions } = JSON.parse(options.body);
        assert.deepEqual(permissions, []);
        if (consultations.some(row => row.$id === documentId)) return Response.json({}, { status: 409 });
        const row = { ...data, $id: documentId };
        consultations.unshift(row);
        if (lostConsultationAck) throw Error("synthetic lost acknowledgment");
        return Response.json(row);
      }
      if (id) {const record=consultations.find(row=>row.$id===id);if(!record)return Response.json({}, {status:404});if(options.method==="PATCH")Object.assign(record,JSON.parse(options.body).data);return Response.json(record);}
      const filters = url.searchParams.getAll("queries[]").map(JSON.parse);
      const rows = consultations.filter(row => filters.every(q => {
        if (q.method === "equal") return q.values.includes(row[q.attribute]);
        if (q.method === "greaterThanEqual") return row[q.attribute] >= q.values[0];
        if (q.method === "lessThanEqual") return row[q.attribute] <= q.values[0];
        return true;
      }));
      const offset = filters.find(q => q.method === "offset")?.values[0] ?? 0;
      const limit = filters.find(q => q.method === "limit")?.values[0] ?? 100;
      return Response.json({ documents: rows.slice(offset, offset + limit), total: rows.length });
    }
    if(url.pathname.endsWith("/documents/documents/duplicate-document")){if(!duplicateDoc)return Response.json({}, {status:404});if(options.method==="PATCH")Object.assign(duplicateDoc,JSON.parse(options.body).data);return Response.json(duplicateDoc);}
    if(url.pathname.endsWith("/documents/documents/passport")){
      if(options.method==="PATCH")Object.assign(reviewRecord,JSON.parse(options.body).data);
      return Response.json(reviewRecord);
    }
    if(url.pathname.endsWith('/document_version_chains/documents'))return Response.json({documents:[],total:0});
    if (url.pathname.endsWith("/documents/documents")) {
      const queries=url.searchParams.getAll("queries[]").map(JSON.parse);
      if(queries.some(q=>q.method==='greaterThan'&&q.attribute==='expiresAt')){const owners=queries.find(q=>q.method==='equal'&&q.attribute==='leadId');const rows=owners?.values.includes(reviewRecord.leadId)?[reviewRecord]:[];return Response.json({documents:rows,total:rows.length});}
      const duplicateLead=queries.find(q=>q.method==="equal"&&q.attribute==="leadId"&&String(q.values[0]).startsWith("native-duplicate-"))?.values[0];
      if(duplicateLead){const rows=duplicateDoc?.leadId===duplicateLead?[duplicateDoc]:[];return Response.json({documents:rows,total:rows.length});}
      assert.ok(queries.some(q=>q.method==="equal" && q.attribute==="leadId" && q.values[0]==="owned"));
      const projection=queries.find(q=>q.method==="select");
      if(projection)assert.deepEqual(projection.values,["$id","category","status","expiresAt","scannedAt"]);
      if (reassignDuringChecklist) leads[0].owner="other";
      return Response.json({documents:[
        {$id:"passport",category:"Passport",scannedAt:"2020-01-01",status:documentForcePending?"Pending review":"Accepted",expiresAt:"2099-01-01"},
        {$id:"transcript",category:"Transcript",status:"Accepted"},
        {$id:"degree",category:"Degree certificate",scannedAt:"2020-01-01",status:"Accepted",expiresAt:"2021-01-01"},
        {$id:"english",category:"English test",scannedAt:"2020-01-01",status:"Pending review"},
      ],total:4});
    }
    const match = url.pathname.match(/\/(leads|tasks|cases|appointments)\/documents(?:\/([^/]+))?$/);
    assert.ok(match);
    const rows = match[1] === "leads" ? leads : match[1] === "cases" ? cases : match[1] === "appointments" ? appointments : tasks;
    if (options.method === "POST") {
      const {data,documentId,permissions}=JSON.parse(options.body);assert.deepEqual(permissions,[]);
      if(rows.some(row=>row.$id===documentId))return Response.json({}, {status:409});
      const row={...data,$id:documentId};rows.push(row);
      if(match[1]==="leads"&&lostManualAck)throw Error("Synthetic lost manual acknowledgement");
      if(match[1]==="cases"&&loseCaseCreateAck)throw Error("Synthetic case reply lost");
      if(match[1]==="appointments"&&loseBookingCreateAck)throw Error("Synthetic booking reply lost");
      return Response.json(row);
    }
    if (match[2]) {
      const row = rows.find(row => row.$id === match[2]);
      if (!row) return Response.json({}, { status: 404 });
      if (options.method === "PATCH") {
        Object.assign(row, JSON.parse(options.body).data);
        if (match[1] === "appointments" && lostAppointmentAck) throw Error("synthetic lost appointment acknowledgement");
        if (match[1] === "cases" && lostCaseAck) throw Error("synthetic lost case acknowledgement");
        if (match[1] === "tasks" && lostTaskAck) throw Error("synthetic lost task acknowledgement");
      }
      return Response.json(row);
    }
    const filters = url.searchParams.getAll("queries[]").map(JSON.parse);
    if(role==="counselor"){
      const leadReview=match[1]==="tasks"&&(process.env.CRM_TASK_DELEGATION_ENABLED==="true"||process.env.CRM_NEXT_ACTION_ENABLED==="true"||filters.some(filter=>filter.attribute==='caseId'))&&filters.some(filter=>filter.method==="equal"&&filter.attribute==="leadId"&&leads.some(lead=>filter.values.includes(lead.$id)&&lead.owner===accountId));
      const nextActionReview=process.env.CRM_NEXT_ACTION_ENABLED==="true"&&["tasks","appointments"].includes(match[1])&&filters.some(filter=>filter.attribute==="leadId"&&leads.some(lead=>filter.values.includes(lead.$id)&&lead.owner===accountId));
      assert.ok(leadReview||nextActionReview||filters.some(filter=>filter.attribute==="owner"&&(filter.values[0]===accountId||process.env.CRM_LEAD_CLAIM_ENABLED==="true"&&filter.values[0]==="")));
    }
    if (deadlineStageFailure && match[1]==="cases" && filters.some(f=>f.attribute==="stage") && filters.some(f=>f.method==="greaterThanEqual")) return Response.json({}, {status:deadlineStageFailure});
    if (deadlineFailure && match[1]==="cases" && filters.some(f=>f.method==="greaterThanEqual")) return Response.json({}, {status:deadlineFailure});
    if (agendaFailure && match[1]==="appointments" && filters.some(f=>f.method==="greaterThanEqual" || f.method==="greaterThan" && f.attribute==="endsAt")) return Response.json({}, {status:agendaFailure});
    const documents = rows.filter(row => filters.every(filter => {
      if (filter.method === "equal") return filter.values.includes(row[filter.attribute]);
      if (filter.method === "or") return filter.values.some(q=>q.method==="isNull"?row[q.attribute]==null:q.values.includes(row[q.attribute]));
      if (filter.method === "greaterThanEqual") return row[filter.attribute]>=filter.values[0];
      if (filter.method === "greaterThan") return row[filter.attribute]>filter.values[0];
      if (filter.method === "lessThanEqual") return row[filter.attribute]<=filter.values[0];
      if (filter.method === "lessThan") return row[filter.attribute]<filter.values[0];
      if (filter.method === "search") return row[filter.attribute].includes(filter.values[0]);
      return true;
    }));
    if (filters.some(f=>f.method==="orderAsc" && f.attribute==="startsAt")) documents.sort((a,b)=>a.startsAt.localeCompare(b.startsAt));
    if(changeContactDuringRead&&match[1]==="leads"&&filters.some(q=>q.attribute==="contactGroup"))leads[0].contactGroup="changed-contact";
    const offset = filters.find(filter => filter.method === "offset")?.values[0] ?? 0;
    const limit = filters.find(filter => filter.method === "limit")?.values[0] ?? 100;
    return Response.json({ documents: documents.slice(offset, offset + limit), total: documents.length });
  };
  try {
    const { loader, action } = await vite.ssrLoadModule("/app/admin/mobile-api.ts");
    function send(resource, init, host = "https://crm.example.invalid") {
      const request = new Request(`${host}/admin/mobile/v1/${resource}`, init);
      return (init?.method ? action : loader)({ request, params: { resource: resource.split("?")[0] } });
    }
    const credentials = {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "fixture@example.invalid", password: "synthetic" }),
    };
    assert.equal((await send("session", credentials, "https://other.example.invalid")).status, 403);
    assert.equal((await send("session", { ...credentials, headers: { ...credentials.headers, Origin: "https://crm.example.invalid" } })).status, 403);
    assert.equal((await send("workspace")).status, 401);
    assert.equal((await send("identity")).status,401);
    const login = await send("session", credentials);
    assert.equal(login.status, 200);
    assert.match(login.headers.get("Cache-Control"), /no-store/);
    const { token,staffId } = await login.json();assert.equal(staffId,"staff");
    assert.ok(!Buffer.from(token, "base64url").includes(Buffer.from("synthetic-appwrite-session")));
    const auth = { headers: { Authorization: `Bearer ${token}` } };
    {
      const optIn={CRM_DOCUMENT_REQUEST_EMAIL_ENABLED:'true',CRM_MOBILE_DOCUMENT_REQUEST_EMAIL_ENABLED:'true',
        CRM_CASE_CHECKLISTS_ENABLED:'true',CRM_MOBILE_CASE_CHECKLISTS_ENABLED:'true',CRM_COMMUNICATION_PREFERENCES_ENABLED:'true',
        ENABLE_RESEND_OUTBOX:'true',RESEND_FROM:'team@example.invalid',CRM_DOCUMENT_EMAIL_SECRET:'synthetic'.repeat(5)};
      const sendMail=(input,method='POST')=>send('document-request-email?id=case',
        {method,headers:{...auth.headers,'Content-Type':'application/json'},body:JSON.stringify(input)});
      const preview={intent:'preview',category:'Passport',version:0,caseVersion:1};
      assert.equal((await sendMail(preview)).status,404);
      Object.assign(process.env,optIn);testingMail=true;
      try{
        assert.equal((await send('document-request-email?id=case',{method:'POST'})).status,401);
        assert.equal((await sendMail(preview,'PATCH')).status,405);
        assert.equal((await sendMail({...preview,to:'override@example.invalid'})).status,400);
        assert.equal((await sendMail({...preview,category:'a'.repeat(1600)})).status,413);
        const response=await sendMail(preview);assert.equal(response.status,200);assert.match(response.headers.get('Cache-Control'),/no-store/);
        const {caseId,kind,approval,previous,expiresAt}=await response.json();
        assert.equal(caseId,'case');assert.equal(kind,'preview');assert.equal(documentEmails.size,0);
        const input={...preview,intent:'queue',confirm:true,approval,previous,expiresAt};
        const queued=await(await sendMail(input)).json();assert.equal(queued.status,'queued');
        assert.equal((await(await sendMail(input)).json()).requestId,queued.requestId);assert.equal(documentEmails.size,1);
        const result=await(await sendMail({intent:'status',category:'Passport'})).json();
        assert.equal(result.canCancel,true);assert.doesNotMatch(JSON.stringify(result),/example\.invalid|approval|payload|documentActor|subject/);
        cases[0].owner='other';
        assert.equal((await sendMail({intent:'status',category:'Passport'})).status,403);
        cases[0].owner='staff';
        assert.equal((await(await sendMail({intent:'cancel',category:'Passport',requestId:queued.requestId})).json()).status,'cancelled');
      }finally{testingMail=false;cases[0].owner='staff';for(const name of Object.keys(optIn))delete process.env[name];}
    }
    assert.equal((await send('offline-lead-edit?id=owned',{method:'POST',headers:{...auth.headers,'Content-Type':'application/json'},body:'{}'})).status,404);
    process.env.CRM_OFFLINE_LEAD_EDIT_ENABLED='true';const savedLeadBeforeOffline={...leads[0]},leadEditWorkspace=await(await send('workspace?offlineLeadEdits=1',auth)).json(),leadEditForm=leadEditWorkspace.offlineLeadEdits.forms.find(row=>row.leadId==='owned');assert.ok(leadEditForm);assert.equal(leadEditForm.leadVersion,1);assert.ok(leadEditWorkspace.offlineLeadEdits.stages.includes('Contacted'));
    const editOffline=body=>send('offline-lead-edit?id=owned',{method:'POST',headers:{...auth.headers,'Content-Type':'application/json'},body:JSON.stringify(body)});const leadEditInput={submissionId:leadEditForm.submissionId,leadVersion:1,stage:'Contacted',priority:'High',reason:''};assert.equal((await editOffline({...leadEditInput,owner:'other'})).status,400);assert.equal((await editOffline(leadEditInput)).status,200);assert.equal((await editOffline(leadEditInput)).status,200);assert.equal((await editOffline({...leadEditInput,priority:'Urgent'})).status,409);assert.equal(leads[0].stage,'Contacted');const timelineChanges=await(await send('lead-activity?id=owned',auth)).json();assert.ok(timelineChanges.activities.some(row=>row.changes?.some(change=>change.field==='stage'&&change.to==='Contacted')));Object.assign(leads[0],savedLeadBeforeOffline);delete leads[0].offlineChangeId;for(const [id,row] of activities)if(row.event==='Lead updated'&&JSON.parse(row.details).offline)activities.delete(id);events.splice(0,events.length,...events.filter(row=>!row.details||!JSON.parse(row.details).offline));delete process.env.CRM_OFFLINE_LEAD_EDIT_ENABLED;
    assert.deepEqual(await(await send('identity',auth)).json(),{staffId:'staff',role:'counselor'});
    assert.equal((await send('document-expiry-review',auth)).status,404);process.env.CRM_DOCUMENT_EXPIRY_REVIEW_ENABLED='true';process.env.CRM_MOBILE_DOCUMENT_EXPIRY_REVIEW_ENABLED='true';process.env.CRM_DOCUMENT_VERSIONING_ENABLED='true';const previousExpiry=reviewRecord.expiresAt;reviewRecord.expiresAt=new Date(Date.now()+86400000).toISOString();assert.equal((await send('document-expiry-review')).status,401);const expiryResult=await send('document-expiry-review',auth);assert.equal(expiryResult.status,200);assert.match(expiryResult.headers.get('Cache-Control'),/no-store/);const expiryData=await expiryResult.json();assert.deepEqual(expiryData.items.map(row=>row.id),['passport']);assert.doesNotMatch(JSON.stringify(expiryData),/Synthetic passport/);assert.equal((await(await send('workspace',auth)).json()).documentExpiryAvailable,true);leads[0].owner='other';assert.equal((await(await send('document-expiry-review',auth)).json()).items.length,0);leads[0].owner='staff';reviewRecord.expiresAt=previousExpiry;delete process.env.CRM_DOCUMENT_EXPIRY_REVIEW_ENABLED;delete process.env.CRM_MOBILE_DOCUMENT_EXPIRY_REVIEW_ENABLED;delete process.env.CRM_DOCUMENT_VERSIONING_ENABLED;

    assert.equal((await send('partner-settings',auth)).status,404);
    process.env.CRM_PARTNER_DIRECTORY_ENABLED='true';process.env.CRM_MOBILE_PARTNER_SETTINGS_ENABLED='true';
    assert.equal((await send('partner-settings',auth)).status,403);
    role='manager';const partnerSettingsResponse=await send('partner-settings',auth);assert.equal(partnerSettingsResponse.status,200);assert.match(partnerSettingsResponse.headers.get('Cache-Control'),/no-store/);const partnerSettings=await partnerSettingsResponse.json();assert.ok(partnerSettings.items.some(item=>item.id==='partner-one'));assert.match(partnerSettings.newId,/^[a-f0-9-]{36}$/);
    const savePartnerSettings=body=>send('partner-settings',{method:'POST',headers:{...auth.headers,'Content-Type':'application/json'},body:JSON.stringify(body)});
    const managedPartner={id:partnerSettings.newId,version:0,name:'Synthetic entry',country:'Italy',kind:'university',requirements:'Synthetic requirements',active:true,reason:'Initial setup'};
    assert.equal((await savePartnerSettings({...managedPartner,extra:true})).status,400);
    assert.equal((await savePartnerSettings(managedPartner)).status,200);assert.equal(partnerRecords.get(partnerSettings.newId).version,1);
    assert.equal((await savePartnerSettings(managedPartner)).status,409);
    assert.equal((await savePartnerSettings({...managedPartner,version:1,active:false})).status,200);assert.equal(partnerRecords.get(partnerSettings.newId).active,false);
    partnerRecords.delete(partnerSettings.newId);for(const [id,row] of activities)if(row.entityType==='partner')activities.delete(id);events.splice(0,events.length,...events.filter(row=>row.entityType!=='partner'));role='counselor';delete process.env.CRM_PARTNER_DIRECTORY_ENABLED;delete process.env.CRM_MOBILE_PARTNER_SETTINGS_ENABLED;
    assert.equal((await send('partners?id=owned',auth)).status,404);process.env.CRM_PARTNER_DIRECTORY_ENABLED='true';process.env.CRM_MOBILE_PARTNER_DIRECTORY_ENABLED='true';const directoryResponse=await send('partners?id=owned',auth);assert.equal(directoryResponse.status,200);assert.match(directoryResponse.headers.get('Cache-Control'),/no-store/);assert.equal((await directoryResponse.json()).items[0].name,'Synthetic University');assert.equal((await send('partners?id=owned&q=Sy',auth)).status,400);assert.equal((await send('partners?id=owned&q=Synthetic',auth)).status,200);assert.equal((await send('partners?id=foreign',auth)).status,403);reassignDuringPartner=true;assert.equal((await send('partners?id=owned',auth)).status,403);reassignDuringPartner=false;leads[0].owner='staff';delete process.env.CRM_PARTNER_DIRECTORY_ENABLED;delete process.env.CRM_MOBILE_PARTNER_DIRECTORY_ENABLED;
    process.env.CRM_MESSAGE_TEMPLATES_ENABLED="true";process.env.CRM_MOBILE_MESSAGE_TEMPLATES_ENABLED="true";process.env.CRM_COMMUNICATION_PREFERENCES_ENABLED="true";
    assert.equal((await send('message-template-settings',auth)).status,404);
    process.env.CRM_MOBILE_MESSAGE_TEMPLATE_SETTINGS_ENABLED='true';
    assert.equal((await send('message-template-settings',auth)).status,403);
    role='manager';const settingsResponse=await send('message-template-settings',auth);assert.equal(settingsResponse.status,200);assert.match(settingsResponse.headers.get('Cache-Control'),/no-store/);const settings=await settingsResponse.json();assert.equal(settings.templates[0].id,'synthetic-template');assert.match(settings.newId,/^[a-f0-9-]{36}$/);
    const saveTemplate=body=>send('message-template-settings',{method:'POST',headers:{...auth.headers,'Content-Type':'application/json'},body:JSON.stringify(body)});
    const editTemplate={id:'synthetic-template',version:1,title:'Synthetic updated',channel:'sms',body:'Synthetic message',active:false,reason:'Synthetic change'};
    assert.equal((await saveTemplate({...editTemplate,extra:true})).status,400);
    assert.equal(settings.fieldsAvailable,false);
    assert.equal((await saveTemplate({...editTemplate,usesFields:true,body:'For {{name}}'})).status,400);
    process.env.CRM_MESSAGE_FIELDS_ENABLED='true';
    try{
     assert.equal((await (await send('message-template-settings',auth)).json()).fieldsAvailable,true);
     assert.equal((await saveTemplate({...editTemplate,usesFields:'false'})).status,400);
     assert.equal((await saveTemplate({...editTemplate,usesFields:true,body:'For {{phone}}'})).status,400);
    }finally{delete process.env.CRM_MESSAGE_FIELDS_ENABLED;}
    assert.equal((await saveTemplate({...editTemplate,version:2})).status,409);
    assert.equal((await saveTemplate(editTemplate)).status,200);assert.equal(template.version,2);assert.equal(template.active,false);
    assert.equal((await saveTemplate(editTemplate)).status,409);
    Object.assign(template,{$id:'synthetic-template',title:'Synthetic',channel:'email',body:'Synthetic & message',active:true,version:1});
    role='counselor';delete process.env.CRM_MOBILE_MESSAGE_TEMPLATE_SETTINGS_ENABLED;
    const templateList=await send('message-templates?id=owned',auth);assert.equal(templateList.status,200);assert.match(templateList.headers.get('Cache-Control'),/no-store/);const templateData=await templateList.json();assert.equal(templateData.templates.length,1);
    const messageSelection={templateId:'synthetic-template',templateVersion:1,leadVersion:1,preferencesVersion:0};const submitHandoff=(body,headers=auth.headers)=>send('message-handoff?id=owned',{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify(body)});
    const prepared=await submitHandoff(messageSelection);assert.equal(prepared.status,200);assert.match(prepared.headers.get('Cache-Control'),/no-store/);assert.equal((await prepared.json()).url,'mailto:fixture%40example.invalid?body=Synthetic%20%26%20message');assert.equal((await submitHandoff({...messageSelection,templateVersion:2})).status,409);assert.equal((await submitHandoff({...messageSelection,unknown:'invalid'})).status,400);assert.equal((await submitHandoff(messageSelection,{...auth.headers,Origin:'https://crm.example.invalid'})).status,403);assert.equal((await send('message-templates?id=foreign',auth)).status,403);templateRestricted=true;assert.equal((await submitHandoff(messageSelection)).status,403);templateRestricted=false;delete process.env.CRM_MESSAGE_TEMPLATES_ENABLED;delete process.env.CRM_MOBILE_MESSAGE_TEMPLATES_ENABLED;delete process.env.CRM_COMMUNICATION_PREFERENCES_ENABLED;
    assert.equal((await send('checklist-template-settings',auth)).status,404);process.env.CRM_CASE_CHECKLISTS_ENABLED='true';process.env.CRM_MOBILE_CHECKLIST_TEMPLATE_SETTINGS_ENABLED='true';assert.equal((await send('checklist-template-settings',auth)).status,403);role='manager';
    const checklistSettingsResponse=await send('checklist-template-settings',auth);assert.equal(checklistSettingsResponse.status,200);assert.match(checklistSettingsResponse.headers.get('Cache-Control'),/no-store/);const checklistSettings=await checklistSettingsResponse.json();assert.ok(checklistSettings.categories.includes('Passport'));assert.match(checklistSettings.newId,/^[a-f0-9-]{36}$/);
    const saveChecklistSettings=body=>send('checklist-template-settings',{method:'POST',headers:{...auth.headers,'Content-Type':'application/json'},body:JSON.stringify(body)});const newChecklist={id:checklistSettings.newId,version:0,name:'Synthetic checklist',kind:'Education',country:'Italy',categories:['Passport'],active:true,reason:'Initial setup'};
    assert.equal((await saveChecklistSettings({...newChecklist,categories:['invalid']})).status,400);assert.equal((await saveChecklistSettings({...newChecklist,extra:true})).status,400);assert.equal((await saveChecklistSettings(newChecklist)).status,200);assert.equal((await saveChecklistSettings(newChecklist)).status,409);assert.equal((await saveChecklistSettings({...newChecklist,version:1,active:false})).status,200);assert.equal(checklistTemplates.get(checklistSettings.newId).active,false);
    checklistTemplates.delete(checklistSettings.newId);for(const [id,row] of activities)if(row.entityType==='checklist-template')activities.delete(id);events.splice(0,events.length,...events.filter(row=>row.entityType!=='checklist-template'));role='counselor';delete process.env.CRM_MOBILE_CHECKLIST_TEMPLATE_SETTINGS_ENABLED;delete process.env.CRM_CASE_CHECKLISTS_ENABLED;
    process.env.CRM_CASE_CHECKLISTS_ENABLED='true';process.env.CRM_MOBILE_CASE_CHECKLISTS_ENABLED='true';const caseChecklist=await send('application-checklist?id=case',auth);assert.equal(caseChecklist.status,200);assert.match(caseChecklist.headers.get('Cache-Control'),/no-store/);const caseChecklistData=await caseChecklist.json();assert.equal(caseChecklistData.templates[0].id,'checklist-template');const checklistInput={caseVersion:1,version:0,templateId:'checklist-template',templateVersion:1,reason:'Synthetic'};const applyChecklist=body=>send('application-checklist?id=case',{method:'PATCH',headers:{...auth.headers,'Content-Type':'application/json'},body:JSON.stringify(body)});assert.equal((await applyChecklist({...checklistInput,templateVersion:2})).status,409);assert.equal((await applyChecklist(checklistInput)).status,200);assert.equal((await applyChecklist(checklistInput)).status,409);assert.deepEqual((await(await send('application-checklist?id=case',auth)).json()).applied.categories,['Passport']);documentForcePending=true;process.env.CRM_CASE_FOLLOWUPS_ENABLED='true';process.env.CRM_DOCUMENT_FOLLOWUPS_ENABLED='true';process.env.CRM_MOBILE_DOCUMENT_FOLLOWUPS_ENABLED='true';const documentInput={caseVersion:1,version:1,category:'Passport',dueAt:'2030-01-01T10:00:00Z',submissionId:caseChecklistData.submissionId};const documentPost=body=>send('document-follow-up?id=case',{method:'POST',headers:{...auth.headers,'Content-Type':'application/json'},body:JSON.stringify(body)});lostTaskAck=true;const documentResult=await documentPost(documentInput);lostTaskAck=false;assert.equal(documentResult.status,200);const documentTask=await documentResult.json();assert.equal((await documentPost(documentInput)).status,200);failCreationFinish=true;assert.equal((await documentPost(documentInput)).status,503);failCreationFinish=false;assert.equal((await documentPost(documentInput)).status,200);assert.equal(tasks.filter(row=>row.$id===documentTask.id).length,1);assert.equal((await documentPost({...documentInput,category:'Transcript'})).status,409);tasks.splice(tasks.findIndex(row=>row.$id===documentTask.id),1);activities.delete(documentTask.id);events.splice(0,events.length,...events.filter(row=>row.event!=='Follow-up creation requested'));delete process.env.CRM_CASE_FOLLOWUPS_ENABLED;delete process.env.CRM_DOCUMENT_FOLLOWUPS_ENABLED;delete process.env.CRM_MOBILE_DOCUMENT_FOLLOWUPS_ENABLED;documentForcePending=false;checklistSnapshots.clear();for(const [id,row] of activities)if(row.event==='Application checklist changed')activities.delete(id);events.splice(0,events.length,...events.filter(row=>row.event!=='Application checklist change requested'));delete process.env.CRM_CASE_CHECKLISTS_ENABLED;delete process.env.CRM_MOBILE_CASE_CHECKLISTS_ENABLED;
    process.env.CRM_INACTIVITY_REVIEW_ENABLED='true';process.env.CRM_MOBILE_INACTIVITY_REVIEW_ENABLED='true';assert.equal((await send('inactivity-settings',auth)).status,403);role='manager';const inactivitySettings=await send('inactivity-settings',auth);assert.equal(inactivitySettings.status,200);assert.match(inactivitySettings.headers.get('Cache-Control'),/no-store/);assert.equal((await inactivitySettings.json()).policy.version,0);const inactivityInput={enabled:true,days:30,trackingSince:'2020-01-01',version:0,reason:'Synthetic'};const inactivitySave=body=>send('inactivity-settings',{method:'PATCH',headers:{...auth.headers,'Content-Type':'application/json'},body:JSON.stringify(body)});assert.equal((await inactivitySave(inactivityInput)).status,200);assert.equal((await inactivitySave({...inactivityInput,days:31})).status,409);assert.equal((await inactivitySave({...inactivityInput,version:1,days:1})).status,400);inactivityPolicies.clear();for(const [id,row] of activities)if(row.entityType==='inactivity-policy')activities.delete(id);events.splice(0,events.length,...events.filter(row=>row.entityType!=='inactivity-policy'));role='counselor';delete process.env.CRM_INACTIVITY_REVIEW_ENABLED;delete process.env.CRM_MOBILE_INACTIVITY_REVIEW_ENABLED;
    process.env.CRM_CONTACT_LOG_ENABLED="true";
    const contactBody={submissionId:"d21265d0-363f-4a4c-b777-0e67b36930da",channel:"Phone",outcome:"No answer",note:"Synthetic outcome"};
    const submitContactAttempt=body=>send("contact-attempt?id=owned",{method:"POST",headers:{...auth.headers,"Content-Type":"application/json"},body:JSON.stringify(body)});
    assert.equal((await submitContactAttempt(contactBody)).status,200);assert.equal((await submitContactAttempt(contactBody)).status,200);assert.equal((await submitContactAttempt({...contactBody,outcome:"Connected"})).status,409);assert.equal((await submitContactAttempt({...contactBody,channel:"Invalid"})).status,400);
    process.env.CRM_ACTIVITY_HISTORY_ENABLED='true';for(let i=0;i<30;i++){const id=`history-${String(i).padStart(2,'0')}`;activities.set(id,{$id:id,$createdAt:`2026-01-${String(i%28+1).padStart(2,'0')}T00:00:00Z`,actor:'counselor-a',entityId:'owned',entityType:'lead',event:'Note added',details:JSON.stringify({note:'Synthetic history'})});}
    const historyFirst=await send('lead-activity-history?id=owned',auth);assert.equal(historyFirst.status,200);const historyPage=await historyFirst.json();assert.equal(historyPage.activities.length,25);assert.ok(historyPage.next);const historySecond=await(await send(`lead-activity-history?id=owned&after=${historyPage.next}`,auth)).json();assert.ok(historySecond.activities.length>=5);assert.ok(historySecond.activities.every(row=>!historyPage.activities.some(first=>first.id===row.id)));assert.equal((await send('lead-activity-history?id=foreign',auth)).status,403);assert.equal((await send('lead-activity-history?id=owned&after=bad%2Fid',auth)).status,400);for(const id of [...activities.keys()])if(id.startsWith('history-'))activities.delete(id);delete process.env.CRM_ACTIVITY_HISTORY_ENABLED;
    const contactTimeline=await(await send("lead-activity?id=owned",auth)).json();const contactLogged=contactTimeline.activities.find(row=>row.event==="Contact attempt logged");assert.equal(contactLogged.channel,"Phone");assert.equal(contactLogged.outcome,"No answer");assert.equal(contactLogged.note,"Synthetic outcome");
    activities.delete(contactLogged.id);events.length=0;delete process.env.CRM_CONTACT_LOG_ENABLED;
    const taskDue=tasks[0].dueAt;
    tasks[0].dueAt="2020-01-01T10:00:00.000Z";
    const reminder={$id:"notice",recipient:"staff",entityId:"owned",kind:"task",sourceId:"task",sourceVersion:1,dueAt:tasks[0].dueAt,read:false,title:"Stored title",body:"Stored text"};
    notifications.push(...Array.from({length:25},(_,n)=>({...reminder,$id:"old-"+n,sourceVersion:0})),reminder,{...reminder,$id:"foreign-notice",recipient:"other"});
    const inbox=(after="")=>send("reminders?after="+encodeURIComponent(after),auth);
    const mark=id=>send("reminder-read?id="+id,{...auth,method:"POST"});
    assert.equal((await send('reminder-summary',auth)).status,404);process.env.CRM_REMINDER_SUMMARY_ENABLED='true';process.env.CRM_MOBILE_REMINDER_SUMMARY_ENABLED='true';assert.equal((await send('reminder-summary')).status,401);const reminderSummary=await send('reminder-summary',auth);assert.equal(reminderSummary.status,200);assert.match(reminderSummary.headers.get('Cache-Control'),/no-store/);assert.equal((await reminderSummary.json()).unread,1);assert.equal((await(await send('workspace',auth)).json()).reminderSummaryAvailable,true);delete process.env.CRM_REMINDER_SUMMARY_ENABLED;delete process.env.CRM_MOBILE_REMINDER_SUMMARY_ENABLED;
    assert.equal((await send("reminders")).status,401);
    assert.equal((await inbox("invalid/cursor")).status,400);
    assert.deepEqual(await(await inbox()).json(),{reminders:[],next:"old-24"});
    const seek = await send("reminders?after=old-24&seek=unread",auth);
    assert.equal(seek.status,200);
    assert.match(seek.headers.get('Cache-Control'),/no-store/);
    assert.deepEqual(await seek.json(),{unreadPage:{after:"old-24",outcome:"found"}});
    assert.equal((await send("reminders?seek=unread",auth)).status,400);
    assert.equal((await send("reminders?after=bad%2Fcursor&seek=unread",auth)).status,400);
    const currentPage=async()=>(await(await inbox("old-24")).json()).reminders;
    assert.deepEqual(await currentPage(),[{id:"notice",title:"Follow-up due: Follow up",eventAt:tasks[0].dueAt,read:false,target:"task",targetId:"task"}]);
    assert.equal((await mark("foreign-notice")).status,403);
    assert.equal((await mark("missing")).status,404);
    assert.equal((await mark("old-0")).status,409);
    assert.equal((await mark("notice")).status,204);
    assert.equal((await mark("notice")).status,204);
    assert.equal((await currentPage())[0].read,true);
    assert.equal(tasks[0].status,"Open");
    leads[0].owner="other";assert.deepEqual(await currentPage(),[]);assert.equal((await mark("notice")).status,409);
    leads[0].owner="staff";
    assert.equal((await send("task-escalations",auth)).status,403);
    const configureEscalation=body=>send("task-escalations",{method:"POST",headers:{...auth.headers,"Content-Type":"application/json"},body:JSON.stringify(body)});
    assert.equal((await configureEscalation({recipient:"staff",overdueHours:"1",expectedHours:"0"})).status,403);
    role="manager";
    assert.equal((await send('handoff-inspection?id=owned',auth)).status,404);
    process.env.CRM_HANDOFF_INSPECTION_ENABLED='true';process.env.CRM_MOBILE_HANDOFF_INSPECTION_ENABLED='true';
    activities.set('handoff-audit',{$id:'handoff-audit',$createdAt:'2030-01-01T00:00:00Z',entityType:'lead',entityId:'owned',event:'Lead update requested',details:JSON.stringify({state:'pending',before:{owner:'staff'},after:{owner:'other',version:2}})});
    const discovered=await send('handoff-inspection?id=owned',auth);assert.equal(discovered.status,200);assert.match(discovered.headers.get('Cache-Control'),/no-store/);assert.ok((await discovered.json()).discovery.pending.some(item=>item.id==='handoff-audit'));
    const inspected=await send('handoff-inspection?id=owned&audit=handoff-audit',auth);assert.equal(inspected.status,200);assert.equal((await inspected.json()).report.priorOwner,'staff');
    assert.equal((await send('handoff-inspection?id=foreign&audit=handoff-audit',auth)).status,404);
    role='counselor';assert.equal((await send('handoff-inspection?id=owned',auth)).status,403);role='manager';managerScope='team';assert.equal((await send('handoff-inspection?id=owned',auth)).status,403);managerScope='';
    delete process.env.CRM_HANDOFF_INSPECTION_ENABLED;assert.equal((await send('handoff-inspection?id=owned',auth)).status,404);delete process.env.CRM_MOBILE_HANDOFF_INSPECTION_ENABLED;activities.delete('handoff-audit');
    const escalationSettings=await(await send("task-escalations",auth)).json();assert.equal(escalationSettings.workerEnabled,false);assert.deepEqual(escalationSettings.people,[{id:"staff",name:"Synthetic counselor",hours:"0"}]);
    assert.equal((await configureEscalation({recipient:"staff",overdueHours:1,expectedHours:"0"})).status,400);
    assert.equal((await configureEscalation({recipient:"staff",overdueHours:"1",expectedHours:"0"})).status,200);
    assert.equal((await configureEscalation({recipient:"staff",overdueHours:"2",expectedHours:"0"})).status,409);
    const escalationNotice={...reminder,$id:"escalation",kind:"task-escalation",escalationHours:"1"};notifications.push(escalationNotice);process.env.ENABLE_TASK_ESCALATIONS="true";
    const escalationRows=await currentPage();const nativeEscalation=escalationRows.find(row=>row.id==="escalation");assert.ok(nativeEscalation);assert.equal(nativeEscalation.target,"task");assert.equal(nativeEscalation.escalation,true);assert.equal(nativeEscalation.targetId,"task");
    assert.equal((await mark("escalation")).status,204);assert.equal(tasks[0].status,"Open");
    assert.equal((await send("first-response-settings",auth)).status,404);process.env.CRM_FIRST_RESPONSE_ESCALATION_ENABLED="true";
    const firstPolicy=JSON.stringify({timezone:"Asia/Karachi",days:[0,1,2,3,4,5,6],startMinute:0,endMinute:1440,targetMinutes:1});
    const saveResponse=body=>send("first-response-settings",{method:"POST",headers:{...auth.headers,"Content-Type":"application/json"},body:JSON.stringify(body)});
    assert.equal((await saveResponse({recipient:"staff",policy:firstPolicy,expectedPolicy:""})).status,200);
    assert.equal((await(await send("first-response-settings",auth)).json()).people[0].policy.timezone,"Asia/Karachi");
    assert.equal((await saveResponse({recipient:"staff",policy:"",expectedPolicy:"stale"})).status,409);
    role="counselor";assert.equal((await send("first-response-settings",auth)).status,403);role="manager";

    leads[0].owner="";leads[0].$createdAt="2020-01-01T00:00:00.000Z";notifications.push({...reminder,$id:"first-response",kind:"first-response",sourceId:"owned",dueAt:leads[0].$createdAt,policyHash:createHash("sha256").update(firstResponsePolicy).digest("hex").slice(0,32)});
    const firstResponse=(await currentPage()).find(row=>row.id==="first-response");assert.equal(firstResponse.target,"lead");assert.equal(firstResponse.targetId,"owned");assert.equal(firstResponse.escalation,true);leads[0].owner="staff";assert.equal((await currentPage()).some(row=>row.id==="first-response"),false);notifications.pop();
    // Assigned review uses the same private inbox and current-access checks.
    const previousCreatedAt=leads[0].$createdAt;leads[0].$createdAt=new Date(Date.now()-7200000).toISOString();const assignedHash=createHash('sha256').update(firstResponsePolicy).digest('hex').slice(0,32),assignedId=createHash('sha256').update(`assigned-first-contact:owned:${leads[0].version}:staff:staff:${assignedHash}`).digest('hex').slice(0,32);
    notifications.push({...reminder,$id:assignedId,kind:'assigned-first-contact',sourceId:'owned',sourceVersion:leads[0].version,assignedOwner:'staff',dueAt:leads[0].$createdAt,policyHash:assignedHash});
    assert.equal((await currentPage()).some(row=>row.id===assignedId),false);process.env.CRM_ASSIGNED_FIRST_CONTACT_ESCALATION_ENABLED='true';process.env.CRM_FIRST_CONNECTED_PROJECTION_ENABLED='true';assert.equal((await(await send('first-response-settings',auth)).json()).assignedFirstContactConfigured,true);
    const assignedPage=await inbox('old-24');assert.match(assignedPage.headers.get('Cache-Control'),/no-store/);const assignedReview=(await assignedPage.json()).reminders.find(row=>row.id===assignedId);assert.equal(assignedReview.target,'lead');assert.equal(assignedReview.targetId,'owned');assert.equal(assignedReview.escalation,true);assert.equal((await mark(assignedId)).status,204);
    process.env.CRM_ASSIGNMENT_TIMESTAMP_ENABLED='true';process.env.CRM_ASSIGNED_FIRST_CONTACT_FROM_ASSIGNMENT_ENABLED='true';leads[0].assignedAt=new Date(Date.now()-10000).toISOString();assert.equal((await currentPage()).some(row=>row.id===assignedId),false);assert.equal((await(await send('first-response-settings',auth)).json()).assignmentTimingConfigured,true);leads[0].assignedAt=new Date(Date.now()-3600000).toISOString();assert.equal((await currentPage()).some(row=>row.id===assignedId),true);leads[0].assignedAt='invalid';assert.equal((await currentPage()).some(row=>row.id===assignedId),false);delete leads[0].assignedAt;delete process.env.CRM_ASSIGNMENT_TIMESTAMP_ENABLED;delete process.env.CRM_ASSIGNED_FIRST_CONTACT_FROM_ASSIGNMENT_ENABLED;
    leads[0].owner='other';assert.equal((await currentPage()).some(row=>row.id===assignedId),false);assert.equal((await mark(assignedId)).status,409);leads[0].owner='staff';notifications.pop();leads[0].$createdAt=previousCreatedAt;delete process.env.CRM_ASSIGNED_FIRST_CONTACT_ESCALATION_ENABLED;delete process.env.CRM_FIRST_CONNECTED_PROJECTION_ENABLED;
    delete process.env.CRM_FIRST_RESPONSE_ESCALATION_ENABLED;firstResponsePolicy="";
    managerScope="team";assert.equal((await send("task-escalations",auth)).status,403);managerScope="";
    delete process.env.ENABLE_TASK_ESCALATIONS;overdueHours="0";notifications.pop();role="counselor";
    leads[0].owner="staff";tasks[0].dueAt=taskDue;
    const now=Date.now();
    const start=new Date(now+1800000).toISOString(), deadline=new Date(now+14400000).toISOString();
    appointments.push({...appointments[0],$id:"soon",startsAt:start});
    cases.push({...cases[0],$id:"deadline",deadline});
    notifications.push({...reminder,$id:"booking-reminder",kind:"appointment",sourceId:"soon",dueAt:new Date(Date.parse(start)-3600000).toISOString()},
      {...reminder,$id:"case-reminder",kind:"case",sourceId:"deadline",dueAt:new Date(Date.parse(deadline)-86400000).toISOString()});
    assert.deepEqual((await currentPage()).map(({target,targetId})=>[target,targetId]),[["appointment","soon"],["case","deadline"]]);
    assert.deepEqual((await currentPage()).map(row=>row.eventAt),[start,deadline]);
    appointments.pop();cases.pop();
    assert.equal((await send('lost-reason-report',auth)).status,404);
    process.env.CRM_LEAD_QUALIFICATION_ENABLED='true';process.env.CRM_LOST_REASON_REPORT_ENABLED='true';process.env.CRM_MOBILE_LOST_REASON_REPORT_ENABLED='true';
    assert.equal((await send('lost-reason-report',auth)).status,403);role='manager';
    const lostReport=await send('lost-reason-report',auth);assert.equal(lostReport.status,200);assert.match(lostReport.headers.get('Cache-Control'),/no-store/);assert.equal((await lostReport.json()).lost,0);
    assert.equal((await(await send('workspace',auth)).json()).lostReasonReportAvailable,true);role='counselor';
    delete process.env.CRM_LEAD_QUALIFICATION_ENABLED;delete process.env.CRM_LOST_REASON_REPORT_ENABLED;delete process.env.CRM_MOBILE_LOST_REASON_REPORT_ENABLED;
    role = 'manager';
    changeAccessOnRead = 2;
    const changed = await send("workspace?offlineNotes=1", auth);
    assert.equal(changed.status, 403);
    assert.equal((await changed.json()).leads, undefined);
    assert.equal(role, "counselor");
    const snapshot = await send("workspace", auth);
    assert.equal(snapshot.status, 200);
    const data = await snapshot.json();
    assert.deepEqual(data.viewer,{staffId:'staff',role:'counselor'});
    assert.equal(data.offlineNotes,undefined);
    const savedForms=(await(await send("workspace?offlineNotes=1",auth)).json()).offlineNotes;
    assert.equal(savedForms.staffId,"staff");
    assert.ok(Number.isFinite(savedForms.expiresAt)&&savedForms.expiresAt>Date.now());
    assert.deepEqual(savedForms.forms.map(form=>form.leadId),["owned"]);
    assert.deepEqual(Object.keys(savedForms).sort(),["expiresAt","forms","staffId"]);
    for(const form of savedForms.forms){assert.deepEqual(Object.keys(form).sort(),["leadId","submissionId"]);assert.match(form.submissionId,/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/);}

    assert.deepEqual(data.leads.map(lead => lead.id), ["owned"]);
    assert.equal(data.leads[0].email, undefined);
    assert.deepEqual(data.tasks.map(task => task.id), ["task"]);
    assert.equal(data.agenda,undefined);
    assert.equal((await send("follow-ups?due=next-day",auth)).status,404);process.env.CRM_TASK_DUE_FILTER_ENABLED="true";
    const cut=new Date().toISOString(),dueSoon=new Date(Date.now()+3600000).toISOString(),beforeCount=tasks.length;
    for(let n=0;n<30;n++)tasks.push({...tasks[0],$id:`due-test-overdue-${n}`,dueAt:'2020-01-01T00:00:00.000Z'});
    tasks.push({...tasks[0],$id:'due-test-upcoming',dueAt:dueSoon});
    const dueResponse=await send(`follow-ups?due=next-day&asOf=${encodeURIComponent(cut)}`,auth);assert.equal(dueResponse.status,200);const dueView=await dueResponse.json();assert.equal(dueView.due,'next-day');assert.equal(dueView.asOf,cut);assert.ok(dueView.tasks.some(row=>row.id==='due-test-upcoming'));assert.ok(!dueView.tasks.some(row=>row.id.startsWith('due-test-overdue-')));
    assert.equal((await send("follow-ups?due=next-day&page=2",auth)).status,400);assert.equal((await send("follow-ups?due=invalid",auth)).status,400);tasks.splice(beforeCount);delete process.env.CRM_TASK_DUE_FILTER_ENABLED;
    assert.equal((await send("follow-ups?type=Call",auth)).status,404);process.env.CRM_TASK_DETAILS_ENABLED="true";process.env.CRM_TASK_CLASSIFICATION_FILTER_ENABLED="true";
    const taskFilterCount=tasks.length;tasks.push({...tasks[0],$id:'classified-call',taskType:'Call',taskPriority:'High'});
    const defaultTasks=await(await send("follow-ups?type=General&priority=Normal",auth)).json();assert.equal(defaultTasks.type,'General');assert.equal(defaultTasks.priority,'Normal');assert.ok(defaultTasks.tasks.some(row=>row.id==='task'));assert.ok(!defaultTasks.tasks.some(row=>row.id==='classified-call'));
    const callTasks=await(await send("follow-ups?type=Call&priority=High",auth)).json();assert.deepEqual(callTasks.tasks.map(row=>row.id),['classified-call']);assert.equal((await send("follow-ups?type=invalid",auth)).status,400);
    tasks.splice(taskFilterCount);delete process.env.CRM_TASK_DETAILS_ENABLED;delete process.env.CRM_TASK_CLASSIFICATION_FILTER_ENABLED;
    assert.equal((await send("follow-up-owners",auth)).status,404);assert.equal((await send("follow-ups?owner=other",auth)).status,404);process.env.CRM_TASK_OWNER_FILTER_ENABLED="true";
    assert.equal((await send("follow-up-owners",auth)).status,403);assert.equal((await send("follow-ups?owner=other",auth)).status,403);role="admin";
    const ownerDirectoryResponse=await send("follow-up-owners",auth);assert.equal(ownerDirectoryResponse.status,200);assert.match(ownerDirectoryResponse.headers.get("Cache-Control"),/no-store/);const ownerDirectory=await ownerDirectoryResponse.json();assert.ok(ownerDirectory.people.some(person=>person.id==="other"&&!person.active));assert.ok(ownerDirectory.people.every(person=>Object.keys(person).sort().join(',')==='active,id,name'));assert.equal((await send("follow-up-owners?after=bad%2Fid",auth)).status,400);
    const ownerTaskCount=tasks.length;tasks.push({...tasks[0],$id:"other-follow-up",owner:"other",leadId:"foreign"});tasks.push({...tasks[0],$id:"unassigned-follow-up",owner:""});tasks.push({...tasks[0],$id:"unassigned-null",owner:null});
    const ownerView=await(await send("follow-ups?owner=other",auth)).json();assert.equal(ownerView.owner,"other");assert.deepEqual(ownerView.tasks.map(row=>row.id),["other-follow-up"]);const unassignedView=await(await send("follow-ups?owner=-",auth)).json();assert.deepEqual(unassignedView.tasks.map(row=>row.id).sort(),["unassigned-follow-up","unassigned-null"]);assert.equal((await send("follow-ups?owner=bad%2Fid",auth)).status,400);
    tasks.splice(ownerTaskCount);role="counselor";delete process.env.CRM_TASK_OWNER_FILTER_ENABLED;


    const originalCount=appointments.length;
    for(let n=15;n>0;n--){
      const date="2098-02-"+String(n).padStart(2,"0");
      appointments.push({...appointments[0],$id:"upcoming-"+n,startsAt:date+"T09:00:00.000Z",endsAt:date+"T10:00:00.000Z"});
    }
    Object.assign(appointments.at(-1),{owner:"other"});
    Object.assign(appointments.at(-2),{leadId:"foreign"});
    Object.assign(appointments.at(-3),{status:"Cancelled"});
    cases[0].deadline="2098-01-01T10:00:00Z";
    deadlineFailure=400;
    assert.equal((await send("workspace?deadlines=1",auth)).status,200);
    deadlineFailure=403;
    assert.equal((await send("workspace?deadlines=1",auth)).status,403);
    deadlineFailure=0;
    const savedCases=async()=>(await (await send("workspace?applications=1",auth)).json()).applications;
    assert.deepEqual((await savedCases()).items.map(row=>row.id),["case"]);
    assert.equal((await savedCases()).items[0].notes,undefined);
    assert.equal((await savedCases()).items[0].owner,undefined);
    leads[0].owner="other";assert.deepEqual((await savedCases()).items,[]);leads[0].owner="staff";
    const deadlines=async()=>(await(await send("workspace?deadlines=1",auth)).json()).deadlines;
    assert.deepEqual((await deadlines()).items.map(row=>row.id),["case"]);
    assert.equal((await deadlines()).items[0].notes,undefined);
    deadlineStageFailure=400;
    const fallback=await deadlines();
    assert.equal(fallback.limited,true);
    assert.deepEqual(fallback.items.map(row=>row.id),["case"]);
    deadlineStageFailure=403;
    assert.equal((await send("workspace?deadlines=1",auth)).status,403);
    deadlineStageFailure=0;
    const caseDetail=await (await send("application?id=case",auth)).json();
    assert.equal(caseDetail.applicant,leads[0].name);
    assert.equal(caseDetail.notes,undefined);assert.equal(caseDetail.email,undefined);
    cases[0].stage="Withdrawn";assert.deepEqual((await deadlines()).items,[]);
    cases[0].stage="Shortlisted";
    leads[0].owner="other";assert.deepEqual((await deadlines()).items,[]);
    leads[0].owner="staff";cases[0].deadline="";
    const agenda=async()=>(await(await send("workspace?agenda=1",auth)).json()).agenda;
    const personal=await agenda();
    assert.equal(personal.limited,false);
    assert.deepEqual(personal.meetings.map(m=>m.id),Array.from({length:12},(_,i)=>"upcoming-"+(i+4)));
    assert.deepEqual(Object.keys(personal.meetings[0]).sort(),["endsAt","id","startsAt","title"]);
    const requestedLocation=async()=>(await(await send("workspace?agenda=1&agendaLocation=1",auth)).json()).agenda;
    assert.equal((await requestedLocation()).meetings[0].location,undefined);
    process.env.CRM_MOBILE_OFFLINE_AGENDA_LOCATION_ENABLED="true";
    assert.equal((await agenda()).meetings[0].location,undefined);
    const locationAgenda=await requestedLocation();
    assert.equal(locationAgenda.meetings[0].location,"Synthetic office");
    assert.equal(locationAgenda.meetings[0].notes,undefined);
    assert.equal(locationAgenda.meetings[0].leadId,undefined);
    const ongoingBooking={...appointments[0],$id:"in-progress",startsAt:new Date(Date.now()-60000).toISOString(),endsAt:new Date(Date.now()+600000).toISOString()};
    appointments.push(ongoingBooking);
    assert.equal((await agenda()).meetings[0].id,ongoingBooking.$id);
    const dated=async query=>send("appointments?"+query,auth);
    const live=await (await dated("window=upcoming&scope=mine")).json();
    assert.equal(live.appointments[0].id,ongoingBooking.$id);
    assert.equal(live.scope,"mine");assert.equal(live.window,"upcoming");
    assert.equal(live.canViewAll,false);
    assert.equal(live.appointments.some(row=>["upcoming-1","upcoming-2","upcoming-3"].includes(row.id)),false);
    assert.equal(live.appointments.some(row=>Object.hasOwn(row,"notes")||Object.hasOwn(row,"owner")),false);
    assert.equal((await dated("window=upcoming&scope=all")).status,403);
    assert.equal((await dated("window=upcoming&scope=team")).status,403);
    assert.equal((await dated("window=upcoming&leadId=owned")).status,400);
    assert.equal((await dated("window=upcoming&window=past")).status,400);
    assert.equal((await dated("window=unknown")).status,400);
    assert.equal((await dated("window=past&page=2")).status,409);
    assert.equal((await dated("window=past&asOf=invalid")).status,400);
    const done=await (await dated("window=past&asOf="+encodeURIComponent(live.asOf))).json();
    assert.equal(done.asOf,live.asOf);
    assert.deepEqual(done.appointments.map(x=>x.id),["appointment"]);
    const expiredSchedule=await (await dated("window=upcoming&asOf=2000-01-01T00:00:00.000Z")).json();
    assert.equal(expiredSchedule.expired,true);assert.equal(expiredSchedule.appointments.length,0);
    agendaFailure=400;
    const unsorted=await (await dated("window=upcoming")).json();
    assert.equal(unsorted.unavailable,true);
    assert.ok((await (await dated("window=all")).json()).appointments.length);
    agendaFailure=0;
    appointments.pop();
    const firstVisible=appointments.find(item=>item.$id===locationAgenda.meetings[0].id);
    firstVisible.location="x".repeat(1001);
    assert.equal((await requestedLocation()).meetings[0].location,undefined);
    firstVisible.location="Synthetic office";
    delete process.env.CRM_MOBILE_OFFLINE_AGENDA_LOCATION_ENABLED;
    appointments.at(-3).status="Booked";
    assert.equal((await agenda()).limited,true);
    role="owner";
    assert.ok(!(await agenda()).meetings.some(m=>["upcoming-1","upcoming-2"].includes(m.id)));
    role="counselor";
    agendaFailure=400;
    const legacy=await send("workspace?agenda=1",auth);
    assert.equal(legacy.status,200);assert.equal((await legacy.json()).agenda,undefined);
    agendaFailure=403;assert.equal((await send("workspace?agenda=1",auth)).status,403);
    agendaFailure=0;
    appointments.splice(originalCount);
    const searchLeads = (q, page = 1, headers = auth.headers) => send("leads", {
      method: "POST", headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ q, page }),
    });
    assert.equal((await searchLeads("Synthetic", 1, {})).status, 401);
    assert.equal((await searchLeads("ab")).status, 400);
    const {espoLeadId}=await import('../scripts/espo-lead-plan.mjs');
    const sourceKey=espoLeadId('fixture','history');
    const priorSize=leads.length;
    leads.push({...leads[0],$id:sourceKey,owner:'staff',stage:'Interested',version:2,name:'Imported test',nextFollowUp:'',
      details:JSON.stringify({espo:{kind:'espo-lead-v1',system:'fixture',id:'history',fingerprint:'a'.repeat(64),
        raw:{header:['id','cFollowUp1','cFollowup3'],row:['history','Protected original','Third detail']}},
        espoUpdates:[{from:'a'.repeat(64),fingerprint:'b'.repeat(64),mapped:{},changes:[[1,'Protected latest']]}]})});
    try {
      for(const resp of [await send('workspace',auth),await searchLeads('Imported test')]){
        assert.equal(resp.status,200);
        const rows=(await resp.json()).leads;
        const projected=rows.find(row=>row.id===sourceKey);
        assert.deepEqual(projected?.responses,{current:2,earlier:1,undated:true});
        assert.doesNotMatch(JSON.stringify(rows),/Protected original|Protected latest|Third detail|espoUpdates|fingerprint|details|profile|cFollowUp/);
      }
      leads.at(-1).owner='other';
      assert.equal((await (await searchLeads('Imported test')).json()).leads.length,0);
    } finally {leads.splice(priorSize);}
    for (let index = 0; index < 26; index++) {
      leads.push({ $id: `search-${index}`, owner: "staff", name: "Synthetic search", emailKey: "synthetic@example.invalid", phoneKey: "441234567890" });
    }
    leads.push({ $id: "foreign-match", owner: "someone-else", name: "Synthetic search" });
    const firstPage = await (await searchLeads("Synthetic search")).json();
    assert.equal(firstPage.totalLeads, 26);
    assert.equal(firstPage.leads.length, 25);
    assert.equal(firstPage.hasMore, true);
    const secondPage = await (await searchLeads("Synthetic search", 2)).json();
    assert.deepEqual(secondPage.leads.map(lead => lead.id), ["search-25"]);
    assert.equal(secondPage.hasMore, false);
    for (const search of ["SYNTHETIC@example.invalid", "+44 1234 567890"]) {
      const result = await (await searchLeads(search)).json();
      assert.equal(result.totalLeads, 26);
      assert.equal(result.leads[0].emailKey, undefined);
      assert.equal(result.leads[0].phoneKey, undefined);
    }
    const tampered = (token[0] === "a" ? "b" : "a") + token.slice(1);
    assert.equal((await send("workspace", { headers: { Authorization: `Bearer ${tampered}` } })).status, 401);
    const { action: webAction, loader: webLead } = await vite.ssrLoadModule("/app/admin/lead.tsx");
    const { signIn: webSignIn } = await vite.ssrLoadModule("/app/admin/auth.server.ts");
    const browserHeaders = { Origin: "https://crm.example.invalid" };
    const browserLogin = await webSignIn(new Request("https://crm.example.invalid/admin/login", { headers: browserHeaders }), "fixture@example.invalid", "synthetic");
    const cookie = browserLogin.headers.get("Set-Cookie").split(";")[0];
    {const route=await vite.ssrLoadModule('/app/admin/follow-up-owners.ts'),request=new Request('https://crm.example.invalid/admin/follow-up-owners',{headers:{Cookie:cookie}});await assert.rejects(()=>route.loader({request}),error=>error instanceof Response&&error.status===404);process.env.CRM_TASK_OWNER_FILTER_ENABLED='true';await assert.rejects(()=>route.loader({request}),error=>error instanceof Response&&error.status===403);role='admin';const directory=await route.loader({request});assert.match(directory.init.headers['Cache-Control'],/no-store/);assert.ok(directory.data.people.some(person=>person.id==='other'&&!person.active));role='counselor';delete process.env.CRM_TASK_OWNER_FILTER_ENABLED;}

    {const oldExpiry=reviewRecord.expiresAt;reviewRecord.expiresAt=new Date(Date.now()+86400000).toISOString();process.env.CRM_DOCUMENT_EXPIRY_REVIEW_ENABLED='true';process.env.CRM_DOCUMENT_VERSIONING_ENABLED='true';const expiryRoute=await vite.ssrLoadModule('/app/admin/document-expiry-review.tsx');const page=await expiryRoute.loader({request:new Request('https://crm.example.invalid/admin/document-expiry',{headers:{Cookie:cookie}})});assert.equal(page.data.items[0].id,'passport');assert.match(page.init.headers['Cache-Control'],/no-store/);reviewRecord.expiresAt=oldExpiry;delete process.env.CRM_DOCUMENT_EXPIRY_REVIEW_ENABLED;delete process.env.CRM_DOCUMENT_VERSIONING_ENABLED;}
    process.env.CRM_REMINDER_SUMMARY_ENABLED='true';const overviewRoute=await vite.ssrLoadModule('/app/admin/overview.tsx');const overviewData=await overviewRoute.loader({request:new Request('https://crm.example.invalid/admin',{headers:{Cookie:cookie}})});assert.equal(typeof overviewData.reminders.unread,'number');assert.equal(typeof overviewData.reminders.partial,'boolean');delete process.env.CRM_REMINDER_SUMMARY_ENABLED;
    {
     const oldRole=role,oldPolicy=firstResponsePolicy,oldLead={...leads[0]},oldNotices=notifications.splice(0);role='manager';firstResponsePolicy=JSON.stringify({timezone:'Asia/Karachi',days:[0,1,2,3,4,5,6],startMinute:0,endMinute:1440,targetMinutes:1});Object.assign(leads[0],{owner:'staff',stage:'New',version:1,$createdAt:new Date(Date.now()-7200000).toISOString()});process.env.CRM_ASSIGNED_FIRST_CONTACT_ESCALATION_ENABLED='true';process.env.CRM_FIRST_CONNECTED_PROJECTION_ENABLED='true';
     const policyHash=createHash('sha256').update(firstResponsePolicy).digest('hex').slice(0,32),id=createHash('sha256').update(`assigned-first-contact:owned:1:staff:staff:${policyHash}`).digest('hex').slice(0,32);notifications.push({$id:id,recipient:'staff',entityId:'owned',kind:'assigned-first-contact',sourceId:'owned',sourceVersion:1,assignedOwner:'staff',dueAt:leads[0].$createdAt,policyHash,read:false});
     const route=await vite.ssrLoadModule('/app/admin/notifications.tsx'),url='https://crm.example.invalid/admin/notifications';const data=await route.loader({request:new Request(url,{headers:{Cookie:cookie}})});assert.ok(data.notices.some(item=>item.$id===id));const form=new FormData();form.set('id',id);const result=await route.action({request:new Request(url,{method:'POST',headers:{Cookie:cookie,Origin:'https://crm.example.invalid'},body:form})});assert.equal(result.error,'');assert.equal(notifications[0].read,true);
     notifications.splice(0,notifications.length,...oldNotices);Object.assign(leads[0],oldLead);role=oldRole;firstResponsePolicy=oldPolicy;delete process.env.CRM_ASSIGNED_FIRST_CONTACT_ESCALATION_ENABLED;delete process.env.CRM_FIRST_CONNECTED_PROJECTION_ENABLED;
    }
    assert.equal((await send('staff-timezone',auth)).status,404);process.env.CRM_STAFF_TIMEZONE_ENABLED='true';process.env.CRM_MOBILE_STAFF_TIMEZONE_ENABLED='true';
    const zoneGet=await send('staff-timezone',auth);assert.equal(zoneGet.status,200);assert.match(zoneGet.headers.get('Cache-Control'),/no-store/);assert.equal((await zoneGet.json()).timezone,'Asia/Karachi');
    const zoneSave=body=>send('staff-timezone',{...auth,method:'PATCH',headers:{...auth.headers,'Content-Type':'application/json'},body:JSON.stringify(body)});assert.equal((await zoneSave({timezone:'Not/Valid',expected:''})).status,400);assert.equal((await zoneSave({timezone:'Europe/London',expected:'',staffId:'other'})).status,400);assert.equal((await zoneSave({timezone:'Europe/London',expected:''})).status,200);assert.equal((await zoneSave({timezone:'Europe/Rome',expected:''})).status,409);
    const zoneWeb=await vite.ssrLoadModule('/app/admin/staff-timezone.tsx'),zoneForm=new FormData();zoneForm.set('timezone','Europe/Rome');zoneForm.set('expected','Europe/London');const zoneWebResult=await zoneWeb.action({request:new Request('https://crm.example.invalid/admin/timezone',{method:'POST',headers:{Cookie:cookie,Origin:'https://crm.example.invalid'},body:zoneForm})});assert.equal(zoneWebResult.saved,'Europe/Rome');assert.equal((await(await send('staff-timezone',auth)).json()).timezone,'Europe/Rome');
    const zoneWorkspace=await send('workspace',auth);assert.match(zoneWorkspace.headers.get('Cache-Control'),/no-store/);assert.deepEqual((await zoneWorkspace.json()).timezoneProfile,{staffId:'staff',timezone:'Europe/Rome'});
    delete process.env.CRM_STAFF_TIMEZONE_ENABLED;delete process.env.CRM_MOBILE_STAFF_TIMEZONE_ENABLED;displayTimezone='';
    assert.equal((await(await send('workspace',auth)).json()).timezoneProfile,undefined);

    assert.equal((await send('counselor-availability',auth)).status,404);
    process.env.CRM_COUNSELOR_AVAILABILITY_ENABLED='true';process.env.CRM_MOBILE_COUNSELOR_AVAILABILITY_ENABLED='true';
    const availabilityGet=await send('counselor-availability',auth);assert.equal(availabilityGet.status,200);assert.match(availabilityGet.headers.get('Cache-Control'),/no-store/);assert.equal((await availabilityGet.json()).schedule,null);process.env.CRM_ROUTING_AVAILABILITY_ENABLED='true';assert.equal((await(await send('counselor-availability',auth)).json()).routingEnforced,true);delete process.env.CRM_ROUTING_AVAILABILITY_ENABLED;
    const availabilitySave=body=>send('counselor-availability',{...auth,method:'PATCH',headers:{...auth.headers,'Content-Type':'application/json'},body:JSON.stringify(body)});
    const schedule={timezone:'Europe/London',windows:[{day:1,start:540,end:1020}]};assert.equal((await availabilitySave({expected:'',schedule,staffId:'other'})).status,400);assert.equal((await availabilitySave({expected:'',schedule})).status,200);assert.equal((await availabilitySave({expected:'',schedule})).status,409);
    const preview=await send('lead-counselor-availability?id=owned',auth);assert.equal(preview.status,200);assert.equal((await preview.json()).schedule.timezone,'Europe/London');assert.equal((await send('lead-counselor-availability?id=foreign',auth)).status,403);
    const availabilityWeb=await vite.ssrLoadModule('/app/admin/counselor-availability.tsx'),availabilityForm=new FormData();availabilityForm.set('expected',availabilitySchedule);availabilityForm.set('timezone','UTC');availabilityForm.set('day2','on');availabilityForm.set('start2','10:00');availabilityForm.set('end2','16:00');const availabilityResult=await availabilityWeb.action({request:new Request('https://crm.example.invalid/admin/availability',{method:'POST',headers:{Cookie:cookie,Origin:'https://crm.example.invalid'},body:availabilityForm})});assert.equal(availabilityResult.saved,true);assert.equal((await(await send('counselor-availability',auth)).json()).schedule.timezone,'UTC');
    process.env.CRM_COUNSELOR_AVAILABILITY_OVERNIGHT_ENABLED='true';availabilityForm.set('expected',availabilitySchedule);availabilityForm.set('start2','22:00');availabilityForm.set('end2','00:00');availabilityForm.set('overnightSupported','true');assert.equal((await availabilityWeb.action({request:new Request('https://crm.example.invalid/admin/availability',{method:'POST',headers:{Cookie:cookie,Origin:'https://crm.example.invalid'},body:availabilityForm})})).saved,true);
    const overnight={timezone:'UTC',windows:[{day:2,start:1320,end:0}]};assert.equal((await availabilitySave({expected:availabilitySchedule,schedule:overnight})).status,409);assert.equal((await availabilitySave({expected:availabilitySchedule,schedule:overnight,overnightSupported:true})).status,200);delete process.env.CRM_COUNSELOR_AVAILABILITY_OVERNIGHT_ENABLED;
    assert.equal((await send('counselor-leave',auth)).status,404);process.env.CRM_COUNSELOR_AVAILABILITY_LEAVE_ENABLED='true';
    const leaveSave=body=>send('counselor-leave',{...auth,method:'PATCH',headers:{...auth.headers,'Content-Type':'application/json'},body:JSON.stringify(body)});const leave=[{start:'2036-01-01',end:'2036-01-02'}];assert.equal((await leaveSave({expected:'',ranges:leave,reason:'private'})).status,400);assert.equal((await leaveSave({expected:'',ranges:leave})).status,200);assert.equal((await leaveSave({expected:'',ranges:[]})).status,409);assert.deepEqual((await(await send('lead-counselor-availability?id=owned',auth)).json()).leave,leave);assert.equal((await send('lead-counselor-availability?id=foreign',auth)).status,403);
    const leaveWeb=await vite.ssrLoadModule('/app/admin/counselor-leave.tsx'),leaveForm=new FormData();leaveForm.set('expected',availabilityLeave);leaveForm.set('ranges','[]');assert.equal((await leaveWeb.action({request:new Request('https://crm.example.invalid/admin/availability/leave',{method:'POST',headers:{Cookie:cookie,Origin:'https://crm.example.invalid'},body:leaveForm})})).saved,true);availabilityLeave='';delete process.env.CRM_COUNSELOR_AVAILABILITY_LEAVE_ENABLED;
    for(const [id,row] of activities)if(row.entityType==='staff')activities.delete(id);events.splice(0,events.length,...events.filter(row=>row.entityType!=='staff'));availabilitySchedule='';delete process.env.CRM_COUNSELOR_AVAILABILITY_ENABLED;delete process.env.CRM_MOBILE_COUNSELOR_AVAILABILITY_ENABLED;

    assert.equal((await send('overdue-digest-preview?page=1',auth)).status,404);
    process.env.CRM_OVERDUE_DIGEST_ENABLED='true';process.env.CRM_MOBILE_OVERDUE_DIGEST_ENABLED='true';process.env.CRM_STAFF_TIMEZONE_ENABLED='true';process.env.CRM_MOBILE_STAFF_TIMEZONE_ENABLED='true';displayTimezone='Europe/London';
    assert.equal((await(await send('overdue-digest-preference',auth)).json()).enabled,false);
    const digestSetting=value=>send('overdue-digest-preference',{...auth,method:'PATCH',headers:{...auth.headers,'Content-Type':'application/json'},body:JSON.stringify({value})});assert.equal((await digestSetting('invalid')).status,400);assert.equal((await digestSetting('enabled')).status,200);assert.equal((await(await send('overdue-digest-preference',auth)).json()).enabled,true);
    const digestSettingsWeb=await vite.ssrLoadModule('/app/admin/settings.tsx'),digestSettingsForm=new FormData();digestSettingsForm.set('intent','digest-email');digestSettingsForm.set('digestEmail','disabled');const digestSettingsResult=await digestSettingsWeb.action({request:new Request('https://crm.example.invalid/admin/settings',{method:'POST',headers:{Cookie:cookie,Origin:'https://crm.example.invalid'},body:digestSettingsForm})});assert.equal(digestSettingsResult.status,303);assert.equal((await(await send('overdue-digest-preference',auth)).json()).enabled,false);

    const digestTask={$id:'digest-task',leadId:'owned',owner:'staff',status:'Open',title:'Synthetic overdue',dueAt:'2020-01-01T00:00:00.000Z',version:1};tasks.push(digestTask);
    const digestResponse=await send('overdue-digest-preview?page=1',auth);assert.equal(digestResponse.status,200);assert.match(digestResponse.headers.get('Cache-Control'),/no-store/);const digestBody=await digestResponse.json();assert.ok(digestBody.items.some(item=>item.id===digestTask.$id));assert.equal(digestBody.timezone,'Europe/London');
    const digestWeb=await vite.ssrLoadModule('/app/admin/overdue-digest.tsx'),digestWebPage=await digestWeb.loader({request:new Request('https://crm.example.invalid/admin/notifications/overdue-digest',{headers:{Cookie:cookie}})});assert.ok(digestWebPage.data.items.some(item=>item.id===digestTask.$id));assert.equal(digestWebPage.data.timezone,'Europe/London');assert.match(digestWebPage.init.headers['Cache-Control'],/no-store/);
    tasks.splice(tasks.indexOf(digestTask),1);delete process.env.CRM_OVERDUE_DIGEST_ENABLED;delete process.env.CRM_MOBILE_OVERDUE_DIGEST_ENABLED;delete process.env.CRM_STAFF_TIMEZONE_ENABLED;delete process.env.CRM_MOBILE_STAFF_TIMEZONE_ENABLED;displayTimezone='';

    process.env.CRM_MESSAGE_TEMPLATES_ENABLED="true";process.env.CRM_COMMUNICATION_PREFERENCES_ENABLED="true";const templateWeb=await vite.ssrLoadModule('/app/admin/lead-message-templates.tsx'),templateWebUrl='https://crm.example.invalid/admin/leads/owned/message-templates';const templateWebLoaded=await templateWeb.loader({request:new Request(templateWebUrl,{headers:{Cookie:cookie}}),params:{id:'owned'}});assert.equal(templateWebLoaded.data.templates.length,1);assert.match(templateWebLoaded.init.headers['Cache-Control'],/no-store/);const webTemplateForm=new FormData();for(const [key,value] of Object.entries({templateId:'synthetic-template',templateVersion:'1',leadVersion:'1',preferencesVersion:'0'}))webTemplateForm.set(key,value);const webPrepare=await templateWeb.action({request:new Request(templateWebUrl,{method:'POST',headers:{Cookie:cookie,Origin:'https://crm.example.invalid'},body:webTemplateForm}),params:{id:'owned'}});assert.equal(webPrepare.data.url,'mailto:fixture%40example.invalid?body=Synthetic%20%26%20message');assert.match(webPrepare.init.headers['Cache-Control'],/no-store/);const invalidOriginForm=new FormData();await assert.rejects(()=>templateWeb.action({request:new Request(templateWebUrl,{method:'POST',headers:{Cookie:cookie,Origin:'https://foreign.example.invalid'},body:invalidOriginForm}),params:{id:'owned'}}),error=>error.status===403);delete process.env.CRM_MESSAGE_TEMPLATES_ENABLED;delete process.env.CRM_COMMUNICATION_PREFERENCES_ENABLED;
    process.env.CRM_PARTNER_DIRECTORY_ENABLED='true';const partnerWeb=await vite.ssrLoadModule('/app/admin/partners.tsx'),directoryWeb=await partnerWeb.loader({request:new Request('https://crm.example.invalid/admin/partners?leadId=owned',{headers:{Cookie:cookie}})});assert.equal(directoryWeb.data.items[0].name,'Synthetic University');const applicationWeb=await vite.ssrLoadModule('/app/admin/work.tsx'),prefilled=await applicationWeb.loader({request:new Request('https://crm.example.invalid/admin/applications?new=1&leadId=owned&partner=partner-one',{headers:{Cookie:cookie}}),params:{}});assert.equal(prefilled.selectedPartner.name,'Synthetic University');assert.equal(prefilled.selectedPartner.country,'Germany');await assert.rejects(()=>partnerWeb.loader({request:new Request('https://crm.example.invalid/admin/partners?leadId=foreign',{headers:{Cookie:cookie}})}),error=>error.status===403);role='manager';const management=await partnerWeb.loader({request:new Request('https://crm.example.invalid/admin/partners?manage=1',{headers:{Cookie:cookie}})});const partnerForm=new FormData();for(const [key,value] of Object.entries({id:management.data.newId,version:'0',name:'Another synthetic partner',country:'Italy',kind:'partner',requirements:'Synthetic entry',active:'true',reason:'Synthetic'}))partnerForm.set(key,value);const partnerSave=await partnerWeb.action({request:new Request('https://crm.example.invalid/admin/partners',{method:'POST',headers:{Cookie:cookie,Origin:'https://crm.example.invalid'},body:partnerForm})});assert.equal(partnerSave.success,true);assert.equal(partnerRecords.get(management.data.newId).version,1);partnerForm.set('version','1');partnerForm.set('name','Updated synthetic partner');assert.equal((await partnerWeb.action({request:new Request('https://crm.example.invalid/admin/partners',{method:'POST',headers:{Cookie:cookie,Origin:'https://crm.example.invalid'},body:partnerForm})})).success,true);assert.equal(partnerRecords.get(management.data.newId).version,2);const stalePartner=await partnerWeb.action({request:new Request('https://crm.example.invalid/admin/partners',{method:'POST',headers:{Cookie:cookie,Origin:'https://crm.example.invalid'},body:partnerForm})});assert.equal(stalePartner.init.status,409);partnerRecords.delete(management.data.newId);for(const [id,row] of activities)if(row.entityType==='partner')activities.delete(id);events.splice(0,events.length,...events.filter(row=>row.entityType!=='partner'));role='counselor';delete process.env.CRM_PARTNER_DIRECTORY_ENABLED;
    process.env.CRM_CASE_CHECKLISTS_ENABLED='true';const checklistWeb=await vite.ssrLoadModule('/app/admin/application-checklist.tsx'),checklistWebUrl='https://crm.example.invalid/admin/applications/case/checklist';const webChecklist=await checklistWeb.loader({request:new Request(checklistWebUrl,{headers:{Cookie:cookie}}),params:{id:'case'}});assert.equal(webChecklist.data.templates[0].name,'Synthetic Germany');process.env.CRM_CASE_FOLLOWUPS_ENABLED='true';process.env.CRM_DOCUMENT_FOLLOWUPS_ENABLED='true';const followUpWebForm=new FormData();for(const [key,value] of Object.entries({intent:'document-follow-up',caseVersion:'1',version:'0',category:'Transcript',dueAt:'2030-01-01T10:00:00Z',submissionId:webChecklist.data.submissionId}))followUpWebForm.set(key,value);const followUpWeb=await checklistWeb.action({request:new Request(checklistWebUrl,{method:'POST',headers:{Cookie:cookie,Origin:'https://crm.example.invalid'},body:followUpWebForm}),params:{id:'case'}});assert.equal(followUpWeb.success,true);const webDocumentTask=tasks.find(row=>row.title==='Document follow-up: Transcript');assert.ok(webDocumentTask);tasks.splice(tasks.indexOf(webDocumentTask),1);activities.delete(webDocumentTask.$id);events.splice(0,events.length,...events.filter(row=>row.event!=='Follow-up creation requested'));delete process.env.CRM_CASE_FOLLOWUPS_ENABLED;delete process.env.CRM_DOCUMENT_FOLLOWUPS_ENABLED;const checklistForm=new FormData();for(const [key,value] of Object.entries({caseVersion:'1',version:'0',template:'checklist-template:1',reason:'Synthetic'}))checklistForm.set(key,value);const webChecklistSave=await checklistWeb.action({request:new Request(checklistWebUrl,{method:'POST',headers:{Cookie:cookie,Origin:'https://crm.example.invalid'},body:checklistForm}),params:{id:'case'}});assert.equal(webChecklistSave.success,true);checklistSnapshots.clear();for(const [id,row] of activities)if(row.event==='Application checklist changed')activities.delete(id);events.splice(0,events.length,...events.filter(row=>row.event!=='Application checklist change requested'));role='manager';const managerChecklist=await vite.ssrLoadModule('/app/admin/checklist-templates.tsx'),managerChecklistUrl='https://crm.example.invalid/admin/settings/checklist-templates',manageView=await managerChecklist.loader({request:new Request(managerChecklistUrl,{headers:{Cookie:cookie}})});const manageForm=new FormData();for(const [key,value] of Object.entries({id:manageView.data.newId,name:'Synthetic Italy',kind:'Education',country:'Italy',active:'true',version:'0',reason:'Synthetic'}))manageForm.set(key,value);manageForm.append('categories','Passport');const manageSave=await managerChecklist.action({request:new Request(managerChecklistUrl,{method:'POST',headers:{Cookie:cookie,Origin:'https://crm.example.invalid'},body:manageForm})});assert.equal(manageSave.success,true);assert.equal(checklistTemplates.get(manageView.data.newId).version,1);manageForm.set('version','1');manageForm.set('name','Updated synthetic');assert.equal((await managerChecklist.action({request:new Request(managerChecklistUrl,{method:'POST',headers:{Cookie:cookie,Origin:'https://crm.example.invalid'},body:manageForm})})).success,true);const staleManage=await managerChecklist.action({request:new Request(managerChecklistUrl,{method:'POST',headers:{Cookie:cookie,Origin:'https://crm.example.invalid'},body:manageForm})});assert.equal(staleManage.init.status,409);checklistTemplates.delete(manageView.data.newId);for(const [id,row] of activities)if(row.entityType==='checklist-template')activities.delete(id);events.splice(0,events.length,...events.filter(row=>row.entityType!=='checklist-template'));role='counselor';delete process.env.CRM_CASE_CHECKLISTS_ENABLED;
    process.env.CRM_INACTIVITY_REVIEW_ENABLED='true';role='manager';const inactivityWeb=await vite.ssrLoadModule('/app/admin/inactivity-settings.tsx'),inactivityUrl='https://crm.example.invalid/admin/settings/inactivity';const inactivityWebData=await inactivityWeb.loader({request:new Request(inactivityUrl,{headers:{Cookie:cookie}})});assert.equal(inactivityWebData.data.policy.version,0);const inactivityForm=new FormData();for(const [key,value] of Object.entries({enabled:'true',days:'45',trackingSince:'2020-01-01',version:'0',reason:'Synthetic'}))inactivityForm.set(key,value);const inactivityWebSave=await inactivityWeb.action({request:new Request(inactivityUrl,{method:'POST',headers:{Cookie:cookie,Origin:'https://crm.example.invalid'},body:inactivityForm})});assert.equal(inactivityWebSave.success,true);assert.equal(inactivityPolicies.get('settings').days,45);inactivityPolicies.clear();for(const [id,row] of activities)if(row.entityType==='inactivity-policy')activities.delete(id);events.splice(0,events.length,...events.filter(row=>row.entityType!=='inactivity-policy'));role='counselor';delete process.env.CRM_INACTIVITY_REVIEW_ENABLED;
    const pipeline=await vite.ssrLoadModule("/app/admin/pipeline.tsx");
    const board=await pipeline.loader({request:new Request("https://crm.example.invalid/admin/pipeline?p0=2",{headers:{Cookie:cookie}})});
    assert.equal(board.columns.length,22);assert.equal(board.columns.filter(column=>column.stage.toLowerCase()==="converted").length,1);assert.ok(board.columns.some(column=>column.stage==="In Process"));assert.equal(board.columns[0].page,2);assert.ok(board.columns.every(column=>column.documents.every(lead=>lead.$id!=="foreign")));
    leads.push({$id:"board-other",owner:"other",teamId:"other-team",name:"Synthetic other",stage:"New"});leads[0].teamId="synthetic-team";
    role="manager";const globalBoard=await pipeline.loader({request:new Request("https://crm.example.invalid/admin/pipeline",{headers:{Cookie:cookie}})});assert.ok(globalBoard.columns[0].documents.some(lead=>lead.$id==="board-other"));
    managerScope="team";const teamBoard=await pipeline.loader({request:new Request("https://crm.example.invalid/admin/pipeline",{headers:{Cookie:cookie}})});assert.ok(teamBoard.columns[0].documents.some(lead=>lead.$id==="owned"));assert.ok(teamBoard.columns.every(column=>column.documents.every(lead=>lead.$id!=="board-other")));managerScope="";role="counselor";leads.pop();delete leads[0].teamId;


    const duplicateWeb=await vite.ssrLoadModule("/app/admin/duplicate-review.tsx");
    const invalidMove=new FormData();invalidMove.set("intent","move-consultation");
    await assert.rejects(()=>duplicateWeb.action({params:{id:"owned"},request:new Request("https://crm.example.invalid/admin/duplicates/owned",{method:"POST",headers:{Cookie:cookie,Origin:"https://other.example.invalid"},body:invalidMove})}),e=>e instanceof Response&&e.status===403);
    const noSession=new FormData();noSession.set("intent","move-consultation");
    await assert.rejects(()=>duplicateWeb.action({params:{id:"owned"},request:new Request("https://crm.example.invalid/admin/duplicates/owned",{method:"POST",headers:{Origin:"https://crm.example.invalid"},body:noSession})}),e=>e instanceof Response&&[302,401,403].includes(e.status));
    const priorNotices=notifications.splice(0);
    const pair={contactGroup:"synthetic-contact",service:"Education",country:"Italy",owner:"staff",stage:"New",version:1,name:"Synthetic"};
    leads.push({...pair,$id:"duplicate-source"},{...pair,$id:"duplicate-retained"});
    const deadlineForMove="2030-01-02T12:00:00.000Z", dueForMove="2030-01-01T12:00:00.000Z";
    cases.push({$id:"move-case",leadId:"duplicate-source",owner:"staff",kind:"Education",stage:"Submitted",deadline:deadlineForMove,version:2,institution:"Synthetic school",course:"Synthetic course"});
    notifications.push({$id:"old-case-notice",$createdAt:"2030-01-01T00:00:00Z",recipient:"staff",entityId:"duplicate-source",kind:"case",sourceId:"move-case",sourceVersion:2,dueAt:dueForMove,read:false});
    const moveInbox=await vite.ssrLoadModule("/app/admin/notifications.server.ts");
    const inboxStaff={$id:"staff",active:true,role:"counselor",name:"Synthetic",teamId:"synthetic-team",managerScope:""};
    assert.equal((await moveInbox.noticesFor(inboxStaff,"","2030-01-01T13:00:00Z")).notices.length,1);
    const moveForm=new FormData();for(const [key,value] of Object.entries({intent:"move-application",application:"move-case:2",retainedEnquiry:"duplicate-retained",version:"1",targetVersion:"1",reason:"Synthetic duplicate"}))moveForm.set(key,value);
    process.env.CRM_DUPLICATE_APPLICATION_MOVE_ENABLED="true";role="manager";
    const movedApplication=await duplicateWeb.action({params:{id:"duplicate-source"},request:new Request("https://crm.example.invalid/admin/duplicates/duplicate-source",{method:"POST",headers:{Cookie:cookie,Origin:"https://crm.example.invalid"},body:moveForm})});
    assert.equal(movedApplication.success,true);assert.equal(movedApplication.application,true);assert.equal(cases.at(-1).leadId,"duplicate-retained");assert.equal(cases.at(-1).version,3);
    role="counselor";assert.equal((await moveInbox.noticesFor(inboxStaff,"","2030-01-01T13:00:00Z")).notices.length,0);
    delete process.env.CRM_DUPLICATE_APPLICATION_MOVE_ENABLED;cases.pop();leads.splice(-2);notifications.splice(0,notifications.length,...priorNotices);
    const previousBookingNotices=notifications.splice(0);
    leads.push({...pair,$id:"booking-source"},{...pair,$id:"booking-retained"});
    appointments.push({$id:"move-booking",leadId:"booking-source",owner:"staff",title:"Synthetic meeting",startsAt:"2030-01-01T13:00:00.000Z",endsAt:"2030-01-01T14:00:00.000Z",status:"Booked",version:2});
    notifications.push({$id:"old-booking-notice",$createdAt:"2030-01-01T00:00:00Z",recipient:"staff",entityId:"booking-source",kind:"appointment",sourceId:"move-booking",sourceVersion:2,dueAt:"2030-01-01T12:00:00.000Z",read:false});
    assert.equal((await moveInbox.noticesFor(inboxStaff,"","2030-01-01T12:30:00Z")).notices.length,1);
    const moveBookingForm=new FormData();for(const [key,value] of Object.entries({intent:"move-appointment",appointment:"move-booking:2",retainedEnquiry:"booking-retained",version:"1",targetVersion:"1",reason:"Synthetic duplicate"}))moveBookingForm.set(key,value);
    process.env.CRM_DUPLICATE_APPOINTMENT_MOVE_ENABLED="true";role="manager";
    const movedBooking=await duplicateWeb.action({params:{id:"booking-source"},request:new Request("https://crm.example.invalid/admin/duplicates/booking-source",{method:"POST",headers:{Cookie:cookie,Origin:"https://crm.example.invalid"},body:moveBookingForm})});
    assert.equal(movedBooking.success,true);assert.equal(movedBooking.appointment,true);assert.equal(appointments.at(-1).leadId,"booking-retained");assert.equal(appointments.at(-1).version,3);
    role="counselor";assert.equal((await moveInbox.noticesFor(inboxStaff,"","2030-01-01T12:30:00Z")).notices.length,0);
    delete process.env.CRM_DUPLICATE_APPOINTMENT_MOVE_ENABLED;appointments.pop();leads.splice(-2);notifications.splice(0,notifications.length,...previousBookingNotices);
    leads.push({...pair,$id:"reference-source"},{...pair,$id:"reference-retained"},{...pair,$id:"reference-child",stage:"Archived",duplicateOf:"reference-source",duplicatePriorStage:"New",version:2});
    const referenceForm=new FormData();for(const [key,value] of Object.entries({intent:"move-reference",reference:"reference-child:2",retainedEnquiry:"reference-retained",version:"1",targetVersion:"1",reason:"Synthetic duplicate"}))referenceForm.set(key,value);
    process.env.CRM_DUPLICATE_REFERENCE_MOVE_ENABLED="true";role="manager";
    const movedReference=await duplicateWeb.action({params:{id:"reference-source"},request:new Request("https://crm.example.invalid/admin/duplicates/reference-source",{method:"POST",headers:{Cookie:cookie,Origin:"https://crm.example.invalid"},body:referenceForm})});
    assert.equal(movedReference.success,true);assert.equal(movedReference.reference,true);assert.equal(leads.at(-1).duplicateOf,"reference-retained");assert.equal(leads.at(-1).version,3);assert.equal(leads.at(-1).duplicatePriorStage,"New");
    role="counselor";delete process.env.CRM_DUPLICATE_REFERENCE_MOVE_ENABLED;leads.splice(-3);
    leads.push({...pair,$id:"date-source",nextFollowUp:"2030-01-02T10:00:00Z"},{...pair,$id:"date-retained",nextFollowUp:"2030-01-03T10:00:00Z"});
    const dateForm=new FormData();for(const [key,value] of Object.entries({intent:"reconcile-followup-date",dateChoice:"source",retainedEnquiry:"date-retained",version:"1",targetVersion:"1",reason:"Synthetic duplicate"}))dateForm.set(key,value);
    process.env.CRM_DUPLICATE_FOLLOWUP_DATE_ENABLED="true";role="manager";
    const reconciledDate=await duplicateWeb.action({params:{id:"date-source"},request:new Request("https://crm.example.invalid/admin/duplicates/date-source",{method:"POST",headers:{Cookie:cookie,Origin:"https://crm.example.invalid"},body:dateForm})});
    assert.equal(reconciledDate.success,true);assert.equal(reconciledDate.followUpDate,true);assert.equal(leads.at(-2).nextFollowUp,"");assert.equal(leads.at(-1).nextFollowUp,"2030-01-02T10:00:00Z");
    role="counselor";delete process.env.CRM_DUPLICATE_FOLLOWUP_DATE_ENABLED;leads.splice(-2);
    leads.push({...pair,$id:"priority-source",priority:"Urgent",source:"Synthetic source"},{...pair,$id:"priority-retained",priority:"Normal",source:"Synthetic retained"});
    const priorityForm=new FormData();for(const [key,value] of Object.entries({intent:"reconcile-priority",priorityChoice:"source",retainedEnquiry:"priority-retained",version:"1",targetVersion:"1",reason:"Synthetic duplicate"}))priorityForm.set(key,value);
    process.env.CRM_DUPLICATE_FIELD_REVIEW_ENABLED="true";role="manager";
    const priorityResult=await duplicateWeb.action({params:{id:"priority-source"},request:new Request("https://crm.example.invalid/admin/duplicates/priority-source",{method:"POST",headers:{Cookie:cookie,Origin:"https://crm.example.invalid"},body:priorityForm})});
    assert.equal(priorityResult.success,true);assert.equal(priorityResult.priority,true);assert.equal(leads.at(-1).priority,"Urgent");assert.equal(leads.at(-1).source,"Synthetic retained");assert.equal(leads.at(-2).source,"Synthetic source");
    role="counselor";delete process.env.CRM_DUPLICATE_FIELD_REVIEW_ENABLED;leads.splice(-2);
    const fieldPair={...pair,email:"private@example.invalid",phone:"private",details:"private details",source:"private attribution"};
    leads.push({...fieldPair,$id:"native-duplicate-fields-source",priority:"Urgent",nextFollowUp:"2030-01-02T10:00:00Z"},{...fieldPair,$id:"native-duplicate-fields-retained",priority:"Normal",nextFollowUp:"2030-01-03T10:00:00Z"});
    const fieldDecision=body=>send("duplicate-field-decision?id=native-duplicate-fields-source",{method:"POST",headers:{...auth.headers,"Content-Type":"application/json"},body:JSON.stringify(body)});
    const fieldInput={target:"native-duplicate-fields-retained",version:1,targetVersion:1,kind:"priority",choice:"source",reason:"Synthetic review"};
    assert.equal((await fieldDecision(fieldInput)).status,404);process.env.CRM_MOBILE_DUPLICATE_REVIEW_ENABLED="true";process.env.CRM_MOBILE_DUPLICATE_FIELDS_ENABLED="true";process.env.CRM_DUPLICATE_FIELD_REVIEW_ENABLED="true";process.env.CRM_DUPLICATE_FOLLOWUP_DATE_ENABLED="true";
    assert.equal((await fieldDecision(fieldInput)).status,403);role="manager";
    const decisionPreview=await(await send("duplicate-preview?id=native-duplicate-fields-source&target=native-duplicate-fields-retained",auth)).json();assert.equal(decisionPreview.readiness.find(item=>item.kind==="date").nativeEnabled,true);assert.deepEqual(decisionPreview.decisions,{priority:{source:"Urgent",retained:"Normal"},followUp:{source:"2030-01-02T10:00:00Z",retained:"2030-01-03T10:00:00Z"}});assert.doesNotMatch(JSON.stringify(decisionPreview),/private@example|private details|private attribution/);
    assert.equal(decisionPreview.fieldComparison,undefined);process.env.CRM_MOBILE_DUPLICATE_FIELD_COMPARISON_ENABLED="true";const comparisonResponse=await send("duplicate-preview?id=native-duplicate-fields-source&target=native-duplicate-fields-retained",auth);assert.match(comparisonResponse.headers.get("Cache-Control"),/no-store/);const comparison=await comparisonResponse.json();assert.equal(comparison.fieldComparison.source.email,fieldPair.email);assert.equal(comparison.fieldComparison.retained.attribution,fieldPair.source);role="counselor";assert.equal((await send("duplicate-preview?id=native-duplicate-fields-source&target=native-duplicate-fields-retained",auth)).status,403);role="manager";delete process.env.CRM_MOBILE_DUPLICATE_FIELD_COMPARISON_ENABLED;
    delete process.env.CRM_DUPLICATE_FIELD_REVIEW_ENABLED;const dateOnlyPreview=await(await send("duplicate-preview?id=native-duplicate-fields-source&target=native-duplicate-fields-retained",auth)).json();assert.equal(dateOnlyPreview.decisions.priority,undefined);assert.equal((await fieldDecision(fieldInput)).status,404);process.env.CRM_DUPLICATE_FIELD_REVIEW_ENABLED="true";
    const stageInput={...fieldInput,kind:"stage",choice:"retained"};assert.equal((await fieldDecision(stageInput)).status,404);
    process.env.CRM_MOBILE_DUPLICATE_STAGE_REVIEW_ENABLED="true";assert.equal((await fieldDecision(stageInput)).status,404);
    process.env.CRM_DUPLICATE_STAGE_REVIEW_ENABLED="true";const stagePreview=await(await send("duplicate-preview?id=native-duplicate-fields-source&target=native-duplicate-fields-retained",auth)).json();assert.deepEqual(stagePreview.decisions.stage,{source:"New",retained:"New",blocker:null});
    leads.at(-2).stage="Lost";const blockedStagePreview=await(await send("duplicate-preview?id=native-duplicate-fields-source&target=native-duplicate-fields-retained",auth)).json();assert.match(blockedStagePreview.decisions.stage.blocker,/open and unconverted/);assert.equal((await fieldDecision(stageInput)).status,409);leads.at(-2).stage="New";
    assert.equal((await fieldDecision(stageInput)).status,200);delete process.env.CRM_MOBILE_DUPLICATE_STAGE_REVIEW_ENABLED;delete process.env.CRM_DUPLICATE_STAGE_REVIEW_ENABLED;
    const immigrationCopy=body=>send("duplicate-immigration-copy?id=native-duplicate-fields-source",{method:"POST",headers:{...auth.headers,"Content-Type":"application/json"},body:JSON.stringify(body)});
    const immigrationInput={retainedId:"native-duplicate-fields-retained",sourceLeadVersion:1,retainedLeadVersion:1,sourceProfileVersion:1,retainedProfileVersion:0,selected:["visaCategory"],reason:"Synthetic review"};
    assert.equal((await immigrationCopy(immigrationInput)).status,404);process.env.CRM_MOBILE_DUPLICATE_IMMIGRATION_REVIEW_ENABLED="true";process.env.CRM_DUPLICATE_IMMIGRATION_REVIEW_ENABLED="true";process.env.CRM_IMMIGRATION_PROFILE_ENABLED="true";
    immigrationProfiles.set("native-duplicate-fields-source",{$id:"native-duplicate-fields-source",leadId:"native-duplicate-fields-source",version:1,destination:"",visaCategory:"Synthetic visa",profile:"",caseOfficer:"",importantDates:"",reviewNotes:""});
    role="counselor";assert.equal((await immigrationCopy(immigrationInput)).status,403);role="manager";const immigrationView=await(await send("duplicate-preview?id=native-duplicate-fields-source&target=native-duplicate-fields-retained",auth)).json();assert.equal(immigrationView.immigration.source.value.visaCategory,"Synthetic visa");assert.equal((await immigrationCopy({...immigrationInput,sourceProfileVersion:2})).status,409);assert.equal((await immigrationCopy(immigrationInput)).status,200);assert.equal(immigrationProfiles.get("native-duplicate-fields-retained").visaCategory,"Synthetic visa");
    for(const key of ["CRM_MOBILE_DUPLICATE_IMMIGRATION_REVIEW_ENABLED","CRM_DUPLICATE_IMMIGRATION_REVIEW_ENABLED","CRM_IMMIGRATION_PROFILE_ENABLED"])delete process.env[key];immigrationProfiles.clear();
    const educationCopy=body=>send("duplicate-education-copy?id=native-duplicate-fields-source",{method:"POST",headers:{...auth.headers,"Content-Type":"application/json"},body:JSON.stringify(body)});
    const educationInput={retainedId:"native-duplicate-fields-retained",sourceLeadVersion:1,retainedLeadVersion:1,sourceProfileVersion:1,retainedProfileVersion:0,selected:["qualification"],reason:"Synthetic review"};
    assert.equal((await educationCopy(educationInput)).status,404);process.env.CRM_MOBILE_DUPLICATE_EDUCATION_REVIEW_ENABLED="true";process.env.CRM_DUPLICATE_EDUCATION_REVIEW_ENABLED="true";process.env.CRM_EDUCATION_PROFILE_ENABLED="true";
    const syntheticEducation={qualification:"Synthetic qualification",subject:"",score:"",scale:"",completionYear:"",studyGaps:"",englishTest:"",englishScore:"",targetCountries:"",targetDegree:"",intake:"",budget:"",scholarship:"unknown",refusals:"unknown",notes:""};educationProfiles.set("native-duplicate-fields-source",{$id:"native-duplicate-fields-source",leadId:"native-duplicate-fields-source",version:1,...syntheticEducation});
    role="counselor";assert.equal((await educationCopy(educationInput)).status,403);role="manager";const educationView=await(await send("duplicate-preview?id=native-duplicate-fields-source&target=native-duplicate-fields-retained",auth)).json();assert.equal(educationView.education.source.value.qualification,"Synthetic qualification");assert.equal((await educationCopy({...educationInput,sourceProfileVersion:2})).status,409);assert.equal((await educationCopy(educationInput)).status,200);assert.equal(educationProfiles.get("native-duplicate-fields-retained").qualification,"Synthetic qualification");
    for(const key of ["CRM_MOBILE_DUPLICATE_EDUCATION_REVIEW_ENABLED","CRM_DUPLICATE_EDUCATION_REVIEW_ENABLED","CRM_EDUCATION_PROFILE_ENABLED"])delete process.env[key];educationProfiles.clear();
    const tagCopy=body=>send("duplicate-tag-copy?id=native-duplicate-fields-source",{method:"POST",headers:{...auth.headers,"Content-Type":"application/json"},body:JSON.stringify(body)});
    const tagInput={retainedId:"native-duplicate-fields-retained",sourceLeadVersion:1,retainedLeadVersion:1,sourceTagVersion:1,retainedTagVersion:0,selected:["Italy"],reason:"Synthetic review"};
    assert.equal((await tagCopy(tagInput)).status,404);process.env.CRM_MOBILE_DUPLICATE_TAG_REVIEW_ENABLED="true";process.env.CRM_DUPLICATE_TAG_REVIEW_ENABLED="true";process.env.CRM_LEAD_TAGS_ENABLED="true";
    tagSets.set("native-duplicate-fields-source",{$id:"native-duplicate-fields-source",leadId:"native-duplicate-fields-source",version:1,tags:JSON.stringify(["Italy"])});
    role="counselor";assert.equal((await tagCopy(tagInput)).status,403);role="manager";
    const tagPreview=await(await send("duplicate-preview?id=native-duplicate-fields-source&target=native-duplicate-fields-retained",auth)).json();assert.deepEqual(tagPreview.tags.missing,["Italy"]);
    assert.equal((await tagCopy({...tagInput,sourceTagVersion:0})).status,409);assert.equal((await tagCopy(tagInput)).status,200);assert.deepEqual(JSON.parse(tagSets.get("native-duplicate-fields-retained").tags),["Italy"]);
    for(const key of ["CRM_MOBILE_DUPLICATE_TAG_REVIEW_ENABLED","CRM_DUPLICATE_TAG_REVIEW_ENABLED","CRM_LEAD_TAGS_ENABLED"])delete process.env[key];tagSets.delete("native-duplicate-fields-source");tagSets.delete("native-duplicate-fields-retained");
    assert.equal((await fieldDecision({...fieldInput,choice:"invalid"})).status,400);assert.equal((await fieldDecision({...fieldInput,version:2})).status,409);assert.equal((await fieldDecision(fieldInput)).status,200);assert.equal(leads.at(-1).priority,"Urgent");
    assert.equal((await fieldDecision({...fieldInput,kind:"followUp",targetVersion:2})).status,200);assert.equal(leads.at(-2).nextFollowUp,"");assert.equal(leads.at(-1).nextFollowUp,"2030-01-02T10:00:00Z");
    role="counselor";for(const key of ["CRM_MOBILE_DUPLICATE_REVIEW_ENABLED","CRM_MOBILE_DUPLICATE_FIELDS_ENABLED","CRM_DUPLICATE_FIELD_REVIEW_ENABLED","CRM_DUPLICATE_FOLLOWUP_DATE_ENABLED"])delete process.env[key];leads.splice(-2);
    const linkedPair={...pair,priority:"Normal",nextFollowUp:""};
    leads.push({...linkedPair,$id:"native-duplicate-linked-source"},{...linkedPair,$id:"native-duplicate-linked-retained"},{...linkedPair,$id:"duplicate-reference",stage:"Archived",duplicateOf:"native-duplicate-linked-source",duplicatePriorStage:"New",version:1});
    consultations.push({$id:"duplicate-consultation",leadId:"native-duplicate-linked-source",counselor:"staff",counselorName:"Synthetic",destination:"Italy",heldOn:"2030-01-01",privateField:"hidden"});
    for(let i=0;i<25;i++)consultations.push({$id:`duplicate-consultation-${i}`,leadId:"native-duplicate-linked-source",counselor:"staff",counselorName:"Synthetic",destination:"Italy",heldOn:"2030-01-01"});
    cases.push({$id:"duplicate-application",leadId:"native-duplicate-linked-source",owner:"staff",version:1,kind:"Education",institution:"Synthetic school",course:"Synthetic course",stage:"New",notes:"hidden"});
    appointments.push({$id:"duplicate-appointment",leadId:"native-duplicate-linked-source",owner:"staff",version:1,title:"Synthetic appointment",startsAt:"2030-01-01T10:00:00Z",status:"Booked",notes:"hidden"});
    duplicateDoc={$id:"duplicate-document",leadId:"native-duplicate-linked-source",name:"Synthetic.pdf",category:"Passport",status:"Accepted",scannedAt:"2030-01-01T00:00:00Z",reviewVersion:0,fileId:"hidden-file",checksum:"hidden"};
    const linkedMove=body=>send("duplicate-linked-move?id=native-duplicate-linked-source",{method:"POST",headers:{...auth.headers,"Content-Type":"application/json"},body:JSON.stringify(body)});const linkedBase={target:"native-duplicate-linked-retained",version:1,targetVersion:1,reason:"Synthetic review"};
    process.env.CRM_MOBILE_DUPLICATE_REVIEW_ENABLED="true";assert.equal((await linkedMove({...linkedBase,kind:"consultation",recordId:"duplicate-consultation"})).status,403);role="manager";
    assert.equal((await linkedMove({...linkedBase,kind:"consultation",recordId:"duplicate-consultation"})).status,404);process.env.CRM_MOBILE_DUPLICATE_LINKED_MOVE_ENABLED="true";
    const linkedFlags={consultation:"CRM_DUPLICATE_CONSULTATION_MOVE_ENABLED",application:"CRM_DUPLICATE_APPLICATION_MOVE_ENABLED",appointment:"CRM_DUPLICATE_APPOINTMENT_MOVE_ENABLED",document:"CRM_DUPLICATE_DOCUMENT_MOVE_ENABLED",reference:"CRM_DUPLICATE_REFERENCE_MOVE_ENABLED"};for(const flag of Object.values(linkedFlags))process.env[flag]="true";
    delete process.env.CRM_DUPLICATE_DOCUMENT_MOVE_ENABLED;assert.equal((await send("duplicate-preview?id=native-duplicate-linked-source&target=native-duplicate-linked-retained&linkedKind=document",auth)).status,404);assert.equal((await linkedMove({...linkedBase,kind:"document",recordId:"duplicate-document",recordVersion:0})).status,404);process.env.CRM_DUPLICATE_DOCUMENT_MOVE_ENABLED="true";
    assert.equal((await linkedMove({...linkedBase,kind:"unknown",recordId:"duplicate-document",recordVersion:0})).status,404);
    const secondLinkedPage=await(await send("duplicate-preview?id=native-duplicate-linked-source&target=native-duplicate-linked-retained&linkedKind=consultation&linkedPage=2",auth)).json();assert.equal(secondLinkedPage.linked.page,2);assert.equal(secondLinkedPage.linked.total,26);assert.equal(secondLinkedPage.linked.items.length,1);
    for(const [kind,id,recordVersion] of [["consultation","duplicate-consultation",undefined],["application","duplicate-application",1],["appointment","duplicate-appointment",1],["document","duplicate-document",0],["reference","duplicate-reference",1]]){
      const response=await send(`duplicate-preview?id=native-duplicate-linked-source&target=native-duplicate-linked-retained&linkedKind=${kind}`,auth);assert.equal(response.status,200);const view=await response.json();assert.ok(view.linkedKinds.includes(kind));assert.equal(view.linked.items[0].id,id);assert.doesNotMatch(JSON.stringify(view.linked),/hidden-file|privateField|checksum|notes/);
      const body={...linkedBase,kind,recordId:id,...(recordVersion===undefined?{}:{recordVersion})};if(recordVersion!==undefined)assert.equal((await linkedMove({...body,recordVersion:recordVersion+1})).status,409);assert.equal((await linkedMove(body)).status,200);
    }
    assert.equal(duplicateDoc.leadId,"native-duplicate-linked-retained");assert.equal(duplicateDoc.fileId,"hidden-file");assert.equal(leads.at(-1).duplicateOf,"native-duplicate-linked-retained");
    role="counselor";for(const key of ["CRM_MOBILE_DUPLICATE_REVIEW_ENABLED","CRM_MOBILE_DUPLICATE_LINKED_MOVE_ENABLED",...Object.values(linkedFlags)])delete process.env[key];leads.splice(-3);consultations.splice(-26);cases.pop();appointments.pop();duplicateDoc=null;
    const nativePair={...pair,priority:"Normal",nextFollowUp:"",email:"private@example.invalid",phone:"private",details:"private details",source:"private attribution"};
    leads.push({...nativePair,$id:"native-duplicate-source"},{...nativePair,$id:"native-duplicate-retained"});
    assert.equal((await send("duplicate-preview?id=native-duplicate-source&target=native-duplicate-retained",auth)).status,404);
    process.env.CRM_MOBILE_DUPLICATE_REVIEW_ENABLED="true";
    assert.equal((await send("duplicate-preview?id=native-duplicate-source&target=native-duplicate-retained")).status,401);
    assert.equal((await send("duplicate-preview?id=native-duplicate-source&target=native-duplicate-retained",auth)).status,403);role="manager";
    const duplicateResponse=await send("duplicate-preview?id=native-duplicate-source&target=native-duplicate-retained",auth);assert.equal(duplicateResponse.status,200);const duplicatePreview=await duplicateResponse.json();assert.equal(duplicatePreview.source.$id,"native-duplicate-source");assert.equal(duplicatePreview.retained.$id,"native-duplicate-retained");assert.ok(duplicatePreview.checks.every(item=>!item.blocked));assert.doesNotMatch(JSON.stringify(duplicatePreview),/private@example|private details|private attribution/);
    const duplicateArchive=body=>send("duplicate-archive?id=native-duplicate-source",{method:"POST",headers:{...auth.headers,"Content-Type":"application/json"},body:JSON.stringify(body)});
    assert.equal((await duplicateArchive({target:"native-duplicate-retained",version:"1",targetVersion:1,reason:"Synthetic review"})).status,400);
    assert.equal((await duplicateArchive({target:"native-duplicate-retained",version:2,targetVersion:1,reason:"Synthetic review"})).status,409);
    tasks.push({$id:"duplicate-blocking-task",leadId:"native-duplicate-source",owner:"staff",title:"Synthetic follow-up",dueAt:"2030-01-01T10:00:00Z",status:"Open",version:1});
    for(let i=0;i<25;i++)tasks.push({$id:`duplicate-task-${i}`,leadId:"native-duplicate-source",owner:"staff",title:`Synthetic ${i}`,dueAt:"2030-01-01T10:00:00Z",status:"Open",version:1});
    const duplicateMove=body=>send("duplicate-task-move?id=native-duplicate-source",{method:"POST",headers:{...auth.headers,"Content-Type":"application/json"},body:JSON.stringify(body)});
    const moveInput={target:"native-duplicate-retained",version:1,targetVersion:1,taskId:"duplicate-blocking-task",taskVersion:1,reason:"Synthetic review"};
    assert.equal((await duplicateMove(moveInput)).status,404);const taskDisabledView=await(await send("duplicate-preview?id=native-duplicate-source&target=native-duplicate-retained",auth)).json();assert.equal(taskDisabledView.readiness.find(item=>item.kind==="task").nativeEnabled,false);process.env.CRM_MOBILE_DUPLICATE_TASK_MOVE_ENABLED="true";
    const blockedPreview=await(await send("duplicate-preview?id=native-duplicate-source&target=native-duplicate-retained",auth)).json();assert.ok(blockedPreview.checks.some(item=>item.blocked));assert.equal(blockedPreview.tasks.items[0].$id,"duplicate-blocking-task");assert.equal(blockedPreview.readiness.find(item=>item.kind==="task").nativeEnabled,true);assert.equal(blockedPreview.readiness.find(item=>item.kind==="task").blocked,true);assert.equal(blockedPreview.tasks.total,26);assert.equal(blockedPreview.tasks.items.length,25);assert.equal(blockedPreview.tasks.blocker,null);const secondTaskPage=await(await send("duplicate-preview?id=native-duplicate-source&target=native-duplicate-retained&taskPage=2",auth)).json();assert.equal(secondTaskPage.tasks.items.length,1);assert.equal(secondTaskPage.tasks.page,2);
    assert.equal((await duplicateArchive({target:"native-duplicate-retained",version:1,targetVersion:1,reason:"Synthetic review"})).status,409);
    assert.equal((await duplicateMove({...moveInput,taskVersion:"1"})).status,400);role="counselor";assert.equal((await duplicateMove(moveInput)).status,403);role="manager";
    assert.equal((await duplicateMove({...moveInput,taskVersion:2})).status,409);assert.equal((await duplicateMove(moveInput)).status,200);assert.equal(tasks.find(row=>row.$id==="duplicate-blocking-task").leadId,"native-duplicate-retained");assert.equal(tasks.find(row=>row.$id==="duplicate-blocking-task").version,2);tasks.splice(-26);delete process.env.CRM_MOBILE_DUPLICATE_TASK_MOVE_ENABLED;
    assert.equal((await duplicateArchive({target:"native-duplicate-retained",version:1,targetVersion:1,reason:"Synthetic review"})).status,200);assert.equal(leads.at(-2).duplicateOf,"native-duplicate-retained");
    role="counselor";delete process.env.CRM_MOBILE_DUPLICATE_REVIEW_ENABLED;leads.splice(-2);
    const claimWeb=await vite.ssrLoadModule("/app/admin/claim-queue.tsx");
    assert.equal((await send("claim-queue",auth)).status,404);
    process.env.CRM_LEAD_CLAIM_ENABLED="true";
    leads.push({$id:"claimable",owner:"",teamId:"synthetic-team",stage:"New",version:1,name:"Private synthetic",email:"hidden@example.invalid",service:"Education",country:"Italy"});
    assert.equal((await send("claim-queue")).status,401);const claimList=await send("claim-queue",auth);assert.equal(claimList.status,200);const claimRows=await claimList.json();assert.ok(claimRows.items.some(row=>row.id==="claimable"));assert.doesNotMatch(JSON.stringify(claimRows),/Private synthetic|hidden@example/);
    assert.equal((await send("claim-enquiry?id=claimable",{...auth,method:"POST",headers:{...auth.headers,"Content-Type":"application/json"},body:JSON.stringify({version:"1"})})).status,400);
    const claimForm=new FormData();claimForm.set("id","claimable");claimForm.set("version","1");await assert.rejects(()=>claimWeb.action({request:new Request("https://crm.example.invalid/admin/claim-queue",{method:"POST",headers:{Cookie:cookie,Origin:"https://other.example.invalid"},body:claimForm})}),e=>e instanceof Response&&e.status===403);
    role="manager";assert.equal((await send("claim-queue",auth)).status,403);role="counselor";
    const claimResult=await send("claim-enquiry?id=claimable",{...auth,method:"POST",headers:{...auth.headers,"Content-Type":"application/json"},body:JSON.stringify({version:1})});assert.equal(claimResult.status,200);assert.equal(leads.find(row=>row.$id==="claimable").owner,"staff");leads.pop();delete process.env.CRM_LEAD_CLAIM_ENABLED;
    const timeline = () => send("lead-activity?id=owned", auth);
    const webTimeline = async () => (await webLead({params:{id:"owned"}, request:new Request("https://crm.example.invalid/admin/leads/owned", {headers:{Cookie:cookie}})})).activities;
    assert.equal((await send("lead-activity?id=owned")).status,401);
    assert.equal((await send("lead-activity?id=invalid/id",auth)).status,400);
    assert.equal((await send("lead-activity?id=missing",auth)).status,404);
    assert.deepEqual(await (await timeline()).json(),{noteCorrectionsAvailable:true,activities:[]});
    const baseEvent = {actor:"staff", entityType:"lead", entityId:"owned", $createdAt:"2020-01-01T00:00:00Z", details:"{}"};
    for (const row of [
      {$id:"bad", event:"Older entry", details:"{"},
      {$id:"note", event:"Note added", actor:"colleague", $createdAt:"2020-01-02T00:00:00Z", details:JSON.stringify({note:"Example note",reason:"Example reason",title:"Example task",dueAt:"2020-01-03T00:00:00Z",internalField:"omit"})},
      {$id:"link", event:"Contact link change requested"},
      {$id:"duplicate", event:"Duplicate decision requested"},
      {$id:"repair-pending", event:"Handoff record repair requested",actor:"system-repair",details:JSON.stringify({reason:"Private operator review"})},
      {$id:"repair-complete", event:"Handoff record repaired",actor:"system-repair",details:JSON.stringify({reason:"Private operator review"})},
      {$id:"repair-resolution", event:"Handoff record repair resolution recorded",actor:"system-repair",details:JSON.stringify({reason:"Private operator review"})},
      {$id:"closure-recorded", event:"Handoff review closure recorded",actor:"system-repair",details:JSON.stringify({reason:"Private operator review"})},
      {$id:"handoff-closed", event:"Lead handoff review closed",actor:"staff",details:JSON.stringify({reason:"Private operator review"})},
      {$id:"collision", event:"Office expense", entityType:"expense"},
      {$id:"unrelated", event:"Other enquiry", entityId:"foreign"},
    ]) activities.set(row.$id,{...baseEvent,...row});
    const timelineReply = await timeline();
    assert.match(timelineReply.headers.get("Cache-Control"),/no-store/);
    const leadHistory = (await timelineReply.json()).activities;
    assert.deepEqual(leadHistory.map(row=>row.id),["note","bad"]);
    assert.deepEqual(leadHistory[0],{id:"note",at:"2020-01-02T00:00:00Z",event:"Note added",author:"Team member",note:"Example note",reason:"Example reason",title:"Example task",dueAt:"2020-01-03T00:00:00Z"});
    assert.equal(leadHistory[1].note,""); assert.equal(leadHistory[1].author,"You");
    const revisions=()=>send("note-history?id=owned&note=note",auth);
    assert.equal((await send("note-history?id=owned&note=note")).status,401);
    assert.equal((await revisions()).status,200);
    const revise=(payload)=>send("note-history?id=owned&note=note",{method:"POST",headers:{...auth.headers,"Content-Type":"application/json"},body:JSON.stringify(payload)});
    assert.equal((await revise({note:"Corrected synthetic note",reason:"Synthetic reason",version:"0"})).status,400);
    assert.equal((await revise({note:"Corrected synthetic note",reason:"Synthetic reason",version:0})).status,200);
    assert.equal((await revise({note:"Stale correction",reason:"Synthetic reason",version:0})).status,409);
    assert.deepEqual((await (await revisions()).json()).history.map(row=>row.note),["Example note","Corrected synthetic note"]);
    activities.delete([...activities.keys()].find(key=>key!=="note"&&activities.get(key).event==="Note corrected"));
    const noteWeb=await vite.ssrLoadModule("/app/admin/note-history.tsx"),noteParams={id:"owned",noteId:"note"};
    const noteWebForm=new FormData();noteWebForm.set("note","Web synthetic correction");noteWebForm.set("reason","Synthetic reason");noteWebForm.set("version","0");
    await assert.rejects(()=>noteWeb.loader({params:noteParams,request:new Request("https://crm.example.invalid/admin/leads/owned/notes/note")}),e=>e instanceof Response&&e.status===302);
    await assert.rejects(()=>noteWeb.action({params:noteParams,request:new Request("https://crm.example.invalid/admin/leads/owned/notes/note",{method:"POST",headers:{Cookie:cookie,Origin:"https://other.example.invalid"},body:noteWebForm})}),e=>e instanceof Response&&e.status===403);
    const savedWeb=await noteWeb.action({params:noteParams,request:new Request("https://crm.example.invalid/admin/leads/owned/notes/note",{method:"POST",headers:{Cookie:cookie,Origin:"https://crm.example.invalid"},body:noteWebForm})});assert.equal(savedWeb.success,true);
    const staleWeb=await noteWeb.action({params:noteParams,request:new Request("https://crm.example.invalid/admin/leads/owned/notes/note",{method:"POST",headers:{Cookie:cookie,Origin:"https://crm.example.invalid"},body:noteWebForm})});assert.equal(staleWeb.init.status,409);assert.equal(staleWeb.data.reload,true);
    activities.delete([...activities.keys()].find(key=>key!=="note"&&activities.get(key).event==="Note corrected"));
    const webHistory=await webTimeline();
    assert.deepEqual(webHistory.map(row=>row.id),["note","bad"]);
    assert.equal(webHistory[0].note,leadHistory[0].note); assert.equal(webHistory[0].details,undefined);
    leads[0].owner="other"; assert.equal((await timeline()).status,403); leads[0].owner="staff";
    revoked=true; assert.equal((await timeline()).status,401); revoked=false;
    role="manager";
    additionalStaff.push({$id:"colleague",role:"counselor",name:"Example colleague",active:true});
    const managerHistory = (await (await timeline()).json()).activities;
    assert.equal(managerHistory[0].author,"Example colleague");
    assert.equal(managerHistory.find(row=>row.id==="repair-complete").author,"Supervised system repair");
    assert.equal(managerHistory.find(row=>row.id==="closure-recorded").author,"Supervised system repair");
    assert.deepEqual(managerHistory.map(row=>row.id),["note","bad","link","duplicate","repair-pending","repair-complete","repair-resolution","closure-recorded","handoff-closed"]);
    additionalStaff.pop();
    managerScope="team"; leads[0].teamId="synthetic-team";
    assert.equal((await timeline()).status,403); assert.deepEqual(await webTimeline(),[]);
    role="counselor"; managerScope=""; delete leads[0].teamId; activities.clear();
    assert.equal((await send("lead-tags?id=owned",auth)).status,404);process.env.CRM_LEAD_TAGS_ENABLED="true";process.env.CRM_MOBILE_LEAD_TAGS_ENABLED="true";assert.equal((await (await send("lead?id=owned",auth)).json()).tagsAvailable,true);assert.deepEqual((await (await send("lead-tags?id=owned",auth)).json()).tags,[]);assert.equal((await send("lead-tags?id=foreign",auth)).status,403);assert.equal((await send("lead-tags-bulk?page=1",auth)).status,403);assert.equal((await send("lead-tags?id=owned",{...auth,method:"PATCH",headers:{...auth.headers,"Content-Type":"application/json"},body:JSON.stringify({leadVersion:1,version:null,operation:"add",tag:"Synthetic",reason:"Synthetic"})})).status,400);const tagSave=await send("lead-tags?id=owned",{...auth,method:"PATCH",headers:{...auth.headers,"Content-Type":"application/json"},body:JSON.stringify({leadVersion:1,version:0,operation:"add",tag:"Germany",reason:"Synthetic"})});assert.equal(tagSave.status,200);assert.deepEqual((await (await send("lead-tags?id=owned",auth)).json()).tags,["Germany"]);role="admin";const bulkOptions=await send("lead-tags-bulk?page=1",auth);assert.equal(bulkOptions.status,200);assert.ok((await bulkOptions.json()).leads.some(row=>row.id==="owned"&&row.leadVersion===1));const bulk=await send("lead-tags-bulk",{...auth,method:"POST",headers:{...auth.headers,"Content-Type":"application/json"},body:JSON.stringify({entries:[{id:"owned",leadVersion:1}],operation:"add",tag:"Italy",reason:"Synthetic"})});assert.equal(bulk.status,200);assert.equal((await bulk.json()).results[0].status,"changed");role="counselor";for(const [id,row] of activities)if(row.event==="Enquiry tag change requested")activities.delete(id);events.splice(0,events.length,...events.filter(row=>row.event!=="Enquiry tag change requested"));delete process.env.CRM_LEAD_TAGS_ENABLED;delete process.env.CRM_MOBILE_LEAD_TAGS_ENABLED;
    assert.equal((await send("lead-qualification?id=owned",auth)).status,404);process.env.CRM_LEAD_QUALIFICATION_ENABLED="true";process.env.CRM_MOBILE_LEAD_QUALIFICATION_ENABLED="true";assert.equal((await (await send("lead?id=owned",auth)).json()).qualificationAvailable,true);assert.equal((await (await send("lead-qualification?id=owned",auth)).json()).value.result,"unknown");assert.equal((await send("lead-qualification?id=foreign",auth)).status,403);const qualificationSave=await send("lead-qualification?id=owned",{...auth,method:"PATCH",headers:{...auth.headers,"Content-Type":"application/json"},body:JSON.stringify({leadVersion:1,version:0,value:{result:"qualified",lostReason:"none",details:""},reason:"Synthetic"})});assert.equal(qualificationSave.status,200);assert.equal((await (await send("lead-qualification?id=owned",auth)).json()).value.result,"qualified");for(const [id,row] of activities)if(row.event==="Qualification change requested")activities.delete(id);events.splice(0,events.length,...events.filter(row=>row.event!=="Qualification change requested"));delete process.env.CRM_LEAD_QUALIFICATION_ENABLED;delete process.env.CRM_MOBILE_LEAD_QUALIFICATION_ENABLED;
    assert.equal((await send("lead-immigration-profile?id=owned",auth)).status,404);process.env.CRM_IMMIGRATION_PROFILE_ENABLED="true";process.env.CRM_MOBILE_IMMIGRATION_PROFILE_ENABLED="true";assert.equal((await (await send("lead?id=owned",auth)).json()).immigrationProfileAvailable,true);assert.equal((await (await send("lead-immigration-profile?id=owned",auth)).json()).value.destination,"");assert.equal((await send("lead-immigration-profile?id=foreign",auth)).status,403);const immigrationSave=await send("lead-immigration-profile?id=owned",{...auth,method:"PATCH",headers:{...auth.headers,"Content-Type":"application/json"},body:JSON.stringify({leadVersion:1,version:0,value:{destination:"Germany",visaCategory:"Synthetic",profile:"",caseOfficer:"",importantDates:"",reviewNotes:""},reason:"Synthetic"})});assert.equal(immigrationSave.status,200);assert.equal((await (await send("lead-immigration-profile?id=owned",auth)).json()).value.destination,"Germany");for(const [id,row] of activities)if(row.event==="Immigration profile change requested")activities.delete(id);events.splice(0,events.length,...events.filter(row=>row.event!=="Immigration profile change requested"));delete process.env.CRM_IMMIGRATION_PROFILE_ENABLED;delete process.env.CRM_MOBILE_IMMIGRATION_PROFILE_ENABLED;
    process.env.CRM_LEAD_SERVICE_DESTINATION_FILTERS_ENABLED="true";leads[0].service="Education";leads[0].country="Germany";const filteredLeads=await send("leads",{...auth,method:"POST",headers:{...auth.headers,"Content-Type":"application/json"},body:JSON.stringify({q:"",page:1,stage:"New",priority:"Normal",service:"Education",destination:"Germany"})});assert.equal(filteredLeads.status,200);const filteredData=await filteredLeads.json();assert.equal(filteredData.serviceDestinationFilterAvailable,true);assert.deepEqual(filteredData.leads.map(row=>row.id),["owned"]);assert.equal(filteredData.destination,"Germany");delete process.env.CRM_LEAD_SERVICE_DESTINATION_FILTERS_ENABLED;
    process.env.CRM_LEAD_SOURCE_DATE_FILTERS_ENABLED="true";leads[0].source="Manual entry";leads[0].$createdAt="2026-12-05T23:59:59.999Z";const sourceDate=await send("leads",{...auth,method:"POST",headers:{...auth.headers,"Content-Type":"application/json"},body:JSON.stringify({q:"",page:1,stage:"New",priority:"Normal",source:"Manual entry",receivedFrom:"2026-12-05",receivedThrough:"2026-12-05"})});assert.equal(sourceDate.status,200);const sourceDateData=await sourceDate.json();assert.equal(sourceDateData.sourceDateFilterAvailable,true);assert.deepEqual(sourceDateData.leads.map(row=>row.id),["owned"]);assert.equal(sourceDateData.receivedThrough,"2026-12-05");delete process.env.CRM_LEAD_SOURCE_DATE_FILTERS_ENABLED;
    process.env.CRM_LEAD_COLLABORATION_ENABLED="true";process.env.CRM_MOBILE_LEAD_COLLABORATION_ENABLED="true";additionalStaff.push({$id:"mention-target",role:"admin",name:"Synthetic manager",active:true});const handoffOptions=await (await send("lead-handoff?id=owned",auth)).json();assert.ok(handoffOptions.people.some(person=>person.id==="mention-target"));const handoff=await send("lead-handoff?id=owned",{...auth,method:"POST",headers:{...auth.headers,"Content-Type":"application/json"},body:JSON.stringify({leadVersion:1,submissionId:handoffOptions.submissionId,recipient:"mention-target",note:"Synthetic handoff"})});assert.equal(handoff.status,200);assert.equal(notifications.at(-1).kind,"handoff");const nextHandoff=await (await send("lead-handoff?id=owned",auth)).json();const multiHandoff=await send("lead-handoff?id=owned",{...auth,method:"POST",headers:{...auth.headers,"Content-Type":"application/json"},body:JSON.stringify({leadVersion:1,submissionId:nextHandoff.submissionId,recipients:["mention-target"],note:"Synthetic multi handoff"})});assert.equal(multiHandoff.status,200);notifications.pop();notifications.pop();additionalStaff.pop();for(const [id,row] of activities)if(row.event==="Handoff note added")activities.delete(id);events.splice(0,events.length,...events.filter(row=>row.event!=="Handoff note added"));delete process.env.CRM_LEAD_COLLABORATION_ENABLED;delete process.env.CRM_MOBILE_LEAD_COLLABORATION_ENABLED;
    assert.equal((await send("bulk-follow-ups?page=1",auth)).status,404);process.env.CRM_BULK_FOLLOW_UPS_ENABLED="true";process.env.CRM_MOBILE_BULK_FOLLOW_UPS_ENABLED="true";assert.equal((await send("bulk-follow-ups?page=1",auth)).status,403);role="admin";assert.equal((await (await send("workspace",auth)).json()).bulkFollowUpsAvailable,true);const bulkTaskPage=await (await send("bulk-follow-ups?page=1",auth)).json();assert.ok(bulkTaskPage.leads.some(row=>row.id==="owned"));const oldTaskCount=tasks.length;const bulkTaskInput={batchId:bulkTaskPage.batchId,entries:[{id:"owned",leadVersion:1}],title:"Synthetic bulk follow-up",dueAt:"2030-01-01T10:00:00Z"};const bulkTask=await send("bulk-follow-ups",{...auth,method:"POST",headers:{...auth.headers,"Content-Type":"application/json"},body:JSON.stringify(bulkTaskInput)});assert.equal(bulkTask.status,200);assert.equal((await bulkTask.json()).results[0].status,"saved");assert.equal(tasks.length,oldTaskCount+1);tasks.splice(oldTaskCount);for(const [id,row] of activities)if(row.event==="Follow-up created"&&JSON.parse(row.details).title==="Synthetic bulk follow-up")activities.delete(id);events.splice(0,events.length,...events.filter(row=>row.event!=="Follow-up creation requested"||!row.details.includes("Synthetic bulk follow-up")));role="counselor";delete process.env.CRM_BULK_FOLLOW_UPS_ENABLED;delete process.env.CRM_MOBILE_BULK_FOLLOW_UPS_ENABLED;
    const taggedRequest=()=>send("leads",{...auth,method:"POST",headers:{...auth.headers,"Content-Type":"application/json"},body:JSON.stringify({q:"",tag:"Synthetic"})});assert.equal((await taggedRequest()).status,404);process.env.CRM_MOBILE_LEAD_TAG_FILTER_ENABLED="true";assert.equal((await taggedRequest()).status,404);delete process.env.CRM_MOBILE_LEAD_TAG_FILTER_ENABLED;
    assert.equal((await send("lead-teams",auth)).status,404);process.env.CRM_LEAD_TEAM_FILTER_ENABLED="true";process.env.CRM_MOBILE_LEAD_TEAM_FILTER_ENABLED="true";assert.equal((await send("lead-teams",auth)).status,403);role="admin";assert.equal((await (await send("workspace",auth)).json()).teamFilterAvailable,true);assert.equal((await (await send("lead-teams",auth)).json()).teams[0].id,"synthetic-team");leads[0].teamId="synthetic-team";const teamFiltered=await send("leads",{...auth,method:"POST",headers:{...auth.headers,"Content-Type":"application/json"},body:JSON.stringify({q:"",page:1,stage:"New",priority:"Normal",team:"synthetic-team"})});assert.equal(teamFiltered.status,200);const teamData=await teamFiltered.json();assert.equal(teamData.teamFilterAvailable,true);assert.deepEqual(teamData.leads.map(row=>row.id),["owned"]);role="counselor";const teamDenied=await send("leads",{...auth,method:"POST",headers:{...auth.headers,"Content-Type":"application/json"},body:JSON.stringify({q:"",team:"synthetic-team"})});assert.equal(teamDenied.status,403);delete process.env.CRM_LEAD_TEAM_FILTER_ENABLED;delete process.env.CRM_MOBILE_LEAD_TEAM_FILTER_ENABLED;
    process.env.CRM_LEAD_TAG_INDEX_WRITE_ENABLED="true";process.env.CRM_LEAD_TAG_FILTER_ENABLED="true";process.env.CRM_MOBILE_LEAD_TAG_FILTER_ENABLED="true";
    assert.equal((await (await send("workspace",auth)).json()).tagFilterAvailable,true);assert.equal((await taggedRequest()).status,503);tagReady=true;
    const taggedMobile=await taggedRequest();assert.equal(taggedMobile.status,200);const taggedData=await taggedMobile.json();assert.equal(taggedData.tagFilterAvailable,true);assert.equal(taggedData.tag,"Synthetic");assert.deepEqual(taggedData.leads.map(row=>row.id),["owned"]);
    const webLeads=await vite.ssrLoadModule("/app/admin/leads.tsx");const webTagged=await webLeads.loader({request:new Request("https://crm.example.invalid/admin/leads?tag=Synthetic",{headers:{Cookie:cookie}})});assert.equal(webTagged.tagFilter,"Synthetic");assert.deepEqual(webTagged.leads.documents.map(row=>row.$id),["owned"]);
    await assert.rejects(()=>webLeads.loader({request:new Request('https://crm.example.invalid/admin/leads?assigned=other',{headers:{Cookie:cookie}})}),error=>error instanceof Response&&error.status===403);
    const forbiddenOwner=new FormData();forbiddenOwner.set('intent','search');forbiddenOwner.set('assigned','other');await assert.rejects(()=>webLeads.action({request:new Request('https://crm.example.invalid/admin/leads',{method:'POST',headers:{Origin:'https://crm.example.invalid',Cookie:cookie},body:forbiddenOwner})}),error=>error instanceof Response&&error.status===403);
    const taggedForm=new FormData();taggedForm.set("intent","search");taggedForm.set("tag","Synthetic");const webTaggedAction=await webLeads.action({request:new Request("https://crm.example.invalid/admin/leads",{method:"POST",headers:{Origin:"https://crm.example.invalid",Cookie:cookie},body:taggedForm})});assert.equal(webTaggedAction.tagFilter,"Synthetic");assert.deepEqual(webTaggedAction.leads.documents.map(row=>row.$id),["owned"]);
    tagReady=false;delete process.env.CRM_LEAD_TAG_INDEX_WRITE_ENABLED;delete process.env.CRM_LEAD_TAG_FILTER_ENABLED;delete process.env.CRM_MOBILE_LEAD_TAG_FILTER_ENABLED;
    const intakeRequest=(extra={})=>send("leads",{...auth,method:"POST",headers:{...auth.headers,"Content-Type":"application/json"},body:JSON.stringify({q:"",intake:"Autumn 2030",...extra})});
    assert.equal((await intakeRequest()).status,404);process.env.CRM_EDUCATION_PROFILE_ENABLED='true';process.env.CRM_INTAKE_FILTER_ENABLED='true';process.env.CRM_MOBILE_INTAKE_FILTER_ENABLED='true';
    const intakeMobile=await intakeRequest();assert.equal(intakeMobile.status,200);const intakeData=await intakeMobile.json();assert.equal(intakeData.intakeFilterAvailable,true);assert.equal(intakeData.intake,'Autumn 2030');assert.deepEqual(intakeData.leads.map(row=>row.id),['owned']);
    assert.equal((await intakeRequest({tag:'Synthetic'})).status,404);process.env.CRM_MOBILE_LEAD_TAG_FILTER_ENABLED='true';process.env.CRM_LEAD_TAG_FILTER_ENABLED='true';process.env.CRM_LEAD_TAG_INDEX_WRITE_ENABLED='true';tagReady=true;const combined=await intakeRequest({tag:'Synthetic'});assert.equal(combined.status,200);assert.deepEqual((await combined.json()).leads.map(row=>row.id),['owned']);tagReady=false;delete process.env.CRM_MOBILE_LEAD_TAG_FILTER_ENABLED;delete process.env.CRM_LEAD_TAG_FILTER_ENABLED;delete process.env.CRM_LEAD_TAG_INDEX_WRITE_ENABLED;
    const intakeWeb=await webLeads.loader({request:new Request('https://crm.example.invalid/admin/leads?intake=Autumn%202030',{headers:{Cookie:cookie}})});assert.equal(intakeWeb.intakeFilter,'Autumn 2030');assert.deepEqual(intakeWeb.leads.documents.map(row=>row.$id),['owned']);
    const intakeForm=new FormData();intakeForm.set('intent','bulk-update');intakeForm.set('intake','Autumn 2030');intakeForm.set('bulkPriority','Urgent');role='manager';const intakeBulk=await webLeads.action({request:new Request('https://crm.example.invalid/admin/leads',{method:'POST',headers:{Origin:'https://crm.example.invalid',Cookie:cookie},body:intakeForm})});assert.equal(intakeBulk.init.status,400);assert.match(intakeBulk.data.error,/Select between/);role='counselor';
    const permissionRequest=(extra={})=>send("leads",{...auth,method:"POST",headers:{...auth.headers,"Content-Type":"application/json"},body:JSON.stringify({q:"ref:owned",permission:"unknown",...extra})});
    assert.equal((await permissionRequest()).status,404);process.env.CRM_COMMUNICATION_PREFERENCES_ENABLED="true";process.env.CRM_LEAD_PERMISSION_FILTER_ENABLED="true";process.env.CRM_MOBILE_LEAD_PERMISSION_FILTER_ENABLED="true";
    assert.equal((await(await send("workspace",auth)).json()).permissionFilterAvailable,true);const permissionResponse=await permissionRequest();assert.equal(permissionResponse.status,200,await permissionResponse.clone().text());const permissionData=await permissionResponse.json();assert.equal(permissionData.permissionFilterAvailable,true);assert.equal(permissionData.permission,"unknown");assert.deepEqual(permissionData.leads.map(row=>row.id),["owned"]);
    const webPermission=await webLeads.loader({request:new Request('https://crm.example.invalid/admin/leads?permission=unknown&q=ref%3Aowned',{headers:{Cookie:cookie}})});assert.equal(webPermission.permissionFilter,'unknown');assert.deepEqual(webPermission.leads.documents.map(row=>row.$id),['owned']);
    delete process.env.CRM_COMMUNICATION_PREFERENCES_ENABLED;delete process.env.CRM_LEAD_PERMISSION_FILTER_ENABLED;delete process.env.CRM_MOBILE_LEAD_PERMISSION_FILTER_ENABLED;
    delete process.env.CRM_EDUCATION_PROFILE_ENABLED;delete process.env.CRM_INTAKE_FILTER_ENABLED;delete process.env.CRM_MOBILE_INTAKE_FILTER_ENABLED;
    assert.equal((await send('appointment-week?date=2020-01-01',auth)).status,404);process.env.CRM_APPOINTMENT_WEEK_ENABLED='true';process.env.CRM_MOBILE_APPOINTMENT_WEEK_ENABLED='true';
    assert.equal((await(await send('appointments',auth)).json()).weekAvailable,true);const weekly=await send('appointment-week?date=2020-01-01',auth);assert.equal(weekly.status,200);assert.equal((await weekly.json()).appointments[0].id,'appointment');assert.equal((await send('appointment-week?date=2020-02-30',auth)).status,400);
    assert.equal((await send('appointment-week?date=2020-01-01&scope=all',auth)).status,403);const oldWeekRole=role;role='manager';appointments[0].owner='other';leads[0].owner='other';const managerWeek=await send('appointment-week?date=2020-01-01&scope=all',auth);assert.equal(managerWeek.status,200);assert.equal((await managerWeek.json()).appointments[0].id,'appointment');appointments[0].owner='staff';leads[0].owner='staff';role=oldWeekRole;
    const weekRoute=await vite.ssrLoadModule('/app/admin/appointment-week.tsx');const weekWeb=await weekRoute.loader({request:new Request('https://crm.example.invalid/admin/appointments/week?date=2020-01-01',{headers:{Cookie:cookie}}),params:{}});assert.equal(weekWeb.appointments[0].id,'appointment');
    role='manager';managerScope='team';leads[0].teamId='synthetic-team';const teamWeekWeb=await weekRoute.loader({request:new Request('https://crm.example.invalid/admin/appointments/week?date=2020-01-01',{headers:{Cookie:cookie}}),params:{}});assert.equal(teamWeekWeb.scope,'team');assert.equal(teamWeekWeb.appointments[0].id,'appointment');assert.equal((await send('appointment-week?date=2020-01-01',auth)).status,403);
    assert.equal((await send('team-appointment-week?date=2020-01-01',auth)).status,404);assert.equal((await send('session',credentials)).status,403);revoked=false;process.env.CRM_MOBILE_TEAM_CALENDAR_ENABLED='true';process.env.CRM_CASE_TRACKING_ENABLED='true';process.env.CRM_MOBILE_TEAM_CASE_TRACKING_ENABLED='true';process.env.CRM_CASE_FOLLOWUPS_ENABLED='true';process.env.CRM_MOBILE_TEAM_CASE_FOLLOWUPS_ENABLED='true';process.env.CRM_MOBILE_TEAM_CASE_TASK_ACTIONS_ENABLED='true';const teamLogin=await send('session',credentials);const teamSession=await teamLogin.json();assert.equal(teamSession.teamCalendarOnly,true);assert.equal(teamSession.teamCaseTrackingAvailable,true);assert.equal(teamSession.teamCaseFollowUpsAvailable,true);assert.equal(teamSession.teamCaseTaskActionsAvailable,true);
    // Team reviewers receive only current case notices in their active team.
    const reviewList=()=>send('team-case-review-reminders',auth);
    const reviewRead=id=>send('team-case-review-read?id='+id,{...auth,method:'POST'});
    assert.equal((await reviewList()).status,404);
    process.env.CRM_CASE_REMINDER_OFFSETS_ENABLED='true';process.env.CRM_TEAM_CASE_REVIEW_ENABLED='true';
    assert.equal((await reviewList()).status,404);
    process.env.CRM_MOBILE_TEAM_CASE_REVIEW_ENABLED='true';
    assert.equal((await(await send('session',credentials)).json()).teamCaseReviewAvailable,true);
    const originalCase={...cases[0]},originalOwner=leads[0].owner;
    const reviewDeadline=new Date(Date.now()+3600000).toISOString();
    Object.assign(cases[0],{owner:'assignment-target',deadline:reviewDeadline,reminderReviewer:'staff',reminderOffsets:'1440'});leads[0].owner='assignment-target';
    const savedReviewNotices=notifications.splice(0);
    const teamNotice={$id:'team-review-notice',recipient:'staff',entityId:'owned',kind:'case-review',sourceId:'case',sourceVersion:cases[0].version,dueAt:new Date(Date.parse(reviewDeadline)-86400000).toISOString(),reminderOffset:'1440',read:false,title:'Stored private title',body:'Stored private body'};
    notifications.push(teamNotice,{...teamNotice,$id:'team-other-kind',kind:'task'}, {...teamNotice,$id:'team-other-recipient',recipient:'other'});
    const teamInbox=await reviewList();assert.equal(teamInbox.status,200);assert.match(teamInbox.headers.get('Cache-Control'),/no-store/);
    assert.deepEqual((await teamInbox.json()).reminders.map(row=>row.id),['team-review-notice']);
    const scopedSeek=()=>send('team-case-review-reminders?after=previous&seek=unread',auth);
    assert.deepEqual(await (await scopedSeek()).json(),{unreadPage:{after:'previous',outcome:'found'}});
    assert.equal((await send('reminders?after=previous&seek=unread',auth)).status,403);
    assert.equal((await reviewRead('team-other-kind')).status,403);assert.equal((await reviewRead('team-other-recipient')).status,403);
    leads[0].teamId='other-team';assert.deepEqual((await(await reviewList()).json()).reminders,[]);assert.equal((await reviewRead('team-review-notice')).status,409);leads[0].teamId='synthetic-team';
    assert.equal((await reviewRead('team-review-notice')).status,204);assert.equal(teamNotice.read,true);
    assert.deepEqual(await (await scopedSeek()).json(),{unreadPage:{after:'previous',outcome:'end'}});
    managerScope='global';assert.equal((await scopedSeek()).status,403);assert.equal((await reviewList()).status,403);managerScope='team';role='counselor';assert.equal((await reviewList()).status,403);role='manager';
    active=false;assert.equal((await reviewList()).status,403);active=true;
    notifications.splice(0,notifications.length,...savedReviewNotices);Object.assign(cases[0],originalCase);delete cases[0].reminderReviewer;delete cases[0].reminderOffsets;leads[0].owner=originalOwner;
    delete process.env.CRM_CASE_REMINDER_OFFSETS_ENABLED;delete process.env.CRM_TEAM_CASE_REVIEW_ENABLED;delete process.env.CRM_MOBILE_TEAM_CASE_REVIEW_ENABLED;
    assert.equal((await send('team-document-expiry-review',auth)).status,404);process.env.CRM_DOCUMENT_EXPIRY_REVIEW_ENABLED='true';process.env.CRM_DOCUMENT_VERSIONING_ENABLED='true';process.env.CRM_TEAM_DOCUMENT_EXPIRY_REVIEW_ENABLED='true';process.env.CRM_MOBILE_DOCUMENT_EXPIRY_REVIEW_ENABLED='true';process.env.CRM_MOBILE_TEAM_DOCUMENT_EXPIRY_REVIEW_ENABLED='true';const oldDocumentExpiry=reviewRecord.expiresAt;reviewRecord.expiresAt=new Date(Date.now()+86400000).toISOString();const expiryLogin=await send('session',credentials);assert.equal((await expiryLogin.json()).teamDocumentExpiryAvailable,true);const teamExpiry=await send('team-document-expiry-review',auth);assert.equal(teamExpiry.status,200);assert.match(teamExpiry.headers.get('Cache-Control'),/no-store/);assert.equal((await teamExpiry.json()).items[0].id,'passport');const teamExpiryWeb=await vite.ssrLoadModule('/app/admin/document-expiry-review.tsx'),teamExpiryPage=await teamExpiryWeb.loader({request:new Request('https://crm.example.invalid/admin/document-expiry',{headers:{Cookie:cookie}})});assert.equal(teamExpiryPage.data.items[0].id,'passport');assert.match(teamExpiryPage.init.headers['Cache-Control'],/no-store/);const expiryActivityKeys=new Set(activities.keys()),teamExpirySnapshot={...reviewRecord},teamExpiryDay=new Date(Date.parse(reviewRecord.expiresAt)+18000000).toISOString().slice(0,10);const expiryUpdate=(body)=>send('team-document-expiry-update?id=owned',{method:'POST',headers:{...auth.headers,'Content-Type':'application/json'},body:JSON.stringify(body)});const expiryInput={documentId:'passport',status:'Needs replacement',expiryDay:teamExpiryDay,expectedExpiryDay:teamExpiryDay,reviewVersion:reviewRecord.reviewVersion};assert.equal((await expiryUpdate(expiryInput)).status,404);process.env.CRM_MOBILE_TEAM_DOCUMENT_EXPIRY_UPDATE_ENABLED='true';assert.equal((await(await send('session',credentials)).json()).teamDocumentExpiryUpdateAvailable,true);assert.equal((await expiryUpdate({...expiryInput,reviewVersion:expiryInput.reviewVersion+1})).status,409);assert.equal((await expiryUpdate({...expiryInput,expectedExpiryDay:'invalid'})).status,400);assert.equal((await expiryUpdate(expiryInput)).status,200);assert.equal(reviewRecord.status,'Needs replacement');assert.equal((await expiryUpdate(expiryInput)).status,409);Object.assign(reviewRecord,teamExpirySnapshot);for(const key of activities.keys())if(!expiryActivityKeys.has(key))activities.delete(key);delete process.env.CRM_MOBILE_TEAM_DOCUMENT_EXPIRY_UPDATE_ENABLED;assert.equal((await send('document-expiry-review',auth)).status,403);leads[0].teamId='other-team';assert.deepEqual((await(await send('team-document-expiry-review',auth)).json()).items,[]);leads[0].teamId='synthetic-team';role='counselor';assert.equal((await send('team-document-expiry-review',auth)).status,403);role='manager';reviewRecord.expiresAt=oldDocumentExpiry;delete process.env.CRM_DOCUMENT_EXPIRY_REVIEW_ENABLED;delete process.env.CRM_DOCUMENT_VERSIONING_ENABLED;delete process.env.CRM_TEAM_DOCUMENT_EXPIRY_REVIEW_ENABLED;delete process.env.CRM_MOBILE_DOCUMENT_EXPIRY_REVIEW_ENABLED;delete process.env.CRM_MOBILE_TEAM_DOCUMENT_EXPIRY_REVIEW_ENABLED;
    const teamMobile=await send('team-appointment-week?date=2020-01-01',auth);assert.equal(teamMobile.status,200);assert.equal((await teamMobile.json()).appointments[0].id,'appointment');const teamDetail=await send('team-appointment-detail?id=appointment',auth);assert.equal(teamDetail.status,200);assert.ok(!(await teamDetail.text()).includes('private appointment notes'));assert.equal((await send('workspace',auth)).status,403);
    assert.equal((await send('lost-reason-report?team=1',auth)).status,404);
    process.env.CRM_LEAD_QUALIFICATION_ENABLED='true';process.env.CRM_LOST_REASON_REPORT_ENABLED='true';process.env.CRM_MOBILE_LOST_REASON_REPORT_ENABLED='true';
    assert.equal((await send('lost-reason-report?team=1',auth)).status,404);process.env.CRM_MOBILE_TEAM_LOST_REASON_REPORT_ENABLED='true';
    const teamReportLogin=await send('session',credentials);assert.equal((await teamReportLogin.json()).teamLostReasonReportAvailable,true);
    const teamLost=await send('lost-reason-report?team=1',auth);assert.equal(teamLost.status,200);const teamLoss=await teamLost.json();assert.equal(teamLoss.teamScoped,true);
    const teamQuarter=await (await send('lost-reason-report?team=1&months=3',auth)).json();
    assert.equal(teamQuarter.coverage.months,3);assert.equal(teamQuarter.teamScoped,true);
    assert.notEqual(teamQuarter.snapshot,teamLoss.snapshot);
    assert.equal((await send('lost-reason-report?team=1&months=4',auth)).status,400);const lostEventCount=events.length,lostActivityKeys=new Set(activities.keys());process.env.CRM_LOST_REASON_EXPORT_ENABLED='true';const lostExport=await send('lost-reason-export?team=1',auth);assert.equal(lostExport.status,200);assert.match((await lostExport.json()).csv,/Structured reason/);delete process.env.CRM_LOST_REASON_EXPORT_ENABLED;events.splice(lostEventCount);for(const id of activities.keys())if(!lostActivityKeys.has(id))activities.delete(id);
    assert.equal((await send('lost-reason-report',auth)).status,403);managerScope='global';assert.equal((await send('lost-reason-report?team=1',auth)).status,403);managerScope='team';
    delete process.env.CRM_LEAD_QUALIFICATION_ENABLED;delete process.env.CRM_LOST_REASON_REPORT_ENABLED;delete process.env.CRM_MOBILE_LOST_REASON_REPORT_ENABLED;delete process.env.CRM_MOBILE_TEAM_LOST_REASON_REPORT_ENABLED;
    const teamTrackingWeb=await vite.ssrLoadModule('/app/admin/case-tracking.tsx');const teamTrackingWebData=await teamTrackingWeb.loader({request:new Request('https://crm.example.invalid/admin/applications/case/tracking',{headers:{Cookie:cookie}}),params:{id:'case'}});assert.equal(teamTrackingWebData.teamMode,true);
    const teamCases=await send('team-case-list',auth);assert.equal(teamCases.status,200);assert.equal((await teamCases.json()).applications[0].id,'case');process.env.CRM_MOBILE_CASE_TRACKING_ENABLED='true';assert.equal((await send('case-tracking?id=case',auth)).status,403);delete process.env.CRM_MOBILE_CASE_TRACKING_ENABLED;const teamCaseData=await send('team-case-tracking?id=case',auth);assert.equal(teamCaseData.status,200);const teamTrackingPayload={caseVersion:cases[0].version,version:0,value:{reference:'Synthetic team reference',conditions:'',decision:'',nextAction:''}};const teamSave=await send('team-case-tracking?id=case',{method:'PATCH',headers:{...auth.headers,'Content-Type':'application/json'},body:JSON.stringify(teamTrackingPayload)});assert.equal(teamSave.status,200);
    const teamCaseFollowUps=await send('team-case-followups?id=case',auth);assert.equal(teamCaseFollowUps.status,200);const teamFollowUpForm=await teamCaseFollowUps.json();const teamFollowUpInput={caseVersion:teamFollowUpForm.caseVersion,submissionId:teamFollowUpForm.submissionId,title:'Synthetic case task',dueAt:'2030-01-01T10:00:00Z'};const teamFollowUpPost=()=>send('team-case-followups?id=case',{method:'POST',headers:{...auth.headers,'Content-Type':'application/json'},body:JSON.stringify(teamFollowUpInput)});const teamCreated=await teamFollowUpPost();assert.equal(teamCreated.status,200);const teamTask=await teamCreated.json();assert.equal((await teamFollowUpPost()).status,200);assert.equal((await(await send('team-case-followups?id=case',auth)).json()).tasks[0].id,teamTask.id);process.env.CRM_MOBILE_CASE_FOLLOWUPS_ENABLED='true';assert.equal((await send('case-followups?id=case',auth)).status,403);delete process.env.CRM_MOBILE_CASE_FOLLOWUPS_ENABLED;
    process.env.CRM_NEXT_ACTION_ENABLED='true';const teamReviewRoute=await vite.ssrLoadModule('/app/admin/team-lead-followups.tsx');const routeTask={$id:'team-review-task',leadId:'owned',owner:'staff',title:'Synthetic review',status:'Open',dueAt:'2030-01-01T10:00:00Z',outcome:'private',version:1};tasks.push(routeTask);const teamReviewUrl='https://crm.example.invalid/admin/leads/owned/team-follow-ups';const reviewPage=await teamReviewRoute.loader({request:new Request(teamReviewUrl,{headers:{Cookie:cookie}}),params:{id:'owned'}});assert.ok(reviewPage.data.tasks.some(row=>row.id===routeTask.$id));assert.doesNotMatch(JSON.stringify(reviewPage.data),/private/);const reviewPost=async(changes,id='owned',origin='https://crm.example.invalid')=>{const body=new FormData();for(const [key,value] of Object.entries(changes))body.set(key,String(value));return teamReviewRoute.action({request:new Request(`https://crm.example.invalid/admin/leads/${id}/team-follow-ups`,{method:'POST',headers:{Cookie:cookie,Origin:origin},body}),params:{id}});};const reviewChange={id:routeTask.$id,version:1,intent:'reschedule',outcome:'Synthetic',dueAt:'2030-01-02T10:00:00Z'};assert.equal((await reviewPost({...reviewChange,version:2})).init.status,409);assert.equal((await reviewPost(reviewChange)).success,true);assert.equal(routeTask.version,2);await assert.rejects(()=>reviewPost({...reviewChange,version:2},'foreign'),error=>error.status===404);await assert.rejects(()=>reviewPost({...reviewChange,version:2},'owned','https://foreign.example.invalid'),error=>error.status===403);tasks.splice(tasks.findIndex(row=>row.$id===routeTask.$id),1);for(const [id,row] of activities)if(row.entityId==='owned'&&row.event==='Follow-up rescheduled')activities.delete(id);events.splice(0,events.length,...events.filter(row=>row.event!=='Follow-up change requested'));delete process.env.CRM_NEXT_ACTION_ENABLED;
    const teamTaskUrl='team-case-task?id=case&task='+teamTask.id;const teamTaskDetail=await send(teamTaskUrl,auth);assert.equal(teamTaskDetail.status,200);const teamTaskData=await teamTaskDetail.json();assert.equal(teamTaskData.writable,true);assert.equal(teamTaskData.outcome,undefined);const teamTaskInput={caseVersion:teamTaskData.caseVersion,version:teamTaskData.version,intent:'complete',outcome:'Synthetic completion',dueAt:''};const changeTeamTask=body=>send(teamTaskUrl,{method:'PATCH',headers:{...auth.headers,'Content-Type':'application/json'},body:JSON.stringify(body)});assert.equal((await changeTeamTask({...teamTaskInput,caseVersion:teamTaskData.caseVersion+1})).status,409);assert.equal((await changeTeamTask(teamTaskInput)).status,200);assert.equal((await changeTeamTask(teamTaskInput)).status,409);
    leads[0].teamId='other-team';assert.equal((await send('team-appointment-detail?id=appointment',auth)).status,404);assert.equal((await send('team-case-tracking?id=case',auth)).status,404);assert.equal((await send('team-case-followups?id=case',auth)).status,404);assert.equal((await send(teamTaskUrl,auth)).status,404);leads[0].teamId='synthetic-team';active=false;assert.equal((await send('team-appointment-week?date=2020-01-01',auth)).status,403);active=true;role='counselor';assert.equal((await send('team-appointment-detail?id=appointment',auth)).status,403);assert.equal((await send('team-case-list',auth)).status,403);assert.equal((await send(teamTaskUrl,auth)).status,403);role='manager';tasks.splice(tasks.findIndex(row=>row.$id===teamTask.id),1);activities.delete(teamTask.id);caseTracking.clear();for(const [id,row] of activities)if(['Application tracking changed','Follow-up completed'].includes(row.event))activities.delete(id);events.splice(0,events.length,...events.filter(row=>!['Application tracking change requested','Follow-up creation requested','Follow-up change requested'].includes(row.event)));delete process.env.CRM_MOBILE_TEAM_CASE_TASK_ACTIONS_ENABLED;delete process.env.CRM_CASE_FOLLOWUPS_ENABLED;delete process.env.CRM_MOBILE_TEAM_CASE_FOLLOWUPS_ENABLED;delete process.env.CRM_CASE_TRACKING_ENABLED;delete process.env.CRM_MOBILE_TEAM_CASE_TRACKING_ENABLED;delete process.env.CRM_MOBILE_TEAM_CALENDAR_ENABLED;delete leads[0].teamId;managerScope='';role=oldWeekRole;
    leads[0].owner='other';assert.equal((await(await send('appointment-week?date=2020-01-01',auth)).json()).appointments.length,0);leads[0].owner='staff';delete process.env.CRM_APPOINTMENT_WEEK_ENABLED;delete process.env.CRM_MOBILE_APPOINTMENT_WEEK_ENABLED;
    assert.equal((await send("appointment-calendar?id=appointment",auth)).status,404);process.env.CRM_APPOINTMENT_CALENDAR_ENABLED="true";process.env.CRM_MOBILE_APPOINTMENT_CALENDAR_ENABLED="true";
    const appointmentDetails=await (await send("appointment?id=appointment",auth)).json();assert.equal(appointmentDetails.calendarFileAvailable,true);const calendarResponse=await send("appointment-calendar?id=appointment",auth);assert.equal(calendarResponse.status,200);const calendarData=await calendarResponse.json();assert.match(calendarData.calendar,/^BEGIN:VCALENDAR/);assert.ok(!calendarData.calendar.includes("private appointment notes"));
    const calendarRoute=await vite.ssrLoadModule("/app/admin/appointment-calendar.ts");const webCalendar=await calendarRoute.loader({request:new Request("https://crm.example.invalid/admin/appointments/appointment/calendar.ics",{headers:{Cookie:cookie}}),params:{id:"appointment"}});assert.equal(webCalendar.headers.get("Content-Type"),"text/calendar; charset=utf-8");assert.match(await webCalendar.text(),/^BEGIN:VCALENDAR/);appointments[0].owner="other";assert.equal((await send("appointment-calendar?id=appointment",auth)).status,403);appointments[0].owner="staff";delete process.env.CRM_APPOINTMENT_CALENDAR_ENABLED;delete process.env.CRM_MOBILE_APPOINTMENT_CALENDAR_ENABLED;
    assert.equal((await send("offline-follow-up?id=task",{...auth,method:"POST",headers:{...auth.headers,"Content-Type":"application/json"},body:"{}"})).status,404);process.env.CRM_OFFLINE_FOLLOW_UP_ENABLED="true";const offlineTask={$id:"offline-task",leadId:"owned",owner:"staff",title:"Synthetic offline follow-up",status:"Open",dueAt:"2030-01-01T10:00:00.000Z",outcome:"",version:1};tasks.push(offlineTask);const offlineWorkspace=await (await send("workspace?offlineFollowUps=1",auth)).json();const offlineForm=offlineWorkspace.offlineFollowUps.forms.find(item=>item.taskId==="offline-task");assert.equal(offlineForm.version,1);const offlineBody={submissionId:offlineForm.submissionId,version:1,intent:"complete",outcome:"Synthetic outcome"};const offlineRequest=()=>send("offline-follow-up?id=offline-task",{...auth,method:"POST",headers:{...auth.headers,"Content-Type":"application/json"},body:JSON.stringify(offlineBody)});assert.equal((await offlineRequest()).status,200);assert.equal((await offlineRequest()).status,200);assert.equal(offlineTask.status,"Completed");assert.equal(offlineTask.version,2);tasks.splice(tasks.indexOf(offlineTask),1);for(const [id,row] of activities)if(row.event==="Offline follow-up changed")activities.delete(id);events.splice(0,events.length,...events.filter(row=>row.event!=="Offline follow-up change requested"));delete process.env.CRM_OFFLINE_FOLLOW_UP_ENABLED;
    assert.equal((await send('offline-create-follow-up?id=owned',{...auth,method:'POST',headers:{...auth.headers,'Content-Type':'application/json'},body:'{}'})).status,404);process.env.CRM_OFFLINE_FOLLOW_UP_CREATE_ENABLED='true';const offlineCreationWorkspace=await (await send('workspace?offlineCreateFollowUps=1',auth)).json();const offlineCreationForm=offlineCreationWorkspace.offlineCreateFollowUps.forms.find(item=>item.leadId==='owned');assert.ok(offlineCreationForm);const offlineCreate={submissionId:offlineCreationForm.submissionId,leadVersion:offlineCreationForm.leadVersion,title:'Synthetic offline creation',dueAt:'2031-01-01T10:00:00+05:00'},sendCreation=body=>send('offline-create-follow-up?id=owned',{...auth,method:'POST',headers:{...auth.headers,'Content-Type':'application/json'},body:JSON.stringify(body)});assert.equal((await sendCreation({...offlineCreate,leadVersion:offlineCreate.leadVersion+1})).status,409);const offlineCreated=await sendCreation(offlineCreate);assert.equal(offlineCreated.status,200);const offlineCreatedTask=await offlineCreated.json();assert.equal((await sendCreation(offlineCreate)).status,200);assert.equal(tasks.filter(item=>item.$id===offlineCreatedTask.id).length,1);assert.equal((await sendCreation({...offlineCreate,title:'Different'})).status,409);tasks.splice(tasks.findIndex(item=>item.$id===offlineCreatedTask.id),1);activities.delete(offlineCreatedTask.id);events.splice(0,events.length,...events.filter(row=>!String(row.event).startsWith('Follow-up creation')));delete process.env.CRM_OFFLINE_FOLLOW_UP_CREATE_ENABLED;

    assert.equal((await send("lead-education-profile?id=owned",auth)).status,404);process.env.CRM_EDUCATION_PROFILE_ENABLED="true";process.env.CRM_MOBILE_EDUCATION_PROFILE_ENABLED="true";assert.equal((await (await send("lead?id=owned",auth)).json()).educationProfileAvailable,true);const education=await send("lead-education-profile?id=owned",auth);assert.equal(education.status,200);assert.equal((await education.json()).value.scholarship,"unknown");assert.equal((await send("lead-education-profile?id=foreign",auth)).status,403);assert.equal((await send("lead-education-profile?id=owned",{...auth,method:"PATCH",headers:{...auth.headers,"Content-Type":"application/json"},body:JSON.stringify({extra:true})})).status,400);delete process.env.CRM_EDUCATION_PROFILE_ENABLED;delete process.env.CRM_MOBILE_EDUCATION_PROFILE_ENABLED;
    assert.equal((await send('next-action?id=owned',auth)).status,404);process.env.CRM_NEXT_ACTION_ENABLED='true';process.env.CRM_MOBILE_NEXT_ACTION_ENABLED='true';assert.equal((await (await send('lead?id=owned',auth)).json()).nextActionAvailable,true);const nextAction=await send('next-action?id=owned',auth);assert.equal(nextAction.status,200);assert.match(nextAction.headers.get('Cache-Control'),/no-store/);assert.equal((await nextAction.json()).result.status,'action');assert.equal((await send('next-action?id=foreign',auth)).status,403);assert.equal((await send('next-action?id=owned',{...auth,method:'PATCH',headers:{...auth.headers,'Content-Type':'application/json'},body:JSON.stringify({active:true,reason:'Synthetic',expiresAt:'2099-01-01T00:00:00Z',version:0})})).status,403);process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED='true';const savedNextFollowUp=leads[0].nextFollowUp;leads[0].nextFollowUp='';const blockedFollowUp=await send('follow-up?id=task',{method:'PATCH',headers:{...auth.headers,'Content-Type':'application/json'},body:JSON.stringify({version:tasks[0].version,intent:'complete',outcome:'Synthetic'})});assert.equal(blockedFollowUp.status,400);assert.match((await blockedFollowUp.json()).error,/Schedule another follow-up/);assert.equal(tasks[0].status,'Open');const staleMobileTask={$id:'stale-mobile-task',leadId:'owned',owner:'other',title:'Private synthetic',status:'Open',dueAt:'2099-01-01T00:00:00Z',version:1,outcome:'Private outcome'};tasks.push(staleMobileTask);const taskReview=await (await send('follow-up-history?leadId=owned&status=Open',auth)).json();assert.equal(taskReview.hiddenAssignments,true);assert.equal(taskReview.tasks.some(task=>task.id===staleMobileTask.$id),false);assert.equal(JSON.stringify(taskReview).includes('Private synthetic'),false);role='manager';const managerTaskReview=await (await send('follow-up-history?leadId=owned&status=Open',auth)).json();assert.ok(managerTaskReview.tasks.some(task=>task.id===staleMobileTask.$id));const repairTaskList=await(await send('next-action-task-repair?id=owned&page=1',auth)).json();assert.ok(repairTaskList.tasks.some(task=>task.id===staleMobileTask.$id));const taskRepairBody={taskId:staleMobileTask.$id,taskVersion:1,leadVersion:repairTaskList.leadVersion,reason:'Synthetic repair'};const webTaskRepairRoute=await vite.ssrLoadModule('/app/admin/tasks.tsx'),webTaskRepairForm=new FormData();for(const [key,value] of Object.entries({intent:'repair-assignment',id:staleMobileTask.$id,version:'2',leadId:'owned',leadVersion:String(repairTaskList.leadVersion),reason:'Synthetic repair'}))webTaskRepairForm.set(key,value);const webTaskRepair=await webTaskRepairRoute.action({request:new Request('https://crm.example.invalid/admin/tasks?leadId=owned',{method:'POST',headers:{Cookie:cookie,Origin:'https://crm.example.invalid'},body:webTaskRepairForm})});assert.equal(webTaskRepair.init.status,409);assert.equal(webTaskRepair.data.reload,true);const taskRepair=body=>send('next-action-task-repair?id=owned',{...auth,method:'POST',headers:{...auth.headers,'Content-Type':'application/json'},body:JSON.stringify(body)});assert.equal((await taskRepair({...taskRepairBody,leadVersion:taskRepairBody.leadVersion+1})).status,409);assert.equal((await taskRepair(taskRepairBody)).status,200);assert.equal((await taskRepair(taskRepairBody)).status,409);assert.equal(staleMobileTask.owner,'staff');role='counselor';assert.equal((await send('next-action-task-repair?id=owned',auth)).status,403);tasks.splice(tasks.indexOf(staleMobileTask),1);for(const [id,row] of activities)if(row.event==='Follow-up assignment repaired')activities.delete(id);events.splice(0,events.length,...events.filter(row=>row.event!=='Follow-up assignment repair requested'));const appointmentReviewRoute=await vite.ssrLoadModule('/app/admin/lead-appointments.tsx'),appointmentReview=await appointmentReviewRoute.loader({request:new Request('https://crm.example.invalid/admin/leads/owned/appointments',{headers:{Cookie:cookie}}),params:{id:'owned'}});assert.equal(appointmentReview.data.lead.id,'owned');assert.match(appointmentReview.init.headers['Cache-Control'],/no-store/);await assert.rejects(()=>appointmentReviewRoute.loader({request:new Request('https://crm.example.invalid/admin/leads/foreign/appointments',{headers:{Cookie:cookie}}),params:{id:'foreign'}}),error=>error.status===403);const taskRoute=await vite.ssrLoadModule('/app/admin/tasks.tsx'),leadReviewWithoutDelegation=await taskRoute.loader({request:new Request('https://crm.example.invalid/admin/tasks?leadId=owned',{headers:{Cookie:cookie}})});assert.equal(leadReviewWithoutDelegation.reviewLead.id,'owned');assert.equal(leadReviewWithoutDelegation.delegationEnabled,false);await assert.rejects(()=>taskRoute.loader({request:new Request('https://crm.example.invalid/admin/tasks?leadId=foreign',{headers:{Cookie:cookie}})}),error=>error.status===403);const policyTaskForm=new FormData();for(const [key,value] of Object.entries({id:'task',version:String(tasks[0].version),intent:'complete',outcome:'Synthetic'}))policyTaskForm.set(key,value);const blockedWeb=await taskRoute.action({request:new Request('https://crm.example.invalid/admin/tasks',{method:'POST',headers:{Cookie:cookie,Origin:'https://crm.example.invalid'},body:policyTaskForm})});assert.equal(blockedWeb.init.status,400);assert.match(blockedWeb.data.error,/Schedule another follow-up/);leads[0].nextFollowUp=savedNextFollowUp;delete process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED;assert.equal((await send('next-action-review',auth)).status,403);role='manager';const repairFixture={$id:'repair-fixture',leadId:'owned',owner:'other',title:'Synthetic repair',status:'Booked',startsAt:'2099-01-01T10:00:00Z',endsAt:'2099-01-01T11:00:00Z',version:1};appointments.push(repairFixture);const repairPage=await send('next-action-appointment-repair?id=owned',auth);assert.equal(repairPage.status,200);assert.ok((await repairPage.json()).stale.some(row=>row.id===repairFixture.$id));const repairBody={appointmentId:repairFixture.$id,appointmentVersion:1,leadVersion:leads[0].version,reason:'Synthetic'};const repairWeb=await vite.ssrLoadModule('/app/admin/lead-appointments.tsx');const repairForm=new FormData();for(const [key,value] of Object.entries({...repairBody,appointmentVersion:2}))repairForm.set(key,String(value));const repairWebResult=await repairWeb.action({request:new Request('https://crm.example.invalid/admin/leads/owned/appointments',{method:'POST',headers:{Cookie:cookie,Origin:'https://crm.example.invalid'},body:repairForm}),params:{id:'owned'}});assert.equal(repairWebResult.init.status,409);const repairPost=body=>send('next-action-appointment-repair?id=owned',{method:'POST',headers:{...auth.headers,'Content-Type':'application/json'},body:JSON.stringify(body)});assert.equal((await repairPost({...repairBody,appointmentVersion:2})).status,409);assert.equal((await repairPost(repairBody)).status,200);assert.equal(repairFixture.owner,'staff');appointments.splice(appointments.findIndex(row=>row.$id===repairFixture.$id),1);for(const [id,row] of activities)if(row.event==='Appointment assignment repaired')activities.delete(id);events.splice(0,events.length,...events.filter(row=>row.event!=='Appointment assignment repair requested'));const actionReview=await send('next-action-review',auth);assert.equal(actionReview.status,200);assert.match(actionReview.headers.get('Cache-Control'),/no-store/);assert.ok(Array.isArray((await actionReview.json()).items));const reviewRoute=await vite.ssrLoadModule('/app/admin/next-action-review.tsx'),reviewWeb=await reviewRoute.loader({request:new Request('https://crm.example.invalid/admin/next-action-review',{headers:{Cookie:cookie}})});assert.match(reviewWeb.init.headers['Cache-Control'],/no-store/);role='counselor';delete process.env.CRM_NEXT_ACTION_ENABLED;delete process.env.CRM_MOBILE_NEXT_ACTION_ENABLED;
    assert.equal((await send("lead-communication?id=owned",auth)).status,404);process.env.CRM_COMMUNICATION_PREFERENCES_ENABLED="true";process.env.CRM_MOBILE_COMMUNICATION_PREFERENCES_ENABLED="true";assert.equal((await (await send("lead?id=owned",auth)).json()).communicationAvailable,true);const communication=await send("lead-communication?id=owned",auth);assert.equal(communication.status,200);assert.equal((await communication.json()).value.permission,"unknown");assert.equal((await send("lead-communication?id=foreign",auth)).status,403);assert.equal((await send("lead-communication?id=owned",{...auth,method:"PATCH",headers:{...auth.headers,"Content-Type":"application/json"},body:JSON.stringify({extra:true})})).status,400);delete process.env.CRM_COMMUNICATION_PREFERENCES_ENABLED;delete process.env.CRM_MOBILE_COMMUNICATION_PREFERENCES_ENABLED;
    assert.equal((await send("lead-custom-fields?id=owned",auth)).status,404);process.env.CRM_CUSTOM_FIELDS_ENABLED="true";process.env.CRM_MOBILE_CUSTOM_FIELDS_ENABLED="true";assert.equal((await (await send("lead?id=owned",auth)).json()).customFieldsAvailable,true);const custom=await send("lead-custom-fields?id=owned",auth);assert.equal(custom.status,200);assert.deepEqual((await custom.json()).fields,[]);assert.equal((await send("lead-custom-fields?id=foreign",auth)).status,403);assert.equal((await send("lead-custom-fields?id=owned",{...auth,method:"PATCH",headers:{...auth.headers,"Content-Type":"application/json"},body:JSON.stringify({extra:true})})).status,400);assert.equal((await send('custom-field-settings',auth)).status,404);process.env.CRM_MOBILE_CUSTOM_FIELD_SETTINGS_ENABLED='true';assert.equal((await send('custom-field-settings',auth)).status,403);role='manager';const fieldDirectory=await send('custom-field-settings',auth);assert.equal(fieldDirectory.status,200);const settingsBody=await fieldDirectory.json();assert.equal(settingsBody.createWithStages,true);assert.deepEqual(settingsBody.stages.filter(value=>value.toLowerCase()==='converted'),['Converted']);assert.equal((await(await send('workspace',auth)).json()).customFieldSettingsAvailable,true);const invalidField=await send('custom-field-settings',{...auth,method:'POST',headers:{...auth.headers,'Content-Type':'application/json'},body:JSON.stringify({action:'edit'})});assert.equal(invalidField.status,400);role='counselor';delete process.env.CRM_MOBILE_CUSTOM_FIELD_SETTINGS_ENABLED;delete process.env.CRM_CUSTOM_FIELDS_ENABLED;delete process.env.CRM_MOBILE_CUSTOM_FIELDS_ENABLED;
    process.env.CRM_OFFICE_CURRENCY='PKR';
    assert.equal((await send('finance?month=2030-01')).status,401);
    assert.equal((await send('finance?month=2030-01',auth)).status,403);
    role='owner';assert.equal((await send('finance?month=2030-01',auth)).status,409);
    assert.equal((await send('finance-year?year=2030',auth)).status,409);
    const currencyAware={headers:{...auth.headers,'X-CRM-Finance-Client':'currency-aware-v1'}};
    const currencyReport=await send('finance?month=2037-03',currencyAware);assert.equal(currencyReport.status,200);assert.equal((await currencyReport.json()).currency,'PKR');
    const staleCurrencyPost={method:'POST',headers:{...currencyAware.headers,'Content-Type':'application/json'},body:JSON.stringify({intent:'budget',month:'2037-03',amount:'10',version:'0'})};
    assert.equal((await send('finance',staleCurrencyPost)).status,409);
    const matchedCurrencyPost={...staleCurrencyPost,headers:{...staleCurrencyPost.headers,'X-CRM-Finance-Currency':'PKR'},body:JSON.stringify({intent:'budget',currency:'PKR',month:'invalid',amount:'10',version:'0'})};
    assert.equal((await send('finance',matchedCurrencyPost)).status,400);
    assert.equal((await send('finance',{...matchedCurrencyPost,body:JSON.stringify({intent:'budget',currency:'GBP',month:'2037-03',amount:'10',version:'0'})})).status,409);

    assert.equal((await send('finance',{...auth,method:'POST',headers:{...auth.headers,'Content-Type':'application/json'},body:JSON.stringify({description:'Synthetic'})})).status,409);
    process.env.CRM_OFFICE_CURRENCY='GBP'; // Explicit legacy service.
    assert.equal((await send('finance',{method:'POST',headers:{...currencyAware.headers,'Content-Type':'application/json','X-CRM-Finance-Currency':'PKR'},body:JSON.stringify({intent:'budget',currency:'PKR',month:'2037-03',amount:'10',version:'0'})})).status,409);
    assert.equal((await send('finance-month-export?month=2037-03',{headers:{...currencyAware.headers,'X-CRM-Finance-Currency':'PKR'}})).status,409);
    role='counselor';
    assert.equal((await send('finance-year-export?year=2030',auth)).status,404);assert.equal((await send('finance-month-export?month=2030-01',auth)).status,404);process.env.CRM_MOBILE_FINANCE_EXPORT_ENABLED='true';assert.equal((await send('finance-month-export?month=2030-01',auth)).status,403);assert.equal((await send('finance-year-export?year=2030',auth)).status,403);role='manager';assert.equal((await send('finance-year-export?year=2030',auth)).status,403);assert.equal((await send('finance-filtered-export',{...auth,method:'POST',headers:{...auth.headers,'Content-Type':'application/json'},body:JSON.stringify({month:'2030-01',filters:{search:'',category:'',paymentMethod:'',status:'all'}})})).status,404);process.env.CRM_MOBILE_FINANCE_FILTERED_EXPORT_ENABLED='true';assert.equal((await send('finance-filtered-export',{...auth,method:'POST',headers:{...auth.headers,'Content-Type':'application/json'},body:JSON.stringify({month:'2030-01',filters:{search:'',category:'',paymentMethod:'',status:'all'}})})).status,403);role='owner';process.env.CRM_MOBILE_FINANCE_DRAFT_ENABLED='true';const financeSetup=await send('finance?month=2030-01',auth);assert.equal(financeSetup.status,200);assert.equal((await financeSetup.json()).draftAvailable,true);delete process.env.CRM_MOBILE_FINANCE_DRAFT_ENABLED;const beforeFinanceAudits=new Set(activities.keys());const yearExport=await send('finance-year-export?year=2030',auth);assert.equal(yearExport.status,200);assert.match((await yearExport.json()).csv,/"Month","Currency"/);const monthExport=await send('finance-month-export?month=2030-01',auth);assert.equal(monthExport.status,200);assert.match((await monthExport.json()).csv,/"Date","Description"/);const filteredExport=await send('finance-filtered-export',{...auth,method:'POST',headers:{...auth.headers,'Content-Type':'application/json'},body:JSON.stringify({month:'2030-01',filters:{search:'',category:'',paymentMethod:'',status:'all'}})});assert.equal(filteredExport.status,200);assert.match((await filteredExport.json()).csv,/\"Date\",\"Description\"/);assert.equal(activities.size,beforeFinanceAudits.size+3);delete process.env.CRM_MOBILE_FINANCE_FILTERED_EXPORT_ENABLED;for(const id of activities.keys())if(!beforeFinanceAudits.has(id))activities.delete(id);role='counselor';delete process.env.CRM_MOBILE_FINANCE_EXPORT_ENABLED;
    // Synthetic endpoint acceptance: no customer or live finance data is used.
    const draftInput={submissionId:'12345678-1234-1234-1234-123456789012',description:'Synthetic rent',category:'Rent',spentOn:'2030-01-01',amount:'12.30',payee:'',paymentMethod:'',reference:''};
    const inspectDraft=(body=draftInput,headers=auth.headers)=>send('finance-draft-inspect',{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify(body)});
    assert.equal((await inspectDraft()).status,404);
    process.env.CRM_MOBILE_FINANCE_DRAFT_ENABLED='true';process.env.CRM_MOBILE_FINANCE_DRAFT_INSPECT_ENABLED='true';
    assert.equal((await inspectDraft()).status,403);
    role='owner';assert.equal((await inspectDraft({...draftInput,unexpected:'x'})).status,400);
    assert.deepEqual(await (await inspectDraft()).json(),{status:'absent'});
    const expenseId=createHash('sha256').update('staff:'+draftInput.submissionId).digest('hex').slice(0,32);
    financeFixtures.set(expenseId,{$id:expenseId,description:draftInput.description,category:'Rent',spentOn:draftInput.spentOn,amountMinor:'1230',currency:'GBP',recordedBy:'staff',payee:'',paymentMethod:'',reference:''});
    const found=await inspectDraft();assert.equal(found.status,200);assert.match(found.headers.get('Cache-Control'),/no-store/);assert.deepEqual(await found.json(),{status:'matched'});
    assert.deepEqual(await (await inspectDraft({...draftInput,amount:'12.31'})).json(),{status:'conflict'});
    financeFixtures.get(expenseId).voidedAt='2030-01-02';assert.deepEqual(await (await inspectDraft()).json(),{status:'voided'});
    financeFixtures.clear();role='counselor';delete process.env.CRM_MOBILE_FINANCE_DRAFT_ENABLED;delete process.env.CRM_MOBILE_FINANCE_DRAFT_INSPECT_ENABLED;
    const assignmentLead=leads.find(row=>row.$id==="owned");assert.equal((await(await send("lead?id=owned",auth)).json()).profile.assignedAt,undefined);process.env.CRM_ASSIGNMENT_TIMESTAMP_ENABLED="true";assert.equal((await(await send("lead?id=owned",auth)).json()).profile.assignedAt,"");assignmentLead.assignedAt="2030-01-01T00:00:00.000Z";assert.equal((await(await send("lead?id=owned",auth)).json()).profile.assignedAt,assignmentLead.assignedAt);delete assignmentLead.assignedAt;delete process.env.CRM_ASSIGNMENT_TIMESTAMP_ENABLED;
    const { noteSubmissionId } = await (await send("lead?id=owned", auth)).json();
    const note = (text, id = "owned") => send("lead-note?id=" + id, {
      method: "POST", headers: { ...auth.headers, "Content-Type": "application/json" },
      body: JSON.stringify({ note: text, submissionId: noteSubmissionId }),
    });
    assert.equal((await note(" ")).status, 400);
    assert.equal((await note("x".repeat(5001))).status, 400);
    assert.equal((await note("Example note", "foreign")).status, 403);
    loseNoteReply = true;
    assert.equal((await note("Example note")).status, 200);
    loseNoteReply = false;
    assert.equal((await note("Example note")).status, 200);
    assert.equal(activities.size, 1);
    assert.equal((await note("Changed note")).status, 409);
    const firstForm=await (await send("lead?id=owned", auth)).json();
    const unusedForm=await (await send("lead?id=owned", auth)).json();
    const writeFollowUp=(key,followUp=true,body="Synthetic follow-up")=>send("lead-note?id=owned", {
      method:"POST",headers:{...auth.headers,"Content-Type":"application/json"},
      body:JSON.stringify({note:body,submissionId:key,followUp}),
    });
    assert.equal(firstForm.followUpNotesAvailable,true);
    assert.notEqual(firstForm.followUpNoteSubmissionId,firstForm.noteSubmissionId);
    assert.equal((await writeFollowUp(noteSubmissionId,true,"Example note")).status,409);
    assert.equal((await writeFollowUp(firstForm.followUpNoteSubmissionId,"yes")).status,400);
    const savedFollowUpNote=await (await writeFollowUp(firstForm.followUpNoteSubmissionId)).json();
    assert.equal(savedFollowUpNote.followUp,true);
    assert.equal(savedFollowUpNote.leadId,"owned");
    assert.notEqual(savedFollowUpNote.nextSubmissionId,firstForm.followUpNoteSubmissionId);
    const projected=await (await send("lead-activity?id=owned",auth)).json();
    assert.equal(projected.activities.filter(row=>row.followUp).length,1);
    assert.equal(projected.activities.find(row=>row.followUp).id,savedFollowUpNote.noteId);
    const beforeDuplicate=activities.size;
    leads[0].duplicateOf="retained";
    const duplicateLead=await (await send("lead?id=owned",auth)).json();
    assert.equal(duplicateLead.followUpNotesAvailable,false);
    assert.equal(duplicateLead.followUpNoteSubmissionId,undefined);
    assert.equal((await writeFollowUp(unusedForm.followUpNoteSubmissionId)).status,409);
    assert.equal((await (await writeFollowUp(firstForm.followUpNoteSubmissionId)).json()).noteId,savedFollowUpNote.noteId);
    assert.equal((await writeFollowUp(firstForm.followUpNoteSubmissionId,true,"Different")).status,409);
    assert.equal(activities.size,beforeDuplicate);
    delete leads[0].duplicateOf;
    leads[0].owner = "other";
    assert.equal((await writeFollowUp(firstForm.followUpNoteSubmissionId)).status,403);
    assert.equal((await note("Example note")).status, 403);
    leads[0].owner = "staff";
    revoked = true;
    assert.equal((await note("Example note")).status, 401);
    revoked = false;
    activities.clear();
    events.length = 0;
    const edit = (id, changes) => send(`lead?id=${id}`, {
      method: "PATCH", headers: { ...auth.headers, "Content-Type": "application/json" },
      body: JSON.stringify(changes),
    });
    assert.equal((await send("lead?id=foreign", auth)).status, 403);
    assert.equal((await send("lead?id=missing", auth)).status, 404);
    assert.equal((await edit("foreign", { version: 1, stage: "Contacted", priority: "High" })).status, 403);
    assert.equal((await edit("owned", { version: 1, stage: "Lost", priority: "High" })).status, 400);
    assert.equal(events.length, 0);
    const saved = await edit("owned", { version: 1, stage: "Contacted", priority: "High", owner: "other", nextFollowUp: "" });
    assert.equal(saved.status, 200);
    assert.equal((await saved.json()).version, 2);
    assert.equal(leads[0].owner, "staff");
    assert.equal(leads[0].nextFollowUp, "2027-01-01T10:00:00.000Z");
    assert.equal(events.length, 1);
    const webForm = new FormData();
    for (const [key, value] of Object.entries({ intent: "update", version: "1", stage: "Qualified", priority: "Normal" })) webForm.set(key, value);
    const updateInBrowser = () => webAction({
      request: new Request("https://crm.example.invalid/admin/leads/owned", {
        method: "POST", headers: { ...browserHeaders, Cookie: cookie }, body: webForm,
      }),
      params: { id: "owned" },
    });
    const conflict = await updateInBrowser();
    assert.equal(conflict.init.status, 409);
    assert.equal(conflict.data.conflict, true);
    webForm.set("version", "2");
    assert.equal((await updateInBrowser()).success, true);
    const {enquiryFields}=await vite.ssrLoadModule("/app/admin/enquiry-profile.ts");
    for(const raw of ["null","[]","invalid","42"]) assert.deepEqual(enquiryFields(raw),[]);
    leads[0].details=JSON.stringify({message:"Example enquiry",needScholarship:false,gradeScore:0,unknown:"hidden",notes:{nested:"hidden"}});
    assert.deepEqual(enquiryFields(leads[0].details).map(row=>row.value),["0","false","Example enquiry"]);
    assert.equal(enquiryFields(JSON.stringify({message:"x".repeat(5000)}))[0].value.length,4000);
    const contactProfile = (await (await send("lead?id=owned",auth)).json()).profile;
    assert.equal(contactProfile.email,"fixture@example.invalid");
    assert.deepEqual(contactProfile.enquiry.map(row=>row.value),["0","false","Example enquiry"]);
    assert.equal(contactProfile.details,undefined);
    assert.equal(contactProfile.owner,undefined);
    const regularDetails=leads[0].details;
    leads[0].details=JSON.stringify({espo:{kind:"espo-lead-v1",system:"direct-lead-sheet-v1",raw:{
      header:["Name","Phone","Email","Source","Country","Address","Last Qualification"],
      row:["Synthetic","p:+12025550112","sample@example.invalid","Sample","Destination","Test street","Sample award"]
    }}});
    const sheetContact=(await (await send("lead?id=owned",auth)).json()).profile;
    assert.deepEqual(sheetContact.leadSheet,{address:"Test street",qualification:"Sample award"});
    assert.deepEqual(sheetContact.importedFollowUps,[]);
    assert.equal(sheetContact.receivedAtLabel,'Imported');
    const contactSnapshot = await (await send("workspace",auth)).json();
    assert.doesNotMatch(JSON.stringify(contactSnapshot),/Test street|Sample award/);
    leads[0].details=regularDetails;
    assert.equal(contactSnapshot.leads[0].profile,undefined);
    assert.equal(contactSnapshot.leads[0].email,undefined);
    const current = await send("lead?id=owned", auth);
    assert.equal((await current.json()).stage, "Qualified");
    assert.equal((await edit("owned", { version: 2, stage: "Contacted", priority: "Urgent" })).status, 409);
    assert.equal(events.length, 2);
    assert.equal((await send("follow-up?id=task")).status,401);
    assert.equal((await send("follow-up?id=bad/id",auth)).status,400);
    assert.equal((await send("follow-up?id=missing",auth)).status,404);
    assert.equal((await send("follow-up?id=transferred",auth)).status,403);
    const taskDetail = await send("follow-up?id=task",auth);
    assert.equal(taskDetail.status,200);
    assert.match(taskDetail.headers.get("Cache-Control"),/private, no-store/);
    assert.deepEqual(Object.keys(await taskDetail.json()).sort(),["dueAt","id","leadId","outcome","snoozeAvailable","status","title","version"]);
    const changeTask = (changes,id="task",headers={})=>send(`follow-up?id=${id}`,{method:"PATCH",headers:{...auth.headers,"Content-Type":"application/json",...headers},body:JSON.stringify(changes)});
    const taskChanges = {version:1,intent:"complete",outcome:"Synthetic call completed"};
    tasks.push({$id:"snooze-task",leadId:"owned",owner:"staff",title:"Synthetic snooze",status:"Open",dueAt:"2036-01-01T10:00:00Z",outcome:"",version:1});
    const snooze={version:1,intent:"snooze",outcome:"Synthetic customer requested a later call",dueAt:"1h"};
    assert.equal((await changeTask({...snooze,dueAt:"2h"},"snooze-task")).status,400);
    const snoozed=await(await changeTask(snooze,"snooze-task")).json();assert.equal(snoozed.dueAt,"2036-01-01T11:00:00.000Z");assert.equal(snoozed.status,"Open");assert.equal(snoozed.version,2);assert.equal(snoozed.snoozeAvailable,true);
    assert.equal((await changeTask(snooze,"snooze-task")).status,409);
    tasks.find(row=>row.$id==="snooze-task").status="Completed";assert.equal((await changeTask({...snooze,version:2},"snooze-task")).status,409);tasks.find(row=>row.$id==="snooze-task").status="Open";
    notifications.push({$id:"snooze-old",recipient:"staff",entityId:"owned",kind:"task",sourceId:"snooze-task",sourceVersion:1,dueAt:"2036-01-01T10:00:00Z",read:false,title:"Synthetic old snooze alert",body:"Synthetic"});
    let snoozeCursor="";do{const page=await(await send("reminders?after="+encodeURIComponent(snoozeCursor),auth)).json();assert.ok(page.reminders.every(row=>row.id!=="snooze-old"));snoozeCursor=page.next;}while(snoozeCursor);

    assert.ok(events.some(event=>event.event==="Follow-up change requested"&&JSON.parse(event.details).intent==="snooze"));

    assert.equal((await changeTask(taskChanges,"transferred")).status,403);
    assert.equal((await changeTask(taskChanges,"task",{"Content-Type":"text/plain"})).status,415);
    assert.equal((await send("follow-up?id=task",{...auth,method:"POST"})).status,405);
    for (const invalid of [{...taskChanges,version:"1"},{...taskChanges,intent:"delete"},{...taskChanges,outcome:""},{...taskChanges,outcome:"x".repeat(2001)},{...taskChanges,intent:"reschedule",dueAt:"2026-12-02T10:00:00"}]) {
      assert.equal((await changeTask(invalid)).status,400);
    }
    assert.equal((await changeTask({...taskChanges,outcome:"x".repeat(17000)})).status,413);
    assert.equal(tasks[0].version,1);
    const movedTask = await changeTask({...taskChanges,intent:"reschedule",dueAt:"2026-12-02T10:00:00+05:00",owner:"other"});
    assert.equal(movedTask.status,200);
    assert.equal((await movedTask.json()).dueAt,"2026-12-02T05:00:00.000Z");
    assert.equal(tasks[0].owner,"staff");
    assert.equal((await changeTask(taskChanges)).status,409);
    const {action: webTaskAction} = await vite.ssrLoadModule("/app/admin/tasks.tsx");
    const taskForm = new FormData();
    for (const [key,value] of Object.entries({id:"task",version:"2",intent:"complete",outcome:"Synthetic completion from web"})) taskForm.set(key,value);
    assert.equal((await webTaskAction({request:new Request("https://crm.example.invalid/admin/tasks",{method:"POST",headers:{...browserHeaders,Cookie:cookie},body:taskForm})})).success,true);
    const completedTask = await (await send("follow-up?id=task",auth)).json();
    assert.equal(completedTask.status,"Completed");
    assert.equal(completedTask.version,3);
    assert.equal((await changeTask({...taskChanges,version:2})).status,409);
    tasks.push({$id:"cancel-task",owner:"staff",leadId:"owned",title:"Synthetic cancel",dueAt:"2026-12-01T10:00:00Z",status:"Open",outcome:"",version:1});
    assert.equal((await changeTask({...taskChanges,intent:"cancel"},"cancel-task")).status,200);
    assert.equal((await (await send("follow-up?id=cancel-task",auth)).json()).status,"Cancelled");
    tasks.push({$id:"uncertain-task",owner:"staff",leadId:"owned",title:"Synthetic interrupted task",dueAt:"2026-12-01T10:00:00Z",status:"Open",outcome:"",version:1});
    lostTaskAck = true;
    assert.equal((await changeTask(taskChanges,"uncertain-task")).status,503);
    lostTaskAck = false;
    assert.equal((await changeTask(taskChanges,"uncertain-task")).status,409);
    const uncertain = await (await send("follow-up?id=uncertain-task",auth)).json();
    assert.equal(uncertain.status,"Completed");
    assert.equal(uncertain.version,2);
    assert.equal(uncertain.outcome,taskChanges.outcome);
    leads[0].owner="other";
    assert.equal((await send("follow-up?id=task",auth)).status,403);
    assert.equal((await changeTask({...taskChanges,version:3})).status,403);
    leads[0].owner="staff";
    const newTaskContext = await (await send("lead?id=owned",auth)).json();
    assert.equal(newTaskContext.canSchedule,true);
    const createInput = {submissionId:newTaskContext.taskSubmissionId,title:"Synthetic newly scheduled task",dueAt:"2026-12-01T10:00:00+05:00"};
    const createFollowUp = (body,id="owned",headers=auth.headers)=>send(`follow-ups?id=${id}`,{method:"POST",headers:{...headers,"Content-Type":"application/json"},body:JSON.stringify(body)});
    assert.equal((await createFollowUp(createInput,"owned",{})).status,401);
    assert.equal((await createFollowUp(createInput,"foreign")).status,403);
    assert.equal((await createFollowUp({...createInput,submissionId:""})).status,400);
    assert.equal((await createFollowUp({...createInput,title:42})).status,400);
    assert.equal((await createFollowUp({...createInput,title:"x".repeat(5000)})).status,413);
    const createForm = new FormData();for(const [key,value] of Object.entries({intent:"task",...createInput}))createForm.set(key,value);
    failCreationFinish=true;
    const failedWebCreation = await webAction({request:new Request("https://crm.example.invalid/admin/leads/owned",{method:"POST",headers:{...browserHeaders,Cookie:cookie},body:createForm}),params:{id:"owned"}});
    assert.equal(failedWebCreation.init.status,503);
    assert.equal(failedWebCreation.data.taskSubmissionId,createInput.submissionId);
    assert.equal(failedWebCreation.data.taskTitle,createInput.title);
    assert.equal(failedWebCreation.data.taskDueAt,createInput.dueAt);
    failCreationFinish=false;
    const taskCount=tasks.length;
    const recoveredCreation = await createFollowUp({...createInput,owner:"other"});
    assert.equal(recoveredCreation.status,200);
    const createdTask=await recoveredCreation.json();assert.equal(createdTask.status,"Open");assert.equal(tasks.find(row=>row.$id===createdTask.id).owner,"staff");
    assert.equal((await createFollowUp(createInput)).status,200);assert.equal(tasks.length,taskCount);
    assert.equal((await createFollowUp({...createInput,title:"Different follow-up"})).status,409);
    assert.equal(newTaskContext.taskDetailsAvailable,undefined);
    assert.equal((await createFollowUp({...createInput,taskType:"Call",taskPriority:"High"})).status,503);
    process.env.CRM_TASK_DETAILS_ENABLED="true";
    const detailsContext=await(await send("lead?id=owned",auth)).json();assert.equal(detailsContext.taskDetailsAvailable,true);assert.ok(detailsContext.taskTypes.includes("Document request"));
    const detailsInput={...createInput,submissionId:detailsContext.taskSubmissionId,taskType:"Call",taskPriority:"High"};
    assert.equal((await createFollowUp({...detailsInput,taskPriority:42})).status,400);
    const detailedTask=await(await createFollowUp(detailsInput)).json();assert.equal(detailedTask.taskType,"Call");assert.equal(detailedTask.taskPriority,"High");assert.equal(detailedTask.completedAt,undefined);
    const classify={version:1,intent:"classify",outcome:"Synthetic task triage",taskType:"Document request",taskPriority:"Urgent"};
    assert.equal((await changeTask({...classify,taskPriority:"Low"},detailedTask.id)).status,400);
    assert.equal((await changeTask({...classify,outcome:""},detailedTask.id)).status,400);
    const classified=await(await changeTask({...classify,completedAt:"2099-01-01T00:00:00Z"},detailedTask.id)).json();assert.equal(classified.taskType,"Document request");assert.equal(classified.taskPriority,"Urgent");assert.equal(classified.dueAt,detailedTask.dueAt);assert.equal(classified.completedAt,undefined);
    assert.equal((await changeTask(classify,detailedTask.id)).status,409);
    const webClassification=new FormData();for(const[key,value]of Object.entries({id:detailedTask.id,version:"2",intent:"classify",outcome:"Synthetic web triage",taskType:"Email",taskPriority:"High"}))webClassification.set(key,value);
    assert.equal((await webTaskAction({request:new Request("https://crm.example.invalid/admin/tasks",{method:"POST",headers:{...browserHeaders,Cookie:cookie},body:webClassification})})).success,true);
    const summary=(await(await send("workspace",auth)).json()).tasks.find(row=>row.id===detailedTask.id);assert.equal(summary.taskType,"Email");assert.equal(summary.taskPriority,"High");assert.equal(summary.outcome,undefined);
    const completedDetails=await(await changeTask({version:3,intent:"complete",outcome:"Synthetic done",completedAt:"2099-01-01T00:00:00Z",taskPriority:"Normal"},detailedTask.id)).json();assert.ok(Number.isFinite(Date.parse(completedDetails.completedAt)));assert.notEqual(completedDetails.completedAt,"2099-01-01T00:00:00Z");assert.equal(completedDetails.taskPriority,"High");
    const {loader:completedWebTasks}=await vite.ssrLoadModule("/app/admin/tasks.tsx");
    const personalCompleted=await completedWebTasks({request:new Request("https://crm.example.invalid/admin/tasks?status=Completed",{headers:{Cookie:cookie}})});assert.equal(personalCompleted.recovery,true);assert.equal(personalCompleted.canRecover,false);assert.ok(personalCompleted.tasks.some(row=>row.$id===detailedTask.id&&row.completedAt===completedDetails.completedAt));assert.ok(personalCompleted.tasks.every(row=>row.leadId==="owned"));
    assert.equal((await createFollowUp({...createInput,reminderOffsets:'0,60'})).status,503);
    process.env.CRM_TASK_REMINDER_OFFSETS_ENABLED='true';
    const offsetContext=await(await send('lead?id=owned',auth)).json();assert.equal(offsetContext.reminderOffsetsAvailable,true);
    const offsetInput={...createInput,submissionId:offsetContext.taskSubmissionId,reminderOffsets:'1440,0,60'};
    assert.equal((await createFollowUp({...offsetInput,reminderOffsets:60})).status,400);
    const offsetTask=await(await createFollowUp(offsetInput)).json();assert.equal(offsetTask.reminderOffsets,'0,60,1440');assert.equal(offsetTask.reminderOffsetsAvailable,true);
    assert.equal((await createFollowUp({...offsetInput,reminderOffsets:'0'})).status,409);
    const offsetChange={version:1,intent:'reminders',outcome:'Synthetic reminder preference',reminderOffsets:'0,60'};
    assert.equal((await changeTask({...offsetChange,reminderOffsets:['0']},offsetTask.id)).status,400);
    const offsetChanged=await(await changeTask(offsetChange,offsetTask.id)).json();assert.equal(offsetChanged.reminderOffsets,'0,60');assert.equal(offsetChanged.version,2);assert.equal(offsetChanged.dueAt,offsetTask.dueAt);
    const webOffsets=new FormData();for(const[key,value]of Object.entries({id:offsetTask.id,version:'2',intent:'reminders',outcome:'Synthetic web reminder preference',reminderOffsets:'0'}))webOffsets.set(key,value);
    assert.equal((await webTaskAction({request:new Request('https://crm.example.invalid/admin/tasks',{method:'POST',headers:{...browserHeaders,Cookie:cookie},body:webOffsets})})).success,true);
    assert.equal(tasks.find(row=>row.$id===offsetTask.id).reminderOffsets,'0');
    delete process.env.CRM_TASK_REMINDER_OFFSETS_ENABLED;
    delete process.env.CRM_TASK_DETAILS_ENABLED;
    process.env.CRM_TASK_DELEGATION_ENABLED="true";
    const {loader:notificationPage}=await vite.ssrLoadModule('/app/admin/notifications.tsx');const loadNotificationPage=()=>notificationPage({request:new Request('https://crm.example.invalid/admin/notifications',{headers:{Cookie:cookie}})});
    assert.equal((await loadNotificationPage()).taskWorkspaceAvailable,true);delete process.env.CRM_TASK_DELEGATION_ENABLED;assert.equal((await loadNotificationPage()).taskWorkspaceAvailable,false);process.env.CRM_TASK_DELEGATION_ENABLED='true';
    const notificationRole=role;role='manager';managerScope='team';await assert.rejects(loadNotificationPage,error=>error instanceof Response&&error.status===403);managerScope='';role=notificationRole;
    const oldContact={phone:leads[0].phone,country:leads[0].country,details:leads[0].details};Object.assign(leads[0],{phone:"+441234000000",country:"Italy",details:'{"private":"Synthetic original enquiry"}'});
    additionalStaff.push({$id:"assignment-target",role:"counselor",active:true,name:"Synthetic target"});
    assert.equal((await send("task-delegation?id=task",auth)).status,403);role="manager";
    const delegationContext=await(await send("lead?id=owned",auth)).json();const delegateTaskRecord=await(await createFollowUp({...createInput,submissionId:delegationContext.taskSubmissionId,title:"Synthetic delegated task"})).json();
    const delegationOptions=await(await send(`task-delegation?id=${delegateTaskRecord.id}`,auth)).json();assert.ok(delegationOptions.people.some(person=>person.id==="assignment-target"));assert.ok(delegationOptions.people.every(person=>Object.keys(person).sort().join(',')==='id,name'));
    const taskPageModule=await vite.ssrLoadModule("/app/admin/task-detail.tsx"),taskURL=`https://crm.example.invalid/admin/tasks/${delegateTaskRecord.id}`;
    const webDelegation=new FormData();for(const[key,value]of Object.entries({intent:"delegate",version:"1",recipient:"assignment-target",reason:"Synthetic delegation"}))webDelegation.set(key,value);
    const webDelegate=origin=>taskPageModule.action({request:new Request(taskURL,{method:"POST",headers:{Origin:origin,Cookie:cookie},body:webDelegation}),params:{id:delegateTaskRecord.id}});
    await assert.rejects(()=>webDelegate("https://other.example.invalid"),error=>error instanceof Response&&error.status===403);assert.equal((await webDelegate("https://crm.example.invalid")).status,303);
    const webTask=await taskPageModule.loader({request:new Request(taskURL,{headers:{Cookie:cookie}}),params:{id:delegateTaskRecord.id}});assert.equal(webTask.readOnly,false);assert.equal(webTask.enquiryUrl,'/admin/leads/owned#enquiry-follow-ups');assert.equal(webTask.task.owner,undefined);assert.equal(webTask.task.delegatedFrom,undefined);assert.equal(webTask.contact.phone,"+441234000000");
    const delegateWrite=(body)=>send(`task-delegation?id=${delegateTaskRecord.id}`,{method:"POST",headers:{...auth.headers,"Content-Type":"application/json"},body:JSON.stringify(body)});
    assert.equal((await delegateWrite({version:1,recipient:"assignment-target",reason:"Synthetic delegation"})).status,200);assert.equal((await delegateWrite({version:1,recipient:"assignment-target",reason:"Changed reason"})).status,409);
    role="counselor";const review=await(await send(`follow-up?id=${delegateTaskRecord.id}`,auth)).json();assert.equal(review.readOnly,true);assert.equal(review.delegationAvailable,false);assert.equal(review.enquiryAvailable,true);
    const leadReview=await(await send("follow-up-history?leadId=owned&status=Open",auth)).json();assert.ok(leadReview.tasks.some(row=>row.id===delegateTaskRecord.id&&row.readOnly));assert.equal((await changeTask({version:2,intent:"complete",outcome:"Not assigned"},delegateTaskRecord.id)).status,403);
    const {loader:reviewWebQueue}=await vite.ssrLoadModule("/app/admin/tasks.tsx");const scopedWeb=await reviewWebQueue({request:new Request("https://crm.example.invalid/admin/tasks?leadId=owned",{headers:{Cookie:cookie}})});assert.deepEqual(Object.keys(scopedWeb.reviewLead).sort(),["id","name"]);assert.equal(scopedWeb.viewerId,"staff");assert.equal(scopedWeb.management,false);assert.ok(scopedWeb.tasks.some(row=>row.$id===delegateTaskRecord.id));await assert.rejects(()=>reviewWebQueue({request:new Request("https://crm.example.invalid/admin/tasks?leadId=foreign",{headers:{Cookie:cookie}})}),error=>error instanceof Response&&error.status===403);
    accountId="assignment-target";const delegatedLogin=await send("session",credentials);assert.equal(delegatedLogin.status,200);const delegateAuth={headers:{Authorization:`Bearer ${(await delegatedLogin.json()).token}`}};
    const privateTask=await(await send(`follow-up?id=${delegateTaskRecord.id}`,delegateAuth)).json();assert.deepEqual(privateTask.taskContact,{name:"Synthetic lead",email:"fixture@example.invalid",phone:"+441234000000",country:"Italy"});assert.equal(privateTask.readOnly,false);assert.equal(privateTask.delegated,true);assert.equal(privateTask.enquiryAvailable,false);assert.equal(privateTask.delegatedFrom,undefined);
    assert.equal((await send("lead?id=owned",delegateAuth)).status,403);assert.equal((await send("lead-activity?id=owned",delegateAuth)).status,403);assert.equal((await send("task-delegation?id="+delegateTaskRecord.id,delegateAuth)).status,403);
    const delegatedWorkspace=await(await send("workspace",delegateAuth)).json();assert.equal(delegatedWorkspace.leads.length,0);assert.ok(delegatedWorkspace.tasks.some(row=>row.id===delegateTaskRecord.id));assert.ok(delegatedWorkspace.tasks.every(row=>row.taskContact===undefined&&row.delegatedFrom===undefined));
    targetRevocation="pending";assert.equal((await send("workspace",delegateAuth)).status,403);targetRevocation="";
    const finish=await send(`follow-up?id=${delegateTaskRecord.id}`,{method:"PATCH",headers:{...delegateAuth.headers,"Content-Type":"application/json"},body:JSON.stringify({version:2,intent:"complete",outcome:"Synthetic delegated completion"})});assert.equal(finish.status,200);assert.equal((await finish.json()).taskContact,undefined);assert.equal((await send(`follow-up?id=${delegateTaskRecord.id}`,delegateAuth)).status,403);
    accountId="staff";role="counselor";additionalStaff.pop();Object.assign(leads[0],oldContact);delete process.env.CRM_TASK_DELEGATION_ENABLED;
    assert.equal(newTaskContext.recurrenceAvailable,false);
    assert.equal((await createFollowUp({...createInput,recurrence:42})).status,400);
    assert.equal((await createFollowUp({...createInput,recurrence:"daily"})).status,503);
    process.env.CRM_TASK_RECURRENCE_ENABLED="true";
    const recurringContext=await (await send("lead?id=owned",auth)).json();assert.equal(recurringContext.recurrenceAvailable,true);
    const recurringResponse=await createFollowUp({...createInput,submissionId:recurringContext.taskSubmissionId,recurrence:"monthly"});assert.equal(recurringResponse.status,200);
    const recurring=await recurringResponse.json();assert.equal(recurring.recurrence,"monthly");assert.equal(recurring.recurrenceAnchor,"2026-12-01T05:00:00.000Z");
    assert.equal((await changeTask({version:1,intent:"complete",outcome:"Synthetic recurring completion"},recurring.id)).status,200);
    const recovery=(version,headers=auth.headers)=>send(`follow-up-recovery?id=${recurring.id}`,{method:"POST",headers:{...headers,"Content-Type":"application/json"},body:JSON.stringify({version})});
    assert.equal((await recovery(2,{})).status,401);assert.equal((await recovery(0)).status,400);assert.equal((await recovery(2)).status,403);
    assert.equal((await (await send(`follow-up?id=${recurring.id}`,auth)).json()).recurrenceRecoveryAvailable,false);
    const recoveryForm=new FormData();for(const [key,value]of Object.entries({intent:"recover",id:recurring.id,version:"2"}))recoveryForm.set(key,value);
    const webRecover=(origin="https://crm.example.invalid")=>webTaskAction({request:new Request("https://crm.example.invalid/admin/tasks",{method:"POST",headers:{Origin:origin,Cookie:cookie},body:recoveryForm})});
    assert.equal((await webRecover()).init.status,403);
    await assert.rejects(()=>webRecover("https://other.example.invalid"),error=>error instanceof Response&&error.status===403);
    role="manager";assert.equal((await (await send(`follow-up?id=${recurring.id}`,auth)).json()).recurrenceRecoveryAvailable,true);
    assert.equal((await webRecover()).success,true);
    const {loader:loadWebTasks}=await vite.ssrLoadModule("/app/admin/tasks.tsx");
    const webCompleted=await loadWebTasks({request:new Request("https://crm.example.invalid/admin/tasks?status=Completed",{headers:{Cookie:cookie}})});
    assert.equal(webCompleted.recovery,true);assert.ok(webCompleted.tasks.some(task=>task.$id===recurring.id));assert.ok(webCompleted.tasks.every(task=>task.status==="Completed"));
    assert.equal((await recovery(1)).status,409);assert.equal((await recovery(2)).status,200);
    role="counselor";delete process.env.CRM_TASK_RECURRENCE_ENABLED;
    assert.equal((await send("consultations?id=owned")).status, 401);
    assert.equal((await send("consultations?id=foreign", auth)).status, 403);
    assert.equal((await send("consultations?id=bad/id", auth)).status, 400);
    const consultationPage = await send("consultations?id=owned", auth);
    assert.equal(consultationPage.status, 200);
    assert.match(consultationPage.headers.get("Cache-Control"), /private, no-store/);
    const consultationForm = await consultationPage.json();
    assert.equal(consultationForm.total, 0);
    assert.deepEqual(consultationForm.people, [{id:"staff",name:"Synthetic counselor"}]);
    assert.equal(consultationForm.receiptAvailable,true);
    const receipt = (body, id = 'owned', method = 'POST') =>
      send(`consultation-receipt?id=${id}`,{method,headers:{...auth.headers,'Content-Type':'application/json'},body:JSON.stringify(body)});
    const reference = {submissionId:consultationForm.submissionId};
    assert.equal((await send('consultation-receipt?id=owned',{method:'POST'})).status,401);
    assert.equal((await receipt(reference,'owned','PATCH')).status,405);
    assert.equal((await receipt(reference,'foreign')).status,403);
    assert.equal((await receipt({submissionId:'not-an-id'})).status,400);
    assert.equal((await receipt({submissionId:reference.submissionId,leadId:'foreign'})).status,400);
    assert.equal((await receipt({submissionId:'x'.repeat(800)})).status,413);
    assert.deepEqual(await (await receipt(reference)).json(),{...reference,leadId:'owned',status:'unconfirmed'});
    assert.equal(consultations.length,0);
    const input = {submissionId:consultationForm.submissionId,destination:"Germany",heldOn:"2026-01-01",counselor:"other"};
    const record = (body, id = "owned", headers = {}) => send(`consultations?id=${id}`, {method:"POST",headers:{...auth.headers,"Content-Type":"application/json",...headers},body:JSON.stringify(body)});
    assert.equal((await record(input,"foreign")).status, 403);
    assert.equal((await record({...input,destination:42})).status, 400);
    assert.equal((await record({...input,heldOn:"2099-01-01"})).status, 400);
    assert.equal((await record({...input,destination:"x".repeat(5000)})).status, 413);
    assert.equal((await record(input,"owned",{"Content-Type":"text/plain"})).status, 415);
    assert.equal((await send("consultations?id=owned",{...auth,method:"PATCH"})).status, 405);
    lostConsultationAck = true;
    const logged = await record(input);
    assert.equal(logged.status, 200);
    assert.equal(consultations.length, 1);
    const recovered=await receipt(reference);
    assert.equal(recovered.status,200);
    assert.match(recovered.headers.get('Cache-Control'),/private, no-store/);
    assert.deepEqual(await recovered.json(),{...reference,status:'recorded',leadId:'owned',
      record:{id:consultations[0].$id,heldOn:input.heldOn,destination:input.destination,counselorName:'Synthetic counselor'}});
    assert.equal(consultations[0].counselor, "staff"); // counselors cannot forge credit
    assert.equal((await send('my-consultations',auth)).status,404);process.env.CRM_PERSONAL_CONSULTATIONS_ENABLED='true';const personalResponse=await send('my-consultations?destination=Germany',auth);assert.equal(personalResponse.status,200);assert.match(personalResponse.headers.get('Cache-Control'),/private, no-store/);const personalData=await personalResponse.json();assert.equal(personalData.history.length,1);assert.equal(personalData.history[0].leadId,'owned');assert.equal((await(await send('workspace',auth)).json()).personalConsultationsAvailable,true);assert.equal((await send('my-consultations?counselor=other',auth)).status,403);assert.equal((await send('my-consultation-summary',auth)).status,404);process.env.CRM_PERSONAL_CONSULTATION_SUMMARY_ENABLED='true';const personalSummary=await send('my-consultation-summary?destination=Germany',auth);assert.equal(personalSummary.status,200);assert.equal((await personalSummary.json()).count,1);assert.match(personalSummary.headers.get('Cache-Control'),/no-store/);assert.equal((await send('my-consultation-summary?export=1',auth)).status,404);process.env.CRM_PERSONAL_CONSULTATION_SUMMARY_EXPORT_ENABLED='true';const personalCsv=await send('my-consultation-summary?export=1',auth);assert.equal(personalCsv.status,200);assert.match((await personalCsv.json()).csv,/Destination/);delete process.env.CRM_PERSONAL_CONSULTATION_SUMMARY_EXPORT_ENABLED;delete process.env.CRM_PERSONAL_CONSULTATION_SUMMARY_ENABLED;role='manager';assert.equal((await send('my-consultations',auth)).status,403);role='counselor';delete process.env.CRM_PERSONAL_CONSULTATIONS_ENABLED;
    assert.equal((await record(input)).status, 200);
    assert.equal(consultations.length, 1);
    assert.equal((await record({...input,destination:"Italy"})).status, 409);
    const history = await (await send("consultations?id=owned",auth)).json();
    assert.deepEqual(Object.keys(history.history[0]).sort(), ["counselorName","destination","heldOn","id"]);
    assert.equal(history.history[0].destination,"Germany");
    for (let i=0;i<25;i++) consultations.push({...consultations[0],$id:`consult-${i}`});
    assert.equal((await (await send("consultations?id=owned",auth)).json()).hasMore, true);
    const nextHistory = await (await send("consultations?id=owned&page=2",auth)).json();
    assert.equal(nextHistory.history.length,1);
    assert.equal(nextHistory.hasMore,false);
    const pin = consultations[0].$id;
    const focus = await (await send("consultations?id=owned&page=2&selected="+pin,auth)).json();
    assert.deepEqual(focus.pinned,{id:pin,destination:"Germany",counselorName:"Synthetic counselor",heldOn:"2026-01-01"});
    assert.equal((await send('consultations?id=owned&selected=one&selected=two',auth)).status,400);
    assert.equal((await send('consultations?id=owned&selected=..',auth)).status,400);
    assert.equal((await (await send('consultations?id=owned&selected=absent',auth)).json()).pinned,undefined);
    leads[0].owner = "other";
    assert.equal((await send("consultations?id=owned",auth)).status,403);
    assert.equal((await receipt(reference)).status,403);
    assert.equal((await record(input)).status,403);
    leads[0].owner = "staff";
    assert.equal((await send("consultation-report")).status,401);
    assert.equal((await send("consultation-report",auth)).status,403);
    process.env.CRM_STAGE_AGE_REPORT_ENABLED='true';process.env.CRM_MOBILE_STAGE_AGE_REPORT_ENABLED='true';assert.equal((await send('stage-age')).status,401);assert.equal((await send('stage-age',auth)).status,403);delete process.env.CRM_STAGE_AGE_REPORT_ENABLED;delete process.env.CRM_MOBILE_STAGE_AGE_REPORT_ENABLED;
    process.env.CRM_COHORT_CONVERSION_ENABLED='true';process.env.CRM_MOBILE_COHORT_CONVERSION_ENABLED='true';assert.equal((await send('cohort-conversion')).status,401);assert.equal((await send('cohort-conversion',auth)).status,403);delete process.env.CRM_COHORT_CONVERSION_ENABLED;delete process.env.CRM_MOBILE_COHORT_CONVERSION_ENABLED;
    process.env.CRM_APPLICATION_COHORTS_ENABLED='true';process.env.CRM_MOBILE_APPLICATION_COHORTS_ENABLED='true';assert.equal((await send('application-cohorts')).status,401);assert.equal((await send('application-cohorts',auth)).status,403);delete process.env.CRM_APPLICATION_COHORTS_ENABLED;delete process.env.CRM_MOBILE_APPLICATION_COHORTS_ENABLED;
    process.env.CRM_DOCUMENT_READINESS_REPORT_ENABLED='true';process.env.CRM_MOBILE_DOCUMENT_READINESS_REPORT_ENABLED='true';process.env.CRM_CASE_CHECKLISTS_ENABLED='true';process.env.CRM_DOCUMENT_VERSIONING_ENABLED='true';assert.equal((await send('document-readiness')).status,401);assert.equal((await send('document-readiness',auth)).status,403);delete process.env.CRM_DOCUMENT_READINESS_REPORT_ENABLED;delete process.env.CRM_MOBILE_DOCUMENT_READINESS_REPORT_ENABLED;delete process.env.CRM_CASE_CHECKLISTS_ENABLED;delete process.env.CRM_DOCUMENT_VERSIONING_ENABLED;
    assert.equal((await send("aged-enquiries")).status,401);
    assert.equal((await send("aged-enquiries",auth)).status,403);
    assert.equal((await send("task-deadline-entries?owner=staff")).status,401);
    assert.equal((await send("task-deadline-entries?owner=staff",auth)).status,403);
    assert.equal((await send("task-deadline-report")).status,401);
    assert.equal((await send("task-deadline-report",auth)).status,403);
    assert.equal((await send("workload-enquiries?owner=staff")).status,401);
    assert.equal((await send("workload-enquiries?owner=staff",auth)).status,403);
    assert.equal((await send("workload-report")).status,401);
    assert.equal((await send("workload-report",auth)).status,403);
    assert.equal((await send('communication-review',auth)).status,404);process.env.CRM_MOBILE_COMMUNICATION_REVIEW_ENABLED='true';assert.equal((await send('communication-review')).status,401);assert.equal((await send('communication-review',auth)).status,404);delete process.env.CRM_MOBILE_COMMUNICATION_REVIEW_ENABLED;
    assert.equal((await send("intake-export")).status,401);
    assert.equal((await send("intake-export",auth)).status,403);
    assert.equal((await send("intake-report")).status,401);
    assert.equal((await send("intake-report",auth)).status,403);
    assert.equal((await send("connection-report")).status,401);
    assert.equal((await send("connection-report",auth)).status,403);
    role = "owner";
    process.env.CRM_FIRST_CONNECTED_PROJECTION_ENABLED="true";
    Object.assign(leads[0],{$createdAt:"2020-01-01T00:00:00.000Z",firstConnectedAt:"2020-01-01T02:00:00.000Z",firstConnectedEvent:"synthetic-event",teamId:"synthetic-team"});
    assert.equal((await send("intake-report?months=13",auth)).status,400);
    const shorterIntake=await (await send("intake-report?months=3",auth)).json();assert.equal(shorterIntake.intake.months.length,3);
    const intakeVersion=shorterIntake.intake.snapshot;
    assert.match(intakeVersion,/^[a-f0-9]{64}$/);
    assert.equal(shorterIntake.intake.coverage.months,3);
    assert.equal((await send('intake-export?months=6&snapshot='+intakeVersion,auth)).status,409);
    assert.equal((await send('intake-report?months=6&months=3',auth)).status,400);
    assert.equal((await send('connection-report?months=1',auth)).status,400);
    const selectedConnections=await (await send('connection-report?months=3',auth)).json();
    assert.equal(selectedConnections.coverage.months,3);
    assert.ok(selectedConnections.coverage.earlier>0);
    assert.equal(selectedConnections.connection.recorded,0);
    const filteredDeadline=await send("task-deadline-entries?owner=staff&page=1&filter=overdue",auth);assert.equal(filteredDeadline.status,200);assert.equal((await filteredDeadline.json()).filter,"overdue");assert.equal((await send("task-deadline-entries?owner=staff&filter=wrong",auth)).status,400);
    leads[0].$updatedAt="2020-01-01T00:00:00.000Z";const aged=await send("aged-enquiries?days=60&page=1",auth);assert.equal(aged.status,200);assert.match(aged.headers.get("Cache-Control"),/private, no-store/);assert.ok((await aged.json()).records.some(row=>row.id==="owned"));assert.equal((await send("aged-enquiries?days=31",auth)).status,400);
    assert.equal((await send('stage-age',auth)).status,404);process.env.CRM_STAGE_AGE_REPORT_ENABLED='true';process.env.CRM_MOBILE_STAGE_AGE_REPORT_ENABLED='true';const priorAgeValues=leads.map(row=>({stage:row.stage,updated:row.$updatedAt,name:row.name}));for(const row of leads){row.stage ||= 'New';row.name ||= 'Synthetic';row.$updatedAt ||= '2020-01-01T00:00:00.000Z';}const ageResponse=await send('stage-age?page=1',auth);assert.equal(ageResponse.status,200);assert.match(ageResponse.headers.get('Cache-Control'),/private, no-store/);const ageData=await ageResponse.json();assert.ok(ageData.rows.some(row=>row.id==='owned'));assert.doesNotMatch(JSON.stringify(ageData),/fixture@example.invalid/);leads.forEach((row,index)=>{for(const [key,value] of Object.entries({stage:priorAgeValues[index].stage,$updatedAt:priorAgeValues[index].updated,name:priorAgeValues[index].name}))if(value===undefined)delete row[key];else row[key]=value;});delete process.env.CRM_STAGE_AGE_REPORT_ENABLED;delete process.env.CRM_MOBILE_STAGE_AGE_REPORT_ENABLED;
    assert.equal((await send('cohort-conversion',auth)).status,404);process.env.CRM_COHORT_CONVERSION_ENABLED='true';process.env.CRM_MOBILE_COHORT_CONVERSION_ENABLED='true';const cohortResponse=await send('cohort-conversion?months=3',auth);assert.equal(cohortResponse.status,200);assert.match(cohortResponse.headers.get('Cache-Control'),/private, no-store/);const conversionData=await cohortResponse.json();assert.equal(conversionData.months.length,3);assert.equal((await send('cohort-conversion?months=5',auth)).status,400);const cohortEventCount=events.length,cohortKeys=new Set(activities.keys());
    assert.match(conversionData.snapshot, /^[a-f0-9]{64}$/);
    assert.equal((await send('cohort-conversion?months=3&months=3',auth)).status,400);
    assert.equal((await send('cohort-conversion-export?months=3&snapshot=a',auth)).status,400);
    assert.equal((await send('cohort-conversion-export?months=3&snapshot='+ '0'.repeat(64),auth)).status,409);
    const cohortCsvResponse=await send('cohort-conversion-export?months=3&snapshot='+conversionData.snapshot,auth);
    assert.equal((await cohortCsvResponse.clone().json()).snapshot,conversionData.snapshot);
    assert.equal(cohortCsvResponse.status,200);assert.match((await cohortCsvResponse.json()).csv,/UTC creation month/);events.splice(cohortEventCount);for(const key of activities.keys())if(!cohortKeys.has(key))activities.delete(key);delete process.env.CRM_COHORT_CONVERSION_ENABLED;delete process.env.CRM_MOBILE_COHORT_CONVERSION_ENABLED;
    assert.equal((await send('application-cohorts',auth)).status,404);process.env.CRM_APPLICATION_COHORTS_ENABLED='true';process.env.CRM_MOBILE_APPLICATION_COHORTS_ENABLED='true';const previousCreated=leads[0].$createdAt;leads[0].$createdAt=new Date().toISOString();const appCohortResponse=await send('application-cohorts?months=3',auth);assert.equal(appCohortResponse.status,200);assert.match(appCohortResponse.headers.get('Cache-Control'),/private, no-store/);const applicationData=await appCohortResponse.json();assert.equal(applicationData.months[0].withCase,1);assert.equal((await send('application-cohorts?months=5',auth)).status,400);const appEventCount=events.length,appKeys=new Set(activities.keys());
    assert.match(applicationData.snapshot, /^[a-f0-9]{64}$/);
    assert.equal((await send('application-cohorts?months=3&months=3',auth)).status,400);
    assert.equal((await send('application-cohorts-export?months=3&snapshot=a',auth)).status,400);
    assert.equal((await send('application-cohorts-export?months=3&snapshot='+ '0'.repeat(64),auth)).status,409);
    const appCohortCsv=await send('application-cohorts-export?months=3&snapshot='+applicationData.snapshot,auth);
    assert.equal((await appCohortCsv.clone().json()).snapshot,applicationData.snapshot);
    assert.equal(appCohortCsv.status,200);assert.match((await appCohortCsv.json()).csv,/UTC creation month/);events.splice(appEventCount);for(const key of activities.keys())if(!appKeys.has(key))activities.delete(key);leads[0].$createdAt=previousCreated;delete process.env.CRM_APPLICATION_COHORTS_ENABLED;delete process.env.CRM_MOBILE_APPLICATION_COHORTS_ENABLED;
    assert.equal((await send('document-readiness',auth)).status,404);process.env.CRM_DOCUMENT_READINESS_REPORT_ENABLED='true';process.env.CRM_MOBILE_DOCUMENT_READINESS_REPORT_ENABLED='true';process.env.CRM_CASE_CHECKLISTS_ENABLED='true';process.env.CRM_DOCUMENT_VERSIONING_ENABLED='true';const savedSnapshots=new Map(checklistSnapshots);checklistSnapshots.clear();const readinessResponse=await send('document-readiness',auth);assert.equal(readinessResponse.status,200);assert.match(readinessResponse.headers.get('Cache-Control'),/private, no-store/);const readiness=await readinessResponse.json();assert.ok(readiness.rows.some(row=>row.id==='case'&&row.state==='no-checklist'));assert.doesNotMatch(JSON.stringify(readiness),/fixture@example.invalid/);const readinessEvents=events.length,readinessKeys=new Set(activities.keys());
    assert.match(readiness.snapshot, /^[a-f0-9]{64}$/);
    assert.equal((await send('document-readiness?after=&after=3',auth)).status,400);
    assert.equal((await send('document-readiness-export?after=&snapshot=a',auth)).status,400);
    assert.equal((await send('document-readiness-export?after=&snapshot='+ '0'.repeat(64),auth)).status,409);
    const readinessCsv=await send('document-readiness-export?after=&snapshot='+readiness.snapshot,auth);
    assert.equal((await readinessCsv.clone().json()).snapshot,readiness.snapshot);
    assert.equal(readinessCsv.status,200);assert.match((await readinessCsv.json()).csv,/Application reference/);events.splice(readinessEvents);for(const key of activities.keys())if(!readinessKeys.has(key))activities.delete(key);checklistSnapshots.clear();for(const [key,value] of savedSnapshots)checklistSnapshots.set(key,value);delete process.env.CRM_DOCUMENT_READINESS_REPORT_ENABLED;delete process.env.CRM_MOBILE_DOCUMENT_READINESS_REPORT_ENABLED;delete process.env.CRM_CASE_CHECKLISTS_ENABLED;delete process.env.CRM_DOCUMENT_VERSIONING_ENABLED;
    const anchor=new Date(Date.now()-10000).toISOString();
    const pinned=await send('task-deadline-entries?owner=staff&filter=next24&page=1&asOf='+encodeURIComponent(anchor),auth);
    assert.equal(pinned.status,200);assert.equal((await pinned.json()).asOf,anchor);
    assert.equal((await send('task-deadline-entries?owner=staff&asOf=invalid',auth)).status,400);
    const deadlineEntries=await send("task-deadline-entries?owner=staff&page=1",auth);assert.equal(deadlineEntries.status,200);assert.match(deadlineEntries.headers.get("Cache-Control"),/private, no-store/);assert.ok((await deadlineEntries.json()).records.every(row=>typeof row.id==="string"));assert.equal((await send("task-deadline-entries?owner=..",auth)).status,400);
    const deadlineResponse=await send("task-deadline-report",auth);assert.equal(deadlineResponse.status,200);assert.match(deadlineResponse.headers.get("Cache-Control"),/private, no-store/);const deadlineReport=await deadlineResponse.json();assert.ok(deadlineReport.count>=1);assert.doesNotMatch(JSON.stringify(deadlineReport),/fixture@example.invalid/);
    const unassignedResponse=await send("workload-enquiries?owner=-&page=1",auth);assert.equal(unassignedResponse.status,200);assert.ok((await unassignedResponse.json()).records.every(row=>row.id!=="owned"));
    const workloadListResponse=await send("workload-enquiries?owner=staff&page=1",auth);assert.equal(workloadListResponse.status,200);assert.match(workloadListResponse.headers.get("Cache-Control"),/private, no-store/);const workloadList=await workloadListResponse.json();assert.ok(workloadList.records.some(row=>row.id==="owned"));assert.equal((await send("workload-enquiries?owner=..",auth)).status,400);
    const groupedOwners=await send('workload-report?owners=2',auth);
    assert.equal(groupedOwners.status,200);
    assert.equal((await groupedOwners.json()).page,2);
    assert.equal(workloadList.owner,'staff');
    for(const path of ['workload-report?owners=1&owners=2','workload-report?owners=501','workload-enquiries?owner=-&owner=staff','aged-enquiries?days=30&days=90','aged-enquiries?days=90&page=1&asOf=bad']){
      assert.equal((await send(path,auth)).status,400);
    }
    const agePinned=await send('aged-enquiries?days=60&page=1&asOf='+encodeURIComponent(anchor),auth);
    assert.equal(agePinned.status,200);assert.equal((await agePinned.json()).asOf,anchor);
    const ageRenewed=await send('aged-enquiries?days=60&page=2&asOf=2020-01-01T00%3A00%3A00.000Z',auth);
    const freshAge=await ageRenewed.json();assert.equal(freshAge.page,1);assert.equal(freshAge.renewed,true);
    const workloadResponse=await send("workload-report",auth);assert.equal(workloadResponse.status,200);assert.match(workloadResponse.headers.get("Cache-Control"),/private, no-store/);const workload=await workloadResponse.json();assert.ok(workload.rows.some(row=>row.id==="staff"));assert.doesNotMatch(JSON.stringify(workload),/fixture@example.invalid/);
    assert.equal((await send("detailed-lead-export",auth)).status,404);process.env.CRM_DETAILED_LEAD_EXPORT_ENABLED="true";process.env.CRM_MOBILE_DETAILED_LEAD_EXPORT_ENABLED="true";assert.equal((await send("detailed-lead-export")).status,401);role="counselor";assert.equal((await send("detailed-lead-export",auth)).status,403);role="owner";const detailed=await send("detailed-lead-export",auth);assert.equal(detailed.status,200);assert.match(detailed.headers.get("Cache-Control"),/private, no-store/);assert.match((await detailed.json()).csv,/details/);delete process.env.CRM_DETAILED_LEAD_EXPORT_ENABLED;delete process.env.CRM_MOBILE_DETAILED_LEAD_EXPORT_ENABLED;
    const csvResponse=await send("intake-export?months=3",auth);assert.equal(csvResponse.status,200);assert.match(csvResponse.headers.get("Cache-Control"),/private, no-store/);const csv=await csvResponse.json();assert.match(csv.csv,/UTC creation month/);assert.doesNotMatch(csv.csv,/fixture@example.invalid/);assert.equal((await send("intake-export?months=13",auth)).status,400);
    const intakeResponse=await send("intake-report",auth);assert.equal(intakeResponse.status,200);assert.match(intakeResponse.headers.get("Cache-Control"),/private, no-store/);const intake=await intakeResponse.json();assert.equal(intake.intake.months.length,12);assert.deepEqual(Object.keys(intake).sort(),["asOf","intake","teamScoped","total","truncated"]);
    const connectionResponse=await send("connection-report",auth);
    assert.equal(connectionResponse.status,200);assert.match(connectionResponse.headers.get("Cache-Control"),/private, no-store/);
    const connection=await connectionResponse.json();assert.equal(connection.connection.recorded,1);assert.equal(connection.connection.averageHours,2);assert.equal(connection.connection.timed,1);assert.deepEqual(Object.keys(connection).sort(),["asOf","connection","teamScoped","total","truncated"]);
    role="manager";managerScope="team";
    assert.equal((await send("connection-report",auth)).status,403);
    assert.equal((await send("intake-report",auth)).status,403);
    assert.equal((await send("intake-export",auth)).status,403);
    assert.equal((await send("workload-report",auth)).status,403);
    assert.equal((await send("workload-enquiries?owner=staff",auth)).status,403);
    assert.equal((await send("task-deadline-report",auth)).status,403);
    assert.equal((await send("task-deadline-entries?owner=staff",auth)).status,403);
    assert.equal((await send("aged-enquiries",auth)).status,403);
    managerScope="";role="owner";delete process.env.CRM_FIRST_CONNECTED_PROJECTION_ENABLED;
    process.env.CRM_CSV_REVIEW_ENABLED='true';const csvReview=await vite.ssrLoadModule('/app/admin/csv-review-api.ts');const csvForm=()=>{const form=new FormData();form.set('csv',new File(['ID,Name,Status\n1,Synthetic,New\n'],'synthetic.csv',{type:'text/csv'}));form.set('delimiter',',');form.set('status','3');form.set('owner','0');return form;};const csvRequest=origin=>new Request('https://crm.example.invalid/admin/csv-review',{method:'POST',headers:{Cookie:cookie,Origin:origin},body:csvForm()});const csvResult=await csvReview.action({request:csvRequest('https://crm.example.invalid')});const csvResultData=await csvResult.json();assert.equal(csvResultData.rows,1);assert.deepEqual(csvResultData.statuses,['New']);await assert.rejects(()=>csvReview.action({request:csvRequest('https://outside.invalid')}),error=>error.status===403);role='counselor';await assert.rejects(()=>csvReview.action({request:csvRequest('https://crm.example.invalid')}),error=>error.status===403);role='owner';assert.equal((await send('csv-review',auth)).status,404);process.env.CRM_MOBILE_CSV_REVIEW_ENABLED='true';const mobileCsvSetup=await send('csv-review',auth);assert.equal(mobileCsvSetup.status,200);assert.match(mobileCsvSetup.headers.get('Cache-Control'),/no-store/);assert.ok((await mobileCsvSetup.json()).stages.includes('New'));const mobileCsv=await send('csv-review',{method:'POST',headers:auth.headers,body:csvForm()});assert.equal(mobileCsv.status,200);assert.equal((await mobileCsv.json()).rows,1);
    {
      const headers='Name,Phone,Email,Source,Country,Address,Last Qualification';
      const body=headers+'\r\nSynthetic,p:+12025550115,hidden@example.invalid,Sample,Destination,Test street,Sample award';
      const form=(content,mapping)=>{
        const data=new FormData();
        data.set('csv',new File([content],'synthetic.csv',{type:'text/csv'}));
        data.set('delimiter',',');
        if(mapping)data.set('mapping',JSON.stringify(mapping));
        return data;
      };
      const post=(content,mapping)=>send('csv-review',{method:'POST',headers:auth.headers,body:form(content,mapping)});
      const initial=await (await post(body)).json();
      assert.equal(initial.sheet.cleanedPhones,1);
      const mapping={preset:initial.sheet.preset,sourceSystem:'direct-lead-sheet-v1',checksum:initial.checksum,stage:'New',service:'Education',owner:''};
      const web=await csvReview.action({request:new Request('https://crm.example.invalid/admin/csv-review',{method:'POST',headers:{Cookie:cookie,Origin:'https://crm.example.invalid'},body:form(body,mapping)})});
      const mobile=await post(body,mapping);
      assert.equal(web.status,200);
      assert.equal(mobile.status,200);
      const checked=await mobile.json();
      assert.deepEqual(checked,await web.json());
      assert.equal(checked.summary.ready,1);
      assert.doesNotMatch(JSON.stringify(checked),/Test street|Sample award|hidden@/);
      assert.equal((await post(body.replace('Test street','Other place'),mapping)).status,400);
    }
    const {mkdtemp,realpath,rm}=await import('node:fs/promises'),{join}=await import('node:path'),{tmpdir}=await import('node:os'),{stageCsvJob}=await import('../scripts/csv-import-jobs.mjs'),discoveryRoot=await realpath(await mkdtemp(join(await realpath(tmpdir()),'crm-discovery-api-')));try{
      const statusPath=join(discoveryRoot,'status.json');
      await (await import('node:fs/promises')).writeFile(statusPath,JSON.stringify({
        version:1,state:'paused',mode:'preview',checkedAt:new Date().toISOString(),private:'DO_NOT_FORWARD'
      }),{mode:0o600});
      const reviewPage=await vite.ssrLoadModule('/app/admin/csv-review.tsx');
      const loadReview=()=>reviewPage.loader({request:new Request('https://crm.example.invalid/admin/csv-review',{headers:{Cookie:cookie}})});
      assert.equal((await loadReview()).data.espoStatus,undefined);
      assert.equal((await loadReview()).data.espoCatchup,undefined);
      const catchupPath=join(discoveryRoot,'catchup.json');
      await (await import('node:fs/promises')).writeFile(catchupPath,JSON.stringify({
        version:1,kind:'espo-catchup',checkedAt:new Date().toISOString(),locked:true,requiresRecovery:true,blocked:true,
        counts:{rows:5,matched:3,create:1,update:1,statuses:3,owners:1,withResponses:2,responses:4,earlierResponses:1,
          matchedResponses:2,matchedEarlier:0,preservedCRMEdits:0,missingConfirmed:0,identityConflict:0,
          localConflict:0,contactConflict:0,invalidOwner:0,outsideExport:0,contactRestrictions:0}
      }),{mode:0o600});
      process.env.CRM_ESPO_CATCHUP_STATUS_FILE=catchupPath;
      process.env.CRM_ESPO_STATUS_FILE=statusPath;
      try {
        const setup=await(await send('csv-review',auth)).json();
        const page=await loadReview();
        assert.equal(setup.espoStatus.label,'Paused');
        assert.equal(page.data.espoStatus.label,'Paused');
        assert.equal(setup.espoCatchup.label,'Recovery pending');
        assert.equal(setup.espoCatchup.counts.matched,3);
        assert.equal(setup.espoCatchup.counts.earlierResponses,1);
        assert.deepEqual(setup.espoCatchup,page.data.espoCatchup);
        assert.doesNotMatch(JSON.stringify([setup,page.data]),/DO_NOT_FORWARD|status\.json|catchup\.json/);
        role='admin';assert.equal((await loadReview()).data.espoStatus.attention,true);
        assert.equal((await loadReview()).data.espoCatchup.counts.update,1);
        role='manager';await assert.rejects(loadReview,error=>error.status===403);
        assert.equal((await send('csv-review',auth)).status,403);
        role='owner';changeAccessOnRead=2;
        assert.equal((await send('csv-review',auth)).status,403);
        role='owner';changeAccessOnRead=2;
        await assert.rejects(loadReview,error=>error.status===403);
      } finally {role='owner';changeAccessOnRead=0;delete process.env.CRM_ESPO_STATUS_FILE;delete process.env.CRM_ESPO_CATCHUP_STATUS_FILE;}
      process.env.CRM_CSV_JOB_DIRECTORY=discoveryRoot;process.env.CRM_CSV_STAGE_ENABLED='true';process.env.CRM_CSV_STAGE_IDEMPOTENCY_ENABLED='true';process.env.CRM_CSV_DISCOVERY_ENABLED='true';const discoveryJob=await stageCsvJob(discoveryRoot,{csv:Buffer.from('ID,Name,Status\n1,Synthetic,New\n'),mapping:{sourceSystem:'synthetic',columns:{id:1,name:2,status:3},statusMap:{New:'New'},ownerMap:{},allowUnassigned:true},delimiter:',',actor:'staff'});const found=await send('csv-job-discovery',auth);assert.equal(found.status,200);assert.match(found.headers.get('Cache-Control'),/no-store/);assert.ok((await found.json()).references.some(row=>row.id===discoveryJob.id));role='counselor';assert.equal((await send('csv-job-discovery',auth)).status,403);role='owner';}finally{delete process.env.CRM_CSV_JOB_DIRECTORY;delete process.env.CRM_CSV_STAGE_ENABLED;delete process.env.CRM_CSV_STAGE_IDEMPOTENCY_ENABLED;delete process.env.CRM_CSV_DISCOVERY_ENABLED;await rm(discoveryRoot,{recursive:true,force:true});}role='counselor';assert.equal((await send('csv-review',auth)).status,403);role='owner';delete process.env.CRM_MOBILE_CSV_REVIEW_ENABLED;delete process.env.CRM_CSV_REVIEW_ENABLED;

    assert.equal((await (await send("connection-report",auth)).json()).connection,null);
    consultations.push({...consultations[0],$id:"italy",leadId:"foreign",counselor:"other",counselorName:"Former counselor",destination:"Italy",destinationKey:"italy",heldOn:"2026-02-01"});
    const filtered = await send("consultation-report?destination=%20ITALY%20&counselor=other&from=2026-02-01&through=2026-02-01",auth);
    assert.equal(filtered.status,200);
    assert.match(filtered.headers.get("Cache-Control"),/private, no-store/);
    const report = await filtered.json();
    assert.equal(report.total,1);
    assert.equal(report.history[0].leadName,"Other lead");
    assert.equal(report.history[0].destination,"Italy");
    assert.deepEqual(Object.keys(report.history[0]).sort(),["counselorName","destination","heldOn","id","leadId","leadName"]);
    assert.equal(report.people.length,2);
    assert.equal((await send("consultation-report?summary=1&destination=Italy",auth)).status,404);process.env.CRM_CONSULTATION_SUMMARY_ENABLED='true';const summaryResponse=await send("consultation-report?summary=1&destination=Italy",auth);assert.equal(summaryResponse.status,200);assert.match(summaryResponse.headers.get('Cache-Control'),/private, no-store/);const consultationSummaryData=await summaryResponse.json();assert.equal(consultationSummaryData.matched,1);assert.equal(consultationSummaryData.rows[0].destination,'Italy');assert.ok(!JSON.stringify(consultationSummaryData).includes('Other lead'));const exportResponse=await send('consultation-report?export=1&destination=Italy',auth);assert.equal(exportResponse.status,200);const exportData=await exportResponse.json();assert.ok(exportData.csv.includes('Former counselor'));assert.ok(!exportData.csv.includes('Other lead'));delete process.env.CRM_CONSULTATION_SUMMARY_ENABLED;
    for (const excludes of ["destination=Italy&counselor=staff", "destination=Italy&from=2026-02-02", "destination=Germany&through=2025-12-31"]) {
      assert.equal((await (await send("consultation-report?"+excludes,auth)).json()).total,0);
    }
    const reportPage = await (await send("consultation-report?destination=Germany&page=2",auth)).json();
    assert.equal(reportPage.total,26);
    assert.equal(reportPage.history.length,1);
    assert.equal(reportPage.hasMore,false);
    assert.equal((await (await send("consultation-report?destination=Unknown",auth)).json()).total,0);
    for (const invalid of ["from=2026-02-30", "from=2026-02-02&through=2026-02-01", "counselor=bad%2Fid"]) {
      assert.equal((await send("consultation-report?"+invalid,auth)).status,400);
    }
    for (role of ["admin","manager"]) assert.equal((await send("consultation-report",auth)).status,200);
    managerScope = "team";
    assert.equal((await send("consultation-report",auth)).status,403);
    managerScope = "";
    role = "editor";
    assert.equal((await send("consultation-report",auth)).status,403);
    const editorialWorkspace=await send("workspace",auth);assert.equal(editorialWorkspace.status,200);const editorialData=await editorialWorkspace.json();assert.equal(editorialData.contentOnly,true);assert.deepEqual(editorialData.viewer,{staffId:'staff',role});assert.deepEqual(editorialData.leads,[]);assert.deepEqual(editorialData.tasks,[]);
    const articleList=await send("articles?page=1",auth);assert.equal(articleList.status,200);assert.match(articleList.headers.get("Cache-Control"),/private, no-store/);const articles=await articleList.json();assert.equal(articles.articles[0].id,"synthetic-article");assert.equal(articles.filterAvailable,false);assert.equal(articles.searchAvailable,false);assert.equal((await send("articles?search=Germany",auth)).status,404);process.env.CRM_MOBILE_ARTICLE_SEARCH_ENABLED="true";assert.equal((await send("articles?search=ab",auth)).status,400);assert.equal((await send("articles?search=Germany",auth)).status,200);delete process.env.CRM_MOBILE_ARTICLE_SEARCH_ENABLED;assert.equal((await send("articles?status=draft",auth)).status,404);process.env.CRM_MOBILE_ARTICLE_FILTER_ENABLED="true";assert.equal((await send("articles?status=invalid",auth)).status,400);assert.equal((await send("articles?status=draft&section=education",auth)).status,200);assert.equal((await send("articles?author=Synthetic",auth)).status,200);delete process.env.CRM_MOBILE_ARTICLE_FILTER_ENABLED;assert.doesNotMatch(JSON.stringify(articles),/private metadata|Synthetic body/);
    assert.equal((await send("article-duplicate",auth)).status,404);process.env.CRM_ARTICLE_DUPLICATE_ENABLED="true";const duplicateForm=await send("article-duplicate",auth);assert.equal(duplicateForm.status,200);const duplicateToken=(await duplicateForm.json()).submissionId;assert.match(duplicateToken,/^[a-f0-9-]{36}$/);assert.equal((await (await send("article?id=synthetic-article",auth)).json()).duplicateAvailable,true);const duplicateRequest=body=>({...auth,method:"POST",headers:{...auth.headers,"Content-Type":"application/json"},body:JSON.stringify(body)});assert.equal((await send("article-duplicate?id=synthetic-article",duplicateRequest({submissionId:duplicateToken,version:1,title:"Copy",slug:"copy",extra:true}))).status,400);assert.equal((await send("article-duplicate?id=synthetic-article",duplicateRequest({submissionId:duplicateToken,version:99,title:"Copy",slug:"copy"}))).status,409);delete process.env.CRM_ARTICLE_DUPLICATE_ENABLED;
    assert.equal((await send("article-tags?id=synthetic-article",auth)).status,404);process.env.CRM_ARTICLE_TAGS_ENABLED="true";const tagResponse=await send("article-tags?id=synthetic-article",auth);assert.equal(tagResponse.status,200);assert.equal((await (await send("article?id=synthetic-article",auth)).json()).tagsAvailable,true);const tagRequest=body=>({...auth,method:"PATCH",headers:{...auth.headers,"Content-Type":"application/json"},body:JSON.stringify(body)});assert.equal((await send("article-tags?id=synthetic-article",tagRequest({version:1,operation:{action:"add",name:"X",slug:"Bad Slug"}}))).status,400);assert.equal((await send("article-tags?id=synthetic-article",tagRequest({version:99,operation:{action:"add",name:"X",slug:"x"}}))).status,409);delete process.env.CRM_ARTICLE_TAGS_ENABLED;
    assert.equal((await send("article-featured?id=synthetic-article",auth)).status,404);process.env.CRM_ARTICLE_FEATURED_ENABLED="true";assert.equal((await send("article-featured?id=synthetic-article",auth)).status,200);assert.equal((await (await send("article?id=synthetic-article",auth)).json()).featuredAvailable,true);const featuredRequest=body=>({...auth,method:"PATCH",headers:{...auth.headers,"Content-Type":"application/json"},body:JSON.stringify(body)});assert.equal((await send("article-featured?id=synthetic-article",featuredRequest({version:1,featured:"yes"}))).status,400);assert.equal((await send("article-featured?id=synthetic-article",featuredRequest({version:99,featured:true}))).status,409);delete process.env.CRM_ARTICLE_FEATURED_ENABLED;
    assert.equal((await send("article-image-details?id=synthetic-article",auth)).status,404);process.env.CRM_ARTICLE_IMAGE_DETAILS_ENABLED="true";assert.equal((await send("article-image-details?id=synthetic-article",auth)).status,400);const imageDetailsRequest=body=>({...auth,method:"PATCH",headers:{...auth.headers,"Content-Type":"application/json"},body:JSON.stringify(body)});assert.equal((await send("article-image-details?id=synthetic-article",imageDetailsRequest({version:1,alt:1,caption:""}))).status,400);assert.equal((await send("article-image-details?id=synthetic-article",imageDetailsRequest({version:99,alt:"Alt",caption:"Caption"}))).status,409);delete process.env.CRM_ARTICLE_IMAGE_DETAILS_ENABLED;
    assert.equal((await send("article-social?id=synthetic-article",auth)).status,404);process.env.CRM_ARTICLE_SOCIAL_ENABLED="true";assert.equal((await send("article-social?id=synthetic-article",auth)).status,200);assert.equal((await (await send("article?id=synthetic-article",auth)).json()).socialAvailable,true);const socialRequest=body=>({...auth,method:"PATCH",headers:{...auth.headers,"Content-Type":"application/json"},body:JSON.stringify(body)});assert.equal((await send("article-social?id=synthetic-article",socialRequest({version:1,values:{og_title:"x"}}))).status,400);delete process.env.CRM_ARTICLE_SOCIAL_ENABLED;
    assert.equal((await send("article-bulk-archive",{...auth,method:"POST"})).status,404);process.env.CRM_ARTICLE_BULK_ARCHIVE_ENABLED="true";process.env.CRM_MOBILE_ARTICLE_BULK_ARCHIVE_ENABLED="true";assert.equal((await (await send("articles?page=1",auth)).json()).bulkArchiveAvailable,false);role="publisher";assert.equal((await (await send("articles?page=1",auth)).json()).bulkArchiveAvailable,true);const bulkRequest=entries=>({...auth,method:"POST",headers:{...auth.headers,"Content-Type":"application/json"},body:JSON.stringify({entries})});assert.equal((await send("article-bulk-archive",bulkRequest([{id:"synthetic-article",version:1},{id:"synthetic-article",version:1}]))).status,400);role="editor";assert.equal((await send("article-bulk-archive",bulkRequest([{id:"synthetic-article",version:1}]))).status,403);delete process.env.CRM_ARTICLE_BULK_ARCHIVE_ENABLED;delete process.env.CRM_MOBILE_ARTICLE_BULK_ARCHIVE_ENABLED;
    assert.equal((await send("article-recovery?id=synthetic-article",auth)).status,404);process.env.CRM_ARTICLE_RECOVERY_ENABLED="true";process.env.CRM_MOBILE_ARTICLE_RECOVERY_ENABLED="true";assert.equal((await (await send("article?id=synthetic-article",auth)).json()).recoveryAvailable,true);const recoveryResponse=await send("article-recovery?id=synthetic-article",auth);assert.equal(recoveryResponse.status,200);assert.deepEqual(await recoveryResponse.json(),{draft:null,revision:0});role="counselor";assert.equal((await send("article-recovery?id=synthetic-article",auth)).status,403);role="editor";const recoveryBodyRequest=body=>({...auth,method:"PATCH",headers:{...auth.headers,"Content-Type":"application/json"},body:JSON.stringify(body)});assert.equal((await send("article-recovery-body?id=synthetic-article",recoveryBodyRequest({postVersion:1,revision:0,body:"x",extra:true}))).status,400);role="counselor";assert.equal((await send("article-recovery-body?id=synthetic-article",recoveryBodyRequest({postVersion:1,revision:0,body:"x"}))).status,403);role="editor";assert.equal((await (await send("article?id=synthetic-article",auth)).json()).metadataRecoveryAvailable,false);const metadataRecoveryRequest=body=>({...auth,method:"PATCH",headers:{...auth.headers,"Content-Type":"application/json"},body:JSON.stringify(body)});assert.equal((await send("article-recovery-metadata?id=synthetic-article",metadataRecoveryRequest({postVersion:1,revision:0,details:{}}))).status,404);process.env.CRM_MOBILE_ARTICLE_METADATA_ENABLED="true";process.env.CRM_MOBILE_ARTICLE_METADATA_RECOVERY_ENABLED="true";assert.equal((await (await send("article?id=synthetic-article",auth)).json()).metadataRecoveryAvailable,true);assert.equal((await send("article-recovery-metadata?id=synthetic-article",metadataRecoveryRequest({postVersion:1,revision:0,details:{},extra:true}))).status,400);role="counselor";assert.equal((await send("article-recovery-metadata?id=synthetic-article",metadataRecoveryRequest({postVersion:1,revision:0,details:{title:"x",excerpt:"",author:"",metaTitle:"",metaDescription:""}}))).status,403);delete process.env.CRM_MOBILE_ARTICLE_METADATA_ENABLED;delete process.env.CRM_MOBILE_ARTICLE_METADATA_RECOVERY_ENABLED;role="editor";assert.equal((await send("article-recovery-visual?id=synthetic-article",metadataRecoveryRequest({postVersion:1,revision:0,changes:[],previousChanges:[]}))).status,404);process.env.CRM_MOBILE_ARTICLE_VISUAL_ENABLED="true";process.env.CRM_MOBILE_ARTICLE_VISUAL_RECOVERY_ENABLED="true";assert.equal((await (await send("article?id=synthetic-article",auth)).json()).visualRecoveryAvailable,true);assert.equal((await send("article-recovery-visual?id=synthetic-article",metadataRecoveryRequest({postVersion:1,revision:0,changes:[],previousChanges:[],extra:true}))).status,400);assert.equal((await send("article-recovery-visual?id=synthetic-article&version=1&revision=0",auth)).status,400);role="counselor";assert.equal((await send("article-recovery-visual?id=synthetic-article",metadataRecoveryRequest({postVersion:1,revision:0,changes:[],previousChanges:[]}))).status,403);delete process.env.CRM_MOBILE_ARTICLE_VISUAL_ENABLED;delete process.env.CRM_MOBILE_ARTICLE_VISUAL_RECOVERY_ENABLED;role="editor";const recoveryRequest=body=>({...auth,method:"POST",headers:{...auth.headers,"Content-Type":"application/json"},body:JSON.stringify(body)});assert.equal((await send("article-recovery?id=synthetic-article",recoveryRequest({intent:"discard",revision:1,extra:true}))).status,400);delete process.env.CRM_ARTICLE_RECOVERY_ENABLED;delete process.env.CRM_MOBILE_ARTICLE_RECOVERY_ENABLED;
    assert.equal((await send("article-canonical?id=synthetic-article",auth)).status,404);process.env.CRM_ARTICLE_CANONICAL_ENABLED="true";assert.equal((await send("article-canonical?id=synthetic-article",auth)).status,200);assert.equal((await (await send("article?id=synthetic-article",auth)).json()).canonicalAvailable,true);const canonicalRequest=body=>({...auth,method:"PATCH",headers:{...auth.headers,"Content-Type":"application/json"},body:JSON.stringify(body)});assert.equal((await send("article-canonical?id=synthetic-article",canonicalRequest({version:1,canonical:"http://example.invalid/"}))).status,400);assert.equal((await send("article-canonical?id=synthetic-article",canonicalRequest({version:99,canonical:""}))).status,409);delete process.env.CRM_ARTICLE_CANONICAL_ENABLED;
    const articleResponse=await send("article?id=synthetic-article",auth);assert.equal(articleResponse.status,200);assert.doesNotMatch(JSON.stringify(await articleResponse.json()),/private metadata|Synthetic body/);assert.equal((await send("article?id=missing",auth)).status,404);
    const metadataPayload={version:1,title:"Synthetic title",excerpt:"Synthetic excerpt",metaTitle:"",metaDescription:"",author:"Synthetic author"};
    const metadataRequest=body=>({...auth,method:"PATCH",headers:{...auth.headers,"Content-Type":"application/json"},body:JSON.stringify(body)});
    assert.equal((await send("article-metadata?id=synthetic-article",metadataRequest(metadataPayload))).status,404);
    process.env.CRM_MOBILE_ARTICLE_METADATA_ENABLED="true";
    assert.equal((await (await send("article?id=synthetic-article",auth)).json()).metadataEditAvailable,true);
    assert.equal((await send("article-metadata?id=synthetic-article",metadataRequest({...metadataPayload,status:"published"}))).status,400);
    assert.equal((await send("article-metadata?id=missing",metadataRequest(metadataPayload))).status,404);
    const publicationPayload={version:1,status:"published",publishedAt:""};
    const reviewRequest=body=>send('article-review?id=synthetic-article',{...metadataRequest(body),method:'POST'});
    assert.equal((await reviewRequest({version:1})).status,404);
    assert.equal((await send("article-publication?id=synthetic-article",metadataRequest(publicationPayload))).status,404);
    process.env.CRM_MOBILE_ARTICLE_PUBLICATION_ENABLED="true";
    assert.equal((await (await send("article?id=synthetic-article",auth)).json()).publicationAvailable,false);
    assert.equal((await send("article-publication?id=synthetic-article",metadataRequest(publicationPayload))).status,403);
    assert.equal((await (await send('article?id=synthetic-article',auth)).json()).reviewAvailable,true);
    assert.equal((await reviewRequest(publicationPayload)).status,400);
    assert.equal((await reviewRequest({version:2})).status,409);
    role="publisher";assert.equal((await (await send("article?id=synthetic-article",auth)).json()).publicationAvailable,true);
    assert.equal((await send("article-publication?id=synthetic-article",metadataRequest({...publicationPayload,body:"unsafe"}))).status,400);
    assert.equal((await send("article-publication?id=missing",metadataRequest(publicationPayload))).status,404);role="editor";
    const appendPayload={version:1,heading:"Synthetic heading",text:"Synthetic text"};
    assert.equal((await send("article-append?id=synthetic-article",metadataRequest(appendPayload))).status,404);
    process.env.CRM_MOBILE_ARTICLE_APPEND_ENABLED="true";
    assert.equal((await (await send("article?id=synthetic-article",auth)).json()).appendAvailable,true);
    assert.equal((await send("article-append?id=synthetic-article",metadataRequest({...appendPayload,body:"unsafe"}))).status,400);
    assert.equal((await send("article-append?id=missing",metadataRequest(appendPayload))).status,404);
    const createPayload={submissionId:"123e4567-e89b-42d3-a456-426614174000",title:"Synthetic draft",slug:"synthetic-draft",section:"education",text:"Synthetic text"};
    const createRequest=body=>({...auth,method:"POST",headers:{...auth.headers,"Content-Type":"application/json"},body:JSON.stringify(body)});
    assert.equal((await send("article-create",auth)).status,404);process.env.CRM_MOBILE_ARTICLE_CREATE_ENABLED="true";
    assert.equal((await send("article-create",auth)).status,200);assert.equal((await (await send("articles",auth)).json()).createAvailable,true);
    assert.equal((await send("article-create",createRequest({...createPayload,status:"published"}))).status,400);
    assert.equal((await send("article-revisions?id=synthetic-article",auth)).status,404);process.env.CRM_MOBILE_ARTICLE_REVISIONS_ENABLED="true";
    assert.equal((await (await send("article?id=synthetic-article",auth)).json()).revisionAvailable,true);
    assert.equal((await send("article-restore?id=synthetic-article",createRequest({revisionId:"rev",version:1,body:"unsafe"}))).status,400);
    assert.equal((await send("article-revision?id=synthetic-article&revision=..%2Fbad",auth)).status,400);
    assert.equal((await send("article-cover-images?page=1",auth)).status,404);process.env.CRM_MOBILE_ARTICLE_COVER_ENABLED="true";
    assert.equal((await (await send("article?id=synthetic-article",auth)).json()).coverAvailable,true);
    assert.equal((await send("article-cover?id=synthetic-article",metadataRequest({mediaId:"image",version:1,body:"unsafe"}))).status,400);
    assert.equal((await send("article-media-upload",auth)).status,404);process.env.CRM_MOBILE_ARTICLE_MEDIA_UPLOAD_ENABLED="true";
    assert.equal((await send("article-media-upload",auth)).status,200);assert.equal((await (await send("articles",auth)).json()).mediaUploadAvailable,true);
    assert.equal((await send("article-media-upload",{...auth,method:"POST",headers:{...auth.headers,"Content-Type":"application/json"},body:"{}"})).status,400);
    assert.equal((await send("article-media-library?page=1",auth)).status,404);process.env.CRM_MOBILE_ARTICLE_MEDIA_LIBRARY_ENABLED="true";
    assert.equal((await (await send("articles",auth)).json()).mediaLibraryAvailable,true);
    assert.equal((await send("article-media-visibility?id=image",metadataRequest({published:true,expected:false,extra:true}))).status,400);
    assert.equal((await send("article-body-source?id=synthetic-article",auth)).status,404);process.env.CRM_MOBILE_ARTICLE_BODY_ENABLED="true";
    assert.equal((await (await send("article?id=synthetic-article",auth)).json()).bodyEditAvailable,true);
    const bodySource=await (await send("article-body-source?id=synthetic-article",auth)).json();assert.equal(bodySource.body,"<p>Synthetic body</p>");assert.doesNotMatch(JSON.stringify(bodySource),/private metadata/);
    const bodyPreview=await send("article-body-preview?id=synthetic-article",metadataRequest({version:1,body:"<p>Example</p><script>unsafe()</script>"}));assert.equal(bodyPreview.status,200);const previewData=await bodyPreview.json();assert.equal(previewData.sanitizedChanged,true);assert.doesNotMatch(JSON.stringify(previewData),/unsafe/);
    assert.equal((await send("article-body?id=synthetic-article",metadataRequest({version:1,body:"<p>Example</p>",acceptSanitization:true,extra:true}))).status,400);
    assert.equal((await send("article-visual-blocks?id=synthetic-article",auth)).status,404);process.env.CRM_MOBILE_ARTICLE_VISUAL_ENABLED="true";
    assert.equal((await (await send("article?id=synthetic-article",auth)).json()).visualEditAvailable,true);
    const visualBlocks=await (await send("article-visual-blocks?id=synthetic-article",auth)).json();assert.equal(visualBlocks.blocks[0].text,"Synthetic body");
    assert.equal(visualBlocks.previewAvailable,true);
    const visualPreview=body=>send('article-visual-preview?id=synthetic-article',{...metadataRequest(body),method:'POST'});
    const previewResponse=await visualPreview({version:1,changes:[{index:0,text:'Text preview'}]});
    assert.equal(previewResponse.status,200);assert.match(previewResponse.headers.get('Cache-Control'),/no-store/);
    assert.equal((await previewResponse.json()).body.blocks[0].runs[0].text,'Text preview');
    assert.equal((await visualPreview({version:2,changes:[{index:0,text:'Stale'}]})).status,409);
    assert.equal((await visualPreview({version:1,changes:[],operation:{type:'delete',index:0}})).status,400);
    assert.equal((await visualPreview({version:1,operation:{type:'video',after:0,url:'https://example.invalid',title:'Demo'}})).status,404);
    const videoOperation={type:'video',after:0,url:'https://evil.invalid/video',title:'Synthetic'};
    assert.equal((await send('article-visual-structure?id=synthetic-article',metadataRequest({version:1,operation:videoOperation}))).status,404);
    process.env.CRM_MOBILE_ARTICLE_VIDEO_ENABLED='true';assert.equal((await(await send('article-visual-blocks?id=synthetic-article',auth)).json()).videoAvailable,true);
    assert.equal((await send('article-visual-structure?id=synthetic-article',metadataRequest({version:1,operation:videoOperation}))).status,400);delete process.env.CRM_MOBILE_ARTICLE_VIDEO_ENABLED;

    assert.equal((await send("article-visual-blocks?id=synthetic-article",metadataRequest({version:1,changes:[],extra:true}))).status,400);
    assert.equal((await send("article-visual-structure?id=synthetic-article",metadataRequest({version:1,operation:{type:"delete",index:0},extra:true}))).status,400);
    assert.equal((await send("article-visual-structure?id=synthetic-article",metadataRequest({version:1,operation:{type:"delete",index:9}}))).status,400);
    assert.equal((await send("article-visual-structure?id=synthetic-article",metadataRequest({version:1,operation:{type:"list",after:0,ordered:false,items:[]}}))).status,400);
    assert.equal((await send("article-visual-structure?id=synthetic-article",metadataRequest({version:1,operation:{type:"table",after:0,headers:["A","B"],rows:[["only one"]]}}))).status,400);
    assert.equal((await send("article-visual-structure?id=synthetic-article",metadataRequest({version:1,operation:{type:"list-item",index:0,path:[0],position:"child",ordered:false,text:"Synthetic"}}))).status,400);
    assert.equal((await send("article-visual-structure?id=synthetic-article",metadataRequest({version:1,operation:{type:"list-item-change",index:0,path:[0],action:"delete"}}))).status,400);
    const articleBody=await send("article?id=synthetic-article&body=1",auth);assert.equal(articleBody.status,200);const readable=await articleBody.json();assert.equal(readable.bodyVersion,1);assert.equal(readable.body.blocks[0].runs[0].text,"Synthetic body");assert.doesNotMatch(JSON.stringify(readable),/private metadata/);
    role="counselor";assert.equal((await send("article-metadata?id=synthetic-article",metadataRequest(metadataPayload))).status,403);assert.equal((await send("article?id=synthetic-article&body=1",auth)).status,403);assert.equal((await send("articles",auth)).status,403);assert.equal((await send("article?id=synthetic-article",auth)).status,403);role="publisher";assert.equal((await send("articles",auth)).status,200);

    role = "counselor";
    assert.equal((await send("consultation-report",auth)).status,403);
    assert.equal((await send("applications")).status,401);
    const appList=await(await send("applications",auth)).json();assert.equal(appList.applications.length,1);assert.equal(appList.applications[0].notes,undefined);
    const searchCases=(search,stage="",page=1,deadline="")=>send("applications",{method:"POST",
      headers:{...auth.headers,"Content-Type":"application/json"},body:JSON.stringify({search,stage,page,deadline})});
    assert.equal((await searchCases("","bad")).status,400);
    const fillers=Array.from({length:25},(_,index)=>({...cases[0],$id:"filler-"+index,institution:"Example filler",course:"Example course"}));
    cases.unshift(...fillers);
    const sparse=await (await searchCases(" SYNTHETIC ",cases.at(-1).stage)).json();
    assert.deepEqual(sparse.applications,[]);assert.equal(sparse.hasMore,true);
    const matching=await (await searchCases("synthetic",cases.at(-1).stage,2)).json();
    assert.deepEqual(matching.applications.map(row=>row.id),["case"]);
    leads[0].owner="other";
    assert.deepEqual((await (await searchCases("synthetic","",2)).json()).applications,[]);
    leads[0].owner="staff";
    assert.equal((await searchCases("","",1,"bad")).status,400);
    cases.at(-1).deadline="2020-01-01T10:00:00Z";
    assert.equal((await (await searchCases("","",1,"overdue")).json()).hasMore,true);
    assert.deepEqual((await (await searchCases("synthetic","Shortlisted",2,"overdue")).json()).applications.map(row=>row.id),["case"]);
    // Current Staff clients opt in. A deadline on the second raw page must
    // become the first result within its filtered scope.
    const queueCases=(extra={},page=1,scope="")=>send("applications?caseList=1&page="+page+scope,{method:"POST",
      headers:{...auth.headers,"Content-Type":"application/json"},body:JSON.stringify({search:"",stage:"",deadline:"overdue",page,...extra})});
    const listed=await (await queueCases()).json();
    assert.equal(listed.caseList,1);assert.equal(listed.scope,"mine");assert.equal(listed.canViewAll,false);
    assert.deepEqual(listed.applications.map(r=>r.id),["case"]);assert.equal(listed.hasMore,false);
    assert.equal(listed.applications[0].applicant,leads[0].name);
    for(const key of ["notes","owner","email","phone"])assert.equal(Object.hasOwn(listed.applications[0],key),false);
    assert.equal((await queueCases({scope:"all"})).status,403);
    assert.equal((await queueCases({scope:"team"})).status,403);
    assert.equal((await queueCases({},1,"&leadId=foreign")).status,403);
    assert.equal((await queueCases({},1,"&leadId=owned&leadId=foreign")).status,400);
    assert.equal((await queueCases({page:2})).status,400);
    assert.equal((await queueCases({asOf:"2000-01-01T00:00:00.000Z"})).status,409);
    assert.equal((await queueCases({},2)).status,409);
    assert.equal((await (await queueCases({asOf:listed.asOf},2)).json()).asOf,listed.asOf);
    assert.equal((await (await queueCases({stage:"Submitted"})).json()).applications.length,0);
    assert.equal((await (await queueCases({stage:"Withdrawn"})).json()).applications.length,0);
    cases.at(-1).stage="Enrolled";
    assert.equal((await (await queueCases()).json()).applications.length,0);
    cases.at(-1).stage="Shortlisted";
    deadlineFailure=400;assert.equal((await queueCases()).status,503);
    assert.equal((await send("applications?caseList=1&page=1",auth)).status,200);
    deadlineFailure=403;assert.equal((await queueCases()).status,403);deadlineFailure=0;
    leads[0].owner="other";assert.equal((await (await queueCases()).json()).applications.length,0);
    leads[0].owner="staff";
    cases.at(-1).deadline="";
    const {matchesCaseDeadline}=await vite.ssrLoadModule("/app/admin/operations.server.ts");
    const deadlineClock=Date.parse("2030-01-01T18:59:00Z");
    const matchDeadline=(deadline,filter,stage="Submitted")=>matchesCaseDeadline({deadline,stage},filter,deadlineClock);
    assert.equal(matchDeadline("2030-01-01T18:58:59Z","overdue"),true);
    assert.equal(matchDeadline("2030-01-01T18:59:00Z","today"),true);
    assert.equal(matchDeadline("2030-01-01T19:00:00Z","today"),false);
    assert.equal(matchDeadline("2030-01-01T19:00:00Z","week"),true);
    assert.equal(matchDeadline("2030-01-07T19:00:00Z","week"),false);
    assert.equal(matchDeadline("2030-01-01T18:58:59Z","overdue","Withdrawn"),false);
    assert.equal(matchDeadline("invalid","week"),false);
    cases.splice(0,fillers.length);
    cases.unshift(...Array.from({length:25},(_,i)=>({...cases[0],$id:"different-"+i,leadId:"foreign"})));
    const leadCases=await (await send("applications?leadId=owned",auth)).json();
    assert.equal(leadCases.leadId,"owned");
    assert.deepEqual(leadCases.applications.map(row=>row.id),["case"]);
    assert.equal(leadCases.hasMore,false);
    assert.equal((await send("applications?leadId=foreign",auth)).status,403);
    assert.equal((await send("applications?leadId=bad%2Fid",auth)).status,400);
    assert.equal((await send("applications?leadId=missing",auth)).status,404);
    cases.splice(0,25);
    cases.unshift(...Array.from({length:25},(_,i)=>({...cases[0],$id:"same-"+i,institution:"Example filler",course:"Example course"})));
    const filteredLeadCases=await (await send("applications?leadId=owned",{
      method:"POST",headers:{...auth.headers,"Content-Type":"application/json"},
      body:JSON.stringify({page:2,search:"synthetic",stage:"Shortlisted"}),
    })).json();
    assert.deepEqual(filteredLeadCases.applications.map(row=>row.id),["case"]);
    leads[0].owner="other";
    assert.equal((await send("applications?leadId=owned&page=2",auth)).status,403);
    leads[0].owner="staff";
    cases.splice(0,25);
    assert.equal((await send('case-tracking?id=case',auth)).status,404);process.env.CRM_CASE_TRACKING_ENABLED='true';process.env.CRM_MOBILE_CASE_TRACKING_ENABLED='true';
    const tracking=await(await send('case-tracking?id=case',auth)).json();assert.equal(tracking.version,0);assert.equal(tracking.id,"case");assert.equal(tracking.application.institution,cases[0].institution);assert.equal(tracking.application.notes,undefined);const trackingPayload={caseVersion:cases[0].version,version:0,value:{reference:'Synthetic ref',conditions:'Synthetic condition',decision:'',nextAction:'Synthetic next'}};
    const updateTracking=body=>send('case-tracking?id=case',{method:'PATCH',headers:{...auth.headers,'Content-Type':'application/json'},body:JSON.stringify(body)});assert.equal((await updateTracking(trackingPayload)).status,200);assert.equal((await updateTracking(trackingPayload)).status,409);assert.equal((await(await send('case-tracking?id=case',auth)).json()).value.reference,'Synthetic ref');
    const trackingPage=await vite.ssrLoadModule('/app/admin/case-tracking.tsx');const trackingWeb=await trackingPage.loader({request:new Request('https://crm.example.invalid/admin/applications/case/tracking',{headers:{Cookie:cookie}}),params:{id:'case'}});assert.equal(trackingWeb.value.reference,'Synthetic ref');const trackingForm=new FormData();for(const [key,value] of Object.entries({caseVersion:String(cases[0].version),version:'1',reference:'Web ref',conditions:'',decision:'',nextAction:''}))trackingForm.set(key,value);const trackingResult=await trackingPage.action({request:new Request('https://crm.example.invalid/admin/applications/case/tracking',{method:'POST',headers:{Cookie:cookie,Origin:'https://crm.example.invalid'},body:trackingForm}),params:{id:'case'}});assert.equal(trackingResult.status,302);assert.equal((await(await send('case-tracking?id=case',auth)).json()).value.reference,'Web ref');
    leads[0].owner='other';assert.equal((await send('case-tracking?id=case',auth)).status,403);leads[0].owner='staff';delete process.env.CRM_CASE_TRACKING_ENABLED;delete process.env.CRM_MOBILE_CASE_TRACKING_ENABLED;events.splice(0,events.length,...events.filter(row=>row.event!=='Application tracking change requested'));
    process.env.CRM_CASE_FOLLOWUPS_ENABLED='true';process.env.CRM_MOBILE_CASE_FOLLOWUPS_ENABLED='true';const casePage=await(await send('case-followups?id=case',auth)).json();const caseTaskInput={caseVersion:casePage.caseVersion,submissionId:casePage.submissionId,title:'Synthetic application task',dueAt:'2030-01-01T10:00:00Z'};const createCaseTask=()=>send('case-followups?id=case',{method:'POST',headers:{...auth.headers,'Content-Type':'application/json'},body:JSON.stringify(caseTaskInput)});const caseCreated=await createCaseTask();assert.equal(caseCreated.status,200);const caseTask=await caseCreated.json();assert.equal(caseTask.caseId,"case");assert.equal(casePage.application.institution,cases[0].institution);assert.equal(casePage.application.notes,undefined);assert.equal(casePage.incomplete,false);assert.equal((await createCaseTask()).status,200);assert.equal((await(await send('case-followups?id=case',auth)).json()).tasks[0].id,caseTask.id);
    const caseFollowUpWeb=await vite.ssrLoadModule('/app/admin/case-followups.tsx');const caseFollowUpData=await caseFollowUpWeb.loader({request:new Request('https://crm.example.invalid/admin/applications/case/follow-ups',{headers:{Cookie:cookie}}),params:{id:'case'}});assert.equal(caseFollowUpData.tasks[0].id,caseTask.id);const caseFollowUpForm=new FormData();for(const [key,value] of Object.entries({caseVersion:String(caseFollowUpData.caseVersion),submissionId:caseFollowUpData.submissionId,title:'Synthetic web task',dueAt:'2030-01-02T10:00:00Z'}))caseFollowUpForm.set(key,value);const caseFollowUpResult=await caseFollowUpWeb.action({request:new Request('https://crm.example.invalid/admin/applications/case/follow-ups',{method:'POST',headers:{Cookie:cookie,Origin:'https://crm.example.invalid'},body:caseFollowUpForm}),params:{id:'case'}});assert.equal(caseFollowUpResult.status,302);for(let i=tasks.length-1;i>=0;i--)if(tasks[i].caseId==='case'){activities.delete(tasks[i].$id);tasks.splice(i,1);}events.splice(0,events.length,...events.filter(row=>row.event!=='Follow-up creation requested'));delete process.env.CRM_CASE_FOLLOWUPS_ENABLED;delete process.env.CRM_MOBILE_CASE_FOLLOWUPS_ENABLED;
    const detail=await(await send("application?id=case",auth)).json();
    assert.equal((await (await send("lead?id="+detail.leadId,auth)).json()).id,"owned");
    leads[0].owner="other";
    assert.equal((await send("lead?id="+detail.leadId,auth)).status,403);
    leads[0].owner="staff";
    assert.equal(detail.documentChecklistAvailable,true);
    assert.equal((await send("lead-documents?id=owned")).status,401);
    const docReply=await send("lead-documents?id=owned",auth);assert.equal(docReply.status,200);assert.match(docReply.headers.get("Cache-Control"),/no-store/);
    const docList=await docReply.json();assert.equal(docList.leadId,"owned");assert.equal(docList.documents.length,4);assert.equal(docList.documents[0].state,"Accepted");assert.equal(docList.documents[1].canReview,false);assert.equal(docList.documents[2].state,"Expired");
    assert.ok(docList.documents.every(row=>!["fileId","checksum","uploadedBy","leadId"].some(key=>key in row)));
    assert.equal((await send("lead-documents?id=foreign",auth)).status,403);
    assert.equal((await send('document-requests?id=owned',auth)).status,404);process.env.CRM_DOCUMENT_REQUEST_HISTORY_ENABLED='true';process.env.CRM_MOBILE_DOCUMENT_REQUEST_HISTORY_ENABLED='true';const requestList=await send('document-requests?id=owned',auth);assert.equal(requestList.status,200);assert.match(requestList.headers.get('Cache-Control'),/private, no-store/);const requestForm=await requestList.json();assert.equal(requestForm.leadId,'owned');const documentRequestInput={submissionId:requestForm.submissionId,category:'Passport',channel:'Email',note:'Synthetic document request'},postDocumentRequest=body=>send('document-requests?id=owned',{method:'POST',headers:{...auth.headers,'Content-Type':'application/json'},body:JSON.stringify(body)});assert.equal((await postDocumentRequest(documentRequestInput)).status,200);assert.equal((await postDocumentRequest(documentRequestInput)).status,200);assert.equal((await postDocumentRequest({...documentRequestInput,note:'Changed'})).status,409);const requestHistory=await (await send('document-requests?id=owned',auth)).json();assert.ok(requestHistory.items.some(item=>item.note==='Synthetic document request'));const requestWeb=await vite.ssrLoadModule('/app/admin/document-requests.tsx'),requestWebUrl='https://crm.example.invalid/admin/leads/owned/document-requests',webRequestData=await requestWeb.loader({request:new Request(requestWebUrl,{headers:{Cookie:cookie}}),params:{id:'owned'}});assert.equal(webRequestData.data.items.length,1);const webRequestBody=new URLSearchParams({submissionId:webRequestData.data.submissionId,category:'Transcript',channel:'Phone',note:'Synthetic web request'}),webRequestResult=await requestWeb.action({request:new Request(requestWebUrl,{method:'POST',headers:{Cookie:cookie,Origin:'https://crm.example.invalid'},body:webRequestBody}),params:{id:'owned'}});assert.equal(webRequestResult.success,true);for(const [id,row] of activities)if(row.event==='Document request logged')activities.delete(id);events.splice(0,events.length,...events.filter(row=>row.event!=='Document request logged'));delete process.env.CRM_DOCUMENT_REQUEST_HISTORY_ENABLED;delete process.env.CRM_MOBILE_DOCUMENT_REQUEST_HISTORY_ENABLED;

    const reviewDoc=body=>send("document-review?id=owned",{method:"POST",headers:{...auth.headers,"Content-Type":"application/json"},body:JSON.stringify(body)});
    assert.equal((await reviewDoc({documentId:"passport",status:"Accepted",expiryDay:"",reviewNotes:"",reviewVersion:-1})).status,400);
    const validReview={documentId:"passport",status:"Accepted",expiryDay:"2030-01-01",reviewNotes:"Synthetic reviewed note",reviewVersion:0};
    assert.equal((await reviewDoc(validReview)).status,200);assert.equal(reviewRecord.status,"Accepted");assert.equal(reviewRecord.reviewVersion,1);assert.equal(reviewRecord.reviewNotes,"Synthetic reviewed note");
    assert.equal((await reviewDoc({...validReview,status:"Needs replacement"})).status,409);
    assert.equal((await reviewDoc({...validReview,reviewVersion:1,expiryDay:"invalid"})).status,400);
    leads[0].owner="other";assert.equal((await reviewDoc({...validReview,reviewVersion:1})).status,403);leads[0].owner="staff";
    reassignDuringChecklist=true;assert.equal((await send("lead-documents?id=owned",auth)).status,403);reassignDuringChecklist=false;leads[0].owner="staff";
    assert.equal((await send("application-documents?id=case")).status,401);
    const checklistReply=await send("application-documents?id=case",auth);
    assert.match(checklistReply.headers.get("Cache-Control"),/no-store/);
    const checklist=(await checklistReply.json()).checklist;
    assert.deepEqual(checklist.slice(0,5),[
      {category:"Passport",status:"Ready"},{category:"Transcript",status:"Needs attention"},
      {category:"Degree certificate",status:"Needs attention"},{category:"English test",status:"Awaiting review"},
      {category:"Financial evidence",status:"Not uploaded"},
    ]);
    leads[0].owner="other";
    assert.equal((await send("application-documents?id=case",auth)).status,403);
    leads[0].owner="staff";
    reassignDuringChecklist=true;
    assert.equal((await send("application-documents?id=case",auth)).status,403);
    reassignDuringChecklist=false;leads[0].owner="staff";
    const patchCase=body=>send("application?id=case",{method:"PATCH",headers:{...auth.headers,"Content-Type":"application/json"},body:JSON.stringify(body)});
    assert.equal((await patchCase({version:1,stage:"invalid",deadline:""})).status,400);
    assert.equal((await patchCase({version:1,stage:detail.stages[1],deadline:"2026-12-01T10:00:00+05:00",notes:"overwrite"})).status,200);
    assert.equal(cases[0].notes,"private");assert.equal(cases[0].deadline,"2026-12-01T05:00:00.000Z");
    assert.equal((await patchCase({version:1,stage:detail.stages[0],deadline:""})).status,409);
    lostCaseAck=true;assert.equal((await patchCase({version:2,stage:detail.stages[0],deadline:""})).status,503);lostCaseAck=false;
    assert.equal((await(await send("application?id=case",auth)).json()).version,3);
    assert.equal((await patchCase({version:2,stage:detail.stages[1],deadline:""})).status,409);
    leads[0].owner="other";assert.equal((await send("application?id=case",auth)).status,403);leads[0].owner="staff";
    const detailsUpdate={version:3,stage:detail.stages[0],deadline:"",institution:"Updated institution",course:"Updated course",country:"Italy",intake:"Spring"};
    assert.equal(detail.detailEditing,true);
    assert.equal((await patchCase({...detailsUpdate,country:undefined})).status,400);
    assert.equal((await patchCase({...detailsUpdate,course:" "})).status,400);
    leads[0].owner="other";
    assert.equal((await patchCase(detailsUpdate)).status,403);
    leads[0].owner="staff";
    const updatedDetails=await patchCase({...detailsUpdate,kind:"Immigration",notes:"not writable"});
    assert.equal(updatedDetails.status,200);
    assert.equal((await updatedDetails.json()).institution,"Updated institution");
    assert.equal(cases[0].kind,"Education");assert.equal(cases[0].notes,"private");
    assert.equal((await patchCase(detailsUpdate)).status,409);
    assert.equal((await (await send("application?id=case",auth)).json()).intake,"Spring");
    const leadTasks=await (await send("follow-up-history?leadId=owned&status=Open",auth)).json();
    assert.equal(leadTasks.leadId,"owned");
    assert.ok(leadTasks.tasks.every(task=>task.leadId==="owned" && task.status==="Open"));
    assert.equal((await send("follow-up-history?leadId=foreign&status=Open",auth)).status,403);
    assert.equal((await send("follow-up-history?leadId=invalid%2Fid",auth)).status,400);
    const originalTaskStatus=tasks[0].status;
    tasks[0].status="Completed";tasks[0].outcome="Example recorded outcome";
    assert.equal((await send("follow-up-history")).status,401);
    assert.equal((await send("follow-up-history?status=Invalid",auth)).status,400);
    const taskHistory=await (await send("follow-up-history?status=Completed",auth)).json();
    assert.ok(taskHistory.tasks.some(row=>row.id==="task"));assert.ok(taskHistory.tasks.every(row=>row.status==="Completed"));
    assert.equal(taskHistory.tasks[0].outcome,"Example recorded outcome");
    leads[0].owner="other";
    assert.deepEqual((await (await send("follow-up-history",auth)).json()).tasks,[]);
    leads[0].owner="staff";tasks[0].status=originalTaskStatus;
    assert.equal((await send("appointments")).status,401);
    const appointmentList=await(await send("appointments",auth)).json();assert.equal(appointmentList.appointments.length,1);assert.equal(appointmentList.appointments[0].notes,undefined);
    const scopedAppointments=(page=1)=>send("appointments?leadId=owned&page="+page,auth);
    const otherMeetings=Array.from({length:25},(_,i)=>({...appointments[0],$id:"foreign-meeting-"+i,leadId:"foreign"}));
    appointments.unshift(...otherMeetings);
    const scopedFirst=await (await scopedAppointments()).json();
    assert.equal(scopedFirst.leadId,"owned");assert.equal(scopedFirst.hasMore,false);
    assert.deepEqual(scopedFirst.appointments.map(row=>row.id),["appointment"]);
    appointments.splice(0,25);
    appointments.unshift(...Array.from({length:25},(_,i)=>({...appointments[0],$id:"same-meeting-"+i})));
    assert.equal((await (await scopedAppointments()).json()).hasMore,true);
    assert.deepEqual((await (await scopedAppointments(2)).json()).appointments.map(row=>row.id),["appointment"]);
    leads[0].owner="other";
    assert.equal((await scopedAppointments(2)).status,403);
    leads[0].owner="staff";
    appointments.splice(0,25);
    assert.equal((await send("appointment?id=missing",auth)).status,404);
    const outcome=(body)=>send("appointment?id=appointment",{method:"PATCH",headers:{...auth.headers,"Content-Type":"application/json"},body:JSON.stringify(body)});
    const originalBooking = {...appointments[0]};
    const move = {action:"reschedule",version:1,startsAt:"2035-02-01T10:00+05:00",endsAt:"2035-02-01T11:00+05:00",reason:"Synthetic schedule change"};
    for (const invalid of [
      {reason:"  "}, {startsAt:"2035-02-01T10:00"}, {startsAt:"2035-02-30T10:00Z"},
      {endsAt:move.startsAt}, {status:"Completed"}, {endsAt:null},
      {startsAt:originalBooking.startsAt,endsAt:originalBooking.endsAt}
    ]) assert.equal((await outcome({...move,...invalid})).status,400);
    leads[0].owner="other";
    assert.equal((await outcome(move)).status,403);
    leads[0].owner="staff";
    process.env.CRM_COUNSELOR_AVAILABILITY_ENABLED='true';process.env.CRM_COUNSELOR_AVAILABILITY_ENFORCE_ENABLED='true';assert.equal((await outcome(move)).status,409);
    const moveDay=new Date('2035-02-01T05:00:00Z').getUTCDay();availabilitySchedule=JSON.stringify({timezone:'UTC',windows:[{day:moveDay,start:360,end:420}]});assert.equal((await outcome(move)).status,400);
    availabilitySchedule=JSON.stringify({timezone:'UTC',windows:[]});process.env.CRM_COUNSELOR_AVAILABILITY_OVERRIDE_ENABLED='true';process.env.CRM_MOBILE_COUNSELOR_AVAILABILITY_OVERRIDE_ENABLED='true';const overrideMove={...move,availabilityOverrideReason:'Manager approved'};assert.equal((await outcome(overrideMove)).status,403);role='manager';
    appointments.push({...originalBooking,$id:"busy-slot",startsAt:"2035-02-01T05:30Z",endsAt:"2035-02-01T06:30Z"});
    assert.equal((await outcome(overrideMove)).status,409);
    assert.deepEqual(appointments[0],originalBooking);
    appointments[1].startsAt="2035-02-01T06:00Z";
    const moved=await outcome({...overrideMove,notes:"ignored",title:"ignored",location:"ignored",leadId:"ignored",owner:"ignored"});
    assert.equal(moved.status,200);role='counselor';availabilitySchedule='';delete process.env.CRM_COUNSELOR_AVAILABILITY_ENABLED;delete process.env.CRM_COUNSELOR_AVAILABILITY_ENFORCE_ENABLED;delete process.env.CRM_COUNSELOR_AVAILABILITY_OVERRIDE_ENABLED;delete process.env.CRM_MOBILE_COUNSELOR_AVAILABILITY_OVERRIDE_ENABLED;
    const newSlot={startsAt:"2035-02-01T05:00:00.000Z",endsAt:"2035-02-01T06:00:00.000Z",version:2};
    assert.deepEqual(appointments[0],{...originalBooking,...newSlot});
    assert.equal((await moved.json()).notes,undefined);
    const moveAudit=[...activities.values()].findLast(row=>row.event==="Appointment saved");
    assert.deepEqual(JSON.parse(moveAudit.details),{appointmentId:"appointment",fromVersion:1,toVersion:2,status:"Booked",startsAt:newSlot.startsAt,endsAt:newSlot.endsAt,reason:move.reason,availabilityOverrideReason:'Manager approved',state:"completed"});
    assert.equal((await outcome(move)).status,409);
    appointments[0].status="Cancelled";
    assert.equal((await outcome({...move,version:2,startsAt:originalBooking.startsAt,endsAt:originalBooking.endsAt})).status,400);
    appointments.splice(0,2,originalBooking);
    assert.equal((await outcome({version:1,status:"Cancelled",reason:""})).status,400);
    assert.equal((await outcome({version:1,status:"Invalid",reason:"test"})).status,400);
    appointments[0].startsAt="2035-01-01T10:00:00Z";appointments[0].endsAt="2035-01-01T11:00:00Z";
    assert.equal((await outcome({version:1,status:"Completed",reason:"test"})).status,400);
    appointments[0].startsAt="2020-01-01T10:00:00Z";appointments[0].endsAt="2020-01-01T11:00:00Z";
    assert.equal((await outcome({version:1,status:"Cancelled",reason:"Synthetic cancellation",notes:"overwrite",title:"overwrite"})).status,200);
    assert.equal(appointments[0].notes,"private appointment notes");assert.equal(appointments[0].title,"Synthetic appointment");assert.equal(appointments[0].location,"Synthetic office");
    assert.equal((await outcome({version:1,status:"Completed",reason:"test"})).status,409);
    assert.equal((await outcome({version:2,status:"Completed",reason:"test"})).status,400);
    appointments[0].status="Booked";appointments[0].version=3;
    lostAppointmentAck=true;assert.equal((await outcome({version:3,status:"No show",reason:"Synthetic no show"})).status,503);lostAppointmentAck=false;
    assert.equal((await(await send("appointment?id=appointment",auth)).json()).status,"No show");
    assert.equal((await outcome({version:3,status:"Cancelled",reason:"test"})).status,409);
    leads[0].owner="other";assert.equal((await send("appointment?id=appointment",auth)).status,403);leads[0].owner="staff";
    const bookingContext=await(await send("lead?id=owned",auth)).json();
    assert.equal(bookingContext.bookingVersionCheck,true);
    const bookingToken=bookingContext.bookingSubmissionId;
    const booking={submissionId:bookingToken,title:"Synthetic meeting",location:"Example office",startsAt:"2036-01-01T10:00+05:00",endsAt:"2036-01-01T10:30+05:00"};
    const book=(input,id="owned",headers=auth.headers)=>send("appointments?id="+id,{method:"POST",headers:{...headers,"Content-Type":"application/json"},body:JSON.stringify(input)});
    assert.equal((await book(booking,"owned",{})).status,401);
    assert.equal((await book(booking,"foreign")).status,403);
    const webPick=await vite.ssrLoadModule('/app/admin/work.tsx');
    const fromCalendar=(values,suffix='')=>{
      const form=new FormData();
      for (const [k,v] of Object.entries(values)) form.set(k,String(v));
      return webPick.action({params:{},request:new Request('https://crm.example.invalid/admin/appointments?new=1'+suffix,
        {method:'POST',body:form,headers:{Cookie:cookie,Origin:'https://crm.example.invalid'}})});
    };
    const picked=await fromCalendar({intent:'appointment-enquiry',q:'ref:owned'});
    assert.deepEqual(picked.data.result.matches.map(row=>row.id),['owned']);
    assert.deepEqual(Object.keys(picked.data.result.matches[0]).sort(),['assigned','country','id','name','service','stage']);
    assert.equal(picked.init.headers['Cache-Control'],'private, no-store');
    assert.equal((await fromCalendar({intent:'appointment-enquiry',q:'ref:foreign'})).data.result.matches.length,0);
    assert.equal((await fromCalendar({intent:'appointment-enquiry',q:'ab'})).init.status,400);
    assert.equal((await fromCalendar({intent:'appointment-enquiry',q:'ref:owned',page:'0'})).init.status,400);
    const writeCount = appointments.length;
    const webFields={leadId:'owned',title:'Schedule test',startsAt:booking.startsAt,endsAt:booking.endsAt,status:'Booked'};
    assert.equal((await fromCalendar(webFields,'&leadId=foreign')).init.status,409);
    assert.equal((await fromCalendar({...webFields,selectedLeadVersion:leads[0].version+1},'&leadId=owned')).init.status,409);
    assert.equal(appointments.length,writeCount);
    assert.equal((await book({...booking,selectedLeadVersion:0})).status,400);
    assert.equal((await book({...booking,selectedLeadVersion:leads[0].version+1})).status,409);
    assert.equal((await book({...booking,selectedLeadVersion:leads[0].version,expectedLeadVersion:leads[0].version})).status,400);
    assert.equal(appointments.length,writeCount);
    assert.equal((await book({...booking,expectedLeadVersion:1})).status,400);
    assert.equal((await(await send("lead?id=owned",auth)).json()).offlineAppointmentDraftAvailable,undefined);
    assert.equal((await(await send("workspace?offlineAppointments=1",auth)).json()).offlineAppointments,undefined);
    process.env.CRM_OFFLINE_APPOINTMENT_DRAFT_ENABLED="true";process.env.CRM_MOBILE_OFFLINE_APPOINTMENT_DRAFT_ENABLED="true";
    assert.equal((await(await send("workspace",auth)).json()).offlineAppointments,undefined);
    const preparedAppointments=(await(await send("workspace?offlineAppointments=1",auth)).json()).offlineAppointments;
    assert.equal(preparedAppointments.staffId,"staff");assert.ok(preparedAppointments.forms.some(row=>row.leadId==="owned"&&row.leadVersion===leads[0].version));assert.ok(!preparedAppointments.forms.some(row=>row.leadId==="foreign"));
    assert.equal(preparedAppointments.serviceTypes,undefined);
    process.env.CRM_APPOINTMENT_SERVICE_TYPE_ENABLED="true";
    assert.equal((await(await send("workspace?offlineAppointments=1",auth)).json()).offlineAppointments.serviceTypes,undefined);
    process.env.CRM_MOBILE_APPOINTMENT_SERVICE_TYPE_ENABLED="true";
    const serviceChoices=(await(await send("workspace?offlineAppointments=1",auth)).json()).offlineAppointments.serviceTypes;
    assert.ok(serviceChoices.includes("Education"));assert.ok(serviceChoices.includes("Immigration"));
    delete process.env.CRM_APPOINTMENT_SERVICE_TYPE_ENABLED;delete process.env.CRM_MOBILE_APPOINTMENT_SERVICE_TYPE_ENABLED;


    assert.equal((await(await send("lead?id=owned",auth)).json()).offlineAppointmentDraftAvailable,true);
    assert.equal((await book({...booking,expectedLeadVersion:0})).status,400);
    const originalLeadVersion=leads[0].version;
    assert.equal((await book({...booking,expectedLeadVersion:originalLeadVersion+1})).status,409);
    assert.equal(appointments.some(item=>item.title===booking.title),false);
    const guarded={...booking,startsAt:"2038-01-01T10:00:00Z",endsAt:"2038-01-01T10:30:00Z",expectedLeadVersion:originalLeadVersion};
    const guardedResponse=await book(guarded);assert.equal(guardedResponse.status,200);const guardedId=(await guardedResponse.json()).id;
    assert.equal((await book(guarded)).status,200);
    leads[0].version=originalLeadVersion+1;assert.equal((await book(guarded)).status,409);leads[0].version=originalLeadVersion;
    appointments.splice(appointments.findIndex(item=>item.$id===guardedId),1);activities.delete(guardedId);
    delete process.env.CRM_OFFLINE_APPOINTMENT_DRAFT_ENABLED;delete process.env.CRM_MOBILE_OFFLINE_APPOINTMENT_DRAFT_ENABLED;

    for(const invalid of [{title:" "},{submissionId:"bad"},{endsAt:booking.startsAt},{startsAt:"2036-01-01T10:00"}]) {
      assert.equal((await book({...booking,...invalid})).status,400);
    }
    process.env.CRM_COUNSELOR_AVAILABILITY_ENABLED='true';process.env.CRM_COUNSELOR_AVAILABILITY_ENFORCE_ENABLED='true';
    assert.equal((await book(booking)).status,409);
    const bookingDay=new Date('2036-01-01T05:00:00Z').getUTCDay();availabilitySchedule=JSON.stringify({timezone:'UTC',windows:[{day:bookingDay,start:315,end:360}]});assert.equal((await book(booking)).status,400);
    availabilitySchedule=JSON.stringify({timezone:'UTC',windows:[{day:bookingDay,start:300,end:360}]});
    availabilityLeave=JSON.stringify([{start:'2036-01-01',end:'2036-01-01'}]);assert.equal((await book(booking)).status,400);availabilityLeave='malformed';assert.equal((await book(booking)).status,409);availabilityLeave='';
    appointments.push({...originalBooking,$id:"occupied",status:"Booked",startsAt:"2036-01-01T05:00Z",endsAt:"2036-01-01T05:15Z"});
    assert.equal((await book(booking)).status,409);
    appointments.pop();
    process.env.CRM_COUNSELOR_AVAILABILITY_OVERRIDE_ENABLED='true';process.env.CRM_MOBILE_COUNSELOR_AVAILABILITY_OVERRIDE_ENABLED='true';
    const overrideToken=(await(await send('lead?id=owned',auth)).json()).bookingSubmissionId,overrideBooking={...booking,submissionId:overrideToken,availabilityOverrideReason:'Agreed with counselor'};
    availabilitySchedule=JSON.stringify({timezone:'UTC',windows:[]});assert.equal((await book(overrideBooking)).status,403);role='manager';assert.equal((await(await send('lead?id=owned',auth)).json()).availabilityOverrideAvailable,true);
    appointments.push({...originalBooking,$id:'override-conflict',status:'Booked',startsAt:'2036-01-01T05:00Z',endsAt:'2036-01-01T05:30Z'});assert.equal((await book(overrideBooking)).status,409);appointments.pop();
    failBookingAudit=true;assert.equal((await book(overrideBooking)).status,503);failBookingAudit=false;
    const overrideResult=await book(overrideBooking);assert.equal(overrideResult.status,200);const overrideId=(await overrideResult.json()).id;assert.equal(JSON.parse(activities.get(overrideId).details).availabilityOverrideReason,'Agreed with counselor');assert.equal((await book(overrideBooking)).status,200);assert.equal((await book({...overrideBooking,availabilityOverrideReason:'Changed'})).status,409);
    const webBooking=await vite.ssrLoadModule('/app/admin/work.tsx'),overrideWebForm=new FormData();for(const [key,value] of Object.entries({leadId:'owned',title:'Synthetic web override',startsAt:'2040-01-01T10:00Z',endsAt:'2040-01-01T11:00Z',status:'Booked',location:'',notes:'',availabilityOverrideReason:'Web manager approved'}))overrideWebForm.set(key,value);const overrideWebResult=await webBooking.action({request:new Request('https://crm.example.invalid/admin/appointments?new=1&leadId=owned',{method:'POST',headers:{Cookie:cookie,Origin:'https://crm.example.invalid'},body:overrideWebForm}),params:{}});assert.equal(overrideWebResult.status,302);assert.ok([...activities.values()].some(row=>row.event==='Appointment saved'&&JSON.parse(row.details).availabilityOverrideReason==='Web manager approved'));const overrideWebIndex=appointments.findIndex(row=>row.title==='Synthetic web override');assert.ok(overrideWebIndex>=0);appointments.splice(overrideWebIndex,1);for(const [id,row] of activities)if(row.event==='Appointment saved'&&JSON.parse(row.details).availabilityOverrideReason==='Web manager approved')activities.delete(id);
    appointments.splice(appointments.findIndex(row=>row.$id===overrideId),1);activities.delete(overrideId);events.splice(0,events.length,...events.filter(row=>row.entityId!==overrideId));role='counselor';delete process.env.CRM_COUNSELOR_AVAILABILITY_OVERRIDE_ENABLED;delete process.env.CRM_MOBILE_COUNSELOR_AVAILABILITY_OVERRIDE_ENABLED;availabilitySchedule=JSON.stringify({timezone:'UTC',windows:[{day:bookingDay,start:300,end:360}]});
    const count=appointments.length;
    failBookingAudit=true;loseBookingCreateAck=true;
    assert.equal((await book({...booking,owner:"other",status:"Completed",notes:"ignored"})).status,503);
    failBookingAudit=false;loseBookingCreateAck=false;
    assert.equal(appointments.length,count+1);
    const replay=await book(booking);
    assert.equal(replay.status,200);
    availabilitySchedule=JSON.stringify({timezone:'UTC',windows:[]});assert.equal((await book(booking)).status,200);
    availabilitySchedule='';delete process.env.CRM_COUNSELOR_AVAILABILITY_ENABLED;delete process.env.CRM_COUNSELOR_AVAILABILITY_ENFORCE_ENABLED;
    const booked=await replay.json();
    assert.equal(booked.startsAt,"2036-01-01T05:00:00.000Z");
    assert.equal(booked.status,"Booked");assert.equal(booked.notes,undefined);assert.equal(appointments.at(-1).owner,"staff");
    assert.equal(activities.get(booked.id).event,"Appointment booked");
    Object.assign(appointments.at(-1),{status:"Cancelled",version:2});
    assert.equal((await(await book(booking)).json()).status,"Cancelled");
    assert.equal((await book({...booking,location:"Another office"})).status,409);
    assert.equal(appointments.length,count+1);
    const newToken=(await(await send("lead?id=owned",auth)).json()).bookingSubmissionId;
    const secondToken=(await(await send("lead?id=owned",auth)).json()).bookingSubmissionId;
    const racing=await Promise.all([book({...booking,submissionId:newToken}),book({...booking,submissionId:secondToken})]);
    assert.deepEqual(racing.map(response=>response.status).sort(),[200,409]);
    assert.equal(appointments.length,count+2);
    assert.equal((await send('appointment-attendees?id=appointment',auth)).status,404);
    process.env.CRM_APPOINTMENT_ATTENDEES_ENABLED='true';process.env.CRM_MOBILE_APPOINTMENT_ATTENDEES_ENABLED='true';
    assert.equal((await(await send('lead?id=owned',auth)).json()).appointmentAttendeesAvailable,true);
    const attendeeToken=(await(await send('lead?id=owned',auth)).json()).bookingSubmissionId;
    const withAttendee={...booking,submissionId:attendeeToken,startsAt:'2039-01-01T10:00Z',endsAt:'2039-01-01T11:00Z',attendees:[{name:'Synthetic guest',email:'guest@example.invalid'}]};
    const attendeeBooking=await book(withAttendee);assert.equal(attendeeBooking.status,200);const attendeeId=(await attendeeBooking.json()).id;
    assert.equal((await book(withAttendee)).status,200);assert.equal((await book({...withAttendee,attendees:[{name:'Changed',email:''}]})).status,409);
    assert.equal((await send('appointment-notes?id='+attendeeId,auth)).status,404);
    process.env.CRM_APPOINTMENT_NOTES_ENABLED='true';process.env.CRM_MOBILE_APPOINTMENT_NOTES_ENABLED='true';
    assert.equal((await(await send('appointment?id='+attendeeId,auth)).json()).notesAvailable,true);
    const noteUrl='appointment-notes?id='+attendeeId,noteRead=await send(noteUrl,auth);assert.equal(noteRead.status,200);assert.match(noteRead.headers.get('Cache-Control'),/no-store/);assert.equal((await noteRead.json()).notes,'');
    const saveNotes=body=>send(noteUrl,{method:'PATCH',headers:{...auth.headers,'Content-Type':'application/json'},body:JSON.stringify(body)});
    assert.equal((await saveNotes({version:1,notes:'Synthetic internal note',extra:true})).status,400);
    assert.equal((await saveNotes({version:1,notes:'Synthetic internal note'})).status,200);
    assert.equal((await saveNotes({version:1,notes:'Stale'})).status,409);
    assert.equal((await(await send(noteUrl,auth)).json()).notes,'Synthetic internal note');
    assert.equal((await(await send('appointments?leadId=owned',auth)).json()).appointments.some(item=>Object.hasOwn(item,'notes')),false);
    leads[0].owner='other';assert.equal((await send(noteUrl,auth)).status,403);leads[0].owner='staff';
    const storedAppointment=appointments.find(row=>row.$id===attendeeId);storedAppointment.version=1;storedAppointment.notes='';
    for(const [id,row] of activities)if(row.event==='Appointment notes changed')activities.delete(id);events.splice(0,events.length,...events.filter(row=>!String(row.event).startsWith('Appointment notes change')));
    delete process.env.CRM_APPOINTMENT_NOTES_ENABLED;delete process.env.CRM_MOBILE_APPOINTMENT_NOTES_ENABLED;
    const paymentUrl='payment-references?id=owned',paymentRequest=body=>send(paymentUrl,{method:'POST',headers:{...auth.headers,'Content-Type':'application/json'},body:JSON.stringify(body)});
    assert.equal((await send(paymentUrl,auth)).status,404);process.env.CRM_PAYMENT_REFERENCES_ENABLED='true';assert.equal((await send(paymentUrl,auth)).status,404);process.env.CRM_MOBILE_PAYMENT_REFERENCES_ENABLED='true';
    assert.equal((await send(paymentUrl,auth)).status,403);role='owner';const initialPayment=await send(paymentUrl,auth);assert.equal(initialPayment.status,200);assert.match(initialPayment.headers.get('cache-control'),/no-store/);const paymentForm=await initialPayment.json();assert.equal(paymentForm.records.length,0);
    assert.equal((await paymentRequest({intent:'create',submissionId:paymentForm.submissionId,reference:'Synthetic reference',status:'Pending'})).status,200);
    const paymentList=await(await send(paymentUrl,auth)).json(),payment=paymentList.records[0];assert.equal(payment.status,'Pending');
    assert.equal((await paymentRequest({intent:'status',id:payment.id,version:payment.version,status:'Received',reason:'Synthetic reason'})).status,200);
    const paymentEvents=await(await send(`payment-reference-history?id=owned&payment=${payment.id}`,auth)).json();assert.equal(paymentEvents.records.length,2);assert.equal(paymentEvents.records[1].toStatus,'Received');
    const inspectPayment=()=>send('payment-reference-inspection?id=owned',{method:'POST',headers:{...auth.headers,'Content-Type':'application/json'},body:JSON.stringify({paymentId:payment.id,version:2})});assert.equal((await inspectPayment()).status,404);process.env.CRM_PAYMENT_REFERENCE_INSPECTION_ENABLED='true';process.env.CRM_MOBILE_PAYMENT_REFERENCE_INSPECTION_ENABLED='true';const inspectionResponse=await inspectPayment();assert.equal(inspectionResponse.status,200);assert.match(inspectionResponse.headers.get('cache-control'),/no-store/);const inspection=await inspectionResponse.json();assert.equal(inspection.payment.status,'Received');assert.equal(inspection.history.state,'completed');assert.equal(inspection.history.reason,'Synthetic reason');assert.match(inspection.warning,/Do not remove locks/);const paymentReviewBody={paymentId:payment.id,version:2,sourceAudit:'audit',reviewId:'d21265d0-363f-4a4c-b777-000000000001',confirmed:true},paymentReviewRequest=body=>send('payment-reference-review?id=owned',{method:'POST',headers:{...auth.headers,'Content-Type':'application/json'},body:JSON.stringify(body)});assert.equal((await paymentReviewRequest(paymentReviewBody)).status,404);process.env.CRM_MOBILE_PAYMENT_REVIEW_ACK_ENABLED='true';process.env.CRM_PAYMENT_REVIEW_ACK_ENABLED='true';assert.equal((await paymentReviewRequest({...paymentReviewBody,confirmed:false})).status,400);const sourcePaymentAudit=[...activities.entries()].find(([,row])=>row.event==='Payment status changed'&&JSON.parse(row.details).paymentId===payment.id);assert.ok(sourcePaymentAudit);paymentReviewBody.sourceAudit=sourcePaymentAudit[0];const paymentRepairId=createHash('sha256').update(`payment-reconciliation:${paymentReviewBody.sourceAudit}:2`).digest('hex').slice(0,36);activities.set(paymentRepairId,{$id:paymentRepairId,actor:'system-repair',entityId:'owned',entityType:'lead',event:'Payment reconciliation recorded',details:JSON.stringify({paymentId:payment.id,sourceAudit:paymentReviewBody.sourceAudit,version:2,declaredOperator:'staff',operatorIdentityVerified:false,state:'completed'})});const reviewResult=await paymentReviewRequest(paymentReviewBody);assert.equal(reviewResult.status,200);assert.match(reviewResult.headers.get('cache-control'),/no-store/);assert.equal((await reviewResult.json()).locksReleased,false);assert.equal((await paymentReviewRequest(paymentReviewBody)).status,200);const oldDashboardForProof=process.env.DASHBOARD_URL;process.env.DASHBOARD_URL='https://crm.example.invalid';process.env.CRM_PAYMENT_DEVICE_PROOF_ENABLED='true';const proofDigest=createHash('sha256').update(JSON.stringify(['payment-intent-v1','https://crm.example.invalid',paymentEvents.records[1].actor,'owned',payment.id,'',2,'Received','Synthetic reason'])).digest('hex');assert.equal((await(await inspectPayment()).json()).deviceProofAvailable,true);assert.equal((await paymentReviewRequest({...paymentReviewBody,deviceProof:{digest:'b'.repeat(64)}})).status,409);const proofResponse=await paymentReviewRequest({...paymentReviewBody,deviceProof:{digest:proofDigest}});assert.equal(proofResponse.status,200);const proofResult=await proofResponse.json();assert.equal(proofResult.deviceDigestMatched,true);assert.equal(proofResult.deviceIntentVerified,false);assert.equal(proofResult.locksReleased,false);assert.equal((await paymentReviewRequest({...paymentReviewBody,deviceProof:{digest:proofDigest}})).status,200);delete process.env.CRM_PAYMENT_DEVICE_PROOF_ENABLED;if(oldDashboardForProof===undefined)delete process.env.DASHBOARD_URL;else process.env.DASHBOARD_URL=oldDashboardForProof;activities.delete(paymentRepairId);role='counselor';assert.equal((await paymentReviewRequest(paymentReviewBody)).status,403);const counselorPaymentActivity=await(await send('lead-activity?id=owned',auth)).json();assert.ok(counselorPaymentActivity.activities.every(row=>!/^Payment (reference|status|reconciliation|device intent)/.test(row.event)));for(const [key,row] of activities)if(['Payment reconciliation reviewed','Payment device intent compared'].includes(row.event))activities.delete(key);delete process.env.CRM_MOBILE_PAYMENT_REVIEW_ACK_ENABLED;delete process.env.CRM_PAYMENT_REVIEW_ACK_ENABLED;role='counselor';assert.equal((await inspectPayment()).status,403);role='owner';delete process.env.CRM_PAYMENT_REFERENCE_INSPECTION_ENABLED;delete process.env.CRM_MOBILE_PAYMENT_REFERENCE_INSPECTION_ENABLED;

    const recoveryUrl='payment-recovery-queue';assert.equal((await send(recoveryUrl,auth)).status,404);process.env.CRM_PAYMENT_REFERENCE_INSPECTION_ENABLED='true';process.env.CRM_PAYMENT_RECOVERY_QUEUE_ENABLED='true';process.env.CRM_MOBILE_PAYMENT_RECOVERY_QUEUE_ENABLED='true';process.env.CRM_MOBILE_PAYMENT_REFERENCE_INSPECTION_ENABLED='true';paymentHistory.set('pending-history',{$id:'pending-history',leadId:'owned',paymentId:payment.id,version:3,state:'pending'});activities.set('pending-payment-audit',{$id:'pending-payment-audit',entityId:'owned',entityType:'lead',event:'Payment status change requested',details:JSON.stringify({paymentId:payment.id,toVersion:3,state:'pending'})});const paymentRecoveryResponse=await send(recoveryUrl,auth);assert.equal(paymentRecoveryResponse.status,200);assert.match(paymentRecoveryResponse.headers.get('cache-control'),/no-store/);const paymentRecoveryData=await paymentRecoveryResponse.json();assert.equal(paymentRecoveryData.history.length,1);assert.equal(paymentRecoveryData.audit.length,1);role='counselor';assert.equal((await send(recoveryUrl,auth)).status,403);role='owner';paymentHistory.delete('pending-history');activities.delete('pending-payment-audit');delete process.env.CRM_PAYMENT_REFERENCE_INSPECTION_ENABLED;delete process.env.CRM_PAYMENT_RECOVERY_QUEUE_ENABLED;delete process.env.CRM_MOBILE_PAYMENT_RECOVERY_QUEUE_ENABLED;delete process.env.CRM_MOBILE_PAYMENT_REFERENCE_INSPECTION_ENABLED;
    const paymentWeb=await vite.ssrLoadModule('/app/admin/payment-references.tsx');const paymentWebRequest=new Request(`https://crm.example.invalid/admin/leads/owned/payments?history=${payment.id}`,{headers:{Cookie:cookie}});const webPayment=await paymentWeb.loader({request:paymentWebRequest,params:{id:'owned'}});assert.equal(webPayment.data.records.length,1);assert.equal(webPayment.data.history.records.length,2);assert.match(webPayment.init.headers['Cache-Control'],/no-store/);
    role='counselor';await assert.rejects(()=>paymentWeb.loader({request:paymentWebRequest,params:{id:'owned'}}),error=>error instanceof Response&&error.status===403);assert.equal((await send(`payment-reference-history?id=owned&payment=${payment.id}`,auth)).status,403);delete process.env.CRM_PAYMENT_REFERENCES_ENABLED;delete process.env.CRM_MOBILE_PAYMENT_REFERENCES_ENABLED;
    assert.equal((await send('appointment-service-type?id='+attendeeId,{...auth,method:'PATCH',headers:{...auth.headers,'Content-Type':'application/json'},body:'{}'})).status,404);
    process.env.CRM_APPOINTMENT_SERVICE_TYPE_ENABLED='true';process.env.CRM_MOBILE_APPOINTMENT_SERVICE_TYPE_ENABLED='true';
    const unclassified=await(await send('appointment?id='+attendeeId,auth)).json();assert.equal(unclassified.serviceType,'');assert.ok(unclassified.serviceTypes.includes('Education'));
    const serviceUrl='appointment-service-type?id='+attendeeId,saveService=body=>send(serviceUrl,{method:'PATCH',headers:{...auth.headers,'Content-Type':'application/json'},body:JSON.stringify(body)});
    assert.equal((await saveService({version:1,serviceType:'invalid',reason:'Synthetic'})).status,400);
    assert.equal((await saveService({version:1,serviceType:'Education',reason:'Synthetic',extra:true})).status,400);
    assert.equal((await saveService({version:1,serviceType:'Education',reason:'Synthetic'})).status,200);
    assert.equal((await saveService({version:1,serviceType:'Immigration',reason:'Synthetic'})).status,409);
    assert.equal((await(await send('appointment?id='+attendeeId,auth)).json()).serviceType,'Education');
    const serviceList=(await(await send('appointments?leadId=owned',auth)).json()).appointments;const serviceRow=serviceList.find(row=>row.id===attendeeId);assert.equal(serviceRow.serviceType,'Education');assert.equal(serviceRow.serviceTypes,undefined);assert.equal(serviceRow.notes,undefined);
    delete process.env.CRM_MOBILE_APPOINTMENT_SERVICE_TYPE_ENABLED;const gatedList=(await(await send('appointments?leadId=owned',auth)).json()).appointments;assert.equal(gatedList.find(row=>row.id===attendeeId).serviceType,undefined);process.env.CRM_MOBILE_APPOINTMENT_SERVICE_TYPE_ENABLED='true';
    leads[0].owner='other';assert.equal((await saveService({version:2,serviceType:'Immigration',reason:'Synthetic'})).status,403);leads[0].owner='staff';
    const savedServiceAppointment=appointments.find(row=>row.$id===attendeeId);savedServiceAppointment.version=1;delete savedServiceAppointment.serviceType;
    for(const [id,row] of activities)if(row.event==='Appointment service changed')activities.delete(id);events.splice(0,events.length,...events.filter(row=>!String(row.event).startsWith('Appointment service change')));
    delete process.env.CRM_APPOINTMENT_SERVICE_TYPE_ENABLED;delete process.env.CRM_MOBILE_APPOINTMENT_SERVICE_TYPE_ENABLED;
    const attendeeUrl='appointment-attendees?id='+attendeeId;const attendeeRead=await send(attendeeUrl,auth);assert.equal(attendeeRead.status,200);assert.equal((await attendeeRead.json()).attendees[0].name,'Synthetic guest');
    const editAttendees=body=>send(attendeeUrl,{method:'PATCH',headers:{...auth.headers,'Content-Type':'application/json'},body:JSON.stringify(body)});
    assert.equal((await editAttendees({version:1,attendees:[{name:'Second guest',email:''}]})).status,200);assert.equal((await editAttendees({version:1,attendees:[]})).status,409);
    leads[0].owner='other';assert.equal((await send(attendeeUrl,auth)).status,403);leads[0].owner='staff';
    delete process.env.CRM_APPOINTMENT_ATTENDEES_ENABLED;delete process.env.CRM_MOBILE_APPOINTMENT_ATTENDEES_ENABLED;
    process.env.CRM_CASE_REMINDER_OFFSETS_ENABLED='true';const caseRole=role;role='manager';
    assert.equal((await send('case-reminders?id='+cases[0].$id,auth)).status,409);
    assert.equal((await(await send('application?id='+cases[0].$id,auth)).json()).caseRemindersAvailable,undefined);
    assert.equal((await patchCase({version:cases[0].version,stage:cases[0].stage,deadline:'2038-01-08T12:00:00Z'})).status,200);
    const caseReminderInput={version:cases[0].version,reminderOffsets:'10080,1440',reviewer:'staff',reason:'Synthetic responsible review'};
    const caseReminderURL='case-reminders?id='+cases[0].$id;
    const setCaseReminders=body=>send(caseReminderURL,{method:'POST',headers:{...auth.headers,'Content-Type':'application/json'},body:JSON.stringify(body)});
    assert.equal((await(await send('application?id='+cases[0].$id,auth)).json()).caseRemindersAvailable,true);
    const currentCaseSettings=await send(caseReminderURL,auth);assert.equal(currentCaseSettings.status,200,await currentCaseSettings.clone().text());const caseOptions=await currentCaseSettings.json();assert.ok(caseOptions.people.every(person=>Object.keys(person).sort().join(',')==='id,name'));
    assert.equal((await setCaseReminders({...caseReminderInput,reason:''})).status,400);assert.equal((await setCaseReminders({...caseReminderInput,reviewer:123})).status,400);
    const {loader:caseWorkLoader}=await vite.ssrLoadModule('/app/admin/work.tsx');const beforeCaseOwner=cases[0].owner;cases[0].owner='partial-owner';
    const partialCasePage=await caseWorkLoader({request:new Request('https://crm.example.invalid/admin/applications/'+cases[0].$id,{headers:{Cookie:cookie}}),params:{id:cases[0].$id}});assert.equal(partialCasePage.caseSettings,null);assert.equal(partialCasePage.record.$id,cases[0].$id);cases[0].owner=beforeCaseOwner;
    const beforeCasePrivate={notes:cases[0].notes,institution:cases[0].institution,deadline:cases[0].deadline,stage:cases[0].stage};
    assert.equal((await setCaseReminders(caseReminderInput)).status,200);assert.equal(cases[0].reminderOffsets,'1440,10080');assert.equal(cases[0].reminderReviewer,'staff');for(const key of Object.keys(beforeCasePrivate))assert.equal(cases[0][key],beforeCasePrivate[key]);
    assert.equal((await setCaseReminders(caseReminderInput)).status,409);role=caseRole;assert.equal((await send(caseReminderURL,auth)).status,403);
    assert.equal((await setCaseReminders({...caseReminderInput,version:cases[0].version})).status,403);delete process.env.CRM_CASE_REMINDER_OFFSETS_ENABLED;
    process.env.CRM_APPOINTMENT_REMINDER_OFFSETS_ENABLED='true';
    assert.equal((await(await send('lead?id=owned',auth)).json()).appointmentReminderOffsetsAvailable,undefined);
    const offsetToken=(await(await send('lead?id=owned',auth)).json()).bookingSubmissionId;
    const offsetBooking={...booking,submissionId:offsetToken,startsAt:'2037-01-01T10:00Z',endsAt:'2037-01-01T11:00Z',reminderOffsets:'1440,60'};
    assert.equal((await book(offsetBooking)).status,403);const savedRole=role;role='manager';
    assert.equal((await(await send('lead?id=owned',auth)).json()).appointmentReminderOffsetsAvailable,true);
    assert.equal((await book({...offsetBooking,reminderOffsets:1440})).status,400);
    const offsetMeeting=await(await book(offsetBooking)).json();assert.equal(offsetMeeting.reminderOffsets,'60,1440');assert.equal(offsetMeeting.reminderOffsetsAvailable,true);
    assert.equal((await book({...offsetBooking,reminderOffsets:'60'})).status,409);
    const setMeetingReminder=body=>send('appointment?id='+offsetMeeting.id,{method:'PATCH',headers:{...auth.headers,'Content-Type':'application/json'},body:JSON.stringify(body)});
    const reminderChange={action:'reminders',version:1,reason:'Synthetic reminder preference',reminderOffsets:'60'};
    assert.equal((await setMeetingReminder({...reminderChange,status:'Cancelled'})).status,400);assert.equal((await setMeetingReminder({...reminderChange,reason:''})).status,400);
    const savedReminders=await(await setMeetingReminder(reminderChange)).json();assert.equal(savedReminders.reminderOffsets,'60');assert.equal(savedReminders.startsAt,offsetMeeting.startsAt);assert.equal(savedReminders.version,2);
    assert.equal((await setMeetingReminder(reminderChange)).status,409);role=savedRole;
    assert.equal((await setMeetingReminder({...reminderChange,version:2})).status,403);assert.equal((await(await send('appointment?id='+offsetMeeting.id,auth)).json()).reminderOffsetsAvailable,false);
    delete process.env.CRM_APPOINTMENT_REMINDER_OFFSETS_ENABLED;
    const {applicationSubmissionId} = await (await send("lead?id=owned",auth)).json();
    const application = {submissionId:applicationSubmissionId,kind:"Education",institution:"Example institution",
      course:"Example course",country:"Italy",intake:"Autumn",deadline:"2036-01-03T09:00+05:00",notes:"Example note"};
    const createCase = (body,leadId="owned") => send("application-create?id="+leadId,{
      method:"POST",headers:{...auth.headers,"Content-Type":"application/json"},body:JSON.stringify(body),
    });
    assert.equal((await createCase({...application, course:""})).status,400);
    assert.equal((await createCase({...application, deadline:"2036-01-03T09:00"})).status,400);
    assert.equal((await createCase(application,"foreign")).status,403);
    const caseCount = cases.length;
    failCaseCreateAudit=true;loseCaseCreateAck=true;
    assert.equal((await createCase(application)).status,503);
    failCaseCreateAudit=false;loseCaseCreateAck=false;
    const caseReplies = await Promise.all([createCase(application),createCase(application)]);
    assert.deepEqual(caseReplies.map(response=>response.status),[200,200]);
    const createdCases = await Promise.all(caseReplies.map(response=>response.json()));
    assert.equal(createdCases[0].id,createdCases[1].id);
    assert.equal(createdCases[0].stage,"Shortlisted");
    assert.equal(createdCases[0].notes,undefined);
    assert.equal(cases.length,caseCount+1);
    assert.equal(activities.get(createdCases[0].id).event,"Application created");
    assert.equal((await createCase({...application, country:"Germany"})).status,409);
    const immigration = {...application, kind:"Immigration", course:"", institution:"Example visa category",
      submissionId:(await (await send("lead?id=owned",auth)).json()).applicationSubmissionId};
    assert.equal((await createCase(immigration)).status,200);
    leads[0].owner="other";
    assert.equal((await createCase(application)).status,403);
    leads[0].owner="staff";
    const refSearch=q=>send("leads",{method:"POST",headers:{...auth.headers,"Content-Type":"application/json"},body:JSON.stringify({q,page:1})});
    const refFound=await(await refSearch("ref:owned")).json();assert.equal(refFound.referenceSearchAvailable,true);assert.deepEqual(refFound.leads.map(row=>row.id),["owned"]);assert.deepEqual((await(await refSearch("ref:foreign")).json()).leads,[]);assert.equal((await refSearch("ref:../bad")).status,400);
    const filterLeads=(stage,priority,page=1)=>send("leads",{method:"POST",headers:{...auth.headers,"Content-Type":"application/json"},body:JSON.stringify({q:"",stage,priority,page})});
    const mixedStart=leads.length;
    leads.push({$id:"old-won",owner:"staff",stage:"converted",name:"Legacy",priority:"Normal"},
      {$id:"won",owner:"staff",stage:"Converted",name:"Current",priority:"Normal"},
      {$id:"other-won",owner:"other",stage:"converted",name:"Other",priority:"Normal"});
    for(const stage of ["converted","Converted"]){
      const page=await(await filterLeads(stage,"")).json();
      assert.deepEqual(page.leads.map(row=>row.id).sort(),["old-won","won"]);
      assert.deepEqual(page.leadStages.filter(item=>item.toLowerCase()==="converted"),["Converted"]);
    }
    const legacyStage=await(await send("lead?id=old-won",auth)).json();
    assert.deepEqual(legacyStage.stages.filter(item=>item.toLowerCase()==="converted"),["converted"]);
    assert.equal(legacyStage.stage,"converted");
    leads.splice(mixedStart);
    for(let i=0;i<26;i++)leads.push({$id:"filtered-"+i,owner:"staff",name:"Synthetic filtered enquiry",stage:"Qualified",priority:"Urgent"});
    leads.push({$id:"foreign-filtered",owner:"other",name:"Synthetic foreign",stage:"Qualified",priority:"Urgent"});
    const filteredFirst=await(await filterLeads("Qualified","Urgent")).json();assert.equal(filteredFirst.totalLeads,26);assert.equal(filteredFirst.leads.length,25);assert.equal(filteredFirst.hasMore,true);assert.equal(filteredFirst.stage,"Qualified");assert.equal(filteredFirst.priority,"Urgent");assert.ok(filteredFirst.leadStages.includes("Lost"));
    const filteredNext=await(await filterLeads("Qualified","Urgent",2)).json();assert.deepEqual(filteredNext.leads.map(row=>row.id),["filtered-25"]);assert.equal(filteredNext.hasMore,false);
    leads.push({$id:"pre-attempt",owner:"staff",name:"Synthetic attempt",stage:"Attempting contact",priority:"High"},{$id:"pre-contacted",owner:"staff",name:"Synthetic contacted",stage:"Contacted",priority:"High"},{$id:"pre-foreign",owner:"other",name:"Synthetic foreign",stage:"New",priority:"High"});
    const beforeContact=await(await filterLeads("@first-contact","High")).json();assert.equal(beforeContact.firstContactFilterAvailable,true);assert.deepEqual(beforeContact.leads.map(row=>row.id),["pre-attempt"]);leads.splice(-3);
    assert.equal((await filterLeads("Invalid","Urgent")).status,400);assert.equal((await filterLeads("Qualified",{})).status,400);
    assert.equal((await send("lead-views")).status,401);
    savedViews.set("foreign-view",{$id:"foreign-view",staffId:"other",stage:"New",priority:"Normal"});
    const viewChange=(operation,stage="Qualified",priority="Urgent",extra={})=>send("lead-views",{method:"POST",headers:{...auth.headers,"Content-Type":"application/json"},body:JSON.stringify({operation,stage,priority,...extra})});
    assert.deepEqual((await(await send("lead-views",auth)).json()).views,[]);
    assert.equal((await viewChange("save")).status,200);assert.equal((await viewChange("save")).status,200);
    const privateViews=await(await send("lead-views",auth)).json();assert.deepEqual(privateViews.views,[{stage:"Qualified",priority:"Urgent"}]);
    assert.equal((await viewChange("remove","New","Normal",{staffId:"other"})).status,200);assert.ok(savedViews.has("foreign-view"));
    assert.equal((await viewChange("remove")).status,200);assert.equal((await viewChange("remove")).status,200);assert.deepEqual((await(await send("lead-views",auth)).json()).views,[]);
    const extraFilters={service:'Education',destination:'Germany'};assert.equal((await viewChange('save','New','',{filters:extraFilters})).status,404);
    process.env.CRM_LEAD_VIEWS_EXTENDED_ENABLED='true';process.env.CRM_MOBILE_LEAD_VIEWS_EXTENDED_ENABLED='true';process.env.CRM_LEAD_SERVICE_DESTINATION_FILTERS_ENABLED='true';
    assert.equal((await viewChange('save','New','',{filters:extraFilters})).status,200);assert.deepEqual((await(await send('lead-views',auth)).json()).views,[]);
    const expandedViews=await(await send('lead-views?expanded=1',auth)).json();assert.equal(expandedViews.expandedAvailable,true);assert.deepEqual(expandedViews.views,[{stage:'New',priority:'',filters:extraFilters}]);
    process.env.CRM_LEAD_PERMISSION_SAVED_VIEWS_ENABLED='true';process.env.CRM_LEAD_PERMISSION_FILTER_ENABLED='true';process.env.CRM_COMMUNICATION_PREFERENCES_ENABLED='true';process.env.CRM_MOBILE_LEAD_PERMISSION_FILTER_ENABLED='true';const permissionView={permission:'restricted'};assert.equal((await viewChange('save','New','',{filters:permissionView})).status,200);assert.equal((await(await send('lead-views?expanded=1',auth)).json()).views.length,1);const capableViews=await(await send('lead-views?expanded=1&permission=1',auth)).json();assert.equal(capableViews.permissionViewsAvailable,true);assert.ok(capableViews.views.some(view=>view.filters?.permission==='restricted'));assert.equal((await viewChange('remove','New','',{filters:permissionView})).status,200);delete process.env.CRM_LEAD_PERMISSION_SAVED_VIEWS_ENABLED;delete process.env.CRM_LEAD_PERMISSION_FILTER_ENABLED;delete process.env.CRM_COMMUNICATION_PREFERENCES_ENABLED;delete process.env.CRM_MOBILE_LEAD_PERMISSION_FILTER_ENABLED;
    assert.equal((await viewChange('remove','New','',{filters:extraFilters})).status,200);delete process.env.CRM_LEAD_VIEWS_EXTENDED_ENABLED;delete process.env.CRM_MOBILE_LEAD_VIEWS_EXTENDED_ENABLED;delete process.env.CRM_LEAD_SERVICE_DESTINATION_FILTERS_ENABLED;
    assert.equal((await viewChange("save","","")).status,400);assert.equal((await viewChange("rename")).status,400);
    assert.equal((await viewChange("rename","Qualified","Urgent",{name:"Priority inbox",revision:"a".repeat(36)})).status,404);
    assert.equal((await viewChange("save","x".repeat(60))).status,400);assert.equal((await viewChange("save","x".repeat(5000))).status,413);
    assert.equal((await send("lead-views",{...auth,method:"DELETE"})).status,405);
    viewsUnavailable=true;assert.deepEqual((await(await send("lead-views",auth)).json()).views,null);assert.equal((await viewChange("save")).status,503);viewsUnavailable=false;
    role="publisher";assert.equal((await send("lead-views",auth)).status,403);assert.equal((await viewChange("save")).status,403);role="manager";managerScope="team";assert.equal((await send("lead-views",auth)).status,403);managerScope="";role="counselor";
    assert.equal((await send("lead-assignment?id=owned",auth)).status,403);
    role="manager";
    const ownerSearch=owner=>send("leads",{method:"POST",headers:{...auth.headers,"Content-Type":"application/json"},body:JSON.stringify({q:"",page:1,owner})});
    leads.push({$id:"owner-filter-unassigned",owner:"",name:"Synthetic unassigned",stage:"New",priority:"Normal"});
    const unassignedRows=await(await ownerSearch("-")).json();assert.equal(unassignedRows.owner,"-");assert.deepEqual(unassignedRows.leads.map(row=>row.id),["owner-filter-unassigned"]);
    const staffRows=await(await ownerSearch("staff")).json();assert.ok(staffRows.leads.every(row=>leads.find(lead=>lead.$id===row.id).owner==="staff"));
    const owners=await(await send("lead-owners",auth)).json();assert.ok(owners.people.every(person=>Object.keys(person).sort().join(",")==="id,name"));assert.ok(!owners.people.some(person=>person.id==="other"));
    assert.equal((await ownerSearch("bad/id")).status,400);role="counselor";assert.equal((await ownerSearch("staff")).status,403);assert.equal((await ownerSearch("-")).status,403);assert.equal((await send("lead-owners",auth)).status,403);role="manager";
    const assignment=await(await send("lead-assignment?id=owned",auth)).json();assert.equal(assignment.id,"owned");assert.ok(assignment.people.every(person=>Object.keys(person).sort().join(",")==="id,name"));
    assert.ok(!assignment.people.some(person=>person.id==="other"));
    const assign=body=>send("lead-assignment?id=owned",{method:"POST",headers:{...auth.headers,"Content-Type":"application/json"},body:JSON.stringify(body)});
    assert.equal((await assign({version:0,owner:"staff",reason:""})).status,400);
    const beforeAssignment={stage:leads[0].stage,priority:leads[0].priority,nextFollowUp:leads[0].nextFollowUp};
    const assigned=await assign({version:leads[0].version,owner:"staff",reason:"Keep current counselor",stage:"Lost",priority:"Urgent",nextFollowUp:""});assert.equal(assigned.status,200);assert.deepEqual({stage:leads[0].stage,priority:leads[0].priority,nextFollowUp:leads[0].nextFollowUp},beforeAssignment);
    assert.equal((await assign({version:assignment.version,owner:"staff",reason:"Stale request"})).status,409);
    const linkedTask={$id:"assignment-task",leadId:"owned",owner:"staff",status:"Open",title:"Synthetic handoff task",version:1};tasks.push(linkedTask);
    const linkedCase={$id:"assignment-case",leadId:"owned",owner:"staff",version:1};cases.push(linkedCase);
    const linkedAppointment={$id:"assignment-meeting",leadId:"owned",owner:"staff",version:1,status:"Completed",startsAt:"2030-01-01T09:00Z",endsAt:"2030-01-01T10:00Z"};appointments.push(linkedAppointment);
    assignmentAuditFailure=true;assert.equal((await assign({version:leads[0].version,owner:"assignment-target",reason:"Synthetic handoff"})).status,503);assert.equal(linkedTask.owner,"staff");assert.equal(leads[0].owner,"staff");assignmentAuditFailure=false;
    assert.equal((await assign({version:leads[0].version,owner:"assignment-target",reason:"Synthetic handoff"})).status,200);
    assert.equal(leads[0].owner,"assignment-target");assert.equal(linkedTask.owner,"assignment-target");assert.equal(linkedCase.owner,"assignment-target");assert.equal(linkedAppointment.owner,"assignment-target");
    role="counselor";assert.equal((await assign({version:leads[0].version,owner:"",reason:"Denied"})).status,403);
    // Native manual entry must use the same assignment and replay rules as web entry.
    assert.equal((await(await send('workspace?offlineManualLead=1',auth)).json()).offlineManualLead,undefined);
    process.env.CRM_OFFLINE_MANUAL_LEAD_ENABLED='true';assert.equal((await(await send('workspace',auth)).json()).offlineManualLead,undefined);const offlineManual=(await(await send('workspace?offlineManualLead=1',auth)).json()).offlineManualLead;assert.equal(offlineManual.submissionIds,undefined);process.env.CRM_OFFLINE_MANUAL_LEAD_QUEUE_ENABLED='true';const manualPool=(await(await send('workspace?offlineManualLead=1&offlineManualLeadPool=1',auth)).json()).offlineManualLead;assert.equal(manualPool.queueAvailable,true);assert.equal(manualPool.submissionIds.length,5);assert.equal(new Set(manualPool.submissionIds).size,5);delete process.env.CRM_OFFLINE_MANUAL_LEAD_QUEUE_ENABLED;assert.equal(offlineManual.staffId,'staff');assert.equal(offlineManual.assignment,'self');assert.ok(offlineManual.services.length);assert.match(offlineManual.submissionId,/^[a-f0-9-]{36}$/);role='manager';assert.equal((await(await send('workspace?offlineManualLead=1',auth)).json()).offlineManualLead.assignment,'unassigned');role='counselor';delete process.env.CRM_OFFLINE_MANUAL_LEAD_ENABLED;
    assert.equal((await send('offline-manual-lead',{...auth,method:'POST'})).status,404);process.env.CRM_OFFLINE_MANUAL_LEAD_ENABLED='true';process.env.CRM_OFFLINE_MANUAL_LEAD_QUEUE_ENABLED='true';const offlineDraft={submissionId:'00000000-0000-4000-8000-000000000099',name:'Synthetic offline',email:'offline@example.invalid',phone:'+442012345678',service:'Education',country:'Italy',notes:'',expectedAssignment:'unassigned'},offlineSend=body=>send('offline-manual-lead',{method:'POST',headers:{...auth.headers,'Content-Type':'application/json'},body:JSON.stringify(body)});assert.equal((await offlineSend(offlineDraft)).status,409);assert.equal((await offlineSend({...offlineDraft,expectedAssignment:'self'})).status,200);assert.equal((await offlineSend({...offlineDraft,expectedAssignment:'self'})).status,200);delete process.env.CRM_OFFLINE_MANUAL_LEAD_ENABLED;delete process.env.CRM_OFFLINE_MANUAL_LEAD_QUEUE_ENABLED;
    assert.equal((await send("manual-lead")).status,401);
    const manualForm=await send("manual-lead",auth);
    assert.equal(manualForm.status,200);assert.match(manualForm.headers.get("Cache-Control"),/no-store/);
    const manualSetup=await manualForm.json();assert.equal(manualSetup.assignment,"self");
    const manualDraft={submissionId:manualSetup.submissionId,name:"Synthetic new enquiry",email:"NEW@example.invalid",phone:"+44 20 1234 5678",service:manualSetup.services[0],country:"Germany",notes:"Synthetic enquiry note"};
    const manualCreate=body=>send("manual-lead",{method:"POST",headers:{...auth.headers,"Content-Type":"application/json"},body:JSON.stringify(body)});
    assert.equal((await send("manual-lead",{...auth,method:"DELETE"})).status,405);
    assert.equal((await manualCreate({...manualDraft,phone:"invalid"})).status,400);
    assert.equal((await manualCreate({...manualDraft,email:123})).status,400);
    assert.equal((await manualCreate({...manualDraft,notes:"x".repeat(33000)})).status,413);
    const beforeManual=leads.length;lostManualAck=true;
    const manualReplies=await Promise.all([manualCreate({...manualDraft,owner:"other",stage:"Converted"}),manualCreate(manualDraft)]);
    lostManualAck=false;
    assert.deepEqual(manualReplies.map(response=>response.status),[200,200]);
    const manualResults=await Promise.all(manualReplies.map(response=>response.json()));
    assert.deepEqual(Object.keys(manualResults[0]),["id"]);assert.equal(manualResults[0].id,manualResults[1].id);assert.equal(leads.length,beforeManual+1);
    const manualLead=leads.find(row=>row.$id===manualResults[0].id);
    assert.equal(manualLead.owner,"staff");assert.equal(manualLead.stage,"New");assert.equal(manualLead.emailKey,"new@example.invalid");assert.equal(manualLead.phoneKey,"442012345678");
    assert.equal((await manualCreate({...manualDraft,country:"Italy"})).status,409);
    assert.equal(activities.get(manualResults[0].id).event,"Manual lead created");
    role="manager";
    const managedSetup=await(await send("manual-lead",auth)).json();assert.equal(managedSetup.assignment,"unassigned");
    const managed=await(await manualCreate({...manualDraft,submissionId:managedSetup.submissionId})).json();assert.equal(leads.find(row=>row.$id===managed.id).owner,"");
    managerScope="team";assert.equal((await send("manual-lead",auth)).status,403);assert.equal((await manualCreate(manualDraft)).status,403);managerScope="";
    role="publisher";assert.equal((await send("manual-lead",auth)).status,403);assert.equal((await manualCreate(manualDraft)).status,403);
    role="counselor";
    role="manager";leads[0].contactGroup="confirmed-contact";
    for(let i=0;i<26;i++)leads.push({$id:"contact-native-"+i,owner:"other",name:"Synthetic linked enquiry",service:"Education",country:"Italy",stage:"New",contactGroup:"confirmed-contact",email:"private@example.invalid",phone:"private",details:"private"});
    const contact=page=>send("contact-enquiries?id=owned&page="+page,auth);
    const contactFirst=await(await contact(1)).json();assert.equal(contactFirst.anchor.id,"owned");assert.equal(contactFirst.total,27);assert.equal(contactFirst.enquiries.length,25);assert.equal(contactFirst.hasMore,true);assert.deepEqual(Object.keys(contactFirst.anchor).sort(),["id","name"]);
    assert.ok(contactFirst.enquiries.every(row=>!('email' in row)&&!('phone' in row)&&!('details' in row)&&!('owner' in row)));
    assert.equal((await(await contact(2)).json()).enquiries.length,2);
    changeContactDuringRead=true;assert.equal((await contact(1)).status,409);changeContactDuringRead=false;leads[0].contactGroup="";assert.equal((await contact(1)).status,404);
    role="counselor";assert.equal((await contact(1)).status,403);
    assert.equal((await send('routing-specialties',auth)).status,404);process.env.CRM_ROUTING_SPECIALTIES_ENABLED='true';process.env.CRM_MOBILE_ROUTING_SPECIALTIES_ENABLED='true';assert.equal((await send('routing-specialties',auth)).status,403);role='manager';additionalStaff.push({$id:'assignment-target',role:'counselor',active:true,name:'Synthetic target'});
    assert.equal((await(await send('workspace',auth)).json()).routingSpecialtiesAvailable,true);const routingRoster=await(await send('routing-specialties',auth)).json();assert.ok(routingRoster.people.some(person=>person.id==='assignment-target'));
    const rulesBody={expected:'',value:{services:['Education'],destinations:['Germany'],teams:[],languages:[]},reason:'Synthetic'};const routingPatch=body=>send('routing-specialties?id=assignment-target',{...auth,method:'PATCH',headers:{...auth.headers,'Content-Type':'application/json'},body:JSON.stringify(body)});assert.equal((await routingPatch({...rulesBody,extra:true})).status,400);assert.equal((await routingPatch(rulesBody)).status,200);assert.equal((await routingPatch({...rulesBody,value:{...rulesBody.value,branches:['London']}})).status,404);process.env.CRM_ROUTING_BRANCH_ENABLED='true';process.env.CRM_MOBILE_ROUTING_BRANCH_ENABLED='true';assert.equal((await(await send('routing-specialties',auth)).json()).branchAvailable,true);assert.equal((await routingPatch({...rulesBody,value:{...rulesBody.value,branches:['London']}})).status,200);delete process.env.CRM_ROUTING_BRANCH_ENABLED;delete process.env.CRM_MOBILE_ROUTING_BRANCH_ENABLED;const routingForm=new FormData();for(const [key,value] of Object.entries({intent:'routing-specialties',counselor:'assignment-target',expected:'',services:'Education',destinations:'Germany',teams:'',languages:'',reason:'Synthetic'}))routingForm.set(key,value);const routingWebSave=await webLeads.action({request:new Request('https://crm.example.invalid/admin/leads',{method:'POST',headers:{Origin:'https://crm.example.invalid',Cookie:cookie},body:routingForm})});assert.equal(routingWebSave.status,302);
    additionalStaff.pop();delete process.env.CRM_ROUTING_SPECIALTIES_ENABLED;delete process.env.CRM_MOBILE_ROUTING_SPECIALTIES_ENABLED;role='counselor';
    assert.equal((await send('leads-bulk',auth)).status,404);process.env.CRM_MOBILE_BULK_LEADS_ENABLED='true';assert.equal((await send('leads-bulk',auth)).status,403);role='manager';
    assert.equal((await(await send('workspace',auth)).json()).bulkLeadsAvailable,true);const bulkPage=await send('leads-bulk?page=1',auth);assert.equal(bulkPage.status,200);assert.ok((await bulkPage.json()).leads.every(row=>!('email' in row)));
    assert.equal((await send('leads-bulk?q=ab',auth)).status,400);const bulkSearch=await(await send('leads-bulk?q='+encodeURIComponent('ref:'+managed.id),auth)).json();assert.deepEqual(bulkSearch.leads.map(row=>row.id),[managed.id]);
    const selectedLead=leads.find(row=>row.$id===managed.id),bulkBody={entries:[{id:selectedLead.$id,leadVersion:selectedLead.version}],stage:'',priority:'Urgent',owner:'',reason:''};const bulkLeadUpdateRequest=body=>send('leads-bulk',{...auth,method:'POST',headers:{...auth.headers,'Content-Type':'application/json'},body:JSON.stringify(body)});
    assert.equal((await bulkLeadUpdateRequest({...bulkBody,extra:true})).status,400);const bulkResult=await bulkLeadUpdateRequest(bulkBody);assert.equal(bulkResult.status,200);assert.equal((await bulkResult.json()).results[0].status,'saved');assert.equal(selectedLead.priority,'Urgent');assert.equal((await(await bulkLeadUpdateRequest(bulkBody)).json()).results[0].status,'skipped');
    delete process.env.CRM_MOBILE_BULK_LEADS_ENABLED;role='counselor';
    active = false;
    assert.equal((await send("manual-lead",auth)).status,403);
    assert.equal((await manualCreate(manualDraft)).status,403);
    assert.equal((await send("follow-up?id=task",auth)).status,403);
    assert.equal((await send("consultations?id=owned",auth)).status,403);
    assert.equal((await send("workspace", auth)).status, 403);
    assert.equal((await send("session", { ...auth, method: "DELETE" })).status, 204);
    assert.equal((await send("workspace", auth)).status, 401);
  } finally {
    globalThis.fetch = originalFetch;
    await vite.close();
  }
});
