import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdtemp, writeFile, readFile, rm, realpath, stat, chmod, symlink } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { applyCatchup, prepareCatchup, reviewCatchup, matchesSnapshot } from '../scripts/espo-refresh.mjs';
import { main } from '../scripts/espo-catchup.mjs';
import { compareEspo } from '../scripts/espo-delta.mjs';
import { leadPayload } from '../scripts/espo-lead-import.mjs';
import { inspectJournal } from '../scripts/espo-inspect-journal.mjs';
import { recoverConfirmed } from '../scripts/espo-recover-confirmed.mjs';
import { planEspoCsv } from '../scripts/espo-lead-plan.mjs';
import { espoReview, espoFields, withoutEspoHistory } from '../app/admin/enquiry-profile.ts';
import { catchupView, readEspoCatchup } from '../app/admin/espo-status.server.ts';

const mapping = {
  sourceSystem: 'synced',
  columns: {
    id: 1,
    name: 2,
    email: 3,
    phone: 4,
    status: 5,
    createdAt: 6,
    updatedAt: 7,
    owner: 9,
    country: 13,
  },
  statusMap: { Open: 'New', Ready: 'Interested', Ended: 'Lost' },
  ownerMap: { Tester: 'worker' },
};
const headers = [
  'id',
  'name',
  'emailAddress',
  'phoneNumber',
  'status',
  'createdAt',
  'modifiedAt',
  'assignedUserId',
  'assignedUserName',
  'cFollowUp1',
  'cFollowUp2',
  'cFollowup3',
  'country',
  'doNotCall',
  'other',
];
const row = (id = 'A', change = {}) =>
  Object.assign(
    [
      id,
      'Synthetic',
      'test@example.invalid',
      '+12025550118',
      'Open',
      '2026-01-01 06:00:00',
      '2026-01-01 07:00:00',
      'origin',
      'Tester',
      'Earlier note',
      '',
      'Original third',
      'Test',
      '0',
      'Extra',
    ],
    change,
  );
const csv = (...rows) =>
  [headers, ...rows]
    .map((cols) => cols.map((s) => '"' + s.replaceAll('"', '""') + '"').join(','))
    .join('\n') + '\n';
const baseline = csv(row()),
  latest = csv(
    row('A', {
      4: 'Ready',
      6: '2026-01-03 08:00:00',
      9: 'New response, "quoted"\nnext line',
      10: 'Second',
      11: '',
      14: 'Changed',
    }),
    row('B'),
  );
const first = planEspoCsv(baseline, mapping).candidates[0];
const doc = (item) => ({ $id: item.id, ...leadPayload(item) });
const record = () => ({
  ...doc(first),
  version: 6,
  priority: 'Urgent',
  nextFollowUp: '2026-01-18T00:00:00Z',
  details: JSON.stringify({ ...JSON.parse(doc(first).details), message: 'Local message' }),
});
const fingerprint = JSON.parse(doc(first).details).espo.fingerprint;
const owner = randomUUID();
const line = (event) =>
  JSON.stringify(
    event === 'run' ? { event, sourceSystem: 'synced', owner } : { event, id: first.id, fingerprint },
  ) + '\n';
const journal = ['run', 'begin', 'intent', 'confirmed', 'finished'].map(line).join('');
const stages = (params = {}) => prepareCatchup({ baseline, latest, mapping, journal, ...params });

function memory() {
  const leads = new Map([[first.id, record()]]),
    locks = new Map(),
    writes = [],
    events = [];
  const db = {
    getLock: async (key) => locks.get(key),
    lockFor: (key, by) => ({
      async acquire() {
        assert.ok(!locks.has(key));
        locks.set(key, { key, owner: by });
      },
      async release() {
        assert.equal(locks.get(key)?.owner, by);
        locks.delete(key);
      },
    }),
    importLock: (source, by) => db.lockFor('espo-import:' + source, by),
    async releaseOwnedLock(key, by) {
      if (!locks.has(key)) return 'absent';
      await db.lockFor(key, by).release();
      return 'released';
    },
    getLead: async (id) => leads.get(id),
    getStaff: async (id) => ({ $id: id, role: 'counselor', active: true }),
    scanLeadPage: async (cursor) =>
      [...leads.keys()]
        .sort()
        .filter((id) => id > cursor)
        .slice(0, 100)
        .map((id) => leads.get(id)),
    findContacts: async (key, value) => [...leads.values()].filter((lead) => lead[key] === value),
    createLead: async (id, payload) => {
      assert.ok(!leads.has(id));
      writes.push('create');
      leads.set(id, { $id: id, ...payload });
    },
    refreshLead: async (id, patch) => {
      assert.ok(leads.has(id));
      writes.push('patch');
      leads.set(id, { ...leads.get(id), ...patch });
    },
  };
  const log = {
    owner: randomUUID(),
    assertClear: async () => {},
    ...Object.fromEntries(
      ['begin', 'intent', 'confirm', 'finish'].map((event) => [
        event,
        async () => {
          events.push(event);
        },
      ]),
    ),
  };
  const apply = async (context, opts = {}) =>
    applyCatchup(context, db, {
      token: (await reviewCatchup(context, db)).token,
      exclusive: true,
      journal: log,
      ...opts,
    });
  return { db, leads, locks, writes, events, log, apply };
}

