import { officeDateTimeInput } from './office-date';
import { snoozedDue } from './task-snooze';
import { useStaffDate } from './display-timezone';
import TaskReminderSelect from './task-reminder-select';
import { useState } from 'react';
import { Form } from 'react-router';
import { taskTypes, priorities, type Task } from './domain';
import { Submit } from './ui';
import type { TaskFormGuard } from './task-draft';
type Props = {
  guard: TaskFormGuard;
  task: Pick<Task, '$id' | 'dueAt' | 'version' | 'taskType' | 'taskPriority' | 'reminderOffsets'>;
  detailsAvailable?: boolean;
  remindersAvailable?: boolean;
};

export default function TaskActionForm(props: Props) {
  return <TaskEditor key={props.task.$id + ':' + props.task.version + ':' + props.guard.reset} {...props} />;
}
function TaskEditor({ guard, task, detailsAvailable, remindersAvailable }: Props) {
  const [intent, setIntent] = useState('complete');
  const [preset, setPreset] = useState('1h');
  const [reference, setReference] = useState<number>();
  const fmt = useStaffDate();
  const estimate = reference ? snoozedDue(task.dueAt, preset, reference) : null;
  return (
    <Form method="post" className="crm-form" onChange={guard.onChange} onSubmit={guard.onSubmit}>
      <fieldset className="task-edit-fields" disabled={guard.disabled}>
        <input type="hidden" name="id" value={task.$id} />
        <input type="hidden" name="version" value={task.version} />
        <label>
          Action
          <select
            name="intent"
            value={intent}
            onChange={(event) => {
              setIntent(event.target.value);
              if (event.target.value === 'snooze') setReference(Date.now());
            }}
          >
            <option value="complete">Complete follow-up</option>
            {detailsAvailable && <option value="classify">Change task type / priority</option>}
            {remindersAvailable && <option value="reminders">Change reminder times</option>}
            <option value="reschedule">Reschedule follow-up</option>
            <option value="snooze">Snooze follow-up</option>
            <option value="cancel">Cancel follow-up</option>
          </select>
        </label>
        <label>
          Outcome or change reason
          <input name="outcome" required maxLength={2000} placeholder="What happened?" />
        </label>
        {intent === 'reminders' && <TaskReminderSelect value={task.reminderOffsets} />}{' '}
        {intent === 'classify' && (
          <>
            <label>
              Task type
              <select name="taskType" defaultValue={task.taskType || 'General'}>
                {taskTypes.map((value) => (
                  <option key={value}>{value}</option>
                ))}
              </select>
            </label>
            <label>
              Task priority
              <select name="taskPriority" defaultValue={task.taskPriority || 'Normal'}>
                {priorities.map((value) => (
                  <option key={value}>{value}</option>
                ))}
              </select>
            </label>
          </>
        )}
        {intent === 'reschedule' && (
          <label>
            New due date and time (PKT)
            <input
              type="datetime-local"
              step="any"
              name="dueAt"
              defaultValue={officeDateTimeInput(task.dueAt)}
              required
            />
          </label>
        )}
        {intent === 'snooze' && (
          <>
            <label>
              Snooze duration
              <select
                name="snoozeFor"
                value={preset}
                onChange={(event) => {
                  setPreset(event.target.value);
                  setReference(Date.now());
                }}
              >
                <option value="1h">1 hour</option>
                <option value="1d">1 day</option>
                <option value="3d">3 days</option>
              </select>
            </label>
            <p role="status">
              Current due · {fmt(task.dueAt)}
              <br />
              Estimated due · {estimate ? fmt(estimate) : 'Unavailable'}
            </p>
            <p className="crm-muted">
              The interval starts at the later of the current due time and the time you save.
            </p>
          </>
        )}
        <Submit>Update follow-up</Submit>
      </fieldset>
      {guard.controls}
    </Form>
  );
}
