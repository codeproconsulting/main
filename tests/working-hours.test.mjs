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
test('day-prefix evaluation matches minute-by-minute calculation across DST and partial boundaries',()=>{
 const zones=['Asia/Karachi','America/New_York','Australia/Lord_Howe'];
 for(const timezone of zones){const p={timezone,days:[0,1,2,3,4,5,6],startMinute:75,endMinute:1020,targetMinutes:180};const f=new Intl.DateTimeFormat('en-US',{timeZone:timezone,weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  for(const start of ['2026-03-07T21:11:37.123Z','2026-11-01T03:22:13.456Z','2026-10-03T12:15:01.000Z']){const begin=Date.parse(start),end=begin+36*3600000;let time=begin,total=0;while(time<end){const next=Math.min(end,(Math.floor(time/60000)+1)*60000),parts=f.formatToParts(time),h=Number(parts.find(x=>x.type==='hour').value),m=Number(parts.find(x=>x.type==='minute').value);if(h*60+m>=p.startMinute&&h*60+m<p.endMinute)total+=next-time;time=next;}for(const targetMinutes of [1,180,1200])assert.equal(workingTimeReached(start,new Date(end).toISOString(),{...p,targetMinutes}),total>=targetMinutes*60000,`${timezone} ${start} ${targetMinutes}`);}
 }
});
test('unassigned escalation requires an active global manager and the current unassigned enquiry',async()=>{
 const {currentUnassignedEscalation}=await import('../app/admin/reminder-policy.ts');
 const lead={$id:'synthetic-lead',$createdAt:'2030-01-07T04:00:00.000Z',owner:'',stage:'New',version:1},recipient={$id:'synthetic-manager',role:'manager',active:true},notice={recipient:recipient.$id,entityId:lead.$id,sourceId:lead.$id,sourceVersion:1,dueAt:lead.$createdAt},now='2030-01-07T06:00:00.000Z';
 assert.equal(currentUnassignedEscalation(lead,recipient,notice,now,policy),true);
 for(const changed of [{...lead,owner:'counselor'},{...lead,stage:'Contacted'},{...lead,duplicateOf:'other'},{...lead,version:2}])assert.equal(currentUnassignedEscalation(changed,recipient,notice,now,policy),false);
 for(const changed of [{...recipient,active:false},{...recipient,role:'counselor'},{...recipient,managerScope:'team'},{...recipient,revocationPending:'pending'}])assert.equal(currentUnassignedEscalation(lead,changed,notice,now,policy),false);
 assert.equal(currentUnassignedEscalation(lead,recipient,notice,now,{...policy,timezone:'invalid'}),false);
});
