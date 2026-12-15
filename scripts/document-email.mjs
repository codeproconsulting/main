// Shared by the authenticated CRM and the private Resend worker. No environment
// loading or worker startup on import. All outbound text comes from this module.
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { canManage, canAccessLead, caseStagesFor, isRestrictedManager } from "../app/admin/domain.ts";
import { documentCategories, documentChecklist, documentState } from "../app/admin/document-domain.ts";
import { q } from "./appwrite-client.mjs";

const hash = (text) => createHash("sha256").update(text).digest("hex");
const idPattern = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/;
const eventPattern = /^[0-9a-f]{32}$/;
const digestPattern = /^[0-9a-f]{64}$/;
const day = 86_400_000;
const validId = (value) => typeof value === "string" && idPattern.test(value);
const integer = (value, min = 1) => Number.isSafeInteger(value) && value >= min;
const categoryAllowed = (value) => documentCategories.includes(value);
const messageText = (category) =>
  [
    "Hello,",
    "",
    "We need the following document to continue reviewing your application with ProConsulting.",
    "",
    category,
    "",
    "Please contact your ProConsulting counsellor using your usual contact method to arrange a secure handover. Do not send identity documents or financial information by email.",
    "",
    "If you have already provided this document, please let your counsellor know. You can also ask your counsellor to stop email requests at any time.",
    "",
    "ProConsulting",
  ].join("\n");
const subject = "A document request from ProConsulting";

export function documentEmailConfig(env) {
  if (
    env.CRM_DOCUMENT_REQUEST_EMAIL_ENABLED !== "true" ||
    env.ENABLE_RESEND_OUTBOX !== "true" ||
    env.CRM_CASE_CHECKLISTS_ENABLED !== "true" ||
    env.CRM_COMMUNICATION_PREFERENCES_ENABLED !== "true"
  )
    return null;
  const from = env.RESEND_FROM?.trim();
  const secret = env.CRM_DOCUMENT_EMAIL_SECRET;
  if (!from || from.length > 320 || /[\r\n]/.test(from) || !secret || secret.trim().length < 32) return null;
  return { from, secret, versioning: env.CRM_DOCUMENT_VERSIONING_ENABLED === "true" };
}

class Refusal extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
const refuse = (status = 409, message = "The request changed. Refresh the checklist and review it again.") => {
  throw new Refusal(status, message);
};
const deny = () => refuse(403, "You no longer have access to this application.");
const noPermission = () =>
  refuse(
    409,
    "Check the current email address, preferred channel, permission and contact restrictions before requesting a document.",
  );
const noRequest = () =>
  refuse(409, "Only missing, expired or replacement documents can be requested. Refresh the current checklist.");
const conflict = () => refuse(409, "A request already exists or its status changed. Check email status.");
function equal(left, right) {
  return (
    typeof left === "string" &&
    digestPattern.test(left) &&
    typeof right === "string" &&
    digestPattern.test(right) &&
    timingSafeEqual(Buffer.from(left, "hex"), Buffer.from(right, "hex"))
  );
}
function signature(config, values) {
  return createHmac("sha256", config.secret).update(JSON.stringify(values)).digest("hex");
}
function address(value) {
  if (
    typeof value !== "string" ||
    value.length > 254 ||
    value !== value.trim() ||
    !/^[A-Za-z0-9!#$%&'*+/=?^_`{|}~.-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/.test(value)
  )
    noPermission();
  const [local, domain] = value.split("@");
  if (
    local.length > 64 ||
    local.startsWith(".") ||
    local.endsWith(".") ||
    local.includes("..") ||
    domain.split(".").some((part) => part.length > 63 || part.startsWith("-") || part.endsWith("-"))
  )
    noPermission();
  return value;
}
function inHours(time, zone) {
  try {
    const hour = Number(
      new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: zone }).format(time),
    );
    return hour >= 9 && hour < 18;
  } catch {
    noPermission();
  }
}
function nextWindow(time, zone) {
  if (inHours(time, zone)) return time;
  let at = Math.floor(time / 900000) * 900000 + 900000;
  for (; at <= time + day; at += 900000) if (inHours(at, zone)) return at;
  noPermission();
}
function requestId(caseId, category, previous) {
  return hash(JSON.stringify(["document-email-v1", caseId, category, previous])).slice(0, 32);
}
function verifyPrevious(row, caseId, leadId, category) {
  if (
    !row ||
    row.documentCaseId !== caseId ||
    row.documentLeadId !== leadId ||
    row.documentCategory !== category ||
    !validId(row.documentActorId) ||
    row.noticeId ||
    row.digestId ||
    !digestPattern.test(row.documentDigest) ||
    (row.documentPreviousId && !eventPattern.test(row.documentPreviousId)) ||
    row.$id !== requestId(caseId, category, row.documentPreviousId || "") ||
    !integer(row.attempts, 0) ||
    !Number.isFinite(Date.parse(row.$createdAt)) ||
    !["queued", "accepted", "review", "failed", "suppressed", "cancelled"].includes(row.status)
  )
    refuse(409, "The previous email needs administrator review.");
}
function reusable(previous, clock) {
  if (!previous) return true;
  if (["cancelled", "failed", "suppressed"].includes(previous.status)) return true;
  return (
    previous.status === "accepted" &&
    !!previous.providerId &&
    Number.isFinite(Date.parse(previous.$updatedAt)) &&
    clock - Date.parse(previous.$updatedAt) >= day
  );
}

