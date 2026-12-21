import {parseRoutingSpecialties} from './routing-specialties';
import {routingStaff,saveRoutingSpecialties} from './lead-routing.server';
import {permissionFilteredLeads} from './permission-filter.server';
import {communicationReviewFilters,communicationReviewLabels} from './communication-review-domain';
import {savedFilters,type SavedFilters} from "./lead-view-filters";
import {intakeLeadsFor} from "./intake-leads.server";
import {useStaffDate} from "./display-timezone";
import {taggedLeadsFor} from './tagged-leads.server';
import {leadTeamFilterOptions} from "./lead-team-filter.server";
import { randomUUID } from "node:crypto";
import { useState } from "react";
import { Form, Link, data, redirect, useActionData, useLoaderData } from "react-router";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { Search, ArrowUpRight } from "lucide-react";
import { leadServices } from "~/lib/lead-contact";
import { requireStaff, sameOrigin } from "./auth.server";
import { bulkLeadLimit, canManage, canUseCRM, isRestrictedManager, priorities, stageChoices as stages, stageLabel, noFirstContactStage } from "./domain";
import { field, leadsFor, listStaff } from "./crm.server";
import { bulkUpdateLeads } from "./bulk-leads.server";
import { saveRoutingSettings } from "./lead-routing.server";
import { changeLeadView, leadViews } from "./lead-views.server";
import { createManualLead } from "./manual-leads.server";
import { ActionError, Badge, Empty, PageHeading, Submit } from "./ui";

function pageNumber(value: string | null) {
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) ? Math.max(1, Math.min(10_000, parsed)) : 1;
}

