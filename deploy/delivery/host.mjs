import { spawn } from 'node:child_process';
import { validatePaths } from './boundary.mjs';
import { fileURLToPath } from 'node:url';
import {
  cpSync,
  chmodSync,
  statfsSync,
  readFileSync,
  existsSync,
  lstatSync,
  realpathSync,
  writeFileSync,
  mkdirSync,
  renameSync,
  readdirSync,
  rmSync,
} from 'node:fs';
import { basename, isAbsolute, join } from 'node:path';
import { parseEnv } from 'node:util';
import { isCommit, isSlot } from './identity.mjs';
import { checkHealth, retry } from './health.mjs';

export function execute(cmd, args, { cwd, env, timeout = 60000, output = false, stdin } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, {
      cwd,
      env,
      stdio: [stdin ? 'pipe' : 'ignore', output ? 'pipe' : 'ignore', 'ignore'],
      detached: true,
    });
    let text = '',
      failed = false;
    const stop = () => {
      failed = true;
      try {
        process.kill(-child.pid, 'SIGKILL');
      } catch {}
    };
    const timer = setTimeout(stop, timeout);
    if (stdin) {
      child.stdin.on('error', () => {});
      child.stdin.end(stdin);
    }
    child.stdout?.on('data', (chunk) => {
      text += chunk;
      if (text.length > 1024 * 1024) stop();
    });
    child.on('error', () => {
      clearTimeout(timer);
      reject(Error('Cannot start release command'));
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      if (code !== 0 || failed) reject(Error('Release command failed'));
      else resolve(text.trim());
    });
  });
}

export function allowedBuildValues(content, service) {
  const values = parseEnv(content);
  const names = [
    'VITE_APP_URL',
    'VITE_GHOST_API_URL',
    'VITE_GHOST_URL',
    'VITE_GHOST_CONTENT_API_KEY',
    'VITE_GOOGLE_SHEET_SCRIPT_URL',
  ];
  if (Object.keys(values).some((key) => !names.includes(key))) throw Error('Non-public build option');
  if (
    service === 'website' &&
    !['VITE_GHOST_API_URL', 'VITE_GHOST_CONTENT_API_KEY'].every((name) => values[name]?.trim())
  )
    throw Error('Incomplete public build settings');
  return values;
}

export function assertRuntime(service, content) {
  const values = parseEnv(content);
  if (
    Object.keys(values).some((key) =>
      /^(?:NODE_OPTIONS|NODE_PATH|LD_.*|PC_.*|PM2_.*|PATH|HOME|BASH_ENV|ENV|NPM_CONFIG_.*|npm_config_.*)$/.test(
        key,
      ),
    )
  )
    throw Error('Restricted runtime configuration');
  if (service === 'crm') {
    if (values.CRM_CSV_STAGE_ENABLED === 'true' && !isAbsolute(values.CRM_CSV_JOB_DIRECTORY || ''))
      throw Error('Review external job storage');
    if (
      !['APPWRITE_PROJECT_ID', 'APPWRITE_DATABASE_ID', 'APPWRITE_API_KEY', 'SESSION_SECRET'].every((name) =>
        values[name]?.trim(),
      ) ||
      values.SESSION_SECRET.length < 32 ||
      new URL(values.APPWRITE_ENDPOINT).protocol !== 'https:' ||
      new URL(values.DASHBOARD_URL).origin !== 'https://crm.proconsulting.uk'
    )
      throw Error('CRM configuration incomplete');
  } else {
    if (
      Object.keys(values).some((key) => !/^(?:APPLICANT_ADMIN_TOKEN|VITE_APP_URL)$/.test(key)) ||
      (values.APPLICANT_ADMIN_TOKEN && !/^[A-Za-z0-9_-]{43}$/.test(values.APPLICANT_ADMIN_TOKEN))
    )
      throw Error('Invalid website configuration');
  }
}

