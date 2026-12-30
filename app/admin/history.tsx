import { Form, Link, data, redirect, useLoaderData, useActionData } from 'react-router';
import type { ActionFunctionArgs, LoaderFunctionArgs } from 'react-router';
import { useStaffDate } from './display-timezone';
import { requireStaff, sameOrigin } from './auth.server';
import { articleHistoryPage, articleRevisionReview } from './article-review.server';
import sanitizeHtml from 'sanitize-html';
import { postFor, restorePost, protectedPublication } from './content.server';
import { allow, UnconfirmedMutation } from './crm.server';
import { canEditContent, canPublish } from './domain';
import { ActionError, Back, Empty, PageHeading, Submit } from './ui';
import { libraryContext, articleAddress, publicationLabel } from './publication';
import { boundedBody } from '~/lib/request-body.server';

const headers = { 'Cache-Control': 'private, no-store' };
export async function loader({ request, params }: LoaderFunctionArgs) {
  const staff = await requireStaff(request);
  const query = new URL(request.url).searchParams;
  const post = await postFor(staff, params.id!);
  const list = await articleHistoryPage(post, query.get('page'));
  const requested = query.get('revision');
  const selected = requested ? list.revisions.find((row) => row.id === requested) : list.revisions[0];
  let preview: Awaited<ReturnType<typeof articleRevisionReview>> | undefined;
  if (selected) {
    try {
      preview = await articleRevisionReview(post, selected.id, staff);
    } catch (error) {
      if (!(error instanceof Response) || ![400, 404, 409].includes(error.status)) throw error;
    }
  }
  const current = await requireStaff(request);
  allow(current.active && current.$id === staff.$id && canEditContent(current));
  const review = preview?.review && selected?.version === preview.version ? preview.review : undefined;
  return data(
    {
      post: {
        id: post.$id,
        title: post.title,
        status: post.status,
        version: post.version,
        section: post.section,
        slug: post.slug,
        publishedAt: post.publishedAt,
        body: post.body,
        reader: readerPreview(post.body),
      },
      list,
      selected,
      missing: !!requested && !selected,
      context: libraryContext(query),
      snapshot: review && preview ? { review, body: preview.source, reader: readerPreview(preview.source) } : undefined,
      restorable: (!protectedPublication(post) || canPublish(current)) && !!review?.canRestore,
    },
    { headers },
  );
}

export async function action({ request, params }: ActionFunctionArgs) {
  const staff = await requireStaff(request);
  sameOrigin(request);
  try {
    if (!/^application\/x-www-form-urlencoded(?:\s*;|$)/i.test(request.headers.get('Content-Type') || ''))
      throw new Response('Expected a revision form.', { status: 415 });
    const form = new URLSearchParams(await (await boundedBody(request, 2048, 'Article restore')).text());
    const fields = ['revisionId', 'version', 'restoreEditorial', 'restoreSocial', 'restoreCanonical', 'confirm'];
    if (
      [...form.keys()].some((key) => !fields.includes(key)) ||
      fields.some((key) => form.getAll(key).length !== 1) ||
      fields.slice(2, 5).some((key) => !['true', 'false'].includes(form.get(key)!)) ||
      form.get('confirm') !== 'restore'
    )
      throw new Response('Review the revision and confirm this restore.', { status: 400 });
    await restorePost(
      staff,
      params.id!,
      form.get('revisionId')!,
      form.get('version')!,
      form.get('restoreEditorial') === 'true',
      form.get('restoreSocial') === 'true',
      form.get('restoreCanonical') === 'true',
      () => requireStaff(request),
    );
    const context = libraryContext(new URL(request.url).searchParams);
    return redirect(
      '/admin/blogs/' + params.id + '/edit?saved=1&restored=1' + (context.query ? '&' + context.query : ''),
      { headers },
    );
  } catch (error) {
    if (error instanceof Response && !(error instanceof UnconfirmedMutation) && error.status < 500) {
      if (![400, 404, 409, 413, 415].includes(error.status)) throw error;
      return data({ error: await error.text(), blocked: true }, { status: error.status, headers });
    }
    return data(
      {
        error:
          'Restore could not be confirmed. Ask an administrator to check this article and the activity log before retrying.',
        blocked: true,
      },
      { status: 503, headers },
    );
  }
}

