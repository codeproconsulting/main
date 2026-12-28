import { test, before, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";
import { exampleRecords } from "./helpers/workspace-records.mjs";
import { previewAppwrite } from "./helpers/preview-appwrite.mjs";

const now = Date.now() - 5000;
const date = (n) => new Date(now + n).toISOString();
const hours = 3600000;
const filters = { type: "", owner: "", priority: "", asOf: date(0) };
const { stores, authUsers } = exampleRecords(now);
const db = previewAppwrite({ stores, authUsers, projection: true });
const initial = globalThis.fetch;
let server, service, crm, staff, owner;
before(async () => {
  db.listen(0, "127.0.0.1");
  await once(db, "listening");
  Object.assign(process.env, {
    NODE_ENV: "test",
    APPWRITE_DATABASE_ID: "preview",
    APPWRITE_PROJECT_ID: "local",
    APPWRITE_API_KEY: "synthetic",
    APPWRITE_ENDPOINT: "http://127.0.0.1:" + db.address().port + "/v1",
  });
  const root = fileURLToPath(new URL("../", import.meta.url));
  server = await createServer({
    configFile: false,
    root,
    resolve: { alias: { "~": root + "app" } },
    server: { middlewareMode: true, hmr: false, ws: false },
    logLevel: "error",
  });
  service = await server.ssrLoadModule("/app/admin/task-totals.server.ts");
  crm = await server.ssrLoadModule("/app/admin/crm.server.ts");
});
beforeEach(() => {
  globalThis.fetch = initial;
  Object.assign(stores, exampleRecords(now).stores);
  staff = stores.staff.get("sample-counselor");
  owner = stores.staff.get("sample-owner");
  stores.tasks.clear();
  process.env.CRM_TASK_DUE_FILTER_ENABLED = "true";
  delete process.env.CRM_TASK_DELEGATION_ENABLED;
});
after(async () => {
  globalThis.fetch = initial;
  await server?.close();
  db.closeAllConnections();
  db.close();
});
const add = (id, delta, extra = {}) =>
  stores.tasks.set(id, {
    $id: id,
    owner: staff.$id,
    status: "Open",
    leadId: "enquiry-A",
    title: "Synthetic",
    dueAt: date(delta),
    version: 1,
    ...extra,
  });
const totals = (actor = staff, changes = {}) =>
  service.taskTotals(actor, { ...filters, ...changes });
const denied = (run, status = 403) =>
  assert.rejects(run, (e) => e instanceof Response && e.status === status);

test("all accessible pages use the same inclusive overdue and 24-hour boundaries as the filtered queue", async () => {
  const seed = stores.leads.get("enquiry-A");
  for (let i = 0; i < 128; i++) {
    const leadId = "sample-" + i;
    stores.leads.set(leadId, { ...seed, $id: leadId });
    add("t" + i, -hours, { leadId });
  }
  add("due-now", 0);
  add("just-after", 1);
  add("next-day", 24 * hours);
  add("later", 24 * hours + 1);
  add("closed", -hours, { status: "Completed" });
  add("other", -hours, { owner: owner.$id, leadId: "enquiry-B" });
  add("ghost", -hours, { leadId: "not-found" });
  add("stale", -hours, { leadId: "enquiry-B" });
  let reads = 0;
  globalThis.fetch = async (url, ...args) => {
    const u = new URL(String(url));
    if (u.pathname.includes("/leads/documents")) reads++;
    return initial(url, ...args);
  };
  const result = await totals();
  assert.deepEqual(result, {
    ...filters,
    scope: "mine",
    open: 132,
    overdue: 129,
    nextDay: 2,
    partial: false,
  });
  assert.ok(reads > 1 && reads <= 6);
  const last = await crm.taskPage(staff, 1, 25, {
    filter: "next-day",
    asOf: result.asOf,
  });
  assert.deepEqual(
    last.records.map((row) => row.$id),
    ["just-after", "next-day"],
  );
  assert.equal(await totals(owner).then((v) => v.open), 135);
  assert.ok(!JSON.stringify(result).includes("enquiry-"));
});
test("delegation requires the grant and current parent membership, and no grant survives a team change", async () => {
  const parent = stores.leads.get("enquiry-B");
  const fields = {
    leadId: parent.$id,
    delegatedFrom: parent.owner,
    delegatedTeam: parent.teamId || "",
    delegatedBy: owner.$id,
    delegatedAt: date(-hours),
  };
  add("delegated", hours, fields);
  assert.equal((await totals()).open, 0);
  process.env.CRM_TASK_DELEGATION_ENABLED = "true";
  assert.equal((await totals()).nextDay, 1);
  parent.teamId = "changed";
  assert.equal((await totals()).open, 0);
  parent.teamId = fields.delegatedTeam;
  parent.stage = "Archived";
  assert.equal((await totals()).open, 0);
});
test("global management counts match unassigned, owner and legacy classification filters", async () => {
  add("normal", 0, { taskType: "General", taskPriority: "Normal" });
  add("legacy", hours, { owner: "" });
  add("other", -hours, {
    owner: owner.$id,
    taskType: "Call",
    taskPriority: "High",
  });
  add("later", 25 * hours, { owner: null });
  const unassigned = await totals(owner, {
    owner: "-",
    type: "General",
    priority: "Normal",
  });
  assert.equal(unassigned.open, 2);
  assert.equal(unassigned.nextDay, 1);
  assert.equal(unassigned.overdue, 0);
  assert.equal(unassigned.scope, "all");
  assert.equal(
    (await totals(owner, { owner: owner.$id, type: "Call", priority: "High" }))
      .overdue,
    1,
  );
  assert.equal(
    (await totals(staff, { priority: "Normal", type: "General" })).overdue,
    1,
  );
  await denied(totals(staff, { owner: "-" }));
  await denied(totals(owner, { owner: "?" }), 400);
});
test("past paging limits show only a lower bound and never disclose a raw owner count", async () => {
  for (let i = 0; i < 1002; i++) add("sample-" + i, -hours);
  const result = await totals();
  assert.equal(result.partial, true);
  assert.equal(result.open, 1000);
  assert.equal(result.overdue, 1000);
  assert.equal(result.nextDay, 0);
  assert.equal((await totals(owner)).open, 1002);
});
test("authorization is rechecked at completion and the disabled feature runs no scan", async () => {
  await denied(totals(stores.staff.get("sample-manager")));
  await denied(totals(stores.staff.get("sample-editor")));
  await denied(totals({ ...staff, role: "owner" }));
  await denied(totals({ ...staff, revocationPending: "pending" }));
  await denied(totals(owner, { asOf: date(-25 * hours) }), 400);
  globalThis.fetch = async (url, ...args) => {
    const result = await initial(url, ...args);
    if (String(url).includes("/tasks/documents"))
      stores.staff.set(staff.$id, { ...staff, active: false });
    return result;
  };
  await denied(totals());
  let attempts = 0;
  globalThis.fetch = async () => {
    attempts++;
    throw Error("No network allowed");
  };
  process.env.CRM_TASK_DUE_FILTER_ENABLED = "false";
  assert.equal(await totals(), null);
  assert.equal(attempts, 0);
});
test("invalid instants, broken reads and repeated cursors return unavailable, never invented zeros", async () => {
  add("invalid", 0, { dueAt: "bad" });
  assert.equal(await totals(), null);
  stores.tasks.clear();
  for (let i = 0; i < 200; i++) add("sample-" + i, hours);
  globalThis.fetch = async (url, ...args) => {
    const u = new URL(String(url));
    if (u.pathname.includes("/tasks/documents")) {
      const queries = u.searchParams
        .getAll("queries[]")
        .filter((s) => !s.includes("cursorAfter"));
      u.searchParams.delete("queries[]");
      queries.forEach((q) => u.searchParams.append("queries[]", q));
    }
    return initial(u, ...args);
  };
  assert.equal(await totals(), null);
  globalThis.fetch = async () => new Response("", { status: 503 });
  assert.equal(await totals(owner), null);
});
