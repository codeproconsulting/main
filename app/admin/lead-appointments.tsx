import {Link,data,useLoaderData} from 'react-router';
import type {LoaderFunctionArgs} from 'react-router';
import {requireStaff} from './auth.server';
import {leadAppointmentPage} from './operations.server';
import {displayDate} from './domain';
import {Back,PageHeading} from './ui';
export async function loader({request,params}:LoaderFunctionArgs){const staff=await requireStaff(request,true),after=new URL(request.url).searchParams.get('after')||'';return data({...await leadAppointmentPage(staff,params.id!,after),after},{headers:{'Cache-Control':'private, no-store'}});}
export default function LeadAppointments(){const {lead,appointments,hidden,next,after}=useLoaderData<typeof loader>();return <><Back to={`/admin/leads/${lead.id}`}>Enquiry</Back><PageHeading eyebrow="ENQUIRY WORKSPACE" title="Booked appointments" description={`Review current bookings for ${lead.name}.`}/><section className="crm-panel crm-padded">{hidden&&<p role="status">Some bookings have an outdated assignment and need administrator reconciliation.</p>}{appointments.length?<ul>{appointments.map(item=><li key={item.id}><Link to={`/admin/appointments/${item.id}`}>{item.title}</Link> · {displayDate(item.startsAt)} – {displayDate(item.endsAt)}</li>)}</ul>:<p>No accessible bookings on this page.</p>}<nav className="crm-pagination">{after&&<Link to={`/admin/leads/${lead.id}/appointments`}>First page</Link>}{next&&<Link to={`?after=${encodeURIComponent(next)}`}>Next page</Link>}</nav></section></>;}
