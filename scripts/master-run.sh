#!/usr/bin/env bash

set -u
set -o pipefail

ROOT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
RUNTIME_DIR="$ROOT_DIR/.snsx-runtime"
VITE_LOG="$RUNTIME_DIR/vite.log"
MASTER_LOG="$RUNTIME_DIR/master.log"
VITE_PID_FILE="$RUNTIME_DIR/vite.pid"
APP_PORT=5173
PREVIEW_PORT=4173
DRY_RUN=0
WEB_ONLY=0
SKIP_TESTS=0
SKIP_BUILD=0

mkdir -p "$RUNTIME_DIR"

timestamp() {
  date "+%Y-%m-%d %H:%M:%S"
}

log() {
  printf '[%s] %s\n' "$(timestamp)" "$*" | tee -a "$MASTER_LOG"
}

warn() {
  printf '[%s] WARNING: %s\n' "$(timestamp)" "$*" | tee -a "$MASTER_LOG" >&2
}

fail() {
  printf '[%s] ERROR: %s\n' "$(timestamp)" "$*" | tee -a "$MASTER_LOG" >&2
  exit 1
}

usage() {
  cat <<'EOF'
SNSX master launcher

Usage:
  ./run-snsx-master.command
  ./scripts/master-run.sh [--dry-run] [--web-only] [--skip-tests] [--skip-build]

Options:
  --dry-run     Print the actions without killing, installing, or launching.
  --web-only    Start only the Vite web runtime and skip Electron.
  --skip-tests  Skip `npm test`.
  --skip-build  Skip `npm run build`.
EOF
}

while (($#)); do
  case "$1" in
    --dry-run)
      DRY_RUN=1
      ;;
    --web-only)
      WEB_ONLY=1
      ;;
    --skip-tests)
      SKIP_TESTS=1
      ;;
    --skip-build)
      SKIP_BUILD=1
      ;;
    --help|-h)
      usage
      exit 0
      ;;
    *)
      fail "Unknown option: $1"
      ;;
  esac
  shift
done

run_cmd() {
  if ((DRY_RUN)); then
    log "[dry-run] $*"
    return 0
  fi

  "$@"
}

require_command() {
  command -v "$1" >/dev/null 2>&1 || fail "Required command not found: $1"
}

require_minimum_node() {
  local node_version major
  node_version="$(node -p "process.versions.node")" || fail "Unable to detect Node.js version."
  major="${node_version%%.*}"
  if ((major < 20)); then
    fail "Node.js 20 or newer is required. Detected: $node_version"
  fi
}

kill_pid_if_running() {
  local pid="$1"
  if [[ -z "$pid" ]]; then
    return 0
  fi

  if ! kill -0 "$pid" >/dev/null 2>&1; then
    return 0
  fi

  if ((DRY_RUN)); then
    log "[dry-run] kill $pid"
    return 0
  fi

  kill "$pid" >/dev/null 2>&1 || true
  sleep 1
  if kill -0 "$pid" >/dev/null 2>&1; then
    kill -9 "$pid" >/dev/null 2>&1 || true
  fi
}

stop_port_listener() {
  local port="$1"
  local pids
  pids="$(lsof -ti "tcp:$port" -sTCP:LISTEN 2>/dev/null | tr '\n' ' ')"
  if [[ -z "${pids// }" ]]; then
    return 0
  fi

  log "Stopping process(es) listening on port $port: $pids"
  for pid in $pids; do
    kill_pid_if_running "$pid"
  done
}

stop_project_processes() {
  local patterns=(
    "$ROOT_DIR/node_modules/.bin/vite"
    "$ROOT_DIR/desktop/main.js"
    "VITE_DEV_SERVER_URL=http://localhost:$APP_PORT electron"
    "VITE_DEV_SERVER_URL=http://127.0.0.1:$APP_PORT electron"
  )

  if [[ -f "$VITE_PID_FILE" ]]; then
    local vite_pid
    vite_pid="$(cat "$VITE_PID_FILE" 2>/dev/null || true)"
    if [[ -n "$vite_pid" ]]; then
      log "Stopping previously managed Vite process: $vite_pid"
      kill_pid_if_running "$vite_pid"
    fi
    ((DRY_RUN)) || rm -f "$VITE_PID_FILE"
  fi

  for pattern in "${patterns[@]}"; do
    local pids
    pids="$(pgrep -f "$pattern" 2>/dev/null || true)"
    if [[ -z "${pids//$'\n'/}" ]]; then
      continue
    fi

    log "Stopping matched project process(es): $pattern"
    for pid in $pids; do
      kill_pid_if_running "$pid"
    done
  done

  stop_port_listener "$APP_PORT"
  stop_port_listener "$PREVIEW_PORT"
}

