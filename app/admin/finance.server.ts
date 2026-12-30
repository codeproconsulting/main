import { createHash } from "node:crypto";
import { AppwriteError, createDocument, getDocument, listDocuments, query, updateDocument } from "~/lib/appwrite.server";
import { csvCell } from "./reports.server";
import { filterExpenses,type ExpenseFilters } from "~/lib/expense-search";
import { audit, allow, definitiveWriteRejection, field, serialized, staffAccessLock, UnconfirmedMutation } from "./crm.server";
import type { Staff } from "./domain";

export const expenseCategories = ["Rent", "Utilities", "Salaries", "Travel", "Supplies", "Marketing", "Other"];
export const expensePaymentMethods = ["Bank transfer", "Cash", "Card", "Other"];
export type Expense = { $id: string; description: string; category: string; spentOn: string; amountMinor: string; currency: string; recordedBy: string; payee?: string; paymentMethod?: string; reference?: string; voidedAt?: string; voidedBy?: string; voidReason?: string };
export const canUseFinance = (staff: Staff) => staff.active && staff.role === "owner" && !staff.revocationPending;

type OfficeBudget = { month: string; amountMinor: string; version: number; updatedBy: string; currency?: string };
// Unconfigured offices use PKR. GBP is only an explicit legacy deployment setting.
export function officeCurrency(): "GBP" | "PKR" {
 const currency = process.env.CRM_OFFICE_CURRENCY ?? "PKR";
 if (currency !== "GBP" && currency !== "PKR") throw new Response("Office currency configuration needs review.", {status:503});
 return currency;
}
export const showFunding = () => process.env.CRM_OFFICE_FUNDING_ENABLED === "true" && officeCurrency() === "PKR";
export const marketingEnabled = () => process.env.CRM_MARKETING_SPEND_ENABLED === "true" && officeCurrency() === "PKR";
export function assertOfficeCurrency(expected: string | null | undefined) {
 const currency = officeCurrency();
 if ((expected && expected !== currency) || (currency === "PKR" && expected !== currency)) throw new Response("Finance currency changed. Reload before continuing.", {status:409});
 return currency;
}
function validateBudgetCurrency(budget: OfficeBudget | null, currency: "GBP" | "PKR") {
 if (budget && (budget.currency || "GBP") !== currency) throw new Response("This budget has a different or unverified currency. Ask an administrator to review it.", {status:409});
}
function amountInMinorUnits(amount: string) {
  if (!/^(?:0|[1-9]\d{0,6})(?:\.\d{1,2})?$/.test(amount)) throw new Response("Enter an amount with up to two decimal places.", { status: 400 });
  const [whole, fraction = ""] = amount.split(".");
  const value = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  if (value <= 0) throw new Response("The amount must be greater than zero.", { status: 400 });
  return String(value);
}
async function readBudget(month: string) {
  try { return await getDocument<OfficeBudget>("expense_budgets", month); }
  catch (error) { if (error instanceof AppwriteError && error.status === 404) return null; throw error; }
}
export async function saveOfficeBudget(staff: Staff, month: string, amount: string, expectedVersion: string, expectedCurrency?: string) {
  allow(canUseFinance(staff));
  if (!/^\d{4}-(?:0[1-9]|1[0-2])$/.test(month) || !/^(?:0|[1-9]\d*)$/.test(expectedVersion)) {
    throw new Response("Choose a valid month and reload its current budget.", { status: 400 });
  }
  const amountMinor = amountInMinorUnits(amount);
  return serialized(`budget:${month}`, () => serialized(staffAccessLock, async () => {
    const actor = await getDocument<Staff>("staff", staff.$id);
    allow(canUseFinance(actor));
    const current = await readBudget(month);
    const currency = assertOfficeCurrency(expectedCurrency);
    validateBudgetCurrency(current, currency);
    await expenseMonth(actor, month);
    const version = current?.version ?? 0;
    if (version !== Number(expectedVersion)) {
      if (version === Number(expectedVersion) + 1 && current?.amountMinor === amountMinor && current.updatedBy === staff.$id) return;
      throw new Response("The budget changed. Reload the month before saving.", { status: 409 });
    }
    const values = { month, amountMinor, version: version + 1, updatedBy: staff.$id, ...(currency === "PKR" ? {currency} : {}) };
    await audit(actor, month, "budget", "Office budget change requested", { before: current?.amountMinor ?? "", after: amountMinor, version: values.version });
    try {
      if (current) await updateDocument("expense_budgets", month, values);
      else await createDocument("expense_budgets", values, month);
    } catch (error) {
      if (definitiveWriteRejection(error)) throw error;
      throw new UnconfirmedMutation("The budget save could not be confirmed. Ask an administrator to reconcile its record and locks.");
    }
  }));
}