test('all fields and earlier responses survive refresh, a second export and a replay', async () => {
  const h = memory(),
    context = stages(),
    review = await reviewCatchup(context, h.db);
  assert.equal(review.report.create, 1);
  assert.equal(review.report.update, 1);
  assert.equal(review.report.edited, 1);
  assert.equal(review.report.filled, 1);
  assert.equal(review.report.cleared, 1);
  assert.equal(review.report.stageChanges, 1);
  assert.equal(review.report.blocked, false);
  assert.deepEqual(h.writes, []);
  const result = await h.apply(context);
  assert.deepEqual(h.writes, ['patch', 'create']);
  assert.equal(result.verified, 2);
  assert.equal(h.locks.size, 0);
  assert.equal(result.verifiedResponses, 4);
  assert.equal(result.verifiedEarlier, 2);
  const saved = h.leads.get(first.id),
    view = espoReview(saved.details);
  assert.equal(saved.priority, 'Urgent');
  assert.equal(saved.nextFollowUp, record().nextFollowUp);
  assert.equal(saved.version, 7);
  assert.equal(saved.stage, 'Interested');
  assert.deepEqual(
    view.followUps.map((v) => v.level),
    [1, 2],
  );
  assert.deepEqual(
    view.followUps.map((v) => v.text),
    ['New response, "quoted"\nnext line', 'Second'],
  );
  assert.deepEqual(view.previous.map((v) => v.text).sort(), ['Earlier note', 'Original third']);
  assert.equal(view.fields.at(-1).value, 'Changed');
  assert.deepEqual(espoFields(saved.details), espoFields(record().details));
  assert.deepEqual(JSON.parse(withoutEspoHistory(saved.details)), { message: 'Local message' });
  assert.equal((await h.apply(context)).verified, 2);
  assert.equal(h.writes.length, 2);
  const next = stages({
    checkpoints: [latest],
    latest: csv(
      row('B'),
      row('A', { 4: 'Ready', 6: '2026-01-03 08:00:00', 9: 'Third version', 10: 'Second', 11: '' }),
    ),
  });
  assert.equal(next.summary.equalTimeChanges, 1);
  assert.equal((await h.apply(next)).updated, 1);
  const after = espoReview(h.leads.get(first.id).details);
  assert.equal(after.previous.length, 3);
  assert.equal(after.previous[0].text, view.followUps[0].text);
  assert.equal(after.revision, 2);
  assert.equal(after.followUps[0].text, 'Third version');
  assert.equal((await reviewCatchup(context, h.db)).report.identityConflict, 1);
});

test('refuses missing records, changed schema, invalid dates, owner substitution, duplicate IDs and oversized history', () => {
  for (const input of [
    csv(row('B')),
    csv(row(), row()),
    csv(row('A', { 7: 'new-staff' })),
    csv(row('A', { 8: 'Unknown' })),
    csv(row('A', { 6: '2025-10-01 00:00:00' })),
    csv(row('A', { 5: '2025-01-01 06:00:00' })),
    csv(row('A', { 6: '2026-02-31 06:00:00' })),
    latest.replace('cFollowup3', 'different'),
    latest.replace('cFollowUp1', 'different'),
    csv(row('A', { 9: 'x'.repeat(65512) })),
  ])
    assert.throws(() => stages({ latest: input }));
  assert.throws(() => stages({ journal: journal.trim() }));
  assert.throws(() => stages({ journal: journal.replace(fingerprint, 'a'.repeat(64)) }));
  assert.throws(() => stages({ checkpoints: [latest], latest: baseline }));
});

test('unrelated CRM edits remain intact, conflicting statuses, changed assignments and opt-outs stop the batch', async () => {
  const h = memory(),
    context = stages({ latest: csv(row('A', { 10: 'Entered' })) });
  const local = h.leads.get(first.id);
  local.stage = 'Qualified';
  local.name = 'Local';
  local.phone = 'local';
  const localCheck = await reviewCatchup(context, h.db);
  assert.equal(localCheck.report.preservedCRMEdits, 1);
  assert.equal(localCheck.report.localStageDifferences, 1);
  const accepted = await h.apply(context);
  assert.equal(accepted.updated, 1);
  assert.equal(accepted.verified, 1);
  assert.equal(accepted.preservedCRMEdits, 1);
  const now = h.leads.get(first.id);
  assert.equal(now.stage, 'Qualified');
  assert.equal(now.name, 'Local');
  assert.equal(now.phone, 'local');
  for (const fields of [
    { stage: 'Qualified' },
    { owner: 'different' },
    { duplicateOf: 'other' },
    { version: null },
    { details: '{}' },
  ]) {
    const copy = memory();
    Object.assign(copy.leads.get(first.id), fields);
    const report = await reviewCatchup(stages(), copy.db);
    assert.equal(report.report.blocked, true);
    await assert.rejects(copy.apply(stages()));
    assert.equal(copy.writes.length, 0);
    assert.equal(copy.locks.size, 0);
  }
  for (const update of [{ 13: '1' }, { 4: 'Ended' }, { 2: '' }]) {
    const copy = memory();
    assert.equal(
      (await reviewCatchup(stages({ latest: csv(row('A', update)) }), copy.db)).report.blocked,
      true,
    );
  }
});

test('protects original confirmations and detects foreign contacts, wrong roles and source claims outside the file', async () => {
  const h = memory(),
    p = stages();
  h.leads.clear();
  assert.equal((await reviewCatchup(p, h.db)).report.missingConfirmed, 1);
  h.leads.set(first.id, record());
  h.leads.set('external', { $id: 'external', email: 'test@example.invalid', details: '{}' });
  assert.equal((await reviewCatchup(p, h.db)).report.contactConflict, 1);
  h.leads.set('external', { ...record(), $id: 'external' });
  assert.equal((await reviewCatchup(p, h.db)).report.outsideExport, 1);
  h.leads.delete('external');
  for (const change of [
    { active: false },
    { revocationPending: true },
    { role: 'admin' },
    { $id: 'other' },
  ]) {
    h.db.getStaff = async (id) => ({ $id: id, active: true, role: 'counselor', ...change });
    assert.equal((await reviewCatchup(p, h.db)).report.invalidOwner, 1);
  }
  assert.deepEqual(h.writes, []);
});

test('readback mismatch or lost acknowledgement keeps journal intent, writer and both per-lead locks', async () => {
  for (const lost of [true, false]) {
    const h = memory(),
      p = stages(),
      send = h.db.refreshLead;
    h.db.refreshLead = async (id, patch) => {
      await send(id, patch);
      if (lost) throw Error();
      h.leads.get(id).version--;
    };
    const result = await h.apply(p);
    assert.equal(result.uncertain, 1);
    assert.equal(h.locks.size, 3);
    assert.deepEqual(h.writes, ['patch']);
    assert.deepEqual(h.events, ['begin', 'intent']);
    assert.equal((await reviewCatchup(p, h.db)).report.locked, true);
  }
});

