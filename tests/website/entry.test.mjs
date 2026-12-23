import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { mkdtemp, rm, writeFile, readFile, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'node:net';
import { request as send } from 'node:http';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { setTimeout as delay } from 'node:timers/promises';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { createCookie } from 'react-router';

async function server(t, directory, admin) {
  const socket = createServer();
  socket.listen(0, '127.0.0.1');
  await once(socket, 'listening');
  const port = socket.address().port;
  await new Promise((resolve) => socket.close(resolve));
  const child = spawn(process.execPath, ['scripts/start.mjs'], {
    stdio: 'ignore',
    env: {
      NODE_ENV: 'production',
      HOST: '127.0.0.1',
      PORT: String(port),
      APP_SURFACE: 'website',
      PC_RELEASE: 'a'.repeat(40),
      APPLICANT_ADMIN_TOKEN: admin,
      APPLICANT_DATA_DIR: directory,
    },
  });
  const exit = once(child, 'exit');
  t.after(async () => {
    if (child.exitCode === null) child.kill('SIGTERM');
    await exit;
  });
  const origin = 'https://proconsulting.uk';
  const request = async (path, form, headers = {}) =>
    new Promise((resolve, reject) => {
      const body = form ? new URLSearchParams(form).toString() : null;
      const req = send(
        {
          hostname: '127.0.0.1',
          port,
          path,
          method: form ? 'POST' : 'GET',
          agent: false,
          headers: {
            Host: 'proconsulting.uk',
            'X-Forwarded-Host': 'proconsulting.uk',
            'X-Forwarded-Proto': 'https',
            Origin: origin,
            ...(body
              ? {
                  'Content-Type': 'application/x-www-form-urlencoded',
                  'Content-Length': Buffer.byteLength(body),
                }
              : {}),
            ...headers,
          },
          signal: AbortSignal.timeout(7000),
        },
        (res) => {
          const chunks = [];
          res.on('data', (part) => chunks.push(part));
          res.once('error', reject);
          res.once('end', () =>
            resolve(new Response(Buffer.concat(chunks), { status: res.statusCode, headers: res.headers })),
          );
        },
      );
      req.on('error', reject);
      req.end(body);
    });
  for (let n = 0; n < 65; n++) {
    if (child.exitCode !== null) throw Error('Website exited during startup');
    const ready = await request('/Logo_main.png').catch(() => null);
    if (ready?.ok) {
      await ready.body?.cancel();
      return request;
    }
    await delay(120);
  }
  throw Error('Website startup failed');
}

async function fixture(t) {
  const directory = await mkdtemp(join(tmpdir(), 'proconsulting-website-test-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const file = join(directory, 'applicants.json');
  await writeFile(file, '[]', { mode: 0o600 });
  return { directory, file, rows: async () => JSON.parse(await readFile(file, 'utf8')) };
}

test('website releases keep submitted records private, require same-site owner access and preserve status across restart', async (t) => {
  const { directory, rows, file } = await fixture(t);
  const admin = randomBytes(32).toString('base64url');
  const request = await server(t, directory, admin);
  const root = await request('/');
  assert.equal(root.status, 200);
  assert.equal(root.headers.get('x-proconsulting-release'), 'a'.repeat(40));
  assert.match(root.headers.get('content-type'), /text\/html/);
  const tracker = /googletagmanager\.com|connect\.facebook\.net|www\.facebook\.com\/tr/i;
  assert.ok(tracker.test(await root.text()));
  const result = await request('/apply', { fullName: 'Sample record', city: 'Sample' });
  assert.equal(result.status, 200);
  const [entry] = await rows();
  assert.ok(entry?.id);
  assert.equal((await stat(file)).mode & 0o777, 0o600);
  const change = { intent: 'updateStatus', id: entry.id, status: 'Contacted' };
  for (const url of ['/admin', '/education/admin', '/admin/', '/EDUCATION/Admin/', '/admin.data', '/education/admin.data']) {
    const page = await request(url);
    assert.equal(page.status, 200);
    assert.match(page.headers.get('cache-control') || '', /no-store/);
    const text = await page.text();
    assert.ok(!text.includes(entry.id) && !text.includes(admin));
    assert.ok(!tracker.test(text));
  }
  assert.equal((await request('/admin', change)).status, 401);
  assert.equal((await request('/education/admin', { intent: 'delete', id: entry.id })).status, 401);
  assert.ok(
    (await request('/admin', { intent: 'login', access: admin }, { Origin: 'https://other.example.invalid' }))
      .status >= 400,
  );
  assert.equal((await request('/admin', { intent: 'login', access: 'invalid' })).status, 401);
  const signed = await request('/admin', { intent: 'login', access: admin });
  assert.equal(signed.status, 303);
  const header = signed.headers.get('set-cookie');
  assert.ok(header && ['HttpOnly', 'Secure', 'SameSite=Strict'].every((k) => header.includes(k)));
  const access = { Cookie: header.split(';', 1)[0] };
  const page = await request('/education/admin', null, access);
  const privateView = await page.text();
  assert.ok(privateView.includes(entry.id));
  assert.ok(!tracker.test(privateView));
  assert.ok(
    (await request('/admin', change, { ...access, Origin: 'https://other.example.invalid' })).status >= 400,
  );
  assert.equal((await request('/admin', { ...change, status: 'unknown' }, access)).status, 400);
  assert.equal((await rows())[0].status, 'New');
  assert.equal((await request('/admin', change, access)).status, 200);
  assert.equal((await rows())[0].status, 'Contacted');
  const second = await server(t, directory, admin);
  assert.equal((await second('/admin', change, access)).status, 401);
  assert.equal((await rows())[0].status, 'Contacted');
  assert.equal((await request('/admin', { intent: 'logout' }, access)).status, 303);
  assert.equal((await request('/admin', change, access)).status, 401);
  assert.equal((await rows()).length, 1);
  const scholarship = await request('/education/services/scholarships', { fullName: 'Synthetic example' });
  assert.equal(scholarship.status, 200);
  assert.equal((await rows()).length, 2);
  const login = await second('/admin', { intent: 'login', access: admin });
  const authenticated = { Cookie: login.headers.get('set-cookie').split(';')[0] };
  assert.equal((await second('/admin', { intent: 'delete', id: entry.id }, authenticated)).status, 200);
  assert.equal((await second('/admin', { intent: 'delete', id: entry.id }, authenticated)).status, 409);
  assert.equal((await rows()).length, 1);
});

test('missing local owner access, corrupt storage and a concurrent writer fail closed', async (t) => {
  const { directory, file, rows } = await fixture(t);
  const request = await server(t, directory, '');
  const post = () => request('/apply', { fullName: 'Synthetic example' });
  assert.equal((await request('/admin', { intent: 'login', access: 'invalid' })).status, 503);
  await writeFile(file + '.lock', '');
  const failure = await post();
  assert.ok((await failure.text()).includes('save your assessment'));
  assert.equal((await rows()).length, 0);
  await rm(file + '.lock');
  await writeFile(file, '{');
  await post();
  assert.equal(await readFile(file, 'utf8'), '{');
  await rm(file);
  await post();
  await assert.rejects(stat(file), { code: 'ENOENT' });
});

test('private local access expires and login rate limiting is enforced', async (t) => {
  const source = readFileSync('app/education/lib/applicant-access.server.ts', 'utf8').replace(
    /import \{ createCookie \} from "react-router";/,
    'const { createCookie } = globalThis.__localReview;',
  );
  const previous = process.env.APPLICANT_ADMIN_TOKEN;
  const key = randomBytes(32).toString('base64url');
  process.env.APPLICANT_ADMIN_TOKEN = key;
  globalThis.__localReview = { createCookie };
  t.after(() => {
    delete globalThis.__localReview;
    if (previous === undefined) delete process.env.APPLICANT_ADMIN_TOKEN;
    else process.env.APPLICANT_ADMIN_TOKEN = previous;
  });
  const code = ts.transpile(source, { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 });
  const api = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'));
  const req = new Request('https://proconsulting.uk/admin');
  const result = await api.ownerAccess(req, 'login', key);
  const req2 = new Request(req, { headers: { cookie: result.headers.get('set-cookie').split(';')[0] } });
  assert.ok(await api.mayReadApplicants(req2));
  const now = Date.now();
  t.mock.method(Date, 'now', () => now + 31 * 60 * 1000);
  assert.equal(await api.mayReadApplicants(req2), false);
  for (let i = 0; i < 5; i++) assert.equal((await api.ownerAccess(req, 'login', 'invalid')).status, 401);
  assert.equal((await api.ownerAccess(req, 'login', key)).status, 429);
});
