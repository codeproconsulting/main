import assert from 'node:assert/strict';
import test from 'node:test';
import { apiMapping, deltaPlan, espoSource, sameWindow, sourceInstant } from '../scripts/espo-source.mjs';
import { espoFields, importedFollowUps } from '../app/admin/enquiry-profile.ts';
import { leadPayload } from '../scripts/espo-lead-import.mjs';

const endpoint = 'https://fixture.invalid/crm/api/v1/';
const reader = (fetcher, wait = async () => {}) =>
  espoSource({ baseUrl: endpoint, key: 'fixture', fetcher, wait });
const item = (n) => ({ id: 'synthetic' + n, createdAt: '2024-01-03 12:01:00', modifiedAt: null });
const list = (n, from = 0) => Array.from({ length: n }, (_, index) => item(index + from));
const map = {
  sourceSystem: 'synthetic',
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
  'cFollowUp3',
  'cCourses',
];
const config = { mapping: map, fields };
const row = {
  ...item(1),
  name: 'Synthetic',
  status: 'Open',
  assignedUserId: 'team',
  emailAddress: null,
  phoneNumber: null,
  cFollowUp1: 'First,\n"one"',
  cFollowUp3: 'First,\n"one"',
  cCourses: ['a', 'b'],
};

test('bounded Espo pagination uses only one read-only origin, minimal list attributes and an explicit full record read', async () => {
  const calls = [];
  const api = reader(async (url, options) => {
    const u = new URL(url);
    calls.push(u);
    assert.equal(u.origin, 'https://fixture.invalid');
    assert.equal(options.method, 'GET');
    assert.equal(options.redirect, 'error');
    assert.equal(options.headers['X-Api-Key'], 'fixture');
    assert.ok(options.signal);
    if (u.pathname.endsWith('synthetic1')) return Response.json(row);
    assert.equal(u.pathname, '/crm/api/v1/Lead');
    assert.equal(u.searchParams.get('select'), 'id,createdAt,modifiedAt');
    assert.equal(u.searchParams.get('orderBy'), 'id');
    assert.equal(u.searchParams.get('order'), 'asc');
    assert.equal(u.searchParams.get('maxSize'), '100');
    return Response.json({
      total: 101,
      list: u.searchParams.get('offset') === '0' ? list(100) : list(1, 100),
    });
  });
  const identities = await api.list();
  assert.equal(identities.size, 101);
  assert.equal(calls[1].searchParams.get('offset'), '100');
  assert.deepEqual(await api.read(identities.get('synthetic1')), row);
  assert.equal(calls.length, 3);
});

test('count-disabled pages require an explicit final page and moving windows are rejected', async () => {
  const all = await reader(async (url) =>
    Response.json(
      new URL(url).searchParams.get('offset') === '0'
        ? { total: -1, list: list(2) }
        : { total: -2, list: list(1, 2) },
    ),
  ).list();
  assert.equal(all.size, 3);
  assert.equal(sameWindow(all, new Map([...all].reverse())), true);
  assert.equal(sameWindow(all, new Map([...all].slice(1))), false);
  const shifted = new Map(all);
  shifted.set('synthetic2', { ...item(2), modifiedAt: '2024-01-04 12:01:00' });
  assert.equal(sameWindow(all, shifted), false);
  shifted.delete('synthetic2');
  shifted.set('synthetic3', item(3));
  assert.equal(sameWindow(all, shifted), false);
  for (const bad of [
    { total: 1, list: [] },
    { total: -1, list: [] },
    { total: 10001, list: [] },
    { total: 2, list: [item(1), item(1)] },
    { total: 1, list: [{ ...item(0), modifiedAt: undefined }] },
    { total: 1, list: [{ ...item(0), createdAt: '2024-02-30 10:00:00' }] },
    { total: 1, list: [{ ...item(0), id: '../other' }] },
    { list: list(1) },
    { total: 0, list: list(1) },
    { total: 101, list: list(101) },
  ]) {
    await assert.rejects(reader(async () => Response.json(bad)).list());
  }
  let i = 0;
  await assert.rejects(reader(async () => Response.json({ total: 2 + i, list: list(1, i++) })).list());
  assert.equal(sourceInstant('2024-02-29 13:59:43'), Date.parse('2024-02-29T13:59:43Z'));
  assert.equal(sourceInstant('2024-01-01 25:00:00'), null);
});

test('reads retry only transient faults with a bound and do not leak denied bodies', async () => {
  const waits = [];
  let count = 0;
  const result = await reader(
    async () => (++count < 3 ? new Response(null, { status: 503 }) : Response.json({ total: 0, list: [] })),
    async (n) => waits.push(n),
  ).list();
  assert.equal(result.size, 0);
  assert.equal(count, 3);
  assert.deepEqual(waits, [500, 1500]);
  for (const status of [403, 404, 301, 429]) {
    let calls = 0;
    await assert.rejects(
      reader(async () => {
        calls++;
        return new Response('TEST_PRIVATE', { status });
      }).list(),
      (error) => !String(error).includes('TEST_PRIVATE'),
    );
    assert.equal(calls, status === 429 ? 3 : 1);
  }
  await assert.rejects(reader(async () => new Response('x'.repeat(1024 * 1024 + 1))).list());
  await assert.rejects(reader(async () => Response.json({ ...row, id: 'another' })).read(item(1)));
  await assert.rejects(reader(async () => Response.json({ ...row, deleted: true })).read(item(1)));
  await assert.rejects(
    reader(async () => Response.json({ ...row, modifiedAt: '2024-11-01T01:00:00Z' })).read(item(1)),
  );
  for (const baseUrl of [
    'http://fixture.invalid/api/v1',
    'https://example.invalid/',
    'https://x@fixture.invalid/api/v1',
    endpoint + '?private',
    endpoint + '#secret',
  ]) {
    assert.throws(() => espoSource({ baseUrl, key: 'fixture' }));
  }
});

test('explicit API mapping keeps duplicate note levels and punctuation, requires all fields and exact identity policy', () => {
  const checked = apiMapping(config, map);
  const { plan } = deltaPlan([row], checked);
  const payload = leadPayload(plan.candidates[0]);
  assert.equal(payload.owner, 'staff');
  assert.equal(payload.stage, 'New');
  assert.deepEqual(
    importedFollowUps(espoFields(payload.details)).map(({ level, text }) => [level, text]),
    [
      [1, row.cFollowUp1],
      [3, row.cFollowUp3],
    ],
  );
  const { cFollowUp1: omitted, ...partial } = row;
  assert.throws(() => deltaPlan([partial], checked));
  for (const change of [
    { cFollowUp3: {} },
    { assignedUserId: ' team' },
    { status: 'Open ' },
    { phoneNumber: 1234 },
  ])
    assert.throws(() => deltaPlan([{ ...row, ...change }], checked));
  for (const mapping of [
    { sourceSystem: 'other' },
    { allowUnassigned: true },
    { ownerMap: { team: '' } },
    { statusMap: { Open: 'Contacted' } },
    { columns: { ...map.columns, id: 2, name: 1 } },
  ])
    assert.throws(() => apiMapping({ fields, mapping: { ...map, ...mapping } }, map));
  for (const bad of [fields.concat('constructor'), fields.concat('name'), fields.slice(0, 5)])
    assert.throws(() => apiMapping({ fields: bad, mapping: map }, map));
});
