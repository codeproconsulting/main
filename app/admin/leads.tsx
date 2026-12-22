import { parseRoutingSpecialties } from "./routing-specialties";
import { routingStaff, saveRoutingSpecialties } from "./lead-routing.server";
import { displayLeadPage } from "./lead-page.server";
import { bulkCreateFollowUps, selectionEntries } from "./bulk-follow-ups.server";
import { officeDateTimeValue } from "./office-date";
import { boundedBody } from "~/lib/request-body.server";
import { communicationReviewFilters, communicationReviewLabels } from "./communication-review-domain";
import { savedFilters, type SavedFilters } from "./lead-view-filters";
import { useLeadList } from "./lead-continuity";
import { LeadBatch, PageFields } from "./lead-batch";
import { leadTeamFilterOptions } from "./lead-team-filter.server";
import { randomUUID } from "node:crypto";
import { useState } from "react";
import { Form, Link, data, redirect, useActionData, useLoaderData } from "react-router";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { Search, SlidersHorizontal } from "lucide-react";
import { leadServices } from "~/lib/lead-contact";
import { requireStaff, sameOrigin } from "./auth.server";
import {
  canManage,
  canUseCRM,
  isRestrictedManager,
  priorities,
  stageChoices as stages,
  stageLabel,
  noFirstContactStage,
} from "./domain";
import { field, listStaff } from "./crm.server";
import { bulkUpdateLeads } from "./bulk-leads.server";
import { saveRoutingSettings } from "./lead-routing.server";
import { changeLeadView, leadViews } from "./lead-views.server";
import { createManualLead } from "./manual-leads.server";
import { ActionError, Empty, PageHeading, Submit } from "./ui";

function pageNumber(value: string | null) {
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) ? Math.max(1, Math.min(10_000, parsed)) : 1;
}

