#!/bin/bash
# waits (up to $1 seconds) until nothing else uses the graphics card, then runs the rest of the line
u() { ioreg -r -d 1 -c IOAccelerator | grep -o '"Device Utilization %"=[0-9]*' | head -1 | cut -d= -f2; }
n=0; q=0; while [ $n -lt "$1" ]; do [ "$(u)" -lt 30 ] && q=$((q+1)) || q=0; [ $q -ge 3 ] && break; sleep 1; n=$((n+1)); done; echo "waited $n s, card at $(u)%"; shift; "$@"; echo "card after: $(u)%"
