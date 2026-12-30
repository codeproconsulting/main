import { useState } from 'react';
import { publicationLabel, articleAddress, libraryQuery } from './publication';
import { useStaffDate } from './display-timezone';
import { data, Form, Link, useActionData, useLoaderData, useNavigation } from 'react-router';
import type { ActionFunctionArgs, LoaderFunctionArgs } from 'react-router';
import { Plus, ArrowUpRight } from 'lucide-react';
import { requireStaff, sameOrigin } from './auth.server';
import { postsFor } from './content.server';
import { boundedBody } from '~/lib/request-body.server';
import { bulkArchiveArticles } from './article-bulk-archive.server';
import { canEditContent, canPublish } from './domain';
import { allow } from './crm.server';
import { Badge, Empty, PageHeading } from './ui';
export async function loader({ request }: LoaderFunctionArgs) {
  const staff = await requireStaff(request),
    result = await postsFor(staff, new URL(request.url).searchParams),
    current = await requireStaff(request);
  allow(current.active && current.$id === staff.$id && canEditContent(current));
  return data(
    { ...result, bulkArchive: process.env.CRM_ARTICLE_BULK_ARCHIVE_ENABLED === 'true' && canPublish(current) },
    { headers: { 'Cache-Control': 'private, no-store' } },
  );
}
export async function action({ request }: ActionFunctionArgs) {
  const staff = await requireStaff(request);
  sameOrigin(request);
  try {
    if (!/^application\/x-www-form-urlencoded(?:\s*;|$)/i.test(request.headers.get('Content-Type') || ''))
      throw new Response('Expected form data.', { status: 415 });
    const raw = await (await boundedBody(request, 4096, 'Bulk archive')).text(),
      form = new URLSearchParams(raw),
      values = form.getAll('article');
    if (values.some((value) => typeof value !== 'string')) throw new Response('Invalid selection.', { status: 400 });
    const entries = values.map((value) => {
      const [id, version, ...rest] = (value as string).split(':');
      if (rest.length || !/^([1-9][0-9]*)$/.test(version || ''))
        throw new Response('Invalid selection.', { status: 400 });
      return { id, version: Number(version) };
    });
    return data(await bulkArchiveArticles(staff, entries, () => requireStaff(request)), {
      headers: { 'Cache-Control': 'private, no-store' },
    });
  } catch (error) {
    if (error instanceof Response)
      return data(
        { error: await error.text() },
        { status: error.status, headers: { 'Cache-Control': 'private, no-store' } },
      );
    return data(
      { error: 'Archive outcome could not be confirmed. Check each article before retrying.' },
      { status: 503, headers: { 'Cache-Control': 'private, no-store' } },
    );
  }
}
const archiveOutcomes = {
  archived: 'Archived',
  unchanged: 'Already archived',
  conflict: 'Changed since selection. Open the latest version.',
  'not-found': 'Article no longer available',
  denied: 'Permission changed. Refresh the library.',
  unconfirmed: 'Save unconfirmed. Ask an administrator to check before retrying.',
  'not-attempted': 'Skipped after an earlier error',
};
export default function Blogs() {
  const { search, author, status, section, page, discovery } = useLoaderData<typeof loader>();
  const query = discovery ? libraryQuery({ search, author, status, section, page }) : '';
  return <ArticleQueue key={query} query={query} />;
}

