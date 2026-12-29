import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';
import { consultationView } from '../app/admin/consultation-navigation.ts';

const vite = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false, ws: false },
  logLevel: 'error',
  plugins: [
    {
      name: 'router-for-tests',
      resolveId(id) {
        if (id === 'virtual:test-router') return '\0virtual:test-router';
      },
      load(id) {
        if (id === '\0virtual:test-router')
          return "export {createMemoryRouter,RouterProvider} from 'react-router'";
      },
    },
  ],
});
const { default: Results } = await vite.ssrLoadModule('/app/admin/consultation-results.tsx');
const { RouterProvider, createMemoryRouter } = await vite.ssrLoadModule('virtual:test-router');
await vite.close();
const summary = { count: 2, incomplete: true, rows: [{ destination: 'Italy', count: 2 }] };
function render(overrides = {}) {
  const props = {
    view: consultationView(new URLSearchParams('destination=Italy&summary=1'), 'personal'),
    history: [],
    next: '',
    incomplete: false,
    summaryAvailable: true,
    exportAvailable: true,
    summary,
    ...overrides,
  };
  const router = createMemoryRouter([{ path: '/', element: React.createElement(Results, props) }]);
  try {
    return renderToStaticMarkup(React.createElement(RouterProvider, { router }));
  } finally {
    router.dispose();
  }
}
test('web destination summary labels partial results and preserves filters', () => {
  const html = render();
  assert.match(html, /Partial results/);
  assert.match(html, /View 2 Italy consultations/);
  assert.match(html, /name="destination"[^>]*value="Italy"/);
  assert.match(html, /Current assignments only/);
  assert.doesNotMatch(html, /Download summary CSV/);
});
test('web offers a summary export only for a complete report with permission', () => {
  const complete = { ...summary, incomplete: false };
  const html = render({ summary: complete });
  assert.match(html, /Download summary CSV/);
  assert.match(html, /my-consultations\.csv\?destination=Italy/);
  assert.doesNotMatch(render({ summary: complete, incomplete: true }), /Download summary CSV/);
  assert.doesNotMatch(render({ summary: complete, exportAvailable: false }), /Download summary CSV/);
});
test('workspace credit never presents a capped summary as a complete report', () => {
  const html = render({
    view: consultationView(new URLSearchParams('summary=1'), 'tracking'),
    summary: {
      count: 10000,
      incomplete: true,
      otherGroups: 8,
      rows: [{ counselorId: 'one', counselor: 'Reviewer', destination: 'Italy', count: 2 }],
    },
  });
  assert.ok(html.indexOf('Partial results') < html.indexOf('10,000 matching sessions'));
  assert.doesNotMatch(html, /Download summary CSV/);
  assert.match(html, /8 more/);
});
