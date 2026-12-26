// where the lens is sharp through the film, and whether it ever hops: node tools/focus.mjs [step=6]
import { chromium } from 'playwright-core'
const step = +(process.argv[2] ?? 6), b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] }), g = await b.newPage(); g.on('pageerror', e => console.log(String(e).slice(0, 300)))
await g.goto('http://127.0.0.1:5390/render.html?w=192&q=1&full=1'); await g.waitForFunction('window.ready', null, { timeout: 60000 }); console.log(await g.evaluate(() => Object.keys(window).slice(-12).join(' ')))
const R = []; for (let f = 150; f < 1215; f += step) R.push(await g.evaluate(f => { stage.draw(f, 192, 82); const u = stage.post.dof.uniforms; return [f, +u.uFocus.value.toFixed(2), +u.uAp.value.toFixed(3)] }, f)); await b.close()
console.log(R.filter((_, i) => i % 4 === 0).map(r => r.join(':')).join('  ')); console.log('hops', JSON.stringify(R.filter((r, i) => i && Math.abs(Math.log(r[1] / R[i - 1][1])) > .5).map(r => r.slice(0, 2))))
