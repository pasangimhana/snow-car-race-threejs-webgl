// the opening, as one timeline in pictures (30 a second): black with the credit, a bare seat, the driver walks up and sits down, the car builds around them, runs through the empty dark, jumps off its end and comes down on the track. No cut from the seat to the road.
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), fade = (x, a, b) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x) }, lerp = (a, b, t) => a + (b - a) * t
const RATE = 1.12, FROM = 60, FIRST = 26      // the walk's own picture FIRST is shown at FROM, a little faster than it was made
export const T = { DARK: 50, LIGHT: 78, LIFT: [244, 270], DONE: 362, RUN: 378, EDGE: 452 }
export const TEXT = ['Made with', 'Three.js by Claude Opus 5.6', '+ Google Nano Banana for textures']
export const walkAt = t => FIRST + (t - FROM) * RATE, atWalk = a => FROM + (a - FIRST) / RATE
// when each part comes: [first, last] picture
const S = { belts: [232, 250], belt_tails: [244, 260], tub: [246, 270], pedals: [248, 270], hub: [258, 276], column: [258, 278], rim: [262, 281], hoop: [260, 280], bulkhead: [270, 288], dash: [270, 292], stays: [284, 300], legs: [284, 306], console: [288, 304], engine: [290, 307], brace: [294, 310], roof: [298, 316], door_L: [300, 318], door_R: [303, 321], screen: [310, 326], mirror: [314, 328], leads: [318, 330], omirror_L: [346, 362], omirror_R: [348, 364] }
export const steps = old => Object.fromEntries(Object.entries(old).map(([k, o]) => { const s = S[k] ?? [-20, -1]; return [k, { ...o, a: s[0], b: s[1] }] }))
export const plan = old => ({ ...old, MUSCLES: [-90, -80], FORM: [-90, -80], SUIT: [-90, -80], SKIN_SWAP: -80, EXTERIOR: [300, T.DONE], PRINTS: 322, SWITCH: 1e6, WINDOW: [1e6, 2e6] })
export const BEATS = S
// ---------- the jump. The dark floor stands DECK metres over the road and ends in a ramp RAMP long and RISE high; the car leaves it at its speed and falls freely
export const DECK = .70, RAMP = 9, RISE = .55, SPEED = 1.142; const G = 9.81 / 900, SLOPE = 2 * RISE / RAMP, VZ = SLOPE * SPEED * .92
export const deck = y => y <= -RAMP ? 0 : y < 0 ? RISE * ((y + RAMP) / RAMP) ** 2 : RISE + SLOPE * y      // height of the ramp at y metres before its end
const EDGE_Y = 1.7, TOP = DECK + deck(0) + SLOPE * .4, AIR = (VZ + Math.sqrt(VZ * VZ + 2 * G * (TOP - .03))) / G      // the rear axle leaves last; AIR: pictures in the air, at true speed
const AFTER = 32, SLOW = .42      // pictures of driving after the landing; how slow the time runs in the middle of the jump
// how fast time runs at picture t: the car stands, runs up, flies slowly, lands at true speed
const own = []; let air = 0, hit = 0, sum = 0; const H = .05
for (let i = 0, t = T.RUN; !hit || t < hit + AFTER; i++, t = T.RUN + i * H) { const k = air / AIR, v = t < T.EDGE ? fade(t, T.RUN - 4, T.RUN + 58) ** .9 : hit ? 1 : 1 - (1 - SLOW) * fade(k, .06, .40) * (1 - fade(k, .66, .97)); own.push(sum); sum += v * H; if (t >= T.EDGE && !hit) { air += v * H; if (air >= AIR) hit = t } }
T.HIT = hit; T.END = Math.round(hit + AFTER); const look = t => { const x = clamp((t - T.RUN) / H, 0, own.length - 1.001), i = Math.floor(x); return lerp(own[i], own[i + 1], x - i) }, AT = look(T.EDGE), LAST = look(T.END)
export const race = t => look(t) - LAST + Math.max(0, t - T.END), LEAVE = AT - LAST      // the race's own clock; LEAVE: when the car leaves the dark
export const rate = t => (look(t + .5) - look(t - .5))
// the body over the road: height, nose up (radians); the wheels hang while it flies
export const jump = t => {
  const u = look(t) - AT, y = u * SPEED
  if (t < T.HIT && u < 0) { const a = deck(y + 1.0), b = deck(y - EDGE_Y), p = Math.atan((a - b) / 2.7); return { body: DECK + b + (a - b) * EDGE_Y / 2.7, wheel: 0, nose: p } }
  const p0 = Math.atan((deck(1.0) - deck(-EDGE_Y)) / 2.7), h0 = DECK + deck(-EDGE_Y) + (deck(1.0) - deck(-EDGE_Y)) * EDGE_Y / 2.7; if (t < T.HIT) { const k = u / AIR, v = (G * AIR * AIR / 2 - h0 + .06) / AIR; return { body: h0 + v * u - G / 2 * u * u, wheel: -.07 * fade(u, 0, 5), nose: lerp(p0, -.012, fade(k, -.25, 1.05)) } }
  const q = t - T.HIT, d = Math.exp(-q / 6.5); return { body: d * (.06 * Math.cos(q * .46) - .150 * Math.sin(q * .46)), wheel: null, nose: -.012 * d * Math.cos(q * .5) - .020 * d * Math.sin(q * .5) }
}
export const floor = t => .185 * (1 - fade(t, ...T.LIFT))      // the floor lies this much higher while the seat stands on it: then the car is lifted
// the old build-up's clock, which the lamps, the screens and the coming of the day are timed on: the day breaks while the car goes up the ramp
const OLD = [[0, 284], [240, 290], [262, 304], [300, 356], [T.DONE, 420], [T.DONE + 16, 438], [T.EDGE - 9, 466], [T.EDGE + 17, 531], [T.END, 538]]
export const old = t => { const i = clamp(OLD.findLastIndex(q => q[0] <= t), 0, OLD.length - 2), [a, x] = OLD[i], [b, y] = OLD[i + 1]; return lerp(x, y, clamp((t - a) / (b - a), 0, 1)) }
export const day = t => fade(t, T.EDGE - 17, T.EDGE + 20) ** 2      // slow at first: the eye sees the first light long before half of it is there
export const CLOSE = []      // things beside the road that would cross the lens in the air
// cameras beside the car: place, aim, field of view; a new shot begins between two pictures. Heights are over the ground under the car
const C = [
  [[0, [-2.75, -1.55, 1.02], [.60, .30, 1.02], 56], [atWalk(96), [-2.55, -1.42, 1.00], [.10, .26, 1.10], 60]],
  [[atWalk(96) + .01, [2.40, 4.25, 1.28], [-.20, .24, 1.05], 47], [172, [2.15, 3.95, 1.20], [-.34, .10, 1.03], 47], [212, [1.35, 2.75, 1.02], [-.36, -.02, .70], 46], [250, [1.05, 2.40, .98], [-.35, -.04, .58], 46], [300, [2.45, 3.15, 1.12], [-.10, .05, .54], 50], [T.DONE, [3.35, 3.95, .86], [0, -.10, .50], 52], [T.RUN + 6, [3.40, 4.05, .70], [0, -.05, .50], 52],
    [T.RUN + 34, [5.60, 3.30, .62], [0, -.10, .56], 54], [T.EDGE - 8, [6.20, 1.10, .56], [0, .15, .66], 56], [T.EDGE + 8, [5.30, -1.10, .52], [0, .10, .70], 58], [T.EDGE + 20, [3.75, -4.70, .55], [0, .10, .72], 64], [T.HIT - 12, [2.95, -5.90, .62], [0, .40, .68], 64], [T.HIT, [2.70, -6.10, .82], [-.05, 1.10, .62], 61], [T.END, [2.20, -5.95, 1.30], [-.30, 3.20, .72], 62]]]
