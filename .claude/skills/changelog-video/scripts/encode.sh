#!/bin/bash
# Bakes the poster into frame 0, encodes video.mp4 and checks its frame count.
# Usage: encode.sh <outDir> <durationSeconds> <posterSeconds>
# Expects <outDir>/work/frames/f0000.png … and <outDir>/work/music.wav.
# Writes <outDir>/video.mp4 and <outDir>/poster.jpg.
set -euo pipefail
out=$1; dur=$2; posterT=$3
work="$out/work"
posterFrame=$(printf 'f%04d.png' "$(python3 -c "print(round($posterT*30))")")
cp "$work/frames/$posterFrame" "$work/poster.png"
ffmpeg -loglevel error -y -i "$work/poster.png" -q:v 2 "$out/poster.jpg"
cp "$work/poster.png" "$work/frames/f0000.png"
ffmpeg -loglevel error -y -framerate 30 -i "$work/frames/f%04d.png" -i "$work/music.wav" \
  -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart -shortest "$out/video.mp4"
want=$(python3 -c "print(round($dur*30))")
got=$(ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=nb_read_frames -of csv=p=0 "$out/video.mp4")
len=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$out/video.mp4")
echo "frames $got (want $want), duration $len s"
[ "$got" = "$want" ] || { echo "FRAME COUNT MISMATCH" >&2; exit 1; }
