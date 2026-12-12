#!/usr/bin/env bash
# Build the skins and install the tafskin app on the home server's Nextcloud.
#
# Usage:
#   ./deploy.sh
#   SSH_OPTS="-J mac-pro" ./deploy.sh
#
# The app lives in the persistent apps/ directory, which the linuxserver
# image keeps across updates (it only replaces shipped apps).
set -euo pipefail
cd "$(dirname "$0")"

HOST="${HOST:-home-server}"
APPS="${APPS:-/home/taf/Cloud/config/www/nextcloud/apps}"
SSH_OPTS="${SSH_OPTS:-}"
OCC="docker exec -u abc nextcloud php /app/www/public/occ"

echo "==> build"
if [ -d node_modules ]; then
  bun build.mjs --strict
else
  echo "node_modules missing; deploying the committed app/ (run bun install to rebuild)"
fi

echo "==> sync app"
rsync -az --delete -e "ssh $SSH_OPTS" app/ "$HOST:$APPS/tafskin/"
ssh $SSH_OPTS "$HOST" "chmod -R u=rwX,go=rX '$APPS/tafskin'"

echo "==> enable"
# A new <version> in info.xml puts Nextcloud into "update required" (503)
# until occ upgrade runs, so always run it; it is a no-op otherwise.
ssh $SSH_OPTS "$HOST" "$OCC upgrade --no-interaction 2>&1 | grep -E 'Update|No upgrade|tafskin' || true"
ssh $SSH_OPTS "$HOST" "$OCC app:enable tafskin >/dev/null && $OCC app:list --shipped=false | grep tafskin"

echo "==> check"
BASE="${BASE:-https://drive.tashif.codes}"
curl -fsS -o /dev/null -w "skin css %{http_code}\n" "$BASE/apps/tafskin/css/skins/taf.css"
curl -fsS -o /dev/null -w "menu js  %{http_code}\n" "$BASE/apps/tafskin/js/main.mjs"
curl -fsS "$BASE/login" | grep -o 'tafskin/css/skins/[a-z0-9-]*\.css' | head -1