function viewQuery(stage: string, priority: string, filters: SavedFilters) {
  const { owner, receivedFrom, receivedThrough, ...rest } = filters;
  return new URLSearchParams({
    stage,
    priority,
    ...rest,
    ...(owner ? { assigned: owner } : {}),
    ...(receivedFrom ? { from: receivedFrom } : {}),
    ...(receivedThrough ? { through: receivedThrough } : {}),
  });
}
export async function loader({ request }: LoaderFunctionArgs) {
  const staff = await requireStaff(request, true);
  const url = new URL(request.url);
  const search = url.searchParams.get("q")?.slice(0, 254) ?? "";
  const stage = stageLabel(url.searchParams.get("stage") ?? "");
  const priority = url.searchParams.get("priority") ?? "";
  const ownerFilter = url.searchParams.get("assigned")?.slice(0, 36) ?? "";
  if (ownerFilter && !canManage(staff))
    throw new Response("Management access required for the saved counselor filter.", { status: 403 });
  const serviceFilter = url.searchParams.get("service") ?? "";
  const destinationFilter = url.searchParams.get("destination") ?? "";
  const sourceFilter = url.searchParams.get("source") ?? "",
    receivedFrom = url.searchParams.get("from") ?? "",
    receivedThrough = url.searchParams.get("through") ?? "";
  const teamFilter = url.searchParams.get("team") ?? "",
    tagFilter = url.searchParams.get("tag") ?? "",
    intakeFilter = url.searchParams.get("intake") ?? "",
    permissionFilter = url.searchParams.get("permission") ?? "";
  const page = pageNumber(url.searchParams.get("page"));
  const [leads, team, views, filterTeams] = await Promise.all([
    displayLeadPage(staff, {
      search,
      stage,
      priority,
      page,
      owner: ownerFilter,
      service: serviceFilter,
      destination: destinationFilter,
      source: sourceFilter,
      receivedFrom,
      receivedThrough,
      team: teamFilter,
      tag: tagFilter,
      intake: intakeFilter,
      permission: permissionFilter,
    }),
    canManage(staff)
      ? process.env.CRM_ROUTING_SPECIALTIES_ENABLED === "true"
        ? routingStaff(staff)
        : listStaff()
      : Promise.resolve([staff]),
    leadViews(staff, process.env.CRM_LEAD_VIEWS_EXTENDED_ENABLED === "true", true),
    canManage(staff) && process.env.CRM_LEAD_TEAM_FILTER_ENABLED === "true"
      ? leadTeamFilterOptions(staff)
      : Promise.resolve(null),
  ]);
  const create = !isRestrictedManager(staff) && url.searchParams.get("new") === "1";
  return {
    teamDocumentExpiryAvailable:
      isRestrictedManager(staff) &&
      process.env.CRM_DOCUMENT_EXPIRY_REVIEW_ENABLED === "true" &&
      process.env.CRM_DOCUMENT_VERSIONING_ENABLED === "true" &&
      process.env.CRM_TEAM_DOCUMENT_EXPIRY_REVIEW_ENABLED === "true",
    permissionViewsAvailable:
      process.env.CRM_LEAD_VIEWS_EXTENDED_ENABLED === "true" &&
      process.env.CRM_LEAD_PERMISSION_SAVED_VIEWS_ENABLED === "true" &&
      process.env.CRM_LEAD_PERMISSION_FILTER_ENABLED === "true" &&
      process.env.CRM_COMMUNICATION_PREFERENCES_ENABLED === "true",
    routingBranchesAvailable: process.env.CRM_ROUTING_BRANCH_ENABLED === "true",
    routingSpecialtiesAvailable: process.env.CRM_ROUTING_SPECIALTIES_ENABLED === "true",
    permissionFilter,
    permissionFilterAvailable:
      process.env.CRM_COMMUNICATION_PREFERENCES_ENABLED === "true" &&
      process.env.CRM_LEAD_PERMISSION_FILTER_ENABLED === "true",
    communicationReviewAvailable:
      process.env.CRM_COMMUNICATION_PREFERENCES_ENABLED === "true" &&
      process.env.CRM_COMMUNICATION_REVIEW_ENABLED === "true",
    expandedViewsAvailable: process.env.CRM_LEAD_VIEWS_EXTENDED_ENABLED === "true",
    intakeFilter,
    intakeFilterAvailable:
      process.env.CRM_EDUCATION_PROFILE_ENABLED === "true" &&
      process.env.CRM_INTAKE_FILTER_ENABLED === "true",
    nextActionReviewAvailable: canManage(staff) && process.env.CRM_NEXT_ACTION_ENABLED === "true",
    tagFilter,
    tagFilterAvailable:
      process.env.CRM_LEAD_TAG_INDEX_WRITE_ENABLED === "true" &&
      process.env.CRM_LEAD_TAG_FILTER_ENABLED === "true",
    tagIndexBackfillAvailable:
      process.env.CRM_LEAD_TAGS_ENABLED === "true" && process.env.CRM_LEAD_TAG_INDEX_WRITE_ENABLED === "true",
    teamFilter,
    filterTeams,
    followUpBatchId:
      canManage(staff) && process.env.CRM_BULK_FOLLOW_UPS_ENABLED === "true" ? randomUUID() : "",
    reminderOffsetsAvailable: process.env.CRM_TASK_REMINDER_OFFSETS_ENABLED === "true",
    sourceDateAvailable: process.env.CRM_LEAD_SOURCE_DATE_FILTERS_ENABLED === "true",
    sourceFilter,
    receivedFrom,
    receivedThrough,
    extraFiltersAvailable: process.env.CRM_LEAD_SERVICE_DESTINATION_FILTERS_ENABLED === "true",
    serviceFilter,
    destinationFilter,
    tagsAvailable: process.env.CRM_LEAD_TAGS_ENABLED === "true",
    connectedProjectionAvailable: process.env.CRM_FIRST_CONNECTED_PROJECTION_ENABLED === "true",
    leads,
    team,
    views,
    search,
    stage,
    priority,
    ownerFilter,
    page,
    create,
    submissionId: create ? randomUUID() : "",
    manager: canManage(staff),
    teamOnly: isRestrictedManager(staff),
    claimAvailable: staff.role === "counselor" && process.env.CRM_LEAD_CLAIM_ENABLED === "true",
  };
}

const scheduleMessages = {
  saved: "Follow-up scheduled",
  conflict: "Enquiry changed, left the page or closed. Review the current record.",
  denied: "Access or assignment changed. Refresh before proceeding.",
  rejected: "Check the assignment and task details.",
  unconfirmed: "Check the task history before retrying. Creation is unconfirmed.",
  "not-attempted": "Not attempted after an earlier problem.",
};

