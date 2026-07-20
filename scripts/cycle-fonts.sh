#!/bin/bash
# Cycle through curated font combinations for the darkmatter Obsidian snippet.
# Each invocation advances to the next combo, rebuilds, and copies to the vault.
# Usage: ./scripts/cycle-fonts.sh

set -euo pipefail
cd "$(dirname "$0")/.."

STATE_FILE="/tmp/apathy-font-cycle-index"
COMBOS=(
  'Inter Variable|Lora|Monaspace Argon Var'
  'Montserrat|Lora|Geist Mono'
  'Recursive|Recursive|Monaspace Neon Var'
  'Inter Variable|Inter Variable|Monaspace Argon Var'
)

if [[ ! -f "$STATE_FILE" ]]; then
  echo 0 > "$STATE_FILE"
fi

IDX=$(cat "$STATE_FILE")
NEXT=$(( (IDX + 1) % ${#COMBOS[@]} ))
echo "$NEXT" > "$STATE_FILE"

COMBO="${COMBOS[$IDX]}"
IFS='|' read -r INTERFACE TEXT MONO <<< "$COMBO"

echo "=== Font combo $((IDX + 1))/${#COMBOS[@]}: $INTERFACE / $TEXT / $MONO ==="

# Patch the rootPalette font variables in the override file
FILE="src/themes/darkmatter-obsidian-overrides.ts"
perl -i -pe "
  s/(--font-interface-theme:\s*)\"[^\"]*\"/\$1\"$INTERFACE\"/;
  s/(--font-text-theme:\s*)\"[^\"]*\"/\$1\"$TEXT\"/;
  s/(--font-monospace-default:\s*)\"[^\"]*\"/\$1\"$MONO\"/;
" "$FILE"

bun run build > /dev/null 2>&1
cp packages/obsidian/darkmatter.css ~/personal/.obsidian/snippets/darkmatter.css

echo "Built and copied. Interface=$INTERFACE  Text=$TEXT  Mono=$MONO"
echo "Toggle the darkmatter snippet off→on in Obsidian to reload."
if [[ "$NEXT" -eq 0 ]]; then
  echo "(Wrapped around to combo 1 — all combinations shown.)"
fi