test('review binding, fresh reads under lock and cooperative pause prevent unintended writes', async () => {
  const h = memory(),
    p = stages(),
    token = (await reviewCatchup(p, h.db)).token;
  await assert.rejects(h.apply(p, { exclusive: false }));
  await assert.rejects(h.apply(p, { token, targetIdentity: 'other' }));
  h.leads.get(first.id).version++;
  await assert.rejects(h.apply(p, { token }));
  assert.equal(h.locks.size, 0);
  const paused = await h.apply(p, { shouldPause: async () => true });
  assert.equal(paused.paused, true);
  assert.equal(h.locks.size, 0);
  const read = h.db.getLead;
  h.db.getLead = async (id) => ({ ...(await read(id)), stage: 'Local change' });
  assert.equal((await h.apply(p)).conflict, true);
  assert.equal(h.writes.length, 0);
  assert.equal(h.locks.size, 0);
  assert.deepEqual(h.events, ['begin', 'finish']);
});

test('malformed and foreign revisions never display stale or injected responses as current', async () => {
  const h = memory(),
    p = stages();
  await h.apply(p);
  const doc = h.leads.get(first.id),
    details = JSON.parse(doc.details);
  for (const change of [
    { from: 'x' },
    { changes: [[0, 'OTHER']] },
    {
      changes: [
        [9, 'New'],
        [9, 'Again'],
      ],
    },
    { changes: [[80, 'Outside']] },
  ]) {
    const damaged = { ...details, espoUpdates: [{ ...details.espoUpdates[0], ...change }] };
    const raw = JSON.stringify(damaged);
    const review = espoReview(raw);
    assert.ok(review.unavailable);
    assert.deepEqual(review.followUps, []);
    assert.deepEqual(review.previous, []);
    assert.equal(matchesSnapshot({ ...doc, details: raw }, p.tracks.get(first.id)), false);
  }
});

async function files(t, interrupted = false) {
  const dir = await realpath(await mkdtemp(join(tmpdir(), 'espo-review-')));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const log = interrupted ? journal.slice(0, -line('finished').length) : journal;
  const args = [];
  for (const [flag, value] of Object.entries({
    baseline,
    latest,
    journal: log,
    mapping: JSON.stringify(mapping),
  })) {
    const file = join(dir, flag);
    await writeFile(file, value, { mode: 0o600 });
    args.push('--' + flag, file);
  }
  const env = {
    APPWRITE_ENDPOINT: 'http://localhost:1234',
    APPWRITE_PROJECT_ID: 'test',
    APPWRITE_DATABASE_ID: 'test',
    CRM_ESPO_IMPORT_ENABLED: 'true',
  };
  return { args, dir, env, log };
}

test('CLI forbids loose private files, duplicate flags, automatic writes and unaudited recovery', async (t) => {
  const { args, dir, env, log } = await files(t, true);
  const h = memory(),
    run = (flags = [], environment = env) => main([...args, ...flags], environment, () => h.db);
  assert.equal((await main([...args, '--offline'], {}, () => assert.fail())).requiresRecovery, true);
  const preview = await run();
  assert.ok(preview.blocked);
  assert.equal(preview.review, undefined);
  for (const flags of [
    ['--apply'],
    ['--exclusive-maintenance'],
    ['--latest', args[1]],
    ['--unknown'],
    ['--inspect', args[1], '--offline'],
  ])
    await assert.rejects(run(flags));
  const file = join(dir, 'audit'),
    audit = [];
  await writeFile(file, '{}\n', { mode: 0o600 });
  await assert.rejects(run(['--recovery-audit', file]));
  h.locks.set('espo-import:synced', { key: 'espo-import:synced', owner });
  await recoverConfirmed({
    plan: stages().history,
    journal: log,
    target: h.db,
    confirmed: true,
    audit: async (ev) => audit.push(ev),
  });
  await writeFile(file, audit.map((ev) => JSON.stringify(ev) + '\n').join(''));
  const verified = await run(['--recovery-audit', file]);
  assert.ok(verified.review);
  assert.equal(verified.blocked, false);
  assert.doesNotMatch(
    JSON.stringify(verified),
    /test@example|Synthetic|worker|Earlier note|espo-import|New response/,
  );
  const out = join(dir, 'receipt');
  const flags = [
    '--recovery-audit',
    file,
    '--apply',
    '--exclusive-maintenance',
    '--write-journal',
    out,
    '--review',
    verified.review,
  ];
  await assert.rejects(run(flags, {}));
  assert.equal((await run(flags)).verified, 2);
  assert.equal((await stat(out)).mode & 0o777, 0o600);
  const receipt = await readFile(out, 'utf8');
  assert.doesNotMatch(receipt, /Synthetic|worker|test@example|Earlier note|Requested/);
  assert.equal(
    (
      await inspectJournal(
        receipt,
        stages().plan,
        h.db,
        (saved, item) => matchesSnapshot(saved, stages().tracks.get(item.id)),
        { tracks: stages().tracks },
      )
    ).confirmed,
    2,
  );
  const check = await run(['--recovery-audit', file, '--receipt', out]);
  assert.equal(check.matched, 2);
  assert.equal(check.staged, 0);
  h.leads.delete(stages().plan.candidates[1].id);
  assert.equal((await run(['--recovery-audit', file, '--receipt', out])).missingConfirmed, 1);
  await chmod(args[1], 0o644);
  await assert.rejects(run(['--offline']));
  await chmod(args[1], 0o600);
  const link = join(dir, 'linked');
  await symlink(args[1], link);
  await assert.rejects(main(['--baseline', link, ...args.slice(2), '--offline']));
});

