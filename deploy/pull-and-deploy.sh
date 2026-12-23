#!/bin/bash
# Kept so an old cron or operator command fails safely before touching live files.
set -euo pipefail
cat >&2 <<'INFO'
In-place pulls are retired. They can remove live applicant storage.
Use deploy/HERMES-CICD.md for first setup. After activation, push a verified
production branch or rerun its delivery workflow. Inspect the host using
sudo pc-delivery website status
sudo pc-delivery crm status
INFO
exit 64
