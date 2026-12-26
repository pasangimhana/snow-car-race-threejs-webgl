// small helpers for keys over time
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t
export const fade = (x, a, b) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x) }
// a smooth line through keys [time, value | values...]; cubic, with the slope at each key taken from its neighbours and flattened where the line turns
export const line = (K, t) => {
  if (t <= K[0][0]) return K[0].slice(1); if (t >= K.at(-1)[0]) return K.at(-1).slice(1)
  let i = 0; while (K[i + 1][0] < t) i++; const a = K[i], b = K[i + 1], h = b[0] - a[0], u = (t - a[0]) / h, n = a.length - 1, o = new Array(n)
  const slope = (j, k) => { if (j === 0 || j === K.length - 1) return 0; const p = K[j - 1], q = K[j], r = K[j + 1], d0 = (q[k] - p[k]) / (q[0] - p[0]), d1 = (r[k] - q[k]) / (r[0] - q[0]); return d0 * d1 <= 0 ? 0 : 2 * d0 * d1 / (d0 + d1) }
  for (let k = 1; k <= n; k++) { const m0 = slope(i, k) * h, m1 = slope(i + 1, k) * h, u2 = u * u, u3 = u2 * u; o[k - 1] = (2 * u3 - 3 * u2 + 1) * a[k] + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * b[k] + (u3 - u2) * m1 }
  return o }
