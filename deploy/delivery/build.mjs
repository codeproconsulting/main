import { existsSync, lstatSync, mkdirSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { repositoryId, settings } from './identity.mjs';
import { execute, allowedBuildValues, privateFile } from './host.mjs';

// Run only inside the dedicated build unit. The ship account never loads
// JavaScript from the untrusted archive, even to read package.json.
export async function build(config, run = execute, binPath = '/usr/local/bin:/usr/bin:/bin') {
  const { service, root } = config;
  const values = allowedBuildValues(privateFile(join(root, 'shared', 'build.env')), service);
  const folder = join(root, 'scratch', 'output');
  const archive = join(root, 'work', 'source.tar');
  const env = {
    HOME: join(root, 'scratch'),
    PATH: binPath,
    LANG: 'C.UTF-8',
    CI: 'true',
    npm_config_userconfig: '/dev/null',
    npm_config_update_notifier: 'false',
  };
  rmSync(folder, { recursive: true, force: true });
  mkdirSync(folder, { mode: 0o755 });
  try {
    await run('tar', ['--no-same-owner', '-xf', archive, '-C', folder], { env });
    const hasCRM = existsSync(join(folder, 'app/admin/mobile-api.ts'));
    if (
      hasCRM !== (service === 'crm') ||
      ['data', '.env', '.npmrc', 'node_modules', 'build'].some((p) => existsSync(join(folder, p)))
    )
      throw Error('Wrong source');
    const options = { cwd: folder, env, timeout: 360000 };
    await run('npm', ['ci', '--ignore-scripts', '--include=dev', '--no-audit', '--no-fund'], options);
    await run('npm', ['run', 'build'], { ...options, env: { ...env, ...values }, timeout: 300000 });
    for (const name of [
      'build/server/index.js',
      'build/client/Logo_main.png',
      'scripts/start.mjs',
      'package.json',
    ]) {
      if (!lstatSync(join(folder, name)).isFile()) throw Error('Missing build artifact');
    }
  } catch (error) {
    rmSync(folder, { recursive: true, force: true });
    throw error;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const config = settings(process.env.PC_SERVICE, repositoryId);
  try {
    if (process.argv[2] === 'check')
      allowedBuildValues(privateFile(join(config.root, 'shared', 'build.env')), config.service);
    else await build(config);
  } catch {
    console.error('Build failed. Check the release source, build settings and installed tools.');
    process.exitCode = 1;
  }
}
