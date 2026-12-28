// Real CRM routes with a fresh local test server. No staff login, cookies or data from a live browser.
import assert from 'node:assert/strict';
import { fork } from 'node:child_process';
import { once } from 'node:events';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { failBrowserCheck, waitForWorkspace } from '../tests/helpers/browser-check.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const preview = fork(root + 'tests/helpers/paired-preview.mjs', ['--ephemeral', '--task-pages'], {
  cwd: root,
  env: { PATH: process.env.PATH },
  stdio: ['ignore', 'ignore', 'ignore', 'ipc'],
});
const stopped = once(preview, 'exit');
let browser;
try {
  const [ready] = await Promise.race([
    once(preview, 'message', { signal: AbortSignal.timeout(15000) }),
    stopped,
  ]);
  const origin = ready?.origin;
  assert.match(origin, /^http:\/\/127\.0\.0\.1:\d+$/);
  browser = await chromium.launch({
    headless: true,
    ...(existsSync(chromium.executablePath())
      ? { executablePath: chromium.executablePath() }
      : { channel: 'chrome' }),
    args: ['--disable-background-networking'],
  });
  const context = await browser.newContext({
    serviceWorkers: 'block',
    viewport: { width: 1216, height: 816 },
  });
  await context.route('**/*', (route) =>
    route
      .request()
      .url()
      .startsWith(origin + '/')
      ? route.continue()
      : route.abort(),
  );
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  let writes = 0;
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.name));
  page.on('request', (r) => {
    if (r.method() === 'POST' && new URL(r.url()).pathname.startsWith('/admin/tasks')) writes++;
  });
  await page.goto(origin);
  await page.locator('button[value="owner"]').click();
  await waitForWorkspace(page);
  const asOf = new Date().toISOString();
  const filters = { type: 'Email', priority: 'High', owner: 'sample-owner', due: 'overdue', asOf, page: '2' };
  const queue = origin + '/admin/tasks?' + new URLSearchParams(filters);
  const checkFilters = async () => {
    await page.waitForURL(
      (url) =>
        url.pathname === '/admin/tasks' &&
        Object.entries(filters).every(([k, v]) => url.searchParams.get(k) === v),
    );
    for (const [key, val] of Object.entries(filters).slice(0, 3))
      assert.equal(
        await page
          .locator('select[name="' + key + '"]')
          .first()
          .inputValue(),
        val,
      );
  };
  const focused = async (id) =>
    page.waitForFunction((expected) => {
      const current = document.activeElement,
        rect = current?.getBoundingClientRect();
      return current?.id === expected && rect && rect.bottom > 0 && rect.top < innerHeight;
    }, id);
  const back = page.locator('main .crm-back').filter({ hasText: 'Back to follow-ups' });
  await page.goto(queue);
  await waitForWorkspace(page);
  await checkFilters();
  const enquiry = page.locator('#follow-up-enquiry-queued-30');
  const details = page.locator('#follow-up-detail-queued-30');
  // Drafts stay local. Explicit discard clears them without a POST.
  const activeRow = page.locator('#follow-up-row-queued-30');
  const rowText = activeRow.locator('input[name="outcome"]');
  await rowText.fill('Pending review');
  assert.equal(await page.locator('#follow-up-row-queued-31 input[name="outcome"]').isDisabled(), true);
  await details.click();
  const confirm = page.getByRole('dialog', { name: 'Discard unsaved changes?' });
  await confirm.waitFor();
  await page.keyboard.press('Escape');
  await confirm.waitFor({ state: 'hidden' });
  assert.equal(await rowText.inputValue(), 'Pending review');
  await details.click();
  await confirm.getByRole('button', { name: 'Discard and leave' }).click();
  await back.click();
  await focused('follow-up-detail-queued-30');
  assert.equal(await rowText.inputValue(), '');
  assert.equal(writes, 0);
  await enquiry.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  const before = await enquiry.boundingBox();
  await enquiry.click();
  await back.waitFor();
  await page.goBack();
  await focused('follow-up-enquiry-queued-30');
  await checkFilters();
  assert.ok(Math.abs(before.y - (await enquiry.boundingBox()).y) < 35);
  await enquiry.click();
  await back.click();
  await focused('follow-up-enquiry-queued-30');
  await checkFilters();
  await details.click();
  await back.click();
  await checkFilters();
  await focused('follow-up-detail-queued-30');
  await details.click();
  await page.getByRole('link', { name: 'Open enquiry follow-ups' }).click();
  await page.waitForURL(
    (target) => target.pathname === '/admin/leads/enquiry-B' && target.hash === '#enquiry-follow-ups',
  );
  await page.locator('#enquiry-follow-ups').waitFor();
  await back.click();
  await checkFilters();
  await focused('follow-up-enquiry-queued-30');
  console.log('Task and enquiry return, page two, filters, position and keyboard focus passed.');

  await details.click();
  await back.waitFor();
  const form = page.locator('main form:has(select[name="intent"])');
  const reason = page.locator('main textarea[name="reason"]');
  await reason.fill('Draft handoff');
  assert.equal(await form.locator('input[name="outcome"]').isDisabled(), true);
  await back.click();
  await confirm.getByRole('button', { name: 'Keep editing' }).click();
  assert.equal(await reason.inputValue(), 'Draft handoff');
  await page.getByRole('button', { name: 'Discard draft' }).click();
  assert.equal(await reason.inputValue(), '');
  await form.locator('input[name="outcome"]').fill('Sample review done');
  assert.equal(await reason.isDisabled(), true);
  await back.click();
  await confirm.getByRole('button', { name: 'Keep editing' }).click();
  assert.equal(await form.locator('input[name="outcome"]').inputValue(), 'Sample review done');
  assert.equal(writes, 0);
  console.log('Queue, outcome, delegation, Escape, keep and discard protection passed.');
  await form.getByRole('button', { name: 'Update follow-up' }).click();
  await checkFilters();
  await focused('follow-up-return-status');
  const message = page.locator('#follow-up-return-status');
  assert.match(await message.innerText(), /no longer on this page/);
  assert.equal(await details.count(), 0);
  assert.equal(writes, 1);
  await page.getByRole('link', { name: 'Completed follow-ups', exact: true }).click();
  await details.click();
  await page.getByRole('link', { name: /Back to completed follow-ups/ }).click();
  await focused('follow-up-detail-queued-30');
  assert.equal(new URL(page.url()).searchParams.get('status'), 'Completed');
  console.log('Completion returned to the same queue, moved-row notice and history passed.');

  const expired = new Date(Date.now() - 90000000).toISOString();
  await page.goto(
    origin +
      '/admin/leads/enquiry-B?' +
      new URLSearchParams({ ...filters, from: 'tasks', row: 'queued-32', asOf: expired }),
  );
  await waitForWorkspace(page);
  await back.click();
  await focused('follow-up-return-status');
  assert.match(await message.innerText(), /first page/);
  const refreshed = new URL(page.url()).searchParams;
  assert.equal(refreshed.has('page'), false);
  assert.notEqual(refreshed.get('asOf'), expired);
  assert.equal(refreshed.get('owner'), filters.owner);
  assert.equal(refreshed.get('type'), filters.type);
  assert.equal(writes, 1);
  assert.deepEqual(errors, []);
  console.log('Expired time recovered on the first page without reissuing a write.');
} catch (error) {
  failBrowserCheck('tasks', error);
} finally {
  await browser?.close();
  if (preview.connected) preview.disconnect();
  await stopped;
}
