import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import Module from 'node:module';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const report = {
  teamScoped: true,
  scanned: 600,
  lost: 501,
  selected: 500,
  changed: 1,
  limited: true,
  scanTruncated: false,
  counts: {
    cost: 496,
    missing: 2,
    invalid: 1,
    none: 0,
    timing: 0,
    eligibility: 0,
    other: 0,
    'no-response': 0,
    'other-provider': 0,
    'changed-plans': 0,
  },
  coverage: {
    months: 3,
    included: 525,
    startMonth: '2026-10',
    endMonth: '2026-12',
    earlier: 70,
    future: 2,
    invalid: 3,
  },
  snapshot: 'a'.repeat(64),
};
const staff = { $id: 'synthetic', role: 'manager', active: true };
let calls = 0;
const fake = {
  'react-router': {
    useLoaderData: () => report,
    Link: ({ to, children, ...attrs }) => {
      delete attrs.preventScrollReset;
      return React.createElement('a', { href: to, ...attrs }, children);
    },
  },
  './auth.server': { requireStaff: async () => staff },
  './reports.server': {
    lostReasonReport: async (actor, refresh, period) => {
      assert.equal(actor, staff);
      assert.equal(await refresh(), staff);
      assert.equal(period, 3);
      calls++;
      return report;
    },
  },
  './ui': {
    PageHeading: ({ title, description, children }) =>
      React.createElement('header', null, title, description, children),
  },
};
function compile(file) {
  const mod = new Module(file);
  mod.filename = '/synthetic/' + file + '.js';
  mod.paths = Module._nodeModulePaths(process.cwd());
  const original = mod.require.bind(mod);
  mod.require = (id) => (Object.hasOwn(fake, id) ? fake[id] : original(id));
  mod._compile(
    ts.transpile(fs.readFileSync(new URL('../app/admin/' + file, import.meta.url), 'utf8'), {
      module: ts.ModuleKind.CommonJS,
      jsx: ts.JsxEmit.ReactJSX,
      target: ts.ScriptTarget.ES2022,
    }),
    mod.filename,
  );
  return mod.exports;
}
fake['./intake-period'] = compile('intake-period.ts');
fake['./report-period.server'] = compile('report-period.server.ts');
fake['./report-display'] = compile('report-display.tsx');
const screen = compile('lost-reason-page.tsx');
const html = () => renderToStaticMarkup(React.createElement(screen.default));
const load = (query) =>
  screen.loader({ request: new Request('https://crm.example.invalid/admin/reports/lost-reasons' + query) });
test('current team losses distinguish missing data and changes from the stable comparison base', async () => {
  const result = await load('?months=3');
  assert.equal(result.coverage.included, 525);
  assert.equal(calls, 1);
  const view = html();
  for (const part of [
    'partial',
    'current-state',
    'Cost',
    'No qualification record',
    'Needs review',
    '500',
    '499 checked',
    '525 of 600 scanned',
    'Oct 2026',
    '70 earlier',
    '2 future',
  ])
    assert.ok(view.includes(part), part);
  assert.doesNotMatch(view, /lost-reasons.csv|private synthetic note/);
  for (const q of ['?months=3&months=6', '?months=03', '?months=0'])
    await assert.rejects(
      () => load(q),
      (e) => e.status === 400,
    );
});
test('web export is only shown for a complete stable report and retains period and snapshot', () => {
  Object.assign(report, {
    exportAvailable: true,
    limited: false,
    scanTruncated: false,
    changed: 0,
    selected: 499,
    lost: 499,
  });
  assert.ok(html().includes('lost-reasons.csv?months=3&amp;snapshot=' + report.snapshot));
  report.changed = 1;
  assert.ok(!html().includes('lost-reasons.csv'));
});
test('coverage and duration labels retain UTC offsets, very short times, unknown and valid zero', () => {
  const { elapsedLabel } = fake['./report-display'];
  assert.equal(elapsedLabel(null), 'No valid times');
  assert.equal(elapsedLabel(0), '0 minutes');
  assert.equal(elapsedLabel(0.001), 'Under 1 minute');
  assert.equal(elapsedLabel(1.5), '1 h 30 min');
  const { reportTimestamp, requestedVersion } = fake['./report-period.server'];
  assert.equal(reportTimestamp('2026-12-01T01:00:00.123456+05:00'), Date.parse('2026-11-30T20:00:00.123Z'));
  for (const input of ['2026-11-31T00:00:00Z', '2026-12-01T01:00:00', 'December 1', '2026-12-01', null])
    assert.ok(Number.isNaN(reportTimestamp(input)));
  for (const q of [
    'snapshot=',
    'snapshot=bad',
    'snapshot=' + report.snapshot + '&snapshot=' + report.snapshot,
  ])
    assert.throws(
      () => requestedVersion(new URLSearchParams(q)),
      (e) => e.status === 400,
    );
});
