import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import Module from 'node:module';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

function render(report) {
  const dependencies = {
    'react-router': {
      useLoaderData: () => report,
      Link: ({ children, to, ...props }) => React.createElement('a', { ...props, href: to }, children),
    },
    './display-timezone': { useStaffDate: () => (value) => value },
    './ui': { PageHeading: ({ children }) => React.createElement('header', null, children) },
    './auth.server': {},
    './stage-age.server': {},
  };
  for (const file of [
    'intake-period.ts',
    'report-display.tsx',
    'enquiry-report-navigation.ts',
    'enquiry-report-results.tsx',
    'stage-age-report.tsx',
  ]) {
    const mod = new Module(file);
    mod.filename = '/synthetic/' + file;
    mod.paths = Module._nodeModulePaths(process.cwd());
    const original = mod.require.bind(mod);
    mod.require = (id) => dependencies[id] ?? original(id);
    mod._compile(
      ts.transpile(fs.readFileSync(new URL('../app/admin/' + file, import.meta.url), 'utf8'), {
        target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS,
        jsx: ts.JsxEmit.ReactJSX,
      }),
      mod.filename,
    );
    dependencies['./' + file.split('.')[0]] = mod.exports;
  }
  return renderToStaticMarkup(React.createElement(dependencies['./stage-age-report'].default));
}

const report = {
  teamScoped: false,
  asOf: '2020-01-10',
  page: 2,
  total: 60,
  hasMore: true,
  selected: 'one',
  rows: [
    { id: 'one', name: 'Synthetic one', stage: 'New', enteredAt: null, days: null },
    { id: 'two', name: 'Synthetic two', stage: 'Contacted', enteredAt: '2020-01-01', days: 9 },
  ],
};
test('web report labels unknown stage history and supports scoped links and pages', () => {
  const text = render(report);
  assert.match(text, /Stage entry unknown/);
  assert.match(text, /9 days · 2020-01-01/);
  assert.match(text, /1 known · 1 unknown/);
  assert.match(text, /aria-current="true"/);
  assert.match(text, /\/admin\/leads\/one\?report=stages&amp;view=page%3D2/);
  assert.match(text, /\/admin\/reports\/stage-age\?page=1/);
  assert.match(text, /\/admin\/reports\/stage-age\?page=3/);
});
test('an empty last stage page discloses a moved row without leaking its identity', () => {
  const text = render({ ...report, rows: [], hasMore: false, total: 25, selected: 'private-reference' });
  assert.match(text, /no longer on this page/);
  assert.match(text, />Previous</);
  assert.doesNotMatch(text, /private-reference|>Next<|Synthetic one/);
});
