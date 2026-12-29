import { Link, useLoaderData } from "react-router";
import type { LoaderFunctionArgs } from "react-router";
import { requireStaff } from "./auth.server";
import { intakePeriod, operationalReport } from "./reports.server";
import { intakePeriods } from "./intake-period";
import { PageHeading, Empty } from "./ui";

export async function loader({ request }: LoaderFunctionArgs) {
  const refresh = () => requireStaff(request, true);
  return {documentReadinessAvailable:process.env.CRM_DOCUMENT_READINESS_REPORT_ENABLED==='true'&&process.env.CRM_CASE_CHECKLISTS_ENABLED==='true'&&process.env.CRM_DOCUMENT_VERSIONING_ENABLED==='true',applicationCohortsAvailable:process.env.CRM_APPLICATION_COHORTS_ENABLED==='true',cohortConversionAvailable:process.env.CRM_COHORT_CONVERSION_ENABLED==='true',stageAgeAvailable:process.env.CRM_STAGE_AGE_REPORT_ENABLED==='true',...await operationalReport(await refresh(), refresh, intakePeriod(new URL(request.url).searchParams.get("months"))),detailedExportAvailable:process.env.CRM_DETAILED_LEAD_EXPORT_ENABLED==="true",lostReasonReportAvailable:process.env.CRM_LEAD_QUALIFICATION_ENABLED==="true"&&process.env.CRM_LOST_REASON_REPORT_ENABLED==="true"};
}

export default function Reports() {
  const report = useLoaderData<typeof loader>();
  const counts = [["Leads counted", report.total], ["Unassigned", report.unassigned], ["Converted", report.converted]] as const;
  const sections = [["By stage", report.stages], ["By source", report.sources], ["By destination", report.countries]] as const;

  return <>
    <PageHeading eyebrow={report.teamScoped ? "TEAM INVENTORY" : "WORKSPACE INVENTORY"} title="Operational reports" description={report.teamScoped ? "Your team’s lead counts by stage, source and destination." : "Current lead counts by stage, source and destination."}>
      <div className="flex flex-wrap gap-2">
        {report.lostReasonReportAvailable&&<Link className="crm-button secondary" to="/admin/reports/lost-reasons">Lost reasons</Link>}
        <Link className="crm-button secondary" to={"/admin/reports/consultations?months="+report.intake.months.length}>Consultation tracking</Link>
        <Link className="crm-button secondary" to="/admin/reports/workload">Enquiry workload</Link>
        {report.documentReadinessAvailable&&<Link className="crm-button secondary" to="/admin/reports/document-readiness">Document checklist readiness</Link>}
        {report.applicationCohortsAvailable&&<Link className="crm-button secondary" to="/admin/reports/application-cohorts">Current application cohorts</Link>}
        {report.cohortConversionAvailable&&<Link className="crm-button secondary" to="/admin/reports/conversion">Current converted-stage cohorts</Link>}
        {report.stageAgeAvailable&&<Link className="crm-button secondary" to="/admin/reports/stage-age">Time in current stage</Link>}
        <Link className="crm-button secondary" to="/admin/reports/aged-enquiries">Enquiries not updated recently</Link>
        {!report.teamScoped&&<Link className="crm-button secondary" to="/admin/reports/follow-up-deadlines">Follow-up deadlines</Link>}
        {!report.truncated && <a className="crm-button" href="/admin/leads.csv">{report.teamScoped ? "Export team leads as CSV" : "Export leads as CSV"}</a>}
      </div>
    </PageHeading>
    {report.truncated && <p className="crm-alert" role="status">Counts cover the first 10,000 {report.teamScoped ? "team enquiries" : "leads"} by record ID. This inventory is incomplete. Lead and intake exports are unavailable above this limit.</p>}
    <div className="crm-stats">
      {counts.map(([label, value]) => <div className="crm-stat" key={label}><p>{label}</p><strong>{value.toLocaleString("en-GB")}</strong></div>)}
    </div>
    {report.detailedExportAvailable&&!report.teamScoped&&!report.truncated&&<section className="crm-panel crm-padded"><h2>Detailed lead record export</h2><p>Exports all {report.total.toLocaleString("en-GB")} accessible lead records, including their saved source details. Saved details are included as JSON; valid imported Espo fields also have separate columns. Linked tasks, applications, notes and files are not included. The download is limited to 20 MB and 10,000 records.</p><a className="crm-button secondary" href="/admin/leads.csv?view=detailed">Download detailed lead records</a></section>}
    {report.connection&&<section className="crm-panel crm-padded"><h2>Recorded connections</h2><p>These counts cover explicit successful contacts recorded after this feature was enabled. Missing records include older enquiries with unknown contact history.</p><div className="crm-stats"><div className="crm-stat"><p>Recorded</p><strong>{report.connection.recorded.toLocaleString("en-GB")}</strong></div><div className="crm-stat"><p>Not recorded / unknown</p><strong>{report.connection.unknown.toLocaleString("en-GB")}</strong></div><div className="crm-stat"><p>Needs review</p><strong>{report.connection.invalid.toLocaleString("en-GB")}</strong></div><div className="crm-stat"><p>Average time to recorded connection</p><strong>{report.connection.averageHours===null?"—":`${report.connection.averageHours.toLocaleString("en-GB",{maximumFractionDigits:1})} hours`}</strong></div></div><p>Average uses {report.connection.timed.toLocaleString("en-GB")} recorded {report.connection.timed===1?"connection":"connections"}; {report.connection.invalidTiming.toLocaleString("en-GB")} excluded for invalid dates. It measures elapsed time from enquiry creation to logging, not working hours or the actual time of contact. Older contact history may be missing.</p></section>}
    <section className="crm-panel crm-padded"><h2>New enquiries by month and source</h2><p>Creation month in UTC, including the current partial month. The source is the current value on each enquiry; later edits can change these counts. {report.intake.invalidCreationDates.toLocaleString("en-GB")} records have an invalid creation date and {report.intake.futureCreationDates.toLocaleString("en-GB")} have a future creation date; both are excluded.</p><nav aria-label="Intake reporting period" className="flex flex-wrap gap-2">{intakePeriods.map(period=><Link key={period} className="crm-button secondary" aria-current={report.intake.months.length===period?"page":undefined} to={`?months=${period}`}>{period} months</Link>)}</nav>{!report.truncated&&<a className="crm-button secondary" href={`/admin/intake.csv?months=${report.intake.months.length}`}>Export intake report as CSV</a>}{report.intake.months.map(month=><details key={month.month}><summary>{month.month} · {month.total.toLocaleString("en-GB")} enquiries</summary>{month.sources.rows.map(([source,count])=><div className="crm-list-row" key={source}><strong className="flex-1">{source}</strong><span>{count.toLocaleString("en-GB")}</span></div>)}{month.sources.remainder>0&&<div className="crm-list-row"><strong className="flex-1">Remaining sources</strong><span>{month.sources.remainder.toLocaleString("en-GB")}</span></div>}</details>)}</section>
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
