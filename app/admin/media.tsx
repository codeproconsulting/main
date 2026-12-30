import { useEffect, useRef, useState } from 'react';
import { Form, Link, data, useLoaderData, useActionData, useNavigation } from 'react-router';
import type { ActionFunctionArgs, LoaderFunctionArgs } from 'react-router';
import { requireStaff, sameOrigin } from './auth.server';
import { allow, field, queuePage, serialized, staffAccessLock } from './crm.server';
import { canEditContent, canPublish } from './domain';
import { listDocuments, query } from '~/lib/appwrite.server';
import { uploadMedia, setMobileMediaVisibility, mediaForm, type Media } from './media.server';
import { ActionError, Badge, Empty, PageHeading, Submit } from './ui';
import { ImageReview } from './article-media-picker';

export type LibraryImage = Pick<Media, '$id' | 'name' | 'alt' | 'caption' | 'mime' | 'published'>;
const headers = { 'Cache-Control': 'private, no-store' };

export async function loader({ request }: LoaderFunctionArgs) {
  const staff = await requireStaff(request);
  allow(staff.active && canEditContent(staff));
  const params = new URL(request.url).searchParams;
  const picker = params.has('picker');
  const page = queuePage(params.get('page')),
    size = 25;
  const visibility = picker ? 'public' : params.get('visibility') || 'all';
  if (!['all', 'public', 'private'].includes(visibility))
    throw new Response('Invalid visibility.', { status: 400 });
  const queries = [
    query('select', undefined, ['$id', 'name', 'alt', 'caption', 'mime', 'published']),
    query('orderDesc', '$createdAt'),
    query('orderDesc', '$id'),
    query('limit', undefined, [size]),
    query('offset', undefined, [(page - 1) * size]),
  ];
  if (visibility !== 'all') queries.unshift(query('equal', 'published', [visibility === 'public']));
  let origin = '',
    total = 0;
  let items: LibraryImage[] = [],
    error = '';
  try {
    const website = new URL(process.env.VITE_APP_URL || 'https://proconsulting.uk');
    if (
      website.protocol !== 'https:' ||
      website.username ||
      website.password ||
      website.pathname !== '/' ||
      website.search ||
      website.hash
    )
      throw new Response('Check the public website address.', { status: 503 });
    origin = website.origin;
    const result = await listDocuments<LibraryImage>('media', queries);
    if (
      !Number.isSafeInteger(result.total) ||
      result.total < 0 ||
      result.documents.length > size ||
      result.documents.some(
        (item) =>
          !/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(item.$id || '') ||
          typeof item.published !== 'boolean' ||
          (visibility !== 'all' && item.published !== (visibility === 'public')),
      )
    )
      throw new Response('Image library needs review.', { status: 503 });
    total = result.total;
    items = result.documents.map(({ $id, name, alt, caption, mime, published }) => ({
      $id,
      name,
      alt,
      caption,
      mime,
      published,
    }));
  } catch (cause) {
    if (!picker) throw cause;
    error = 'The image library is unavailable. Retry or enter an image address.';
  }
  const current = await requireStaff(request);
  allow(current.active && current.$id === staff.$id && canEditContent(current));
  return data(
    {
      publisher: canPublish(current),
      origin,
      items,
      error,
      visibility,
      total,
      page,
      hasMore: page < 10000 && page * size < total,
    },
    { headers },
  );
}

