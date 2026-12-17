import {loginIdentity} from "./login-identity";
import {canonicalStaffTimezone,defaultStaffTimezone} from './staff-timezone-value';
import { createCookie, redirect } from "react-router";
import { appwrite, AppwriteError, configurationIssues, getDocument } from "~/lib/appwrite.server";
import { requireActiveTeam } from "./team-scope.server";
import { isRestrictedManager, roles, type Staff } from "./domain";

function sessionCookie() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Response("Set SESSION_SECRET to at least 32 random characters.", { status: 503 });
  return createCookie(process.env.NODE_ENV === "production" ? "__Host-pc_staff" : "pc_staff", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", secrets: [secret] });
}
export function dashboardRequest(request: Request) {
  const expected = process.env.DASHBOARD_URL;
  const url = new URL(request.url);
  if (expected && url.origin !== new URL(expected).origin) {
    if (request.method !== "GET" && request.method !== "HEAD") throw new Response("Wrong dashboard origin", { status: 403 });
    throw redirect(new URL(url.pathname + url.search, expected).href);
  }
}
export function sameOrigin(request: Request) {
  const origin = request.headers.get("Origin");
  if (!origin || origin !== new URL(request.url).origin) throw new Response("Request origin rejected", { status: 403 });
}
export async function requireStaff(request: Request, allowTeamManager = false): Promise<Staff> {
  dashboardRequest(request);
  if (configurationIssues().length) throw redirect("/admin/login");
  const session = await sessionCookie().parse(request.headers.get("Cookie"));
  const login = new URL(request.url).pathname === "/admin/staff-app" ? "/admin/login?staffApp=1" : "/admin/login";
  if (typeof session !== "string" || !session) throw redirect(login);
  try {
    const staff = await staffForSession(session);
    if (!allowTeamManager && isRestrictedManager(staff)) {
      throw new Response("Use Leads & enquiries in your team workspace.", { status: 403 });
    }
    return staff;
  } catch (error) {
    if (error instanceof AppwriteError && [401, 404].includes(error.status)) throw redirect(login);
    if (error instanceof Response) throw error;
    throw new Response("The staff service is temporarily unavailable. Please retry.", { status: 503 });
  }
}
export async function staffForSession(session: string): Promise<Staff> {
  const account = await appwrite<{ $id: string }>("/account", { session });
  const staff = await getDocument<Staff>("staff", account.$id);
  if (!staff.active || staff.revocationPending || !roles.includes(staff.role)) throw new Response("Your account does not have active staff access.", { status: 403 });
  if (isRestrictedManager(staff)) await requireActiveTeam(staff);
  return { $id: account.$id, name: staff.name, role: staff.role, active: staff.active, teamId: staff.teamId, managerScope: staff.managerScope, ...(process.env.CRM_STAFF_TIMEZONE_ENABLED === "true" ? {displayTimezone: canonicalStaffTimezone(staff.displayTimezone) || defaultStaffTimezone} : {}) };
}

export async function openStaffSession(email: string, password: string, allowTeamManager = true) {
  const session = await appwrite<{ secret: string; expire: string }>("/account/sessions/email", { method: "POST", body: { email: loginIdentity(email, process.env.CRM_USERNAME_LOGIN_ENABLED === "true"), password } });
  if (!session.secret) throw new Error("Appwrite did not return an SSR session secret");
  try {
    const staff = await staffForSession(session.secret);
    if (!allowTeamManager && isRestrictedManager(staff)) throw new Response("Use the web lead workspace for team access.", { status: 403 });
    return { ...session, staff };
  } catch (error) {
    await appwrite("/account/sessions/current", { method: "DELETE", session: session.secret }).catch(() => undefined);
    throw error;
  }
}

export async function signIn(request: Request, email: string, password: string, staffApp = false) {
  dashboardRequest(request); sameOrigin(request);
  const session = await openStaffSession(email, password);
  return redirect(staffApp ? "/admin/staff-app" : isRestrictedManager(session.staff) ? "/admin/leads" : "/admin", { headers: { "Set-Cookie": await sessionCookie().serialize(session.secret, { expires: new Date(session.expire) }) } });
}
export async function signOut(request: Request) {
  dashboardRequest(request); sameOrigin(request);
  const cookie = sessionCookie();
  const session = await cookie.parse(request.headers.get("Cookie"));
  let revocationUnconfirmed = false;
  if (session) {
    try { await appwrite("/account/sessions/current", { method: "DELETE", session }); }
    catch { revocationUnconfirmed = true; }
  }
  return redirect(revocationUnconfirmed ? "/admin/login?signout=unconfirmed" : "/admin/login", { headers: { "Set-Cookie": await cookie.serialize("", { maxAge: 0 }), "Cache-Control": "no-store" } });
}
