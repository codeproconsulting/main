import type { LoaderFunctionArgs } from "react-router";
import { requireStaff } from "./auth.server";
import { staffInstaller } from "./staff-release.server";

export async function loader({ request }: LoaderFunctionArgs) {
  await requireStaff(request, true);
  return staffInstaller(new URL(request.url).searchParams.get("sha256"));
}
