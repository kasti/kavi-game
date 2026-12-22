#!/usr/bin/env bash
# Mac: bash deploy/update.sh user@host [proxy-network proxy-container proxy-caddyfile]
set -euo pipefail
cd "$(dirname "$0")/.."
server="${1:?SSH-Ziel angeben, z. B. user@server}"
# Proxy identifiers are optional on updates; the first install requires all three.
if [[ $# == 4 ]]; then
  network="$2"; proxy="$3"; caddyfile="$4"
  [[ "$network" =~ ^[a-zA-Z0-9_.-]+$ && "$proxy" =~ ^[a-zA-Z0-9_.-]+$ && "$caddyfile" =~ ^/[a-zA-Z0-9_./-]+$ ]] || { echo "Ungültige Proxy-Konfiguration." >&2; exit 1; }
  printf 'KAVI_PROXY_NETWORK=%s\nKAVI_PROXY_CONTAINER=%s\nKAVI_PROXY_CADDYFILE=%s\n' "$network" "$proxy" "$caddyfile" |
    ssh "$server" 'umask 077; mkdir -p /opt/kavi; if [ -e /opt/kavi/deploy.env ]; then cmp -s - /opt/kavi/deploy.env || { echo "Vorhandene Proxy-Konfiguration weicht ab; kein Überschreiben." >&2; exit 1; }; else cat > /opt/kavi/deploy.env; fi'
elif [[ $# != 1 ]]; then
  echo "Aufruf: $0 user@host [netz container /pfad/Caddyfile]"; exit 1
fi
ssh "$server" 'test -f /opt/kavi/deploy.env' || { echo "Proxy-Konfiguration fehlt. Bitte beim Erststart angeben." >&2; exit 1; }
release="$(date -u +%Y%m%dT%H%M%SZ)-$$"
node --check dist/game.js
node --check dist/intro.js
node --check dist/music.js
node tests/game.test.cjs
echo "Release nach $server:/opt/kavi/releases/$release übertragen …"
ssh "$server" "umask 022; mkdir -p /opt/kavi/releases/$release"
COPYFILE_DISABLE=1 tar -czf - dist Dockerfile compose.yml deploy .dockerignore |
  ssh "$server" "tar -xzf - -C /opt/kavi/releases/$release"
ssh "$server" "bash /opt/kavi/releases/$release/deploy/install-release.sh /opt/kavi/releases/$release"
echo "Interne Bereitstellung abgeschlossen. Prüfe https://kavi.kaai.at nach DNS-Einrichtung."
