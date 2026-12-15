import { Form, Link, useLoaderData } from "react-router";
import type { LoaderFunctionArgs } from "react-router";
import { requireStaff } from "./auth.server";
import { consultationPageSize, consultationReport, consultationSummary, exportConsultationSummary } from "./consultations.server";
import { Back, Empty, PageHeading } from "./ui";

export async function loader({ request }: LoaderFunctionArgs) {
  const params=new URL(request.url).searchParams,refresh=()=>requireStaff(request,true),staff=await refresh(),available=process.env.CRM_CONSULTATION_SUMMARY_ENABLED==="true";
  if(available&&params.get("export")==="1")return await exportConsultationSummary(staff,params,refresh);
  const report=await consultationReport(staff,params);
  return {...report,pageSize:consultationPageSize,summaryAvailable:available,summary:available&&params.get("summary")==="1"?await consultationSummary(staff,params,refresh):null};
}

export default function ConsultationReport() {
  const { history, total, page, destination, counselor, people, pageSize, from, through, teamScoped, after, next, incomplete, summaryAvailable, summary } = useLoaderData<typeof loader>();
  const pageUrl = (more: Record<string,string>) => `?${new URLSearchParams({ destination, counselor, from, through, ...more })}`;
  return <>{incomplete&&<p className="crm-alert">Some team results may be missing because access changed while loading. Refresh to check again.</p>}
    <Back to="/admin/reports">Operational reports</Back>
    <PageHeading eyebrow="COMPLETED CONSULTATIONS" title="Consultation tracking" description="Find who consulted with each customer and which destination they discussed." />
    <section className="crm-panel">
      <Form method="get" className="crm-filters" key={`${destination}:${counselor}:${from}:${through}`}>
        <div className="crm-search"><input name="destination" aria-label="Filter by destination" placeholder="Destination, e.g. Germany" maxLength={100} defaultValue={destination} /></div>
        <select name="counselor" aria-label="Filter by counselor" defaultValue={counselor}>
          <option value="">All counselors</option>
          {people.map(person => <option key={person.id} value={person.id}>{person.name}</option>)}
        </select>
        <label>From <input name="from" type="date" defaultValue={from}/></label>
        <label>Through <input name="through" type="date" defaultValue={through}/></label>
        <button className="crm-button secondary">Apply filters</button>
      </Form>
      {summaryAvailable&&<p><Link className="crm-button secondary" to={pageUrl({summary:"1"})}>Summarize by counselor and destination</Link></p>}
      {summary&&<section className="crm-padded"><h2>Consultation summary</h2>{!summary.truncated&&<p><a className="crm-button secondary" href={pageUrl({export:"1"})}>Download summary CSV</a></p>}<p>{summary.matched} matching consultations in a live scan.{summary.scanned!==undefined?` Scanned ${summary.scanned} records.`:""}{summary.truncated?" Scan limited to 10,000 records; totals are incomplete.":""}{summary.otherGroups?` ${summary.otherGroups} additional groups are not shown.`:""}</p><div className="crm-table-wrap"><table className="crm-table"><thead><tr><th>Counselor</th><th>Destination</th><th>Consultations</th></tr></thead><tbody>{summary.rows.map((row,index)=><tr key={index}><td>{row.counselor}</td><td>{row.destination}</td><td><Link aria-label={`View ${row.count} ${row.destination} consultations with ${row.counselor}`}
         to={pageUrl({destination:row.destination,counselor:row.counselorId})}>{row.count} · View sessions</Link></td></tr>)}</tbody></table></div></section>}
      <div className="crm-table-wrap"><table className="crm-table">
        <thead><tr><th>Date</th><th>Customer enquiry</th><th>Counselor</th><th>Destination</th></tr></thead>
        <tbody>{history.map(row => <tr key={row.$id}>
          <td>{row.heldOn}</td>
          <td>{row.leadName ? <Link to={`/admin/leads/${row.leadId}/consultations`}>{row.leadName}</Link> : "Enquiry unavailable"}</td>
          <td>{row.counselorName}</td><td>{row.destination}</td>
        </tr>)}</tbody>
      </table></div>
      {!history.length && <Empty title="No matching consultations">Try another counselor or destination.</Empty>}
      {teamScoped ? <nav className="crm-pagination" aria-label="Consultation pages">
        {after && <Link to={pageUrl({})}>First page</Link>}
        {next && <Link to={pageUrl({after:next})}>Next</Link>}
      </nav> : <div className="crm-pagination"><span>{total} consultations · Page {page}</span><div>
        {page > 1 && <Link to={pageUrl({page:String(page - 1)})}>Previous</Link>}{" "}
        {page < 10_000 && page * pageSize < total && <Link to={pageUrl({page:String(page + 1)})}>Next</Link>}
      </div></div>}
    </section>
  </>;
}