function viewQuery(stage:string,priority:string,filters:SavedFilters){const {owner,receivedFrom,receivedThrough,...rest}=filters;return new URLSearchParams({stage,priority,...rest,...(owner?{assigned:owner}:{}),...(receivedFrom?{from:receivedFrom}:{}),...(receivedThrough?{through:receivedThrough}:{})});}
export async function loader({ request }: LoaderFunctionArgs) {
  const staff = await requireStaff(request, true);
  const url = new URL(request.url);
  const search = url.searchParams.get("q")?.slice(0, 254) ?? "";
  const stage = stageLabel(url.searchParams.get("stage") ?? "");
  const priority = url.searchParams.get("priority") ?? "";
  const ownerFilter = url.searchParams.get("assigned")?.slice(0, 36) ?? "";
  if(ownerFilter&&!canManage(staff))throw new Response("Management access required for the saved counselor filter.",{status:403});
  const serviceFilter = url.searchParams.get("service") ?? "";
  const destinationFilter = url.searchParams.get("destination") ?? "";
  const sourceFilter=url.searchParams.get("source")??"",receivedFrom=url.searchParams.get("from")??"",receivedThrough=url.searchParams.get("through")??"";
  const teamFilter=url.searchParams.get("team")??"",tagFilter=url.searchParams.get("tag")??"",intakeFilter=url.searchParams.get("intake")??"",permissionFilter=url.searchParams.get("permission")??"";
  const page = pageNumber(url.searchParams.get("page"));
  const [leads, team, views, filterTeams] = await Promise.all([
    (permissionFilter?permissionFilteredLeads(staff,{permission:permissionFilter,intake:intakeFilter,tag:tagFilter,search,stage,page,priority,owner:ownerFilter,service:serviceFilter,destination:destinationFilter,source:sourceFilter,receivedFrom,receivedThrough,team:teamFilter}):intakeFilter.trim()?intakeLeadsFor(staff,{intake:intakeFilter,tag:tagFilter,search,stage,page,priority,owner:ownerFilter,service:serviceFilter,destination:destinationFilter,source:sourceFilter,receivedFrom,receivedThrough,team:teamFilter}):tagFilter.trim()?taggedLeadsFor(staff,{search,stage,page,priority,owner:ownerFilter,service:serviceFilter,destination:destinationFilter,source:sourceFilter,receivedFrom,receivedThrough,team:teamFilter,tag:tagFilter}):leadsFor(staff, search, stage, page, priority, ownerFilter, serviceFilter, destinationFilter, sourceFilter, receivedFrom, receivedThrough, teamFilter)), (canManage(staff) ? (process.env.CRM_ROUTING_SPECIALTIES_ENABLED==="true"?routingStaff(staff):listStaff()) : Promise.resolve([staff])), leadViews(staff,process.env.CRM_LEAD_VIEWS_EXTENDED_ENABLED==="true",true), canManage(staff)&&process.env.CRM_LEAD_TEAM_FILTER_ENABLED==="true"?leadTeamFilterOptions(staff):Promise.resolve(null),
  ]);
  const create = !isRestrictedManager(staff) && url.searchParams.get("new") === "1";
  return {teamDocumentExpiryAvailable:isRestrictedManager(staff)&&process.env.CRM_DOCUMENT_EXPIRY_REVIEW_ENABLED==="true"&&process.env.CRM_DOCUMENT_VERSIONING_ENABLED==="true"&&process.env.CRM_TEAM_DOCUMENT_EXPIRY_REVIEW_ENABLED==="true",permissionViewsAvailable:process.env.CRM_LEAD_VIEWS_EXTENDED_ENABLED==="true"&&process.env.CRM_LEAD_PERMISSION_SAVED_VIEWS_ENABLED==="true"&&process.env.CRM_LEAD_PERMISSION_FILTER_ENABLED==="true"&&process.env.CRM_COMMUNICATION_PREFERENCES_ENABLED==="true",routingBranchesAvailable:process.env.CRM_ROUTING_BRANCH_ENABLED==="true",routingSpecialtiesAvailable:process.env.CRM_ROUTING_SPECIALTIES_ENABLED==="true",permissionFilter,permissionFilterAvailable:process.env.CRM_COMMUNICATION_PREFERENCES_ENABLED==="true"&&process.env.CRM_LEAD_PERMISSION_FILTER_ENABLED==="true",communicationReviewAvailable:process.env.CRM_COMMUNICATION_PREFERENCES_ENABLED==="true"&&process.env.CRM_COMMUNICATION_REVIEW_ENABLED==="true",expandedViewsAvailable:process.env.CRM_LEAD_VIEWS_EXTENDED_ENABLED==="true",intakeFilter,intakeFilterAvailable:process.env.CRM_EDUCATION_PROFILE_ENABLED==="true"&&process.env.CRM_INTAKE_FILTER_ENABLED==="true",nextActionReviewAvailable:canManage(staff)&&process.env.CRM_NEXT_ACTION_ENABLED==="true",tagFilter,tagFilterAvailable:process.env.CRM_LEAD_TAG_INDEX_WRITE_ENABLED==="true"&&process.env.CRM_LEAD_TAG_FILTER_ENABLED==="true",tagIndexBackfillAvailable:process.env.CRM_LEAD_TAGS_ENABLED==="true"&&process.env.CRM_LEAD_TAG_INDEX_WRITE_ENABLED==="true",teamFilter,filterTeams,bulkFollowUpsAvailable:process.env.CRM_BULK_FOLLOW_UPS_ENABLED==="true",sourceDateAvailable:process.env.CRM_LEAD_SOURCE_DATE_FILTERS_ENABLED==="true",sourceFilter,receivedFrom,receivedThrough,extraFiltersAvailable:process.env.CRM_LEAD_SERVICE_DESTINATION_FILTERS_ENABLED==="true",serviceFilter,destinationFilter,tagsAvailable:process.env.CRM_LEAD_TAGS_ENABLED==="true",connectedProjectionAvailable:process.env.CRM_FIRST_CONNECTED_PROJECTION_ENABLED==="true",leads, team, views, search, stage, priority, ownerFilter, page, create, submissionId: create ? randomUUID() : "", manager: canManage(staff), teamOnly: isRestrictedManager(staff),claimAvailable:staff.role==="counselor"&&process.env.CRM_LEAD_CLAIM_ENABLED==="true" };
}

