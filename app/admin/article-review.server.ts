import { getDocument, listDocuments, query, AppwriteError } from '~/lib/appwrite.server';
import {
  articleRestorePlan,
  articleCanonical,
  articleFeatured,
  articleImageDetails,
  articleSocial,
  articleTags,
  protectedPublication,
  safeArticle,
  type ArticleSnapshot,
} from './content.server';
import { canPublish, type Staff, type Post } from './domain';
import { mobileArticleBlocks } from './mobile-article-blocks.server';
import { allow, queuePage } from './crm.server';

export const revisionOptions = () => ({
  editorial: process.env.CRM_ARTICLE_REVISION_METADATA_ENABLED === 'true',
  social: process.env.CRM_ARTICLE_REVISION_SOCIAL_ENABLED === 'true',
  canonical: process.env.CRM_ARTICLE_REVISION_CANONICAL_ENABLED === 'true',
});

export async function articleHistoryPage(post: Post, pageValue: string | null) {
  const page = queuePage(pageValue),
    size = 25;
  const rows = await listDocuments<{ $id: string; $createdAt: string; version: number; actor: string }>('revisions', [
    query('select', undefined, ['$id', '$createdAt', 'version', 'actor']),
    query('equal', 'postId', [post.$id]),
    query('orderDesc', '$createdAt'),
    query('orderDesc', '$id'),
    query('limit', undefined, [size]),
    query('offset', undefined, [(page - 1) * size]),
  ]);
  if (rows.documents.length > size) throw new Response('Revisions could not be paged safely.', { status: 503 });
  const ids = [
    ...new Set(
      rows.documents.map((row) => row.actor).filter((id) => id && /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(id)),
    ),
  ];
  // Snapshot.actor is the staff member who saved the next change, not necessarily the article's author.
  const names = new Map<string, string>();
  if (ids.length) {
    const people = await listDocuments<Pick<Staff, '$id' | 'name'>>('staff', [
      query('select', undefined, ['$id', 'name']),
      query('equal', '$id', ids),
      query('limit', undefined, [ids.length]),
    ]);
    for (const person of people.documents) if (ids.includes(person.$id)) names.set(person.$id, person.name);
  }
  return {
    version: post.version,
    page,
    total: rows.total,
    hasMore: page < 10000 && page * size < rows.total,
    revisions: rows.documents.map((row) => ({
      id: row.$id,
      createdAt: row.$createdAt,
      version: row.version,
      ...(names.has(row.actor) ? { savedBy: names.get(row.actor) } : {}),
    })),
  };
}

type ReviewField = { label: string; current: string; previous: string; changed: boolean };
function comparison(post: Post, revision: ArticleSnapshot, actor: Staff) {
  const { changes, sanitized } = articleRestorePlan(post, revision);
  const proposed = { ...post, ...changes };
  const values: ReviewField[] = [];
  const compare = (label: string, before: string, after: string) => {
    values.push({ label, current: before || '', previous: after || '', changed: (before || '') !== (after || '') });
  };
  for (const [key, label] of [
    ['title', 'Title'],
    ['author', 'Author'],
    ['excerpt', 'Excerpt'],
    ['image', 'Cover URL'],
    ['metaTitle', 'Search title'],
    ['metaDescription', 'Search description'],
  ] as const)
    compare(label, post[key], proposed[key]);
  const currentImage = articleImageDetails(post),
    nextImage = articleImageDetails(proposed);
  compare('Cover description', currentImage.alt, nextImage.alt);
  compare('Cover caption', currentImage.caption, nextImage.caption);
  const options = revisionOptions();
  if (options.editorial) {
    const tags = (source: Post) =>
      articleTags(source)
        .map((tag) => tag.name + (tag.slug ? ' (' + tag.slug + ' · ' + tag.visibility + ')' : ''))
        .join(', ');
    const featured = (source: Post) =>
      ({ true: 'Yes', false: 'No', null: 'Default' })[String(articleFeatured(source))]!;
    compare('Tags', tags(post), tags(proposed));
    compare('Featured', featured(post), featured(proposed));
  }
  if (options.social) {
    const before = articleSocial(post),
      after = articleSocial(proposed);
    for (const key of Object.keys(before) as (keyof typeof before)[])
      compare(key.replace('og_', 'Open Graph ').replace('twitter_', 'Twitter '), before[key], after[key]);
  }
  if (options.canonical) compare('Canonical URL', articleCanonical(post), articleCanonical(proposed));
  return {
    fields: values,
    bodyChanged: post.body !== changes.body,
    sanitized,
    canRestore: !protectedPublication(post) || canPublish(actor),
    options,
  };
}

export async function articleRevisionReview(post: Post, id: string, actor: Staff) {
  if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(id)) throw new Response('Invalid revision ID.', { status: 400 });
  const revision = await getDocument<ArticleSnapshot>('revisions', id).catch((error) => {
    if (error instanceof AppwriteError && error.status === 404)
      throw new Response('Revision not found.', { status: 404 });
    throw error;
  });
  allow(revision.postId === post.$id);
  let old: Post;
  try {
    old = JSON.parse(revision.payload);
  } catch {
    throw new Response('Revision needs review.', { status: 409 });
  }
  if (
    !old ||
    (old.$id !== undefined && old.$id !== post.$id) ||
    (old.version !== undefined && old.version !== revision.version) ||
    typeof old.body !== 'string' ||
    old.body.length > 500000 ||
    typeof old.title !== 'string' ||
    old.title.length > 300
  )
    throw new Response('Revision needs review.', { status: 409 });
  const options = revisionOptions();
  // Older Staff clients consume these allowlisted properties. Never include the source document.
  const metadata: {
    editorial?: { tags: ReturnType<typeof articleTags>; featured: boolean | null };
    editorialError?: true;
    social?: ReturnType<typeof articleSocial>;
    socialError?: true;
    canonical?: string;
    canonicalError?: true;
  } = {};
  if (options.editorial)
    try {
      metadata.editorial = { tags: articleTags(old), featured: articleFeatured(old) };
    } catch {
      metadata.editorialError = true;
    }
  if (options.social)
    try {
      metadata.social = articleSocial(old);
    } catch {
      metadata.socialError = true;
    }
  if (options.canonical)
    try {
      metadata.canonical = articleCanonical(old);
    } catch {
      metadata.canonicalError = true;
    }
  let review: ReturnType<typeof comparison> | undefined;
  try {
    review = comparison(post, revision, actor);
  } catch (error) {
    if (!(error instanceof Response) || ![400, 409].includes(error.status)) throw error;
  }
  const source = safeArticle(old.body);
  return {
    currentVersion: post.version,
    version: revision.version,
    title: old.title,
    bodyVersion: 1,
    source,
    body: mobileArticleBlocks(source),
    ...metadata,
    review,
    ...(!review ? { reviewBlocked: true } : {}),
  };
}
