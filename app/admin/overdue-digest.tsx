import {Link,data,useLoaderData} from 'react-router';
import type {LoaderFunctionArgs} from 'react-router';
import {requireStaff} from './auth.server';
import {queuePage} from './crm.server';
import {displayDate} from './domain';
import {overdueDigestPreview} from './overdue-digest.server';
import {staffTimezone} from './staff-timezone.server';
import {Back,PageHeading} from './ui';
export async function loader({request}:LoaderFunctionArgs){const staff=await requireStaff(request),page=queuePage(new URL(request.url).searchParams.get('page'));const timezone=process.env.CRM_STAFF_TIMEZONE_ENABLED==='true'?(await staffTimezone(staff)).timezone:'Asia/Karachi';return data({...await overdueDigestPreview(staff,page),timezone},{headers:{'Cache-Control':'private, no-store'}});}
export default function OverdueDigest(){const {page,hasMore,items,timezone}=useLoaderData<typeof loader>();return <><Back to="/admin/notifications">Reminders</Back><PageHeading eyebrow="FOLLOW-UP REVIEW" title="Overdue digest preview" description="Review your current overdue follow-ups."/><section className="crm-panel crm-padded"><p>This is a live page, not a sent email or a complete snapshot. Open each follow-up to confirm its current status. Times on this page use {timezone}.</p>{items.length?<ul>{items.map(item=><li key={item.id}><Link to={item.delegated?`/admin/tasks/${item.id}`:`/admin/leads/${item.leadId}`}>{item.title}</Link> · Due {displayDate(item.dueAt,timezone)}</li>)}</ul>:<p>No accessible overdue follow-ups on this page.</p>}<nav className="crm-pagination"><span>Page {page}</span>{page>1&&<Link to={`?page=${page-1}`}>Previous</Link>}{hasMore&&<Link to={`?page=${page+1}`}>Next</Link>}</nav></section></>;}
