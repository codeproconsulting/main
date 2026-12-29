// Real CRM routes with a fresh local test server. No staff login, cookies or data from a live browser.
import assert from 'node:assert/strict';
import { fork } from 'node:child_process';
import { once } from 'node:events';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { failBrowserCheck, waitForWorkspace } from '../tests/helpers/browser-check.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const preview = fork(root + 'tests/helpers/paired-preview.mjs', ['--ephemeral', '--case-pages'], {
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
  page.on('response', (res) => {
    if (res.status() >= 400 && new URL(res.url()).pathname.startsWith('/admin/applications'))
      console.log('Case response', res.status());
  });
  page.on('pageerror', (e) => errors.push(e.name));
  page.on('request', (r) => {
    if (r.method() !== 'POST' || !new URL(r.url()).pathname.startsWith('/admin/applications')) return;
    if (r.postData()?.includes('case-enquiry')) searches++;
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
  await go('/admin/applications');
  const summary = page.locator('.crm-meeting-summary').first();
  const stage = page.locator('.crm-case-filters select[name=stage]');
  const contextBar = page.locator('.crm-case-context');
  await link('Overdue').click();
  await link('Overdue').and(page.locator('[aria-current=page]')).waitFor();
  await summary.filter({ hasText: '25 shown' }).waitFor();
  await stage.selectOption('Submitted');
  await button('Apply filters').click();
  await summary.filter({ hasText: 'Submitted' }).waitFor();
  await width(320);
  await link('Next page').click();
  await summary.filter({ hasText: 'Page 2' }).waitFor();
  const cut = new URL(page.url()).searchParams.get('asOf');
  assert.ok(cut);
  assert.equal(await page.locator('.crm-case-row').count(), 3);
  assert.equal(await link('Closed course').count(), 0);
  await link('School 27').click();
  await heading('School 27').waitFor();
  await contextBar.getByText('Enquiry B').waitFor();
  await link('Open lead').click();
  await link(/Back to application$/).click();
  await heading('School 27').waitFor();
  await link('Tracking details').click();
  await page.getByText(/School 27 · Course 27/).waitFor();
  assert.ok(await button('Save tracking details').isDisabled());
  const conditions = page.locator('textarea[name=conditions]');
  await conditions.fill('First condition\nSecond condition');
  await link('Back to application').click();
  await button('Keep editing').click();
  await button('Save tracking details').click();
  await page.getByText('Tracking details saved.', { exact: true }).waitFor();
  assert.equal(await conditions.inputValue(), 'First condition\nSecond condition');
  assert.ok(await button('Save tracking details').isDisabled());
  await link('Back to application').click();
  await link('Case follow-ups').click();
  await page.getByText(/School 27 · Course 27/).waitFor();
  await page.locator('[name=title]').fill('Check these conditions');
  await page.locator('[name=dueAt]').fill('2030-03-15T11:10');
  await link('Back to application').click();
  await button('Keep editing').click();
  await button('Create follow-up').click();
  await page.getByText('The selected follow-up is in this case.', { exact: true }).waitFor();
  assert.equal(await link('Check these conditions').count(), 1);
  assert.ok(
    (await link('All open tasks for this enquiry').getAttribute('href')).includes('leadId=enquiry-B'),
  );
  await link('Check these conditions').click();
  await link(/Back to case follow-ups$/).click();
  await link('Check these conditions').waitFor();
  assert.equal(await page.locator('[name=title]').inputValue(), '');
  assert.equal(writes, 2);
  console.log('Multiline conditions, case-bound task creation and task return passed.');
  await link('Back to application').click();
  await link('Document checklist').click();
  await heading('Document checklist').waitFor();
  await page.getByText(/This creates a staff task/).waitFor();
  await page.locator('select[name=template]').selectOption({ index: 1 });
  await page.locator('input[name=reason]').fill('Training case');
  await button('Review checklist').click();
  await button('Apply checklist').waitFor();
  assert.equal(await button('Create internal follow-up').isDisabled(), true);
  await button('Discard draft').click();
  assert.equal(await page.locator('select[name=template]').inputValue(), '');
  assert.equal(writes, 2);
  await page.locator('select[name=template]').selectOption({ index: 1 });
  await page.locator('input[name=reason]').fill('Training case');
  await button('Review checklist').click();
  await button('Apply checklist').click();
  await page.getByText('Checklist applied.', { exact: true }).waitFor();
  await page.getByText(/No outstanding requirements/).waitFor();
  assert.equal(await button('Create internal follow-up').count(), 0);
  await link(/Back to application$/).click();
  await heading('School 27').waitFor();
  await link(/Back to applications$/).click();
  await focus('application-intake-27');
  assert.equal(new URL(page.url()).searchParams.get('asOf'), cut);
  assert.equal(await stage.inputValue(), 'Submitted');
  console.log('Case selection, page two, matching templates, cancellation and complete checklist passed.');
  await width(1180);
  await go('/admin/applications?deadline=week');
  const chosen = page.locator('#application-progress-review');
  await chosen.click();
  await page
    .getByText(/Robotics · Italy/)
    .first()
    .waitFor();
  const reviewer = page.locator('select[name=reviewer]');
  await reviewer.waitFor();
  assert.equal(await reviewer.inputValue(), ':unavailable');
  await reviewer.selectOption('');
  assert.equal(await button('Update application').isDisabled(), true);
  await button('Discard draft').click();
  await page.locator('select[name=stage]').selectOption('Withdrawn');
  assert.equal(await button('Save application reminders').isDisabled(), true);
  await link('Open lead').click();
  await button('Keep editing').click();
  await button('Update application').click();
  await contextBar.getByText(/Previous deadline/).waitFor();
  assert.equal(await reviewer.count(), 0);
  await link(/Back to applications$/).click();
  await summary.filter({ hasText: 'outside this page' }).waitFor();
  assert.equal(await chosen.count(), 0);
  assert.equal(writes, 4);
  await go('/admin/applications?deadline=overdue&asOf=2000-01-01T00%3A00%3A00.000Z');
  await summary.filter({ hasText: 'expired' }).waitFor();
  await link('Refresh list').click();
  await link('School 02').waitFor();
  console.log('Unavailable reviewer, guarded stage save, deadline withdrawal and expired filter passed.');
  await link('Create application').click();
  await page.getByLabel('Find an enquiry').fill('ref:enquiry-B');
  await button('Search enquiries').click();
  await link(/^Choose Enquiry B /).click();
  assert.equal(new URL(page.url()).searchParams.has('q'), false);
  await link('Choose partner').click();
  await link('Use for new application').click();
  await heading('New application').waitFor();
  await width(360);
  assert.equal(await page.locator('[name=institution]').inputValue(), 'Sample Institute');
  await page.getByLabel('Course', { exact: true }).fill('Sample course');
  await button('Create application').click();
  await heading('Sample Institute').waitFor();
  assert.equal(writes, 5);
  assert.equal(searches, 1);
  await link(/Back to selected partner$/).click();
  await page.getByText('Selected partner', { exact: true }).waitFor();
  await page.goto(origin);
  await page.locator('button[value="manager"]').click();
  await waitForWorkspace(page);
  await go('/admin/applications');
  await link('Example institute A').waitFor();
  assert.equal(await link('Sample Institute').count(), 0);
  assert.equal(await link('Create application').count(), 0);
  await link('Example institute A').click();
  await button('Update application').waitFor();
  assert.equal(await page.locator('input[name=institution]').count(), 0);
  assert.deepEqual(errors, []);
  console.log('Private enquiry selection, directory return, single creation and team boundaries passed.');
} catch (error) {
  failBrowserCheck('cases', error);
} finally {
  await browser?.close();
  if (preview.connected) preview.disconnect();
  await stopped;
}
