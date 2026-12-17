// Use an immutable, versioned release directory outside the application.
// No network, shell commands, environment file loading or package signing.
import { createHash, randomBytes } from "node:crypto";
import { constants, createReadStream } from "node:fs";
import { link, lstat, mkdir, open, readFile, realpath, unlink } from "node:fs/promises";
import { isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const approvalFile = new URL("../app/admin/staff-android-approved.json", import.meta.url);
const noLinks = constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK;
function need(ok, message) {
  if (!ok) throw new Error(message);
}
async function hashFile(path, expected) {
  const file = await open(path, noLinks);
  try {
    const before = await file.stat();
    need(
      before.isFile() && before.size === expected.bytes && !(before.mode & 0o022),
      "Unexpected file size, type or permissions.",
    );
    const digest = createHash("sha256");
    for await (const chunk of file.createReadStream({ autoClose: false })) digest.update(chunk);
    const after = await file.stat();
    need(
      digest.digest("hex") === expected.sha256 && before.ctimeMs === after.ctimeMs,
      "APK checksum does not match the approved build.",
    );
  } finally {
    await file.close();
  }
}
async function exists(path) {
  try {
    await lstat(path);
    return true;
  } catch (e) {
    if (e.code === "ENOENT") return false;
    throw e;
  }
}
// A successful hard link makes each file visible in one step without replacing
// a previous release. A retry after interruption can finish a partial stage.
async function addFile(path, prepare) {
  const tmp = path + "." + randomBytes(12).toString("hex") + ".tmp";
  const f = await open(tmp, "wx", 0o640);
  try {
    try {
      await prepare(f, tmp);
      await f.sync();
    } finally {
      await f.close();
    }
    await link(tmp, path);
  } finally {
    await unlink(tmp).catch(() => {});
  }
}
export async function stage({ apk, dir, approved, checkOnly = false }) {
  need(
    approved.schema === 1 &&
      /^[\da-f]{64}$/.test(approved.sha256) &&
      Number.isSafeInteger(approved.bytes) &&
      approved.bytes > 0 &&
      approved.bytes <= 300 * 1024 * 1024 &&
      approved.packageName === "uk.proconsulting.staff" &&
      approved.platform === "android" &&
      approved.channel === "preview" &&
      approved.runtime === approved.version &&
      Number.isSafeInteger(approved.code) &&
      approved.code > 5,
    "Invalid release approval.",
  );
  need(dir && isAbsolute(dir) && resolve(dir) !== sep, "Use an absolute external release directory.");
  const target = resolve(dir);
  const actual = join(await realpath(resolve(target, "..")), target.split(sep).at(-1));
  need(
    relative(await realpath(root), actual).startsWith(".." + sep) &&
      relative(await realpath("."), actual).startsWith(".." + sep),
    "Keep the release outside the checkout and the working directory.",
  );
  if (!checkOnly) {
    need(apk && isAbsolute(apk), "Provide an absolute APK path.");
    await hashFile(apk, approved);
    if (!(await exists(target))) await mkdir(target, { mode: 0o750 });
  }
  const folder = await lstat(target);
  need(
    folder.isDirectory() && !(folder.mode & 0o022) && (await realpath(target)) === actual,
    "Use a private directory without symlinks or group/world write access.",
  );
  const dest = join(target, approved.sha256 + ".apk"),
    manifest = join(target, "current.json");
  const expected = JSON.stringify(approved, null, 2) + "\n";
  const prior = await exists(manifest);
  if (prior) {
    const attr = await lstat(manifest);
    need(
      attr.isFile() &&
        attr.size === Buffer.byteLength(expected) &&
        !(attr.mode & 0o022) &&
        (await readFile(manifest, "utf8")) === expected,
      "Conflicting manifest. Use a new private directory.",
    );
  }
  if (!checkOnly && !(await exists(dest))) {
    await addFile(dest, async (file, tmp) => {
      const reader = createReadStream(apk, { flags: noLinks, start: 0, end: approved.bytes - 1 });
      await file.writeFile(reader);
      await hashFile(tmp, approved);
    });
  }
  await hashFile(dest, approved);
  if (!prior) {
    need(!checkOnly, "Missing release manifest.");
    await addFile(manifest, (file) => file.writeFile(expected));
  }
}
async function main() {
  const [arg, dir] = process.argv.slice(2);
  need(
    process.argv.length === 4,
    "Use node scripts/stage-staff-installer.mjs /absolute/input.apk /absolute/private-version-dir or replace the input with --check.",
  );
  const approved = JSON.parse(await readFile(approvalFile, "utf8"));
  await stage({ apk: arg, dir, approved, checkOnly: arg === "--check" });
  console.log(
    "Verified ProConsulting Staff " +
      approved.version +
      " (" +
      approved.code +
      "), " +
      approved.bytes +
      " bytes. No service settings changed.",
  );
}
if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1]))
  main().catch((e) => {
    console.error(
      "Installer staging stopped.",
      e.code ? "Check file access, paths and free space." : e.message,
    );
    process.exitCode = 1;
  });
