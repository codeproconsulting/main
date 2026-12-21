import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  mkdtemp,
  realpath,
  mkdir,
  writeFile,
  readFile,
  readdir,
  stat,
  rm,
  chmod,
  symlink,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { main } from '../scripts/espo-sync.mjs';
import { inspectJournal } from '../scripts/espo-inspect-journal.mjs';
import { espoLeadId, planEspoCsv } from '../scripts/espo-lead-plan.mjs';
import { leadPayload } from '../scripts/espo-lead-import.mjs';
import { espoStatusView, readEspoStatus } from '../app/admin/espo-status.server.ts';

const system = 'sync-test';
const mapping = {
  sourceSystem: system,
  columns: { id: 1, name: 2, status: 3, owner: 4, createdAt: 5, updatedAt: 6, email: 7, phone: 8 },
  statusMap: { Open: 'New' },
  ownerMap: { team: 'staff' },
};
const fields = [
  'id',
  'name',
  'status',
  'assignedUserId',
  'createdAt',
  'modifiedAt',
  'emailAddress',
  'phoneNumber',
  'cFollowUp1',
];
const time = '2025-01-01 05:30:00';
const original =
  'id,name,status,owner,created,updated,email,phone\noriginal,Synthetic fixture,Open,team,' +
  time +
  ',' +
  time +
  ',,\n';
const makeRow = (id) => ({
  id,
  createdAt: time,
  modifiedAt: time,
  name: 'Synthetic fixture',
  status: 'Open',
  assignedUserId: 'team',
  emailAddress: null,
  phoneNumber: null,
  cFollowUp1: 'TEST_PRIVATE',
});
const targetId = (id) => espoLeadId(system, id);
const env = { CRM_ESPO_IMPORT_ENABLED: 'true', CRM_ESPO_SYNC_ENABLED: 'true' };
const first = planEspoCsv(original, mapping).candidates[0];

async function harness(t) {
  const dir = await realpath(await mkdtemp(join(tmpdir(), 'bridge-test-')));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const state = join(dir, 'state');
  await mkdir(state, { mode: 0o700 });
  const file = join(dir, 'input.csv'),
    map = join(dir, 'mapping.json'),
    api = join(dir, 'api.json');
  await Promise.all(
    [
      [file, original],
      [map, JSON.stringify(mapping)],
      [api, JSON.stringify({ fields, mapping })],
    ].map(([path, content]) => writeFile(path, content, { mode: 0o600 })),
  );
  const records = new Map(['original', 'fresh'].map((id) => [id, makeRow(id)]));
  const docs = new Map([
    [first.id, { $id: first.id, ...leadPayload(first), stage: 'Counselled', owner: 'edited' }],
  ]);
  const locks = new Map(),
    calls = [],
    reads = [];
  const source = {
    list: async () =>
      new Map([...records].map(([id, { createdAt, modifiedAt }]) => [id, { id, createdAt, modifiedAt }])),
    read: async ({ id }) => {
      reads.push(id);
      return records.get(id);
    },
  };
  const lockFor = (key, owner) => ({
    async acquire() {
      if (locks.has(key)) throw Object.assign(Error('held'), { status: 409 });
      calls.push('acquire');
      locks.set(key, { key, owner });
    },
    async release() {
      assert.equal(locks.get(key)?.owner, owner);
      calls.push('release');
      locks.delete(key);
    },
  });
  const target = {
    scanLeadPage: async (cursor) =>
      [...docs.keys()]
        .sort()
        .filter((id) => id > cursor)
        .slice(0, 100)
        .map((id) => docs.get(id)),
    getLead: async (id) => docs.get(id) ?? null,
    getStaff: async (id) => ({ $id: id, role: 'counselor', active: true }),
    getLock: async (key) => locks.get(key) ?? null,
    lockFor,
    importLock: (system, owner) => lockFor('espo-import:' + system, owner),
    createLead: async (id, data) => {
      assert.equal(docs.has(id), false);
      calls.push('create');
      docs.set(id, { $id: id, ...data });
    },
    findContacts: async (field, key) => [...docs.values()].filter((item) => item[field] === key),
  };
  const args = ['--file', file, '--mapping', map, '--api-map', api, '--state', state];
  const run = (apply = false, settings = env) =>
    main(apply ? [...args, '--apply'] : args, settings, {
      sourceFactory: () => source,
      targetFactory: () => target,
    });
  const latest = async () => JSON.parse(await readFile(join(state, 'status.json'), 'utf8'));
  const batches = async () => (await readdir(state)).filter((name) => name.startsWith('batch-'));
  return {
    state,
    docs,
    records,
    locks,
    calls,
    source,
    target,
    run,
    latest,
    batches,
    file,
    map,
    api,
    reads,
    args,
  };
}

