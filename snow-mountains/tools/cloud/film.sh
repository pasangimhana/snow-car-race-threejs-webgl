#!/bin/bash
# the whole film in pieces that are drawn side by side, then joined, with sound: bash tools/cloud/film.sh <out.mp4> [height=360] [drawn width=1280] [quality=1.25] [browsers=2]
set -e; cd "$(dirname "$0")/../.."; . tools/cloud/gpu.env; O=$1 H=${2:-360} W=${3:-1280} Q=${4:-1.25} N=${5:-2}; D=/tmp/pieces_$H; rm -rf $D; mkdir -p $D "$(dirname "$O")"
F=$(node -e "import('./js/cut.js').then(m => console.log(m.FRAMES))"); P=(); for ((i = 0; i < N; i++)); do FROM=$((F * i / N)) TO=$((F * (i + 1) / N)) node tools/export.mjs $D/$i.mp4 $H $W $Q > $D/$i.log 2>&1 & P+=($!); done
for p in "${P[@]}"; do wait $p; done; tail -n 2 $D/*.log
for ((i = 0; i < N; i++)); do echo "file '$D/$i.mp4'"; done > $D/list.txt; ffmpeg -v error -y -f concat -safe 0 -i $D/list.txt -i data/sound27.m4a -map 0:v -map 1:a -c copy -movflags +faststart "$O"
A=$(ffprobe -v error -count_packets -select_streams v -show_entries stream=nb_read_packets -of csv=p=0 "$O"); echo "pictures $A of $F"; [ "$A" = "$F" ]
