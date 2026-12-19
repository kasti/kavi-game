#!/usr/bin/env bash
# Run on Hetzner once after the first deployment. No credentials copied from other apps.
set -euo pipefail
[[ "$(id -u)" == 0 ]] || { echo "Bitte als Administrator auf dem Marketing-Server ausführen." >&2; exit 1; }
base=/opt/kavi
current="$(readlink -f "$base/current")"
[[ "$current" == "$base"/releases/* && -f "$current/deploy/autoupdate.sh" ]] || { echo "Kavi muss zuerst installiert sein."; exit 1; }
remote="${1:-https://github.com/kasti/kavi-game.git}"
case "$remote" in
  https://github.com/kasti/kavi-game.git|git@github-kavi:kasti/kavi-game.git) ;;
  *) echo "Unerwartete Repository-Adresse" >&2; exit 1 ;;
esac
mkdir -p "$base/auto/template/deploy"
if [[ ! -d "$base/auto/repo/.git" ]]; then
  git clone --no-checkout --depth=1 --branch main "$remote" "$base/auto/repo"
fi
[[ "$(git -C "$base/auto/repo" remote get-url origin)" == "$remote" ]] || { echo "Vorhandenes Repository hat andere Herkunft." >&2; exit 1; }
cp "$current/Dockerfile" "$current/compose.yml" "$current/.dockerignore" "$base/auto/template/"
cp "$current/deploy/game.Caddyfile" "$current/deploy/install-release.sh" "$base/auto/template/deploy/"
cp "$current/deploy/autoupdate.sh" "$base/auto/update.sh"
chmod 0750 "$base/auto/update.sh"
cat > /etc/systemd/system/kavi-update.service <<'UNIT'
[Unit]
Description=Kavi: Spielcode aus GitHub aktualisieren
After=docker.service network-online.target
Requires=docker.service
[Service]
Type=oneshot
ExecStart=/bin/bash /opt/kavi/auto/update.sh
UNIT
cat > /etc/systemd/system/kavi-update.timer <<'UNIT'
[Unit]
Description=Kavi: auf neue Spielversionen prüfen
[Timer]
OnBootSec=5min
OnUnitActiveSec=15min
RandomizedDelaySec=1min
Persistent=true
[Install]
WantedBy=timers.target
UNIT
systemctl daemon-reload
systemctl start kavi-update.service
systemctl enable --now kavi-update.timer
systemctl list-timers kavi-update.timer
