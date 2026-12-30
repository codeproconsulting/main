// Shared by the CRM and Staff. Only aggregate office data belongs on the home screen.
export type TeamPeriod = 'today' | 'month';
export type TeamRow = {
  id: string;
  name: string;
  counselor: boolean;
  active: boolean;
  assigned: number | null;
  completed: number | null;
  scheduled: number | null;
  notes: number | null;
  updates: number | null;
  consultations: number | null;
};
export type CashSummary = {
  currency: 'PKR';
  month: string;
  through: string;
  openingMinor: number;
  receivedMinor: number;
  spentMinor: number;
  remainingMinor: number;
  budgetMinor: number | null;
  previousCurrency: boolean;
  transferCount: number;
};
export type FundingLine = {
  id: string;
  receivedOn: string;
  amountMinor: number;
  note: string;
  voidReason: string;
  voidedAt: string;
};
export type FundsReport = CashSummary & {
  today: string;
  submissionId: string;
  entries: FundingLine[];
  version: string;
};
export type FundsCommand = {
  currency: 'PKR';
  month: string;
  submissionId: string;
  version: string;
} & (
  | { intent: 'receive'; receivedOn: string; amount: string; note: string }
  | { intent: 'void'; id: string; reason: string }
);
export type ExecutiveReport = {
  staffId: string;
  role: 'owner' | 'admin';
  today: string;
  period: TeamPeriod;
  total: number | null;
  added: number | null;
  unassigned: number | null;
  team: TeamRow[] | null;
  activityAvailable: boolean;
  consultationsAvailable: boolean;
  assignmentsAvailable: boolean;
  finance?:
    | { state: 'ready'; cash: CashSummary }
    | {
        state: 'disabled' | 'unavailable' | 'legacy';
        month: string;
        spentMinor: number | null;
        budgetMinor: number | null;
      };
};
export const teamPeriodLabel = (value: TeamPeriod) => (value === 'today' ? 'Today' : 'This month');
export const teamMeasures = [
  ['assigned', 'Assigned'],
  ['completed', 'Completed'],
  ['scheduled', 'Scheduled'],
  ['consultations', 'Consultations'],
  ['notes', 'Notes'],
  ['updates', 'Lead edits'],
] as const;
