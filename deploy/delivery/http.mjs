import { createServer } from 'node:http';
import { authenticate, route } from './identity.mjs';

// Only an authenticated POST can enqueue work. Polls never enqueue or retry a release.
export function listener(config, engine, verify = authenticate) {
  const server = createServer({ maxHeaderSize: 12288 }, async (req, res) => {
    function reply(code, state) {
      res.writeHead(code, {
        'Content-Type': 'application/json',
        'Cache-Control': 'private, no-store',
        Connection: 'close',
      });
      res.end(JSON.stringify({ state }));
    }
    if (req.url !== route || !['POST', 'GET'].includes(req.method)) return reply(404, 'unknown');
    if ((req.headers['content-length'] ?? '0') !== '0' || req.headers['transfer-encoding'])
      return reply(400, 'invalid');
    let job;
    try {
      job = await verify(req.headers.authorization, config);
    } catch {
      return reply(403, 'denied');
    }
    try {
      const state = engine.request(job, req.method === 'POST');
      const status = {
        starting: 202,
        running: 202,
        busy: 429,
        unknown: 404,
        paused: 409,
        stale: 409,
        failed: 422,
        rolled_back: 422,
        recovery_required: 503,
        deployed: 200,
        unchanged: 200,
      }[state];
      if (!status) throw Error('Invalid job state');
      return reply(status, state);
    } catch {
      return reply(503, 'unavailable');
    }
  });
  server.requestTimeout = 12000;
  server.headersTimeout = 10000;
  server.maxConnections = 12;
  return server;
}