export async function action({ request }: ActionFunctionArgs) {
  const staff = await requireStaff(request);
  sameOrigin(request);
  allow(staff.active && canEditContent(staff));
  try {
    const form = await mediaForm(request),
      intent = field(form, 'intent');
    if (intent === 'visibility') {
      const id = field(form, 'id', 36),
        published = field(form, 'published'),
        expected = field(form, 'expected');
      if (
        !['true', 'false'].includes(published) ||
        !['true', 'false'].includes(expected) ||
        published === expected ||
        form.get('confirm') !== 'visibility'
      )
        throw new Response('Review the visibility change before saving.', { status: 400 });
      await setMobileMediaVisibility(staff, id, published === 'true', expected === 'true', () =>
        requireStaff(request),
      );
      return data(
        {
          id,
          error: '',
          notice:
            published === 'true'
              ? 'Image published. Anyone with its link can view it.'
              : 'Image made private. Check articles that used this image.',
          intent,
        },
        { headers },
      );
    }
    if (intent !== 'upload') throw new Response('Unknown media action.', { status: 400 });
    const file = form.get('file');
    if (!(file instanceof File) || !file.size) throw new Response('Choose an image.', { status: 400 });
    if (file.size > 5 * 1024 * 1024) throw new Response('Choose an image up to 5 MB.', { status: 413 });
    const saved = await serialized(staffAccessLock, async () => {
      const current = await requireStaff(request);
      allow(current.active && current.$id === staff.$id && canEditContent(current));
      return uploadMedia(current, file, String(form.get('alt') || ''), String(form.get('caption') || ''));
    });
    return data({ id: saved.$id, notice: 'Image uploaded privately.', intent, error: '' }, { headers });
  } catch (error) {
    if (error instanceof Response && error.status < 500) {
      if (![400, 404, 409, 413].includes(error.status)) throw error;
      return data({ error: await error.text(), uncertain: false }, { status: error.status, headers });
    }
    return data(
      {
        error:
          'Save unconfirmed. Ask an administrator to review the library and pending audit before trying again.',
        uncertain: true,
      },
      { status: 503, headers },
    );
  }
}

