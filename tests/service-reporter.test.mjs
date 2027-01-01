import assert from 'node:assert/strict';
import { join } from 'node:path';
import test from 'node:test';
import { failureAnnotation, hostedReport } from './helpers/service-reporter.mjs';

test('service failure annotations identify the source line without outputting case or error data', async () => {
  const file = join(process.cwd(), 'tests', 'espo-catchup.test.mjs');
  const privateText = 'sample-input\n::error::injected';
  const data = {
    name: privateText,
    file,
    line: 12,
    details: { error: { cause: {
      code: 'ERR_ASSERTION',
      message: privateText,
      stack: privateText + '\n    at example (file://' + file + ':51:8)',
    } } },
  };
  const events = [
    { type: 'test:stdout', data: { message: privateText } },
    { type: 'test:stderr', data: { message: privateText } },
    { type: 'test:fail', data },
    { type: 'test:summary', data: { file, counts: {} } },
    { type: 'test:summary', data: { counts: { tests: 2, passed: 1, failed: 1, skipped: 0, cancelled: 0 } } },
  ];
  const report = await Array.fromAsync(hostedReport(events));
  assert.deepEqual(report, [
    '::error file=tests/espo-catchup.test.mjs,line=51::CRM service test assertion failed. Review the test at this revision.\n',
    'Service tests 2, passed 1, failed 1, skipped 0, cancelled 0.\n',
  ]);
  assert.match(failureAnnotation({ file, line: 12 }), /,line=12::CRM service test check failed/);
  assert.equal(
    failureAnnotation({ ...data, file: privateText, line: privateText }),
    '::error::CRM service test assertion failed. Review the test at this revision.',
  );
});
