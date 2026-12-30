// Only used by isolated local previews. Stores and identities are supplied by the caller.
import http from 'node:http';

function queryPage(documents, queries, projection) {
  const order = [];
  for (const { method, attribute, values = [] } of queries) {
    const [first] = values;
    switch (method) {
      case 'equal':
        documents = documents.filter((d) => values.includes(d[attribute]));
        break;
      case 'or': {
        if (!values.length || values.some(item => !['equal', 'isNull'].includes(item.method)))
          throw new Error('Unsupported alternatives in local preview');
        documents = documents.filter(row => values.some(item =>
          item.method === 'isNull' ? row[item.attribute] == null : item.values.includes(row[item.attribute])));
        break;
      }
      case 'notEqual':
        documents = documents.filter((d) => !values.includes(d[attribute]));
        break;
      case 'lessThan':
        documents = documents.filter((d) => d[attribute] < first);
        break;
      case 'greaterThan':
        documents = documents.filter((d) => d[attribute] > first);
        break;
      case 'lessThanEqual':
        documents = documents.filter((d) => d[attribute] <= first);
        break;
      case 'greaterThanEqual':
        documents = documents.filter((d) => d[attribute] >= first);
        break;
      case 'search':
        documents = documents.filter((d) =>
          String(d[attribute] || '')
            .toLowerCase()
            .includes(String(first).toLowerCase()),
        );
        break;
      case 'startsWith':
        documents = documents.filter((d) => String(d[attribute] || '').startsWith(first));
        break;
      case 'isNull':
        documents = documents.filter((d) => d[attribute] == null);
        break;
      case 'isNotNull':
        documents = documents.filter((d) => d[attribute] != null);
        break;
      case 'orderAsc':
      case 'orderDesc':
        order.push({ attribute, direction: method === 'orderAsc' ? 1 : -1 });
        break;
      case 'select':
      case 'limit':
      case 'offset':
      case 'cursorAfter':
        break;
      default:
        throw new Error('Unsupported query in local preview');
    }
  }
  if (order.length)
    documents.sort((a, b) => {
      for (const { attribute, direction } of order) {
        const av = a[attribute] ?? '',
          bv = b[attribute] ?? '';
        const c =
          typeof av === 'number' && typeof bv === 'number' ? av - bv : String(av).localeCompare(String(bv));
        if (c !== 0) return direction * c;
      }
      return 0;
    });
  const total = documents.length;
  const pick = (method) => queries.find((row) => row.method === method)?.values;
  const offset = pick('offset')?.[0] ?? 0,
    limit = pick('limit')?.[0] ?? 100;
  const cursor = pick('cursorAfter')?.[0];
  if (cursor) {
    const position = documents.findIndex((d) => d.$id === cursor);
    documents = position === -1 ? [] : documents.slice(position + 1);
  }
  const select = projection && pick('select');
  const page = documents.slice(offset, offset + limit);
  return {
    documents:
      select && !select.includes('*')
        ? page.map((row) =>
            Object.fromEntries(select.filter((key) => key in row).map((key) => [key, row[key]])),
          )
        : page,
    total,
  };
}

