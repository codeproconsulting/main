import { createHash, randomUUID } from 'node:crypto';
import { AppwriteError, createDocument, getDocument, updateDocument } from '~/lib/appwrite.server';
import {
  allow,
  audit,
  serialized,
  staffAccessLock,
  UnconfirmedMutation,
  definitiveWriteRejection,
} from './crm.server';
import {
  canUseFinance,
  expensePaymentMethods,
  expenseSubmission,
  marketingEnabled,
  readExpenseMonth,
  type Expense,
} from './finance.server';
import type { Staff } from './domain';
import { csvCell } from './reports.server';
import {
  cleanName,
  inputMoney,
  marketingDraft,
  marketingMonth,
  marketingPerformance,
  maxAllocations,
  pricePerLead,
  validateEntry,
  type Allocation,
  type MarketingBill,
  type MarketingReport,
  type MarketingSubmission,
} from './marketing';

type Attribution = { v: 1; version: number; by: string; operation: string; rows: Allocation[] };
type Refresh = () => Promise<Staff>;
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
const digest = /^[a-f0-9]{64}$/;
function reject(message: string, status = 400): never {
  throw new Response(message, { status, headers: { 'Cache-Control': 'private, no-store' } });
}
function conflict(): never {
  return reject(
    'Marketing spend changed. Reload this month and review the latest amounts before saving or exporting.',
    409,
  );
}
function damaged(): never {
  return reject('A marketing expense needs administrator review before this month can be shown.', 409);
}
function check(staff: Staff) {
  allow(canUseFinance(staff));
  if (!marketingEnabled()) reject('Marketing spend is unavailable.', 404);
}
function keys(value: unknown, fields: string): boolean {
  return (
    !!value &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    Object.keys(value).sort().join(',') === fields
  );
}
function parse(text: string) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
function parseBill(expense: Expense & { marketing?: string }, month: string) {
  const { $id: id, description, spentOn, reference, paymentMethod } = expense;
  const bill: MarketingBill = {
    id,
    description,
    spentOn,
    reference: reference || '',
    paymentMethod: paymentMethod || '',
    amountMinor: Number(expense.amountMinor),
    version: 0,
    rows: [],
  };
  if (
    !id ||
    !description ||
    !spentOn.startsWith(month + '-') ||
    !Number.isFinite(Date.parse(spentOn)) ||
    new Date(spentOn).toISOString().slice(0, 10) !== spentOn
  )
    damaged();
  if (expense.marketing == null || expense.marketing === '') return { bill, meta: null };
  const meta: Attribution = parse(expense.marketing);
  if (
    !keys(meta, 'by,operation,rows,v,version') ||
    meta.v !== 1 ||
    !Number.isSafeInteger(meta.version) ||
    meta.version < 1 ||
    typeof meta.by !== 'string' ||
    !meta.by ||
    typeof meta.operation !== 'string' ||
    !uuid.test(meta.operation) ||
    !Array.isArray(meta.rows) ||
    !meta.rows.length ||
    meta.rows.length > maxAllocations
  )
    damaged();
  for (const row of meta.rows) {
    if (
      !keys(row, 'amountMinor,destination,leads,platform,reportedMinor') ||
      typeof row.destination !== 'string' ||
      typeof row.platform !== 'string' ||
      !Number.isSafeInteger(row.amountMinor) ||
      (row.leads !== null && !Number.isSafeInteger(row.leads)) ||
      (row.reportedMinor !== null && !Number.isSafeInteger(row.reportedMinor))
    )
      damaged();
  }
  bill.version = meta.version;
  bill.rows = meta.rows;
  const roundTrip = validateEntry(marketingDraft(month, '', bill), month, bill);
  if (
    roundTrip.issue ||
    roundTrip.rows.some(
      (row, i) => row.platform !== bill.rows[i].platform || row.destination !== bill.rows[i].destination,
    )
  )
    damaged();
  return { bill, meta };
}
async function currentReport(staff: Staff, month: string) {
  check(staff);
  if (!marketingMonth(month)) reject('Choose a valid month.');
  const { documents, currency, totals } = await readExpenseMonth(staff, month, true);
  if (currency !== 'PKR') conflict();
  const entries = documents.filter((e) => e.category === 'Marketing');
  const active = entries.filter((e) => !e.voidedAt).map((e) => parseBill(e, month));
  const bills = active
    .map((e) => e.bill)
    .sort((a, b) => b.spentOn.localeCompare(a.spentOn) || b.id.localeCompare(a.id));
  const totalMinor = bills.reduce((sum, b) => sum + b.amountMinor, 0);
  if (
    totalMinor !== totals.find((t) => t.category === 'Marketing')?.amountMinor ||
    new Set(bills.map((b) => b.id)).size !== bills.length
  )
    damaged();
  const voided = entries.length - bills.length;
  const snapshot = createHash('sha256')
    .update(JSON.stringify({ month, currency, bills, voided }))
    .digest('hex');
  const report: MarketingReport = {
    month,
    currency,
    bills,
    voided,
    totalMinor,
    snapshot,
    paymentMethods: expensePaymentMethods,
    submissionId: randomUUID(),
  };
  return { report, active, full: documents.length >= 1000 };
}
async function fresh(staff: Staff, refresh: Refresh) {
  const actor = await refresh();
  allow(actor.$id === staff.$id);
  check(actor);
  const current = await getDocument<Staff>('staff', staff.$id);
  allow(current.$id === staff.$id);
  check(current);
  return current;
}
export async function readMarketing(staff: Staff, month: string, refresh: Refresh) {
  const { report } = await currentReport(staff, month);
  await fresh(staff, refresh);
  return report;
}
function submission(value: unknown) {
  // An omitted reference on a new bill means the same as an empty field.
  const input = (keys(value, 'currency,description,id,month,paymentMethod,rows,snapshot,spentOn,submissionId,version')
    ? { ...(value as object), reference: '' }
    : value) as MarketingSubmission;
  if (
    !keys(
      input,
      'currency,description,id,month,paymentMethod,reference,rows,snapshot,spentOn,submissionId,version',
    ) ||
    ![
      input.id,
      input.currency,
      input.description,
      input.month,
      input.paymentMethod,
      input.reference,
      input.snapshot,
      input.spentOn,
      input.submissionId,
    ].every((v) => typeof v === 'string') ||
    !Number.isSafeInteger(input.version) ||
    input.version < 0 ||
    input.version >= Number.MAX_SAFE_INTEGER ||
    (!input.id && input.version !== 0) ||
    (input.id && !/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(input.id)) ||
    !uuid.test(input.submissionId) ||
    !digest.test(input.snapshot) ||
    !marketingMonth(input.month) ||
    (input.paymentMethod && !expensePaymentMethods.includes(input.paymentMethod)) ||
    !Array.isArray(input.rows) ||
    input.rows.length > maxAllocations ||
    input.rows.some(
      (r) =>
        !keys(r, 'amount,destination,leads,platform,reported') ||
        Object.values(r).some((v) => typeof v !== 'string' || v.length > 120),
    )
  )
    reject('Invalid marketing submission. Check the fields and reload the month.');
  if (input.currency !== 'PKR') conflict();
  return input;
}
export async function saveMarketing(staff: Staff, value: unknown, refresh: Refresh) {
  check(staff);
  const input = submission(value);
  const { month, spentOn, paymentMethod, submissionId, version } = input;
  const checked = validateEntry(input, month);
  if (checked.issue) reject(checked.issue);
  const { total, rows } = checked;
  const form = new FormData();
  for (const [key, v] of Object.entries({
    currency: 'PKR',
    category: 'Marketing',
    submissionId,
    description: input.description,
    reference: input.reference,
    spentOn,
    amount: inputMoney(total),
    paymentMethod,
  }))
    form.set(key, v);
  const { id: generated, values } = expenseSubmission(staff, form);
  const id = input.id || generated;
  const meta: Attribution = { v: 1, version: version + 1, by: staff.$id, operation: submissionId, rows };
  const marketing = JSON.stringify(meta);
  if (marketing.length > 4096)
    reject('These allocation labels are too long. Shorten the names before saving.');
  const receipt = { id, version: meta.version, success: true, submissionId };
  return serialized(staffAccessLock, async () => {
    const { report, active, full } = await currentReport(staff, month);
    const actor = await fresh(staff, refresh);
    const entry = active.find((e) => e.bill.id === id);
    if (input.id && !entry) conflict();
    if (entry) {
      const { bill } = entry;
      if (bill.amountMinor !== total) reject('Allocations must match the original expense total.');
      if (
        bill.description !== values.description ||
        bill.spentOn !== spentOn ||
        bill.reference !== values.reference ||
        bill.paymentMethod !== paymentMethod
      )
        conflict();
      if (entry.meta?.operation === submissionId) {
        if (JSON.stringify(entry.meta) === marketing) return receipt;
        conflict();
      }
      if (!input.id || bill.version !== version) conflict();
    }
    if (
      report.snapshot !== input.snapshot ||
      active.some((e) => e.meta?.operation === submissionId && e.meta.by === actor.$id)
    )
      conflict();
    if (!input.id) {
      if (full) reject('The monthly register is full. Ask an administrator to review the month.');
      const norm = (s: string) => cleanName(s).toLowerCase();
      if (
        report.bills.some(
          (b) =>
            (values.reference && norm(b.reference) === norm(values.reference)) ||
            (b.spentOn === spentOn &&
              norm(b.description) === norm(values.description) &&
              b.amountMinor === total),
        )
      )
        reject(
          'A matching marketing expense already exists. Allocate that bill or use a distinct description for a separate charge.',
        );
    }
    await audit(
      actor,
      id,
      'expense',
      input.id ? 'Marketing allocation change requested' : 'Marketing expense requested',
      {
        month,
        version: meta.version,
        amountMinor: total,
        currency: 'PKR',
        lines: rows.length,
        missing: rows.filter((r) => r.leads === null).length,
      },
    );
    try {
      if (input.id) await updateDocument('expenses', id, { marketing });
      else await createDocument('expenses', { ...values, marketing }, id);
    } catch (error) {
      if (error instanceof AppwriteError && error.status === 409) conflict();
      if (definitiveWriteRejection(error)) throw error;
      throw new UnconfirmedMutation('Check the marketing expense and its lock before trying again.');
    }
    return receipt;
  });
}
export async function exportMarketing(staff: Staff, params: URLSearchParams, refresh: Refresh) {
  check(staff);
  const month = params.get('month') || '';
  if (params.get('currency') !== 'PKR' || !digest.test(params.get('snapshot') || '')) conflict();
  const report = await readMarketing(staff, month, refresh);
  if (report.snapshot !== params.get('snapshot')) conflict();
  const platform = params.get('platform') || '',
    destination = params.get('destination') || '';
  const result = marketingPerformance(report, platform, destination, 'pair');
  if (
    (platform && !result.platforms.includes(platform)) ||
    (destination && !result.destinations.includes(destination))
  )
    reject('Choose a platform and destination in this month.');
  const money = (minor: number | null) => (minor === null ? '' : inputMoney(minor));
  const rows = [
    [
      'Date',
      'Campaign or bill',
      'Platform',
      'Destination',
      'Currency',
      'Spend',
      'Leads',
      'Calculated cost per lead',
      'Reported cost per lead',
      'Allocation',
    ],
    ...result.lines.map((r) => [
      r.date,
      r.description,
      r.platform,
      r.destination,
      'PKR',
      money(r.amountMinor),
      r.leads ?? '',
      money(pricePerLead(r.amountMinor, r.leads)),
      money(r.reportedMinor),
      r.allocated ? 'Allocated' : 'Unallocated',
    ]),
  ];
  await audit(staff, staff.$id, 'export', 'Marketing CSV requested', {
    month,
    lines: result.lines.length,
    filtered: !!platform || !!destination,
  });
  await fresh(staff, refresh);
  return new Response('\uFEFF' + rows.map((row) => row.map(csvCell).join(',')).join('\r\n') + '\r\n', {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="marketing-' + month + '.csv"',
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
