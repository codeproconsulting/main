import { officeDateTimeInput, officeDateTimeValue } from './office-date';
import { useState } from 'react';
import { caseStagesFor } from './domain';
import { closedCaseStages } from './reminder-policy';
import { useStaffDate } from './display-timezone';

function allowedStage(kind: string, stage?: string) {
  const allowed = caseStagesFor(kind);
  return stage && allowed.includes(stage) ? stage : allowed[0];
}

export function CaseStageField({
  kind,
  stage,
  choose,
}: {
  kind: string;
  stage?: string;
  choose: (stage: string) => void;
}) {
  return (
    <label>
      Stage
      <select name="stage" value={allowedStage(kind, stage)} onChange={(event) => choose(event.target.value)}>
        {caseStagesFor(kind).map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
    </label>
  );
}

export function CaseDeadlineField({ kind, stage, deadline }: { kind: string; stage?: string; deadline?: string }) {
  const fmt = useStaffDate();
  const [draft, setDraft] = useState(officeDateTimeInput(deadline));
  let instant = '';
  try { instant = officeDateTimeValue(draft); } catch { /* Incomplete clock input */ }
  const valid = !draft || Boolean(instant);
  const closed = closedCaseStages.includes(allowedStage(kind, stage));
  return (
    <div>
      <label>
        Deadline (PKT)
        <input
          name="deadline" type="datetime-local" step="any"
          value={draft}
          maxLength={40}
          onChange={(e) => setDraft(e.target.value)}
          aria-invalid={!valid}
        />
      </label>
      <p className="crm-muted" role="status">
        {valid
          ? draft
            ? 'Deadline in your time zone · ' + fmt(instant)
            : 'No deadline'
          : 'Choose a valid date and time.'}
        {closed
          ? ' · Saving this stage stops deadline reminders.'
          : draft && valid
            ? ' · Reminders follow the saved deadline and settings.'
            : ' · No deadline reminders.'}
      </p>
    </div>
  );
}
