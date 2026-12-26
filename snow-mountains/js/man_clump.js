// what packed snow breaks into: a dozen clumps, each grown from a rough core and some three hundred smaller ones that cling to it, down to single crumbs, with pits, broken corners, thin edges and the layers of the rolling. Some keep the old outer skin on one side (the side that looks along +z).
// Every flying piece of snow is one of these, turned, stretched and sized by its own numbers. All sizes in parts of the clump's own radius
import { ico, noise, dice } from './man_shape.js'
export const CLUMPS = 14, SKINS = 4, NET = 5, POINTS = 10 * 4 ** NET + 2, ROW = 2048      // the first SKINS of them have skin; POINTS: how many places on each; ROW: width of the picture they are kept in
const { sin, cos, sqrt, abs, max, min, exp, log } = Math, LINES = Math.ceil(POINTS / ROW)
export const TALL = LINES * 2 * CLUMPS      // two bands for each clump: place and openness, normal and (thin + 2 where there is skin)
let NEAR = null
// the neighbours of every place on the net, six at most
const near = (n, F) => { if (NEAR) return NEAR; const L = new Int32Array(n * 6).fill(-1), k = new Uint8Array(n), put = (a, b) => { for (let i = 0; i < k[a]; i++) if (L[a * 6 + i] === b) return; L[a * 6 + k[a]++] = b }; for (const [a, b, c] of F) { put(a, b); put(a, c); put(b, a); put(b, c); put(c, a); put(c, b) } return NEAR = { L, k } }
const melt = (A, n, { L, k }, times) => { let a = A, b = new Float32Array(n); for (let t = 0; t < times; t++) { for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < k[i]; j++) s += a[L[i * 6 + j]]; b[i] = .4 * a[i] + .6 * s / k[i] } if (a === A) { a = b; b = new Float32Array(n) } else [a, b] = [b, a] } return a }
export function clumps() {
  const { V, F } = ico(NET), n = V.length, N = near(n, F), D = new Float32Array(ROW * TALL * 4)
  for (let c = 0; c < CLUMPS; c++) { const r = dice(9001 + c * 577), ball = () => { const z = 1 - 2 * r(), f = r() * 6.2832, q = sqrt(1 - z * z); return [q * cos(f), q * sin(f), z] }, skin = c < SKINS, sc = [1, .74 + .30 * r(), skin ? .46 + .16 * r() : .60 + .36 * r()], o = c * 17.3
    const cuts = Array.from({ length: skin ? 3 : 4 + (c % 3) }, () => { const m = ball(); if (skin && m[2] > .2) m[2] = -m[2]; return [m, .52 + .34 * r()] }), B = []
    // the core with a few rough breaks; then what clings to it, small ones far more often than big ones
    const core = d => { const k = 1 / sqrt((d[0] / sc[0]) ** 2 + (d[1] / sc[1]) ** 2 + (d[2] / sc[2]) ** 2); let t = k * (.84 + .30 * noise(d[0] * 1.5 + o, d[1] * 1.5, d[2] * 1.5) + .20 * noise(d[0] * 3.4, d[1] * 3.4 + o, d[2] * 3.4)); for (const [m, h] of cuts) { const q = d[0] * m[0] + d[1] * m[1] + d[2] * m[2]; if (q > .05) t = min(t, h * (1 + .22 * noise(d[0] * 5 + o, d[1] * 5 + 3, d[2] * 5)) / q) } return t }
    for (let i = 0; i < 330; i++) { const d = ball(), R = min(.30, .034 * (1 - r()) ** -.62), t = core(d) - R * (.15 + .75 * r()); if (skin && d[2] > .35) continue; B.push([d[0] * t, d[1] * t, d[2] * t, R, (d[0] * t) ** 2 + (d[1] * t) ** 2 + (d[2] * t) ** 2 - R * R]) }
    const H = new Float32Array(n), S = new Uint8Array(n)
    for (let i = 0; i < n; i++) { const d = V[i]; let t = core(d); const t0 = t; for (const b of B) { const q = d[0] * b[0] + d[1] * b[1] + d[2] * b[2]; if (q < 0) continue; const h = q * q - b[4]; if (h > 0) { const e = q + sqrt(h); if (e > t) { const u = min(1, (e - t) / .035); t += (e - t) * u } } }
      const p = [d[0] * t, d[1] * t, d[2] * t], g = noise(p[0] * 9 + o, p[1] * 9, p[2] * 9), h = noise(p[0] * 21, p[1] * 21 + o, p[2] * 21), f = noise(p[0] * 46, p[1] * 46, p[2] * 46 + o), lay = p[2] * 5.2 + .8 * noise(p[0] * 2, p[1] * 2, o), saw = lay - Math.floor(lay)
      let cut = 1; if (skin) { const cap = .30 + .05 * noise(p[0] * 2.2 + o, p[1] * 2.2, 4) - .16 * (p[0] * p[0] + p[1] * p[1]); if (d[2] > .02) { const e = cap / d[2]; if (e < t) { t = e; cut = 0 } } }
      if (cut) { t += .040 * g + .034 * h + .024 * f - .13 * max(0, noise(p[0] * 5.5 + 7, p[1] * 5.5 + o, p[2] * 5.5) - .16) - .10 * max(0, h * g * 4 - .12) - .028 * (saw < .2 ? 1 - saw * 5 : saw * .5) } else t += .006 * h + .004 * f
      H[i] = max(t, .20); S[i] = cut ? 0 : 1 }
    // how open each place lies, and how thin: its height against that of its surroundings, near and farther
    const a = melt(H, n, N, 5), b = melt(a.slice(), n, N, 26), P = new Float64Array(n * 3), Q = new Float64Array(n * 3); let vol = 0; for (let i = 0; i < n; i++) vol += H[i] ** 3; const k = 1 / Math.cbrt(vol / n)      // each has the volume of a ball of radius 1
    for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) P[i * 3 + j] = V[i][j] * H[i] * k
    for (const [x, y, z] of F) { const A = x * 3, C = y * 3, E = z * 3, u0 = P[C] - P[A], u1 = P[C + 1] - P[A + 1], u2 = P[C + 2] - P[A + 2], v0 = P[E] - P[A], v1 = P[E + 1] - P[A + 1], v2 = P[E + 2] - P[A + 2], n0 = u1 * v2 - u2 * v1, n1 = u2 * v0 - u0 * v2, n2 = u0 * v1 - u1 * v0; for (const q of [A, C, E]) { Q[q] += n0; Q[q + 1] += n1; Q[q + 2] += n2 } }
    for (let i = 0; i < n; i++) { const l = Math.hypot(Q[i * 3], Q[i * 3 + 1], Q[i * 3 + 2]) || 1, sg = Q[i * 3] * V[i][0] + Q[i * 3 + 1] * V[i][1] + Q[i * 3 + 2] * V[i][2] < 0 ? -1 : 1, e = (c * 2 * LINES * ROW + i) * 4, g = e + LINES * ROW * 4, hol = (a[i] - H[i]) * 5.5 + (b[i] - H[i]) * 2.2; D[e] = P[i * 3]; D[e + 1] = P[i * 3 + 1]; D[e + 2] = P[i * 3 + 2]; D[e + 3] = min(1, max(.22, .90 - hol)); D[g] = Q[i * 3] / l * sg; D[g + 1] = Q[i * 3 + 1] / l * sg; D[g + 2] = Q[i * 3 + 2] / l * sg; D[g + 3] = min(1, max(0, -hol * 1.1 + .05)) + (S[i] ? 2 : 0) } }
  return D }
