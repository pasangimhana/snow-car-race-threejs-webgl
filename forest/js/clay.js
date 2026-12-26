// the clay part, in the dark: the cars race on, slower, while the day goes down like a lamp being turned low, and every light goes out with it. Then one lamp comes on over two cars of dark clay, on a dark road, and the lens goes by close in front of them.
// Then the land comes up around them, road, rails, trees and mountains, all of it in the same grey clay; and only then the colours run out from the cars over everything, and the lights on the trees come on again, one tree after the other, and it is day. Nothing stops and nothing is cut: it is the same stretch of road and the same drive (js/duel.js).
// u: seconds of the film. In here time goes by more slowly: when(u) turns u into the seconds the drive counts in.
import { clamp, fade, lerp, line } from './keys.js'; import { S0 } from './making.js'
export const U0 = 16.6, BLACK = 18.15, LAND = 20.5, FULL = 22.7, PAINT = 24.3, U2 = 27.0      // the day begins to go; all is black, and everything turns to clay unseen; the land around the cars begins to come up, in the same grey clay; all of it is there; the colours begin to come back; it is day
const SLOW = [[U0 - 1.4, 1], [U0 + 1.2, .40], [U2 - 2.4, .40], [U2 + .4, 1]], STEP = .02, SUM = [0]; for (let u = 0; u < 60; u += STEP) SUM.push(SUM.at(-1) + line(SLOW, u + STEP / 2)[0] * STEP)
export const when = u => { const x = Math.max(0, u / STEP), i = Math.min(SUM.length - 2, Math.floor(x)); return SUM[i] + (SUM[i + 1] - SUM[i]) * (x - i) }
export const LATE = U2 + 1 - when(U2 + 1)      // how much later everything after it comes
// the lamp: seconds, metres to the right of our car, ahead of it, up. It comes on behind the cars, so that only their edges show, and passes over them to the front
const LAMP = [[BLACK, 4.6, -5.6, 2.5], [20.4, 3.2, -4.6, 3.2], [22.2, .6, -5.2, 3.4], [23.0, .9, -4.6, 3.4], [24.5, 1.2, 3.4, 3.4], [26, .8, 4.6, 6]]
const SIDE = [[BLACK, 6.4, 3.4, 1.9], [20.2, 5.2, 3.8, 1.7], [21.8, 1.0, 6.4, 2.2], [23.2, -5.6, 3.6, 1.7], [24.6, -6.4, 3.0, 2.0], [26, -6.6, 4, 2.4]]      // a softer one goes round in front with the lens
const soft = (K, x, w) => { let o, n = 0; for (let i = -5; i <= 5; i++) { const g = Math.exp(-i * i / 7), v = line(K, x + i * w / 3); n += g; o = o ? o.map((q, k) => q + v[k] * g) : v.map(q => q * g) } return o.map(q => q / n) }
const CLAY = .46, DAY = .75, HUE = 26.7      // the one grey that everything is made of; how light the day over it gets; when all the colours are there
export function clay(u, o, place) {      // o: what js/duel.js has set for this picture; place(u): how far along the road our car is then
  if (u < U0 || u > U2) return o
  const day = u < BLACK ? (1 - fade(u, U0, BLACK - .15)) ** 2.2 : DAY * fade(u, LAND, FULL) ** 1.5 + (1 - DAY) * fade(u, PAINT + .4, U2 - .2), on = fade(u, BLACK + .05, BLACK + 1.3) * (1 - .75 * fade(u, LAND + .3, FULL)) * (1 - fade(u, 25.0, U2 - .3)), L = soft(LAMP, u, .5), M = soft(SIDE, u, .5)
  const front = u < PAINT ? -1e4 : -6.5 + 11.5 * fade(u, PAINT, PAINT + 1.1); const wide = -8 + 9 * fade(u, PAINT + .3, PAINT + .9) + 420 * clamp((u - PAINT - .8) / 1.5) ** 2.6, back = fade(u, PAINT + .7, U2 - .3)
  o.night = { bare: u >= BLACK && u < LAND, day, lamp: on, glow: u < BLACK ? (1 - fade(u, U0 + .1, 17.55)) ** 2 : 1, lift: 1.75, shade: CLAY, rough: .60, amb: .01 * fade(u, BLACK, BLACK + 1.2), mid: [1.4, -1], climb: fade(u, LAND, FULL - .3),
    bulbs: u < BLACK ? [-99, 1e5] : [-99, back >= 1 ? 1e5 : back > 0 ? 400 * back ** 2 : -99],
    lamps: [[...L, .9, 9, [1, .95, .88]], [-6.2, -7.5, 2.2, .7, 6, [.72, .85, 1]], [7.6, -8.5, 2.0, .7, 6, [.72, .85, 1]], [...M, 1.4, 4 * fade(u, 19.3, 20.6), [.90, .94, 1]]] }
  o.wave = { c: [0, 0, 0], w: 9, K: u < BLACK || u > HUE ? [0, 0] : [1, 1], glow: 0 }
  if (u >= BLACK) o.void = [12 * (9.5e4 / 12) ** fade(u, LAND, FULL - .4), 1e5]      // beyond the cars there is nothing
  if (u >= BLACK && u <= HUE) { o.hue = [front, wide, place(u) - S0, 0, fade(u, PAINT + 1.0, HUE - .05), fade(u, LAND, FULL - .5)]      // how far along our car the colour has come, how far from it along the road, where it is; the sky; how light the land's own clay is
    }
  o.dig = o.dig ?? 0; return o
}
