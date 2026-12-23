#!/bin/bash
# Rehearse on a disposable GitHub-hosted runner only. This is never a VPS command.
set -euo pipefail
[[ $EUID != 0 && ${GITHUB_ACTIONS:-} == true && ${PC_REHEARSAL_PLATFORM:-} == github-hosted &&
   ${RUNNER_OS:-} == Linux && ! -e /srv/proconsulting-delivery && ! -e /opt/pc-delivery &&
   ! -e /etc/pc-delivery && ! -e /usr/local/sbin/pc-delivery && -d /run/systemd/system ]] || exit 64
service=$1
case "$service" in
  website) front=3910; blue=3110; control=3190; branch=main; domain=proconsulting.uk ;;
  crm) front=3911; blue=3120; control=3191; branch=crm-production; domain=crm.proconsulting.uk ;;
  *) exit 64 ;;
esac
# Do not give the installation or the controller any GitHub credentials.
echo 'Preparing a disposable Ubuntu host'
sudo apt-get -q update > /dev/null
sudo env DEBIAN_FRONTEND=noninteractive apt-get install -y -qq nginx shellcheck >/dev/null
shellcheck -S warning deploy/delivery/*.sh deploy/delivery/test/*.sh
sudo systemctl start nginx
# setup-node lives outside systemd's PATH on a hosted runner.
for tool in node npm; do
  binary=$(command -v "$tool")
  if [[ "$binary" != "/usr/local/bin/$tool" ]]; then sudo ln -sfn "$binary" "/usr/local/bin/$tool"; fi
done
npm install --ignore-scripts --no-audit --no-fund --prefix "$RUNNER_TEMP/pc-tools" pm2@6.0.14 >/dev/null
sudo cp -R "$RUNNER_TEMP/pc-tools" /opt/pc-tools
sudo ln -sfn /opt/pc-tools/node_modules/pm2/bin/pm2-runtime /usr/local/bin/pm2-runtime
archive=$(sudo mktemp -d /var/tmp/pc-reviewed.XXXXXXXX)
git archive HEAD .github/workflows/delivery.yml deploy/delivery | sudo tar -xf - --no-same-owner -C "$archive"
sudo chmod -R go-w "$archive"
sudo env -i PATH=/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin /bin/bash "$archive/deploy/delivery/bootstrap.sh" install
echo 'Testing a no-op second installation'
sudo env -i PATH=/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin /bin/bash "$archive/deploy/delivery/bootstrap.sh" install
root=/srv/proconsulting-delivery/$service
ship=pc-ship-$service
app=pc-app-$service
builder=pc-build-$service
other=website
if [[ $service == website ]]; then other=crm; fi
as_user() {
  local who=$1
  shift
  sudo runuser -u "$who" -- env -i HOME="/var/lib/$who" PATH=/usr/local/bin:/usr/bin:/bin "$@"
}
switch() { as_user "$ship" sudo -n /usr/local/sbin/pc-delivery-switch "$service" "$@"; }
deny() { if "$@" >/dev/null 2>&1; then echo 'Isolation check failed' >&2; exit 1; fi; }
deny as_user "$ship" test -r "$root/shared/runtime.env"
deny as_user "$app" test -r "$root/source.git/config"
deny as_user "$builder" test -r "$root/shared/runtime.env"
deny as_user "$builder" test -w "$root/releases"
deny as_user "$ship" sudo -n /usr/local/sbin/pc-delivery-switch "$other" check-build
deny as_user "$builder" sudo -n /usr/local/sbin/pc-delivery-switch "$service" check-build
deny as_user "$ship" sudo -n /usr/local/sbin/pc-delivery-switch "$service" route green extra

# Build from an isolated local branch. Do not connect to production, GitHub
# deploy credentials, or application services during the rehearsal.
echo 'Testing build preparation from a local branch'
source_tree=/var/lib/$ship/ci-source
as_user "$ship" git init -q --initial-branch="$branch" "$source_tree"
git archive HEAD app public scripts package.json package-lock.json tsconfig.json vite.config.ts .github/workflows/delivery.yml deploy/delivery/trigger.mjs |
  as_user "$ship" tar -xf - --no-same-owner -C "$source_tree"
as_user "$ship" git -C "$source_tree" add .
as_user "$ship" git -C "$source_tree" -c user.name=Test -c user.email=ci@example.invalid commit -qm 'Synthetic verification'
as_user "$ship" git --git-dir="$root/source.git" remote set-url origin "$source_tree"
sha=$(as_user "$ship" git -C "$source_tree" rev-parse HEAD)
export PC_SMOKE_SERVICE="$service"
node deploy/delivery/test/ubuntu.mjs settings | as_user "$builder" tee "$root/shared/build.env" >/dev/null
# A restrictive operator umask must never leave a prepared release unreadable.
sudo /bin/bash -c 'umask 077; exec /usr/local/sbin/pc-delivery "$1" prepare' bash "$service"
as_user "$app" test -r "$root/releases/$sha/build/server/index.js"
as_user "$app" test -r "$root/releases/$sha/.proconsulting-release"
sudo test ! -e "$root/state/enabled"
deny as_user "$app" test -w "$root/releases/$sha"
deny as_user "$builder" test -r "$root/state/state.json"
echo 'Testing isolated PM2 services and Nginx reload'
node deploy/delivery/test/ubuntu.mjs runtime | as_user "$app" tee "$root/shared/runtime.env" >/dev/null
if [[ $service == website ]]; then
  sudo install -d -m 0700 "$archive/data"
  printf '[]\n' | sudo tee "$archive/data/applicants.json" >/dev/null
  sudo /usr/local/sbin/pc-adopt-website "$archive/data/applicants.json" --writers-drained --restore-tested
  deny sudo /usr/local/sbin/pc-adopt-website "$archive/data/applicants.json" --writers-drained --restore-tested
  deny as_user "$ship" test -r "$root/shared/data/applicants.json"
  deny as_user "$builder" test -r "$root/shared/data/applicants.json"
fi
switch check
sudo tee /etc/nginx/conf.d/pc-rehearsal.conf >/dev/null <<CONF
server {
    listen 127.0.0.1:$front;
    server_name $domain;
    include /etc/nginx/snippets/pc-$service-receiver.conf;
    location / {
        include /etc/nginx/snippets/pc-$service-target.conf;
        proxy_set_header Host \$host;
        proxy_set_header X-Forwarded-Host \$host;
        proxy_set_header X-Forwarded-Proto https;
        proxy_set_header X-Real-IP \$remote_addr;
    }
}
CONF
sudo nginx -t -q
sudo systemctl reload nginx
status() {
  curl -sS --max-time 4 -H "Host: $domain" -o /dev/null -w '%{http_code}' "http://127.0.0.1:$1$2" || true
}
for _ in {1..20}; do
  if [[ $(status "$front" /_pc/delivery/v1) == 403 ]]; then break; fi
  sleep 1
done
[[ $(status "$control" /_pc/delivery/v1) == 403 ]]
[[ $(status "$front" /_pc/delivery/v1) == 403 ]]
[[ $(curl -sS -X POST --max-time 4 -H "Host: $domain" -o /dev/null -w '%{http_code}' "http://127.0.0.1:$front/_pc/delivery/v1") == 403 ]]
deny as_user "$app" test -r "$root/state/state.json"
deny as_user "$builder" test -r "$root/source.git/config"
for slot in blue green; do
  printf '{"sha":"%s","assets":null}\n' "$sha" | as_user "$ship" tee "$root/state/$slot.json" >/dev/null
  switch start "$slot"
  if [[ $slot == blue ]]; then port=$blue; else port=$((blue + 1)); fi
  node deploy/delivery/test/ubuntu.mjs probe "$port" "$sha"
  switch route "$slot"
  node deploy/delivery/test/ubuntu.mjs probe "$front" "$sha"
done
switch route blue
node deploy/delivery/test/ubuntu.mjs probe "$front" "$sha"
switch stop green
switch route original
switch stop blue
if [[ $service == website ]]; then
  for _ in {1..10}; do
    if [[ $(status "$front" /admin.data) == 404 ]]; then break; fi
    sleep 1
  done
  [[ $(status "$front" /education/admin) == 404 && $(status "$front" /admin.data) == 404 ]]
  [[ $(curl -sS -X POST --max-time 4 -H "Host: $domain" -o /dev/null -w '%{http_code}' "http://127.0.0.1:$front/apply") == 503 ]]
fi
sudo /usr/local/sbin/pc-delivery "$service" status
echo 'Ubuntu installer, isolation, PM2 and Nginx checks passed'
