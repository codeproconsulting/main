import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import Module from 'node:module';import ts from 'typescript';
let outcome='absent',failure=null,recorded=0,currencyMode='GBP';
const finance={showFunding:()=>false,marketingEnabled:()=>false,officeCurrency:()=>currencyMode,canUseFinance:()=>true,expenseMonth:async(_staff,month)=>({month,currency:currencyMode}),expenseCategories:['Rent'],expensePaymentMethods:[],recordExpense:async()=>{recorded++;if(failure)throw failure;},inspectExpenseSubmission:async()=>{if(failure)throw failure;return {status:outcome};}};
const mod=new Module('finance-recovery');mod.filename='/synthetic/finance-recovery.js';mod.paths=Module._nodeModulePaths(process.cwd());const original=mod.require.bind(mod);mod.require=id=>id==='./office-date'?{officeToday:()=> '2027-01-01'}:id==='react-router'?{data:(value,init)=>({value,init})}:id==='./auth.server'?{sameOrigin:()=>{},requireStaff:async()=>({$id:'owner',role:'owner',active:true})}:id==='./finance.server'?finance:id==='./crm.server'?{field:(form,key)=>String(form.get(key)||''),allow:()=>{}}:id==='~/lib/expense-search'?{}:id==='./ui'?{}:original(id);mod._compile(ts.transpile(fs.readFileSync(new URL('../app/admin/finance.tsx',import.meta.url),'utf8'),{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}),mod.filename);
function request(intent='',currency=''){const f=new FormData();if(currency)f.set('currency',currency);f.set('submissionId','synthetic-id');if(intent)f.set('intent',intent);return new Request('https://example.test/admin/finance',{method:'POST',body:f});}
test('uncertain write remains locked and marked private',async()=>{failure=new Response('uncertain',{status:503});try{const r=await mod.exports.action({request:request()});assert.equal(r.init.status,503);assert.equal(r.value.uncertain,true);assert.equal(r.value.submissionId,'synthetic-id');assert.equal(r.init.headers['Cache-Control'],'private, no-store');}finally{failure=null;}});
test('status check preserves ambiguous and conflicting outcomes, confirms only a match or void',async()=>{for(const status of ['absent','conflict']){outcome=status;const r=await mod.exports.action({request:request('inspect')});assert.equal(r.value.uncertain,true);assert.equal(r.value.success,false);}for(const status of ['matched','voided']){outcome=status;const r=await mod.exports.action({request:request('inspect')});assert.equal(r.value.success,true);assert.equal(r.value.uncertain,false);}assert.equal(recorded,1);});
test('id conflict freezes original form instead of allowing a changed retry',async()=>{failure=new Response('different',{status:409});try{const r=await mod.exports.action({request:request()});assert.equal(r.value.uncertain,true);assert.equal(r.value.submissionId,'synthetic-id');}finally{failure=null;}});

test('a stale finance form cannot record or change a budget in PKR mode',async()=>{currencyMode='PKR';const before=recorded;try{for(const intent of ['', 'budget', 'void']){const r=await mod.exports.action({request:request(intent)});assert.equal(r.init.status,409);assert.match(r.value.error,/currency changed/);assert.equal(r.value.uncertain,true);}assert.equal(recorded,before);}finally{currencyMode='GBP';}});

test('a stale PKR web form is rejected after a return to GBP mode',async()=>{currencyMode='GBP';const before=recorded;const r=await mod.exports.action({request:request('','PKR')});assert.equal(r.init.status,409);assert.equal(recorded,before);});

test('default Finance month comes from the office calendar and an explicit period wins',async()=>{
 for(const [query,month] of [['','2027-01'],['?month=2026-12','2026-12']]){
  const r=await mod.exports.loader({request:new Request('https://example.invalid/admin/finance'+query)});
  assert.equal(r.value.marketingAvailable,false);
  assert.equal(r.value.month,month);
 }
});
