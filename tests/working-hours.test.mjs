import test from 'node:test';
import assert from 'node:assert/strict';
import {workingTimeReached} from '../app/admin/reminder-policy.ts';
const policy={timezone:'Asia/Karachi',days:[1,2,3,4,5],startMinute:540,endMinute:1020,targetMinutes:120};
test('working-time threshold excludes nights and weekends and counts partial minutes',()=>{
 assert.equal(workingTimeReached('2030-01-04T11:00:30Z','2030-01-07T05:00:29Z',policy),false);
 assert.equal(workingTimeReached('2030-01-04T11:00:30Z','2030-01-07T05:00:30Z',policy),true);
});
test('working-time threshold observes daylight-saving transitions',()=>{
 const p={timezone:'America/New_York',days:[0],startMinute:60,endMinute:240,targetMinutes:120};
 assert.equal(workingTimeReached('2026-03-08T06:00:00Z','2026-03-08T07:59:59Z',p),false);
 assert.equal(workingTimeReached('2026-03-08T06:00:00Z','2026-03-08T08:00:00Z',p),true);
 const fall={...p,targetMinutes:180};assert.equal(workingTimeReached('2026-11-01T05:00:00Z','2026-11-01T08:00:00Z',fall),true);
});
test('working-time threshold fails closed for malformed inputs',()=>{
 assert.equal(workingTimeReached('invalid','2030-01-07T05:00:00Z',policy),null);
 assert.equal(workingTimeReached('2030-01-07T05:00:00Z','2030-01-07T04:00:00Z',policy),null);
 assert.equal(workingTimeReached('2030-01-07T04:00:00Z','2030-01-07T05:00:00Z',{...policy,timezone:'invalid'}),null);
 assert.equal(workingTimeReached('2030-01-07T04:00:00Z','2030-01-07T05:00:00Z',{...policy,days:[1,1]}),null);
});
test('cached timezone readings remain isolated across schedules and zones',()=>{
 const start='2030-01-07T04:00:00Z',end='2030-01-07T05:00:00Z';
 assert.equal(workingTimeReached(start,end,{...policy,targetMinutes:60}),true);
 assert.equal(workingTimeReached(start,end,{...policy,startMinute:600,targetMinutes:60}),false);
 assert.equal(workingTimeReached(start,end,{...policy,timezone:'Europe/London',targetMinutes:60}),false);
 assert.equal(workingTimeReached(start,end,{...policy,targetMinutes:60}),true);
});
