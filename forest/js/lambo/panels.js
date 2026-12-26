// the Lamborghini's skin: every panel is a spline surface over a flat plane (control heights in data/lambo.json) inside its own border, or a ruled strip between two rails; edges at the shut lines are rolled in
import { TAU, sub, plus, mul, dot, cross, unit, range, flip, mirror, inside, area, delaunay } from './kit.js'
const R = .0009, ROW = .0025, three = (a, k) => range(a.length / 3, i => [a[i * 3] / k, a[i * 3 + 1] / k, a[i * 3 + 2] / k])
const near = (P, c) => { const M = new Map(), k = (a, b) => a * 100003 + b, put = p => { const i = k(Math.floor(p[0] / c), Math.floor(p[1] / c)); M.has(i) ? M.get(i).push(p) : M.set(i, [p]) }; P.forEach(put); return { put, free(p, r) { const a = Math.floor(p[0] / c), b = Math.floor(p[1] / c); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const q of M.get(k(a + i, b + j)) ?? []) if ((q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 < r * r) return false; return true } } }
const frame = q => { const w = unit(q.w), a = q.sym ? [1, 0, 0] : unit(cross(Math.abs(w[1]) < .9 ? [0, 1, 0] : [0, 0, 1], w)); return [a, cross(w, a), w] }
// height and slope of a panel's spline at x, y
export function height(q, x, y) {
  const u = (x - q.lo[0]) / q.g, v = (y - q.lo[1]) / q.g, i = Math.max(0, Math.min(q.nx - 4, Math.floor(u))), j = Math.max(0, Math.min(q.ny - 4, Math.floor(v))), B = t => [(1 - t) ** 3 / 6, (3 * t ** 3 - 6 * t * t + 4) / 6, (-3 * t ** 3 + 3 * t * t + 3 * t + 1) / 6, t ** 3 / 6], D = t => [-((1 - t) ** 2) / 2, (9 * t * t - 12 * t) / 6, (-9 * t * t + 6 * t + 3) / 6, t * t / 2], a = B(u - i), b = B(v - j), c = D(u - i), d = D(v - j)
  let h = 0, hx = 0, hy = 0; for (let m = 0; m < 4; m++) for (let n = 0; n < 4; n++) { const z = q.h[(i + m) * q.ny + j + n] * 1e-5; h += z * a[m] * b[n]; hx += z * c[m] * b[n]; hy += z * a[m] * d[n] } return [h, hx / q.g, hy / q.g]
}
function surface(q, b, bn, fine, hole) {
  const nb = b.length, v = [...b], n = [...bn]; let f = []
  if (q.rail) {
    const [m, k] = q.rail, id = (i, j) => i === 0 ? j : i === m - 1 ? 2 * k + m - 3 - j : j === k - 1 ? k + i - 1 : j === 0 ? nb - i : nb + (i - 1) * (k - 2) + j - 1
    for (let i = 1; i < m - 1; i++) for (let j = 1; j < k - 1; j++) { const s = i / (m - 1), A = b[j], B = b[id(m - 1, j)]; v.push(A.map((x, c) => x + (B[c] - x) * s)) }
    for (let i = 0; i < m - 1; i++) for (let j = 0; j < k - 1; j++) f.push([id(i, j), id(i, j + 1), id(i + 1, j + 1)], [id(i, j), id(i + 1, j + 1), id(i + 1, j)])
    const N = v.map(() => [0, 0, 0]); for (const t of f) { const c = cross(sub(v[t[1]], v[t[0]]), sub(v[t[2]], v[t[0]])); for (const p of t) for (let a = 0; a < 3; a++) N[p][a] += c[a] } let s = 0; for (let i = 0; i < nb; i++) s += dot(unit(N[i]), bn[i]); for (let i = nb; i < v.length; i++) n.push(mul(unit(N[i]), s < 0 ? -1 : 1))
  } else {
    const [e1, e2, w] = frame(q), P = b.map(p => { const d = sub(p, q.O); return [dot(d, e1), dot(d, e2)] }), s = area(P) > 0 ? 1 : -1, c = (q.cell ?? .01) / fine, B = near(P, .03), row = [], at = [...P], H = hole?.map(p => { const d = sub(p, q.O); return [dot(d, e1), dot(d, e2)] }), open = p => !H || !inside(H, ...p)
    if (!q.p) for (let i = 0; i < nb; i++) { const a = P.at(i - 1), d = P[(i + 1) % nb], t = unit([d[0] - a[0], d[1] - a[1]]), p = [P[i][0] - t[1] * ROW * s, P[i][1] + t[0] * ROW * s]; if (inside(P, ...p) && B.free(p, .8 * ROW)) row.push(p) }
    if (H) row.push(...H); const G = near([...P, ...row], .03), x = P.map(p => p[0]), y = P.map(p => p[1]), x1 = Math.max(...x), y1 = Math.max(...y); if (q.p) { const p = three(q.p, 5e4); at.push(...p.map(x => { const d = sub(x, q.O); return [dot(d, e1), dot(d, e2)] })); v.push(...p); n.push(...three(q.m, 1e3).map(unit)) } else { at.push(...row); for (let i = Math.ceil(Math.min(...x) / c); i * c < x1; i++) for (let j = Math.ceil(Math.min(...y) / c); j * c < y1; j++) { const p = [i * c, j * c]; if (G.free(p, .55 * c) && inside(P, ...p) && open(p)) at.push(p) }
    for (const [a, d] of at.slice(nb)) { const [h, hx, hy] = height(q, a, d); v.push(plus(plus(plus(q.O, e1, a), e2, d), w, h)); n.push(unit(plus(plus(w, e1, -hx), e2, -hy))) } }
    f = delaunay(at).filter(([i, j, k]) => { const a = at[i], d = at[j], e = at[k]; return Math.abs((d[0] - a[0]) * (e[1] - a[1]) - (d[1] - a[1]) * (e[0] - a[0])) > 1e-10 && inside(P, (a[0] + d[0] + e[0]) / 3, (a[1] + d[1] + e[1]) / 3) && open([(a[0] + d[0] + e[0]) / 3, (a[1] + d[1] + e[1]) / 3]) })
  }
  f = f.map(t => { const c = cross(sub(v[t[1]], v[t[0]]), sub(v[t[2]], v[t[0]])); return dot(c, n[t[0]]) + dot(c, n[t[1]]) + dot(c, n[t[2]]) < 0 ? [t[0], t[2], t[1]] : t }); return { v, n, f }
}
// a panel of the right side (or the whole of one that spans the middle): its surface, rolled edges, and for the parts that lie sunk the wall round them. lips: the free edges [{ p, n, w }]
export function panel(q, fine = 1, hole = null) {
  const b = three(q.b, 5e4), bn = three(q.n, 1e3).map(unit), nb = b.length, S = surface(q, b, bn, fine, hole && three(hole.b, 5e4)), w = unit(q.w), o = { ...S, nb, border: b, bn, lips: [] }, tan = b.map((_, i) => sub(b[(i + 1) % nb], b.at(i - 1)))
  if (q.sink) { const t = q.sink, inn = tan.map(e => unit(cross(w, e))); o.wall = { v: [...b.map(p => plus(p, w, t)), ...b], n: [...inn, ...inn], f: range(nb, i => { const e = (i + 1) % nb; return [[i, e, e + nb], [i, e + nb, i + nb]] }).flat() } }
  if (!q.r) return o
  const sum = Array(nb).fill(0).map(() => [0, 0, 0]); for (const t of S.f) for (let i = 0; i < 3; i++) if (t[i] < nb) for (let j = 1; j < 3; j++) { const d = sub(S.v[t[(i + j) % 3]], b[t[i]]); for (let k = 0; k < 3; k++) sum[t[i]][k] += d[k] }
  const out = b.map((_, i) => { const e = unit(cross(tan[i], bn[i])); return dot(e, sum[i]) > 0 ? mul(e, -1) : e }), sg = out.reduce((s, e, i) => s + Math.sign(dot(e, cross(tan[i], bn[i]))), 0) >= 0 ? 1 : -1; out.forEach((_, i) => out[i] = mul(unit(cross(tan[i], bn[i])), sg))
  const lip = q.r.map(x => x * 1e-4), base = S.v.length, K = 4, rows = [...lin(K).map(a => (i, on) => [plus(plus(b[i], out[i], on * R * .4 * Math.sin(a)), bn[i], -on * R * (1 - Math.cos(a))), unit(plus(mul(bn[i], Math.cos(a)), out[i], Math.sin(a) + 1e-6))]), (i, on) => [plus(plus(plus(b[i], out[i], on * R * .4 - .002 * on), bn[i], -on * R), bn[i], -lip[i]), out[i]]]
  for (const r of rows) for (let i = 0; i < nb; i++) { const [p, m] = r(i, lip[i] > 0 ? 1 : 0); o.v.push(p); o.n.push(m) }
  for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < nb; i++) { const e = (i + 1) % nb; if (!(lip[i] > 0 || lip[e] > 0)) continue; const A = base + r * nb; for (const t of [[A + i, A + e, A + e + nb], [A + i, A + e + nb, A + i + nb]]) { const c = cross(sub(o.v[t[1]], o.v[t[0]]), sub(o.v[t[2]], o.v[t[0]])); o.f.push(dot(c, plus(bn[i], out[i])) < 0 ? [t[0], t[2], t[1]] : t) } }
  const last = base + (rows.length - 1) * nb, start = lip.findIndex((x, i) => x > 0 && !(lip.at(i - 1) > 0)), all = lip.every(x => x > 0); if (all || start >= 0) { let c = null; const s = all ? 0 : start; for (let k = 0; k <= nb; k++) { const i = (s + k) % nb, on = lip[i] > 0 && (all || k < nb); if (on) (c ??= { p: [], n: [], w: [] }, c.p.push(o.v[last + i]), c.n.push(out[i]), c.w.push(bn[i])); else if (c) { if (c.p.length > 2) o.lips.push(c); c = null } } if (c?.p.length > 2) o.lips.push(c) }
  return o
}
const lin = K => range(K + 1, i => i / K * TAU / 4)
export const other = q => ({ ...q, v: mirror(q.v), n: q.n && mirror(q.n), f: flip(q.f) })
