import { canManage, noFirstContactStage, priorities, stages, type Staff } from "./domain";
import { leadsFor, queuePage } from "./crm.server";
import { intakeLeadsFor } from "./intake-leads.server";
import { permissionFilteredLeads } from "./permission-filter.server";
import { taggedLeadsFor } from "./tagged-leads.server";

export type LeadPageQuery = {
  search: string;
  stage: string;
  priority: string;
  owner: string;
  page: number;
  service: string;
  destination: string;
  source: string;
  receivedFrom: string;
  receivedThrough: string;
  team: string;
  tag: string;
  intake: string;
  permission: string;
};

export function readLeadPage(staff: Staff, view: LeadPageQuery) {
  if (view.owner && !canManage(staff)) throw new Response("Management access required.", { status: 403 });
  if (view.permission) return permissionFilteredLeads(staff, view);
  if (view.intake) return intakeLeadsFor(staff, view);
  if (view.tag) return taggedLeadsFor(staff, view);
  const {
    search,
    stage,
    page,
    priority,
    owner,
    service,
    destination,
    source,
    receivedFrom,
    receivedThrough,
    team,
  } = view;
  return leadsFor(
    staff,
    search,
    stage,
    page,
    priority,
    owner,
    service,
    destination,
    source,
    receivedFrom,
    receivedThrough,
    team,
  );
}

// A batch must use the same validation, filters and permission gates as the list.
export function mobileLeadQuery(staff: Staff, input: unknown, batch = false): LeadPageQuery {
  if (!input || typeof input !== "object" || Array.isArray(input))
    throw new Response("Invalid lead filters.", { status: 400 });
  const body = input as Record<string, unknown>;
  const limits = {
    q: 254,
    stage: 50,
    priority: 20,
    owner: 36,
    service: 100,
    destination: 150,
    source: 500,
    receivedFrom: 10,
    receivedThrough: 10,
    team: 36,
    tag: 40,
    intake: 200,
    permission: 20,
  };
  if (
    batch &&
    (Object.keys(body).some((key) => key !== "page" && !Object.hasOwn(limits, key)) ||
      !Number.isInteger(body.page) ||
      Number(body.page) < 1 ||
      Number(body.page) > 10000)
  ) {
    throw new Response("Invalid review page.", { status: 400 });
  }
  if (typeof body.q !== "string") throw new Response("Invalid search.", { status: 400 });
  function value(key: keyof typeof limits) {
    const field = body[key] === undefined ? "" : body[key];
    if (typeof field !== "string" || field.trim().length > limits[key])
      throw new Response("Invalid lead filters.", { status: 400 });
    return field.trim();
  }
  const search = value("q"),
    stage = value("stage"),
    priority = value("priority"),
    owner = value("owner");
  if (search && search.length < 3)
    throw new Response("Enter between 3 and 254 characters to search.", { status: 400 });
  if (
    (stage && stage !== noFirstContactStage && !stages.some((item) => item === stage)) ||
    (priority && !priorities.some((item) => item === priority))
  )
    throw new Response("Invalid lead filters.", { status: 400 });
  if (owner && owner !== "-" && !/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(owner))
    throw new Response("Invalid owner filter.", { status: 400 });
  if (owner && !canManage(staff)) throw new Response("Management access required.", { status: 403 });
  const team = value("team"),
    tag = value("tag"),
    intake = value("intake"),
    permission = value("permission");
  if (
    (team && process.env.CRM_MOBILE_LEAD_TEAM_FILTER_ENABLED !== "true") ||
    (tag && process.env.CRM_MOBILE_LEAD_TAG_FILTER_ENABLED !== "true") ||
    (intake && process.env.CRM_MOBILE_INTAKE_FILTER_ENABLED !== "true") ||
    (permission && process.env.CRM_MOBILE_LEAD_PERMISSION_FILTER_ENABLED !== "true")
  ) {
    throw new Response("Requested filter is unavailable.", { status: 404 });
  }
  const page = queuePage(typeof body.page === "number" ? String(body.page) : null);
  return {
    search,
    stage,
    priority,
    owner,
    page,
    team,
    tag,
    intake,
    permission,
    service: value("service"),
    destination: value("destination"),
    source: value("source"),
    receivedFrom: value("receivedFrom"),
    receivedThrough: value("receivedThrough"),
  };
}
