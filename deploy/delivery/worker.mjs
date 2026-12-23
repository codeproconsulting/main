import { repositoryId, settings } from './identity.mjs';
import { confirmSite } from './host.mjs';
import { run } from './runtime.mjs';

try {
  const config = settings(process.env.PC_SERVICE, repositoryId);
  if (process.argv[2] === 'check') confirmSite(config);
  else await run(config, process.env.PC_SLOT);
} catch {
  console.error('Check service runtime, release files and private storage.');
  process.exit(1);
}
