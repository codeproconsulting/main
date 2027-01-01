import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  mkdtempSync,
  rmSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
  chmodSync,
  existsSync,
  realpathSync,
  symlinkSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID as uid } from 'node:crypto';
import { build } from '../build.mjs';
import { checkHealth, retry } from '../health.mjs';
import {
  hostAdapter,
  execute,
  allowedBuildValues,
  privateFile,
  assertRuntime,
  confirmSite,
  targetPath,
} from '../host.mjs';
import { prepareRuntime } from '../runtime.mjs';
import { settings, workflowPath } from '../identity.mjs';

const delivery = fileURLToPath(new URL('..', import.meta.url));
const policyText = readFileSync(join(delivery, '../../', workflowPath), 'utf8');
const sample = () =>
  [
    'APPWRITE_ENDPOINT=https://fixture.invalid/v1',
    'DASHBOARD_URL=https://crm.proconsulting.uk',
    ...['APPWRITE_PROJECT_ID', 'APPWRITE_API_KEY', 'APPWRITE_DATABASE_ID', 'SESSION_SECRET'].map(
      (name) => name + '=' + uid(),
    ),
  ].join('\n');
const webBuild = () =>
  ['VITE_GHOST_API_URL=https://fixture.invalid', 'VITE_GHOST_CONTENT_API_KEY=' + uid()].join('\n');
function put(filename, text, mode = 0o600) {
  mkdirSync(dirname(filename), { recursive: true });
  writeFileSync(filename, text, { mode });
}
function make(t, service) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'pc-rehearse-')));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const config = { ...settings(service, '1'), root };
  for (const name of ['state', 'shared', 'work', 'releases', 'source', 'scratch', 'policy'])
    mkdirSync(join(root, name));
  put(join(root, 'shared/build.env'), service === 'crm' ? '' : webBuild());
  put(join(root, 'shared/runtime.env'), service === 'crm' ? sample() : '');
  put(join(root, 'shared/data/applicants.json'), '[]');
  put(join(root, 'policy/delivery.yml'), policyText);
  put(join(root, 'policy/trigger.mjs'), readFileSync(join(delivery, 'trigger.mjs')));
  return config;
}
function remote({ root, branch, service }) {
  const cwd = join(root, 'source');
  const git = (...args) =>
    execFileSync('git', args, {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      env: {
        PATH: process.env.PATH,
        HOME: root,
        GIT_CONFIG_NOSYSTEM: '1',
        GIT_AUTHOR_NAME: 'Local',
        GIT_AUTHOR_EMAIL: 'fixture@example.invalid',
        GIT_COMMITTER_NAME: 'Local',
        GIT_COMMITTER_EMAIL: 'fixture@example.invalid',
      },
    }).trim();
  git('init', '-q', '--initial-branch=' + branch);
  git('init', '-q', '--bare', join(root, 'source.git'));
  git('--git-dir=' + join(root, 'source.git'), 'remote', 'add', 'origin', cwd);
  for (const file of [
    'scripts/start.mjs',
    'app/routes.ts',
    'public/Logo_main.png',
    'vite.config.ts',
    'tsconfig.json',
    'package.json',
    'package-lock.json',
  ]) {
    put(join(cwd, file), '{}');
  }
  if (service === 'crm') put(join(cwd, 'app/admin/mobile-api.ts'), '');
  put(join(cwd, workflowPath), policyText);
  put(join(cwd, 'deploy/delivery/trigger.mjs'), readFileSync(join(delivery, 'trigger.mjs')));
  put(join(cwd, 'not-for-build.txt'), 'omitted');
  const commit = () => {
    git('add', '.');
    git('commit', '-qm', 'Synthetic revision');
    return git('rev-parse', 'HEAD');
  };
  return { cwd, commit, sha: commit() };
}

