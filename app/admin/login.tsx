import { Form, data, useActionData, useLoaderData } from "react-router";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import {useEffect, useRef} from "react";
import { configurationIssues } from "~/lib/appwrite.server";
import { dashboardRequest, sameOrigin, signIn } from "./auth.server";
import { rateLimit } from "~/lib/rate-limit.server";
import { field } from "./crm.server";
import { Submit, WorkspaceBrand } from "./ui";
export function meta() { return [{ title: "Staff sign in | ProConsulting" }, { name: "robots", content: "noindex, nofollow" }]; }
export function headers() { return { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow", "Referrer-Policy": "same-origin" }; }
export function loader({ request }: LoaderFunctionArgs) { dashboardRequest(request); return { ready: configurationIssues().length === 0, signoutUnconfirmed: new URL(request.url).searchParams.get("signout") === "unconfirmed" }; }
export async function action({ request }: ActionFunctionArgs) {
  dashboardRequest(request); sameOrigin(request);
  if (configurationIssues().length) return data({ error: "Staff login is awaiting server configuration." }, { status: 503 });
  rateLimit(request, "login", 10, 15 * 60 * 1000);
  const form = await request.formData();
  const email = field(form, "email", 254); const rawPassword = form.get("password"); const password = typeof rawPassword === "string" && rawPassword.length <= 1024 ? rawPassword : "";
  if (!email || !password) return data({ error: "Enter your username or email and password." }, { status: 400 });
  try { return await signIn(request, email, password); } catch (error) {
    if (error instanceof Response) throw error;
    return data({ error: "We could not sign you in. Check your credentials and active staff access, or try again shortly." }, { status: 401 });
  }
}
export default function Login() {
  const { ready, signoutUnconfirmed } = useLoaderData<typeof loader>(); const result = useActionData<typeof action>();
  const errorRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => { if (result?.error) errorRef.current?.focus(); }, [result]);
  return <main className="crm-login crm-login-redesign"><section className="crm-login-form"><div className="crm-login-card"><a href="https://proconsulting.uk" className="crm-brand"><WorkspaceBrand/></a><h1>Staff sign in</h1><p className="crm-login-intro">Sign in to your ProConsulting workspace.</p>{signoutUnconfirmed && <p className="crm-alert" role="alert">This browser has been signed out, but the server could not confirm that the session was revoked. Contact your administrator to review active sessions.</p>}{!ready && <p className="crm-setup" role="status">Staff sign-in is unavailable while the workspace is being set up. Contact your administrator.</p>}<Form method="post"><label>Username or email<input name="email" type="text" required autoComplete="username" /></label><label>Password<input name="password" type="password" required autoComplete="current-password" /></label>{result?.error&&<p ref={errorRef} tabIndex={-1} role="alert" className="crm-alert">{result.error}</p>}{ready ? <Submit>Sign in</Submit> : <button className="crm-button" disabled>Setup in progress</button>}</Form><p className="crm-login-help">Access is limited to invited staff. Contact your administrator if you need help signing in.</p></div></section></main>;
}
