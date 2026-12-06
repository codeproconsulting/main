import test from 'node:test';
import assert from 'node:assert/strict';
import {appointmentAttendees,parseStoredAppointmentAttendees} from '../app/admin/appointment-attendees.ts';

test('appointment attendees are bounded, normalized and reject unsafe values',()=>{
 assert.deepEqual(appointmentAttendees([{name:'  Example  ',email:' A@EXAMPLE.COM '}]),[{name:'Example',email:'a@example.com'}]);
 assert.deepEqual(appointmentAttendees([{name:'Guest',email:''}]),[{name:'Guest',email:''}]);
 for(const value of [null,Array(11).fill({name:'Guest',email:''}),[{name:'',email:''}],[{name:'Guest\nInjected',email:''}],[{name:'Guest',email:'invalid'}],[{name:'A',email:'a@example.com'},{name:'B',email:'A@example.com'}]])assert.throws(()=>appointmentAttendees(value),error=>error instanceof Response&&error.status===400);
 assert.deepEqual(parseStoredAppointmentAttendees(undefined),[]);
 assert.deepEqual(parseStoredAppointmentAttendees('[{"name":"Guest","email":""}]'),[{name:'Guest',email:''}]);
 for(const value of ['{','[{}]','x'.repeat(4001)])assert.throws(()=>parseStoredAppointmentAttendees(value),error=>error instanceof Response&&error.status===409);
});
