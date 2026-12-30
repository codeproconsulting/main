// Real CRM routes with a fresh local test server. No staff login, cookies or data from a live browser.
import assert from 'node:assert/strict';
import { fork } from 'node:child_process';
import { once } from 'node:events';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { failBrowserCheck, waitForWorkspace } from '../tests/helpers/browser-check.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const preview = fork(root + 'tests/helpers/paired-preview.mjs', ['--ephemeral', '--review-pages'], {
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
  const selected = (key) => page.locator('#review-' + key);
  const focused = async (key) => {
    await page.waitForFunction((id) => document.activeElement?.id === id, 'review-' + key);
  };
  const totals = () => region('Open assignments').locator('.crm-count-summary strong').allTextContents();
  const params = () => new URL(page.url()).searchParams;
  const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
  const paths = [
    '/admin/reports/workload',
    '/admin/reports/workload/enquiries?owner=-',
    '/admin/reports/aged-enquiries',
    '/admin/reports/stage-age',
  ];
  await signIn('owner');
  await go(paths[0]);
  assert.deepEqual(await totals(), ['51', '49', '2', '0']);
  assert.equal(
    await region('Owner breakdown')
      .getByRole('link', { name: /View enquiries for/ })
      .count(),
    20,
  );
  await link('Next owners').click();
  await selected('owner-48').click();
  await selected('review-48').waitFor();
  await link(/Back to workload/).click();
  await focused('owner-48');
  assert.equal(params().get('owners'), '2');
  await link('Previous owners').click();
  await selected('sample-counselor').waitFor();
  await link('View unassigned enquiries').click();
  await selected('review-27').click();
  await link(/Back to owner enquiries/).click();
  await focused('review-27');
  await link(/Back to workload/).click();
  await focused('-');

  await page.setViewportSize({ width: 360, height: 780 });
  await go(paths[3]);
  assert.equal(await fits(), true);
  assert.match(await selected('review-01').innerText(), /Stage entry unknown/);
  assert.match(await selected('review-02').innerText(), /115 days/);
  await link('Next').click();
  await selected('review-26').click();
  await link(/Back to stage age/).click();
  await focused('review-26');
  assert.equal(params().get('page'), '2');
  await go(paths[2] + '?days=90');
  assert.equal(await fits(), true);
  assert.equal(await selected('enquiry-A').count(), 0);
  const clock = new URL(await link('Next').getAttribute('href'), origin).searchParams.get('asOf');
  assert.ok(clock);
  await link('60 days').click();
  await page.waitForURL(/days=60/);
  assert.equal(params().get('asOf'), clock);
  await link('90 days').click();
  await page.waitForURL(/days=90/);
  await link('Next').click();
  await selected('review-26').click();
  await link(/Back to update age/).click();
  await focused('review-26');
  assert.equal(params().get('page'), '2');
  assert.equal(params().get('days'), '90');
  assert.equal(params().get('asOf'), clock);
  const oldList = page.url().slice(origin.length);
  await go(paths[2] + '?days=90&page=2&asOf=2020-01-01T00%3A00%3A00.000Z');
  await page.getByText(/previous cutoff expired/).waitFor();
  await selected('review-01').waitFor();

  await page.setViewportSize({ width: 1216, height: 816 });
  await go(paths[0]);
  await selected('sample-counselor').click();
  await link('Next').click();
  await page.waitForURL(
    (url) => url.pathname.endsWith('/workload/enquiries') && url.searchParams.get('page') === '2',
  );
  const ownerRows = region('Enquiries by owner').locator('a.crm-review-link');
  assert.deepEqual(await ownerRows.evaluateAll((rows) => rows.map((row) => row.id)), [
    'review-review-26',
    'review-enquiry-A',
  ]);
  await selected('review-26').click();
  await link(/Back to owner enquiries/).click();
  await focused('review-26');
  assert.equal(params().get('page'), '2');
  await selected('review-26').click();
  const form = page.locator('form').filter({ has: page.locator('select[name=owner]') });
  await form.locator('select[name=owner]').selectOption('sample-owner');
  await form.locator('textarea[name=reason]').fill('Fictional reassignment for the workload check');
  const save = form.getByRole('button', { name: 'Save changes' });
  await save.focus();
  await save.press('Enter');
  await page.locator('.crm-success[role=status]').first().waitFor();
  await link(/Back to owner enquiries/).click();
  const moved = page.getByText(/That enquiry is no longer on this page/);
  await moved.waitFor();
  assert.equal(await moved.evaluate((el) => el === document.activeElement), true);
  assert.equal(await selected('review-26').count(), 0);
  await link(/Back to workload/).click();
  await focused('sample-counselor');
  assert.match(await selected('sample-counselor').innerText(), /26 open/);
  assert.match(await selected('sample-owner').innerText(), /2 open/);
  assert.deepEqual(await totals(), ['51', '49', '2', '0']);
  await selected('sample-owner').click();
  await selected('review-26').waitFor();
  await go(oldList);
  await moved.waitFor();
  await link('Previous').click();
  await selected('review-01').waitFor();
  for (const href of [
    paths[0] + '?owners=0',
    paths[1] + '&owner=sample-owner',
    paths[2] + '?days=30&days=90',
    paths[3] + '?page=401',
  ]) {
    assert.equal((await context.request.get(origin + href)).status(), 400);
  }
  await signIn('manager');
  await go(paths[0]);
  assert.equal(await selected('owner-28').count(), 0);
  assert.match(await selected('sample-counselor').innerText(), /26 open/);
  await go(paths[1].replace('=-', '=owner-28'));
  assert.equal(await selected('review-28').count(), 0);
  assert.doesNotMatch(await region('Enquiries by owner').innerText(), /Training owner/);
  await signIn('counselor');
  for (const href of paths) assert.equal((await context.request.get(origin + href)).status(), 403);
  assert.deepEqual(errors, []);
  console.log(
    'Workload and enquiry review passed. Owner paging, reassignment, cutoff continuity, stage evidence, keyboard return, small viewport and three roles.',
  );
} catch (error) {
  failBrowserCheck('workload-return', error);
} finally {
  await browser?.close();
  if (preview.connected) preview.disconnect();
  await stopped;
}
