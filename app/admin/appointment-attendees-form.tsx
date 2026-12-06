import {useState} from 'react';
import {Form} from 'react-router';
import {Submit} from './ui';
import type {AppointmentAttendee} from './appointment-attendees';

export function AppointmentAttendeeFields({initial=[]}:{initial?:AppointmentAttendee[]}){
 const [rows,setRows]=useState<AppointmentAttendee[]>(initial);
 return <><input type="hidden" name="attendeesPresent" value="1"/><p>Names and optional email addresses are recorded here. No invitations are sent.</p>{rows.map((row,index)=><div className="crm-two-col" key={index}><label>Attendee {index+1} name<input name="attendeeName" maxLength={100} required value={row.name} onChange={event=>setRows(rows.map((item,i)=>i===index?{...item,name:event.target.value}:item))}/></label><label>Email (optional)<input name="attendeeEmail" type="email" maxLength={254} value={row.email} onChange={event=>setRows(rows.map((item,i)=>i===index?{...item,email:event.target.value}:item))}/></label><button type="button" className="crm-button secondary" onClick={()=>setRows(rows.filter((_,i)=>i!==index))}>Remove attendee {index+1}</button></div>)}{rows.length<10&&<button type="button" className="crm-button secondary" onClick={()=>setRows([...rows,{name:'',email:''}])}>Add attendee</button>}</>;
}
export default function AppointmentAttendeesForm({version,initial}:{version:number;initial:AppointmentAttendee[]}){
 return <section className="crm-panel crm-padded"><h2>Attendees</h2><Form method="post" className="crm-form"><input type="hidden" name="intent" value="appointment-attendees"/><input type="hidden" name="version" value={version}/><AppointmentAttendeeFields initial={initial}/><div><Submit>Save attendees</Submit></div></Form></section>;
}
