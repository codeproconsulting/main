import {leadServices} from '~/lib/lead-contact';
import {enforceCounselorAvailability} from './counselor-availability.server';
import { createHash } from "node:crypto";
import { AppwriteError, createDocument, getDocument, updateDocument } from "~/lib/appwrite.server";
import { appointmentReminderSetting, appointmentCalendarLock, appointmentTime, assertCalendarAvailable, type Appointment } from "./calendar.server";
import { allow, definitiveWriteRejection, field, serialized, staffAccessLock, UnconfirmedMutation, writableEnquiry } from "./crm.server";
import { canManage, canUseCRM, isRestrictedManager, type Activity, type Staff } from "./domain";
import {appointmentAttendeeData} from './appointment-attendees';

async function readIfPresent<T>(collection:string,id:string) {
  try { return await getDocument<T>(collection,id); }
  catch (error) { if (error instanceof AppwriteError && error.status===404) return null; throw error; }
}

export async function bookAppointment(staff:Staff,leadId:string,form:FormData) {
  const submissionId = field(form,"submissionId",36).toLowerCase();
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(submissionId)) {
    throw new Response("Reload the enquiry to start a new booking.",{status:400});
  }
  const expectedVersionRaw = form.has("expectedLeadVersion") ? field(form,"expectedLeadVersion",16) : undefined;
  if (expectedVersionRaw !== undefined && (process.env.CRM_OFFLINE_APPOINTMENT_DRAFT_ENABLED !== "true" || !/^[1-9]\d{0,14}$/.test(expectedVersionRaw) || !Number.isSafeInteger(Number(expectedVersionRaw)))) {
    throw new Response("Offline appointment review is unavailable or invalid.",{status:400});
  }
  const expectedLeadVersion = expectedVersionRaw === undefined ? undefined : Number(expectedVersionRaw);
  const title = field(form,"title",300), location = field(form,"location",1000), availabilityOverrideReason=field(form,"availabilityOverrideReason",1000);
  const startsAt = appointmentTime(field(form,"startsAt",40)), endsAt = appointmentTime(field(form,"endsAt",40));
  if (!title || endsAt <= startsAt) throw new Response("Enter a title and an end time after the start.",{status:400});
  const appointmentId = createHash("sha256").update(`booking:${staff.$id}:${leadId}:${submissionId}`).digest("hex").slice(0,36);
  const reminderSetting=form.has("reminderOffsets")?appointmentReminderSetting(field(form,"reminderOffsets",16)):undefined;
  let attendeeSetting:ReturnType<typeof appointmentAttendeeData>|undefined;
  if(form.has('attendees')){let value;try{value=JSON.parse(field(form,'attendees',4000));}catch{throw new Response('Invalid attendee details.',{status:400});}attendeeSetting=appointmentAttendeeData(value);}
  const serviceType=form.has('serviceType')?field(form,'serviceType',100):undefined;
  if(serviceType!==undefined&&(process.env.CRM_APPOINTMENT_SERVICE_TYPE_ENABLED!=='true'||(serviceType!==''&&!leadServices.includes(serviceType))))throw new Response('Appointment service is unavailable or invalid.',{status:400});
  const fingerprint = createHash("sha256").update(JSON.stringify([title,startsAt,endsAt,location,...(reminderSetting?[reminderSetting.reminderOffsets]:[]),...(attendeeSetting?[attendeeSetting.attendees]:[]),...(availabilityOverrideReason?['availabilityOverride',availabilityOverrideReason]:[]),...(serviceType!==undefined?['serviceType',serviceType]:[])])).digest("hex");

  const book = async () => {
    const actor = await getDocument<Staff>("staff",staff.$id);
    allow(actor.active && canUseCRM(actor) && !isRestrictedManager(actor) && !actor.revocationPending);
    if(reminderSetting)allow(canManage(actor));
    const lead = await writableEnquiry(actor,leadId);
    if (expectedLeadVersion !== undefined && lead.version !== expectedLeadVersion) throw new Response("The enquiry changed. Review it before booking.",{status:409});
    if (!lead.owner) throw new Response("Assign the enquiry before booking an appointment.",{status:400});
    const owner = await getDocument<Staff>("staff",lead.owner);
    allow(owner.active && canUseCRM(owner) && !owner.revocationPending && (process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED!=="true" || !isRestrictedManager(owner)));

    const intent = await readIfPresent<Activity>("activities",appointmentId);
    let record = await readIfPresent<Appointment>("appointments",appointmentId);
    const details = {appointmentId,owner:lead.owner,fingerprint,startsAt,endsAt,...(availabilityOverrideReason?{availabilityOverrideReason}: {})};
    const matchesPending = (item:Appointment) => item.leadId===leadId&&item.owner===lead.owner&&item.title===title&&item.startsAt===startsAt&&item.endsAt===endsAt&&item.location===location&&item.notes===""&&item.status==="Booked"&&item.version===1&&(!reminderSetting||item.reminderOffsets===reminderSetting.reminderOffsets)&&(!attendeeSetting||item.attendees===attendeeSetting.attendees)&&(serviceType===undefined||item.serviceType===serviceType);
    if (intent) {
      const original = JSON.parse(intent.details);
      if (intent.actor !== actor.$id || intent.entityId !== leadId || original.appointmentId !== appointmentId || original.fingerprint !== fingerprint) {
        throw new Response("This booking form was already used for different details.",{status:409});
      }
      if (record && (record.leadId !== leadId || record.owner !== lead.owner)) throw new Response("Reconcile the appointment assignment first.",{status:409});
      if (original.state === "completed") {
        if (record) return record;
        throw new Response("The original booking is missing. Ask an administrator to check the history.",{status:409});
      }
      if (original.owner !== lead.owner) throw new Response("The enquiry assignment changed during booking.",{status:409});
      if(record&&process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED==="true"&&!matchesPending(record))throw new UnconfirmedMutation("The pending booking differs from its request. Reconcile it before retrying.");
    } else if (record) {
      throw new Response("The booking history needs reconciliation.",{status:409});
    }
    // A confirmed retry returns the original result above, even if the enquiry
    // has since changed. A new reservation must still match the reviewed lead.
    if (!record) {
      if (form.has("selectedLeadVersion") && field(form,"selectedLeadVersion",16) !== String(lead.version))
        throw new Response("The enquiry changed. Review it again before booking.",{status:409});
      enforceCounselorAvailability(owner,startsAt,endsAt,actor,availabilityOverrideReason);
      await assertCalendarAvailable(lead.owner,[{startsAt,endsAt}],new Set());
      if (!intent) {
        await createDocument("activities",{actor:actor.$id,entityId:leadId,entityType:"lead",event:"Appointment booking requested",
          details:JSON.stringify({...details,state:"pending"})},appointmentId);
      }
      try {
        record = await createDocument("appointments",{leadId,owner:lead.owner,title,startsAt,endsAt,location,notes:"",status:"Booked",version:1,...reminderSetting,...attendeeSetting,...(serviceType!==undefined?{serviceType}:{})},appointmentId);
      } catch (error) {
        if (definitiveWriteRejection(error)) throw error;
        record = await readIfPresent<Appointment>("appointments",appointmentId).catch(()=>null);
        if (!record || !matchesPending(record)) {
          throw new UnconfirmedMutation("Booking was not confirmed. Reconcile the appointment before releasing the calendar lock.");
        }
      }
    }
    try{await updateDocument("activities",appointmentId,{event:"Appointment booked",details:JSON.stringify({...details,state:"completed"})});}
    catch(error){if(attendeeSetting||serviceType!==undefined||availabilityOverrideReason||process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED==='true')throw new UnconfirmedMutation('Appointment booked but its audit needs reconciliation.');throw error;}
    return record;
  };
  return serialized(`lead:${leadId}`,()=>serialized(staffAccessLock,()=>serialized(appointmentCalendarLock,book)));
}
