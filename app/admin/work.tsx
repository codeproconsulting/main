import { normalizeOfficeTime } from './office-date';
import { randomUUID } from 'node:crypto';
import { appointmentList } from './appointment-list.server';
import { confirmAccess, workEnquiries } from './work-access.server';
import { WorkEnquiry } from './work-enquiry';
import { caseList } from './case-list.server';
import { CaseList } from './case-list';
import { caseOrigin, partnerReturn } from './case-navigation';
import { useTaskDraft } from './task-draft';
import AppointmentList from './appointment-list';
import { AppointmentEditor } from './appointment-editor';
import { CaseStageField, CaseDeadlineField } from './case-progress-fields';
import { workOrigin } from './work-navigation';
import { useLocation } from 'react-router';
import { appointmentServiceType, saveAppointmentServiceType } from './appointment-service-type.server';
import { useStaffDate } from './display-timezone';
import {
  counselorAvailabilityOverrideAvailable,
  leadCounselorAvailability,
} from './counselor-availability.server';
import { partnerFor } from './partners.server';
import CaseReminderSelect from './case-reminder-select';
import { appointmentAttendeesFromForm } from './appointment-attendees';
import { saveAppointmentAttendees } from './appointment-attendees.server';
import { caseReminderSettings, saveCaseReminders } from './case-reminders.server';
import { closedCaseStages } from './reminder-policy';
import { useState } from 'react';
import { Form, Link, data, redirect, useLoaderData, useActionData } from 'react-router';
import type { LoaderFunctionArgs, ActionFunctionArgs } from 'react-router';
import { requireStaff, sameOrigin } from './auth.server';
import { allow, leadFor } from './crm.server';
import { AppwriteError, getDocument } from '~/lib/appwrite.server';
import {
  saveCase,
  saveAppointment,
  appointmentFor,
  updateTeamCase,
  caseFor,
  type CaseRecord,
  type Appointment,
} from './operations.server';
import { canManage, canUseCRM, isRestrictedManager } from './domain';
import { ActionError, Badge, Back, PageHeading, Submit } from './ui';
async function availableCaseSettings(staff: Parameters<typeof caseReminderSettings>[0], id: string) {
  try {
    return await caseReminderSettings(staff, id);
  } catch (error) {
    if (error instanceof Response && error.status === 409) return null;
    throw error;
  }
}
export async function loader({ request, params }: LoaderFunctionArgs) {
  const staff = await requireStaff(request, true),
    url = new URL(request.url),
    calendar = url.pathname.startsWith('/admin/appointments');
  allow(canUseCRM(staff));
  const teamReadOnly = isRestrictedManager(staff);
  if (teamReadOnly && url.searchParams.has('new'))
    throw new Response('Team work queues are read-only.', { status: 403 });
  if (calendar && !params.id && !url.searchParams.has('new')) {
    const result = await appointmentList(staff, url.searchParams);
    const serviceTypeAvailable = !teamReadOnly && process.env.CRM_APPOINTMENT_SERVICE_TYPE_ENABLED === 'true';
    const appointments = result.records.map((row) => ({
      $id: row.$id,
      leadId: row.leadId,
      title: row.title,
      startsAt: row.startsAt,
      endsAt: row.endsAt,
      status: row.status,
      location: teamReadOnly ? '' : row.location,
      ...(serviceTypeAvailable ? { serviceType: appointmentServiceType(row) } : {}),
    }));
    return {
      appointmentList: { ...result, records: appointments },
      serviceTypeAvailable,
      weeklyAvailable: process.env.CRM_APPOINTMENT_WEEK_ENABLED === 'true',
    };
  }
  if (calendar) {
    const raw = params.id
      ? teamReadOnly
        ? await getDocument<Appointment>('appointments', params.id).catch((error) => {
            if (error instanceof AppwriteError && error.status === 404)
              throw new Response('Appointment not found', { status: 404 });
            throw error;
          })
        : await appointmentFor(staff, params.id)
      : null;
    const leadId = raw?.leadId || url.searchParams.get('leadId') || '';
    if (
      !raw &&
      (url.searchParams.getAll('leadId').length > 1 ||
        (leadId && !/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(leadId)))
    )
      throw new Response('Choose a valid enquiry.', { status: 400 });
    const selected = leadId && (!raw || teamReadOnly) ? await leadFor(staff, leadId) : undefined;
    const enquiry =
      selected && !raw
        ? {
            name: selected.name,
            stage: selected.stage,
            country: selected.country,
            service: selected.service,
            version: selected.version,
            unavailable: selected.duplicateOf
              ? 'This enquiry is a duplicate. Choose the retained enquiry.'
              : !selected.owner
                ? 'Assign this enquiry to a counsellor before booking.'
                : '',
          }
        : undefined;
    const record =
      teamReadOnly && raw
        ? {
            $id: raw.$id,
            leadId,
            title: raw.title,
            status: raw.status,
            startsAt: raw.startsAt,
            endsAt: raw.endsAt,
            version: raw.version,
            location: '',
            notes: '',
            owner: '',
          }
        : raw;
    const availability =
      !enquiry?.unavailable &&
      !teamReadOnly &&
      leadId &&
      process.env.CRM_COUNSELOR_AVAILABILITY_ENABLED === 'true' &&
      (!record || record.status === 'Booked')
        ? await leadCounselorAvailability(staff, leadId)
        : null;
    const serviceTypeAvailable = !teamReadOnly && process.env.CRM_APPOINTMENT_SERVICE_TYPE_ENABLED === 'true';
    return {
      calendar: true as const,
      record,
      enquiry,
      leadId,
      teamReadOnly,
      availability,
      serviceTypeAvailable,
      serviceTypeValue: serviceTypeAvailable && record ? appointmentServiceType(record) : '',
      overrideAvailable: !teamReadOnly && counselorAvailabilityOverrideAvailable(staff),
      attendeesAvailable: !teamReadOnly && process.env.CRM_APPOINTMENT_ATTENDEES_ENABLED === 'true',
      calendarExportAvailable: !teamReadOnly && process.env.CRM_APPOINTMENT_CALENDAR_ENABLED === 'true',
      appointmentRemindersAvailable:
        canManage(staff) && process.env.CRM_APPOINTMENT_REMINDER_OFFSETS_ENABLED === 'true',
    };
  }
  const creating = !params.id && url.searchParams.has('new');
  const partnerDirectoryAvailable = !teamReadOnly && process.env.CRM_PARTNER_DIRECTORY_ENABLED === 'true';
  if (!creating && !params.id) {
    if (url.searchParams.has('leadId'))
      throw new Response('Choose an enquiry from Leads or search when creating an application.', {
        status: 400,
      });
    return { caseList: await caseList(staff, url.searchParams), partnerDirectoryAvailable };
  }
  const raw = params.id
    ? !teamReadOnly
      ? await caseFor(staff, params.id)
      : await getDocument<CaseRecord>('cases', params.id).catch((error) => {
          if (error instanceof AppwriteError && error.status === 404)
            throw new Response('Record not found', { status: 404 });
          throw error;
        })
    : null;
  const leadId = raw?.leadId || (!teamReadOnly && url.searchParams.get('leadId')) || '';
  if (
    creating &&
    (['leadId', 'partner'].some((k) => url.searchParams.getAll(k).length > 1) ||
      (leadId && !/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(leadId)) ||
      (url.searchParams.has('partner') && !leadId))
  )
    throw new Response('Choose a valid enquiry.', { status: 400 });
  const parent = leadId ? await leadFor(staff, leadId) : null;
  const enquiry = parent
    ? {
        name: parent.name || 'Unnamed enquiry',
        version: parent.version,
        unavailable: parent.duplicateOf
          ? 'This enquiry is a duplicate. Use the retained enquiry.'
          : !parent.owner
            ? 'Assign this enquiry to a counsellor first.'
            : raw && raw.owner !== parent.owner
              ? 'The assignment changed. Reconcile ownership before editing.'
              : '',
      }
    : null;
  const record =
    teamReadOnly && raw
      ? {
          $id: raw.$id,
          leadId,
          kind: raw.kind,
          institution: raw.institution,
          course: raw.course,
          stage: raw.stage,
          country: raw.country,
          intake: raw.intake,
          deadline: raw.deadline,
          version: raw.version,
          notes: '',
          owner: '',
        }
      : raw;
  const partnerId = url.searchParams.get('partner') || '';
  const selectedPartner =
    partnerId && !record && creating && leadId ? await partnerFor(staff, partnerId) : null;
  await confirmAccess(staff);
  return {
    calendar: false as const,
    enquiry,
    submissionId: creating ? randomUUID() : '',
    caseChecklistAvailable: !teamReadOnly && process.env.CRM_CASE_CHECKLISTS_ENABLED === 'true',
    selectedPartner,
    partnerDirectoryAvailable,
    caseFollowUpsAvailable: process.env.CRM_CASE_FOLLOWUPS_ENABLED === 'true',
    caseTrackingAvailable: !teamReadOnly && process.env.CRM_CASE_TRACKING_ENABLED === 'true',
    caseSettings:
      record &&
      canManage(staff) &&
      process.env.CRM_CASE_REMINDER_OFFSETS_ENABLED === 'true' &&
      record.deadline &&
      !closedCaseStages.includes(record.stage)
        ? await availableCaseSettings(staff, record.$id)
        : null,
    record,
    leadId,
    teamReadOnly,
    creating,
  };
}
export async function action({ request, params }: ActionFunctionArgs) {
  const staff = await requireStaff(request, true);
  sameOrigin(request);
  const url = new URL(request.url);
  const calendar = url.pathname.startsWith('/admin/appointments');
  const backSearch = (calendar ? workOrigin(url.search, true) : caseOrigin(url.search))?.detailSearch || '';
  try {
    if (isRestrictedManager(staff) && !params.id) throw new Response('Access denied', { status: 403 });
    const form = await request.formData();
    if (form.get('intent') === (calendar ? 'appointment-enquiry' : 'case-enquiry')) {
      allow(!params.id && url.searchParams.has('new') && !url.searchParams.has('leadId'));
      const headers = { 'Cache-Control': 'private, no-store' };
      try {
        return data({ result: await workEnquiries(staff, form), error: '', frozen: false }, { headers });
      } catch (error) {
        if (error instanceof Response && error.status !== 400) throw error;
        return data(
          {
            error:
              error instanceof Response
                ? await error.text()
                : 'Search is unavailable. Try again or open the enquiry from Leads.',
            frozen: false,
          },
          { status: error instanceof Response ? 400 : 503, headers },
        );
      }
    }
    if (
      !params.id &&
      (form.getAll('leadId').length !== 1 ||
        url.searchParams.getAll('leadId').length !== 1 ||
        !url.searchParams.get('leadId') ||
        form.get('leadId') !== url.searchParams.get('leadId'))
    )
      throw new Response('The selected enquiry changed. Choose the enquiry again.', { status: 409 });
    if (calendar) {
      normalizeOfficeTime(form, 'startsAt');
      normalizeOfficeTime(form, 'endsAt');
    } else normalizeOfficeTime(form, 'deadline');
    if (calendar && form.get('intent') === 'appointment-reminders') {
      if (!params.id || !canManage(staff)) throw new Response('Access denied', { status: 403 });
      const appointment = await appointmentFor(staff, params.id);
      const changes = new FormData();
      changes.set('id', appointment.$id);
      changes.set('leadId', appointment.leadId);
      for (const key of ['version', 'reminderOffsets', 'reason'])
        changes.set(key, String(form.get(key) ?? ''));
      await saveAppointment(staff, changes, undefined, 'reminders');
      return redirect('/admin/appointments/' + appointment.$id + backSearch);
    }
    if (calendar && form.get('intent') === 'appointment-service-type') {
      await saveAppointmentServiceType(
        staff,
        params.id || '',
        Number(form.get('version')),
        String(form.get('serviceType') ?? ''),
        String(form.get('reason') ?? ''),
      );
      return redirect(`/admin/appointments/${params.id}${backSearch}`);
    }
    if (calendar && form.get('intent') === 'appointment-attendees') {
      await saveAppointmentAttendees(
        staff,
        params.id || '',
        Number(form.get('version')),
        appointmentAttendeesFromForm(form),
      );
      return redirect(`/admin/appointments/${params.id}${backSearch}`);
    }
    if (!calendar && form.get('intent') === 'case-reminders') {
      allow(!!params.id && canManage(staff));
      if (form.getAll('reviewer').length !== 1 || form.get('reviewer') === ':unavailable')
        throw new Response('Choose an available reviewer or explicitly select no management reviewer.', {
          status: 400,
        });
      await saveCaseReminders(
        staff,
        params.id!,
        Number(form.get('version')),
        String(form.get('reminderOffsets') ?? ''),
        String(form.get('reviewer') ?? ''),
        String(form.get('reason') ?? ''),
      );
      return redirect(`/admin/applications/${params.id}${backSearch}`);
    }
    if (calendar && !isRestrictedManager(staff) && (form.get('id') || '') !== (params.id || ''))
      throw new Response('Appointment reference changed. Reload the appointment.', { status: 409 });
    if (
      !calendar &&
      !isRestrictedManager(staff) &&
      (form.getAll('id').length !== 1 || form.get('id') !== (params.id || ''))
    )
      throw new Response('The selected application changed. Reload the case.', { status: 409 });
    if (isRestrictedManager(staff)) {
      if (calendar) {
        const record = await saveAppointment(staff, form, params.id);
        return redirect(`/admin/appointments/${record.$id}${backSearch}`);
      }
      return redirect(`/admin/applications/${await updateTeamCase(staff, params.id!, form)}${backSearch}`);
    }
    if (calendar) {
      const record = await saveAppointment(staff, form);
      return redirect('/admin/appointments/' + record.$id + backSearch);
    }
    const submissionId = params.id ? undefined : String(form.get('submissionId') || '');
    if (
      !params.id &&
      (!url.searchParams.has('new') ||
        form.getAll('submissionId').length !== 1 ||
        !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(submissionId!))
    )
      throw new Response('Start a new application from the current enquiry.', { status: 400 });
    if (form.getAll('leadId').length !== 1 || form.getAll('selectedLeadVersion').length !== 1)
      throw new Response('Reopen the current enquiry before saving.', { status: 409 });
    const record = await saveCase(staff, form, submissionId);
    return redirect('/admin/applications/' + record.$id + backSearch);
  } catch (error) {
    if (error instanceof Response) {
      if ([400, 409, 503].includes(error.status))
        return data(
          { error: await error.text(), frozen: error.status === 503 || (!calendar && error.status === 409) },
          { status: error.status },
        );
      throw error;
    }
    return data(
      { error: 'Could not save. Refresh to check the latest state before retrying.', frozen: true },
      { status: 503 },
    );
  }
}
export default function Work() {
  const { search } = useLocation();
  const loaded = useLoaderData<typeof loader>(),
    result = useActionData<typeof action>();
  if (loaded.appointmentList)
    return (
      <AppointmentList
        list={loaded.appointmentList}
        weeklyAvailable={loaded.weeklyAvailable}
        serviceTypeAvailable={loaded.serviceTypeAvailable}
      />
    );
  if (loaded.calendar)
    return (
      <AppointmentEditor
        key={JSON.stringify([loaded.record?.$id, loaded.record?.version, loaded.leadId])}
        {...loaded}
        origin={workOrigin(search, true)}
        error={result?.error}
        frozen={result?.frozen}
      />
    );
  if (loaded.caseList)
    return <CaseList list={loaded.caseList} directory={loaded.partnerDirectoryAvailable} />;
  return (
    <Cases
      key={JSON.stringify([
        loaded.record?.$id,
        loaded.record?.version,
        loaded.leadId,
        loaded.selectedPartner?.id,
      ])}
      loaded={loaded}
      error={result?.error}
      frozen={result?.frozen}
      search={search}
    />
  );
}
function Cases({
  loaded,
  error,
  frozen,
  search,
}: {
  loaded: Extract<ReturnType<typeof useLoaderData<typeof loader>>, { calendar: false }>;
  error?: string;
  frozen?: boolean;
  search: string;
}) {
  const {
    caseChecklistAvailable,
    selectedPartner,
    partnerDirectoryAvailable,
    caseFollowUpsAvailable,
    caseTrackingAvailable,
    caseSettings,
    record,
    leadId,
    enquiry,
    submissionId,
    teamReadOnly,
  } = loaded;
  const displayDate = useStaffDate();
  const [kind, setKind] = useState(record?.kind ?? 'Education');
  const [candidate, setCandidate] = useState<{ kind: string; stage: string }>();
  const step = candidate?.kind === kind ? candidate.stage : record?.stage;
  const progress = { kind, stage: step, choose: (stage: string) => setCandidate({ kind, stage }) };
  const drafts = useTaskDraft();
  const main = drafts.guard('case', frozen || !!enquiry?.unavailable, () => {
      setKind(record?.kind || 'Education');
      setCandidate(undefined);
    }),
    reminders = drafts.guard('case-reminders', frozen || !!enquiry?.unavailable);
  const base = '/admin/applications';
  const location = useLocation();
  const origin =
    caseOrigin(search) ?? (selectedPartner ? caseOrigin(partnerReturn(leadId, selectedPartner.id)) : null);
  const back = <Back to={origin?.url || base}>{origin?.label || 'Back to applications'}</Back>;
  const createUrl = base + '?new=1' + (origin ? '&' + origin.detailSearch.slice(1) : '');
  const childSearch = origin?.detailSearch || '';
  const casePath = record ? base + '/' + encodeURIComponent(record.$id) : '';
  const unavailableReviewer =
    !!caseSettings?.reviewer && !caseSettings.people.some((p) => p.id === caseSettings.reviewer);
  if (!enquiry && !record)
    return (
      <>
        {back}
        <PageHeading
          eyebrow="New application"
          title="Choose an enquiry"
          description="Select an assigned enquiry to start a new case."
        />
        <WorkEnquiry start={createUrl} type="case" />
      </>
    );
  return (
    <>
      {drafts.prompt}
      {back}
      <PageHeading
        eyebrow={teamReadOnly ? 'Team application' : record?.kind || 'New case'}
        title={record?.institution || 'New application'}
        description={
          record
            ? [record.course, record.country, record.intake].filter(Boolean).join(' · ')
            : 'Confirm the enquiry before creating a new case.'
        }
      />
      <section className="crm-panel crm-case-context crm-padded">
        <h2>{enquiry?.name || 'Enquiry'}</h2>
        {record && (
          <>
            <p>
              <Badge>{record.stage}</Badge> ·{' '}
              {record.deadline
                ? (closedCaseStages.includes(record.stage) ? 'Previous deadline ' : 'Due ') +
                  displayDate(record.deadline)
                : 'No deadline'}
            </p>
            <small>Case {record.$id}</small>
          </>
        )}
        {!record && <small>Enquiry {leadId}</small>}
        {selectedPartner && (
          <p>
            Directory selection · {selectedPartner.name} · {selectedPartner.country}
          </p>
        )}
        <div className="crm-actions">
          <Link
            className="crm-button secondary"
            to={
              '/admin/leads/' +
              encodeURIComponent(leadId) +
              (record ? (childSearch || '?from=case') + '&caseRef=' + encodeURIComponent(record.$id) : '')
            }
          >
            Open lead
          </Link>
          {!record && (
            <Link className="crm-button secondary" to={createUrl}>
              Change enquiry
            </Link>
          )}
          {!record && partnerDirectoryAvailable && (
            <Link
              className="crm-button secondary"
              to={
                '/admin/partners?leadId=' +
                encodeURIComponent(leadId) +
                (selectedPartner ? '&selected=' + encodeURIComponent(selectedPartner.id) : '')
              }
            >
              Choose partner
            </Link>
          )}
          {record && caseChecklistAvailable && (
            <Link className="crm-button secondary" to={casePath + '/checklist' + childSearch}>
              Document checklist
            </Link>
          )}
          {record && caseTrackingAvailable && (
            <Link className="crm-button secondary" to={casePath + '/tracking' + childSearch}>
              Tracking details
            </Link>
          )}
          {record && caseFollowUpsAvailable && (
            <Link className="crm-button secondary" to={casePath + '/follow-ups' + childSearch}>
              Case follow-ups
            </Link>
          )}
        </div>
      </section>
      <ActionError error={error || enquiry?.unavailable} />
      {frozen && (
        <p role="status">
          Check what was saved before making another change.{' '}
          <Link reloadDocument to={location.pathname + location.search}>
            Reload current record
          </Link>
        </p>
      )}
      {!record && enquiry?.unavailable ? null : (
        <Form
          method="post"
          key={'main-' + main.reset}
          onChange={main.onChange}
          onSubmit={main.onSubmit}
          className="crm-panel crm-padded crm-form"
        >
          <h2>{record ? 'Stage and deadline' : 'Application details'}</h2>
          <fieldset className="crm-case-form" disabled={main.disabled}>
            <input name="version" type="hidden" value={record?.version ?? 0} />
            {!teamReadOnly && (
              <>
                <input name="id" type="hidden" value={record?.$id ?? ''} />
                <input name="leadId" type="hidden" value={leadId} />
                <input type="hidden" name="selectedLeadVersion" value={enquiry?.version} />
                {!record && <input name="submissionId" type="hidden" value={submissionId} />}
              </>
            )}
            {teamReadOnly ? (
              <CaseStageField {...progress} />
            ) : (
              <>
                <div className="crm-two-col">
                  <label>
                    Service
                    <select
                      name={record ? undefined : 'kind'}
                      disabled={Boolean(record)}
                      value={kind}
                      onChange={(event) => setKind(event.target.value)}
                    >
                      <option>Education</option>
                      <option>Immigration</option>
                    </select>
                    {record && <input type="hidden" name="kind" value={record.kind} />}
                  </label>
                  <CaseStageField {...progress} />
                </div>
                <label>
                  {kind === 'Education' ? 'University / institution' : 'Visa category'}
                  <input
                    name="institution"
                    required
                    maxLength={300}
                    defaultValue={record?.institution ?? selectedPartner?.name}
                  />
                </label>
                <label>
                  {kind === 'Education' ? 'Course' : 'Case description (optional)'}
                  <input
                    name="course"
                    required={kind === 'Education'}
                    maxLength={300}
                    defaultValue={record?.course}
                  />
                </label>
                <div className="crm-two-col">
                  <label>
                    Destination
                    <input
                      name="country"
                      required
                      maxLength={150}
                      defaultValue={record?.country ?? selectedPartner?.country}
                    />
                  </label>
                  <label>
                    Intake
                    <input name="intake" maxLength={100} defaultValue={record?.intake} />
                  </label>
                </div>
              </>
            )}
            <CaseDeadlineField kind={kind} stage={step} deadline={record?.deadline} />
            {!teamReadOnly && (
              <label>
                Internal notes
                <textarea name="notes" maxLength={10000} rows={4} defaultValue={record?.notes} />
              </label>
            )}
            <div>
              <Submit>{record ? 'Update application' : 'Create application'}</Submit>
            </div>
          </fieldset>
          {main.controls}
        </Form>
      )}
      {caseSettings && (
        <section className="crm-panel crm-padded">
          <h2>Deadline reminders & review</h2>
          <p>
            Choose the owner’s reminder times and one responsible manager. This does not grant application
            access.
          </p>
          <Form
            key={'reminders-' + reminders.reset}
            method="post"
            className="crm-form"
            onChange={reminders.onChange}
            onSubmit={reminders.onSubmit}
          >
            <fieldset className="crm-case-form" disabled={reminders.disabled}>
              <input type="hidden" name="intent" value="case-reminders" />
              <input type="hidden" name="version" value={caseSettings.version} />
              <CaseReminderSelect value={caseSettings.reminderOffsets} />
              <label>
                Responsible reviewer
                <select
                  name="reviewer"
                  defaultValue={unavailableReviewer ? ':unavailable' : caseSettings.reviewer}
                >
                  {unavailableReviewer && (
                    <option disabled value=":unavailable">
                      Reviewer unavailable
                    </option>
                  )}
                  <option value="">No management reviewer</option>
                  {caseSettings.people.map((person) => (
                    <option key={person.id} value={person.id}>
                      {person.name}
                    </option>
                  ))}
                </select>
              </label>
              {unavailableReviewer && (
                <p role="status">
                  The assigned reviewer is unavailable. Choose another reviewer or explicitly select no
                  management reviewer.
                </p>
              )}
              <label>
                Reminder setting reason
                <textarea name="reason" required maxLength={2000} />
              </label>
              <Submit>Save application reminders</Submit>
            </fieldset>
            {reminders.controls}
          </Form>
        </section>
      )}
    </>
  );
}
