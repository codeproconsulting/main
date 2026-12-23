#!/bin/bash
# The original installer overwrote the default virtual host on an existing VPS.
set -euo pipefail
printf '%s\n' 'Use deploy/HERMES-CICD.md for an existing VPS. No services or configuration were changed.' >&2
exit 64
