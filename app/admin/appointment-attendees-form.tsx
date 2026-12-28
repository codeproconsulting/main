import { useState } from 'react';
import type { TaskFormGuard } from './task-draft';
import { Form } from 'react-router';
import { Submit } from './ui';
import type { AppointmentAttendee } from './appointment-attendees';

export function AppointmentAttendeeFields({
  initial = [],
  markChanged,
}: {
  initial?: AppointmentAttendee[];
  markChanged?: TaskFormGuard['markChanged'];
}) {
  const [rows, setRows] = useState<AppointmentAttendee[]>(initial);
  return (
    <>
      <input type="hidden" name="attendeesPresent" value="1" />
      <p>Names and optional email addresses are recorded here. No invitations are sent.</p>
      {rows.map((row, index) => (
        <div className="crm-two-col" key={index}>
          <label>
            Attendee {index + 1} name
            <input
              name="attendeeName"
              maxLength={100}
              required
              value={row.name}
              onChange={(event) =>
                setRows(rows.map((item, i) => (i === index ? { ...item, name: event.target.value } : item)))
              }
            />
          </label>
          <label>
            Email (optional)
            <input
              name="attendeeEmail"
              type="email"
              maxLength={254}
              value={row.email}
              onChange={(event) =>
                setRows(rows.map((item, i) => (i === index ? { ...item, email: event.target.value } : item)))
              }
            />
          </label>
          <button
            type="button"
            className="crm-button secondary"
            onClick={(e) => {
              markChanged?.(e.currentTarget);
              setRows(rows.filter((_, i) => i !== index));
            }}
          >
            Remove attendee {index + 1}
          </button>
        </div>
      ))}
      {rows.length < 10 && (
        <button
          type="button"
          className="crm-button secondary"
          onClick={(e) => {
            markChanged?.(e.currentTarget);
            setRows([...rows, { name: '', email: '' }]);
          }}
        >
          Add attendee
        </button>
      )}
    </>
  );
}
export default function AppointmentAttendeesForm({
  version,
  initial,
  guard,
}: {
  version: number;
  initial: AppointmentAttendee[];
  guard: TaskFormGuard;
}) {
  return (
    <section className="crm-panel crm-padded">
      <h2>Attendees</h2>
      <Form method="post" onChange={guard.onChange} onSubmit={guard.onSubmit}>
        <fieldset disabled={guard.disabled} className="crm-form crm-booking-form">
          <input type="hidden" name="intent" value="appointment-attendees" />
          <input type="hidden" name="version" value={version} />
          <AppointmentAttendeeFields initial={initial} markChanged={guard.markChanged} />
          <div>
            <Submit>Save attendees</Submit>
          </div>
          {guard.controls}
        </fieldset>
      </Form>
    </section>
  );
}
