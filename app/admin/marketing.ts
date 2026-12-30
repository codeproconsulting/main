// Shared with Staff (src/marketing.ts). Pure view and form logic, no runtime dependencies.
export const marketingPlatforms = [
  'Meta Ads',
  'Google Ads',
  'TikTok Ads',
  'LinkedIn Ads',
  'YouTube Ads',
  'Snapchat Ads',
];
export const marketingDestinations = [
  'UK',
  'Europe',
  'Germany',
  'Italy',
  'France',
  'Ireland',
  'Spain',
  'Hungary',
  'Sweden',
  'Finland',
  'Poland',
  'Netherlands',
  'Australia',
  'Canada',
  'USA',
  'UAE',
  'Malaysia',
  'Multiple destinations',
];
export const maxAllocations = 15;
export type Allocation = {
  platform: string;
  destination: string;
  amountMinor: number;
  leads: number | null;
  reportedMinor: number | null;
};
export type AllocationEntry = {
  platform: string;
  destination: string;
  amount: string;
  leads: string;
  reported: string;
};
export type MarketingBill = {
  id: string;
  version: number;
  description: string;
  spentOn: string;
  reference: string;
  paymentMethod: string;
  amountMinor: number;
  rows: Allocation[];
};
export type MarketingDraft = {
  id: string;
  version: number;
  description: string;
  spentOn: string;
  reference: string;
  paymentMethod: string;
  rows: AllocationEntry[];
};
export type MarketingReport = {
  month: string;
  currency: 'PKR';
  paymentMethods: string[];
  submissionId: string;
  snapshot: string;
  bills: MarketingBill[];
  totalMinor: number;
  voided: number;
};
export type MarketingSubmission = MarketingDraft & {
  month: string;
  currency: 'PKR';
  submissionId: string;
  snapshot: string;
};
export const inputMoney = (minor: number) => (minor / 100).toFixed(2);
export const rupees = (minor: number) =>
  'PKR ' + (minor / 100).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const formatCpl = (minor: number | null) => (minor === null ? '—' : rupees(minor));
