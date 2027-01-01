// A separate, loopback-only test process. Production scripts never import this module.
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { setTimeout as wait } from 'node:timers/promises';
import { createServer } from 'node:http';
import { readFile, mkdtemp, rm, writeFile, mkdir, realpath } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { Readable } from 'node:stream';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { profiles, exampleRecords, previewFeatures } from './workspace-records.mjs';
import { previewAppwrite } from './preview-appwrite.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const host = '127.0.0.1';
const fresh = () => randomBytes(32).toString('hex');

export function rolePicker() {
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>ProConsulting · Local workspace</title><style>
*{box-sizing:border-box}body{margin:0;background:#f6f8fd;color:#0b1b3a;font:16px/1.5 system-ui,sans-serif}
main{max-width:580px;margin:5vh auto;padding:24px}img{max-width:156px}p{margin:6px 0 20px}h1{font-size:2rem;line-height:1.2;letter-spacing:-.04em}
form{display:grid;gap:10px}button{display:grid;gap:.15rem;border:1px solid #2b4eae40;border-radius:12px;background:white;text-align:left;color:inherit;cursor:pointer;padding:13px 18px;font:inherit}
strong{color:#2b4eae}button:hover,button:focus-visible{outline:2px solid #2b4eae}button:first-child{background:#0b1b3a;color:white;border-left:6px solid #e91e8c}button:first-child strong{color:white}
small{display:block;margin-top:20px;color:#475774}a{color:#2b4eae;display:inline-block;font-weight:600;padding:12px 0}a:focus-visible{outline:3px solid #e91e8c}</style>
<main><img src="/Logo_main.png" alt="ProConsulting">
<h1>Choose a preview role</h1>
<p>This browser and the paired emulator share fictional records. Refresh a page to see changes from the other device.</p>
<form method="post" action="/__preview/open">${[...profiles].map(([role, [label, description]]) => `<button name="role" value="${role}"><strong>${label}</strong><span>${description}</span></button>`).join('')}</form>
<a href="/__preview/connection" target="_blank" rel="noopener">Test Android recovery ↗</a>
<small>Use sample details only. Sign out to change role. Stopping the preview clears the shared workspace.</small></main></html>`;
}

// Only the disposable, loopback-only test server imports this module. There is no
// production switch. The mode belongs to this process, never to a staff record.
const rehearsals = {
  online: ['Online', 'Resume normal requests and cancel any pending simulation.'],
  offline: [
    'Take Android offline',
    'Mobile requests fail. Open a saved follow-up or device draft, then come back here to reconnect.',
  ],
  slow: [
    'Slow access checks',
    'Access checks and workspace reads take four extra seconds. Leave the app and come back.',
  ],
  expense: [
    'Lose one expense reply',
    'The next new expense is saved. Android misses the confirmation. Review the draft and check its recording status.',
  ],
  reminderList: [
    'Fail one inbox refresh',
    'Only the next reminder list read fails. Mark one reminder as read, then retry the inbox.',
  ],
  taskList: [
    'Fail one task list read',
    'After a task edit, return to the list and use Retry list. Only one read fails. Saved records are unchanged.',
  ],
  task: [
    'Lose one follow-up reply',
    'Sync a queued update. Android misses one successful reply. Retry that same update to confirm it.',
  ],
  application: [
    'Lose one application reply',
    'Save a case change. Reload it to confirm the applied version before trying any further edit.',
  ],
  checklist: [
    'Deny one checklist read',
    'Read a document checklist on Android. The server denies that read once and leaves the application unchanged.',
  ],
  denied: [
    'Deny one access check',
    'The next account or workspace check refuses access. Return to the app to test local sign-out.',
  ],
};

export function connectionPage(mode) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Android connection · ProConsulting preview</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f6f8fd;color:#0b1b3a;font:16px/1.5 system-ui,sans-serif}
main{max-width:900px;margin:auto;padding:clamp(16px,4vw,40px)}header,.state{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
img{width:146px;max-width:100%}a{color:#2b4eae;display:inline-block;padding:10px 0;font-weight:600}
h1{font-size:clamp(1.75rem,5vw,2.25rem);letter-spacing:-.04em;line-height:1.18;margin:.95em 0 .35em}p{margin:0 0 20px;color:#40516e}
.state{padding:14px 20px;background:#0b1b3a;color:white;border-radius:14px;border-left:6px solid #e91e8c}
.state a{color:white}.state b{display:block;font-size:1.2rem}.state span{color:#dae3fa;font-size:.875rem}
form{margin:18px 0;display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(min(100%,310px),1fr))}
button{padding:18px;text-align:left;cursor:pointer;font:inherit;background:white;border:1px solid #d6dfef;color:#40516e;border-radius:14px;display:flex;flex-direction:column;gap:6px}
strong{color:#0b1b3a;font-size:1.0625rem}button[aria-pressed=true]{background:#eef3fb;border-color:#2b4eae;box-shadow:inset 0 0 0 1px #2b4eae}
button[aria-pressed=true] strong{color:#2b4eae}button:hover{border-color:#2b4eae}:focus-visible{outline:3px solid #e91e8c;outline-offset:3px}small{color:#40516e}
</style></head><body><main>
<header><img alt="ProConsulting" src="/Logo_main.png"><a href="/">Choose a role</a></header>
<h1>Test Android recovery</h1>
<p>Only the local Staff preview changes. The browser CRM stays online. Use fictional records throughout.</p>
<section aria-label="Current setting" class="state"><div><span>Android preview</span><b>${rehearsals[mode][0]}</b></div><a href="/__preview/connection">Refresh status</a></section>
<form action="/__preview/connection" method="post" aria-label="Choose a test">${Object.entries(rehearsals)
    .map(
      ([key, [label, help]]) =>
        `<button name="mode" value="${key}" aria-pressed="${mode === key}"><strong>${label}</strong><span>${help}</span></button>`,
    )
    .join('')}</form>
<small>Choose Online at any time. Simulations reset after ten minutes. A missed reply or denial resets after one matching request. Refresh status to see the change. Restarting the preview clears all sample records.</small>
</main></body></html>`;
}

export function previewConnection(now = Date.now) {
  let selection = { mode: 'online', until: 0 };
  function mode() {
    return selection.until > now() ? selection.mode : 'online';
  }
  function select(value) {
    if (typeof value !== 'string' || !Object.hasOwn(rehearsals, value)) return false;
    selection = { mode: value, until: now() + 600_000 };
    return true;
  }
  function plan(route, method, body) {
    const active = mode();
    if (active === 'online' || (!route.startsWith('/admin/mobile/v1/') && route !== '/__preview/mobile'))
      return;
    const access = method === 'GET' && /^\/admin\/mobile\/v1\/(workspace|identity)$/.test(route);
    if (active === 'offline')
      return {
        error: 503,
        message: 'Android preview is offline. Choose Online in the local browser, then reconnect.',
      };
    if (access && active === 'slow') return { delay: 4000 };
    if (access && active === 'denied') {
      select('online');
      return { error: 403, message: 'Sample workspace access changed.' };
    }
    if (active === 'reminderList' && method === 'GET' &&
        ['/admin/mobile/v1/reminders', '/admin/mobile/v1/team-case-review-reminders'].includes(route)) {
      select('online');
      return { error: 503, message: 'Sample reminder list unavailable.' };
    }
    if (active === 'taskList' && method === 'GET' && route === '/admin/mobile/v1/follow-ups') {
      select('online');
      return { error: 503, message: 'Sample task list unavailable.' };
    }
    if (active === 'checklist' && method === 'GET' && route === '/admin/mobile/v1/application-documents') {
      select('online');
      return { error: 403, message: 'Sample checklist access changed.' };
    }
    const application = active === 'application' && method === 'PATCH' && route === '/admin/mobile/v1/application';
    if (!application && method !== 'POST') return;
    if (
      application ||
      (active === 'task' && route === '/admin/mobile/v1/offline-follow-up') ||
      (active === 'expense' && route === '/admin/mobile/v1/finance')
    ) {
      let form;
      try {
        form = JSON.parse(body.toString());
      } catch {
        return;
      }
      if (application ? !Number.isSafeInteger(form?.version) || typeof form?.stage !== 'string'
        : !form?.submissionId || (active === 'expense' && form.intent)) return;
      // Consume only a successful matching response. A changed setting or a
      // concurrent request must not cause a second dropped reply.
      const started = selection;
      return {
        loseReply(result) {
          if (!result.ok || selection !== started || mode() !== active) return false;
          select('online');
          return true;
        },
      };
    }
  }
  return { select, mode, plan };
}

async function listen(server, port) {
  server.listen(port, host);
  await once(server, 'listening');
  return `http://${host}:${server.address().port}`;
}
async function close(server) {
  if (!server.listening) return;
  const done = once(server, 'close');
  server.close();
  server.closeAllConnections();
  await done;
}

// Run in its own process so production configuration and service clients cannot be shared.
async function runPreview(port, rehearseCsv = false) {
  if (!Number.isSafeInteger(port) || port < 0 || port > 65535) throw Error('Invalid port');
  const secret = fresh(),
    privateKey = fresh();
  const { stores, authUsers } = exampleRecords();
  if (process.send && process.argv.includes('--response-pages')) {
    const { espoLeadId } = await import('../../scripts/espo-lead-plan.mjs');
    const seed = stores.leads.get('enquiry-A');
    const id = espoLeadId('synthetic','EXAMPLE');
    stores.leads.set(id,{...seed,$id:id,name:'Example enquiry',nextFollowUp:'',stage:'Interested',
      $createdAt:'2020-01-01T00:00:00.000Z'});
  }
  if (port===0 && process.argv.includes('--lead-pages')) {
    const { espoLeadId } = await import('../../scripts/espo-lead-plan.mjs');
    for(let n=1;n<=44;n++){
      const id=n===44 ? espoLeadId('synthetic','EXAMPLE') : 'demo-'+String(n).padStart(2,'0');
      const owner=n===30||n===31||n===32||n===44?stores.leads.get('enquiry-B').owner:'';
      stores.leads.set(id,{...stores.leads.get('enquiry-C'),$id:id,name:'Training '+String(n).padStart(2,'0'),owner,
        ...(n===44?{details:stores.leads.get('enquiry-A').details}:{}),
        ...(n===32?{stage:'Lost'}:{}),...(n===30?{nextFollowUp:'2030-01-01T10:00:00Z'}:{})});
    }
  }
  // Only an explicit isolated preview can add pages. CSV staging stays ephemeral-only.
  const reviewPages = Boolean(process.send) && process.argv.includes('--review-pages');
  if (reviewPages){
    const seed=stores.leads.get('enquiry-A');
    // A single clock makes every creation-time tie intentional. Otherwise a
    // millisecond boundary during setup changes which record lands on page two.
    const reviewClock=Date.now();
    const when=days=>new Date(reviewClock-days*86400000).toISOString();
    for(let n=1;n<=48;n++){
      const key=String(n).padStart(2,'0'),$id='review-'+key;
      const owner=n<=26?seed.owner:n===27?'':('owner-'+key);
      if(n>=28)stores.staff.set(owner,{...stores.staff.get(seed.owner),$id:owner,name:'Training owner '+key});
      const stage=n===1?'Already Processing With Someone':n===2?'Contacted':'New';
      stores.leads.set($id,{...seed,$id,$createdAt:when(140),$updatedAt:when(n<=26?110:45),details:'',name:'Review example '+key,teamId:n<=27?seed.teamId:'',owner,stage,nextFollowUp:''});
      if(n===2||n===26){
        const id='change-'+key;
        stores.activities.set(id,{$id:id,entityId:$id,entityType:'lead',actor:seed.owner,event:'Lead updated',$createdAt:when(115),
          details:JSON.stringify({before:{stage:'Qualified'},after:{stage}})});
      }
    }
    // The recent edit must exclude this old lead from the update-age list, even with an older conversation.
    Object.assign(stores.leads.get('enquiry-A'),{$createdAt:when(160),$updatedAt:when(1)});
    stores.activities.set('old-contact',{$id:'old-contact',entityId:'enquiry-A',entityType:'lead',actor:seed.owner,
      event:'Contact attempt logged',$createdAt:when(130),details:'{}'});
  }
  const cohortPages=Boolean(process.send)&&process.argv.includes('--cohort-pages');
  if(cohortPages){
    const seed=stores.leads.get('enquiry-A'),sample=stores.cases.get('application-A');
    const now=new Date(),stamp=(n)=>new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()-n,1)).toISOString();
    for(const lead of stores.leads.values())lead.$createdAt=stamp(0);
    for(const key of ['document_version_chains','case_document_checklists','document_checklist_templates'])stores[key]=new Map();
    // One enquiry can have multiple applications. Date and duplicate exclusions
    // are separate from the linked case-stage counts.
    for(let n=1;n<=30;n++){
      const key=String(n).padStart(2,'0'),$id='group-'+key;
      stores.leads.set($id,{...seed,$id,name:'Cohort example '+key,stage:n%3===0?'converted':'New',
        teamId:n<=5?seed.teamId:'',source:'Channel '+key,details:JSON.stringify({campaignConsent:n===1?'no':'yes',campaignName:'Outreach '+key}),
        $createdAt: n===28?stamp(5):n===29?'2026-02-30T00:00:00Z':n===30?stamp(-1):stamp(0),
        duplicateOf:n===27?seed.$id:''});
    }
    const scannedAt=stamp(2);
    for(let n=1;n<=25;n++){
      const key=String(n).padStart(2,'0'),$id='record-'+key;
      const leadId='group-'+String(n===25?1:n).padStart(2,'0');
      stores.cases.set($id,{...sample,$id,leadId,institution:'Training institute '+key,
        stage:n===1||n===25?'Enrolled':n===2?'Unrecorded':'Submitted'});
      if(n%4!==0)stores.case_document_checklists.set($id,{$id,caseId:$id,templateId:'sample-template',
        templateVersion:1,name:'Evidence',version:1,categories:JSON.stringify(['Passport','Transcript'])});
      if(n<=24)for(const category of ['Passport','Transcript']){
        if(n%4===3&&category==='Transcript')continue;
        const id='evidence-'+key+'-'+category;
        stores.documents.set(id,{$id:id,leadId,category,status:n%4===2&&category==='Transcript'?'Pending review':'Accepted',scannedAt,expiresAt:'',reviewVersion:1});
      }
    }
  }
  const reportPages = Boolean(process.send) && process.argv.includes('--report-pages');
  if (reportPages) {
    const now = new Date();
    const start = (back) => Date.UTC(now.getUTCFullYear(), now.getUTCMonth()-back, 1);
    const stamp = (back) => new Date(start(back)).toISOString();
    const seed = stores.leads.get('enquiry-A');
    stores.lead_qualifications = new Map();
    for (const lead of stores.leads.values()) lead.$createdAt = stamp(0);
    for (let n=1;n<=31;n++) {
      const $id='metrics-'+String(n).padStart(2,'0');
      const $createdAt=n===31?'invalid':n===30?'2999-01-01T00:00:00Z':n===29?stamp(25):n===28?stamp(4):stamp(1);
      const source=n<=2?'':n<=5?'Campus visit':n===6?'A very long synthetic source / international education information session / open day':n===7?'A'.repeat(80):'Outreach '+String(n).padStart(2,'0');
      const firstConnectedAt=n===12?'2999-02-01T00:00:00Z':new Date(start(1)+n*600000).toISOString();
      const lost=n<=10||n>27;
      stores.leads.set($id,{...seed,$id,$createdAt,source,name:'Training '+n,stage:lost?'Lost':'New',
        teamId:n<=6?seed.teamId:'',details:'',...(n<=12?{firstConnectedAt,firstConnectedEvent:'log-'+n}:n===13?{firstConnectedAt}:{})});
      if (lost && n!==9) stores.lead_qualifications.set($id,{ $id,leadId:$id,version:1,
        lostReason:n<=4?'cost':n<=6?'timing':n===7?'none':n===8?'other-provider':n===10?'legacy':'eligibility' });
    }
  }
  const consultationPages = Boolean(process.send) && process.argv.includes('--consultation-pages');
  if (consultationPages) {
    const seed = stores.consultations.get('meeting-A');
    stores.consultations.clear();
    const second = 'sample-reviewer';
    stores.staff.set(second,{...stores.staff.get(seed.counselor),$id:second,name:'Preview Adviser'});
    const add = (i, destination, heldOn, leadId='enquiry-A', counselor=seed.counselor) => {
      const $id = 'review-'+String(i).padStart(3,'0');
      stores.consultations.set($id,{...seed,$id,leadId,counselor,counselorName:stores.staff.get(counselor).name,
        destination,destinationKey:destination.toLowerCase(),heldOn});
    };
    // The original counsellor has 5 + 3 credits. Only 4 + 3 are still personally owned.
    for(let n=1;n<=8;n++)add(n,n<=5?'Germany':'Italy','2026-02-0'+n,n===5?'enquiry-B':'enquiry-A');
    for(let n=9;n<=10;n++)add(n,'Germany','2026-02-06','enquiry-A',second);
    for(let n=11;n<=37;n++)add(n,'Portugal','2026-03-'+String(n-10).padStart(2,'0'));
  }
  const casePages = Boolean(process.send) && process.argv.includes('--case-pages');
  if (casePages) {
    const seed = stores.cases.get('application-B');
    const now = Date.now();
    const addCase = (id,fields) => stores.cases.set(id,{...seed,$id:id,...fields});
    for (let n=1;n<=28;n++) {
      const key=String(n).padStart(2,'0');
      addCase('intake-'+key,{course:'Course '+key, institution:'School '+key,deadline:new Date(now-(32-n)*3600000).toISOString()});
    }
    addCase('inactive',{stage:'Withdrawn',institution:'Closed course',deadline:new Date(now-600000).toISOString()});
    addCase('no-date',{deadline:'',course:'History',institution:seed.institution});
    addCase('progress-review',{deadline:new Date(now+20*60000).toISOString(),course:'Robotics',reminderReviewer:'former-reviewer'});
    for (const key of ['case_tracking_details','document_checklist_templates','partner_directory','case_document_checklists'])stores[key]=new Map();
    stores.partner_directory.set('sample-university',{$id:'sample-university',name:'Sample Institute',country:'Italy',kind:'university',version:1,active:true,requirements:'Check the current offer.'});
    stores.document_checklist_templates.set('sample-template',{$id:'sample-template',kind:'Education',name:'Study evidence',country:'Italy',categories:JSON.stringify(['Passport','Transcript']),active:true,version:1});
    for (const category of ['Passport','Transcript'])stores.documents.set('accepted-'+category,{$id:'accepted-'+category,leadId:seed.leadId,category,status:'Accepted',scannedAt:new Date(now-100000).toISOString(),expiresAt:''});
  }
  const agendaPages = Boolean(process.send) && process.argv.includes('--agenda-pages');
  if(agendaPages){
    const now=Date.now();
    const seed=stores.appointments.get('appointment-B');
    const add=(id,title,start,end,status='Booked')=>{
      stores.appointments.set(id,{...seed,$id:id,title,startsAt:new Date(start).toISOString(), endsAt:new Date(end).toISOString(),status});
    };
    add('in-progress','Meeting in progress',now-900000,now+900000);
    add('closed','Previous meeting',now-86400000,now-82800000,'Completed');
    add('cancelled','Cancelled session',now+86400000,now+88200000,'Cancelled');
    for(let index=1;index<=28;index++){
      const start=now+(index+2)*3600000;
      add('session-'+index,'Planning session '+index,start,start+1800000);
    }
    const midnight=Date.parse('2030-01-07T19:00:00Z');
    add('midnight','Overnight session',midnight-1800000,midnight+1800000);
    for (let index=0;index<26;index++){
      const start=midnight+3600000+index*1800000;
      add('weekly-'+index,'Weekly review '+index,start,start+900000);
    }
    add('long-title','Long booking '+ 'course review '.repeat(18),midnight+90000000,midnight+91800000);
  }
  const taskPages = Boolean(process.send) && process.argv.includes('--task-pages');
  if (taskPages) {
    const row = stores.tasks.get('task-B');
    for (let n=1; n<=34; n++) {
      const id='queued-'+String(n).padStart(2,'0');
      stores.tasks.set(id, {...row, $id:id, title:'Review sample '+n, taskType:'Email',
        dueAt:new Date(Date.now()-(100-n)*60_000).toISOString()});
    }
  }
  const digestPages = Boolean(process.send) && process.argv.includes('--digest-pages');
  const reminderPages = digestPages || (Boolean(process.send) && process.argv.includes('--reminder-pages'));
  if (reminderPages) {
    const task = stores.tasks.get('task-B'), now = Date.now();
    for (let i = 1; i <= 52; i++) {
      const sourceId = 'reminder-task-' + i;
      const $id = 'message-' + String(i).padStart(2, '0');
      const dueAt = new Date(now - (i + 1) * 60_000).toISOString();
      const current = [1,2,3,26,51,52].includes(i);
      if (current) stores.tasks.set(sourceId, { ...task, $id: sourceId, title: 'Review checklist ' + i, dueAt });
      stores.notifications.set($id, {
        $id, $createdAt: new Date(now - i * 60_000).toISOString(), kind:'task', recipient:task.owner,
        entityId:task.leadId, sourceId, sourceVersion:1, dueAt, read:i === 3 || i === 26,
      });
    }
  }
  if (digestPages) {
    const template = stores.tasks.get('task-B');
    for (let i = 1; i <= 25; i++) {
      const id = 'digest-' + i;
      stores.tasks.set(id, { ...template, $id: id, title: 'Overdue review ' + i,
        dueAt: new Date(Date.now() - (200 + i) * 60_000).toISOString() });
    }
  }
  const connection = previewConnection();
  const screenReview=Boolean(process.send) && process.argv.includes('--screen-review');
  if(screenReview){
    for(const name of ['custom_field_definitions','lead_custom_values','message_templates','document_checklist_templates',
        'partner_directory','case_document_checklists','document_version_chains','case_tracking_details','lead_qualification',
        'lead_communication','first_contact_projection']) stores[name]??=new Map();
    const seed=(collection,$id,value)=>stores[collection].set($id,{$id,version:1,active:true,...value});
    const day=new Date(Date.now()+5*3600000).toISOString().slice(0,10);
    const earlier=stores.posts.get('germany');
    const old={...earlier,title:'Study plans for Germany',excerpt:'Prepare a course shortlist before applying.',
      body:'<h2>Choose your course</h2><p>Compare entry requirements and course dates.</p>',
      metadata:JSON.stringify({featured:true,tags:['Applications'],og_title:'Study plans',canonical_url:'https://example.invalid/earlier'})};
    seed('revisions','sample-version',{postId:'germany',actor:'sample-editor',$createdAt:new Date(Date.now()-86400000).toISOString(),payload:JSON.stringify(old)});
    stores.posts.set('germany',{...earlier,version:2,metadata:JSON.stringify({featured:false,tags:['Germany'],og_title:'Studying in Germany'})});
    seed('media','sample-missing',{fileId:'sample-missing',name:'Office visit.png',alt:'Campus reception',mime:'image/png',caption:'Example of a missing upload',published:false});
    seed('office_funding','e'.repeat(32),{receivedOn:day,amountMinor:'3500000',currency:'PKR',note:'Office transfer',recordedBy:'sample-owner'});
    for(const [id,event] of ['Follow-up completed','Follow-up created','Lead updated','Note added','Follow-up change requested'].entries())
      seed('activities','team-sample-'+id,{$createdAt:new Date().toISOString(),actor:'sample-counselor',entityId:'enquiry-A',entityType:'lead',event,details:'{}'});
    seed('partner_directory','example-college',{name:'North College',country:'Italy',kind:'university',requirements:'Confirm the course language.'});
    seed('partner_directory','archive-college',{name:'North College of International Studies',country:'Germany',kind:'university',requirements:'Confirm the academic transcript.',active:false});
    seed('document_checklist_templates','training-a',{name:'Study evidence',kind:'Education',country:'Italy',categories:JSON.stringify(['Passport','Transcript'])});
    seed('document_checklist_templates','training-b',{name:'Travel documents',kind:'Immigration',country:'United Arab Emirates',categories:JSON.stringify(['Passport']),active:false});
    seed('message_templates','training-a',{title:'Course guidance',channel:'email',templateFormat:'fields-v1',body:'Hello {{name}},\nWhich course in {{country}} would you like to discuss?'});
    seed('message_templates','training-b',{title:'Appointment reminder',channel:'sms',body:'Please confirm your preferred time.',active:false});
    seed('custom_field_definitions','training-a',{label:'Course language',kind:'select',visibility:'all',options:JSON.stringify(['English','German','Italian']),requiredStages:JSON.stringify(['Converted','converted'])});
    seed('custom_field_definitions','training-b',{label:'Internal notes',kind:'text',visibility:'managers',options:'[]',requiredStages:'[]',active:false});
    for(const key of ['enquiry-A','enquiry-B'])stores.leads.get(key).contactGroup='sample-group';
  }
  const provider = previewAppwrite({
    stores,
    authUsers,
    userDirectory: true,
    projection: true,
    privateKey,
    identify(body) {
      if (body.password !== secret) return;
      for (const k of profiles.keys()) if (body.email === k + '@example.invalid') return 'sample-' + k;
    },
  });
  const service = createServer({ requestTimeout: 30000, headersTimeout: 15000 });
  const reports = await realpath(await mkdtemp(resolve(tmpdir(),'crm-synthetic-reports-')));
  const dispose = async () => {
    await close(service);
    await close(provider);
    await rm(reports,{recursive:true,force:true});
  };
  try {
    const endpoint = await listen(provider, 0);
    // No operator inputs or inherited service credentials. Synthetic reports only.
    for (const name of Object.keys(process.env))
      if (!['PATH', 'LANG', 'TZ', 'TMPDIR'].includes(name)) delete process.env[name];
    const statusFile = resolve(reports,'status.json');
    const catchupFile = resolve(reports,'catchup.json');
    await writeFile(catchupFile,JSON.stringify({
      version:1,kind:'espo-catchup',checkedAt:new Date().toISOString(),
      blocked:true,locked:true,requiresRecovery:true,
      counts:{rows:14,owners:2,statuses:5,matched:7,create:6,update:1,withResponses:9,
        responses:18,earlierResponses:3,matchedResponses:9,matchedEarlier:1,
        preservedCRMEdits:1,missingConfirmed:0,identityConflict:0,localConflict:0,contactConflict:0,
        invalidOwner:0,outsideExport:0,contactRestrictions:0}
    }),{mode:0o600});
    await writeFile(statusFile, JSON.stringify({
      version:1, mode:'preview', state:'blocked', checkedAt:new Date().toISOString(),
      counts:{sourceRows:14,baselineRows:10,baselineMissing:2,missingSource:0,matched:8,
        sourceChanged:1,versionUnknown:0,identityConflicts:0,newRows:4,checked:4,deferred:0,
        ready:4,unmappedOwner:0,unmappedStatus:0,rejected:0,contactOrOwnerConflicts:0,
        created:0,uncertain:0,locked:false},
    }),{mode:0o600});
    Object.assign(process.env, {
      NODE_ENV: 'development',
      APP_SURFACE: 'dashboard',
      APPWRITE_ENDPOINT: endpoint + '/v1',
      APPWRITE_PROJECT_ID: 'preview',
      APPWRITE_DATABASE_ID: 'preview',
      APPWRITE_API_KEY: privateKey,
      SESSION_SECRET: fresh(),
      CRM_OFFICE_CURRENCY: 'PKR',
      CRM_ESPO_STATUS_FILE: statusFile,
      CRM_ESPO_CATCHUP_STATUS_FILE: catchupFile,
      ...previewFeatures(),
      ...(process.send && process.argv.includes('--funding-rehearsal') && {
        CRM_OFFICE_FUNDING_ENABLED: 'true', CRM_MARKETING_SPEND_ENABLED: 'true',
      }),
      ...(screenReview && Object.fromEntries(['WEB_ARTICLE_DISCOVERY','ARTICLE_BULK_ARCHIVE','MOBILE_ARTICLE_BULK_ARCHIVE','ARTICLE_REVISION_METADATA',
        'ARTICLE_REVISION_SOCIAL','ARTICLE_REVISION_CANONICAL','OFFICE_FUNDING','MARKETING_SPEND','CASE_CHECKLISTS','MOBILE_CASE_CHECKLISTS','MOBILE_CHECKLIST_TEMPLATE_SETTINGS',
        'MOBILE_PARTNER_SETTINGS','PARTNER_DIRECTORY','MOBILE_PARTNER_DIRECTORY','CUSTOM_FIELDS','MOBILE_CUSTOM_FIELD_SETTINGS',
        'MOBILE_CUSTOM_FIELDS','MESSAGE_TEMPLATES','MOBILE_MESSAGE_TEMPLATE_SETTINGS','MESSAGE_FIELDS','MOBILE_MESSAGE_TEMPLATES',
        'DOCUMENT_VERSIONING','DOCUMENT_READINESS_REPORT','MOBILE_DOCUMENT_READINESS_REPORT','APPLICATION_COHORTS',
        'MOBILE_APPLICATION_COHORTS','COHORT_CONVERSION','MOBILE_COHORT_CONVERSION','STAGE_AGE_REPORT','MOBILE_STAGE_AGE_REPORT',
        'LEAD_QUALIFICATION','FIRST_CONNECTED_PROJECTION','LOST_REASON_REPORT','MOBILE_LOST_REASON_REPORT','MOBILE_TEAM_LOST_REASON_REPORT','PERSONAL_CONSULTATIONS',
        'PERSONAL_CONSULTATION_SUMMARY','TASK_DETAILS','APPOINTMENT_ATTENDEES','MOBILE_APPOINTMENT_ATTENDEES',
        'APPOINTMENT_SERVICE_TYPE','MOBILE_APPOINTMENT_SERVICE_TYPE'].map(name=>['CRM_'+name+'_ENABLED','true']))),
      ...(cohortPages&&{CRM_COHORT_CONVERSION_ENABLED:'true',CRM_MOBILE_COHORT_CONVERSION_ENABLED:'true',
        CRM_APPLICATION_COHORTS_ENABLED:'true',CRM_MOBILE_APPLICATION_COHORTS_ENABLED:'true',
        CRM_DOCUMENT_READINESS_REPORT_ENABLED:'true',CRM_MOBILE_DOCUMENT_READINESS_REPORT_ENABLED:'true',
        CRM_CASE_CHECKLISTS_ENABLED:'true',CRM_DOCUMENT_VERSIONING_ENABLED:'true'}),
      ...(reviewPages && {CRM_STAGE_AGE_REPORT_ENABLED:'true',CRM_MOBILE_STAGE_AGE_REPORT_ENABLED:'true'}),
      ...(reportPages && {CRM_FIRST_CONNECTED_PROJECTION_ENABLED:'true', CRM_LEAD_QUALIFICATION_ENABLED:'true',
        CRM_LOST_REASON_REPORT_ENABLED:'true', CRM_LOST_REASON_EXPORT_ENABLED:'true',
        CRM_MOBILE_LOST_REASON_REPORT_ENABLED:'true', CRM_MOBILE_TEAM_LOST_REASON_REPORT_ENABLED:'true'}),
      ...(consultationPages && {CRM_CONSULTATION_SUMMARY_ENABLED:'true',CRM_PERSONAL_CONSULTATIONS_ENABLED:'true',
        CRM_PERSONAL_CONSULTATION_SUMMARY_ENABLED:'true', CRM_PERSONAL_CONSULTATION_SUMMARY_EXPORT_ENABLED:'true'}),
      ...(casePages && {CRM_CASE_CHECKLISTS_ENABLED:'true',CRM_MOBILE_CASE_CHECKLISTS_ENABLED:'true',
        CRM_DOCUMENT_FOLLOWUPS_ENABLED:'true',CRM_CASE_FOLLOWUPS_ENABLED:'true',CRM_MOBILE_CASE_FOLLOWUPS_ENABLED:'true',
        CRM_CASE_TRACKING_ENABLED:'true',CRM_MOBILE_CASE_TRACKING_ENABLED:'true',
        CRM_PARTNER_DIRECTORY_ENABLED:'true',CRM_MOBILE_PARTNER_DIRECTORY_ENABLED:'true',
        CRM_CASE_REMINDER_OFFSETS_ENABLED:'true',CRM_TASK_DELEGATION_ENABLED:'true',CRM_TASK_DETAILS_ENABLED:'true'}),
      ...(agendaPages && {CRM_APPOINTMENT_WEEK_ENABLED:'true',CRM_MOBILE_APPOINTMENT_WEEK_ENABLED:'true',
        CRM_APPOINTMENT_ATTENDEES_ENABLED:'true',CRM_MOBILE_APPOINTMENT_ATTENDEES_ENABLED:'true',
        CRM_APPOINTMENT_REMINDER_OFFSETS_ENABLED:'true',CRM_APPOINTMENT_SERVICE_TYPE_ENABLED:'true',
        CRM_MOBILE_APPOINTMENT_SERVICE_TYPE_ENABLED:'true'}),
      ...(digestPages && { CRM_OVERDUE_DIGEST_ENABLED: 'true', CRM_MOBILE_OVERDUE_DIGEST_ENABLED: 'true' }),
      ...(reminderPages && { CRM_TASK_DETAILS_ENABLED:'true', CRM_TASK_DELEGATION_ENABLED:'true',
        CRM_REMINDER_SUMMARY_ENABLED:'true', CRM_MOBILE_REMINDER_SUMMARY_ENABLED:'true' }),
      ...(taskPages && { CRM_TASK_DETAILS_ENABLED: 'true', CRM_TASK_CLASSIFICATION_FILTER_ENABLED: 'true',
        CRM_TASK_DELEGATION_ENABLED:'true', CRM_TASK_OWNER_FILTER_ENABLED:'true' }),
    });
    // Only the automated child can stage files. Nothing in the interactive
    // browser or Expo preview can start a job, even via HTTP.
    let processNext;
    if (port === 0 && rehearseCsv && process.send) {
      const folder = resolve(await realpath(reports),'synthetic-jobs');
      await mkdir(folder,{mode:0o700});
      Object.assign(process.env,{
        CRM_CSV_STAGE_ENABLED:'true',CRM_CSV_STAGE_IDEMPOTENCY_ENABLED:'true',
        CRM_CSV_DISCOVERY_ENABLED:'true',CRM_CSV_RECONCILE_ENABLED:'true',
        CRM_CSV_EXECUTION_ENABLED:'true',CRM_ESPO_IMPORT_ENABLED:'true',
        CRM_CSV_JOB_DIRECTORY:folder, CRM_EDUCATION_PROFILE_ENABLED:'true', CRM_MOBILE_EDUCATION_PROFILE_ENABLED:'true',
      });
      stores.education_profiles=new Map();
      const {runNextCsvJob}=await import('../../scripts/csv-import-worker.mjs');
      const {appwriteTarget}=await import('../../scripts/espo-target-review.mjs');
      processNext=async()=>{
        const target=appwriteTarget({endpoint:endpoint+'/v1',project:'preview',database:'preview',key:privateKey});
        const result=await runNextCsvJob(folder,{enabled:true,target});
        return {status:result.status,created:result.created||0,remainingLocks:stores.locks.size};
      };
    }
    const localFetch = globalThis.fetch;
    globalThis.fetch = (input, init) => {
      const dest = new URL(input instanceof Request ? input.url : input);
      if (dest.origin !== endpoint || !dest.pathname.startsWith('/v1/'))
        throw Error('Only the local test store is available');
      return localFetch(input, { ...init, redirect: 'error' });
    };
    const { createRequestHandler, redirectDocument } = await import('react-router');
    const build = await import('../../build/server/index.js');
    // SPA sign-out must return to the chooser too. Never show a live sign-in form here.
    const login = build.routes['admin/login'];
    const handler = createRequestHandler(
      {
        ...build,
        routes: {
          ...build.routes,
          'admin/login': { ...login, module: { ...login.module, loader: () => redirectDocument('/') } },
        },
      },
      'production',
    );
    const serveFiles = (await import('express')).default.static(resolve(root, 'build/client'), {
      index: false,
      dotfiles: 'deny',
      redirect: false,
    });
    const logo = await readFile(resolve(root, 'public/Logo_main.png'));
    let origin;
    service.on('request', async (req, res) => {
      res.setHeader('Cache-Control', 'private, no-store');
      res.setHeader('X-ProConsulting-Preview', 'local');
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
      res.setHeader('X-Frame-Options', 'DENY');
      res.setHeader('Referrer-Policy', 'same-origin');
      res.setHeader(
        'Content-Security-Policy',
        "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
      );
      const fail = (status) => {
        res.writeHead(status);
        res.end();
      };
      try {
        if (
          !origin ||
          req.headers.host !== new URL(origin).host ||
          !req.url?.startsWith('/') ||
          req.url.startsWith('//')
        )
          return fail(403);
        const url = new URL(req.url, origin);
        if (url.origin !== origin || (req.headers.origin && req.headers.origin !== origin)) return fail(403);
        const route = url.pathname;
        const read = req.method === 'GET' || req.method === 'HEAD';
        if (route === '/__preview/rendered' && req.method === 'POST' && port !== 0) {
          if (process.connected) process.send?.({ previewRendered: true });
          res.writeHead(204);
          return res.end();
        }
        if (read && route === '/Logo_main.png') {
          res.setHeader('Content-Type', 'image/png');
          return res.end(logo);
        }
        if (read && (route.startsWith('/assets/') || ['/favicon.ico', '/logo.png'].includes(route)))
          return serveFiles(req, res, () => fail(404));
        if (read && ['/', '/admin/login', '/__preview'].includes(route)) {
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          return res.end(rolePicker());
        }
        const controls = route === '/__preview/connection';
        if (controls && read) {
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          return res.end(connectionPage(connection.mode()));
        }
        if (controls && req.method !== 'POST') return fail(405);
        if (controls && req.headers.origin !== origin) return fail(403);
        const webEntry = route === '/__preview/open';
        const mobileEntry = route === '/__preview/mobile';
        if (
          !controls &&
          !webEntry &&
          !mobileEntry &&
          !/^\/admin(?:\/|$|\.data$)/.test(route) &&
          route !== '/__manifest'
        )
          return fail(404);
        if (
          !read &&
          (/^\/admin\/login(?:\.data)?\/?$/.test(route) ||
            (route === '/admin/mobile/v1/session' && req.method !== 'DELETE'))
        )
          return fail(405);
        const headers = new Headers();
        for (const [name, value] of Object.entries(req.headers)) {
          if (
            value !== undefined &&
            !/^(host|connection|content-length|transfer-encoding|forwarded|x-forwarded-.*)$/i.test(name)
          )
            headers.set(name, String(value));
        }
        let body;
        if (!read) {
          const parts = [];
          let length = 0;
          for await (const part of req) {
            length += part.length;
            if (length > (controls || webEntry || mobileEntry ? 512 : 6 * 1024 * 1024)) return fail(413);
            parts.push(part);
          }
          body = Buffer.concat(parts);
        }
        if (controls) {
          const fields = new URLSearchParams(body.toString());
          if (fields.size !== 1 || !connection.select(fields.get('mode'))) return fail(400);
          res.writeHead(303, { Location: '/__preview/connection' });
          return res.end();
        }
        if (webEntry || mobileEntry) {
          if (req.method !== 'POST') return fail(405);
          if (
            webEntry ? req.headers.origin !== origin : headers.has('origin') || headers.has('sec-fetch-site')
          )
            return fail(403);
          const fields = new URLSearchParams(body.toString());
          const role = fields.get('role');
          if (fields.size !== 1 || !profiles.has(role)) return fail(400);
          const input = { email: role + '@example.invalid', password: secret };
          url.pathname = webEntry ? '/admin/login' : '/admin/mobile/v1/session';
          url.search = '';
          headers.set('content-type', webEntry ? 'application/x-www-form-urlencoded' : 'application/json');
          body = webEntry ? new URLSearchParams(input).toString() : JSON.stringify(input);
        }
        const simulation = connection.plan(route, req.method, body);
        if (simulation?.error) {
          res.writeHead(simulation.error, { 'Content-Type': 'application/json' });
          return res.end(JSON.stringify({ error: simulation.message }));
        }
        if (simulation?.delay) await wait(simulation.delay);
        const request = new Request(url, { method: req.method, headers, body });
        const result = await handler(request);
        if (simulation?.loseReply?.(result)) {
          await result.body?.cancel();
          // Close only the mobile connection. The handler already persisted
          // the change and the browser can independently confirm the result.
          return res.destroy();
        }
        res.statusCode = result.status;
        for (const [key, value] of result.headers) {
          if (
            ![
              'content-length',
              'set-cookie',
              'cache-control',
              'referrer-policy',
              'content-security-policy',
            ].includes(key)
          )
            res.setHeader(key, value);
        }
        const cookies = result.headers.getSetCookie();
        if (cookies.length) res.setHeader('Set-Cookie', cookies);
        if (!result.body || req.method === 'HEAD') return res.end();
        if (result.headers.get('content-type')?.includes('text/html')) {
          const html = await result.text();
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          return res.end(
            html.replace(
              '</head>',
              `<style>body{padding-top:16px}.crm-shell .crm-sidebar{top:16px}body:before{content:"Local preview · Sample data only";display:block;position:fixed;inset:0 0 auto;z-index:99999;text-align:center;pointer-events:none;background:#0b1b3a;color:#fff;font:600 11px/16px system-ui}</style></head>`,
            ),
          );
        }
        Readable.fromWeb(result.body)
          .on('error', () => res.destroy())
          .pipe(res);
      } catch {
        if (res.headersSent) res.destroy();
        else fail(500);
      }
    });
    origin = await listen(service, port);
    process.env.DASHBOARD_URL = origin;
    // Isolated browser check only. Reuse the uploaded test image to exercise older pages.
    const addMediaPage = screenReview && port === 0 && process.argv.includes('--studio-pages') ? () => {
      const sample=[...stores.media.values()].find(row=>row.published && row.name==='synthetic-media.png');
      if(!sample) return false;
      for(let n=1;n<=26;n++){
        const id='earlier-image-'+String(n).padStart(2,'0');
        stores.media.set(id,{...sample,$id:id,$createdAt:'2025-01-01T12:00:00.000Z',
          fileId:n===1?'missing-preview':sample.fileId,name:'Earlier '+n+'.png',caption:'Archive image '+n});
      }
      return true;
    } : undefined;
    return { origin, dispose, processNext, addMediaPage };
  } catch (error) {
    await dispose();
    throw error;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const { origin, dispose, processNext, addMediaPage } = await runPreview(
      process.argv.includes('--ephemeral') ? 0 : 4173,process.argv.includes('--csv-rehearsal'));
    if(addMediaPage)process.once('message',action=>{
      if(action==='older-images')process.send({populated:addMediaPage()});
    });
    if(processNext)process.on('message',async action=>{
      if(action!=='process-next')return;
      try{process.send(await processNext());}catch{process.send({status:'failed'});}
    });
    if (process.send) process.send({ origin });
    else console.log(`ProConsulting local sample ready at ${origin}`);
    for (const event of ['SIGINT', 'SIGTERM', 'disconnect'])
      process.once(event, async () => {
        await dispose();
        process.exit(0);
      });
  } catch (error) {
    console.error(
      error?.code === 'EADDRINUSE'
        ? 'Local port 4173 is busy. Close the other preview first.'
        : 'Build the CRM with npm run build before running the preview.',
    );
    process.exitCode = 1;
  }
}
