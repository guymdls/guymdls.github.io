#!/usr/bin/env bash
# SuiteKit Sync & ArchStack Mirror Script
# Usage:
#   bash tools/sync-kit.sh           # copies master kit/ into all apps + mirrors archstack -> computing-architecture-atlas
#   bash tools/sync-kit.sh --verify  # verifies every copy is byte-identical to master (exits 1 on drift)

set -euo pipefail

SCRATCH="/Users/guymedalsi/.gemini/antigravity/scratch"
HUB="$SCRATCH/guymdls-site"
MASTER_KIT="$HUB/kit"

KIT_FILES=(
  "suite-kit.css"
  "diagrams.js"
  "glossary-data.js"
  "suite-index.js"
  "suite-kit.js"
)

KIT_TARGETS=(
  "$HUB/archstack/js/kit"
  "$SCRATCH/aistack/js/kit"
  "$SCRATCH/speclab/js/kit"
  "$SCRATCH/iopath/js/kit"
)

VERIFY=0
if [[ "${1:-}" == "--verify" ]]; then
  VERIFY=1
fi

if [[ "$VERIFY" -eq 1 ]]; then
  FAIL=0
  for target in "${KIT_TARGETS[@]}"; do
    for f in "${KIT_FILES[@]}"; do
      if ! cmp -s "$MASTER_KIT/$f" "$target/$f"; then
        echo "[DRIFT] $target/$f differs from master $MASTER_KIT/$f"
        FAIL=1
      fi
    done
  done

  # Verify ArchStack master (guymdls-site/archstack) matches computing-architecture-atlas (ignoring .git/.gitignore/.nojekyll/README.md)
  if ! diff -rq -x '.git' -x '.gitignore' -x '.nojekyll' -x 'README.md' "$HUB/archstack" "$SCRATCH/datacenter-isometric-atlas" >/dev/null; then
    echo "[DRIFT] datacenter-isometric-atlas differs from master guymdls-site/archstack"
    diff -rq -x '.git' -x '.gitignore' -x '.nojekyll' -x 'README.md' "$HUB/archstack" "$SCRATCH/datacenter-isometric-atlas" || true
    FAIL=1
  fi

  if [[ "$FAIL" -ne 0 ]]; then
    exit 1
  fi
  echo "OK: All 4 app kit copies and computing-architecture-atlas mirror are 100% byte-identical."
  exit 0
fi

for target in "${KIT_TARGETS[@]}"; do
  mkdir -p "$target"
  for f in "${KIT_FILES[@]}"; do
    cp "$MASTER_KIT/$f" "$target/$f"
  done
  echo "Synced kit -> $target"
done

# Mirror master guymdls-site/archstack -> computing-architecture-atlas (preserving git & repo root metadata)
rsync -a --delete \
  --exclude='.git' \
  --exclude='.gitignore' \
  --exclude='.nojekyll' \
  --exclude='README.md' \
  "$HUB/archstack/" "$SCRATCH/datacenter-isometric-atlas/"
echo "Mirrored master guymdls-site/archstack -> datacenter-isometric-atlas"
