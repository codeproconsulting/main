import { validateMapping } from './espo-lead-review.mjs';
import { planEspoCsv } from './espo-lead-plan.mjs';

const maxLeads = 10_000;
const pageSize = 100;
const own = (obj, key) => Object.hasOwn(obj, key);
const validId = (id) => typeof id === 'string' && /^[a-z0-9][a-z0-9_-]{0,199}$/i.test(id);
const invalid = () => {
  throw Error('Invalid Espo source response');
};

// Espo internal timestamps are UTC. Reject impossible civil dates and ambiguous local formats.
export function sourceInstant(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\d[ T]\d\d:\d\d:\d\d(?:\.\d{1,3})?Z?$/.test(value))
    return null;
  const text = value.replace(' ', 'T').replace(/Z$/, '');
  const date = new Date(text + 'Z');
  return Number.isFinite(+date) && date.toISOString().slice(0, 19) === text.slice(0, 19) ? +date : null;
}

function checkIdentity(record) {
  if (
    !validId(record?.id) ||
    sourceInstant(record.createdAt) === null ||
    !own(record, 'modifiedAt') ||
    (record.modifiedAt !== null && sourceInstant(record.modifiedAt) === null)
  )
    invalid();
  return { id: record.id, createdAt: record.createdAt, modifiedAt: record.modifiedAt };
}

async function limitedJson(response, limit) {
  if (!response.body || Number(response.headers.get('content-length')) > limit) invalid();
  const chunks = [];
  let size = 0;
  for await (const chunk of response.body) {
    if ((size += chunk.byteLength) > limit) invalid();
    chunks.push(chunk);
  }
  try {
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks)));
  } catch {
    invalid();
  }
}

export function espoSource({
  baseUrl,
  key,
  fetcher = fetch,
  wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
}) {
  let base;
  try {
    base = new URL(baseUrl);
  } catch {
    throw Error('Invalid Espo configuration');
  }
  if (
    base.protocol !== 'https:' ||
    base.username ||
    base.password ||
    base.hash ||
    base.search ||
    !/\/api\/v1\/?$/.test(base.pathname) ||
    typeof key !== 'string' ||
    !key ||
    /[\s\x00-\x1f]/.test(key)
  ) {
    throw Error('Invalid Espo configuration');
  }
  const endpoint = base.href.replace(/\/$/, '') + '/Lead';
  async function get(suffix, limit) {
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const response = await fetcher(endpoint + suffix, {
          method: 'GET',
          redirect: 'error',
          signal: AbortSignal.timeout(15_000),
          headers: { Accept: 'application/json', 'X-Api-Key': key },
        });
        if (response.status === 200) return await limitedJson(response, limit);
        await response.body?.cancel();
        if (![429, 500, 502, 503, 504].includes(response.status)) throw Error('Espo access failed');
      } catch (error) {
        if (!(error instanceof TypeError) && !['TimeoutError', 'AbortError'].includes(error?.name)) {
          throw Error('Espo read rejected or invalid');
        }
      }
      if (attempt < 2) await wait(attempt === 0 ? 500 : 1500);
    }
    throw Error('Espo service unavailable');
  }

  async function scan(fields, onRow) {
    const identities = new Map();
    let total;
    for (let page = 0; page <= maxLeads / pageSize; page++) {
      const query = new URLSearchParams({
        select: fields ? fields.join(',') : 'id,createdAt,modifiedAt',
        orderBy: 'id',
        order: 'asc',
        maxSize: String(pageSize),
        offset: String(identities.size),
      });
      const result = await get('?' + query, fields ? 8 * 1024 * 1024 : 1024 * 1024);
      if (
        !Array.isArray(result?.list) ||
        result.list.length > pageSize ||
        !Number.isSafeInteger(result.total) ||
        result.total < -2 ||
        result.total > maxLeads
      )
        invalid();
      const announced = result.total < 0 ? -1 : result.total;
      if (total !== undefined && announced !== total) invalid();
      total = announced;
      for (const row of result.list) {
        const identity = checkIdentity(row);
        if (row.deleted || identities.has(identity.id) || identities.size >= maxLeads) invalid();
        if (onRow) onRow(row, identity);
        identities.set(identity.id, identity);
      }
      if (result.total === -2 || total === identities.size) return identities;
      if (!result.list.length || (total >= 0 && identities.size > total)) invalid();
    }
    invalid();
  }
  return {
    // Always rescan all identities. Equal timestamps, backdating and long outages need no cursor.
    list() {
      return scan();
    },
    // Explicit projection for a protected snapshot. Never silently omit a requested attribute.
    async scanFields(fields, onRow) {
      if (
        !validFields(fields) ||
        typeof onRow !== 'function' ||
        !['id', 'createdAt', 'modifiedAt'].every((key) => fields.includes(key))
      )
        invalid();
      return scan(fields, onRow);
    },
    async read(identity) {
      if (!validId(identity?.id)) invalid();
      const record = await get('/' + encodeURIComponent(identity.id), 512 * 1024);
      if (!sameIdentity(checkIdentity(record), identity) || record.deleted) invalid();
      return record;
    },
  };
}

