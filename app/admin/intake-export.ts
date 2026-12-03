import type { LoaderFunctionArgs } from "react-router";
import { requireStaff } from "./auth.server";
import { exportIntake, intakePeriod } from "./reports.server";

export async function loader({request}:LoaderFunctionArgs) {
  const refresh=()=>requireStaff(request,true);
  return exportIntake(await refresh(),refresh,intakePeriod(new URL(request.url).searchParams.get("months")));
}
