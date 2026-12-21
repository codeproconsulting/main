// Default reporting periods follow the office calendar, independent of server and staff display settings.
export function officeToday(now = new Date()) {
  if (!Number.isFinite(now.getTime())) return '';
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Karachi',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const part = (type: string) => parts.find((item) => item.type === type)?.value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}

// The browser's datetime-local value is a wall clock. Parse it as Pakistan
// office time on the server, independent of the browser and server time zones.
export function officeDateTimeInput(value?: string) {
  if (!value) return '';
  if (!/(Z|[+-]\d\d:\d\d)$/.test(value)) return value;
  const instant = Date.parse(value);
  if (!Number.isFinite(instant)) return '';
  return new Date(instant + 5 * 3600000).toISOString().slice(0, -1).replace(/\.000$/, '').replace(/(T\d\d:\d\d):00$/, '$1');
}

export function officeDateTimeValue(value: string) {
  if (!value) return '';
  // Already issued forms can send an absolute instant.
  if (/(Z|[+-]\d\d:\d\d)$/.test(value)) return value;
  const parsed = /^(\d{4}-\d{2}-\d{2})T([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d)(\.\d{1,3})?)?$/.exec(value);
  if (!parsed || !Number.isFinite(Date.parse(value + 'Z')) ||
      new Date(value + 'Z').toISOString().slice(0, 10) !== parsed[1]) {
    throw new Response('Choose a valid date and time in Pakistan time.', {status: 400});
  }
  return value + '+05:00';
}

export function normalizeOfficeTime(form: FormData, name: string) {
  const value = form.get(name);
  if (typeof value === 'string' && value.trim()) form.set(name, officeDateTimeValue(value.trim()));
}