test('ongoing API comparison uses revised timestamps while preserving original fingerprints', async () => {
  const h = memory(),
    context = stages();
  await h.apply(context);
  const identities = () =>
    new Map(
      context.plan.candidates.map(({ source: s }) => [
        s.id,
        { id: s.id, createdAt: s.createdAt, modifiedAt: s.updatedAt },
      ]),
    );
  const compare = () =>
    compareEspo({
      baseline: context.history,
      config: { mapping, fields: headers },
      source: { list: async () => identities() },
      target: h.db,
    });
  const { report } = await compare();
  assert.equal(report.sourceChanged, 0);
  assert.equal(report.matched, 2);
  assert.equal(report.identityConflicts, 0);
  const lead = h.leads.get(first.id),
    details = JSON.parse(lead.details);
  details.espoUpdates[0].changes[0][1] = 'Altered';
  lead.details = JSON.stringify(details);
  assert.equal((await compare()).report.identityConflicts, 1);
});

test('a fresh final scan reports drift in mapped CRM data separately from identity', async () => {
  const h = memory(),
    context = stages();
  const result = await h.apply(context, {
    onProgress: ({ phase, processed }) => {
      if (phase === 'write' && processed === 2) h.leads.get(first.id).stage = 'Contacted';
    },
  });
  assert.ok(result.conflict);
  assert.equal(result.verified, 0);
  const { report } = await reviewCatchup(context, h.db);
  assert.equal(report.matched, 2);
  assert.equal(report.localStageDifferences, 1);
  assert.equal(report.preservedCRMEdits, 1);
  assert.equal(report.identityConflict, 0);
  assert.equal(report.sharedEmailRows, 1);
  assert.equal(report.sharedPhoneRows, 1);
  assert.equal(report.matchedResponses, 4);
  assert.equal(report.matchedEarlier, 2);
});

test('a bounded batch closes each confirmed receipt and resumes with a new comparison only', async (t) => {
  const { args, dir, env } = await files(t);
  const h = memory(),
    run = (flags) => main([...args, ...flags], env, () => h.db);
  const { review } = await run([]);
  const part = join(dir, 'first.journal'),
    last = join(dir, 'last.journal');
  const flags = (file, token) => [
    '--apply',
    '--exclusive-maintenance',
    '--write-journal',
    file,
    '--review',
    token,
    '--stop-before',
    '2099-12-31T18:20:00Z',
    '--max-writes',
    '1',
  ];
  const one = await run(flags(part, review));
  assert.ok(one.paused && one.journalStarted);
  assert.equal(one.pauseReason, 'limit');
  assert.equal(one.remaining, 1);
  assert.equal(one.updated, 1);
  assert.equal(one.verified, 0);
  assert.equal(h.locks.size, 0);
  assert.deepEqual(h.writes, ['patch']);
  await assert.rejects(stat(part + '.lock'), { code: 'ENOENT' });
  const withReceipt = ['--receipt', part];
  await assert.rejects(run([...withReceipt, ...flags(last, review)]));
  await assert.rejects(stat(last), { code: 'ENOENT' });
  const next = await run(withReceipt);
  assert.equal(next.staged, 1);
  assert.equal(next.update, 0);
  assert.notEqual(next.review, review);
  const done = await run([...withReceipt, ...flags(last, next.review)]);
  assert.equal(done.paused, false);
  assert.equal(done.created, 1);
  assert.equal(done.verified, 2);
  assert.equal(done.verifiedEarlier, 2);
  assert.equal(done.verifiedResponses, 4);
  assert.deepEqual(h.writes, ['patch', 'create']);
  const final = await run([...withReceipt, '--receipt', last]);
  assert.equal(final.staged, 0);
  assert.equal(final.blocked, false);
  assert.equal(final.review, undefined);
  assert.equal(h.locks.size, 0);
});

test('a completed batch only resumes against its original database and ordered snapshots and receipts', async (t) => {
  const { args, dir, env } = await files(t);
  const h = memory();
  const firstReceipt = join(dir, 'one'),
    lastReceipt = join(dir, 'two');
  const call = (files, extra) => main([...files, ...extra], env, () => h.db);
  async function batch(files, output) {
    const preview = await call(files, []);
    return call(files, [
      '--apply',
      '--exclusive-maintenance',
      '--review',
      preview.review,
      '--write-journal',
      output,
      '--max-writes',
      '1',
    ]);
  }
  const firstFlags = ['--receipt', firstReceipt],
    secondFlags = ['--receipt', lastReceipt];
  await batch(args, firstReceipt);
  await batch([...args, ...firstFlags], lastReceipt);
  const verified = [...args, ...firstFlags, ...secondFlags];
  assert.equal((await call(verified, [])).matched, 2);
  const unreachable = () => assert.fail('A mismatched receipt reached the database');
  for (const next of [
    [...args, ...secondFlags],
    [...args, ...secondFlags, ...firstFlags],
  ]) {
    await assert.rejects(main(next, env, unreachable), /Incomplete catch-up evidence/);
  }
  for (const override of [
    { APPWRITE_DATABASE_ID: 'different' },
    { APPWRITE_PROJECT_ID: 'another' },
    { APPWRITE_ENDPOINT: 'http://localhost:1235' },
  ]) {
    await assert.rejects(
      main(verified, { ...env, ...override }, unreachable),
      /Incomplete catch-up evidence/,
    );
  }
  const next = join(dir, 'next');
  await writeFile(next, latest.replace('New response', 'Revised answer'), { mode: 0o600 });
  const advance = [...verified];
  advance[3] = next;
  await assert.rejects(main(advance, env, unreachable));
  const sameHistory = [...advance, '--checkpoint', args[3]];
  assert.equal((await call(sameHistory, [])).update, 1);
  const nextReceipt = join(dir, 'three');
  assert.equal((await batch(sameHistory, nextReceipt)).verified, 2);
  assert.equal((await call(sameHistory, ['--receipt', nextReceipt])).staged, 0);
  assert.equal(h.locks.size, 0);
  assert.deepEqual(h.writes, ['patch', 'create', 'patch']);
});

