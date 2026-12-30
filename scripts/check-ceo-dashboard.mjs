// Uses the same isolated browser, CRM, Staff API and fictional ledger as the marketing check.
import assert from 'node:assert/strict';

export async function checkExecutive({ page, signIn, go, button, photo, owner, mobile }) {
  const root = page.locator('.ceo'),
    dashboard = page.getByRole('heading', { name: 'CEO dashboard' });
  const get = async (resource, expected = 200) => {
    const res = await owner(resource);
    assert.equal(res.status(), expected);
    assert.match(res.headers()['cache-control'], /no-store/);
    return res.json();
  };
  const fit = async () =>
    assert.ok(
      await root.evaluate(
        (el) =>
          el.getBoundingClientRect().right <= innerWidth + 1 &&
          document.documentElement.scrollWidth <= innerWidth + 1 &&
          [...el.querySelectorAll('button,input,td,a')].every(
            (c) => !c.offsetWidth || c.scrollWidth <= c.clientWidth + 2,
          ),
      ),
    );
  await go('/admin');
  await dashboard.waitFor();
  const today = await get('executive?period=today');
  assert.equal(today.role, 'owner');
  assert.equal(today.total, 3);
  assert.equal(today.unassigned, 1);
  const person = today.team.find((r) => r.id === 'sample-counselor');
  assert.deepEqual(
    [person.completed, person.scheduled, person.updates, person.notes, person.consultations, person.assigned],
    [1, 1, 1, 1, 1, 1],
  );
  assert.equal(today.finance.state, 'ready');
  assert.equal(today.finance.cash.receivedMinor, 3500000);
  assert.equal(today.finance.cash.spentMinor, 1300000);
  assert.ok(!('entries' in today.finance.cash));
  assert.ok(!JSON.stringify(today).includes('Office transfer'));
  await root.getByRole('link', { name: 'This month' }).click();
  await root
    .locator('a[aria-current="page"]')
    .getByText('This month')
    .or(root.locator('a[aria-current="page"]').filter({ hasText: 'This month' }))
    .first()
    .waitFor();
  await fit();
  await photo('ceo-dashboard');
  for (const width of [320, 375, 768, 901, 1024, 1201, 1440]) {
    await page.setViewportSize({ width, height: 850 });
    await fit();
    if (width === 375) await photo('ceo-compact');
  }
  await root.getByRole('link', { name: 'Record CEO funds' }).click();
  await root.getByRole('heading', { name: 'Money received from CEO' }).waitFor();
  await go('/admin/finance/funds?month=2024-03');
  const funds = async (month = '2024-03') => get('finance-funding?month=' + month);
  const initial = await funds();
  assert.equal(initial.budgetMinor, null);
  assert.equal(initial.openingMinor, -2120000);
  assert.equal(initial.entries.length, 0);
  const receive = async (date, amount) => {
    await page.getByLabel('Date received').fill(date);
    await page.getByLabel('Amount in PKR').fill(amount);
    await button('Review transfer').click();
    await button('Confirm funds').waitFor();
  };
  await receive('2024-03-06', '25000.25');
  await photo('funds-preview');
  assert.equal((await funds()).entries.length, 0);
  await button('Confirm funds').click();
  await page.getByText('CEO funds recorded.').waitFor();
  const first = await funds();
  assert.equal(first.entries.length, 1);
  assert.equal(first.remainingMinor, 380025);
  assert.equal(first.entries[0].receivedOn, '2024-03-06');
  await receive('2024-03-10', '200');
  const body = {
    month: first.month,
    currency: 'PKR',
    intent: 'receive',
    receivedOn: '2024-03-09',
    amount: '1000',
    note: '',
    version: first.version,
    submissionId: first.submissionId,
  };
  assert.equal((await owner('finance-funding', body, { 'X-CRM-Finance-Currency': 'GBP' })).status(), 409);
  const ack = await owner('finance-funding', body);
  assert.equal(ack.status(), 200);
  assert.deepEqual(await (await owner('finance-funding', body)).json(), await ack.json());
  await button('Confirm funds').click();
  await button('Check register').waitFor();
  await button('Check register').click();
  await page.getByLabel('Date received').waitFor();
  await page.getByText('2024-03-09', { exact: false }).waitFor();
  const latest = await funds();
  assert.equal(latest.transferCount, 2);
  assert.equal(latest.receivedMinor, 2600025);
  assert.equal(latest.remainingMinor, 480025);
  assert.equal((await funds('2024-04')).openingMinor, 480025);
  await photo('funds-history');
  await page.setViewportSize({ width: 320, height: 800 });
  await fit();
  await photo('funds-compact');
  await button('Void transfer').first().click();
  await page.getByLabel('Reason for voiding').fill('Duplicate entry');
  await button('Review correction').click();
  await button('Confirm void').click();
  await page.getByText('Transfer voided. The balance has been updated.').waitFor();
  assert.equal((await funds()).entries.length, 2);
  assert.equal((await funds('2024-04')).openingMinor, 380025);
  await page.setViewportSize({ width: 1216, height: 816 });
  await go('/admin/finance?month=2024-04');
  const entry = page.locator('#expense-entry');
  assert.equal(await entry.locator('input[type="file"]').count(), 0);
  assert.equal(await entry.locator('input[name="reference"]').getAttribute('required'), null);
  await entry.locator('[name="description"]').fill('Office stationery');
  await entry.locator('[name="amount"]').fill('500');
  await entry.locator('[name="spentOn"]').fill('2024-03-10');
  await button('Record expense', entry).click();
  await page.getByText('Expense recorded in 2024-03.').waitFor();
  await page.getByRole('link', { name: 'View expenses for 2024-03' }).click();
  await page.getByText('Office stationery', { exact: true }).waitFor();
  assert.equal(await page.locator('input[type="month"][name="month"]').inputValue(), '2024-03');
  await page.getByRole('link', { name: 'Copy as new expense' }).first().click();
  await page.getByText(/The original receipt/).waitFor();
  assert.equal(await entry.locator('[name="reference"]').inputValue(), '');
  await entry.locator('[name="spentOn"]').fill('2024-03-11');
  await button('Record expense', entry).click();
  await page.getByText('Office stationery', { exact: true }).nth(1).waitFor();
  await page.getByRole('link', { name: 'Receipt (optional)' }).first().click();
  await page.getByText(/expense is already recorded/).waitFor();
  assert.equal(await button('Attach receipt').isDisabled(), true);
  await page.getByRole('link', { name: 'Return to expenses' }).click();
  await entry.waitFor();
  assert.equal(new URL(page.url()).searchParams.get('month'), '2024-03');
  assert.equal((await funds()).remainingMinor, 280025);
  assert.equal((await funds('2024-04')).openingMinor, 280025);
  const ownerDashboard = await get('executive?period=month');
  assert.equal(ownerDashboard.finance.cash.remainingMinor, 2480025);
  const admin = await mobile('admin'),
    rep = await admin('executive?period=month');
  assert.equal(rep.status(), 200);
  const report = await rep.json();
  assert.equal(report.total, 3);
  assert.ok(!('finance' in report));
  for (const role of ['admin', 'counselor', 'editor']) {
    const call = await mobile(role);
    assert.equal((await call('finance-funding?month=2024-03')).status(), 403);
    assert.equal((await call('finance-funding', body)).status(), 403);
    if (role !== 'admin') assert.equal((await call('executive?period=today')).status(), 403);
  }
  await signIn('admin');
  await go('/admin');
  await page.getByRole('heading', { name: 'Team dashboard' }).waitFor();
  assert.equal(await page.locator('.ceo-cash').count(), 0);
  const denied = await page.goto(new URL('/admin/finance/funds?month=2024-03', page.url()).href);
  assert.equal(denied.status(), 403);
  console.log(
    'CEO dashboard passed. Team credit, counts, PKR funds, carryover, optional receipts, version checks, correction and restricted roles.',
  );
}
