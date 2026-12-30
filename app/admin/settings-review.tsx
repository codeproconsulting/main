import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { data, useBlocker, useFetcher, type ClientActionFunctionArgs } from 'react-router';
import { ArrowLeft, Check, ChevronRight, Pencil, Plus, Search } from 'lucide-react';

type Row = { id: string; active: boolean; version: number };
type Summary = { name: string; detail: string; keywords?: string };
type DirectoryProps<T extends Row> = {
  rows: T[];
  describe: (item: T) => Summary;
  title: string;
  singular: string;
  addLabel: string;
  inactive?: string;
  create: () => T;
  children: (item: T, done: (saved?: string) => void, stale: boolean) => ReactNode;
};

// Keep filters and the snapshot used for editing separate. An unrelated loader
// refresh must never replace an in-progress draft or silently rebase its version.
export function SettingsDirectory<T extends Row>({
  rows,
  describe,
  title,
  singular,
  addLabel,
  create,
  children,
  inactive = 'Inactive',
}: DirectoryProps<T>) {
  const [query, search] = useState('');
  const [status, filter] = useState('All');
  const [item, select] = useState<T>();
  const [receipt, announce] = useState('');
  const previous = useRef<HTMLButtonElement | null>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const term = query.trim().toLocaleLowerCase('en-GB');
  const results = rows
    .map((row) => ({ row, ...describe(row) }))
    .filter(({ name, detail, keywords }) =>
      [name, detail, keywords].join(' ').toLocaleLowerCase('en-GB').includes(term),
    );
  const visible = results.filter(({ row }) => status === 'All' || row.active === (status === 'Active'));
  function open(row: T, trigger: HTMLButtonElement) {
    previous.current = trigger;
    announce('');
    select(row);
  }
  useEffect(() => {
    if (item) {
      titleRef.current?.focus();
      return;
    }
    const el = previous.current;
    if (!el) return;
    previous.current = null;
    (el.isConnected ? el : searchRef.current)?.focus({ preventScroll: true });
    if (el.isConnected) el.scrollIntoView({ block: 'nearest' });
    else searchRef.current?.scrollIntoView({ block: 'center' });
  }, [item]);
  const changed =
    !!item && item.version > 0 && !rows.some((row) => row.id === item.id && row.version === item.version);
  return (
    <div className="settings-directory">
      {receipt && (
        <p className="crm-success" role="status">
          {receipt}
        </p>
      )}
      <section className="crm-panel" hidden={!!item} aria-label={title}>
        <div className="settings-command">
          <label className="settings-search">
            <Search size={18} aria-hidden="true" />
            <input
              type="search"
              ref={searchRef}
              aria-label={'Search ' + title.toLowerCase()}
              placeholder={'Search ' + title.toLowerCase()}
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          </label>
          <button type="button" className="crm-button" onClick={(e) => open(create(), e.currentTarget)}>
            <Plus size={17} aria-hidden="true" />
            {addLabel}
          </button>
        </div>
        <div className="settings-strip">
          <div role="group" aria-label="Filter by availability">
            {['All', 'Active', inactive].map((value) => (
              <button key={value} type="button" aria-pressed={status === value} onClick={() => filter(value)}>
                {value}{' '}
                <span>
                  {value === 'All'
                    ? results.length
                    : results.filter(({ row }) => row.active === (value === 'Active')).length}
                </span>
              </button>
            ))}
          </div>
          <span aria-live="polite">
            {visible.length} of {rows.length} shown
          </span>
        </div>
        {visible.length === 0 ? (
          <div className="settings-empty">
            <h2>{rows.length ? 'No matching entries' : 'No entries yet'}</h2>
            {rows.length ? (
              <button
                type="button"
                className="crm-button secondary"
                onClick={() => {
                  search('');
                  filter('All');
                  searchRef.current?.focus();
                }}
              >
                Clear filters
              </button>
            ) : (
              <p>
                Use “{addLabel}” to create the first {singular}.
              </p>
            )}
          </div>
        ) : (
          <ul>
            {visible.map(({ row, name, detail }) => (
              <li key={row.id}>
                <button
                  className="settings-record"
                  type="button"
                  onClick={(e) => open(row, e.currentTarget)}
                  aria-label={'Edit ' + name + ', ' + detail + ', ' + (row.active ? 'Active' : inactive)}
                >
                  <span>
                    <strong>{name}</strong>
                    <small>{detail}</small>
                  </span>
                  <span className="settings-state" data-active={row.active}>
                    {row.active ? 'Active' : inactive}
                  </span>
                  <span className="settings-version">v{row.version}</span>
                  <ChevronRight aria-hidden="true" size={18} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
      {item && (
        <section key={item.id} aria-labelledby="selected-setting">
          <h2 id="selected-setting" ref={titleRef} tabIndex={-1}>
            {item.version ? `Edit ${singular} · ${describe(item).name}` : addLabel}
          </h2>
          {children(
            item,
            (saved) => {
              select(undefined);
              announce(saved || '');
            },
            changed,
          )}
        </section>
      )}
    </div>
  );
}

export function ReviewFacts({ rows }: { rows: readonly (readonly [string, ReactNode])[] }) {
  return (
    <dl className="settings-facts">
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Availability({ active, change }: { active: boolean; change: (active: boolean) => void }) {
  return (
    <label>
      Availability
      <select name="active" value={String(active)} onChange={(e) => change(e.target.value === 'true')}>
        <option value="true">Active</option>
        <option value="false">Inactive</option>
      </select>
    </label>
  );
}

export function ChangeReason({ value, change }: { value: string; change: (value: string) => void }) {
  return (
    <label>
      Reason for change
      <textarea
        name="reason"
        required
        rows={2}
        maxLength={1000}
        value={value}
        onChange={(e) => change(e.target.value)}
      />
    </label>
  );
}

type Result = { success: boolean; error: string; reload: boolean; uncertain?: boolean };
export type EditorContext<T> = { item: T; done: (saved?: string) => void; stale: boolean };

// A request can reach the server even if its response never reaches the browser.
// Avoid a blind retry or an immediate revalidation that would erase the draft.
export async function reviewAction({ serverAction }: ClientActionFunctionArgs) {
  try {
    const result = await serverAction<Result>();
    if (result instanceof Response || typeof result?.success === 'boolean') return result;
  } catch (error) {
    if (error instanceof Response && error.status < 500) throw error;
    if (typeof error === 'object' && error !== null && 'status' in error && Number(error.status) < 500)
      throw error;
  }
  return data(
    { success: false, error: 'The server did not confirm this save.', reload: true, uncertain: true },
    { status: 503 },
  );
}

type Props = {
  children: ReactNode;
  summary: ReactNode;
  dirty: boolean;
  issue?: string;
  stale: boolean;
  version: number;
  versionLabel?: string;
  conflictMessage?: string;
  confirmLabel: string;
  receipt: string;
  done: (receipt?: string) => void;
  toggle?: { label: string; input: Record<string, string>; summary: ReactNode };
};

export function SettingsEditor({
  children,
  summary,
  dirty,
  issue,
  version,
  versionLabel,
  conflictMessage,
  stale,
  confirmLabel,
  receipt,
  done,
  toggle,
}: Props) {
  const request = useFetcher<Result>();
  const [phase, show] = useState<'edit' | 'review' | 'toggle'>('edit');
  const [failure, fail] = useState<Result>();
  const [discard, ask] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const submit = useRef<HTMLButtonElement>(null);
  const fields = useRef<FormData | null>(null);
  const flight = useRef(false);
  const observed = useRef<Result | undefined>(undefined);
  const busy = request.state !== 'idle';
  const blocked = useBlocker(() => dirty || busy || flight.current);
  const review = phase !== 'edit';
  const frozen = stale || !!failure?.reload;
  const confirmExit = discard || blocked.state === 'blocked';
  const label = phase === 'toggle' && toggle ? toggle.label : confirmLabel;
  useEffect(() => {
    if (!flight.current || busy || !request.data || observed.current === request.data) return;
    observed.current = request.data;
    flight.current = false;
    if (request.data.success) {
      done(phase === 'toggle' ? 'Field availability updated.' : receipt);
      return;
    }
    fail(request.data);
    if (!request.data.reload) show('edit');
    requestAnimationFrame(() => heading.current?.focus());
  }, [request.data, busy, done, receipt, phase]);
  useEffect(() => {
    if (!dirty && !busy) return;
    function guard(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = '';
    }
    window.addEventListener('beforeunload', guard);
    return () => window.removeEventListener('beforeunload', guard);
  }, [dirty, busy]);
  useEffect(() => {
    if (review) heading.current?.focus();
  }, [review]);
  useEffect(() => {
    if (blocked.state === 'blocked' && busy) {
      blocked.reset();
      return;
    }
    const node = dialog.current;
    if (!node || !confirmExit || busy) return;
    node.showModal();
    return () => node.close();
  }, [confirmExit, blocked, busy]);
  function inspect(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (phase !== 'edit' || !dirty || issue || busy || flight.current || frozen) return;
    fields.current = new FormData(e.currentTarget);
    fail(undefined);
    show('review');
  }
  function changeAvailability() {
    if (!toggle || dirty || busy || flight.current || frozen) return;
    const form = new FormData();
    for (const [name, value] of Object.entries(toggle.input)) form.set(name, value);
    fields.current = form;
    fail(undefined);
    show('toggle');
  }
  function confirm() {
    if (!fields.current || flight.current || busy || !review || frozen) return;
    flight.current = true;
    void request.submit(fields.current, { method: 'post' });
  }
  function stay() {
    ask(false);
    if (blocked.state === 'blocked') blocked.reset();
  }
  function cancel() {
    if (dirty) ask(true);
    else done();
  }
  return (
    <div className="settings-editor crm-panel">
      <div className="settings-toolbar">
        <button type="button" className="crm-button secondary" disabled={busy} onClick={cancel}>
          <ArrowLeft size={16} aria-hidden="true" />
          Back to list
        </button>
        <span>
          {versionLabel ?? (version ? 'Version ' + version : 'New entry')}
          {dirty ? ' · Unsaved changes' : ''}
        </span>
      </div>
      <h3 ref={heading} tabIndex={-1}>
        {review ? 'Review changes' : 'Details'}
      </h3>
      {failure && (
        <p role="alert" className="crm-alert">
          {failure.error}
        </p>
      )}
      {frozen && (
        <p role="alert" className="crm-alert">
          {failure?.uncertain
            ? 'The save could not be confirmed. Check the current entry and its audit before retrying. Your proposal is still visible.'
            : (conflictMessage ??
              'The directory changed. Your proposal is preserved here. Copy it before leaving and reload the current version before retrying.')}
        </p>
      )}
      {review ? (
        <>
          {phase === 'toggle' ? toggle?.summary : summary}
          <div className="settings-buttons">
            <button
              type="button"
              className="crm-button secondary"
              disabled={busy}
              onClick={() => {
                fields.current = null;
                show('edit');
                requestAnimationFrame(() => submit.current?.focus());
              }}
            >
              <Pencil size={16} aria-hidden="true" />
              {phase === 'toggle' ? 'Cancel change' : 'Edit draft'}
            </button>
            <button type="button" className="crm-button" disabled={busy || frozen} onClick={confirm}>
              <Check size={16} aria-hidden="true" />
              {busy ? 'Saving…' : label}
            </button>
          </div>
        </>
      ) : (
        <form
          method="post"
          className="crm-form"
          onSubmit={inspect}
          onChange={() => {
            if (failure && !failure.reload) fail(undefined);
          }}
        >
          <fieldset className="settings-fields" disabled={busy || frozen}>
            {children}
          </fieldset>
          {issue && (
            <p className="settings-issue" aria-live="polite">
              {issue}
            </p>
          )}
          <div className="settings-buttons">
            {toggle && (
              <button
                type="button"
                className="crm-button secondary"
                disabled={dirty || busy || frozen}
                onClick={changeAvailability}
              >
                {toggle.label}
              </button>
            )}
            <button
              type="submit"
              className="crm-button"
              ref={submit}
              disabled={!dirty || busy || !!issue || frozen}
            >
              Review changes
            </button>
          </div>
        </form>
      )}
      <dialog
        ref={dialog}
        className="settings-discard"
        aria-labelledby="discard-setting-title"
        onCancel={(e) => {
          e.preventDefault();
          stay();
        }}
      >
        <h2 id="discard-setting-title">Discard your changes?</h2>
        <p>The current draft has not been saved.</p>
        <div className="settings-buttons">
          <button type="button" className="crm-button secondary" onClick={stay}>
            Keep editing
          </button>
          <button
            type="button"
            className="crm-button"
            onClick={() => {
              ask(false);
              if (blocked.state === 'blocked') blocked.proceed();
              else done();
            }}
          >
            Discard changes
          </button>
        </div>
      </dialog>
    </div>
  );
}
