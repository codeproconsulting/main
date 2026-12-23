import { existsSync, readFileSync, writeFileSync, renameSync, openSync, fsyncSync, closeSync } from 'node:fs';
import { join } from 'node:path';
import { isCommit, isSlot } from './identity.mjs';

const validRun = (run) => typeof run === 'string' && /^[1-9][0-9]{0,19}-[1-9][0-9]{0,19}$/.test(run);
const validTarget = (v) => v === null || (isSlot(v?.slot) && isCommit(v.sha));
const phases = new Set([
  'running',
  'stale',
  'failed',
  'rolled_back',
  'recovery_required',
  'deployed',
  'unchanged',
  'paused',
]);
function check(state) {
  if (
    !state ||
    state.version !== 1 ||
    !validTarget(state.live) ||
    !validTarget(state.previous) ||
    (state.previous && (!state.live || state.previous.slot === state.live.slot)) ||
    !Array.isArray(state.history) ||
    state.history.some((r) => !validRun(r.run) || !isCommit(r.sha) || !phases.has(r.state)) ||
    !['idle', 'building', 'prepared', 'switching', 'recovery_required'].includes(state.phase) ||
    (state.phase !== 'idle' && (!state.candidate || !validTarget(state.candidate))) ||
    (state.phase === 'idle' && state.candidate) ||
    typeof state.hold !== 'boolean'
  )
    throw Error('Invalid local deployment journal');
}

export function journal(folder) {
  const file = join(folder, 'state.json');
  return {
    read() {
      if (!existsSync(file)) throw Error('Initialize the site first');
      const state = JSON.parse(readFileSync(file, 'utf8'));
      check(state);
      return state;
    },
    save(value) {
      check(value);
      writeFileSync(file + '.next', JSON.stringify(value, null, 2) + '\n', { mode: 0o600, flush: true });
      renameSync(file + '.next', file);
      const fd = openSync(folder, 'r');
      try {
        fsyncSync(fd);
      } finally {
        closeSync(fd);
      }
    },
  };
}

export const initialState = () => ({
  version: 1,
  live: null,
  previous: null,
  candidate: null,
  history: [],
  phase: 'idle',
  hold: true,
});
export const inactiveSlot = (state) => (state.live?.slot === 'blue' ? 'green' : 'blue');

function finish(state, outcome) {
  state.phase = 'idle';
  state.candidate = null;
  if (['running', 'recovery_required'].includes(state.history[0]?.state)) state.history[0].state = outcome;
}

// A single node process owns a service's local journal. The systemd unit and
// operator CLI share one flock. A job is recorded before the acknowledgement.
export function engine(store, host, { log = () => {} } = {}) {
  let work;
  const save = (state) => store.save(state);
  const update = (state, status) => {
    finish(state, status);
    save(state);
    log(status);
  };
  async function restore(state) {
    const candidate = state.candidate;
    try {
      // Routing is still pointed at the old servers until the switching phase.
      if (state.phase === 'switching' || state.phase === 'recovery_required') {
        await host.switchTo(state.live);
        await host.verifyLive(state.live);
      }
      if (
        state.phase !== 'building' &&
        candidate &&
        candidate.slot !== state.live?.slot &&
        candidate.sha !== state.previous?.sha
      ) {
        await host.stop(candidate);
        if (state.previous) {
          // The previous standby was reused. Restore it for an operator rollback,
          // even if this candidate never reached the load balancer.
          await host.start(state.previous, state.live);
          await host.probe(state.previous);
        }
      }
    } catch {
      state.phase = 'recovery_required';
      state.hold = true;
      if (state.history[0]?.state === 'running') state.history[0].state = 'recovery_required';
      save(state);
      log('recovery_required');
      return false;
    }
    return true;
  }
  async function recover() {
    const state = store.read();
    if (state.phase === 'idle') return;
    const switched = ['switching', 'recovery_required'].includes(state.phase);
    if (await restore(state)) update(state, switched ? 'rolled_back' : 'failed');
  }
  async function publish(state, job) {
    const candidate = state.candidate;
    let step = 'revision';
    try {
      if (!(await host.isTip(job.sha))) return update(state, 'stale');
      if (state.live?.sha === job.sha) {
        step = 'existing';
        await host.verifyLive(state.live);
        return update(state, 'unchanged');
      }
      step = 'preflight';
      await host.preflight(state.live, job.sha);
      step = 'build';
      await host.build(candidate, state.live);
      if (!(await host.isTip(job.sha))) return update(state, 'stale');
      if (!host.enabled()) return update(state, 'paused');
      step = 'prepare';
      // The old standby slot can be recycled only after the new build passes.
      // The active deployment is never touched by build or canary steps.
      state.phase = 'prepared';
      save(state);
      if (state.previous) await host.stop(state.previous);
      await host.start(candidate, state.live);
      step = 'canary';
      await host.probe(candidate);
      step = 'recheck';
      const current = await host.isTip(job.sha);
      if (!current || !host.enabled()) {
        if (await restore(state)) update(state, current ? 'paused' : 'stale');
        return;
      }
      state.phase = 'switching';
      save(state);
      step = 'switch';
      await host.switchTo(candidate);
      step = 'public';
      await host.verifyLive(candidate);
      const next = { ...structuredClone(state), live: candidate, previous: state.live };
      update(next, 'deployed');
      try {
        await host.prune?.(next);
      } catch {
        log('cleanup_deferred');
      }
    } catch {
      log('error_' + step);
      if (state.phase === 'building') return update(state, 'failed');
      const changed = state.phase === 'switching';
      if (await restore(state)) update(state, changed ? 'rolled_back' : 'failed');
    }
  }
  function request(job, submit) {
    if (!validRun(job?.run) || !isCommit(job?.sha)) return 'unknown';
    const state = store.read();
    const existing = state.history.find((row) => row.run === job.run);
    if (existing) return existing.sha === job.sha ? existing.state : 'unknown';
    if (!submit) return 'unknown';
    if (state.phase === 'recovery_required') return 'recovery_required';
    if (state.hold || !host.enabled()) return 'paused';
    if (work || state.phase !== 'idle') return 'busy';
    state.history.unshift({ run: job.run, sha: job.sha, state: 'running', at: new Date().toISOString() });
    state.history = state.history.slice(0, 128);
    state.phase = 'building';
    state.candidate = { slot: inactiveSlot(state), sha: job.sha };
    save(state);
    work = publish(state, job)
      .catch(() => log('journal_error'))
      .finally(() => {
        work = undefined;
      });
    return 'starting';
  }
  async function rollback() {
    const state = store.read();
    if (work || state.phase !== 'idle' || !state.live) throw Error('No stable deployment to roll back');
    const previous = state.previous;
    state.hold = true;
    save(state);
    if (previous) await host.probe(previous);
    else await host.probeOriginal();
    // A manual rollback remains paused, including after a reboot. Retain both
    // processes so rollback cannot accidentally interrupt an in-flight request.
    state.candidate = previous || state.live;
    state.phase = 'switching';
    save(state);
    try {
      await host.switchTo(previous);
      await host.verifyLive(previous);
      const next = {
        ...state,
        previous: previous ? state.live : null,
        live: previous,
        lastRollback: new Date().toISOString(),
      };
      finish(next, 'rolled_back');
      save(next);
    } catch {
      if (await restore(state)) update(state, 'failed');
      throw Error('Rollback failed');
    }
    log('manual_rollback');
  }
  return {
    request,
    recover,
    rollback,
    settled: async () => {
      await work;
    },
  };
}