export default function MediaLibrary() {
  const { items, publisher, origin, visibility, total, page, hasMore } = useLoaderData<typeof loader>(),
    result = useActionData<typeof action>();
  const busy = useNavigation().state !== 'idle' || !!(result && 'uncertain' in result && result.uncertain);
  const form = useRef<HTMLFormElement>(null),
    [loaded, setLoaded] = useState<Record<string, boolean>>({}),
    [error, setError] = useState('');
  const [chosen, setChosen] = useState<File>(),
    [preview, setPreview] = useState('');
  useEffect(() => {
    if (!chosen) {
      setPreview('');
      return;
    }
    const url = URL.createObjectURL(chosen);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [chosen]);
  useEffect(() => {
    // Action data can arrive before the refreshed library contains the new card.
    if (busy || !result || !('id' in result)) return;
    if (result.intent === 'upload') {
      form.current?.reset();
      setChosen(undefined);
      setError('');
    }
    const frame = requestAnimationFrame(() => {
      (document.getElementById('media-' + result.id) ?? document.getElementById('media-notice'))?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [result, busy]);
  const mediaPage = (scope: string, position = 1) => {
    const query = new URLSearchParams();
    if (scope !== 'all') query.set('visibility', scope);
    if (position > 1) query.set('page', String(position));
    return '/admin/media' + (query.size ? '?' + query : '') + '#library';
  };
  return (
    <>
      <PageHeading
        eyebrow="BLOG STUDIO"
        title="Media library"
        description="New images are private. Only public images can be added from the article picker."
      >
        <Link className="crm-button secondary" to="/admin/blogs">
          Content library
        </Link>
      </PageHeading>
      <ActionError error={result?.error} />
      {result && 'notice' in result && (
        <p id="media-notice" tabIndex={-1} role="status" className="crm-success">
          {result.notice}
          {!items.some((item) => item.$id === result.id) && (
            <>
              {' '}
              <Link to={mediaPage('all')}>Show all images</Link>
            </>
          )}
        </p>
      )}
      <section className="crm-panel studio-block">
        <h2>Upload an image</h2>
        <Form method="post" ref={form} encType="multipart/form-data" className="studio-upload">
          <input type="hidden" name="intent" value="upload" />
          <fieldset disabled={busy} className="crm-form">
            <label>
              Image · JPEG, PNG or WebP, up to 5 MB
              <input
                type="file"
                name="file"
                accept="image/jpeg,image/png,image/webp"
                required
                onChange={(event) => {
                  const input = event.currentTarget,
                    file = input.files?.[0];
                  const issue =
                    file &&
                    (!file.size ||
                      file.size > 5 * 1024 * 1024 ||
                      !['image/jpeg', 'image/png', 'image/webp'].includes(file.type))
                      ? 'Choose a JPEG, PNG or WebP image up to 5 MB.'
                      : '';
                  input.setCustomValidity(issue);
                  setError(issue);
                  setChosen(issue ? undefined : file);
                }}
              />
            </label>
            {error && <p role="alert">{error}</p>}
            <label>
              Alternative text
              <input name="alt" required maxLength={300} placeholder="Describe what the image shows" />
            </label>
            <label>
              Caption (optional)
              <input name="caption" maxLength={1000} />
            </label>
            <Submit>Upload privately</Submit>
          </fieldset>
          {preview && (
            <figure className="studio-image">
              <div>
                <img src={preview} alt="Selected upload" />
              </div>
              <figcaption>{chosen?.name}</figcaption>
            </figure>
          )}
        </Form>
      </section>
      <div className="studio-actions studio-block" id="library">
        <h2>Images ({total})</h2>
        <nav className="studio-actions" aria-label="Image visibility">
          {['all', 'private', 'public'].map((scope) => (
            <Link
              key={scope}
              className={scope === visibility ? 'crm-button' : 'crm-button secondary'}
              aria-current={scope === visibility ? 'page' : undefined}
              to={mediaPage(scope)}
            >
              {scope === 'all' ? 'All images' : scope === 'public' ? 'Public' : 'Private'}
            </Link>
          ))}
        </nav>
      </div>
      {(page > 1 || hasMore) && (
        <nav aria-label="Image pages" className="crm-pagination">
          <span>Page {page}</span>
          {page > 1 && <Link to={mediaPage(visibility, page - 1)}>Previous images</Link>}
          {hasMore && <Link to={mediaPage(visibility, page + 1)}>Next images</Link>}
        </nav>
      )}
      {!items.length && (
        <Empty
          title={
            page > 1
              ? 'No images on this page'
              : visibility !== 'all'
                ? 'No matching images'
                : 'No images yet'
          }
        >
          {page > 1 ? (
            <Link to={mediaPage(visibility)}>Back to first page</Link>
          ) : visibility !== 'all' ? (
            'Choose a different visibility.'
          ) : (
            'Upload your first image above.'
          )}
        </Empty>
      )}
      <section className="studio-images" aria-label="Recent images">
        {items.map((item) => (
          <article
            className="crm-panel studio-block"
            key={item.$id + String(item.published)}
            id={'media-' + item.$id}
            tabIndex={-1}
          >
            <ImageReview
              item={item}
              onReady={(id, ready) => setLoaded((prev) => ({ ...prev, [id]: ready }))}
            />
            <h3>{item.name}</h3>
            <Badge>{item.published ? 'Public' : 'Private'}</Badge>
            <p>
              <strong>Alt text</strong> {item.alt}
            </p>
            <p>
              <strong>Caption</strong> {item.caption || 'None'}
            </p>
            {item.published ? (
              <a href={new URL('/media/' + item.$id, origin).href} target="_blank" rel="noreferrer">
                Open public image ↗
              </a>
            ) : (
              <a href={'/admin/media/' + item.$id + '/download'}>Download private image</a>
            )}
            {publisher && (item.published || loaded[item.$id] === true) && (
              <details>
                <summary>{item.published ? 'Make private' : 'Publish image'}</summary>
                <Form method="post" className="studio-restore">
                  <input type="hidden" name="intent" value="visibility" />
                  <input type="hidden" name="id" value={item.$id} />
                  <input type="hidden" name="expected" value={String(item.published)} />
                  <input type="hidden" name="published" value={String(!item.published)} />
                  <label>
                    <input type="checkbox" name="confirm" required value="visibility" disabled={busy} />{' '}
                    {item.published
                      ? 'Articles using this image may lose it. Existing copies cannot be recalled.'
                      : 'Anyone with the link will be able to see this image and its caption.'}
                  </label>
                  <button type="submit" className="crm-button" disabled={busy}>
                    {item.published ? 'Confirm private' : 'Confirm publication'}
                  </button>
                </Form>
              </details>
            )}
          </article>
        ))}
      </section>
    </>
  );
}