export async function action({ request }: ActionFunctionArgs) {
  const staff = await requireStaff(request, true);
  sameOrigin(request);
  let writeAttempted = false;
  try {
    const type = request.headers.get("Content-Type") || "";
    if (!/^(?:application\/x-www-form-urlencoded|multipart\/form-data)(?:\s*;|$)/i.test(type))
      throw new Response("Invalid form.", { status: 400 });
    const body = await boundedBody(request, 96 * 1024, "Enquiry");
    const form = await new Response(body, { headers: { "Content-Type": type } }).formData();
    const intent = field(form, "intent", 20);
    if (intent === "routing-specialties") {
      const list = (name: string) =>
        field(form, name, name === "branches" ? 1600 : 1100)
          .split(",")
          .map((value) => value.trim())
          .filter(Boolean);
      await saveRoutingSpecialties(staff, field(form, "counselor", 36), {
        expected: field(form, "expected", 4096),
        reason: field(form, "reason", 1000),
        value: {
          services: list("services"),
          destinations: list("destinations"),
          teams: list("teams"),
          languages: list("languages"),
          ...(form.has("branches") ? { branches: list("branches") } : {}),
        },
      });
      return redirect("/admin/leads");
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
      const filters = savedFilters({
        owner: field(form, "assigned", 36),
        team: field(form, "team", 36),
        service: field(form, "service", 100),
        destination: field(form, "destination", 150),
        source: field(form, "source", 500),
        receivedFrom: field(form, "from", 10),
        receivedThrough: field(form, "through", 10),
        tag: field(form, "tag", 40),
        intake: field(form, "intake", 200),
        permission: field(form, "permission", 20),
      });
      await changeLeadView(staff, intent === "save-view" ? "save" : "remove", stage, priority, filters);
      return redirect(`/admin/leads?${viewQuery(stage, priority, filters)}`);
    }
    if (intent === "search" || intent === "bulk-update" || intent === "schedule-selected") {
      const search = field(form, "q", 254);
      const stage = field(form, "stage", 50);
      const priority = field(form, "priority", 20);
      const ownerFilter = field(form, "assigned", 36);
      if (ownerFilter && !canManage(staff))
        throw new Response("Management access required for the saved counselor filter.", { status: 403 });
      const serviceFilter = field(form, "service", 100),
        destinationFilter = field(form, "destination", 150);
      const sourceFilter = field(form, "source", 500),
        receivedFrom = field(form, "from", 10),
        receivedThrough = field(form, "through", 10);
      const teamFilter = field(form, "team", 36),
        tagFilter = field(form, "tag", 40),
        intakeFilter = field(form, "intake", 200),
        permissionFilter = field(form, "permission", 20);
      const page = pageNumber(field(form, "page", 6));
      if (search && search.length < 3)
        throw new Response("Enter at least three characters to search.", { status: 400 });
      const view = {
        search,
        stage,
        priority,
        page,
        owner: ownerFilter,
        service: serviceFilter,
        destination: destinationFilter,
        source: sourceFilter,
        receivedFrom,
        receivedThrough,
        team: teamFilter,
        tag: tagFilter,
        intake: intakeFilter,
        permission: permissionFilter,
      };
      const fields = {
        search,
        stage,
        priority,
        page,
        ownerFilter,
        serviceFilter,
        destinationFilter,
        sourceFilter,
        receivedFrom,
        receivedThrough,
        teamFilter,
        tagFilter,
        intakeFilter,
        permissionFilter,
      };
      if (intent === "bulk-update" || intent === "schedule-selected") {
        const schedule = intent === "schedule-selected";
        const refresh = () => requireStaff(request, true);
        const batchId = schedule ? field(form, "batchId", 36) : randomUUID();
        const dueAt = schedule ? officeDateTimeValue(field(form, "dueAt", 40)) : "";
        const title = schedule ? field(form, "title", 300) : "";
        writeAttempted = true;
        const results = schedule
          ? (
              await bulkCreateFollowUps(
                staff,
                {
                  batchId,
                  entries: selectionEntries(form),
                  title,
                  dueAt,
                  ...(form.has("reminderOffsets")
                    ? { reminderOffsets: field(form, "reminderOffsets", 16) }
                    : {}),
                },
                refresh,
                view,
              )
            ).results.map((row) => ({ ...row, message: scheduleMessages[row.status] }))
          : await bulkUpdateLeads(staff, form, { refresh, view });
        const actor = await refresh();
        if (actor.$id !== staff.$id || !canManage(actor))
          throw new Response("Access changed.", { status: 403 });
        const leads = await displayLeadPage(actor, view).catch(() => null);
        return {
          kind: "bulk" as const,
          batchId,
          results,
          leads,
          ...fields,
          schedule: schedule ? { title, dueAt } : null,
        };
      }
      return { kind: "search" as const, leads: await displayLeadPage(staff, view), ...fields };
    }
    throw new Response("Unknown lead action.", { status: 400 });
  } catch (error) {
    if (error instanceof Response) {
      if (![400, 409, 413, 503].includes(error.status)) throw error;
      return data({ kind: "error" as const, error: await error.text() }, { status: error.status });
    }
    return data(
      {
        kind: "error" as const,
        error: writeAttempted
          ? "The outcome could not be confirmed. Check each enquiry before making another change."
          : "Could not complete the request. Please try again.",
      },
      { status: 503 },
    );
  }
}

