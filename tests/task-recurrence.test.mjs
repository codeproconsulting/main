import test from 'node:test';
import assert from 'node:assert/strict';
import {nextRecurringDue,recurrenceCanActivate} from '../app/admin/task-recurrence.ts';
test('recurrence skips missed dates, advances early completion and retains office month-end anchor',()=>{
 const anchor='2030-01-31T01:00:00+05:00';
 assert.equal(nextRecurringDue(anchor,'daily',anchor,Date.parse('2030-02-03T10:00Z')),'2030-02-03T20:00:00.000Z');
 assert.equal(nextRecurringDue(anchor,'weekly',anchor,Date.parse('2030-01-01')),'2030-02-06T20:00:00.000Z');
 const feb=nextRecurringDue(anchor,'monthly',anchor,Date.parse(anchor));assert.equal(feb,'2030-02-27T20:00:00.000Z');
 assert.equal(nextRecurringDue(anchor,'monthly',feb,Date.parse(feb)),'2030-03-30T20:00:00.000Z');
 assert.equal(nextRecurringDue('2032-01-31T10:00+05:00','monthly','2032-01-31T10:00+05:00',Date.parse('2032-01-31T10:00+05:00')),'2032-02-29T05:00:00.000Z');
 for(const rule of ['','yearly','__proto__'])assert.equal(nextRecurringDue(anchor,rule,anchor,Date.now()),null);
 assert.equal(nextRecurringDue('invalid','daily',anchor,Date.now()),null);assert.equal(nextRecurringDue(anchor,'daily',anchor,Infinity),null);
});

test('pending recurrence cannot activate before a matching confirmed parent completion',()=>{
 const parent={$id:'parent',status:'Completed',version:2,leadId:'lead',recurrenceNext:'child',recurrence:'weekly',recurrenceAnchor:'2030-01-01T10:00Z'};
 const child={$id:'child',status:'Pending recurrence',leadId:'lead',recurrenceParent:'parent',recurrenceParentVersion:2,recurrence:'weekly',recurrenceAnchor:parent.recurrenceAnchor};
 assert.equal(recurrenceCanActivate(parent,child),true);
 for(const change of [{status:'Open'},{status:'Cancelled'},{version:3},{recurrenceNext:'other'},{recurrence:''}])assert.equal(recurrenceCanActivate({...parent,...change},child),false);
 for(const change of [{status:'Open'},{leadId:'other'},{recurrenceParent:'other'},{recurrenceParentVersion:1},{recurrence:'daily'},{recurrenceAnchor:'other'}])assert.equal(recurrenceCanActivate(parent,{...child,...change}),false);
});
