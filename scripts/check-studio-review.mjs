// Real CRM routes with a fresh local test server. No staff login, cookies or data from a live browser.
import assert from 'node:assert/strict';
import { fork } from 'node:child_process';
import { once } from 'node:events';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { failBrowserCheck, waitForWorkspace } from '../tests/helpers/browser-check.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const preview = fork(
  root + 'tests/helpers/paired-preview.mjs',
  ['--ephemeral', '--screen-review', '--studio-pages'],
  {
    cwd: root,
    env: { PATH: process.env.PATH },
    stdio: ['ignore', 'ignore', 'ignore', 'ipc'],
  },
);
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
  const box = (name, p = page) => p.getByRole('checkbox', { name, exact: true });
  const fits = async (p = page) => {
    assert.equal(
      await p.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth &&
          [...document.querySelectorAll('.crm-main .crm-button, .crm-writing button')].every(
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
  const link = (name, p = page) => p.getByRole('link', { name, exact: true });
  const field = (name, p = page) => p.locator('[name="' + name + '"]').first();
  const visible = (text, p = page) => p.getByText(text, { exact: true }).first().waitFor();
  const resize = async (width) => {
    await page.setViewportSize({ width, height: width < 600 ? 844 : 868 });
    await fits();
  };
  const library = '/admin/blogs',
    path = library + '/germany';
  await signIn('publisher');
  await go('/admin');
  await visible('Publishing desk');
  await photo('studio-desk');
  await resize(390);
  await photo('studio-desk-phone');
  await link('1 In review').click();
  await visible('Planning an application in Italy');
  assert.equal(await field('status').inputValue(), 'review');
  await resize(1216);
  await go(library);
  await visible('Studying in Germany');
  await photo('studio-library');
  await resize(390);
  await photo('studio-library-phone');
  await box('Select Studying in Germany').check();
  await button('Review archive').click();
  await button('Cancel').click();
  await field('search').fill('No results');
  await button('Apply filters').click();
  await visible('No matching articles');
  assert.equal(await button('Review archive').count(), 0);
  await field('search').fill('Germany');
  await field('status').selectOption('draft');
  await button('Apply filters').click();
  await link('Studying in Germany').click();
  await visible('Edit article');
  await link('Revision history →').click();
  await visible('Compare v2 with v1');
  await fits();
  await photo('studio-history-phone');
  await resize(1366);
  await photo('studio-history');
  assert.equal(await page.locator('.studio-reader[aria-label^="Preview version"]').count(), 2);
  assert.equal(
    await page
      .locator('.studio-reader [src],.studio-reader [href],.studio-reader iframe,.studio-reader script')
      .count(),
    0,
  );
  await visible('Choose your course');
  const confirm = page.locator('input[name=confirm]');
  await button('Restore version 1').click();
  assert.equal(await confirm.isChecked(), false);
  await confirm.check();
  await button('Restore version 1').click();
  await visible('Revision restored as a new version.');
  assert.equal(await field('title').inputValue(), 'Study plans for Germany');
  assert.equal(await field('slug').inputValue(), 'germany');
  await link('← Content library').click();
  await visible('Study plans for Germany');
  assert.equal(await field('search').inputValue(), 'Germany');
  assert.equal(await field('status').inputValue(), 'draft');
  assert.equal(await box('Select Study plans for Germany').isChecked(), false);
  await link('New article').click();
  await visible('New · not saved');
  await field('title').fill('Preparation for a university application in Germany');
  await page.getByRole('textbox', { name: 'Article content' }).fill('Collect the documents.');
  await button('Reader preview').click();
  await page.getByLabel('Draft reader preview').waitFor();
  await button('Visual editor').click();
  await page.getByRole('textbox', { name: 'Article content' }).waitFor();
  await photo('studio-new');
  await button('Save draft').click();
  await visible('Article saved.');
  await link('History').click();
  await visible('No earlier revisions');
  await link('← Back to article').click();
  await link('← Content library').click();
  await visible('Preparation for a university application in Germany');
  assert.equal(await field('status').inputValue(), 'draft');
  await go('/admin/media');
  await visible('Preview unavailable');
  assert.equal(
    await page
      .locator('.studio-images article')
      .filter({ hasText: 'Preview unavailable' })
      .locator('summary')
      .count(),
    0,
  );
  await field('file').setInputFiles({
    name: 'oversized.png',
    mimeType: 'image/png',
    buffer: Buffer.alloc(5 * 1024 * 1024 + 1),
  });
  await visible('Choose a JPEG, PNG or WebP image up to 5 MB.');
  await field('file').setInputFiles(root + 'tests/fixtures/synthetic-media.png');
  await field('alt').fill('A sample image');
  await field('caption').fill('Student guide');
  await field('caption').press('Tab');
  await page.keyboard.press('Enter');
  await visible('Image uploaded privately.');
  const item = page.locator('.studio-images article').filter({ hasText: 'Student guide' });
  await item.getByText(/1 × 1 px/).waitFor();
  await page.locator('.studio-images article:focus').filter({ hasText: 'Student guide' }).waitFor();
  await item.locator('summary').click();
  await photo('studio-media');
  await item.getByRole('checkbox').check();
  await button('Confirm publication').click();
  await visible('Image published. Anyone with its link can view it.');
  await resize(390);
  await photo('studio-media-phone');
  await go(path + '/edit');
  await button('Choose from media library').click();
  const picker = page.getByLabel('Public library image', { exact: true });
  await picker.selectOption({ label: 'synthetic-media.png' });
  await button('Cancel choice').click();
  assert.equal(await field('image').inputValue(), '');
  await picker.selectOption({ label: 'synthetic-media.png' });
  await button('Use image').click();
  assert.equal(await field('imageAlt').inputValue(), 'A sample image');
  await fits();
  await button('Save draft').click();
  await visible('Article saved.');
  await resize(1366);
  await photo('studio-editor');

  // A second page of public media is still reachable and a broken preview cannot be inserted.
  const populated = once(preview, 'message', { signal: AbortSignal.timeout(5000) });
  preview.send('older-images');
  assert.equal((await populated)[0].populated, true);
  await go('/admin/media');
  await link('Private').click();
  await visible('Office visit.png');
  assert.equal(await link('Next images').count(), 0);
  await link('Public').click();
  await link('Next images').click();
  await visible('Earlier 1.png');
  await visible('Preview unavailable');
  assert.equal(await page.locator('.studio-images article').count(), 2);
  assert.equal(
    await page
      .locator('.studio-images article')
      .filter({ hasText: 'Earlier 1.png' })
      .locator('summary')
      .innerText(),
    'Make private',
  );
  await link('Previous images').click();
  await visible('synthetic-media.png');
  await go(path + '/edit');
  await button('Choose from media library').click();
  await button('Next images').click();
  await picker.selectOption({ label: 'Earlier 1.png' });
  await visible('Preview unavailable');
  assert.equal(await button('Use image').isDisabled(), true);
  await picker.selectOption({ label: 'Earlier 2.png' });
  await visible('PNG · 1 × 1 px');
  assert.equal(await button('Use image').isEnabled(), true);
  await button('Previous images').click();
  await button('Next images').waitFor();
  assert.equal(await button('Use image').count(), 0);

  // A second editor changes one selected post before the archive. The other item can still succeed.
  const other = await context.newPage();
  await go(library);
  await box('Select Study plans for Germany').check();
  await box('Select Planning an application in Italy').check();
  await button('Review archive').click();
  await other.goto(origin + path + '/edit');
  await waitForWorkspace(other);
  await field('author', other).fill('New author');
  await button('Save draft', other).click();
  await visible('Article saved.', other);
  await other.close();
  await button('Archive 2 articles').click();
  const outcomes = page
    .getByRole('region', { name: 'Archive results' })
    .or(page.locator('[aria-label="Archive results"]'))
    .first();
  await outcomes.getByText(/Changed since selection/).waitFor();
  await outcomes.getByText(/Archived/).waitFor();
  assert.equal(await button('Review archive').count(), 0);
  await photo('studio-results');
  await signIn('editor');
  await go(library);
  assert.equal(await page.locator('.studio-check input').count(), 0);
  await go(library + '/study/edit');
  await visible('A publisher must edit this live or scheduled article.');
  assert.equal(await button('Update published article').count(), 0);
  await go('/admin/media');
  assert.equal(await page.locator('.studio-images details').count(), 0);
  assert.deepEqual(errors, []);
  console.log(
    'Studio passed. Filtered return, compare, restore, draft preview, media picker, mixed archive outcomes and editor permissions.',
  );
} catch (error) {
  failBrowserCheck('studio-review', error);
} finally {
  await browser?.close();
  if (preview.connected) preview.disconnect();
  await stopped;
}
