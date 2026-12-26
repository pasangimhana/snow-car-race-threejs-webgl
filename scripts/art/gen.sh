#!/bin/sh
# one picture: gen.sh <name> <aspect> "<prompt>" [-r ref ...]  -> art/raw/<name>.jpg
n=$1; a=$2; p=$3; shift 3; T=$(mktemp -d)
flow-tools image "$p" -m nano-banana-3 -a "$a" -o "$T" --json "$@" > "art/raw/$n.json" 2> "art/raw/$n.err" || { echo "$n FAILED"; tail -2 "art/raw/$n.err"; exit 1; }
f=$(find "$T" -type f \( -name "*.jpg" -o -name "*.png" -o -name "*.webp" \) | head -1)
[ -z "$f" ] && { id=$(python3 -I -c "import json,sys; print(json.load(open(sys.argv[1]))['images'][0]['id'])" "art/raw/$n.json"); flow-tools get $id -o "$T" > /dev/null 2>&1; f=$(find "$T" -type f -not -name "*.json" | head -1); }
ffmpeg -v error -y -i "$f" -q:v 2 "art/raw/$n.jpg" && echo "$n ok"; rm -rf "$T"