export default function History() {
  const { post, list, selected, missing, context, snapshot, restorable } = useLoaderData<typeof loader>();
  const result = useActionData<typeof action>(),
    displayDate = useStaffDate();
  const editor = '/admin/blogs/' + post.id + '/edit' + (context.query ? '?' + context.query : '');
  const link = (page: number, id?: string) => {
    const q = new URLSearchParams(context.query);
    q.set('page', String(page));
    if (id) q.set('revision', id);
    return '?' + q + '#comparison';
  };
  const review = snapshot?.review;
  const count = (review?.fields.filter((field) => field.changed).length || 0) + Number(!!review?.bodyChanged);
  return (
    <>
      <Back to={editor}>Back to article</Back>
      <PageHeading eyebrow="BLOG STUDIO" title="Revision history" description={post.title}>
        <Link className="crm-button secondary" to={context.back}>
          Content library
        </Link>
      </PageHeading>
      <section className="crm-panel studio-block studio-current">
        <h2>Current version {post.version}</h2>
        <p>
          {publicationLabel(post.status, post.publishedAt, displayDate)} · {articleAddress(post.section, post.slug)}
        </p>
      </section>
      <ActionError error={result?.error} />
      {!list.revisions.length && !missing && list.page === 1 ? (
        <Empty title="No earlier revisions">A snapshot is saved before an article changes.</Empty>
      ) : (
        <div className="studio-history">
          <nav className="crm-panel studio-versions" aria-label="Earlier versions">
            <h2>Saved versions ({list.total})</h2>
            {list.revisions.map((row) => (
              <Link
                key={row.id}
                to={link(list.page, row.id)}
                aria-current={selected?.id === row.id ? 'true' : undefined}
              >
                <strong>Version {row.version}</strong>
                <span>{displayDate(row.createdAt)}</span>
                {row.savedBy && <small>Saved before a change by {row.savedBy}</small>}
              </Link>
            ))}
            <div className="studio-actions">
              {list.page > 1 && <Link to={link(list.page - 1)}>Previous</Link>}
              {list.hasMore && <Link to={link(list.page + 1)}>Next</Link>}
            </div>
          </nav>
          <section id="comparison" className="crm-panel studio-block studio-comparison" tabIndex={-1}>
            {!selected ? (
              <p role="alert">This revision is no longer on this page. Select a saved version.</p>
            ) : !review || !snapshot ? (
              <p role="alert">Version {selected.version} cannot be restored. Its content or metadata needs review.</p>
            ) : (
              <>
                <h2>
                  Compare v{post.version} with v{selected.version}
                </h2>
                <p>
                  {displayDate(selected.createdAt)} ·{' '}
                  {count ? count + ' changed ' + (count === 1 ? 'field' : 'fields') : 'No content changes'}
                </p>
                <p>
                  The URL, section, status and publication time stay as they are. Restoring creates version{' '}
                  {post.version + 1}.
                </p>
                <ul className="studio-options">
                  <li>Tags and featured setting · {review.options.editorial ? 'Use revision' : 'Keep current'}</li>
                  <li>Social sharing · {review.options.social ? 'Use revision' : 'Keep current'}</li>
                  <li>Canonical URL · {review.options.canonical ? 'Use revision' : 'Keep current'}</li>
                </ul>
                <div className="studio-fields">
                  <div className="studio-columns">
                    <strong>Current · v{post.version}</strong>
                    <strong>Revision · v{selected.version}</strong>
                  </div>
                  {review.fields
                    .filter((field) => field.changed)
                    .map((field) => (
                      <div key={field.label} data-changed="true">
                        <h3>{field.label}</h3>
                        <div className="studio-columns">
                          <p>{field.current || 'Not set'}</p>
                          <p>{field.previous || 'Not set'}</p>
                        </div>
                      </div>
                    ))}
                  {!review.fields.some((field) => field.changed) && <p>No metadata changes</p>}
                </div>
                {review.fields.some((field) => !field.changed) && (
                  <details>
                    <summary>Unchanged fields ({review.fields.filter((field) => !field.changed).length})</summary>
                    {review.fields
                      .filter((field) => !field.changed)
                      .map((field) => (
                        <p key={field.label}>
                          <strong>{field.label}</strong> · {field.current || 'Not set'}
                        </p>
                      ))}
                  </details>
                )}
                <h3>Article body · {review.bodyChanged ? 'Changes' : 'Unchanged'}</h3>
                {review.sanitized && (
                  <p role="status" className="crm-alert">
                    Unsupported markup was removed. The preview shows the cleaned content that will be saved.
                  </p>
                )}
                <div className="studio-columns">
                  {[
                    [post.version, post.body, post.reader],
                    [selected.version, snapshot.body, snapshot.reader],
                  ].map(([version, source, reader]) => (
                    <section className="studio-body" key={version}>
                      <strong>Version {version}</strong>
                      <div
                        className="crm-article-preview studio-reader"
                        role="region"
                        tabIndex={0}
                        aria-label={'Preview version ' + version}
                        dangerouslySetInnerHTML={{ __html: String(reader) }}
                      />
                      <details>
                        <summary>Sanitized source</summary>
                        <pre>{source || 'Empty'}</pre>
                      </details>
                    </section>
                  ))}
                </div>
                <p className="crm-muted">External images, links and videos are disabled in this comparison.</p>
                {!restorable ? (
                  <p>A publisher must restore this {post.status} article.</p>
                ) : (
                  !result?.blocked &&
                  count > 0 && (
                    <Form method="post" key={selected.id + ':' + post.version} className="studio-restore">
                      <input name="restoreCanonical" type="hidden" value={String(review.options.canonical)} />
                      <input name="restoreSocial" type="hidden" value={String(review.options.social)} />
                      <input name="restoreEditorial" type="hidden" value={String(review.options.editorial)} />
                      <input name="revisionId" type="hidden" value={selected.id} />
                      <input name="version" type="hidden" value={post.version} />
                      <label>
                        <input type="checkbox" required name="confirm" value="restore" /> I reviewed version{' '}
                        {selected.version} and want to replace the current content.
                        {post.status === 'published' ? ' This changes a published article immediately.' : ''}
                      </label>
                      <Submit>Restore version {selected.version}</Submit>
                    </Form>
                  )
                )}
              </>
            )}
          </section>
        </div>
      )}
    </>
  );
}

function readerPreview(html: string) {
  const source = sanitizeHtml(html, {
    allowedTags: [
      'p',
      'h1',
      'h2',
      'h3',
      'h4',
      'h5',
      'h6',
      'br',
      'ul',
      'ol',
      'li',
      'strong',
      'b',
      'i',
      'em',
      'blockquote',
      'table',
      'thead',
      'tbody',
      'tr',
      'td',
      'th',
      'pre',
      'code',
      'figure',
      'figcaption',
      'img',
    ],
    allowedAttributes: { img: ['alt'], th: ['colspan', 'rowspan'], td: ['colspan', 'rowspan'] },
  });
  return source || '<p>Empty</p>';
}
