#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p ../scenes
for id in consent payload match-gmail match-company match-none mechanism; do
  npx remotion render src/index.ts "$id" "../scenes/$id.mp4" --codec h264 --pixel-format yuv420p --muted --color-space bt709 --browser-executable /run/current-system/sw/bin/google-chrome "$@"
done
