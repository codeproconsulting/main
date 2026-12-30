// From a reviewed local Git mirror to a fresh, private source-only directory.
// Never check out the old tree. It included a private data directory. Do not run
// any program from the candidate, change a ref, activate traffic or write leads.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validatePaths } from '../deploy/delivery/boundary.mjs';

const roots = [
  'app',
  'deploy',
  'index.html',
  'package-lock.json',
  'package.json',
  'public',
  'scripts',
  'tests',
  'tsconfig.json',
  'vite.config.ts',
];
const legacyResult = '89953e773166ee31cd1fe7a6260dbed61934729202ea51d5e110a391a1e56440';
export const tested = new Map([
  [
    '6456c0d87181c81d35532859c1f963ce4b34b601',
    {
      input: 'd37c378f120dad589490ef3e883d9426364f27a4bf021a13ac478c5e0eae2ae1',
      patch: 'espo-history-6456c0d8.patch',
      checksum: '9b856426052fa83ec16e455cc65f7263418c695a91740b9de1eb66689437d93d',
      output: legacyResult,
    },
  ],
  [
    'e6417beef8ab37f1dad3173f54b7885c95b743dc',
    {
      input: '8ab8ab389b97985c4f99220c1f20427a1ecaf9468ad3952bc40882cd5e071117',
      patch: 'espo-history-e6417bee.patch',
      checksum: 'd29709c7c48dfa3792fa48ac9873c01d219cfc932bd547bd0d24a3d70afc3f79',
      output: legacyResult,
    },
  ],
  [
    '67e9ae439b94329cce43150e9ba110e68a84dc28',
    {
      input: 'a3957c0a8ac40544e622585b0385fd2d0523a987c0bec0b525dff71f69ed2cae',
      patch: 'espo-enquiry-lists-67e9ae43.patch',
      checksum: '35ed47673aebd766046e14450d4fb68c3dbe735cb3d04d733d3e6dfbc9e2110e',
      output: 'e250d7e81304f14eac1931303aca6504521b8c1ec95de25e0c6a688f0850a499',
    },
  ],
]);
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
const check = (ok) => {
  if (!ok) throw Error('Unverified candidate');
};
const here = fileURLToPath(new URL('../', import.meta.url));
const environment = {
  PATH: process.env.PATH,
  LANG: 'C',
  GIT_NO_REPLACE_OBJECTS: '1',
  GIT_CONFIG_NOSYSTEM: '1',
  GIT_CONFIG_GLOBAL: '/dev/null',
  GIT_TERMINAL_PROMPT: '0',
  GIT_OPTIONAL_LOCKS: '0',
  GIT_NO_LAZY_FETCH: '1',
  GIT_ALLOW_PROTOCOL: '',
};
function run(program, args, cwd, input) {
  return execFileSync(program, args, {
    cwd,
    input,
    env: environment,
    stdio: ['pipe', 'pipe', 'pipe'],
    maxBuffer: 48 * 1024 * 1024,
    timeout: 60000,
  });
}
export function patchBytes(spec) {
  const file = join(here, 'deploy', 'patches', spec.patch);
  check(lstatSync(file).isFile());
  const bytes = readFileSync(file);
  check(sha256(bytes) === spec.checksum);
  return bytes;
}

// Rebuild Git's regular-file manifest from the materialised bytes, independently
// of any index, ignore rules or clean filters. Include all files, even hidden ones.
export function footprint(folder) {
  const entries = new Map();
  let size = 0;
  function walk(base) {
    const names = readdirSync(join(folder, base));
    check(names.length > 0);
    for (const name of names) {
      const path = join(base, name);
      check((base || roots.includes(name)) && name !== '.git' && !/[\0\r\n\t\\]/.test(name));
      const file = join(folder, path),
        stat = lstatSync(file);
      if (stat.isDirectory()) {
        walk(path);
        continue;
      }
      check(stat.isFile() && stat.nlink === 1 && !(stat.mode & 0o111));
      size += stat.size;
      check(entries.size < 3000 && size < 48 * 1024 * 1024);
      const normal = path.normalize('NFC');
      check(!entries.has(normal));
      const digest = createHash('sha1')
        .update('blob ' + stat.size + '\0')
        .update(readFileSync(file))
        .digest('hex');
      entries.set(normal, digest);
    }
  }
  walk('');
  const files = [...entries.keys()].sort((a, b) => Buffer.compare(Buffer.from(a), Buffer.from(b)));
  validatePaths(files.join('\0'));
  return sha256(files.map((path) => '100644 blob ' + entries.get(path) + '\t' + path + '\0').join(''));
}

