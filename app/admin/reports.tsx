import { Link, useLoaderData } from "react-router";
import type { LoaderFunctionArgs } from "react-router";
import { requireStaff } from "./auth.server";
import { operationalReport } from "./reports.server";
import { PageHeading, Empty } from "./ui";

export async function loader({ request }: LoaderFunctionArgs) {
  const refresh = () => requireStaff(request, true);
  return operationalReport(await refresh(), refresh);
}

export default function Reports() {
  const report = useLoaderData<typeof loader>();
  const counts = [["Leads counted", report.total], ["Unassigned", report.unassigned], ["Converted", report.converted]] as const;
  const sections = [["By stage", report.stages], ["By source", report.sources], ["By destination", report.countries]] as const;

  return <>
    <PageHeading eyebrow="LEAD INVENTORY" title="Operational reports" description={report.teamScoped ? "Your team’s lead counts by stage, source and destination." : "Current lead counts by stage, source and destination."}>
      <div className="flex flex-wrap gap-2">
        <Link className="crm-button secondary" to="/admin/reports/consultations">Consultation tracking</Link>
        {!report.truncated && <a className="crm-button" href="/admin/leads.csv">{report.teamScoped ? "Export team leads as CSV" : "Export leads as CSV"}</a>}
      </div>
    </PageHeading>
    {report.truncated && <p className="crm-alert" role="status">Counts cover the first 10,000 {report.teamScoped ? "team enquiries" : "leads"} by record ID. CSV export is unavailable above this limit.</p>}
    <div className="crm-stats">
      {counts.map(([label, value]) => <div className="crm-stat" key={label}><p>{label}</p><strong>{value.toLocaleString("en-GB")}</strong></div>)}
    </div>
    {report.connection&&<section className="crm-panel crm-padded"><h2>Recorded connections</h2><p>These counts cover explicit successful contacts recorded after this feature was enabled. Missing records include older enquiries with unknown contact history.</p><div className="crm-stats"><div className="crm-stat"><p>Recorded</p><strong>{report.connection.recorded.toLocaleString("en-GB")}</strong></div><div className="crm-stat"><p>Not recorded / unknown</p><strong>{report.connection.unknown.toLocaleString("en-GB")}</strong></div><div className="crm-stat"><p>Needs review</p><strong>{report.connection.invalid.toLocaleString("en-GB")}</strong></div><div className="crm-stat"><p>Average time to recorded connection</p><strong>{report.connection.averageHours===null?"—":`${report.connection.averageHours.toLocaleString("en-GB",{maximumFractionDigits:1})} hours`}</strong></div></div><p>Average uses {report.connection.timed.toLocaleString("en-GB")} recorded {report.connection.timed===1?"connection":"connections"}; {report.connection.invalidTiming.toLocaleString("en-GB")} excluded for invalid dates. It measures elapsed time from enquiry creation to logging, not working hours or the actual time of contact. Older contact history may be missing.</p></section>}
    <div className="crm-two-col">
      {sections.map(([label, section]) => <section className="crm-panel crm-padded" key={label}>
        <h2>{label}</h2>
        {!section.rows.length && <Empty title="No data yet">Saved enquiries will populate this report.</Empty>}
        {section.rows.map(([name, count]) => <div className="crm-list-row" key={name}><strong className="flex-1">{name}</strong><span>{count}</span></div>)}
        {section.remainder > 0 && <div className="crm-list-row"><strong className="flex-1">Remaining groups</strong><span>{section.remainder}</span></div>}
      </section>)}
    </div>
  </>;
}
