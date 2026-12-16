// Display-only guidance and calendar validation shared with the staff app.
// The service checks current role, version and publication time before writing.
export function scheduledInstant(value: string) {
  const match = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)(?::(\d\d)(?:\.\d{1,3})?)?(Z|[+-](\d\d):(\d\d))$/.exec(
    value.trim(),
  );
  if (!match) return;
  const [, year, month, day, hour, minute, second, , offHour, offMinute] = match;
  const days = new Date(Date.UTC(Number(year), Number(month), 0)).getUTCDate();
  if (
    Number(year) < 1000 ||
    Number(month) < 1 ||
    Number(month) > 12 ||
    Number(day) < 1 ||
    Number(day) > days ||
    Number(hour) > 23 ||
    Number(minute) > 59 ||
    Number(second || 0) > 59 ||
    Number(offHour || 0) > 14 ||
    Number(offMinute || 0) > 59 ||
    (Number(offHour) === 14 && Number(offMinute) !== 0)
  )
    return;
  const time = Date.parse(value.trim());
  if (Number.isFinite(time)) return new Date(time).toISOString();
}
export function publicationEffect(current: string, next: string) {
  const live = current === 'published';
  switch (next) {
    case 'review':
      return live
        ? 'Remove from publication and send for editorial review.'
        : 'Keep private in the review queue until a publisher approves.';
    case 'scheduled':
      return live
        ? 'Withdraw the published version until the scheduled time.'
        : 'Keep private until the scheduled time and the next publishing run.';
    case 'published':
      return live
        ? 'Save changes to the published article.'
        : 'Mark published immediately in the CRM. Website visibility depends on the configured blog source.';
    case 'archived':
      return 'Remove from publication and retain the article in the archive.';
    case 'draft':
      return live ? 'Withdraw the article and return it to draft.' : 'Keep as a private draft.';
    default:
      return 'Choose a publication state.';
  }
}
export function editorialHints(fields: {
  title: string;
  excerpt: string;
  author: string;
  image: boolean;
  alt: boolean;
  metaTitle: string;
  metaDescription: string;
}) {
  const hints: string[] = [];
  if (!fields.title?.trim()) hints.push('Add a title.');
  if (!fields.author?.trim()) hints.push('Check the author credit.');
  if (!fields.image) hints.push('Consider a cover image.');
  else if (!fields.alt) hints.push('Check the cover description.');
  if (!fields.excerpt?.trim()) hints.push('Add an excerpt for article lists.');
  if (!fields.metaTitle?.trim()) hints.push('Search uses the article title.');
  if (!fields.metaDescription?.trim())
    hints.push(fields.excerpt?.trim() ? 'Search uses the excerpt.' : 'Add a search description.');
  return hints;
}

// A stored timestamp can outlive publication. Only describe the current state.
export function publicationLabel(status: string, value: string, display: (value: string) => string) {
  if (status === 'review') return 'Awaiting approval';
  if (status === 'archived') return 'Archived';
  if (status === 'draft') return 'Private draft';
  if (status !== 'scheduled' && status !== 'published') return 'Check status';
  if (!value || !Number.isFinite(Date.parse(value))) return 'Check publication date';
  return (status === 'scheduled' ? 'Scheduled for ' : 'Published ') + display(value);
}
