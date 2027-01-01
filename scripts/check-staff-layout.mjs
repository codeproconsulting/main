// Exercise the built CRM with fictional records in a private browser context.
// No external URL, persistent Chrome profile or live session can be supplied.
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { failBrowserCheck, waitForWorkspace } from '../tests/helpers/browser-check.mjs';
import { fork } from 'node:child_process';
import { once } from 'node:events';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const preview = fork(resolve(root, 'tests/helpers/paired-preview.mjs'), ['--ephemeral'], {
  cwd: root,
  env: { PATH: process.env.PATH },
  stdio: ['ignore', 'ignore', 'ignore', 'ipc'],
});
const stopped = once(preview, 'exit');
const widths = [320, 390, 768, 900, 901, 1024, 1366];

function measure() {
  const controls = document.querySelectorAll(
    [
      '.crm-navigation summary',
      '.crm-sidebar nav a',
      '.crm-button',
      '.crm-heading-actions a',
      '.crm-panel-heading > a',
      '.crm-shell a:has(>svg)',
      '.crm-shell button',
      '.crm-badge',
      '.crm-topbar>span',
    ].join(','),
  );
  const issues = [];
  if (document.documentElement.scrollWidth > innerWidth + 1) issues.push('page overflow');
  let count = 0;
  for (const el of controls) {
    const bounds = el.getBoundingClientRect();
    if (!bounds.width || !bounds.height || el.closest('details:not([open]) nav')) continue;
    // Measure visible glyph runs, excluding SVG title nodes and hidden help text.
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const centers = [];
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (!node.data.trim() || node.parentElement.closest('svg, .sr-only, .crm-sr-only')) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const r of range.getClientRects())
        if (r.width > 1 && r.height > 1) centers.push(r.y + r.height / 2);
    }
    if (!centers.length) continue;
    count++;
    const problem = (message) =>
      issues.push(el.tagName + '.' + el.classList[0] + ' #' + count + ' ' + message);
    if (Math.max(...centers) - Math.min(...centers) > 5) problem('split label');
    const icon = el.querySelector('svg')?.getBoundingClientRect();
    if (icon?.width && centers.some((y) => Math.abs(icon.y + icon.height / 2 - y) > 3))
      problem('icon offset');
    const panel = el.closest('.crm-panel')?.getBoundingClientRect();
    if (el.clientWidth && el.scrollWidth > el.clientWidth + 2) problem('clipped text');
    if (
      panel &&
      !el.closest('.crm-table-wrap, .crm-table, [role=region]') &&
      (bounds.right > panel.right + 2 || bounds.left < panel.left - 2)
    )
      problem('outside panel');
  }
  return { count, issues };
}