function NewLeadForm({ submissionId, manager }: { submissionId: string; manager: boolean }) {
  const [stableId] = useState(submissionId);
  return (
    <section className="crm-panel crm-padded">
      <h2>Add an enquiry</h2>
      <p>
        {manager
          ? "The lead starts unassigned. Assign it from the lead page."
          : "The lead will be assigned to you."}
      </p>
      <Form method="post" className="crm-form">
        <input type="hidden" name="intent" value="create" />
        <input type="hidden" name="submissionId" value={stableId} />
        <div className="crm-two-col">
          <label>
            Full name
            <input name="name" autoComplete="off" maxLength={200} required />
          </label>
          <label>
            Email
            <input name="email" type="email" autoComplete="off" maxLength={254} required />
          </label>
          <label>
            Phone
            <input name="phone" type="tel" autoComplete="off" maxLength={80} required />
          </label>
          <label>
            Service
            <select name="service">
              {leadServices.map((service) => (
                <option key={service}>{service}</option>
              ))}
            </select>
          </label>
          <label>
            Destination (optional)
            <input name="country" maxLength={150} />
          </label>
        </div>
        <label>
          Enquiry notes (optional)
          <textarea name="notes" maxLength={4000} rows={3} />
        </label>
        <div>
          <Submit>Add lead</Submit> <Link to="/admin/leads">Cancel</Link>
        </div>
      </Form>
    </section>
  );
}

function RoutingSpecialtiesForm({
  member,
  branchesAvailable,
}: {
  member: import("./domain").Staff;
  branchesAvailable: boolean;
}) {
  let values;
  try {
    values = parseRoutingSpecialties(member.routingSpecialties);
  } catch {
    return <p>Routing specialties for {member.name} need administrator review before changes.</p>;
  }
  if (!branchesAvailable && values.branches.length)
    return <p>Branch rules for {member.name} require branch matching to be enabled before editing.</p>;
  return (
    <Form method="post" className="crm-form">
      <input type="hidden" name="intent" value="routing-specialties" />
      <input type="hidden" name="counselor" value={member.$id} />
      <input type="hidden" name="expected" value={member.routingSpecialties || ""} />
      <fieldset className="crm-two-col">
        <legend>{member.name} · matching</legend>
        {(
          [
            ["services", "Services"],
            ["destinations", "Destinations"],
            ["teams", "Team references"],
            ["languages", "Languages"],
            ...(branchesAvailable ? ([["branches", "Branches"]] as const) : []),
          ] as const
        ).map(([key, label]) => (
          <label key={key}>
            {label} (comma separated)
            <input
              name={key}
              defaultValue={values[key].join(", ")}
              maxLength={key === "branches" ? 1600 : 1100}
            />
          </label>
        ))}
      </fieldset>
      <label>
        Reason for change
        <input name="reason" required maxLength={1000} />
      </label>
      <Submit>Save matching rules</Submit>
    </Form>
  );
}

