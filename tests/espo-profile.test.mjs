import test from 'node:test';
import assert from 'node:assert/strict';
import {espoFields} from '../app/admin/enquiry-profile.ts';
test('original Espo fields are retained for scoped lead details',()=>{
 const raw=JSON.stringify({espo:{kind:'espo-lead-v1',raw:{header:['id','custom','blank'],row:['SYNTHETIC','original value','']}}});
 assert.deepEqual(espoFields(raw).map(field=>field.value),['SYNTHETIC','original value']);
 assert.deepEqual(espoFields('{bad'),[]);
 assert.deepEqual(espoFields(JSON.stringify({espo:{kind:'espo-lead-v1',raw:{header:['id'],row:[]}}})),[]);
});