test('a source response that reverts at the same timestamp keeps both changes and the correct rollback boundary', async (t) => {
  const { args, dir, env } = await files(t);
  const h = memory();
  const checkpoint = join(dir, 'checkpoint'),
    current = join(dir, 'current'),
    receipt = join(dir, 'resolved');
  // Identical CSV content at two distinct positions in the export sequence.
  await writeFile(checkpoint, latest.replace('New response', 'Changed again'), { mode: 0o600 });
  await writeFile(current, latest, { mode: 0o600 });
  const history = [...args, '--checkpoint', args[3], '--checkpoint', checkpoint];
  history[3] = current;
  const run = (more) => main([...history, ...more], env, () => h.db);
  const preview = await run([]);
  const saved = await run([
    '--apply',
    '--review',
    preview.review,
    '--exclusive-maintenance',
    '--write-journal',
    receipt,
  ]);
  assert.equal(saved.verified, 2);
  const finalRow = h.leads.get(first.id);
  const projected = espoReview(finalRow.details);
  assert.equal(projected.revision, 3);
  assert.match(projected.previous[0].text, /Changed again/);
  const trail = ['--receipt', receipt];
  assert.equal((await run(trail)).staged, 0);
  const old = JSON.parse(finalRow.details);
  old.espoUpdates = old.espoUpdates.slice(0, 1);
  h.leads.set(first.id, { ...finalRow, details: JSON.stringify(old) });
  const rolled = await run(trail);
  assert.equal(rolled.missingConfirmed, 1);
  assert.equal(rolled.review, undefined);
  assert.equal(rolled.blocked, true);
  assert.deepEqual(h.writes, ['patch', 'create']);
});

test('an elapsed cutoff during the initial comparison leaves no new journal or locks', async (t) => {
  const { args, dir, env } = await files(t);
  const h = memory(),
    file = join(dir, 'expired.journal');
  const { review } = await main(args, env, () => h.db);
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-31T17:59:55Z') });
  const scan = h.db.scanLeadPage;
  h.db.scanLeadPage = async (cursor) => {
    t.mock.timers.tick(5000);
    return scan(cursor);
  };
  const result = await main(
    [
      ...args,
      '--apply',
      '--review',
      review,
      '--exclusive-maintenance',
      '--write-journal',
      file,
      '--stop-before',
      '2026-12-31T18:00:00Z',
    ],
    env,
    () => h.db,
  );
  assert.ok(result.paused && !result.journalStarted);
  assert.equal(result.pauseReason, 'cutoff');
  assert.equal(result.remaining, 2);
  assert.equal(h.locks.size, 0);
  assert.deepEqual(h.writes, []);
  for (const path of [file, file + '.lock']) await assert.rejects(stat(path), { code: 'ENOENT' });
});

test('a cutoff while opening the journal reports outstanding work and leaves a reusable receipt', async (t) => {
  const { args, dir, env } = await files(t);
  const h = memory(),
    file = join(dir, 'paused.journal');
  const run = (flags) => main([...args, ...flags], env, () => h.db);
  const before = await run([]);
  const stop = '2099-12-31T18:20:00Z';
  t.mock.method(Date, 'now', () => Date.parse(stop) - (existsSync(file) ? 0 : 1000));
  const paused = await run([
    '--apply',
    '--review',
    before.review,
    '--exclusive-maintenance',
    '--write-journal',
    file,
    '--stop-before',
    stop,
  ]);
  assert.equal(paused.pauseReason, 'cutoff');
  assert.ok(paused.paused && paused.journalStarted);
  assert.equal(paused.remaining, before.staged);
  assert.equal(paused.matched, before.matched);
  assert.equal(h.locks.size, 0);
  assert.deepEqual(h.writes, []);
  await assert.rejects(stat(file + '.lock'), { code: 'ENOENT' });
  const next = await run(['--receipt', file]);
  assert.equal(next.staged, before.staged);
  assert.notEqual(next.review, before.review);
});

test('cutoff before locks or during per-lead validation never starts a write', async () => {
  const p = stages();
  for (const where of ['start', 'review', 'preflight', 'operator']) {
    const h = memory();
    let clock = where === 'start' ? 50 : 1,
      operator = false,
      acquired = 0;
    const reading = h.db.getStaff,
      guard = h.db.importLock;
    h.db.importLock = (...args) => {
      acquired++;
      return guard(...args);
    };
    h.db.getStaff = async (id) => {
      if (where === 'review' && h.locks.size === 1) clock = 50;
      if (where === 'preflight' && h.locks.size === 3) clock = 51;
      if (where === 'operator' && h.locks.size === 3) operator = true;
      return reading(id);
    };
    const result = await h.apply(p, { now: () => clock, stopBefore: 50, shouldPause: () => operator });
    assert.equal(result.pauseReason, operator ? 'operator' : 'cutoff');
    assert.equal(result.paused, true);
    assert.equal(result.remaining, where === 'start' ? undefined : 2);
    assert.equal(acquired, where === 'start' ? 0 : 1);
    assert.equal(h.locks.size, 0);
    assert.deepEqual(h.writes, []);
    assert.deepEqual(h.events, where === 'preflight' || where === 'operator' ? ['begin', 'finish'] : []);
    assert.equal((await h.apply(p)).verified, 2);
  }
});

test('a cutoff during an in-flight write finishes a confirmed row or preserves uncertainty', async () => {
  for (const lost of [false, true]) {
    const h = memory(),
      p = stages(),
      send = h.db.refreshLead;
    let clock = 1;
    h.db.refreshLead = async (...args) => {
      clock = 50;
      await send(...args);
      if (lost) throw Error('No reply');
    };
    const result = await h.apply(p, { now: () => clock, stopBefore: 50 });
    assert.deepEqual(h.writes, ['patch']);
    assert.equal(result.uncertain, lost ? 1 : 0);
    assert.equal(result.paused, !lost);
    assert.equal(result.updated, lost ? 0 : 1);
    assert.equal(result.pauseReason, lost ? undefined : 'cutoff');
    assert.equal(h.locks.size, lost ? 3 : 0);
    assert.deepEqual(h.events, lost ? ['begin', 'intent'] : ['begin', 'intent', 'confirm', 'finish']);
  }
});

