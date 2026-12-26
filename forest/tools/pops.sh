#!/bin/sh
# pictures that differ much more from the one before than their neighbours do (a hop, a flash, something that pops): tools/pops.sh <video> [picture it starts at]
ffmpeg -v error -i "$1" -vf "tblend=all_mode=difference,signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-" -f null - | awk -F= -v a="${2:-0}" '/YAVG/{v[n++]=$2} END{for(i=2;i<n-2;i++){m=(v[i-2]+v[i-1]+v[i+1]+v[i+2])/4; if(v[i]>1.5*m+.35) printf "picture %d: %.2f, neighbours %.2f\n", i+1+a, v[i], m}}'
