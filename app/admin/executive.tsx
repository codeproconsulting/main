import { useState } from 'react';
import { Link, useRevalidator } from 'react-router';
import {
  ArrowDownLeft,
  ArrowUpRight,
  ChevronDown,
  RefreshCw,
  Wallet,
  UsersRound,
  UserPlus,
  UserRoundSearch,
} from 'lucide-react';
import { teamMeasures, teamPeriodLabel, type CashSummary, type ExecutiveReport } from './ceo';
import { monthText, rupees } from './marketing';

const number = (value: number | null) => (value === null ? '—' : value.toLocaleString('en-GB'));
const displayDate = (day: string) =>
  new Date(day + 'T12:00:00Z').toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });

export function CashCard({ cash, home = false }: { cash: CashSummary; home?: boolean }) {
  const short = cash.remainingMinor < 0;
  return (
    <section className="ceo-cash" aria-label="Office balance">
      <header>
        <Wallet size={19} aria-hidden />
        <strong>Office funds</strong>
        <span>{monthText(cash.month)}</span>
      </header>
      <div className="ceo-balance">
        <div>
          <span>{short ? 'Shortfall' : 'Funds left'}</span>
          <strong>{rupees(Math.abs(cash.remainingMinor))}</strong>
          <small>Through {displayDate(cash.through)}</small>
        </div>
        <dl>
          {(
            [
              ['Opening balance', cash.openingMinor],
              ['Received from CEO', cash.receivedMinor],
              ['Expenses', cash.spentMinor],
            ] as const
          ).map(([label, minor], i) => (
            <div key={label}>
              <dt>
                {i === 1 ? (
                  <ArrowDownLeft aria-hidden size={15} />
                ) : i === 2 ? (
                  <ArrowUpRight aria-hidden size={15} />
                ) : null}
                {label}
              </dt>
              <dd>{rupees(minor)}</dd>
            </div>
          ))}
        </dl>
      </div>
      {cash.budgetMinor !== null && (
        <small>
          Monthly target {rupees(cash.budgetMinor)} · {rupees(Math.abs(cash.budgetMinor - cash.spentMinor))}{' '}
          {cash.spentMinor > cash.budgetMinor ? 'over target' : 'to target'}
        </small>
      )}
      {cash.previousCurrency && <small>Earlier GBP expenses are excluded from the PKR balance.</small>}
      <footer>
        {home && (
          <Link to={'/admin/finance/funds?month=' + cash.month}>
            Record CEO funds <ArrowUpRight size={16} aria-hidden />
          </Link>
        )}
        <Link to={'/admin/finance?month=' + cash.month}>
          Office expenses <ArrowUpRight size={16} aria-hidden />
        </Link>
      </footer>
    </section>
  );
}

