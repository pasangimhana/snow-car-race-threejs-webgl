#!/bin/bash
# finds the way Chrome reaches the NVIDIA card here and keeps it in tools/cloud/gpu.env: bash tools/cloud/flags.sh   (stops with an error when only the slow software way works)
cd "$(dirname "$0")/../.."; pgrep -f 'serve.py 5390' >/dev/null || (setsid nohup python3 serve.py 5390 >/tmp/serve.log 2>&1 &); sleep 1
for F in "--use-angle=vulkan --enable-features=Vulkan --disable-vulkan-surface --no-sandbox" "--use-gl=angle --use-angle=gl-egl --no-sandbox" "--use-gl=egl --no-sandbox"; do
  C=$(GPU_FLAGS="$F" node -e "
import('playwright-core').then(async ({ chromium }) => { const b = await chromium.launch({ channel: 'chrome', headless: true, args: [...process.env.GPU_FLAGS.split(' '), '--enable-gpu', '--ignore-gpu-blocklist'] }), g = await b.newPage(); console.log(await g.evaluate(() => { const c = document.createElement('canvas').getContext('webgl2'); if (!c) return 'none'; const e = c.getExtension('WEBGL_debug_renderer_info'); return c.getParameter(e.UNMASKED_RENDERER_WEBGL) })); await b.close() }).catch(e => console.log('fail', String(e).slice(0, 200)))"); echo "$F => $C"
  case "$C" in *NVIDIA*) echo "export GPU_FLAGS='$F' WAIT=400000" > tools/cloud/gpu.env; exit 0;; esac
done; echo "no NVIDIA card reached"; exit 1
