export type AppointmentAttendee = {name:string;email:string};

export function appointmentAttendees(value:unknown):AppointmentAttendee[]{
 if(!Array.isArray(value)||value.length>10)throw new Response('Enter up to 10 attendees.',{status:400});
 const seen=new Set<string>();
 return value.map(item=>{
  if(!item||typeof item!=='object'||Array.isArray(item)||typeof item.name!=='string'||typeof item.email!=='string')throw new Response('Check attendee details.',{status:400});
  const name=item.name.trim(),email=item.email.trim().toLowerCase();
  if(!name||name.length>100||/[\u0000-\u001f\u007f]/.test(name)||email.length>254||(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))||(email&&seen.has(email)))throw new Response('Check attendee details and remove duplicate email addresses.',{status:400});
  if(email)seen.add(email);
  return {name,email};
 });
}

export function parseStoredAppointmentAttendees(value:unknown):AppointmentAttendee[]{
 if(value===undefined||value===null||value==='')return [];
 if(typeof value!=='string'||value.length>4000)throw new Response('Attendee details need review.',{status:409});
 try{return appointmentAttendees(JSON.parse(value));}catch{throw new Response('Attendee details need review.',{status:409});}
}
