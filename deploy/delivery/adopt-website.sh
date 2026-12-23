#!/bin/bash
# One-time copy from the real, fully drained website. Never modify its original.
set -euo pipefail
umask 077
export PATH=/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
fail() { printf '%s\n' "$1" >&2; exit 1; }
[[ $EUID == 0 && $# == 3 && $1 == /* && $2 == --writers-drained && $3 == --restore-tested ]] ||
  fail 'Usage: sudo pc-adopt-website /absolute/live/data/applicants.json --writers-drained --restore-tested'
source_file=$1
[[ $source_file == */data/applicants.json && -f $source_file && ! -L $source_file && ! -e $source_file.lock ]] ||
  fail 'Check the canonical active file and writer lock.'
[[ $(realpath "$source_file") == "$source_file" ]] || fail 'Use a real path without links.'
root=/srv/proconsulting-delivery/website
dst=$root/shared/data/applicants.json
[[ ! -e $root/state/enabled && ! -e $dst && ! -L $dst && ! -e $dst.lock ]] ||
  fail 'Existing delivery state or storage requires operator reconciliation.'
grep -q 'pc-legacy-read-only' /etc/nginx/snippets/pc-website-target.conf ||
  fail 'Install and verify the legacy read-only guard before copying.'
exec 9>/run/pc-adopt-website.lock
flock -n 9 || fail 'Another adoption is active.'
# Make a non-overwriting, mode-0600 copy on the same filesystem as the destination.
# Inspect data using the application account without printing rows or error bodies.
stage=$(mktemp "$root/shared/.adopt.XXXXXXXX")
trap 'rm -f -- "$stage"' EXIT
cp -- "$source_file" "$stage"
chown pc-app-website:pc-app-website "$stage"
chmod 0600 "$stage"
runuser -u pc-app-website -- env -i PATH=/usr/local/bin:/usr/bin:/bin node - "$stage" <<'NODE'
const fs=require('node:fs');
try {
  const rows=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
  if(!Array.isArray(rows)||rows.some(r=>!r||typeof r.id!=='string'||!r.id))throw Error();
} catch {console.error('Invalid applicant storage. Nothing was adopted.');process.exitCode=1;}
NODE
cmp -s -- "$source_file" "$stage" || fail 'The live content changed. Recheck the drain.'
[[ ! -e "$source_file.lock" && ! -e "$dst.lock" ]] || fail 'Writer lock found.'
sync -f "$stage"
ln -T -- "$stage" "$dst"
sync -f "$dst"
cmp -s -- "$source_file" "$dst" || fail 'Keep the site read-only and reconcile changed data.'
printf '%s\n' 'Private file validated and copied. Keep legacy writes blocked, including on rollback.'
