export const sheetSource: 'direct-lead-sheet-v1';
export type SheetSummary = {
  preset: 'lead-sheet-v1';
  services: string[];
  cleanedPhones: number;
  localPhones: number;
  localRows: number[];
  invalidPhones: number;
  invalidEmails: number;
  emptyAddresses: number;
  emptyQualifications: number;
  duplicateContacts: number;
  invalidRows: number;
  issues: {row: number; reasons: string[]}[];
};
export function isSheetHeader(header: string[]): boolean;
export function inspectSheet(rows: string[][]): SheetSummary | undefined;
