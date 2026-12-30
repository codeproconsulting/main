import {officeToday} from "./office-date";
import { Form, Link, data, useLoaderData } from "react-router";
import type { LoaderFunctionArgs } from "react-router";
import { requireStaff } from "./auth.server";
import { canUseFinance,expenseYear,marketingEnabled } from "./finance.server";
import { allow } from "./crm.server";
import { Back, PageHeading } from "./ui";

const money = (minor: number, currency: "GBP" | "PKR") => new Intl.NumberFormat("en-GB",{style:"currency",currency,minimumFractionDigits:2,maximumFractionDigits:2}).format(minor/100);
export async function loader({request}: LoaderFunctionArgs) {
  const year = new URL(request.url).searchParams.get("year") || officeToday().slice(0,4);
  const staff=await requireStaff(request),report=await expenseYear(staff,year),current=await requireStaff(request);allow(current.$id===staff.$id&&canUseFinance(current));
  return data({...report,marketingAvailable:marketingEnabled()},{headers:{"Cache-Control":"private, no-store"}});
}
export default function FinanceYear() {
  const report = useLoaderData<typeof loader>();
  return <>
    <Back to="/admin/finance">Office expenses</Back>
    <PageHeading eyebrow="OFFICE FINANCE" title="Yearly spending" description={`Compare recorded spending and monthly budgets in ${report.currency}.`}>
      <Link reloadDocument className="crm-button secondary" to={`/admin/finance-year.csv?year=${report.year}&currency=${report.currency}`}>Export yearly CSV</Link>
    </PageHeading>
    <Form method="get" className="crm-filters"><label>Year<input name="year" required pattern="[1-9][0-9]{3}" defaultValue={report.year}/></label><button className="crm-button secondary">View year</button></Form>
    <section className="crm-panel crm-padded">
      <h2>{report.year} totals</h2><p>Active spending: {money(report.totalMinor,report.currency)}</p>
      <p>Budgets set for {report.monthsBudgeted} of 12 months: {money(report.budgetMinor,report.currency)}</p>
      <p className="crm-muted">Voided expenses are excluded from spending. Figures are read from the current register.</p>
      <dl className="crm-details">{report.categoryTotals.filter(row=>row.amountMinor).map(row=><div key={row.category}><dt>{row.category}</dt><dd>{money(row.amountMinor,report.currency)}</dd></div>)}</dl>
    </section>
    <section className="crm-panel crm-padded"><h2>Monthly comparison</h2><div className="crm-table-wrap"><table className="crm-table">
      <thead><tr><th>Month</th><th>Active spending</th>{report.marketingAvailable&&<th>Marketing</th>}<th>Budget</th><th>Balance</th><th>Entries</th></tr></thead>
      <tbody>{report.months.map(month=><tr key={month.month}>
        <td><Link to={`/admin/finance?month=${month.month}`}>{month.month}</Link></td>
        <td>{money(month.spentMinor,report.currency)}</td>
        {report.marketingAvailable&&<td><Link aria-label={'Marketing spend for '+month.month} to={'/admin/finance/marketing?month='+month.month}>{money(month.marketingMinor,report.currency)}</Link></td>}<td>{month.budgetMinor === null ? "Not set" : money(month.budgetMinor,report.currency)}</td>
        <td>{month.remainingMinor === null ? "Not set" : `${money(Math.abs(month.remainingMinor),report.currency)} ${month.remainingMinor < 0 ? "over target" : "to target"}`}</td>
        <td>{month.activeCount} active · {month.voidedCount} voided</td>
      </tr>)}</tbody>
    </table></div></section>
  </>;
}