test('operator limits reject malformed dates, non-integral sizes, repeats and non-apply uses', async (t) => {
  const { args, env, dir } = await files(t);
  const out = join(dir, 'out');
  const h = memory(),
    run = (flags) => main([...args, ...flags], env, () => h.db);
  const apply = [
    '--apply',
    '--review',
    (await run([])).review,
    '--write-journal',
    out,
    '--exclusive-maintenance',
  ];
  const valid = '2099-12-31T18:20:00Z';
  for (const flags of [
    ['--stop-before', valid],
    ['--max-writes', '5'],
    ['--offline', '--max-writes', '1'],
    [...apply, '--max-writes', '1', '--max-writes', '2'],
    [...apply, '--stop-before', valid, '--stop-before', valid],
    ...['0', '-1', '10001', '3.5', '1e1', '01', ''].map((s) => [...apply, '--max-writes', s]),
    ...[
      '2099-02-29T00:00:00Z',
      '2000-01-01T00:00:00Z',
      '2099-11-15',
      '2099-12-31T18:20:00+00:00',
      'invalid',
    ].map((s) => [...apply, '--stop-before', s]),
  ])
    await assert.rejects(run(flags));
  for (const opt of [
    { maxWrites: false },
    { maxWrites: 1.25 },
    { maxWrites: 0 },
    { maxWrites: 10001 },
    { stopBefore: NaN },
    { stopBefore: 0 },
  ])
    await assert.rejects(h.apply(stages(), opt));
  await assert.rejects(stat(out), { code: 'ENOENT' });
  assert.deepEqual(h.writes, []);
  assert.equal(h.locks.size, 0);
});

test('private comparison snapshot omits source values, personal details, review token and lock identities', async (t) => {
  for (const pending of [false, true]) {
    const { args, dir, env } = await files(t, pending);
    const h = memory(),
      report = join(dir, 'catchup.json'),
      run = (flags) => main([...args, ...flags], env, () => h.db);
    const flags = ['--report-file', report];
    const view = await run(flags);
    assert.equal(Boolean(view.review), !pending);
    assert.equal((await stat(report)).mode & 0o777, 0o600);
    const raw = await readFile(report, 'utf8'),
      data = JSON.parse(raw);
    assert.equal(data.kind, 'espo-catchup');
    assert.equal(data.requiresRecovery, pending);
    assert.equal(data.blocked, pending);
    assert.equal(data.counts.rows, 2);
    assert.equal(data.counts.update, 1);
    assert.equal(data.counts.create, 1);
    assert.equal(data.counts.responses, 4);
    assert.equal(data.counts.earlierResponses, 2);
    const admin = { role: 'admin', active: true };
    const shown = await readEspoCatchup(admin, report);
    assert.equal(shown.label, pending ? 'Recovery pending' : 'Changes pending');
    assert.deepEqual(shown.counts, data.counts);
    assert.equal((await readEspoCatchup({ ...admin, role: 'owner' }, report)).counts.rows, 2);
    for (const people of [
      { role: 'manager' },
      { role: 'counselor' },
      { role: 'editor' },
      { role: 'publisher' },
      { revocationPending: true },
      { active: false },
    ])
      assert.equal(await readEspoCatchup({ ...admin, ...people }, report), undefined);
    assert.ok(catchupView(data, Date.parse(data.checkedAt) + 16 * 60 * 1000).stale);
    for (const corrupted of [
      { kind: 'arrival' },
      { version: 2 },
      { review: 'untrusted' },
      { checkedAt: 'later' },
      { checkedAt: '2099-12-31T10:15:00.000Z' },
      { requiresRecovery: true, blocked: false },
      { locked: true, blocked: false },
      { locked: 'false' },
      ...[
        { create: 3 },
        { owners: 0 },
        { rows: 0 },
        { statuses: 8 },
        { update: '1' },
        { create: 1.01 },
        { contactRestrictions: -1 },
        { email: 'untrusted' },
        { responses: 0 },
        { matchedResponses: 8 },
        { matchedEarlier: 10 },
        { preservedCRMEdits: 3 },
      ].map((value) => ({ counts: { ...data.counts, ...value } })),
    ])
      assert.throws(() => catchupView({ ...data, ...corrupted }));
    assert.ok(Object.values(data.counts).every(Number.isSafeInteger));
    assert.doesNotMatch(
      raw,
      /review|inspection|[a-f0-9]{32}|test@example|Synthetic|worker|Earlier note|espo-import|New response/,
    );
    await assert.rejects(run(flags));
    await assert.rejects(run(['--offline', ...flags]));
    await assert.rejects(run(['--report-file', join(dir, 'status.json')]));
    await assert.rejects(
      run([
        '--apply',
        '--review',
        'a'.repeat(64),
        '--write-journal',
        join(dir, 'journal2'),
        '--exclusive-maintenance',
        ...flags,
      ]),
    );
    assert.equal(await readFile(report, 'utf8'), raw);
    assert.deepEqual(h.writes, []);
    await chmod(report, 0o644);
    assert.equal((await readEspoCatchup(admin, report)).label, 'Report unavailable');
    await rm(report);
    await symlink(args[1], report);
    assert.equal((await readEspoCatchup(admin, report)).counts, undefined);
    assert.equal(await readEspoCatchup(admin, ''), undefined);
  }
});

test('only a complete, consistent final comparison can show that the snapshot matched', async (t) => {
  const { args, dir, env } = await files(t);
  const h = memory(),
    report = join(dir, 'catchup.json');
  assert.equal((await h.apply(stages())).verified, 2);
  await main([...args, '--report-file', report], env, () => h.db);
  const output = JSON.parse(await readFile(report, 'utf8'));
  const safe = catchupView(output);
  assert.equal(safe.label, 'Snapshot matched');
  assert.equal(safe.attention, false);
  assert.ok(catchupView(output, Date.parse(output.checkedAt) + 16 * 60 * 1000).attention);
  assert.throws(() => catchupView({ ...output, counts: { ...output.counts, matchedResponses: 0 } }));
  assert.equal(catchupView({ ...output, locked: true, blocked: true }).label, 'Write lock present');
  assert.equal(catchupView({ ...output, blocked: true }).label, 'Review required');
});

