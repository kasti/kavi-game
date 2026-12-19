#!/usr/bin/env bash
# Server-side initial deployment or optional update. No production data or secrets read.
set -euo pipefail
release="$(cd "${1:?release directory required}" && pwd -P)"
mode="${2:---with-proxy}"
[[ "$release" == /opt/kavi/releases/* && -f "$release/compose.yml" && -f "$release/dist/index.html" && -f "$release/dist/game.js" && -f "$release/dist/assets/kavi.png" ]] || { echo "Ungültiges Release"; exit 1; }
[[ "$mode" == --with-proxy || "$mode" == --game-only ]] || exit 1
command -v docker >/dev/null
# shellcheck disable=SC1091
source /opt/kavi/deploy.env
: "${KAVI_PROXY_NETWORK:?}" "${KAVI_PROXY_CONTAINER:?}" "${KAVI_PROXY_CADDYFILE:?}"
export KAVI_PROXY_NETWORK
docker network inspect "$KAVI_PROXY_NETWORK" >/dev/null
docker inspect "$KAVI_PROXY_CONTAINER" >/dev/null
mkdir -p /opt/kavi/backups
exec 9>/opt/kavi/deploy.lock
flock -x 9
previous="$(readlink -f /opt/kavi/current 2>/dev/null || true)"
rollback_game() {
  if [[ -n "$previous" && "$previous" == /opt/kavi/releases/* && -f "$previous/compose.yml" ]]; then
    echo "Fehler – vorheriges Spiel-Release wird wieder gestartet." >&2
    docker compose -p kavi -f "$previous/compose.yml" up -d --build --wait --wait-timeout 60 || echo "Rollback fehlgeschlagen; manuelle Prüfung erforderlich." >&2
  fi
}
echo "Starte nur Kavi …"
if ! docker compose -p kavi -f "$release/compose.yml" up -d --build --wait --wait-timeout 75; then
  rollback_game; exit 1
fi
if ! docker exec "$KAVI_PROXY_CONTAINER" wget -q -O /dev/null http://kavi-game:8080/healthz; then
  rollback_game; echo "Proxy-Netzwerkprüfung fehlgeschlagen" >&2; exit 1
fi
ln -sfn "$release" /opt/kavi/current
if [[ "$mode" == --game-only ]]; then
  echo "Kavi aktualisiert; bestehender Proxy unverändert."
  exit 0
fi
live="$KAVI_PROXY_CADDYFILE"
block="$release/deploy/marketing.Caddyfile"
[[ -f "$live" && -f "$block" ]] || { echo "Caddyfile fehlt" >&2; exit 1; }
if grep -Fq 'kavi.kaai.at' "$live"; then
  if grep -Fq 'reverse_proxy kavi-game:8080' "$live"; then
    docker exec "$KAVI_PROXY_CONTAINER" caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile
    docker exec "$KAVI_PROXY_CONTAINER" caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile
    echo "Kavi-Host ist bereits in Caddy konfiguriert."
  else
    echo "kavi.kaai.at existiert mit abweichender Konfiguration. Kein Überschreiben." >&2; exit 1
  fi
else
  candidate="$(mktemp /opt/kavi/Caddyfile.candidate.XXXXXX)"
  backup="/opt/kavi/backups/Caddyfile.$(date -u +%Y%m%dT%H%M%SZ).$$"
  container_candidate="/tmp/kavi-candidate-$$.Caddyfile"
  trap 'rm -f "$candidate"; docker exec "$KAVI_PROXY_CONTAINER" rm -f "$container_candidate" >/dev/null 2>&1 || true' EXIT
  { cat "$live"; printf '\n'; cat "$block"; } > "$candidate"
  docker cp "$candidate" "$KAVI_PROXY_CONTAINER:$container_candidate"
  docker exec "$KAVI_PROXY_CONTAINER" caddy validate --config "$container_candidate" --adapter caddyfile
  cp -p "$live" "$backup"
  # Write into the existing bind-mounted inode, so Caddy sees the candidate.
  cat "$candidate" > "$live"
  if ! docker exec "$KAVI_PROXY_CONTAINER" caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile; then
    cat "$backup" > "$live"
    docker exec "$KAVI_PROXY_CONTAINER" caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile || true
    echo "Caddy-Reconfigure fehlgeschlagen. Vorherige Datei wiederhergestellt." >&2
    exit 1
  fi
  echo "Caddy-Konfiguration geprüft und neu geladen; Sicherung: $backup"
fi
echo "Kavi läuft intern. HTTPS benötigt den A-Record kavi.kaai.at."
docker compose -p kavi -f "$release/compose.yml" ps
