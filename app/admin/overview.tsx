import {editorialDesk} from './editorial-desk.server';
import {PublishingDesk} from './publishing-desk';
import {executiveReport} from './executive.server';
import {Executive} from './executive';
import {useStaffDate} from "./display-timezone";
import { redirect, Link, useLoaderData } from "react-router";
import type { LoaderFunctionArgs } from "react-router";
import { ArrowUpRight, UsersRound, Clock3, CheckCheck, BookOpen } from "lucide-react";
import { requireStaff } from "./auth.server";
import { leadsFor, taskPage } from "./crm.server";
import { taskTotals } from "./task-totals.server";
import {enquiryReminderSummary} from "./enquiry-reminders.server";
import {reminderWindows,reminderLabels} from "./enquiry-reminder";
import {unreadReminderSummary} from "./notifications.server";
import { canEditContent, canUseCRM, isRestrictedManager } from "./domain";
import { listDocuments, query } from "~/lib/appwrite.server";
import { Badge, Empty, PageHeading } from "./ui";
export const headers=()=>({'Cache-Control':'private, no-store'});
export async function loader({ request }: LoaderFunctionArgs) {
 const staff = await requireStaff(request, true);
 if (isRestrictedManager(staff)) return redirect("/admin/leads");
 const editorial=!canUseCRM(staff)&&canEditContent(staff)?await editorialDesk(staff,()=>requireStaff(request),'web'):undefined;
 const dueEnabled=canUseCRM(staff)&&process.env.CRM_TASK_DUE_FILTER_ENABLED==="true";
 const [leads,tasks,posts,enquiryReminders,counts] = await Promise.all([canUseCRM(staff) ? leadsFor(staff) : null, canUseCRM(staff) ? taskPage(staff,1,dueEnabled?25:100) : {records:[],hasMore:false}, canEditContent(staff)&&!editorial ? listDocuments("posts", [query("select",undefined,["$id"]),query("limit", undefined, [1])]) : null, canUseCRM(staff) ? enquiryReminderSummary(staff).catch(()=>null) : undefined, dueEnabled ? taskTotals(staff) : undefined]);
 const reminders=canUseCRM(staff)&&process.env.CRM_REMINDER_SUMMARY_ENABLED==="true"?await unreadReminderSummary(staff).catch(()=>null):undefined;
 const executive=staff.role==='owner'||staff.role==='admin'?
   await executiveReport(staff,()=>requireStaff(request),new URL(request.url).searchParams.get('period')==='month'?'month':'today'):undefined;
 return { editorial, executive, enquiryReminders, counts, documentExpiryAvailable:canUseCRM(staff)&&process.env.CRM_DOCUMENT_EXPIRY_REVIEW_ENABLED==="true"&&process.env.CRM_DOCUMENT_VERSIONING_ENABLED==="true", staff, leads: leads?.documents ?? [], total: leads?.total ?? 0, tasks:tasks.records, tasksHaveMore:tasks.hasMore, postCount: posts?.total ?? 0, reminders };
}
export default function Overview() {const displayDate=useStaffDate();
 const { editorial, executive, staff, leads, total, tasks, tasksHaveMore, postCount, reminders, enquiryReminders, counts, documentExpiryAvailable } = useLoaderData<typeof loader>();
 if(editorial)return <PublishingDesk report={editorial}/>;
 const cutoff=counts?Date.parse(counts.asOf):Date.now();
 const overdue=tasks.filter(t=>Date.parse(t.dueAt)<=cutoff);
 const coverage=tasksHaveMore?"First page only · more follow-ups available":"";
 const cards = [...(canUseCRM(staff) ? [...(!executive?[{label:"Leads in your scope", value:total, icon:UsersRound, detail:"Across all stages"}]:[]),...(!counts?[{label:"Open follow-ups",value:tasks.length,icon:CheckCheck,detail:coverage||"Current open follow-ups"},{label:"Overdue follow-ups",value:overdue.length,icon:Clock3,detail:coverage||"Needs your attention"}]:[])] : []), ...(canEditContent(staff) ? [{label:"Blog posts",value:postCount,icon:BookOpen,detail:"Your content library"}] : [])];
 return <>
  {executive ? <Executive report={executive} /> : <PageHeading eyebrow="Workspace" title="Overview" description="Your enquiries, follow-ups and reminders."/>}
  {documentExpiryAvailable && <p><Link to="/admin/document-expiry">Review document expiry</Link></p>}
  <div className="crm-overview-content">
  {canUseCRM(staff) ? <div className={`crm-overview-grid${reminders === undefined ? " crm-overview-no-reminders" : ""}`}>
   <section className="crm-panel crm-overview-work" aria-labelledby="overview-followups"><div className="crm-panel-heading"><div><h2 id="overview-followups">Next follow-ups</h2><p>{counts?(counts.scope==="mine"?"My tasks":"All assignees")+" · "+displayDate(counts.asOf):"Open follow-ups from your current list"+(tasksHaveMore?" · More available":"")}</p></div><Link to="/admin/tasks">View follow-ups <ArrowUpRight size={16} aria-hidden="true"/></Link></div>
    {counts&&<><nav className="task-window-links" aria-label="Follow-up totals">
      {([["all","All open",counts.open],["overdue","Overdue",counts.overdue],["next-day","Next 24 hours",counts.nextDay]] as const).map(([value,label,count])=>
        <Link key={value} to={value==="all"?"/admin/tasks":"/admin/tasks?"+new URLSearchParams({due:value,asOf:counts.asOf})}>
          <strong>{count}{counts.partial?"+":""}</strong><span>{label}</span>
        </Link>)}
    </nav>{counts.partial&&<p className="crm-muted">Minimum counts from a limited scan. Open the queue for all pages.</p>}</>}
    {counts===null&&<p className="crm-muted" role="status">Full counts unavailable. Showing the current page.</p>}
    {tasks.length ? <div className="crm-list">{tasks.slice(0,5).map(t=><Link className="crm-task-row" to={t.delegatedFrom&&t.owner===staff.$id?"/admin/tasks":`/admin/leads/${t.leadId}`} key={t.$id}><span className="crm-overview-time">{displayDate(t.dueAt)}</span><strong>{t.title}</strong>{Date.parse(t.dueAt)<=cutoff && <Badge tone="danger">Overdue</Badge>}</Link>)}</div> : tasksHaveMore ? <p className="crm-muted">No visible follow-ups on this page. <Link to="/admin/tasks?page=2">Check the next page</Link></p> : <Empty title="No open follow-ups">Open follow-ups in your scope will appear here.</Empty>}
    {enquiryReminders!==undefined&&<div className="overview-enquiry-reminders">
      <h3>Enquiry reminders</h3>
      {enquiryReminders?<><p className="crm-muted">{enquiryReminders.scope==="all"?"Everyone":"Mine"} · {displayDate(enquiryReminders.asOf)} · Pakistan office day</p>
        <nav aria-label="Enquiry reminders">{reminderWindows.map(window=>
          <Link key={window} to={"/admin/enquiry-reminders?"+new URLSearchParams({window,scope:enquiryReminders.scope})}>
            <span>{reminderLabels[window]}</span><strong>{enquiryReminders.counts[window].toLocaleString("en-GB")}</strong>
          </Link>)}</nav></>:<Link to="/admin/enquiry-reminders">Counts unavailable · Open reminders</Link>}
    </div>}
   </section>
   {reminders!==undefined && <section className="crm-panel crm-padded crm-overview-reminders" aria-labelledby="overview-reminders"><h2 id="overview-reminders">Unread reminders</h2>{reminders?<p>{reminders.partial?"At least ":""}{reminders.unread} current unread {reminders.unread === 1 ? "reminder" : "reminders"}{reminders.partial?" in the first 100 stored notices":""}.</p>:<p>Reminder count is unavailable. Open the inbox to check.</p>}<Link to="/admin/notifications">Open reminders</Link></section>}
   <section className="crm-panel crm-overview-recent" aria-labelledby="overview-recent"><div className="crm-panel-heading"><div><h2 id="overview-recent">Recent enquiries</h2><p>Enquiries in your current scope.</p></div><Link to="/admin/leads">View enquiries <ArrowUpRight size={16} aria-hidden="true"/></Link></div>{leads.length ? <div className="crm-list">{leads.slice(0,6).map(l=><Link key={l.$id} to={`/admin/leads/${l.$id}`} className="crm-list-row"><span className="crm-avatar" aria-hidden="true">{l.name.slice(0,2).toUpperCase()}</span><div><strong>{l.name}</strong><small>{l.country || l.service} · {displayDate(l.$createdAt)}</small></div><Badge>{l.stage}</Badge></Link>)}</div> : <Empty title="No enquiries in this view">Enquiries in your scope will appear here.</Empty>}</section>
  </div> : <section className="crm-panel crm-padded"><h2>Your publishing workspace</h2><p>Open the blog studio to create and review articles.</p><Link to="/admin/blogs">Open blog studio</Link></section>}
  <div className="crm-stats" aria-label="Workspace summary">{cards.map(c=><article className="crm-stat" key={c.label}><div><p>{c.label}</p><c.icon size={19} aria-hidden="true"/></div><strong>{tasksHaveMore&&["Open follow-ups","Overdue follow-ups"].includes(c.label)?"At least ":""}{c.value}</strong><small>{c.detail}</small></article>)}</div>
  </div>
 </>;
}