export function expenseSubmission(staff: Staff, form: FormData) {
  const currency = assertOfficeCurrency(field(form, "currency", 3));
  const submissionId = field(form, "submissionId", 36);
  const description = field(form, "description", 500);
  const category = field(form, "category", 40);
  const spentOn = field(form, "spentOn", 10);
  const amount = field(form, "amount", 20);
  const payee = field(form, "payee", 200);
  const paymentMethod = field(form, "paymentMethod", 30);
  const reference = field(form, "reference", 100);
  if (paymentMethod && !expensePaymentMethods.includes(paymentMethod)) throw new Response("Choose a valid payment method.", { status: 400 });
  if (!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(submissionId) || !description || !expenseCategories.includes(category) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(spentOn) || (!Number.isFinite(Date.parse(spentOn)) || new Date(spentOn).toISOString().slice(0, 10) !== spentOn) ||
      !/^(?:0|[1-9]\d{0,6})(?:\.\d{1,2})?$/.test(amount)) {
    throw new Response("Enter a description, category, valid date and amount with up to two decimal places.", { status: 400 });
  }
  const amountMinor = amountInMinorUnits(amount);
  const id = createHash("sha256").update(staff.$id + ":" + submissionId).digest("hex").slice(0, 32);
  const values = { description, category, spentOn, payee, paymentMethod, reference, amountMinor, currency, recordedBy: staff.$id };
  return { id, values };
}

export async function inspectExpenseSubmission(staff: Staff, form: FormData, refresh: () => Promise<Staff>) {
  allow(canUseFinance(staff));
  const { id, values } = expenseSubmission(staff, form);
  let saved: Expense | null;
  try { saved = await getDocument<Expense>("expenses", id); }
  catch (error) { if (error instanceof AppwriteError && error.status === 404) saved = null; else throw error; }
  const current = await refresh();
  allow(current.$id === staff.$id && canUseFinance(current));
  allow(canUseFinance(await getDocument<Staff>("staff", staff.$id)));
  if (!saved) return { status: "absent" as const };
  if (Object.entries(values).some(([key, value]) => (saved![key as keyof Expense] ?? "") !== value)) return { status: "conflict" as const };
  return { status: saved.voidedAt ? "voided" as const : "matched" as const };
}

export async function recordExpense(staff: Staff, form: FormData) {
  allow(canUseFinance(staff));
  const { id, values } = expenseSubmission(staff, form);
  return serialized(staffAccessLock, async () => {
    const current = await getDocument<Staff>("staff", staff.$id);
    allow(canUseFinance(current));
    assertOfficeCurrency(values.currency);
    await expenseMonth(current, values.spentOn.slice(0,7));
    try { await createDocument("expenses", values, id); }
    catch (error) {
      if (!(error instanceof AppwriteError && error.status === 409)) throw error;
      const saved = await getDocument<Expense>("expenses", id);
      if (Object.entries(values).some(([key, value]) => (saved[key as keyof Expense] ?? "") !== value)) {
        throw new Response("This submission was already saved with different values. Refresh before entering another expense.", { status: 409 });
      }
    }
    return id;
  });
}

export async function voidExpense(staff: Staff, id: string, reason: string, expectedCurrency?: string) {
  allow(canUseFinance(staff));
  if (!/^[a-f0-9]{32}$/.test(id) || !reason.trim() || reason.length > 500) {
    throw new Response("Select an expense and enter a reason of up to 500 characters.", { status: 400 });
  }
  return serialized(`expense:${id}`, () => serialized(staffAccessLock, async () => {
    allow(canUseFinance(await getDocument<Staff>("staff", staff.$id)));
    const expense = await getDocument<Expense>("expenses", id);
    if (expense.currency !== assertOfficeCurrency(expectedCurrency)) throw new Response("This expense has a different currency. Ask an administrator to review it.", {status:409});
    if (expense.voidedAt) {
      if (expense.voidedBy === staff.$id && expense.voidReason === reason.trim()) return;
      throw new Response("This expense has already been voided. Refresh to review it.", { status: 409 });
    }
    try {
      await updateDocument("expenses", id, { voidedAt: new Date().toISOString(), voidedBy: staff.$id, voidReason: reason.trim() });
    } catch (error) {
      if (definitiveWriteRejection(error)) throw error;
      throw new UnconfirmedMutation("The void outcome is uncertain. Ask an administrator to verify the expense before releasing its locks.");
    }
  }));
}

