import http from 'node:http';
import https from 'node:https';
import { setTimeout as delay } from 'node:timers/promises';
import { randomUUID } from 'node:crypto';

// Send the same origin as Nginx, even when the TCP connection is to loopback.
// Do not follow redirects, write test records, sign in or log application bodies.
export function probeUrl(host, port, path) {
  return new Promise((resolve, reject) => {
    const headers = { Host: host, 'Cache-Control': 'no-cache', Accept: '*/*' };
    if (port) Object.assign(headers, { 'X-Forwarded-Proto': 'https', 'X-Forwarded-Host': host });
    const req = (port ? http : https).get(
      {
        hostname: port ? '127.0.0.1' : host,
        port: port || 443,
        path,
        agent: false,
        headers,
        signal: AbortSignal.timeout(7000),
      },
      (res) => {
        const chunks = [];
        let size = 0;
        res.on('data', (part) => {
          size += part.length;
          if (size > 2_500_000) {
            res.destroy(Error('Oversized probe'));
            return;
          }
          chunks.push(part);
        });
        res.once('error', reject);
        res.once('end', () =>
          resolve({
            status: res.statusCode,
            headers: res.headers,
            body: Buffer.concat(chunks).toString('utf8'),
          }),
        );
      },
    );
    req.once('error', reject);
  });
}
export async function checkHealth(config, port, sha, request = probeUrl) {
  const get = async (path, status, type) => {
    const response = await request(config.host, port, path + '?pc_health=' + randomUUID());
    if (
      response.status !== status ||
      !response.headers['content-type']?.toLowerCase().startsWith(type) ||
      response.headers['x-proconsulting-release'] !== sha
    )
      throw Error('Unexpected release response');
    if (
      (config.service === 'crm' || path === '/admin') &&
      !['no-store', 'private'].every((directive) =>
        response.headers['cache-control']
          ?.toLowerCase()
          .split(',')
          .map((x) => x.trim())
          .includes(directive),
      )
    )
      throw Error('Unexpected private response caching');
    if (
      type === 'text/html' &&
      path.startsWith('/admin') &&
      /googletagmanager\.com|connect\.facebook\.net|www\.facebook\.com\/tr/i.test(response.body)
    )
      throw Error('Unexpected tracking on a private page');
    return response.body;
  };
  if (config.service === 'website') {
    const html = await get('/', 200, 'text/html');
    if (!/<title[^>]*>[^<]*pro\s*consulting/i.test(html)) throw Error('Missing public homepage');
    if (sha) {
      await get('/Logo_main.png', 200, 'image/png');
      const login = await get('/admin', 200, 'text/html');
      if (!login.includes('Website enquiries') || !login.includes('Open the staff CRM'))
        throw Error('Unexpected public access surface');
    }
    return;
  }
  const page = await get('/admin/login', 200, 'text/html');
  if (!/<input\b(?=[^>]*type="password")(?![^>]*\bdisabled\b)[^>]*>/i.test(page))
    throw Error('Login not ready');
  await get('/admin/mobile/v1/workspace', 401, 'application/json');
  if (sha) await get('/admin/mobile/v1/manual-enquiry', 405, 'application/json');
}
export async function retry(check, count = 8, wait = 1200) {
  for (let i = 1; i <= count; i++) {
    try {
      return await check();
    } catch (error) {
      if (i === count) throw error;
      await delay(wait);
    }
  }
}
