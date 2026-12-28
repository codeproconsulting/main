import type {TaskPlace, TaskNavigation} from "./task-place";
import type {LeadPlace, LeadNavigation} from "./lead-continuity";
import {StaffTimezoneProvider} from "./display-timezone";
import {useEffect, useRef, useState} from "react";
import { Form, NavLink, Outlet, useLoaderData, useRouteError, isRouteErrorResponse, useLocation } from "react-router";
import type { LoaderFunctionArgs } from "react-router";
import { Menu, FileSpreadsheet, Globe, Clock, CalendarCheck, Wallet, Smartphone, LayoutDashboard, UsersRound, ListTodo, Newspaper, LogOut, ArrowUpRight, Settings2, CalendarDays, BriefcaseBusiness, Bell, Image, ChartNoAxesCombined } from "lucide-react";
import { requireStaff } from "./auth.server";
import { WorkspaceBrand } from "./ui";
import { canEditContent, canUseCRM, isRestrictedManager } from "./domain";
export async function loader({ request }: LoaderFunctionArgs) { return { staff: await requireStaff(request, true),csvReviewAvailable:process.env.CRM_CSV_REVIEW_ENABLED==="true",personalConsultationsAvailable:process.env.CRM_PERSONAL_CONSULTATIONS_ENABLED==="true",availabilityAvailable:process.env.CRM_COUNSELOR_AVAILABILITY_ENABLED==="true",timezoneAvailable:process.env.CRM_STAFF_TIMEZONE_ENABLED==="true",teamCaseReviewAvailable:process.env.CRM_TEAM_CASE_REVIEW_ENABLED==="true"&&process.env.CRM_CASE_REMINDER_OFFSETS_ENABLED==="true" }; }
export function meta() { return [{ title: "Workspace | ProConsulting" }, { name: "robots", content: "noindex, nofollow" }]; }
export function headers() { return { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow", "Referrer-Policy": "same-origin" }; }
function workspaceArea(pathname: string) {
 const section = pathname.split('/')[2] || '';
 const names: Record<string,string> = {'staff-app':'Staff for Android','enquiry-reminders':'Enquiry reminders',leads:'Enquiries',tasks:'Follow-ups',applications:'Applications',appointments:'Appointments',notifications:'Reminders',reports:'Reports',blogs:'Blog studio',media:'Media library',finance:'Finance','finance-year':'Finance','payment-recovery':'Finance',team:'Team & access',settings:'Settings',availability:'Availability',timezone:'Display timezone','csv-review':'Lead CSV review',pipeline:'Pipeline','claim-queue':'Available enquiries','my-consultations':'My consultations'};
 return names[section] || (section ? 'Workspace' : 'Overview');
}
function WorkspaceOutlet() {
 const [place,remember]=useState<LeadPlace>();
 const [taskPlace,rememberTask]=useState<TaskPlace>();
 const {pathname, search}=useLocation();
 useEffect(()=>{
   if(!place)return;
   const sameTasks=pathname==="/admin/tasks" && new URLSearchParams(search).get("leadId")===place.id;
   const sameReminder=pathname==="/admin/enquiry-reminders/"+place.id;
   if(!sameTasks && !sameReminder && pathname!=="/admin/leads" && pathname!=="/admin/leads/"+place.id && !pathname.startsWith("/admin/leads/"+place.id+"/"))remember(undefined);
 },[pathname,search,place]);
 return <Outlet context={{place,remember,taskPlace,rememberTask} satisfies LeadNavigation & TaskNavigation}/>;
}
export default function Layout() {
 const { staff, csvReviewAvailable, personalConsultationsAvailable,timezoneAvailable,availabilityAvailable,teamCaseReviewAvailable } = useLoaderData<typeof loader>();
 const { pathname } = useLocation();
 const currentArea = workspaceArea(pathname);
 const [navigationOpen, setNavigationOpen] = useState(true);
 const [workspaceReady, setWorkspaceReady] = useState(false);
 const pendingNavigation = useRef<string | null>(null);
 useEffect(() => {
  if (pendingNavigation.current === pathname) {
   document.getElementById("crm-main-content")?.focus();
  }
  // Any route change supersedes a previous compact-menu selection, including
  // one cancelled by a dirty-form blocker and followed by a different route.
  pendingNavigation.current = null;
 }, [pathname]);
 useEffect(() => {
  const media = window.matchMedia("(max-width: 900px)");
  const update = () => setNavigationOpen(!media.matches);
  update();
  media.addEventListener("change", update);
  // Server-rendered controls are visible before their client handlers are attached.
  setWorkspaceReady(true);
  return () => media.removeEventListener("change", update);
 }, []);
 return <div className="crm-shell" data-workspace-ready={workspaceReady || undefined}><a className="crm-skip" href="#crm-main-content">Skip to content</a><aside className="crm-sidebar"><NavLink to={isRestrictedManager(staff) ? "/admin/leads" : "/admin"} className="crm-brand"><WorkspaceBrand/></NavLink><details className="crm-navigation" open={navigationOpen} onToggle={event => setNavigationOpen(event.currentTarget.open)} onKeyDown={event => { if (event.key === "Escape" && event.currentTarget.open && window.matchMedia("(max-width: 900px)").matches) { event.preventDefault(); setNavigationOpen(false); event.currentTarget.querySelector("summary")?.focus(); } }}><summary aria-label="Workspace navigation"><Menu size={18} aria-hidden="true"/>Menu</summary><nav aria-label="Workspace" onClick={event => { if (window.matchMedia("(max-width: 900px)").matches && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) { const link = (event.target as Element).closest("a"); if (!link) return; const href = link.getAttribute("href"); if (href && href.startsWith("/admin") && !href.startsWith("//")) { const target = new URL(href, window.location.origin); pendingNavigation.current = target.pathname !== pathname ? target.pathname : null; } setNavigationOpen(false); event.currentTarget.parentElement?.querySelector("summary")?.focus(); } }}><section aria-labelledby="crm-nav-work"><h2 id="crm-nav-work" className="crm-nav-group-title">Work</h2>
 {!isRestrictedManager(staff)&&<NavLink end to="/admin"><LayoutDashboard size={18}/>Overview</NavLink>}
 {(canUseCRM(staff)||isRestrictedManager(staff))&&<><NavLink to="/admin/leads"><UsersRound size={18}/>Leads & enquiries</NavLink><NavLink to="/admin/tasks" className={pathname.startsWith("/admin/enquiry-reminders")?"active":undefined}><ListTodo size={18}/>{isRestrictedManager(staff)?"Follow-ups":"My follow-ups"}</NavLink><NavLink to="/admin/applications"><BriefcaseBusiness size={18}/>Applications & cases</NavLink><NavLink to="/admin/appointments"><CalendarDays size={18}/>Appointments</NavLink>{(!isRestrictedManager(staff)||teamCaseReviewAvailable)&&<NavLink to="/admin/notifications"><Bell size={18}/>{isRestrictedManager(staff)?"Review reminders":"Reminders"}</NavLink>}{!isRestrictedManager(staff)&&personalConsultationsAvailable&&staff.role==="counselor"&&<NavLink to="/admin/my-consultations"><Globe size={18}/>My consultations</NavLink>}</>}
 </section>
 {(isRestrictedManager(staff)||["owner","admin","manager"].includes(staff.role))&&<section aria-labelledby="crm-nav-operations"><h2 id="crm-nav-operations" className="crm-nav-group-title">Operations</h2><NavLink to="/admin/reports"><ChartNoAxesCombined size={18}/>Reports</NavLink>{!isRestrictedManager(staff)&&staff.role==="owner"&&<NavLink to="/admin/finance"><Wallet size={18}/>Finance</NavLink>}</section>}
 {!isRestrictedManager(staff)&&canEditContent(staff)&&<section aria-labelledby="crm-nav-content"><h2 id="crm-nav-content" className="crm-nav-group-title">Content</h2><NavLink to="/admin/blogs"><Newspaper size={18}/>Blog studio</NavLink><NavLink to="/admin/media"><Image size={18}/>Media library</NavLink></section>}
 <section aria-labelledby="crm-nav-settings"><h2 id="crm-nav-settings" className="crm-nav-group-title">Settings</h2>{!isRestrictedManager(staff)&&csvReviewAvailable&&["owner","admin"].includes(staff.role)&&<NavLink to="/admin/csv-review"><FileSpreadsheet size={18}/>Review lead CSV</NavLink>}{!isRestrictedManager(staff)&&["owner","admin"].includes(staff.role)&&<NavLink to="/admin/team"><UsersRound size={18}/>Team & access</NavLink>}{timezoneAvailable&&<NavLink to="/admin/timezone"><Clock size={18}/>Display timezone</NavLink>}{!isRestrictedManager(staff)&&availabilityAvailable&&canUseCRM(staff)&&<NavLink to="/admin/availability"><CalendarCheck size={18}/>My availability</NavLink>}{!isRestrictedManager(staff)&&<NavLink to="/admin/settings"><Settings2 size={18}/>Workspace setup</NavLink>}<NavLink to="/admin/staff-app"><Smartphone size={18}/>Staff for Android</NavLink></section></nav></details><div className="crm-sidebar-bottom"><a href="https://proconsulting.uk" target="_blank" rel="noreferrer">Visit website <ArrowUpRight size={15}/></a><div className="crm-profile"><span>{staff.name.slice(0,2).toUpperCase()}</span><div><strong>{staff.name}</strong><small>{staff.role}</small></div><Form method="post" action="/admin/logout"><button title="Sign out" aria-label="Sign out"><LogOut size={17}/></button></Form></div></div></aside><div className="crm-main"><header className="crm-topbar"><span>Workspace <span className="crm-muted">/ {currentArea}</span></span><span className="crm-topbar-role">{staff.role} workspace</span></header><main id="crm-main-content" tabIndex={-1} className="crm-content"><StaffTimezoneProvider timezone={staff.displayTimezone}><WorkspaceOutlet key={JSON.stringify([staff.$id,staff.role,staff.managerScope,staff.teamId])}/></StaffTimezoneProvider></main><footer className="crm-footer">PROCONSULTING WORKSPACE <span>Main enquiry, follow-up and appointment times: {staff.displayTimezone||"Asia/Karachi"}; other screens may use Asia/Karachi</span></footer></div></div>;
}
export function ErrorBoundary() { const error = useRouteError(); return <main id="crm-main-content" tabIndex={-1} className="crm-content crm-error"><h1>{isRouteErrorResponse(error) ? `${error.status} · ${error.status === 403 ? "Access restricted" : "Unable to complete this request"}` : "Workspace temporarily unavailable"}</h1><p>{isRouteErrorResponse(error) && typeof error.data === "string" ? error.data : "Please retry. If this continues, contact your administrator."}</p><a href="/admin">Return to workspace</a></main>; }
