#!/usr/bin/env bash
# Installed once under /opt/kavi/auto; deploys static files only from main.
set -euo pipefail
base=/opt/kavi
cd "$base/auto/repo"
git fetch --no-tags --depth=1 origin main
commit="$(git rev-parse FETCH_HEAD)"
[[ "$commit" =~ ^[0-9a-f]{40}$ ]] || exit 1
[[ "$(cat "$base/auto/last-commit" 2>/dev/null || true)" != "$commit" ]] || exit 0
release="$base/releases/git-${commit:0:12}-$(date -u +%Y%m%dT%H%M%SZ)-$$"
mkdir -p "$release"
# Trusted server-side container configuration, not executable scripts from future commits.
cp -a "$base/auto/template/." "$release/"
git archive --format=tar "$commit" dist | tar -xf - -C "$release"
if find "$release/dist" -type l -print -quit | grep -q .; then
  echo "Unerwartete Symlinks im Spiel-Asset-Verzeichnis" >&2
  exit 1
fi
test -s "$release/dist/game.js"
test -s "$release/dist/index.html"
test -s "$release/dist/assets/kavi.png"
bash "$release/deploy/install-release.sh" "$release" --game-only
printf '%s\n' "$commit" > "$base/auto/last-commit"
