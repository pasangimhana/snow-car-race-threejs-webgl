// the road as the things beside it need it: places given in metres along it, metres beside it and metres up. The same numbers for the page and for the graphics card (uLine), and herds: many copies of one body, each drawn as fine as its distance asks for
import * as T from 'three'; import { COMMON } from './glsl.js'; import { FROM, TO, RAIL, TAR, edge } from './ridge_base.js'
export const STEP = .5, POLE = 6.35      // a place every half metre; where the poles on the left stand
export class Line {
  constructor(way) {
    const S1 = way.rows.at(-1).s, S0 = way.rows[0].s, n = this.n = Math.floor((S1 - S0) / STEP) + 1, d = this.d = new Float32Array(n * 4 * 5); this.from = S0; const at = (s, x) => way.at(Math.min(S1 - .01, Math.max(S0, s)), x)
    const raw = [-1, 1].map(q => Array.from({ length: n }, (_, i) => at(S0 + i * STEP, q * TAR))), dir = raw[0].map((a, i) => { const b = raw[1][i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l] })
    const soft = (A, r) => A.map((_, i) => { let w = 0, o = [0, 0, 0]; for (let k = -r; k <= r; k++) { const q = A[Math.min(n - 1, Math.max(0, i + k))], e = i + k < 0 || i + k >= n ? 0 : Math.exp(-4 * (k / r) ** 2); w += e; for (let c = 0; c < 3; c++) o[c] += (q[c] ?? 0) * e } return o.map(v => v / w) })
    const line = (k, x) => soft(raw[k].map((p, i) => { const q = k ? 1 : -1, e = Math.abs(x) - TAR; return [p[0] + dir[i][0] * q * e, p[1] + dir[i][1] * q * e, p[2]] }), 9)
    const put = (row, A, w) => A.forEach((p, i) => { const o = (row * n + i) * 4; d[o] = p[0]; d[o + 1] = p[1]; d[o + 2] = p[2]; d[o + 3] = w ? w[i] : 0 }); put(0, raw[0], dir.map(q => q[0])); put(1, raw[1], dir.map(q => q[1])); put(2, dir.map(q => [q[0], q[1], 0])); put(3, line(0, -POLE)); put(4, line(1, RAIL))
    const t = this.tex = new T.DataTexture(d, n, 5, T.RGBAFormat, T.FloatType); t.needsUpdate = true; this.u = { uLine: { value: t }, uLineS: { value: new T.Vector2(S0, 1 / STEP) } } }
  // row 0 and 1: the tar's edges, 2: to the right, 3 and 4: the quiet lines of the poles and the rail
  get(row, s) { const x = Math.min(this.n - 1.001, Math.max(0, (s - this.from) / STEP)), i = Math.floor(x), f = x - i, o = (row * this.n + i) * 4; return [0, 1, 2].map(c => this.d[o + c] * (1 - f) + this.d[o + 4 + c] * f) }
  at(s, x) { const e = this.get(x < 0 ? 0 : 1, s), r = this.get(2, s), k = Math.abs(x) - TAR; return [e[0] + r[0] * Math.sign(x) * k, e[1] + r[1] * Math.sign(x) * k, e[2]] }
}
export const LINE = /* glsl */`
uniform highp sampler2D uLine; uniform vec2 uLineS;
vec3 lineAt(int row, float s) { float x = clamp((s - uLineS.x) * uLineS.y, 0., float(textureSize(uLine, 0).x) - 1.001), i = floor(x); return mix(texelFetch(uLine, ivec2(int(i), row), 0).xyz, texelFetch(uLine, ivec2(int(i) + 1, row), 0).xyz, x - i); }
// beside the tar: metres along, metres to the right of the middle, metres above the tar's edge
void frame(float s, float x, out vec3 p, out vec3 al, out vec3 ri) { int k = x < 0. ? 0 : 1; vec3 e = lineAt(k, s), r = lineAt(2, s); ri = normalize(vec3(r.xy, 0.)); al = vec3(-ri.y, ri.x, 0.); vec3 f = lineAt(k, s + .5) - lineAt(k, s - .5); al = normalize(vec3(al.xy, f.z / max(length(f.xy), .01))); p = e + ri * sign(x) * (abs(x) - ${TAR.toFixed(2)}); }
`
export const VCOMMON = COMMON.replace('ign(gl_FragCoord.xy)', 'fract(dot(p, vec3(17.13, 31.7, 23.9)))')
// planes of what a matrix sees
const planes = M => { const o = []; for (let i = 0; i < 6; i++) { const s = i & 1 ? -1 : 1, r = i >> 1, a = M[3] + s * M[r], b = M[7] + s * M[4 + r], c = M[11] + s * M[8 + r], d = M[15] + s * M[12 + r], l = Math.hypot(a, b, c); o.push(a / l, b / l, c / l, d / l) } return o }
export class Herd {
  // levels: [{ g: geometry, to: used up to so many metres }], list: [{ at: [x, y, z], r: its size, a: 4 numbers, b: 4 numbers, to: seen up to }]
  constructor(S, items, levels, list, mat, dep, order = 4, shade = 1) { this.S = S; this.shade = shade; const G = new Map(); for (const q of list) { const c = Math.floor(q.at[0] / 9) + ',' + Math.floor(q.at[1] / 9); G.has(c) ? G.get(c).push(q) : G.set(c, [q]) } this.C = [...G.values()].map(L => { const m = [0, 1, 2].map(i => L.reduce((a, q) => a + q.at[i], 0) / L.length); return { list: L, at: m, r: Math.max(...L.map(q => Math.hypot(q.at[0] - m[0], q.at[1] - m[1], q.at[2] - m[2]) + q.r)), to: L.every(q => q.to) ? Math.max(...L.map(q => q.to)) : 0 } })
     this.L = levels.map(l => { const g = new T.InstancedBufferGeometry(); g.index = l.g.index; g.attributes = { ...l.g.attributes }; const a = new Float32Array(list.length * 8), ib = new T.InstancedInterleavedBuffer(a, 8); ib.setUsage(T.DynamicDrawUsage); g.setAttribute('iA', new T.InterleavedBufferAttribute(ib, 4, 0)); g.setAttribute('iB', new T.InterleavedBufferAttribute(ib, 4, 4)); g.instanceCount = 0; const mesh = new T.Mesh(g, mat); mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.renderOrder = order; S.scene.add(mesh); items.push({ mesh, mat, dep }); return { g, a, ib, to: l.to, n: 0 } }) }
  prepare(shadow, k) { const S = this.S, e = S.u.uEye.value, P = planes((shadow ? S.shVP : S.u.uVP).value.elements), in_ = (x, y, z, r) => { for (let i = 0; i < 24; i += 4) if (P[i] * x + P[i + 1] * y + P[i + 2] * z + P[i + 3] < -r) return false; return true }; for (const l of this.L) l.n = 0
    for (const c of this.C) { const D = Math.hypot(c.at[0] - e.x, c.at[1] - e.y, c.at[2] - e.z) - c.r; if (c.to && D > c.to * k || !in_(c.at[0], c.at[1], c.at[2], c.r)) continue
      for (const q of c.list) { const [x, y, z] = q.at, d = Math.hypot(x - e.x, y - e.y, z - e.z) - q.r * .8; if (q.to && (d > q.to * k || shadow && q.a[2] < .035 && q.to < 90 && d > 9) || c.list.length > 1 && !in_(x, y, z, q.r)) continue
        let j = 0; while (j < this.L.length - 1 && d > this.L[j].to * k) j++; if (shadow) j = Math.max(j, Math.min(this.shade, this.L.length - 1)); const l = this.L[j], o = l.n++ * 8; for (let i = 0; i < 4; i++) { l.a[o + i] = q.a[i]; l.a[o + 4 + i] = q.b[i] } } }
    for (const l of this.L) { l.g.instanceCount = l.n; if (l.n) { l.ib.clearUpdateRanges(); l.ib.addUpdateRange(0, l.n * 8); l.ib.needsUpdate = true } } }
}
export const dice = s => () => (s = (s * 16807) % 2147483647) / 2147483647
