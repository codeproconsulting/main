import {data,useLoaderData} from 'react-router';
import type {LoaderFunctionArgs} from 'react-router';
import {requireStaff} from './auth.server';
import {messageTemplatesForLead} from './message-templates.server';
import {Back,PageHeading} from './ui';
export async function loader({request,params}:LoaderFunctionArgs){const staff=await requireStaff(request);return data({id:params.id!,...await messageTemplatesForLead(staff,params.id!)},{headers:{'Cache-Control':'private, no-store'}});}
export default function LeadMessageTemplates(){const {id,templates}=useLoaderData<typeof loader>();return <><Back to={`/admin/leads/${id}`}>Enquiry</Back><PageHeading eyebrow="ENQUIRY WORKSPACE" title="Communication templates" description="Review and copy a message to your chosen communication app."/><p>Review the customer's current preferences and the message before contacting them. Copying a template does not send a message or record delivery.</p>{templates.length?templates.map(item=><section className="crm-panel crm-padded" key={item.id}><h2>{item.title}</h2><p>{item.channel}</p><label>Message<textarea readOnly value={item.body} rows={6}/></label></section>):<p>No active templates are available.</p>}</>;}
