import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chmod, mkdir, mkdtemp, readFile, realpath, rm, symlink, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  footprint,
  measureArtifacts,
  measureBuild,
  patchBytes,
  prepare,
  prepareExport,
  tested,
} from '../scripts/prepare-espo-candidate.mjs';

async function fixture(t) {
  const dir = await realpath(await mkdtemp(join(tmpdir(), 'espo-candidate-')));
  t.after(() => rm(dir, { recursive: true, force: true }));
  return dir;
}

const serving = '286c36632482667c9e6022f6adf05ed7d3957288';

test('the Telegram verifier stays copyable and pins all five signed reader inputs', async () => {
  const doc = await readFile(new URL('../docs/HERMES-ESPO-REMEASURE.md', import.meta.url), 'utf8');
  const blocks = [...doc.matchAll(/^```bash\n([\s\S]*?)^```$/gm)];
  assert.equal(blocks.length, 1);
  const block = blocks[0][1];
  assert.doesNotMatch(block, /[|\r]/);
  assert.ok(Buffer.byteLength(doc.split('## Reading the result')[0]) < 4096);
  execFileSync('bash', ['-n'], { input: block });
  const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');
  const manifest = await readFile(new URL('../deploy/patches/espo-reader-286c3663.sha256', import.meta.url));
  assert.ok(block.includes(hash(manifest)));
  assert.ok(block.includes(serving));
  assert.ok(block.includes('e593d2cd7a9bd115b26d255407a861c771bc139fd05e062bfb3d67ecd726e2f2'));
  const entries = manifest.toString().trim().split('\n');
  assert.equal(entries.length, 5);
  for (const entry of entries) {
    const [expected, path] = entry.split('  ');
    assert.equal(hash(await readFile(new URL('../' + path, import.meta.url))), expected);
  }
});

test('compiled fingerprint checks the complete build and cannot attest to a different source', async (t) => {
  const dir = await fixture(t),
    root = join(dir, 'build');
  for (const item of ['server', 'client', 'routing']) await mkdir(join(root, item), { recursive: true });
  const js = join(root, 'server', 'index.js');
  await writeFile(js, 'one');
  await writeFile(join(root, 'routing', 'intake-routing.mjs'), 'routing');
  assert.throws(() => measureArtifacts(dir));
  await writeFile(join(root, 'client', 'Logo_main.png'), 'image');
  const measured = measureArtifacts(dir);
  assert.equal(measured.files, 3);
  await writeFile(js, 'two');
  assert.notEqual(measureArtifacts(dir).compiled, measured.compiled);
  await writeFile(js, 'one');
  assert.deepEqual(measureArtifacts(dir), measured);
  const extra = join(root, 'client', 'unused.js');
  await writeFile(extra, 'extra');
  assert.notEqual(measureArtifacts(dir).compiled, measured.compiled);
  await rm(extra);
  assert.throws(() => measureBuild(dir, serving));
  await symlink(js, extra);
  assert.throws(() => measureArtifacts(dir));
});

test('reviewed patches are pinned to closed application, test and dependency path sets', () => {
  const outputs = new Set();
  assert.equal(tested.size, 4);
  for (const [active, spec] of tested) {
    assert.match(active, /^[a-f0-9]{40}$/);
    for (const digest of [spec.input, spec.output, spec.checksum]) assert.match(digest, /^[a-f0-9]{64}$/);
    assert.notEqual(spec.input, spec.output);
    outputs.add(spec.output);
    const body = patchBytes(spec).toString('utf8');
    const entries = body.split('\n').filter((line) => line.startsWith('diff --git '));
    if (active === serving) {
      assert.equal(spec.patch, 'espo-reader-286c3663.patch');
      assert.equal(spec.input, '2f7c8fb0d824746ee72023f5d197e083a2ba7113bcc014ddeb9895d1724c83d1');
      assert.equal(spec.output, '94fb599221d8348437a2d4a2a68904c047bad20ca0324060ef2d9af86fd4d3b5');
      assert.match(spec.inputContent, /^[a-f0-9]{64}$/);
      assert.match(spec.outputContent, /^[a-f0-9]{64}$/);
      assert.notEqual(spec.inputContent, spec.outputContent);
      assert.equal(entries.length, 26);
      assert.ok(entries.includes('diff --git a/package-lock.json b/package-lock.json'));
      assert.equal(entries.filter((x) => x.startsWith('diff --git a/app/admin/')).length, 15);
      assert.match(body, /^diff --git a\/tests\/office-follow-ups\.test\.mjs /m);
      assert.match(body, /^diff --git a\/app\/admin\/enquiry-profile\.ts /m);
    } else assert.equal(entries.length, spec.patch.startsWith('espo-history') ? 12 : 16);
    assert.ok(
      entries.every(
        (line) =>
          (active === serving && line === 'diff --git a/package-lock.json b/package-lock.json') ||
          /^diff --git a\/((?:app\/admin|tests|scripts)\/[a-z./-]+) b\/\1$/.test(line),
      ),
    );
    assert.doesNotMatch(body, /^(?:new file mode 120000|deleted file mode|rename |GIT binary patch)/m);
    assert.match(body, /^diff --git a\/app\/admin\/mobile-api.ts /m);
    assert.throws(() => patchBytes({ ...spec, checksum: '0'.repeat(64) }));
  }
  assert.equal(outputs.size, 3);
});