repair_runtime() {
  log "Installing and repairing dependencies."
  if ! run_cmd npm install; then
    warn "Initial npm install failed. Verifying npm cache and retrying once."
    run_cmd npm cache verify || true
    run_cmd npm install || fail "npm install failed after retry."
  fi

  run_cmd node "$ROOT_DIR/scripts/copy-mediapipe-wasm.mjs" || fail "Failed to copy MediaPipe WASM assets."

  if [[ ! -s "$ROOT_DIR/public/models/pose_landmarker_heavy.task" ]] \
    || [[ ! -s "$ROOT_DIR/public/models/hand_landmarker.task" ]] \
    || [[ ! -s "$ROOT_DIR/public/models/face_landmarker.task" ]]; then
    log "MediaPipe model assets are missing. Downloading fresh copies."
    run_cmd npm run download:models || fail "Failed to download MediaPipe models."
  fi
}

validate_runtime() {
  if ((SKIP_TESTS == 0)); then
    log "Running automated tests."
    if ! run_cmd npm test; then
      warn "Test suite failed. Attempting one repair cycle before retry."
      repair_runtime
      run_cmd npm test || fail "Test suite still failing after repair."
    fi
  else
    log "Skipping test suite by request."
  fi

  if ((SKIP_BUILD == 0)); then
    log "Building the production bundle."
    if ! run_cmd npm run build; then
      warn "Build failed. Attempting one repair cycle before retry."
      repair_runtime
      run_cmd npm run build || fail "Build still failing after repair."
    fi
  else
    log "Skipping production build by request."
  fi
}

wait_for_http() {
  local url="$1"
  local attempts="${2:-60}"
  local delay_seconds="${3:-1}"
  local count=0

  while ((count < attempts)); do
    if curl -fsS "$url" >/dev/null 2>&1; then
      return 0
    fi
    count=$((count + 1))
    sleep "$delay_seconds"
  done

  return 1
}

launch_vite() {
  log "Starting Vite dev server on http://127.0.0.1:$APP_PORT"

  if ((DRY_RUN)); then
    log "[dry-run] npm run dev -- --host 127.0.0.1 > '$VITE_LOG' 2>&1 &"
    return 0
  fi

  : >"$VITE_LOG"
  (
    cd "$ROOT_DIR" &&
    npm run dev -- --host 127.0.0.1 >>"$VITE_LOG" 2>&1
  ) &

  local vite_pid=$!
  echo "$vite_pid" >"$VITE_PID_FILE"
  log "Vite started with PID $vite_pid"

  wait_for_http "http://127.0.0.1:$APP_PORT" 90 1 || {
    tail -n 120 "$VITE_LOG" >&2 || true
    fail "Vite did not become ready on port $APP_PORT."
  }
}

cleanup_on_exit() {
  local exit_code=$?
  if [[ -f "$VITE_PID_FILE" ]]; then
    local vite_pid
    vite_pid="$(cat "$VITE_PID_FILE" 2>/dev/null || true)"
    if [[ -n "$vite_pid" ]]; then
      log "Stopping managed Vite process: $vite_pid"
      kill_pid_if_running "$vite_pid"
    fi
    ((DRY_RUN)) || rm -f "$VITE_PID_FILE"
  fi
  exit "$exit_code"
}

launch_system() {
  launch_vite

  if ((WEB_ONLY)); then
    log "Web runtime is live at http://127.0.0.1:$APP_PORT"
    log "Press Ctrl+C to stop the managed Vite process."
    if ((DRY_RUN)); then
      return 0
    fi

    trap cleanup_on_exit EXIT INT TERM
    while true; do
      sleep 60
    done
  fi

  log "Launching Electron desktop shell."
  if ((DRY_RUN)); then
    log "[dry-run] env VITE_DEV_SERVER_URL=http://127.0.0.1:$APP_PORT npm run desktop"
    return 0
  fi

  trap cleanup_on_exit EXIT INT TERM
  (
    cd "$ROOT_DIR" &&
    env VITE_DEV_SERVER_URL="http://127.0.0.1:$APP_PORT" npm run desktop
  )
}

main() {
  : >"$MASTER_LOG"

  require_command node
  require_command npm
  require_command curl
  require_command lsof
  require_minimum_node

  log "SNSX master launcher starting from $ROOT_DIR"
  log "This script only stops SNSX-managed processes and the ports used by this project."

  stop_project_processes
  repair_runtime
  validate_runtime
  launch_system
}

main "$@"
