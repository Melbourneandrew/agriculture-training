#!/bin/bash
set -euo pipefail
umask 077
label=training.agriculture.research
domain="gui/$(id -u)"
path="$HOME/Library/Application Support/agriculture.training"
plist="$HOME/Library/LaunchAgents/$label.plist"
case "${1:-status}" in
  login) exec codex login --device-auth ;;
  stop) launchctl bootout "$domain/$label" 2>/dev/null || true; rm -f "$plist"; exit ;;
  status)
    codex login status
    launchctl print "$domain/$label" | grep -E 'state =|last exit code|runs ='
    if [[ -f "$path/status.json" ]]; then cat "$path/status.json"; echo; fi
    sqlite3 "$path/runs.sqlite" 'select day,id,status from runs order by rowid desc limit 15'
    exit ;;
  install) ;;
  *) echo 'Use install, status, login or stop' >&2; exit 2 ;;
esac
cd "$(dirname "$0")/.."
: "${BOARD_OWNER:?Set BOARD_OWNER to the trusted Cloudflare principal ID}"
[[ "$BOARD_OWNER" =~ ^cloudflare:user:[0-9a-f-]{36}$ ]] || exit 2
mkdir -p "$path/reports" "$HOME/Library/LaunchAgents"
chmod 700 "$path" "$path/reports"
bundle() {
  node_modules/.bin/esbuild "scripts/$1.ts" --bundle --format=esm --platform=node --target=node24 \
    --banner:js='import {createRequire} from "node:module";const require=createRequire(import.meta.url);' \
    --outfile="$path/$2.mjs.new"
}
bundle board-codex runner
bundle board-events events
mv "$path/events.mjs.new" "$path/events.mjs"
mv "$path/runner.mjs.new" "$path/runner.mjs"
for file in .agents/skills/research/SKILL.md .agents/skills/research/references/*.md research/index.md architecture/README.md src/core/balance.ts src/domain/finance.ts; do
  printf '\n## %s\n' "$file"
  cat "$file"
done > "$path/context.md"
test "$(wc -c < "$path/context.md")" -lt 60000
launchctl bootout "$domain/$label" 2>/dev/null || true
cat > "$plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict>
<key>Label</key><string>$label</string>
<key>WorkingDirectory</key><string>$path</string>
<key>ProgramArguments</key><array><string>$(command -v node)</string><string>$path/runner.mjs</string></array>
<key>EnvironmentVariables</key><dict>
<key>HOME</key><string>$HOME</string>
<key>PATH</key><string>$(dirname "$(command -v codex)"):$(dirname "$(command -v node)"):/usr/bin:/bin</string>
<key>BOARD_OWNER</key><string>$BOARD_OWNER</string>
</dict>
<key>KeepAlive</key><true/>
<key>ThrottleInterval</key><integer>30</integer>
<key>RunAtLoad</key><true/>
</dict></plist>
PLIST
plutil -lint "$plist"
launchctl bootstrap "$domain" "$plist"
