// the two gear changes seen close, inside the one lens move: from the seat the lens goes round the rim to the back of the wheel, sees the fingers pull the right paddle, creeps closer for the second pull, and comes back to the seat.
// Time runs slower meanwhile, so everything after it comes LONGER seconds later. u: real seconds of the film; seat(u): the second of the drive (js/duel.js) shown then
import { line, fade, lerp, clamp } from './keys.js'
const IN = [.9, 2.1], OUT = [6.6, 8.0], CALM = 4.36 / ((OUT[0] + OUT[1] - IN[0] - IN[1]) / 2)      // CALM: how much of the speed is taken away
const sum = (x, [a, b]) => { const t = clamp((x - a) / (b - a)); return (b - a) * (t ** 3 - t ** 4 / 2) + Math.max(0, x - b) }
export const LONGER = 4.36, seat = u => u - CALM * (sum(u, IN) - sum(u, OUT)), PULLS = [3.7, 5.95], SLOW = 1.7      // PULLS: when each click falls; SLOW: how much longer the fingers take
export const later = s => { if (s <= IN[0]) return s; let a = s, b = s + LONGER + .01; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; seat(m) < s ? a = m : b = m } return (a + b) / 2 }      // the other way round: a second of the drive as a second of the film
// the lens, in the car's own metres: seconds, place, what it looks at, degrees wide
const SEAT = [.347, -.82, .954, -.158, .014, .734, 109]
const WAY = [[0, ...SEAT], [1.1, ...SEAT], [2.0, .19, -.42, .975, -.200, .100, .685, 72], [2.75, .07, .06, .925, -.220, .140, .668, 55], [3.45, -.035, .275, .855, -.222, .150, .662, 47], [4.2, -.060, .315, .845, -.222, .154, .668, 46], [5.3, -.105, .350, .800, -.213, .151, .690, 48], [6.35, -.120, .362, .782, -.210, .150, .700, 49], [7.1, .03, .17, .900, -.205, .130, .690, 60], [7.8, .22, -.33, .975, -.185, .070, .705, 84], [8.6, ...SEAT], [20, ...SEAT]]
const soft = u => { let o, n = 0; for (let i = -6; i <= 6; i++) { const g = Math.exp(-i * i / 8), v = line(WAY, u + i * .06); n += g; o = o ? o.map((q, k) => q + v[k] * g) : v.map(q => q * g) } return o.map(q => q / n) }
export const close = (u, o) => { o.gear = u < PULLS[0] + .02 ? 3 : u < PULLS[1] + .02 ? 4 : 5; if (u > 9) return o; const v = soft(u), pos = v.slice(0, 3), aim = v.slice(3, 6); return Object.assign(o, { pos, aim, fov: v[6], near: lerp(Math.hypot(...pos.map((x, i) => x - aim[i])), 1, fade(u, 8.3, 9)), shake: (o.shake ?? 1) * lerp(1, .35, fade(u, 1.6, 3) * (1 - fade(u, 6.6, 8))) }) }
