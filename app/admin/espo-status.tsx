import { ArrowDownToLine, CircleAlert } from 'lucide-react';
import type { EspoStatus } from './espo-status.server';
import { useStaffDate } from './display-timezone';

export default function EspoStatusPanel({ status }: { status: EspoStatus }) {
  const format = useStaffDate();
  const c = status.counts;
  const Icon = status.attention ? CircleAlert : ArrowDownToLine;
  return (
    <section className="crm-panel crm-espo" aria-label="Espo lead bridge">
      <header>
        <h2>
          <Icon aria-hidden="true" size={19} />
          Espo leads
        </h2>
        <span className={status.attention ? 'attention' : ''}>{status.label}</span>
        {status.checkedAt && (
          <time dateTime={status.checkedAt}>
            {status.stale ? 'Out of date · ' : ''}
            {format(status.checkedAt)}
          </time>
        )}
      </header>
      {c && (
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
      )}
      <p>{status.detail}</p>
      {c && (
        <details>
          <summary>Comparison details</summary>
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
