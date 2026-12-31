#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/../.."
node_modules/.bin/esbuild scripts/cloud-codex.ts --bundle --format=esm --platform=node --target=node24 --outfile=factory/cloud/image/server.mjs
for file in .agents/skills/research/SKILL.md .agents/skills/research/references/*.md research/index.md architecture/README.md src/core/balance.ts src/domain/finance.ts; do
  printf '\n## %s\n' "$file"
  cat "$file"
done >factory/cloud/image/context.md
for module in weather hydrology materials water orchard pricing fleet nutrients plots finance; do
  cp "src/domain/$module.ts" "factory/cloud/image/$module.ts"
done
