#!/bin/bash
# makes a rented Linux machine with an NVIDIA card ready to draw the film: bash tools/cloud/setup.sh   (Ubuntu, as root, in the project's folder)
set -e; export DEBIAN_FRONTEND=noninteractive
apt-get update -qq; apt-get install -y -qq ffmpeg curl python3 xz-utils libegl1 libgles2 libvulkan1 vulkan-tools >/dev/null
command -v google-chrome >/dev/null || { curl -sL -o /tmp/chrome.deb https://dl.google.com/linux/direct/google-chrome-stable_current_amd64.deb; apt-get install -y -qq /tmp/chrome.deb >/dev/null; }
[ "$(node -v 2>/dev/null | tr -dc 0-9. | cut -d. -f1)" -ge 20 ] 2>/dev/null || { curl -fsSL https://deb.nodesource.com/setup_22.x | bash - >/dev/null; apt-get install -y -qq nodejs >/dev/null; }
mkdir -p node_modules; npm i --no-save --silent playwright-core@1.66.1 three@0.172.0
google-chrome --version; node -v; nvidia-smi --query-gpu=name,driver_version,memory.total --format=csv,noheader
