import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { journal, engine, initialState } from '../engine.mjs';

function revision(n) {
  return n.toString(16).padStart(40, '0');
}
const request = (n, attempt = 1) => ({ sha: revision(n), run: n + '-' + attempt });
const target = (n, slot) => ({ slot, sha: revision(n) });
function fixture(t, { active = true } = {}) {
  const folder = mkdtempSync(join(tmpdir(), 'pc-delivery-engine-'));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  const store = journal(folder);
  store.save({ ...initialState(), hold: !active });
  const calls = [],
    trace = [],
    slots = new Map();
  let live = null;
  const host = {
    enabled: () => active,
    isTip: async () => true,
    preflight: async () => {
      calls.push('preflight');
    },
    build: async () => {
      calls.push('build');
    },
    stop: async (t) => {
      calls.push('stop ' + t.slot);
      slots.delete(t.slot);
    },
    start: async (t) => {
      calls.push('start ' + t.slot);
      slots.set(t.slot, t.sha);
    },
    probe: async (t) => {
      calls.push('probe ' + t.slot);
      assert.equal(slots.get(t.slot), t.sha);
    },
    probeOriginal: async () => {
      calls.push('probe original');
    },
    switchTo: async (t) => {
      calls.push('switch ' + (t?.slot ?? 'original'));
      live = t;
    },
    verifyLive: async (t) => {
      calls.push('verify ' + (t?.slot ?? 'original'));
      assert.deepEqual(live, t);
    },
    prune: async () => {
      calls.push('prune');
    },
  };
  const create = () => engine(store, host, { log: (name) => trace.push(name) });
  const api = create();
  async function release(n, expected = 'deployed', attempt = 1) {
    const job = request(n, attempt);
    assert.equal(api.request(job, true), 'starting');
    await api.settled();
    assert.equal(api.request(job, false), expected);
    return store.read();
  }
  return {
    folder,
    store,
    calls,
    trace,
    host,
    api,
    release,
    create,
    slots,
    get live() {
      return live;
    },
  };
}
test('installation, malformed runs, polling, and the independent pause file cannot start deployment', (t) => {
  const f = fixture(t, { active: false });
  assert.equal(f.api.request(request(1), false), 'unknown');
  assert.equal(f.api.request(request(1), true), 'paused');
  f.store.save({ ...initialState(), hold: false });
  assert.equal(f.api.request(request(1), true), 'paused');
  for (const bad of [null, {}, { ...request(1), sha: 'HEAD' }, { ...request(1), run: '1/1' }])
    assert.equal(f.api.request(bad, true), 'unknown');
  assert.deepEqual(f.calls, []);
  assert.equal(statSync(join(f.folder, 'state.json')).mode & 0o077, 0);
  assert.throws(() => f.store.save({ ...initialState(), phase: 'switching' }));
  writeFileSync(join(f.folder, 'state.json'), '{}');
  assert.throws(() => f.api.request(request(1), true));
});

test('one writer, lost acknowledgement, durable poll identity and repeat commit', async (t) => {
  const f = fixture(t);
  const job = request(1);
  assert.equal(f.api.request(job, true), 'starting');
  assert.equal(f.api.request(job, true), 'running');
  assert.equal(f.api.request(request(2), true), 'busy');
  assert.equal(f.api.request({ ...job, sha: revision(2) }, false), 'unknown');
  await f.api.settled();
  assert.equal(f.create().request(job, true), 'deployed');
  await f.release(1, 'unchanged', 2);
  assert.deepEqual(f.calls, [
    'preflight',
    'build',
    'start blue',
    'probe blue',
    'switch blue',
    'verify blue',
    'prune',
    'verify blue',
  ]);
  assert.deepEqual(f.store.read().live, target(1, 'blue'));
});

test('only the branch head is accepted at admission, after build and immediately before cutover', async (t) => {
  for (const phase of [1, 2, 3]) {
    const f = fixture(t);
    let n = 0;
    f.host.isTip = async () => ++n !== phase;
    const state = await f.release(1, 'stale');
    assert.equal(state.live, null);
    assert.equal(
      f.calls.some((k) => k.startsWith('switch')),
      false,
    );
    assert.equal(f.slots.size, 0);
    assert.equal(n, phase);
  }
});