test('preview is aggregate only, repeat apply cannot overwrite edits or duplicate leads, outage and backdating are covered', async (t) => {
  const h = await harness(t);
  const before = await h.run();
  assert.equal(before.state, 'preview');
  assert.equal(before.counts.ready, 1);
  assert.equal(before.counts.matched, 1);
  assert.equal(before.counts.created, 0);
  assert.deepEqual(h.calls, []);
  assert.deepEqual(h.reads, ['fresh']);
  assert.deepEqual(await h.batches(), []);
  assert.doesNotMatch(JSON.stringify(before), /TEST_PRIVATE|synthetic fixture|original|fresh|team|staff/i);
  assert.equal(espoStatusView(before).label, 'Preview only');
  const next = await h.run(true);
  assert.equal(next.state, 'applied');
  assert.equal(next.counts.created, 1);
  assert.equal(h.locks.size, 0);
  const fresh = h.docs.get(targetId('fresh'));
  assert.equal(fresh.owner, 'staff');
  assert.match(fresh.details, /TEST_PRIVATE/);
  assert.equal(h.docs.get(first.id).stage, 'Counselled');
  fresh.stage = 'Qualified';
  fresh.owner = 'current';
  h.records.get('fresh').modifiedAt = '2026-01-01 00:00:00';
  const replay = await h.run(true);
  assert.equal(replay.state, 'current');
  assert.equal(replay.counts.sourceChanged, 1);
  assert.equal(replay.counts.matched, 2);
  assert.equal(fresh.owner, 'current');
  assert.equal(fresh.stage, 'Qualified');
  assert.equal(h.calls.filter((key) => key === 'create').length, 1);
  h.records.set('late', { ...makeRow('late'), createdAt: '2020-01-01 00:00:00' });
  const read = h.source.read;
  h.source.read = async () => {
    throw Error('TEST_PRIVATE');
  };
  await assert.rejects(h.run(true), (error) => !String(error).includes('TEST_PRIVATE'));
  assert.equal((await h.latest()).state, 'failed');
  assert.equal(h.docs.size, 2);
  h.source.read = read;
  assert.equal((await h.run(true)).counts.created, 1);
  h.docs.delete(targetId('fresh'));
  const rollback = await h.run(true);
  assert.equal(rollback.state, 'blocked');
  assert.ok(rollback.counts.identityConflicts);
  assert.equal(h.docs.has(targetId('fresh')), false);
});

test('discovers new leads during a historical interruption and never treats the gap as a new lead', async (t) => {
  const h = await harness(t);
  h.docs.delete(first.id);
  h.locks.set('espo-import:' + system, { key: 'existing' });
  const result = await h.run();
  assert.equal(result.state, 'blocked');
  assert.equal(result.counts.baselineMissing, 1);
  assert.equal(result.counts.newRows, 1);
  assert.equal(result.counts.locked, true);
  assert.deepEqual(h.reads, ['fresh']);
  assert.equal((await h.run(true)).state, 'blocked');
  assert.deepEqual(h.calls, []);
  assert.equal(h.locks.size, 1);
  assert.deepEqual(await h.batches(), []);
});

test('denied historical scope, corrupt provenance, duplicate claims and occupied identities block writes', async (t) => {
  const h = await harness(t);
  await h.run();
  h.records.delete('original');
  assert.equal((await h.run(true)).counts.missingSource, 1);
  h.records.set('original', makeRow('original'));
  h.docs.set('other', { ...h.docs.get(first.id), $id: 'other' });
  assert.ok((await h.run(true)).counts.identityConflicts);
  h.docs.delete('other');
  h.docs.set(targetId('fresh'), { $id: targetId('fresh'), details: '{}' });
  assert.equal((await h.run(true)).state, 'blocked');
  h.docs.delete(targetId('fresh'));
  h.docs.get(first.id).details = '{}';
  assert.equal((await h.run(true)).state, 'blocked');
  assert.deepEqual(h.calls, []);
});

