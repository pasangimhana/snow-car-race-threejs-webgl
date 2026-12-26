// single pictures for looking at: window.shot(frame, name)
import { film25 } from './film.js'; import * as T from 'three'; import { LOOK } from './stage.js'
export async function ui(film, stage) {
  const cut = film25(), cv = stage.r.domElement, Q = new URLSearchParams(location.search), W = +(Q.get('w') ?? 960), H = Math.round(W * 1636 / 3840), full = Q.get('full') === '1'; film.set(cut); stage.look = { ...LOOK, ...cut.look }; stage.level(full); stage.quality = +(Q.get('q') ?? 1.25); stage.r.setSize(W, H, false)
  const gl = stage.r.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info')
  window.ready = (async () => { await stage.wear(cut.look.stickers); stage.draw(100, W, H); await stage.dials?.ready; if (full) await stage.world.plants.more(); return { card: gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER), n: film.total(), error: gl.getError() } })()
  window.stage = stage; window.look = (pos, aim, fov) => { stage.override = pos ? { pos: new T.Vector3(...pos), aim: new T.Vector3(...aim), fov } : null }
  window.shot = async (f, name = 't') => { const t = performance.now(); stage.draw(f, W, H); const b = await new Promise(r => cv.toBlob(r, 'image/jpeg', .93)); await fetch(`/shot/${name}_${String(f).padStart(4, '0')}.jpg`, { method: 'POST', body: b }); return [Math.round(performance.now() - t), gl.getError(), stage.stats?.tris] }
}
