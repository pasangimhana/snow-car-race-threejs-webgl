// the clip: play, pause, move through it, and four paints to compare.
import { FPS, KIND, suggested, clamp } from './film.js'; import { LOOK, SKINS } from './stage.js'
export function ui(film, stage) {
  const $ = q => document.querySelector(q), cv = $('#view'), seek = $('#seek'), snd = new Audio('data/sound.m4a'), cut = suggested(film); film.set(cut); stage.look = { ...LOOK, ...cut.look }; stage.quality = 1; stage.level(false); snd.preload = 'auto'
  const N = film.total(), icon = { true: 'M3 1h4v14H3zM9 1h4v14H9z', false: 'M3 1l11 7-11 7z' }, clock = x => `${Math.floor(x / FPS / 60)}:${String(Math.floor(x / FPS % 60)).padStart(2, '0')}`; let f = 0, on = false, dirty = true, last = 0, drawn = -1, cap = 960, slow = 0; seek.max = N - 1
  const size = () => { const w = Math.max(2, Math.round(Math.min(cv.clientWidth * Math.min(devicePixelRatio, 2), cap) / 2) * 2), h = Math.round(w * 9 / 16); if (cv.width !== w || cv.height !== h) { stage.r.setSize(w, h, false); dirty = true } }
  const first = new Audio('data/start.m4a'), lap = new Audio('data/race.m4a'), hush = () => { snd.pause(); first.pause(); lap.pause() }; first.preload = lap.preload = 'auto'      // the opening has a sound of its own
  const sound = () => {
    if (!on || cut.silent) return hush(); const s = film.seg(f), o = s.open, own = s.kind === 'start', tape = s.tape !== undefined, a = own ? first : tape ? lap : snd, t = (tape ? s.tape * FPS + f - s.a : own ? s.from + (f - s.a) * s.rate : o ? o.sound + f - s.a + KIND.end.at : clamp(s.from + (f - s.a) * s.rate, s.from, s.to) + KIND[s.kind].at) / FPS, r = o ? 1 : clamp(s.rate, .1, 8); for (const q of [first, lap, snd]) if (q !== a) q.pause()
    if (Math.abs(a.playbackRate - r) > 1e-3) a.playbackRate = r; if (Math.abs(a.currentTime - t) > .12 && !a.seeking) a.currentTime = t; if (a.paused) a.play().catch(() => { })
  }
  const op = film.segs()[0].open ?? film.segs()[0].credit, card = $('#credit'); card.replaceChildren(...(op?.text ?? []).map(t => Object.assign(document.createElement('span'), { textContent: t })))
  const credit = x => { card.style.opacity = op ? clamp((x + 4) / 12, 0, 1) * clamp((op.black - x) / 12, 0, 1) : 0 }
  const go = x => { f = clamp(x, 0, N - 1); dirty = true }, play = v => { if (v && f >= N - 1.5) f = 0; on = v; slow = 0; last = performance.now(); if (!on) f = Math.floor(f); $('#play path').setAttribute('d', icon[on]); $('#play').setAttribute('aria-label', on ? 'Pause' : 'Play'); sound(); dirty = true }
  const loop = now => {
    requestAnimationFrame(loop); if (document.hidden) { last = now; return } const d = now - last; last = now
    if (on) { f += Math.max(0, Math.min(d, 250)) / 1000 * FPS; if (f >= N - 1) { f = N - 1; play(false) } slow = d > 45 && d < 400 ? slow + 1 : Math.max(0, slow - .5); if (slow > 12 && cap > 560) { cap = 560; slow = 0; size() } }      // a busy computer gets a smaller picture
    const x = Math.floor(f); if (!dirty && x === drawn) return; dirty = false; drawn = x; seek.value = x; $('#time').textContent = `${clock(x)} / ${clock(N)}`; stage.draw(x, cv.width, cv.height); credit(x); sound()
  }
  const dots = Object.entries(SKINS).map(([n, k]) => { const b = document.createElement('button'), i = document.createElement('i'); b.title = k.name; b.setAttribute('aria-label', k.name); i.style.background = `linear-gradient(135deg, ${k.dot[0]} 58%, ${k.dot[1]} 58%)`; b.append(i); b.onclick = () => wear(+n); $('#skins').append(b); return [+n, b] }); let want = 0
  const wear = async n => { want = n; dots.forEach(([k, b]) => b.setAttribute('aria-pressed', k === n)); await stage.wear(n); if (want === n) { stage.look = { ...stage.look, stickers: n }; dirty = true } }; wear(cut.look.stickers)
  $('#play').onclick = cv.onclick = () => play(!on); seek.oninput = () => go(+seek.value)
  addEventListener('keydown', e => { if (e.key === ' ' && e.target.closest?.('#skins')) return; const k = { ' ': () => play(!on), ArrowLeft: () => go(Math.floor(f) - FPS), ArrowRight: () => go(Math.floor(f) + FPS) }[e.key]; if (k && !e.metaKey && !e.ctrlKey) { e.preventDefault(); k() } })
  document.addEventListener('visibilitychange', () => document.hidden ? hush() : sound()); new ResizeObserver(size).observe(cv); cv.addEventListener('webglcontextlost', e => { e.preventDefault(); location.reload() })
  Object.assign(window.app, { snd, first, lap, go, play, wear }); Object.defineProperty(window.app, 'frame', { get: () => f, configurable: true }); size(); for (const q of film.segs()) for (const u of q.kind === 'start' ? [.15, .5, .62, .75, .9, .97] : [.1, .8]) stage.draw(Math.round(q.a + (q.len - 1) * u), cv.width, cv.height)      // everything is on the graphics card before the first picture shows, or it would stop at the drop
  dirty = true; loop(performance.now())
}
