import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { chmod, copyFile, lstat, mkdtemp, readFile, rm, symlink, unlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'vite';
import { stage } from '../scripts/stage-staff-installer.mjs';
import { checkStaffSchema, staffGroups } from '../scripts/check-staff-schema.mjs';
import { schema } from '../scripts/appwrite-schema.mjs';

async function fixture(t) {
  const dir = await mkdtemp(join(tmpdir(), 'staff-distribution-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const manifest = JSON.parse(
    await readFile(new URL('../app/admin/staff-android-approved.json', import.meta.url)),
  );
  const bytes = Buffer.from('synthetic bytes for the isolated digest test');
  const approved = {
    ...manifest,
    bytes: bytes.length,
    sha256: createHash('sha256').update(bytes).digest('hex'),
  };
  const apk = join(dir, 'input.apk'),
    target = join(dir, 'release');
  await writeFile(apk, bytes, { mode: 0o600 });
  return {
    dir,
    approved,
    apk,
    bytes,
    target,
    path: join(target, approved.sha256 + '.apk'),
    manifest: join(target, 'current.json'),
  };
}
test('operator staging verifies before publishing and never overwrites another release', async (t) => {
  const { approved, apk, target, path, manifest, dir } = await fixture(t);
  const run = (checkOnly) => stage({ approved, apk, dir: target, checkOnly });
  await assert.rejects(stage({ approved, apk, dir: 'relative' }), /absolute/);
  await assert.rejects(stage({ approved, apk, dir: join(process.cwd(), 'public') }), /outside/);
  await assert.rejects(
    stage({ approved: { ...approved, sha256: 'f'.repeat(64) }, apk, dir: target }),
    /checksum/,
  );
  await assert.rejects(lstat(target), { code: 'ENOENT' });
  await chmod(apk, 0o666);
  await assert.rejects(run(), /permissions/);
  await chmod(apk, 0o600);
  await run();
  assert.deepEqual(JSON.parse(await readFile(manifest, 'utf8')), approved);
  const inode = (await lstat(path)).ino;
  await run(true);
  await run();
  assert.equal((await lstat(path)).ino, inode);
  await unlink(manifest);
  await assert.rejects(run(true), /Missing/);
  await run();
  await writeFile(manifest, '{}');
  await assert.rejects(run(), /Conflicting/);
  assert.equal(await readFile(manifest, 'utf8'), '{}');
  await symlink(target, join(dir, 'linked'));
  await assert.rejects(stage({ approved, apk, dir: join(dir, 'linked') }), /private directory/);
});
test('authenticated installer serves the exact approved bytes and rejects changed, stale or linked files', async (t) => {
  const { dir, approved, apk, target, path, manifest, bytes } = await fixture(t);
  const old = process.env.CRM_STAFF_RELEASE_DIR;
  t.after(() => {
    if (old === undefined) delete process.env.CRM_STAFF_RELEASE_DIR;
    else process.env.CRM_STAFF_RELEASE_DIR = old;
  });
  // Substitute a test-only digest in a temporary copy, keeping the real server implementation.
  await copyFile(
    new URL('../app/admin/staff-release.server.ts', import.meta.url),
    join(dir, 'staff-release.server.ts'),
  );
  await writeFile(join(dir, 'staff-android-approved.json'), JSON.stringify(approved));
  const vite = await createServer({
    root: dir,
    configFile: false,
    server: { middlewareMode: true, hmr: false, ws: false },
    logLevel: 'error',
  });
  t.after(() => vite.close());
  const { staffInstaller, staffRelease } = await vite.ssrLoadModule('/staff-release.server.ts');
  process.env.CRM_STAFF_RELEASE_DIR = '.';
  assert.equal(await staffRelease(), null);
  process.env.CRM_STAFF_RELEASE_DIR = target;
  assert.equal(await staffRelease(), null);
  await stage({ approved, apk, dir: target });
  const meta = await staffRelease();
  assert.equal(meta.sha256, approved.sha256);
  assert.equal(meta.signer, undefined);
  assert.equal(meta.url, undefined);
  await assert.rejects(staffInstaller('../not-an-installer'), (e) => e.status === 400);
  await assert.rejects(staffInstaller('e'.repeat(64)), (e) => e.status === 409);
  const result = await staffInstaller(approved.sha256);
  assert.equal(result.status, 200);
  assert.equal(result.headers.get('content-length'), String(bytes.length));
  assert.equal(result.headers.get('content-type'), 'application/vnd.android.package-archive');
  assert.equal(result.headers.get('cache-control'), 'private, no-store');
  assert.equal(result.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(result.headers.get('referrer-policy'), 'no-referrer');
  assert.deepEqual(Buffer.from(await result.arrayBuffer()), bytes);
  await chmod(target, 0o777);
  assert.equal(await staffRelease(), null);
  await chmod(target, 0o750);
  await chmod(path, 0o664);
  assert.equal(await staffRelease(), null);
  await chmod(path, 0o640);
  assert.ok(await staffRelease());
  for (const change of [
    { code: approved.code + 1 },
    { packageName: 'other' },
    { signer: 'a'.repeat(64) },
    { url: 'https://example.invalid' },
    { runtime: 'invalid' },
  ]) {
    await writeFile(manifest, JSON.stringify({ ...approved, ...change }));
    assert.equal(await staffRelease(), null);
  }
  await writeFile(manifest, JSON.stringify(approved));
  await writeFile(path, Buffer.alloc(bytes.length));
  await assert.rejects(staffInstaller(approved.sha256), (e) => e.status === 404);
  await unlink(path);
  await symlink(apk, path);
  assert.equal(await staffRelease(), null);
  await unlink(path);
  await copyFile(apk, path);
  const other = join(dir, 'staged.json');
  await copyFile(manifest, other);
  await unlink(manifest);
  await symlink(other, manifest);
  assert.equal(await staffRelease(), null);
});
function mockStore(modify = () => {}) {
  const requests = [];
  const request = async (path, method) => {
    requests.push({ path, method });
    const url = new URL(path, 'https://synthetic.invalid');
    const [, prefix, , segment, name, kind] = url.pathname.split('/');
    assert.equal(method, 'GET');
    assert.equal(prefix, 'databases');
    assert.equal(segment, 'collections');
    assert.ok(kind === undefined || kind === 'attributes' || kind === 'indexes');
    const spec = schema[name];
    if (!kind) {
      const collection = { enabled: true, documentSecurity: true, $permissions: [] };
      modify(name, 'collection', collection);
      return collection;
    }
    const list =
      kind === 'attributes'
        ? Object.entries(spec.fields).map(([key, type]) => ({
            key,
            status: 'available',
            type: typeof type === 'number' ? 'string' : type,
            size: type,
            default: false,
          }))
        : Object.entries(spec.indexes).map(([key, index]) => ({
            key,
            status: 'available',
            type: Array.isArray(index) ? 'key' : index.type,
            attributes: Array.isArray(index) ? index : index.attributes,
          }));
    modify(name, kind, list);
    const offset =
      url.searchParams
        .getAll('queries[]')
        .map((x) => JSON.parse(x))
        .find((q) => q.method === 'offset')?.values[0] ?? 0;
    return { total: list.length, [kind]: list.slice(offset, offset + 10) };
  };
  return { request, requests };
}
test('schema readiness only requests metadata, follows pagination and reports missing PKR support', async () => {
  const { request, requests } = mockStore();
  const all = await checkStaffSchema({ database: 'sample', request, groups: ['all'] });
  assert.equal(all.length, Object.keys(schema).length);
  assert.ok(all.every((r) => !r.issues.length));
  assert.ok(requests.every((r) => r.method === 'GET' && !r.path.includes('/documents?')));
  const modified = mockStore((name, kind, list) => {
    if (name === 'expense_budgets' && kind === 'attributes')
      list.splice(
        list.findIndex((a) => a.key === 'currency'),
        1,
      );
    if (name === 'staff' && kind === 'collection') list.documentSecurity = false;
    if (name === 'leads' && kind === 'indexes') list.find((i) => i.key === 'name_search').type = 'key';
  });
  const results = await checkStaffSchema({ database: 'sample', request: modified.request });
  assert.equal(results.length, staffGroups.workspace.length + staffGroups.finance.length);
  assert.deepEqual(results.find((r) => r.name === 'expense_budgets').issues, ['missing attribute currency']);
  assert.deepEqual(results.find((r) => r.name === 'staff').issues, ['disabled or non-private']);
  assert.deepEqual(results.find((r) => r.name === 'leads').issues, ['review index name_search']);
});
test('schema discovery does not echo service details and stops on denied permissions', async () => {
  const request = async () => {
    throw Object.assign(Error('synthetic private response'), { status: 403 });
  };
  const result = await checkStaffSchema({ request, database: 'sample' });
  assert.deepEqual(result, [{ name: 'staff', issues: ['metadata access denied'] }]);
  await assert.rejects(checkStaffSchema({ request, database: 'sample', groups: ['other'] }));
});
