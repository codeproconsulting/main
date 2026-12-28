import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import Module from 'node:module';
import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
globalThis.window = { addEventListener() {}, removeEventListener() {} };
let actionResult, predicate;
const task = {
  $id: 'task',
  leadId: 'lead',
  title: 'Synthetic',
  owner: 'other',
  dueAt: '2099-01-01T00:00:00Z',
  status: 'Open',
  version: 1,
};
let payload = {
  status: 'Open',
  reviewLead: { id: 'lead', name: 'Synthetic' },
  repairIds: ['task'],
  leadVersion: 1,
  viewerId: 'manager',
  management: true,
  taskDetailsAvailable: false,
  reminderOffsetsAvailable: false,
  tasks: [task],
  page: 1,
  hasMore: false,
  teamScoped: false,
  after: '',
  next: '',
  recovery: false,
  canRecover: false,
};
const mod = new Module('task-assignment-web');
mod.filename = '/synthetic/task-assignment-web.js';
mod.paths = Module._nodeModulePaths(process.cwd());
const original = mod.require.bind(mod);
const draft = new Module('task-draft');
draft.filename = mod.filename;
draft.paths = mod.paths;
draft.require = (id) => mod.require(id);
mod.require = (id) =>
  id === './task-draft'
    ? draft.exports
    : id === './task-place'
      ? { useTaskPlace: () => ({}) }
      : id === './display-timezone'
        ? { useStaffDate: () => (value) => value, useStaffTimezone: () => 'Asia/Karachi' }
        : id === 'react-router'
          ? {
              Form: ({ children, ...props }) => React.createElement('form', props, children),
              Link: ({ children }) => React.createElement('a', null, children),
              useLoaderData: () => payload,
              useActionData: () => actionResult,
              useNavigation: () => ({ state: 'idle' }),
              useBlocker: (fn) => {
                predicate = fn;
                return { state: 'unblocked' };
              },
            }
          : id === './ui'
            ? Object.fromEntries(
                [
                  'ActionError',
                  'Back',
                  'Badge',
                  'Empty',
                  'PageHeading',
                  'QueuePagination',
                  'TeamQueuePagination',
                  'Submit',
                ].map((name) => [name, ({ children }) => React.createElement('span', null, children)]),
              )
            : id === './domain'
              ? { displayDate: (value) => value }
              : id === './task-action-form'
                ? { __esModule: true, default: () => null }
                : id.startsWith('./') || id.startsWith('~/')
                  ? {}
                  : original(id);
draft._compile(
  ts.transpile(fs.readFileSync(new URL('../app/admin/task-draft.tsx', import.meta.url), 'utf8'), {
    module: ts.ModuleKind.CommonJS,
    jsx: ts.JsxEmit.ReactJSX,
  }),
  draft.filename,
);
mod._compile(
  ts.transpile(fs.readFileSync(new URL('../app/admin/tasks.tsx', import.meta.url), 'utf8'), {
    module: ts.ModuleKind.CommonJS,
    jsx: ts.JsxEmit.ReactJSX,
  }),
  mod.filename,
);
const Screen = mod.exports.default;
test('follow-up repair protects drafts and freezes when versions change or results are uncertain', async () => {
  let view;
  await act(async () => {
    view = TestRenderer.create(React.createElement(Screen));
  });
  await act(async () =>
    view.root.findByProps({ name: 'reason' }).props.onChange({ target: { value: 'Synthetic draft' } }),
  );
  assert.equal(predicate(), true);
  payload = { ...payload, tasks: [{ ...task, version: 2 }] };
  await act(async () => view.update(React.createElement(Screen)));
  assert.equal(view.root.findByProps({ name: 'reason' }).props.value, 'Synthetic draft');
  assert.equal(view.root.findByProps({ name: 'reason' }).props.readOnly, true);
  assert.equal(
    view.root
      .findAllByType('button')
      .find((button) => button.children.includes('Assign to current counselor')).props.disabled,
    true,
  );
  payload = { ...payload, tasks: [] };
  actionResult = { error: 'Unconfirmed', success: false, reload: true };
  await act(async () => view.update(React.createElement(Screen)));
  assert.ok(
    view.root
      .findAllByType('input')
      .some((input) => input.props.value === 'Synthetic draft' && input.props.readOnly),
  );
  await act(async () => view.unmount());
});
