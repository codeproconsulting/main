// Loaded by PM2 after the unprivileged build has finished. Keep credentials
// outside the checkout, the build environment, PM2's saved config and argv.
import { readFileSync, realpathSync, lstatSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseEnv } from 'node:util';
import { isSlot, isCommit } from './identity.mjs';
import { confirmSite, privateFile, targetPath } from './host.mjs';

export function prepareRuntime(config, slot) {
  if (!isSlot(slot)) throw Error('Unknown slot');
  const root = config.root;
  const entry = JSON.parse(readFileSync(join(root, 'state', slot + '.json'), 'utf8'));
  const dir = targetPath(root, entry.sha);
  if (
    realpathSync(dir) !== dir ||
    readFileSync(join(dir, '.proconsulting-release'), 'utf8') !== entry.sha ||
    !lstatSync(join(dir, 'scripts', 'start.mjs')).isFile()
  )
    throw Error('Invalid release');
  confirmSite(config);
  const vars = parseEnv(privateFile(join(root, 'shared', 'runtime.env')));
  const previous = entry.assets === null ? '' : join(targetPath(root, entry.assets), 'build/client/assets');
  if (previous && (!isCommit(entry.assets) || !lstatSync(previous).isDirectory()))
    throw Error('Invalid prior asset directory');
  return {
    dir,
    vars: {
      ...vars,
      HOST: '127.0.0.1',
      PORT: String(config.ports[slot]),
      APP_SURFACE: config.surface,
      NODE_ENV: 'production',
      PC_RELEASE: entry.sha,
      PC_PREVIOUS_ASSETS: previous,
      ...(config.service === 'website' ? { APPLICANT_DATA_DIR: join(root, 'shared', 'data') } : {}),
    },
  };
}
export async function run(config, slot) {
  const { dir, vars } = prepareRuntime(config, slot);
  Object.assign(process.env, vars);
  process.chdir(dir);
  await import(pathToFileURL(join(dir, 'scripts', 'start.mjs')).href);
}
