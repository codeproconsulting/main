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

// Carry filters through the editor, history and save redirects without accepting a return URL.
export function libraryQuery(filters: {
  search?: string;
  author?: string;
  section?: string;
  status?: string;
  page?: number;
}) {
  const query = new URLSearchParams();
  const { search, author, status, section, page } = filters;
  if (search && search.trim().length >= 3 && search.length <= 100 && !/[\u0000-\u001f\u007f]/.test(search))
    query.set('search', search.trim());
  if (author && author.length <= 200 && !/[\u0000-\u001f\u007f]/.test(author)) query.set('author', author.trim());
  if (status && ['draft', 'review', 'published', 'scheduled', 'archived'].includes(status)) query.set('status', status);
  if (section && ['education', 'immigration', 'general'].includes(section)) query.set('section', section);
  if (page && Number.isSafeInteger(page) && page > 1 && page <= 10000) query.set('page', String(page));
  return query.toString();
}

export function libraryContext(search: URLSearchParams) {
  const params = new URLSearchParams(search.get('library') || '');
  const value = libraryQuery({ ...Object.fromEntries(params), page: Number(params.get('page')) });
  return {
    back: '/admin/blogs' + (value ? '?' + value : ''),
    query: value ? new URLSearchParams({ library: value }).toString() : '',
  };
}

export function articleAddress(section: string, slug: string) {
  return section === 'general' ? 'General · ' + (slug || 'Choose a slug') : '/' + section + '/blog/' + (slug || '…');
}
