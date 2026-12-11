import {documentVersionLinks} from './document-version-store.server';
import { documentCategories, documentLimit, documentStatuses, expiryDay, type ClientDocument } from "./document-domain";
import { createHash,randomUUID } from "node:crypto";
import { AppwriteError, createDocument, getDocument, listDocuments, query, updateDocument } from "~/lib/appwrite.server";
import { allow, audit, definitiveWriteRejection, leadFor, writableEnquiry, serialized, staffAccessLock, UnconfirmedMutation, withCurrentTeamManager } from "./crm.server";
import { canUseCRM, isRestrictedManager, type Staff,type Activity } from "./domain";
import { requireActiveTeam } from "./team-scope.server";
import { scanDocument } from "./document-scan.server";
import { downloadFile, fileSignature, privateBucket, removeFile, uploadFile } from "./storage.server";

const extensions: Record<string, readonly string[]> = {
  "application/pdf": ["pdf"], "image/jpeg": ["jpg", "jpeg"], "image/png": ["png"], "image/webp": ["webp"],
};

export function documentExpiry(value: string) {
  if (!value) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const day = new Date(value);
    if (Number.isFinite(+day) && day.toISOString().slice(0, 10) === value) {
      return new Date(value + "T23:59:59.999+05:00").toISOString();
    }
  }
  throw new Response("Enter a valid expiry date.", { status: 400 });
}

export async function documentsFor(staff: Staff, leadId: string, view: "full" | "checklist" = "full") {
  const lead = await leadFor(staff, leadId);
  const teamScoped = isRestrictedManager(staff);
  const documents: ClientDocument[] = [];
  const history=process.env.CRM_DOCUMENT_VERSIONING_ENABLED==="true"?await documentVersionLinks(leadId):null;
  let cursor: string | undefined;
  while (true) {
    const filters = [query("equal", "leadId", [lead.$id]), query("orderDesc", "$createdAt"), query("limit", undefined, [100])];
    if (view === "checklist") filters.push(query("select", undefined, ["$id", "category", "status", "expiresAt", "scannedAt"]));
    else if (teamScoped) filters.push(query("select", undefined, ["$id", "category", "status", "expiresAt", "scannedAt", "reviewVersion"]));
    if (cursor) filters.push(query("cursorAfter", undefined, [cursor]));
    const page = (await listDocuments<ClientDocument>("documents", filters)).documents;
    documents.push(...page);
    if (page.length < 100) {
      if(history){const byId=new Map(documents.map(doc=>[doc.$id,doc]));if(byId.size!==documents.length)throw new Response("Document version history needs review.",{status:503});for(const link of history.links){const previous=byId.get(link.previous),next=byId.get(link.next);if(!previous||!next||previous.category!==next.category)throw new Response("Document version history needs review.",{status:503});previous.superseded=true;previous.replacedBy=next.$id;next.replaces=previous.$id;}const current=await documentVersionLinks(leadId);if(current.version!==history.version||JSON.stringify(current.links)!==JSON.stringify(history.links))throw new Response("Document versions changed. Reload.",{status:409});}
      if (teamScoped || view === "checklist" || history) {const fresh=await leadFor(staff, leadId);if(history&&fresh.version!==lead.version)throw new Response("Enquiry changed. Reload.",{status:409});}
      return { lead, documents, versionLinksVersion:history?.version };
    }
    if (page.at(-1)?.$id === cursor) throw new Response("Could not page documents safely.", {status:503});
    cursor = page.at(-1)!.$id;
  }
}

async function documentFor(id: string) {
  if (!/^[\w][\w.-]{0,35}$/.test(id)) throw new Response("Document not found", { status: 404 });
  try {
    return await getDocument<ClientDocument>("documents", id);
  } catch (error) {
    if (error instanceof AppwriteError && error.status === 404) throw new Response("Document not found", { status: 404 });
    throw error;
  }
}

async function recordOutcome(eventId: string, event: string, details: object) {
  try {
    await updateDocument("activities", eventId, { event, details: JSON.stringify(details) });
  } catch {
    // The durable intent remains available for reconciliation. Never report a committed mutation as failed.
  }
}

