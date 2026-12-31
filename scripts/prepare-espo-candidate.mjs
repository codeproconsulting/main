// From Git or a verified application-only export to private, fresh scratch.
// Never check out the old tree. It included a private data directory. Do not run
// any program from the candidate, change a ref, activate traffic or write leads.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync } from 'node:fs';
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
    '286c36632482667c9e6022f6adf05ed7d3957288',
    {
      input: '2f7c8fb0d824746ee72023f5d197e083a2ba7113bcc014ddeb9895d1724c83d1',
      patch: 'espo-reader-286c3663.patch',
      checksum: '46cded4c4fe7614032a4e3b8ab5b97bc64f02f7ebdd3ccdba9dd25e69efa9490',
      output: '94fb599221d8348437a2d4a2a68904c047bad20ca0324060ef2d9af86fd4d3b5',
      inputContent: '05fe8716bbed094e5772d9e675168dced78c3f5e6fb729d80d602c95e4d41681',
      outputContent: 'dc90e153c69e3d5b2cc934bafad139793a8c45e373dd3d7cba7bbf200ab80dab',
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
function measure(folder, scope = 'source') {
  const entries = new Map();
  let size = 0;
  function walk(base) {
    const names = readdirSync(join(folder, base));
    check(names.length > 0);
    for (const name of names) {
      const path = join(base, name);
      if (!base && scope === 'built' && ['.react-router', 'node_modules', 'build'].includes(name)) {
        check(lstatSync(join(folder, path)).isDirectory());
        continue;
      }
      check(
        (base || scope === 'artifacts' || roots.includes(name)) &&
          name !== '.git' &&
          !/[\0\r\n\t\\]/.test(name),
      );
      const file = join(folder, path),
        stat = lstatSync(file);
      if (stat.isDirectory()) {
        walk(path);
        continue;
      }
      check(stat.isFile() && stat.nlink === 1 && !(stat.mode & 0o111));
      size += stat.size;
      check(entries.size < 3000 && size < (scope === 'artifacts' ? 192 : 48) * 1024 * 1024);
      const normal = path.normalize('NFC');
      check(!entries.has(normal));
      const bytes = readFileSync(file);
      check(bytes.length === stat.size);
      const digest = createHash('sha1')
        .update('blob ' + stat.size + '\0')
        .update(bytes)
        .digest('hex');
      entries.set(normal, { digest, size: bytes.length, checksum: sha256(bytes) });
    }
  }
  walk('');
  const files = [...entries.keys()].sort((a, b) => Buffer.compare(Buffer.from(a), Buffer.from(b)));
  validatePaths(files.join('\0'));
  return {
    listing: sha256(files.map((p) => '100644 blob ' + entries.get(p).digest + '\t' + p + '\0').join('')),
    content: sha256(JSON.stringify(files.map((p) => [p, entries.get(p).size, entries.get(p).checksum]))),
    files: files.length,
  };
}
export function footprint(folder) {
  return measure(folder).listing;
}

// The VPS records and protects this measurement *outside* its tested release.
// Recheck all artifacts, including new or removed files, before switching.
// This cannot establish trust in a previously running, unmeasured directory.
export function measureBuild(folder, active) {
  const spec = tested.get(active);
  check(spec?.outputContent && isAbsolute(folder) && realpathSync(folder) === folder);
  const source = measure(folder, 'built');
  check(source.listing === spec.output && source.content === spec.outputContent);
  return { revision: active, source: source.content, ...measureArtifacts(folder) };
}

export function measureArtifacts(folder) {
  const build = join(folder, 'build');
  check(lstatSync(build).isDirectory());
  const result = measure(build, 'artifacts');
  for (const file of ['server/index.js', 'client/Logo_main.png', 'routing/intake-routing.mjs'])
    check(lstatSync(join(build, file)).isFile());
  return { files: result.files, compiled: result.content };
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
  return materialise(source, result, exact, out, () => {
    const archive = run('git', ['archive', '--format=tar', active, '--', ...roots], source);
    run('tar', ['-xf', '-'], out, archive);
  });
}

// An administrator can export just the ten approved roots from the serving
// commit to the builder. Never give the builder access to the live checkout.
// This attests to source bytes, not Git provenance or the running binaries.
export function prepareExport({ source, active, out }) {
  const exact = tested.get(active);
  check(exact?.inputContent && exact.outputContent && isAbsolute(source) && realpathSync(source) === source);
  const s = lstatSync(source);
  check(s.isDirectory() && s.uid === process.getuid() && !(s.mode & 0o077));
  const input = measure(source);
  check(input.listing === exact.input && input.content === exact.inputContent);
  const result = {
    revision: active,
    application: input.listing,
    source: 'verified-export',
    files: input.files,
  };
  return materialise(source, result, exact, out, () => {
    for (const root of roots) {
      cpSync(join(source, root), join(out, root), { recursive: true, force: false, errorOnExist: true });
    }
  });
}

function materialise(source, result, exact, out, populate) {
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
  mkdirSync(out, { mode: 0o700 });
  populate();
  const before = measure(out);
  check(before.listing === exact.input && (!exact.inputContent || before.content === exact.inputContent));
  run('git', ['apply', '--no-index', '--check', '--whitespace=error-all', '-'], out, patch);
  run('git', ['apply', '--no-index', '--whitespace=error-all', '-'], out, patch);
  const after = measure(out);
  check(after.listing === exact.output && (!exact.outputContent || after.content === exact.outputContent));
  return {
    ...info,
    status: 'prepared-source-only',
    prepared: true,
    outputFiles: after.files,
    content: after.content,
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.umask(0o077);
    const exported = process.argv[2] === '--from-export';
    const built = process.argv[2] === '--measure-build';
    const [repo, active, out, ...extra] = process.argv.slice(exported || built ? 3 : 2);
    check(repo && active && !extra.length && out !== '');
    if (built) {
      check(out === undefined);
      console.log(JSON.stringify(measureBuild(repo, active)));
    } else {
      const report = exported ? prepareExport({ source: repo, active, out }) : prepare({ repo, active, out });
      console.log(JSON.stringify(report));
      if (out ? !report.prepared : report.status !== 'exact-base') process.exitCode = 2;
    }
  } catch {
    console.error(
      'Candidate unavailable. Use a Git directory or --from-export with a verified private source directory, the full serving commit and optionally a fresh output inside private scratch. Never use a partial result.',
    );
    process.exitCode = 1;
  }
}
