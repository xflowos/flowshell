#!/usr/bin/env bash
# install.sh — bootstrap FlowRunner locally
#
# Detects a JS runtime (bun preferred, npm fallback), installs deps,
# and starts the Vite dev server on :8080.
#
# Usage:
#   ./install.sh              # install + start dev server
#   ./install.sh --install    # install only, do not start
#   ./install.sh --build      # install + production build to dist/
#   ./install.sh --help
set -euo pipefail

# ─── pretty output ──────────────────────────────────────────────────────────
if [ -t 1 ]; then
  BOLD="$(printf '\033[1m')"; DIM="$(printf '\033[2m')"; RESET="$(printf '\033[0m')"
  AMBER="$(printf '\033[38;5;214m')"; RED="$(printf '\033[31m')"; GREEN="$(printf '\033[32m')"
else
  BOLD=""; DIM=""; RESET=""; AMBER=""; RED=""; GREEN=""
fi

say()  { printf "%s▸%s %s\n" "$AMBER" "$RESET" "$*"; }
ok()   { printf "%s✓%s %s\n" "$GREEN" "$RESET" "$*"; }
err()  { printf "%s✗%s %s\n" "$RED"   "$RESET" "$*" >&2; }
banner() {
  printf "\n%s┌─────────────────────────────────────────────┐%s\n" "$AMBER" "$RESET"
  printf "%s│%s  %sFlowRunner%s — the window is the prompt     %s│%s\n" \
    "$AMBER" "$RESET" "$BOLD" "$RESET" "$AMBER" "$RESET"
  printf "%s└─────────────────────────────────────────────┘%s\n\n" "$AMBER" "$RESET"
}

# ─── arg parsing ────────────────────────────────────────────────────────────
MODE="dev"
for arg in "$@"; do
  case "$arg" in
    --install) MODE="install" ;;
    --build)   MODE="build"   ;;
    --dev)     MODE="dev"     ;;
    -h|--help)
      cat <<EOF
${BOLD}FlowRunner installer${RESET}

Usage:
  ./install.sh              install deps and start dev server (default)
  ./install.sh --install    install deps only
  ./install.sh --build      install deps and produce a production build
  ./install.sh --help       show this help

Environment:
  PORT      dev server port (default 8080)
EOF
      exit 0
      ;;
    *) err "unknown arg: $arg"; exit 2 ;;
  esac
done

banner

# ─── preflight ──────────────────────────────────────────────────────────────
cd "$(dirname "$0")"
[ -f package.json ] || { err "package.json not found — run this from the repo root."; exit 1; }

# node presence (bun ships its own runtime but a lot of tooling still asks)
if ! command -v node >/dev/null 2>&1; then
  err "node not found. Install Node.js 18+ (https://nodejs.org) or bun (https://bun.sh)."
  exit 1
fi
NODE_MAJOR=$(node -p "process.versions.node.split('.')[0]")
if [ "$NODE_MAJOR" -lt 18 ]; then
  err "node ${NODE_MAJOR}.x found — FlowRunner needs node ≥ 18."
  exit 1
fi
ok "node $(node -v)"

# ─── pick a package manager ─────────────────────────────────────────────────
PM=""
if command -v bun >/dev/null 2>&1; then
  PM="bun"; ok "bun $(bun -v)  (preferred)"
elif command -v npm >/dev/null 2>&1; then
  PM="npm"; ok "npm $(npm -v)  (fallback)"
else
  err "neither bun nor npm found. Install one:"
  err "  bun: curl -fsSL https://bun.sh/install | bash"
  err "  npm: ships with Node.js"
  exit 1
fi

# ─── install deps ───────────────────────────────────────────────────────────
say "installing dependencies…"
case "$PM" in
  bun) bun install ;;
  npm) npm install ;;
esac
ok "dependencies installed"

# ─── run selected mode ──────────────────────────────────────────────────────
PORT="${PORT:-8080}"

case "$MODE" in
  install)
    ok "install complete."
    printf "\n%sNext:%s  %s./install.sh%s          # start dev server\n" \
      "$DIM" "$RESET" "$BOLD" "$RESET"
    printf "        %s./install.sh --build%s  # production build\n\n" "$BOLD" "$RESET"
    ;;
  build)
    say "building production bundle…"
    case "$PM" in
      bun) bun run build ;;
      npm) npm run build ;;
    esac
    ok "build complete → ${BOLD}dist/${RESET}"
    printf "\n%sServe with:%s  npx serve dist  ${DIM}(or any static host)${RESET}\n\n" "$DIM" "$RESET"
    ;;
  dev)
    say "starting dev server on :${PORT} …"
    printf "\n%sopen:%s  %shttp://localhost:${PORT}%s\n" "$DIM" "$RESET" "$BOLD" "$RESET"
    printf "%s stop:%s  Ctrl+C\n\n" "$DIM" "$RESET"
    export PORT
    case "$PM" in
      bun) exec bun run dev -- --port "$PORT" ;;
      npm) exec npm run dev -- --port "$PORT" ;;
    esac
    ;;
esac