function ArticleQueue({ query }: { query: string }) {
  const displayDate = useStaffDate();
  const {
    documents: posts,
    total,
    discovery,
    page,
    hasMore,
    search,
    status,
    section,
    author,
    bulkArchive,
  } = useLoaderData<typeof loader>();
  const result = useActionData<typeof action>(),
    navigation = useNavigation();
  const busy = navigation.state !== 'idle',
    filtered = !!(search || author || status || section);
  const context = query ? '?' + new URLSearchParams({ library: query }) : '';
  const pageUrl = (next: number) => '/admin/blogs?' + libraryQuery({ search, status, section, author, page: next });
  const [chosen, setChosen] = useState<string[]>([]);
  const [submitted, setSubmitted] = useState<Map<string, string>>(new Map());
  const [review, setReview] = useState(false);
  const selected = bulkArchive
    ? posts.filter((p) => p.status !== 'archived' && chosen.includes(p.$id + ':' + p.version))
    : [];
  const stale = selected.length !== chosen.length;
  const [lastResult, setLastResult] = useState(result);
  if (result !== lastResult) {
    setLastResult(result);
    setChosen([]);
    setReview(false);
  }
  function reset() {
    setChosen([]);
    setReview(false);
  }
  return (
    <>
      <PageHeading
        eyebrow="PUBLISHING"
        title="Blog studio"
        description="Find an article, review its history or start a draft."
      >
        <Link className="crm-button secondary" to="/admin/media">
          Media library
        </Link>
        <Link className="crm-button" to={'/admin/blogs/new' + context}>
          <Plus size={17} />
          New article
        </Link>
      </PageHeading>
      <section className="crm-panel studio-library">
        <div className="crm-panel-heading">
          <h2>
            Content library <span className="crm-muted">({total})</span>
          </h2>
          <span className="crm-muted">
            {discovery ? 'Page ' + page + ' of ' + Math.max(1, Math.ceil(total / 25)) : 'Up to 100 recent articles'}
          </span>
        </div>
        {discovery && (
          <Form method="get" className="studio-filters" onSubmit={reset}>
            <label>
              Title
              <input
                name="search"
                type="search"
                aria-label="Search article titles"
                placeholder="3+ characters"
                minLength={3}
                maxLength={100}
                defaultValue={search}
              />
            </label>
            <label>
              Status
              <select name="status" aria-label="Filter by publication status" defaultValue={status}>
                <option value="">All statuses</option>
                {['draft', 'review', 'scheduled', 'published', 'archived'].map((v) => (
                  <option value={v} key={v}>
                    {v[0].toUpperCase() + v.slice(1)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Section
              <select name="section" aria-label="Filter by website section" defaultValue={section}>
                <option value="">All sections</option>
                {['education', 'immigration', 'general'].map((v) => (
                  <option value={v} key={v}>
                    {v[0].toUpperCase() + v.slice(1)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Author
              <input
                name="author"
                aria-label="Filter by exact author"
                placeholder="Exact name"
                maxLength={200}
                defaultValue={author}
              />
            </label>
            <div className="studio-actions">
              <button className="crm-button secondary" disabled={busy}>
                Apply filters
              </button>
              {filtered && <Link to="/admin/blogs">Clear filters</Link>}
            </div>
          </Form>
        )}
        {result && 'error' in result && (
          <p className="crm-alert" role="alert">
            {result.error}
          </p>
        )}
        {result && 'results' in result && (
          <section className="studio-block" aria-label="Archive results" role="status">
            <h3>Archive results</h3>
            <ul>
              {result.results.map((item, i) => (
                <li key={item.id}>
                  <strong>
                    {submitted.get(item.id) || posts.find((p) => p.$id === item.id)?.title || 'Selection ' + (i + 1)}
                  </strong>{' '}
                  · {archiveOutcomes[item.status]}
                </li>
              ))}
            </ul>
          </section>
        )}
        {bulkArchive && chosen.length > 0 && (
          <Form
            method="post"
            className="studio-block studio-selection"
            onSubmit={(event) => {
              if (!review || stale || busy || !selected.length) {
                event.preventDefault();
                return;
              }
              setSubmitted(new Map(selected.map((p) => [p.$id, p.title])));
            }}
          >
            <div className="studio-actions">
              <strong role="status">{selected.length} selected on this page · 20 maximum</strong>
              {!review && !stale && (
                <button type="button" className="crm-button" disabled={busy} onClick={() => setReview(true)}>
                  Review archive
                </button>
              )}
              <button className="crm-button secondary" type="button" disabled={busy} onClick={reset}>
                Clear selection
              </button>
            </div>
            {stale && <p role="alert">The list changed. Clear the selection and review the latest versions.</p>}
            {review && !stale && (
              <section aria-label="Review selected articles">
                <p>
                  Published articles will leave the public list. Scheduled articles will stop waiting for publication.
                  Each article is checked separately.
                </p>
                <ul>
                  {selected.map((p) => (
                    <li key={p.$id}>
                      <input type="hidden" name="article" value={p.$id + ':' + p.version} />
                      {p.title} · {p.status} · v{p.version}
                    </li>
                  ))}
                </ul>
                <div className="studio-actions">
                  <button type="submit" className="crm-button" disabled={busy}>
                    {busy
                      ? 'Archiving…'
                      : 'Archive ' + selected.length + (selected.length === 1 ? ' article' : ' articles')}
                  </button>
                  <button
                    type="button"
                    className="crm-button secondary"
                    disabled={busy}
                    onClick={() => setReview(false)}
                  >
                    Cancel
                  </button>
                </div>
              </section>
            )}
          </Form>
        )}
        {posts.length > 0 ? (
          <div className="crm-table-wrap">
            <table className="crm-table studio-table">
              <thead>
                <tr>
                  {bulkArchive && <th scope="col">Select</th>}
                  <th scope="col">Article</th>
                  <th scope="col">State</th>
                  <th scope="col">Author</th>
                  <th scope="col">Publication</th>
                  <th scope="col">Versions</th>
                </tr>
              </thead>
              <tbody>
                {posts.map((p) => {
                  const key = p.$id + ':' + p.version,
                    checked = chosen.includes(key),
                    prefix = '/admin/blogs/' + p.$id;
                  return (
                    <tr id={'post-' + p.$id} key={p.$id} data-selected={checked}>
                      {bulkArchive && (
                        <td className="studio-check">
                          {p.status !== 'archived' && (
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={busy || review || stale || (!checked && selected.length >= 20)}
                              onChange={() =>
                                setChosen((prev) =>
                                  checked ? prev.filter((v) => v !== key) : prev.length < 20 ? [...prev, key] : prev,
                                )
                              }
                              aria-label={'Select ' + p.title}
                            />
                          )}
                        </td>
                      )}
                      <td className="studio-title">
                        <Link to={prefix + '/edit' + context}>
                          <strong>{p.title}</strong>
                        </Link>
                        <small>{articleAddress(p.section, p.slug)}</small>
                        {p.$updatedAt && <small>Edited {displayDate(p.$updatedAt)}</small>}
                      </td>
                      <td>
                        <Badge tone={'studio-'+p.status}>{p.status}</Badge>
                      </td>
                      <td>{p.author || 'Author unspecified'}</td>
                      <td>{publicationLabel(p.status, p.publishedAt, displayDate)}</td>
                      <td>
                        <Link
                          className="studio-history-link"
                          to={prefix + '/history' + context}
                          aria-label={'History of ' + p.title}
                        >
                          History <ArrowUpRight aria-hidden size={15} />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty title={page > 1 ? 'No articles on this page' : filtered ? 'No matching articles' : 'No articles yet'}>
            {page > 1
              ? 'Go back to an earlier page.'
              : filtered
                ? 'Clear a filter or try another title.'
                : 'Start with a private draft.'}
          </Empty>
        )}
        {discovery && (page > 1 || hasMore) && (
          <nav className="studio-actions studio-block" aria-label="Article pages">
            {page > 1 && <Link to={pageUrl(page - 1)}>Previous</Link>}
            {hasMore && <Link to={pageUrl(page + 1)}>Next</Link>}
          </nav>
        )}
      </section>
    </>
  );
}
