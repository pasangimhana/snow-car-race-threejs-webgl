// asks the running stage something: node tools/man_ask.mjs '<async js body, returns text or object>'      (app.stage is there)
import { chromium } from 'playwright-core'
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
try { const g = await b.newPage(); g.on('pageerror', e => console.log('error', String(e).slice(0, 600))); g.on('console', m => ['error'].includes(m.type()) && console.log(m.text().slice(0, 1500))); await g.goto('http://127.0.0.1:5390/render.html?w=320&q=1'); await g.waitForFunction('window.ready', null, { timeout: 90000 })
  const r = await g.evaluate(`(async()=>{const T=await import('three');const s=app.stage;${process.argv[2]}})()`); console.log(typeof r === 'string' ? r : JSON.stringify(r)) } catch (e) { console.log(String(e).slice(0, 800)) } finally { await b.close() }
