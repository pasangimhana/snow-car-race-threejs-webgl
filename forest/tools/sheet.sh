#!/bin/sh
# puts our pictures beside the reference: sheet.sh <name> <frame,frame,...> -> shots/<name>_sheet.jpg   (left: reference, right: ours)
S=${REF:-/tmp/north-pole-ref}; n=$1; T=$(mktemp -d); k=0
for f in $(echo $2 | tr , ' '); do g=$(printf %04d $f); ffmpeg -v error -y -ss $(awk "BEGIN{printf \"%.3f\", $f/25+0.005}") -i $S/proxy.mp4 -frames:v 1 -vf scale=720:307 $T/r.png; ffmpeg -v error -y -i $T/r.png -i shots/${n}_$g.jpg -filter_complex "[1]scale=720:307[b];[0][b]hstack" -frames:v 1 $T/$(printf %03d $k).png; k=$((k+1)); done
ffmpeg -v error -y -framerate 1 -i $T/%03d.png -vf "tile=${3:-1}x$(( (k + ${3:-1} - 1) / ${3:-1} ))" -frames:v 1 -q:v 3 shots/${n}_sheet.jpg; rm -r $T; echo shots/${n}_sheet.jpg
