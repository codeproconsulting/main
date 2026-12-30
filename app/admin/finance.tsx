import {officeToday} from "./office-date";
import { useEffect, useRef, useState } from "react";
import { copyExpenseDraft, filterExpenses, type ExpenseFilters } from "~/lib/expense-search";
import { randomUUID } from "node:crypto";
import { Form, Link, data, useActionData, useBlocker, useLoaderData, useNavigation } from "react-router";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { requireStaff, sameOrigin } from "./auth.server";
import { officeCurrency, showFunding, marketingEnabled, canUseFinance, expenseCategories, expensePaymentMethods, expenseMonth, recordExpense, inspectExpenseSubmission, voidExpense, saveOfficeBudget } from "./finance.server";
import { allow,field } from "./crm.server";
import { ActionError, PageHeading, Submit } from "./ui";

const formatExpense = (amount: number, currency: "GBP" | "PKR") => new Intl.NumberFormat("en-GB", {style:"currency", currency, minimumFractionDigits:2, maximumFractionDigits:2}).format(amount / 100);

export async function loader({ request }: LoaderFunctionArgs) {
  const month = new URL(request.url).searchParams.get("month") || officeToday().slice(0,7);
  const staff=await requireStaff(request),report=await expenseMonth(staff,month),current=await requireStaff(request);allow(current.$id===staff.$id&&canUseFinance(current));
  return data({ ...report, fundingAvailable:showFunding()&&month<=officeToday().slice(0,7), marketingAvailable:marketingEnabled(), paymentRecoveryAvailable:process.env.CRM_PAYMENT_REFERENCES_ENABLED==='true'&&process.env.CRM_PAYMENT_REFERENCE_INSPECTION_ENABLED==='true'&&process.env.CRM_PAYMENT_RECOVERY_QUEUE_ENABLED==='true', submissionId: randomUUID(), categories: expenseCategories, paymentMethods: expensePaymentMethods }, {
    headers: { "Cache-Control": "private, no-store" },
  });
}
export async function action({ request }: ActionFunctionArgs) {
  sameOrigin(request);
  const staff = await requireStaff(request);
  const form = await request.formData();
  const submissionId = String(form.get("submissionId") ?? "");
  const intent = field(form, "intent", 12);
  if ((field(form, "currency", 3) && field(form, "currency", 3) !== officeCurrency()) || (officeCurrency() === "PKR" && field(form, "currency", 3) !== "PKR")) return data({error:"Finance currency changed. Reload before continuing.", success:false, submissionId, uncertain:true, notice:""}, {status:409,headers:{"Cache-Control":"private, no-store"}});
  try {
    if (intent === "budget") await saveOfficeBudget(staff, field(form, "month", 7), field(form, "amount", 20), field(form, "version", 10),field(form,"currency",3));
    else if (intent === "void") await voidExpense(staff, field(form, "expenseId", 36), field(form, "reason", 500),field(form,"currency",3));
    else if (intent === "inspect") {
      const outcome = await inspectExpenseSubmission(staff, form, () => requireStaff(request));
      if (outcome.status === "matched" || outcome.status === "voided") return data({error:"",success:true,submissionId:"",uncertain:false,notice:outcome.status === "voided" ? "The expense was recorded and later voided." : "The expense was recorded with matching details."}, {headers:{"Cache-Control":"private, no-store"}});
      return data({error:outcome.status === "absent" ? "No matching expense is visible yet. A delayed request may still arrive; retry only this same expense." : "An expense exists with different details. Keep this form and ask an administrator to investigate.",success:false,submissionId,uncertain:true,notice:""}, {headers:{"Cache-Control":"private, no-store"}});
    }
    else if (!intent) await recordExpense(staff, form);
    else throw new Response("Unknown finance action.", { status: 400 });
    const recordedMonth = intent ? "" : field(form, "spentOn", 10).slice(0,7);
    return data({ error: "", success: true, submissionId: "", uncertain:false, recordedMonth, notice:intent ? "Finance saved." : `Expense recorded in ${recordedMonth}.` }, {headers:{"Cache-Control":"private, no-store"}});
  } catch (error) {
    if (error instanceof Response && [400, 409].includes(error.status)) {
      return data({ error: await error.text(), success: false, submissionId, uncertain:intent === "inspect" || (!intent && error.status === 409), notice:"" }, { status: error.status, headers:{"Cache-Control":"private, no-store"} });
    }
    if (error instanceof Response && error.status < 500) throw error;
    return data({ error: "The save could not be confirmed. Retry the same form to avoid a duplicate.", success: false, submissionId, uncertain:!intent || intent === "inspect", notice:"" }, { status: 503, headers:{"Cache-Control":"private, no-store"} });
  }
}
type ExpenseFields = {description:string;category:string;payee:string;paymentMethod:string;reference:string;spentOn:string;amount:string};
function ExpenseEntry({formId,categories,paymentMethods,initial,uncertain,onDirtyChange,currency}:{currency:"GBP"|"PKR";formId:string;categories:string[];paymentMethods:string[];initial?:ReturnType<typeof copyExpenseDraft>;uncertain:boolean;onDirtyChange:(value:boolean)=>void}) {
  const [fields,setFields]=useState<ExpenseFields>({description:initial?.description||"",category:initial?.category||categories[0]||"",payee:initial?.payee||"",paymentMethod:initial?.paymentMethod||"",reference:"",spentOn:"",amount:initial?.amount||""});
  const nav=useNavigation(),submitting=useRef(false),saving=nav.state!=="idle",dirty=Boolean(fields.description||fields.payee||fields.paymentMethod||fields.reference||fields.spentOn||fields.amount),locked=uncertain||saving,canRetry=Boolean(fields.description.trim()&&fields.category&&fields.spentOn&&fields.amount);
  const blocker=useBlocker(()=> (dirty||uncertain)&&!submitting.current);
  useEffect(()=>{if(nav.state==="idle")submitting.current=false;},[nav.state]);
  useEffect(()=>{if(!dirty&&!uncertain)return;const warn=(event:BeforeUnloadEvent)=>{event.preventDefault();event.returnValue="";};window.addEventListener("beforeunload",warn);return()=>window.removeEventListener("beforeunload",warn);},[dirty,uncertain]);
  const update=(key:keyof ExpenseFields,value:string)=>{const next={...fields,[key]:value};setFields(next);onDirtyChange(Boolean(next.description||next.payee||next.paymentMethod||next.reference||next.spentOn||next.amount));};
  return <>
    {uncertain&&<p className="crm-alert" role="status">The expense outcome is unconfirmed. The original details are locked; check the status or retry this same expense. An absent result does not rule out a delayed write.</p>}
    {uncertain&&!canRetry&&<p className="crm-alert">The original form details are unavailable. Do not enter the expense again until an administrator checks the register and any pending write.</p>}
    {blocker.state==="blocked"&&<div className="crm-alert"><p>Leave this expense form? Unconfirmed or unsaved details will be lost.</p><button type="button" onClick={()=>blocker.reset()}>Stay</button><button type="button" onClick={()=>blocker.proceed()}>Leave</button></div>}
    <Form method="post" className="crm-form" onSubmit={()=>{submitting.current=true;}}><input type="hidden" name="currency" value={currency}/>
      <input type="hidden" name="submissionId" value={formId}/>
      {locked&&Object.entries(fields).map(([name,value])=><input key={name} type="hidden" name={name} value={value}/>)}
      <fieldset disabled={locked}>
        <label>What was it for?<input name="description" required maxLength={500} value={fields.description} onChange={e=>update("description",e.target.value)}/></label>
        <label>Category<select name="category" value={fields.category} onChange={e=>update("category",e.target.value)}>{categories.map(category=><option key={category}>{category}</option>)}</select></label>
        <label>Paid to (optional)<input name="payee" maxLength={200} value={fields.payee} onChange={e=>update("payee",e.target.value)}/></label>
        <label>Payment method<select name="paymentMethod" value={fields.paymentMethod} onChange={e=>update("paymentMethod",e.target.value)}><option value="">Not recorded</option>{paymentMethods.map(method=><option key={method}>{method}</option>)}</select></label>
        <label>Payment reference (optional)<input name="reference" maxLength={100} value={fields.reference} onChange={e=>update("reference",e.target.value)}/></label>
        <label>Date<input name="spentOn" type="date" required value={fields.spentOn} onChange={e=>update("spentOn",e.target.value)}/></label>
        <label>Amount in {currency}<input name="amount" inputMode="decimal" required maxLength={20} placeholder="0.00" value={fields.amount} onChange={e=>update("amount",e.target.value)}/></label>
      </fieldset>
      <div><button className="crm-button" type="submit" disabled={saving||(uncertain&&!canRetry)}>{uncertain?"Retry same expense":"Record expense"}</button>{dirty&&!uncertain&&<button className="crm-button secondary" type="button" disabled={saving} onClick={()=>{setFields({description:"",category:categories[0]||"",payee:"",paymentMethod:"",reference:"",spentOn:"",amount:""});onDirtyChange(false);}}>Clear expense draft</button>}{uncertain&&<button className="crm-button secondary" type="submit" name="intent" value="inspect" disabled={saving||!canRetry}>Check recording status</button>}</div>
    </Form>
  </>;
}
export default function Finance() {
  const { month, currency, budget, expenses, totals, totalMinor, submissionId, categories, paymentMethods, fundingAvailable, marketingAvailable, paymentRecoveryAvailable } = useLoaderData<typeof loader>();
  const result = useActionData<typeof action>();
  const [filters, setFilters] = useState<ExpenseFilters>({ search: "", category: "", paymentMethod: "", status: "all" });
  const [draft, setDraft] = useState<{ sourceId: string; fields: ReturnType<typeof copyExpenseDraft> }>();
  const [entryDirty,setEntryDirty] = useState(false);
  useEffect(()=>{if(result?.success){setDraft(undefined);setEntryDirty(false);}},[result]);
  const filtered = filterExpenses(expenses, filters);
  const formId = result && !result.success && result.submissionId ? result.submissionId : submissionId;
  return <div className="crm-finance">
    <PageHeading eyebrow="OFFICE FINANCE" title="Office expenses" description={`Record office spending and review monthly totals in ${currency}.`}>{paymentRecoveryAvailable&&<Link className="crm-button secondary" to="/admin/payment-recovery">Payment recovery queue</Link>}
      <Link className="crm-button secondary" to={`/admin/finance-year?year=${month.slice(0,4)}`}>Yearly overview</Link>
      <Link reloadDocument className="crm-button secondary" to={`/admin/finance.csv?month=${month}&currency=${currency}`}>Export month CSV</Link>
    </PageHeading>
    <ActionError error={result?.error}/>
    {result?.success && <p className="crm-success" role="status"><span>{result.notice}</span>
      {"recordedMonth" in result && typeof result.recordedMonth === "string" && result.recordedMonth !== "" && result.recordedMonth !== month && <>{" "}
        <Link to={"/admin/finance?month=" + result.recordedMonth}>View expenses for {result.recordedMonth}</Link>
      </>}
    </p>}
    <Form method="get" className="crm-filters"><fieldset disabled={Boolean(result?.uncertain)}><label>Month<input key={month} type="month" name="month" defaultValue={month} required/></label><button className="crm-button secondary">View month</button></fieldset></Form>
    {fundingAvailable && <Link className="marketing-link crm-panel" to={'/admin/finance/funds?month='+month}>
       <span><strong>CEO funds</strong><small>Record money received or check the running PKR balance.</small></span>
       <strong>View funds →</strong>
    </Link>}
    {marketingAvailable && <Link className="marketing-link crm-panel" to={'/admin/finance/marketing?month='+month}>
      <span><strong>Marketing spend</strong><small>Add a bill or split an existing expense by platform and destination.</small></span>
      <span><strong>{formatExpense(totals.find(t=>t.category==='Marketing')?.amountMinor??0,currency)}</strong><small>View cost per lead →</small></span>
    </Link>}
    <div className="crm-two-col">
      <section id="expense-entry" className="crm-panel crm-padded"><h2>Record an expense</h2>
        {draft && <p>Choose a new date and review the amount. The original receipt and reference stay with the original expense.</p>}
        <p>Receipts are optional. You can attach one to a saved expense later.</p>
        {draft && <button className="crm-button secondary" type="button" disabled={Boolean(result?.uncertain)} onClick={()=>{if(!entryDirty||window.confirm("Discard the current expense draft?")){setDraft(undefined);setEntryDirty(false);}}}>Clear copied draft</button>}
        <ExpenseEntry key={`${formId}:${draft?.sourceId ?? ""}`} formId={formId} categories={categories} paymentMethods={paymentMethods} initial={draft?.fields} uncertain={Boolean(result?.uncertain && result.submissionId === formId)} onDirtyChange={setEntryDirty} currency={currency}/>

      </section>
      <section className="crm-panel crm-padded"><h2>{month} spending</h2><p className="crm-stat">{formatExpense(totalMinor,currency)}</p>
        <dl className="crm-details">{totals.filter(row => row.amountMinor).map(row => <div key={row.category}><dt>{row.category}</dt><dd>{formatExpense(row.amountMinor,currency)}</dd></div>)}</dl>
      </section>
    </div>
    <section className="crm-panel crm-padded">
      <h2>Monthly office budget (optional)</h2><p>A spending target only. Money received from the CEO is recorded separately.</p>
      {entryDirty&&<p>Save or clear the expense draft before changing the budget or voiding an expense.</p>}
      {budget ? <p>{formatExpense(Number(budget.amountMinor),currency)} budget · {formatExpense(Math.abs(budget.remainingMinor),currency)} {budget.remainingMinor < 0 ? "over target" : "to target"}</p> : <p>No budget set for {month}.</p>}
      <Form method="post" className="crm-form" key={`${month}:${budget?.version ?? 0}`}><input type="hidden" name="currency" value={currency}/><fieldset disabled={Boolean(result?.uncertain)||entryDirty}>
        <input type="hidden" name="intent" value="budget"/>
        <input type="hidden" name="month" value={month}/>
        <input type="hidden" name="version" value={budget?.version ?? 0}/>
        <label>Budget in {currency}<input name="amount" inputMode="decimal" maxLength={20} required defaultValue={budget ? (Number(budget.amountMinor) / 100).toFixed(2) : ""}/></label>
        <div><Submit>Save monthly budget</Submit></div>
      </fieldset></Form>
    </section>
    <section className="crm-panel crm-padded"><h2>Expenses for {month}</h2>
      <div className="crm-filters">
        <label>Search expenses<input value={filters.search} maxLength={200} placeholder="Description, payee or reference"
          onChange={event => setFilters({...filters, search:event.target.value})}/></label>
        <label>Expense category<select value={filters.category} onChange={event=>setFilters({...filters,category:event.target.value})}>
          <option value="">All categories</option>{categories.map(value=><option key={value}>{value}</option>)}</select></label>
        <label>Payment filter<select value={filters.paymentMethod} onChange={event=>setFilters({...filters,paymentMethod:event.target.value})}>
          <option value="">All methods</option>{paymentMethods.map(value=><option key={value}>{value}</option>)}</select></label>
        <label>Status<select value={filters.status} onChange={event=>setFilters({...filters,status:event.target.value as ExpenseFilters["status"]})}>
          <option value="all">All entries</option><option value="active">Active</option><option value="voided">Voided</option></select></label>
        <button className="crm-button secondary" onClick={()=>setFilters({search:"",category:"",paymentMethod:"",status:"all"})}>Reset filters</button>
      </div>
      <p>{filtered.rows.length} of {expenses.length} entries · Active spending in this view: {formatExpense(filtered.activeTotalMinor,currency)}. CSV exports the full month.</p>
      <details><summary>Spending breakdown for this view</summary>
        <p>{filtered.activeCount} active entries; voided expenses are excluded. Figures follow the filters above.</p>
        {filtered.activeCount ? <div className="crm-two-col">
          <section><h3>By category</h3><dl className="crm-details">{filtered.categories.map(row => <div key={row.label}><dt>{row.label} · {row.count}</dt><dd>{formatExpense(row.amountMinor,currency)}</dd></div>)}</dl></section>
          <section><h3>By payment method</h3><dl className="crm-details">{filtered.paymentMethods.map(row => <div key={row.label}><dt>{row.label} · {row.count}</dt><dd>{formatExpense(row.amountMinor,currency)}</dd></div>)}</dl></section>
        </div> : <p>No active expenses in this view.</p>}
      </details>
      {filtered.rows.length ? <div className="crm-table-wrap"><table className="crm-table">
        <thead><tr><th>Date</th><th>Description</th><th>Category</th><th>Payment</th><th>Amount</th><th>Status</th></tr></thead>
        <tbody>{filtered.rows.map(expense => <tr key={expense.id}><td>{expense.spentOn}</td><td>{expense.description}</td><td>{expense.category}</td><td>{expense.payee || "Not recorded"}<small>{expense.paymentMethod}</small><small>{expense.reference}</small></td><td>{formatExpense(Number(expense.amountMinor),currency)}</td><td><a href="#expense-entry" onClick={event => {if(result?.uncertain || (entryDirty&&!window.confirm("Discard the current expense draft?"))){event.preventDefault();return;}setDraft({sourceId:expense.id,fields:copyExpenseDraft(expense)});setEntryDirty(true);}}>Copy as new expense</a><br/><Link to={`/admin/finance/${expense.id}/receipt?month=${month}`}>Receipt (optional)</Link>{expense.voidedAt ? <>
            <strong>Voided</strong><p>{expense.voidReason}</p>
          </> : <details><summary>Void expense</summary><Form method="post" className="crm-form"><input type="hidden" name="currency" value={currency}/><fieldset disabled={Boolean(result?.uncertain)||entryDirty}>
            <input type="hidden" name="intent" value="void"/>
            <input type="hidden" name="expenseId" value={expense.id}/>
            <label>Reason<textarea name="reason" maxLength={500} required/></label>
            <Submit>Confirm void</Submit>
          </fieldset></Form></details>}</td></tr>)}</tbody>
      </table></div> : <p>No expenses match this view.</p>}
    </section>
  </div>;
}
