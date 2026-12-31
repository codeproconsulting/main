#!/usr/bin/env bash
# One approved, isolated build. No production configuration or service commands.
# Run this verified script with an empty environment except the trusted PATH.
set -euo pipefail
umask 077
step=preflight
trap 'echo "CRM preparation stopped at $step. Preserve the private logs. Do not promote." >&2' ERR
test "$#" -eq 2
test "$(id -u)" != 0
test "$(node -p 'process.versions.node.split(".")[0]')" = 24
active=286c36632482667c9e6022f6adf05ed7d3957288
tools=$(cd "$(dirname "$0")" && pwd -P)
input=$1
work=$2
test "$input" = "$(cd "$input" && pwd -P)"
test "$work" = "$(cd "$work" && pwd -P)"
node -e '
  const fs=require("node:fs"),work=process.argv[1],s=fs.lstatSync(work);
  if(!s.isDirectory()||s.uid!==process.getuid()||(s.mode&0o077)||fs.readdirSync(work).length)process.exit(1)
' "$work"
mkdir "$work/home" "$work/tmp"
export HOME="$work/home" TMPDIR="$work/tmp" LANG=C.UTF-8
candidate="$work/candidate"
helper="$tools/prepare-espo-candidate.mjs"
check="$tools/check-espo-reader.mjs"
step=source
node "$helper" --from-export "$input" "$active" "$candidate" > "$work/source.json"
cd "$candidate"
step=install
npm ci --include=dev --ignore-scripts --no-audit --no-fund > "$work/install.log" 2>&1
step=audit
npm audit --omit=dev --audit-level=high --json > "$work/audit.json" 2> "$work/audit.log"
step=typecheck
npm run typecheck > "$work/typecheck.log" 2>&1
step=tests
npm test > "$work/tests.log" 2>&1
node -e '
  const log = require("node:fs").readFileSync(process.argv[1],"utf8");
  for (const [key,n] of Object.entries({tests:1178,pass:1178,fail:0,skipped:0,cancelled:0,todo:0})) {
    if (!log.split("\n").some(l=>l.trim().endsWith(" "+key+" "+n))) process.exit(1);
  }
' "$work/tests.log"
step=build
npm run build > "$work/build.log" 2>&1
step=fingerprint
node "$helper" --measure-build "$candidate" "$active" > "$work/before.json"
step=compiled-reader
node "$check" "$candidate" > "$work/reader.log" 2>&1
step=recheck
node "$helper" --measure-build "$candidate" "$active" > "$work/verified.json"
cmp -s "$work/before.json" "$work/verified.json"
echo 'Isolated source, audit, typecheck, 1178 tests, build and compiled reader passed. No release or import.'
cat "$work/verified.json"
