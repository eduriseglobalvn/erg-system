#!/usr/bin/env bash
# Deploy one frontend commit on the ERG server. Started by the backend repo's ops/docker/ci-entry.sh
# (GitHub Actions -> SSH), which unpacks the commit into /opt/erg/fe-src and runs this copy:
#   bash /opt/erg/fe-src/deploy/docker/deploy.sh <git-sha>
# With ERG_ENV=staging (ci-entry.sh's frontend-stg target) it deploys the staging frontend instead:
# /opt/erg-stg, container erg-system-fe-stg on 127.0.0.1:8181, behind the staging API nginx.
# By hand from a checkout:
#   git -c core.autocrlf=false archive <sha> | ssh erg@ssh.erg.edu.vn \
#     'rm -rf /opt/erg/fe-src && mkdir -p /opt/erg/fe-src && tar xf - -C /opt/erg/fe-src && bash /opt/erg/fe-src/deploy/docker/deploy.sh <sha>'
# Steps: pull the image GitHub built (or build it here), copy its files into the volume the running nginx serves (assets first, index.html
# and sw.js last), and go back to the previous release when the new one is not served.
# The nginx container on 127.0.0.1:8081 (the Cloudflare tunnel's target) also carries /api and /ws, so it is
# left running: it is recreated only when its own definition changed (SHELL_REV below).
# The deployed commit is in $ROOT/fe/DEPLOYED (the container's label only names the commit that last recreated it).
set -Eeuo pipefail
SHA=${1:?usage: deploy.sh <git-sha>}
SRC=$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)
case ${ERG_ENV:-production} in
  production) ROOT=/opt/erg NAME=erg-system-fe PORT=8081 EDGE=erg_edge ENV_NAME=.env.production LABEL=Production SUFFIX= ;;
  staging) ROOT=/opt/erg-stg NAME=erg-system-fe-stg PORT=8181 EDGE=erg-stg_edge ENV_NAME=.env.staging LABEL=Staging SUFFIX=-stg ;;
  *) echo "deploy.sh: ERG_ENV must be production or staging" >&2; exit 64 ;;