test('a failed locked preflight releases just the outer lock and never starts an intent', async () => {
  const p = stages(),
    h = memory(),
    { token } = await reviewCatchup(p, h.db);
  h.db.scanLeadPage = async () => {
    throw Error('Offline');
  };
  await assert.rejects(applyCatchup(p, h.db, { journal: h.log, exclusive: true, token }));
  assert.equal(h.locks.size, 0);
  assert.deepEqual(h.events, []);
  assert.deepEqual(h.writes, []);
});

test('a disconnected write with no server change is classified separately from a foreign identity', async (t) => {
  const { args, dir, env } = await files(t),
    h = memory();
  const run = (flags = []) => main([...args, ...flags], env, () => h.db);
  const preview = await run(),
    out = join(dir, 'pending');
  h.db.refreshLead = async () => {
    throw Error('Reply lost');
  };
  const result = await run([
    '--apply',
    '--exclusive-maintenance',
    '--write-journal',
    out,
    '--review',
    preview.review,
  ]);
  assert.equal(result.uncertain, 1);
  assert.equal(h.locks.size, 3);
  const before = await run(['--inspect', out]);
  assert.ok(before.earlierSnapshot);
  assert.equal(before.pendingMatchesTarget, 0);
  assert.equal(before.pendingConflict, 1);
  assert.equal(before.pendingPhase, 'intent');
  h.leads.get(first.id).details = '{}';
  const after = await run(['--inspect', out]);
  assert.equal(after.earlierSnapshot, false);
  assert.equal(after.pendingConflict, 1);
  assert.equal(h.locks.size, 3);
});

async function interrupt(t, action, saved) {
  const { args, dir, env } = await files(t);
  const h = memory(),
    out = join(dir, 'interrupted'),
    audit = join(dir, 'decision');
  const run = (flags = [], values = env) => main([...args, ...flags], values, () => h.db);
  const inspect = () => run(['--inspect', out]);
  const recovery = (review) => [
    '--inspect',
    out,
    '--resolve-audit',
    audit,
    '--review',
    review,
    '--exclusive-maintenance',
    '--confirm-stopped-and-requests-drained',
  ];
  const release = (review, opts = {}) =>
    run(recovery(review), { ...env, CRM_ESPO_RECOVERY_ENABLED: 'true', ...opts });
  const follow = ['--receipt', out, '--resolution', audit];
  const send = h.db[action];
  h.db[action] = async (...args) => {
    if (saved) await send(...args);
    throw Error('Transport interrupted');
  };
  const { review } = await run();
  const result = await run([
    '--apply',
    '--review',
    review,
    '--write-journal',
    out,
    '--exclusive-maintenance',
  ]);
  assert.equal(result.uncertain, 1);
  h.db[action] = send;
  return { ...h, dir, env, args, run, out, audit, inspect, recovery, release, follow };
}
for (const action of ['refreshLead', 'createLead'])
  for (const saved of [false, true]) {
    test(
      'supervised catch-up recovery ' +
        action +
        ' with an ' +
        (saved ? 'applied' : 'unapplied') +
        ' write verifies the exact state and never sends a second write',
      async (t) => {
        const h = await interrupt(t, action, saved);
        const initial = await readFile(h.out, 'utf8');
        const info = await h.inspect();
        assert.equal(info.eligible, true);
        assert.equal(info.outcome, saved ? 'applied' : 'unchanged');
        assert.match(info.review, /^[a-f0-9]{64}$/);
        const before = h.writes.length;
        assert.equal(h.locks.size, 3);
        await assert.rejects(h.run(h.recovery(info.review)));
        await assert.rejects(
          h.run(h.recovery(info.review).slice(0, -1), { ...h.env, CRM_ESPO_RECOVERY_ENABLED: 'true' }),
        );
        await assert.rejects(h.release('a'.repeat(64)));
        await assert.rejects(h.run(['--receipt', h.out]));
        assert.equal(h.locks.size, 3);
        const released = await h.release(info.review);
        assert.equal(released.leadWrites, 0);
        assert.equal(h.writes.length, before);
        assert.equal(h.locks.size, 0);
        assert.equal(await readFile(h.out, 'utf8'), initial);
        assert.ok((await stat(h.out + '.lock')).isFile());
        assert.equal((await stat(h.audit)).mode & 0o777, 0o600);
        const evidence = await readFile(h.audit, 'utf8');
        assert.doesNotMatch(
          evidence + initial,
          /example\.invalid|Earlier note|Synthetic|Local message|New response|2025550118/,
        );
        await assert.rejects(h.release(info.review));
        const proposal = await h.run(h.follow);
        assert.equal(proposal.blocked, false);
        assert.equal(proposal.staged, 2 - before);
        const next = join(h.dir, 'next'),
          receipts = [...h.follow];
        if (proposal.staged) {
          const result = await h.run([
            ...h.follow,
            '--apply',
            '--review',
            proposal.review,
            '--write-journal',
            next,
            '--exclusive-maintenance',
          ]);
          assert.equal(result.verified, 2);
          receipts.push('--receipt', next);
        }
        assert.deepEqual(h.writes, ['patch', 'create']);
        assert.equal((await h.run(receipts)).staged, 0);
        assert.equal(h.leads.get(first.id).nextFollowUp, record().nextFollowUp);
        assert.equal(h.leads.get(first.id).priority, 'Urgent');
        assert.equal(espoReview(h.leads.get(first.id).details).previous.length, 2);
        h.leads.set(first.id, record());
        const rollback = await h.run(receipts);
        assert.equal(rollback.missingConfirmed, 1);
        assert.equal(rollback.blocked, true);
        assert.ok(!rollback.review);
        const broken = join(h.dir, 'truncated');
        await writeFile(broken, evidence.split('\n').slice(0, -2).join('\n') + '\n', { mode: 0o600 });
        await assert.rejects(h.run(['--receipt', h.out, '--resolution', broken]));
        await assert.rejects(h.run(['--resolution', h.audit]));
      },
    );
  }

