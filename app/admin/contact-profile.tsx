import {useStaffDate} from "./display-timezone";
import { Form,Link, data, useActionData,useLoaderData,useNavigation } from "react-router";
import type { ActionFunctionArgs,LoaderFunctionArgs } from "react-router";
import { requireStaff,sameOrigin } from "./auth.server";
import {contactMasterEnabled,contactMasterFor,saveContactMaster} from "./contact-master.server";
import { linkedContactProfile, queuePage } from "./crm.server";
import { Back, Empty, PageHeading } from "./ui";

export async function loader({ request, params }: LoaderFunctionArgs) {
  const staff = await requireStaff(request);
  const page = queuePage(new URL(request.url).searchParams.get("page"));
  return data({ ...await linkedContactProfile(staff, params.id!, page), page,masterAvailable:contactMasterEnabled(),master:await contactMasterFor(staff,params.id!) }, {
    headers: { "Cache-Control": "private, no-store" },
  });
}
export async function action({request,params}:ActionFunctionArgs){
 const staff=await requireStaff(request);sameOrigin(request);const form=await request.formData();
 try{await saveContactMaster(staff,params.id!,form);return {success:true,error:"",reload:false};}
 catch(error){if(error instanceof Response&&[400,409,503].includes(error.status))return data({success:false,error:await error.text(),reload:error.status!==400},{status:error.status});if(error instanceof Response)throw error;return data({success:false,error:"Contact correction was not confirmed. Reload and inspect before retrying.",reload:true},{status:503});}
}

export default function ContactProfile() {const displayDate=useStaffDate();
  const { anchor, total, enquiries, page,masterAvailable,master } = useLoaderData<typeof loader>();
  const result=useActionData<typeof action>(),navigation=useNavigation(),busy=navigation.state!=="idle";
  return <>
    <Back to={`/admin/leads/${anchor.$id}`}>Back to enquiry</Back>
    <PageHeading eyebrow="CONFIRMED CONTACT" title={anchor.name} description={`${total} linked ${total === 1 ? "enquiry" : "enquiries"}`}/>
    {masterAvailable&&master&&<section className="crm-panel crm-padded">
      <h2>Shared contact profile</h2>
      <p>Current details for this confirmed contact. Original enquiries, consent, search records and message recipients stay unchanged.</p>
      {result?.error&&<p role="alert">{result.error}</p>}{result?.success&&<p role="status">Shared contact correction saved.</p>}
      {result?.reload&&<p><a href={`/admin/leads/${anchor.$id}/contact`}>Reload current contact before another correction</a></p>}
      <Form method="post" className="crm-form" key={`${master.group}:${master.profile?.version??0}`}>
        <input type="hidden" name="group" value={master.group}/><input type="hidden" name="version" value={master.profile?.version??0}/><input type="hidden" name="anchorVersion" value={master.anchorVersion}/>
        <fieldset className="crm-form" style={{border:0,padding:0,margin:0,minWidth:0}} disabled={busy||Boolean(result?.reload)}>
          <label>Contact name<input name="name" required maxLength={200} defaultValue={master.profile?.name??anchor.name}/></label>
          <label>Contact email<input name="email" type="email" maxLength={254} defaultValue={master.profile?.email??anchor.email}/></label>
          <label>Contact phone<input name="phone" type="tel" maxLength={80} defaultValue={master.profile?.phone??anchor.phone}/></label>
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
