import {officeToday} from "./office-date";
import type { LoaderFunctionArgs } from "react-router";
import { requireStaff } from "./auth.server";
import { assertOfficeCurrency, exportExpenses } from "./finance.server";

export async function loader({ request }: LoaderFunctionArgs) {
  const staff = await requireStaff(request);
  const month = new URL(request.url).searchParams.get("month") || officeToday().slice(0,7);
  assertOfficeCurrency(new URL(request.url).searchParams.get("currency"));
  return exportExpenses(staff, month, () => requireStaff(request));
}
