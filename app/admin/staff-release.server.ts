import approval from "./staff-android-approved.json";
import { createHash } from "node:crypto";
import { constants, type Stats } from "node:fs";
import { lstat, open, realpath } from "node:fs/promises";
import { isAbsolute, join, relative, resolve } from "node:path";
import { Readable } from "node:stream";

export const staffPackage = "uk.proconsulting.staff";
// SHA-256 of the public signing certificate on the verified Staff 1.0.4 installer.
// Never substitute the separate demonstration app or an Android debug certificate.
const signer = "a4f542d32655d55fb9f73a73fdf8dd877e8cd50e32067ae387607af12c2a6b28";
const sizeLimit = 300 * 1024 * 1024;
const version = /^(?:0|[1-9]\d{0,3})\.(?:0|[1-9]\d{0,3})\.(?:0|[1-9]\d{0,3})$/;

export type StaffRelease = {
  schema: 1;
  platform: "android";
  packageName: typeof staffPackage;
  version: string;
  code: number;
  channel: "preview";
  runtime: string;
  signer: string;
  sha256: string;
  bytes: number;
};

function valid(value: unknown): value is StaffRelease {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const item = value as StaffRelease;
  // The private manifest selects an installer. Only the build verified at
  // release time can be served, even if both staged files are replaced.
  return (
    Object.keys(item).length === Object.keys(approval).length &&
    Object.entries(approval).every(([key, expected]) => item[key as keyof StaffRelease] === expected) &&
    item.schema === 1 &&
    item.platform === "android" &&
    item.packageName === staffPackage &&
    item.channel === "preview" &&
    typeof item.version === "string" &&
    version.test(item.version) &&
    item.runtime === item.version &&
    Number.isSafeInteger(item.code) &&
    item.code > 5 &&
    item.code <= 2_100_000_000 &&
    item.signer === signer &&
    typeof item.sha256 === "string" &&
    /^[a-f0-9]{64}$/.test(item.sha256) &&
    Number.isSafeInteger(item.bytes) &&
    item.bytes > 0 &&
    item.bytes <= sizeLimit
  );
}

function unchanged(before: Stats, after: Stats) {
  return (
    before.size === after.size &&
    before.mtimeMs === after.mtimeMs &&
    before.ctimeMs === after.ctimeMs &&
    before.dev === after.dev &&
    before.ino === after.ino
  );
}

let verified: { file: Stats; sha256: string } | undefined;

async function approvedRoot() {
  const dir = process.env.CRM_STAFF_RELEASE_DIR;
  if (!dir || !isAbsolute(dir)) return;
  const entry = await lstat(resolve(dir));
  if (!entry.isDirectory() || entry.mode & 0o022) return;
  const actual = await realpath(dir);
  const checkout = await realpath(resolve("."));
  // Keep the installer outside the checkout and all public asset folders.
  if (actual === "/" || !relative(checkout, actual).startsWith("../")) return;
  return actual;
}

// The operator stages an immutable file by digest, then atomically replaces
// current.json. A failed promotion cannot redirect a device to a third party.
async function inspectRelease() {
  const dir = await approvedRoot();
  if (!dir) return;
  const manifest = await open(
    join(dir, "current.json"),
    constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK,
  );
  let item: unknown;
  try {
    const stat = await manifest.stat();
    if (!stat.isFile() || stat.size > 2048 || stat.mode & 0o022) return;
    item = JSON.parse(await manifest.readFile("utf8"));
  } finally {
    await manifest.close();
  }
  if (!valid(item)) return;
  const file = await open(
    join(dir, item.sha256 + ".apk"),
    constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK,
  );
  let keep = false;
  try {
    const stat = await file.stat();
    if (!stat.isFile() || stat.size !== item.bytes || stat.mode & 0o022) return;
    if (!verified || !unchanged(verified.file, stat) || verified.sha256 !== item.sha256) {
      const hash = createHash("sha256");
      for await (const part of file.createReadStream({ start: 0, autoClose: false })) hash.update(part);
      if (hash.digest("hex") !== item.sha256 || !unchanged(stat, await file.stat())) return;
      verified = { file: stat, sha256: item.sha256 };
    }
    keep = true;
    return { file, item };
  } finally {
    if (!keep) await file.close();
  }
}

export async function staffRelease() {
  const release = await inspectRelease().catch(() => undefined);
  if (!release) return null;
  await release.file.close();
  const { version, code, runtime, channel, platform, packageName, bytes, sha256 } = release.item;
  return { version, code, runtime, channel, platform, packageName, bytes, sha256 };
}

export async function staffInstaller(expected: string | null) {
  if (!expected || !/^[a-f0-9]{64}$/.test(expected))
    throw new Response("Select a current installer.", { status: 400 });
  const release = await inspectRelease().catch(() => undefined);
  if (!release) throw new Response("No verified Staff installer is available.", { status: 404 });
  const { file, item } = release;
  if (expected !== item.sha256) {
    await file.close();
    throw new Response("The installer changed. Refresh the Staff app page and select the current version.", {
      status: 409,
    });
  }
  return new Response(
    Readable.toWeb(file.createReadStream({ start: 0, end: item.bytes - 1 })) as ReadableStream,
    {
      headers: {
        "Content-Type": "application/vnd.android.package-archive",
        "Content-Disposition": `attachment; filename="ProConsulting-Staff-${item.version}.apk"`,
        "Content-Length": String(item.bytes),
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "X-Robots-Tag": "noindex, nofollow",
        "Referrer-Policy": "no-referrer",
      },
    },
  );
}