test('an operator export must match the exact serving files before any output is created', async (t) => {
  const dir = await fixture(t),
    source = join(dir, 'input'),
    out = join(dir, 'out');
  await mkdir(source, { mode: 0o700 });
  await writeFile(join(source, 'index.html'), 'sample');
  for (const active of [serving, serving.slice(0, 8), 'HEAD', ...tested.keys()]) {
    assert.throws(() => prepareExport({ source, active, out }));
    assert.equal(existsSync(out), false);
  }
  const link = join(dir, 'link');
  await symlink(source, link);
  assert.throws(() => prepareExport({ source: link, active: serving, out }));
  await chmod(source, 0o755);
  assert.throws(() => prepareExport({ source, active: serving, out }));
  assert.equal(existsSync(out), false);
});

test('footprint notices byte drift, executable files, private entries and symlinks without examining linked content', async (t) => {
  const dir = await fixture(t);
  await mkdir(join(dir, 'app'));
  const x = join(dir, 'app', 'main.ts');
  await writeFile(x, 'one');
  const hash = footprint(dir);
  await writeFile(x, 'two');
  assert.notEqual(footprint(dir), hash);
  await chmod(x, 0o700);
  assert.throws(() => footprint(dir));
  await chmod(x, 0o600);
  await symlink(x, join(dir, 'app', 'alias.ts'));
  assert.throws(() => footprint(dir));
  await rm(join(dir, 'app', 'alias.ts'));
  await writeFile(join(dir, 'app', '.env'), '');
  assert.throws(() => footprint(dir));
  await rm(join(dir, 'app', '.env'));
  await mkdir(join(dir, 'data'));
  assert.throws(() => footprint(dir));
});

test('an unknown revision is a report only, even when an output was requested', async (t) => {
  const dir = await fixture(t),
    repo = join(dir, 'project'),
    out = join(dir, 'candidate');
  await mkdir(repo);
  const git = (...args) =>
    execFileSync('git', args, {
      cwd: repo,
      encoding: 'utf8',
      env: {
        PATH: process.env.PATH,
        GIT_CONFIG_NOSYSTEM: '1',
        GIT_CONFIG_GLOBAL: '/dev/null',
        GIT_AUTHOR_NAME: 'Synthetic',
        GIT_AUTHOR_EMAIL: 'example@example.invalid',
        GIT_COMMITTER_NAME: 'Synthetic',
        GIT_COMMITTER_EMAIL: 'example@example.invalid',
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    }).trim();
  git('init', '-q');
  await writeFile(join(repo, 'index.html'), 'demo');
  git('add', '--', 'index.html');
  git('commit', '-qm', 'Local fixture');
  const active = git('rev-parse', 'HEAD');
  const result = prepare({ repo, active, out });
  assert.equal(result.status, 'unreviewed-source');
  assert.equal(result.prepared, false);
  assert.equal(existsSync(out), false);
  assert.equal(git('rev-parse', 'HEAD'), active);
  assert.equal(git('status', '--porcelain'), '');
  for (const spec of ['HEAD', 'main', active.slice(0, 8), '--help', '../release'])
    assert.throws(() => prepare({ repo, active: spec, out }));
});
