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
  const [draft, setDraft] = useState(deadline || '');
  const valid = !draft || (/T.*(?:Z|[+-]\d{2}:\d{2})$/.test(draft) && Number.isFinite(Date.parse(draft)));
  const closed = closedCaseStages.includes(allowedStage(kind, stage));
  return (
    <div>
      <label>
        Deadline (ISO with timezone)
        <input
          name="deadline"
          value={draft}
          maxLength={40}
          onChange={(e) => setDraft(e.target.value)}
          aria-invalid={!valid}
          placeholder="2030-01-07T17:00:00+05:00"
        />
      </label>
      <p className="crm-muted" role="status">
        {valid
          ? draft
            ? 'Deadline in your time zone · ' + fmt(draft)
            : 'No deadline'
          : 'Include a valid date, time and timezone.'}
        {closed
          ? ' · Saving this stage stops deadline reminders.'
          : draft && valid
            ? ' · Reminders follow the saved deadline and settings.'
            : ' · No deadline reminders.'}
      </p>
    </div>
  );
}
