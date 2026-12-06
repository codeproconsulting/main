import {getDocument} from '~/lib/appwrite.server';
import {allow,serialized,staffAccessLock} from './crm.server';
import {canUseCRM,type Staff} from './domain';
import {appointmentFor} from './operations.server';
import {appointmentTime,type Appointment} from './calendar.server';

function text(value:string){return value.replace(/\r\n|\r|\n/g,'\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,' ').replace(/\\/g,'\\\\').replace(/\n/g,'\\n').replace(/,/g,'\\,').replace(/;/g,'\\;');}
function fold(line:string){const lines:string[]=[];let part='',bytes=0;for(const char of line){const size=Buffer.byteLength(char,'utf8');if(bytes+size>75){lines.push(part);part=' ';bytes=1;}part+=char;bytes+=size;}lines.push(part);return lines.join('\r\n');}
function timestamp(value:string){try{return appointmentTime(value).replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z');}catch{throw new Response('Appointment time needs review.',{status:409});}}
export function calendarFile(record:Appointment,now=new Date()){
 const location=record.location??'';
 if(!/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(record.$id)||record.status!=='Booked'||typeof record.title!=='string'||!record.title.trim()||record.title.length>300||typeof location!=='string'||location.length>1000||!Number.isSafeInteger(record.version)||record.version<1||!Number.isFinite(now.getTime()))throw new Response('Appointment cannot be exported.',{status:409});
 const start=timestamp(record.startsAt),end=timestamp(record.endsAt);if(end<=start)throw new Response('Appointment time needs review.',{status:409});
 const stamp=now.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z');
 return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//ProConsulting//CRM//EN','CALSCALE:GREGORIAN','BEGIN:VEVENT',`UID:${record.$id}@crm.proconsulting.uk`,`DTSTAMP:${stamp}`,`DTSTART:${start}`,`DTEND:${end}`,`SEQUENCE:${record.version-1}`,'STATUS:CONFIRMED',`SUMMARY:${text(record.title)}`,...(location?[`LOCATION:${text(location)}`]:[]),'END:VEVENT','END:VCALENDAR'].map(fold).join('\r\n')+'\r\n';
}
export async function appointmentCalendarFile(staff:Staff,id:string){
 if(process.env.CRM_APPOINTMENT_CALENDAR_ENABLED!=='true')throw new Response('Calendar export is unavailable.',{status:404});
 if(!/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(id))throw new Response('Invalid appointment.',{status:400});
 const initial=await appointmentFor(staff,id);
 return serialized(`lead:${initial.leadId}`,()=>serialized(staffAccessLock,async()=>{
  const actor=await getDocument<Staff>('staff',staff.$id);allow(actor.$id===staff.$id&&actor.active&&!actor.revocationPending&&canUseCRM(actor));
  const current=await appointmentFor(actor,id);if(current.leadId!==initial.leadId)throw new Response('Appointment changed. Reload.',{status:409});return calendarFile(current);
 }));
}