export function amountMinor(text: string) {
  const amount = text.trim();
  if (!/^(?:0|[1-9]\d{0,6})(?:\.\d{1,2})?$/.test(amount)) return null;
  const [whole, fraction = ''] = amount.split('.');
  const minor = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  return minor > 0 ? minor : null;
}
export function marketingMonth(value: string) {
  return /^[1-9]\d{3}-(?:0[1-9]|1[0-2])$/.test(value) && !value.startsWith('9999');
}
export function monthText(month: string) {
  return marketingMonth(month)
    ? new Date(month + '-01T12:00:00Z').toLocaleDateString('en-GB', {
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
      })
    : month;
}
export function monthStep(month: string, n: number) {
  if (!marketingMonth(month)) return '';
  const d = new Date(month + '-01T12:00:00Z');
  d.setUTCMonth(d.getUTCMonth() + n);
  const result = d.toISOString().slice(0, 7);
  return marketingMonth(result) ? result : '';
}
export function endOfMonth(month: string) {
  if (!marketingMonth(month)) return '';
  const date = new Date(month + '-01T12:00:00Z');
  date.setUTCMonth(date.getUTCMonth() + 1, 0);
  return date.toISOString().slice(0, 10);
}
export function newAllocation(platform = 'Meta Ads'): AllocationEntry {
  return { platform, destination: '', amount: '', leads: '', reported: '' };
}
export function marketingDraft(month: string, today: string, bill?: MarketingBill): MarketingDraft {
  if (!bill)
    return {
      id: '',
      version: 0,
      spentOn: today.startsWith(month + '-') ? today : '',
      description: '',
      paymentMethod: '',
      reference: '',
      rows: [newAllocation()],
    };
  const { id, version, spentOn, description, paymentMethod, reference } = bill;
  return {
    id,
    version,
    spentOn,
    description,
    paymentMethod,
    reference,
    rows: bill.rows.length
      ? bill.rows.map((row) => ({
          platform: row.platform,
          destination: row.destination,
          amount: inputMoney(row.amountMinor),
          leads: row.leads === null ? '' : String(row.leads),
          reported: row.reportedMinor === null ? '' : inputMoney(row.reportedMinor),
        }))
      : [{ ...newAllocation(), amount: inputMoney(bill.amountMinor) }],
  };
}
export function submissionFor(report: MarketingReport, draft: MarketingDraft): MarketingSubmission {
  const { month, submissionId, snapshot, currency } = report;
  return { ...draft, month, submissionId, snapshot, currency };
}
export function remainingSpend(draft: MarketingDraft, bill?: MarketingBill) {
  const paid = draft.rows.reduce((sum, r) => sum + (amountMinor(r.amount) ?? 0), 0);
  if (!bill) return 'Bill total · ' + rupees(paid);
  const delta = bill.amountMinor - paid;
  return !delta
    ? 'Fully allocated · ' + rupees(paid)
    : rupees(Math.abs(delta)) + (delta > 0 ? ' left to allocate' : ' over the bill total');
}
export function cleanName(text: string) {
  return text.trim().replace(/\s+/g, ' ');
}
const platformAliases: Record<string, string> = {
  meta: 'Meta Ads',
  facebook: 'Meta Ads',
  'facebook ads': 'Meta Ads',
  'meta ads': 'Meta Ads',
  instagram: 'Meta Ads',
  'instagram ads': 'Meta Ads',
  google: 'Google Ads',
  tiktok: 'TikTok Ads',
};
const destinationAliases: Record<string, string> = {
  'united kingdom': 'UK',
  'u.k.': 'UK',
  uk: 'UK',
  europe: 'Europe',
  'united states': 'USA',
  'united states of america': 'USA',
  us: 'USA',
  'united arab emirates': 'UAE',
};
function standardName(text: string, options: string[], aliases: Record<string, string>) {
  const clean = cleanName(text);
  const key = clean.toLowerCase();
  return Object.prototype.hasOwnProperty.call(aliases, key)
    ? aliases[key]
    : (options.find((option) => option.toLowerCase() === key) ?? clean);
}
export function canonicalPlatform(text: string) {
  return standardName(text, marketingPlatforms, platformAliases);
}
export function canonicalDestination(text: string) {
  return standardName(text, marketingDestinations, destinationAliases);
}
export const pricePerLead = (minor: number, count: number | null) =>
  count === null || count === 0 ? null : Math.floor((minor + Math.floor(count / 2)) / count);
