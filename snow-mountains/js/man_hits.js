// where the snowman stands, the outline of both cars, and when they reach it. Nothing here is drawn; js/finale.js and js/man_sim.js build on it.
import { metre, ours, theirs } from './duel.js'; import { RIDGE } from './ridge_base.js'; import { top, FALL, LOOSE, headAt, set } from './man_fall.js'; export { top, FALL, LOOSE, headAt }
export const PLACE = 972      // the snowman's metre on the road, on its middle
const solve = (f, a, b) => { for (let i = 0; i < 50; i++) { const m = (a + b) / 2; f(m) < 0 ? a = m : b = m } return a }
const T0 = solve(r => metre(r) - PLACE + 2.30 + .47, 1340, 1460)      // our nose touches the lowest ball
export const carAt = (red, t) => { const r = T0 + 30 * t; if (red) { const [s, x] = theirs(r); return [x, s - PLACE] } return [ours(r), metre(r) - PLACE] }      // t: seconds of life after the first touch
const touch = t => { const h = headAt(t), [x, y] = carAt(true, t); for (let i = 0; i < 90; i++) { const z = 1 - 2 * (i + .5) / 90, f = i * 2.39996, q = Math.sqrt(1 - z * z), p = [h[0] + .235 * q * Math.cos(f) - x, h[1] + .235 * q * Math.sin(f) - y, h[2] + .235 * z]; if (p[2] < top(true, p[0], p[1])) return true } return false }
let t1 = .2; while (t1 < 1 && !touch(t1)) t1 += .0005
export const HITS = [T0, T0 + 30 * t1], T1 = t1      // race times: our car through the body, the Porsche through the head
// the way of both cars as a list, for the long sums that run where the film's own files cannot be read (js/man_work.js)
export const CARS = { T0, T1, N: 480, A: -.12, own: [], red: [] }; for (let i = 0; i <= 1.72 * CARS.N; i++) { CARS.own.push(carAt(false, CARS.A + i / CARS.N)); CARS.red.push(carAt(true, CARS.A + i / CARS.N)) } set(CARS)
// the road round the snowman as a smooth hill (js/snowman.js checks it against the real road), and where the sun stands, both in the ground frame
export const HILL = [-.00000831, .000156471, -.01441940], SUN = RIDGE ? [.88197, .38912, .26590] : [.29543, .81166, .50392]      // the sun of js/ridge_base.js, turned the way the road lies at PLACE (js/snowman.js says so when it no longer fits)
