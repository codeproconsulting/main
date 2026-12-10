import test from 'node:test';
import assert from 'node:assert/strict';
import {notificationLink} from '../app/admin/notification-links.ts';
test('current reminder targets preserve legacy/restricted routing and scoped record destinations',()=>{
 for(const kind of ['task','task-escalation']){
  const notice={kind,sourceId:'source',entityId:'lead'};assert.deepEqual(notificationLink(notice),{to:'/admin/leads/lead',label:'Open lead →'});assert.deepEqual(notificationLink(notice,true),{to:'/admin/tasks/source',label:'Open follow-up →'});
 }
 for(const enabled of [false,true]){
  assert.deepEqual(notificationLink({kind:'appointment',sourceId:'meeting',entityId:'lead'},enabled),{to:'/admin/appointments/meeting',label:'Open appointment →'});
  for(const kind of ['case','case-review'])assert.deepEqual(notificationLink({kind,sourceId:'case',entityId:'lead'},enabled),{to:'/admin/applications/case',label:'Open application →'});
 }
 assert.equal(notificationLink({kind:'task',sourceId:'id/with?query',entityId:'lead'},true).to,'/admin/tasks/id%2Fwith%3Fquery');
});
test('assigned contact escalation opens its associated enquiry',()=>{assert.deepEqual(notificationLink({kind:'assigned-first-contact',sourceId:'lead-id',entityId:'lead-id'}),{to:'/admin/leads/lead-id',label:'Open lead →'});});
