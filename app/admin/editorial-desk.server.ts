import { listDocuments, query } from '~/lib/appwrite.server';
import { allow } from './crm.server';
import { canEditContent, canPublish, type Post, type Staff } from './domain';

const statuses = ['review', 'scheduled', 'draft', 'published', 'archived'] as const;
type Queue = (typeof statuses)[number];
type Article = Pick<Post, '$id' | 'title' | 'status' | 'version' | 'publishedAt' | 'author' | 'section'>;
type Clip = {
  id: string;
  title: string;
  status: Queue;
  version: number;
  author: string;
  section: string;
  date: string;
};
type Group = { status: Queue; count: number; items: Clip[] };
const selected = ['$id', 'title', 'version', 'author', 'publishedAt', 'status', 'section', '$updatedAt'];

async function queue(status: Queue): Promise<Group> {
  const scheduled = status === 'scheduled';
  const show = status === 'review' || scheduled || status === 'draft';
  const size = show ? 3 : 1;
  const page = await listDocuments<Article>('posts', [
    query('select', undefined, show ? selected : ['$id', 'status']),
    query('equal', 'status', [status]),
    ...(show
      ? [
          query(scheduled ? 'orderAsc' : 'orderDesc', scheduled ? 'publishedAt' : '$updatedAt'),
          query('orderAsc', '$id'),
        ]
      : []),
    query('limit', undefined, [size]),
  ]);
  if (
    !Number.isSafeInteger(page.total) ||
    page.total < 0 ||
    page.documents.length !== Math.min(page.total, size) ||
    page.documents.some(
      (item) => item.status !== status || !/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(item.$id || ''),
    ) ||
    new Set(page.documents.map((item) => item.$id)).size !== page.documents.length
  )
    throw new Response('The article queue changed. Refresh to check its count.', { status: 503 });
  return {
    status,
    count: page.total,
    items: show
      ? page.documents.map((item) => {
          if (!Number.isSafeInteger(item.version) || item.version < 1 || !item.title?.trim())
            throw new Response('Article details are unavailable.', { status: 503 });
          return {
            id: item.$id,
            title: item.title,
            version: item.version,
            author: item.author || '',
            section: item.section,
            status,
            date: scheduled ? item.publishedAt || '' : item.$updatedAt || '',
          };
        })
      : [],
  };
}

// Separate bounded queries cover the whole library. No document bodies, author directory or applicant data.
export async function editorialDesk(staff: Staff, refresh: () => Promise<Staff>, surface: 'web' | 'mobile') {
  allow(staff.active && canEditContent(staff));
  const [all, ...sections] = await Promise.allSettled([
    listDocuments<Pick<Post, '$id'>>('posts', [
      query('select', undefined, ['$id']),
      query('limit', undefined, [1]),
    ]),
    ...statuses.map(queue),
  ] as const);
  const current = await refresh();
  allow(
    current.active && current.$id === staff.$id && current.role === staff.role && canEditContent(current),
  );
  const total =
    all.status === 'fulfilled' && Number.isSafeInteger(all.value.total) && all.value.total >= 0
      ? all.value.total
      : null;
  const groups = sections.map((row, i) =>
    row.status === 'fulfilled' ? row.value : { status: statuses[i], count: null, items: [] as Clip[] },
  );
  const keys = groups.flatMap((group) => group.items.map((item) => item.id));
  const partial =
    total === null ||
    groups.some((group) => group.count === null) ||
    groups.reduce((sum, group) => sum + (group.count ?? 0), 0) !== total ||
    new Set(keys).size !== keys.length;
  return {
    asOf: new Date().toISOString(),
    total,
    groups,
    partial,
    publisher: canPublish(current),
    filters:
      surface === 'web'
        ? process.env.CRM_WEB_ARTICLE_DISCOVERY_ENABLED === 'true'
        : process.env.CRM_MOBILE_ARTICLE_FILTER_ENABLED === 'true',
  };
}