export async function action({ request }: ActionFunctionArgs) {
  const staff = await requireStaff(request, true);
  sameOrigin(request);
  try {
    const form = await request.formData();
    const intent = field(form, "intent", 20);
    if(intent==="routing-specialties"){
      const list=(name:string)=>field(form,name,name==='branches'?1600:1100).split(',').map(value=>value.trim()).filter(Boolean);
      await saveRoutingSpecialties(staff,field(form,"counselor",36),{expected:field(form,"expected",4096),reason:field(form,"reason",1000),value:{services:list('services'),destinations:list('destinations'),teams:list('teams'),languages:list('languages'),...(form.has('branches')?{branches:list('branches')}:{})}});
      return redirect('/admin/leads');
    }
    if (intent === "routing-settings") {
      await saveRoutingSettings(staff, form);
      return redirect("/admin/leads");
    }
    if (intent === "create") {
      if (isRestrictedManager(staff)) throw new Response("Access denied", { status: 403 });
      const lead = await createManualLead(staff, form);
      return redirect(`/admin/leads/${lead.$id}`);
    }
    if (intent === "save-view" || intent === "remove-view") {
      const stage = field(form, "stage", 50);
      const priority = field(form, "priority", 20);
      const filters=savedFilters({owner:field(form,"assigned",36),team:field(form,"team",36),service:field(form,"service",100),destination:field(form,"destination",150),source:field(form,"source",500),receivedFrom:field(form,"from",10),receivedThrough:field(form,"through",10),tag:field(form,"tag",40),intake:field(form,"intake",200),permission:field(form,"permission",20)});
      await changeLeadView(staff, intent === "save-view" ? "save" : "remove", stage, priority,filters);
      return redirect(`/admin/leads?${viewQuery(stage,priority,filters)}`);
    }
    if (intent === "search" || intent === "bulk-update") {
      const search = field(form, "q", 254);
      const stage = field(form, "stage", 50);
      const priority = field(form, "priority", 20);
      const ownerFilter = field(form, "assigned", 36);
      if(ownerFilter&&!canManage(staff))throw new Response("Management access required for the saved counselor filter.",{status:403});
      const serviceFilter=field(form,"service",100),destinationFilter=field(form,"destination",150);
      const sourceFilter=field(form,"source",500),receivedFrom=field(form,"from",10),receivedThrough=field(form,"through",10);
      const teamFilter=field(form,"team",36),tagFilter=field(form,"tag",40),intakeFilter=field(form,"intake",200),permissionFilter=field(form,"permission",20);
      const page = pageNumber(field(form, "page", 6));
      if (search && search.length < 3) throw new Response("Enter at least three characters to search.", { status: 400 });
      if (intent === "bulk-update") {
        const results = await bulkUpdateLeads(staff, form);
        const leads = await (permissionFilter?permissionFilteredLeads(staff,{permission:permissionFilter,intake:intakeFilter,tag:tagFilter,search,stage,page,priority,owner:ownerFilter,service:serviceFilter,destination:destinationFilter,source:sourceFilter,receivedFrom,receivedThrough,team:teamFilter}):intakeFilter.trim()?intakeLeadsFor(staff,{intake:intakeFilter,tag:tagFilter,search,stage,page,priority,owner:ownerFilter,service:serviceFilter,destination:destinationFilter,source:sourceFilter,receivedFrom,receivedThrough,team:teamFilter}):tagFilter.trim()?taggedLeadsFor(staff,{search,stage,page,priority,owner:ownerFilter,service:serviceFilter,destination:destinationFilter,source:sourceFilter,receivedFrom,receivedThrough,team:teamFilter,tag:tagFilter}):leadsFor(staff, search, stage, page, priority, ownerFilter, serviceFilter, destinationFilter, sourceFilter, receivedFrom, receivedThrough, teamFilter)).catch(() => null);
        return { kind: "bulk" as const, batchId: randomUUID(), results, leads, search, stage, priority, ownerFilter, serviceFilter, destinationFilter, sourceFilter, receivedFrom, receivedThrough, teamFilter, tagFilter, intakeFilter, permissionFilter, page };
      }
      const leads = await (permissionFilter?permissionFilteredLeads(staff,{permission:permissionFilter,intake:intakeFilter,tag:tagFilter,search,stage,page,priority,owner:ownerFilter,service:serviceFilter,destination:destinationFilter,source:sourceFilter,receivedFrom,receivedThrough,team:teamFilter}):intakeFilter.trim()?intakeLeadsFor(staff,{intake:intakeFilter,tag:tagFilter,search,stage,page,priority,owner:ownerFilter,service:serviceFilter,destination:destinationFilter,source:sourceFilter,receivedFrom,receivedThrough,team:teamFilter}):tagFilter.trim()?taggedLeadsFor(staff,{search,stage,page,priority,owner:ownerFilter,service:serviceFilter,destination:destinationFilter,source:sourceFilter,receivedFrom,receivedThrough,team:teamFilter,tag:tagFilter}):leadsFor(staff, search, stage, page, priority, ownerFilter, serviceFilter, destinationFilter, sourceFilter, receivedFrom, receivedThrough, teamFilter));
      return { kind: "search" as const, leads, search, stage, priority, ownerFilter, serviceFilter, destinationFilter, sourceFilter, receivedFrom, receivedThrough, teamFilter, tagFilter, intakeFilter, permissionFilter, page };
    }
    throw new Response("Unknown lead action.", { status: 400 });
  } catch (error) {
    if (error instanceof Response) {
      if (![400, 409, 413, 503].includes(error.status)) throw error;
      return data({ kind: "error" as const, error: await error.text() }, { status: error.status });
    }
    return data({ kind: "error" as const, error: "Could not complete the request. Please try again." }, { status: 503 });
  }
}

