import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import Module from 'node:module';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
const module = new Module('task-due-web');
module.filename = '/synthetic/task-due-web.js';
module.paths = Module._nodeModulePaths(process.cwd());
const original = module.require.bind(module);
const payload = {
  due: { filter: 'next-day', asOf: '2030-01-01T00:00:00.000Z' },
  taskDueFilterAvailable: true,
  taskClassificationFilterAvailable: true,
  taskOwnerFilterAvailable: true,
  owner: 'staff-1',
  ownerPage: { people: [{ id: 'staff-1', name: 'Synthetic counselor', active: true }], next: '' },
  classification: { type: 'Call', priority: 'High' },
  status: 'Open',
  reviewLead: null,
  repairIds: [],
  leadVersion: 0,
  delegationEnabled: false,
  viewerId: 'staff',
  management: false,
  taskDetailsAvailable: false,
  reminderOffsetsAvailable: false,
  tasks: [],
  page: 1,
  hasMore: true,
  teamScoped: false,
  after: '',
  next: '',
  incomplete: false,
  recovery: false,
  canRecover: false,
};
const link = ({ children, to }) => React.createElement('a', { href: to }, children);
const node = ({ children }) => React.createElement('div', null, children);
module.require = (id) =>
  id === './task-draft'
    ? { useTaskDraft: () => ({ guard: () => ({}) }) }
    : id === './task-place'
      ? { useTaskPlace: () => ({}) }
      : id === 'react-router'
        ? {
            Form: node,
            Link: link,
            useLoaderData: () => payload,
            useActionData: () => undefined,
            useNavigation: () => ({ state: 'idle' }),
            useBlocker: () => ({ state: 'unblocked' }),
          }
        : id === './display-timezone'
          ? { useStaffDate: () => (value) => value, useStaffTimezone: () => 'UTC' }
          : id === './follow-up-owner-select'
            ? {
                default: ({ initial }) =>
                  React.createElement('div', null, initial.map((person) => person.name).join(', ')),
              }
            : id === './domain'
              ? { taskTypes: ['General', 'Call'], priorities: ['Normal', 'High'] }
              : id === './ui'
                ? {
                    ActionError: () => null,
                    Back: link,
                    Badge: node,
                    Empty: node,
                    PageHeading: ({ title }) => React.createElement('h1', null, title),
                    QueuePagination: node,
                    TeamQueuePagination: node,
                    Submit: node,
                  }
                : id.startsWith('./') || id.startsWith('~/')
                  ? {}
                  : original(id);
module._compile(
  ts.transpile(fs.readFileSync(new URL('../app/admin/tasks.tsx', import.meta.url), 'utf8'), {
    module: ts.ModuleKind.CommonJS,
    jsx: ts.JsxEmit.ReactJSX,
  }),
  module.filename,
);
test('web follow-up filters retain their cutoff while paging', () => {
  const html = renderToStaticMarkup(React.createElement(module.exports.default));
  assert.match(html, /Next 24 hours/);
  assert.match(html, /due=next-day/);
  assert.match(html, /asOf=2030-01-01T00%3A00%3A00.000Z/);
  assert.match(html, /page=2/);
  assert.match(html, /type=Call/);
  assert.match(html, /priority=High/);
  assert.match(html, /All types/);
  assert.match(html, /owner=staff-1/);
  assert.match(html, /Synthetic counselor/);
});