test('unmapped staff, status, permission gaps, moving lists, revoked staff and shared contacts cannot start a batch', async (t) => {
  const h = await harness(t);
  await h.run();
  const current = h.records.get('fresh');
  current.assignedUserId = 'newOwner';
  current.status = 'Unknown';
  const invalid = await h.run(true);
  assert.equal(invalid.counts.unmappedOwner, 1);
  assert.equal(invalid.counts.unmappedStatus, 1);
  assert.equal(invalid.counts.rejected, 1);
  Object.assign(current, makeRow('fresh'));
  delete current.cFollowUp1;
  await assert.rejects(h.run(true));
  current.cFollowUp1 = null;
  const list = h.source.list;
  let passes = 0;
  h.source.list = async () => {
    if (++passes === 2) current.modifiedAt = '2026-01-02 00:00:00';
    return list();
  };
  await assert.rejects(h.run(true));
  h.source.list = list;
  const get = h.target.getStaff;
  h.target.getStaff = async () => ({ active: true, revocationPending: true, role: 'admin' });
  assert.equal((await h.run(true)).counts.contactOrOwnerConflicts, 1);
  h.target.getStaff = get;
  current.emailAddress = 'synthetic@example.invalid';
  h.docs.set('existing', { $id: 'existing', email: current.emailAddress });
  assert.equal((await h.run(true)).state, 'blocked');
  h.docs.delete('existing');
  h.records.set('duplicate', { ...makeRow('duplicate'), emailAddress: current.emailAddress.toUpperCase() });
  assert.equal((await h.run(true)).counts.rejected, 2);
  assert.deepEqual(h.calls, []);
});

test('uncertain creates preserve exact private inputs for the existing inspector, retain locks and prohibit retries', async (t) => {
  const h = await harness(t);
  await h.run();
  const create = h.target.createLead;
  h.target.createLead = async (...args) => {
    await create(...args);
    throw Error('connection lost');
  };
  const result = await h.run(true);
  assert.equal(result.state, 'uncertain');
  assert.equal(result.counts.uncertain, 1);
  assert.equal(h.locks.size, 3);
  const batches = await h.batches();
  assert.equal(batches.length, 1);
  const folder = join(h.state, batches[0]);
  const [csv, config, journal] = await Promise.all(
    ['delta.csv', 'mapping.json', 'journal.jsonl'].map(async (path) => {
      assert.equal((await stat(join(folder, path))).mode & 0o777, 0o600);
      return readFile(join(folder, path), 'utf8');
    }),
  );
  const evidence = await inspectJournal(journal, planEspoCsv(csv, JSON.parse(config)), h.target);
  assert.equal(evidence.pendingPhase, 'intent');
  assert.equal(evidence.pendingMatchesTarget, 1);
  assert.equal(evidence.importLock, 'this-run');
  assert.equal(evidence.staffLock, 'this-run');
  await assert.rejects(h.run(true));
  assert.equal(h.calls.filter((key) => key === 'create').length, 1);
  assert.equal((await h.latest()).state, 'uncertain');
});

test('unverified read-back after creation remains uncertain, even after a successful POST', async (t) => {
  const h = await harness(t);
  await h.run();
  const create = h.target.createLead;
  h.target.createLead = async (...args) => {
    await create(...args);
    h.docs.get(args[0]).details = '{}';
  };
  const result = await h.run(true);
  assert.equal(result.state, 'uncertain');
  assert.equal(h.locks.size, 3);
  assert.equal(result.counts.created, 0);
});

test('state and both independent opt-ins are mandatory and pause takes effect before the next record', async (t) => {
  const h = await harness(t);
  await assert.rejects(h.run(true));
  await h.run();
  await assert.rejects(h.run(true, { CRM_ESPO_IMPORT_ENABLED: 'true' }));
  await assert.rejects(h.run(true, { CRM_ESPO_SYNC_ENABLED: 'true' }));
  await assert.rejects(h.run(true, { ...env, APPWRITE_DATABASE_ID: 'changed' }));
  await assert.rejects(main([...h.args, '--apply', '--apply'], env));
  h.records.set('fresh2', makeRow('fresh2'));
  const create = h.target.createLead;
  h.target.createLead = async (...args) => {
    await create(...args);
    await writeFile(join(h.state, 'pause'), '');
  };
  const result = await h.run(true);
  assert.equal(result.state, 'paused');
  assert.equal(result.counts.created, 1);
  assert.equal(h.locks.size, 0);
  assert.equal((await h.run(true)).state, 'paused');
  await rm(join(h.state, 'pause'));
  assert.equal((await h.run(true)).counts.created, 1);
  assert.equal(h.docs.size, 3);
  await rm(join(h.state, 'pause'));
  await chmod(h.file, 0o644);
  await assert.rejects(h.run());
});

