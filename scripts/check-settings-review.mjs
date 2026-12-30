// Real CRM routes with a fresh local test server. No staff login, cookies or data from a live browser.
import assert from 'node:assert/strict';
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
  const field = (name, p = page) => p.locator('.settings-editor [name="' + name + '"]');
  const box = (name, p = page) => p.getByRole('checkbox', { name, exact: true });
  const review = async (p = page) => {
    await button('Review changes', p).click();
    await p.locator('.settings-facts').waitFor();
  };
  const fits = async (p = page) => {
    assert.equal(
      await p.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth &&
          [...document.querySelectorAll('.settings-directory button')].every(
            (el) =>
              !el.offsetWidth ||
              (el.getBoundingClientRect().width <= innerWidth && el.scrollWidth <= el.clientWidth + 1),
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
      path: process.env.PC_REVIEW_IMAGES + '/' + name + '.png',
      fullPage: true,
      animations: 'disabled',
    });
  };
  const post = [];
  page.on('request', (request) => {
    if (request.method() === 'POST') post.push(request.resourceType());
  });
  await signIn('owner');
  await go('/admin/settings/checklist-templates');
  await photo('checklist-directory');
  await fits();
  post.length = 0;
  const query = page.getByRole('searchbox');
  await query.fill('Italy');
  await button(/^Inactive 0/).click();
  await button('Clear filters').click();
  await query.fill('Education');
  await button(/^Active 1/).click();
  const study = button(/^Edit Study evidence/);
  await study.click();
  await field('name').fill('Revised evidence');
  await box('Degree certificate').check();
  await field('reason').fill('Review example requirements');
  await photo('checklist-edit');
  await review();
  assert.match(await page.locator('.settings-facts').innerText(), /Degree certificate/);
  await button('Edit draft').click();
  assert.equal(await box('Degree certificate').isChecked(), true);
  await button('Back to list').click();
  await page.getByRole('dialog').waitFor();
  await page.keyboard.press('Escape');
  assert.equal(await field('name').inputValue(), 'Revised evidence');
  await page.getByRole('link', { name: 'Workspace setup', exact: true }).first().click();
  await button('Keep editing').click();
  await button('Back to list').click();
  await button('Discard changes').click();
  assert.equal(await query.inputValue(), 'Education');
  assert.equal(await button(/^Active 1/).getAttribute('aria-pressed'), 'true');
  await page.waitForFunction(() => document.activeElement?.classList.contains('settings-record'));
  assert.equal(post.length, 0);

  await study.click();
  const concurrent = await context.newPage();
  concurrent.setDefaultTimeout(9000);
  await concurrent.goto(page.url());
  await waitForWorkspace(concurrent);
  await button(/^Edit Study evidence/, concurrent).click();
  await field('country', concurrent).fill('Germany');
  await field('reason', concurrent).fill('Example destination');
  await review(concurrent);
  await button('Save checklist', concurrent).click();
  await concurrent.locator('.crm-success').waitFor();
  await concurrent.close();
  await box('Financial evidence').check();
  await field('reason').fill('Review available documents');
  await review();
  await button('Save checklist').click();
  await page.getByText(/Your proposal is preserved/).waitFor();
  assert.equal(await button('Save checklist').isDisabled(), true);
  await photo('checklist-conflict');
  await button('Edit draft').click();
  assert.equal(await box('Financial evidence').isChecked(), true);
  await button('Back to list').click();
  await button('Discard changes').click();

  await go('/admin/settings/message-templates');
  await photo('message-directory');
  await button(/^Edit Course guidance/).click();
  await field('body').fill('Dear {{unsupported}}');
  assert.equal(await button('Review changes').isDisabled(), true);
  await field('body').fill('Hello {{name}},\nChoose  for {{country}}.');
  await field('body').evaluate((el) => {
    const n = el.value.indexOf('  ') + 1;
    el.focus();
    el.setSelectionRange(n, n);
  });
  await button('Service').click();
  assert.equal(await field('body').inputValue(), 'Hello {{name}},\nChoose {{service}} for {{country}}.');
  await field('channel').selectOption('whatsapp');
  await field('reason').fill('Adjust training wording');
  await photo('message-example');
  await review();
  assert.match(await page.locator('.settings-facts').innerText(), /Example service/);
  await photo('message-review');
  post.length = 0;
  await button('Save template').evaluate((el) => {
    el.click();
    el.click();
  });
  await page.locator('.crm-success').waitFor();
  assert.equal(post.length, 1);
  await button(/^Edit Course guidance, WhatsApp/).click();
  assert.equal(await field('body').inputValue(), 'Hello {{name}},\nChoose {{service}} for {{country}}.');
  await button('Back to list').click();

  await page.setViewportSize({ width: 360, height: 780 });
  await go('/admin/settings/custom-fields');
  await fits();
  await photo('field-compact');
  await button(/^Edit Course language/).click();
  assert.equal(await box('Converted').count(), 1);
  assert.equal(await box('Converted').isChecked(), true);
  assert.equal(await box('converted').count(), 0);
  await fits();
  await photo('field-rules');
  await field('choices').fill('English\n English ');
  assert.equal(await button('Review changes').isDisabled(), true);
  await field('choices').fill('Italian\nEnglish');
  await field('visibility').selectOption('managers');
  assert.equal(await button('Review changes').isDisabled(), true);
  await button('Clear required stages').click();
  assert.equal(await button('Archive field').isDisabled(), true);
  await review();
  await page.getByText(/Removed choices remain/).waitFor();
  await fits();
  await photo('field-visibility');
  await button('Save field').click();
  await page.locator('.crm-success').waitFor();
  await button(/^Edit Course language, Single choice · Global managers only/).click();
  await button('Archive field').click();
  await button('Cancel change').click();
  await button('Archive field').click();
  await button('Archive field').click();
  await page.locator('.crm-success').waitFor();
  await button(/^Archived 2/).click();
  await button(/^Edit Course language/).click();
  await button('Restore field').click();
  await button('Restore field').click();
  await page.locator('.crm-success').waitFor();
  assert.equal(await button(/^Edit Course language/).count(), 0);
  await button(/^All 2/).click();
  await button('Add field').click();
  await field('label').fill('Training term');
  await box('Converted').check();
  await review();
  await button('Create field').click();
  await page.locator('.crm-success').waitFor();
  await button(/^Edit Training term/).click();
  assert.equal(await box('Converted').isChecked(), true);
  await button('Back to list').click();

  await page.setViewportSize({ width: 320, height: 725 });
  await go('/admin/settings/message-templates');
  await fits();
  await button('New template').click();
  await field('title').fill('Example');
  await field('body').fill('Unconfirmed draft for recovery');
  await field('reason').fill('Test interrupted save');
  await fits();
  await review();
  await page.route('**/message-templates.data*', (route) =>
    route.request().method() === 'POST' ? route.abort() : route.continue(),
  );
  await button('Save template').click();
  await page.getByText(/The save could not be confirmed/).waitFor();
  assert.equal(await button('Save template').isDisabled(), true);
  assert.match(await page.locator('.settings-facts').innerText(), /Unconfirmed draft/);
  await fits();
  await photo('message-interrupted');
  await button('Back to list').click();
  await button('Discard changes').click();

  await signIn('counselor');
  for (const slug of ['message-templates', 'custom-fields', 'checklist-templates']) {
    const response = await page.goto(origin + '/admin/settings/' + slug);
    assert.ok([403, 404].includes(response.status()));
    assert.equal(await page.locator('.settings-directory').count(), 0);
  }
  assert.deepEqual(errors, []);
  console.log(
    'Settings review passed. Directory return, draft protection, concurrent editors, one save, message preview, recovery, stage aliases, field changes, phone widths and role scope.',
  );
} catch (error) {
  failBrowserCheck('settings-review', error);
} finally {
  await browser?.close();
  if (preview.connected) preview.disconnect();
  await stopped;
}