export default function Leads() {
  const initial = useLoaderData<typeof loader>();
  const result = useActionData<typeof action>();
  const applied = result?.kind === "search" || result?.kind === "bulk" ? result : initial;
  const {
    search,
    stage,
    priority,
    ownerFilter,
    serviceFilter,
    destinationFilter,
    sourceFilter,
    receivedFrom,
    receivedThrough,
    teamFilter,
    tagFilter,
    intakeFilter = "",
    permissionFilter = "",
    page,
  } = applied;
  const leads = applied.leads ?? { documents: [], total: 0 };
  const extra = {
    service: serviceFilter,
    destination: destinationFilter,
    source: sourceFilter,
    from: receivedFrom,
    through: receivedThrough,
    team: teamFilter,
    tag: tagFilter,
    intake: intakeFilter,
    permission: permissionFilter,
  };
  const count = Object.values(extra).filter(Boolean).length;
  const filters = { q: search, stage, priority, assigned: ownerFilter, ...extra };
  const allFields = { ...filters, page: String(page) };
  const { open, waiting, retry, moved, pageKey } = useLeadList(
    allFields,
    result?.kind === "error" ? result.error : undefined,
  );
  const assignees = initial.team.filter(
    (member) =>
      member.active && !member.revocationPending && !isRestrictedManager(member) && canUseCRM(member),
  );
  const currentFilters = initial.expandedViewsAvailable
    ? savedFilters({
        owner: ownerFilter,
        team: teamFilter,
        service: serviceFilter,
        destination: destinationFilter,
        source: sourceFilter,
        receivedFrom,
        receivedThrough,
        tag: tagFilter,
        intake: intakeFilter,
        ...(initial.permissionViewsAvailable ? { permission: permissionFilter } : {}),
      })
    : {};
  const saved = initial.views?.some(
    (view) =>
      view.stage === stage &&
      view.priority === priority &&
      JSON.stringify(view.filters || {}) === JSON.stringify(currentFilters),
  );
  if (waiting)
    return (
      <p className="crm-panel crm-padded" role="status">
        Returning to your results…
      </p>
    );
  if (retry)
    return (
      <section className="crm-panel crm-padded">
        <h2>Couldn’t reload your filtered results</h2>
        <ActionError error={result?.kind === "error" ? result.error : undefined} />
        <Form method="post" className="lead-controls">
          <PageFields filters={retry} />
          <button className="crm-button" name="intent" value="search">
            Retry search
          </button>
          <Link className="crm-button secondary" to="/admin/leads">
            Clear filters
          </Link>
        </Form>
      </section>
    );
  return (
    <>
      <div className="lead-hero">
        <PageHeading
          eyebrow="LEAD MANAGEMENT"
          title="Leads & enquiries"
          description="Find enquiries and manage their next steps."
        >
          {!initial.create && !initial.teamOnly && (
            <Link className="crm-button" to="?new=1">
              Add enquiry
            </Link>
          )}
        </PageHeading>
      </div>
      <ActionError error={result?.kind === "error" ? result.error : undefined} />
      {result?.kind === "bulk" && (
        <section className="crm-panel crm-padded" aria-live="polite">
          {result.results.some((row) => row.status === "review" || row.status === "unconfirmed") && (
            <p role="alert" className="crm-alert">
              One or more saves need confirmation. Check these enquiries before making more changes.
            </p>
          )}
          <h2>{result.schedule ? "Follow-up results" : "Bulk update results"}</h2>
          {result.schedule && (
            <p>
              {result.schedule.title} ·{" "}
              {new Date(result.schedule.dueAt).toLocaleString("en-GB", {
                timeZone: "Asia/Karachi",
                dateStyle: "medium",
                timeStyle: "short",
              })}{" "}
              PKT
            </p>
          )}
          <p>
            {result.results.filter((row) => row.status === "saved").length} of {result.results.length} saved.
          </p>
          {!result.leads && <p>Could not refresh the filtered list. Reload before making more changes.</p>}
          <ul>
            {result.results.map((row) => (
              <li key={row.id}>
                <Link to={`/admin/leads/${row.id}`} onClick={(event) => open(event, row.id)}>
                  {leads.documents.find((item) => item.$id === row.id)?.name || row.id}
                </Link>{" "}
                · {row.message}{" "}
                {result.schedule && (row.status === "saved" || row.status === "unconfirmed") && (
                  <Link to={"/admin/tasks?status=Open&leadId=" + row.id} onClick={(event)=>open(event,row.id)}>View follow-ups</Link>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="lead-options">
        <Link className="lead-pipeline" to="/admin/pipeline">
          Pipeline
        </Link>
        {(initial.teamDocumentExpiryAvailable ||
          initial.communicationReviewAvailable ||
          initial.nextActionReviewAvailable ||
          (initial.manager && (initial.tagsAvailable || initial.tagIndexBackfillAvailable)) ||
          initial.claimAvailable) && (
          <details>
            <summary>More tools</summary>
            <nav className="lead-shortcuts" aria-label="Enquiry tools">
              {initial.teamDocumentExpiryAvailable && (
                <p>
                  <Link to="/admin/document-expiry">Review team document expiry</Link>
                </p>
              )}
              {initial.communicationReviewAvailable && (
                <p>
                  <Link to="/admin/communication-review">Review communication permissions</Link>
                </p>
              )}
              {initial.nextActionReviewAvailable && (
                <p>
                  <Link to="/admin/next-action-review">Review missing next actions</Link>
                </p>
              )}

              {initial.manager && initial.tagsAvailable && (
                <p>
                  <Link to="/admin/lead-bulk-tags">Bulk tags</Link>
                </p>
              )}
              {initial.manager && initial.tagIndexBackfillAvailable && (
                <p>
                  <Link to="/admin/lead-tag-backfill">Prepare tag search</Link>
                </p>
              )}
              {initial.claimAvailable && (
                <p>
                  <Link to="/admin/claim-queue">Available enquiries</Link>
                </p>
              )}
            </nav>
          </details>
        )}
        {initial.manager && (
          <details>
            <summary aria-label="Counselor routing settings">Routing</summary>
            <p>
              Set who can receive unassigned enquiries through round robin and how many active enquiries they
              can carry.
            </p>
            {assignees
              .filter((member) => member.role === "counselor")
              .map((member) => (
                <Form key={member.$id} method="post" className="crm-form">
                  <input type="hidden" name="intent" value="routing-settings" />
                  <input type="hidden" name="counselor" value={member.$id} />
                  <fieldset className="crm-two-col">
                    <legend>{member.name}</legend>
                    <label>
                      Availability
                      <select name="availability" defaultValue={member.routingAvailability || "paused"}>
                        <option value="paused">Paused</option>
                        <option value="available">Available</option>
                      </select>
                    </label>
                    <label>
                      Active enquiry limit
                      <input
                        name="capacity"
                        type="number"
                        min={1}
                        max={100}
                        required
                        defaultValue={member.routingCapacity || "10"}
                      />
                    </label>
                  </fieldset>
                  <div>
                    <Submit>Save routing settings</Submit>
                  </div>
                </Form>
              ))}
            {initial.routingSpecialtiesAvailable && (
              <>
                <p>
                  Optional exact routing matches. Leave a field empty for any value. Team values are CRM team
                  references; missing enquiry values do not match a restricted field.
                </p>
                {assignees
                  .filter((member) => member.role === "counselor")
                  .map((member) => (
                    <RoutingSpecialtiesForm
                      key={member.$id}
                      member={member}
                      branchesAvailable={initial.routingBranchesAvailable}
                    />
                  ))}
              </>
            )}
          </details>
        )}
        {initial.views && (
          <details>
            <summary>Saved views ({initial.views.length})</summary>
            {initial.views.length === 0 ? (
              <p>Apply a stage or priority filter to save your first view.</p>
            ) : (
              <ul className="flex flex-wrap gap-2">
                {initial.views.map((view) => (
                  <li key={view.$id}>
                    <Link
                      className="crm-button secondary"
                      to={`?${viewQuery(view.stage, view.priority, view.filters || {})}`}
                    >
                      {[
                        view.stage === noFirstContactStage ? "No first contact" : view.stage,
                        view.priority,
                        ...Object.entries(view.filters || {}).map(([key, value]) => `${key}: ${value}`),
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {permissionFilter && !initial.permissionViewsAvailable && (
              <p>Clear the communication filter before saving a view; it is not saved.</p>
            )}
            {(!permissionFilter || initial.permissionViewsAvailable) &&
              (stage || priority || Object.keys(currentFilters).length > 0) && (
                <Form method="post" className="crm-form">
                  <input type="hidden" name="intent" value={saved ? "remove-view" : "save-view"} />
                  <input type="hidden" name="stage" value={stage} />
                  <input type="hidden" name="priority" value={priority} />
                  {initial.expandedViewsAvailable && (
                    <>
                      <input type="hidden" name="assigned" value={ownerFilter} />
                      <input type="hidden" name="team" value={teamFilter} />
                      <input type="hidden" name="service" value={serviceFilter} />
                      <input type="hidden" name="destination" value={destinationFilter} />
                      <input type="hidden" name="source" value={sourceFilter} />
                      <input type="hidden" name="from" value={receivedFrom} />
                      <input type="hidden" name="through" value={receivedThrough} />
                      <input type="hidden" name="tag" value={tagFilter} />
                      <input type="hidden" name="intake" value={intakeFilter} />
                      <input type="hidden" name="permission" value={permissionFilter} />
                    </>
                  )}
                  {search && <p>Free-text search is not saved in views.</p>}
                  {!initial.expandedViewsAvailable &&
                    (ownerFilter ||
                      serviceFilter ||
                      destinationFilter ||
                      sourceFilter ||
                      receivedFrom ||
                      receivedThrough ||
                      teamFilter ||
                      tagFilter ||
                      intakeFilter) && <p>Saved views include stage and priority only.</p>}
                  <div>
                    <Submit>{saved ? "Remove current view" : "Save current filters"}</Submit>
                  </div>
                </Form>
              )}
          </details>
        )}
      </div>
      {initial.create && <NewLeadForm submissionId={initial.submissionId} manager={initial.manager} />}
      <section className="crm-panel crm-lead-view">
        <Form
          method="post"
          className="crm-filters"
          key={`${search}:${stage}:${priority}:${ownerFilter}:${serviceFilter}:${destinationFilter}:${sourceFilter}:${receivedFrom}:${receivedThrough}:${teamFilter}:${tagFilter}:${intakeFilter}:${permissionFilter}`}
        >
          <input type="hidden" name="intent" value="search" />
          <div className="crm-search">
            <Search size={18} aria-hidden="true" />
            <input
              aria-label="Search by name, email, phone or enquiry reference"
              name="q"
              defaultValue={search}
              placeholder="Name, email, phone or ref"
              minLength={3}
              maxLength={254}
            />
          </div>
          <select aria-label="Filter by stage" name="stage" defaultValue={stage}>
            <option value="">All stages</option>
            <option value={noFirstContactStage}>No first contact</option>
            {stages.map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
          <select aria-label="Filter by priority" name="priority" defaultValue={priority}>
            <option value="">All priorities</option>
            {priorities.map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
          {initial.manager && (
            <select aria-label="Filter by counselor" name="assigned" defaultValue={ownerFilter}>
              <option value="">All counselors</option>
              <option value="-">Unassigned</option>
              {assignees.map((member) => (
                <option key={member.$id} value={member.$id}>
                  {member.name}
                </option>
              ))}
            </select>
          )}
          <button className="crm-button">Apply filters</button>
          {(search || stage || priority || ownerFilter || count > 0 || page > 1) && (
            <Link to="/admin/leads" className="crm-button secondary">
              Clear filters
            </Link>
          )}
          {(initial.extraFiltersAvailable ||
            initial.sourceDateAvailable ||
            initial.filterTeams ||
            initial.intakeFilterAvailable ||
            initial.permissionFilterAvailable ||
            initial.tagFilterAvailable) && (
            <details className="lead-filters-more" open={count > 0}>
              <summary>
                <SlidersHorizontal size={15} aria-hidden="true" />
                More filters{count > 0 ? " (" + count + ")" : ""}
              </summary>
              <div className="lead-filter-fields">
                {initial.extraFiltersAvailable && (
                  <>
                    <input
                      aria-label="Filter by exact service"
                      name="service"
                      defaultValue={serviceFilter}
                      maxLength={100}
                      placeholder="Exact service"
                    />
                    <input
                      aria-label="Filter by exact destination"
                      name="destination"
                      defaultValue={destinationFilter}
                      maxLength={150}
                      placeholder="Exact destination"
                    />
                  </>
                )}
                {initial.sourceDateAvailable && (
                  <>
                    <input
                      aria-label="Filter by source"
                      name="source"
                      defaultValue={sourceFilter}
                      maxLength={500}
                      placeholder="Exact source"
                    />
                    <label>
                      Received from (UTC)
                      <input type="date" name="from" defaultValue={receivedFrom} />
                    </label>
                    <label>
                      Received through (UTC)
                      <input type="date" name="through" defaultValue={receivedThrough} />
                    </label>
                  </>
                )}
                {initial.filterTeams && (
                  <select aria-label="Filter by team" name="team" defaultValue={teamFilter}>
                    <option value="">All teams</option>
                    {initial.filterTeams.teams.map((team) => (
                      <option key={team.id} value={team.id}>
                        {team.name} · {team.branch}
                        {team.status === "inactive" ? " (inactive)" : ""}
                      </option>
                    ))}
                  </select>
                )}
                {initial.intakeFilterAvailable && (
                  <input
                    aria-label="Filter by exact education intake"
                    name="intake"
                    defaultValue={intakeFilter}
                    maxLength={200}
                    placeholder="Exact education intake"
                  />
                )}
                {initial.permissionFilterAvailable && (
                  <select
                    aria-label="Filter by recorded communication permission"
                    name="permission"
                    defaultValue={permissionFilter}
                  >
                    <option value="">All communication statuses</option>
                    {communicationReviewFilters
                      .filter((value) => value !== "all")
                      .map((value) => (
                        <option key={value} value={value}>
                          {communicationReviewLabels[value]}
                        </option>
                      ))}
                  </select>
                )}
                {initial.tagFilterAvailable && (
                  <input
                    aria-label="Filter by tag"
                    name="tag"
                    defaultValue={tagFilter}
                    maxLength={40}
                    placeholder="Exact tag"
                  />
                )}
              </div>
              {permissionFilter && (
                <p className="crm-muted crm-padded">
                  Recorded permission is not marketing consent. Results and counts may change while scanning.{" "}
                  {!initial.permissionViewsAvailable && "This filter is excluded from saved views."}
                </p>
              )}
              {initial.filterTeams?.limited && (
                <p className="crm-muted crm-padded">Only the first 100 teams are shown.</p>
              )}
              {initial.intakeFilterAvailable && (
                <p className="crm-muted crm-padded">
                  Intake matches saved education profiles exactly. Selected records are checked again before
                  bulk updates.
                </p>
              )}
              {initial.extraFiltersAvailable && (
                <p className="crm-muted crm-padded">
                  Enter the stored service and destination values; matching depends on database collation.
                </p>
              )}
            </details>
          )}
        </Form>
        {stage === noFirstContactStage && (
          <p className="crm-muted crm-padded">
            Based on the New and Attempting contact stages
            {initial.connectedProjectionAvailable
              ? " and available recorded connections. Older history may be incomplete."
              : "; contact history may be incomplete."}
          </p>
        )}
        {moved && (
          <p className="crm-success" role="status">
            The enquiry you opened is no longer on this page. Your filters are still applied.
          </p>
        )}
        {applied.leads ? (
          <>
            <div className="lead-bar lead-summary">
              <h2 id="lead-page-summary" tabIndex={-1}>
                {leads.total} {leads.total === 1 ? "enquiry" : "enquiries"} · Page {page}
              </h2>
              {leads.total > 0 && !!leads.documents.length && (
                <span>
                  {(page - 1) * 25 + 1}–{(page - 1) * 25 + leads.documents.length} of {leads.total}
                </span>
              )}
            </div>
            <LeadBatch
              key={JSON.stringify([
                pageKey,
                allFields,
                result?.kind === "bulk" ? result.batchId : "",
                leads.documents.map((row) => [row.$id, row.version]),
              ])}
              rows={leads.documents}
              team={initial.team}
              assignees={assignees}
              followUpBatchId={initial.followUpBatchId}
              reminderOffsetsAvailable={initial.reminderOffsetsAvailable}
              filters={allFields}
              manager={initial.manager}
              open={open}
            />
            {!leads.documents.length && (
              <Empty title={page > 1 ? "No more enquiries on this page" : "No enquiries in this view"}>
                {page > 1
                  ? "Return to the previous page or start at page one."
                  : "Try a different search or clear your filters."}
              </Empty>
            )}
            <div className="crm-pagination">
              <span>
                {leads.total} enquiries · Page {page}
              </span>
              <Form method="post">
                <input type="hidden" name="intent" value="search" />
                <PageFields filters={filters} />
                {page > 2 && (
                  <button name="page" value="1">
                    First page
                  </button>
                )}
                {page > 1 && (
                  <button name="page" value={page - 1}>
                    ← Previous
                  </button>
                )}
                {page < 10_000 && page * 25 < leads.total && (
                  <button name="page" value={page + 1}>
                    Next →
                  </button>
                )}
              </Form>
            </div>
          </>
        ) : (
          <Form method="post" className="crm-padded">
            <PageFields filters={allFields} />
            <button name="intent" value="search" className="crm-button">
              Reload results
            </button>
          </Form>
        )}
      </section>
    </>
  );
}
