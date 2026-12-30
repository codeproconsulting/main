import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdtemp, chmod, readFile, writeFile, readdir, realpath, rm, symlink, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { espoSource, csvRow } from '../scripts/espo-source.mjs';
import { parseCsv } from '../scripts/espo-lead-review.mjs';
import { leadPayload } from '../scripts/espo-lead-import.mjs';
import { planEspoCsv } from '../scripts/espo-lead-plan.mjs';
import { main as compare } from '../scripts/espo-catchup.mjs';
import { main, captureSnapshot } from '../scripts/espo-snapshot.mjs';

const fields = [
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
  'doNotCall',
  'opportunityAmount',
  'cCountryPreference',
  'streamUpdatedAt',
];
const mapping = {
  sourceSystem: 'fictional',
  columns: {
    id: 1,
    name: 2,
    email: 3,
    phone: 4,
    status: 5,
    createdAt: 6,
    updatedAt: 7,
    owner: 9,
    country: 15,
  },
  statusMap: { Open: 'New', Ready: 'Interested' },
  ownerMap: { Test: 'staff' },
};
function lead(i, change = {}) {
  const start = '2026-01-03 00:01:02';
  return {
    id: 'test' + i,
    name: 'Synthetic ' + i,
    emailAddress: 'test' + i + '@example.invalid',
    phoneNumber: null,
    status: 'Open',
    createdAt: start,
    modifiedAt: start,
    assignedUserName: 'Test',
    assignedUserId: 'testStaff',
    cFollowUp1: 'Example answer',
    cFollowUp2: '',
    cFollowup3: 'Third',
    doNotCall: false,
    opportunityAmount: null,
    cCountryPreference: 'Example',
    streamUpdatedAt: start,
    ...change,
  };
}
const asCsv = (rows) =>
  [csvRow(fields), ...rows.map((row) => csvRow(fields.map((f) => String(row[f] || ''))))].join('\n') + '\n';
const baseline = asCsv([lead(1)]);
const latest = asCsv([lead(1, { cFollowUp1: 'Second version' }), lead(2)]);
const original = planEspoCsv(baseline, mapping).candidates[0];
const fingerprint = JSON.parse(leadPayload(original).details).espo.fingerprint;
const journal = [
  { event: 'run', owner: randomUUID(), sourceSystem: 'fictional' },
  ...['begin', 'intent', 'confirmed', 'finished'].map((event) => ({ event, id: original.id, fingerprint })),
]
  .map((event) => JSON.stringify(event) + '\n')
  .join('');
const input = { baseline, latest, mapping, journal, checkpoints: [] };
const note = 'Line one, "quoted"\nNext line — résumé';
const source = [
  lead(1, { status: 'Ready', cFollowUp1: note, cFollowUp2: 'Second', cFollowup3: '' }),
  lead(2),
  lead(3, { opportunityAmount: 300 }),
];
function mock(records = source, { modifyPage, modifyDetail, hideCount = false } = {}) {
  let scan = 0;
  const reads = { list: 0, detail: 0 };
  const api = espoSource({
    baseUrl: 'https://fixture.invalid/api/v1/',
    key: 'fixture',
    wait: async () => {},
    fetcher: async (url, init) => {
      const u = new URL(url);
      assert.equal(u.origin, 'https://fixture.invalid');
      assert.equal(init.method, 'GET');
      assert.equal(init.redirect, 'error');
      assert.equal(init.body, undefined);
      assert.deepEqual(Object.keys(init.headers).sort(), ['Accept', 'X-Api-Key']);
      if (u.pathname.endsWith('/Lead')) {
        reads.list++;
        assert.equal(u.searchParams.get('select'), fields.join(','));
        assert.equal(u.searchParams.get('orderBy'), 'id');
        assert.equal(u.searchParams.get('order'), 'asc');
        const limit = Number(u.searchParams.get('maxSize')),
          offset = Number(u.searchParams.get('offset'));
        assert.equal(limit, 100);
        if (!offset) scan++;
        const list = structuredClone(records.slice(offset, offset + limit));
        const page = {
          list,
          total: hideCount ? (offset + list.length < records.length ? -1 : -2) : records.length,
        };
        modifyPage?.(page, scan, offset);
        return Response.json(page);
      }
      reads.detail++;
      const row = structuredClone(records.find((r) => r.id === u.pathname.split('/').at(-1)));
      assert.ok(row);
      modifyDetail?.(row);
      return Response.json(row);
    },
  });
  return { api, reads };
}

