import {Link,data,useLoaderData} from 'react-router';
import type {LoaderFunctionArgs} from 'react-router';
import {requireStaff} from './auth.server';
import {queuePage} from './crm.server';
import {pendingPaymentWork} from './payment-reference.server';
import {Back,PageHeading} from './ui';
export async function loader({request}:LoaderFunctionArgs){const staff=await requireStaff(request),page=queuePage(new URL(request.url).searchParams.get('page'));return data(await pendingPaymentWork(staff,page),{headers:{'Cache-Control':'private, no-store'}});}
export default function PaymentRecovery(){const {history,audit,page,historyHasMore,auditHasMore,warning}=useLoaderData<typeof loader>();return <><Back to="/admin/finance">Office finance</Back><PageHeading eyebrow="OWNER FINANCE" title="Payment recovery queue" description="Find payment attempts requiring review."/><p role="status">{warning}</p>{([['Pending history',history],['Pending audits',audit]] as const).map(([heading,rows])=><section className="crm-panel crm-padded" key={heading}><h2>{heading}</h2>{!rows.length&&<p>No entries on this page.</p>}{rows.map(row=><div key={row.id}><p>Payment ID: {row.paymentId} · Attempted version: {row.version}{row.createdAt&&<> · {row.createdAt}</>}</p><Link to={`/admin/leads/${encodeURIComponent(row.leadId)}/payments`}>Open enquiry payments</Link></div>)}</section>)}{page>1&&<Link to={`?page=${page-1}`}>Previous</Link>}{(historyHasMore||auditHasMore)&&<Link to={`?page=${page+1}`}>Next</Link>}</>;}
