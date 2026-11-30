import test from 'node:test';
import assert from 'node:assert/strict';
import {parseAppointmentReminderOffsets,currentAppointmentReminderOffsets,appointmentReminderDueAt} from '../app/admin/reminder-policy.ts';
const lead={$id:'lead',owner:'owner',stage:'New'};
const appointment={$id:'appointment',leadId:'lead',owner:'owner',status:'Booked',startsAt:'2030-01-02T12:00:00Z',version:1};
test('appointment offsets default to one day and one hour only when enabled',()=>{
 assert.deepEqual(parseAppointmentReminderOffsets(undefined),[60,1440]);assert.deepEqual(parseAppointmentReminderOffsets('1440,60'),[60,1440]);assert.deepEqual(parseAppointmentReminderOffsets('60'),[60]);
 for(const value of [null,[],60,'0','60,60','60,1440,60',' 60','060','1440,','Infinity'])assert.equal(parseAppointmentReminderOffsets(value),null);
 assert.deepEqual(currentAppointmentReminderOffsets(appointment,lead,'2030-01-01T12:00Z'),[]);
 assert.deepEqual(currentAppointmentReminderOffsets(appointment,lead,'2030-01-01T12:00Z',true),[1440]);
});
test('appointment trigger windows preserve exact legacy hour trigger and expire at start',()=>{
 assert.deepEqual(currentAppointmentReminderOffsets(appointment,lead,'2030-01-01T11:59:59.999Z',true),[]);
 assert.deepEqual(currentAppointmentReminderOffsets(appointment,lead,'2030-01-02T11:00Z',true),[60,1440]);
 assert.deepEqual(currentAppointmentReminderOffsets(appointment,lead,appointment.startsAt,true),[]);
 assert.equal(appointmentReminderDueAt(appointment,lead,'2030-01-02T11:00Z'),'2030-01-02T11:00:00.000Z');
 assert.equal(appointmentReminderDueAt(appointment,lead,'2030-01-02T11:00Z',0),null);
 for(const changes of [{status:'Cancelled'},{status:'Completed'},{owner:'other'},{leadId:'other'},{version:0},{startsAt:'invalid'},{reminderOffsets:'invalid'}])assert.deepEqual(currentAppointmentReminderOffsets({...appointment,...changes},lead,'2030-01-02T11:00Z',true),[]);
 assert.deepEqual(currentAppointmentReminderOffsets(appointment,{...lead,stage:'Lost'},'2030-01-02T11:00Z',true),[]);
});
