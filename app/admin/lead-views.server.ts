import { createHash } from "node:crypto";
import {
  AppwriteError,
  appwrite,
  createDocument,
  getDocument,
  listDocuments,
  query,
  updateDocument,
} from "~/lib/appwrite.server";
import { allow, listStaff, serialized, staffAccessLock } from "./crm.server";
import {
  canManage,
  canUseCRM,
  isRestrictedManager,
  priorities,
  stages,
  noFirstContactStage,
  stageLabel,
  type Staff,
} from "./domain";
import { savedFilters, type SavedFilters } from "./lead-view-filters";
import { leadTeamFilterOptions } from "./lead-team-filter.server";

type LeadView = {
  $id: string;
  staffId: string;
  stage: string;
  priority: string;
  filterJson?: string;
  viewName?: string;
  $createdAt?: string;
  $updatedAt?: string;
};
type View = {
  $id: string;
  stage: string;
  priority: string;
  filters: SavedFilters;
  revision: string;
  name: string;
};
export type ViewEdit = { name?: unknown; revision?: unknown };
const digest = (value: unknown) =>
  createHash("sha256").update(JSON.stringify(value)).digest("hex").slice(0, 36);
// Keep the existing namespace and IDs byte-for-byte for older clients.
const permissionNamespace = (staffId: string) =>
  "~pv" + createHash("sha256").update(staffId).digest("hex").slice(0, 33);
const permissionEnabled = () =>
  process.env.CRM_LEAD_PERMISSION_SAVED_VIEWS_ENABLED === "true" &&
  process.env.CRM_LEAD_PERMISSION_FILTER_ENABLED === "true" &&
  process.env.CRM_COMMUNICATION_PREFERENCES_ENABLED === "true";
const extendedEnabled = () => process.env.CRM_LEAD_VIEWS_EXTENDED_ENABLED === "true";
export const viewNamesEnabled = () => process.env.CRM_LEAD_VIEW_NAMES_ENABLED === "true";
const stale = () =>
  new Response("This view changed or is no longer available. Refresh your saved views.", { status: 409 });
const damaged = () => new Response("A saved view needs administrator review.", { status: 503 });
const validCriteria = (stage: string, priority: string, filters: SavedFilters) =>
  typeof stage === "string" &&
  typeof priority === "string" &&
  (stage || priority || Object.keys(filters).length) &&
  (!stage || stage === noFirstContactStage || stages.some((value) => value === stage)) &&
  (!priority || priorities.some((value) => value === priority));
