#!/bin/bash
# at most two test browsers at a time: bash tools/one.sh node tools/shoot.mjs ...   (waits for its turn, at most 8 minutes)
B=/tmp/north-pole-browser.lock; n=0; L=
while [ -z "$L" ]; do for d in "$B" "$B.2"; do if mkdir "$d" 2>/dev/null; then L=$d; break; fi; p=$(cat "$d/pid" 2>/dev/null); if [ -n "$p" ] && ! kill -0 "$p" 2>/dev/null; then rm -f "$d/pid"; rmdir "$d" 2>/dev/null; fi; done
[ -z "$L" ] && { sleep 1; n=$((n+1)); [ $n -gt 480 ] && { echo "still busy"; exit 9; }; }; done
echo $$ > "$L/pid"; trap 'rm -f "$L/pid"; rmdir "$L"' EXIT; "$@"
