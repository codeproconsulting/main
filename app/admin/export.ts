import type { LoaderFunctionArgs } from "react-router";
import { requireStaff } from "./auth.server";
import { exportLeads } from "./reports.server";

export async function loader({ request }: LoaderFunctionArgs) {
  const staff = await requireStaff(request, true);
  const view=new URL(request.url).searchParams.get("view");
  if(view!==null&&view!=="detailed")throw new Response("Invalid export option.",{status:400});
  return exportLeads(staff, () => requireStaff(request, true),view==="detailed");
}