test('branch tip, real archive, isolated build, prepared runtime, prior assets and pruning work together', async (t) => {
  for (const service of ['website', 'crm']) {
    const config = make(t, service),
      { root } = config;
    const { cwd, commit, sha } = remote(config);
    const calls = [];
    let builds = 0;
    const compile = async (cmd, args, opts) => {
      if (cmd !== 'npm') return execute(cmd, args, opts);
      assert.ok(
        !('APPWRITE_API_KEY' in opts.env || 'SESSION_SECRET' in opts.env || 'GITHUB_TOKEN' in opts.env),
      );
      assert.ok(!existsSync(join(opts.cwd, '.env')) && !existsSync(join(opts.cwd, 'not-for-build.txt')));
      if (args[0] === 'ci') {
        assert.ok(args.includes('--ignore-scripts') && args.includes('--include=dev'));
        assert.equal(Object.hasOwn(opts.env, 'VITE_GHOST_CONTENT_API_KEY'), false);
        put(join(opts.cwd, 'node_modules/library/index.js'), '');
        mkdirSync(join(opts.cwd, 'node_modules/.bin'));
        symlinkSync('../library/index.js', join(opts.cwd, 'node_modules/.bin/example'));
      } else {
        builds++;
        assert.deepEqual(args, ['run', 'build']);
        assert.equal(!!opts.env.VITE_GHOST_CONTENT_API_KEY, service === 'website');
        for (const p of ['server/index.js', 'client/assets/test.js', 'client/Logo_main.png'])
          put(join(opts.cwd, 'build', p), '');
      }
    };
    const run = async (cmd, args, opts) => {
      if (cmd !== 'sudo') return execute(cmd, args, opts);
      assert.deepEqual(args.slice(0, 3), ['-n', '/usr/local/sbin/pc-delivery-switch', service]);
      const what = args.slice(3).join(' ');
      calls.push(what);
      if (what === 'build') await build(config, compile, process.env.PATH);
      if (what === 'check') confirmSite(config);
    };
    const host = hostAdapter(config, {
      run,
      probe: async () => {},
      policy: join(root, 'policy'),
      home: root,
    });
    assert.equal(await host.isTip(sha), true);
    assert.equal(await host.isTip('HEAD'), false);
    assert.equal(await host.branchTip(), sha);
    await host.preflight(null, sha, { prepare: true });
    await host.check();
    await host.preflight(null, sha);
    const first = { sha, slot: 'blue' };
    await host.build(first);
    await host.build(first);
    assert.equal(builds, 1);
    assert.equal(existsSync(join(root, 'work/source.tar')), false);
    const release = targetPath(root, sha);
    assert.ok(existsSync(join(release, 'build/server/index.js')));
    for (const name of [
      'app',
      'public',
      'data',
      '.env',
      'node_modules/.bin/example',
      'deploy',
      'source.git',
      'not-for-build.txt',
    ])
      assert.equal(existsSync(join(release, name)), false);
    await host.start(first, null);
    const runtime = prepareRuntime(config, 'blue');
    assert.equal(runtime.dir, release);
    assert.equal(runtime.vars.PORT, String(config.ports.blue));
    assert.equal(runtime.vars.PC_RELEASE, sha);
    assert.equal(runtime.vars.APP_SURFACE, config.surface);
    assert.equal(!!runtime.vars.APPLICANT_DATA_DIR, service === 'website');
    assert.equal(runtime.vars.HOST, '127.0.0.1');
    assert.throws(() => prepareRuntime(config, 'red'));
    put(join(cwd, 'app/routes.ts'), '// next');
    const second = { slot: 'green', sha: commit() };
    assert.equal(await host.isTip(sha), false);
    await host.preflight(first, second.sha);
    await host.build(second);
    await host.start(second, first);
    await host.switchTo(second);
    assert.equal(
      prepareRuntime(config, 'green').vars.PC_PREVIOUS_ASSETS,
      join(release, 'build/client/assets'),
    );
    const extra = 'f'.repeat(40);
    const extraDir = targetPath(root, extra);
    put(join(extraDir, '.proconsulting-release'), extra);
    for (const n of ['build/server/index.js', 'scripts/start.mjs', 'build/client/Logo_main.png'])
      put(join(extraDir, n), '');
    mkdirSync(join(root, 'releases', 'unmanaged'));
    await host.prune({ live: second, previous: first });
    assert.ok(existsSync(release) && !existsSync(extraDir) && existsSync(join(root, 'releases/unmanaged')));
    assert.deepEqual(calls, [
      'check-build',
      'check',
      'check',
      'build',
      'start blue',
      'check',
      'build',
      'start green',
      'route green',
    ]);
    put(join(cwd, workflowPath), 'changed');
    await assert.rejects(host.preflight(second, commit()), /workflow/);
    put(join(cwd, workflowPath), policyText);
    put(join(cwd, 'data/blocked'), '');
    await assert.rejects(host.preflight(second, commit()), /Private/);
  }
});

test('CRM snapshot reports are optional and must be private regular files outside a release', (t) => {
  const config = make(t, 'crm');
  confirmSite(config);
  const report = join(config.root, 'shared', 'catchup.json');
  const use = (path) => put(join(config.root, 'shared/runtime.env'), sample() + '\nCRM_ESPO_CATCHUP_STATUS_FILE=' + path);
  use(report);
  assert.throws(() => confirmSite(config));
  put(report, '{}');
  confirmSite(config);
  chmodSync(report, 0o644);
  assert.throws(() => confirmSite(config));
  for (const file of [join(config.root, 'releases', 'catchup.json'), join(config.root, 'shared', 'status.json')]) {
    put(file, '{}');
    use(file);
    assert.throws(() => confirmSite(config));
  }
  use(report);
  rmSync(report);
  symlinkSync(join(config.root, 'shared', 'status.json'), report);
  assert.throws(() => confirmSite(config));
});

