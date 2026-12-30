#!/bin/bash
set -euo pipefail
umask 077
dir="$HOME/Library/Application Support/agriculture.training"
origin=$(cat "$dir/origin")
[[ "$origin" =~ ^https://agriculture-training-codex\.[a-z0-9-]+\.workers\.dev$ ]] || exit 2
call(){
  jq -er '"Authorization: Bearer "+.CONTROL' "$dir/cloud.json" |
    curl -qfsS --max-time 100 --header @- --request POST "$origin/$1"
}
activate(){
  local db="$dir/runs.sqlite"
  local agent="$HOME/Library/LaunchAgents/training.agriculture.research.plist"
  if [[ -f "$db" ]]; then
    [[ $(sqlite3 "$db" "SELECT count(*) FROM runs WHERE status='started'") == 0 ]] || {
      echo 'Inspect unfinished local reviews before running factory/cloud.sh start.' >&2; exit 1;
    }
    rows=$(sqlite3 "$db" 'SELECT id FROM runs ORDER BY rowid LIMIT 501')
    [[ $(echo "$rows" | wc -l) -le 500 ]] || exit 1
    for id in $rows; do
      [[ "$id" =~ ^[0-9]+$ ]] || exit 1
      call "import/$id" >/dev/null
    done
  fi
  if [[ -f "$agent" ]]; then
    launchctl bootout "gui/$(id -u)/training.agriculture.research"
    mv "$agent" "$dir/previous-agent.plist"
  fi
  if ! call start | jq -e '.active == true' >/dev/null; then
    echo "Unable to verify cutover. Check factory/cloud.sh status before retrying." >&2
    exit 1
  fi
  echo 'Cloud listener enabled.'
}
case "${1:-status}" in
 login)
   [[ -t 1 ]] || { echo 'Sign in from a private terminal.' >&2; exit 1; }
   echo "Starting Cloudflare Codex. Keep this terminal open while you sign in."
   code=$(call device | jq -er .code)
   printf 'Open https://auth.openai.com/codex/device and enter %s\n' "$code"
   for ((i=0;i<170;i++)); do
     sleep 5
     response=$(call finish) || continue
     if jq -e '.signedIn' <<<"$response" >/dev/null; then activate; exit; fi
     if jq -e '.state=="expired" or .state=="idle"' <<<"$response" >/dev/null; then break; fi
   done
   echo 'Device sign-in timed out.' >&2; exit 1 ;;
 start) call status | jq -e '.signedIn' >/dev/null && activate ;;
 status|health|probe|pause) call "$1" | jq ;;
 report) [[ "${2:-}" =~ ^[a-z0-9-]{1,48}$ ]] && call "report/$2" | jq -er '.report' ;;
 *) echo 'Use login, status, report ID, pause, start, probe or health.' >&2; exit 2 ;;
esac