function checkedName(input: unknown) {
  if (
    typeof input !== "string" ||
    input.length > 64 ||
    /[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(input)
  )
    throw new Response("Use a single line of up to 64 characters for the view name.", { status: 400 });
  const name = input.trim().replace(/\s+/g, " ");
  if (!name || /@|(?:\d[ ().+-]*){8,}/.test(name))
    throw new Response("Use a short filter name without contact details.", {
      status: 400,
    });
  return name;
}
function present(row: LeadView, staffId: string, permission: boolean): View {
  if (!row.$id || row.staffId !== staffId) throw damaged();
  let filters: SavedFilters = {},
    name = "";
  try {
    if (row.filterJson) filters = savedFilters(JSON.parse(row.filterJson));
    if (viewNamesEnabled() && row.viewName) name = checkedName(row.viewName);
  } catch {
    throw damaged();
  }
  if (!validCriteria(row.stage, row.priority, filters) || !!filters.permission !== permission)
    throw damaged();
  const revision = digest([
    row.$id,
    row.$createdAt,
    row.$updatedAt,
    row.stage,
    row.priority,
    filters,
    row.viewName || "",
  ]);
  return {
    $id: row.$id,
    stage: row.stage,
    priority: row.priority,
    filters,
    name,
    revision,
  };
}
async function currentActor(staff: Staff) {
  const current = await getDocument<Staff>("staff", staff.$id).catch((error) => {
    if (error instanceof AppwriteError && error.status === 404)
      throw new Response("Access changed.", { status: 403 });
    throw error;
  });
  allow(
    current.$id === staff.$id &&
      current.role === staff.role &&
      current.active &&
      !current.revocationPending &&
      canUseCRM(current) &&
      canManage(current) === canManage(staff) &&
      (!isRestrictedManager(current) || current.teamId === staff.teamId),
  );
  return current;
}
export async function leadViews(staff: Staff, includeExtended = false, includePermission = false) {
  allow(staff.active && !staff.revocationPending && canUseCRM(staff));
  const expanded = includeExtended && extendedEnabled();
  async function fetchRows(staffId: string, permission: boolean) {
    const page = await listDocuments<LeadView>("lead_views", [
      query("equal", "staffId", [staffId]),
      query("limit", undefined, [100]),
    ]);
    if (page.total > (permission ? 45 : 100) || page.total !== page.documents.length) throw damaged();
    return page.documents.map((row) => present(row, staffId, permission));
  }
  let rows: View[];
  try {
    rows = await fetchRows(staff.$id, false);
    if (expanded && includePermission && permissionEnabled())
      rows.push(...(await fetchRows(permissionNamespace(staff.$id), true)));
  } catch (error) {
    if (error instanceof AppwriteError && error.status === 404) return null;
    throw error;
  }
  if (expanded || viewNamesEnabled()) await currentActor(staff);
  return rows.filter((row) => expanded || !Object.keys(row.filters).length);
}

function unavailable(staff: Staff, filters: SavedFilters, mobile: boolean) {
  if (!canManage(staff) && (filters.owner || filters.team))
    return "Management access is required for this view.";
  if (
    (filters.service || filters.destination) &&
    process.env.CRM_LEAD_SERVICE_DESTINATION_FILTERS_ENABLED !== "true"
  )
    return "Service and destination filters are unavailable.";
  if (
    (filters.source || filters.receivedFrom || filters.receivedThrough) &&
    process.env.CRM_LEAD_SOURCE_DATE_FILTERS_ENABLED !== "true"
  )
    return "Source and received dates are unavailable.";
  if (
    filters.team &&
    (process.env.CRM_LEAD_TEAM_FILTER_ENABLED !== "true" ||
      (mobile && process.env.CRM_MOBILE_LEAD_TEAM_FILTER_ENABLED !== "true"))
  )
    return "Team filtering is unavailable.";
  if (
    filters.tag &&
    (process.env.CRM_LEAD_TAG_FILTER_ENABLED !== "true" ||
      process.env.CRM_LEAD_TAG_INDEX_WRITE_ENABLED !== "true" ||
      (mobile && process.env.CRM_MOBILE_LEAD_TAG_FILTER_ENABLED !== "true"))
  )
    return "Tag filtering is unavailable.";
  if (
    filters.intake &&
    (process.env.CRM_INTAKE_FILTER_ENABLED !== "true" ||
      process.env.CRM_EDUCATION_PROFILE_ENABLED !== "true" ||
      (mobile && process.env.CRM_MOBILE_INTAKE_FILTER_ENABLED !== "true"))
  )
    return "Intake filtering is unavailable.";
  if (
    filters.permission &&
    (!permissionEnabled() || (mobile && process.env.CRM_MOBILE_LEAD_PERMISSION_FILTER_ENABLED !== "true"))
  )
    return "Communication filtering is unavailable.";
  return "";
}

type Directory = {
  people?: Staff[];
  teams?: { id: string; name: string; branch: string; status: string }[];
};
export async function describeViews(staff: Staff, rows: View[], mobile = false, directory: Directory = {}) {
  // Resolve only the labels used by this account. Never send directory entries as view data.
  const needs = (key: "owner" | "team") =>
    rows.some(({ filters }) => filters[key] && filters[key] !== "-" && !unavailable(staff, filters, mobile));
  const [people, teams] = await Promise.all([
    directory.people ?? (needs("owner") ? listStaff() : []),
    directory.teams ?? (needs("team") ? leadTeamFilterOptions(staff).then((result) => result.teams) : []),
  ]);
  const result = rows.map((row) => {
    const f = row.filters;
    let blocked = unavailable(staff, f, mobile);
    const owner =
      !blocked && f.owner && f.owner !== "-"
        ? people.find(
            (person) =>
              person.$id === f.owner &&
              person.active &&
              !person.revocationPending &&
              !isRestrictedManager(person) &&
              canUseCRM(person),
          )
        : undefined;
    const team =
      !blocked && f.team ? teams.find((item) => item.id === f.team && item.status !== "inactive") : undefined;
    if (!blocked && f.owner && f.owner !== "-" && !owner)
      blocked = "This counselor is no longer available. Check the assignment filter.";
    if (!blocked && f.team && !team) blocked = "This team is no longer available. Check the team filter.";
    return {
      ...row,
      ...(blocked ? { blocked } : {}),
      ...(owner ? { ownerLabel: owner.name } : {}),
      ...(team ? { teamLabel: [team.name, team.branch].filter(Boolean).join(" · ") } : {}),
    };
  });
  if ((needs("team") && !directory.teams) || (needs("owner") && !directory.people)) await currentActor(staff);
  return result;
}

export async function resolveView(staff: Staff, revision: unknown, mobile = false) {
  if (typeof revision !== "string" || !/^[a-f0-9]{36}$/.test(revision)) throw stale();
  const expanded = !mobile || process.env.CRM_MOBILE_LEAD_VIEWS_EXTENDED_ENABLED === "true";
  const rows = await leadViews(
    staff,
    expanded,
    !mobile || process.env.CRM_MOBILE_LEAD_PERMISSION_FILTER_ENABLED === "true",
  );
  const row = rows?.find((item) => item.revision === revision);
  if (!row) throw stale();
  const [current] = await describeViews(staff, [row], mobile);
  if (current.blocked) throw stale();
  return current;
}

export async function changeLeadView(
  staff: Staff,
  operation: "save" | "remove" | "rename",
  stage: string,
  priority: string,
  filterInput?: unknown,
  edit: ViewEdit = {},
) {
  allow(staff.active && !staff.revocationPending && canUseCRM(staff));
  const filters = savedFilters(filterInput),
    extended = Object.keys(filters).length > 0;
  if (extended && !extendedEnabled())
    throw new Response("Expanded saved views are unavailable.", {
      status: 404,
    });
  if (filters.permission && !permissionEnabled())
    throw new Response("Communication saved views are unavailable.", {
      status: 404,
    });
  if (!validCriteria(stage, priority, filters) || !["save", "remove", "rename"].includes(operation))
    throw new Response("Choose valid filters to save.", { status: 400 });
  if (
    (operation === "save" && edit.revision !== undefined) ||
    (operation === "remove" && edit.name !== undefined) ||
    (operation === "rename" && (edit.revision === undefined || edit.name === undefined)) ||
    (edit.revision !== undefined &&
      (typeof edit.revision !== "string" || !/^[a-f0-9]{36}$/.test(edit.revision)))
  )
    throw new Response("Refresh the saved view before changing it.", {
      status: 400,
    });
  if ((operation === "rename" || edit.name !== undefined) && !viewNamesEnabled())
    throw new Response("View naming is unavailable.", { status: 404 });
  const name = edit.name === undefined ? "" : checkedName(edit.name);
  if (operation === "save") {
    if ((filters.owner || filters.team) && !canManage(staff))
      throw new Response("Management access required.", { status: 403 });
    const blocked = unavailable(staff, filters, false);
    if (blocked) throw new Response(blocked, { status: 400 });
    if (JSON.stringify(filters).length > 2048)
      throw new Response("Shorten the filters to save this view.", {
        status: 400,
      });
  }
  const id = digest(extended ? ["v2", staff.$id, stage, priority, filters] : [staff.$id, stage, priority]);
  const staffId = filters.permission ? permissionNamespace(staff.$id) : staff.$id;
  return serialized(staffAccessLock, async () => {
    const current = await currentActor(staff);
    if (operation === "save" && (filters.owner || filters.team) && !canManage(current))
      throw new Response("Management access required.", { status: 403 });
    const rows = await leadViews(current, true, true);
    if (!rows) throw new AppwriteError(404);
    const existing = rows.find((row) => row.$id === id);
    if (operation === "save" && !existing && (filters.owner || filters.team)) {
      const [candidate] = await describeViews(current, [
        { $id: id, stage, priority, filters, name, revision: "" },
      ]);
      if (candidate.blocked) throw new Response(candidate.blocked, { status: 400 });
    }
    if (operation === "remove") {
      if (!existing) return;
      if (edit.revision !== undefined && existing.revision !== edit.revision) throw stale();
      try {
        const database = encodeURIComponent(process.env.APPWRITE_DATABASE_ID!);
        await appwrite("/databases/" + database + "/collections/lead_views/documents/" + id, {
          method: "DELETE",
        });
      } catch (error) {
        if (!(error instanceof AppwriteError && error.status === 404)) throw error;
      }
      return;
    }
    if (operation === "rename" && !existing) throw stale();
    if (existing) {
      if (
        (operation === "save" && (!name || name === existing.name)) ||
        (operation === "rename" && name === existing.name)
      )
        return;
      if (operation === "save" || edit.revision !== existing.revision) throw stale();
    }
    if (name && rows.some((row) => row.$id !== id && row.name.toLowerCase() === name.toLowerCase()))
      throw new Response("Choose another name. You already use this one.", {
        status: 400,
      });
    if (operation === "rename") {
      await updateDocument<LeadView>("lead_views", id, { viewName: name });
      return;
    }
    if (extended && rows.filter((row) => Object.keys(row.filters).length).length >= 45)
      throw new Response("You can save up to 45 expanded views.", {
        status: 400,
      });
    if (rows.filter((row) => Boolean(row.filters.permission) === Boolean(filters.permission)).length >= 100)
      throw new Response("You have reached the saved view limit.", {
        status: 400,
      });
    if (
      rows.some(
        (row) =>
          stageLabel(row.stage) === stageLabel(stage) &&
          row.priority === priority &&
          JSON.stringify(row.filters) === JSON.stringify(filters),
      )
    )
      throw new Response("These filters are already saved.", { status: 409 });
    try {
      await createDocument(
        "lead_views",
        {
          staffId,
          stage,
          priority,
          ...(extended ? { filterJson: JSON.stringify(filters) } : {}),
          ...(name ? { viewName: name } : {}),
        },
        id,
      );
    } catch (error) {
      if (error instanceof AppwriteError && error.status === 409) throw stale();
      throw error;
    }
  });
}

export async function viewQueryFor(staff: Staff, revision: unknown, mobile = false) {
  const row = await resolveView(staff, revision, mobile);
  const {
    owner = "",
    team = "",
    service = "",
    destination = "",
    source = "",
    receivedFrom = "",
    receivedThrough = "",
    intake = "",
    tag = "",
    permission = "",
  } = row.filters;
  return {
    search: "",
    page: 1,
    stage: stageLabel(row.stage),
    priority: row.priority,
    owner,
    team,
    service,
    destination,
    source,
    receivedFrom,
    receivedThrough,
    intake,
    tag,
    permission,
  };
}