function sameIdentity(first, second) {
  return (
    first?.id === second?.id && first.createdAt === second.createdAt && first.modifiedAt === second.modifiedAt
  );
}

export function sameWindow(first, second) {
  if (first.size !== second.size) return false;
  for (const [id, row] of first) if (!sameIdentity(row, second.get(id))) return false;
  return true;
}

// Columns are specified privately and independently of the CSV's header positions.
function validFields(fields) {
  return !(
    !Array.isArray(fields) ||
    !fields.length ||
    fields.length > 256 ||
    new Set(fields).size !== fields.length ||
    fields.some(
      (key) =>
        typeof key !== 'string' ||
        !/^[a-zA-Z][a-zA-Z0-9_]{0,95}$/.test(key) ||
        ['constructor', 'prototype', 'toString'].includes(key),
    )
  );
}

export function apiMapping(config, historical) {
  const fields = config?.fields;
  if (!validFields(fields) || Object.keys(config).some((key) => !['fields', 'mapping'].includes(key)))
    throw Error('Invalid API fields');
  const mapping = validateMapping(config.mapping, fields.length);
  if (!mapping.sourceSystem || mapping.sourceSystem !== historical.sourceSystem)
    throw Error('Source namespace mismatch');
  for (const [column, attr] of Object.entries({
    id: 'id',
    name: 'name',
    status: 'status',
    owner: 'assignedUserId',
    createdAt: 'createdAt',
    updatedAt: 'modifiedAt',
    email: 'emailAddress',
    phone: 'phoneNumber',
  })) {
    if (fields[mapping.columns[column] - 1] !== attr) throw Error('Missing required API mapping');
  }
  for (const column of Object.keys(historical.columns)) {
    if (!mapping.columns[column]) throw Error('Missing historical field mapping');
  }
  for (const [key, value] of Object.entries(mapping.statusMap)) {
    if (own(historical.statusMap ?? {}, key) && historical.statusMap[key] !== value)
      throw Error('Inconsistent status mapping');
  }
  for (const [key, value] of Object.entries(mapping.ownerMap)) {
    if (
      !validId(key) ||
      !value ||
      (own(historical.ownerMap ?? {}, key) && historical.ownerMap[key] !== value)
    ) {
      throw Error('Invalid API owner mapping');
    }
  }
  if (mapping.allowUnassigned && !historical.allowUnassigned) throw Error('Unassigned policy mismatch');
  return { fields, mapping };
}

export function csvRow(values) {
  return values.map((value) => '"' + value.replaceAll('"', '""') + '"').join(',');
}

// The exact bytes can be replayed by the existing read-only journal inspector.
export function deltaPlan(records, { fields, mapping }) {
  const rows = [csvRow(fields)];
  const mapped = new Set(Object.values(mapping.columns).map((n) => fields[n - 1]));
  for (const record of records) {
    checkIdentity(record);
    if (
      record.deleted ||
      typeof record.status !== 'string' ||
      record.status !== record.status.trim() ||
      (record.assignedUserId !== null && !validId(record.assignedUserId))
    )
      invalid();
    const values = fields.map((key) => {
      // A field omitted by a restrictive API role is not a known blank.
      if (!own(record, key)) invalid();
      const value = record[key];
      if (value === null) return '';
      if (typeof value === 'string') return value;
      if (
        !mapped.has(key) &&
        (typeof value === 'boolean' ||
          Number.isFinite(value) ||
          (Array.isArray(value) && value.every((item) => typeof item === 'string')))
      )
        return JSON.stringify(value);
      invalid();
    });
    rows.push(csvRow(values));
  }
  const csv = rows.join('\n') + '\n';
  return { csv, mapping, plan: planEspoCsv(csv, mapping) };
}
