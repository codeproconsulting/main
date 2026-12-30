import { useEffect, useRef, useState } from 'react';
import {
  Form,
  Link,
  data,
  useActionData,
  useBlocker,
  useLoaderData,
  useNavigation,
  useRevalidator,
  type ActionFunctionArgs,
  type LoaderFunctionArgs,
} from 'react-router';
import { ArrowLeft, ArrowRight, CalendarDays, Wallet } from 'lucide-react';
import { boundedBody } from '~/lib/request-body.server';
import { requireStaff, sameOrigin } from './auth.server';
import { officeToday } from './office-date';
import { amountMinor, monthText, monthStep, rupees } from './marketing';
import { officeLedger, changeFunding } from './office-ledger.server';
import { CashCard } from './executive';
import { Back, PageHeading } from './ui';
import type { FundsCommand, FundingLine, FundsReport } from './ceo';

const headers = { 'Cache-Control': 'private, no-store' };
const selected = (request: Request) =>
  new URL(request.url).searchParams.get('month') || officeToday().slice(0, 7);
export async function loader({ request }: LoaderFunctionArgs) {
  const refresh = () => requireStaff(request);
  return data(await officeLedger(await refresh(), selected(request), refresh), { headers });
}
export async function action({ request }: ActionFunctionArgs) {
  sameOrigin(request);
  const refresh = () => requireStaff(request),
    actor = await refresh();
  if (request.method !== 'POST') throw new Response('Method not allowed.', { status: 405, headers });
  if (request.headers.get('Content-Type')?.split(';')[0] !== 'application/x-www-form-urlencoded')
    throw new Response('Invalid form.', { status: 415, headers });
  try {
    const fields = new URLSearchParams(await (await boundedBody(request, 8192, 'Office funds')).text());
    const body = Object.fromEntries(fields);
    if ([...fields].length !== Object.keys(body).length || body.month !== selected(request))
      throw new Response('Reload the selected month.', { status: 409 });
    const ack = await changeFunding(actor, body, refresh);
    return data(
      {
        ok: true,
        error: '',
        notice:
          ack.intent === 'receive'
            ? 'CEO funds recorded.'
            : 'Transfer voided. The balance has been updated.',
        submissionId: ack.submissionId,
        held: false,
      },
      { headers },
    );
  } catch (e) {
    if (e instanceof Response && ![400, 409, 413].includes(e.status) && e.status < 500) throw e;
    const status = e instanceof Response ? e.status : 503;
    return data(
      {
        ok: false,
        error:
          status >= 500
            ? 'Save unconfirmed. Check the register before recording this transfer again.'
            : await (e as Response).text(),
        notice: '',
        submissionId: '',
        held: status !== 400,
      },
      { status, headers },
    );
  }
}
const path = (month: string) => '/admin/finance/funds?month=' + month;
export default function OfficeFunds() {
  const r = useLoaderData<typeof loader>(),
    result = useActionData<typeof action>();
  return (
    <div className="ceo ceo-register">
      <Back to={'/admin/finance?month=' + r.month}>Office expenses</Back>
      <PageHeading
        eyebrow="Office finance"
        title="CEO funds"
        description="Record each transfer when it arrives. Unspent funds and shortfalls carry forward."
      />
      <div className="ceo-period">
        {!!monthStep(r.month, -1) && (
          <Link aria-label="Previous month" to={path(monthStep(r.month, -1))}>
            <ArrowLeft size={18} />
          </Link>
        )}
        <Form method="get" className="crm-actions" key={r.month}>
          <label>
            Month
            <input name="month" type="month" defaultValue={r.month} required max={r.today.slice(0, 7)} />
          </label>
          <button className="crm-button secondary">View month</button>
        </Form>
        {r.month < r.today.slice(0, 7) && (
          <Link aria-label="Next month" to={path(monthStep(r.month, 1))}>
            <ArrowRight size={18} />
          </Link>
        )}
      </div>
      {result?.ok && (
        <p role="status" className="crm-success">
          {result.notice}
        </p>
      )}
      <FundsEditor key={r.month} report={r} />
    </div>
  );
}
function FundsEditor({ report: r }: { report: FundsReport }) {
  const [amount, setAmount] = useState(''),
    [note, setNote] = useState(''),
    [receivedOn, setDate] = useState(r.through);
  const [correction, choose] = useState<FundingLine>(),
    [reason, setReason] = useState('');
  const [review, setReview] = useState<FundsCommand>(),
    [error, setError] = useState('');
  const { state } = useNavigation(),
    busy = state !== 'idle',
    result = useActionData<typeof action>(),
    revalidator = useRevalidator();
  const submitted = useRef(false),
    form = useRef<HTMLElement>(null),
    lastResult = useRef(result);
  const dirty = !!(amount || note || correction || review || receivedOn !== r.through);
  const blocker = useBlocker(() => dirty && !submitted.current);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  useEffect(() => {
    if (state === 'idle') submitted.current = false;
    if (result !== lastResult.current) {
      lastResult.current = result;
      if (result && !result.ok) {
        setError(result.error);
        if (!result.held) setReview(undefined);
      } else if (result?.ok) {
        setAmount('');
        setDate(r.through);
        setReason('');
        choose(undefined);
        setNote('');
        setReview(undefined);
        setError('');
      }
    }
  }, [result, state, r.through]);
  const held = !!review && (review.version !== r.version || !!(error && result?.held));
  function clear() {
    setAmount('');
    setDate(r.through);
    setReason('');
    choose(undefined);
    setNote('');
    setReview(undefined);
    setError('');
  }
  function begin() {
    setError('');
    const entry = {
      currency: 'PKR' as const,
      month: r.month,
      version: r.version,
      submissionId: r.submissionId,
    };
    if (correction) {
      if (!reason.trim()) return setError('Enter a reason for this correction.');
      setReview({ ...entry, intent: 'void', id: correction.id, reason: reason.trim() });
    } else {
      if (!amountMinor(amount))
        return setError('Enter a positive PKR amount with up to two decimal places.');
      if (!receivedOn.startsWith(r.month + '-') || receivedOn > r.through)
        return setError('Choose a valid date in this month.');
      setReview({ ...entry, intent: 'receive', receivedOn, amount: amount.trim(), note: note.trim() });
    }
  }
  const delta = correction ? -correction.amountMinor : amountMinor(amount) || 0;
  return (
    <>
      {blocker.state === 'blocked' && (
        <div className="crm-alert" role="alert">
          <p>Discard this transfer draft?</p>
          <div className="crm-actions">
            <button type="button" onClick={() => blocker.reset()}>
              Keep editing
            </button>
            <button type="button" onClick={() => blocker.proceed()}>
              Discard and leave
            </button>
          </div>
        </div>
      )}
      <div className="ceo-fund-grid">
        <CashCard cash={r} />
        <section className="crm-panel ceo-editor" tabIndex={-1} ref={form} aria-label="Record CEO funds">
          <h2>
            <Wallet aria-hidden size={19} />
            {review ? 'Review transfer' : correction ? 'Void transfer' : 'Money received from CEO'}
          </h2>
          {!!error && (
            <p role="alert" className="crm-alert">
              {error}
            </p>
          )}
          {review ? (
            <Form
              method="post"
              onSubmit={(event) => {
                if (submitted.current || held) {
                  event.preventDefault();
                  return;
                }
                submitted.current = true;
              }}
            >
              {Object.entries(review).map(([key, value]) => (
                <input key={key} type="hidden" name={key} value={value} />
              ))}
              <dl className="crm-details">
                <div>
                  <dt>{correction ? 'Remove from balance' : 'Received'}</dt>
                  <dd>{rupees(Math.abs(delta))}</dd>
                </div>
                <div>
                  <dt>Date</dt>
                  <dd>{correction?.receivedOn || receivedOn}</dd>
                </div>
                {!!(reason || note) && (
                  <div>
                    <dt>{correction ? 'Reason' : 'Note'}</dt>
                    <dd>{reason || note}</dd>
                  </div>
                )}
                <div>
                  <dt>New balance</dt>
                  <dd>{rupees(r.remainingMinor + delta)}</dd>
                </div>
              </dl>
              {held ? (
                <>
                  <p role="alert">Check the register and review the latest balance before continuing.</p>
                  <button
                    type="button"
                    className="crm-button secondary"
                    disabled={busy}
                    onClick={() => {
                      clear();
                      revalidator.revalidate();
                    }}
                  >
                    Check register
                  </button>
                </>
              ) : (
                <div className="crm-actions">
                  <button className="crm-button" disabled={busy}>
                    {correction ? 'Confirm void' : 'Confirm funds'}
                  </button>
                  <button
                    type="button"
                    className="crm-button secondary"
                    disabled={busy}
                    onClick={() => {
                      setError('');
                      setReview(undefined);
                    }}
                  >
                    Edit
                  </button>
                </div>
              )}
            </Form>
          ) : (
            <form
              className="crm-form"
              onSubmit={(event) => {
                event.preventDefault();
                begin();
              }}
            >
              {correction ? (
                <>
                  <p>
                    {correction.receivedOn} · {rupees(correction.amountMinor)} ·{' '}
                    {correction.note || 'CEO transfer'}
                  </p>
                  <label>
                    Reason for voiding
                    <input
                      value={reason}
                      onChange={(event) => setReason(event.target.value)}
                      maxLength={300}
                      required
                    />
                  </label>
                </>
              ) : (
                <>
                  <div className="settings-pair">
                    <label>
                      Date received
                      <input
                        type="date"
                        value={receivedOn}
                        min={r.month + '-01'}
                        max={r.through}
                        required
                        onChange={(event) => setDate(event.target.value)}
                      />
                    </label>
                    <label>
                      Amount in PKR
                      <input
                        inputMode="decimal"
                        placeholder="0.00"
                        required
                        maxLength={20}
                        value={amount}
                        onChange={(event) => setAmount(event.target.value)}
                      />
                    </label>
                  </div>
                  <label>
                    Note (optional)
                    <input
                      maxLength={200}
                      value={note}
                      placeholder="e.g. Office cash"
                      onChange={(event) => setNote(event.target.value)}
                    />
                  </label>
                </>
              )}
              <div className="crm-actions">
                <button className="crm-button" disabled={busy}>
                  {correction ? 'Review correction' : 'Review transfer'}
                </button>
                {dirty && (
                  <button className="crm-button secondary" type="button" disabled={busy} onClick={clear}>
                    Cancel
                  </button>
                )}
              </div>
            </form>
          )}
        </section>
      </div>
      <section className="crm-panel ceo-history">
        <h2>
          <CalendarDays aria-hidden size={19} /> Transfers · {monthText(r.month)}
        </h2>
        {r.entries.length === 0 ? (
          <p>No transfers recorded this month.</p>
        ) : (
          <ul>
            {r.entries.map((line) => (
              <li key={line.id}>
                <div>
                  <strong>{line.note || 'CEO transfer'}</strong>
                  <small>
                    {line.receivedOn}
                    {line.voidedAt ? ' · Voided · ' + line.voidReason : ''}
                  </small>
                </div>
                <strong>
                  {line.voidedAt ? <s>{rupees(line.amountMinor)}</s> : rupees(line.amountMinor)}
                </strong>
                {!line.voidedAt && (
                  <button
                    type="button"
                    className="crm-button secondary"
                    disabled={busy || dirty}
                    onClick={() => {
                      setError('');
                      choose(line);
                      form.current?.focus();
                    }}
                  >
                    Void transfer
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
