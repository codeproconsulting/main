import { data, type ActionFunctionArgs } from "react-router";
import { requireStaff, sameOrigin } from "./auth.server";
import { documentEmail } from "./document-email.server";
import { boundedBody } from "~/lib/request-body.server";
import type { DocumentEmailResult } from "../../scripts/document-email.mjs";

export type DocumentMailResponse = { result?: DocumentEmailResult; error?: string };
const headers = { "Cache-Control": "private, no-store" };

export async function action({ request, params }: ActionFunctionArgs) {
  const staff = await requireStaff(request);
  sameOrigin(request);
  if (request.method !== "POST") throw new Response(null, { status: 405, headers });
  if (request.headers.get("Content-Type")?.split(";")[0] !== "application/json")
    throw new Response(null, { status: 415, headers });
  try {
    const body = await (await boundedBody(request, 1500, "Document email")).text();
    let input: unknown;
    try {
      input = JSON.parse(body);
    } catch {
      throw new Response("Invalid document email action.", { status: 400 });
    }
    return data<DocumentMailResponse>({ result: await documentEmail(staff, params.id!, input) }, { headers });
  } catch (error) {
    if (error instanceof Response && [400, 409, 413, 503].includes(error.status)) {
      return data<DocumentMailResponse>({ error: await error.text() }, { status: error.status, headers });
    }
    if (error instanceof Response) throw error;
    return data<DocumentMailResponse>(
      { error: "Could not verify this request. Check email status before retrying." },
      { status: 503, headers },
    );
  }
}
