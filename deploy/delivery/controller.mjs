import { existsSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { repositoryId, settings } from './identity.mjs';
import { engine, journal, initialState } from './engine.mjs';
import { hostAdapter } from './host.mjs';
import { listener } from './http.mjs';

async function main() {
  const [service, command] = process.argv.slice(2);
  const config = settings(service, repositoryId);
  const dir = join(config.root, 'state');
  const enabled = join(dir, 'enabled');
  const store = journal(dir),
    host = hostAdapter(config);
  const controller = engine(store, host, { log: (state) => console.log(service + ' ' + state) });
  if (command === 'initialize') {
    if (existsSync(join(dir, 'state.json'))) throw Error();
    store.save(initialState());
    console.log(service + ' initialized and paused');
    return;
  }
  if (command === 'pause') {
    rmSync(enabled, { force: true });
    console.log(service + ' requests paused. Check for any ongoing operation.');
    return;
  }
  if (command === 'status') {
    const state = store.read();
    console.log(
      JSON.stringify({
        service,
        branch: config.branch,
        enabled: host.enabled() && !state.hold,
        phase: state.phase,
        live: state.live || 'original',
        previous: state.previous || 'original',
        candidate: state.candidate,
        lastRollback: state.lastRollback,
        recent: state.history.slice(0, 4),
      }),
    );
    return;
  }
  if (command === 'prepare') {
    // Warm the build without reading applicant storage or routing any traffic.
    const state = store.read();
    if (state.phase !== 'idle' || state.live || host.enabled()) throw Error();
    const sha = await host.branchTip();
    await host.preflight(null, sha, { prepare: true });
    await host.build({ sha });
    if (!(await host.isTip(sha))) throw Error();
    console.log(service + ' prepared ' + sha + '. Routing unchanged.');
    return;
  }
  if (command === 'check' || command === 'enable') {
    const state = store.read();
    if (state.phase !== 'idle') throw Error();
    await host.check();
    if (state.live) await host.probe(state.live);
    else await host.probeOriginal();
    await host.verifyLive(state.live);
    if (command === 'enable') {
      state.hold = false;
      store.save(state);
      writeFileSync(enabled, 'enabled\n', { mode: 0o600, flush: true });
    }
    console.log(service + ' ' + (command === 'enable' ? 'enabled' : 'preflight passed'));
    return;
  }
  if (command === 'rollback') {
    rmSync(enabled, { force: true });
    await controller.rollback();
    return;
  }
  if (command !== 'serve') throw Error();
  await controller.recover();
  const server = listener(config, controller);
  const quit = async () => {
    server.close();
    await controller.settled();
    process.exit(0);
  };
  process.once('SIGTERM', quit);
  process.once('SIGINT', quit);
  server.on('error', () => {
    console.error(service + ' listener failed');
    process.exit(1);
  });
  server.listen(config.control, '127.0.0.1', () => console.log(service + ' listener started'));
}
main().catch(() => {
  console.error(
    'Delivery command failed. Check service state, private configuration, unit status and branch access.',
  );
  process.exitCode = 1;
});