function NewLeadForm({ submissionId, manager }: { submissionId: string; manager: boolean }) {
  const [stableId] = useState(submissionId);
  return <section className="crm-panel crm-padded">
    <h2>Add an enquiry</h2>
    <p>{manager ? "The lead starts unassigned. Assign it from the lead page." : "The lead will be assigned to you."}</p>
    <Form method="post" className="crm-form">
      <input type="hidden" name="intent" value="create" />
      <input type="hidden" name="submissionId" value={stableId} />
      <div className="crm-two-col">
        <label>Full name<input name="name" autoComplete="off" maxLength={200} required /></label>
        <label>Email<input name="email" type="email" autoComplete="off" maxLength={254} required /></label>
        <label>Phone<input name="phone" type="tel" autoComplete="off" maxLength={80} required /></label>
        <label>Service<select name="service">{leadServices.map(service => <option key={service}>{service}</option>)}</select></label>
        <label>Destination (optional)<input name="country" maxLength={150} /></label>
      </div>
      <label>Enquiry notes (optional)<textarea name="notes" maxLength={4000} rows={3} /></label>
      <div><Submit>Add lead</Submit>{" "}<Link to="/admin/leads">Cancel</Link></div>
    </Form>
  </section>;
}

function RoutingSpecialtiesForm({member,branchesAvailable}:{member:import('./domain').Staff;branchesAvailable:boolean}){
 let values;try{values=parseRoutingSpecialties(member.routingSpecialties);}catch{return <p>Routing specialties for {member.name} need administrator review before changes.</p>;}
 if(!branchesAvailable&&values.branches.length)return <p>Branch rules for {member.name} require branch matching to be enabled before editing.</p>;
 return <Form method="post" className="crm-form"><input type="hidden" name="intent" value="routing-specialties"/><input type="hidden" name="counselor" value={member.$id}/><input type="hidden" name="expected" value={member.routingSpecialties||''}/><fieldset className="crm-two-col"><legend>{member.name} · matching</legend>{([['services','Services'],['destinations','Destinations'],['teams','Team references'],['languages','Languages'],...(branchesAvailable?([['branches','Branches']] as const):[])] as const).map(([key,label])=><label key={key}>{label} (comma separated)<input name={key} defaultValue={values[key].join(', ')} maxLength={key==='branches'?1600:1100}/></label>)}</fieldset><label>Reason for change<input name="reason" required maxLength={1000}/></label><Submit>Save matching rules</Submit></Form>;
}

