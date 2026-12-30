#!/usr/bin/env bash
# Pinloom self-hosted installer (MIT · $0)
#
#   curl -fsSL https://pinloom.morrowoodstudio.dev/install.sh | bash
#
# Installs Pinloom natively into ~/.pinloom (no Docker, no git clone), builds it,
# starts it in the background, and unlocks every Pro feature with SELF_HOSTED=true.
# Re-run the same command to upgrade — your data and config are preserved.
#
# Optional env vars:
#   PINLOOM_HOME        install directory (default: ~/.pinloom)
#   PINLOOM_PORT        HTTP port (default: 3000)
#   PINLOOM_APP_URL     public URL (default: http://localhost:<port>)
#   RESEND_API_KEY      Resend key for real email delivery
#   EMAIL_FROM          verified sender, e.g. "Pinloom <pinloom@yourdomain.com>"
#   EMAIL_FROM_NAME     sender display name (default: Pinloom)
#   GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET / COMPOSIO_API_KEY
#   PINLOOM_ARCHIVE_URL override source tarball URL
#   PINLOOM_NODE_VERSION override portable Node version (default: 22.12.0)

set -euo pipefail

PINLOOM_HOME="${PINLOOM_HOME:-$HOME/.pinloom}"
DATA_DIR="$PINLOOM_HOME/data"
APP_DIR="$PINLOOM_HOME/app"
ENV_FILE="$PINLOOM_HOME/pinloom.env"
LOG_FILE="$PINLOOM_HOME/pinloom.log"
PID_FILE="$PINLOOM_HOME/pinloom.pid"
TOOLS_DIR="$PINLOOM_HOME/tools"
NODE_DIR="$PINLOOM_HOME/node"
BIN_DIR="$PINLOOM_HOME/bin"
ARCHIVE_URL="${PINLOOM_ARCHIVE_URL:-https://github.com/FALAK097/pinloom/archive/refs/heads/main.tar.gz}"
NODE_VERSION="${PINLOOM_NODE_VERSION:-22.12.0}"

say() { printf '\033[1m[pinloom]\033[0m %s\n' "$*"; }
fail() { printf '\033[31m[pinloom] %s\033[0m\n' "$*" >&2; exit 1; }

command -v curl >/dev/null 2>&1 || fail "curl is required."
command -v tar >/dev/null 2>&1 || fail "tar is required."

mkdir -p "$PINLOOM_HOME" "$DATA_DIR" "$TOOLS_DIR" "$BIN_DIR"

node_ok() {
  command -v "$1" >/dev/null 2>&1 || [ -x "$1" ] || return 1
  "$1" -e 'const [a,b]=process.versions.node.split(".").map(Number); process.exit(a>22||(a===22&&b>=12)?0:1)' >/dev/null 2>&1
}

# 1. Find or install Node.js 22.12+ (user-local, no sudo)
NODE_BIN=""
if node_ok node; then
  NODE_BIN="$(command -v node)"
elif node_ok "$NODE_DIR/bin/node"; then
  NODE_BIN="$NODE_DIR/bin/node"
else
  os="$(uname -s)"
  arch="$(uname -m)"
  case "$os" in
    Darwin) node_os="darwin" ;;
    Linux) node_os="linux" ;;
    *) fail "Unsupported operating system: $os. Use macOS or Linux." ;;
  esac
  case "$arch" in
    x86_64|amd64) node_arch="x64" ;;
    arm64|aarch64) node_arch="arm64" ;;
    *) fail "Unsupported architecture: $arch." ;;
  esac
  say "Installing Node.js v${NODE_VERSION} (${node_os}-${node_arch}) into ${NODE_DIR}..."
  rm -rf "$NODE_DIR"
  mkdir -p "$NODE_DIR"
  curl -fsSL "https://nodejs.org/dist/v${NODE_VERSION}/node-v${NODE_VERSION}-${node_os}-${node_arch}.tar.gz" \
    | tar -xz -C "$NODE_DIR" --strip-components=1
  NODE_BIN="$NODE_DIR/bin/node"
  node_ok "$NODE_BIN" || fail "Node.js install failed."
fi

export PATH="$(dirname "$NODE_BIN"):$TOOLS_DIR/bin:$PATH"

# 2. Ensure pnpm 12.18.0 (local prefix, no sudo)
PNPM_BIN=""
if command -v pnpm >/dev/null 2>&1 && [ "$(pnpm --version 2>/dev/null || true)" = "12.18.0" ]; then
  PNPM_BIN="$(command -v pnpm)"
