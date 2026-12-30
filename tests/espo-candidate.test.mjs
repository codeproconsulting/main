import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { chmod, mkdir, mkdtemp, realpath, rm, symlink, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { footprint, patchBytes, prepare, tested } from '../scripts/prepare-espo-candidate.mjs';

async function fixture(t) {
  const dir = await realpath(await mkdtemp(join(tmpdir(), 'espo-candidate-')));
  t.after(() => rm(dir, { recursive: true, force: true }));
  return dir;
}

test('each reviewed base pins one combined patch with a fixed digest and only CRM application and test paths', () => {
  const outputs = new Set();
  assert.equal(tested.size, 3);
  for (const [active, spec] of tested) {
    assert.match(active, /^[a-f0-9]{40}$/);
    for (const digest of [spec.input, spec.output, spec.checksum]) assert.match(digest, /^[a-f0-9]{64}$/);
    assert.notEqual(spec.input, spec.output);
    outputs.add(spec.output);
    const body = patchBytes(spec).toString('utf8');
    const entries = body.split('\n').filter((line) => line.startsWith('diff --git '));
    assert.equal(entries.length, spec.patch.startsWith('espo-history') ? 12 : 16);
    assert.ok(
      entries.every((line) => /^diff --git a\/((?:app\/admin|tests|scripts)\/[a-z./-]+) b\/\1$/.test(line)),
    );
    assert.doesNotMatch(body, /^(?:new file mode 120000|deleted file mode|rename |GIT binary patch)/m);
    assert.match(body, /^diff --git a\/app\/admin\/mobile-api.ts /m);
    assert.throws(() => patchBytes({ ...spec, checksum: '0'.repeat(64) }));
  }
  assert.equal(outputs.size, 2);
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