esac
FE_DIR=$ROOT/fe
# Public build-time values (VITE_FIREBASE_*, and on staging VITE_API_BASE + VITE_ERG_HOST_SUFFIX); created empty on a new server. Not secrets, but kept off the repo.
FE_ENV=$FE_DIR/.env
OPS_ENV=$ROOT/ops/docker/$ENV_NAME
# The image name differs per stack: the build bakes that stack's host names in, and the cleanup below keeps two per stack.
IMAGE=$NAME:$SHA
STEP=start
# Turns the "• PR #12: title" lines into Telegram HTML: grouped by kind of change, module in bold, number linking to the PR.
pretty_changes() { # $1 GitHub repository
  awk -v repo="$1" '
    /^… / { more = $0; next }
    {
      line = $0; num = mod = ""; kind = 4
      sub(/^• /, "", line)
      if (match(line, /^PR #[0-9]+: /)) { num = substr(line, 5, RLENGTH - 6); line = substr(line, RLENGTH + 1) }
      gsub(/&/, "\\&amp;", line); gsub(/</, "\\&lt;", line); gsub(/>/, "\\&gt;", line)
      low = tolower(line)
      if (low ~ /^(\[feature\]|feat[(:!])/) kind = 1
      else if (low ~ /^(\[bug\]|(hot)?fix[(:!])/) kind = 2
      else if (low ~ /^(\[ui\]|style[(:!])/) kind = 3
      if (kind < 4) sub(/^\[[^]]*\] */, "", line)
      if (match(line, /^\[[^]]*\] */) || match(line, /^[a-z]+\([^)]*\)!?: */)) {
        mod = substr(line, 1, RLENGTH); line = substr(line, RLENGTH + 1)
        sub(/^[a-z]*[[(]/, "", mod); sub(/[])]!?:? *$/, "", mod)
        mod = "<b>" toupper(substr(mod, 1, 1)) substr(mod, 2) "</b>: "
      } else sub(/^[a-z]+!?: */, "", line)
      group[kind] = group[kind] "\n• " mod toupper(substr(line, 1, 1)) substr(line, 2) \
        (num == "" ? "" : " (<a href=\"https://github.com/" repo "/pull/" num "\">#" num "</a>)")
    }
    END {
      split("✨ Tính năng mới|🐛 Sửa lỗi|🎨 Giao diện|🔧 Thay đổi khác", title, "|")
      for (k = 1; k <= 4; k++) if (group[k] != "") printf "\n\n<b>%s</b>%s", title[k], group[k]
      if (more != "") printf "\n%s", more
    }'
}
cheer() {
  local lines=("🎉 Xong rồi, mời cả nhà dùng thử!" "☕ Lên sóng êm đẹp, làm ly cà phê thôi!" "💪 Thêm một bước nữa, cảm ơn cả đội!" "🌟 Hàng mới về, F5 là thấy!" "🏁 Về đích an toàn!")
  echo "${lines[RANDOM % ${#lines[@]}]}"
}
# The pull requests in this deploy, listed by .github/workflows/deploy.yml (absent when deployed by hand). Not part of the image.
CHANGES=
[ ! -s "$SRC/.deploy-changes" ] || CHANGES=$(pretty_changes eduriseglobalvn/erg-system < "$SRC/.deploy-changes") || CHANGES= # looks only, never a reason to stop
rm -f "$SRC/.deploy-changes"

log() { STEP=$*; echo "=== [$(date -u +%H:%M:%S)] $*"; }
# Telegram and Zalo notice with the ops stack's bot token; the token goes through curl's stdin so it never shows in `ps`.
envval() { grep -E "^$1=" "$OPS_ENV" 2>/dev/null | tail -n1 | cut -d= -f2- || true; }
# $1 is Telegram HTML. If Telegram refuses it (a tag cut or missing), the same text goes out plain: a notice is never lost to its looks.
notify() {
  local token chat html plain url
  html="<b>[THÔNG BÁO] [DEPLOY $LABEL]</b>
$1"
  plain=$(sed -e 's/<[^>]*>//g' -e 's/&lt;/</g' -e 's/&gt;/>/g' -e 's/&amp;/\&/g' <<<"$html")
  token=$(envval TELEGRAM_BOT_TOKEN); chat=$(envval TELEGRAM_CHAT_ID)
  [ -n "$token" ] && [ -n "$chat" ] || return 0
  url="url = \"https://api.telegram.org/bot$token/sendMessage\""
  curl -fsS -m 15 -o /dev/null -K - --data-urlencode "chat_id=$chat" -d parse_mode=HTML -d disable_web_page_preview=true \
    --data-urlencode "text=$html" <<<"$url" \
    || curl -fsS -m 15 -o /dev/null -K - --data-urlencode "chat_id=$chat" --data-urlencode "text=$plain" <<<"$url" || true
  zalo_send "$(envval ZALO_BOT_TOKEN)" "$(envval ZALO_CHAT_ID)" "$plain"
}
# Same as in the backend repo's ops/docker/deploy.sh: JSON body, escaped by hand (no jq on the host).
zalo_send() {
  [ -n "$1" ] && [ -n "$2" ] || return 0
  local s=${3//\\/\\\\}; s=${s//\"/\\\"}; s=${s//$'\n'/\\n}
  curl -fsS -m 15 -o /dev/null -K - -H 'Content-Type: application/json' \
    --data-raw "{\"chat_id\":\"$2\",\"text\":\"$s\"}" \
    <<<"url = \"https://bot-api.zaloplatforms.com/bot$1/sendMessage\"" || true
}
trap 'trap - ERR; notify "❌ <b>Deploy frontend bị lỗi</b> <code>${SHA:0:7}</code>
📍 Bước \"$STEP\" (dòng $LINENO)
👉 Bản đang chạy không bị đổi.$CHANGES"' ERR

up() { # $1 image
  FE_IMAGE=$1 FE_CONTAINER_NAME=$NAME FE_PORT=127.0.0.1:$PORT EDGE_NETWORK=$EDGE BACKEND_UPSTREAM=http://nginx:8080 docker compose -p "erg-fe$SUFFIX" \
    --project-directory "$SRC" -f "$SRC/docker-compose.yml" -f "$SRC/deploy/docker/compose.server.yml" up -d --no-build
}
wait_healthy() {
  local s
  for _ in $(seq 1 60); do
    s=$(docker inspect -f '{{.State.Health.Status}} {{.State.Running}}' "$NAME" 2>/dev/null || echo missing)
    case "$s" in "healthy true") return 0;; *false|unhealthy*|missing) break;; esac; sleep 2
  done
  echo "$NAME did not become healthy ($s)"; docker logs --tail 20 "$NAME" 2>&1 || true; return 1
}
promote() { # $1 image whose build goes live; a one-off container writes into the running container's volume
  docker run --rm --network none --volumes-from "$NAME" --entrypoint /docker-entrypoint.d/15-promote-erg-release.sh "$1"
}
switch() { # $1 release to serve, $2 image for the container when it has to be recreated
  if [ "$RECREATE" = 1 ]; then up "$2" || return 1; fi
  promote "$1" && wait_healthy && docker exec "$NAME" wget -q -O /dev/null http://127.0.0.1/index.html
}

install -d -m 700 "$FE_DIR"; [ -f "$FE_ENV" ] || install -m 600 /dev/null "$FE_ENV"

log "get $IMAGE"
build_args=()
while IFS= read -r line; do if [[ $line == VITE_*=* ]]; then build_args+=(--build-arg "$line"); fi; done < "$FE_ENV"
# Everything that shapes the container rather than the files it serves. A deploy that leaves these alone
# only swaps files, so no API call or socket is cut.
SHELL_REV=$(cat "$SRC/Dockerfile" "$SRC/docker-compose.yml" "$SRC"/deploy/docker/* "$SRC"/deploy/nginx/* | sha256sum | cut -c1-16)
# The image is built by GitHub Actions (.github/workflows/deploy.yml) and only pulled here, so a deploy no longer takes this
# machine's cores and RAM. It is used only when its labels say it is this commit, this container definition and exactly
# the VITE_* values of $FE_ENV (GitHub reads them from the environment's variables; a difference would ship a build
# without push notifications). Otherwise (nothing to pull, a variable missing on GitHub, a deploy by hand): build here.
ENV_REV=$({ grep -E '^VITE_[A-Za-z0-9_]+=.' "$FE_ENV" || true; } | tr -d '\r' | LC_ALL=C sort | sha256sum | cut -c1-16)
REMOTE=${ERG_FE_IMAGE_REPO:-ghcr.io/eduriseglobalvn/erg-system}:$SHA$SUFFIX
BUILT_BY=GitHub
if timeout 600 docker pull -q "$REMOTE" >/dev/null 2>&1 \
  && [ "$(docker image inspect -f '{{index .Config.Labels "org.opencontainers.image.revision"}} {{index .Config.Labels "vn.erg.fe.shell"}} {{index .Config.Labels "vn.erg.fe.env"}}' "$REMOTE" 2>/dev/null)" = "$SHA $SHELL_REV $ENV_REV" ]; then
  docker tag "$REMOTE" "$IMAGE"
  docker rmi "$REMOTE" >/dev/null 2>&1 || true # drops only the extra name
else
  BUILT_BY=server
  log "build $IMAGE on the server (no usable image on GitHub)"
  DOCKER_BUILDKIT=1 nice -n 10 docker build -q "${build_args[@]}" \
    --label org.opencontainers.image.revision="$SHA" --label vn.erg.fe.shell="$SHELL_REV" --label vn.erg.fe.env="$ENV_REV" \
    -t "$IMAGE" "$SRC" >/dev/null
fi

log "switch to $IMAGE"
RUNNING=$(docker inspect -f '{{.Config.Image}}' "$NAME" 2>/dev/null || true)
PREVIOUS=$NAME:$(cat "$FE_DIR/DEPLOYED" 2>/dev/null || true)
docker image inspect "$PREVIOUS" >/dev/null 2>&1 || PREVIOUS=$RUNNING
RECREATE=1
if [ "$(docker inspect -f '{{.State.Running}} {{index .Config.Labels "vn.erg.fe.shell"}}' "$NAME" 2>/dev/null || true)" = "true $SHELL_REV" ]; then
  RECREATE=0
fi
trap - ERR
if ! switch "$IMAGE" "$IMAGE"; then
  if [ -n "$PREVIOUS" ] && [ "$PREVIOUS" != "$IMAGE" ] && switch "$PREVIOUS" "${RUNNING:-$PREVIOUS}"; then
    notify "❌ <b>Frontend không lên được bản mới</b> <code>${SHA:0:7}</code>
👉 Đã TỰ QUAY LẠI $PREVIOUS, trang vẫn chạy.$CHANGES"
  else
    notify "🆘 <b>Frontend không lên được bản mới</b> <code>${SHA:0:7}</code>
👉 Không quay lại được bản trước: cần người xử lý ngay.$CHANGES"
  fi
  exit 1
fi
echo "$SHA" > "$FE_DIR/DEPLOYED"

# Keep this image and the previous one (for a manual rollback); drop older builds. The image the container
# itself runs is in use, so docker refuses to remove it.
docker images "$NAME" --format '{{.Repository}}:{{.Tag}}' | grep -vxF -e "$IMAGE" -e "${PREVIOUS:-$IMAGE}" \
  | xargs -r docker rmi >/dev/null 2>&1 || true
log "deployed $SHA (previous release: ${PREVIOUS:-none}, container recreated: $RECREATE, image built by: $BUILT_BY)"
HOW="⚡ không gián đoạn"
[ "$RECREATE" = 0 ] || HOW="⚠️ đã ngắt vài giây vì cấu hình nginx đổi"
BEFORE=${PREVIOUS#*:}
[ -z "$BEFORE" ] || BEFORE=$'\n'"↩️ Bản trước <code>${BEFORE:0:7}</code>"
notify "✅ <b>Frontend đã lên bản mới</b> <code>${SHA:0:7}</code>
⏱ $((SECONDS / 60)) phút · $HOW · image build ở $BUILT_BY$CHANGES

$(cheer)$BEFORE"