else
  say "Installing pnpm 12.18.0..."
  npm_cmd="$(dirname "$NODE_BIN")/npm"
  [ -x "$npm_cmd" ] || npm_cmd="$(command -v npm || true)"
  [ -n "$npm_cmd" ] || fail "npm not found alongside Node.js."
  "$npm_cmd" install -g pnpm@12.18.0 --prefix "$TOOLS_DIR" --silent
  PNPM_BIN="$TOOLS_DIR/bin/pnpm"
fi
PNPM_BIN="${PNPM_BIN:-$(command -v pnpm)}"
[ -n "$PNPM_BIN" ] || fail "pnpm is not available."

# 3. Download a fresh copy of Pinloom and build it (preserves data + env)
BUILD_DIR="$PINLOOM_HOME/app-new"
rm -rf "$BUILD_DIR"
mkdir -p "$BUILD_DIR"
say "Downloading Pinloom..."
curl -fsSL "$ARCHIVE_URL" | tar -xz -C "$BUILD_DIR" --strip-components=1
say "Installing dependencies and building (this takes ~30s)..."
(cd "$BUILD_DIR" && "$PNPM_BIN" install --frozen-lockfile && "$PNPM_BIN" build) \
  || { rm -rf "$BUILD_DIR"; fail "Build failed."; }

# 4. Install the pinloom CLI (start / stop / restart / status / logs / upgrade)
cat > "$BIN_DIR/pinloom.template" <<'CLI_EOF'
#!/usr/bin/env bash
set -euo pipefail
PINLOOM_HOME="@PINLOOM_HOME@"
APP_DIR="$PINLOOM_HOME/app"
ENV_FILE="$PINLOOM_HOME/pinloom.env"
LOG_FILE="$PINLOOM_HOME/pinloom.log"
PID_FILE="$PINLOOM_HOME/pinloom.pid"
DATA_DIR="$PINLOOM_HOME/data"
NODE_BIN="@NODE_BIN@"

is_running() {
  [ -f "$PID_FILE" ] || return 1
  local pid
  pid="$(cat "$PID_FILE" 2>/dev/null || true)"
  [ -n "$pid" ] && kill -0 "$pid" 2>/dev/null
}

load_env() {
  if [ -f "$ENV_FILE" ]; then
    set -a
    # shellcheck disable=SC1090
    . "$ENV_FILE"
    set +a
  fi
}

app_url() {
  load_env
  printf '%s' "${APP_URL:-http://localhost:${PORT:-3000}}"
}

wait_for_server() {
  local url
  url="$(app_url)"
  local i
  for i in $(seq 1 120); do
    if curl -fsS -o /dev/null --max-time 2 "$url/api/agent" 2>/dev/null; then
      return 0
    fi
    if ! is_running; then
      return 1
    fi
    sleep 0.5
  done
  return 1
}

start_server() {
  load_env
  if is_running; then
    echo "Pinloom is already running (PID $(cat "$PID_FILE")) at $(app_url)"
    return 0
  fi
  mkdir -p "$DATA_DIR"
  export PORT="${PORT:-3000}"
  export PINLOOM_STATE_DIR="$DATA_DIR"
  : > "$LOG_FILE"
  ( cd "$APP_DIR" && exec nohup "$NODE_BIN" scripts/selfhost-start.mjs >>"$LOG_FILE" 2>&1 ) &
  echo $! > "$PID_FILE"
  if wait_for_server; then
    local url
    url="$(app_url)"
    echo "Pinloom is running at $url"
    echo "MCP: $url/api/mcp"
    echo "Logs: $LOG_FILE  (OTP codes appear here until Resend is configured)"
  else
    echo "Pinloom failed to start. Recent logs:" >&2
    tail -n 50 "$LOG_FILE" >&2 || true
    stop_server >/dev/null 2>&1 || true
    return 1
  fi
}

stop_server() {
  if is_running; then
    local pid
    pid="$(cat "$PID_FILE")"
    kill "$pid" 2>/dev/null || true
    local i
    for i in $(seq 1 30); do
      kill -0 "$pid" 2>/dev/null || break
      sleep 0.2
    done
    kill -9 "$pid" 2>/dev/null || true
  fi
  rm -f "$PID_FILE"
  echo "Pinloom stopped."
}