const send = (response, status, value) => {
  response.writeHead(status, { 'Content-Type': 'application/json' });
  response.end(JSON.stringify(value));
};
export function previewAppwrite({
  stores,
  authUsers,
  authSessions = new Map(),
  files = new Map(),
  identify,
  userDirectory = false,
  projection = false,
  failRevocation = false,
  privateKey,
}) {
  return http.createServer(async (request, response) => {
    try {
      if (
        privateKey &&
        request.headers['x-appwrite-key'] !== privateKey &&
        !authSessions.has(request.headers['x-appwrite-session'])
      )
        return send(response, 401, {});
      const url = new URL(request.url, 'http://127.0.0.1');
      const chunks = [];
      let size = 0;
      for await (const chunk of request) {
        chunks.push(chunk);
        size += chunk.length;
        if (size > 6 * 1024 * 1024) return send(response, 413, {});
      }
      const raw = Buffer.concat(chunks);
      const storage = url.pathname.match(
        /^\/v1\/storage\/buckets\/(crm-media|crm-documents)\/files(?:\/([^/]+))?(?:\/(view|download))?$/,
      );
      if (storage) {
        const [, bucket, id, view] = storage;
        const fileKey = (value) => bucket + '/' + value;
        if (request.method === 'POST') {
          const form = await new Response(raw, {
            headers: { 'Content-Type': request.headers['content-type'] },
          }).formData();
          const file = form.get('file'),
            key = form.get('fileId');
          files.set(fileKey(key), { bytes: Buffer.from(await file.arrayBuffer()), mime: file.type });
          return send(response, 201, { $id: key, $permissions: [] });
        }
        if (request.method === 'DELETE') {
          files.delete(fileKey(id));
          response.writeHead(204);
          return response.end();
        }
        const file = files.get(fileKey(id));
        if (!file) return send(response, 404, {});
        if (view) {
          response.writeHead(200, { 'Content-Type': file.mime });
          return response.end(file.bytes);
        }
        return send(response, 200, { $id: id });
      }
      const body = raw.length ? JSON.parse(raw.toString()) : {};
      if (url.pathname === '/v1/account/sessions/email' && request.method === 'POST') {
        const id = identify(body, response, send);
        if (response.writableEnded) return;
        if (!id || !authUsers.has(id)) return send(response, 401, {});
        const secret = crypto.randomUUID();
        authSessions.set(secret, id);
        return send(response, 201, { secret, expire: new Date(Date.now() + 8 * 3600000).toISOString() });
      }
      if (url.pathname === '/v1/account') {
        const id = authSessions.get(request.headers['x-appwrite-session']);
        return id ? send(response, 200, { $id: id }) : send(response, 401, {});
      }
      if (url.pathname === '/v1/account/sessions/current' && request.method === 'DELETE') {
        authSessions.delete(request.headers['x-appwrite-session']);
        response.writeHead(204);
        return response.end();
      }
      const authUser = url.pathname.match(/^\/v1\/users\/([^/]+)(\/sessions)?$/);
      if (authUser && userDirectory) {
        const [, id, sessions] = authUser;
        if (!authUsers.has(id)) return send(response, 404, {});
        if (!sessions && request.method === 'GET') return send(response, 200, authUsers.get(id));
        if (sessions && request.method === 'DELETE') {
          if (failRevocation && id === 'synthetic-counselor') {
            failRevocation = false;
            return send(response, 503, {});
          }
          for (const [secret, owner] of authSessions) if (owner === id) authSessions.delete(secret);
          response.writeHead(204);
          return response.end();
        }
      }
      const match = url.pathname.match(
        /^\/v1\/databases\/preview\/collections\/([a-z_]+)\/documents(?:\/([^/]+))?$/,
      );
      if (!match || !Object.hasOwn(stores, match[1])) return send(response, 404, {});
      const [, collection, id] = match,
        store = stores[collection];
      if (request.method === 'GET') {
        if (id) return store.has(id) ? send(response, 200, store.get(id)) : send(response, 404, {type: 'document_not_found'});
        const queries = url.searchParams.getAll('queries[]').map(JSON.parse);
        return send(response, 200, queryPage([...store.values()], queries, projection));
      }
      if (request.method === 'POST') {
        if (store.has(body.documentId)) return send(response, 409, {});
        const doc = {
          ...body.data,
          $id: body.documentId,
          $createdAt: new Date().toISOString(),
          $updatedAt: new Date().toISOString(),
        };
        store.set(doc.$id, doc);
        return send(response, 201, doc);
      }
      if (request.method === 'PATCH') {
        if (!store.has(id)) return send(response, 404, {});
        const doc = { ...store.get(id), ...body.data, $updatedAt: new Date().toISOString() };
        store.set(id, doc);
        return send(response, 200, doc);
      }
      if (request.method === 'DELETE') {
        store.delete(id);
        response.writeHead(204);
        return response.end();
      }
      send(response, 405, {});
    } catch {
      send(response, 500, { type: 'synthetic_fixture_error' });
    }
  });
}
