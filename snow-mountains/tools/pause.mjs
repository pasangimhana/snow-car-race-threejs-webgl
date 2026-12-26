// a storyboard of the pause: the cars in clay while the land is built round them. Changes nothing in the film; server on port 5390
import { chromium } from 'playwright-core'; import { writeFileSync } from 'fs'
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
try {
  const g = await b.newPage(); g.on('pageerror', e => console.log('error', String(e).slice(0, 200))); await g.goto('http://127.0.0.1:5390/render.html?w=1280&q=1.25'); await g.waitForFunction('window.ready', null, { timeout: 60000 }); await g.evaluate('window.ready')
  await g.evaluate(async () => {
    const C = await import('/js/cut.js'), lap = C.SHOTS[0], was = lap.f; window.board = {}; lap.f = (t, u) => ({ ...was(t, u), wave: undefined, ...window.board })
    for (const q of app.stage.cars.items) if (q.mat.uniforms?.uScan) q.mat.uniforms.uScan = { value: q.mat.uniforms.uScan.value.clone().set(0, 0, 0, 0) }      // the cars stay solid while the land is only lines
    window.look([-6.8, 14.5, 3.3], [1.2, 0, .9], 58) })
  const far = 1e5, clay = { wave: { c: [0, 0, .5], w: 2, K: [0, 1], glow: 0 } }, land = (draw, lay, scan) => ({ ...clay, scanOn: true, draw, lay, scan })
  const P = [{}, clay, land([0, 0, 0, 0], [400, 0], 0), land([400, 400, 400, 400], [900, 0], 0), land([far, far, far, far], [far, 110], 0), land([far, far, far, far], [far, far], 45)]
  for (const [i, o] of P.entries()) { const s = await g.evaluate(async o => { window.board = o; const s = app.stage, c = s.r.domElement; s.draw(400, 1280, 545); const B = await new Promise(r => c.toBlob(r, 'image/jpeg', .92)); return new Promise(r => { const q = new FileReader(); q.onload = () => r(q.result.split(',')[1]); q.readAsDataURL(B) }) }, o); writeFileSync(`shots/pause_${i}.jpg`, Buffer.from(s, 'base64')); console.log(i) }
} catch (e) { console.log(String(e).slice(0, 400)) } finally { await b.close() }
