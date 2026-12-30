import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {fileURLToPath} from 'node:url';
test('office expenses enforce owner access, exact pence and idempotent writes',async()=>{
 const root=fileURLToPath(new URL('../',import.meta.url));
 const vite=await createServer({configFile:false,root,resolve:{alias:{'~':root+'app'}},server:{middlewareMode:true,hmr:false,ws:false},logLevel:'error'});
 const oldFetch=globalThis.fetch, oldEnv={...process.env};
 const budgets=new Map();
 const rows=new Map(),owner={$id:'owner',role:'owner',active:true};
 let role='owner',lost=false,calls=0,failAudit=false,revokeDuringRead=false;
 const audits=[];
 try{
 delete process.env.CRM_OFFICE_CURRENCY;
 const {officeCurrency}=await vite.ssrLoadModule('/app/admin/finance.server.ts');
 assert.equal(officeCurrency(),'PKR');
 Object.assign(process.env,{CRM_OFFICE_CURRENCY:'GBP',NODE_ENV:'test',APPWRITE_ENDPOINT:'http://127.0.0.1/v1',APPWRITE_DATABASE_ID:'synthetic',APPWRITE_PROJECT_ID:'synthetic',APPWRITE_API_KEY:'synthetic'});
 globalThis.fetch=async(input,options)=>{
  calls++;
  const url=new URL(input);
  if(url.pathname.endsWith('/staff/documents/owner'))return Response.json({...owner,role});
  const store=url.pathname.includes("/expense_budgets/")?budgets:rows;
  const id=url.pathname.split('/').at(-1);
  if(options.method==='POST' && url.pathname.endsWith('/activities/documents')){
   if(failAudit)return Response.json({}, {status:503});
   const body=JSON.parse(options.body);
   audits.push(body.data);
   return Response.json({$id:'synthetic-audit',...body.data});
  }
  if(options.method==='POST'){
   const {documentId,data,permissions}=JSON.parse(options.body);
   assert.deepEqual(permissions,[]);
   if(store.has(documentId))return Response.json({}, {status:409});
   store.set(documentId,{$id:documentId,...data});
   if(lost){lost=false;throw Error('Synthetic lost acknowledgement');}
   return Response.json(store.get(documentId));
  }
  if(options.method==='PATCH'){
   const {data}=JSON.parse(options.body);
   if(!store.has(id))return Response.json({}, {status:404});
   store.set(id,{...store.get(id),...data});
   if(lost){lost=false;throw Error('Synthetic lost acknowledgement');}
   return Response.json(store.get(id));
  }
  if(url.search){
   if(revokeDuringRead){revokeDuringRead=false;role='admin';}
   const queries=url.searchParams.getAll('queries[]').map(JSON.parse);
   assert.ok(queries.find(q=>q.method==='select').values.every(v=>!['recordedBy'].includes(v)));
   const start=queries.find(q=>q.method==='greaterThanEqual').values[0];
   const end=queries.find(q=>q.method==='lessThan').values[0];
   const documents=[...store.values()].filter(r=>r.spentOn>=start&&r.spentOn<end);
   return Response.json({documents,total:documents.length});
  }
  return store.has(id)?Response.json(store.get(id)):Response.json({}, {status:404});
 };
 const {recordExpense,inspectExpenseSubmission,expenseMonth,voidExpense,exportExpenses,saveOfficeBudget,expenseYear,exportExpenseYear}=await vite.ssrLoadModule('/app/admin/finance.server.ts');
 const form=(extra={})=>{
  const f=new FormData();
  for(const [k,v]of Object.entries({submissionId:'12345678-1234-1234-1234-123456789012',description:'Synthetic rent',category:'Rent',spentOn:'2030-12-31',amount:'12.30',...extra}))f.set(k,v);
  return f;
 };
 for(const role of ['admin','manager','counselor','editor']){
  await assert.rejects(recordExpense({...owner,role},form()),e=>e.status===403);
  await assert.rejects(expenseMonth({...owner,role},'2030-12'),e=>e.status===403);
 }
 assert.equal(calls,0);
 for(const extra of [{amount:'1.001'},{amount:'-1'},{amount:'0'},{amount:'1e2'},{spentOn:'2030-02-30'},{spentOn:'2030-13-01'},{description:''},{category:'Unknown'}]){
  await assert.rejects(recordExpense(owner,form(extra)),e=>e.status===400);
 }
 role='admin';
 await assert.rejects(recordExpense(owner,form()),e=>e.status===403);
 role='owner';lost=true;
 await assert.rejects(recordExpense(owner,form()));
 for(const row of rows.values()){delete row.payee;delete row.paymentMethod;delete row.reference;}
 const id=await recordExpense(owner,form());
 assert.equal(rows.size,1);
 assert.equal(rows.get(id).amountMinor,'1230');
 assert.deepEqual(await inspectExpenseSubmission(owner,form(),async()=>owner),{status:'matched'});
 assert.deepEqual(await inspectExpenseSubmission(owner,form({amount:'12.31'}),async()=>owner),{status:'conflict'});
 assert.deepEqual(await inspectExpenseSubmission(owner,form({submissionId:'12345678-1234-1234-1234-123456789013'}),async()=>owner),{status:'absent'});
 await assert.rejects(inspectExpenseSubmission(owner,form(),async()=>({...owner,role:'admin'})),e=>e.status===403);
 rows.get(id).voidedAt='2031-01-01';assert.deepEqual(await inspectExpenseSubmission(owner,form(),async()=>owner),{status:'voided'});delete rows.get(id).voidedAt;

 await assert.rejects(recordExpense(owner,form({amount:'12.31'})),e=>e.status===409);
 revokeDuringRead=true;await assert.rejects(expenseMonth(owner,'2030-12'),e=>e.status===403);role='owner';const report=await expenseMonth(owner,'2030-12');
 assert.equal(report.totalMinor,1230);
 assert.equal(report.expenses.length,1);
 assert.equal(report.totals.find(r=>r.category==='Rent').amountMinor,1230);
 assert.ok(!Object.hasOwn(report.expenses[0],'recordedBy'));
 assert.equal((await expenseMonth(owner,'2031-01')).totalMinor,0);
 for(const role of ['admin','manager','counselor'])await assert.rejects(voidExpense({...owner,role},id,'Correction'),e=>e.status===403);
 await assert.rejects(voidExpense(owner,id,''),e=>e.status===400);
 lost=true;
 await assert.rejects(voidExpense(owner,id,'Incorrect entry'),e=>e.status===503);
 assert.equal(rows.get(id).voidReason,'Incorrect entry');
 await voidExpense(owner,id,'Incorrect entry');
 await assert.rejects(voidExpense(owner,id,'Different reason'),e=>e.status===409);
 const corrected=await expenseMonth(owner,'2030-12');
 assert.equal(corrected.totalMinor,0);
 assert.equal(corrected.expenses.length,1);
 assert.equal(corrected.expenses[0].voidReason,'Incorrect entry');
 assert.equal(rows.get(id).amountMinor,'1230');
 assert.ok(!Object.hasOwn(corrected.expenses[0],'voidedBy'));

 rows.get(id).description='=SYNTHETIC("quoted")';
 rows.get(id).voidReason='@fixture';
 await assert.rejects(exportExpenses(owner,'2030-12',async()=>({...owner,role:'admin'})),e=>e.status===403);
 failAudit=true;
 await assert.rejects(exportExpenses(owner,'2030-12',async()=>owner));
 failAudit=false;
 const download=await exportExpenses(owner,'2030-12',async()=>owner);
 assert.equal(download.headers.get('Cache-Control'),'private, no-store');
 assert.match(download.headers.get('Content-Disposition'),/2030-12.csv/);
 const csv=await download.text();
 assert.match(csv,/"12.30","Voided"/);
 assert.match(csv,/"'=SYNTHETIC\(""/);
 assert.match(csv,/"'@fixture"/);
 assert.doesNotMatch(csv,/recordedBy|voidedBy/);
 assert.equal(audits.length,1);
 assert.deepEqual(JSON.parse(audits[0].details),{month:'2030-12',count:1});

 await assert.rejects(saveOfficeBudget({...owner,role:'admin'},'2030-12','100','0'),e=>e.status===403);
 await saveOfficeBudget(owner,'2030-12','100.10','0');
 assert.equal(budgets.get('2030-12').amountMinor,'10010');
 const planned=await expenseMonth(owner,'2030-12');
 assert.equal(planned.budget.remainingMinor,10010);
 await saveOfficeBudget(owner,'2030-12','100.10','0');
 assert.equal(budgets.get('2030-12').version,1);
 await assert.rejects(saveOfficeBudget(owner,'2030-12','101','0'),e=>e.status===409);
 failAudit=true;
 await assert.rejects(saveOfficeBudget(owner,'2030-12','10','1'));
 assert.equal(budgets.get('2030-12').version,1);
 failAudit=false;
 await saveOfficeBudget(owner,'2030-12','10','1');
 rows.get(id).voidedAt='';
 assert.equal((await expenseMonth(owner,'2030-12')).budget.remainingMinor,-230);
 assert.equal((await expenseMonth(owner,'2031-01')).budget,null);

 const paymentForm=form({submissionId:'12345678-1234-1234-1234-123456789013',spentOn:'2032-01-01',
  payee:'Synthetic supplier',paymentMethod:'Bank transfer',reference:'=SYNTHETIC-REF'});
 await assert.rejects(recordExpense(owner,form({paymentMethod:'Unknown'})),e=>e.status===400);
 const paidId=await recordExpense(owner,paymentForm);
 assert.equal(rows.get(paidId).payee,'Synthetic supplier');
 assert.equal(rows.get(paidId).paymentMethod,'Bank transfer');
 assert.equal(await recordExpense(owner,paymentForm),paidId);
 paymentForm.set('reference','Different reference');
 await assert.rejects(recordExpense(owner,paymentForm),e=>e.status===409);
 const paymentReport=await expenseMonth(owner,'2032-01');
 assert.equal(paymentReport.expenses[0].reference,'=SYNTHETIC-REF');
 const paymentCSV=await (await exportExpenses(owner,'2032-01',async()=>owner)).text();
 assert.match(paymentCSV,/"Payee","Payment method","Reference"/);
 assert.match(paymentCSV,/"'=SYNTHETIC-REF"/);
 const second=form({submissionId:'12345678-1234-1234-1234-123456789014',spentOn:'2032-01-02',description:'Synthetic travel',category:'Travel',amount:'5.00',payee:'Other supplier',paymentMethod:'Cash'});await recordExpense(owner,second);
 const selected={search:'synthetic supplier',category:'Rent',paymentMethod:'Bank transfer',status:'active'};const filteredCSV=await(await exportExpenses(owner,'2032-01',async()=>owner,selected)).text();assert.match(filteredCSV,/Synthetic supplier/);assert.doesNotMatch(filteredCSV,/Synthetic travel/);assert.match(filteredCSV,/"'=SYNTHETIC-REF"/);assert.equal(audits.at(-1).details.includes('synthetic supplier'),false);assert.equal(JSON.parse(audits.at(-1).details).filtered,true);
 await assert.rejects(exportExpenses(owner,'2032-01',async()=>owner,{...selected,status:'invalid'}),e=>e.status===400);await assert.rejects(exportExpenses({...owner,role:'admin'},'2032-01',async()=>owner,selected),e=>e.status===403);


 await assert.rejects(expenseYear({...owner,role:'admin'},'2030'),e=>e.status===403);
 await assert.rejects(expenseYear(owner,'invalid'),e=>e.status===400);
 const annual=await expenseYear(owner,'2030');
 assert.equal(annual.months.length,12);
 assert.equal(annual.totalMinor,1230);
 assert.equal(annual.budgetMinor,1000);
 assert.equal(annual.monthsBudgeted,1);
 assert.equal(annual.months[11].remainingMinor,-230);
 assert.equal(annual.months[0].budgetMinor,null);
 assert.equal(annual.categoryTotals.find(row=>row.category==='Rent').amountMinor,1230);
 assert.doesNotMatch(JSON.stringify(annual),/SYNTHETIC-REF|Synthetic supplier|recordedBy|voidReason/);
 rows.get(id).voidedAt='2030-12-31T12:00:00Z';
 const afterVoid=await expenseYear(owner,'2030');
 assert.equal(afterVoid.totalMinor,0);
 assert.equal(afterVoid.months[11].voidedCount,1);
 assert.equal(afterVoid.months[11].remainingMinor,1000);
 await assert.rejects(exportExpenseYear(owner,'2030',async()=>({...owner,role:'admin'})),e=>e.status===403);
 failAudit=true;
 await assert.rejects(exportExpenseYear(owner,'2030',async()=>owner));
 failAudit=false;
 const annualCSV=await exportExpenseYear(owner,'2030',async()=>owner);
 assert.equal(annualCSV.headers.get('Cache-Control'),'private, no-store');
 const annualText=await annualCSV.text();
 assert.equal(annualText.trim().split('\r\n').length,13);
 assert.match(annualText,/"2030-12","GBP","0.00","10.00","10.00","0","1"/);


 // An explicit legacy installation can switch to the new PKR default. Existing GBP entries and unlabeled budgets must never be interpreted as PKR.
 process.env.CRM_OFFICE_CURRENCY='PKR';
 await assert.rejects(expenseMonth(owner,'2030-12'),e=>e.status===409);
 await assert.rejects(recordExpense(owner,form({submissionId:'12345678-1234-1234-1234-123456789015',spentOn:'2035-01-01'})),e=>e.status===409);
 const pkrForm=form({currency:'PKR',submissionId:'12345678-1234-1234-1234-123456789015',spentOn:'2035-01-01',amount:'12500.50'});
 const pkrId=await recordExpense(owner,pkrForm);assert.equal(rows.get(pkrId).currency,'PKR');assert.equal(rows.get(pkrId).amountMinor,'1250050');
 await recordExpense(owner,form({currency:'PKR',submissionId:'12345678-1234-1234-1234-123456789016',spentOn:'2035-01-02',amount:'499.50'}));
 await saveOfficeBudget(owner,'2035-01','15000','0','PKR');assert.equal(budgets.get('2035-01').currency,'PKR');
 const pkr=await expenseMonth(owner,'2035-01');assert.equal(pkr.currency,'PKR');assert.equal(pkr.totalMinor,1300000);assert.equal(pkr.budget.remainingMinor,200000);
 assert.match(await(await exportExpenses(owner,'2035-01',async()=>owner)).text(),/"PKR","12500.50"/);
 const pkrYear=await expenseYear(owner,'2035');assert.equal(pkrYear.currency,'PKR');assert.equal(pkrYear.totalMinor,1300000);
 const legacyBudget={month:'2036-01',amountMinor:'1000',version:1,updatedBy:'owner'};budgets.set('2036-01',legacyBudget);
 await assert.rejects(expenseMonth(owner,'2036-01'),e=>e.status===409);
 await assert.rejects(saveOfficeBudget(owner,'2036-01','20','1','PKR'),e=>e.status===409);assert.deepEqual(budgets.get('2036-01'),legacyBudget);
 await assert.rejects(recordExpense(owner,form({currency:'PKR',submissionId:'12345678-1234-1234-1234-123456789017',spentOn:'2030-12-01'})),e=>e.status===409);
 await assert.rejects(voidExpense(owner,id,'Wrong currency','PKR'),e=>e.status===409);
 process.env.CRM_OFFICE_CURRENCY='GBP';await assert.rejects(expenseMonth(owner,'2035-01'),e=>e.status===409);
 await assert.rejects(recordExpense(owner,form({currency:'PKR',submissionId:'12345678-1234-1234-1234-123456789018',spentOn:'2037-01-01'})),e=>e.status===409);
 await assert.rejects(saveOfficeBudget(owner,'2037-01','20','0','PKR'),e=>e.status===409);
 await assert.rejects(voidExpense(owner,pkrId,'Wrong currency','PKR'),e=>e.status===409);
 process.env.CRM_OFFICE_CURRENCY='invalid';await assert.rejects(expenseMonth(owner,'2038-01'),e=>e.status===503);

 {
 // Real ledger integration with an isolated past period and two kinds of CPL.
 const {saveMarketing,readMarketing,exportMarketing}=await vite.ssrLoadModule('/app/admin/marketing.server.ts');
 const {marketingDraft,submissionFor,marketingPerformance,pricePerLead,monthStep,endOfMonth}=await vite.ssrLoadModule('/app/admin/marketing.ts');
 const refresh=async()=>owner,month='2024-02';
 const spend=()=>readMarketing(owner,month,refresh);
 const save=input=>saveMarketing(owner,input,refresh);
 const status=code=>error=>error.status===code;
 process.env.CRM_MARKETING_SPEND_ENABLED='true';process.env.CRM_OFFICE_CURRENCY='GBP';
 await assert.rejects(spend(),status(404));
 process.env.CRM_OFFICE_CURRENCY='PKR';delete process.env.CRM_MARKETING_SPEND_ENABLED;
 await assert.rejects(spend(),status(404));
 process.env.CRM_MARKETING_SPEND_ENABLED='true';
 for(const substitute of [{...owner,role:'admin'},{...owner,role:'counselor'},{...owner,active:false},{...owner,revocationPending:true}]){
   await assert.rejects(readMarketing(substitute,month,refresh),status(403));
   await assert.rejects(saveMarketing(substitute,null,refresh),status(403));
   await assert.rejects(exportMarketing(substitute,new URLSearchParams(),refresh),status(403));
   await assert.rejects(readMarketing(owner,month,async()=>substitute),status(403));
 }
 assert.equal(pricePerLead(1,2),1);assert.equal(pricePerLead(1,0),null);
 assert.equal(monthStep('2025-01',-1),'2024-12');assert.equal(endOfMonth(month),'2024-02-29');
 await saveOfficeBudget(owner,month,'20000','0','PKR');
 const start=await spend();
 const proposal=submissionFor(start,{...marketingDraft(month,'2024-02-29'),description:'=Sample campaign',reference:'Ref A',paymentMethod:'Card',
    rows:[{platform:'Facebook ads',destination:'united kingdom',amount:'10000',leads:'50',reported:'199.99'},
          {platform:'Meta',destination:'europe',amount:'2800.50',leads:'0',reported:''}]});
 const attempt=(extra,code=400)=>assert.rejects(save({...proposal,...extra}),status(code));
 for(const extra of [{spentOn:'2024-02-30'},{spentOn:'2024-03-01'},{version:5},{id:'../x'},{paymentMethod:'unknown'},{month:'2024-00'},{description:1},{rows:[null]},{rows:Array(16).fill(proposal.rows[0])},{rows:[]},{badField:true}]){
   await attempt(extra);
 }
 for(const invalid of [{leads:'1.1'},{leads:'-2'},{leads:'0',reported:'7'},{reported:'1e2'},{leads:'99999999'},{leads:33},{amount:'0'},{amount:'1.233'},{destination:'  '},{unexpected:true}])
   await attempt({rows:[{...proposal.rows[0],...invalid}]});
 await attempt({currency:'GBP'},409);
 await assert.rejects(saveMarketing(owner,proposal,async()=>({...owner,$id:'other'})),status(403));
 failAudit=true;await assert.rejects(save(proposal));failAudit=false;
 assert.equal((await spend()).bills.length,0);
 lost=true;
 await assert.rejects(save(proposal),status(503));
 const receipt=await save(proposal);
 assert.deepEqual(await save(proposal),receipt);
 assert.equal(receipt.version,1);
 const latest=await spend();
 const bill=latest.bills[0];
 assert.equal(latest.bills.length,1);
 assert.equal(latest.totalMinor,1280050);
 assert.equal(bill.rows[0].destination,'UK');
 assert.equal(bill.rows[1].destination,'Europe');
 assert.deepEqual(marketingPerformance(latest,'Meta Ads','','platform').totals,{total:1280050,leads:50,unknown:0,unassigned:0,cpl:25601});
 assert.equal(marketingPerformance(latest,'','Europe','destination').totals.cpl,null);
 assert.equal((await expenseMonth(owner,month)).budget.remainingMinor,719950);
 assert.equal((await expenseYear(owner,'2024')).months[1].marketingMinor,1280050);
 assert.ok(!('marketing' in (await expenseMonth(owner,month)).expenses[0]));
 assert.ok(!JSON.stringify(latest).includes('operation'));
 await attempt({submissionId:latest.submissionId},409);
 await attempt({submissionId:latest.submissionId,snapshot:latest.snapshot});
 const csvQuery=r=>new URLSearchParams({currency:'PKR',month,snapshot:r.snapshot});
 const csv=await exportMarketing(owner,csvQuery(latest),refresh);
 assert.match(await csv.text(),/"'=Sample campaign","Meta Ads","UK","PKR","10000.00","50","200.00","199.99"/);
 assert.ok(audits.filter(a=>a.entityId===bill.id).every(a=>!a.details.includes('Sample campaign')));
 const change=submissionFor(latest,marketingDraft(month,'',bill));
 change.rows[1].leads='';change.rows[1].reported='333.3';
 await attempt({...change,description:'Rewritten'},409);
 await attempt({...change,rows:[change.rows[0]]});
 await attempt({...change,version:0},409);
 const samePeriod=await spend();
 const two=await Promise.allSettled([save(change),save({...change,submissionId:samePeriod.submissionId})]);
 assert.equal(two[0].status,'fulfilled');assert.equal(two[1].reason.status,409);
 assert.deepEqual(await save(change),two[0].value);
 const revised=await spend();
 assert.equal(revised.bills[0].version,2);
 assert.equal(marketingPerformance(revised,'','','destination').totals.cpl,null);
 assert.equal(marketingPerformance(revised,'Meta Ads','UK','pair').totals.cpl,20000);
 assert.equal((await expenseMonth(owner,month)).totalMinor,1280050);
 await assert.rejects(exportMarketing(owner,csvQuery(latest),refresh),status(409));
 await assert.rejects(exportMarketing(owner,csvQuery(revised),async()=>({...owner,role:'manager'})),status(403));
 const original=rows.get(bill.id).marketing;
 for(const bad of ['{','null',JSON.stringify({...JSON.parse(original),v:7}),JSON.stringify({...JSON.parse(original),rows:[]})]){
   rows.get(bill.id).marketing=bad;
   await assert.rejects(spend(),status(409));
 }
 rows.get(bill.id).marketing=original;
 await voidExpense(owner,bill.id,'Test void','PKR');
 assert.equal((await spend()).voided,1);
 assert.equal((await spend()).totalMinor,0);
 assert.equal((await expenseMonth(owner,month)).budget.remainingMinor,2000000);
 await assert.rejects(save(change),status(409));
 await assert.rejects(save(proposal),status(409));
 }
 }finally{
 globalThis.fetch=oldFetch;
 for(const k of Object.keys(process.env))if(!(k in oldEnv))delete process.env[k];
 Object.assign(process.env,oldEnv);await vite.close();
 }
});
