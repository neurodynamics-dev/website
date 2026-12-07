#!/bin/bash
# Gera as versões web dos clipes do hero a partir dos masters (hero-<id>-<nome>-vN.mp4).
#   scripts/hero-midia.sh <pasta-dos-masters>
# Saída: media/hero/<id>.mp4 e <id>.webm (vão para o R2, fora do git)
#        hero/posters/<id>.webp       (primeiro quadro, fica no repositório)
set -e
src=${1:?pasta dos masters}
cd "$(dirname "$0")/.."
mkdir -p media/hero hero/posters
for f in "$src"/hero-*.mp4; do
  id=$(basename "$f" | sed -E 's/^hero-([0-9]+[ab]?)-.*/\1/')
  vf="scale=640:360:flags=lanczos,format=yuv420p"
  ffmpeg -loglevel error -y -i "$f" -vf "$vf" -an -c:v libx264 -preset slow -crf 27 -profile:v high \
    -movflags +faststart -g 30 "media/hero/$id.mp4"
  ffmpeg -loglevel error -y -i "$f" -vf "$vf" -an -c:v libvpx-vp9 -b:v 0 -crf 40 -row-mt 1 \
    -deadline good -cpu-used 4 -g 30 "media/hero/$id.webm"
  ffmpeg -loglevel error -y -i "$f" -vf "scale=480:270:flags=lanczos" -frames:v 1 -c:v libwebp -quality 72 \
    "hero/posters/$id.webp"
  echo "$id"
done
