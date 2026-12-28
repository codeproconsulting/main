import { useState } from 'react';
import { Form, Link, useLocation } from 'react-router';
import { leadServices } from '~/lib/lead-contact';
import type { Appointment } from './calendar.server';
import type { leadCounselorAvailability } from './counselor-availability.server';
import { useStaffDate, useStaffTimezone } from './display-timezone';
import { officeDateTimeInput } from './office-date';
import { ActionError, Back, Badge, PageHeading, Submit } from './ui';
import { useTaskDraft, type TaskFormGuard } from './task-draft';
import AppointmentAttendeesForm, { AppointmentAttendeeFields } from './appointment-attendees-form';
import { parseStoredAppointmentAttendees } from './appointment-attendees';
import { AppointmentEnquiry } from './appointment-enquiry';
import AppointmentReminderSelect from './appointment-reminder-select';
import type { workOrigin } from './work-navigation';

type Settings = {
  record: Appointment | null;
  leadId: string;
  enquiry?: {
    name: string;
    service: string;
    country: string;
    stage: string;
    version: number;
    unavailable: string;
  };
  teamReadOnly: boolean;
  availability: Awaited<ReturnType<typeof leadCounselorAvailability>> | null;
  overrideAvailable: boolean;
  serviceTypeAvailable: boolean;
  serviceTypeValue: string;
  attendeesAvailable: boolean;
  appointmentRemindersAvailable: boolean;
  calendarExportAvailable: boolean;
  origin: ReturnType<typeof workOrigin>;
  error?: string;
  frozen?: boolean;
};
function BookingFields({ settings, guard }: { settings: Settings; guard: TaskFormGuard }) {
  const {
    record,
    teamReadOnly: team,
    leadId,
    availability,
    overrideAvailable,
    serviceTypeAvailable,
    attendeesAvailable,
    appointmentRemindersAvailable,
  } = settings;
  const timezone = useStaffTimezone();
  const day = settings.origin?.url.startsWith('/admin/appointments/week?')
    ? new URLSearchParams(settings.origin.detailSearch).get('day')
    : '';
  const start = record ? officeDateTimeInput(record.startsAt) : day ? day + 'T09:00' : '',
    end = record ? officeDateTimeInput(record.endsAt) : day ? day + 'T09:30' : '';
  const [starts, setStarts] = useState(start),
    [ends, setEnds] = useState(end),
    [status, setStatus] = useState(record?.status ?? 'Booked');
  const stamp = (v: string) => Date.parse(v + '+05:00');
  const closed = !!record && record.status !== 'Booked';
  const moving = !!record && !closed && (stamp(starts) !== stamp(start) || stamp(ends) !== stamp(end));
  const badTime = !!starts && !!ends && !(stamp(ends) > stamp(starts));
  const invalid = badTime || (moving && status !== 'Booked');
  const reasonRequired =
    moving || status === 'Cancelled' || status === 'No show' || (!record && appointmentRemindersAvailable);
  const slot = !closed && status === 'Booked';
  const saveLabel = !record
    ? 'Book appointment'
    : moving
      ? 'Save new time'
      : status !== record.status
        ? 'Save outcome'
        : 'Save changes';
  return (
    <Form
      method="post"
      onChange={guard.onChange}
      onSubmit={(event) => {
        if (invalid) event.preventDefault();
        else guard.onSubmit(event);
      }}
      className="crm-panel crm-padded"
    >
      <fieldset disabled={guard.disabled} className="crm-booking-form crm-form">
        <input type="hidden" name="id" value={record?.$id ?? ''} />
        <input type="hidden" name="version" value={record?.version ?? 0} />
        {!team && (
          <>
            <input type="hidden" name="leadId" value={leadId} />
            {settings.enquiry && (
              <input type="hidden" name="selectedLeadVersion" value={settings.enquiry.version} />
            )}

            {!record && serviceTypeAvailable && <ServiceField value="" />}
            <label>
              Title
              <input
                name="title"
                required
                maxLength={300}
                defaultValue={record?.title}
                placeholder="Course shortlist consultation"
              />
            </label>
          </>
        )}
        {record && !closed ? (
          <label>
            Status
            <select name="status" value={status} onChange={(e) => setStatus(e.target.value)}>
              {['Booked', 'Completed', 'Cancelled', 'No show'].map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
          </label>
        ) : (
          <input name="status" type="hidden" value={status} />
        )}
        {slot ? (
          <>
            <div className="crm-two-col">
              <label>
                Start (PKT)
                <input
                  type="datetime-local"
                  name="startsAt"
                  step="any"
                  required
                  value={starts}
                  onChange={(e) => setStarts(e.target.value)}
                  aria-invalid={badTime}
                />
              </label>
              <label>
                End (PKT)
                <input
                  type="datetime-local"
                  name="endsAt"
                  step="any"
                  required
                  value={ends}
                  onChange={(e) => setEnds(e.target.value)}
                  aria-invalid={badTime}
                />
              </label>
            </div>
            {badTime && (
              <p role="alert" className="crm-alert">
                End must be after start. For an overnight meeting, choose the next date.
              </p>
            )}
            <small>Choose the time in Pakistan. Your appointment list uses {timezone}.</small>
            {availability && (
              <aside className="crm-panel crm-padded">
                <h2>Assigned counselor availability</h2>
                {availability.schedule ? (
                  <>
                    <p>Weekly hours ({availability.schedule.timezone}):</p>
                    <ul>
                      {availability.schedule.windows.map((window) => (
                        <li key={window.day}>
                          {
                            ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][
                              window.day
                            ]
                          }
                          : {String(Math.floor(window.start / 60)).padStart(2, '0')}:
                          {String(window.start % 60).padStart(2, '0')}–
                          {String(Math.floor(window.end / 60)).padStart(2, '0')}:
                          {String(window.end % 60).padStart(2, '0')}
                          {window.end < window.start ? ' (next day)' : ''}
                        </li>
                      ))}
                    </ul>
                    {!availability.schedule.windows.length && <p>No available days have been selected.</p>}
                    {availability.leaveInvalid ? (
                      <p>Days off could not be confirmed.</p>
                    ) : (
                      availability.leave &&
                      availability.leave.length > 0 && (
                        <>
                          <p>Days off (inclusive):</p>
                          <ul>
                            {availability.leave.map((range) => (
                              <li key={range.start}>
                                {range.start} – {range.end}
                              </li>
                            ))}
                          </ul>
                        </>
                      )
                    )}
                  </>
                ) : (
                  <p>Availability is not available for this counselor. Confirm their hours directly.</p>
                )}
                <p>
                  {availability.enforced
                    ? 'Bookings outside these hours are blocked; hours may change before saving.'
                    : 'Hours are informational and may change.'}{' '}
                  Booking always checks appointment conflicts.
                </p>
              </aside>
            )}
            {overrideAvailable && (!record || moving) && (
              <label>
                Availability override reason (only outside recorded hours)
                <textarea name="availabilityOverrideReason" maxLength={1000} rows={2} />
              </label>
            )}
          </>
        ) : (
          <>
            <input type="hidden" name="startsAt" value={record?.startsAt} />
            <input type="hidden" name="endsAt" value={record?.endsAt} />
            {moving && (
              <p role="alert" className="crm-alert">
                Save or discard your time change before recording an outcome. Choose Booked to review your new
                time.
              </p>
            )}
          </>
        )}
        {!team && (
          <label>
            Location or meeting URL
            <input name="location" maxLength={1000} defaultValue={record?.location} />
          </label>
        )}
        {attendeesAvailable && !record && (
          <>
            <h2>Attendees</h2>
            <AppointmentAttendeeFields markChanged={guard.markChanged} />
          </>
        )}
        {!record && appointmentRemindersAvailable && <AppointmentReminderSelect />}
        {reasonRequired && (
          <label>
            {moving
              ? 'Reason for time change'
              : !record
                ? 'Reason for reminder settings'
                : 'Reason for outcome'}
            <input name="reason" required maxLength={2000} />
          </label>
        )}
        {!team && (
          <label>
            Internal notes
            <textarea name="notes" maxLength={10000} rows={4} defaultValue={record?.notes} />
          </label>
        )}
        <div className="crm-actions">
          <button type="submit" className="crm-button" disabled={invalid || guard.disabled}>
            {saveLabel}
          </button>
          {guard.controls}
        </div>
      </fieldset>
    </Form>
  );
}