export function targetPath(root, sha) {
  if (!isCommit(sha)) throw Error('Invalid revision');
  return join(root, 'releases', sha);
}
export function privateFile(path) {
  const st = lstatSync(path);
  if (!st.isFile() || st.mode & 0o077 || st.size > 262144) throw Error('Unsafe config file');
  return readFileSync(path, 'utf8');
}
const marker = '.proconsulting-release';
function complete(dir, sha) {
  return (
    existsSync(join(dir, marker)) &&
    readFileSync(join(dir, marker), 'utf8') === sha &&
    ['build/server/index.js', 'scripts/start.mjs', 'build/client/Logo_main.png'].every((name) =>
      lstatSync(join(dir, name)).isFile(),
    )
  );
}
export function confirmSite(config) {
  const content = privateFile(join(config.root, 'shared', 'runtime.env'));
  assertRuntime(config.service, content);
  if (config.service === 'crm') {
    const values = parseEnv(content);
    for (const key of ['CRM_STAFF_RELEASE_DIR', 'CRM_CSV_JOB_DIRECTORY', 'CRM_ESPO_STATUS_FILE', 'CRM_ESPO_CATCHUP_STATUS_FILE']) {
      const value = values[key];
      if (!value) continue;
      if (
        !isAbsolute(value) ||
        value === '/' ||
        realpathSync(value) !== value ||
        value.startsWith(join(config.root, 'releases') + '/')
      )
        throw Error('Unsafe external file location');
      const info = lstatSync(value);
      if (
        (key === 'CRM_ESPO_CATCHUP_STATUS_FILE' && (basename(value) !== 'catchup.json' || info.nlink !== 1 || info.size > 4096)) ||
        (key.endsWith('_FILE') ? !info.isFile() : !info.isDirectory()) ||
        info.mode & (key === 'CRM_STAFF_RELEASE_DIR' ? 0o022 : 0o077)
      )
        throw Error('Check external file permissions');
    }
  }
  if (config.service === 'website') {
    const dir = join(config.root, 'shared', 'data');
    const file = join(dir, 'applicants.json');
    if (
      realpathSync(dir) !== dir ||
      !lstatSync(file).isFile() ||
      lstatSync(file).mode & 0o077 ||
      existsSync(file + '.lock')
    )
      throw Error('Check shared local storage');
    const rows = JSON.parse(readFileSync(file, 'utf8'));
    if (!Array.isArray(rows) || rows.some((row) => !row || typeof row.id !== 'string'))
      throw Error('Unreadable local storage');
  }
}