export async function uploadClientDocument(staff: Staff, leadId: string, file: File, category: string, expiry: string, submissionId?:string) {
  if(submissionId!==undefined&&!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(submissionId))throw new Response("Reload the upload form before submitting.",{status:400});
  const teamScoped = isRestrictedManager(staff);
  allow(!teamScoped || process.env.ENABLE_TEAM_DOCUMENT_UPLOADS === "true");
  await leadFor(staff, leadId);
  if (!documentCategories.some(item => item === category)) {
    throw new Response("Select a document category.", { status: 400 });
  }
  const expiresAt = documentExpiry(expiry);
  if (!file.size || file.size > documentLimit) {
    throw new Response("Choose a non-empty file up to 20 MB.", { status: 400 });
  }
  const suffix = file.name.split(".").at(-1)?.toLowerCase();
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!file.name.includes(".") || !suffix || !extensions[file.type]?.includes(suffix) || !fileSignature(bytes, file.type)) {
    throw new Response("The extension and file contents must match PDF, JPEG, PNG, or WebP.", { status: 400 });
  }
  await scanDocument(bytes);
  const scannedAt = new Date().toISOString();
  const save = async () => {
    await writableEnquiry(staff, leadId);
    const id = submissionId?createHash("sha256").update(`document-upload:${staff.$id}:${leadId}:${submissionId.toLowerCase()}`).digest("hex").slice(0,36):randomUUID();
    const name=file.name.replace(/[\u0000-\u001f\u007f]/g,"_").slice(-200);
    const checksum=createHash("sha256").update(bytes).digest("hex");
    const fingerprint=submissionId?createHash("sha256").update(JSON.stringify([name,file.type,category,expiresAt,checksum])).digest("hex"):undefined;
    const details={documentId:id,fileId:id,...(fingerprint?{fingerprint}:{})};
    let previous:Activity|undefined;
    if(submissionId){
      try{previous=await getDocument<Activity>("activities",id);}catch(error){if(!(error instanceof AppwriteError&&error.status===404))throw error;}
      if(previous){
        let saved;try{saved=JSON.parse(previous.details);}catch{throw new Response("Upload intent requires administrator reconciliation.",{status:503});}
        if(previous.actor!==staff.$id||previous.entityId!==leadId||previous.entityType!=="lead"||saved.fingerprint!==fingerprint)throw new Response("This upload submission belongs to different content.",{status:409});
        let existing:ClientDocument|undefined;
        try{existing=await getDocument<ClientDocument>("documents",id);}catch(error){if(!(error instanceof AppwriteError&&error.status===404))throw error;}
        if(existing&&existing.leadId===leadId&&existing.fileId===id&&existing.uploadedBy===staff.$id&&existing.checksum===checksum&&existing.name===name&&existing.mime===file.type&&existing.category===category&&existing.scannedAt){await recordOutcome(previous.$id,"Document uploaded",{...details,state:"completed"});return;}
        throw new Response("Upload outcome is unresolved. Ask an administrator to reconcile this submission before retrying.",{status:503});
      }
    }
    const bucket = privateBucket();
    const event = submissionId?await createDocument("activities",{actor:staff.$id,entityId:leadId,entityType:"lead",event:"Document upload requested",details:JSON.stringify({...details,state:"pending"})},id):await audit(staff, leadId, "lead", "Document upload requested", { ...details,state: "pending" });
    let stored;
    try {
      stored = await uploadFile(bucket, new File([bytes], `${id}.${suffix}`, { type: file.type }), documentLimit, id);
    } catch {
      throw new Response("Storage could not confirm the upload. Ask an administrator to check the pending upload before retrying.", { status: 503 });
    }
    const record = {
      leadId, fileId: id, name,
      mime: file.type, category, status: "Pending review", expiresAt, checksum: stored.checksum,
      uploadedBy: staff.$id, scannedAt, reviewVersion: 0, reviewNotes: "",
    };
    try {
      await createDocument("documents", record, id);
    } catch (writeError) {
      let existing;
      try {
        existing = await documentFor(id);
      } catch (error) {
        if (!(error instanceof Response && error.status === 404)) {
          throw new Response("Upload outcome is uncertain. Ask an administrator to reconcile the pending upload.", { status: 503 });
        }
      }
      if (existing && (existing.fileId !== id || existing.leadId !== leadId || existing.checksum !== stored.checksum)) {
        throw new Response("Upload metadata needs administrator reconciliation.", { status: 503 });
      }
      if (!existing) {
        // A failed response alone does not prove a timed-out or interrupted write stopped.
        if (!(writeError instanceof AppwriteError && [400, 401, 403, 404, 422].includes(writeError.status))) {
          throw new Response("Upload outcome is uncertain. Ask an administrator to reconcile the pending upload.", { status: 503 });
        }
        try {
          await removeFile(bucket, id);
        } catch (error) {
          if (!(error instanceof AppwriteError && error.status === 404)) {
            throw new Response("File cleanup needs an administrator. The pending upload identifies the file.", { status: 503 });
          }
        }
        await recordOutcome(event.$id, "Document upload rolled back", { ...details,state: "rolledBack" });
        throw new Response("Metadata could not be saved. The file was removed. You can retry.", { status: 503 });
      }
    }
    await recordOutcome(event.$id, "Document uploaded", { ...details,state: "completed" });
  };
  return serialized(`lead:${leadId}`, () => teamScoped ? withCurrentTeamManager(staff, save) : save());
}

