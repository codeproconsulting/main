import {useStaffDate,useStaffTimezone} from "./display-timezone";
import {Link,useLoaderData} from 'react-router';
import type {LoaderFunctionArgs} from 'react-router';
import {requireStaff} from './auth.server';
import {appointmentWeekToday,personalAppointmentWeek,teamAppointmentWeek} from './appointment-week.server';
import {isRestrictedManager} from './domain';
import {PageHeading} from './ui';

export async function loader({request}:LoaderFunctionArgs){
 const staff=await requireStaff(request,true),url=new URL(request.url),day=url.searchParams.get('date')||appointmentWeekToday(),raw=url.searchParams.get('page')||'1';
 if(!/^(?:[1-9]|1\d|20)$/.test(raw))throw new Response('Choose a valid calendar page.',{status:400});
 const scope=url.searchParams.get('scope')||(isRestrictedManager(staff)?'team':'mine');
 if(scope==='team')return teamAppointmentWeek(staff,day,url.searchParams.get('after')||'');
 if(scope!=='mine'&&scope!=='all')throw new Response('Choose a valid calendar scope.',{status:400});
 return personalAppointmentWeek(staff,day,Number(raw),scope);
}
export default function AppointmentWeek(){const displayDate=useStaffDate(),timezone=useStaffTimezone();
 const result=useLoaderData<typeof loader>(),{start,end,page,scope,canViewAll,hasMore,limited,appointments}=result;
 const shift=(days:number)=>new Date(Date.parse(start+'T00:00:00Z')+days*86400000).toISOString().slice(0,10);
 const link=(date:string,p=1)=>`?${new URLSearchParams({date,page:String(p),scope})}`;
 return <><PageHeading eyebrow={scope==='team'?'TEAM SCHEDULE':'MY SCHEDULE'} title="Weekly appointments" description={`Weeks use Asia/Karachi; appointment times use ${timezone}.`}><Link className="crm-button secondary" to="/admin/appointments">Appointment list</Link></PageHeading><section className="crm-panel crm-padded">{canViewAll&&<nav aria-label="Calendar scope" className="crm-pagination"><Link to={`?${new URLSearchParams({date:start,scope:"mine"})}`}>My appointments</Link><Link to={`?${new URLSearchParams({date:start,scope:"all"})}`}>All counselors</Link></nav>}<nav aria-label="Calendar weeks" className="crm-pagination"><Link to={link(shift(-7))}>Previous week</Link><span>{start} to {end} (end exclusive)</span><Link to={link(shift(7))}>Next week</Link></nav>{scope==='team'&&<p>Team appointments are paged by appointment reference.</p>}{appointments.length?appointments.map(item=><div className="crm-list-row" key={item.id}><Link to={`/admin/appointments/${item.id}`}><strong>{item.title}</strong><small>{displayDate(item.startsAt)} – {displayDate(item.endsAt)} · {item.status}{item.owner?` · Counselor reference ${item.owner}`:""}</small></Link></div>):<p>No accessible appointments overlap this week on this page.</p>}<nav aria-label="Calendar pages" className="crm-pagination">{scope==='team'?<><Link to={link(start)}>First page</Link>{'next' in result&&result.next&&<Link to={`?${new URLSearchParams({date:start,scope:'team',after:result.next})}`}>Next page</Link>}</>:<>{page>1&&<Link to={link(start,page-1)}>Previous page</Link>}<span>Page {page}</span>{hasMore&&<Link to={link(start,page+1)}>Next page</Link>}</>}</nav>{limited&&<p>Results may be incomplete; refresh or use the appointment list.</p>}</section></>;
}