test('blocked recovery leaves locks and lead data alone on different inputs, changed outcomes, another writer or a changed database', async (t) => {
  const h = await interrupt(t, 'refreshLead', true),
    a = await h.inspect();
  const changed = h.leads.get(first.id);
  const wrong = await h.run(['--inspect', h.out], { ...h.env, APPWRITE_DATABASE_ID: 'elsewhere' });
  assert.equal(wrong.bound, false);
  assert.equal(wrong.eligible, false);
  assert.equal(wrong.review, undefined);
  const old = await readFile(h.args[3], 'utf8');
  await writeFile(h.args[3], old.replace('New response', 'Later wording'));
  await assert.rejects(h.inspect(), /Journal source mismatch/);
  await assert.rejects(h.release(a.review), /Journal source mismatch/);
  await writeFile(h.args[3], old);
  for (const extra of [
    { version: 93 },
    { priority: 'Normal' },
    { stage: 'Unknown' },
    { details: record().details },
    { $permissions: ['read("any")'] },
  ]) {
    h.leads.set(first.id, { ...changed, ...extra });
    const state = await h.inspect();
    assert.equal(state.eligible, false);
    assert.equal(state.review, undefined);
    await assert.rejects(h.release(a.review));
  }
  h.leads.set(first.id, record());
  assert.equal((await h.inspect()).outcome, 'unchanged');
  await assert.rejects(h.release(a.review));
  h.leads.set(first.id, changed);
  h.locks.get('staff:access').owner = randomUUID();
  assert.equal((await h.inspect()).eligible, false);
  await assert.rejects(h.release(a.review));
  await assert.rejects(stat(h.audit));
  assert.equal(h.locks.size, 3);
  assert.deepEqual(h.writes, ['patch']);
});

test('interrupted create cannot unlock when a verified earlier change is missing after rollback', async (t) => {
  const h = await interrupt(t, 'createLead', false);
  const before = await h.inspect();
  assert.equal(before.outcome, 'unchanged');
  h.leads.set(first.id, record());
  const state = await h.inspect();
  assert.equal(state.eligible, false);
  assert.equal(state.verificationFailures, 1);
  await assert.rejects(h.release(before.review));
  assert.equal(h.locks.size, 3);
  assert.equal(h.writes.length, 1);
});

test('confirmed journal before lock cleanup and between-record failures retain readback evidence', async (t) => {
  for (const mode of ['confirmed', 'between']) {
    const { args, dir, env } = await files(t);
    const h = memory(),
      out = join(dir, 'interrupted'),
      audit = join(dir, 'recovery');
    const run = (flags) => main([...args, ...flags], env, () => h.db);
    const { review } = await run([]);
    const lockFor = h.db.lockFor;
    h.db.lockFor = (k, by) => {
      const lock = lockFor(k, by);
      if (mode === 'confirmed' ? k.startsWith('lead:') : k.startsWith('espo-import:'))
        lock.release = async () => {
          throw Error('failure');
        };
      return lock;
    };
    await assert.rejects(
      run(['--apply', '--review', review, '--write-journal', out, '--exclusive-maintenance']),
    );
    h.db.lockFor = lockFor;
    const checked = await run(['--inspect', out]);
    assert.equal(checked.outcome, mode === 'confirmed' ? 'applied' : 'between-records');
    env.CRM_ESPO_RECOVERY_ENABLED = 'true';
    const result = await run([
      '--inspect',
      out,
      '--resolve-audit',
      audit,
      '--review',
      checked.review,
      '--exclusive-maintenance',
      '--confirm-stopped-and-requests-drained',
    ]);
    assert.equal(result.leadWrites, 0);
    assert.equal(h.locks.size, 0);
    assert.equal((await run(['--receipt', out, '--resolution', audit])).staged, mode === 'confirmed' ? 1 : 0);
  }
});

test('a change while scanning the target cancels recovery before the first lock release', async (t) => {
  for (const kind of ['record', 'lock']) {
    const h = await interrupt(t, 'refreshLead', true);
    const info = await h.inspect();
    const getPage = h.db.scanLeadPage;
    h.db.scanLeadPage = async (cursor) => {
      const page = await getPage(cursor);
      if (kind === 'record') h.leads.set(first.id, { ...h.leads.get(first.id), stage: 'Elsewhere' });
      else h.locks.get('espo-import:synced').owner = randomUUID();
      return page;
    };
    await assert.rejects(h.release(info.review));
    await assert.rejects(stat(h.audit));
    assert.equal(h.locks.size, 3);
    assert.equal(h.writes.length, 1);
  }
});
test('partial recovery audit cannot be used as a receipt or overwrite existing evidence', async (t) => {
  const h = await interrupt(t, 'createLead', true);
  const info = await h.inspect();
  await writeFile(h.audit, 'existing\n', { mode: 0o600 });
  await assert.rejects(h.release(info.review));
  assert.equal(h.locks.size, 3);
  assert.equal(await readFile(h.audit, 'utf8'), 'existing\n');
  const release = h.db.releaseOwnedLock;
  h.db.releaseOwnedLock = async (key, owner) => {
    if (key.startsWith('lead:')) throw Error('Stopped');
    return release(key, owner);
  };
  const audit = join(h.dir, 'second');
  const args = h.recovery(info.review);
  args[args.indexOf(h.audit)] = audit;
  await assert.rejects(h.run(args, { ...h.env, CRM_ESPO_RECOVERY_ENABLED: 'true' }));
  assert.equal(h.locks.size, 2);
  assert.doesNotMatch(await readFile(audit, 'utf8'), /recovery-complete/);
  await assert.rejects(h.run(['--receipt', h.out, '--resolution', audit]));
  assert.equal(h.writes.length, 2);
});