test('a maintenance pause during setup or canary preserves the serving release', async (t) => {
  for (const phase of ['build', 'probe']) {
    const f = fixture(t);
    await f.release(1);
    await f.release(2);
    const before = f.host[phase];
    f.host[phase] = async (...args) => {
      await before(...args);
      f.host.enabled = () => false;
    };
    const state = await f.release(3, 'paused');
    assert.deepEqual(state.live, target(2, 'green'));
    assert.deepEqual(state.previous, target(1, 'blue'));
    assert.equal(f.slots.get('blue'), revision(1));
    assert.deepEqual(f.live, state.live);
  }
});

test('a broken preflight, build, start, canary or public check preserves the rollback slot', async (t) => {
  for (const step of ['preflight', 'build', 'start', 'probe', 'switchTo', 'verifyLive']) {
    const f = fixture(t);
    await f.release(1);
    await f.release(2);
    const original = f.host[step];
    let failed = false;
    f.host[step] = async (...args) => {
      await original(...args);
      if (!failed) {
        failed = true;
        throw Error('synthetic failure');
      }
    };
    const state = await f.release(3, ['switchTo', 'verifyLive'].includes(step) ? 'rolled_back' : 'failed');
    assert.deepEqual(state.live, target(2, 'green'));
    assert.deepEqual(state.previous, target(1, 'blue'));
    assert.deepEqual(f.live, state.live);
    assert.equal(f.slots.get('blue'), revision(1));
    assert.equal(f.slots.get('green'), revision(2));
    assert.equal(state.phase, 'idle');
    await f.api.rollback();
    assert.deepEqual(f.live, target(1, 'blue'));
    assert.equal(f.api.request(request(4), true), 'paused');
  }
});

test('rollback to the original upstream holds delivery even after restart', async (t) => {
  const f = fixture(t);
  await assert.rejects(f.api.rollback());
  await f.release(1);
  await f.api.rollback();
  assert.equal(f.live, null);
  assert.equal(f.store.read().hold, true);
  assert.equal(f.create().request(request(2), true), 'paused');
  assert.equal(f.store.read().history[0].state, 'deployed');
  assert.ok(f.store.read().lastRollback);
});

test('partial first release and process interruption never count as a verified deployment', async (t) => {
  for (const phase of ['building', 'prepared', 'switching']) {
    const f = fixture(t);
    const state = {
      ...initialState(),
      hold: false,
      phase,
      candidate: target(1, 'blue'),
      history: [{ ...request(1), state: 'running' }],
    };
    f.store.save(state);
    if (phase !== 'building') await f.host.start(state.candidate);
    if (phase === 'switching') await f.host.switchTo(state.candidate);
    await f.create().recover();
    assert.equal(f.live, null);
    assert.equal(f.slots.size, 0);
    assert.equal(f.store.read().phase, 'idle');
    assert.equal(f.api.request(request(1), false), phase === 'switching' ? 'rolled_back' : 'failed');
  }
});

test('recovery failure refuses new jobs until the old upstream is verified and re-enabled', async (t) => {
  const f = fixture(t);
  await f.release(1);
  const verify = f.host.verifyLive;
  f.host.verifyLive = async () => {
    throw Error('edge check failed');
  };
  const interrupted = await f.release(2, 'recovery_required');
  assert.equal(interrupted.hold, true);
  assert.equal(interrupted.phase, 'recovery_required');
  assert.equal(f.api.request(request(3), true), 'recovery_required');
  f.host.verifyLive = verify;
  await f.create().recover();
  assert.equal(f.store.read().phase, 'idle');
  assert.equal(f.store.read().hold, true);
  assert.equal(f.api.request(request(2), false), 'rolled_back');
  assert.equal(f.api.request(request(3), true), 'paused');
  assert.deepEqual(f.live, target(1, 'blue'));
});

test('cleanup failure cannot undo healthy traffic, history is bounded and duplicate retries do no work', async (t) => {
  const f = fixture(t);
  f.host.prune = async () => {
    throw Error('simulated fs error');
  };
  await f.release(1);
  assert.ok(f.trace.includes('cleanup_deferred'));
  for (let n = 2; n <= 131; n++) await f.release(1, 'unchanged', n);
  assert.equal(f.store.read().history.length, 128);
  assert.equal(f.calls.filter((x) => x === 'build').length, 1);
  assert.equal(f.api.request(request(1), false), 'unknown');
});