function validateIntent(input) {
  if (!input || Array.isArray(input) || typeof input !== "object" || !categoryAllowed(input.category))
    refuse(400, "Choose a valid checklist item.");
  const shape = {
    preview: ["caseVersion", "version"],
    queue: ["caseVersion", "version", "previous", "approval", "expiresAt", "confirm"],
    status: [],
    cancel: ["requestId"],
  };
  if (
    typeof input.intent !== "string" ||
    !Object.hasOwn(shape, input.intent) ||
    Object.keys(input).sort().join() !== ["intent", "category", ...shape[input.intent]].sort().join()
  )
    refuse(400, "Invalid document email action.");
  if (input.intent === "cancel" && (typeof input.requestId !== "string" || !eventPattern.test(input.requestId)))
    refuse(400, "Choose the current queued email.");
  if (["queue", "preview"].includes(input.intent) && (!integer(input.caseVersion) || !integer(input.version, 0)))
    refuse(400, "Reload the application checklist.");
  if (
    input.intent === "queue" &&
    (input.confirm !== true ||
      !integer(input.expiresAt) ||
      typeof input.previous !== "string" ||
      (input.previous !== "" && !eventPattern.test(input.previous)) ||
      typeof input.approval !== "string" ||
      !digestPattern.test(input.approval))
  )
    refuse(400, "Review the recipient and confirm email permission first.");
}