function outside(root, child) {
  const part = relative(root, child);
  return part === '..' || part.startsWith('..' + sep);
}
export function prepare({ repo, active, out }) {
  check(isAbsolute(repo) && /^[0-9a-f]{40}$/.test(active));
  const source = realpathSync(repo);
  check(lstatSync(source).isDirectory());
  // Keep scratch outside the repository even when a subdirectory was passed.
  const bare = run('git', ['rev-parse', '--is-bare-repository'], source).toString().trim();
  const top = realpathSync(
    run('git', ['rev-parse', bare === 'true' ? '--absolute-git-dir' : '--show-toplevel'], source)
      .toString()
      .trimEnd(),
  );
  check(top === source);
  // Only Git object names enter this command. No historical file is checked out.
  const type = run('git', ['cat-file', '-t', active], source).toString().trim();
  check(type === 'commit');
  const listing = run('git', ['ls-tree', '-rz', active, '--', ...roots], source);
  const input = sha256(listing);
  const result = { revision: active, application: input };
  const exact = tested.get(active);
  if (!exact) {
    const existing = [...tested.values()].find((x) => x.output === input);
    const equivalent = [...tested.entries()].find(([, v]) => v.input === input);
    return {
      ...result,
      status: existing ? 'already-patched' : equivalent ? 'equivalent-source' : 'unreviewed-source',
      ...(equivalent ? { equivalentBase: equivalent[0] } : {}),
      prepared: false,
    };
  }
  check(input === exact.input);
  const paths = listing
    .toString('utf8')
    .split('\0')
    .filter(Boolean)
    .map((entry) => {
      check(/^100644 blob [a-f0-9]{40}\t[^\0\r\n\t]+$/.test(entry));
      return entry.split('\t')[1];
    });
  validatePaths(paths.join('\0'));
  const patch = patchBytes(exact);
  const info = { ...result, patch: exact.patch, checksum: exact.checksum, expected: exact.output };
  if (!out) return { ...info, status: 'exact-base', prepared: false };
  check(isAbsolute(out) && resolve(out) === out && !out.endsWith(sep));
  const parent = realpathSync(dirname(out)),
    s = lstatSync(parent);
  check(parent === dirname(out) && s.isDirectory() && s.uid === process.getuid() && !(s.mode & 0o077));
  check(outside(source, out) && outside(realpathSync(here), out));
  // mkdir without recursive creation rejects an existing directory or symlink.
  // A temporary location under another working tree would let git apply resolve
  // paths relative to that tree instead of the isolated result.
  for (let p = parent; ; p = dirname(p)) {
    try {
      lstatSync(join(p, '.git'));
      throw Error('Scratch in checkout');
    } catch (error) {
      if (error.code !== 'ENOENT') throw Error('Unsafe scratch location');
    }
    if (p === dirname(p)) break;
  }
  const archive = run('git', ['archive', '--format=tar', active, '--', ...roots], source);
  mkdirSync(out, { mode: 0o700 });
  run('tar', ['-xf', '-'], out, archive);
  check(footprint(out) === input);
  run('git', ['apply', '--no-index', '--check', '--whitespace=error-all', '-'], out, patch);
  run('git', ['apply', '--no-index', '--whitespace=error-all', '-'], out, patch);
  check(footprint(out) === exact.output);
  return { ...info, status: 'prepared-source-only', prepared: true };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.umask(0o077);
    const [repo, active, out, ...extra] = process.argv.slice(2);
    check(repo && active && !extra.length && out !== '');
    const report = prepare({ repo, active, out });
    console.log(JSON.stringify(report));
    if (out ? !report.prepared : report.status !== 'exact-base') process.exitCode = 2;
  } catch {
    console.error(
      'Candidate unavailable. Use an absolute Git directory, full serving commit and, optionally, a new directory inside private scratch. Never use a partial result.',
    );
    process.exitCode = 1;
  }
}
