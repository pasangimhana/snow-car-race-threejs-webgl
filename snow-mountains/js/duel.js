// the drive: one run down the road without a jump or a cut. First from the seat, then outside. The two cars trade the lead at an easy pace, both on the road, until ours runs a little wide at the end of the long right-hand bend and brushes a candy cane (js/finale.js).
// Where the cars are is a function of the race's clock r (30 a second in life); the lens is a function of u, the seconds of the film. Places on the road: x metres right of its middle, y metres ahead of our car along it, z up.
// Our car is as recorded (second lap) up to race 1288; the recording ends at 1318, the road does not, so from there it follows the line below (far() in js/stage.js)
import { line, fade, lerp } from './keys.js'; import { LAP2 } from './lap2.js'; import { clay, when, LATE } from './clay.js'
export const R0 = 703, RUN = 25      // where the film begins, and how much of the race goes by in a second
const END_ = LAP2.at(-1), WAY = [...LAP2]; { const [a, b] = LAP2, v = (b[1] - a[1]) / (b[0] - a[0]); for (let k = 1; k < 4; k++) WAY.unshift([a[0] - 10 * k, a[1] - 10 * k * v, a[2]]) }      // it is already moving when the film begins
 { let s = END_[1]; for (let r = END_[0] + 2; r <= 1700; r += 2) { s += 2 * lerp(1.54, 1.32, fade(r, 1318, 1366)); WAY.push([r, s, END_[2]]) } }
