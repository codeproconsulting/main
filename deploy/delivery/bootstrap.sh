#!/bin/bash
# Run from a reviewed, root-owned archive, outside both live checkouts.
set -euo pipefail
umask 022
export PATH=/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
fail() { printf '%s\n' "$1" >&2; exit 1; }
[[ $EUID == 0 && $# == 1 && $1 == install ]] || fail 'Usage: sudo bash deploy/delivery/bootstrap.sh install'
cd "$(dirname "$0")"
cd -P .
[[ $(stat -c %u ../..) == 0 && ! -L ../../.github && ! -L ../../.github/workflows ]] || fail 'Use a root-owned release archive.'
[[ -d /run/systemd/system && -d /etc/nginx/conf.d && -d /etc/sudoers.d ]] || fail 'Require systemd, Debian-style host Nginx and sudo.'
for cmd in nginx systemctl node npm pm2-runtime git runuser visudo sudo ss flock install sha256sum useradd getent curl ssh; do
  command -v "$cmd" >/dev/null || fail "Missing $cmd"
done
[[ -x /usr/bin/flock && -x /usr/bin/env && -x /usr/sbin/nginx ]] || fail 'Verify distribution binary paths.'
node -e "if(process.versions.node.split('.')[0] !== '24')process.exit(1)" || fail 'Install system-wide Node 24.'
[[ -f ../../.github/workflows/delivery.yml && -z $(find . ../../.github/workflows -xdev \( -type l -o ! -user root -o -perm /022 \) -print -quit) ]] || fail 'Use the root-owned archive without symlinks, dependencies or writable inputs.'
[[ ! -e node_modules ]] || fail 'Use a clean archive.'
systemctl is-active --quiet nginx
nginx -t -q
visudo -cf /etc/sudoers >/dev/null
exec 9>/run/pc-delivery-install.lock
flock -n 9 || fail 'Another installer is running.'
prefix=/opt/pc-delivery
base=/srv/proconsulting-delivery
install -d -m 0755 /etc/pc-delivery /etc/nginx/snippets /usr/local/sbin
if [[ ! -e "$base" ]]; then install -d -m 0711 "$base"; fi
[[ ! -L $base && -d $base && $(stat -c %u "$base") == 0 ]] || fail 'Invalid service root.'
tmp=$(mktemp -d /var/tmp/pc-bootstrap.XXXXXXXX)
trap 'rm -rf -- "$tmp"' EXIT
# Idempotent resume only. A workflow or controller change needs separate review.
install_once() {
  local src=$1 dest=$2 mode=$3
  if [[ -e $dest || -L $dest ]]; then
    if [[ ! -f $dest || -L $dest || $(stat -c %u "$dest") != 0 ]] || ! cmp -s "$src" "$dest"; then
      fail "Review existing $dest before changing controller files."
    fi
  else
    install -o root -g root -m "$mode" "$src" "$dest"
  fi
}
account() {
  local name=$1 home=/var/lib/$1
  if ! getent passwd "$name" >/dev/null; then
    [[ ! -e $home && ! -L $home ]] || fail 'Account home in use.'
    useradd --system --user-group --no-create-home --home-dir "$home" --shell /usr/sbin/nologin "$name"
  fi
  [[ $(getent passwd "$name" | cut -d: -f6-7) == "$home:/usr/sbin/nologin" && $(id -gn "$name") == "$name" && $(id -Gn "$name") == "$name" ]] || fail 'Existing user is not an isolated service account.'
  [[ ! -L $home ]] || fail 'Account home cannot be a symbolic link.'
  install -d -o "$name" -g "$name" -m 0700 "$home"
}
files=(boundary.mjs build.mjs controller.mjs engine.mjs health.mjs host.mjs http.mjs identity.mjs runtime.mjs worker.mjs trigger.mjs ecosystem.config.cjs package.json package-lock.json)
for f in "${files[@]}" ../../.github/workflows/delivery.yml; do
  [[ -f $f && ! -L $f ]] || fail 'Incomplete delivery archive.'
done
if [[ ! -e $prefix && ! -L $prefix ]]; then
  account pc-deps
  chmod 0711 "$tmp"
  install -d -o pc-deps -g pc-deps -m 0700 "$tmp/deps"
  install -m 0644 package.json package-lock.json "$tmp/deps/"
  runuser -u pc-deps -- env -i HOME=/var/lib/pc-deps PATH=/usr/local/bin:/usr/bin:/bin \
    npm ci --prefix "$tmp/deps" --ignore-scripts --no-audit --no-fund --loglevel=error
  mod="$tmp/deps/node_modules/jose"
  [[ -f "$mod/package.json" && -z $(find "$mod" ! -type f ! -type d -print -quit) ]] || fail 'Invalid controller dependency.'
  stage=$(mktemp -d /opt/.pc-stage.XXXXXXXX)
  install -d -m 0755 "$stage/node_modules"
  cp -R -- "$mod" "$stage/node_modules/"
  chown -R root:root "$stage"
  chmod -R u=rwX,go=rX "$stage"
  install -m 0644 "${files[@]}" ../../.github/workflows/delivery.yml "$stage/"
  mv -T -- "$stage" "$prefix"
fi
[[ ! -L $prefix && -d $prefix && -z $(find "$prefix" -xdev \( -type l -o ! -user root -o -perm /022 \) -print -quit) ]] || fail 'Unsafe controller directory.'
for f in "${files[@]}" ../../.github/workflows/delivery.yml; do
  cmp -s "$f" "$prefix/$(basename "$f")" || fail 'Unexpected installed controller revision. Review the change out of band.'
done
install_once operator.sh /usr/local/sbin/pc-delivery 0755
install_once switch.sh /usr/local/sbin/pc-delivery-switch 0755
install_once legacy-website.conf /etc/pc-delivery/legacy-website.conf 0644
install_once adopt-website.sh /usr/local/sbin/pc-adopt-website 0750
for unit in pc-delivery@ pc-runtime-check@ pc-build@ pc-build-check@; do
  install_once "$unit.service" "/etc/systemd/system/$unit.service" 0644
done
: > "$tmp/limits"
: > "$tmp/sudoers"
for service in website crm; do
  case "$service" in
    website) port=3000; control=3190; blue=3110; green=3111 ;;
    crm)     port=3001; control=3191; blue=3120; green=3121 ;;
  esac
  ship=pc-ship-$service
  app=pc-app-$service
  builder=pc-build-$service
  for name in "$ship" "$app" "$builder"; do account "$name"; done
  root=$base/$service
  if [[ ! -e "$root/state/state.json" ]]; then
    for number in "$control" "$blue" "$green"; do
      [[ -z $(ss -H -lt "sport = :$number") ]] || fail "Port $number is already in use."
    done
  fi
  for dir in "$root" "$root/shared" "$root/state" "$root/releases" "$root/work" "$root/scratch" "$root/source.git" "$root/shared/data"; do
    [[ ! -L "$dir" ]] || fail 'Unexpected link in service layout.'
  done
  install -d -m 0711 "$root" "$root/shared"
  install -d -o "$ship" -g "$ship" -m 0711 "$root/state" "$root/releases"
  install -d -o "$ship" -g "$builder" -m 2750 "$root/work"
  install -d -o "$builder" -g "$ship" -m 0750 "$root/scratch"
  install -d -o "$ship" -g "$ship" -m 0700 "$root/source.git"
  if [[ $service == website ]]; then install -d -o "$app" -g "$app" -m 0700 "$root/shared/data"; fi
  for kind in runtime build; do
    owner=$app
    if [[ $kind == build ]]; then owner=$builder; fi
    dest=$root/shared/$kind.env
    if [[ ! -e $dest && ! -L $dest ]]; then install -m 0600 -o "$owner" -g "$owner" /dev/null "$dest"; fi
    [[ -f $dest && ! -L $dest && $(stat -c %U:%a "$dest") == "$owner:600" ]] || fail 'Check private configuration ownership.'
  done
  mirror=(runuser -u "$ship" -- env -i HOME="/var/lib/$ship" PATH=/usr/bin:/bin git --git-dir="$root/source.git")
  if [[ ! -f "$root/source.git/HEAD" ]]; then
    "${mirror[@]}" init -q --bare
    "${mirror[@]}" remote add origin git@github.com:codeproconsulting/main.git
  fi
  [[ $("${mirror[@]}" remote get-url origin) == git@github.com:codeproconsulting/main.git ]] || fail 'Unexpected delivery mirror.'
  for action in check check-build build 'start blue' 'stop blue' 'start green' 'stop green' 'route original' 'route blue' 'route green'; do
    printf '%s ALL=(root) NOPASSWD: /usr/local/sbin/pc-delivery-switch %s %s\n' "$ship" "$service" "$action" >> "$tmp/sudoers"
  done
  for color in blue green; do
    sed "s/@SERVICE@/$service/g;s/@SLOT@/$color/g" slot.service > "$tmp/slot"
    install_once "$tmp/slot" "/etc/systemd/system/pc-$service-$color.service" 0644
  done
  # Nginx expands this variable when it receives a request.
  # shellcheck disable=SC2016
  printf 'limit_req_zone $binary_remote_addr zone=pc_ship_%s:1m rate=2r/s;\n' "$service" >> "$tmp/limits"
  sed "s/@SERVICE@/$service/g;s/@PORT@/$control/g" receiver.conf > "$tmp/receiver"
  install_once "$tmp/receiver" "/etc/nginx/snippets/pc-$service-receiver.conf" 0644
  target=/etc/nginx/snippets/pc-$service-target.conf
  if [[ ! -e "$target" && ! -L "$target" ]]; then
    if [[ $service == website ]]; then
      install_once legacy-website.conf "$target" 0644
    else
      printf 'proxy_pass http://127.0.0.1:%s;\n' "$port" > "$tmp/original"
      install_once "$tmp/original" "$target" 0644
    fi
  fi
done
visudo -cf "$tmp/sudoers" >/dev/null
install_once "$tmp/sudoers" /etc/sudoers.d/pc-delivery 0440
visudo -cf /etc/sudoers >/dev/null
install_once "$tmp/limits" /etc/nginx/conf.d/pc-delivery-zones.conf 0644
nginx -t -q
systemctl daemon-reload
for service in website crm; do
  if [[ ! -e "$base/$service/state/state.json" ]]; then /usr/local/sbin/pc-delivery "$service" initialize; fi
  systemctl enable --now "pc-delivery@$service.service"
  /usr/local/sbin/pc-delivery "$service" status
done
printf '%s\n' 'Controllers installed. Configure SSH, storage, runtime and Nginx before explicitly enabling delivery.'
