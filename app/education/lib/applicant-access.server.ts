import { randomBytes, timingSafeEqual } from "node:crypto";
import { createCookie } from "react-router";

// Isolated owner access to historical local enquiries. CRM sessions never cross hosts.
const ttl = 30 * 60;
const sessions = new Map<string, number>();
const attempts = new Map<string, number[]>();
const cookie = createCookie("__Host-pc_applicant", {
  path: "/", httpOnly: true, sameSite: "strict", secure: true, maxAge: ttl,
});

export const privateHeaders = {
  "Cache-Control": "private, no-store",
  "Referrer-Policy": "no-referrer",
  "X-Robots-Tag": "noindex, nofollow",
  "X-Frame-Options": "DENY",
};

export function ownerAccessEnabled() {
  return /^[A-Za-z0-9_-]{43}$/.test(process.env.APPLICANT_ADMIN_TOKEN || "");
}

async function identify(request: Request) {
  const id = await cookie.parse(request.headers.get("Cookie")).catch(() => null);
  return typeof id === "string" && /^[a-f0-9]{64}$/.test(id) ? id : "";
}

export async function mayReadApplicants(request: Request) {
  if (!ownerAccessEnabled()) return false;
  const id = await identify(request);
  const expiry = sessions.get(id);
  if (expiry && expiry > Date.now()) return true;
  sessions.delete(id);
  return false;
}

export function requireOwnerOrigin(request: Request) {
  const url = new URL(request.url);
  if (request.method !== "POST" || url.protocol !== "https:" ||
    !["proconsulting.uk", "www.proconsulting.uk"].includes(url.host) ||
    request.headers.get("Origin") !== url.origin) {
    throw new Response("Origin refused", {status:403,headers:privateHeaders});
  }
}

export async function ownerAccess(request: Request, intent: "login" | "logout", input: FormDataEntryValue | null) {
  const previous = await identify(request);
  const path = new URL(request.url).pathname;
  if (intent === "logout") {
    sessions.delete(previous);
    return new Response(null, {status:303,headers:{...privateHeaders,Location:path,
      "Set-Cookie":await cookie.serialize("", {maxAge:0})}});
  }
  if (!ownerAccessEnabled()) return new Response("Unavailable", {status:503,headers:privateHeaders});
  const now = Date.now();
  for (const [key, times] of attempts) if (times.at(-1)! <= now - 60000) attempts.delete(key);
  // The local proxy overwrites this header. Fall back to one bucket when it is absent.
  const ip = request.headers.get("X-Real-IP") || "unavailable";
  const recent = (attempts.get(ip) || []).filter(time => time > now - 60000);
  if (recent.length >= 5 || (!recent.length && attempts.size >= 5000)) {
    return Response.json({error:"Please retry in one minute."}, {status:429,headers:privateHeaders});
  }
  attempts.set(ip,[...recent,now]);
  if (typeof input !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(input) ||
      !timingSafeEqual(Buffer.from(input),Buffer.from(process.env.APPLICANT_ADMIN_TOKEN!))) {
    return Response.json({error:"Sign-in failed."}, {status:401,headers:privateHeaders});
  }
  attempts.delete(ip);
  for (const [key, expiry] of sessions) if (expiry <= now) sessions.delete(key);
  sessions.delete(previous);
  if (sessions.size >= 100) return new Response("Unavailable",{status:503,headers:privateHeaders});
  const id = randomBytes(32).toString("hex");
  sessions.set(id,now+ttl*1000);
  return new Response(null, {status:303, headers:{...privateHeaders,Location:path,"Set-Cookie":await cookie.serialize(id)}});
}
