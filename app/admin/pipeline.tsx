import {Link,useLoaderData} from 'react-router';
import type {LoaderFunctionArgs} from 'react-router';
import {requireStaff} from './auth.server';
import {leadsFor,queuePage} from './crm.server';
import {stageChoices as stages} from './domain';
import {PageHeading} from './ui';
export async function loader({request}:LoaderFunctionArgs){
 const staff=await requireStaff(request,true),url=new URL(request.url),pages=stages.map((_,i)=>queuePage(url.searchParams.get(`p${i}`)));
 const columns=await Promise.all(stages.map(async(stage,i)=>({stage,page:pages[i],...await leadsFor(staff,'',stage,pages[i])})));
 return {columns};
}
export default function Pipeline(){
 const {columns}=useLoaderData<typeof loader>();
 function href(index:number,page:number){const q=new URLSearchParams();columns.forEach((column,i)=>{const value=i===index?page:column.page;if(value>1)q.set(`p${i}`,String(value));});return `?${q}`;}
 return <><PageHeading eyebrow="LEADS & ENQUIRIES" title="Pipeline" description="Review enquiries by stage. Open an enquiry to update its stage."/><p><Link to="/admin/leads">Back to enquiries</Link></p><div style={{display:'flex',gap:16,overflowX:'auto',paddingBottom:16,alignItems:'flex-start'}}>{columns.map((column,index)=><section key={column.stage} className="crm-panel crm-padded" style={{minWidth:260,maxWidth:320,flex:'0 0 280px'}}><h2>{column.stage}</h2><p>{column.total} enquiries · Page {column.page}</p>{column.documents.map(lead=><article key={lead.$id} style={{borderTop:'1px solid #e2e8f0',padding:'12px 0'}}><Link to={`/admin/leads/${encodeURIComponent(lead.$id)}`}>{lead.name}</Link><p>{lead.service} · {lead.country||'Destination not set'}</p><small>{lead.priority} priority</small></article>)}{!column.documents.length&&<p>No enquiries on this page.</p>}<nav aria-label={`${column.stage} pages`} className="crm-pagination">{column.page>1&&<Link to={href(index,column.page-1)}>Previous</Link>}{column.page<10000&&column.page*25<column.total&&<Link to={href(index,column.page+1)}>Next</Link>}</nav></section>)}</div></>;
}
