// the shot list, 25 pictures a second. at(f) says, for one picture, where the race stands, where the lens is and what is done to the picture.
// Each shot is written in the seconds of the reference film (t); PACE says how fast those seconds go by, so a shot can be given more time without rewriting it. u is real seconds since the shot began.
// Places are in metres: space 'own' (our car: x right, y ahead, z up), 'red' (the rival), 'world', or a number (our car as it stood at that time of the race, so the lens stands still on the land).
import { clamp, lerp, fade, line } from './keys.js'; import { shift, drive } from './duel.js'; import { close, seat, LONGER, PULLS, SLOW } from './shifts.js'; import { finale, LAST, OPEN } from './finale.js'
export const FPS = 25, ASPECT = 3840 / 1636
export { fade, line }
const cam = v => ({ pos: v.slice(0, 3), aim: v.slice(3, 6), fov: v[6] }), SEAT = [.347, -.82, .954, -.31, .265, .669, 109]
const wob = (t, a, s = 1) => [Math.sin(t * 7.1 * s) * .6 + Math.sin(t * 17.3 * s + 1) * .3 + Math.sin(t * 31 * s + 4) * .15, Math.sin(t * 8.3 * s + 2) * .6 + Math.sin(t * 19.1 * s + 3) * .3 + Math.sin(t * 37 * s) * .15, Math.sin(t * 5.9 * s + 5) * .5].map(v => v * a)
// ---------- the race's clock (30 a second) for each stretch of the film, and the rival's own line: metres to the right, metres ahead, how far it is turned (degrees, + is left)
// where the recorded line runs too far to the left for the rival to reach the snow, both cars drive this much further right
export const aside = r => r > 690 ? shift(r) : line([[398, 0], [430, 2.2], [460, 3.6], [480, 3.7], [500, 3.6], [515, 2.9], [540, .7], [560, -.9], [590, -1.5], [619, -1.5]], r)[0]
// the gear changes: when each is pulled (seconds of the film). grip: how far the fingers have left the rim for the blade, how far the right blade is pulled, and the left one
export { PULLS }
const grip = t => { let r = 0, q = 0; for (const p of PULLS) { const x = p + (t - p) / SLOW; q = Math.max(q, fade(x, p - .12, p) * (1 - fade(x, p + .10, p + .32))); } r = fade(t, .5, 1.4) * (1 - fade(t, 7.5, 8.5));      // they lie on the blade all the while the lens is near
  return [r, q, 0] }
// how each shot spends its time: [real seconds since the cut, second of the reference]. Even steps play at full speed; fewer reference seconds per real second is slower
// the film in one piece (u: seconds): the drive (js/duel.js) and its end (js/finale.js)
export const PACE = { lap: [[0, 0], [OPEN + LAST + LONGER, OPEN + LAST + LONGER]], credit: [[0, 0], [4.4, 2.32]] }
// through the keys without ever running back; at both ends it goes on at the speed it has there
export const warp = (K, u) => { const n = K.length - 1, d = i => (K[i + 1][1] - K[i][1]) / (K[i + 1][0] - K[i][0]), m = i => i === 0 ? d(0) : i === n ? d(n - 1) : 2 * d(i - 1) * d(i) / (d(i - 1) + d(i)); if (u <= 0) return K[0][1] + u * m(0); if (u >= K[n][0]) return K[n][1] + (u - K[n][0]) * m(n); let i = 0; while (K[i + 1][0] < u) i++; const h = K[i + 1][0] - K[i][0], x = (u - K[i][0]) / h, y = x * x, z = y * x; return (2 * z - 3 * y + 1) * K[i][1] + (z - 2 * y + x) * h * m(i) + (3 * y - 2 * z) * K[i + 1][1] + (z - y) * h * m(i + 1) }
const S = []; const shot = (a, b, name, f) => { const K = PACE[name], at = S.at(-1)?.b ?? 0; S.push({ a: at, b: at + Math.round(K.at(-1)[0] * FPS), name, f, K }) }
shot(0, OPEN + LAST + LONGER, 'lap', (_, u) => { const s = seat(u); return s < OPEN ? close(u, drive(s)) : finale(s - OPEN) })
const CREDIT = 'Made with Three.js by Claude Opus 5.6'
shot(0, 2.32, 'credit', t => ({ race: 100, space: 'own', ...cam(SEAT), io: 0, out: false, black: true, caption: [CREDIT, fade(t, .28, .78) * (1 - fade(t, 1.68, 2.18)), 'mid'] }))
export const FRAMES = S.at(-1).b
export const SHOTS = S
export const shotAt = f => S.find(s => f < s.b) ?? S.at(-1)
// f may lie between two pictures; from: the picture whose shot counts (the lens is never asked where it was before the cut)
export const at = (f, from = f) => { const s = shotAt(Math.floor(from + 1e-6)), u = (clamp(f, s.a, s.b) - s.a) / FPS, t = warp(s.K, u); const o = s.f(t, u); return { grip: grip(s.a / FPS + u), io: 0, out: false, shake: 0, gain: 1, rival: null, ...o, t, name: s.name, wob: wob(f / FPS, o.shake ? .0011 * o.shake : 0) } }
// the picture at which a shot has come to a second of the reference
export const frameOf = (name, t) => { const s = S.find(q => q.name === name); let f = s.a; while (f < s.b - 1 && warp(s.K, (f - s.a) / FPS) < t) f++; return f }
