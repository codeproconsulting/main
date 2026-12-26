// Private, ephemeral browser and fictional CRM. No live target or caller-supplied credentials.
import { chromium } from "playwright-core";
import { fork } from "node:child_process";
import { once } from "node:events";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import { failBrowserCheck, waitForWorkspace } from "../tests/helpers/browser-check.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const preview = fork(root + "tests/helpers/paired-preview.mjs", ["--ephemeral", "--lead-pages"], {
  cwd: root,
  env: { PATH: process.env.PATH },
  stdio: ["ignore", "ignore", "ignore", "ipc"],
});
const stopped = once(preview, "exit");
let browser;
try {
  const [ready] = await Promise.race([
    once(preview, "message", { signal: AbortSignal.timeout(15000) }),
    stopped,
  ]);
  const origin = ready?.origin;
  assert.match(origin, /^http:\/\/127\.0\.0\.1:\d+$/);
  browser = await chromium.launch({
    headless: true,
    ...(existsSync(chromium.executablePath())
      ? { executablePath: chromium.executablePath() }
      : { channel: "chrome" }),
    args: ["--disable-background-networking"],
  });
  const browserContext = await browser.newContext({
    serviceWorkers: "block",
    viewport: { width: 1250, height: 820 },
  });
  await browserContext.route("**/*", (route) =>
    route
      .request()
      .url()
      .startsWith(origin + "/")
      ? route.continue()
      : route.abort(),
  );
  const page = await browserContext.newPage();
  page.setDefaultTimeout(6000);
  const errors = [];
  let schedules = 0;
  let writes = 0,
    leak = false;
  page.on("pageerror", (e) => errors.push(e.name));
  page.on("request", (request) => {
    if (request.url().toLowerCase().includes("training")) leak = true;
    if (request.method() === "POST" && request.postData()?.includes("bulk-update")) writes++;
    if (request.method() === "POST" && request.postData()?.includes("schedule-selected")) schedules++;
  });
  const button = (name) => page.getByRole("button", { name, exact: true });
  // A POST can render its result before the router has committed the new
  // location, reset scroll and replaced the previous page's controls.
  const results = page.locator('.crm-lead-view[aria-busy="false"]');
  const summary = results.locator("#lead-page-summary");
  const contact = results.locator("#enquiry-demo-34 [data-contact]");
  const returned = async () => {
    await page.waitForFunction(() => document.activeElement?.closest("tr")?.id === "enquiry-demo-34");
    assert.equal(
      await page.getByLabel("Search by name, email, phone or enquiry reference").inputValue(),
      "Training",
    );
    assert.equal(await page.getByLabel("Filter by priority").inputValue(), "Normal");
    assert.match(await summary.innerText(), /Page 2/);
    const leaked = await page.evaluate(() =>
      [JSON.stringify(history.state), JSON.stringify(localStorage), JSON.stringify(sessionStorage)].some(
        (x) => x.includes("Training"),
      ),
    );
    assert.equal(leaked, false);
  };
  const go = async (role) => {
    await page.goto(origin);
    await page.locator('button[value="' + role + '"]').click();
    await waitForWorkspace(page);
    await page.goto(origin + "/admin/leads");
    await waitForWorkspace(page);
    await summary.waitFor();
  };
  await go("owner");
  for (const [width, height] of [
    [320, 740],
    [390, 844],
    [760, 900],
    [1250, 820],
  ]) {
    await page.setViewportSize({ width, height });
    // Allow the responsive shell to finish switching from desktop to the phone header.
    await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    });
    const first = page.locator(".crm-lead-table [data-contact]").first();
    const bounds = await first.boundingBox();
    assert.ok(
      bounds && bounds.y + Math.min(44, bounds.height) < height,
      "First contact below fold at " + width,
    );
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true);
    if (width <= 760)
      assert.ok(
        await page
          .locator(".crm-table-wrap")
          .first()
          .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      );
  }
  console.log("Search, selection and the first contact fit the narrow and desktop layouts.");
  await page.getByLabel("Search by name, email, phone or enquiry reference").fill("Training");
  await page.getByLabel("Filter by priority").selectOption("Normal");
  await button("Apply filters").click();
  await summary.filter({ hasText: "44 enquiries" }).waitFor();
  await page.locator('.crm-pagination button[value="2"]').click();
  await contact.waitFor();
  await page.getByLabel("Select Training 26").check();
  await page.locator('.crm-pagination button[value="1"]').click();
  await results.locator("#enquiry-demo-01").waitFor();
  assert.equal(await page.locator(".lead-check input:checked").count(), 0);
  await page.locator('.crm-pagination button[value="2"]').click();
  await contact.waitFor();
  assert.equal(await page.locator(".lead-check input:checked").count(), 0);
  await contact.evaluate((el) => el.scrollIntoView({ block: "center" }));
  const prior = await contact.boundingBox();
  await contact.click();
  await page.getByText("Back to results", { exact: false }).first().waitFor();
  await page.goBack();
  await returned();
  assert.ok(Math.abs(prior.y - (await contact.boundingBox()).y) < 32);
  console.log("Browser Back restored the private query, priority, page, position and focus.");
  await contact.click();
  await page.getByText("Back to results", { exact: false }).first().click();
  await returned();
  await contact.click();
  const update = page.locator('form:has(input[value="update"])');
  await update.locator('select[name="priority"]').selectOption("High");
  const version = await update.locator('input[name="version"]').inputValue();
  await update.locator("button").last().click();
  await page.waitForFunction(
    (before) => {
      const current = document.querySelector('form:has(input[value="update"]) input[name="version"]')?.value;
      return !!current && current !== before;
    },
    version,
  );
  await page.getByText("Back to results", { exact: false }).first().click();
  await page.getByText("The enquiry you opened is no longer on this page.", { exact: false }).waitFor();
  assert.equal(await contact.count(), 0);
  assert.match(await summary.innerText(), /43 enquiries · Page 2/);
  console.log("Explicit return and a saved edit that removes the current match passed.");
  await button("Select first 10").click();
  assert.equal(await page.locator('input[type="checkbox"]:checked').count(), 10);
  assert.ok((await page.locator(".lead-check input:disabled").count()) > 0);
  await button("Clear").click();
  for (const n of [26, 29]) await page.getByLabel("Select Training " + n).check();
  await button("Edit selected").click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Set stage").selectOption("Lost");
  assert.ok(await button("Review changes").isDisabled());
  await dialog.getByLabel("Set stage").selectOption("");
  await dialog.getByLabel("Set priority").selectOption("Urgent");
  await button("Review changes").click();
  assert.equal(writes, 0);
  assert.equal(await dialog.locator('input[name="selected"]').count(), 2);
  assert.equal(await dialog.getByText("Priority · Normal → Urgent").count(), 2);
  await button("Back to edit").click();
  await button("Review changes").click();
  for (const width of [320, 390, 768, 1250]) {
    await page.setViewportSize({ width, height: 740 });
    assert.equal(
      await dialog.evaluate(
        (el) => el.scrollWidth <= el.clientWidth + 1 && el.getBoundingClientRect().right <= innerWidth,
      ),
      true,
    );
  }
  await button("Apply to 2").click();
  await page.getByText("2 of 2 saved.", { exact: true }).waitFor();
  assert.equal(writes, 1);
  assert.equal(await page.locator(".lead-check input:checked").count(), 0);
  assert.match(await summary.innerText(), /41 enquiries · Page 2/);
  assert.equal(
    await page.getByLabel("Search by name, email, phone or enquiry reference").inputValue(),
    "Training",
  );
  for (const n of [30, 31, 32, 33]) await page.getByLabel("Select Training " + n).check();
  await button("Schedule follow-ups").click();
  assert.ok(await button("Review follow-ups").isDisabled());
  await dialog.getByText("Excluded · Needs a counselor").waitFor();
  await dialog.getByText("Excluded · Closed enquiry").waitFor();
  await dialog.getByLabel("Follow-up title").fill("Check course deadlines");
  await dialog.getByLabel("Due in Pakistan time (PKT)").fill("2031-06-04T14:30");
  await dialog.getByLabel("Reminder times").selectOption("0,60");
  await page.keyboard.press("Escape");
  await button("Keep editing").click();
  assert.equal(await dialog.getByLabel("Follow-up title").inputValue(), "Check course deadlines");
  await button("Review follow-ups").click();
  assert.equal(await dialog.locator('input[name="scheduled"]').count(), 2);
  assert.equal(schedules, 0);
  await dialog.getByText(/14:30 PKT/).waitFor();
  await button("Back to edit").click();
  assert.equal(await dialog.getByLabel("Follow-up title").inputValue(), "Check course deadlines");
  await button("Review follow-ups").click();
  for (const width of [320, 390, 1250]) {
    await page.setViewportSize({ width, height: 775 });
    assert.equal(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth + 1), true);
  }
  await button("Schedule 2 tasks").click();
  await page.getByRole("heading", { name: "Follow-up results" }).waitFor();
  await page.getByText("2 of 2 saved.", { exact: true }).waitFor();
  assert.equal(schedules, 1);
  assert.equal(await page.getByRole("link", { name: "View follow-ups" }).count(), 2);
  const reminderCell = page.locator("#enquiry-demo-30 .lead-due");
  assert.match(await reminderCell.innerText(), /Reminder · .*2030/);
  assert.match(await reminderCell.innerText(), /Task · .*2031/);
  assert.equal(await page.locator(".lead-check input:checked").count(), 0);
  assert.match(await summary.innerText(), /41 enquiries · Page 2/);
  await page.getByRole("link", { name: "View follow-ups" }).first().click();
  await page.getByRole("heading", { name: "Check course deadlines" }).waitFor();
  assert.equal(await page.getByRole("heading", { name: "Check course deadlines" }).count(), 1);
  await page.goBack();
  await summary.waitFor();
  // Returning from a task history must keep the filtered origin, even after a write.
  assert.equal(schedules, 1);
  console.log("PKT scheduling, visible exclusions, reminder, task history and no replay passed.");
  await page.locator("#enquiry-demo-30 [data-contact]").click();
  await page.getByText("Back to results", { exact: false }).first().click();
  await summary.filter({ hasText: "41 enquiries · Page 2" }).waitFor();
  assert.equal(writes, 1);
  const savedViews = page.locator("details.lead-saved");
  const openViews = async () => {
    await summary.waitFor();
    if (!(await savedViews.evaluate((el) => el.open))) await savedViews.locator("summary").click();
    await savedViews.locator(".view-body").waitFor();
  };
  const checkPrivatePage = async () => {
    assert.equal(
      await page.getByLabel("Search by name, email, phone or enquiry reference").inputValue(),
      "Training",
    );
    assert.equal(await page.getByLabel("Filter by priority").inputValue(), "Normal");
    assert.match(await summary.innerText(), /41 enquiries · Page 2/);
  };
  await openViews();
  await savedViews.getByText(/Free-text search is not saved/).waitFor();
  await savedViews.getByLabel("Private view name").fill("Current training");
  await button("Save current filters").click();
  await savedViews.getByText("View saved for your account.").waitFor();
  await checkPrivatePage();
  // Another open tab must not silently apply changed or deleted filters.
  const other = await browserContext.newPage();
  other.setDefaultTimeout(6000);
  await other.goto(origin + "/admin/leads");
  await waitForWorkspace(other);
  await other.locator("details.lead-saved summary").click();
  await other.getByRole("button", { name: "Open Current training" }).waitFor();
  await button("Rename Current training").click();
  await savedViews.getByLabel("New view name").fill("Review queue");
  await button("Save name").click();
  await savedViews.getByText("View renamed.").waitFor();
  await checkPrivatePage();
  await other.getByRole("button", { name: "Open Current training" }).click();
  await other.getByText(/Could not apply this saved view/).waitFor();
  assert.equal(await other.getByLabel("Filter by priority").inputValue(), "");
  await other.close();
  await button("Remove Review queue").click();
  await savedViews.getByRole("button", { name: "Cancel", exact: true }).click();
  await button("Open Review queue").waitFor();
  await checkPrivatePage();
  for (const width of [320, 390, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    assert.equal(await savedViews.evaluate((el) => el.scrollWidth <= el.clientWidth + 1), true);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true);
  }
  await page.getByText("Clear filters", { exact: true }).click();
  await summary.filter({ hasText: "47 enquiries · Page 1" }).waitFor();
  await openViews();
  await button("Open Review queue").click();
  await savedViews.locator(".view-list li.is-current").filter({ hasText: "Review queue" })
    .waitFor({ state: "attached" });
  await summary.filter({ hasText: "Page 1" }).waitFor();
  assert.equal(await page.getByLabel("Filter by priority").inputValue(), "Normal");
  assert.equal(await page.getByLabel("Search by name, email, phone or enquiry reference").inputValue(), "");
  assert.match(await summary.innerText(), /Page 1/);
  await openViews();
  await savedViews.locator("li.is-current").filter({ hasText: "Review queue" })
    .getByText("Active", { exact: true }).waitFor();
  await button("Remove Review queue").click();
  await button("Confirm removal").click();
  await savedViews.getByText("View removed. Your enquiries are unchanged.").waitFor();
  assert.equal(await page.getByLabel("Filter by priority").inputValue(), "Normal");
  assert.equal(await savedViews.locator(".view-list li").count(), 0);
  await page.getByText("Clear filters", { exact: true }).click();
  await summary.filter({ hasText: "47 enquiries · Page 1" }).waitFor();
  console.log("Private save, rename, page preservation, opening and confirmed removal passed.");
  assert.equal(await page.getByLabel("Search by name, email, phone or enquiry reference").inputValue(), "");
  assert.equal(leak, false);
  console.log(
    "Capped selection, closure reason, review, two writes in one request, reset and no replay passed.",
  );
  await go("counselor");
  assert.equal(await page.locator("#bulk-leads").count(), 0);
  await page.locator("#enquiry-enquiry-A [data-contact]").click();
  await page.getByText("Back to results", { exact: false }).first().click();
  await page.waitForFunction(() => document.activeElement?.closest("tr")?.id === "enquiry-enquiry-A");
  assert.deepEqual(errors, []);
  console.log("Counselor return and manager-only controls passed.");

  await page.getByRole("link",{name:"Add enquiry",exact:true}).click();
  await button("Check contact").waitFor();
  const entry=page.locator(".entry-workspace");
  const fillEntry=async(country)=>{
    for(const [key,value] of Object.entries({
      name:"Synthetic browser entry",email:"training-create@example.invalid",phone:"+1 202 555 0136",
      country,intake:"Autumn 2030",notes:"Private mock entry for testing"
    }))await entry.locator('[name="'+key+'"]').fill(value);
  };
  const checkWidths=async()=>{
    for(const width of [320,390,768,1024,1250]){
      await page.setViewportSize({width,height:800});
      await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
      assert.equal(await entry.locator("button").evaluateAll(buttons=>buttons.every(el=>el.scrollWidth<=el.clientWidth+1)),true);
    }
  };
  await fillEntry("Italy");
  await entry.locator('[name="phone"]').fill("abc");
  await button("Check contact").click();
  await entry.getByText(/Check the name, email and phone/).waitFor();
  await entry.locator('[name="phone"]').fill("+1 202 555 0136");
  await entry.getByRole("link",{name:/Leads & enquiries/}).click();
  await button("Stay here").click();
  await button("Check contact").click();
  await button("Create enquiry").waitFor();
  await checkWidths();
  const attempts=[];
  const loseOne=async route=>{
    const request=route.request(),data=request.postDataJSON();
    if(data.operation!=="create")return route.continue();
    attempts.push(data.submissionId);
    if(attempts.length===1){
      const response=await route.fetch();
      assert.equal(response.status(),200);
      await response.dispose();
      return route.abort("failed");
    }
    return route.continue();
  };
  await page.route("**/admin/manual-enquiry",loseOne);
  await button("Create enquiry").click();
  await button("Retry same enquiry").waitFor();
  assert.equal(await entry.locator('[name="email"]').isDisabled(),true);
  await button("Retry same enquiry").click();
  await page.waitForURL(/\/leads\/[a-f0-9]{36}$/);
  assert.equal(attempts.length,2);
  assert.equal(attempts[0],attempts[1]);
  await page.unroute("**/admin/manual-enquiry",loseOne);
  await page.getByText("Autumn 2030",{exact:true}).first().waitFor();
  const original=page.url();
  await page.goto(origin+"/admin/leads?new=1");
  await waitForWorkspace(page);
  await fillEntry("Germany");
  await button("Check contact").click();
  await entry.getByText("1 possible match").waitFor();
  assert.equal(await button("Create separate enquiry").isDisabled(),true);
  assert.equal(new URL(await entry.locator("li a").first().getAttribute("href"),origin).href,original);
  await entry.locator('[name="intake"]').fill("January 2031");
  assert.equal(await entry.locator("li").count(),0);
  await button("Check contact").click();
  await entry.getByText("1 possible match").waitFor();
  await checkWidths();
  await entry.getByRole("checkbox").check();
  await button("Create separate enquiry").click();
  await page.waitForURL(/\/leads\/[a-f0-9]{36}$/);
  assert.notEqual(page.url(),original);
  await page.getByText("January 2031",{exact:true}).first().waitFor();
  await page.goto(origin+"/admin/leads?intake=January%202031");
  await waitForWorkspace(page);
  await page.getByText("Synthetic browser entry",{exact:true}).first().waitFor();
  assert.equal(await page.locator(".crm-lead-table [data-contact]").count(),1);
  assert.equal(await page.evaluate(()=>[JSON.stringify(history.state),JSON.stringify(localStorage),JSON.stringify(sessionStorage)].some(x=>x.includes("training-create@example.invalid"))),false);
  assert.deepEqual(errors,[]);
  console.log("Manual entry, invalid contact, guarded exit, one lost acknowledgement, duplicate decision and intake passed.");
} catch (error) {
  failBrowserCheck("leads", error);
} finally {
  await browser?.close();
  if (preview.connected) preview.disconnect();
  await stopped;
}
