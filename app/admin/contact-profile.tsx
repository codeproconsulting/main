import {useStaffDate} from "./display-timezone";
import { Form,Link, data, useActionData,useLoaderData,useNavigation } from "react-router";
import type { ActionFunctionArgs,LoaderFunctionArgs } from "react-router";
import { requireStaff,sameOrigin } from "./auth.server";
import {contactMasterEnabled,contactMasterFor,saveContactMaster} from "./contact-master.server";
import { leadFor, linkedContactProfile, previewDuplicate, queuePage } from "./crm.server";
import { Back, Empty, PageHeading } from "./ui";
import {canManage} from "./domain";

export async function loader({ request, params }: LoaderFunctionArgs) {
  const staff = await requireStaff(request);
  const search = new URL(request.url).searchParams, page = queuePage(search.get("page"));
  const linked=await linkedContactProfile(staff,params.id!,page),master=await contactMasterFor(staff,params.id!);
  let suggestion:{name:string;email:string;phone:string;target:string;targetVersion:number}|null=null;
  if(search.has('compare')){
    if(!master||process.env.CRM_DUPLICATE_FIELD_REVIEW_ENABLED!=='true'||process.env.CRM_DUPLICATE_CONTACT_GUARD_ENABLED!=='true')throw new Response('Duplicate field review is unavailable.',{status:404});
    const target=search.get('compare')||'',sourceVersion=search.get('sourceVersion')||'',targetVersion=search.get('targetVersion')||'';
    const choices=(['name','email','phone'] as const).map(key=>search.get(key));
    if(!/^[1-9]\d*$/.test(sourceVersion)||!/^[1-9]\d*$/.test(targetVersion)||![sourceVersion,targetVersion].every(value=>Number.isSafeInteger(Number(value)))||choices.some(value=>value!=='source'&&value!=='retained'))throw new Response('Choose current enquiry fields before preparing a draft.',{status:400});
    const compared=await previewDuplicate(staff,params.id!,target,true);
    const current=await requireStaff(request),[source,retained]=await Promise.all([leadFor(current,params.id!),leadFor(current,target)]);
    if(!canManage(current))throw new Response('Management access required.',{status:403});
    if(!compared.fieldReview||compared.source.version!==Number(sourceVersion)||compared.retained.version!==Number(targetVersion)||source.version!==compared.source.version||retained.version!==compared.retained.version||master.anchorVersion!==source.version||!source.contactGroup||source.contactGroup!==master.group||source.contactGroup!==retained.contactGroup)throw new Response('The enquiries changed. Reopen the duplicate comparison.',{status:409});
    const fields=compared.fieldReview;
    suggestion={name:fields[choices[0] as 'source'|'retained'].name||'',email:fields[choices[1] as 'source'|'retained'].email||'',phone:fields[choices[2] as 'source'|'retained'].phone||'',target,targetVersion:retained.version};
  }
  return data({ ...linked, page,masterAvailable:contactMasterEnabled(),master,suggestion }, {
    headers: { "Cache-Control": "private, no-store" },
  });
}
export async function action({request,params}:ActionFunctionArgs){
 const staff=await requireStaff(request);sameOrigin(request);const form=await request.formData();
 try{await saveContactMaster(staff,params.id!,form);return {success:true,error:"",reload:false};}
 catch(error){if(error instanceof Response&&[400,409,503].includes(error.status))return data({success:false,error:await error.text(),reload:error.status!==400},{status:error.status});if(error instanceof Response)throw error;return data({success:false,error:"Contact correction was not confirmed. Reload and inspect before retrying.",reload:true},{status:503});}
}

export default function ContactProfile() {const displayDate=useStaffDate();
  const { anchor, total, enquiries, page,masterAvailable,master,suggestion } = useLoaderData<typeof loader>();
  const result=useActionData<typeof action>(),navigation=useNavigation(),busy=navigation.state!=="idle";
  return <>
    <Back to={`/admin/leads/${anchor.$id}`}>Back to enquiry</Back>
    <PageHeading eyebrow="CONFIRMED CONTACT" title={anchor.name} description={`${total} linked ${total === 1 ? "enquiry" : "enquiries"}`}/>
    {masterAvailable&&master&&<section className="crm-panel crm-padded">
      <h2>Shared contact profile</h2>
      <p>Current details for this confirmed contact. Original enquiries, consent, search records and message recipients stay unchanged.</p>
      {suggestion&&<p>Draft prepared from the compared enquiries. Review each value and enter a reason before saving.</p>}
      {result?.error&&<p role="alert">{result.error}</p>}{result?.success&&<p role="status">Shared contact correction saved.</p>}
      {result?.reload&&<p><a href={`/admin/leads/${anchor.$id}/contact`}>Reload current contact before another correction</a></p>}
      <Form method="post" className="crm-form" key={`${master.group}:${master.profile?.version??0}`}>
        <input type="hidden" name="group" value={master.group}/><input type="hidden" name="version" value={master.profile?.version??0}/><input type="hidden" name="anchorVersion" value={master.anchorVersion}/>
        {suggestion&&<><input type="hidden" name="comparisonTarget" value={suggestion.target}/><input type="hidden" name="comparisonTargetVersion" value={suggestion.targetVersion}/></>}
        <fieldset className="crm-form" style={{border:0,padding:0,margin:0,minWidth:0}} disabled={busy||Boolean(result?.reload)}>
          <label>Contact name<input name="name" required maxLength={200} defaultValue={suggestion?.name??master.profile?.name??anchor.name}/></label>
          <label>Contact email<input name="email" type="email" maxLength={254} defaultValue={suggestion?.email??master.profile?.email??anchor.email}/></label>
          <label>Contact phone<input name="phone" type="tel" maxLength={80} defaultValue={suggestion?.phone??master.profile?.phone??anchor.phone}/></label>
          <label>Correction reason<textarea name="reason" required maxLength={1000}/></label>
          <button className="crm-button" type="submit">{busy?"Saving…":"Save shared contact"}</button>
        </fieldset>
      </Form>
    </section>}
    <section className="crm-panel crm-padded">
      <h2>Contact details from this enquiry</h2>
      <dl className="crm-details">
        <div><dt>Email</dt><dd>{anchor.email ? <a href={`mailto:${anchor.email}`}>{anchor.email}</a> : "Not provided"}</dd></div>
        <div><dt>Phone</dt><dd>{anchor.phone || "Not provided"}</dd></div>
      </dl>
    </section>
    <section className="crm-panel crm-padded">
      <h2>Linked enquiries</h2>
      {enquiries.length ? <div className="crm-table-wrap"><table className="crm-table">
        <thead><tr><th>Enquiry</th><th>Service and destination</th><th>Stage</th><th>Counselor</th></tr></thead>
        <tbody>{enquiries.map(row => <tr key={row.$id}>
          <td><Link to={`/admin/leads/${row.$id}`}>{row.name}</Link><small>{displayDate(row.$createdAt)}</small></td>
          <td>{row.service}<small>{row.country || "To confirm"}</small></td>
          <td>{row.stage}</td><td>{row.counselor}</td>
        </tr>)}</tbody>
      </table></div> : <Empty title="No linked enquiries on this page">Go back to see earlier results.</Empty>}
      <div className="crm-pagination">
        {page > 1 && <Link to={`?page=${page - 1}`}>Previous page</Link>}
        {page < 10000 && page * 25 < total && <Link to={`?page=${page + 1}`}>Next page</Link>}
      </div>
    </section>
  </>;
}