export const shot = t => C.findLast(s => t >= s[0][0]) ?? C[0]
function place(t) {      // where the camera stands and looks, heights over the road
  const K = shot(t), i = clamp(K.findLastIndex(k => k[0] <= t), 0, K.length - 2), mix = (a, b, m) => a.map((v, j) => (m[0] * v + m[1] * b[j])), q = k => [...K[k][1], ...K[k][2], K[k][3]], a = q(i), b = q(i + 1), h = K[i + 1][0] - K[i][0], u = clamp((t - K[i][0]) / h, 0, 1), slope = k => k <= 0 || k >= K.length - 1 ? a.map(() => 0) : q(k + 1).map((v, j) => (v - q(k - 1)[j]) / (K[k + 1][0] - K[k - 1][0]))
  const m0 = i === 0 ? a.map((v, j) => (b[j] - v) / h * .8) : slope(i), m1 = i + 1 === K.length - 1 ? a.map((v, j) => (b[j] - v) / h * .5) : slope(i + 1), u2 = u * u, u3 = u2 * u, d = a.map((v, j) => (2 * u3 - 3 * u2 + 1) * v + (u3 - 2 * u2 + u) * h * m0[j] + (-2 * u3 + 3 * u2) * b[j] + (u3 - u2) * h * m1[j])
  const top = DECK + (jump(T.EDGE - .01).body - DECK) * .9, low = t < T.EDGE ? DECK + (t < T.RUN ? 0 : (jump(t).body - DECK) * .9) : top * (1 - fade(t, T.EDGE - 1, T.EDGE + 34)), over = t < T.RUN ? 0 : (jump(t).body - low) * .86 * (1 - fade(t, T.HIT, T.HIT + 12)); d[2] += low; d[5] += low + over; return d
}
export function camera(t) {
  let d = place(t); if (t > T.DONE + 7) { let n = 0; d = d.map(() => 0); for (let i = -7; i <= 7; i++) { const w = Math.exp(-i * i / 18); n += w; place(t + i).forEach((v, j) => d[j] += v * w) } d = d.map(v => v / n) }      // a heavy camera: no corner in its way
  const k = t - T.HIT, jolt = k > 0 ? Math.exp(-k / 6) : 0, run = fade(t, T.RUN, T.RUN + 50) * (1 - fade(t, T.EDGE - 4, T.EDGE + 2)) * .0011, hand = [Math.sin(t * .071) + .5 * Math.sin(t * .163 + 1), Math.sin(t * .083 + 2) + .5 * Math.sin(t * .197), 0].map(v => v * .0016)
  return { pos: d.slice(0, 3), aim: d.slice(3, 6), fov: d[6], shake: [hand[0] + jolt * .012 * Math.sin(k * 2.1) + run * Math.sin(t * 2.3), hand[1] + jolt * .007 * Math.sin(k * 1.7 + 1) + run * Math.sin(t * 1.9 + 1), jolt * .010 * Math.sin(k * 1.9 + .5)] }
}
// the lamps: he comes out of the dark with light on his edges, the full light is for the finished car
export const lamp = (name, t) => name === 'key' ? lerp(.42, 1, fade(t, 236, 330)) * lerp(1, .8, fade(t, 330, T.DONE)) : name === 'top' ? .9 : t < C[1][0][0] ? .42 : lerp(1.1, 1, fade(t, 250, 330))
