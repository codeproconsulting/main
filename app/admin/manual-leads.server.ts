import { createHash } from "node:crypto";
import {firstContactDelayMinutes} from "./first-contact.server";
import { AppwriteError, createDocument, getDocument, updateDocument } from "~/lib/appwrite.server";
import { emailKey, leadServices, phoneKey } from "~/lib/lead-contact";
import { allow, definitiveWriteRejection, field, serialized, staffAccessLock, UnconfirmedMutation } from "./crm.server";
import { canAccessLead, canManage, canUseCRM, type Activity, type Lead, type Staff, type Task } from "./domain";

async function optionalLead(id: string) {
  try {
    return await getDocument<Lead>("leads", id);
  } catch (error) {
    if (error instanceof AppwriteError && error.status === 404) return null;
    throw error;
  }
}

export async function createManualLead(staff: Staff, form: FormData) {
  allow(staff.active && canUseCRM(staff));
  const token = field(form, "submissionId", 36);
  const expectedAssignment = field(form, "expectedAssignment", 12);
  if(expectedAssignment&&!['self','unassigned'].includes(expectedAssignment))throw new Response("Invalid assignment expectation.",{status:400});
  const name = field(form, "name", 200);
  const email = emailKey(field(form, "email", 254));
  const phone = field(form, "phone", 80);
  const normalizedPhone = phoneKey(phone);
  const service = field(form, "service", 100);
  const country = field(form, "country", 150);
  const notes = field(form, "notes", 4000);
  if (!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(token)) {
    throw new Response("Refresh the lead form before submitting.", { status: 400 });
  }
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !normalizedPhone || !leadServices.includes(service)) {
    throw new Response("Enter a name, valid email and phone number, and choose a service.", { status: 400 });
  }
  const id = createHash("sha256").update(`manual-lead:${staff.$id}:${token.toLowerCase()}`).digest("hex").slice(0, 36);
  return serialized(`lead:${id}`,()=>serialized(staffAccessLock, async () => {
    const actor = await getDocument<Staff>("staff", staff.$id);
    allow(actor.active && !actor.revocationPending && canUseCRM(actor));
    if(expectedAssignment&&(actor.role==="counselor"?"self":canManage(actor)?"unassigned":"")!==expectedAssignment)throw new Response("Your assignment role changed. Review this enquiry online.",{status:409});
    const complete = () => updateDocument("activities", id, {
      event: "Manual lead created", details: JSON.stringify({ state: "completed" }),
    }).catch(() => undefined);
    const existing = await optionalLead(id);
    if (existing) {
      allow(canAccessLead(actor, existing));
      if (existing.name !== name || existing.email !== email || existing.phone !== phone ||
          existing.service !== service || existing.country !== country || existing.details !== JSON.stringify(notes ? { notes } : {})) {
        throw new Response("This form was already used. Open a new form to add another lead.", { status: 409 });
      }
      const journal=await getDocument<Activity>("activities",id).catch(error=>{if(error instanceof AppwriteError&&error.status===404)return null;throw error;});
      if(journal?.event==="Manual lead creation requested"){
        let saved:{initialDue?:unknown};try{saved=JSON.parse(journal.details);}catch{throw new UnconfirmedMutation("Manual enquiry intent needs reconciliation.");}
        if(saved.initialDue!==undefined){
          const taskId=createHash("sha256").update(`manual-initial-follow-up:${id}`).digest("hex").slice(0,36);
          const task=await getDocument<Task>("tasks",taskId).catch(()=>null);
          if(journal.actor!==actor.$id||journal.entityId!==id||journal.entityType!=="lead"||typeof saved.initialDue!=="string"||!task||task.leadId!==id||task.owner!==existing.owner||task.dueAt!==saved.initialDue||task.title!=="Initial enquiry follow-up")throw new UnconfirmedMutation("Manual enquiry and initial follow-up need reconciliation.");
          try{await updateDocument("activities",id,{event:"Manual lead created",details:JSON.stringify({state:"completed",initialDue:saved.initialDue})});}catch{throw new UnconfirmedMutation("Manual enquiry and follow-up audit need reconciliation.");}
          return existing;
        }
      }
      await complete();
      return existing;
    }

    const owner = canManage(actor) ? "" : actor.$id;
    const policy=process.env.CRM_NEXT_ACTION_ENFORCE_ENABLED==="true"&&Boolean(owner);
    const fingerprint=createHash("sha256").update(JSON.stringify([name,email,phone,service,country,notes,owner])).digest("hex");
    let initialDue=policy?new Date(Date.now()+firstContactDelayMinutes()*60000).toISOString():"";
    try {
      await createDocument("activities", {
        actor: actor.$id, entityId: id, entityType: "lead", event: "Manual lead creation requested",
        details: JSON.stringify({ state: "pending",...(policy?{initialDue,fingerprint}:{}) }),
      }, id);
    } catch (error) {
      if (!(error instanceof AppwriteError && error.status === 409)) {if(policy&&!definitiveWriteRejection(error))throw new UnconfirmedMutation("Manual enquiry intent needs reconciliation.");throw error;}
      const pending = await getDocument<Activity>("activities", id);
      allow(pending.actor === actor.$id && pending.entityId === id && pending.entityType === "lead" &&
        pending.event === "Manual lead creation requested");
      let saved:{initialDue?:unknown;fingerprint?:unknown};try{saved=JSON.parse(pending.details);}catch{throw new UnconfirmedMutation("Manual enquiry intent needs reconciliation.");}
      if(policy){if(typeof saved.initialDue!=="string"||!Number.isFinite(Date.parse(saved.initialDue))||typeof saved.fingerprint!=="string")throw new UnconfirmedMutation("Manual enquiry follow-up needs reconciliation.");if(saved.fingerprint!==fingerprint)throw new Response("This form already requested different enquiry details. Use the original form or ask an administrator.",{status:409});initialDue=saved.initialDue;}
      else if(saved.initialDue!==undefined)throw new UnconfirmedMutation("Manual enquiry policy changed; its pending follow-up needs reconciliation.");
    }
    if(policy){
      const {createAssignmentNextAction}=await import("./next-action.server");
      const taskId=createHash("sha256").update(`manual-initial-follow-up:${id}`).digest("hex").slice(0,36);
      await createAssignmentNextAction({$id:taskId,leadId:id,owner,title:"Initial enquiry follow-up",dueAt:initialDue,status:"Open",outcome:"",version:1});
    }
    const payload = {
      name, email, phone, phoneKey: normalizedPhone, emailKey: email, service, country,
      source: "Manual entry", stage: "New", owner, ...(process.env.CRM_ASSIGNMENT_TIMESTAMP_ENABLED==="true"&&owner?{assignedAt:new Date().toISOString()}:{}), priority: "Normal", nextFollowUp: initialDue,
      details: JSON.stringify(notes ? { notes } : {}), version: 1,
      ...(process.env.ENABLE_FIRST_CONTACT_TASKS === "true" ? { firstContactState: policy ? "skipped" : "pending" } : {}),
    };
    let lead;
    try {
      lead = await createDocument("leads", payload, id);
    } catch (error) {
      const current = await optionalLead(id).catch(() => null);
      if (current && Object.entries(payload).every(([key, value]) => current[key as keyof typeof payload] === value)) {
        lead = current;
      } else {
        if (!policy && definitiveWriteRejection(error)) throw error;
        throw new UnconfirmedMutation("The lead creation outcome is uncertain. Ask an administrator to reconcile it before retrying.");
      }
    }
    if(policy){try{await updateDocument("activities",id,{event:"Manual lead created",details:JSON.stringify({state:"completed",initialDue})});}catch{throw new UnconfirmedMutation("Manual enquiry and follow-up audit need reconciliation.");}}else await complete();
    return lead;
  }));
}