// across the road: ours, theirs
const OURS = [[702, .5], [760, -.2], [800, -1.2], [850, -1.9], [905, -1.8], [960, -1.2], [1010, -1.0], [1060, -1.3], [1110, -2.1], [1170, -2.2], [1240, -1.6], [1300, -1.5], [1340, -2.3], [1368, -4.05], [1388, -4.98], [1398, -4.98], [1412, -4.5], [1450, -2.8], [1700, -2]]
const THEIRS = [[702, 2.9], [760, 2.8], [800, 2.0], [850, 1.4], [905, 1.4], [960, 2.0], [1010, 2.2], [1060, 1.9], [1110, 1.0], [1170, 1.0], [1240, 1.8], [1300, 2.0], [1340, 1.4], [1390, .2], [1450, .6], [1700, 1]]
// how far the Porsche is ahead of us (metres from middle to middle)
const AHEAD = [[702, 10.4], [850, 9.6], [900, 8.8], [945, 7.4], [990, 4.4], [1025, 2.9], [1065, 1.9], [1115, 0], [1170, -2.4], [1240, -3.4], [1290, -2.2], [1340, .4], [1390, 2.6], [1450, 4], [1700, 2]]
// a line without corners: softened over a stretch of its own length
const soft = (K, x, w) => { let o, n = 0; for (let i = -6; i <= 6; i++) { const g = Math.exp(-i * i / 8), v = line(K, x + i * w / 3); n += g; o = o ? o.map((q, k) => q + v[k] * g) : v.map(q => q * g) } return o.map(q => q / n) }
// the end (from race 1290): our car takes the middle of the road and the Porsche falls in behind it, so that both go through the snowman, one after the other (js/man_hits.js)
const OURS_E = [[1270, -1.55], [1300, -1.5], [1340, -1.05], [1375, -.35], [1396, 0], [1420, 0], [1460, -.3], [1700, -.6]], THEIRS_E = [[1270, 1.95], [1295, 1.95], [1325, 1.7], [1355, 1.05], [1385, .52], [1408, .36], [1440, .36], [1700, .6]], AHEAD_E = [[1270, -2.4], [1290, -2.4], [1310, -3.6], [1335, -7.4], [1365, -12.2], [1390, -13.9], [1412, -14.4], [1450, -14.2], [1700, -13]], over = (r, a, b) => r <= 1290 ? a() : lerp(a(), b(), fade(r, 1290, 1340))
export const metre = r => line(WAY, r)[0], ours = r => over(r, () => soft(OURS, r, 9)[0], () => soft(OURS_E, r, 9)[0]), shift = r => ours(r) - line(LAP2, r)[1]      // shift: how far to the right of its recorded line our car drives
export const theirs = r => [metre(r) + over(r, () => soft(AHEAD, r, 12)[0], () => soft(AHEAD_E, r, 12)[0]), over(r, () => soft(THEIRS, r, 9)[0], () => soft(THEIRS_E, r, 9)[0]) + .05 * Math.sin(r * .085)]
export const second = r => r > 690
// the lens in our car, seconds of the film: place (metres, the car's own), where it looks (degrees to the left, up), degrees wide. In the seat; out through the glass; a while behind the Porsche; then it looks round, slowly, until it sees our own windscreen and its wipers, and draws back over the bonnet
const SEAT = [.347, -.82, .954, 31.2, -12.7, 109]
const IN = [[0, ...SEAT], [4.7, ...SEAT], [5.4, .30, -.66, .950, 25.3, -12, 106], [5.85, .24, -.36, .945, 9.9, -9, 100], [6.25, .20, .06, .935, 0, -5, 94], [6.65, .22, .58, .945, -4.3, -2, 88], [7.1, .30, 1.25, 1.03, -4.9, -1.7, 84], [7.8, .33, 1.52, 1.11, -8, -1.6, 81], [8.7, .31, 1.72, 1.16, -34, -4, 79], [9.7, .20, 1.80, 1.20, -80, -7.5, 78], [10.75, .07, 1.82, 1.21, -130, -10, 77], [11.6, -.03, 1.80, 1.21, -164, -12, 76], [12.3, -.07, 1.80, 1.21, -178, -12.5, 75], [12.9, -.08, 1.95, 1.22, -180, -12.5, 74], [13.7, -.08, 3.2, 1.30, -180, -11, 70], [14.6, -.05, 6.2, 1.30, -180, -7, 64], [16, 0, 11, 1.25, -180, -3.5, 56]]
// the lens on the road: seconds, place, what it looks at, degrees wide. In front of both cars and in no hurry; then it lets them come, our left side passes, and it follows them into the bend
// in the dark (seconds of the film): close in front of the Porsche, across to our own nose, and out past our left lamp
const NIGHT = [[16.3, 1.6, 11.6, 1.2, .2, .6, .78, 52], [17.6, 3.0, 9.0, .85, .3, -.2, .74, 52], [18.8, 3.5, 6.3, .64, .3, -1.0, .72, 52], [20.2, 2.7, 5.0, .56, .0, -1.0, .70, 53], [21.6, .2, 5.8, .55, -.7, 0, .66, 52], [23.0, -2.7, 6.0, .62, -1.3, .2, .64, 51], [24.4, -4.4, 6.0, .85, -1.3, -.3, .70, 54], [25.6, -4.6, 6.8, 1.0, -1.1, -.6, .72, 56]]
const ON = [[13, -1.1, 4, 1.25, -1.0, 0, .85, 68], [14.8, -.5, 9.8, 1.25, -.1, .6, .82, 57], ...NIGHT.map(([u, ...k]) => [when(u), ...k]), [20.9, -4.6, 7.4, 1.05, -.9, -.8, .72, 57], [22.2, -4.6, 6.4, .98, -1.6, -.6, .72, 58], [23.7, -5.2, 1.9, 1.1, -1.7, -.3, .72, 64], [25.1, -5.3, -3.0, 1.45, -1.9, 1.1, .72, 65], [26.6, -5.2, -6.6, 1.95, -3.0, 4.0, .72, 61], [28.2, -5.15, -7.2, 2.15, -3.5, 4.4, .72, 60], [60, -5.15, -7.2, 2.15, -3.5, 4.4, .72, 60]]
const own = u => { const [x, y, z, az, el, fov] = soft(IN, u, .20), a = (90 + az) * Math.PI / 180, e = el * Math.PI / 180; return { pos: [x, y, z], aim: [x + Math.cos(a) * Math.cos(e) * 2, y + Math.sin(a) * Math.cos(e) * 2, z + Math.sin(e) * 2], fov } }
export const road = u => { const v = soft(ON, u, .45); return { pos: v.slice(0, 3), aim: v.slice(3, 6), fov: v[6] } }
export const PULL = 2.5      // the gear change
const drove = u => { const k = fade(u, 13.0, 15.8), a = u < 16 ? own(u) : road(u), b = road(u); return { race: R0 + RUN * u, rival: [0, 0, 0], space: 'own', ...a, fov: lerp(a.fov, b.fov, k), way: { pos: b.pos, aim: b.aim, k }, io: fade(u, 6.12, 6.98), out: u > 6.78, calm: fade(u, 6.4, 8.2), specks: .5 * fade(u, 1, 3) * (1 - fade(u, 6.4, 7)), shake: lerp(1, .25, fade(u, 6, 8)), path: true, gear: u < PULL + .02 ? 4 : 5, dig: 0, digFrom: R0, mist: 1 } }
// u: seconds of the film. In the clay part (js/clay.js) time goes by more slowly
const place = u => metre(R0 + RUN * when(u))
export const drive = u => { const o = drove(when(u)); o.soft = .92 * fade(u, 6, 8.5); return clay(u, o, place) }
export { LATE }
