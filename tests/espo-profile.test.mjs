import test from 'node:test';
import assert from 'node:assert/strict';
import {espoFields,importedFollowUps} from '../app/admin/enquiry-profile.ts';
test('original Espo fields are retained for scoped lead details',()=>{
 const raw=JSON.stringify({espo:{kind:'espo-lead-v1',raw:{header:['id','custom','blank'],row:['SYNTHETIC','original value','']}}});
 assert.deepEqual(espoFields(raw).map(field=>field.value),['SYNTHETIC','original value']);
 assert.deepEqual(espoFields('{bad'),[]);
 assert.deepEqual(espoFields(JSON.stringify({espo:{kind:'espo-lead-v1',raw:{header:['id'],row:[]}}})),[]);
});
test('numbered follow-ups retain original text and level without converting source notes to tasks',()=>{
 const row=['Third\nline','First','not a note',' ','Another first','Unrelated'];
 const fields=espoFields(JSON.stringify({espo:{kind:'espo-lead-v1',raw:{
  header:['cFollowup3','cFollowUp1','nextFollowUp','cFollowUp2','Follow-up 1','cFollowUpDate4'],row
 }}}));
 assert.deepEqual(importedFollowUps([...fields,{key:'message',label:'Follow Up 1',value:'not imported'}]),[
  {key:'espo-1',level:1,text:'First'},{key:'espo-4',level:1,text:'Another first'},
  {key:'espo-0',level:3,text:'Third\nline'},
 ]);
 assert.deepEqual(importedFollowUps(espoFields('invalid')),[]);
});