export default function Leads() {const displayDate=useStaffDate();
  const initial = useLoaderData<typeof loader>();
  const result = useActionData<typeof action>();
  const { leads, search, stage, priority, ownerFilter, serviceFilter, destinationFilter, sourceFilter, receivedFrom, receivedThrough, teamFilter, tagFilter, intakeFilter="", permissionFilter="", page } = result?.kind === "search" ? result : result?.kind === "bulk" && result.leads ? { ...result, leads: result.leads } : initial;

  const assignees = initial.team.filter(member => member.active && canUseCRM(member));
  const currentFilters=initial.expandedViewsAvailable?savedFilters({owner:ownerFilter,team:teamFilter,service:serviceFilter,destination:destinationFilter,source:sourceFilter,receivedFrom,receivedThrough,tag:tagFilter,intake:intakeFilter,...(initial.permissionViewsAvailable?{permission:permissionFilter}:{})}):{};
  const saved = initial.views?.some(view => view.stage === stage && view.priority === priority && JSON.stringify(view.filters||{})===JSON.stringify(currentFilters));
  return <>
    {initial.teamDocumentExpiryAvailable&&<p><Link to="/admin/document-expiry">Review team document expiry</Link></p>}{initial.communicationReviewAvailable&&<p><Link to="/admin/communication-review">Review communication permissions</Link></p>}{initial.nextActionReviewAvailable&&<p><Link to="/admin/next-action-review">Review missing next actions</Link></p>}{initial.manager&&initial.bulkFollowUpsAvailable&&<p><Link to="/admin/lead-bulk-followups">Create bulk follow-ups</Link></p>}{initial.manager&&initial.tagsAvailable&&<p><Link to="/admin/lead-bulk-tags">Bulk tags</Link></p>}{initial.manager&&initial.tagIndexBackfillAvailable&&<p><Link to="/admin/lead-tag-backfill">Prepare tag search</Link></p>}{initial.claimAvailable&&<p><Link to="/admin/claim-queue">Available enquiries</Link></p>}<p><Link to="/admin/pipeline">View pipeline</Link></p><PageHeading eyebrow="LEAD MANAGEMENT" title="Leads & enquiries" description="Find enquiries and manage their next steps.">
      {!initial.create && !initial.teamOnly && <Link className="crm-button" to="?new=1">Add enquiry</Link>}
    </PageHeading>
    <ActionError error={result?.kind === "error" ? result.error : undefined} />
    {result?.kind === "bulk" && <section className="crm-panel crm-padded" aria-live="polite">
      <h2>Bulk update results</h2>
      <p>{result.results.filter(row => row.status === "saved").length} of {result.results.length} saved.</p>
      {!result.leads && <p>Could not refresh the filtered list. Reload before making more changes.</p>}
      <ul>{result.results.map(row => <li key={row.id}>
        <Link to={`/admin/leads/${row.id}`}>{row.id}</Link> · {row.message}
      </li>)}</ul>
    </section>}
    {initial.manager && <details className="crm-panel crm-padded">
      <summary>Counselor routing settings</summary>
      <p>Set who can receive unassigned enquiries through round robin and how many active enquiries they can carry.</p>
      {assignees.filter(member => member.role === "counselor").map(member => <Form key={member.$id} method="post" className="crm-form">
        <input type="hidden" name="intent" value="routing-settings"/>
        <input type="hidden" name="counselor" value={member.$id}/>
        <fieldset className="crm-two-col">
          <legend>{member.name}</legend>
          <label>Availability<select name="availability" defaultValue={member.routingAvailability || "paused"}>
            <option value="paused">Paused</option><option value="available">Available</option>
          </select></label>
          <label>Active enquiry limit<input name="capacity" type="number" min={1} max={100} required defaultValue={member.routingCapacity || "10"}/></label>
        </fieldset>
        <div><Submit>Save routing settings</Submit></div>
      </Form>)}
      {initial.routingSpecialtiesAvailable&&<><p>Optional exact routing matches. Leave a field empty for any value. Team values are CRM team references; missing enquiry values do not match a restricted field.</p>{assignees.filter(member=>member.role==="counselor").map(member=><RoutingSpecialtiesForm key={member.$id} member={member} branchesAvailable={initial.routingBranchesAvailable}/>)}</>}
    </details>}
    {initial.create && <NewLeadForm submissionId={initial.submissionId} manager={initial.manager} />}
    {initial.views && <section className="crm-panel crm-padded">
      <h2>My saved views</h2>
      {initial.views.length === 0 ? <p>Apply a stage or priority filter to save your first view.</p> :
        <ul className="flex flex-wrap gap-2">{initial.views.map(view => <li key={view.$id}>
          <Link className="crm-button secondary" to={`?${viewQuery(view.stage,view.priority,view.filters||{})}`}>
            {[view.stage===noFirstContactStage?"No first contact":view.stage, view.priority,...Object.entries(view.filters||{}).map(([key,value])=>`${key}: ${value}`)].filter(Boolean).join(" · ")}
          </Link>
        </li>)}</ul>}
      {permissionFilter&&!initial.permissionViewsAvailable&&<p>Clear the communication filter before saving a view; it is not saved.</p>}
      {(!permissionFilter||initial.permissionViewsAvailable) && (stage || priority || Object.keys(currentFilters).length>0) && <Form method="post" className="crm-form">
        <input type="hidden" name="intent" value={saved ? "remove-view" : "save-view"}/>
        <input type="hidden" name="stage" value={stage}/>
        <input type="hidden" name="priority" value={priority}/>
        {initial.expandedViewsAvailable&&<><input type="hidden" name="assigned" value={ownerFilter}/><input type="hidden" name="team" value={teamFilter}/><input type="hidden" name="service" value={serviceFilter}/><input type="hidden" name="destination" value={destinationFilter}/><input type="hidden" name="source" value={sourceFilter}/><input type="hidden" name="from" value={receivedFrom}/><input type="hidden" name="through" value={receivedThrough}/><input type="hidden" name="tag" value={tagFilter}/><input type="hidden" name="intake" value={intakeFilter}/><input type="hidden" name="permission" value={permissionFilter}/></>}
        {search&&<p>Free-text search is not saved in views.</p>}{!initial.expandedViewsAvailable&&(ownerFilter || serviceFilter || destinationFilter || sourceFilter || receivedFrom || receivedThrough || teamFilter || tagFilter || intakeFilter) && <p>Saved views include stage and priority only.</p>}
        <div><Submit>{saved ? "Remove current view" : "Save current filters"}</Submit></div>
      </Form>}
    </section>}
    <section className="crm-panel">
      <Form method="post" className="crm-filters" key={`${search}:${stage}:${priority}:${ownerFilter}:${serviceFilter}:${destinationFilter}:${sourceFilter}:${receivedFrom}:${receivedThrough}:${teamFilter}:${tagFilter}:${intakeFilter}:${permissionFilter}`}>
        <input type="hidden" name="intent" value="search" />
        <div className="crm-search"><Search size={18} aria-hidden="true" />
          <input aria-label="Search by name, email, phone or enquiry reference" name="q" defaultValue={search} placeholder="Name, email, phone or ref" minLength={3} maxLength={254} />
        </div>
        <select aria-label="Filter by stage" name="stage" defaultValue={stage}>
          <option value="">All stages</option><option value={noFirstContactStage}>No first contact</option>{stages.map(value => <option key={value}>{value}</option>)}
        </select>
        <select aria-label="Filter by priority" name="priority" defaultValue={priority}>
          <option value="">All priorities</option>{priorities.map(value => <option key={value}>{value}</option>)}
        </select>
        {initial.manager && <select aria-label="Filter by counselor" name="assigned" defaultValue={ownerFilter}>
          <option value="">All counselors</option><option value="-">Unassigned</option>
          {assignees.map(member => <option key={member.$id} value={member.$id}>{member.name}</option>)}
        </select>}
        {initial.extraFiltersAvailable&&<><input aria-label="Filter by exact service" name="service" defaultValue={serviceFilter} maxLength={100} placeholder="Exact service"/><input aria-label="Filter by exact destination" name="destination" defaultValue={destinationFilter} maxLength={150} placeholder="Exact destination"/></>}
        {initial.sourceDateAvailable&&<><input aria-label="Filter by source" name="source" defaultValue={sourceFilter} maxLength={500} placeholder="Exact source"/><label>Received from (UTC)<input type="date" name="from" defaultValue={receivedFrom}/></label><label>Received through (UTC)<input type="date" name="through" defaultValue={receivedThrough}/></label></>}
        {initial.filterTeams&&<select aria-label="Filter by team" name="team" defaultValue={teamFilter}><option value="">All teams</option>{initial.filterTeams.teams.map(team=><option key={team.id} value={team.id}>{team.name} · {team.branch}{team.status==='inactive'?' (inactive)':''}</option>)}</select>}
        {initial.intakeFilterAvailable&&<input aria-label="Filter by exact education intake" name="intake" defaultValue={intakeFilter} maxLength={200} placeholder="Exact education intake"/>}
        {initial.permissionFilterAvailable&&<select aria-label="Filter by recorded communication permission" name="permission" defaultValue={permissionFilter}><option value="">All communication statuses</option>{communicationReviewFilters.filter(value=>value!=="all").map(value=><option key={value} value={value}>{communicationReviewLabels[value]}</option>)}</select>}
        {initial.tagFilterAvailable&&<input aria-label="Filter by tag" name="tag" defaultValue={tagFilter} maxLength={40} placeholder="Exact tag"/>}
        <button className="crm-button secondary">Apply filters</button>
      </Form>
      {permissionFilter&&<p className="crm-muted crm-padded">Recorded permission is not marketing consent. Results and counts may change while scanning. This filter is not included in saved views.</p>}
      {initial.filterTeams?.limited&&<p className="crm-muted crm-padded">Only the first 100 teams are shown.</p>}
      {initial.intakeFilterAvailable&&<p className="crm-muted crm-padded">Intake matches saved education profiles exactly. Selected records are checked again before bulk updates.</p>}
      {initial.extraFiltersAvailable&&<p className="crm-muted crm-padded">Enter the stored service and destination values; matching depends on database collation.</p>}
      {stage===noFirstContactStage&&<p className="crm-muted crm-padded">Based on the New and Attempting contact stages{initial.connectedProjectionAvailable?" and available recorded connections. Older history may be incomplete.":"; contact history may be incomplete."}</p>}
      {initial.manager && leads.documents.length > 0 && <Form id="bulk-leads" method="post" className="crm-form crm-padded" key={result?.kind === "bulk" ? result.batchId : "bulk"}>
        <input type="hidden" name="intent" value="bulk-update"/>
        <input type="hidden" name="q" value={search}/>
        <input type="hidden" name="stage" value={stage}/>
        <input type="hidden" name="priority" value={priority}/>
        <input type="hidden" name="assigned" value={ownerFilter}/>
        <input type="hidden" name="service" value={serviceFilter}/><input type="hidden" name="destination" value={destinationFilter}/><input type="hidden" name="source" value={sourceFilter}/><input type="hidden" name="from" value={receivedFrom}/><input type="hidden" name="through" value={receivedThrough}/><input type="hidden" name="team" value={teamFilter}/><input type="hidden" name="tag" value={tagFilter}/><input type="hidden" name="intake" value={intakeFilter}/><input type="hidden" name="permission" value={permissionFilter}/>
        <input type="hidden" name="page" value={page}/>
        <p>Select up to {bulkLeadLimit} enquiries on this page.</p>
        <div className="crm-two-col">
          <label>Set stage<select name="bulkStage"><option value="">Keep current stage</option>{stages.map(value => <option key={value}>{value}</option>)}</select></label>
          <label>Set priority<select name="bulkPriority"><option value="">Keep current priority</option>{priorities.map(value => <option key={value}>{value}</option>)}</select></label>
        </div>
        <label>Assign to<select name="bulkOwner"><option value="">Keep current assignment</option>
          <option value="@round-robin">Round robin (unassigned only)</option>
          {assignees.map(member => <option key={member.$id} value={member.$id}>{member.name}</option>)}
        </select></label>
        <label>Reason (required for assignment or closure)<input name="reason" maxLength={2000}/></label>
        <div><Submit>Update selected enquiries</Submit></div>
      </Form>}
      <div className="crm-table-wrap"><table className="crm-table">
        <thead><tr>{initial.manager && <th scope="col">Select</th>}<th>Contact</th><th>Service & destination</th><th>Stage</th><th>Priority</th><th>Assigned to</th><th>Next follow-up</th><th /></tr></thead>
        <tbody>{leads.documents.map(lead => <tr key={lead.$id}>
          {initial.manager && <td><input key={`${search}:${stage}:${priority}:${ownerFilter}:${serviceFilter}:${destinationFilter}:${sourceFilter}:${receivedFrom}:${receivedThrough}:${teamFilter}:${tagFilter}:${intakeFilter}:${permissionFilter}:${page}:${result?.kind === "bulk" ? result.batchId : ""}:${lead.version}`} type="checkbox" form="bulk-leads" name="selected" value={`${lead.$id}:${lead.version}`} aria-label={`Select ${lead.name}`}/></td>}
          <td><Link to={`/admin/leads/${lead.$id}`}><strong>{lead.name}</strong><small>{lead.email}</small></Link></td>
          <td>{lead.service}<small>{lead.country || "Destination to confirm"}</small></td>
          <td><Badge tone={lead.stage === "New" ? "pink" : "neutral"}>{stageLabel(lead.stage)}</Badge></td>
          <td><Badge tone={lead.priority === "Urgent" ? "pink" : "neutral"}>{lead.priority || "Normal"}</Badge></td>
          <td>{initial.team.find(member => member.$id === lead.owner)?.name || (lead.owner ? "Assigned counselor" : "Unassigned")}</td>
          <td>{displayDate(lead.nextFollowUp)}</td>
          <td><Link aria-label={`Open ${lead.name}`} to={`/admin/leads/${lead.$id}`}><ArrowUpRight size={18} /></Link></td>
        </tr>)}</tbody>
      </table></div>
      {!leads.documents.length && <Empty title="No enquiries in this view">Try a different search or stage.</Empty>}
      <div className="crm-pagination">
        <span>{leads.total} enquiries · Page {page}</span>
        <Form method="post">
          <input type="hidden" name="intent" value="search" />
          <input type="hidden" name="q" value={search} />
          <input type="hidden" name="stage" value={stage} />
          <input type="hidden" name="priority" value={priority} />
          <input type="hidden" name="assigned" value={ownerFilter}/>
          <input type="hidden" name="service" value={serviceFilter}/><input type="hidden" name="destination" value={destinationFilter}/><input type="hidden" name="source" value={sourceFilter}/><input type="hidden" name="from" value={receivedFrom}/><input type="hidden" name="through" value={receivedThrough}/><input type="hidden" name="team" value={teamFilter}/><input type="hidden" name="tag" value={tagFilter}/><input type="hidden" name="intake" value={intakeFilter}/><input type="hidden" name="permission" value={permissionFilter}/>
          {page > 1 && <button name="page" value={page - 1}>← Previous</button>}
          {page < 10_000 && page * 25 < leads.total && <button name="page" value={page + 1}>Next →</button>}
        </Form>
      </div>
    </section>
  </>;
}
