// what the sums of the snowman need to know about the cars and the falling head, without the rest of the film: it must also run in a helper beside the page. js/man_hits.js fills in the ways of the cars
import { clamp, lerp } from './keys.js'
export let T0 = 0, T1 = 0; let ROAD = null
export const set = o => { ROAD = o; T0 = o.T0; T1 = o.T1 }
export const carAt = (red, t) => { const L = red ? ROAD.red : ROAD.own, k = clamp((t - ROAD.A) * ROAD.N, 0, L.length - 1.001), i = Math.floor(k), f = k - i, a = L[i], b = L[i + 1]; return [lerp(a[0], b[0], f), lerp(a[1], b[1], f)] }
// how high each car stands over the road, every .2 m from tail (-2.6) to nose (2.4), for four strips from its middle outwards (middle of each strip: STRIP), measured on the models
const STRIP = [.17, .52, .82, .98], Y0 = -2.6, DY = .2
const OURS_ = [
  [1.115, 1.095, .905, .945, .985, 1.015, 1.045, 1.135, 1.165, 1.185, 1.195, 1.195, 1.195, 1.185, 1.165, 1.115, 1.045, .955, .875, .835, .735, .695, .635, .555, .415, .05],
  [1.105, 1.085, 1.065, .985, 1.025, 1.065, 1.095, 1.135, 1.165, 1.185, 1.185, 1.195, 1.185, 1.175, 1.125, 1.035, .985, .925, .845, .805, .745, .685, .615, .515, .305, .03],
  [1.095, 1.075, 1.055, .945, .995, 1.025, .995, 1.005, 1.015, .925, .935, .925, .935, .935, .945, .965, .945, .875, .825, .785, .725, .665, .565, .415, .16, 0],
  [.5, .7, .785, .835, .865, .865, .865, .855, .825, .785, .415, .325, .315, .295, .60, .80, .80, .745, .745, .735, .655, .5, .3, .1, 0, 0]]
const RED_ = [
  [.4, .7, 1.26, 1.23, .95, .95, 1.01, 1.08, 1.15, 1.19, 1.24, 1.27, 1.27, 1.28, 1.21, 1.15, 1.08, 1.0, .95, .84, .79, .75, .71, .67, .60, .10],
  [.4, .7, 1.26, 1.29, 1.28, 1.05, 1.0, 1.07, 1.13, 1.18, 1.23, 1.25, 1.26, 1.26, 1.21, 1.13, 1.04, .96, .88, .86, .83, .80, .74, .68, .59, .08],
  [.4, .7, 1.26, 1.25, .92, .92, .93, .93, .93, .92, .96, .97, .94, .94, .96, .96, .96, .88, .87, .86, .84, .80, .74, .67, .48, 0],
  [.2, .3, .4, .5, .6, .66, .68, .68, .68, .66, .25, .25, .25, .26, .7, .7, .66, .6, .63, .6, .5, .4, .3, .2, .1, 0]]
export const top = (red, x, y) => { const C = red ? RED_ : OURS_, a = Math.abs(x), t = (y - Y0) / DY; if (a > 1.03 || t < 0 || t > 25) return -1; const i = Math.min(24, Math.floor(t)), f = t - i; let k = 0; while (k < 2 && a > STRIP[k + 1]) k++; const g = clamp((a - STRIP[k]) / (STRIP[k + 1] - STRIP[k])), h = c => lerp(C[c][i], C[c][i + 1], f); return lerp(h(k), h(k + 1), g) }
// the head from then on: it is left without support and falls, turning a little
export const LOOSE = .007      // the carrot is shaken out this long after the windscreen has reached the head
export const FALL = { from: .030, v: [-.10, 1.5, .90], w: [-1.25, .42, .30], c: [-.0003, .0056, 1.622] }
export const headAt = t => { const a = Math.max(0, t - FALL.from); return [FALL.c[0] + FALL.v[0] * a, FALL.c[1] + FALL.v[1] * a, FALL.c[2] + FALL.v[2] * a - 4.905 * a * a] }
