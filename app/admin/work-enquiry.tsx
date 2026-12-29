import { useRef, useState, useEffect } from 'react';
import { Link, useFetcher } from 'react-router';
import type { workEnquiries } from './work-access.server';
import { ActionError } from './ui';

type Result = { result?: Awaited<ReturnType<typeof workEnquiries>>; error: string };

// Search only on submit. Never put the term in a link or restore it from history.
export function WorkEnquiry({
  start,
  type = 'appointment',
}: {
  start: string;
  type?: 'case' | 'appointment';
}) {
  const search = useFetcher<Result>();
  const [term, setTerm] = useState('');
  const [show, setShow] = useState(false);
  const busy = search.state !== 'idle';
  const response = show && !busy ? search.data : undefined;
  const matches = response?.result;
  const resultHeading = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (response) resultHeading.current?.focus();
  }, [response]);
  return (
    <section className="crm-panel crm-meetings">
      <search.Form
        method="post"
        className="crm-form crm-padded"
        autoComplete="off"
        onSubmit={(event) => {
          if (busy || term.trim().length < 3) event.preventDefault();
          else setShow(true);
        }}
      >
        <input type="hidden" name="intent" value={type + '-enquiry'} />
        <label>
          Find an enquiry
          <input
            type="search"
            name="q"
            value={term}
            onChange={(event) => {
              setTerm(event.target.value);
              setShow(false);
            }}
            readOnly={busy}
            minLength={3}
            maxLength={254}
            required
            placeholder="Name, exact email or phone"
            aria-describedby="booking-help"
          />
        </label>
        <div className="crm-actions">
          <button className="crm-button" type="submit" disabled={busy || term.trim().length < 3}>
            Search enquiries
          </button>
          <small id="booking-help">
            Enter at least three characters. A reference works with the ref: prefix.
          </small>
        </div>
        <p className="crm-week-status" ref={resultHeading} tabIndex={-1} role="status">
          {busy
            ? 'Searching…'
            : !matches
              ? ''
              : matches.matches.length
                ? 'Page ' + matches.page + ' · ' + matches.matches.length + ' shown'
                : 'No enquiries on this page. Check the details or try a different search.'}
        </p>
        <ActionError error={response?.error} />
        {matches && (matches.page > 1 || matches.hasMore) && (
          <nav className="crm-actions" aria-label="Enquiry search pages">
            {matches.page > 1 && (
              <button type="submit" className="crm-button secondary" name="page" value={matches.page - 1}>
                Previous results
              </button>
            )}
            {matches.hasMore && (
              <button type="submit" className="crm-button secondary" name="page" value={matches.page + 1}>
                More results
              </button>
            )}
          </nav>
        )}
      </search.Form>
      {matches?.matches.map((row) => (
        <article className="crm-meeting" key={row.id}>
          <div>
            <h2>{row.name || 'Unnamed enquiry'}</h2>
            <span>{[row.service, row.country, row.stage].filter(Boolean).join(' · ')}</span>
            <small>Reference {row.id}</small>
          </div>
          {row.assigned ? (
            <Link
              className="crm-button secondary"
              aria-label={'Choose ' + (row.name || 'enquiry') + ' ' + row.id}
              to={start + '&leadId=' + encodeURIComponent(row.id)}
            >
              Choose
            </Link>
          ) : (
            <span>Assign a counsellor first</span>
          )}
        </article>
      ))}
    </section>
  );
}