test('two all-field scans and individual reads detect revisions even with identical timestamps', async () => {
  const { api, reads } = mock();
  const { report, csv } = await captureSnapshot(input, api, { expectedTotal: 3 });
  assert.equal(report.rows, 3);
  assert.equal(report.verifiedDetails, 2);
  assert.equal(report.fullScans, 2);
  assert.deepEqual(reads, { list: 2, detail: 2 });
  assert.equal(report.edited, 1);
  assert.equal(report.filled, 1);
  assert.equal(report.cleared, 1);
  assert.equal(report.clearedFields, 1);
  assert.equal(report.rowsWithClears, 1);
  assert.equal(report.requiresReview, true);
  assert.equal(report.equalTimeChanges, 1);
  assert.equal(report.earlierResponses, 3);
  assert.equal(report.stageChanges, 1);
  assert.equal(report.added, 1);
  const [header, first, , third] = parseCsv(csv);
  assert.deepEqual(header, fields);
  assert.equal(first[9], note);
  assert.equal(first[11], '');
  assert.equal(first[12], '');
  assert.equal(third[13], '300');
  assert.doesNotMatch(
    JSON.stringify(report),
    /Synthetic|testStaff|Second|Third|test1|example\.invalid|résumé/,
  );
});

test('moving source, lost text, deleted or omitted fields, duplicate identities and wrong population cannot produce a snapshot', async () => {
  for (const options of [
    {
      modifyPage(page, n) {
        if (n === 2) page.list[1].cFollowUp1 = 'Updated again';
      },
    },
    {
      modifyPage(page, n) {
        if (n === 2) page.list[1].streamUpdatedAt = '2026-02-02 09:00:00';
      },
    },
    {
      modifyPage(page, n) {
        if (n === 2) page.list[1].id = 'replacement';
      },
    },
    {
      modifyPage(page) {
        delete page.list[1].cFollowUp2;
      },
    },
    {
      modifyPage(page) {
        delete page.list[1].doNotCall;
      },
    },
    {
      modifyPage(page) {
        page.list[1].deleted = true;
      },
    },
    {
      modifyPage(page) {
        page.list[1].cFollowUp2 = { nested: 'bad' };
      },
    },
    {
      modifyPage(page) {
        page.list[1].id = page.list[2].id;
      },
    },
    {
      modifyPage(page) {
        page.list[1].cFollowUp1 = '\u0000';
      },
    },
    {
      modifyPage(page) {
        page.list[0].cFollowUp1 = 'Truncated';
      },
    },
    {
      modifyDetail(row) {
        row.cFollowup3 = 'A different value';
      },
    },
    {
      modifyDetail(row) {
        delete row.assignedUserId;
      },
    },
  ])
    await assert.rejects(captureSnapshot(input, mock(source, options).api));
  await assert.rejects(captureSnapshot(input, mock().api, { expectedTotal: 4 }));
  await assert.rejects(captureSnapshot(input, mock(source.slice(1)).api));
  for (const change of [
    { status: 'Unmapped' },
    { assignedUserId: 'elsewhere' },
    { createdAt: '2025-01-01 00:00:00' },
  ])
    await assert.rejects(captureSnapshot(input, mock([{ ...source[0], ...change }, ...source.slice(1)]).api));
});
test('unchanged fields need no per-lead read, including multi-page sources without totals', async () => {
  const records = Array.from({ length: 205 }, (_, i) => lead(i + 1));
  const { api, reads } = mock(records, { hideCount: true });
  const result = await captureSnapshot({ ...input, latest: asCsv(records) }, api, { expectedTotal: 205 });
  assert.equal(result.report.changed, 0);
  assert.equal(result.report.verifiedDetails, 0);
  assert.equal(result.report.requiresReview, false);
  assert.deepEqual(reads, { list: 6, detail: 0 });
});

test('previously populated fields need review when the same role hides values in both list and details', async () => {
  const masked = [
    lead(1, { cFollowUp1: 'Second version', cCountryPreference: null, emailAddress: null }),
    lead(2, { cCountryPreference: '  ' }),
  ];
  const { report } = await captureSnapshot(input, mock(masked).api);
  assert.equal(report.contactRestrictions, 0);
  assert.equal(report.cleared, 0);
  assert.equal(report.rowsWithClears, 2);
  assert.equal(report.clearedFields, 3);
  assert.equal(report.requiresReview, true);
  assert.equal(report.verifiedDetails, 2);
});

