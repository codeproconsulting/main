import test from 'node:test';
import assert from 'node:assert/strict';
import {parseTaskReminderOffsets,currentTaskReminderOffsets,dueTask,overdueTask,currentTaskNotice} from '../app/admin/reminder-policy.ts';
const lead={$id:'lead',owner:'owner',stage:'New'};
const task={$id:'task',leadId:'lead',owner:'owner',status:'Open',version:1,dueAt:'2030-01-02T12:00:00Z',reminderOffsets:'0,60,1440'};
const at=value=>currentTaskReminderOffsets(task,lead,value,false,true);
test('task reminder settings are finite, canonical and always retain the due reminder',()=>{
 assert.deepEqual(parseTaskReminderOffsets(undefined),[0]);assert.deepEqual(parseTaskReminderOffsets(''),[0]);
 assert.deepEqual(parseTaskReminderOffsets('1440,0,60'),[0,60,1440]);
 for(const value of [null,0,[],{},'60','0,0','0,1','0, 60','0,060','0,1440,1440','0,Infinity','0,60,','0\n'])assert.equal(parseTaskReminderOffsets(value),null);
});
test('advance triggers have exact boundaries and expire at actual due time',()=>{
 assert.deepEqual(at('2030-01-01T11:59:59.999Z'),[]);
 assert.deepEqual(at('2030-01-01T12:00:00Z'),[1440]);
 assert.deepEqual(at('2030-01-02T10:59:59.999Z'),[1440]);
 assert.deepEqual(at('2030-01-02T11:00:00Z'),[60,1440]);
 assert.deepEqual(at('2030-01-02T11:59:59.999Z'),[60,1440]);
 assert.deepEqual(at(task.dueAt),[0]);assert.deepEqual(at('2031-01-01T00:00Z'),[0]);
 assert.equal(dueTask(task,lead,'2030-01-02T11:00Z'),false);assert.equal(overdueTask(task,lead,'2030-01-02T11:00Z',1),false);
 assert.deepEqual(currentTaskReminderOffsets(task,lead,'2030-01-02T11:00Z'),[]);
});
test('trigger policy rejects stale assignment, closed/pending tasks and invalid persisted settings',()=>{
 const now='2030-01-02T11:00Z';
 for(const change of [{owner:'other'},{leadId:'other'},{status:'Completed'},{status:'Pending recurrence'},{version:0},{version:NaN},{dueAt:'invalid'},{reminderOffsets:'0,99'}])assert.deepEqual(currentTaskReminderOffsets({...task,...change},lead,now,false,true),[]);
 assert.deepEqual(currentTaskReminderOffsets(task,{...lead,stage:'Lost'},now,false,true),[]);
 assert.deepEqual(currentTaskReminderOffsets(task,lead,'invalid',false,true),[]);
 const delegated={...task,owner:'delegate',delegatedFrom:'owner',delegatedTeam:'',delegatedBy:'manager',delegatedAt:'2030-01-01T00:00Z'};
 assert.deepEqual(currentTaskReminderOffsets(delegated,lead,now,false,true),[]);assert.deepEqual(currentTaskReminderOffsets(delegated,lead,now,true,true),[60,1440]);
 assert.deepEqual(currentTaskReminderOffsets(delegated,{...lead,teamId:'new-team'},now,true,true),[]);
});

test('notice offsets preserve legacy due validation and invalidate removed/versioned advance reminders',()=>{
 const notice={kind:'task',recipient:'owner',entityId:'lead',sourceId:'task',sourceVersion:1,dueAt:task.dueAt};
 const now='2030-01-02T11:00Z';
 assert.equal(currentTaskNotice(notice,task,lead,'owner',now),false);
 assert.equal(currentTaskNotice(notice,task,lead,'owner',task.dueAt),true);
 const advance={...notice,reminderOffset:'60'};
 assert.equal(currentTaskNotice(advance,task,lead,'owner',now,false,true),true);
 assert.equal(currentTaskNotice(advance,task,lead,'owner',now),false);
 assert.equal(currentTaskNotice(advance,task,lead,'owner',task.dueAt,false,true),false);
 for(const change of [{version:2},{reminderOffsets:'0'},{owner:'other'},{status:'Cancelled'}])assert.equal(currentTaskNotice(advance,{...task,...change},lead,'owner',now,false,true),false);
 for(const offset of ['060','NaN','-60','1',' 60'])assert.equal(currentTaskNotice({...notice,reminderOffset:offset},task,lead,'owner',now,false,true),false);
});
