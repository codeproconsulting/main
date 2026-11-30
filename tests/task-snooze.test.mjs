import test from 'node:test';
import assert from 'node:assert/strict';
import {snoozedDue} from '../app/admin/task-snooze.ts';
test('snooze advances from the later of due or server now and accepts finite presets only',()=>{
 const now=Date.parse('2030-01-01T10:00Z');
 assert.equal(snoozedDue('2029-01-01T10:00Z','1h',now),'2030-01-01T11:00:00.000Z');
 assert.equal(snoozedDue('2030-01-02T10:00Z','1d',now),'2030-01-03T10:00:00.000Z');
 assert.equal(snoozedDue('2029-01-01T10:00Z','3d',now),'2030-01-04T10:00:00.000Z');
 for(const preset of ['','2h','__proto__','constructor'])assert.equal(snoozedDue('2030-01-01',preset,now),null);
 assert.equal(snoozedDue('invalid','1h',now),null);assert.equal(snoozedDue('2030-01-01','1h',Infinity),null);
});
