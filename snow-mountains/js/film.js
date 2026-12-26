// the film as numbers: which picture stands at which place, where everything is, where the lens looks
import * as T from 'three'; import * as CUT from './cut.js'; import { line } from './keys.js'; import { T as START, TEXT, camera as opening, clamp, fade, lerp } from './start.js'
// the film's own pieces: kind, first and last frame in that piece's own numbers (the same ones the shaping scripts use), and where its pictures lie in the finished film
export const KIND = { cut: { lo: 0, hi: CUT.FRAMES - 1, at: 0, name: 'Film' }, start: { lo: START.DARK, hi: START.END, at: 0, name: 'Opening' }, race: { lo: 0, hi: 419, at: 580, name: 'Race' }, rewind: { lo: 1, hi: 56, at: 74, name: 'Rewind' }, build: { lo: 90, hi: 538, at: 41, name: 'Build-up' }, end: { lo: 1, hi: 403, at: 999, name: 'Ending' }, reel: { lo: 0, hi: 1e5, at: 0, name: 'Reel' } }
const B = (id, name, kind, from, to) => ({ id, name, kind, from, to, speed: 1, into: { type: 'cut', frames: 12 }, keys: [] })
export const today = () => ({ v: 2, soft: 40, look: {}, blocks: [B('hook', 'Hook', 'race', 150, 224), B('rewind', 'Rewind', 'rewind', 1, 56), B('build', 'Skeleton build-up', 'build', 90, 538), B('race', 'Race', 'race', 0, 419), B('grey', 'Grey freeze', 'end', 1, 237), B('sunset', 'Sunset', 'end', 238, 403)] })
// a tighter cut to compare with: black with the credit, the driver in grey, colour, the car comes together round them, the race is cut between inside and outside
export const DUSK = 18      // degrees the evening sky is turned, so that the sun stands where the road leads (SUN in tools/reel.py)
export const CHOSEN = 10      // the design on the car, see SKINS in stage.js
export const film25 = () => ({ v: 2, soft: 40, silent: true, look: { stickers: CHOSEN }, blocks: [B('film', 'Film', 'cut', 0, CUT.FRAMES - 1)] })
export const suggested = film => {
  const c = film.M.cam, key = (t, pos, aim, fov) => ({ t, d: [...pos.map((v, i) => +(v - c.pos[i]).toFixed(5)), ...aim.map((v, i) => +(v - c.look[i]).toFixed(5)), +Math.log(fov / c.hfov).toFixed(5)] }), S = (o, speed, keys) => ({ ...o, speed: speed ?? 1, keys: keys ?? [] })
  return { v: 2, soft: 40, silent: true, look: { stickers: CHOSEN }, blocks: [
    B('start', 'Seat, driver, car, drop', 'start', START.DARK, START.END),
    // everything after the landing is one table of pictures, made by tools/reel.py
    B('ride', 'Race, beside the car, then inside', 'reel', ...film.M.reel.ride), B('duel', 'The try, clay, colour, sunset', 'reel', ...film.M.reel.duel)] }
}
export const count = b => Math.max(2, Math.round((b.to - b.from + 1) / b.speed)), finished = (kind, t) => clamp(Math.round(t), KIND[kind].lo, KIND[kind].hi) + KIND[kind].at
export { clamp, fade, lerp }; export const FPS = 30
export const ease = x => { x = clamp(x, 0, 1); const a = clamp(x / .74, 0, 1), b = clamp((x - .74) / .26, 0, 1); return 1 - (a * a * (3 - 2 * a) * .35 + (1 - (1 - a) ** 3) * .65) + .022 * Math.sin(Math.PI * b) ** 2 * (1 - b) }
export const front = x => { const a = clamp(x / .6, 0, 1); return a * a * (3 - 2 * a) * .5 + a * .5 }, grow = x => { x = clamp(x, 0, 1); return 1 - (1 - x) ** 2 * (1 + x * .6) }
export class Film {
  constructor(M) { this.M = M; this.A = Object.fromEntries(Object.entries(M.a).map(([k, r]) => [k, M.get(r)])); this.edit = null }
  // one picture of the reel: race time, the light's clock, how far outside (exposure), outer body on, exposure, then the lens
  reel(t) { return this.at('reel', t, this.M.reel.w, []) }
  set(edit) { this.edit = edit; let a = 0; this._s = edit.blocks.map(b => { const len = count(b), r = { ...b, b, a, len, rate: (b.to - b.from) / (len - 1) }; a += len; return r }); this._n = a
    this._s.forEach((s, i, S) => { if (i && S[i - 1].kind === s.kind && S[i - 1].to + 1 === s.from) { s.run = S[i - 1].run; s.run.push(...s.keys) } else s.run = [...s.keys] }); this._s.forEach((s, i, S) => { s.near = s.kind !== 'rewind' ? null : { race: S.slice(0, i).findLast(q => q.kind === 'race')?.run ?? [], build: S.slice(i).find(q => q.kind === 'build')?.run ?? [] } }) }      // pieces that follow on share their camera keys; the rewind shows the pictures of its neighbours
  segs() { return this._s }
  total() { return this._n }
  seg(f) { return this._s.find(q => f < q.a + q.len) ?? this._s.at(-1) }
  // frame x of a block, in that piece's own numbers
  spot(s, x) {
    x = clamp(x, KIND[s.kind].lo, s.far ?? KIND[s.kind].hi); if (s.kind !== 'rewind') return { seg: s, part: s.kind, t: x, x, keys: s.run }
    const w = this.A.rewind, i = Math.floor(x), p = lerp(w[Math.min(i, w.length - 1)], w[Math.min(i + 1, w.length - 1)], x - i); return p >= 449 ? { seg: s, part: 'race', t: p - 449, x, back: 1, keys: s.near.race } : { seg: s, part: 'build', t: Math.min(p, 448) + 90, x, back: 1, keys: s.near.build }
  }
  // place(frame of the edited film): block, part 'race' | 'build' | 'end', time in it; gain: a dip to black; over: the picture that fades out over it, w: how much of the new one shows
  place(f) {
    f = clamp(f, 0, this._n - 1); const s = this.seg(f), S = this._s, k = S.indexOf(s), i = f - s.a, p = this.spot(s, s.from + i * s.rate), n = S[k + 1], half = q => Math.min(Math.floor(q.into.frames / 2), Math.floor(q.len / 2)); p.gain = 1; p.w = 1
    if (s.open) { const o = s.open, u = i - o.black; p.gain = fade(u, 0, o.up); p.colour = clamp((u - o.up - o.grey) / o.colour, 0, 1) }      // an opening: black, the picture comes up in grey, then the colour runs through it
    if (s.kind === 'start') p.gain = fade(p.t, START.DARK, START.LIGHT)
    if (k && s.into.type === 'black' && i < half(s)) p.gain = (i + 1) / (half(s) + 1); if (n?.into.type === 'black') { const j = s.len - 1 - i; if (j < half(n)) p.gain = Math.min(p.gain, (j + 1) / (half(n) + 1)) }
    if (k && s.into.type === 'dissolve') { const m = Math.min(s.into.frames, s.len - 1); if (i < m) { const q = S[k - 1]; p.w = (i + 1) / (m + 1); p.over = this.spot(q, q.to + (i + 1) * q.rate) } }
    return p
  }
  before(p, back) { if (p.part === 'cut') return { ...p, t: p.t - back * 1.3, from: p.from ?? p.t }; return this.spot(p.seg, p.x - back * p.seg.rate) }
  runup(film) { const a = this.M.runup[0] - 539, b = this.M.runup[1] - 539, f = film - 539, x = clamp((f - a) / (b - a), 0, 1); return f >= b ? f : b - (b - a) * (.5 - (x ** 3 - x ** 4 / 2)) }
  sceneTime(e) { const x = Math.max(e - this.M.end.GO, 0); return this.M.end.Q + (x < 8 ? x * x / 16 : x - 4) }
  at(k, t, w, out) { const a = this.A[k]; if (w === 1 && a.length === 1400 && t > 1398) { if (k === 's' || k.startsWith('spin')) return a[1398] + (t - 1398) * (a[1398] - a[1388]) / 10; if (k === 'wheel') return line([[1398, a[1398]], [1420, -.68], [1450, -.50], [1475, -.18], [1500, -.1]], t)[0] }
    const n = a.length / w, i0 = clamp(Math.floor(t), 0, n - 1), i1 = Math.min(i0 + 1, n - 1), u = clamp(t - i0, 0, 1); if (w === 1) return lerp(a[i0], a[i1], u); for (let k = 0; k < w; k++) out[k] = lerp(a[i0 * w + k], a[i1 * w + k], u); return out }
  // a body's place at a time of the race. In places both cars drive beside the recorded line (aside in js/cut.js); on the second lap ours also points where it goes
  mat(k, t, M) { if (t > 1288 && this.far && k !== 'rewind') { if (k === 'car') { const A = this.far(t, new T.Matrix4()), j = fade(t, 1288, 1312); return M.copy(j < 1 ? this.mix(this.mat0(k, t, new T.Matrix4()), A, j) : A) } t = Math.min(t, 1318) } return this.mat0(k, t, M) }      // the recording ends at 1318 (far() in js/stage.js)
  mat0(k, t, M) { const q = this.at(k, t + this.M.PRE, 12, this._q ??= new Float64Array(12)); if ((t > 398 && t < 620 || t > 700) && k !== 'rewind') { const d = CUT.aside(t); if (d) { const e = this.at('car', t + this.M.PRE, 12, this._e ??= new Float64Array(12)), x = e[0], y = e[4], l = Math.hypot(x, y); q[3] += x / l * d; q[7] += y / l * d; if (k === 'car' && t > 706) { const a = Math.atan((CUT.aside(t - 3) - CUT.aside(t + 3)) / 6.6), c = Math.cos(a), s = Math.sin(a); for (const i of [0, 1, 2]) { const u = q[i], v = q[4 + i]; q[i] = c * u - s * v; q[4 + i] = s * u + c * v } } } } return M.set(q[0], q[1], q[2], q[3], q[4], q[5], q[6], q[7], q[8], q[9], q[10], q[11], 0, 0, 0, 1) }
  // the film's own camera at a place, in car space (race, build) or world space (end): position, aim, up, field of view
  base(p) {
    const M = this.M, c = M.cam, o = { pos: new T.Vector3(), aim: new T.Vector3(), roll: 0, fov: c.hfov, shake: [0, 0, 0] }, q = new Float64Array(7)
    if (p.part === 'cut') { const s = CUT.at(p.t, p.from); o.pos.fromArray(s.pos); o.aim.fromArray(s.aim); o.fov = s.fov; o.shake = s.wob; if (s.up) o.up = new T.Vector3(...s.up).normalize() }
    else if (p.part === 'start') { const s = opening(p.t); o.pos.fromArray(s.pos); o.aim.fromArray(s.aim); o.fov = s.fov; o.shake = s.shake }
    else if (p.part === 'reel') { const r = this.reel(p.t); o.pos.set(r[5], r[6], r[7]); o.aim.set(r[8], r[9], r[10]); o.up = new T.Vector3(r[11], r[12], r[13]).normalize(); o.fov = r[14]; this.at('shake', r[0], 3, o.shake); o.shake = o.shake.map(v => v * r[15]) }
    else if (p.part === 'race') { o.pos.fromArray(c.pos); o.aim.fromArray(c.look); this.at('shake', p.t, 3, o.shake) }
    else { this.at(p.part === 'build' ? 'build' : 'end', p.t, 7, q); o.pos.set(q[0], q[1], q[2]); o.aim.set(q[3], q[4], q[5]); o.fov = q[6]; if (p.part === 'build') { const x = fade(p.t, ...M.runup), a = this.at('shake', 0, 3, []), b = this.at('shake', 539 - p.t, 3, []); o.shake = a.map((v, i) => (2 * v - b[i]) * x) } }
    return o
  }
  // keys the user set: how far each view is from the film's own; between two keys it moves softly, before the first and after the last it returns within `soft` frames
  shift(K, t) { if (!K.length) return null; const soft = this.edit.soft ?? 40, z = [0, 0, 0, 0, 0, 0, 0], L = [{ t: K[0].t - soft, d: z }, ...K, { t: K.at(-1).t + soft, d: z }]; if (t <= L[0].t || t >= L.at(-1).t) return null; const i = L.findIndex(k => k.t > t) - 1, a = L[i], b = L[i + 1], u = fade(t, a.t, b.t); return a.d.map((v, k) => lerp(v, b.d[k], u)) }
  camera(p) { const o = this.base(p), d = this.shift(p.keys ?? [], p.t); if (d) { o.pos.x += d[0]; o.pos.y += d[1]; o.pos.z += d[2]; o.aim.x += d[3]; o.aim.y += d[4]; o.aim.z += d[5]; o.fov *= Math.exp(d[6]) } return o }
}
