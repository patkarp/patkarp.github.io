#!/usr/bin/env bash
# Usage: ./make.sh <topic-slug>   ->  out/<topic-slug>.mp4
set -euo pipefail
cd "$(dirname "$0")"
slug="${1:?usage: ./make.sh <topic-slug>}"
[ -f "topics/$slug/script.json" ] || { echo "missing topics/$slug/script.json"; exit 1; }
python3 pipeline/synth.py "$slug"
mkdir -p out
args=()
[ -n "${BROWSER:-}" ] && args+=(--browser-executable="$BROWSER")
npx remotion render src/index.ts Reel "out/$slug.mp4" --props="{\"slug\":\"$slug\"}" --codec=h264 --crf=20 "${args[@]}"
echo "Done: out/$slug.mp4"
