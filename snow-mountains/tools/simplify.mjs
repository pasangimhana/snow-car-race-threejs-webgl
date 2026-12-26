// node simplify.mjs in.json in.bin out.bin   thins meshes: every entry {v:[offset,count], i:[offset,count], err (metres), ratio, area: how much of its surface it may lose (.03)}
import { readFileSync, writeFileSync } from 'node:fs'; import { MeshoptSimplifier as M } from './simplifier.mjs'
const area = (v, i) => { let s = 0; for (let k = 0; k < i.length; k += 3) { const a = i[k] * 3, b = i[k + 1] * 3, c = i[k + 2] * 3, x = v[b] - v[a], y = v[b + 1] - v[a + 1], z = v[b + 2] - v[a + 2], X = v[c] - v[a], Y = v[c + 1] - v[a + 1], Z = v[c + 2] - v[a + 2]; s += Math.hypot(y * Z - z * Y, z * X - x * Z, x * Y - y * X) / 2 } return s }
await M.ready; const [, , j, b, o] = process.argv, L = JSON.parse(readFileSync(j)), B = readFileSync(b), A = B.buffer.slice(B.byteOffset, B.byteOffset + B.length), out = [], n = []; let kept = 0, raw = 0
for (const e of L) {
  const v = new Float32Array(A, e.v[0], e.v[1] * 3), i = new Uint32Array(A, e.i[0], e.i[1]); let r = i
  if (e.err > 0 && i.length > 60) {       // an opening may close or a rim may be eaten: then the rims stay locked, and if that is not enough the error is made smaller
    const a = area(v, i), t = Math.max(12, Math.floor(i.length * (e.ratio || 0) / 3) * 3), k = M.getScale(v, 3), ok = q => Math.abs(area(v, q) / a - 1) < (e.area || .03); r = null
    for (const [err, flag] of [[e.err, []], [e.err, ['LockBorder']], [e.err / 3, ['LockBorder']], [e.err / 10, ['LockBorder']]]) { const q = M.simplify(i, v, 3, t, err / k, flag)[0]; if (ok(q)) { r = q; if (flag.length) kept++; break } }
    if (!r) { r = i; raw++ }
  }
  out.push(Buffer.from(r.buffer, r.byteOffset, r.byteLength)); n.push(r.length)
}
console.error(`thinned ${L.length} parts; ${kept} with their rims locked, ${raw} left as they were`); writeFileSync(o, Buffer.concat(out)); writeFileSync(o + '.json', JSON.stringify(n))