function ServiceField({ value }: { value: string }) {
  return (
    <label>
      Service
      <select name="serviceType" defaultValue={value}>
        <option value="">Not recorded</option>
        {leadServices.map((service) => (
          <option key={service}>{service}</option>
        ))}
      </select>
    </label>
  );
}

export function AppointmentEditor(settings: Settings) {
  const {
    record,
    teamReadOnly: team,
    serviceTypeAvailable,
    serviceTypeValue,
    appointmentRemindersAvailable,
    attendeesAvailable,
    calendarExportAvailable,
    origin,
    error,
    frozen,
  } = settings;
  const location = useLocation();
  const drafts = useTaskDraft();
  const form = drafts.guard('booking', frozen),
    attendees = drafts.guard('attendees', frozen),
    service = drafts.guard('service', frozen),
    reminders = drafts.guard('reminders', frozen);
  const display = useStaffDate();
  const booked = record?.status === 'Booked';
  const start = '/admin/appointments?new=1' + (origin ? '&' + origin.detailSearch.slice(1) : '');
  const selected = settings.enquiry;
  return (
    <>
      {drafts.prompt}
      <Back to={origin?.url || '/admin/appointments'}>{origin?.label || 'Back to appointments'}</Back>
      <div className="crm-booking-header">
        <PageHeading
          title={record?.title || 'New appointment'}
          eyebrow={team ? 'Team appointment' : 'Appointments'}
          description={
            record
              ? display(record.startsAt) + ' – ' + display(record.endsAt)
              : selected
                ? 'Confirm the enquiry and choose a meeting time.'
                : 'Choose an assigned enquiry to book with its counsellor.'
          }
        >
          {record && (
            <>
              <Badge>{record.status}</Badge>
              <Link
                className="crm-button secondary"
                to={
                  '/admin/leads/' +
                  record.leadId +
                  (origin?.detailSearch || '?from=booking') +
                  '&booking=' +
                  record.$id
                }
              >
                Open lead
              </Link>
            </>
          )}
        </PageHeading>
      </div>
      {!record && !selected && <AppointmentEnquiry start={start} />}
      {selected && (
        <section className="crm-panel crm-meeting">
          <div>
            <h2>{selected.name || 'Unnamed enquiry'}</h2>
            <span>{[selected.service, selected.country, selected.stage].filter(Boolean).join(' · ')}</span>
            <small>Reference {settings.leadId}</small>
            {!!selected.unavailable && <p role="alert">{selected.unavailable}</p>}
          </div>
          <Link className="crm-button secondary" to={start}>
            Change enquiry
          </Link>
        </section>
      )}
      <ActionError error={error} />
      {frozen && (
        <p className="crm-alert">
          Check the latest appointment before saving again. A change may already have been recorded.{' '}
          <Link to={location.pathname + location.search} reloadDocument>
            Reload from server
          </Link>
        </p>
      )}
      {record && !booked && (
        <p className="crm-panel crm-padded">
          Closed appointment. The time, outcome and attendees are fixed.
          {!team && ' Create a new appointment to meet again.'}
        </p>
      )}
      {(record ? !team || booked : selected && !selected.unavailable) && (
        <BookingFields key={form.reset} settings={settings} guard={form} />
      )}
      {record && !team && (
        <>
          {attendeesAvailable && booked && (
            <AppointmentAttendeesForm
              key={'attendees' + attendees.reset}
              version={record.version}
              initial={parseStoredAppointmentAttendees(record.attendees)}
              guard={attendees}
            />
          )}
          {appointmentRemindersAvailable && booked && (
            <section className="crm-panel crm-padded">
              <h2>Reminders</h2>
              <Form
                method="post"
                key={'reminders' + reminders.reset}
                onChange={reminders.onChange}
                onSubmit={reminders.onSubmit}
              >
                <fieldset className="crm-form crm-booking-form" disabled={reminders.disabled}>
                  <input type="hidden" name="intent" value="appointment-reminders" />
                  <input type="hidden" name="version" value={record.version} />
                  <AppointmentReminderSelect value={record.reminderOffsets} />
                  <label>
                    Reason for changing reminders
                    <input name="reason" required maxLength={2000} />
                  </label>
                  <div>
                    <Submit>Save reminder times</Submit>
                  </div>
                  {reminders.controls}
                </fieldset>
              </Form>
            </section>
          )}
          {serviceTypeAvailable && (
            <section className="crm-panel crm-padded">
              <h2>Appointment service</h2>
              <Form
                method="post"
                key={'service' + service.reset}
                onChange={service.onChange}
                onSubmit={service.onSubmit}
              >
                <fieldset className="crm-form crm-booking-form" disabled={service.disabled}>
                  <input type="hidden" name="intent" value="appointment-service-type" />
                  <input type="hidden" name="version" value={record.version} />
                  <ServiceField value={serviceTypeValue} />
                  <label>
                    Reason
                    <input name="reason" required maxLength={1000} />
                  </label>
                  <div>
                    <Submit>Save appointment service</Submit>
                  </div>
                  {service.controls}
                </fieldset>
              </Form>
            </section>
          )}
          {calendarExportAvailable && booked && (
            <p>
              <a
                className="crm-button secondary"
                href={'/admin/appointments/' + record.$id + '/calendar.ics'}
              >
                Download calendar file
              </a>{' '}
              <span className="crm-muted">
                Includes title, time and location. Internal notes stay private.
              </span>
            </p>
          )}
        </>
      )}
    </>
  );
}
