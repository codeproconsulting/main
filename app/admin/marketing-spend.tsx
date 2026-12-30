import { useEffect, useRef, useState } from 'react';
import {
  Link,
  data,
  useLoaderData,
  useNavigate,
  useRevalidator,
  type ActionFunctionArgs,
  type LoaderFunctionArgs,
} from 'react-router';
import { ArrowLeft, ArrowRight, Download, Plus, Trash2 } from 'lucide-react';
import { boundedBody } from '~/lib/request-body.server';
import { requireStaff, sameOrigin } from './auth.server';
import { Back, PageHeading } from './ui';
import { officeToday } from './office-date';
import { readMarketing, saveMarketing } from './marketing.server';
import { SettingsEditor, ReviewFacts, reviewAction } from './settings-review';
import {
  endOfMonth,
  formatCpl,
  marketingDestinations,
  marketingDraft,
  marketingMonth,
  marketingPerformance,
  marketingPlatforms,
  maxAllocations,
  monthStep,
  monthText,
  newAllocation,
  pricePerLead,
  entryCpl,
  remainingSpend,
  rupees,
  submissionFor,
  validateEntry,
  type AllocationEntry,
  type MarketingBill,
  type MarketingGroup,
  type MarketingReport,
} from './marketing';

const headers = { 'Cache-Control': 'private, no-store' };
export async function loader({ request }: LoaderFunctionArgs) {
  const today = officeToday();
  const month = new URL(request.url).searchParams.get('month') || today.slice(0, 7);
  const refresh = () => requireStaff(request);
  return data({ today, report: await readMarketing(await refresh(), month, refresh) }, { headers });
}
export async function action({ request }: ActionFunctionArgs) {
  sameOrigin(request);
  const refresh = () => requireStaff(request);
  const actor = await refresh();
  if (request.method !== 'POST') throw new Response('Method not allowed.', { status: 405, headers });
  if (request.headers.get('Content-Type')?.split(';')[0] !== 'application/x-www-form-urlencoded')
    throw new Response('Invalid form.', { status: 415, headers });
  try {
    const fields = new URLSearchParams(await (await boundedBody(request, 65536, 'Marketing spend')).text());
    let input;
    try {
      input = JSON.parse(fields.get('proposal') || '');
    } catch {
      input = null;
    }
    if (input?.month !== (new URL(request.url).searchParams.get('month') || officeToday().slice(0, 7)))
      throw new Response('Check the selected month and reload the report.', { status: 409 });
    await saveMarketing(actor, input, refresh);
    return data({ success: true, error: '', reload: false }, { headers });
  } catch (error) {
    if (error instanceof Response && error.status < 500) {
      if (![400, 409, 413].includes(error.status)) throw error;
      return data(
        { success: false, error: await error.text(), reload: error.status === 409 },
        { headers, status: error.status },
      );
    }
    return data(
      {
        success: false,
        error: 'The server did not confirm the marketing expense.',
        reload: true,
        uncertain: true,
      },
      { status: 503, headers },
    );
  }
}
export const clientAction = reviewAction;
const count = (n: number) => n.toLocaleString('en-GB');
const url = (month: string) => '/admin/finance/marketing?month=' + month;
function Editor({
  base,
  stale,
  today,
  done,
}: {
  base: { report: MarketingReport; bill?: MarketingBill };
  stale: boolean;
  today: string;
  done: (notice?: string) => void;
}) {
  const { report, bill } = base;
  const { month } = report;
  const [initial] = useState(() => marketingDraft(month, today, bill));
  const [draft, edit] = useState(initial);
  const checked = validateEntry(draft, month, bill);
  const dirty = JSON.stringify(initial) !== JSON.stringify(draft);
  const title = useRef<HTMLHeadingElement>(null);
  const editorHeading = bill ? 'Allocate existing bill' : 'Add marketing spend';
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    title.current?.focus();
  }, []);
  function row(i: number, patch: Partial<AllocationEntry>) {
    edit({ ...draft, rows: draft.rows.map((r, n) => (n === i ? { ...r, ...patch } : r)) });
  }
  function focusLine(i: number) {
    requestAnimationFrame(() =>
      list.current?.querySelectorAll<HTMLInputElement>('input[list=ad-platforms]')[i]?.focus(),
    );
  }
  return (
    <section>
      <h2 id="selected-setting" ref={title} tabIndex={-1}>
        {editorHeading} · {monthText(month)}
      </h2>
      <SettingsEditor
        dirty={dirty}
        issue={dirty ? checked.issue : ''}
        stale={stale}
        version={draft.version}
        versionLabel={
          bill ? (draft.version ? 'Allocation v' + draft.version : 'Existing expense') : 'New expense'
        }
        conflictMessage="Your proposal is preserved here. Copy it before leaving and refresh this month before editing again."
        receipt={
          bill ? 'Allocation saved. The bill total is unchanged.' : 'Marketing expense recorded in Finance.'
        }
        done={done}
        confirmLabel={bill ? 'Save allocation' : 'Record expense'}
        summary={
          <>
            <ReviewFacts
              rows={[
                ['Campaign or bill', draft.description],
                ['Spend date', draft.spentOn],
                ['Payment method', draft.paymentMethod || 'Not recorded'],
                ['Reference', draft.reference || 'Not recorded'],
                ['Marketing expense', rupees(checked.total)],
                ['Effect on total spending', bill ? 'Unchanged' : 'Add ' + rupees(checked.total)],
              ]}
            />
            <ul className="marketing-review">
              {checked.rows.map((r, i) => (
                <li key={i}>
                  <strong>
                    {r.platform} · {r.destination}
                  </strong>
                  <span>
                    {rupees(r.amountMinor)} ·{' '}
                    {r.leads === null ? 'Lead count unknown' : count(r.leads) + ' leads'}
                  </span>
                  <small>
                    Calculated CPL {formatCpl(pricePerLead(r.amountMinor, r.leads))} · Reported CPL{' '}
                    {formatCpl(r.reportedMinor)}
                  </small>
                </li>
              ))}
            </ul>
          </>
        }
      >
        <input type="hidden" name="proposal" value={JSON.stringify(submissionFor(report, draft))} />
        {bill ? (
          <div className="marketing-note">
            <strong>
              {bill.description} · {rupees(bill.amountMinor)}
            </strong>
            <p>
              {bill.spentOn}
              {bill.reference ? ' · ' + bill.reference : ''} · Only the allocation will change. Correct the
              bill itself in Office expenses.
            </p>
          </div>
        ) : (
          <>
            <label>
              Campaign or bill
              <input
                required
                value={draft.description}
                maxLength={500}
                placeholder="e.g. Autumn intake ads"
                onChange={(e) => edit({ ...draft, description: e.target.value })}
              />
            </label>
            <div className="settings-pair">
              <label>
                Spend date
                <input
                  type="date"
                  value={draft.spentOn}
                  min={month + '-01'}
                  max={endOfMonth(month)}
                  required
                  onChange={(e) => edit({ ...draft, spentOn: e.target.value })}
                />
              </label>
              <label>
                Payment method
                <select
                  value={draft.paymentMethod}
                  onChange={(e) => edit({ ...draft, paymentMethod: e.target.value })}
                >
                  <option value="">Not recorded</option>
                  {report.paymentMethods.map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </select>
              </label>
            </div>
            <label>
              Bill reference (optional)
              <input
                maxLength={100}
                value={draft.reference}
                onChange={(e) => edit({ ...draft, reference: e.target.value })}
              />
            </label>
            <small>Receipts are optional. You can add one later in Office expenses.</small>
          </>
        )}
        <p>
          Split a bill across destinations or platforms. For a combined Europe campaign, use Europe once.
          Leave unknown lead counts blank and enter 0 for zero leads.
        </p>
        <datalist id="ad-platforms">
          {marketingPlatforms.map((v) => (
            <option key={v} value={v} />
          ))}
        </datalist>
        <datalist id="ad-destinations">
          {marketingDestinations.map((v) => (
            <option key={v} value={v} />
          ))}
        </datalist>
        <div className="marketing-lines" ref={list}>
          {draft.rows.map((item, i) => (
            <div className="marketing-allocation" role="group" aria-label={'Allocation ' + (i + 1)} key={i}>
              <div className="marketing-flex">
                <strong>Allocation {i + 1}</strong>
                {draft.rows.length > 1 && (
                  <button
                    className="crm-button secondary"
                    type="button"
                    aria-label={'Remove allocation ' + (i + 1)}
                    onClick={() => {
                      edit({ ...draft, rows: draft.rows.filter((_, j) => j !== i) });
                      focusLine(Math.min(i, draft.rows.length - 2));
                    }}
                  >
                    <Trash2 size={16} aria-hidden="true" />
                    Remove
                  </button>
                )}
              </div>
              <div className="settings-pair">
                <label>
                  Platform
                  <input
                    required
                    list="ad-platforms"
                    placeholder="Select or type a platform"
                    maxLength={60}
                    value={item.platform}
                    onChange={(e) => row(i, { platform: e.target.value })}
                  />
                </label>
                <label>
                  Destination
                  <input
                    required
                    list="ad-destinations"
                    placeholder="e.g. UK, Italy or Europe"
                    maxLength={60}
                    value={item.destination}
                    onChange={(e) => row(i, { destination: e.target.value })}
                  />
                </label>
              </div>
              <div className="marketing-amounts">
                <label>
                  Spend (PKR)
                  <input
                    required
                    inputMode="decimal"
                    placeholder="0.00"
                    value={item.amount}
                    maxLength={10}
                    onChange={(e) => row(i, { amount: e.target.value })}
                  />
                </label>
                <label>
                  Leads (optional)
                  <input
                    inputMode="numeric"
                    placeholder="Unknown"
                    value={item.leads}
                    maxLength={7}
                    onChange={(e) => row(i, { leads: e.target.value })}
                  />
                </label>
                <label>
                  Reported CPL (PKR)
                  <input
                    inputMode="decimal"
                    placeholder="Optional"
                    value={item.reported}
                    maxLength={10}
                    onChange={(e) => row(i, { reported: e.target.value })}
                  />
                </label>
              </div>
              <small>Calculated cost per lead · {formatCpl(entryCpl(item))}</small>
            </div>
          ))}
        </div>
        <div className="marketing-flex">
          <button
            className="crm-button secondary"
            type="button"
            disabled={draft.rows.length >= maxAllocations}
            onClick={() => {
              edit({ ...draft, rows: [...draft.rows, newAllocation(draft.rows.at(-1)?.platform)] });
              focusLine(draft.rows.length);
            }}
          >
            <Plus size={16} aria-hidden="true" />
            Add allocation
          </button>
          <strong aria-live="polite">{remainingSpend(draft, bill)}</strong>
        </div>
        <p className="crm-muted">
          Reported cost per lead (CPL) is the optional figure from your ad platform. Calculated CPL uses spend
          divided by leads.
        </p>
      </SettingsEditor>
    </section>
  );
}
export default function MarketingSpend() {
  const { report, today } = useLoaderData<typeof loader>();
  return <Report key={report.month} report={report} today={today} />;
}
function Report({ report, today }: { report: MarketingReport; today: string }) {
  const { month } = report;
  const [base, setBase] = useState<{ report: MarketingReport; bill?: MarketingBill }>();
  const [platform, selectPlatform] = useState('');
  const [destination, selectDestination] = useState('');
  const [by, group] = useState<MarketingGroup>('destination');
  const [notice, say] = useState('');
  const navigate = useNavigate();
  const revalidator = useRevalidator();
  const trigger = useRef<HTMLButtonElement | null>(null);
  const start = useRef<HTMLButtonElement>(null);
  const perf = marketingPerformance(report, platform, destination, by);
  const { totals, unallocated, groups, lines } = perf;
  const filtered = !!platform || !!destination;
  const params = new URLSearchParams({
    month,
    currency: report.currency,
    snapshot: report.snapshot,
    platform,
    destination,
  });
  const prev = monthStep(month, -1),
    next = monthStep(month, 1);
  function open(el: HTMLButtonElement, bill?: MarketingBill) {
    trigger.current = el;
    say('');
    setBase({ report, bill });
  }
  function finish(receipt?: string) {
    setBase(undefined);
    say(receipt || '');
    if (receipt) {
      selectPlatform('');
      selectDestination('');
    } else void revalidator.revalidate();
    requestAnimationFrame(() => {
      const button = trigger.current?.isConnected ? trigger.current : start.current;
      button?.focus({ preventScroll: true });
      (receipt ? start.current : button)?.scrollIntoView({ block: 'nearest' });
    });
  }
  const bills = new Map(report.bills.map((b) => [b.id, b]));
  return (
    <div className="settings-directory marketing-page">
      <Back to={'/admin/finance?month=' + month}>Office expenses</Back>
      {base ? (
        <Editor base={base} today={today} stale={base.report.snapshot !== report.snapshot} done={finish} />
      ) : (
        <>
          <PageHeading
            eyebrow="OFFICE FINANCE"
            title="Marketing spend"
            description="Track monthly advertising costs and compare what each destination and platform costs per lead."
          >
            <button type="button" ref={start} className="crm-button" onClick={(e) => open(e.currentTarget)}>
              <Plus size={17} aria-hidden="true" />
              Add marketing spend
            </button>
          </PageHeading>
          {notice && (
            <p className="crm-success" role="status">
              {notice}
            </p>
          )}
          <div className="marketing-flex marketing-month">
            <div role="group" aria-label="Select month">
              {prev && (
                <Link className="crm-button secondary" aria-label="Previous month" to={url(prev)}>
                  <ArrowLeft size={18} />
                </Link>
              )}
              <input
                aria-label="Report month"
                type="month"
                value={month}
                onChange={(e) => {
                  if (marketingMonth(e.target.value)) void navigate(url(e.target.value));
                }}
              />
              {next && (
                <Link className="crm-button secondary" aria-label="Next month" to={url(next)}>
                  <ArrowRight size={18} />
                </Link>
              )}
            </div>
            <Link to={'/admin/finance-year?year=' + month.slice(0, 4)}>
              View {month.slice(0, 4)} spending
            </Link>
          </div>
          <section className="crm-panel marketing-summary" aria-label="Marketing totals">
            <h2>
              {monthText(month)}
              {filtered ? ' · Filtered results' : ''}
            </h2>
            <dl aria-live="polite">
              <div>
                <dt>Spend</dt>
                <dd>{rupees(totals.total)}</dd>
              </div>
              <div>
                <dt>{totals.unknown ? 'Known leads' : 'Leads'}</dt>
                <dd>{count(totals.leads)}</dd>
              </div>
              <div>
                <dt>Cost per lead</dt>
                <dd>{formatCpl(totals.cpl)}</dd>
              </div>
            </dl>
            <p>
              {!lines.length
                ? 'No spending in this view.'
                : totals.unknown
                  ? totals.unknown +
                    ' ' +
                    (totals.unknown === 1 ? 'line has' : 'lines have') +
                    ' no lead count. Complete the counts to calculate the overall cost per lead.'
                  : totals.leads
                    ? 'Calculated from total spend divided by total leads.'
                    : 'Zero leads recorded. Cost per lead is undefined.'}{' '}
              {report.voided > 0 &&
                report.voided + ' voided ' + (report.voided === 1 ? 'bill' : 'bills') + ' excluded.'}
            </p>
          </section>
          {unallocated.length > 0 && (
            <section className="marketing-note">
              <h2>Needs allocation · {unallocated.length}</h2>
              <p>
                These Marketing expenses already count towards your monthly spending. Assign the platform and
                destination here.
              </p>
              {unallocated.map((b) => (
                <div key={b.id} className="marketing-flex">
                  <span>
                    {b.spentOn} · {b.description} · {rupees(b.amountMinor)}
                  </span>
                  <button className="crm-button secondary" onClick={(e) => open(e.currentTarget, b)}>
                    Allocate bill
                  </button>
                </div>
              ))}
            </section>
          )}
          {report.bills.length ? (
            <section className="crm-panel marketing-detail">
              <div className="marketing-filters">
                <label>
                  Group by
                  <select value={by} onChange={(e) => group(e.target.value as MarketingGroup)}>
                    <option value="destination">Destination</option>
                    <option value="platform">Platform</option>
                    <option value="pair">Destination and platform</option>
                  </select>
                </label>
                <label>
                  Platform
                  <select value={platform} onChange={(e) => selectPlatform(e.target.value)}>
                    <option value="">All platforms</option>
                    {perf.platforms.map((p) => (
                      <option key={p}>{p}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Destination
                  <select value={destination} onChange={(e) => selectDestination(e.target.value)}>
                    <option value="">All destinations</option>
                    {perf.destinations.map((d) => (
                      <option key={d}>{d}</option>
                    ))}
                  </select>
                </label>
                {filtered && (
                  <button
                    className="crm-button secondary"
                    onClick={() => {
                      selectDestination('');
                      selectPlatform('');
                    }}
                  >
                    Clear filters
                  </button>
                )}
              </div>
              {lines.length ? (
                <>
                  <ul className="marketing-groups" aria-label="Spend breakdown">
                    {groups.map((g) => (
                      <li key={g.key}>
                        <div>
                          <strong>{g.label}</strong>
                          <span className="marketing-meter" aria-hidden="true">
                            <span style={{ width: (100 * g.total) / totals.total + '%' }} />
                          </span>
                        </div>
                        <div>
                          <small>Spend</small>
                          {rupees(g.total)}
                        </div>
                        <div>
                          <small>{g.unknown ? 'Known leads' : 'Leads'}</small>
                          {count(g.leads)}
                        </div>
                        <div>
                          <small>Cost per lead</small>
                          {formatCpl(g.cpl)}
                        </div>
                      </li>
                    ))}
                  </ul>
                  <div className="marketing-flex marketing-head">
                    <h2>Bill details</h2>
                    <Link
                      reloadDocument
                      className="crm-button secondary"
                      to={'/admin/finance/marketing.csv?' + params}
                    >
                      <Download size={16} aria-hidden="true" />
                      Export {filtered ? 'filtered ' : ''}CSV
                    </Link>
                  </div>
                  <p>
                    Each line shows its share of the bill. Editing an allocation opens the whole bill.
                    Reported CPL is kept separate.
                  </p>
                  <ul className="marketing-list" aria-label="Bills">
                    {lines.map((r, index) => (
                      <li key={r.id + '-' + index}>
                        <div>
                          <strong>{r.description}</strong>
                          <small>
                            {r.date} · {r.allocated ? r.platform + ' · ' + r.destination : 'Unallocated'}
                          </small>
                        </div>
                        <div>
                          <strong>{rupees(r.amountMinor)}</strong>
                          <small>{r.leads === null ? 'Unknown leads' : count(r.leads) + ' leads'}</small>
                        </div>
                        <div>
                          Calculated {formatCpl(pricePerLead(r.amountMinor, r.leads))}
                          <small>Reported {formatCpl(r.reportedMinor)}</small>
                        </div>
                        {r.allocated && (
                          <button
                            className="crm-button secondary"
                            onClick={(e) => open(e.currentTarget, bills.get(r.id))}
                          >
                            Edit allocation
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <div className="settings-empty">
                  No bills match both filters. Clear one to see more results.
                </div>
              )}
            </section>
          ) : (
            <div className="crm-panel settings-empty">
              <h2>No marketing expenses for {monthText(month)}</h2>
              <p>
                Use “Add marketing spend” for a new bill, or choose another month to review past spending.
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