// Only the operator-installed controller can request these fixed system operations.
export function hostAdapter(
  config,
  {
    run = execute,
    probe = checkHealth,
    home = process.env.HOME,
    policy = fileURLToPath(new URL('./', import.meta.url)),
  } = {},
) {
  const { service, branch, root, ports } = config;
  const bin = '/usr/local/sbin/pc-delivery-switch';
  const base = {
    HOME: home,
    PATH: '/usr/local/bin:/usr/bin:/bin',
    LANG: 'C.UTF-8',
    GIT_TERMINAL_PROMPT: '0',
    GIT_CONFIG_NOSYSTEM: '1',
  };
  const command = (...args) =>
    run('sudo', ['-n', bin, service, ...args], { env: base, timeout: args[0] === 'build' ? 750000 : 90000 });
  const repo = join(root, 'source.git');
  const ref = 'refs/heads/' + branch;
  const git = (...args) =>
    run('git', ['--git-dir=' + repo, ...args], { env: base, output: true, timeout: 90000 });
  const upstream = () => git('ls-remote', '--exit-code', 'origin', ref);
  const tip = async (sha) => isCommit(sha) && (await upstream()) === sha + '\t' + ref;
  const activePath = join(root, 'state', 'enabled');
  const slotFile = (slot) => {
    if (!isSlot(slot)) throw Error('Invalid slot');
    return join(root, 'state', slot + '.json');
  };
  const local = (target) => probe(config, ports[target.slot], target.sha);
  const live = (target) => probe(config, undefined, target?.sha);
  return {
    enabled: () => existsSync(activePath),
    async check() {
      await command('check');
      await upstream();
    },
    isTip: tip,
    async branchTip() {
      const [sha, name] = (await upstream()).split('\t');
      if (!isCommit(sha) || name !== ref) throw Error('Unexpected branch');
      return sha;
    },
    async preflight(previous, sha, { prepare = false } = {}) {
      if (!isCommit(sha)) throw Error('Invalid revision');
      const disk = statfsSync(root);
      if (disk.bavail * disk.bsize < 1500 * 1024 * 1024) throw Error('Insufficient space');
      await command(prepare ? 'check-build' : 'check');
      await git('fetch', '--quiet', '--no-tags', 'origin', ref + ':refs/remotes/origin/' + branch);
      if ((await git('rev-parse', 'refs/remotes/origin/' + branch)) !== sha) throw Error('Release changed');
      validatePaths(await git('ls-tree', '-rz', '--name-only', sha));
      for (const [name, source] of [
        ['delivery.yml', '.github/workflows/delivery.yml'],
        ['trigger.mjs', 'deploy/delivery/trigger.mjs'],
      ]) {
        const pinned = await git('hash-object', '--no-filters', join(policy, name));
        if ((await git('rev-parse', sha + ':' + source)) !== pinned)
          throw Error('Review the release workflow with the operator');
      }
      if (prepare) return;
      if (previous) {
        await git('merge-base', '--is-ancestor', previous.sha, sha);
        await local(previous);
      }
      await live(previous);
    },
    async build(target) {
      const sha = target.sha,
        dir = targetPath(root, sha),
        temp = dir + '.new';
      if (existsSync(dir)) {
        if (!complete(dir, sha)) throw Error('Unverified release directory');
        return;
      }
      // No live checkout, customer storage, repository credentials or runtime env go into the build.
      const scratch = join(root, 'scratch', 'output');
      const files = [
        'app',
        'public',
        'scripts',
        'package.json',
        'package-lock.json',
        'tsconfig.json',
        'vite.config.ts',
      ];
      const tree = await git('ls-tree', '-r', sha, '--', ...files);
      if (tree.split('\n').some((l) => !/^100(?:644|755) blob [a-f0-9]{40}\t/.test(l)))
        throw Error('Non-regular source tree');
      const archive = join(root, 'work', 'source.tar');
      rmSync(temp, { recursive: true, force: true });
      mkdirSync(temp, { mode: 0o755 });
      try {
        rmSync(archive, { force: true });
        await git('archive', '--format=tar', '--output=' + archive, sha, '--', ...files);
        chmodSync(archive, 0o640);
        // systemd runs the install and build as an account with no access to
        // sudo, the git mirror, deployment state, runtime secrets or records.
        await command('build');
        if (
          realpathSync(scratch) !== scratch ||
          !lstatSync(scratch).isDirectory() ||
          !lstatSync(join(scratch, 'scripts')).isDirectory()
        )
          throw Error('Missing output');
        for (const name of ['build', 'node_modules', 'package.json', 'scripts/start.mjs']) {
          const from = join(scratch, name);
          if (!lstatSync(from).isDirectory() && !lstatSync(from).isFile()) throw Error('Unsafe output');
          cpSync(from, join(temp, name), {
            recursive: true,
            verbatimSymlinks: true,
            filter: (source) => {
              const st = lstatSync(source);
              if (st.isSymbolicLink() && source.includes('/node_modules/') && source.includes('/.bin/'))
                return false;
              if (st.isFile() || st.isDirectory()) return true;
              throw Error('Build must contain only regular files and directories');
            },
          });
        }
        if (
          !lstatSync(join(temp, 'build/server/index.js')).isFile() ||
          !lstatSync(join(temp, 'build/client/Logo_main.png')).isFile()
        )
          throw Error('Missing build');
        writeFileSync(join(temp, marker), sha, { flag: 'wx', mode: 0o644, flush: true });
        renameSync(temp, dir);
      } finally {
        rmSync(archive, { force: true });
        rmSync(temp, { recursive: true, force: true });
      }
    },
    async start(target, previous) {
      const file = slotFile(target.slot);
      if (!complete(targetPath(root, target.sha), target.sha)) throw Error('No completed build');
      writeFileSync(file + '.next', JSON.stringify({ sha: target.sha, assets: previous?.sha || null }), {
        mode: 0o644,
        flush: true,
      });
      renameSync(file + '.next', file);
      await command('start', target.slot);
    },
    async stop(target) {
      await command('stop', target.slot);
    },
    async probe(target) {
      await retry(() => local(target), 12, 1100);
    },
    async probeOriginal() {
      await probe(config, config.originalPort);
    },
    async switchTo(target) {
      await command('route', target?.slot || 'original');
    },
    async verifyLive(target) {
      await retry(() => live(target), 5, 1500);
    },
    async prune(state) {
      const releases = join(root, 'releases');
      const retain = new Set([state.live?.sha, state.previous?.sha]);
      for (const slot of ['blue', 'green']) {
        if (!existsSync(slotFile(slot))) continue;
        const v = JSON.parse(readFileSync(slotFile(slot), 'utf8'));
        retain.add(v.sha);
        retain.add(v.assets);
      }
      for (const name of readdirSync(releases)) {
        if (!isCommit(name) || retain.has(name)) continue;
        const dir = targetPath(root, name);
        const st = lstatSync(dir);
        if (st.isDirectory() && complete(dir, name)) rmSync(dir, { recursive: true });
      }
    },
  };
}
