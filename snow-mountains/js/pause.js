// the pull-back and the pause: the lens backs off from our windscreen until both cars come at it side by side. There time slows down until the race stands still, and from one picture to the next everything is gone, into black, but the two cars, in clay, and the road, which is only a grid. They start to chase again, the road is laid in half a second and the track is built on both sides behind them, one kind of part after another. When it all stands they stop, the lens goes to their side, and the colours come over a scene in which nothing moves but the lens. One move of the lens, without a cut.
// u: seconds since the race stopped; p = u + T0. Places in metres as seen from our car (x right, y ahead, z up). How each part is put up: js/making.js and the vertex shader in js/world.js
import { clamp, fade, lerp, line } from './keys.js'; import { BACK_, HELD } from './ride.js'
const T0 = 4.2      // p counts from here: the times below were set when the land still took its time to go
export const PAUSE = 18.1 - T0, SWAP = 4.8      // in the dark, at SWAP, the race moves to the stretch of road that leads up to the place where it goes on
// how far along the road our car is (metres; 0 where the race goes on), and the race's clock at that place
const CREEP = 1.6, ROLL = [[4.8, -72.2], [4.9, -72], [6.4, -63], [7.8, -48], [9, -34.5], [10.4, -18], [11.6, -6.6], [12.4, -1.8], [13.0, -.5]], CLOCK = [[-189.2, 710], [-177.1, 720], [-164.9, 730], [-152.6, 740], [-140, 750], [-127, 760], [-113.9, 770], [-100.8, 780], [-88.1, 790], [-75.7, 800], [-63.6, 810], [-52, 820], [-40.8, 830], [-30, 840], [-19.5, 850], [-8.8, 860], [-.5, BACK_]]
export const along = p => line(ROLL, p)[0], clock = p => p < SWAP ? undefined : line(CLOCK, along(p))[0]
// the lens. Where it stands round the thing it looks at: degrees (90 is in front, 180 on our left), distance, height; what it looks at; degrees wide
const LENS = [[4.2, 95, 12.4, 1.15, 1.1, 2.9, .8, 50], [5.5, 94, 11.7, 1.12, 1.1, 2.7, .85, 49], [7.0, 92, 11.0, 1.25, 1.1, 2.4, .85, 48], [8.8, 93, 10.8, 1.7, 1.0, 2.2, .9, 52], [10.2, 106, 11.6, 1.7, 1.1, 2.9, .75, 59], [11.7, 137, 10.8, 1.35, .9, 3.5, .68, 66], [13.0, 163, 10.0, 1.15, .8, 3.7, .62, 70], [14.1, 185, 10.0, 1.35, .8, 3.3, .62, 71], [15.2, 206, 11.2, 2.5, .8, 3.0, .6, 66], [16.4, 229, 13.6, 4.6, .9, 3.4, .5, 59], [17.6, 247, 16.2, 6.8, 1.0, 4.1, .5, 55], [18.1, 252, 16.9, 7.3, 1.0, 4.4, .5, 54], [19.6, 259, 18.4, 8.8, 1.0, 5.0, .5, 52]]
const seen = ([az, d, z, x, y, h, fov]) => { const a = az * Math.PI / 180; return [x + Math.cos(a) * d, y + Math.sin(a) * d, z, x, y, h, fov] }
const wave = (R, inside) => ({ c: [-.36, -.42, .52], w: Math.log2(1 + Math.max(R, 0)) / 13 - (R <= 0 ? .05 : 0), K: inside ? [0, 1] : [1, 0], glow: 0 }), glow = (p, a, b, A, B) => A * (B / A) ** fade(p, a, b)
const dash = t => t <= 0 ? 0 : 60 * t + 560 * t * t      // the road itself shoots out in half a second
// the work, one kind after another: [when it starts, how far ahead of our car it goes up]. From there it keeps pace with the cars, and at the same time runs away down the road behind them
const KINDS = [[6.4, 14], [6.8, 13], [5.85, 11, 1, dash], [7.4, 5], [7.9, 3.5], [8.5, 5], [9.1, 3], [9.0, 5], [9.0, 5, .5]]      // the ground, kerbs, paint, barrier posts, rails, fence posts, wire, boards, plants (uDo in js/glsl.js); a third number: how fast it runs away
export const COLOUR = 13.0      // then the colour comes: the cars, a sweep down the road, the fences, the trees, and last the hills and the sky
const CARS = [13.0, 14.1], TURN = [13.9, 14.8, 15.6], FAR = [16.3, 17.6], sweep = t => t <= 0 ? 0 : 14 * t + 30 * t ** 2.7
const run = t => t <= 0 ? 0 : 4 * t + 14 * t ** 2.6, off = p => 600 * fade(p, 11.7, 12.9) ** 2      // off: at the end the work runs off ahead as well, behind the lens
const kind = p => ([t0, lead, slow = 1, go = run]) => { const F = q => along(q) + lead + off(q), B = q => along(t0) + lead - go(q - t0) * slow; return p <= t0 ? [-1e4, 1e4, 1, 1] : [F(p), B(p), F(p) - F(Math.max(t0, p - .9)), B(Math.max(t0, p - 1.0)) - B(p)] }
const LEVEL = [2.6, 2.7, 0]      // side by side, as they are when everything vanishes
// the rival beside our car: metres to the right, ahead, degrees turned
const BESIDE = [[SWAP, ...LEVEL], [6.4, 2.65, 2.0, 0], [8.0, 2.65, 2.0, 0], [8.8, 2.5, 3.6, 0], [9.6, 1.7, 5.6, 1], [10.5, 1.15, 6.4, 2], [11.7, 1.2, 6.9, 5], [13, 1.8, 7.2, 7.5]]      // our car draws level, then the rival gets away again
export const lens = u => lensAt(u + T0), lensAt = p => seen(line(LENS, p))
// before it: the race goes on in full colour while the lens backs off from our windscreen, past the rival, until both cars come at it side by side. w: seconds since the lens began to back off
export const LEAD = 3.92
const PULL = [[0, 89, .98, 1.19, -.077, .72, .964, 74], [.55, 97, 4.4, 1.15, -.1, .7, .85, 66], [1.15, 101, 10.4, 1.05, .2, 2.4, .75, 57], [1.9, 98, 13.2, 1.1, .8, 3.3, .78, 51], [LEAD, 95, 12.4, 1.15, 1.1, 2.9, .8, 50]], SPEED = [[0, 11], [.8, 30], [2.2, 30], [2.95, 5], [LEAD, CREEP]]      // at its end time itself slows down, until the cars hardly move
const ran = w => { let r = 0; for (let i = 0; i < 112; i++) r += line(SPEED, (i + .5) / 112 * w)[0] * w / 112; return r }
export function lead(w, o, from) { const v = seen(line(PULL, w)); return Object.assign(o, { pos: v.slice(0, 3), aim: v.slice(3, 6), fov: v[6], io: 1, out: true, calm: fade(w, .2, 1.4), race: from.race + ran(w), rival: from.rival, beside: [...LEVEL, 1 - fade(w, 0, 1.5)], lift: fade(w, 0, .7), dig: 1 - fade(w, .2, 1.1), shake: 0 }) }
export const stopped = from => ({ race: from.race + ran(LEAD), rival: from.rival, beside: LEVEL })
export function pause(u, o, from) {      // o: what js/cut.js has already set for this picture; from: the rival's place as the race stopped, and the race's time then
  from = { ...from, race: from.race + CREEP * (SWAP - T0) }      // time never quite stands still: the cars creep on over the grid until the race has moved
  const p = u + T0, v = lensAt(p), e = u > .01 ? 1 : 0, away = 1600 * (.4 / 1600) ** e      // u: seconds since the race stopped. e, away: everything but the cars and the road is gone from one picture to the next, and round them it is black
  Object.assign(o, { pos: v.slice(0, 3), aim: v.slice(3, 6), fov: v[6], io: 1, out: true, calm: 1, beside: [...LEVEL, 0], rival: from.rival, race: from.race - CREEP * Math.max(0, SWAP - p), clay: 1, grid: [from.race, clock(SWAP)], bend: e * (1 - fade(p, 4.95, 6.7)) })
  o.wave = p < COLOUR ? wave(u <= 0 ? 0 : 9e4 * e, true) : { c: [0, 0, 0], w: 9, K: p < FAR[1] + .3 ? Array(2).fill(1 - fade(p, TURN[0] + .15, TURN[0] + .9)) : [0, 0], glow: 0 }
  if (p >= COLOUR && p < FAR[1] + .3) o.hue = [-4 + 15 * clamp((p - CARS[0]) / (CARS[1] - CARS[0])), ...TURN.map((t, i) => p <= t ? -1e4 : along(p) - [9, 16, 45][i] + sweep(p - t)), clamp((p - FAR[0]) / (FAR[1] - FAR[0]))]
  if (u > .01 && p < SWAP) { o.marks = Array(4).fill(away); o.land = [away, away]; o.void = [lerp(3.2e4, 90, e ** .1), away] }
  if (p >= SWAP) {
    const q = along(p); o.race = clock(p); o.rival = HELD; o.digFrom = BACK_ - 14; o.was = { ...from, still: 1, k: 1 - fade(p, SWAP, 7.2) }; o.steer = -.67 * o.was.k; o.soft = 1 - fade(p, 11.0, 13); o.beside = [...line(BESIDE, p), fade(p, 10.4, 13)]
    if (p < COLOUR) { o.void = [glow(p, 10.7, 12.75, 90, 9.5e4), 1e5]
      o.make = { x: 0, kinds: KINDS.map(kind(p)), slab: .26 * fade(p, 5.2, 5.7), road: along(5.6) + 5 + dash(p - 5.6), back: along(5.6) + 5 - dash(p - 5.6), words: -40, far: clamp((p - 10.2) / 2.65), dome: p < 11.1 ? -1 : -.02 + 1.12 * fade(p, 11.1, 12.9), light: [q - 22 * fade(p, SWAP, 8), 12 + 128 * fade(p, SWAP, 9.5)] } }
  }
  // dark: no light spills in the lens, so black is black
  o.air = p < 9 ? 1 - e : fade(p, 10.8, 12.7); o.mist = p < SWAP ? 1 - e : fade(p, 14.7, 17.4); o.lift = 1 - fade(u, .1, 1.4); o.dig = fade(p, 9.4, 10.2); o.shake = 0; o.still = 1; o.dark = e * (1 - fade(p, 11.1, 12.9)); return o
}
