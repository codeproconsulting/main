#!/bin/bash
# Root operator CLI. Writes only service-owned state via the deployment account.
set -euo pipefail
# Match pc-delivery@.service even when the operator's private shell uses 077.
# Other identities need read/traverse access to immutable release files. The
# controller sets 0600 on its journal and the enable flag explicitly.
umask 022
export PATH=/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
[[ $EUID == 0 && $# == 2 ]] || exit 64
service=$1
operation=$2
case "$service" in website|crm) ;; *) exit 64 ;; esac
unit="pc-delivery@$service.service"
state="/srv/proconsulting-delivery/$service/state"
controller=/opt/pc-delivery/controller.mjs
account=pc-ship-$service
run() {
  runuser -u "$account" -- env -i "HOME=/var/lib/$account" PATH=/usr/local/bin:/usr/bin:/bin "$@"
}
case "$operation" in
  status|pause)
    run node "$controller" "$service" "$operation"
    ;;
  check)
    # Read-only checks, apart from the local runtime-check unit and Git handshake.
    run node "$controller" "$service" check
    ;;
  initialize|prepare|enable|rollback)
    if [[ $operation == rollback ]]; then
      run node "$controller" "$service" pause
    fi
    if [[ $operation != initialize ]]; then
      # Do not interrupt an in-flight release. SIGTERM drains any accepted run.
      systemctl stop "$unit"
      trap 'systemctl start "$unit"' EXIT
    fi
    run flock -n -F "$state/controller.lock" node "$controller" "$service" "$operation"
    ;;
  *) echo 'Usage: pc-delivery website|crm status|check|prepare|pause|enable|rollback|initialize' >&2; exit 64 ;;
esac