// Independent preview even when another row or the bill header is incomplete.
export function entryCpl(row: AllocationEntry) {
  const spend = amountMinor(row.amount);
  const leads = row.leads.trim();
  return spend !== null && /^[1-9]\d{0,6}$/.test(leads) ? pricePerLead(spend, Number(leads)) : null;
}
export function validateEntry(
  draft: MarketingDraft,
  month: string,
  bill?: MarketingBill,
): { issue: string; rows: Allocation[]; total: number } {
  const rows: Allocation[] = [];
  let total = 0;
  const fail = (issue: string) => ({ issue, rows: [], total: 0 });
  if (
    !marketingMonth(month) ||
    !draft.spentOn.startsWith(month + '-') ||
    !/^\d{4}-\d{2}-\d{2}$/.test(draft.spentOn) ||
    !Number.isFinite(Date.parse(draft.spentOn)) ||
    new Date(draft.spentOn).toISOString().slice(0, 10) !== draft.spentOn
  )
    return fail('Choose the actual spend date in ' + monthText(month) + '.');
  if (!draft.description.trim() || draft.description.length > 500)
    return fail('Enter a campaign or bill description.');
  if (draft.reference.length > 100) return fail('Use a reference up to 100 characters.');
  if (!draft.rows.length || draft.rows.length > maxAllocations)
    return fail('Use 1 to ' + maxAllocations + ' allocations.');
  for (const [index, r] of draft.rows.entries()) {
    const prefix = draft.rows.length > 1 ? 'Line ' + (index + 1) + ' · ' : '';
    const platform = canonicalPlatform(r.platform),
      destination = canonicalDestination(r.destination);
    if (
      !platform ||
      platform.length > 60 ||
      !destination ||
      destination.length > 60 ||
      /[\u0000-\u001f\u007f]/.test(r.platform + r.destination)
    )
      return fail(prefix + 'Enter a platform and destination, up to 60 characters each.');
    const spend = amountMinor(r.amount);
    if (spend === null) return fail(prefix + 'Enter a positive PKR amount with up to two decimal places.');
    if (r.leads.trim() && !/^(0|[1-9]\d{0,6})$/.test(r.leads.trim()))
      return fail(prefix + 'Enter a whole lead count from 0 to 9,999,999, or leave it blank.');
    const leads = r.leads.trim() ? Number(r.leads.trim()) : null;
    const reportedMinor = r.reported.trim() ? amountMinor(r.reported) : null;
    if (r.reported.trim() && reportedMinor === null)
      return fail(prefix + 'Enter a positive reported cost with up to two decimal places.');
    if (leads === 0 && reportedMinor !== null)
      return fail(prefix + 'A zero-lead line has no cost per lead. Clear the reported cost.');
    rows.push({ platform, destination, amountMinor: spend, leads, reportedMinor });
    total += spend;
  }
  if (total > 999999999) return fail('Total spend exceeds PKR 9,999,999.99.');
  if (bill && total !== bill.amountMinor)
    return fail('Allocate exactly ' + rupees(bill.amountMinor) + ' across these lines.');
  return { issue: '', rows, total };
}
export type PerformanceLine = Allocation & {
  id: string;
  date: string;
  description: string;
  allocated: boolean;
};
export function marketingLines(bills: MarketingBill[]): PerformanceLine[] {
  return bills.flatMap((bill) => {
    const { id, spentOn: date, description } = bill;
    const allocated = !!bill.rows.length;
    const rows = allocated
      ? bill.rows
      : [{ platform: '', destination: '', amountMinor: bill.amountMinor, leads: null, reportedMinor: null }];
    return rows.map((row) => ({ ...row, id, date, description, allocated }));
  });
}
export function summariseMarketing(rows: Allocation[]) {
  let total = 0,
    leads = 0,
    unknown = 0,
    unassigned = 0;
  for (const row of rows) {
    total += row.amountMinor;
    if (row.leads === null) unknown++;
    else leads += row.leads;
    if (!row.destination) unassigned += row.amountMinor;
  }
  return { total, leads, unknown, unassigned, cpl: unknown ? null : pricePerLead(total, leads) };
}
export type MarketingGroup = 'destination' | 'platform' | 'pair';
export function marketingGroups(rows: Allocation[], by: MarketingGroup) {
  const bucket = new Map<string, { label: string; rows: Allocation[] }>();
  for (const row of rows) {
    const values = by === 'pair' ? [row.destination, row.platform] : [row[by]];
    const key = JSON.stringify(values.map((value) => value.toLowerCase()));
    const group = bucket.get(key) ?? { label: values.filter(Boolean).join(' · ') || 'Unallocated', rows: [] };
    group.rows.push(row);
    bucket.set(key, group);
  }
  return [...bucket.entries()]
    .map(([key, { label, rows }]) => ({ key, label, ...summariseMarketing(rows) }))
    .sort((a, b) => b.total - a.total || a.label.localeCompare(b.label, 'en-GB'));
}
export function marketingPerformance(
  report: MarketingReport,
  platform: string,
  destination: string,
  by: MarketingGroup,
) {
  const all = marketingLines(report.bills);
  const choices = (key: 'platform' | 'destination') =>
    Array.from(
      new Map(all.filter((row) => row.allocated).map((row) => [row[key].toLowerCase(), row[key]])).values(),
    ).sort((a, b) => a.localeCompare(b, 'en-GB'));
  const lines = all.filter(
    (row) =>
      (!platform || row.platform.toLowerCase() === platform.toLowerCase()) &&
      (!destination || row.destination.toLowerCase() === destination.toLowerCase()),
  );
  return {
    platforms: choices('platform'),
    destinations: choices('destination'),
    lines,
    totals: summariseMarketing(lines),
    groups: marketingGroups(lines, by),
    unallocated: report.bills.filter((bill) => !bill.rows.length),
  };
}
