// pictures of the car's own build-up, a piece the current film does not use: node tools/buildup.mjs 130 200 310      (server on port 5390)
import { chromium } from 'playwright-core'; import { writeFileSync } from 'fs'
const F = process.argv.slice(2).map(Number), b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
try {
  const g = await b.newPage(); g.on('pageerror', e => console.log('error', String(e).slice(0, 200))); await g.goto('http://127.0.0.1:5390/render.html?w=1100&q=1.25'); await g.waitForFunction('window.ready', null, { timeout: 60000 }); await g.evaluate('window.ready')
  await g.evaluate(async () => { const { film25 } = await import('/js/film.js'), c = film25(); app.stage.film.set({ ...c, blocks: [{ id: 'b', name: 'b', kind: 'build', from: 90, to: 538, speed: 1, into: { type: 'cut', frames: 12 }, keys: [] }] }) })
  for (const f of F) { const s = await g.evaluate(async f => { const s = app.stage, c = s.r.domElement; s.draw(f - 90, 1100, 469); const B = await new Promise(r => c.toBlob(r, 'image/jpeg', .92)); return new Promise(r => { const q = new FileReader(); q.onload = () => r(q.result.split(',')[1]); q.readAsDataURL(B) }) }, f); writeFileSync(`shots/bu_${f}.jpg`, Buffer.from(s, 'base64')); console.log(f) }
} catch (e) { console.log(String(e).slice(0, 300)) } finally { await b.close() }
