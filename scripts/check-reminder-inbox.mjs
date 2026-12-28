// Real CRM routes with a fresh local test server. No staff login, cookies or data from a live browser.
import assert from 'node:assert/strict';
import { fork } from 'node:child_process';
import { once } from 'node:events';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { failBrowserCheck, waitForWorkspace } from '../tests/helpers/browser-check.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const preview = fork(root + 'tests/helpers/paired-preview.mjs', ['--ephemeral', '--digest-pages'], {
  cwd: root,
  env: { PATH: process.env.PATH },
  stdio: ['ignore', 'ignore', 'ignore', 'ipc'],
});
const stopped = once(preview, 'exit');
let browser;
try {
  const [ready] = await Promise.race([once(preview, 'message', { signal: AbortSignal.timeout(15000) }), stopped]);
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
  let taskWrites = 0;
  page.on('request', (request) => {
    if (request.method() === 'POST' && new URL(request.url()).pathname.startsWith('/admin/tasks')) taskWrites++;
  });
  page.on('pageerror', (error) => errors.push(error.name));
  page.on('request', (r) => {
    if (r.method() === 'POST' && new URL(r.url()).pathname.startsWith('/admin/notifications')) writes++;
  });
  await page.goto(origin);
  await page.locator('button[value="owner"]').click();
  await waitForWorkspace(page);
  await page.goto(origin + '/admin/notifications?view=unread');
  await waitForWorkspace(page);
  const status = page.locator('#older-unread');
  const row = (n) =>
    page.locator('article[aria-labelledby="reminder-message-' + String(n).padStart(2, '0') + '"]');
  const mark = (n) => row(n).getByRole('button', { name: 'Mark read' });
  const focus = async (id) => page.waitForFunction((expected) => document.activeElement?.id === expected, id);
  const find = page.getByRole('link', { name: 'Find older unread', exact: true });
  const open = (n) => row(n).getByRole('link', { name: /Open follow-up/ });
  await row(1).waitFor();
  assert.match(await status.innerText(), /2 unread of 3/);
  assert.equal(await row(3).count(), 0);
  await open(1).click();
  await page.getByRole('heading', { name: 'Review checklist 1', exact: true }).waitFor();
  await page.getByRole('link', { name: /Back to reminders/ }).click();
  await mark(1).waitFor();
  assert.equal(writes, 0);

  await mark(1).focus();
  await page.keyboard.press('Enter');
  await focus('reminder-message-02');
  assert.equal(await row(1).count(), 0);
  assert.match(await status.innerText(), /Reminder marked as read\. 1 unread of 3/);
  assert.equal(writes, 1);
  await mark(2).click();
  await focus('older-unread');
  assert.match(await status.innerText(), /0 unread of 3/);
  assert.equal(writes, 2);
  console.log(
    'Opening a reminder made no write. Keyboard acknowledgement restored the next row and then the status.',
  );

  await find.click();
  await row(51).waitFor();
  assert.equal(new URL(page.url()).searchParams.get('after'), 'message-50');
  assert.equal(new URL(page.url()).searchParams.get('view'), 'unread');
  assert.equal(new URL(page.url()).searchParams.has('seek'), false);
  await focus('older-unread');
  assert.match(await status.innerText(), /2 unread of 2/);
  assert.equal(writes, 2);
  await page.setViewportSize({ width: 360, height: 800 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
  await open(51).click();
  await page.getByRole('heading', { name: 'Review checklist 51', exact: true }).waitFor();
  await page.getByRole('link', { name: /Back to reminders/ }).click();
  await mark(51).waitFor();
  assert.equal(new URL(page.url()).searchParams.get('after'), 'message-50');
  assert.equal(new URL(page.url()).searchParams.get('view'), 'unread');
  await page.getByRole('link', { name: 'All reminders', exact: true }).click();
  await page
    .getByRole('link', { name: 'All reminders', exact: true })
    .and(page.locator('[aria-current="page"]'))
    .waitFor();
  await mark(52).click();
  await focus('reminder-message-52');
  assert.equal(await mark(52).count(), 0);
  assert.match(await status.innerText(), /Reminder marked as read\. 1 unread of 2/);
  assert.equal(await find.count(), 0);
  await page.getByRole('link', { name: 'Newest reminders' }).click();
  await row(1).waitFor();
  await page.getByRole('link', { name: /Older reminders/ }).click();
  await row(26).waitFor();
  assert.match(await status.innerText(), /0 unread of 1/);
  await page.getByRole('link', { name: 'Unread reminders', exact: true }).click();
  await page.getByText('This page is all read').waitFor();
  await find.click();
  await row(51).waitFor();
  assert.equal(await row(52).count(), 0);
  assert.equal(writes, 3);
  await open(51).click();
  await page.getByRole('heading', { name: 'Review checklist 51', exact: true }).waitFor();
  await page
    .getByText(/Open · Due/)
    .first()
    .waitFor();
  assert.deepEqual(errors, []);
  console.log(
    'Older unread search, scoped return, normal paging and linked work passed at desktop and narrow widths.',
  );
  await page.getByRole('link', { name: /Back to reminders/ }).click();
  await page.getByRole('link', { name: 'Preview overdue follow-up digest' }).click();
  const heading = page.getByRole('heading', { name: 'Overdue digest preview', exact: true });
  await heading.waitFor();
  const previewStatus = page.locator('.crm-digest-status');
  assert.match(await previewStatus.innerText(), /Page 1 · 25 follow-ups/);
  assert.equal(await page.locator('main form[method="post"]').count(), 0);
  await page.getByRole('link', { name: 'Next page', exact: true }).click();
  const picked = page.locator('#digest-reminder-task-51');
  await picked.waitFor();
  assert.match(await previewStatus.innerText(), /Page 2/);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
  await picked.click();
  await page.getByRole('link', { name: /Back to overdue preview/ }).click();
  await focus('digest-reminder-task-51');
  assert.match(await previewStatus.innerText(), /Page 2/);
  assert.equal(writes, 3);
  assert.equal(taskWrites, 0);
  await picked.click();
  const form = page.locator('main form:has(select[name="intent"])');
  await form.locator('input[name="outcome"]').fill('Reviewed sample');
  await form.getByRole('button', { name: 'Update follow-up' }).click();
  await previewStatus.filter({ hasText: /no longer on this page/ }).waitFor();
  assert.equal(await picked.count(), 0);
  assert.equal(taskWrites, 1);
  await page.getByRole('link', { name: /Back to reminders/ }).click();
  await status.waitFor();
  assert.equal(new URL(page.url()).searchParams.get('after'), 'message-50');
  assert.equal(new URL(page.url()).searchParams.get('view'), 'unread');
  assert.equal(writes, 3);
  assert.deepEqual(errors, []);
  console.log('Page two of overdue preview restored, completed item removed, original unread page retained.');
} catch (error) {
  failBrowserCheck('inbox', error);
} finally {
  await browser?.close();
  if (preview.connected) preview.disconnect();
  await stopped;
}
