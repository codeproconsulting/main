type ExpenseRow = {
  description: string; category: string; payee?: string; reference?: string; paymentMethod?: string;
  voidedAt?: string; amountMinor: string;
};
export type ExpenseFilters = { search: string; category: string; paymentMethod: string; status: "all" | "active" | "voided" };
export function filterExpenses<T extends ExpenseRow>(expenses: T[], filters: ExpenseFilters) {
  const terms = filters.search.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const rows = expenses.filter(expense => {
    if (filters.category && expense.category !== filters.category) return false;
    if (filters.paymentMethod && expense.paymentMethod !== filters.paymentMethod) return false;
    if (filters.status === "active" && expense.voidedAt) return false;
    if (filters.status === "voided" && !expense.voidedAt) return false;
    const text = [expense.description, expense.payee, expense.reference].join(" ").toLowerCase();
    return terms.every(term => text.includes(term));
  });
  const active = rows.filter(row => !row.voidedAt);
  const group = (field: "category" | "paymentMethod") => {
    const result = new Map<string, { label: string; count: number; amountMinor: number }>();
    for (const row of active) {
      const label = row[field] || "Not recorded";
      const entry = result.get(label) || { label, count: 0, amountMinor: 0 };
      entry.count++; entry.amountMinor += Number(row.amountMinor); result.set(label, entry);
    }
    return [...result.values()].sort((a, b) => b.amountMinor - a.amountMinor || a.label.localeCompare(b.label));
  };
  return { rows, activeTotalMinor: active.reduce((sum, row) => sum + Number(row.amountMinor), 0), activeCount: active.length, categories: group("category"), paymentMethods: group("paymentMethod") };
}

export function copyExpenseDraft(expense: Pick<ExpenseRow, "description" | "category" | "payee" | "paymentMethod" | "amountMinor">) {
  return {
    description: expense.description,
    category: expense.category,
    payee: expense.payee || "",
    paymentMethod: expense.paymentMethod || "",
    amount: (Number(expense.amountMinor) / 100).toFixed(2),
    spentOn: "",
    reference: "",
  };
}
