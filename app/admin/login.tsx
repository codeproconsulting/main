import { Form, data, useActionData, useLoaderData } from "react-router";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { useEffect, useRef, useState } from "react";
import { configurationIssues } from "~/lib/appwrite.server";
import { dashboardRequest, sameOrigin, signIn } from "./auth.server";
import { rateLimit } from "~/lib/rate-limit.server";
import { field } from "./crm.server";
import { Submit, WorkspaceBrand } from "./ui";
import { ArrowRight, Eye, EyeOff, LockKeyhole, UserRound } from "lucide-react";
export function meta() {
  return [{ title: "Staff sign in | ProConsulting" }, { name: "robots", content: "noindex, nofollow" }];
}
export function headers() {
  return {
    "Cache-Control": "private, no-store",
    "X-Robots-Tag": "noindex, nofollow",
    "Referrer-Policy": "same-origin",
  };
}
export function loader({ request }: LoaderFunctionArgs) {
  dashboardRequest(request);
  return {
    staffApp: new URL(request.url).searchParams.get("staffApp") === "1",
    ready: configurationIssues().length === 0,
    signoutUnconfirmed: new URL(request.url).searchParams.get("signout") === "unconfirmed",
  };
}
export async function action({ request }: ActionFunctionArgs) {
  dashboardRequest(request);
  sameOrigin(request);
  if (configurationIssues().length)
    return data({ error: "Staff login is awaiting server configuration." }, { status: 503 });
  rateLimit(request, "login", 10, 15 * 60 * 1000);
  const form = await request.formData();
  const email = field(form, "email", 254);
  const rawPassword = form.get("password");
  const password = typeof rawPassword === "string" && rawPassword.length <= 1024 ? rawPassword : "";
  if (!email || !password)
    return data({ error: "Enter your username or email and password." }, { status: 400 });
  try {
    return await signIn(request, email, password, form.get("staffApp") === "1");
  } catch (error) {
    if (error instanceof Response) throw error;
    return data(
      {
        error:
          "We could not sign you in. Check your credentials and active staff access, or try again shortly.",
      },
      { status: 401 },
    );
  }
}
export default function Login() {
  const { ready, signoutUnconfirmed, staffApp } = useLoaderData<typeof loader>();
  const result = useActionData<typeof action>();
  const errorRef = useRef<HTMLParagraphElement>(null);
  const [revealed, setRevealed] = useState(false);
  useEffect(() => {
    if (result?.error) errorRef.current?.focus();
  }, [result]);
  useEffect(() => {
    if (!revealed || typeof document === "undefined") return;
    const conceal = () => setRevealed(false);
    document.addEventListener("visibilitychange", conceal);
    return () => document.removeEventListener("visibilitychange", conceal);
  }, [revealed]);
  return (
    <main className="crm-login crm-login-redesign">
      <div className="crm-login-layout">
        <div className="crm-login-branding">
          <a href="https://proconsulting.uk" className="crm-brand" aria-label="ProConsulting home">
            <WorkspaceBrand />
          </a>
          <div className="crm-login-illustration" aria-hidden="true" />
        </div>
        <section className="crm-login-form" aria-labelledby="staff-login-title">
          <div className="crm-login-card">
            <h1 id="staff-login-title">{staffApp ? "Staff for Android" : "Welcome back"}</h1>
            <p className="crm-login-intro">
              {staffApp
                ? "Sign in to download the verified Staff installer."
                : "Sign in to your staff workspace."}
            </p>
            {signoutUnconfirmed && (
              <p className="crm-alert" role="alert">
                This browser has been signed out, but the server could not confirm that the session was
                revoked. Contact your administrator to review active sessions.
              </p>
            )}
            {!ready && (
              <p className="crm-setup" role="status">
                Staff sign-in is unavailable while the workspace is being set up. Contact your administrator.
              </p>
            )}
            <Form method="post" onSubmit={() => setRevealed(false)}>
              {staffApp && <input type="hidden" name="staffApp" value="1" />}
              <div className="login-field">
                <label htmlFor="staff-identity">Username or email</label>
                <div className="login-entry">
                  <UserRound aria-hidden size={20} />
                  <input
                    id="staff-identity"
                    name="email"
                    type="text"
                    required
                    autoComplete="username"
                    autoCapitalize="none"
                    spellCheck={false}
                    placeholder="Username or email"
                    disabled={!ready}
                  />
                </div>
              </div>
              <div className="login-field">
                <label htmlFor="staff-password">Password</label>
                <div className="login-entry">
                  <LockKeyhole aria-hidden size={20} />
                  <input
                    id="staff-password"
                    name="password"
                    type={revealed ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    autoCapitalize="none"
                    spellCheck={false}
                    placeholder="Enter your password"
                    disabled={!ready}
                  />
                  {ready && (
                    <button
                      type="button"
                      onClick={() => setRevealed((v) => !v)}
                      aria-label={revealed ? "Hide password" : "Show password"}
                      aria-controls="staff-password"
                    >
                      {revealed ? <EyeOff size={20} aria-hidden /> : <Eye size={20} aria-hidden />}
                    </button>
                  )}
                </div>
              </div>
              {result?.error && (
                <p ref={errorRef} tabIndex={-1} role="alert" className="crm-alert">
                  {result.error}
                </p>
              )}
              {ready ? (
                <Submit>
                  Sign in <ArrowRight aria-hidden size={20} />
                </Submit>
              ) : (
                <button className="crm-button" disabled>
                  Setup in progress
                </button>
              )}
            </Form>
            <details className="crm-login-help">
              <summary>Need help signing in?</summary>
              <p>
                Use your staff username or work email. If you need access or a password reset, contact your
                office administrator.
              </p>
            </details>
          </div>
        </section>
      </div>
    </main>
  );
}
