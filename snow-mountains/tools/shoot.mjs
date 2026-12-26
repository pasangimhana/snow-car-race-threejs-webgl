// draws single pictures: node tools/shoot.mjs <frames: 0,25,300 or a:b:step> [name=t] [w=960] [q=1.25] [full=0] [url extras]   -> shots/<name>_<frame>.jpg
import { chromium } from 'playwright-core'
const [, , list, ...rest] = process.argv, O = Object.fromEntries(rest.map(s => s.split(/=(.*)/s).slice(0, 2))), name = O.name ?? 't'
const F = list.includes(':') ? (() => { const [a, b, s = 1] = list.split(':').map(Number), L = []; for (let i = a; i < b; i += s) L.push(i); return L })() : list.split(',').map(Number)
const b = await chromium.launch({ channel: 'chrome', headless: true, args: [...(process.env.GPU_FLAGS?.split(' ') ?? ['--use-angle=metal']), '--enable-gpu', '--ignore-gpu-blocklist', '--disable-gpu-watchdog'] })
const g = await b.newPage(); g.on('console', m => ['error', 'warning'].includes(m.type()) && console.log('page:', m.text().slice(0, 1500))); g.on('pageerror', e => console.log('error:', String(e).slice(0, 800)))
const t = Date.now(); await g.goto(`http://127.0.0.1:${O.port ?? 5390}/render.html?w=${O.w ?? 960}&q=${O.q ?? 1.25}&full=${O.full ?? 0}&${O.url ?? ''}`)
await g.waitForFunction('window.ready || document.querySelector("#load p")', null, { timeout: +(process.env.WAIT ?? 120000) }); const bad = await g.$('#load p'); if (bad) { console.log(await bad.innerText()); await b.close(); process.exit(1) }
console.log(JSON.stringify(await g.evaluate('window.ready')), Date.now() - t, 'ms')
if (O.eval) console.log(JSON.stringify(await g.evaluate(O.eval)))
for (const f of F) console.log(f, JSON.stringify(await g.evaluate(([f, n]) => shot(f, n), [f, name])))
await b.close()
