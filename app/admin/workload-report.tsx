import { Link, useLoaderData } from "react-router";
import type { LoaderFunctionArgs } from "react-router";
import {requireStaff} from "./auth.server";
import {workloadReport} from "./reports.server";
import {PageHeading} from "./ui";

export async function loader({request}:LoaderFunctionArgs){const refresh=()=>requireStaff(request,true);return workloadReport(await refresh(),refresh);}
export default function WorkloadReport(){
 const report=useLoaderData<typeof loader>();
 return <><PageHeading eyebrow="CURRENT ASSIGNMENTS" title="Enquiry workload" description={report.teamScoped?"Current assignments for your team.":"Current assignments across the workspace."}><Link className="crm-button secondary" to="/admin/reports">Back to reports</Link></PageHeading>
 <section className="crm-panel crm-padded"><p>Counts use each enquiry’s current owner. Converted, lost, not eligible and archived enquiries are excluded; this is not historical performance or a count of follow-up tasks.</p>
 {report.truncated&&<p role="status">Counts cover only the first 10,000 enquiries by record ID and may be incomplete.</p>}
 <p>{report.active.toLocaleString("en-GB")} open enquiries · <Link to="/admin/reports/workload/enquiries?owner=-">{report.unassigned.toLocaleString("en-GB")} unassigned</Link> · {report.invalidStage.toLocaleString("en-GB")} with an unknown stage excluded</p>
 {!report.rows.length&&<p>No assigned open enquiries.</p>}{report.rows.map(row=><div className="crm-list-row" key={row.id}><strong className="flex-1">{row.name}{!row.active?" · inactive or unavailable":""}</strong><span>{row.total.toLocaleString("en-GB")}</span>{/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(row.id)&&<Link to={`/admin/reports/workload/enquiries?owner=${encodeURIComponent(row.id)}`} aria-label={`View enquiries for ${row.name}`}>View enquiries</Link>}</div>)}{report.remainder>0&&<p>{report.remainder.toLocaleString("en-GB")} open enquiries belong to other assignees.</p>}
 </section></>;
}
