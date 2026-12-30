import test from 'node:test';
import assert from 'node:assert/strict';
import { checkCrmEdge } from '../scripts/check-crm-edge.mjs';

test('edge preflight checks optional Finance routes without sending credentials or reading bodies', async () => {
  let failure = '',
    calls = [];
  const request = async (url, options) => {
    calls.push(url);
    assert.equal(options.redirect, 'manual');
    assert.equal(options.headers, undefined);
    if (url.endsWith('/finance-year') && failure === 'network') throw new Error('private detail');
    const http = url.startsWith('http:'),
      login = url.endsWith('/login');
    let status = http ? 308 : login ? 200 : 401;
    const headers = new Headers({
      location: 'https://crm.proconsulting.uk/admin/login',
      'content-type': login ? 'text/html' : 'application/json',
      'cache-control': 'private, no-store',
    });
    if (url.endsWith('/finance-year')) {
      if (failure === 'missing') status = 404;
      if (failure === 'exposed') status = 200;
      if (failure === 'html') headers.set('content-type', 'text/html');
      if (failure === 'cache') headers.set('cache-control', 'public');
    }
    return { status, headers, body: { cancel: async () => {} } };
  };
  assert.equal((await checkCrmEdge({ request })).length, 3);
  assert.ok(!calls.some((url) => url.endsWith('/finance')));
  calls = [];
  const run = () => checkCrmEdge({ request, finance: true });
  assert.ok((await run()).every((result) => !result.issue));
  assert.equal(calls.length, 5);
  for (failure of ['missing', 'exposed', 'html', 'cache', 'network']) {
    const results = await run();
    assert.equal(results.filter((result) => result.issue).length, 1);
    assert.equal(results.at(-1).label, 'Anonymous finance-year API');
    assert.ok(!JSON.stringify(results).includes('private detail'));
  }
});

test('staff rollout preflight checks identity, release, core APIs and both sign-in gates without credentials', async () => {
  let redirect = '/admin/login?staffApp=1';
  let release = 401;
  const request = async (url, options) => {
    assert.equal(options.redirect, 'manual');
    assert.equal(options.headers, undefined);
    const path = new URL(url).pathname;
    assert.equal(options.method, path.endsWith('/leads') ? 'POST' : 'GET');
    assert.equal(options.body, undefined);
    const http = url.startsWith('http:');
    const auth = path.startsWith('/admin/staff-app');
    const login = path.endsWith('/login');
    const status = http ? 308 : auth ? 302 : login ? 200 : path.endsWith('/staff-release') ? release : 401;
    const headers = new Headers({
      location: http
        ? 'https://crm.proconsulting.uk/admin/login'
        : path.endsWith('/download')
          ? '/admin/login'
          : redirect,
      'cache-control': 'private, no-store',
      'content-type': login ? 'text/html' : 'application/json',
    });
    return { status, headers };
  };
  const run = () => checkCrmEdge({ request, staff: true, finance: true });
  const good = await run();
  assert.equal(good.length, 13);
  const dashboard = await checkCrmEdge({ request, staff: true, finance: true, dashboard: true });
  assert.equal(dashboard.length,16);
  const studio = await checkCrmEdge({request,studio:true});
  assert.equal(studio.length, 5);
  for(const path of ['articles','article-desk'])assert.ok(studio.some(r=>r.label==='Anonymous '+path+' API'&&!r.issue));
  const email = await checkCrmEdge({request,emailDelivery:true});
  assert.ok(email.some(r=>r.label==='Anonymous email-delivery API'&&!r.issue));
  assert.ok(dashboard.every(r => !r.issue));
  assert.ok(dashboard.some(r => r.label === 'Anonymous finance-funding API'));
  assert.ok(good.every((r) => !r.issue));
  redirect = 'https://example.invalid/admin/login?staffApp=1';
  release = 404;
  assert.equal((await run()).filter((r) => r.issue).length, 2);
});
