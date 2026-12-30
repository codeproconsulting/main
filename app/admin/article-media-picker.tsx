import { useState } from 'react';
import { useFetcher } from 'react-router';
import type { loader, LibraryImage } from './media';

export function ImageReview({
  item,
  onReady,
}: {
  item: LibraryImage;
  onReady: (id: string, loaded: boolean) => void;
}) {
  const [size, setSize] = useState(''),
    [failed, setFailed] = useState(false);
  return (
    <figure className="studio-image">
      <div>
        {failed ? (
          <span role="status">Preview unavailable</span>
        ) : (
          <img
            loading="lazy"
            alt={item.alt}
            src={'/admin/media/' + item.$id + '/download?preview=1'}
            onError={() => {
              setFailed(true);
              onReady(item.$id, false);
            }}
            onLoad={({ currentTarget: img }) => {
              const loaded = img.naturalWidth > 0 && img.naturalHeight > 0;
              if (loaded) setSize(img.naturalWidth + ' × ' + img.naturalHeight + ' px');
              else setFailed(true);
              onReady(item.$id, loaded);
            }}
          />
        )}
      </div>
      <figcaption>
        {item.mime.replace('image/', '').toUpperCase()}
        {size ? ' · ' + size : ''}
      </figcaption>
    </figure>
  );
}

export function ArticleMediaPicker({ onPick }: { onPick: (url: string, item: LibraryImage) => void }) {
  const library = useFetcher<typeof loader>();
  const [id, setId] = useState(''),
    [used, setUsed] = useState(''),
    [loadedId, setLoadedId] = useState('');
  const images = library.data?.items.filter((item) => item.published);
  const selected = images?.find((item) => item.$id === id);
  const busy = library.state !== 'idle';
  function browse(page: number) {
    setId('');
    setLoadedId('');
    setUsed('');
    library.load('/admin/media?picker=1&page=' + page);
  }
  return (
    <div className="crm-form crm-media-picker">
      <div className="crm-editor-toolbar">
        <button type="button" disabled={busy} onClick={() => browse(library.data?.page || 1)}>
          {busy ? 'Loading images…' : images ? 'Refresh images' : 'Choose from media library'}
        </button>
        <a href="/admin/media" target="_blank" rel="noreferrer">
          Manage uploads ↗
        </a>
      </div>
      {used && <p role="status">Selected {used}. Save the article to keep this change.</p>}
      {library.data?.error && <p role="alert">{library.data.error}</p>}
      {library.data && !library.data.error && (library.data.page > 1 || library.data.hasMore) && (
        <div className="crm-editor-toolbar" role="group" aria-label="Public image pages">
          <span role="status">
            Page {library.data.page} · {library.data.total} public images
          </span>
          {library.data.page > 1 && (
            <button type="button" disabled={busy} onClick={() => browse(library.data!.page - 1)}>
              Previous images
            </button>
          )}
          {library.data.hasMore && (
            <button type="button" disabled={busy} onClick={() => browse(library.data!.page + 1)}>
              Next images
            </button>
          )}
        </div>
      )}
      {images &&
        !library.data?.error &&
        (images.length ? (
          <label>
            Public library image
            <select
              aria-label="Public library image"
              disabled={busy}
              value={id}
              onChange={(e) => {
                setId(e.target.value);
                setLoadedId('');
                setUsed('');
              }}
            >
              <option value="">Select an image</option>
              {images.map((item) => (
                <option key={item.$id} value={item.$id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <p className="crm-muted">
            {library.data && library.data.page > 1
              ? 'No more images on this page.'
              : 'No public images are available.'}
          </p>
        ))}
      {selected && library.data && (
        <div className="studio-image-choice">
          <ImageReview key={id} item={selected} onReady={(image, ok) => setLoadedId(ok ? image : '')} />
          <p>
            <strong>Alt text</strong> {selected.alt}
          </p>
          <p>
            <strong>Caption</strong> {selected.caption || 'None'}
          </p>
          <div className="crm-editor-toolbar">
            <button
              type="button"
              disabled={busy || loadedId !== id}
              onClick={() => {
                if (!library.data || busy || loadedId !== id) return;
                onPick(new URL('/media/' + selected.$id, library.data.origin).href, selected);
                setUsed(selected.name);
                setId('');
              }}
            >
              Use image
            </button>
            <button type="button" onClick={() => setId('')}>
              Cancel choice
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