export function documentEmailService({ api, database, config, clock = Date.now }) {
  const base = "/databases/" + encodeURIComponent(database) + "/collections/";
  const path = (name, id) => base + name + "/documents" + (id ? "/" + encodeURIComponent(id) : "");
  async function get(name, id) {
    if (!validId(id)) deny();
    try {
      return await api(path(name, id));
    } catch (error) {
      if (error.status === 404) return null;
      throw error;
    }
  }
  async function list(name, queries) {
    const query = new URLSearchParams();
    for (const item of queries) query.append("queries[]", item);
    const page = await api(path(name) + "?" + query);
    if (!page || !Array.isArray(page.documents)) throw Error("Unavailable collection");
    return page.documents;
  }
  async function scope(actorId, caseId, leadId, role) {
    if (!config) refuse(404, "Document email is unavailable.");
    const actor = await get("staff", actorId);
    if (
      !actor ||
      actor.$id !== actorId ||
      actor.active !== true ||
      actor.revocationPending ||
      (role && role !== actor.role) ||
      isRestrictedManager(actor)
    )
      deny();
    const item = await get("cases", caseId);
    if (!item || item.$id !== caseId || item.leadId !== leadId || !validId(item.leadId)) deny();
    const lead = await get("leads", leadId);
    if (!lead || lead.$id !== leadId || !canAccessLead(actor, lead) || (!canManage(actor) && item.owner !== actorId))
      deny();
    return { actor, item, lead };
  }
  async function latest(item, category) {
    const rows = await list("email_outbox", [
      q("equal", "documentCaseId", [item.$id]),
      q("equal", "documentCategory", [category]),
      q("orderDesc", "$createdAt"),
      q("limit", undefined, [2]),
    ]);
    if (!rows.length) return null;
    verifyPrevious(rows[0], item.$id, item.leadId, category);
    // A chain with ambiguous timestamps is resolved by its actual predecessor.
    if (rows.length === 2 && rows[0].$createdAt === rows[1].$createdAt) {
      verifyPrevious(rows[1], item.$id, item.leadId, category);
      if (rows[1].documentPreviousId === rows[0].$id) return rows[1];
      if (rows[0].documentPreviousId !== rows[1].$id) conflict();
    }
    return rows[0];
  }
  async function status(ctx, category, row) {
    if (!row) return { kind: "status", category, status: "none", canCancel: false, canRequest: true };
    verifyPrevious(row, ctx.item.$id, ctx.item.leadId, category);
    let state = row.status;
    if (state === "accepted" && row.providerId) {
      const events = await list("email_events", [
        q("equal", "providerId", [row.providerId]),
        q("select", undefined, ["kind"]),
        q("limit", undefined, [100]),
      ]);
      const types = new Set(events.map((x) => x.kind));
      if (types.has("email.complained")) state = "complained";
      else if (types.has("email.bounced")) state = "bounced";
      else if (types.has("email.delivered")) state = "delivered";
    }
    return {
      kind: "status",
      category,
      status: state,
      requestedAt: row.$createdAt,
      requestId: row.$id,
      canCancel:
        state === "queued" && row.attempts === 0 && (row.documentActorId === ctx.actor.$id || canManage(ctx.actor)),
      canRequest: reusable(row, clock()) && !["complained", "bounced"].includes(state),
      ...(state === "queued" ? { nextAt: row.nextAt, started: row.attempts > 0 } : {}),
    };
  }

  async function requirement(leadId, category, now) {
    // Only the metadata needed to determine readiness is read. Never fetch files, notes or applicant filenames.
    const docs = [];
    let cursor;
    const ids = new Set();
    for (;;) {
      const rows = await list("documents", [
        q("equal", "leadId", [leadId]),
        q("select", undefined, ["$id", "leadId", "category", "status", "expiresAt", "scannedAt", "reviewVersion"]),
        q("orderAsc", "$id"),
        q("limit", undefined, [100]),
        ...(cursor ? [q("cursorAfter", undefined, [cursor])] : []),
      ]);
      for (const row of rows) {
        if (row.leadId !== leadId || !validId(row.$id) || ids.has(row.$id) || docs.length >= 1000) noRequest();
        docs.push(row);
        ids.add(row.$id);
      }
      if (rows.length < 100) break;
      cursor = rows.at(-1).$id;
    }
    const chain = config.versioning ? await get("document_version_chains", leadId) : null;
    const replaced = new Set();
    if (chain) {
      if (chain.leadId !== leadId || chain.$id !== leadId || !integer(chain.version) || typeof chain.links !== "string")
        noRequest();
      let links;
      try {
        links = JSON.parse(chain.links);
      } catch {
        noRequest();
      }
      if (!Array.isArray(links) || links.length > docs.length) noRequest();
      const byId = new Map(docs.map((x) => [x.$id, x]));
      const nextIds = new Set(),
        graph = new Map();
      for (const link of links) {
        const previous = byId.get(link?.previous),
          next = byId.get(link?.next);
        if (
          !previous ||
          !next ||
          previous.category !== next.category ||
          replaced.has(previous.$id) ||
          nextIds.has(next.$id)
        )
          noRequest();
        replaced.add(previous.$id);
        nextIds.add(next.$id);
        graph.set(previous.$id, next.$id);
      }
      for (const start of graph.keys()) {
        const walked = new Set();
        for (let id = start; graph.has(id); id = graph.get(id)) {
          if (walked.has(id)) noRequest();
          walked.add(id);
        }
      }
    }
    const selected = docs.filter((x) => x.category === category && !replaced.has(x.$id));
    const state = documentChecklist(selected, now).find((row) => row.category === category)?.status;
    if (
      !["Not uploaded", "Needs attention"].includes(state) ||
      selected.some((doc) => !["Expired", "Needs replacement"].includes(documentState(doc, now)))
    )
      noRequest();
    return [
      chain?.version || 0,
      state,
      selected.map((x) => [x.$id, x.reviewVersion || 0, x.status, x.expiresAt || "", x.scannedAt || ""]),
    ];
  }

  async function content(ctx, category, previous, now) {
    const { actor, item, lead } = ctx;
    if (
      !integer(item.version) ||
      !integer(lead.version) ||
      lead.duplicateOf ||
      item.owner !== lead.owner ||
      !["Education", "Immigration"].includes(item.kind) ||
      !caseStagesFor(item.kind).includes(item.stage) ||
      ["Enrolled", "Refused", "Withdrawn", "Approved"].includes(item.stage) ||
      ["Lost", "Not eligible", "Archived", "Not Interested", "Disqualified"].includes(lead.stage)
    )
      refuse(409, "Review the active application and its owner first.");
    const to = address(lead.email);
    const preferences = await get("lead_communication", lead.$id);
    if (
      !preferences ||
      preferences.$id !== lead.$id ||
      preferences.leadId !== lead.$id ||
      !integer(preferences.version) ||
      preferences.permission !== "permitted" ||
      preferences.channel !== "email" ||
      preferences.doNotContact !== false ||
      typeof preferences.timezone !== "string" ||
      preferences.timezone.length > 64
    )
      noPermission();
    const zone = preferences.timezone || "Asia/Karachi";
    const available = nextWindow(now, zone);
    const saved = await get("case_document_checklists", item.$id);
    if (saved) {
      if (
        saved.$id !== item.$id ||
        saved.caseId !== item.$id ||
        !integer(saved.version) ||
        !validId(saved.templateId) ||
        !integer(saved.templateVersion)
      )
        noRequest();
      let categories;
      try {
        categories = JSON.parse(saved.categories);
      } catch {
        noRequest();
      }
      if (
        !Array.isArray(categories) ||
        !categories.length ||
        new Set(categories).size !== categories.length ||
        !categories.every(categoryAllowed) ||
        !categories.includes(category)
      )
        noRequest();
    }
    const requirementState = await requirement(lead.$id, category, now);
    const blocked = await list("email_events", [
      q("equal", "recipientKey", [hash(to.toLowerCase())]),
      q("equal", "kind", ["email.bounced", "email.complained"]),
      q("select", undefined, ["$id"]),
      q("limit", undefined, [1]),
    ]);
    if (blocked.length) noPermission();
    const text = messageText(category);
    const payload = JSON.stringify({ from: config.from, to: [to], subject, text });
    const version = saved?.version || 0;
    const digest = signature(config, [
      "v1",
      database,
      actor.$id,
      actor.role,
      actor.managerScope || "",
      actor.teamId || "",
      item.$id,
      item.leadId,
      item.owner,
      item.kind,
      item.stage,
      item.version,
      lead.version,
      lead.stage || "",
      category,
      previous,
      version,
      saved?.templateId || "",
      saved?.templateVersion || 0,
      preferences.version,
      zone,
      config.versioning,
      requirementState,
      payload,
    ]);
    return { to, subject, text, payload, version, digest, zone, available };
  }

  async function run({ actorId, role, caseId, leadId, input }) {
    if (!config) refuse(404, "Document email is unavailable.");
    validateIntent(input);
    const { category, intent } = input;
    const ctx = await scope(actorId, caseId, leadId, role);
    const row = await latest(ctx.item, category);
    if (intent === "status") return status(ctx, category, row);
    if (intent === "cancel") {
      if (!row || row.$id !== input.requestId || !(row.documentActorId === actorId || canManage(ctx.actor))) conflict();
      if (row.status === "cancelled") return status(ctx, category, row);
      if (row.status !== "queued" || row.attempts !== 0) conflict();
      const updated = await api(path("email_outbox", row.$id), "PATCH", {
        data: { status: "cancelled", documentCancelledBy: actorId },
      });
      if (updated.status !== "cancelled" || updated.$id !== row.$id) throw Error("Cancellation unconfirmed");
      return status(ctx, category, updated);
    }
    // A retry of the same approval is read-only, even after its preview has expired.
    if (
      intent === "queue" &&
      row &&
      row.documentActorId === actorId &&
      row.$id === requestId(caseId, category, input.previous) &&
      equal(row.documentApproval, input.approval)
    )
      return status(ctx, category, row);
    if (!reusable(row, clock())) conflict();
    const previous = row?.$id || "";
    if (input.caseVersion !== ctx.item.version || (intent === "queue" && input.previous !== previous)) refuse();
    const now = clock();
    const draft = await content(ctx, category, previous, now);
    if (draft.version !== input.version) refuse();
    const expiresAt = intent === "preview" ? now + 10 * 60_000 : input.expiresAt;
    const approval = signature(config, ["approve-v1", draft.digest, expiresAt]);
    if (intent === "preview") {
      return {
        kind: "preview",
        category,
        to: draft.to,
        subject: draft.subject,
        text: draft.text,
        zone: draft.zone,
        scheduledAt: new Date(draft.available).toISOString(),
        expiresAt,
        previous,
        approval,
        caseVersion: ctx.item.version,
        version: draft.version,
      };
    }
    if (clock() >= expiresAt || expiresAt > now + 10 * 60_000 || !equal(approval, input.approval))
      refuse(
        409,
        "The preview has expired or the recipient, request or permissions changed. Preview the current email again.",
      );
    const id = requestId(caseId, category, previous);
    const data = {
      documentCaseId: caseId,
      documentCategory: category,
      documentActorId: actorId,
      documentLeadId: leadId,
      documentPreviousId: previous,
      documentDigest: draft.digest,
      documentApproval: approval,
      documentApprovalUntil: new Date(expiresAt).toISOString(),
      payload: draft.payload,
      status: "queued",
      nextAt: new Date(draft.available).toISOString(),
      attempts: 0,
    };
    let saved;
    try {
      saved = await api(path("email_outbox"), "POST", { documentId: id, permissions: [], data });
    } catch {
      saved = await get("email_outbox", id);
      if (!saved) throw Error("Could not verify the email request.");
    }
    if (
      saved?.$id !== id ||
      saved.documentActorId !== actorId ||
      !equal(saved.documentApproval, approval) ||
      !equal(saved.documentDigest, draft.digest) ||
      saved.payload !== draft.payload
    )
      conflict();
    return status(ctx, category, saved);
  }
  async function send(message, transport, { locked, signal }) {
    if (!config || !message.documentCaseId || message.noticeId || message.digestId || !eventPattern.test(message.id))
      return { suppressed: true };
    const first = await get("email_outbox", message.id);
    if (
      !first ||
      !validId(first.documentLeadId) ||
      !validId(first.documentCaseId) ||
      !categoryAllowed(first.documentCategory)
    )
      return { suppressed: true };
    return locked("lead:" + first.documentLeadId, () =>
      locked("staff:access", async () => {
        try {
          const row = await get("email_outbox", message.id);
          if (row?.status === "cancelled" && row.$id === message.id) return { cancelled: true };
          if (
            !row ||
            row.status !== "queued" ||
            row.$id !== message.id ||
            row.attempts < 1 ||
            row.documentCancelledBy ||
            row.documentCaseId !== message.documentCaseId ||
            row.payload !== message.payload ||
            !digestPattern.test(row.documentApproval)
          )
            return { suppressed: true };
          verifyPrevious(row, first.documentCaseId, first.documentLeadId, first.documentCategory);
          const approvalUntil = Date.parse(row.documentApprovalUntil);
          if (
            !Number.isFinite(approvalUntil) ||
            !equal(row.documentApproval, signature(config, ["approve-v1", row.documentDigest, approvalUntil]))
          )
            return { suppressed: true };
          const created = Date.parse(row.$createdAt);
          if (created > clock() || clock() >= created + 23 * 3600000) return { review: true };
          const ctx = await scope(row.documentActorId, row.documentCaseId, row.documentLeadId);
          const draft = await content(ctx, row.documentCategory, row.documentPreviousId || "", clock());
          if (!equal(row.documentDigest, draft.digest) || message.payload !== draft.payload)
            return { suppressed: true };
          if (signal?.aborted) return { retry: true };
          if (!inHours(clock(), draft.zone)) return { retry: true };
          if (clock() >= created + 23 * 3600000) return { review: true };
          return await transport({ id: row.$id, payload: draft.payload });
        } catch (error) {
          if (error instanceof Refusal) return { suppressed: true };
          throw error;
        }
      }),
    );
  }
  return {
    async request(args) {
      try {
        return await run(args);
      } catch (error) {
        if (error instanceof Refusal) throw new Response(error.message, { status: error.status });
        throw new Response("Could not verify the document email. Check its status before trying again.", {
          status: 503,
        });
      }
    },
    send,
  };
}