export async function reviewClientDocument(
  staff: Staff, leadId: string, id: string, status: string, expiry: string, notes: string, expected: string,
  expiryReview?: { expectedExpiryDay: string },
) {
  const teamScoped = isRestrictedManager(staff);
  if (teamScoped) await leadFor(staff, leadId);
  if (!documentStatuses.some(item => item === status)) throw new Response("Invalid review status.", { status: 400 });
  const expiresAt = documentExpiry(expiry);
  const review = async () => {
    await writableEnquiry(staff, leadId);
    const doc = await documentFor(id);
    if (teamScoped && doc.leadId !== leadId) throw new Response("Document not found", { status: 404 });
    allow(doc.leadId === leadId);
    if (expiryReview) {
      allow(teamScoped && process.env.CRM_DOCUMENT_EXPIRY_REVIEW_ENABLED === 'true' && process.env.CRM_DOCUMENT_VERSIONING_ENABLED === 'true' && process.env.CRM_TEAM_DOCUMENT_EXPIRY_REVIEW_ENABLED === 'true' && process.env.CRM_MOBILE_DOCUMENT_EXPIRY_REVIEW_ENABLED === 'true' && process.env.CRM_MOBILE_TEAM_DOCUMENT_EXPIRY_REVIEW_ENABLED === 'true' && process.env.CRM_MOBILE_TEAM_DOCUMENT_EXPIRY_UPDATE_ENABLED === 'true');
      if (!expiryReview.expectedExpiryDay || !documentExpiry(expiryReview.expectedExpiryDay)) throw new Response('Choose a valid current expiry date.', { status: 400 });
      if (expiryDay(doc.expiresAt) !== expiryReview.expectedExpiryDay) throw new Response('The expiry changed. Refresh before saving.', { status: 409 });
      const history = await documentVersionLinks(leadId);
      for (const link of history.links.filter(link => link.previous === id || link.next === id)) {
        const relatedId = link.previous === id ? link.next : link.previous;
        let related: ClientDocument;
        try { related = await documentFor(relatedId); } catch (error) { if (error instanceof Response && error.status === 404) throw new Response('Document version history needs reconciliation.', { status: 503 }); throw error; }
        if (related.$id !== relatedId || related.leadId !== leadId || related.category !== doc.category) throw new Response('Document version history needs reconciliation.', { status: 503 });
      }
      if (history.links.some(link => link.previous === id)) throw new Response('This document has been replaced. Refresh before saving.', { status: 409 });
    }
    if (!Number.isFinite(Date.parse(doc.scannedAt || ""))) {
      throw new Response("Re-upload this document to scan it before review.", { status: 409 });
    }
    const version = doc.reviewVersion ?? 0;
    if (String(version) !== expected) throw new Response("This review changed. Refresh before saving.", { status: 409 });
    if (status === doc.status && expiresAt === (doc.expiresAt ?? "") && (teamScoped || notes === (doc.reviewNotes ?? ""))) return;
    const changes = { status, expiresAt, ...(!teamScoped ? { reviewNotes: notes } : {}), reviewVersion: version + 1 };
    const details = { documentId: id, reviewVersion: changes.reviewVersion, status };
    const event = await audit(staff, leadId, "lead", "Document review requested", { ...details, state: "pending" });
    try {
      await updateDocument("documents", id, changes);
    } catch (error) {
      const current = await documentFor(id).catch(() => null);
      if (!current || current.reviewVersion !== changes.reviewVersion || current.status !== status ||
          current.expiresAt !== expiresAt || (!teamScoped && current.reviewNotes !== notes)) {
        if (teamScoped && !definitiveWriteRejection(error)) {
          throw new UnconfirmedMutation("The document review may have saved. Ask an administrator to reconcile it before retrying.");
        }
        throw new Response("Could not confirm the review. Refresh and check the saved record before retrying.", { status: 503 });
      }
    }
    await recordOutcome(event.$id, "Document reviewed", { ...details, state: "completed" });
  };
  return serialized(`lead:${leadId}`, () => teamScoped ? withCurrentTeamManager(staff, review) : review());
}

