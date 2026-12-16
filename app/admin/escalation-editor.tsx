import { useState } from 'react';
import { Form } from 'react-router';

type Recipient = { id: string; name: string; hours: string };
export type EscalationProblem = { recipient: string; hours: string; reason: 'conflict' | 'invalid' | 'unconfirmed' };
const rule = (hours: string) => (hours === '0' ? 'Off' : hours === '1' ? '1 hour overdue' : hours + ' hours overdue');
const valid = (hours: string) => /^(?:0|[1-9][0-9]{0,2})$/.test(hours) && Number(hours) <= 720;

export default function EscalationEditor({
  people,
  problem,
  busy,
}: {
  people: Recipient[];
  problem?: EscalationProblem;
  busy: boolean;
}) {
  const [selected, setSelected] = useState(problem?.recipient || '');
  const [draft, setDraft] = useState(problem?.hours || '');
  const [review, setReview] = useState<{ id: string; hours: string; expected: string }>();
  const [message, setMessage] = useState('');
  const current = people.find((person) => person.id === selected);
  const issue = problem?.recipient === selected ? problem : undefined;
  const unknown = issue?.reason === 'unconfirmed';
  const ready = !!current && valid(draft) && draft !== current.hours && !unknown;
  const confirmed = ready && review?.id === selected && review?.hours === draft && review.expected === current.hours;
  const stale = !!review && review.expected !== current?.hours;
  const reset = () => {
    setSelected('');
    setDraft('');
    setReview(undefined);
    setMessage('');
  };
  if (!people.length && !selected) return <p>No eligible management recipients are available.</p>;
  return (
    <Form
      method="post"
      className="crm-form"
      onSubmit={(event) => {
        if (confirmed) {
          setReview(undefined);
          return;
        }
        if (!confirmed) {
          event.preventDefault();
          if (current && ready) {
            setReview({ id: selected, hours: draft, expected: current.hours });
            setMessage('');
          }
        }
      }}
    >
      <input type="hidden" name="intent" value="task-escalation" />
      <label>
        Responsible manager
        <select
          name="recipient"
          required
          value={selected}
          disabled={busy || unknown}
          onChange={(event) => {
            if (current && draft !== current.hours) {
              setMessage('Discard the current draft or save it before changing recipient.');
              return;
            }
            const id = event.target.value;
            setSelected(id);
            setDraft(people.find((person) => person.id === id)?.hours || '');
            setReview(undefined);
            setMessage('');
          }}
        >
          <option value="">Choose a manager</option>
          {selected && !current && (
            <option value={selected} disabled>
              Unavailable recipient
            </option>
          )}
          {people.map((person) => (
            <option key={person.id} value={person.id}>
              {person.name} · {rule(person.hours)}
            </option>
          ))}
        </select>
      </label>
      {message && <p role="status">{message}</p>}
      {selected && (
        <>
          {!current && (
            <p role="alert">This recipient is no longer available. Reload the directory to check access.</p>
          )}
          {(stale || issue?.reason === 'conflict') && (
            <p role="alert">The setting changed. Compare the current rule with your draft and review again.</p>
          )}
          {issue?.reason === 'invalid' && (
            <p role="alert">Check the recipient and enter 0 to turn off escalation or 1–720 hours.</p>
          )}
          {unknown && (
            <p role="alert">
              The save was not confirmed. Reload current settings and ask an operator to check the change before
              retrying.
            </p>
          )}
          <input type="hidden" name="expectedHours" value={current?.hours ?? ''} />
          <label>
            Overdue hours
            <input
              name="overdueHours"
              type="number"
              min={0}
              max={720}
              step={1}
              required
              value={draft}
              readOnly={busy || confirmed || unknown || !current}
              onChange={(event) => {
                setDraft(event.target.value);
                setReview(undefined);
                setMessage('');
              }}
            />
          </label>
          <p role="status">
            Current rule · {current ? rule(current.hours) : 'Unavailable'}
            <br />
            Your draft · {valid(draft) ? rule(draft) : 'Enter a whole number from 0 to 720'}
          </p>
          <div className="crm-actions">
            {confirmed && (
              <button
                type="button"
                className="crm-button secondary"
                disabled={busy}
                onClick={() => setReview(undefined)}
              >
                Edit change
              </button>
            )}
            {!unknown && (
              <button type="submit" className="crm-button" disabled={busy || !ready}>
                {confirmed ? 'Save escalation setting' : 'Review escalation'}
              </button>
            )}
            {unknown ? (
              <a className="crm-button secondary" href="/admin/settings">
                Reload settings
              </a>
            ) : (
              <button type="button" className="crm-button secondary" disabled={busy} onClick={reset}>
                Discard draft
              </button>
            )}
          </div>
        </>
      )}
    </Form>
  );
}
