#!/bin/bash
# Trusted root-owned helper. Never source or execute files from a checkout.
set -euo pipefail
export PATH=/usr/sbin:/usr/bin:/sbin:/bin
umask 022
[[ $EUID == 0 ]] || exit 77
service=${1:-}
action=${2:-}
slot=${3:-}
case "$service" in
  website) old=3000; blue=3110; green=3111 ;;
  crm)     old=3001; blue=3120; green=3121 ;;
  *) exit 64 ;;
esac
[[ ${SUDO_USER:-} == "pc-ship-$service" || -z ${SUDO_USER:-} ]] || exit 77
target=/etc/nginx/snippets/pc-$service-target.conf
[[ -f "$target" && ! -L "$target" ]] || exit 65
case "$slot" in
  original) port=$old ;;
  blue) port=$blue ;;
  green) port=$green ;;
  '') port= ;;
  *) exit 64 ;;
esac

route() {
  # Use an operator-owned file in a fixed directory. Serialize reloads across hosts.
  exec 9>/run/pc-delivery-nginx.lock
  flock -w 40 9
  if [[ $service == website && $slot == original ]]; then
    cp -- /etc/pc-delivery/legacy-website.conf "$target.next"
  else
    printf 'proxy_pass http://127.0.0.1:%s;\n' "$port" > "$target.next"
  fi
  cp -p -- "$target" "$target.prior"
  mv -f -- "$target.next" "$target"
  if ! nginx -t -q || ! systemctl reload nginx; then
    mv -f -- "$target.prior" "$target"
    nginx -t -q && systemctl reload nginx
    exit 70
  fi
  rm -f -- "$target.prior"
}
case "$action" in
  check|check-build)
    [[ $# == 2 ]] || exit 64
    nginx -t -q
    systemctl is-active --quiet nginx
    if [[ $action == check ]]; then
      systemctl start "pc-runtime-check@$service.service"
    fi
    systemctl start "pc-build-check@$service.service"
    ;;
  build)
    [[ $# == 2 ]] || exit 64
    systemctl start "pc-build@$service.service"
    ;;
  start|stop)
    [[ $# == 3 && ( $slot == blue || $slot == green ) ]] || exit 64
    unit="pc-$service-$slot.service"
    if [[ $action == start ]]; then
      systemctl enable --quiet "$unit"
      systemctl restart "$unit"
    else
      # During recovery a slot can be enabled without having been started.
      systemctl stop "$unit"
      systemctl disable --quiet "$unit"
    fi
    ;;
  route)
    [[ $# == 3 && -n $port ]] || exit 64
    if [[ $slot != original ]]; then
      systemctl is-active --quiet "pc-$service-$slot.service"
    fi
    route
    ;;
  *) exit 64 ;;
esac
