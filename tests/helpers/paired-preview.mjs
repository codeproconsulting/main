// A separate, loopback-only test process. Production scripts never import this module.
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { Readable } from 'node:stream';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { profiles, exampleRecords, previewFeatures } from './workspace-records.mjs';
import { previewAppwrite } from './preview-appwrite.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const host = '127.0.0.1';
const fresh = () => randomBytes(32).toString('hex');

export function rolePicker() {
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>ProConsulting · Local workspace</title><style>
*{box-sizing:border-box}body{margin:0;background:#f6f8fd;color:#0b1b3a;font:16px/1.5 system-ui,sans-serif}
main{max-width:580px;margin:5vh auto;padding:24px}img{max-width:156px}p{margin:6px 0 20px}h1{font-size:2rem;line-height:1.2;letter-spacing:-.04em}
form{display:grid;gap:10px}button{display:grid;gap:.15rem;border:1px solid #2b4eae40;border-radius:12px;background:white;text-align:left;color:inherit;cursor:pointer;padding:13px 18px;font:inherit}
strong{color:#2b4eae}button:hover,button:focus-visible{outline:2px solid #2b4eae}button:first-child{background:#0b1b3a;color:white;border-left:6px solid #e91e8c}button:first-child strong{color:white}
small{display:block;margin-top:20px;color:#475774}</style>
<main><img src="/Logo_main.png" alt="ProConsulting">
<h1>Choose a preview role</h1>
<p>This browser and the paired emulator share fictional records. Refresh a page to see changes from the other device.</p>
<form method="post" action="/__preview/open">${[...profiles].map(([role, [label, description]]) => `<button name="role" value="${role}"><strong>${label}</strong><span>${description}</span></button>`).join('')}</form>
<small>Use sample details only. Sign out to change role. Stopping the preview clears the shared workspace.</small></main></html>`;
}

async function listen(server, port) {
  server.listen(port, host);
  await once(server, 'listening');
  return `http://${host}:${server.address().port}`;
}
async function close(server) {
  if (!server.listening) return;
  const done = once(server, 'close');
  server.close();
  server.closeAllConnections();
  await done;
}

// Run in its own process so production configuration and service clients cannot be shared.
async function runPreview(port) {
  if (!Number.isSafeInteger(port) || port < 0 || port > 65535) throw Error('Invalid port');
  const secret = fresh(),
    privateKey = fresh();
  const { stores, authUsers } = exampleRecords();
  const provider = previewAppwrite({
    stores,
    authUsers,
    userDirectory: true,
    projection: true,
    privateKey,
    identify(body) {
      if (body.password !== secret) return;
      for (const k of profiles.keys()) if (body.email === k + '@example.invalid') return 'sample-' + k;
    },
  });
  const service = createServer({ requestTimeout: 30000, headersTimeout: 15000 });
  const dispose = async () => {
    await close(service);
    await close(provider);
  };
  try {
    const endpoint = await listen(provider, 0);
    // No files or inherited service credentials are loaded. Fail closed on non-local requests.
    for (const name of Object.keys(process.env))
      if (!['PATH', 'LANG', 'TZ', 'TMPDIR'].includes(name)) delete process.env[name];
    Object.assign(process.env, {
      NODE_ENV: 'development',
      APP_SURFACE: 'dashboard',
      APPWRITE_ENDPOINT: endpoint + '/v1',
      APPWRITE_PROJECT_ID: 'preview',
      APPWRITE_DATABASE_ID: 'preview',
      APPWRITE_API_KEY: privateKey,
      SESSION_SECRET: fresh(),
      CRM_OFFICE_CURRENCY: 'PKR',
      ...previewFeatures(),
    });
    const localFetch = globalThis.fetch;
    globalThis.fetch = (input, init) => {
      const dest = new URL(input instanceof Request ? input.url : input);
      if (dest.origin !== endpoint || !dest.pathname.startsWith('/v1/'))
        throw Error('Only the local test store is available');
      return localFetch(input, { ...init, redirect: 'error' });
    };
    const { createRequestHandler, redirectDocument } = await import('react-router');
    const build = await import('../../build/server/index.js');
    // SPA sign-out must return to the chooser too. Never show a live sign-in form here.
    const login = build.routes['admin/login'];
    const handler = createRequestHandler(
      {
        ...build,
        routes: {
          ...build.routes,
          'admin/login': { ...login, module: { ...login.module, loader: () => redirectDocument('/') } },
        },
      },
      'production',
    );
    const serveFiles = (await import('express')).default.static(resolve(root, 'build/client'), {
      index: false,
      dotfiles: 'deny',
      redirect: false,
    });
    const logo = await readFile(resolve(root, 'public/Logo_main.png'));
    let origin;
    service.on('request', async (req, res) => {
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('X-ProConsulting-Preview', 'local');
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
      res.setHeader('X-Frame-Options', 'DENY');
      res.setHeader('Referrer-Policy', 'same-origin');
      res.setHeader(
        'Content-Security-Policy',
        "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
      );
      const fail = (status) => {
        res.writeHead(status);
        res.end();
      };
      try {
        if (
          !origin ||
          req.headers.host !== new URL(origin).host ||
          !req.url?.startsWith('/') ||
          req.url.startsWith('//')
        )
          return fail(403);
        const url = new URL(req.url, origin);
        if (url.origin !== origin || (req.headers.origin && req.headers.origin !== origin)) return fail(403);
        const route = url.pathname;
        const read = req.method === 'GET' || req.method === 'HEAD';
        if (read && route === '/Logo_main.png') {
          res.setHeader('Content-Type', 'image/png');
          return res.end(logo);
        }
        if (read && (route.startsWith('/assets/') || ['/favicon.ico', '/logo.png'].includes(route)))
          return serveFiles(req, res, () => fail(404));
        if (read && ['/', '/admin/login', '/__preview'].includes(route)) {
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          return res.end(rolePicker());
        }
        const webEntry = route === '/__preview/open';
        const mobileEntry = route === '/__preview/mobile';
        if (!webEntry && !mobileEntry && !/^\/admin(?:\/|$|\.data$)/.test(route) && route !== '/__manifest')
          return fail(404);
        if (
          !read &&
          (/^\/admin\/login(?:\.data)?\/?$/.test(route) ||
            (route === '/admin/mobile/v1/session' && req.method !== 'DELETE'))
        )
          return fail(405);
        const headers = new Headers();
        for (const [name, value] of Object.entries(req.headers)) {
          if (
            value !== undefined &&
            !/^(host|connection|content-length|transfer-encoding|forwarded|x-forwarded-.*)$/i.test(name)
          )
            headers.set(name, String(value));
        }
        let body;
        if (!read) {
          const parts = [];
          let length = 0;
          for await (const part of req) {
            length += part.length;
            if (length > (webEntry || mobileEntry ? 512 : 6 * 1024 * 1024)) return fail(413);
            parts.push(part);
          }
          body = Buffer.concat(parts);
        }
        if (webEntry || mobileEntry) {
          if (req.method !== 'POST') return fail(405);
          if (webEntry ? req.headers.origin !== origin : headers.has('origin') || headers.has('sec-fetch-site'))
            return fail(403);
          const fields = new URLSearchParams(body.toString());
          const role = fields.get('role');
          if (fields.size !== 1 || !profiles.has(role)) return fail(400);
          const input = { email: role + '@example.invalid', password: secret };
          url.pathname = webEntry ? '/admin/login' : '/admin/mobile/v1/session';
          url.search = '';
          headers.set('content-type', webEntry ? 'application/x-www-form-urlencoded' : 'application/json');
          body = webEntry ? new URLSearchParams(input).toString() : JSON.stringify(input);
        }
        const request = new Request(url, { method: req.method, headers, body });
        const result = await handler(request);
        res.statusCode = result.status;
        for (const [key, value] of result.headers) {
          if (
            ![
              'content-length',
              'set-cookie',
              'cache-control',
              'referrer-policy',
              'content-security-policy',
            ].includes(key)
          )
            res.setHeader(key, value);
        }
        const cookies = result.headers.getSetCookie();
        if (cookies.length) res.setHeader('Set-Cookie', cookies);
        if (!result.body || req.method === 'HEAD') return res.end();
        if (result.headers.get('content-type')?.includes('text/html')) {
          const html = await result.text();
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          return res.end(
            html.replace(
              '</head>',
              `<style>body:before{content:"Local preview · Sample data only";display:block;position:fixed;inset:0 0 auto;z-index:99999;text-align:center;pointer-events:none;background:#0b1b3a;color:#fff;font:600 11px/16px system-ui}</style></head>`,
            ),
          );
        }
        Readable.fromWeb(result.body)
          .on('error', () => res.destroy())
          .pipe(res);
      } catch {
        if (res.headersSent) res.destroy();
        else fail(500);
      }
    });
    origin = await listen(service, port);
    process.env.DASHBOARD_URL = origin;
    return { origin, dispose };
  } catch (error) {
    await dispose();
    throw error;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const { origin, dispose } = await runPreview(process.argv.includes('--ephemeral') ? 0 : 4173);
    if (process.send) process.send({ origin });
    else console.log(`ProConsulting local sample ready at ${origin}`);
    for (const event of ['SIGINT', 'SIGTERM', 'disconnect'])
      process.once(event, async () => {
        await dispose();
        process.exit(0);
      });
  } catch (error) {
    console.error(
      error?.code === 'EADDRINUSE'
        ? 'Local port 4173 is busy. Close the other preview first.'
        : 'Build the CRM with npm run build before running the preview.',
    );
    process.exitCode = 1;
  }
}
