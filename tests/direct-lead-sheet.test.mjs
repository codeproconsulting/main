import test from 'node:test';
import assert from 'node:assert/strict';
import {parseCsv,reviewCsv} from '../scripts/espo-lead-review.mjs';
import {inspectSheet,sheetSource} from '../scripts/lead-sheet.mjs';
import {planEspoCsv} from '../scripts/espo-lead-plan.mjs';
import {leadPayload,sameSource,importEspoPlan} from '../scripts/espo-lead-import.mjs';

const header='Name,Phone,Email,Source,Country,Address,Last Qualification';
const config={preset:'lead-sheet-v1',sourceSystem:sheetSource,stage:'New',service:'Education',owner:''};
const demo='Synthetic,p:+1 202-555-0123,Demo@example.invalid,Synthetic source,Destination,"Sample, block A",Sample award';
const other='Synthetic,p:012345678,other@example.invalid,Test,Other,,';
const csv=[header,demo,other].join('\r\n');

test('seven columns preserve raw fields and clean only the contact prefix',()=>{
 const {summary,candidates,sheet}=planEspoCsv('\uFEFF'+csv,config);
 assert.equal(summary.ready,2);
 assert.equal(summary.blocked,0);
 assert.equal(sheet.cleanedPhones,2);
 assert.equal(sheet.localPhones,1);
 assert.deepEqual(sheet.localRows,[3]);
 assert.equal(sheet.emptyAddresses,1);
 assert.equal(sheet.emptyQualifications,1);
 const rows=parseCsv(csv);
 const [lead,second]=candidates.map(leadPayload);
 assert.deepEqual(JSON.parse(lead.details).espo.raw,{header:rows[0],row:rows[1]});
 assert.equal(lead.emailKey,'demo@example.invalid');
 assert.equal(lead.phone,'+1 202-555-0123');
 assert.equal(lead.phoneKey,'12025550123');
 assert.equal(second.phone,'012345678');
 assert.equal(second.phoneKey,'012345678');
 assert.equal(lead.owner,'');
 assert.equal(lead.source,'Synthetic source');
 assert.equal(lead.country,'Destination');
 assert.equal(lead.service,'Education');
 assert.equal(lead.stage,'New');
 assert.equal(lead.priority,'Normal');
 assert.equal(lead.nextFollowUp,'');
 assert.deepEqual(reviewCsv(csv).sheet,sheet);
 assert.deepEqual(reviewCsv(csv,{mapping:config}).sheet,sheet);
 assert.doesNotMatch(JSON.stringify(sheet),/Demo@|Synthetic|012345678|Sample award/);
 assert.equal(inspectSheet(parseCsv(csv.replace('Last Qualification','Extra'))),undefined);
});

test('order, spacing, case, delimiter and rows do not create new identities',()=>{
 const [one,two]=planEspoCsv(csv,config).candidates;
 const reverse=parseCsv(csv).map(r=>r.reverse().join(';'));
 const changed=[reverse[0].replace('Last Qualification',' last_QUALIFICATION '),reverse[2],reverse[1]].join('\n');
 const [second,first]=planEspoCsv(changed,config,{delimiter:';'}).candidates;
 assert.equal(first.id,one.id);
 assert.ok(sameSource(leadPayload(first),one));
 assert.equal(second.id,two.id);
 const altered=planEspoCsv(csv.replace('p:+1 202-555-0123','0012025550123').replace('Demo@','demo@'),config);
 assert.equal(altered.candidates[0].id,one.id);
 assert.equal(sameSource(leadPayload(one),altered.candidates[0]),false);
});

test('duplicate phone or case-insensitive email blocks both records but never merges names',()=>{
 for(const repeated of [other.replace('012345678','0012025550123'),other.replace('other@','DEMO@')]){
  const plan=planEspoCsv([header,demo,repeated].join('\n'),config);
  assert.equal(plan.sheet.duplicateContacts,2);
  assert.equal(plan.summary.blocked,2);
  assert.deepEqual(plan.sheet.issues,[{row:2,reasons:['duplicate']},{row:3,reasons:['duplicate']}]);
  assert.ok(plan.candidates.every(c=>!c.lead));
 }
 const plan=planEspoCsv(csv.replace('Demo@example.invalid','invalid').replace('p:012345678','p:short'),config);
 assert.equal(plan.summary.blocked,2);
 assert.deepEqual(plan.sheet.issues,[{row:2,reasons:['email']},{row:3,reasons:['phone']}]);
 const invalid=planEspoCsv([header,',p:+12025550144,fake@example.invalid,,,,'].join('\n'),config);
 assert.deepEqual(invalid.sheet.issues[0].reasons,['name','source','country']);
 assert.equal(planEspoCsv(csv.replace('Sample award','x'.repeat(201)),config).summary.oversized,1);
 assert.equal(planEspoCsv(csv.replace('Sample award','test\u0002'),config).summary.blocked,1);
 const many=planEspoCsv([header,...Array(28).fill(other)].join('\n'),config);
 assert.equal(many.sheet.invalidRows,28);
 assert.equal(many.sheet.issues.length,20);
 assert.equal(many.sheet.localRows.length,20);
});

test('sheet defaults and namespace cannot be supplied as a generic Espo mapping',()=>{
 for(const bad of [{owner:undefined},{owner:'../staff'},{service:'unknown'},{stage:'unknown'},{stage:'converted'},
  {sourceSystem:'espo'},{columns:{}},{preset:'unknown'},{checksum:'bad'}])assert.throws(()=>planEspoCsv(csv,{...config,...bad}));
 assert.throws(()=>planEspoCsv(csv.replace('Name','Full name'),config));
 assert.throws(()=>planEspoCsv(csv,{sourceSystem:sheetSource,columns:{id:1,name:2,status:3},allowUnassigned:true}));
 assert.throws(()=>planEspoCsv(csv.replace('Last Qualification','Phone'),config));
});

test('direct intake checks active counsellors, legacy phone prefixes, cross-source conflicts and exact replay',async()=>{
 const plan=planEspoCsv(csv,{...config,owner:'staff',stage:'Contacted',service:'Study Abroad'});
 const [one,two]=plan.candidates;
 const owner={$id:'staff',active:true,role:'counselor'};
 let person=owner,docs=[];
 const target={getStaff:async()=>person,scanLeadPage:async()=>docs};
 for(person of [{...owner,active:false},{...owner,role:'owner'},{...owner,$id:'other'},{...owner,revocationPending:true},null]){
  assert.equal((await importEspoPlan(plan,target)).conflicts,2);
 }
 person=owner;
 assert.equal((await importEspoPlan(plan,target)).ready,2);
 docs=[{$id:'historical',phone:'p:0012025550123',phoneKey:''}];
 const issues=[];
 const review=await importEspoPlan(plan,target,{onAssessment:(row,result)=>{if(result!=='ready')issues.push({row,result});}});
 assert.equal(review.conflicts,1);
 assert.deepEqual(issues,[{row:2,result:'contact-conflict'}]);
 docs=[{$id:'another',email:'OTHER@example.invalid'}];
 assert.equal((await importEspoPlan(plan,target)).conflicts,1);
 docs=[one,two].map(candidate=>({$id:candidate.id,...leadPayload(candidate),stage:'Counselled'})).sort((a,b)=>a.$id<b.$id?-1:1);
 assert.equal((await importEspoPlan(plan,target)).existing,2);
 assert.equal((await importEspoPlan(planEspoCsv(csv,config),target)).conflicts,2);
 assert.equal(docs[0].stage,'Counselled');
});
