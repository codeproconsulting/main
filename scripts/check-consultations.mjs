// Real CRM routes with a fresh local test server. No staff login, cookies or data from a live browser.
import assert from 'node:assert/strict';
import { fork } from 'node:child_process';
import { once } from 'node:events';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { failBrowserCheck, waitForWorkspace } from '../tests/helpers/browser-check.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const preview = fork(root + 'tests/helpers/paired-preview.mjs', ['--ephemeral', '--consultation-pages'], {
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
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.name));
  page.setDefaultTimeout(9000);
  const link = (name) => page.getByRole('link', { name, exact: typeof name === 'string' });
  const go = async (path) => {
    await page.goto(origin + path);
    await waitForWorkspace(page);
  };
  const signIn = async (role) => {
    await page.goto(origin);
    await page.locator('button[value="' + role + '"]').click();
    await waitForWorkspace(page);
  };
  const totals = page.getByRole('region', { name: 'Consultation totals' });
  const pin = page.getByRole('region', { name: 'Selected consultation' });
  const dates = page.locator('.crm-credit-session');
  const focus = async (id) =>
    page.waitForFunction((id) => document.activeElement?.id === 'session-' + id, id);
  const csv = async () => {
    const href = await link('Download summary CSV').getAttribute('href');
    assert.ok(href.startsWith('/admin/'));
    assert.doesNotMatch(href, /after=|page=|selected=|summary=|compare=|all_/);
    const response = await context.request.get(origin + href);
    assert.equal(response.status(), 200);
    assert.match(response.headers()['content-type'], /text\/csv/);
    assert.match(response.headers()['cache-control'], /no-store/);
    const body = await response.text();
    assert.doesNotMatch(body, /enquiry-|Enquiry [AB]|review-\d+/);
    return body;
  };
  await signIn('owner');
  await go('/admin/reports?months=6');
  await link('Consultation tracking').click();
  await page.locator('input[name=from]').fill('2026-02-01');
  await page.locator('input[name=through]').fill('2026-02-08');
  await page.locator('select[name=counselor]').selectOption('sample-counselor');
  await page.getByRole('button', { name: 'Apply filters' }).click();
  await page.getByText('8 total · Page 1', { exact: true }).waitFor();
  await link('Compare credit').click();
  await totals.getByText('8 matching sessions across the selected period').waitFor();
  await link('View 5 Germany consultations with Preview Counsellor').waitFor();
  const german = await csv();
  assert.match(german, /"Germany","5"/);
  assert.match(german, /"Italy","3"/);
  for (const width of [320, 390, 768, 1120]) {
    await page.setViewportSize({ width, height: 846 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false);
  }
  await link('View 3 Italy consultations with Preview Counsellor').click();
  await page.getByText('3 total · Page 1', { exact: true }).waitFor();
  assert.equal(await dates.count(), 3);
  await page.locator('#session-review-006').click();
  await pin.getByText('Italy · 2026-02-06 · Preview Counsellor').waitFor();
  await link('Next').click();
  await page.getByText('36 consultations · Page 2', { exact: true }).waitFor();
  await link('View enquiry').click();
  await link(/Back to consultation report/).click();
  await focus('review-006');
  assert.equal(await page.locator('input[name=from]').inputValue(), '2026-02-01');
  await link(/Back to all matching groups/).click();
  await totals.getByText('8 matching sessions across the selected period').waitFor();
  await link(/Operational reports/)
    .first()
    .click();
  await page.waitForURL(origin + '/admin/reports?months=6');
  await go('/admin/reports/consultations?summary=1&page=2');
  await totals.getByText('37 matching sessions across the selected period').waitFor();
  await link('View 2 Germany consultations with Preview Adviser').waitFor();
  await page.locator('#session-review-005').click();
  await pin.getByText('Germany · 2026-02-05 · Preview Counsellor').waitFor();
  await link(/Back to consultation report/).click();
  await focus('review-005');
  assert.match(page.url(), /page=2/);
  assert.equal(await totals.isVisible(), true);
  await signIn('manager');
  await go('/admin/reports/consultations?summary=1');
  await totals.getByText('36 matching sessions across the selected period').waitFor();
  await link('View 4 Germany consultations with Preview Counsellor').waitFor();
  await link('Next').click();
  await link('First page').waitFor();
  assert.equal(await dates.count(), 11);
  const teamPage = page.url();
  const teamTarget = await dates.first().locator('a').getAttribute('id');
  await dates.first().locator('a').click();
  await pin.waitFor();
  await link(/Back to consultation report/).click();
  await focus(teamTarget.slice('session-'.length));
  assert.equal(new URL(page.url()).searchParams.get('after'), new URL(teamPage).searchParams.get('after'));
  assert.equal(await page.locator('#session-review-005').count(), 0);
  await signIn('counselor');
  await go('/admin/my-consultations');
  await link('Summarize by destination').click();
  await totals.getByText('34 matching sessions across the selected period').waitFor();
  await link('View 4 Germany consultations').waitFor();
  await link('View 27 Portugal consultations').waitFor();
  assert.equal(await dates.count(), 25);
  await link('Next').click();
  await link('First page').waitFor();
  assert.equal(await dates.count(), 9);
  const after = new URL(page.url()).searchParams.get('after');
  const personal = await csv();
  assert.match(personal, /"Portugal","27"/);
  assert.match(personal, /"Germany","4"/);
  assert.doesNotMatch(personal, /Counsellor|Adviser/);
  await link('View 3 Italy consultations').click();
  await page.getByText('3 on this page', { exact: true }).waitFor();
  await page.locator('#session-review-008').click();
  await pin.getByText('Italy · 2026-02-08 · Preview Counsellor').waitFor();
  await link(/Back to my consultations/).click();
  await focus('review-008');
  await link(/Back to all matching groups/).click();
  await totals.waitFor();
  assert.equal(new URL(page.url()).searchParams.get('after'), after);
  const response = await context.request.get(origin + '/admin/my-consultations?counselor=sample-reviewer');
  assert.equal(response.status(), 403);
  assert.deepEqual(errors, []);
  console.log(
    'Consultation credit, reassignment, scoped CSV, dated enquiry, page and focus return passed for three roles.',
  );
} catch (error) {
  failBrowserCheck('consultations', error);
} finally {
  await browser?.close();
  if (preview.connected) preview.disconnect();
  await stopped;
}
