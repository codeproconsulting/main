import { ArrowDownToLine, CircleAlert, Files } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useRevalidator } from 'react-router';
import type { EspoCatchup, EspoStatus } from './espo-status.server';
import { useStaffDate } from './display-timezone';

const number = (n: number) => n.toLocaleString('en-GB');
export function EspoCatchupPanel({ status }: { status: EspoCatchup }) {
  const date = useStaffDate();
  const { revalidate, state } = useRevalidator();
  const [expired, setExpired] = useState(false);
  useEffect(() => {
    if (!status.checkedAt || status.stale) return;
    const delay = Date.parse(status.checkedAt) + 15 * 60 * 1000 - Date.now();
    const timer = setTimeout(() => setExpired(true), Math.max(0, delay));
    return () => clearTimeout(timer);
  }, [status.checkedAt, status.stale]);
  const stale = status.stale || expired;
  const c = status.counts;
  const conflicts = c ? c.missingConfirmed + c.identityConflict + c.localConflict + c.contactConflict : 0;
  return (
    <section className="crm-panel crm-espo crm-espo-catchup" aria-label="Espo migration">
      <header>
        <h2>
          <Files size={19} aria-hidden="true" />
          Espo migration
        </h2>
        <span className={stale || status.attention ? 'attention' : ''}>
          {stale ? 'Out of date' : status.label}
        </span>
        {status.checkedAt && <time dateTime={status.checkedAt}>Checked {date(status.checkedAt)}</time>}
        <button
          type="button"
          className="crm-espo-refresh"
          disabled={state !== 'idle'}
          onClick={() => void revalidate()}
        >
          {state === 'idle' ? 'Refresh report' : 'Checking…'}
        </button>
      </header>
      {c && (
        <>
          <div>
            <p>
              <strong>
                {number(c.matched)} of {number(c.rows)}
              </strong>{' '}
              export records matched
            </p>
            <progress value={c.matched} max={c.rows} aria-label="Export records matched" />
          </div>
          <dl>
            {(
              [
                ['To add', c.create],
                ['To update', c.update],
                ['Conflicts', conflicts],
                ['Local edits', c.preservedCRMEdits],
              ] as const
            ).map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{number(value)}</dd>
              </div>
            ))}
          </dl>
        </>
      )}
      <p>
        {stale ? (
          <>Last result · {status.label}. Ask for a fresh comparison before relying on these counts.</>
        ) : (
          status.detail
        )}
      </p>
      {c && (
        <details>
          <summary>Responses and checks</summary>
          <ul>
            <li>
              {number(c.withResponses)} enquiries with responses · {number(c.owners)} counsellors ·{' '}
              {number(c.statuses)} statuses
            </li>
            <li>
              Current answers matched · {number(c.matchedResponses)} of {number(c.responses)}
            </li>
            <li>
              Earlier answers matched · {number(c.matchedEarlier)} of {number(c.earlierResponses)}
            </li>
            <li>
              Missing confirmed records · {number(c.missingConfirmed)} · Identity conflicts ·{' '}
              {number(c.identityConflict)}
            </li>
            <li>
              Local conflicts · {number(c.localConflict)} · Contact conflicts · {number(c.contactConflict)}
            </li>
            <li>
              Invalid owners · {number(c.invalidOwner)} · Contact restrictions ·{' '}
              {number(c.contactRestrictions)}
            </li>
            <li>Outside this export · {number(c.outsideExport)}</li>
          </ul>
          <p>This comparison covers the selected export. Newer changes in Espo are excluded.</p>
        </details>
      )}
    </section>
  );
}

export default function EspoStatusPanel({
  status,
  compact = false,
}: {
  status: EspoStatus;
  compact?: boolean;
}) {
  const format = useStaffDate();
  const c = status.counts;
  const metrics = c && (
    <dl>
      {(
        [
          ['In Espo', c.sourceRows],
          ['New at check', c.newRows],
          ['History gaps', c.baselineMissing],
          [status.preview ? 'Valid rows' : 'Added', status.preview ? c.ready : c.created],
        ] as const
      ).map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value.toLocaleString('en-GB')}</dd>
        </div>
      ))}
    </dl>
  );
  const Icon = status.attention ? CircleAlert : ArrowDownToLine;
  return (
    <section className="crm-panel crm-espo" aria-label="Espo lead bridge">
      <header>
        <h2>
          <Icon aria-hidden="true" size={19} />
          {compact ? 'New arrivals' : 'Espo leads'}
        </h2>
        <span className={status.attention ? 'attention' : ''}>{status.label}</span>
        {status.checkedAt && (
          <time dateTime={status.checkedAt}>
            {status.stale ? 'Out of date · ' : ''}
            {format(status.checkedAt)}
          </time>
        )}
      </header>
      {!compact && metrics}
      <p>{status.detail}</p>
      {c && (
        <details>
          <summary>Comparison details</summary>
          {compact && metrics}
          <ul>
            <li>Original export · {c.baselineRows.toLocaleString('en-GB')} leads</li>
            <li>
              Matched · {c.matched} · Source updates · {c.sourceChanged} · Unknown version ·{' '}
              {c.versionUnknown}
            </li>
            <li>
              Missing in Espo · {c.missingSource} · Identity conflicts · {c.identityConflicts}
            </li>
            <li>
              Checked · {c.checked} · Rejected · {c.rejected} · Waiting · {c.deferred}
            </li>
            <li>
              Unmapped owners · {c.unmappedOwner} · Unmapped statuses · {c.unmappedStatus}
            </li>
            <li>
              Contact or owner conflicts · {c.contactOrOwnerConflicts} · Unconfirmed · {c.uncertain}
            </li>
            <li>{c.locked ? 'Lock detected' : 'No lock detected at comparison'}</li>
          </ul>
        </details>
      )}
    </section>
  );
}