export function Executive({ report: r }: { report: ExecutiveReport }) {
  const [all, showAll] = useState(false);
  const { state, revalidate } = useRevalidator();
  const owner = r.role === 'owner',
    f = r.finance;
  const rows = all ? r.team : r.team?.slice(0, 5),
    hasGaps =
      !r.activityAvailable ||
      !r.assignmentsAvailable ||
      !r.consultationsAvailable ||
      [r.total, r.added, r.unassigned].includes(null);
  return (
    <section className="ceo" aria-label="Management overview">
      <div className="ceo-title">
        <div>
          <span>{displayDate(r.today)} · PKT</span>
          <h1>{owner ? 'CEO dashboard' : 'Team dashboard'}</h1>
        </div>
        <div className="ceo-controls">
          <nav aria-label="Team activity period">
            {(['today', 'month'] as const).map((period) => (
              <Link
                key={period}
                aria-current={r.period === period ? 'page' : undefined}
                to={'/admin?period=' + period}
                preventScrollReset
              >
                {teamPeriodLabel(period)}
              </Link>
            ))}
          </nav>
          <button
            type="button"
            aria-label="Refresh dashboard"
            title="Refresh dashboard"
            disabled={state !== 'idle'}
            onClick={() => void revalidate()}
          >
            <RefreshCw size={17} aria-hidden />
          </button>
        </div>
      </div>
      <div className={'ceo-grid' + (!owner ? ' ceo-grid-team' : '')}>
        <div className="ceo-leads">
          <Link className="ceo-lead-total" to="/admin/leads">
            <span>
              <UsersRound size={20} aria-hidden /> All leads <ArrowUpRight size={16} aria-hidden />
            </span>
            <strong>{number(r.total)}</strong>
          </Link>
          <div>
            <span>
              <UserPlus size={17} aria-hidden />
              {r.period === 'today' ? 'New today' : 'New this month'}
            </span>
            <strong>{number(r.added)}</strong>
          </div>
          <div>
            <span>
              <UserRoundSearch size={17} aria-hidden />
              Unassigned
            </span>
            <strong>{number(r.unassigned)}</strong>
          </div>
        </div>
        {owner &&
          f &&
          (f.state === 'ready' ? (
            <CashCard home cash={f.cash} />
          ) : (
            <section className="ceo-cash" aria-label="Office expenses summary">
              <header>
                <Wallet size={19} aria-hidden />
                <strong>Office expenses</strong>
                <span>{monthText(f.month)}</span>
              </header>
              {f.spentMinor !== null && (
                <div className="ceo-balance">
                  <div>
                    <span>Spent this month</span>
                    <strong>{rupees(f.spentMinor)}</strong>
                  </div>
                </div>
              )}
              {f.budgetMinor !== null && f.spentMinor !== null && (
                <small>
                  Monthly target {rupees(f.budgetMinor)} · Difference {rupees(f.budgetMinor - f.spentMinor)}
                </small>
              )}
              <p>
                {f.state === 'disabled'
                  ? 'CEO funds are awaiting setup.'
                  : f.state === 'legacy'
                    ? 'This service still uses GBP. Check the PKR rollout.'
                    : 'The balance could not be verified. Review Finance before acting.'}
              </p>
              <footer>
                <Link to="/admin/finance">
                  Office expenses <ArrowUpRight size={16} aria-hidden />
                </Link>
              </footer>
            </section>
          ))}
      </div>
      <section className="ceo-team crm-panel" aria-labelledby="ceo-team-title">
        <header>
          <div>
            <h2 id="ceo-team-title">Counsellor activity</h2>
            <p>Assigned now · Work recorded {r.period === 'today' ? 'today' : 'this month'}</p>
          </div>
          <Link to="/admin/reports/workload">
            Workload <ArrowUpRight size={16} aria-hidden />
          </Link>
        </header>
        {!rows ? (
          <p role="status">Team figures are unavailable. Refresh to try again.</p>
        ) : rows.length === 0 ? (
          <p>No active counsellors or recorded activity for this period.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th scope="col">Team member</th>
                {teamMeasures.map(([key, label]) => (
                  <th key={key} scope="col">
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <th scope="row">
                    <span className="ceo-initial" aria-hidden>
                      {row.name.charAt(0).toUpperCase()}
                    </span>
                    <span>
                      {row.name}
                      {!row.active && <small>Inactive</small>}
                      {row.active && !row.counselor && <small>Other staff</small>}
                    </span>
                  </th>
                  {teamMeasures.map(([key, label]) => (
                    <td key={key}>
                      <span aria-hidden>{label}</span>
                      {number(row[key])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {hasGaps && (
          <p role="status">A dash means a count could not be verified. Refresh before comparing results.</p>
        )}
        <footer>
          {r.team && r.team.length > 5 && (
            <button className="crm-button secondary" onClick={() => showAll(!all)}>
              {all ? 'Show fewer' : 'Show all ' + r.team.length + ' team members'}{' '}
              <ChevronDown size={14} aria-hidden />
            </button>
          )}
          <details>
            <summary>How the counts work</summary>
            <p>
              Assigned covers all stages now. New leads use their CRM creation date. Completed and scheduled
              count confirmed follow-up events. Notes and edits count saved events by the person who
              performed them. Consultations use the credited counsellor and meeting date. The period follows
              Pakistan time. Office funds always show the current month.
            </p>
          </details>
        </footer>
      </section>
    </section>
  );
}