test('contact restrictions are retained and flagged, while foreign or ambiguous field shapes fail', async () => {
  const { report, csv } = await captureSnapshot(
    input,
    mock([{ ...source[0], doNotCall: true }, ...source.slice(1)]).api,
  );
  assert.equal(report.contactRestrictions, 1);
  assert.equal(report.requiresReview, true);
  assert.equal(parseCsv(csv)[1][12], '1');
  const { api, reads } = mock();
  for (const labels of [
    ['id'],
    [...fields, 'id'],
    [...fields, 'secret,other'],
    [...fields, 'constructor'],
    [...fields, 'x\ny'],
  ])
    await assert.rejects(api.scanFields(labels, () => {}));
  assert.equal(reads.list, 0);
});

async function privateInputs(t) {
  const dir = await realpath(await mkdtemp(join(tmpdir(), 'test-lead-snapshot-')));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const args = [];
  for (const key of ['baseline', 'latest', 'mapping', 'journal']) {
    const path = join(dir, key);
    await writeFile(path, key === 'mapping' ? JSON.stringify(mapping) : input[key], { mode: 0o600 });
    args.push('--' + key, path);
  }
  return { args, dir, path: join(dir, 'new.csv') };
}

test('source-only CLI compares privately, saves without replacement and feeds offline catch-up with the earlier snapshot', async (t) => {
  const { args, dir, path } = await privateInputs(t);
  const { api, reads } = mock();
  const run = (flags = []) => main([...args, ...flags], {}, () => api);
  const dry = await run();
  assert.equal(dry.saved, false);
  assert.equal(dry.checkedPopulation, false);
  assert.equal(dry.mode, 'source-only');
  assert.equal((await readdir(dir)).length, 4);
  const flags = ['--expected-total', '3', '--out', path];
  const report = await run(flags);
  assert.equal(report.saved, true);
  assert.equal(report.checkedPopulation, true);
  const size = reads.list;
  await assert.rejects(run(flags));
  assert.equal(reads.list, size);
  assert.deepEqual((await readdir(dir)).sort(), ['baseline', 'journal', 'latest', 'mapping', 'new.csv']);
  assert.equal((await stat(path)).mode & 0o777, 0o600);
  const next = args.map((x) => (x === args[3] ? path : x));
  const result = await compare([...next, '--checkpoint', args[3], '--offline'], {}, () =>
    assert.fail('Transport opened'),
  );
  for (const field of [
    'rows',
    'responses',
    'earlierResponses',
    'changed',
    'added',
    'filled',
    'edited',
    'cleared',
    'stageChanges',
    'owners',
    'statuses',
  ])
    assert.equal(result[field], report[field]);
  assert.equal(parseCsv(await readFile(path, 'utf8'))[1][9], note);
});
test('CLI refuses loose files, symlinks, missing counts, writer options, unstable pages and unsupported roles without leaving a partial export', async (t) => {
  const { args, dir, path } = await privateInputs(t);
  const flags = ['--out', path, '--expected-total', '3'];
  const { api, reads } = mock();
  for (const v of [
    ['--apply'],
    ['--out', path],
    ['--expected-total', '0'],
    ['--expected-total', '-2'],
    ['--expected-total', '10001'],
    ['--expected-total', '1', '--expected-total', '1'],
    ['--out', 'relative.csv'],
    ['--latest', args[1]],
    ['--key', 'secret'],
    ['--checkpoint', args[3]],
  ])
    await assert.rejects(main([...args, ...v], {}, () => api));
  await chmod(args[1], 0o644);
  await assert.rejects(main([...args, ...flags], {}, () => api));
  await chmod(args[1], 0o600);
  await symlink(args[1], path);
  await assert.rejects(main([...args, ...flags], {}, () => api));
  assert.equal(reads.list, 0);
  const out = join(dir, 'never-written.csv');
  const unstable = mock(source, {
    modifyPage(p, n) {
      if (n === 2) p.list[0].cFollowUp2 = 'Changed';
    },
  });
  await assert.rejects(main([...args, '--out', out, '--expected-total', '3'], {}, () => unstable.api));
  await assert.rejects(stat(out));
  assert.equal((await readdir(dir)).length, 5);
});
