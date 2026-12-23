import type { ActionFunctionArgs } from "react-router";
import { requireStaff, sameOrigin } from "./auth.server";
import {
  manualEntryRequest,
  privateEntryHeaders as headers,
} from "./manual-enquiry.server";

export async function action({ request }: ActionFunctionArgs) {
  try {
    const staff = await requireStaff(request);
    sameOrigin(request);
    return Response.json(await manualEntryRequest(staff, request), { headers });
  } catch (error) {
    const status = error instanceof Response ? error.status : 503;
    if (status >= 300 && status < 400)
      return Response.json(
        { error: "Sign in again to continue." },
        { status: 401, headers },
      );
    if (
      error instanceof Response &&
      [400, 403, 404, 405, 409, 413, 415, 422].includes(status)
    )
      return Response.json({ error: await error.text() }, { status, headers });
    return Response.json(
      {
        error: "The CRM could not confirm this request. Retry from this form.",
      },
      { status: 503, headers },
    );
  }
}
export function loader() {
  return Response.json(
    { error: "Use POST." },
    { status: 405, headers: { Allow: "POST", ...headers } },
  );
}
