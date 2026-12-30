// Real CRM routes with a fresh local test server. No staff login, cookies or data from a live browser.
import assert from 'node:assert/strict';
import { fork } from 'node:child_process';
import { once } from 'node:events';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { failBrowserCheck, waitForWorkspace } from '../tests/helpers/browser-check.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const preview = fork(root + 'tests/helpers/paired-preview.mjs', ['--ephemeral', '--cohort-pages'], {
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
  const region = (name) => page.getByRole('region', { name, exact: true });
  const totals = () => page.locator('.crm-count-summary strong').allTextContents();
  const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  const select = async (name) => {
    const href = await link(name).getAttribute('href');
    assert.match(href, /^\/admin\/reports\/.+\.csv\?.*snapshot=[0-9a-f]{64}$/);
    const response = await context.request.get(origin + href);
    assert.equal(response.status(), 200);
    assert.match(response.headers()['cache-control'], /private, no-store/);
    assert.equal(response.headers()['x-report-snapshot'], new URL(href, origin).searchParams.get('snapshot'));
    return { text: await response.text(), href };
  };
  const cohort = region('Cohort coverage');
  const readiness = region('Checklist coverage');
  const paths = [
    '/admin/reports/conversion',
    '/admin/reports/application-cohorts',
    '/admin/reports/document-readiness',
  ];
  await signIn('owner');
  await go('/admin/reports?months=3');
  await link('Current converted-stage cohorts').click();
  await cohort.waitFor();
  assert.equal(new URL(page.url()).searchParams.get('months'), '3');
  assert.deepEqual(await totals(), ['29', '8', '27.6%']);
  assert.match(await cohort.innerText(), /29 of 33 enquiries/);
  const monthly = region('Monthly results');
  for (const label of ['Remaining sources', 'Remaining campaigns', 'Not provided'])
    assert.ok((await monthly.innerText()).includes(label));
  assert.doesNotMatch(await monthly.innerText(), /Outreach 01/);
  const conversion = await select('Export aggregate CSV');
  assert.match(conversion.text, /Remaining campaigns/);
  assert.doesNotMatch(conversion.text, /Outreach 01|Cohort example/);
  await page.setViewportSize({ width: 360, height: 780 });
  assert.ok(await fits());
  await link('6 months').click();
  // React Router updates history before React commits the matching report.
  // Wait for the selected period on the actual report before reading its figures.
  await page.waitForURL(/months=6/);
  await cohort.locator('a[aria-current="page"]', { hasText: /^6 months$/ }).waitFor();
  assert.match(await cohort.innerText(), /30 of 33/);
  await link('Compare applications').click();
  await page.waitForURL(/application-cohorts\?months=6/);
  await link('Compare conversions').waitFor();
  await cohort.locator('a[aria-current="page"]', { hasText: /^6 months$/ }).waitFor();
  await link('3 months').click();
  await page.waitForURL(/months=3/);
  await cohort.locator('a[aria-current="page"]', { hasText: /^3 months$/ }).waitFor();
  assert.deepEqual(await totals(), ['29', '26', '1', '1']);
  assert.match(await monthly.innerText(), /27 cases reviewed/);
  assert.match(await monthly.innerText(), /2 cases/);
  assert.match(await monthly.innerText(), /1 enrolled out of 28 known outcomes/);
  assert.ok(await fits());
  const applications = await select('Export aggregate CSV');
  assert.match(applications.text, /Education: Enrolled/);
  assert.doesNotMatch(applications.text, /Training institute/);
  for (const { href } of [conversion, applications]) {
    assert.equal((await context.request.get(origin + href.replace('months=3', 'months=6'))).status(), 409);
    assert.equal((await context.request.get(origin + href + '&months=3')).status(), 400);
  }
  await link('Back to reports').click();
  await link('Document checklist readiness').click();
  await readiness.waitFor();
  assert.ok(await fits());
  assert.deepEqual(await totals(), ['25', '6', '12', '7']);
  const first = await select('Export current page CSV');
  assert.match(first.text, /Training institute 23/);
  assert.doesNotMatch(first.text, /Training institute 24/);
  await link('Next page').click();
  const row = page.locator('#review-record-25');
  await row.waitFor();
  assert.deepEqual(await totals(), ['2', '1', '0', '1']);
  const second = await select('Export current page CSV');
  assert.doesNotMatch(second.text, /Training institute 23/);
  assert.match(second.text, /Training institute 25/);
  assert.equal(second.text.trim().split(/\r?\n/).length, 3);
  assert.equal(
    (await context.request.get(origin + second.href.replace('after=record-23', 'after=record-22'))).status(),
    409,
  );
  await row.click();
  await link('Document checklist').click();
  await link(/Back to application/).click();
  await link(/Back to document readiness/).click();
  await page.waitForFunction(() => document.activeElement?.id === 'review-record-25');
  assert.equal(new URL(page.url()).searchParams.get('after'), 'record-23');
  await link('Previous').click();
  await page.locator('#review-record-23').waitFor();
  await go(paths[2] + '?after=record-25');
  assert.equal(await link('Export current page CSV').count(), 0);
  assert.equal(await link('Previous').count(), 1);
  await signIn('manager');
  await go(paths[0] + '?months=3');
  assert.match(await cohort.innerText(), /6 of 6/);
  assert.equal((await context.request.get(origin + conversion.href)).status(), 409);
  await go(paths[2]);
  assert.equal(await page.locator('#review-record-06').count(), 0);
  assert.equal(await page.locator('#review-record-25').count(), 1);
  await signIn('counselor');
  for (const href of [...paths, first.href, applications.href, conversion.href])
    assert.equal((await context.request.get(origin + href)).status(), 403);
  assert.deepEqual(errors, []);
  console.log(
    'Cohort and readiness reports passed. UTC periods, separate cases and enquiries, page two, checklist return, CSV snapshots, role and phone width.',
  );
} catch (error) {
  failBrowserCheck('cohort-readiness', error);
} finally {
  await browser?.close();
  if (preview.connected) preview.disconnect();
  await stopped;
}
