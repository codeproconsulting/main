export const documentCategories = [
  "Passport", "Transcript", "Degree certificate", "English test", "Financial evidence",
  "Visa decision", "Application form", "Other",
] as const;
export const documentStatuses = ["Pending review", "Accepted", "Needs replacement"] as const;
export const documentLimit = 20_000_000;

export type ClientDocument = {
  $id: string;
  leadId: string;
  fileId: string;
  name: string;
  mime: string;
  category: string;
  status: string;
  expiresAt: string;
  checksum: string;
  uploadedBy: string;
  scannedAt?: string;
  reviewVersion?: number;
  reviewNotes?: string;
  superseded?: boolean;
  replaces?: string;
  replacedBy?: string;
};

export function expiryDay(value: string) {
  if (!value || !Number.isFinite(Date.parse(value))) return "";
  return new Date(Date.parse(value) + 5 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export function documentState(doc: Pick<ClientDocument, "status" | "expiresAt" | "scannedAt">, now = Date.now()) {
  if (!Number.isFinite(Date.parse(doc.scannedAt || ""))) return "Scan required";
  if (doc.expiresAt && !Number.isFinite(Date.parse(doc.expiresAt))) return "Expiry needs review";
  if (doc.expiresAt && Date.parse(doc.expiresAt) <= now) return "Expired";
  return doc.status;
}

export function documentChecklist(documents: Pick<ClientDocument, "category" | "status" | "expiresAt" | "scannedAt" | "superseded">[], now = Date.now()) {
  return documentCategories.map(category => {
    const states = documents.filter(doc => doc.category === category && !doc.superseded).map(doc => documentState(doc, now));
    const status = states.includes("Accepted") ? "Ready" : !states.length ? "Not uploaded"
      : states.includes("Pending review") ? "Awaiting review" : "Needs attention";
    return { category, status };
  });
}
