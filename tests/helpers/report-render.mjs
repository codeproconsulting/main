import fs from 'node:fs';
import ts from 'typescript';
import Module from 'node:module';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

export function renderReport(name, report) {
  const dependencies = {
    'react-router': {
      useLoaderData: () => report,
      Link: ({ children, to, preventScrollReset, ...props }) =>
        React.createElement('a', { ...props, href: to }, children),
    },
    './display-timezone': { useStaffDate: () => (value) => value },
    './ui': {
      PageHeading: ({ children, title, description }) =>
        React.createElement('header', null, title, description, children),
    },
  };
  for (const file of [
    'intake-period.ts',
    'report-display.tsx',
    'enquiry-report-navigation.ts',
    'enquiry-report-results.tsx',
    'work-navigation.ts',
    'case-navigation.ts',
    'cohort-display.tsx',
    name + '.tsx',
  ]) {
    const mod = new Module(file);
    mod.filename = '/synthetic/' + file;
    mod.paths = Module._nodeModulePaths(process.cwd());
    const original = mod.require.bind(mod);
    mod.require = (id) => (id.endsWith('.server') ? {} : (dependencies[id] ?? original(id)));
    mod._compile(
      ts.transpile(fs.readFileSync(new URL('../../app/admin/' + file, import.meta.url), 'utf8'), {
        target: ts.ScriptTarget.ES2022,
        module: ts.ModuleKind.CommonJS,
        jsx: ts.JsxEmit.ReactJSX,
      }),
      mod.filename,
    );
    dependencies['./' + file.split('.')[0]] = mod.exports;
  }
  return renderToStaticMarkup(React.createElement(dependencies['./' + name].default));
}