case "${1:-start}" in
  start)
    start_server
    ;;
  stop)
    stop_server
    ;;
  restart)
    stop_server >/dev/null 2>&1 || true
    start_server
    ;;
  status)
    if is_running; then
      url="$(app_url)"
      echo "Pinloom is running (PID $(cat "$PID_FILE")) at $url"
      if curl -fsS -o /dev/null --max-time 3 "$url/api/agent" 2>/dev/null; then
        echo "Health: ok"
      else
        echo "Health: not responding yet"
      fi
    else
      echo "Pinloom is not running."
      exit 1
    fi
    ;;
  url)
    app_url
    echo
    ;;
  logs)
    touch "$LOG_FILE"
    tail -n "${2:-200}" -f "$LOG_FILE"
    ;;
  env)
    echo "$ENV_FILE"
    ;;
  upgrade)
    curl -fsSL "${PINLOOM_INSTALL_URL:-https://pinloom.morrowoodstudio.dev/install.sh}" | bash
    ;;
  *)
    echo "Usage: pinloom {start|stop|restart|status|url|logs|env|upgrade}"
    exit 1
    ;;
esac
CLI_EOF

sed -e "s|@PINLOOM_HOME@|$PINLOOM_HOME|g" -e "s|@NODE_BIN@|$NODE_BIN|g" \
  "$BIN_DIR/pinloom.template" > "$BIN_DIR/pinloom"
rm -f "$BIN_DIR/pinloom.template"
chmod +x "$BIN_DIR/pinloom"

mkdir -p "$HOME/.local/bin" 2>/dev/null || true
ln -sfn "$BIN_DIR/pinloom" "$HOME/.local/bin/pinloom" 2>/dev/null || true

# 5. First-run config (kept across upgrades)
if [ ! -f "$ENV_FILE" ]; then
  port="${PINLOOM_PORT:-${PORT:-3000}}"
  app_url="${PINLOOM_APP_URL:-${APP_URL:-http://localhost:$port}}"
  app_url="${app_url%/}"
  env_escape() { printf '%s' "$1" | sed -e 's/\\/\\\\/g' -e 's/"/\\"/g' -e 's/\$/\\$/g' -e 's/`/\\`/g'; }
  {
    printf 'APP_URL="%s"\n' "$(env_escape "$app_url")"
    printf 'PORT="%s"\n' "$(env_escape "$port")"
    printf 'SELF_HOSTED="true"\n'
    printf 'EMAIL_FROM="%s"\n' "$(env_escape "${EMAIL_FROM:-}")"
    printf 'EMAIL_FROM_NAME="%s"\n' "$(env_escape "${EMAIL_FROM_NAME:-Pinloom}")"
    printf 'RESEND_API_KEY="%s"\n' "$(env_escape "${RESEND_API_KEY:-}")"
    printf 'GOOGLE_CLIENT_ID="%s"\n' "$(env_escape "${GOOGLE_CLIENT_ID:-}")"
    printf 'GOOGLE_CLIENT_SECRET="%s"\n' "$(env_escape "${GOOGLE_CLIENT_SECRET:-}")"
    printf 'COMPOSIO_API_KEY="%s"\n' "$(env_escape "${COMPOSIO_API_KEY:-}")"
    printf 'UNSUBSCRIBE_SECRET="%s"\n' "$(env_escape "${UNSUBSCRIBE_SECRET:-}")"
  } > "$ENV_FILE"
fi

# 6. Swap in the new build and restart
"$BIN_DIR/pinloom" stop >/dev/null 2>&1 || true
if [ -d "$APP_DIR" ]; then
  rm -rf "$APP_DIR.old"
  mv "$APP_DIR" "$APP_DIR.old"
fi
mv "$BUILD_DIR" "$APP_DIR"
rm -rf "$APP_DIR.old"

say "Starting Pinloom..."
"$BIN_DIR/pinloom" start

url="$("$BIN_DIR/pinloom" url)"
echo ""
echo "Pinloom self-hosted (MIT) is ready"
echo "  URL:      $url"
echo "  MCP:      $url/api/mcp"
echo "  Agents:   $url/agent-instructions.md"
echo "  Data:     $DATA_DIR"
echo "  Config:   $ENV_FILE"
echo "  Logs:     $LOG_FILE"
echo ""
echo "Manage it with:"
echo "  $BIN_DIR/pinloom status|logs|restart|stop|start|upgrade"
if [ -L "$HOME/.local/bin/pinloom" ]; then
  echo "  (also symlinked at ~/.local/bin/pinloom — add ~/.local/bin to PATH to run 'pinloom')"
fi
echo ""
echo "Next: open $url, sign up, and create an agent token in Settings → Agent access."
echo "Until Resend is configured, OTP codes are printed in the log: $BIN_DIR/pinloom logs"