let browser, pageNumber = 0;
try {
  const [ready] = await Promise.race([
    once(preview, 'message', { signal: AbortSignal.timeout(15000) }),
    stopped,
  ]);
  const origin = ready?.origin;
  if (!/^http:\/\/127\.0\.0\.1:\d+$/.test(origin)) throw new Error('Build CRM first.');
  browser = await chromium.launch({
    headless: true,
    ...(existsSync(chromium.executablePath())
      ? { executablePath: chromium.executablePath() }
      : { channel: 'chrome' }),
    args: ['--disable-background-networking'],
  });
  let pages = 0,
    checks = 0;
  const failures = [];
  for (const role of ['owner', 'admin', 'counselor', 'manager', 'editor', 'publisher']) {
    const context = await browser.newContext({ locale: 'en-GB', serviceWorkers: 'block' });
    await context.route('**/*', (route) =>
      route
        .request()
        .url()
        .startsWith(origin + '/')
        ? route.continue()
        : route.abort(),
    );
    const page = await context.newPage();
    page.setDefaultTimeout(6000);
    await page.goto(origin);
    await page.locator('button[value="' + role + '"]').click();
    await waitForWorkspace(page);
    const routes = new Set(
      await page
        .locator('.crm-sidebar nav a')
        .evaluateAll((links) =>
          links.map((a) => a.getAttribute('href')).filter((href) => href?.startsWith('/admin')),
        ),
    );
    if (!routes.size) throw new Error('Missing navigation for ' + role);
    if (routes.has('/admin/csv-review') !== ['owner','admin'].includes(role))
      throw new Error('Unexpected lead review access for ' + role);
    if (role === 'owner' || role === 'counselor') {
      routes.add('/admin/leads/enquiry-A');
      routes.add('/admin/enquiry-reminders');
      routes.add('/admin/enquiry-reminders/enquiry-A');
      routes.add('/admin/leads?new=1');
      routes.add('/admin/pipeline');
    }
    for (const path of routes) {
      pageNumber++;
      const response = await page.goto(origin + path);
      if (!response?.ok()) throw new Error(role + ' failed ' + path);
      await waitForWorkspace(page);
      const lead = path === '/admin/leads/enquiry-A';
      if (path === '/admin/csv-review') {
        const migration = page.getByRole('region',{name:'Espo migration'});
        await migration.getByText('Recovery pending',{exact:true}).waitFor();
        assert.equal(await migration.getByRole('progressbar').getAttribute('value'),'7');
        await migration.locator('summary').press('Enter');
        await migration.getByText(/Earlier answers matched/).waitFor();
        assert.equal(await migration.locator('form,input').count(),0);
        assert.equal(await migration.getByRole('button').count(),1);
        const refresh = migration.getByRole('button',{name:'Refresh report'});
        const reloaded = page.waitForResponse(r=>r.request().method()==='GET' && r.url().includes('csv-review.data'));
        await refresh.click();
        assert.ok((await reloaded).ok());
        await migration.getByText('Recovery pending',{exact:true}).waitFor();
        const status = page.getByRole('region',{name:'Espo lead bridge'});
        await status.getByText('Review needed',{exact:true}).waitFor();
        await status.getByText('New arrivals',{exact:true}).waitFor();
        assert.equal(await status.locator('dl').isVisible(),false);
        const summary = status.locator('summary');
        await summary.focus();
        await summary.press('Enter');
        await status.getByText('Original export',{exact:false}).waitFor();
      }
      if (lead) {
        const followUp = page
          .locator('details')
          .filter({ has: page.locator('input[value="follow-up-note"]') });
        await followUp.locator('summary').click();
        await followUp.locator('textarea').waitFor();
        const stageLabels = await page
          .locator('select[name="stage"]')
          .first()
          .locator('option')
          .allTextContents();
        if (stageLabels.filter((s) => s.trim().toLowerCase() === 'converted').length !== 1)
          throw new Error('Lead stage list missing or duplicated.');
      }
      for (const width of widths) {
        await page.setViewportSize({ width, height: 920 });
        const menu = page.locator('details.crm-navigation');
        await page
          .waitForFunction(
            (narrow) => document.querySelector('details.crm-navigation')?.open === !narrow,
            width <= 900,
          )
          .catch(() => {
            throw new Error([role, path, width, 'unexpected navigation state'].join(' '));
          });
        if (width <= 900) {
          await menu.locator('summary').click();
          await menu.locator('nav').waitFor();
        }
        await page.evaluate(async () => {
          await document.fonts.ready;
          await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        });
        const { count, issues } = await page.evaluate(measure);
        checks += count;
        if (!count) issues.push('no visible controls');
        for (const issue of issues) failures.push([role, path, width, issue].join(' '));
        if (width <= 900) {
          await menu.locator('summary').press('Escape');
          await menu.locator('nav').waitFor({ state: 'hidden' });
          if (!(await menu.locator('summary').evaluate((el) => el === document.activeElement)))
            throw new Error('Closing the menu lost focus.');
          if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1))
            failures.push([role, path, width, 'closed menu overflow'].join(' '));
        }
      }
      pages++;
    }
    await context.close();
  }
  console.log(
    pages + ' role/page pairs, ' + pages * widths.length + ' views, ' + checks + ' control measurements.',
  );
  if (failures.length) {
    for (const issue of failures.slice(0, 24)) console.error(issue);
    throw new Error(failures.length + ' layout checks failed.');
  }
  console.log('No split labels, offset icons, clipping or page overflow detected.');
} catch (error) {
  failBrowserCheck('layout', error, pageNumber);
} finally {
  preview.kill('SIGTERM');
  await Promise.all([browser?.close(), stopped]);
}
