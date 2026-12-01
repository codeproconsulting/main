import test from 'node:test';
import assert from 'node:assert/strict';
import {parseCaseReminderOffsets,currentCaseReminderOffsets,caseReminderDueAt,activeCaseReviewer} from '../app/admin/reminder-policy.ts';
const lead={$id:'lead',owner:'owner',stage:'New'};
const record={$id:'case',leadId:'lead',owner:'owner',stage:'Submitted',deadline:'2030-01-08T12:00:00Z',version:1,reminderOffsets:'1440,4320,10080'};
test('case offsets are canonical and bounded with legacy one-day compatibility',()=>{
 assert.deepEqual(parseCaseReminderOffsets(undefined),[1440]);assert.deepEqual(parseCaseReminderOffsets('10080,1440,4320'),[1440,4320,10080]);
 for(const value of [null,[],1440,'0','60','1440,1440','1440,',' 1440','01440','1440,4320,10080,1440'])assert.equal(parseCaseReminderOffsets(value),null);
 assert.deepEqual(currentCaseReminderOffsets(record,lead,'2030-01-01T12:00Z'),[]);assert.deepEqual(currentCaseReminderOffsets(record,lead,'2030-01-01T12:00Z',true),[10080]);
 assert.deepEqual(currentCaseReminderOffsets(record,lead,'2030-01-05T12:00Z',true),[4320,10080]);assert.deepEqual(currentCaseReminderOffsets(record,lead,'2030-01-07T12:00Z',true),[1440,4320,10080]);
 assert.equal(caseReminderDueAt(record,lead,'2030-01-07T12:00Z'),'2030-01-07T12:00:00.000Z');assert.deepEqual(currentCaseReminderOffsets(record,lead,record.deadline,true),[]);
 for(const change of [{stage:'Approved'},{stage:'Refused'},{owner:'other'},{leadId:'other'},{version:0},{deadline:'invalid'},{reminderOffsets:'invalid'}])assert.deepEqual(currentCaseReminderOffsets({...record,...change},lead,'2030-01-07T12:00Z',true),[]);
});
test('responsible reviewer is active global management and never broadens restricted roles',()=>{
 for(const role of ['owner','admin','manager'])assert.equal(activeCaseReviewer({role,active:true}),true);
 for(const changes of [{role:'counselor'},{role:'editor'},{active:false},{revocationPending:'pending'},{role:'manager',managerScope:'team'},{role:'manager',managerScope:'none'}])assert.equal(activeCaseReviewer({role:'manager',active:true,...changes}),false);
});
