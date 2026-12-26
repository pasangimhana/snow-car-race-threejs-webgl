#!/bin/bash
# our own pictures side by side: look.sh <name> <frames> <columns> <out>   (shots/<name>_0000.jpg must be there)
cd "$(dirname "$0")/.."; IFS=, read -ra F <<< "$2"; A=(); for f in "${F[@]}"; do A+=(-i "shots/$1_$(printf %04d "$f").jpg"); done; n=${#F[@]}; S=""; for ((i=0;i<n;i++)); do S+="[$i:v]scale=800:340,setsar=1[v$i];"; done; for ((i=0;i<n;i++)); do S+="[v$i]"; done
ffmpeg -v error -y "${A[@]}" -filter_complex "${S}concat=n=$n:v=1,tile=$3x$(((n+$3-1)/$3)):padding=6" -frames:v 1 -q:v 3 "$4" && echo "$4"
