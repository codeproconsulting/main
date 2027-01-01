// Exercise the mobile checkout's actual client against the compiled local CRM.
import { fork } from 'node:child_process';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';
import { checkStaffSession } from './check-staff-session.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const native = resolve(root, '../Proconsulting-App');
const child = fork(resolve(root, 'tests/helpers/paired-preview.mjs'), ['--ephemeral','--csv-rehearsal','--funding-rehearsal'], {
  cwd: root,
  env: { PATH: process.env.PATH },
  stdio: ['ignore', 'ignore', 'ignore', 'ipc'],
});
const stages = [];
const deadline = AbortSignal.timeout(60000);
const stopped = once(child, 'exit');
async function run() {
  const [ready] = await Promise.race([once(child, 'message', { signal: deadline }), stopped]);
  const base = ready?.origin;
  if (!/^http:\/\/127\.0\.0\.1:\d+$/.test(base)) throw Error('Build CRM first');
  async function local(path, options = {}) {
    const dest = new URL(path, base);
    assert.equal(dest.origin, base);
    return fetch(dest, { ...options, redirect: 'manual', signal: deadline });
  }
  // Bundling this client is deliberately separate from the real Staff release.
  const exports = {};
  for (const shared of ['marketing.ts', 'ceo.ts', 'email-report.ts']) {
    const staffCode = await readFile(resolve(native, 'src', shared), 'utf8');
    assert.ok(staffCode === await readFile(resolve(root, 'app/admin', shared), 'utf8'), shared + ' differs between clients');
  }
  const code = await readFile(resolve(native, 'src/mobile-api.ts'), 'utf8');
  const compiled = ts.transpileModule(code, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  runInNewContext(compiled.outputText, {
    exports,
    process: { env: {} },
    URLSearchParams,
    URL,
    AbortController,
    setTimeout,
    clearTimeout,
    TextEncoder,
    TextDecoder,
    require(name) {
      assert.equal(name, './workspace');
      return { workspaceOrigin: () => base };
    },
    fetch(url, options) {
      const route = new URL(url);
      assert.equal(route.origin, base);
      assert.ok(route.pathname.startsWith('/admin/mobile/v1/'));
      return local(url, options);
    },
  });
  const api = exports;
  const profile = async (role) => {
    const r = await local('/__preview/mobile', { method: 'POST', body: new URLSearchParams({ role }) });
    assert.equal(r.status, 200);
    const session = await r.json();
    assert.equal(session.role, role);
    assert.ok(session.token);
    return session.token;
  };
  function select(role) {
    return local('/__preview/open', {
      method: 'POST',
      headers: { Origin: base },
      body: new URLSearchParams({ role }),
    });
  }
  const entered = await select('owner');
  assert.equal(entered.status, 302);
  const cookie = entered.headers.get('Set-Cookie').split(';')[0];
  const web = async (path, form) => {
    const result = await local('/admin' + path, {
      method: form ? 'POST' : 'GET',
      headers: { cookie, Origin: base },
      body: form && new URLSearchParams(form),
    });
    assert.equal(result.status, 200);
    assert.match(result.headers.get('Cache-Control'), /no-store/);
    return result.text();
  };
  assert.equal((await local('/__preview/open', { method: 'POST', body: 'role=owner' })).status, 403);
  assert.equal(
    (await local('/__preview/mobile', { method: 'POST', headers: { Origin: base }, body: 'role=owner' }))
      .status,
    403,
  );
  assert.equal((await local('/__preview/mobile', { method: 'POST', body: 'role=unknown' })).status, 400);
  assert.equal((await local('/admin/mobile/v1/session', { method: 'POST', body: '{}' })).status, 405);
  assert.equal((await local('/admin/mobile/v1/workspace')).status, 401);
  assert.equal((await local('/admin/mobile/v1/finance')).status, 401);
  assert.equal(
    (await local('/admin/mobile/v1/session', { method: 'DELETE', headers: { Origin: base } })).status,
    403,
  );
  assert.equal(
    (
      await local('/__preview/open', {
        method: 'POST',
        headers: { Origin: 'https://example.invalid' },
        body: 'role=owner',
      })
    ).status,
    403,
  );
  stages.push('preview isolation');
  const connection = '/__preview/connection';
  const choose = (mode, origin = base) =>
    local(connection, { method: 'POST', headers: { Origin: origin }, body: new URLSearchParams({ mode }) });
  const simulate = async (mode) => {
    const r = await choose(mode);
    assert.equal(r.status, 303);
    assert.equal(r.headers.get('location'), connection);
  };
  assert.equal((await local(connection)).status, 200);
  assert.equal((await local(connection, { method: 'POST', body: 'mode=offline' })).status, 403);
  assert.equal((await choose('slow', 'https://example.invalid')).status, 403);
  assert.equal((await choose('unknown')).status, 400);
  assert.equal((await choose('x'.repeat(520))).status, 413);
  const [owner, counselor, manager, editor, publisher, admin] = await Promise.all(
    ['owner', 'counselor', 'manager', 'editor', 'publisher', 'admin'].map(profile),
  );
  const status = (expected) => (err) => err?.status === expected;
  for (const token of [owner,admin]) {
    const {espoStatus:report,espoCatchup:snapshot} = await api.loadCsvReviewSetup(token);
    assert.equal(snapshot.label,'Recovery pending');
    assert.equal(snapshot.counts.matched,7);
    assert.equal(snapshot.counts.update,1);
    assert.equal(snapshot.counts.create,6);
    assert.equal(snapshot.counts.earlierResponses,3);
    assert.equal(snapshot.counts.matchedEarlier,1);
    assert.equal(snapshot.review,undefined);
    assert.equal(report.label,'Review needed');
    assert.equal(report.counts.baselineMissing,2);
    assert.equal(report.counts.newRows,4);
    assert.equal(report.preview,true);
  }
  for (const token of [manager,counselor,editor,publisher])
    await assert.rejects(api.loadCsvReviewSetup(token),status(403));
  const leadReview = await web('/csv-review');
  assert.match(leadReview,/Espo migration/);
  assert.match(leadReview,/Recovery pending/);
  assert.match(leadReview,/Earlier answers matched/);
  assert.match(leadReview,/New arrivals/);
  assert.match(leadReview,/Refresh report/);
  assert.match(leadReview,/The original import is incomplete/);
  stages.push('owner and admin Espo comparison, protected roles and web history gaps');
  assert.match(leadReview,/Download blank CSV/);
  const sheet = 'Name,Phone,Email,Source,Country,Address,Last Qualification\nSample,p:+12025550113,fiction@example.invalid,Demo,Destination,Sample road,Sample degree';
  const upload = async (token, mapping, stageId) => {
    const form = new FormData();
    form.set('csv',new File([sheet],'demo.csv',{type:'text/csv'}));
    form.set('delimiter',',');
    if(mapping){
      form.set('mapping',JSON.stringify(mapping));
      form.set('preflight','true');
    }
    if(stageId){
      form.set('stage','true');
      form.set('stageId',stageId);
    }
    return local(token?'/admin/mobile/v1/csv-review':'/admin/csv-review-api',{
      method:'POST',headers:token?{Authorization:'Bearer '+token}:{cookie,Origin:base},body:form
    });
  };
  const inspected=await (await upload(owner)).json();
  assert.equal(inspected.sheet.cleanedPhones,1);
  const directMapping={preset:inspected.sheet.preset,sourceSystem:'direct-lead-sheet-v1',checksum:inspected.checksum,stage:'New',service:'Education',owner:'sample-counselor'};
  {
  const reviewed=await (await upload(null,directMapping)).json();
  assert.deepEqual(reviewed,await (await upload(admin,directMapping)).json());
  assert.equal(reviewed.summary.ready,1);
  assert.equal(reviewed.target.ready,1);
  assert.equal(reviewed.target.created,0);
  assert.equal(reviewed.stageAvailable,true);
  assert.doesNotMatch(JSON.stringify(reviewed),/fiction@|Sample road|Sample degree/);
  assert.equal((await upload(counselor)).status,403);
  stages.push('seven-column web and Staff preflight and role checks');
  }
  const androidPath = '/admin/staff-app';
  const releasePath = '/admin/mobile/v1/staff-release';
  const anonymous = await local(androidPath);
  assert.equal(anonymous.status, 302);
  assert.equal(anonymous.headers.get('location'), '/admin/login?staffApp=1');
  assert.equal((await local(androidPath + '/download')).status, 302);
  assert.equal((await local(releasePath)).status, 401);
  assert.equal((await local(releasePath, {headers: {Origin:base}})).status, 403);
  for (const token of [owner,counselor,manager,editor,publisher,admin]) {
    const info = await api.loadStaffRelease(token);
    assert.equal(info.schema, 1);
    assert.equal(info.release, null);
  }
  const probe = (role, token, installer = false) => checkStaffSession({
    role, token, installer, studio:true,
    ...(!['editor','publisher'].includes(role) ? {finance:true,dashboard:true,emailDelivery:true} : {}),
    request: (url, options) => {
      const path = new URL(url);
      assert.equal(path.origin, 'https://crm.proconsulting.uk');
      assert.equal(options.redirect, 'error');
      assert.equal(options.method ?? 'GET', path.pathname.endsWith('/leads') ? 'POST' : 'GET');
      return local(path.pathname + path.search, options);
    },
  });
  for (const [role, token] of [['owner', owner], ['counselor', counselor], ['admin', admin]])
  {
    const result = await probe(role, token);
    if (!result.ok) stages.push('probe stopped at ' + result.stage);
    assert.deepEqual(result, { ok: true, installer: false, finance: true });
  }
  for (const [role, token] of [['editor',editor],['publisher',publisher]]) {
    const result = await probe(role,token);
    if (!result.ok) stages.push('studio probe stopped at '+result.stage);
    assert.deepEqual(result,{ok:true,installer:false,finance:false});
  }
  stages.push('Read-only publishing acceptance across five Staff roles');
  assert.deepEqual(await probe('owner', counselor), {ok:false,stage:'identity'});
  assert.deepEqual(await probe('owner', owner, true), {ok:false,stage:'staff-release'});
  stages.push('read-only Staff acceptance, PKR owner reporting and counselor denial');
  const staffPage = await web('/staff-app');
  assert.match(staffPage, /No installer available/);
  assert.doesNotMatch(staffPage, /download\?sha256=/);
  const unavailable = await local(androidPath + '/download?sha256=' + '0'.repeat(64), {headers:{cookie}});
  assert.equal(unavailable.status,404);
  stages.push('staff-only Android distribution, six roles and no installer fallback');
  const identity = await api.confirmStaffIdentity(owner);
  const currentOwner = await api.loadWorkspace(owner, identity);
  assert.equal(currentOwner.data.totalLeads, 3);
  assert.equal(currentOwner.data.viewer.staffId, identity.staffId);
  assert.equal(currentOwner.data.viewer.role, 'owner');
  await assert.rejects(api.loadWorkspace(counselor, identity), status(403));
  await assert.rejects(api.loadWorkspace(owner, { ...identity, role: 'counselor' }), status(403));
  assert.equal((await api.loadWorkspace(counselor)).data.totalLeads, 1);
  const adminView = await api.loadWorkspace(admin, await api.confirmStaffIdentity(admin));
  assert.equal(adminView.data.viewer.role, 'admin');
  assert.equal(adminView.data.totalLeads, 3);
  const library = await api.loadWorkspace(editor, await api.confirmStaffIdentity(editor));
  assert.equal(library.data.totalLeads, 0);
  assert.equal(library.data.viewer.role, 'editor');
  stages.push('workspace identity, changed role and account isolation');
  {
    const outbox={view:'outbox',filter:'all',page:1};
    assert.equal(currentOwner.data.emailDeliveryAvailable,true);
    assert.equal(adminView.data.emailDeliveryAvailable,true);
    assert.equal((await api.loadWorkspace(counselor)).data.emailDeliveryAvailable,false);
    for (const [access,who] of [[owner,identity],[admin,adminView.data.viewer]]) {
      const read=change=>api.loadEmailDelivery(access,who.staffId,who.role,{...outbox,...change});
      const rows=await read({});
      assert.equal(rows.total,29);
      assert.equal(rows.outbox[0].$id,'outbox-01');
      assert.deepEqual(Array.from(rows.outbox[0].history,e=>e.kind),['email.complained','email.delivered']);
      assert.equal(rows.outbox[1].status,'queued');
      assert.equal(rows.outbox[1].history.length,0);
      assert.equal(rows.outbox[7].history.length,0);
      assert.equal((await read({page:2})).outbox.length,4);
      assert.equal((await read({filter:'attention'})).total,2);
      assert.equal((await read({view:'events',filter:'email.bounced'})).events[0].providerId,'provider-05');
      assert.doesNotMatch(JSON.stringify(rows),/recipientKey|payload|noticeId|documentCaseId/);
      const tokenHeader={Authorization:'Bearer '+access};
      const bad=await local('/admin/mobile/v1/email-delivery?filter=queued&filter=failed',{headers:tokenHeader});
      assert.equal(bad.status,400);
      assert.match(bad.headers.get('cache-control'),/no-store/);
      const write=await local('/admin/mobile/v1/email-delivery',{method:'POST',headers:tokenHeader,body:'{}'});
      assert.ok([404,405].includes(write.status));
    }
    for (const access of [counselor,manager,editor,publisher]) {
      assert.equal((await local('/admin/mobile/v1/email-delivery',{headers:{Authorization:'Bearer '+access}})).status,403);
    }
    await assert.rejects(api.loadEmailDelivery(owner,identity.staffId,'admin',outbox),status(403));
    const page=await web('/settings/email-delivery?view=outbox&filter=attention');
    assert.match(page,/outbox-03/);assert.match(page,/outbox-07/);
    assert.doesNotMatch(page,/outbox-01|recipientKey|payload/);
    stages.push('Read-only Resend delivery on web and Staff, matched events, role denial and historical pages');
  }
  const team = await api.loadTeamCases(manager, '');
  assert.equal(team.applications.length, 1);
  assert.equal((await api.loadTeamCaseTracking(manager, team.applications[0].id)).caseVersion, 1);
  assert.equal(
    (
      await api.loadTeamAppointmentWeek(
        manager,
        new Date(Date.now() + 30 * 60000 + 5 * 3600000).toISOString().slice(0, 10),
        '',
      )
    ).appointments.length,
    1,
  );
  await assert.rejects(api.loadWorkspace(manager), status(403));
  await assert.rejects(api.loadLead(counselor, 'enquiry-B'), status(403));
  await assert.rejects(api.loadArticle(counselor, 'germany'), status(403));
  const grouping = await api.loadConsultationSummary(owner, {
    destination: '',
    counselor: '',
    from: '',
    through: '',
  });
  assert.equal(grouping.rows.length, 2);
  for (const row of grouping.rows) assert.equal(row.count, 1);
  assert.deepEqual(Array.from(grouping.rows, (r) => r.destination).sort(), ['Germany', 'Italy']);
  stages.push('six roles, linked enquiries, team calendar, application tracking and consultation credit');
  await simulate('offline');
  await assert.rejects(api.loadWorkspace(owner, identity), status(503));
  assert.equal((await select('owner')).status, 302);
  await simulate('denied');
  await assert.rejects(api.confirmStaffIdentity(owner), status(403));
  assert.equal((await api.confirmStaffIdentity(owner)).role, 'owner');
  await simulate('task');
  const prepared = currentOwner.data.offlineFollowUps.forms[0];
  const update = {
    submissionId: prepared.submissionId,
    version: prepared.version,
    intent: 'complete',
    outcome: 'Checklist confirmed',
  };
  await assert.rejects(api.sendOfflineFollowUp(owner, prepared.taskId, update), status(0));
  const retried = await api.sendOfflineFollowUp(owner, prepared.taskId, update);
  assert.equal(retried.confirmed, true);
  assert.equal(retried.version, prepared.version + 1);
  assert.ok(!(await api.loadWorkspace(owner, identity)).data.tasks.some((t) => t.id === prepared.taskId));
  stages.push('Android offline, denied access and lost follow-up reply with same-request retry');
  const applicationId = 'application-A';
  const beforeCase = await api.loadApplication(counselor, applicationId);
  const updates = {version: beforeCase.version, stage: 'Conditional offer', deadline: beforeCase.deadline};
  await simulate('application');
  await assert.rejects(api.saveApplication(counselor, applicationId, updates), status(0));
  const afterCase = await api.loadApplication(counselor, applicationId);
  assert.equal(afterCase.version, beforeCase.version + 1);
  assert.equal(afterCase.stage, updates.stage);
  assert.match(await web('/applications/' + applicationId), /<option selected="">Conditional offer<\/option>/);
  await assert.rejects(api.saveApplication(counselor, applicationId, updates), status(409));
  assert.equal((await api.loadApplication(counselor, applicationId)).version, afterCase.version);
  await simulate('checklist');
  await assert.rejects(api.loadApplicationChecklist(counselor, applicationId), status(403));
  assert.ok((await api.loadApplicationChecklist(counselor, applicationId)).checklist.length);
  await assert.rejects(api.loadApplicationChecklist(counselor, 'application-B'), status(403));
  stages.push('lost case reply, version conflict, CRM read-back and one denied checklist read');
  const leadKey='enquiry-A';
  const entry=await api.loadLead(counselor,leadKey);
  assert.deepEqual(Array.from(entry.profile.importedFollowUps, row=>row.level),[1,2,3]);
  assert.equal(entry.profile.espoRevision,1);
  assert.equal(entry.profile.importedFollowUps[1].text,'Requested a checklist.');
  assert.equal(entry.profile.previousFollowUps[0].text,'Requested course information.');
  assert.equal(entry.profile.previousFollowUps[0].level,2);
  assert.equal(entry.profile.enquiry.some(x=>x.value==='Requested course information.'),false);
  assert.ok(!JSON.stringify(await api.loadWorkspace(counselor)).includes('Requested course information.'));
  assert.equal(entry.followUpNotesAvailable,true);
  const noteKey=entry.followUpNoteSubmissionId;
  const logged=await api.saveFollowUpNote(counselor,leadKey,'Test contact outcome',noteKey);
  assert.equal(logged.noteId,(await api.saveFollowUpNote(counselor,leadKey,'Test contact outcome',noteKey)).noteId);
  await assert.rejects(api.saveFollowUpNote(counselor,leadKey,'Changed outcome',noteKey),status(409));
  await assert.rejects(api.saveFollowUpNote(manager,leadKey,'Denied',noteKey),status(403));
  const detailPage=await web('/leads/'+leadKey);
  assert.match(detailPage,/Imported follow-ups/);
  assert.match(detailPage,/Requested a checklist\./);
  assert.match(detailPage,/Earlier responses/);
  assert.match(detailPage,/Requested course information\./);
  assert.match(detailPage,/Test contact outcome/);
  assert.match(detailPage,/type="datetime-local"/);
  const webNoteId=detailPage.match(/value="follow-up-note"[^>]*>\s*<input[^>]*name="submissionId"[^>]*value="([^"]+)"/)?.[1];
  assert.ok(webNoteId);
  const postNote={intent:'follow-up-note',submissionId:webNoteId,note:'Sample web outcome'};
  await web('/leads/'+leadKey,postNote);
  await web('/leads/'+leadKey,postNote);
  const recent=(await api.loadLeadActivity(counselor,leadKey)).activities.filter(row=>row.followUp);
  assert.equal(recent.length,2);
  assert.equal(recent.filter(item=>item.note==='Sample web outcome').length,1);
  const dueAt=new Date(Date.now()+86400000).toISOString();
  const taskBody={submissionId:entry.taskSubmissionId,title:'Return sample call',dueAt};
  const scheduled=await api.createFollowUp(counselor,leadKey,taskBody);
  const repeated=await api.createFollowUp(counselor,leadKey,taskBody);
  assert.equal(scheduled.id,repeated.id);
  const anotherForm=await api.loadLead(counselor,leadKey);
  const another=await api.createFollowUp(counselor,leadKey,{...taskBody,submissionId:anotherForm.taskSubmissionId,title:'Review test notes'});
  assert.notEqual(scheduled.id,another.id);
  const openTasks=await api.loadFollowUpHistory(counselor,1,'Open',leadKey);
  assert.equal(openTasks.tasks.filter(row=>row.id===scheduled.id||row.id===another.id).length,2);
  const closed=await api.saveFollowUp(counselor,scheduled.id,{version:scheduled.version,intent:'complete',outcome:'Test complete',dueAt:''});
  assert.equal(closed.status,'Completed');
  assert.ok((await api.loadFollowUpHistory(counselor,1,'Completed',leadKey)).tasks.some(t=>t.id===scheduled.id&&t.outcome==='Test complete'));
  await assert.rejects(api.loadFollowUpHistory(counselor,1,'Open','enquiry-B'),status(403));
  stages.push('imported follow-ups, web and mobile note retries, independent task forms and history');
  const date = new Date(Date.now() + 5 * 3600000).toISOString().slice(0, 10),
    month = date.slice(0, 7);
  for (const token of [counselor, manager, editor, publisher, admin])
    await assert.rejects(api.loadFinance(token, month), status(403));
  const before = await api.loadFinance(owner, month);
  assert.equal(before.currency, 'PKR');
  assert.equal(before.totalMinor, 1300000);
  const expense = {
    submissionId: before.submissionId,
    category: 'Rent',
    description: 'Preview office rent',
    amount: '2500',
    currency: 'PKR',
    spentOn: date,
    paymentMethod: 'Cash',
  };
  await assert.rejects(api.saveExpense(owner, { ...expense, currency: 'GBP' }), status(409));
  await simulate('expense');
  await assert.rejects(api.saveExpense(owner, expense), status(0));
  assert.equal((await api.inspectExpenseDraft(owner, expense)).status, 'matched');
  const posted = await api.saveExpense(owner, expense);
  assert.equal((await api.saveExpense(owner, expense)).id, posted.id);
  assert.equal((await api.inspectExpenseDraft(owner, expense)).status, 'matched');
  assert.equal((await api.loadFinance(owner, month)).budget.remainingMinor, -50000);
  assert.equal((await api.loadFinanceYear(owner, month.slice(0, 4))).totalMinor, 1550000);
  const ledger = await web('/finance?month=' + month);
  assert.ok(ledger.includes('Preview office rent') && ledger.includes('15,500.00'));
  await web('/finance?month=' + month, {
    intent: 'budget',
    currency: 'PKR',
    version: String(before.budget.version),
    amount: '18000',
    month,
  });
  const after = await api.loadFinance(owner, month);
  assert.equal(after.budget.remainingMinor, 250000);
  assert.equal(after.totalMinor, 1550000);
  assert.equal(after.expenses.length, 3);
  stages.push('Android expense → CRM, same submission retry, annual report, CRM budget → Android');
  // Use the Staff checkout's compiled client against the same web register.
  {
    const adminIdentity = await api.confirmStaffIdentity(admin);
    const team = await api.loadExecutive(admin, adminIdentity.staffId, 'admin', 'today');
    assert.ok(Array.isArray(team.team) && team.total > 0 && !('finance' in team));
    const balance = async () => (await api.loadExecutive(owner,identity.staffId,'owner','month')).finance.cash;
    const prior = await api.loadOfficeFunds(owner,month);
    assert.equal(prior.remainingMinor,-1550000);
    assert.equal((await balance()).remainingMinor,prior.remainingMinor);
    const transfer = { intent:'receive', receivedOn:date, amount:'25000.50', note:'Preview transfer',
      currency:'PKR', month, version:prior.version, submissionId:prior.submissionId };
    for(const unauthorized of [admin,counselor]){
      await assert.rejects(api.loadOfficeFunds(unauthorized,month),status(403));
      await assert.rejects(api.saveOfficeFunds(unauthorized,transfer),status(403));
      await assert.rejects(api.loadMarketingReport(unauthorized,month),status(403));
    }
    const ack = await api.saveOfficeFunds(owner, transfer);
    assert.equal((await api.saveOfficeFunds(owner, transfer)).id,ack.id);
    const savedFunds = await api.loadOfficeFunds(owner,month);
    assert.equal(savedFunds.transferCount,1);
    assert.equal(savedFunds.remainingMinor,950050);
    assert.ok((await web('/finance/funds?month='+month)).includes('Preview transfer'));
    assert.ok((await web('')).includes('9,500.50'));
    stages.push('Staff CEO register → dashboard, team privacy and single transfer replay');
    const ads = await api.loadMarketingReport(owner,month);
    const proposal = { id:'', version:0, description:'Preview ad spend', paymentMethod:'Card',
      reference:'', currency:'PKR', spentOn:date, month, snapshot:ads.snapshot, submissionId:ads.submissionId,
      rows:[{platform:'Meta Ads',destination:'UK',amount:'4000',leads:'16',reported:''},
        {platform:'Meta Ads',destination:'Italy',amount:'1000',leads:'8',reported:'119'}] };
    const confirmation = await api.saveMarketingSpend(owner,proposal);
    assert.equal((await api.saveMarketingSpend(owner,proposal)).id,confirmation.id);
    const performance = await api.loadMarketingReport(owner,month);
    assert.equal(performance.totalMinor,500000);
    assert.equal(performance.bills.length,1);
    const share = await api.exportMarketingSpend(owner,performance,'Meta Ads','Italy');
    assert.ok(share.includes('Italy') && share.includes('125.00'));
    assert.ok((await web('/finance/marketing?month='+month)).includes('Preview ad spend'));
    const afterAds = await balance();
    assert.equal(afterAds.spentMinor,2050000);
    assert.equal(afterAds.remainingMinor,450050);
    const cancel = { intent:'void', id:ack.id, reason:'Test correction', month,currency:'PKR',
      version:savedFunds.version, submissionId:savedFunds.submissionId };
    await assert.rejects(api.saveOfficeFunds(owner,cancel), status(409));
    const currentFunds = await api.loadOfficeFunds(owner,month);
    await web('/finance/funds?month='+month, {...cancel, version:currentFunds.version,
      submissionId:currentFunds.submissionId});
    assert.equal((await balance()).remainingMinor,-2050000);
    const corrected = await api.loadOfficeFunds(owner,month);
    assert.equal(corrected.transferCount,0);
    assert.equal(corrected.entries[0].voidReason,cancel.reason);
    assert.ok((await probe('owner',owner)).ok);
    stages.push('Staff split expense and CPL → web, stale funding refusal, web void → Staff');
  }
  const desk=await api.loadArticleDesk(editor);
  assert.equal(desk.total,3);
  assert.equal(desk.partial,false);
  assert.equal(desk.publisher,false);
  assert.equal(desk.groups.find(group=>group.status==='review').items[0].id,'italy');
  assert.equal(desk.groups.find(group=>group.status==='scheduled').count,0);
  assert.equal(desk.groups.find(group=>group.status==='draft').items[0].body,undefined);
  assert.equal((await api.loadArticleDesk(publisher)).publisher,true);
  await assert.rejects(api.loadArticleDesk(counselor),status(403));
  stages.push('Staff publishing dashboard, complete status counts, private content scope and cross-role denial');
  const draft = await api.loadArticle(editor, 'germany');
  assert.equal(draft.reviewAvailable, true);
  assert.equal(draft.publicationAvailable, false);
  const changes = [{ index: 0, text: 'Check deadlines before applying' }];
  const preview = await api.previewVisualArticle(editor, draft.id, draft.version, { changes });
  assert.equal(preview.canSave, true);
  assert.equal(preview.body.blocks[0].runs[0].text, changes[0].text);
  assert.equal((await api.loadArticle(editor, draft.id)).version, draft.version);
  assert.ok(!(await web('/blogs/germany/edit')).includes(changes[0].text));
  const saved = await api.saveVisualArticleBlocks(editor, draft.id, draft.version, changes);
  assert.ok((await web('/blogs/germany/edit')).includes(changes[0].text));
  await assert.rejects(api.previewVisualArticle(editor, draft.id, draft.version, { changes }), status(409));
  await assert.rejects(api.requestArticleReview(editor, draft.id, draft.version), status(409));
  const reviewed = await api.requestArticleReview(editor, draft.id, saved.version);
  assert.equal((await api.loadArticle(publisher, draft.id)).status, 'review');
  const publish = { version: reviewed.version, status: 'published', publishedAt: '' };
  await assert.rejects(api.saveArticlePublication(editor, draft.id, publish), status(403));
  await api.saveArticlePublication(publisher, draft.id, publish);
  assert.equal((await api.loadArticle(publisher, draft.id)).status, 'published');
  assert.equal((await api.loadArticle(editor, draft.id)).visualEditAvailable, false);
  assert.equal((await api.loadArticleRevisions(publisher, draft.id, 1)).total, 3);
  stages.push(
    'native article preview → edit → CRM view → private review → publisher, version protection and history',
  );
  {
    const history=await api.loadArticleRevisions(publisher,draft.id,1);
    const previous=history.revisions.find(row=>row.version===draft.version);
    assert.ok(previous?.savedBy);
    const revision=await api.loadArticleRevision(publisher,draft.id,previous.id);
    assert.equal(revision.review.canRestore,true);
    assert.equal(revision.review.bodyChanged,true);
    assert.equal(revision.source,undefined);
    assert.equal(revision.payload,undefined);
    assert.equal((await api.loadArticleRevision(editor,draft.id,previous.id)).review.canRestore,false);
    assert.ok((await web('/blogs/germany/history?revision='+previous.id)).replaceAll('<!-- -->','').includes('Compare v'+revision.currentVersion+' with v'+previous.version));
    await assert.rejects(api.restoreArticleRevision(editor,draft.id,previous.id,revision.currentVersion),status(403));
    await assert.rejects(api.restoreArticleRevision(publisher,draft.id,previous.id,draft.version),status(409));
    const restored=await api.restoreArticleRevision(publisher,draft.id,previous.id,revision.currentVersion);
    assert.equal(restored.version,revision.currentVersion+1);
    const post=await api.loadArticle(publisher,draft.id);
    assert.equal(post.slug,draft.slug);
    assert.equal(post.status,'published');
    assert.ok(!(await web('/blogs/germany/edit')).includes(changes[0].text));
    stages.push('Staff revision → web comparison → publisher restore preserves publication, URL and role limits');
  }
  {
  // Only the ephemeral child can run a synthetic job. No HTTP worker route.
  const runNext=async()=>{
    const reply=once(child,'message',{signal:deadline});
    child.send('process-next');
    return (await reply)[0];
  };
  const {stageId}=await api.loadCsvReviewSetup(owner);
  const staged=await (await upload(null,directMapping,stageId)).json();
  assert.equal(staged.job.id,stageId);
  const retried=await (await upload(owner,directMapping,stageId)).json();
  assert.equal(retried.job.id,stageId);
  assert.equal((await api.loadCsvJobStatus(owner,stageId)).phase,'staged');
  assert.equal((await api.discoverCsvJobReferences(owner)).references.length,1);
  assert.equal((await api.discoverCsvJobReferences(admin)).references.length,0);
  assert.equal((await runNext()).status,'idle');
  assert.equal((await api.requestCsvJobExecution(owner,stageId)).phase,'queued');
  const job=await runNext();
  assert.equal(job.status,'complete');
  assert.equal(job.created,1);
  assert.equal(job.remainingLocks,0);
  assert.equal((await api.loadCsvJobStatus(owner,stageId)).phase,'complete');
  assert.equal((await api.reconcileCsvJob(owner,stageId)).matched,1);
  assert.equal((await runNext()).status,'idle');
  const {planEspoCsv}=await import('./espo-lead-plan.mjs');
  const sheetId=planEspoCsv(sheet,directMapping).candidates[0].id;
  const contact=(await api.loadLead(counselor,sheetId)).profile;
  assert.equal(contact.phone,'+12025550113');
  assert.equal(contact.leadSheet.address,'Sample road');
  assert.equal(contact.leadSheet.qualification,'Sample degree');
  assert.equal((await api.loadEducationProfile(counselor,sheetId)).sheetPrefill,true);
  const sheetPage=await web('/leads/'+sheetId);
  assert.match(sheetPage,/Original CSV fields/);
  assert.match(sheetPage,/Sample degree/);
  assert.match(sheetPage,/Sample road/);
  const replaySheet=await (await upload(owner,directMapping)).json();
  assert.equal(replaySheet.target.existing,1);
  assert.equal(replaySheet.target.ready,0);
  stages.push('direct sheet web stage → Staff request → disposable worker → assignment, profile, reconciliation and replay');
  }
  assert.equal(currentOwner.data.bulkLeadPageAvailable,true);
  const bulkFilter={page:1,q:'Enquiry',stage:'New',priority:'Normal',owner:'-'};
  const bulkPage=await api.loadBulkLeadPage(owner,bulkFilter);
  assert.deepEqual(Array.from(bulkPage.leads,row=>row.id),['enquiry-C']);
  assert.equal(bulkPage.leads[0].ownerId,'');
  assert.equal('email' in bulkPage.leads[0],false);
  await assert.rejects(api.loadBulkLeadPage(counselor,bulkFilter),status(403));
  await assert.rejects(api.loadBulkLeadPage(manager,bulkFilter),status(403));
  await assert.rejects(api.loadBulkLeadPage(owner,{...bulkFilter,page:0}),status(400));
  const edit={entries:[{id:'enquiry-C',leadVersion:bulkPage.leads[0].leadVersion},{id:'enquiry-B',leadVersion:1}],
    view:bulkFilter,stage:'',priority:'Urgent',owner:'',reason:''};
  const savedBulk=await api.updateBulkLeads(owner,edit);
  assert.deepEqual(Array.from(savedBulk.results,row=>row.status),['saved','skipped']);
  assert.equal((await api.loadLead(owner,'enquiry-B')).priority,'Normal');
  assert.equal((await api.loadBulkLeadPage(owner,bulkFilter)).leads.length,0);
  const skipped=await api.updateBulkLeads(owner,edit);
  assert.deepEqual(Array.from(skipped.results,row=>row.status),['skipped','skipped']);
  const urgentPage=await api.loadLeads(owner,'Enquiry',1,'New','Urgent');
  assert.deepEqual(Array.from(urgentPage.leads,row=>row.id),['enquiry-C']);
  assert.match(await web('/leads?priority=Urgent'),/Enquiry C/);
  stages.push('filtered Staff batch, scope denial, replay protection and web result');

  assert.equal(currentOwner.data.bulkFollowUpPageAvailable,true);
  const selectedView={page:1,q:'ref:enquiry-B',stage:'Contacted',priority:'Normal'};
  const earlier=await api.createFollowUp(owner,'enquiry-B',{
    submissionId:(await api.loadLead(owner,'enquiry-B')).taskSubmissionId,
    dueAt:'2031-06-03T09:30:00.000Z',title:'Prepare briefing',
  });
  const schedulePage=await api.loadBulkLeadPage(owner,selectedView);
  assert.equal(schedulePage.reminderOffsetsAvailable,true);
  assert.equal(schedulePage.leads.length,1);
  const scheduleRow=schedulePage.leads[0];
  assert.equal(scheduleRow.id,'enquiry-B');
  const plan={batchId:schedulePage.followUpBatchId,view:selectedView,entries:[
    {id:scheduleRow.id,leadVersion:scheduleRow.leadVersion},
    {id:'enquiry-A',leadVersion:1},
  ],title:'Review course deadlines together',dueAt:'2031-06-04T14:30:00+05:00',reminderOffsets:'0,60'};
  await assert.rejects(api.createBulkFollowUps(counselor,plan),status(403));
  await assert.rejects(api.createBulkFollowUps(manager,plan),status(403));
  for(const extra of [{reminderOffsets:'60'},{view:{...selectedView,page:0}},{dueAt:'2031-02-30T11:00Z'},{view:{...selectedView,unexpected:true}}])
    await assert.rejects(api.createBulkFollowUps(owner,{...plan,...extra}),status(400));
  for(let run=0;run<2;run++){
    const receipt=await api.createBulkFollowUps(owner,plan);
    assert.deepEqual(Array.from(receipt.results,item=>item.status),['saved','conflict']);
  }
  const conflict=await api.createBulkFollowUps(owner,{...plan,title:'Never replace the first task'});
  assert.equal(conflict.results[0].status,'conflict');
  const history=await api.loadFollowUpHistory(owner,1,'Open','enquiry-B');
  const match=history.tasks.filter(task=>task.title===plan.title);
  assert.equal(match.length,1);
  assert.equal(match[0].dueAt,'2031-06-04T09:30:00.000Z');
  assert.equal(match[0].reminderOffsets,'0,60');
  const detail=await api.loadFollowUp(owner,match[0].id);
  assert.equal(detail.leadName||detail.taskContact?.name,scheduleRow.name);
  for(const page of [history,await api.loadFollowUps(owner,1),(await api.loadWorkspace(owner,identity)).data]){
    const row=page.tasks.find(task=>task.id===match[0].id);
    assert.equal(row?.leadName,scheduleRow.name);
    assert.equal(row?.leadReference,scheduleRow.id);
  }
  const taskList=await web('/tasks');
  assert.match(taskList,/class="crm-task-enquiry"[^>]*><strong>Enquiry B<\/strong>\s*<span>enquiry-B<\/span>/);
  assert.ok(!(await api.loadFollowUpHistory(counselor,1,'Open','enquiry-A')).tasks.some(task=>task.title===plan.title));
  const refreshed=await api.loadLeads(owner,'ref:enquiry-B',1);
  assert.equal(refreshed.leads[0].nextFollowUp,'');
  assert.equal(refreshed.leads[0].openTaskDueAt,earlier.dueAt);
  assert.match(await web('/tasks?leadId=enquiry-B&status=Open'),/Review course deadlines together/);
  stages.push('Staff scheduling to web, permitted page, PKT reminder, replay and earlier open task preserved');

  const privateQueue={stage:'',priority:'',filters:{destination:'Italy'},name:'Italy review'};
  const beforeViews=await api.loadLeadViews(owner,true);
  assert.equal(beforeViews.viewNamesAvailable,true);
  assert.equal(beforeViews.expandedAvailable,true);
  await api.changeLeadView(owner,'save',privateQueue);
  await api.changeLeadView(owner,'save',privateQueue);
  const [savedQueue]= (await api.loadLeadViews(owner,true)).views;
  assert.equal(savedQueue.name,privateQueue.name);
  assert.match(savedQueue.revision,/^[a-f0-9]{36}$/);
  assert.equal((await api.loadLeadViews(counselor,true)).views.length,0);
  assert.equal((await api.loadLeadViews(owner)).views[0].name,undefined);
  const openQueue=(token,revision,destination='Italy')=>api.loadLeads(token,'',1,'','','','',destination,'','','','','','','',revision);
  assert.ok((await openQueue(owner,savedQueue.revision)).leads.some(row=>row.id==='enquiry-B'));
  await assert.rejects(openQueue(counselor,savedQueue.revision),status(409));
  await assert.rejects(openQueue(owner,savedQueue.revision,'Germany'),status(409));
  const renamed={...savedQueue,name:'Italy review queue'};
  await api.changeLeadView(owner,'rename',renamed);
  await api.changeLeadView(owner,'rename',renamed);
  assert.match(await web('/leads'),/Italy review queue/);
  await assert.rejects(openQueue(owner,savedQueue.revision),status(409));
  await assert.rejects(api.changeLeadView(owner,'remove',savedQueue),status(409));
  const [latest]=(await api.loadLeadViews(owner,true)).views;
  await api.changeLeadView(owner,'remove',latest);
  await api.changeLeadView(owner,'remove',latest);
  assert.deepEqual((await api.loadLeadViews(owner,true)).views,[]);
  await assert.rejects(openQueue(owner,latest.revision),status(409));
  stages.push('private named views, exact filters, web read-back, stale changes and same-request recovery');
  {
    const setup=await api.loadManualEnquiryForm(counselor);
    assert.equal(setup.reviewAvailable,true);
    assert.equal(setup.intakeAvailable,true);
    assert.equal((await api.confirmStaffIdentity(counselor,true)).reviewAvailable,true);
    const draft={name:'Practice enquiry',email:'pilot-entry@example.invalid',phone:'+1 (202) 555-0184',country:'Italy',service:'Education',intake:'Autumn 2030',notes:'Sample intake check'};
    const item={...setup,draft};
    const fresh=await api.reviewManualEnquiry(counselor,item);
    assert.equal(fresh.matches.length,0);
    assert.equal(fresh.assignment,'self');
    await assert.rejects(api.reviewManualEnquiry(manager,item),status(403));
    await assert.rejects(api.reviewManualEnquiry(editor,item),status(403));
    await assert.rejects(api.reviewManualEnquiry(counselor,{...item,draft:{...draft,phone:'bad'}}),status(400));
    await assert.rejects(api.submitManualEnquiry(counselor,{...item,draft:{...draft,notes:'Changed before submit'}},fresh,false),status(422));
    const created=await api.submitManualEnquiry(counselor,item,fresh,false);
    assert.equal((await api.submitManualEnquiry(counselor,item,fresh,false)).id,created.id);
    assert.equal((await api.reviewManualEnquiry(counselor,item)).submitted,true);
    assert.equal((await api.loadEducationProfile(counselor,created.id)).value.intake,draft.intake);
    assert.match(await web('/leads/'+created.id),/Autumn 2030/);
    const intakePage=await api.loadLeads(counselor,'',1,'','','','','','','','','','',draft.intake);
    assert.ok(intakePage.leads.some(row=>row.id===created.id));
    const queued={...await api.loadManualEnquiryForm(owner),draft:{...draft,country:'Germany',intake:'Spring 2031',phone:'0012025550184'}};
    const next=await api.reviewManualEnquiry(owner,queued,true);
    assert.equal(next.matches.length,1);
    assert.equal(next.matches[0].match,'both');
    assert.equal('email' in next.matches[0],false);
    assert.equal('phone' in next.matches[0],false);
    await assert.rejects(api.submitManualEnquiry(owner,queued,next,false,true),status(422));
    const separate=await api.submitManualEnquiry(owner,queued,next,true,true);
    assert.notEqual(separate.id,created.id);
    assert.equal((await api.submitManualEnquiry(owner,queued,next,true,true)).id,separate.id);
    const ownerReview=await api.reviewManualEnquiry(owner,{...await api.loadManualEnquiryForm(owner),draft});
    assert.equal(ownerReview.matches.length,2);
    const scoped=await api.reviewManualEnquiry(counselor,{...await api.loadManualEnquiryForm(counselor),draft});
    assert.equal(scoped.matches.length,1);
    assert.equal(scoped.matches[0].id,created.id);
    assert.equal((await local('/admin/manual-enquiry',{method:'POST',headers:{cookie,Origin:'https://example.invalid','Content-Type':'application/json'},body:'{}'})).status,403);
    assert.equal((await local('/admin/manual-enquiry',{method:'POST',headers:{cookie,Origin:base,'Content-Type':'text/plain'},body:'{}'})).status,415);
    assert.equal((await local('/admin/manual-enquiry',{method:'POST',headers:{cookie,Origin:base,'Content-Type':'application/json'},body:'x'.repeat(32769)})).status,413);
    stages.push('scoped manual enquiry review, education intake, offline matches, web read-back and replay');
  }
  // The real Staff date client and queue boundary against the built server.
  {
  const modules = new Map([['./mobile-api',api]]);
  for (const unit of ['booking-time','office-time-input','enquiry-reminders']) {
    const source = await readFile(resolve(native,'src/'+unit+'.ts'),'utf8');
    const target = {};
    runInNewContext(ts.transpileModule(source,{compilerOptions:{
      module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022
    }}).outputText,{exports:target,URLSearchParams,require(name){
      assert.ok(modules.has(name));
      return modules.get(name);
    }});
    modules.set('./'+unit,target);
  }
  const reminders=modules.get('./enquiry-reminders');
  assert.equal(currentOwner.data.enquiryRemindersAvailable,true);
  const withReminder=await api.loadLead(counselor,leadKey);
  assert.equal(withReminder.enquiryReminderAvailable,true);
  const previous=await reminders.readReminder(counselor,leadKey);
  assert.equal(previous.version,withReminder.version);
  await assert.rejects(reminders.readReminders(manager,reminders.firstReminders),status(403));
  await assert.rejects(reminders.readReminders(editor,reminders.firstReminders),status(403));
  await assert.rejects(reminders.readReminders(counselor,{window:'today',page:1,scope:'all'}),status(403));
  await assert.rejects(reminders.readReminder(counselor,'enquiry-B'),status(403));
  const first=reminders.reviewReminder(previous,false,new Date(Date.now()+3*86400000).toISOString(),'Preview reminder');
  const saved=await reminders.saveReminder(counselor,leadKey,first);
  assert.equal(saved.version,previous.version+1);
  assert.equal((await api.loadLead(counselor,leadKey)).profile.nextFollowUp,first.dueAt);
  await assert.rejects(reminders.saveReminder(counselor,leadKey,first),status(409));
  const mine=await reminders.readReminders(counselor,{window:'later',page:1});
  assert.equal(mine.manager,false);
  const summary=await reminders.readReminderSummary(counselor);
  assert.equal(summary.scope,'mine');
  assert.equal(summary.counts.later,mine.counts.later);
  assert.match(await web(''),/aria-label="Enquiry reminders"/);
  await assert.rejects(reminders.readReminderSummary(editor),status(403));
  const resource='/admin/mobile/v1/enquiry-reminder?id='+leadKey;
  const headers={Authorization:'Bearer '+counselor,'Content-Type':'application/json'};
  assert.equal((await local(resource+'&id=enquiry-B',{headers})).status,400);
  assert.equal((await local(resource,{headers,method:'POST',body:'{}'})).status,405);
  assert.equal((await local(resource,{headers,method:'PATCH',body:'x'.repeat(4097)})).status,413);
  assert.equal((await local(resource,{headers:{...headers,Origin:base},method:'PATCH',body:'{}'})).status,403);
  assert.equal(mine.rows.find(row=>row.id===leadKey).dueAt,first.dueAt);
  assert.match(await web('/enquiry-reminders?window=later'),/Edit reminder for Enquiry A/);
  const replacement=new Date(Date.now()+5*86400000).toISOString().slice(0,10)+'T14:00';
  const form={version:String(saved.version),previous:first.dueAt,reason:'Preview reschedule',operation:'set',dueAt:replacement};
  assert.match(await web('/enquiry-reminders/'+leadKey,form),/Reminder saved/);
  const rescheduled=await reminders.readReminder(counselor,leadKey);
  assert.equal(rescheduled.dueAt,new Date(replacement+':00+05:00').toISOString());
  assert.equal(rescheduled.taskAt,previous.taskAt);
  const clear=reminders.reviewReminder(rescheduled,true,'','Preview clear');
  await reminders.saveReminder(owner,leadKey,clear);
  const cleared=await reminders.readReminder(counselor,leadKey);
  assert.equal(cleared.dueAt,'');assert.equal(cleared.taskAt,previous.taskAt);
  const log=(await api.loadLeadActivity(counselor,leadKey)).activities;
  assert.equal(log.find(row=>row.event==='Enquiry reminder cleared').reminder.from,rescheduled.dueAt);
  assert.equal(log.find(row=>row.event==='Enquiry reminder rescheduled').reminder.from,first.dueAt);
  assert.equal((await api.loadLead(counselor,leadKey)).profile.importedFollowUps.length,3);
  stages.push('Staff and CRM reminder queue, access, shared dates, PKT, stale version, clear, activity and preserved tasks');
  const prior=await api.loadLead(owner,'enquiry-B');
  const closed=await api.saveLead(owner,prior.id,{version:prior.version,stage:'Lost',priority:'Normal',reason:'Pilot closure'});
  assert.equal(closed.reopenReminderAvailable,true);
  assert.equal(closed.enquiryReminderAvailable,undefined);
  const reopening={version:closed.version,stage:'New',priority:'High',reason:'Review next intake',
    reopenReminderAt:reminders.reviewReopenReminder(first.dueAt,'Review next intake')};
  await assert.rejects(api.saveLead(counselor,prior.id,reopening),status(403));
  await assert.rejects(api.saveLead(owner,prior.id,{...reopening,reason:''}),status(400));
  const reopened=await api.saveLead(owner,prior.id,reopening);
  assert.ok(reminders.confirmedReopening(prior.id,reopening,reopened));
  assert.equal(reopened.enquiryReminderAvailable,true);
  assert.equal(reopened.reopenReminderAvailable,undefined);
  assert.equal((await reminders.readReminder(owner,prior.id)).dueAt,first.dueAt);
  await assert.rejects(api.saveLead(owner,prior.id,reopening),status(409));
  stages.push('Staff closes and reopens with one verified date and protects access and stale versions');
  assert.equal(currentOwner.data.taskTotalsAvailable,true);
  const taskFilter={owner:'',type:'',priority:'',asOf:''};
  const totals=await api.loadTaskTotals(owner,'owner',taskFilter);
  assert.equal(totals.scope,'all');
  assert.equal(totals.partial,false);
  for(const [window,expected] of [['all',totals.open],['overdue',totals.overdue],['next-day',totals.nextDay]]){
    const page=await api.loadFollowUps(owner,1,window,window==='all'?'':totals.asOf);
    assert.equal(page.hasMore,false);
    assert.equal(page.tasks.length,expected);
  }
  const personal=await api.loadTaskTotals(counselor,'counselor',{...taskFilter,asOf:totals.asOf});
  assert.equal(personal.scope,'mine');
  assert.ok(personal.open<=totals.open);
  await assert.rejects(api.loadTaskTotals(editor,'editor',taskFilter),status(403));
  await assert.rejects(api.loadTaskTotals(manager,'manager',taskFilter),status(403));
  await assert.rejects(api.loadTaskTotals(counselor,'counselor',{...taskFilter,asOf:'invalid'}),status(400));
  assert.equal((await local('/admin/mobile/v1/follow-up-totals?owner=&owner=',{headers})).status,400);
  assert.match(await web(''),/aria-label="Follow-up totals"/);
  assert.match(await web('/tasks?due=overdue&asOf='+encodeURIComponent(totals.asOf)),/Refresh times/);
  stages.push('Scoped open, overdue and next 24 hours match the same web and Staff cutoff');
  }
  await api.signOut(owner);
  await assert.rejects(api.loadFinance(owner, month), status(401));
  stages.push('session revocation');
}
try {
  await run();
  console.log('Shared sample passed');
} catch (error) {
  // HTTP request contents and API responses never enter the check log.
  const frame = String(error.stack || '').match(/check-paired-preview\.mjs:(\d+)/)?.[1];
  console.error(
    'Shared sample failed at line',
    frame ?? 'unknown',
    'after',
    stages.length,
    'stages.',
    error.name,
    Number.isInteger(error.status) ? error.status : '',
  );
  process.exitCode = 1;
} finally {
  for (const name of stages) console.log('✓', name);
  if (child.exitCode === null) child.kill('SIGTERM');
  await stopped;
}
