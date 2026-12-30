// Mac launcher for the current CRM build and a disposable copy of the sibling Expo app.
import { spawn, execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { access, readFile, stat, readdir } from 'node:fs/promises';
import { createServer } from 'node:net';
import { homedir } from 'node:os';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

const dir = dirname(fileURLToPath(import.meta.url)),
  root = resolve(dir, '..');
const mobile = resolve(root, '../Proconsulting-App');
const sdk = resolve(homedir(), 'Library/Android/sdk');
const avd = 'ProConsulting_API_36',
  web = 'http://127.0.0.1:4173',
  metro = 'http://127.0.0.1:8091';
const show = !process.argv.includes('--no-open'),
  runAndroid = !process.argv.includes('--web-only');
const adb = resolve(sdk, 'platform-tools/adb');
const children = new Set(),
  forwards = [];
let rendered = false;
let device = '',
  started = false,
  closing = false;
const childEnv = { PATH: process.env.PATH, HOME: homedir(), TMPDIR: process.env.TMPDIR, ANDROID_HOME: sdk };

async function free(port) {
  const s = createServer();
  const listening = once(s, 'listening');
  s.listen(port, '127.0.0.1');
  try {
    await listening;
  } catch {
    throw Error(`Local port ${port} is busy. Close the other preview and try again.`);
  }
  await new Promise((done) => s.close(done));
}
function run(file, args) {
  return execFileSync(file, args, {
    encoding: 'utf8',
    timeout: 9000,
    stdio: ['ignore', 'pipe', 'ignore'],
    env: childEnv,
  }).trim();
}
function emulator() {
  for (const row of run(adb, ['devices']).split('\n')) {
    const id = row.match(/^(emulator-\d+)\s+device$/)?.[1];
    if (id && run(adb, ['-s', id, 'emu', 'avd', 'name']).split(/\r?\n/)[0] === avd) return id;
  }
  return '';
}
function android(...args) {
  if (!device || emulator() !== device) throw Error('The ProConsulting emulator is no longer available.');
  return run(adb, ['-s', device, ...args]);
}
async function waitFor(check, ms, message) {
  const end = Date.now() + ms;
  while (!closing && Date.now() < end) {
    try {
      const ok = await check();
      if (ok) return ok;
    } catch {}
    await delay(450);
  }
  throw Error(message);
}
function start(name, file, args, opts = {}) {
  const child = spawn(file, args, { env: childEnv, stdio: 'ignore', cwd: root, ...opts });
  children.add(child);
  child.on('error', () => void quit(1, `Could not start ${name}. Check the setup guide.`));
  child.on('exit', () => {
    children.delete(child);
    if (!closing) void quit(1, `${name} stopped. Start the local preview again.`);
  });
  return child;
}
async function quit(code, message) {
  if (closing) return;
  closing = true;
  if (message) console.error(message);
  for (const port of forwards)
    try {
      android('reverse', '--remove', 'tcp:' + port);
    } catch {}
  if (started && device)
    try {
      android('emu', 'kill');
    } catch {}
  const exits = [...children].map((child) => {
    const done = once(child, 'exit').catch(() => {});
    child.kill('SIGTERM');
    return done;
  });
  await Promise.race([Promise.all(exits), delay(5500)]);
  for (const child of children) if (child.exitCode === null) child.kill('SIGKILL');
  if (!code) console.log('Local preview stopped.');
  process.exit(code);
}
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.once(signal, () => void quit(0));
async function recentBuild() {
  const built = await stat(resolve(root, 'build/server/index.js')).catch(() => undefined);
  if (!built) return false;
  for (const r of ['package.json', 'package-lock.json', 'vite.config.ts', 'app']) {
    const base = resolve(root, r);
    const paths =
      r === 'app'
        ? (await readdir(base, { recursive: true, withFileTypes: true }))
            .filter((x) => x.isFile())
            .map((x) => resolve(x.parentPath, x.name))
        : [base];
    if ((await Promise.all(paths.map((p) => stat(p)))).some((s) => s.mtimeMs > built.mtimeMs)) return false;
  }
  return true;
}
async function openWeb() {
  await free(4173);
  if (!(await recentBuild()))
    throw Error(
      'The local CRM needs a current build. Run npm run build in the main checkout, then reopen this launcher.',
    );
  const child = start('Web CRM', process.execPath, [resolve(root, 'tests/helpers/paired-preview.mjs'),
    ...(process.argv.includes('--response-pages') ? ['--response-pages'] : []),
    ...(process.argv.includes('--task-pages') ? ['--task-pages'] : []),
    ...(process.argv.includes('--case-pages') ? ['--case-pages'] : []),
    ...(process.argv.includes('--screen-review') ? ['--screen-review'] : []),
    ...(process.argv.includes('--cohort-pages') ? ['--cohort-pages'] : []),
    ...(process.argv.includes('--review-pages') ? ['--review-pages'] : []),
    ...(process.argv.includes('--report-pages') ? ['--report-pages'] : []),
    ...(process.argv.includes('--consultation-pages') ? ['--consultation-pages'] : []),
    ...(process.argv.includes('--agenda-pages') ? ['--agenda-pages'] : []),
    ...(process.argv.includes('--reminder-pages') ? ['--reminder-pages'] : []),
    ...(process.argv.includes('--digest-pages') ? ['--digest-pages'] : [])], {
    stdio: ['ignore', 'ignore', 'ignore', 'ipc'],
  });
  child.on('message', message => { if (message?.previewRendered === true) rendered = true; });
  await waitFor(
    async () => {
      if (!child.connected) return false;
      const r = await fetch(web, { signal: AbortSignal.timeout(1800), redirect: 'error' });
      return (
        r.ok &&
        r.headers.get('X-ProConsulting-Preview') === 'local' &&
        (await r.text()).includes('Choose a preview role')
      );
    },
    14000,
    'The CRM preview did not start. Check npm ci and npm run build in main.',
  );
  console.log('CRM preview ready at ' + web);
  if (show && process.platform === 'darwin') run('/usr/bin/open', [web]);
}
async function openAndroid() {
  await free(8091);
  await Promise.all(
    [
      adb,
      resolve(sdk, 'emulator/emulator'),
      resolve(mobile, 'scripts/paired-preview.mjs'),
      resolve(mobile, 'node_modules/expo/bin/cli'),
    ].map((f) => access(f)),
  ).catch(() => {
    throw Error('Android SDK, Expo or the Proconsulting-App checkout is missing.');
  });
  const pkg = JSON.parse(await readFile(resolve(mobile, 'package.json'), 'utf8'));
  if (!pkg.dependencies?.expo?.includes('58.'))
    throw Error('Review the current Expo Go version before continuing.');
  device = emulator();
  if (!device) {
    if (!run(resolve(sdk, 'emulator/emulator'), ['-list-avds']).split(/\r?\n/).includes(avd))
      throw Error('Create the ProConsulting_API_36 emulator first.');
    console.log('Opening the ProConsulting Android emulator…');
    start('Android emulator', resolve(sdk, 'emulator/emulator'), [
      '-avd',
      avd,
      '-no-snapshot',
      '-no-boot-anim',
      '-no-audio',
      ...(!show ? ['-no-window'] : []),
    ]);
    started = true;
  }
  const expo = start('Expo', process.execPath, [resolve(mobile, 'scripts/paired-preview.mjs'),
    ...(process.argv.includes('--screen-review') ? ['--screen-review'] : [])], {
    cwd: mobile,
    stdio: ['ignore', 'ignore', 'ignore', 'ipc'],
  });
  console.log('Loading the local Staff app…');
  await waitFor(
    async () => {
      const res = await fetch(metro + '/status', { signal: AbortSignal.timeout(2000), redirect: 'error' });
      return expo.connected && res.ok && (await res.text()).includes('packager-status:running');
    },
    35000,
    'Expo did not start. Check the mobile dependencies.',
  );
  const manifest = await fetch(metro + '/', {
    headers: { Accept: 'application/expo+json', 'expo-platform': 'android' },
    redirect: 'error',
    signal: AbortSignal.timeout(6000),
  }).then((r) => r.json());
  const url = new URL(manifest.launchAsset.url);
  if (
    url.origin !== metro ||
    url.pathname !== '/index.ts.bundle' ||
    manifest.extra?.expoClient?.slug !== 'proconsulting-local-preview'
  )
    throw Error('Unexpected Expo project. No emulator was connected.');
  const r = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(90000) });
  const bytes = Buffer.from(await r.arrayBuffer());
  if (
    !r.ok ||
    bytes.includes('crm.proconsulting.uk') ||
    !['paired.invalid', 'Choose a preview role', 'src/app/index.tsx'].every((text) => bytes.includes(text))
  )
    throw Error('The isolated preview failed verification.');
  device = await waitFor(() => emulator(), 110000, 'ProConsulting emulator did not start.');
  await waitFor(
    () => android('shell', 'getprop', 'sys.boot_completed') === '1',
    95000,
    'Android did not finish starting.',
  );
  if (!android('shell', 'pm', 'path', 'host.exp.exponent').includes('base.apk'))
    throw Error('Expo Go is missing on ProConsulting_API_36.');
  for (const port of [4173, 8091]) {
    android('reverse', '--no-rebind', 'tcp:' + port, 'tcp:' + port);
    forwards.push(port);
  }
  // Use a separate Android task. Leave other virtual devices and phones untouched.
  const launch = () =>
    android(
      'shell',
      'am',
      'start',
      // A cold AVD may take longer than ADB's timeout. The screen confirms
      // readiness below, so don't also block on ActivityManager's -W.
      '-a',
      'android.intent.action.VIEW',
      '-d',
      `exp://127.0.0.1:8091/--/`,
      '-p',
      'host.exp.exponent',
    );
  // A newly booted device may report readiness before ActivityManager accepts intents.
  // Only retry the local Expo launch. Never replace an existing ADB reverse mapping.
  await waitFor(() => {
    launch();
    return true;
  }, 18000, 'Android did not accept the local Expo launch. Check the test emulator.');
  let attemptAt = Date.now(), retries = 0;
  // Android can resume Expo before JavaScript or the local role screen is ready.
  // Trust the disposable screen's layout signal, never a splash or error activity.
  await waitFor(() => {
    const activities = android('shell', 'dumpsys', 'activity', 'activities');
    const activity = activities.split('\n').find(line => line.includes('topResumedActivity')) || '';
    if (rendered && activity.includes('host.exp.exponent/.experience.ExperienceActivity')) return true;
    const elapsed = Date.now() - attemptAt;
    const stalled = elapsed > 22000;
    // During boot Expo can leave a failed task behind the Android launcher.
    const behindLauncher = started && activity.includes('.nexuslauncher/') && !rendered;
    const error = activity.includes('host.exp.exponent/.experience.ErrorActivity') ||
      (behindLauncher && /host\.exp\.exponent\/(?:host\.exp\.exponent)?\.experience\.ErrorActivity/.test(activities));
    // A preview we booted can recover its own Expo process. On an existing
    // emulator leave other sessions alone, including a switch away from Expo.
    const awaitingPreview = behindLauncher || activity.includes('host.exp.exponent/');
    if (retries < 2 && elapsed > 2500 && (error || (stalled && started && !rendered && awaitingPreview))) {
      ++retries;
      attemptAt = Date.now();
      if (error && started) android('shell','am','force-stop','host.exp.exponent');
      launch();
    }
    return false;
  }, 75000, 'The sample role screen did not confirm startup. Check Expo Go on the ProConsulting emulator.');
  console.log(
    'Android preview opened. Choose an owner on both screens and refresh the CRM after posting an expense.',
  );
}

try {
  console.log('ProConsulting · Local preview only. Use fictional details. Control-C stops the preview.');
  await openWeb();
  if (runAndroid) {
    try {
      await openAndroid();
    } catch (error) {
      console.error(
        'The CRM stays open. Android preview unavailable.',
        error.message.startsWith('Command failed')
          ? 'Check the emulator and existing ADB port mappings.'
          : error.message,
      );
    }
  }
} catch (e) {
  const message = e?.message || '';
  await quit(
    1,
    /^(Command failed|spawn|ENOENT|fetch failed|TypeError|Unexpected token)/.test(message)
      ? 'Could not open the preview. Check the emulator and preview setup guide.'
      : message,
  );
}
