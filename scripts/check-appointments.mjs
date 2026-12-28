// Real CRM routes with a fresh local test server. No staff login, cookies or data from a live browser.
import assert from 'node:assert/strict';
import { fork } from 'node:child_process';
import { once } from 'node:events';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { failBrowserCheck, waitForWorkspace } from '../tests/helpers/browser-check.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const preview = fork(root + 'tests/helpers/paired-preview.mjs', ['--ephemeral', '--agenda-pages'], {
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
  page.setDefaultTimeout(15000);
  let writes = 0,
    searches = 0;
  const errors = [];
  page.on('response', res=>{ if (res.status() >= 400 && new URL(res.url()).pathname.startsWith('/admin/appointments')) console.log('Appointment response', res.status()); });
  page.on('pageerror', (e) => errors.push(e.name));
  page.on('request', (r) => {
    if (r.method() !== 'POST' || !new URL(r.url()).pathname.startsWith('/admin/appointments')) return;
    if (r.postData()?.includes('appointment-enquiry')) searches++;
    else writes++;
  });
  const link = (name) => page.getByRole('link', { name, exact: typeof name === 'string' });
  const button = (name) => page.getByRole('button', { name, exact: true });
  const heading = (name) => page.getByRole('heading', { name, exact: true, level: 1 });
  const go = async (path) => {
    await page.goto(origin + path);
    await waitForWorkspace(page);
  };
  const focus = async (id) => page.waitForFunction((id) => document.activeElement?.id === id, id);
  const width = async (n) => {
    await page.setViewportSize({ width: n, height: 840 });
    await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false);
  };
  await page.goto(origin);
  await page.locator('button[value="owner"]').click();
  await waitForWorkspace(page);
  await go('/admin/appointments');
  await link('My appointments').click();
  await page.locator('.crm-meeting-summary').filter({ hasText: 'Page 1' }).waitFor();
  await page.getByText('In progress', { exact: true }).waitFor();
  await width(360);
  await link('Next page').click();
  const summary = page.locator('.crm-meeting-summary').first();
  await summary.filter({ hasText: 'Page 2' }).waitFor();
  const cut = new URL(page.url()).searchParams.get('asOf');
  assert.ok(cut);
  await link('Planning session 26').click();
  await heading('Planning session 26').waitFor();
  await link('Open lead').click();
  await link(/Back to appointment$/).click();
  await heading('Planning session 26').waitFor();
  await link(/Back to appointments$/).click();
  await focus('meeting-session-26');
  assert.equal(new URL(page.url()).searchParams.get('asOf'), cut);
  assert.equal(new URL(page.url()).searchParams.get('scope'), 'mine');
  assert.equal(new URL(page.url()).searchParams.get('page'), '2');
  await link('Past').click();
  await link('Previous meeting').click();
  await page.getByText(/Closed appointment/).waitFor();
  assert.equal(
    await page
      .locator('[name="startsAt"]:visible,select[name="status"],select[name="reminderOffsets"]')
      .count(),
    0,
  );
  assert.equal(await button('Add attendee').count(), 0);
  await link(/Back to appointments$/).click();
  await focus('meeting-closed');
  await go('/admin/appointments?window=past&asOf=2000-01-01T00:00:00.000Z');
  await summary.filter({ hasText: 'expired' }).waitFor();
  await link('Refresh').click();
  await link('Previous meeting').waitFor();
  assert.equal(writes, 0);
  console.log('Appointment dates, older page, linked lead, closed controls and expired window recovered.');
  await go('/admin/appointments/week?date=2030-01-07&scope=mine');
  await link(/Mon 7 Jan/).press('Enter');
  await page
    .locator('.crm-week-status')
    .filter({ hasText: /Mon 7 Jan/ })
    .waitFor();
  await link(/Overnight session/).waitFor();
  await link(/Tue 8 Jan/).press('Enter');
  await page
    .locator('.crm-week-status')
    .filter({ hasText: /Tue 8 Jan/ })
    .waitFor();
  await link(/Overnight session/).waitFor();
  await link('Next page').click();
  await link(/Weekly review 25/).waitFor();
  const review=link(/Weekly review 25/);
  await review.focus();
  await page.keyboard.press('Enter');
  await heading('Weekly review 25').waitFor();
  await link(/Back to weekly appointments/).click();
  await focus('week-slot-weekly-25');
  assert.match(page.url(), /page=2&day=2030-01-08/);
  await link(/Full week/).click();
  await link(/Long booking/).waitFor();
  await width(320);
  await width(1220);
  await link(/Weekly review 25/).click();
  await heading('Weekly review 25').waitFor();
  const start = page.locator('[name="startsAt"]'),
    end = page.locator('[name="endsAt"]');
  await end.fill((await start.inputValue()).slice(0, 16));
  await page.getByRole('alert').filter({ hasText: 'End must be after start' }).waitFor();
  assert.equal(await button('Save new time').isDisabled(), true);
  assert.equal(await button('Save attendees').isDisabled(), true);
  await link(/Back to weekly appointments/).click();
  await page.getByRole('dialog').waitFor();
  await page.keyboard.press('Escape');
  await button('Discard draft').click();
  await button('Add attendee').click();
  assert.equal(await button('Save changes').isDisabled(), true);
  await button('Discard draft').click();
  assert.equal(await page.locator('[name="attendeeName"]').count(), 0);
  assert.equal(writes, 0);
  await page.getByLabel('Location or meeting URL').fill('Sample room');
  await button('Save changes').click();
  await page.waitForFunction(() => document.querySelector('input[name="version"]')?.value === '2');
  assert.equal(await page.locator('[name="location"]').inputValue(), 'Sample room');
  await page.locator('select[name="reminderOffsets"]').selectOption('60');
  await page.getByLabel('Reason for changing reminders').fill('Test adjustment');
  await button('Save reminder times').click();
  await page.waitForFunction(() => document.querySelector('input[name="version"]')?.value === '3');
  assert.equal(await page.locator('[name="location"]').inputValue(), 'Sample room');
  await page.locator('select[name="status"]').selectOption('Cancelled');
  await page.getByLabel('Reason for outcome').fill('Changed plans');
  await button('Save outcome').click();
  await page.getByText(/Closed appointment/).waitFor();
  assert.equal(writes, 3);
  await link(/Back to weekly appointments/).click();
  await focus('week-slot-weekly-25');
  await link(/Weekly review 25/)
    .filter({ hasText: 'Cancelled' })
    .waitFor();
  console.log(
    'Week, midnight, keyboard return, invalid end, protected drafts, independent saves and cancellation passed.',
  );
  await link(/Tue 8 Jan/).click();
  await page
    .locator('.crm-week-status')
    .filter({ hasText: /Tue 8 Jan/ })
    .waitFor();
  await link('Create appointment').click();
  await heading('New appointment').waitFor();
  const search = page.getByLabel('Find an enquiry');
  await search.fill('En');
  assert.equal(await button('Search enquiries').isDisabled(), true);
  await search.fill('Enquiry');
  await button('Search enquiries').click();
  const choose = link(/^Choose Enquiry B /);
  await choose.waitFor();
  assert.equal(await link(/^Choose Enquiry C /).count(), 0);
  await page.getByText('Assign a counsellor first').waitFor();
  assert.equal(new URL(page.url()).searchParams.has('q'), false);
  await width(360);
  await search.fill('ref:enquiry-B');
  assert.equal(await choose.count(), 0);
  await search.press('Enter');
  await choose.click();
  await link('Change enquiry').waitFor();
  assert.equal(await page.locator('input[name="leadId"]:visible').count(), 0);
  const title = page.getByLabel('Title', { exact: true });
  await title.fill('Calendar booking');
  await link('Change enquiry').click();
  await page.getByRole('dialog').waitFor();
  await page.keyboard.press('Escape');
  assert.equal(await title.inputValue(), 'Calendar booking');
  assert.equal(await start.inputValue(), '2030-01-08T09:00');
  await start.fill('2030-01-08T17:00');
  await end.fill('2030-01-08T17:30');
  await page.getByLabel('Reason for reminder settings').fill('New booking');
  await width(360);
  await button('Book appointment').click();
  await heading('Calendar booking').waitFor();
  assert.equal(searches, 2);
  assert.equal(writes, 4);
  await link(/Back to weekly appointments/).click();
  await link(/Calendar booking/).waitFor();
  assert.match(page.url(), /page=2&day=2030-01-08/);
  console.log(
    'Private enquiry selection, protected changes, one booking and return to the selected day passed.',
  );
  await page.goto(origin);
  await page.locator('button[value="manager"]').click();
  await waitForWorkspace(page);
  await go('/admin/appointments');
  await link('Germany intake').waitFor();
  assert.equal(await link('Italy intake').count(), 0);
  assert.equal(await link('All counsellors').count(), 0);
  assert.equal(await link('Create appointment').count(), 0);
  await link('Weekly calendar').click();
  await page.getByText('Team appointments are paged by appointment reference.').waitFor();
  assert.equal(new URL(page.url()).searchParams.get('scope'), 'team');
  assert.equal(await link('Create appointment').count(), 0);
  assert.equal(writes, 4);
  assert.deepEqual(errors, []);
  console.log('Team scope remained limited across list and calendar.');
} catch (error) {
  failBrowserCheck('appointments', error);
} finally {
  await browser?.close();
  if (preview.connected) preview.disconnect();
  await stopped;
}
