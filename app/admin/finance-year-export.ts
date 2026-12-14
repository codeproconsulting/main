import type { LoaderFunctionArgs } from "react-router";
import { requireStaff } from "./auth.server";
import { assertOfficeCurrency, exportExpenseYear } from "./finance.server";
export async function loader({request}: LoaderFunctionArgs) {
  const year = new URL(request.url).searchParams.get("year") || String(new Date().getUTCFullYear());
  const staff = await requireStaff(request);
  assertOfficeCurrency(new URL(request.url).searchParams.get("currency"));
  return exportExpenseYear(staff,year,()=>requireStaff(request));
}
