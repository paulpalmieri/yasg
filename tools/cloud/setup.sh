#!/bin/bash
# Prepares a Claude Code cloud session: packages, ffmpeg, scratch folders. Does nothing on your own computer.
# Runs from the SessionStart hook in .claude/settings.json. What it prints is read by Claude.
[ "${CLAUDE_CODE_REMOTE:-}" = "true" ] || exit 0
cd "$(dirname "$0")/../.." || exit 0
log=/tmp/yasg-setup.log; : > "$log"; mkdir -p .preview/rec
if [ ! -x node_modules/.bin/vite ] || [ package-lock.json -nt node_modules/.package-lock.json ]; then npm ci --no-audit --no-fund >> "$log" 2>&1 || echo "Setup: npm ci failed, see $log"; fi
if ! command -v ffmpeg > /dev/null; then
  as=""; [ "$(id -u)" = 0 ] || as="sudo -n"
  { $as apt-get update -qq && $as env DEBIAN_FRONTEND=noninteractive apt-get install -y -qq --no-install-recommends ffmpeg; } >> "$log" 2>&1
fi
command -v ffmpeg > /dev/null && f="ffmpeg ready" || f="ffmpeg MISSING (npm run bake and npm run sound will fail, the rest works; see $log)"
node -e 'const [a, b] = process.versions.node.split(".").map(Number); process.exit(a > 22 || a === 22 && b >= 18 ? 0 : 1)' && n="Node $(node -v)" || n="Node $(node -v) is TOO OLD to run the .ts tools, needs 22.18 or later: put /opt/node24/bin first on PATH"
echo "Cloud setup: $n, $f. No Browser pane here: look at the game with node tools/play/shot.ts. Read CLAUDE.md first."
exit 0
