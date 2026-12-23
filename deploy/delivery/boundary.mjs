import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

// Never echo the paths or contents of a failed check into a public build log.
export function validatePaths(tree) {
  for (const file of tree.split('\0')) {
    if (!file) continue;
    if (
      /^(?:data|migration-reports|node_modules|build)\//i.test(file) ||
      (/(?:^|\/)(?:\.env(?:\..+)?|\.npmrc|id_rsa|id_ed25519|applicants\.json(?:\..*)?|.*\.(?:pem|key|jks|keystore|p12|pfx|apk|csv|sqlite|sql))$/i.test(
        file,
      ) &&
        !/(?:^|\/)\.env\.(?:sample|example)$/.test(file))
    ) {
      throw Error('Private or generated files must be removed from the commit before delivery');
    }
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    validatePaths(
      execFileSync('git', ['ls-tree', '-rz', '--name-only', 'HEAD'], {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      }),
    );
    console.log('Source boundary passed');
  } catch {
    console.error('Invalid source boundary. Inspect tracked files privately.');
    process.exitCode = 1;
  }
}
