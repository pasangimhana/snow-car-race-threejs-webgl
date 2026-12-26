// the road's own height under a wheel: looked up in the triangles of the road and the kerbs. All in metres, world space.
export class Ground {
  constructor(W) {
    this.C = new Map(); this.t = []; for (const m of W.meshes) if (['road', 'kerb', 'verge'].includes(m.kind) && !m.inst) { const p = W.get(m.pos), ix = W.get(m.idx); for (let i = 0; i < ix.length; i += 3) { const q = [0, 1, 2].flatMap(k => [p[ix[i + k] * 3], p[ix[i + k] * 3 + 1], p[ix[i + k] * 3 + 2]]), n = this.t.push(q) - 1, x0 = Math.min(q[0], q[3], q[6]), x1 = Math.max(q[0], q[3], q[6]), y0 = Math.min(q[1], q[4], q[7]), y1 = Math.max(q[1], q[4], q[7]); for (let x = Math.floor(x0 / 2); x <= Math.floor(x1 / 2); x++) for (let y = Math.floor(y0 / 2); y <= Math.floor(y1 / 2); y++) { const k = x * 1e5 + y, c = this.C.get(k); c ? c.push(n) : this.C.set(k, [n]) } } }
  }
  z(x, y, near) {      // the highest surface within 1.2 m of `near`; nothing there: undefined
    let b; for (const i of this.C.get(Math.floor(x / 2) * 1e5 + Math.floor(y / 2)) ?? []) { const [ax, ay, az, bx, by, bz, cx, cy, cz] = this.t[i], d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy); if (Math.abs(d) < 1e-12) continue; const u = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / d, v = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / d; if (u < -1e-3 || v < -1e-3 || u + v > 1.002) continue; const z = u * az + v * bz + (1 - u - v) * cz; if (Math.abs(z - near) < 1.2 && !(z < b)) b = z }
    return b
  }
}
export const SQUASH = .006      // the weight presses each tyre this flat
const BODY = [.85, .45, .60]      // how much of the road's height, side slope and slope along the car the body follows; the springs take the rest
// wheels: [x, y, z of the hub in the car, radius]
export const wheels = wb => [[0, -1], [0, 1], [1, -1], [1, 1]].map(([a, sd]) => [sd * wb.track[a] / 2, wb.y[a], wb.z[a], wb.r[a]])
const at = (M, x, y, z) => { const e = M.elements; return [e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]] }
// how far a wheel must go up (+) to stand on the road. wide: half the tyre's width, if it is to stand on the highest thing under it (the edge of a kerb) and not on what is under its middle
export const gap = (G, M, [x, y, z, r, wide]) => { if (wide) return [-wide, 0, wide].map(d => gap(G, M, [x + d, y, z, r])).reduce((a, b) => a === undefined ? b : b === undefined ? a : Math.max(a, b)); const p = at(M, x, y, z), g = G.z(p[0], p[1], p[2] - r); return g === undefined ? undefined : g - (p[2] - r) - SQUASH }
// the road's plane under the car, softened over a fifth of a second either way: [height, side slope, slope along]
export function plane(G, W, matrix, body = BODY) {
  const S = [0, 0, 0]; let n = 0; for (let k = -6; k <= 6; k += 2) { const g = W.map(q => gap(G, matrix(k), q)); if (g.some(v => v === undefined)) continue; const w = Math.exp(-k * k / 18), sy = (g[0] + g[1] - g[2] - g[3]) / 2 / (W[0][1] - W[2][1]), sx = ((g[1] - g[0]) / (W[1][0] - W[0][0]) + (g[3] - g[2]) / (W[3][0] - W[2][0])) / 2, h = (g[0] + g[1] + g[2] + g[3]) / 4 - sy * (W[0][1] + W[2][1]) / 2; S[0] += w * h; S[1] += w * sx; S[2] += w * sy; n += w }
  return n ? S.map((v, i) => v / n * body[i]) : S
}
