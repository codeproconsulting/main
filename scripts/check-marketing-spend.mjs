// Real CRM routes with a fresh local test server. No staff login, cookies or data from a live browser.
import assert from 'node:assert/strict';
import { checkExecutive } from './check-ceo-dashboard.mjs';
import { fork } from 'node:child_process';
import { once } from 'node:events';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { failBrowserCheck, waitForWorkspace } from '../tests/helpers/browser-check.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const preview = fork(root + 'tests/helpers/paired-preview.mjs', ['--ephemeral', '--screen-review'], {
  cwd: root,
  env: { PATH: process.env.PATH },
  stdio: ['ignore', 'ignore', 'ignore', 'ipc'],
});
const stopped = once(preview, 'exit');
let browser;
let suite = 'marketing-spend';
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
  const go = async (path) => {
    await page.goto(origin + path);
    await waitForWorkspace(page);
  };
  const signIn = async (role) => {
    await page.goto(origin);
    await page.locator('button[value="' + role + '"]').click();
    await waitForWorkspace(page);
  };
  const button = (name, p = page) => p.getByRole('button', { name, exact: typeof name === 'string' });
  const fits = async () => {
    assert.equal(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth + 1 &&
          [...document.querySelectorAll('.marketing-page button, .marketing-page .crm-button')].every(
            (el) => !el.offsetWidth || el.scrollWidth <= el.clientWidth + 1,
          ),
      ),
      true,
    );
  };
  const photo = async (name) => {
    if (!process.env.PC_REVIEW_IMAGES) return;
    await page.evaluate(() => window.scrollTo({ top: 0, left: 0, behavior: 'instant' }));
    await page.waitForTimeout(110);
    await page.screenshot({
      path: process.env.PC_REVIEW_IMAGES + '/marketing-' + name + '.png',
      fullPage: true,
      animations: 'disabled',
    });
  };
  const mobile = async (role) => {
    const response = await context.request.post(origin + '/__preview/mobile', { form: { role } });
    assert.equal(response.status(), 200);
    const { token } = await response.json();
    assert.ok(token);
    const call = async (resource, body, extra = {}) => {
      const headers = {
        Authorization: 'Bearer ' + token,
        'X-CRM-Finance-Client': 'currency-aware-v1',
        'X-CRM-Finance-Currency': 'PKR',
        ...extra,
      };
      assert.ok(resource.startsWith('finance')||resource.startsWith('executive?'));
      return context.request.fetch(origin + '/admin/mobile/v1/' + resource, {
        method: body ? 'POST' : 'GET',
        headers,
        ...(body ? { data: body } : {}),
      });
    };
    return call;
  };
  const label = (name, root = page) =>
    ['Payment method', 'Group by', 'Platform', 'Destination'].includes(name)
      ? root.getByRole('combobox', { name, exact: true })
      : root.getByLabel(name, { exact: true });
  const path = '/admin/finance/marketing?month=2024-02';
  const editLine = async (n, platform, destination, amount, leads, reported = '') => {
    const panel = page.getByRole('group', { name: 'Allocation ' + n, exact: true });
    for (const [name, value] of [
      ['Platform', platform],
      ['Destination', destination],
      ['Spend (PKR)', amount],
      ['Leads (optional)', leads],
      ['Reported CPL (PKR)', reported],
    ]) {
      await label(name, panel).fill(value);
    }
  };
  const review = async () => {
    await button('Review changes').click();
    await page.locator('.settings-facts').waitFor();
  };
  const monthData = 'finance-marketing?month=2024-02';
  const key = 'finance-marketing';
  const totals = page.locator('.marketing-summary dl');
  const detail = page.locator('.marketing-list');
  await signIn('owner');
  await go('/admin/finance-year?year=2024');
  await page.getByRole('link', { name: 'Marketing spend for 2024-02' }).click();
  await page.getByText('No marketing expenses for February 2024').waitFor();
  await label('Report month').fill('2024-01');
  await page.getByText('No marketing expenses for January 2024').waitFor();
  await page.getByRole('link', { name: 'Next month' }).click();
  await page.getByText('No marketing expenses for February 2024').waitFor();
  await button('Add marketing spend').click();
  await label('Campaign or bill').fill('Spring intake');
  await label('Spend date').fill('2024-02-29');
  await label('Payment method').selectOption('Card');
  await label('Bill reference (optional)').fill('Example 1');
  await editLine(1, 'Meta', 'UK', '10000', '50', '199');
  await button('Add allocation').click();
  await editLine(2, 'Meta Ads', 'Italy', '6000', '20');
  await button('Add allocation').click();
  await button('Remove allocation 3').click();
  await photo('split');
  await review();
  await photo('review');
  await button('Record expense').click();
  await page.getByText('Marketing expense recorded in Finance.').waitFor();
  assert.match(await totals.innerText(), /16,000.00[\s\S]*70[\s\S]*228.57/);
  assert.match(await detail.innerText(), /Reported PKR 199.00/);
  const owner = await mobile('owner');
  const report = async () => {
    const answer = await owner(monthData);
    assert.equal(answer.status(), 200);
    assert.match(answer.headers()['cache-control'], /no-store/);
    return answer.json();
  };
  const first = await report();
  assert.equal(first.bills.length, 1);
  assert.equal(first.bills[0].rows.length, 2);
  assert.ok(!JSON.stringify(first).includes('operation'));
  assert.equal((await owner(monthData, null, { 'X-CRM-Finance-Currency': 'GBP' })).status(), 409);
  const expense = async () => (await owner('finance?month=2024-02')).json();
  const initial = await expense();
  assert.equal(initial.marketingAvailable, true);
  assert.equal(initial.totalMinor, 1600000);
  await button('Edit allocation').first().click();
  await editLine(1, 'Meta Ads', 'UK', '9000', '42');
  assert.ok(await button('Review changes').isDisabled());
  await editLine(1, 'Meta Ads', 'UK', '10000', '42');
  await review();

  const payload = {
    id: '',
    version: 0,
    description: 'Search ads',
    spentOn: '2024-02-12',
    paymentMethod: 'Card',
    currency: 'PKR',
    month: first.month,
    snapshot: first.snapshot,
    submissionId: first.submissionId,
    rows: [{ platform: 'Google Ads', destination: 'UK', amount: '4000', leads: '10', reported: '' }],
  };
  const accepted = await owner(key, payload);
  assert.equal(accepted.status(), 200);
  const ack = await accepted.json();
  assert.equal(ack.version, 1);
  assert.equal((await (await owner(key, payload)).json()).id, ack.id);
  await button('Save allocation').click();
  await page.getByText(/Marketing spend changed/).waitFor();
  assert.ok(await button('Save allocation').isDisabled());
  await button('Back to list').click();
  await button('Discard changes').click();
  await detail.getByText('Search ads').waitFor();
  assert.equal((await expense()).totalMinor, 2000000);
  const existing = {
    category: 'Marketing',
    description: 'Regional partnerships',
    paymentMethod: 'Cash',
    spentOn: '2024-02-14',
    amount: '1200',
    currency: 'PKR',
    submissionId: initial.submissionId,
  };
  const legacy = await owner('finance', existing);
  assert.equal(legacy.status(), 200);
  await go(path);
  await button('Allocate bill').waitFor();
  assert.match(await totals.innerText(), /21,200.00[\s\S]*80[\s\S]*—/);
  await photo('unallocated');
  await button('Allocate bill').click();
  await editLine(1, 'Study fair', 'Europe', '1200', '', '120');
  await review();
  await button('Save allocation').click();
  await page.getByText('Allocation saved. The bill total is unchanged.').waitFor();
  assert.equal((await expense()).totalMinor, 2120000);
  assert.equal((await report()).bills.length, 3);
  assert.match(await detail.innerText(), /Reported PKR 120.00/);
  await detail.locator('li').filter({ hasText: 'Regional partnerships' }).getByRole('button').click();
  await editLine(1, 'Study fair', 'Europe', '1200', '8', '120');
  await review();
  await button('Save allocation').click();
  await page.getByText('Allocation saved. The bill total is unchanged.').waitFor();
  assert.match(await totals.innerText(), /21,200.00[\s\S]*88[\s\S]*240.91/);
  assert.match(
    await page.locator('.marketing-groups').innerText(),
    /UK[\s\S]*14,000.00[\s\S]*60[\s\S]*233.33/,
  );
  await fits();
  await photo('monthly');
  await label('Group by').selectOption('platform');
  assert.match(await page.locator('.marketing-groups').innerText(), /Meta Ads[\s\S]*16,000.00/);
  await label('Group by').selectOption('pair');
  await label('Destination').selectOption('UK');
  await label('Platform').selectOption('Meta Ads');
  assert.match(await totals.innerText(), /10,000.00[\s\S]*50[\s\S]*200.00/);
  const csvUrl = await page.getByRole('link', { name: 'Export filtered CSV' }).getAttribute('href');
  const csv = await context.request.get(new URL(csvUrl, origin).href);
  assert.equal(csv.status(), 200);
  const filter = Object.fromEntries(new URL(csvUrl, origin).searchParams);
  const mobileCsv = await owner('finance-marketing-export', filter);
  assert.equal(mobileCsv.status(), 200);
  assert.equal((await mobileCsv.json()).csv.trim(), (await csv.text()).trim());
  const lines = (await csv.text()).trim().split(/\r?\n/);
  assert.equal(lines.length, 2);
  assert.match(lines[1], /"Meta Ads","UK","PKR","10000.00","50","200.00","199.00"/);
  await button('Clear filters').click();
  for (const width of [375, 320]) {
    await page.setViewportSize({ width, height: 800 });
    await fits();
    if (width === 375) await photo('phone');
    await button('Edit allocation').first().click();
    await fits();
    await button('Back to list').click();
  }
  await page.setViewportSize({ width: 1216, height: 816 });
  await page.getByRole('link', { name: 'Office expenses', exact: false }).first().click();
  const marketing = page.locator('.crm-finance .marketing-link[href*="/finance/marketing?month="]');
  await marketing.waitFor();
  assert.match(await marketing.innerText(), /21,200.00/);
  await photo('finance');
  await marketing.click();
  await detail.waitFor();
  await page.getByRole('link', { name: 'View 2024 spending' }).click();
  await label('Marketing spend for 2024-02').waitFor();
  assert.match(await label('Marketing spend for 2024-02').innerText(), /21,200.00/);
  const other = await mobile('counselor');
  assert.equal((await other(monthData)).status(), 403);
  assert.equal((await other(key, payload)).status(), 403);
  suite = 'ceo-dashboard';
  await checkExecutive({ page, signIn, go, button, photo, owner, mobile });
  suite = 'marketing-spend';
  await signIn('counselor');
  const denied = await page.goto(origin + path);
  assert.equal(denied.status(), 403);
  assert.equal((await context.request.get(new URL(csvUrl, origin).href)).status(), 403);
  assert.deepEqual(errors, []);
  console.log(
    'Marketing spend passed. Backdating, split bills, Staff and web handoff, conflict protection, prior expenses, grouped totals, CSV, currency, widths and owner scope.',
  );
} catch (error) {
  failBrowserCheck(suite, error);
} finally {
  await browser?.close();
  if (preview.connected) preview.disconnect();
  await stopped;
}