test('status view is off by default, revalidates owner scope and rejects private strings, symlinks, malformed or stale reports', async (t) => {
  const h = await harness(t);
  const path = join(h.state, 'status.json');
  const owner = { active: true, role: 'owner' };
  const result = await h.run();
  assert.equal(await readEspoStatus(owner, ''), undefined);
  for (const staff of [
    { ...owner, active: false },
    { ...owner, revocationPending: true },
    { ...owner, role: 'manager' },
    { ...owner, role: 'counselor' },
  ]) {
    assert.equal(await readEspoStatus(staff, path), undefined);
  }
  assert.equal((await readEspoStatus({ ...owner, role: 'admin' }, path)).label, 'Preview only');
  const tainted = {
    ...result,
    private: 'TEST_PRIVATE',
    counts: { ...result.counts, private: 'TEST_PRIVATE' },
  };
  const safe = espoStatusView(tainted, Date.parse(result.checkedAt) + 16 * 60 * 1000);
  assert.equal(safe.stale, true);
  assert.doesNotMatch(JSON.stringify(safe), /TEST_PRIVATE/);
  for (const change of [
    { state: 'TEST_PRIVATE' },
    { checkedAt: 'not a date' },
    { mode: 'apply' },
    { counts: { ...result.counts, created: -1 } },
  ]) {
    assert.throws(() => espoStatusView({ ...result, ...change }));
  }
  await writeFile(path, 'TEST_PRIVATE');
  assert.equal((await readEspoStatus(owner, path)).label, 'Status unavailable');
  await rm(path);
  await symlink(h.file, path);
  assert.equal((await readEspoStatus(owner, path)).label, 'Status unavailable');
});

test('reviewed mapping additions preserve completed identities and require a new preview', async (t) => {
  const h = await harness(t);
  await h.run();
  await h.run(true);
  h.records.set('arrival', { ...makeRow('arrival'), assignedUserId: 'another' });
  assert.equal((await h.run(true)).counts.unmappedOwner, 1);
  const next = { fields, mapping: { ...mapping, ownerMap: { team: 'staff', another: 'other' } } };
  await writeFile(h.api, JSON.stringify(next));
  await assert.rejects(h.run(true));
  const review = await h.run();
  assert.equal(review.state, 'preview');
  assert.equal(review.counts.matched, 2);
  assert.equal((await h.run(true)).counts.created, 1);
  assert.equal(h.docs.get(targetId('arrival')).owner, 'other');
  h.docs.delete(targetId('fresh'));
  assert.equal((await h.run()).state, 'blocked');
});

test('a numbered CSV follow-up level must be explicitly mapped even if absent for a particular lead', async (t) => {
  const h = await harness(t);
  const baseline = original.replace('email,phone', 'email,phone,Follow Up 4').replace(',,\n', ',,,\n');
  await writeFile(h.file, baseline);
  await assert.rejects(h.run());
  assert.deepEqual(h.reads, []);
  await writeFile(h.api, JSON.stringify({ fields: [...fields, 'cFollowUp4'], mapping }));
  h.records.get('fresh').cFollowUp4 = null;
  assert.equal((await h.run()).counts.identityConflicts, 1);
  assert.equal(h.reads.length, 1);
});

test('full historical scale plus an extra batch is paged and bounded without missing a timestamp tie', async (t) => {
  const h = await harness(t);
  const rows = Array.from({ length: 5433 }, (_, index) =>
    ['old' + index, 'Synthetic', 'Open', 'team', time, time, '', ''].join(','),
  );
  const csv = original.split('\n')[0] + '\n' + rows.join('\n') + '\n';
  await writeFile(h.file, csv);
  h.docs.clear();
  h.records.clear();
  for (const item of planEspoCsv(csv, mapping).candidates) {
    h.docs.set(item.id, { $id: item.id, ...leadPayload(item) });
    h.records.set(item.source.id, makeRow(item.source.id));
  }
  for (let i = 0; i < 202; i++) h.records.set('next' + i, makeRow('next' + i));
  const result = await h.run();
  assert.equal(result.counts.sourceRows, 5635);
  assert.equal(result.counts.matched, 5433);
  assert.equal(result.counts.checked, 200);
  assert.equal(result.counts.deferred, 2);
  assert.equal(h.reads.length, 200);
  assert.equal(h.calls.length, 0);
  const { deltaPlan } = await import('../scripts/espo-source.mjs');
  for (const item of deltaPlan(
    h.reads.map((id) => h.records.get(id)),
    { fields, mapping },
  ).plan.candidates) {
    h.docs.set(item.id, { $id: item.id, ...leadPayload(item) });
  }
  const next = await h.run(true);
  assert.equal(next.counts.newRows, 2);
  assert.equal(next.counts.created, 2);
  assert.equal((await h.run(true)).state, 'current');
  assert.equal(h.docs.size, 5635);
});
