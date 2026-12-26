import { closureStages, stages, type Lead } from "./domain";

export const reminderWindows = ["overdue", "today", "later"] as const;
export type ReminderWindow = (typeof reminderWindows)[number];
export type ReminderScope = "mine" | "all" | "unassigned";
export const reminderLabels = { overdue: "Overdue", today: "Today", later: "Later" } as const;
export const reminderScopes = { mine: "Mine", all: "Everyone", unassigned: "Unassigned" } as const;
export const reminderStages = stages.filter((stage) => !closureStages.some((value) => value === stage));

export function canEditReminder(lead: Pick<Lead, "stage" | "duplicateOf">) {
  return !lead.duplicateOf && reminderStages.some((stage) => stage === lead.stage);
}

export function canonicalReminder(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(value) &&
    Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString() === value
  );
}

// Earlier records may omit fractional seconds. Compare and edit the same
// instant without changing the original row until an explicit save.
export function reminderInstant(value: unknown) {
  if (value === "" || value == null) return "";
  if (typeof value !== "string") return undefined;
  const result = value.replace(/(T\d\d:\d\d:\d\d)Z$/, "$1.000Z");
  return canonicalReminder(result) ? result : undefined;
}

// A task can share the same time. Changing this field never changes that task.
export function reminderChange(before: string, after: string) {
  return !after
    ? "Enquiry reminder cleared"
    : before
      ? "Enquiry reminder rescheduled"
      : "Enquiry reminder set";
}

export function reminderHistory(event: string, details: unknown) {
  if (!details || typeof details !== "object") return;
  const { before, after } = details as {
    before?: { nextFollowUp?: unknown };
    after?: { nextFollowUp?: unknown };
  };
  if (typeof before?.nextFollowUp !== "string" || typeof after?.nextFollowUp !== "string") return;
  const from = reminderInstant(before.nextFollowUp),
    to = reminderInstant(after.nextFollowUp);
  if (from === undefined || to === undefined || from === to) return;
  if (event !== "Lead updated" && event !== reminderChange(from, to)) return;
  return { from, to };
}
// Rebuild the internal destination from a small allowlist. Never follow an
// arbitrary return URL or attach a name, search or reason to a link.
export function reminderReturn(value: unknown) {
  if (typeof value !== "string" || value.length > 180 || !value.startsWith("?")) return;
  const params = new URLSearchParams(value);
  const scope = params.get("scope"),
    window = params.get("window"),
    page = params.get("page"),
    asOf = params.get("asOf");
  if (
    params.size !== 4 ||
    !scope ||
    !Object.hasOwn(reminderScopes, scope) ||
    !window ||
    !reminderWindows.some((w) => w === window) ||
    !page ||
    !/^[1-9]\d{0,3}$/.test(page) ||
    !canonicalReminder(asOf)
  )
    return;
  return "/admin/enquiry-reminders?" + new URLSearchParams({ scope, window, page, asOf });
}