test('unsafe settings, storage, archive and build outputs cannot be served', async (t) => {
  const config = make(t, 'website'),
    { root } = config;
  const secret = join(root, 'shared/runtime.env');
  assert.throws(() => assertRuntime('website', 'APPLICANT_ADMIN_TOKEN=invalid'));
  assert.throws(() => assertRuntime('crm', ''));
  assert.throws(() => assertRuntime('crm', sample() + '\nNODE_OPTIONS=invalid'));
  assert.throws(() => assertRuntime('crm', sample() + '\nCRM_CSV_STAGE_ENABLED=true'));
  assert.throws(() =>
    assertRuntime('crm', sample().replace('https://crm.proconsulting.uk', 'https://other.invalid')),
  );
  assert.throws(() => allowedBuildValues('SESSION_SECRET=' + uid(), 'crm'));
  assert.throws(() => allowedBuildValues('', 'website'));
  assert.throws(() => targetPath(root, '../evil'));
  confirmSite(config);
  chmodSync(secret, 0o644);
  assert.throws(() => privateFile(secret));
  chmodSync(secret, 0o600);
  const file = join(root, 'shared/data/applicants.json');
  put(file + '.lock', '');
  assert.throws(() => confirmSite(config));
  rmSync(file + '.lock');
  put(file, '{');
  assert.throws(() => confirmSite(config));
  rmSync(file);
  assert.throws(() => confirmSite(config));
  symlinkSync(secret, file);
  assert.throws(() => confirmSite(config));
  const { sha, cwd, commit } = remote(config);
  const policy = join(root, 'policy');
  const host = hostAdapter(config, {
    home: root,
    policy,
    probe: async () => {},
    run: async (cmd, args, opts) => {
      if (cmd !== 'sudo') return execute(cmd, args, opts);
      if (args.at(-1) === 'build') {
        const output = join(root, 'scratch/output');
        mkdirSync(join(output, 'scripts'), { recursive: true });
        symlinkSync(root, join(output, 'build'));
      }
    },
  });
  await host.preflight(null, sha);
  await assert.rejects(host.build({ sha }), /Unsafe output/);
  assert.ok(!existsSync(targetPath(root, sha)) && !existsSync(targetPath(root, sha) + '.new'));
  symlinkSync('../package.json', join(cwd, 'app/unsafe'));
  const linked = commit();
  await host.preflight(null, linked);
  await assert.rejects(host.build({ sha: linked }), /source tree/);
});

test('health requires the right release, private CRM cache policy, active form and exact API status', async () => {
  const sha = 'b'.repeat(40);
  for (const service of ['website', 'crm']) {
    const config = settings(service, '1');
    const fixture =
      (change = () => {}) =>
      async (host, port, url) => {
        assert.equal(host, config.host);
        assert.match(url, /\?pc_health=/);
        const path = url.split('?')[0];
        const res = {
          headers: {
            'content-type': 'text/html; charset=utf-8',
            'cache-control': 'private, no-store',
            'x-proconsulting-release': sha,
          },
          status: 200,
          body: '<title>ProConsulting</title><input type="password"> Website enquiries Open the staff CRM',
        };
        if (path.endsWith('.png')) res.headers['content-type'] = 'image/png';
        if (path.includes('/mobile/')) {
          res.headers['content-type'] = 'application/json';
          res.status = path.endsWith('workspace') ? 401 : 405;
        }
        change(res, path);
        return res;
      };
    await checkHealth(config, undefined, sha, fixture());
    await checkHealth(
      config,
      config.originalPort,
      undefined,
      fixture((r) => delete r.headers['x-proconsulting-release']),
    );
    await assert.rejects(
      checkHealth(
        config,
        undefined,
        sha,
        fixture((r) => (r.status = 302)),
      ),
    );
    await assert.rejects(
      checkHealth(
        config,
        undefined,
        sha,
        fixture((r) => (r.headers['x-proconsulting-release'] = '0'.repeat(40))),
      ),
    );
    await assert.rejects(checkHealth(config, undefined, undefined, fixture()));
    await assert.rejects(
      checkHealth(
        config,
        undefined,
        sha,
        fixture((r) => (r.body = '')),
      ),
    );
    for (const mutate of [
      (r) => (r.headers['cache-control'] = 'public'),
      (r) => (r.body += '<script src="https://www.googletagmanager.com/test"></script>'),
      (r) => (r.body += '<script src="https://connect.facebook.net/test"></script>'),
    ]) {
      await assert.rejects(
        checkHealth(
          config,
          undefined,
          sha,
          fixture((r, path) => {
            if (path.startsWith('/admin')) mutate(r);
          }),
        ),
      );
    }
    if (service === 'crm') {
      await assert.rejects(
        checkHealth(
          config,
          undefined,
          sha,
          fixture((r) => (r.body = '<input disabled type="password">')),
        ),
      );
      await assert.rejects(
        checkHealth(
          config,
          undefined,
          sha,
          fixture((r, path) => {
            if (path.includes('/mobile/')) r.status = 200;
          }),
        ),
      );
    }
  }
  let attempts = 0;
  await retry(
    () => {
      if (++attempts < 2) throw Error();
    },
    2,
    1,
  );
  assert.equal(attempts, 2);
});
