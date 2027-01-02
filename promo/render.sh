#!/usr/bin/env bash
# Renders both videos to out/, and a smaller copy of each for WhatsApp. Run it in `nix develop .#promo`.
set -euo pipefail
cd "$(dirname "$0")"
cargo build --release
mkdir -p out
for name in wide tall; do
  # A Mac that falls asleep here drops frames, so keep it awake and count them.
  caffeinate -is "target/release/$name" render -o "out/laris-manis-$name.mp4"
  frames=$(ffprobe -v error -select_streams v -show_entries stream=nb_frames -of csv=p=0 "out/laris-manis-$name.mp4")
  [ "$frames" = 3375 ] || { echo "$name has $frames frames, not 3375" >&2; exit 1; }
  caffeinate -is ffmpeg -y -v error -i "out/laris-manis-$name.mp4" -vf "scale=iw*2/3:-2" -c:v libx264 -crf 23 \
    -c:a copy -movflags +faststart "out/laris-manis-$name-small.mp4"
done
