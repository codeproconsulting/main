// Real CRM routes with a fresh local test server. No staff login, cookies or data from a live browser.
import assert from 'node:assert/strict';
import { fork } from 'node:child_process';
import { once } from 'node:events';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { failBrowserCheck, waitForWorkspace } from '../tests/helpers/browser-check.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const preview = fork(root + 'tests/helpers/paired-preview.mjs', ['--ephemeral', '--report-pages'], {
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
  const view = (locator) => locator.innerText();
  const download = async (label) => {
    const href = await link(label).getAttribute('href');
    assert.match(href, /^\/admin\/.*\.csv\?months=(3|all)&snapshot=[0-9a-f]{64}$/);
    const response = await context.request.get(origin + href);
    assert.equal(response.status(), 200);
    assert.match(response.headers()['content-type'], /text\/csv/);
    assert.match(response.headers()['cache-control'], /no-store/);
    assert.equal(
      response.headers()['x-report-snapshot'],
      new URL(origin + href).searchParams.get('snapshot'),
    );
    const body = await response.text();
    assert.doesNotMatch(body, /enquiry-[ABC]|metrics-\d+|Training \d+|sample-counselor|@/);
    return { href, body };
  };
  const fit = async () =>
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
      true,
    );
  await signIn('owner');
  await go('/admin/reports?months=3');
  const connections = region('Recorded connections');
  const intake = region('Monthly intake');
  await connections.waitFor();
  assert.match(await view(connections), /30 of 34 scanned/);
  assert.match(await view(connections), /1 h/);
  assert.match(await view(connections), /11 valid times · 1 excluded/);
  assert.match(await view(intake), /2 earlier · 1 invalid · 1 future/);
  const all = connections.getByRole('link', { name: 'All dates' });
  await all.focus();
  await page.keyboard.press('Enter');
  await connections.getByText('34 of 34 scanned').waitFor();
  assert.match(await view(intake), /30 of 34 scanned/);
  assert.equal(await intake.locator('details').count(), 3);
  const summary = intake.locator('summary').nth(1);
  await summary.focus();
  await page.keyboard.press('Enter');
  await intake.getByText('Remaining sources', { exact: true }).waitFor();
  assert.match(await view(intake), /A very long synthetic source/);
  await page.setViewportSize({ width: 360, height: 800 });
  await fit();
  const monthly = await download('Export intake report as CSV');
  assert.match(monthly.body, /"Remaining sources","\d+","27","1","1","workspace","3","30","2","34"/);
  assert.match(monthly.body, /"No enquiries","0"/);
  assert.equal(
    (await context.request.get(origin + monthly.href.replace('months=3', 'months=6'))).status(),
    409,
  );
  await link('Lost reasons for this period').click();
  const coverage = region('Loss coverage');
  const reasons = region('Loss reasons');
  await coverage.waitFor();
  assert.match(await view(coverage), /30 of 34 scanned/);
  assert.match(await view(reasons), /10 checked enquiries/);
  await fit();
  const loss = await download('Export aggregate CSV');
  assert.match(loss.body, /"cost","4","34","10","workspace","3"/);
  assert.match(loss.body, /"missing","1"/);
  assert.match(loss.body, /"invalid","1"/);
  await coverage.getByRole('link', { name: 'All dates' }).click();
  await coverage.getByText('34 of 34 scanned').waitFor();
  assert.match(
    (await download('Export aggregate CSV')).body,
    /"eligibility","4","34","14","workspace","All dates"/,
  );
  await coverage.getByRole('link', { name: '3 months' }).click();
  await coverage.getByText('30 of 34 scanned').waitFor();
  await link('Operational reports').last().click();
  await page.waitForURL(origin + '/admin/reports?months=3&connectionMonths=all');
  await connections.getByText('34 of 34 scanned').waitFor();
  await intake.getByText('30 of 34 scanned').waitFor();
  await signIn('manager');
  await go('/admin/reports?months=3');
  assert.match(await view(intake), /7 of 7 scanned/);
  assert.match((await download('Export intake report as CSV')).body, /"team","3","7"/);
  await link('Lost reasons for this period').click();
  await coverage.waitFor();
  assert.match(await view(coverage), /7 of 7 scanned/);
  assert.match((await download('Export aggregate CSV')).body, /"cost","4","7","6","team","3"/);
  assert.equal((await context.request.get(origin + loss.href)).status(), 409);
  await signIn('counselor');
  for (const href of [monthly.href, loss.href, '/admin/reports/lost-reasons?months=3']) {
    assert.equal((await context.request.get(origin + href)).status(), 403);
  }
  assert.deepEqual(errors, []);
  console.log(
    'Operational reports passed. UTC periods, keyboard, phone width, aggregate CSV, stale selection and three roles.',
  );
} catch (error) {
  failBrowserCheck('operational-reports', error);
} finally {
  await browser?.close();
  if (preview.connected) preview.disconnect();
  await stopped;
}
