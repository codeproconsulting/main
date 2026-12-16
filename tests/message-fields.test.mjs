import test from 'node:test';
import assert from 'node:assert/strict';
import {messagePreview, fieldToken, enquiryFields} from '../app/admin/message-fields.ts';

test('manual message fields resolve once, with exact names and no expressions',()=>{
 assert.deepEqual(enquiryFields.map(({key})=>fieldToken(key)),['{{name}}','{{country}}','{{service}}']);
 const sample='Hello {{name}}\n{{country}} · {{service}} · {{country}}';
 assert.equal(messagePreview(sample).text,'Hello Example name\nExample destination · Example service · Example destination');
 assert.deepEqual(messagePreview(sample,{name:'{{country}}',country:'Example',service:'A & B'}),{text:'Hello {{country}}\nExample · A & B · Example',issue:''});
 for(const value of ['{{email}}','{{ name }}','{{{name}}}','{{name}}}}','{{a.b}}','{{name}} {{','{{constructor}}','{{__proto__}}',''])assert.ok(messagePreview(value).issue);
 for(const name of ['', '  ', 'x\ny','x'.repeat(4001)])assert.ok(messagePreview('{{name}}',{name}).issue);
 assert.equal(messagePreview('{{service}}',{name:'ignored'}).issue,'Missing or invalid fields · Service');
});