export async function readExpenseMonth(staff: Staff, month: string, withMarketing = false) {
  allow(canUseFinance(staff));
  allow(canUseFinance(await getDocument<Staff>("staff", staff.$id)));
  if (!/^\d{4}-(?:0[1-9]|1[0-2])$/.test(month)) throw new Response("Choose a valid month.", { status: 400 });
  const start = month + "-01";
  const next = month.slice(5) === "12" ? String(Number(month.slice(0, 4)) + 1) + "-01-01"
    : month.slice(0, 5) + String(Number(month.slice(5)) + 1).padStart(2, "0") + "-01";
  const { documents,total } = await listDocuments<Expense & {marketing?:string}>("expenses", [
    query("greaterThanEqual", "spentOn", [start]), query("lessThan", "spentOn", [next]),
    query("orderDesc", "spentOn"), query("orderDesc", "$id"), query("limit", undefined, [1001]),
    query("select", undefined, ["$id", "description", "category", "spentOn", "amountMinor", "currency", "voidedAt", "voidReason", "payee", "paymentMethod", "reference", ...(withMarketing?["marketing"]:[])]),
  ]);
  if (total!==documents.length) throw new Response('The expense list is incomplete. Review the month before continuing.',{status:409});
  if (documents.length > 1000) throw new Response("This month exceeds the 1,000 expense view limit.", { status: 400 });
  const currency = officeCurrency();
  if (documents.some(row => row.currency !== currency || !/^[1-9]\d{0,8}$/.test(row.amountMinor) || !expenseCategories.includes(row.category))) {
    throw new Response("An expense needs administrator review before totals can be shown.", { status: 409 });
  }
  const totals = expenseCategories.map(category => ({ category, amountMinor: documents
    .filter(row => !row.voidedAt && row.category === category).reduce((sum, row) => sum + Number(row.amountMinor), 0) }));
  const budget = await readBudget(month);
  validateBudgetCurrency(budget, currency);
  const totalMinor = totals.reduce((sum, row) => sum + row.amountMinor, 0);
  allow(canUseFinance(await getDocument<Staff>("staff", staff.$id)));
  return {documents,currency,totals,budget,totalMinor};
}

export async function expenseMonth(staff:Staff,month:string){
  const {documents,currency,totals,budget,totalMinor}=await readExpenseMonth(staff,month);
  return { month, currency, budget: budget ? {
    amountMinor: budget.amountMinor, version: budget.version, remainingMinor: Number(budget.amountMinor) - totalMinor,
  } : null, expenses: documents.map(({ $id, description, category, spentOn, amountMinor, currency, voidedAt, voidReason, payee, paymentMethod, reference }) =>
    ({ id: $id, description, category, spentOn, amountMinor, currency, voidedAt, voidReason, payee: payee || "", paymentMethod: paymentMethod || "", reference: reference || "" })), totals,
    totalMinor };
}


