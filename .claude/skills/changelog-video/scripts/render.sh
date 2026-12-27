#!/bin/bash
# Captures every frame of the video, split across several Chromes.
# Usage: render.sh <video.html> <framesDir> <durationSeconds> [parts=6]
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
page=$1; frames=$2; dur=$3; parts=${4:-6}
mkdir -p "$frames"
find "$frames" -name 'f[0-9]*.png' -delete
pids=()
for ((k = 1; k <= parts; k++)); do
  node "$here/capture.mjs" "$page" "$frames" "$dur" all "$k/$parts" >/dev/null &
  pids+=($!)
done
for pid in "${pids[@]}"; do wait "$pid"; done
want=$(python3 -c "print(round($dur*30))")
got=$(find "$frames" -name 'f[0-9]*.png' | wc -l | tr -d ' ')
echo "frames $got (want $want)"
[ "$got" = "$want" ]