export async function downloadClientDocument(staff: Staff, id: string, refreshStaff?: () => Promise<Staff>, expiryReview = false) {
  const teamScoped = isRestrictedManager(staff);
  allow(canUseCRM(staff) && (!teamScoped || Boolean(refreshStaff)));
  if (teamScoped) await requireActiveTeam(staff);
  const initial = await documentFor(id);
  return serialized(`lead:${initial.leadId}`, () => {
  const download = async () => {
  const doc = await documentFor(id);
  if (doc.leadId !== initial.leadId) throw new Response("Document moved. Refresh before downloading.", { status: 409 });
  const checkLead = (actor: Staff) => leadFor(actor, doc.leadId).catch(error => {
    if (teamScoped && error instanceof Response && error.status === 404) throw new Response("Document not found", { status: 404 });
    throw error;
  });
  await checkLead(staff);
  if (expiryReview) {
    allow(teamScoped && process.env.CRM_MOBILE_TEAM_DOCUMENT_EXPIRY_PREVIEW_ENABLED === 'true' && process.env.CRM_DOCUMENT_EXPIRY_REVIEW_ENABLED === 'true' && process.env.CRM_DOCUMENT_VERSIONING_ENABLED === 'true' && process.env.CRM_TEAM_DOCUMENT_EXPIRY_REVIEW_ENABLED === 'true' && process.env.CRM_MOBILE_DOCUMENT_EXPIRY_REVIEW_ENABLED === 'true' && process.env.CRM_MOBILE_TEAM_DOCUMENT_EXPIRY_REVIEW_ENABLED === 'true');
    if (!Number.isFinite(Date.parse(doc.expiresAt)) || Date.parse(doc.expiresAt) > Date.now() + 30 * 86400000) throw new Response('Document is no longer in expiry review.', {status: 409});
    const history = await documentVersionLinks(doc.leadId);
    for (const link of history.links.filter(link => link.previous === doc.$id || link.next === doc.$id)) {
      const related = await documentFor(link.previous === doc.$id ? link.next : link.previous).catch(error => { if (error instanceof Response && error.status === 404) throw new Response('Document version history needs reconciliation.', {status: 503}); throw error; });
      if (related.leadId !== doc.leadId || related.category !== doc.category) throw new Response('Document version history needs reconciliation.', {status: 503});
    }
    if (history.links.some(link => link.previous === doc.$id)) throw new Response('Document has been replaced.', {status: 409});
  }
  const extension = Object.hasOwn(extensions, doc.mime) ? extensions[doc.mime][0] : undefined;
  if (!doc.scannedAt || !Number.isFinite(Date.parse(doc.scannedAt)) || !extension) {
    throw new Response("This document must be re-uploaded and scanned before download.", { status: 409 });
  }
  await audit(staff, doc.leadId, "lead", "Document download requested", { documentId: doc.$id });
  if (teamScoped) {
    const current = await refreshStaff!();
    allow(current.active && current.$id === staff.$id && isRestrictedManager(current) && current.teamId === staff.teamId);
    await requireActiveTeam(current);
    await checkLead(current);
  } else await checkLead(staff);
  return downloadFile(privateBucket(), doc.fileId, teamScoped ? `document.${extension}` : doc.name);
  };
  return expiryReview ? serialized(staffAccessLock, download) : download();
  });
}
