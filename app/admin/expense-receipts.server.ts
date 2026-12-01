import { createHash,randomUUID } from "node:crypto";
import { AppwriteError,createDocument,getDocument, updateDocument } from "~/lib/appwrite.server";
import { allow, audit, serialized, staffAccessLock, UnconfirmedMutation } from "./crm.server";
import { canUseFinance } from "./finance.server";
import type { Activity,Staff } from "./domain";
import { scanDocument } from "./document-scan.server";
import { downloadFile, fileSignature, privateBucket, uploadFile } from "./storage.server";

export const receiptLimit = 5 * 1024 * 1024;
type ReceiptExpense = {
  $id: string; description: string; receiptFileId?: string; receiptName?: string;
  receiptMime?: string; receiptChecksum?: string; receiptScannedAt?: string;
};
const formats: Record<string, string[]> = { "application/pdf":["pdf"], "image/png":["png"], "image/jpeg":["jpg","jpeg"] };
function expenseId(id: string) {
  if (!/^[a-f0-9]{32}$/.test(id)) throw new Response("Expense not found.", { status:404 });
}
async function currentOwner(staff: Staff) {
  allow(canUseFinance(staff));
  allow(canUseFinance(await getDocument<Staff>("staff", staff.$id)));
}
export async function expenseReceipt(staff: Staff, id: string) {
  expenseId(id);
  await currentOwner(staff);
  const row = await getDocument<ReceiptExpense>("expenses", id);
  return { id: row.$id, description: row.description, receiptName: row.receiptFileId && row.receiptScannedAt ? row.receiptName : "" };
}
export async function nativeExpenseReceipt(staff:Staff,id:string){
  expenseId(id);await currentOwner(staff);
  const row=await getDocument<ReceiptExpense>("expenses",id);await currentOwner(staff);
  const verified=Boolean(row.receiptFileId&&row.receiptName&&Number.isFinite(Date.parse(row.receiptScannedAt??""))&&formats[row.receiptMime??""]&&/^[a-f0-9]{64}$/.test(row.receiptChecksum??""));
  return {id:row.$id,description:row.description,receiptName:verified?row.receiptName!:"",mime:verified?row.receiptMime!:"",canDownload:verified,canAttach:!row.receiptFileId,maxBytes:receiptLimit,...(!row.receiptFileId?{submissionId:randomUUID()}:{})};
}
export async function attachExpenseReceipt(staff: Staff, id: string, file: File,submissionId?:string) {
  expenseId(id);
  await currentOwner(staff);
  if(submissionId!==undefined&&!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(submissionId))throw new Response("Reload the receipt form before submitting.",{status:400});
  if (!file.size || file.size > receiptLimit) throw new Response("Choose a receipt up to 5 MB.", { status:400 });
  const extension = file.name.split(".").at(-1)?.toLowerCase() ?? "";
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!formats[file.type]?.includes(extension) || !fileSignature(bytes, file.type)) {
    throw new Response("Choose a PDF, PNG or JPEG whose contents match its extension.", { status:400 });
  }
  await scanDocument(bytes);
  return serialized(`expense:${id}`, () => serialized(staffAccessLock, async () => {
    await currentOwner(staff);
    const expense = await getDocument<ReceiptExpense>("expenses", id);
    const name=file.name.replace(/[\u0000-\u001f\u007f]/g,"_").slice(-200),checksum=createHash("sha256").update(bytes).digest("hex");
    const stableId=submissionId?createHash("sha256").update(`expense-receipt:${staff.$id}:${id}:${submissionId.toLowerCase()}`).digest("hex").slice(0,36):undefined;
    const fingerprint=createHash("sha256").update(JSON.stringify([name,file.type,checksum])).digest("hex");
    if(stableId){
      let previous:Activity|undefined;
      try{previous=await getDocument<Activity>("activities",stableId);}catch(error){if(!(error instanceof AppwriteError&&error.status===404))throw error;}
      if(previous){
        let details;try{details=JSON.parse(previous.details);}catch{throw new Response("Receipt intent needs administrator reconciliation.",{status:503});}
        if(previous.actor!==staff.$id||previous.entityId!==id||previous.entityType!=="expense"||details.fingerprint!==fingerprint)throw new Response("This receipt submission belongs to different content.",{status:409});
        if(expense.receiptFileId===stableId&&expense.receiptName===name&&expense.receiptMime===file.type&&expense.receiptChecksum===checksum&&Number.isFinite(Date.parse(expense.receiptScannedAt??"")))return;
        throw new Response("Receipt outcome is unresolved. Ask an administrator to reconcile before retrying.",{status:503});
      }
    }
    if (expense.receiptFileId) throw new Response("This expense already has a receipt.", { status:409 });
    const fileId = stableId??randomUUID();
    let event;
    try{event=stableId?await createDocument("activities",{actor:staff.$id,entityId:id,entityType:"expense",event:"Receipt attachment requested",details:JSON.stringify({state:"pending",fileId,fingerprint})},stableId):await audit(staff, id, "expense", "Receipt attachment requested", { state:"pending", fileId });}
    catch{throw new UnconfirmedMutation("Receipt audit was not confirmed. Ask an administrator to reconcile before retrying.");}
    try {
      const stored = await uploadFile(privateBucket(), new File([bytes], fileId + "." + extension, { type:file.type }), receiptLimit, fileId);
      await updateDocument("expenses", id, {
        receiptFileId:fileId, receiptName:name,
        receiptMime:file.type, receiptChecksum:stored.checksum, receiptScannedAt:new Date().toISOString(),
      });
      await updateDocument("activities", event.$id, { event:"Receipt attached", details:JSON.stringify({state:"completed",fileId,...(stableId?{fingerprint}:{})}) });
    } catch {
      throw new UnconfirmedMutation("Receipt storage or attachment could not be confirmed. Ask an administrator to reconcile the pending receipt and its locks before retrying.");
    }
  }));
}
export async function downloadExpenseReceipt(staff: Staff, id: string) {
  expenseId(id);
  await currentOwner(staff);
  return serialized(`expense:${id}`, () => serialized(staffAccessLock, async () => {
    await currentOwner(staff);
    const row = await getDocument<ReceiptExpense>("expenses", id);
    if (!row.receiptFileId || !row.receiptName || !row.receiptScannedAt ||
        !Number.isFinite(Date.parse(row.receiptScannedAt)) || !formats[row.receiptMime ?? ""] ||
        !/^[a-f0-9]{64}$/.test(row.receiptChecksum ?? "")) {
      throw new Response("No verified receipt is attached.", {status:404});
    }
    await audit(staff,id,"expense","Receipt download requested",{fileId:row.receiptFileId});
    await currentOwner(staff);
    return downloadFile(privateBucket(),row.receiptFileId,row.receiptName);
  }));
}
