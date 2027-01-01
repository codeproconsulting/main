import { spec } from 'node:test/reporters';
import { relative } from 'node:path';

// Only static test paths, numeric locations and a small error classification
// are suitable for public annotations. Test names and exception text may
// contain input values or strings interpreted as workflow commands.
export function failureAnnotation({ file, line, details }) {
  const path = typeof file === 'string' ? relative(process.cwd(), file) : '';
  const test = /^tests\/[a-zA-Z0-9_-]+\.test\.mjs$/.test(path) ? path : '';
  const error = details?.error;
  const cause = error?.cause ?? error;
  const kind =
    error?.failureType === 'testTimeoutFailure' ? 'timeout' :
    cause?.code === 'ERR_ASSERTION' ? 'assertion failed' :
    cause?.code === 'ENOENT' ? 'file missing' :
    cause?.code === 'EACCES' ? 'access denied' :
    cause?.name === 'TypeError' ? 'type error' : 'check failed';
  let at = Number.isSafeInteger(line) && line > 0 ? line : 1;
  if (test && typeof cause?.stack === 'string') {
    const frame = cause.stack.split('\n').find((part) =>
      /^\s+at /.test(part) && part.includes('/' + test + ':') && /:\d+:\d+\)?$/.test(part),
    );
    const location = frame?.match(/:(\d+):\d+\)?$/);
    if (location && Number.isSafeInteger(Number(location[1])) && Number(location[1]) > 0)
      at = Number(location[1]);
  }
  const source = test ? ' file=' + test + ',line=' + at : '';
  return '::error' + source + '::CRM service test ' + kind + '. Review the test at this revision.';
}

export async function* hostedReport(events) {
  for await (const { type, data } of events) {
    if (type === 'test:fail' && !data.todo && !data.skip)
      yield failureAnnotation(data) + '\n';
    if (type === 'test:summary' && !data.file) {
      const { tests, passed, failed, skipped, cancelled } = data.counts;
      yield 'Service tests ' + tests + ', passed ' + passed + ', failed ' + failed +
        ', skipped ' + skipped + ', cancelled ' + cancelled + '.\n';
    }
  }
}

// The Node runner still runs every test and determines the exit status.
export default process.env.GITHUB_ACTIONS === 'true' ? hostedReport : spec();
