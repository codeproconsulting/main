const fields = [
  'city',
  'currentEducation',
  'majorSubject',
  'gradeScore',
  'passingYear',
  'targetDegree',
  'targetIntake',
  'budgetRange',
  'needScholarship',
  'englishTest',
  'hasRefusal',
  'studyGap',
  'notes',
  'message',
  'countryOfResidence',
  'serviceType',
  'blogSlug',
  'blogTitle',
  'enquiringAs',
  'destination',
  'originPath',
  'serviceContext',
  'campaignSource',
  'campaignMedium',
  'campaignName',
  'campaignConsent',
];

export function enquiryFields(raw: string) {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return [];
  const values = parsed as Record<string, unknown>;
  return fields.flatMap((key) => {
    const value = values[key];
    if (!['string', 'number', 'boolean'].includes(typeof value) || value === null || value === undefined)
      return [];
    const text = String(value).trim();
    return text
      ? [
          {
            key,
            label: key === 'targetIntake' ? 'Study intake' : key.replace(/([A-Z])/g, ' $1'),
            value: text.slice(0, key === 'notes' || key === 'message' ? 4000 : 1000),
          },
        ]
      : [];
  });
}

// Restricted manager views do not show the follow-up history. Keep source rows
// and earlier versions out of their serialized route data as well.
export function withoutEspoHistory(raw: string) {
  try {
    const values = JSON.parse(raw);
    if (!values || typeof values !== 'object' || Array.isArray(values)) return '{}';
    if (!Object.hasOwn(values,'espo') && !Object.hasOwn(values,'espoUpdates')) return raw;
    delete values.espo;
    delete values.espoUpdates;
    return JSON.stringify(values);
  } catch {
    return '{}';
  }
}

// Source rows are visible only through the existing scoped lead-detail endpoints.
export function espoFields(raw: string): { key: string; label: string; value: string }[] {
  let parsed: any;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }
  return fieldsFromClaim(parsed?.espo);
}

function fieldsFromClaim(source: any): { key: string; label: string; value: string }[] {
  if (
    source?.kind !== 'espo-lead-v1' ||
    !Array.isArray(source.raw?.header) ||
    !Array.isArray(source.raw?.row) ||
    source.raw.header.length !== source.raw.row.length ||
    source.raw.header.length > 256
  )
    return [];
  return source.raw.header.flatMap((label: unknown, index: number) => {
    const value = source.raw.row[index];
    if (typeof label !== 'string' || typeof value !== 'string' || !label.trim() || !value.trim()) return [];
    return [{ key: `espo-${index}`, label, value }];
  });
}

// Match numbered Espo columns only. Their contents are free text, not task
// dates or evidence of completion. Keep gaps, repeated levels and line breaks.
export function importedFollowUps(fields: ReturnType<typeof espoFields>) {
  return fields
    .flatMap((field) => {
      const match = /^c?follow[ _-]*up[ _-]*([1-9]\d?)$/i.exec(field.label.trim());
      return match && /^espo-\d+$/.test(field.key) && field.value.trim()
        ? [{ key: field.key, level: Number(match[1]), text: field.value }]
        : [];
    })
    .sort((a, b) => a.level - b.level);
}

// Expose the two extra fields only for the canonical direct sheet. Older
// imports can have similarly named columns with different meanings.
export function leadSheetFields(raw: string) {
  let source;
  try {
    source = JSON.parse(raw)?.espo;
  } catch {
    return;
  }
  if (source?.kind !== 'espo-lead-v1' || source.system !== 'direct-lead-sheet-v1') return;
  const expected = ['Name', 'Phone', 'Email', 'Source', 'Country', 'Address', 'Last Qualification'];
  const { header, row } = source.raw ?? {};
  if (
    !Array.isArray(header) ||
    !Array.isArray(row) ||
    header.length !== expected.length ||
    row.length !== expected.length ||
    !expected.every((name, i) => header[i] === name && typeof row[i] === 'string')
  )
    return;
  return { address: (row[5] as string).trim(), qualification: (row[6] as string).trim() };
}

// The first export remains immutable. Apply only a contiguous series of changes
// to the same lead and columns. Also used by the importer to verify each step.
type EspoClaim = {
  kind: 'espo-lead-v1';
  id: string;
  system: string;
  fingerprint: string;
  raw: { header: string[]; row: string[] };
  mapped: Record<string, string>;
};
type Superseded = { key: string; level: number; text: string; revision: number };
export function replayEspoUpdates(
  original: EspoClaim,
  updates: unknown,
  verify?: (claim: EspoClaim) => boolean,
) {
  const validHash = (value: unknown) => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
  const validRow = (v: unknown): v is string[] =>
    Array.isArray(v) && v.length <= 256 && v.every((x) => typeof x === 'string');
  const { header, row } = original.raw;
  const idIndex = header.indexOf('id');
  if (
    original.kind !== 'espo-lead-v1' ||
    !original.system ||
    !original.id ||
    original.system === 'direct-lead-sheet-v1' ||
    !validHash(original.fingerprint) ||
    !validRow(header) ||
    !validRow(row) ||
    header.length !== row.length ||
    idIndex < 0 ||
    row[idIndex] !== original.id ||
    !Array.isArray(updates) ||
    !updates.length ||
    updates.length > 256
  )
    throw Error('Invalid Espo history');
  let latest = original;
  const previous: Superseded[] = [];
  for (const [index, update] of updates.entries()) {
    if (
      !update ||
      update.from !== latest.fingerprint ||
      !validHash(update.fingerprint) ||
      !Array.isArray(update.changes) ||
      !update.changes.length ||
      update.changes.length > header.length ||
      !update.mapped ||
      typeof update.mapped !== 'object' ||
      Array.isArray(update.mapped)
    )
      throw Error('Invalid Espo revision');
    const next = [...latest.raw.row];
    let last = -1;
    for (const edit of update.changes) {
      if (!Array.isArray(edit) || edit.length !== 2) throw Error('Invalid Espo edit');
      const [column, value] = edit;
      if (
        !Number.isInteger(column) ||
        column <= last ||
        column >= header.length ||
        column === idIndex ||
        typeof value !== 'string' ||
        next[column] === value
      )
        throw Error('Invalid Espo field');
      const prior = importedFollowUps([
        { key: `espo-${column}`, label: header[column], value: next[column] },
      ])[0];
      if (prior) previous.push({ ...prior, revision: index + 1 });
      next[column] = value;
      last = column;
    }
    latest = {
      ...original,
      raw: { header, row: next },
      fingerprint: update.fingerprint,
      mapped: update.mapped,
    };
    if (verify && !verify(latest)) throw Error('Unverified Espo change');
  }
  return { latest, previous: previous.reverse(), revision: updates.length };
}

export function espoReview(raw: string) {
  const original = espoFields(raw);
  const result = {
    fields: original,
    followUps: importedFollowUps(original),
    previous: [] as Superseded[],
    revision: 0,
    unavailable: false,
  };
  if (!original.length) return result;
  const details = JSON.parse(raw);
  if (!Object.hasOwn(details, 'espoUpdates')) return result;
  try {
    const { latest, previous, revision } = replayEspoUpdates(details.espo, details.espoUpdates);
    const fields = fieldsFromClaim(latest);
    return { fields, followUps: importedFollowUps(fields), previous, revision, unavailable: false };
  } catch {
    // Do not silently present a superseded response as current.
    return { fields: [] as typeof original, followUps: [], previous: [], revision: 0, unavailable: true };
  }
}
