import { createHash, randomUUID } from 'node:crypto';
import {
  AppwriteError,
  createDocument,
  getDocument,
  listDocuments,
  query,
  updateDocument,
} from '~/lib/appwrite.server';
import {
  allow,
  audit,
  definitiveWriteRejection,
  serialized,
  staffAccessLock,
  UnconfirmedMutation,
} from './crm.server';
import { canUseFinance, expenseCategories, showFunding, type Expense } from './finance.server';
import { amountMinor, endOfMonth, marketingMonth } from './marketing';
import { officeToday } from './office-date';
import type { Staff } from './domain';
import type { CashSummary, FundingLine, FundsCommand, FundsReport } from './ceo';

type Transfer = {
  $id: string;
  receivedOn: string;
  amountMinor: string;
  currency: string;
  recordedBy: string;
  note?: string;
  voidedAt?: string;
  voidedBy?: string;
  voidReason?: string;
  voidRequest?: string;
};
type Refresh = () => Promise<Staff>;
export const fundingEnabled = showFunding;
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const digest = (text: string) => createHash('sha256').update(text).digest('hex');
function fail(message: string, status = 400): never {
  throw new Response(message, { status });
}
function review(): never {
  return fail('The office ledger needs review before the balance can be shown.', 409);
}
function verify(staff: Staff) {
  allow(canUseFinance(staff));
  if (!fundingEnabled()) fail('The office funds register is unavailable.', 404);
}
async function recheck(staff: Staff, refresh: Refresh) {
  const current = await refresh();
  allow(current.$id === staff.$id);
  verify(current);
  const actor = await getDocument<Staff>('staff', staff.$id);
  allow(actor.$id === staff.$id);
  verify(actor);
  return actor;
}
export function dayValid(day: string) {
  return (
    typeof day === 'string' &&
    /^\d{4}-\d\d-\d\d$/.test(day) &&
    marketingMonth(day.slice(0, 7)) &&
    day.slice(-2) !== '00' &&
    day <= endOfMonth(day.slice(0, 7))
  );
}
export async function readRows<T extends { $id: string }>(
  name: string,
  fields: string[],
  filters: string[],
  max: number,
) {
  const results: T[] = [],
    seen = new Set<string>();
  let expected: number | undefined;
  for (;;) {
    const take = Math.min(100, max - results.length);
    const { documents, total } = await listDocuments<T>(name, [
      ...filters,
      query('select', undefined, ['$id', ...fields]),
      query('orderAsc', '$id'),
      query('limit', undefined, [take]),
      ...(results.length ? [query('cursorAfter', undefined, [results.at(-1)!.$id])] : []),
    ]);
    if (
      !Number.isSafeInteger(total) ||
      total > max ||
      total < 0 ||
      (expected !== undefined && total !== expected) ||
      documents.length !== Math.min(take, total - results.length)
    )
      fail('The report is incomplete or changed. Refresh before continuing.', 409);
    expected = total;
    for (const d of documents) {
      if (!d.$id || seen.has(d.$id)) review();
      seen.add(d.$id);
      results.push(d);
    }
    if (results.length === expected) return results;
  }
}
export function cashOnly({
  month,
  through,
  currency,
  openingMinor,
  receivedMinor,
  spentMinor,
  remainingMinor,
  budgetMinor,
  transferCount,
  previousCurrency,
}: CashSummary): CashSummary {
  return {
    month,
    through,
    currency,
    openingMinor,
    receivedMinor,
    spentMinor,
    remainingMinor,
    budgetMinor,
    transferCount,
    previousCurrency,
  };
}
export async function buildLedger(
  staff: Staff,
  month: string,
  today = officeToday(),
): Promise<FundsReport> {
  verify(staff);
  if (!marketingMonth(month) || month > today.slice(0, 7))
    fail('Choose the current month or an earlier month.');
  const start = month + '-01',
    through = month === today.slice(0, 7) ? today : endOfMonth(month);
  const [funds, costs, budget] = await Promise.all([
    readRows<Transfer>(
      'office_funding',
      ['receivedOn', 'amountMinor', 'currency', 'note', 'voidedAt', 'voidReason'],
      [query('lessThanEqual', 'receivedOn', [through])],
      15000,
    ),
    readRows<Expense>(
      'expenses',
      ['spentOn', 'amountMinor', 'category', 'currency', 'voidedAt'],
      [query('lessThanEqual', 'spentOn', [through])],
      30000,
    ),
    getDocument<{ amountMinor: string; currency?: string }>('expense_budgets', month).catch((e) => {
      if (e instanceof AppwriteError && e.status === 404) return null;
      throw e;
    }),
  ]);
  let receivedMinor = 0,
    spentMinor = 0,
    transferCount = 0,
    openingMinor = 0,
    previousCurrency = false;
  const entries: FundingLine[] = [];
  const validMoney = (v: string) => typeof v === 'string' && /^[1-9]\d{0,8}$/.test(v);
  const voided = (v?: string) => {
    if (v && !Number.isFinite(Date.parse(v))) review();
    return !!v;
  };
  if (budget && (budget.currency !== 'PKR' || !validMoney(budget.amountMinor))) review();
  for (const f of funds) {
    if (
      !dayValid(f.receivedOn) ||
      f.receivedOn > through ||
      !validMoney(f.amountMinor) ||
      f.currency !== 'PKR' ||
      !/^([a-f0-9]{32})$/.test(f.$id) ||
      typeof (f.note ?? '') !== 'string' ||
      typeof (f.voidReason ?? '') !== 'string' ||
      !!f.voidedAt !== !!f.voidReason
    )
      review();
    const amount = Number(f.amountMinor),
      previous = f.receivedOn < start;
    if (!voided(f.voidedAt)) {
      if (previous) openingMinor += amount;
      else {
        receivedMinor += amount;
        transferCount++;
      }
    }
    if (!previous)
      entries.push({
        id: f.$id,
        receivedOn: f.receivedOn,
        amountMinor: amount,
        note: f.note || '',
        voidedAt: f.voidedAt || '',
        voidReason: f.voidReason || '',
      });
  }
  for (const e of costs) {
    if (
      !dayValid(e.spentOn) ||
      e.spentOn > through ||
      !validMoney(e.amountMinor) ||
      !expenseCategories.includes(e.category)
    )
      review();
    if (e.currency === 'GBP' && e.spentOn < start) {
      previousCurrency = true;
      continue;
    }
    if (e.currency !== 'PKR') review();
    if (voided(e.voidedAt)) continue;
    if (e.spentOn < start) openingMinor -= Number(e.amountMinor);
    else spentMinor += Number(e.amountMinor);
  }
  entries.sort((a, b) => b.receivedOn.localeCompare(a.receivedOn) || a.id.localeCompare(b.id));
  if (entries.length > 1000) fail('Review the monthly funding register before continuing.', 409);
  const remainingMinor = openingMinor + receivedMinor - spentMinor;
  if (!Number.isSafeInteger(remainingMinor)) review();
  const version = digest(
    JSON.stringify([month, through, openingMinor, receivedMinor, spentMinor, entries]),
  );
  return {
    month,
    through,
    today,
    currency: 'PKR',
    openingMinor,
    receivedMinor,
    spentMinor,
    remainingMinor,
    transferCount,
    budgetMinor: budget ? Number(budget.amountMinor) : null,
    previousCurrency,
    entries,
    version,
    submissionId: randomUUID(),
  };
}
export async function officeLedger(staff: Staff, month: string, refresh: Refresh) {
  verify(staff);
  const report = await buildLedger(staff, month);
  await recheck(staff, refresh);
  return report;
}
export function validateFunds(value: unknown, today = officeToday()): FundsCommand {
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value) ||
    Object.values(value).some((v) => typeof v !== 'string')
  )
    fail('Review the transfer fields.');
  const input = value as FundsCommand;
  const required =
    input.intent === 'void'
      ? 'currency,id,intent,month,reason,submissionId,version'
      : 'amount,currency,intent,month,note,receivedOn,submissionId,version';
  if (
    Object.keys(input).sort().join(',') !== required ||
    !uuid.test(input.submissionId) ||
    !/^[a-f0-9]{64}$/.test(input.version) ||
    !marketingMonth(input.month) ||
    input.month > today.slice(0, 7)
  )
    fail('Reload the selected month before continuing.');
  if (input.currency !== 'PKR') fail('Only PKR office funds can be recorded.', 409);
  const clean = (s: string, max: number) => {
    if (s.length > max || /[\u0000-\u001f\u007f]/.test(s)) fail('Use one short line.');
    return s.trim();
  };
  if (input.intent === 'void') {
    if (!/^[a-f0-9]{32}$/.test(input.id) || !input.reason.trim())
      fail('Select a transfer and enter a reason.');
    return { ...input, reason: clean(input.reason, 300) };
  }
  if (
    input.intent !== 'receive' ||
    !dayValid(input.receivedOn) ||
    input.receivedOn.slice(0, 7) !== input.month ||
    input.receivedOn > today
  )
    fail('Choose a valid date in this month up to today.');
  if (amountMinor(input.amount) === null || input.amount.length > 20)
    fail('Enter a positive PKR amount with up to two decimal places.');
  return { ...input, note: clean(input.note, 200) };
}
export async function changeFunding(staff: Staff, value: unknown, refresh: Refresh) {
  verify(staff);
  const x = validateFunds(value);
  const id = x.intent === 'void' ? x.id : digest('funds:' + staff.$id + ':' + x.submissionId).slice(0, 32);
  const receipt = {
    id,
    submissionId: x.submissionId,
    intent: x.intent,
    month: x.month,
    currency: 'PKR' as const,
  };
  return serialized(staffAccessLock, async () => {
    const actor = await recheck(staff, refresh);
    const current = await getDocument<Transfer>('office_funding', id).catch((e) => {
      if (e instanceof AppwriteError && e.status === 404) return null;
      throw e;
    });
    const matches = (r: Transfer | null) =>
      r &&
      r.$id === id &&
      r.currency === 'PKR' &&
      r.receivedOn.slice(0, 7) === x.month &&
      (x.intent === 'receive'
        ? r.recordedBy === actor.$id &&
          r.receivedOn === x.receivedOn &&
          r.amountMinor === String(amountMinor(x.amount)) &&
          (r.note || '') === x.note
        : r.voidRequest === x.submissionId &&
          r.voidedBy === actor.$id &&
          !!r.voidedAt &&
          r.voidReason === x.reason);
    if (matches(current)) {
      if (x.intent === 'receive' && current?.voidedAt)
        fail('This transfer was already recorded and then voided.', 409);
      return receipt;
    }
    if (
      x.intent === 'void'
        ? !current ||
          current.voidedAt ||
          current.receivedOn.slice(0, 7) !== x.month ||
          current.currency !== 'PKR'
        : !!current
    )
      fail('The transfer changed. Reload the month before continuing.', 409);
    const latest = await buildLedger(actor, x.month);
    if (latest.version !== x.version)
      fail('The office balance changed. Reload the month and review the figures.', 409);
    if (x.intent === 'receive' && latest.entries.length >= 1000)
      fail('The monthly funding register is full.');
    if (
      x.intent === 'receive' &&
      latest.entries.some(
        (e) =>
          !e.voidedAt &&
          e.receivedOn === x.receivedOn &&
          e.amountMinor === amountMinor(x.amount) &&
          e.note.toLowerCase() === x.note.toLowerCase(),
      )
    )
      fail('That date and amount are already recorded. Add a different note only for a separate transfer.');
    const active = await recheck(staff, refresh);
    await audit(
      active,
      id,
      'office_funding',
      x.intent === 'void' ? 'Funding correction requested' : 'CEO funding requested',
      { month: x.month, operation: x.submissionId, currency: 'PKR' },
    );
    try {
      if (x.intent === 'receive')
        await createDocument(
          'office_funding',
          {
            amountMinor: String(amountMinor(x.amount)),
            currency: 'PKR',
            receivedOn: x.receivedOn,
            note: x.note,
            recordedBy: actor.$id,
          },
          id,
        );
      else
        await updateDocument('office_funding', id, {
          voidedAt: new Date().toISOString(),
          voidedBy: actor.$id,
          voidReason: x.reason,
          voidRequest: x.submissionId,
        });
    } catch (error) {
      const saved = await getDocument<Transfer>('office_funding', id).catch(() => null);
      if (matches(saved)) return receipt;
      if (definitiveWriteRejection(error)) throw error;
      throw new UnconfirmedMutation('The transfer was not confirmed. Review the register before retrying.');
    }
    return receipt;
  });
}