export async function exportExpenses(staff: Staff, month: string, refreshStaff: () => Promise<Staff>, filters?:ExpenseFilters) {
  if(filters!==undefined&&(!filters||typeof filters!=='object'||Array.isArray(filters)||Object.keys(filters).sort().join(',')!=='category,paymentMethod,search,status'||typeof filters.search!=='string'||filters.search.length>200||typeof filters.category!=='string'||(filters.category!==''&&!expenseCategories.includes(filters.category))||typeof filters.paymentMethod!=='string'||(filters.paymentMethod!==''&&!expensePaymentMethods.includes(filters.paymentMethod))||!['all','active','voided'].includes(filters.status)))throw new Response('Invalid expense filters.',{status:400});
  const report = await expenseMonth(staff, month),expenses=filters?filterExpenses(report.expenses,filters).rows:report.expenses;
  const columns = ["Date", "Description", "Category", "Currency", "Amount", "Status", "Voided at", "Void reason", "Payee", "Payment method", "Reference"];
  const rows = [columns.map(csvCell).join(","), ...expenses.map(expense => [
    expense.spentOn, expense.description, expense.category, expense.currency,
    (Number(expense.amountMinor) / 100).toFixed(2),
    expense.voidedAt ? "Voided" : "Active", expense.voidedAt || "", expense.voidReason || "", expense.payee, expense.paymentMethod, expense.reference,
  ].map(csvCell).join(","))];
  const current = await refreshStaff();
  allow(canUseFinance(current) && current.$id === staff.$id);
  allow(canUseFinance(await getDocument<Staff>("staff", current.$id)));
  await audit(current, current.$id, "export", "Expense export requested", {
    month, count: expenses.length, ...(filters?{filtered:true}:{}),
  });
  return new Response("\uFEFF" + rows.join("\r\n") + "\r\n", {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="proconsulting-expenses-${month}.csv"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function expenseYear(staff: Staff, year: string) {
  allow(canUseFinance(staff));
  if (!/^[1-9]\d{3}$/.test(year) || year === "9999") throw new Response("Enter a year from 1000 to 9998.", { status:400 });
  const currency = officeCurrency();
  const months: { month: string; marketingMinor: number; spentMinor: number; budgetMinor: number | null; remainingMinor: number | null; activeCount: number; voidedCount: number }[] = [];
  const categoryTotals = expenseCategories.map(category => ({ category, amountMinor:0 }));
  for (let start = 1; start <= 12; start += 3) {
    const batch = await Promise.all([start, start + 1, start + 2].map(month =>
      expenseMonth(staff, year + "-" + String(month).padStart(2,"0"))));
    for (const report of batch) {
      if (report.currency !== currency) throw new Response("Finance currency changed. Reload before continuing.", {status:409});
      months.push({
        month:report.month, spentMinor:report.totalMinor,
        marketingMinor:report.totals.find(total=>total.category==='Marketing')?.amountMinor??0,
        budgetMinor:report.budget ? Number(report.budget.amountMinor) : null,
        remainingMinor:report.budget?.remainingMinor ?? null,
        activeCount:report.expenses.filter(expense => !expense.voidedAt).length,
        voidedCount:report.expenses.filter(expense => Boolean(expense.voidedAt)).length,
      });
      for (const category of categoryTotals) {
        category.amountMinor += report.totals.find(row => row.category === category.category)?.amountMinor ?? 0;
      }
    }
  }
  allow(canUseFinance(await getDocument<Staff>("staff", staff.$id)));
  return {
    year, currency, months, categoryTotals,
    totalMinor:months.reduce((sum, month) => sum + month.spentMinor, 0),
    budgetMinor:months.reduce((sum, month) => sum + (month.budgetMinor ?? 0), 0),
    monthsBudgeted:months.filter(month => month.budgetMinor !== null).length,
  };
}

export async function exportExpenseYear(staff: Staff, year: string, refreshStaff: () => Promise<Staff>) {
  const report = await expenseYear(staff,year);
  const rows = [
    ["Month","Currency","Active spending","Budget","Remaining budget","Active entries","Voided entries"].map(csvCell).join(","),
    ...report.months.map(month => [
      month.month, report.currency, (month.spentMinor / 100).toFixed(2),
      month.budgetMinor === null ? "" : (month.budgetMinor / 100).toFixed(2),
      month.remainingMinor === null ? "" : (month.remainingMinor / 100).toFixed(2),
      month.activeCount, month.voidedCount,
    ].map(csvCell).join(",")),
  ];
  const current = await refreshStaff();
  allow(current.$id === staff.$id && canUseFinance(current));
  allow(canUseFinance(await getDocument<Staff>("staff",current.$id)));
  await audit(current,current.$id,"export","Annual expense export requested",{year,months:12});
  return new Response("\uFEFF" + rows.join("\r\n") + "\r\n", {
    headers:{
      "Content-Type":"text/csv; charset=utf-8",
      "Content-Disposition":`attachment; filename="proconsulting-expense-summary-${year}.csv"`,
      "Cache-Control":"private, no-store", "X-Content-Type-Options":"nosniff",
    },
  });
}
