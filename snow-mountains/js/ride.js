// the end of the film, one lens move without a cut. v: seconds since the race goes on again after the pause (START_ of the film).
// From above the lens sinks behind the rival while time crawls, goes along its side at full speed, our car comes up on the left and they fight nose to nose in front of the lens; then it goes through our windscreen, past the driver, into the seat where the film began.
// While everything is dark in the pause the race moves from time 514.6 to BACK_, where there is road enough for all of this (js/cut.js, SWAP)
import { line, fade } from './keys.js'
export const START_ = 30.32, BACK_ = 867.6, DARK = 17.3, END_ = 18.2, SHIFTS = [2.15, 4.9, START_ + 6.9, START_ + 16.0]
const RACE = [[0, BACK_], [1.6, BACK_ + 1.6], [3.0, BACK_ + 8], [4.4, BACK_ + 31], [6.0, BACK_ + 78], [END_, BACK_ + 444], [END_ + 1, BACK_ + 474]]
export const raceAt = v => line(RACE, v)[0]
// where both cars were recorded on this stretch: race time, our place across the road (metres, + is right), the rival's, how far ahead of us it was
const REC = [[855, 1.20, -2.32, 3.4], [867, 1.15, -2.04, 4.2], [880, 1.10, -1.44, 5.3], [900, 1.06, -.01, 7.0], [920, 1.27, 1.50, 8.1], [940, 2.11, 2.17, 8.5], [960, 2.34, 2.37, 8.7], [980, 2.52, 2.44, 9.0], [1000, 2.36, 2.19, 9.3], [1020, 2.03, 1.81, 9.5], [1040, 1.42, .95, 9.8], [1060, .15, -.49, 10], [1080, -1.36, -1.70, 10], [1100, -2.06, -2.11, 10], [1120, -2.29, -2.39, 10.1], [1140, -2.53, -2.34, 10.1], [1160, -1.96, -1.48, 10.2], [1180, -.93, -.66, 10.3], [1200, -.30, -.01, 10.4], [1220, .60, .97, 10.5], [1240, 1.67, 1.99, 10.5], [1260, 2.46, 2.52, 10.4], [1280, 2.47, 2.41, 10.4], [1300, 2.33, 2.29, 10.5], [1318, 2.23, 2.19, 10.5]]
// where they drive in the film
const OURS = [[855, 3.24], [BACK_, 3.24], [905, 2.9], [945, 1.0], [985, -.45], [1040, -.60], [1085, -.30], [1130, -.75], [1200, -.55], [1319, -.35]], THEIRS = [[855, 5.30], [BACK_, 5.30], [900, 4.6], [945, 3.1], [1000, 2.55], [1040, 2.45], [1085, 2.05], [1130, 2.40], [1200, 2.60], [1319, 2.60]]
// how far our line (and the rival's with it) moves to the right of the recorded one on this stretch
export const over = r => line(OURS, r)[0] - line(REC, r)[0]
const AHEAD = [[0, 7.32], [3.0, 7.6], [4.6, 6.6], [6.2, 3.6], [7.6, 1.2], [8.8, .1], [10.0, .5], [11.4, 1.6], [13.2, 3.6], [15.0, 5.4], [END_, 5.9]]
// the rival: metres to the right of its recorded line, metres ahead, degrees it is turned
export const HELD = [4.999,3.033,7.110]
const rival = v => { const r = raceAt(v), [own, red, gap] = line(REC, r), k = fade(v, 0, 2.6), q = [line(THEIRS, r)[0] - red - over(r), line(AHEAD, v)[0] - gap, line([[0, 7.2], [2.6, 4], [4.6, -1.5], [6.2, 1], [7.8, 0], [9.0, 1.6], [10.0, -1], [11.5, 0], [END_, 0]], v)[0]]; return HELD.map((h, i) => h + (q[i] - h) * k) }
// the lens. OWN: beside or in our car; RED: beside the rival. Seconds, place, what it looks at, degrees wide
const OWN = [[0, -1.7, 3.8, 18.8, -.7, 3.8, 0, 54], [1.1, -1.5, 2.4, 16.2, -.1, 4.3, 0, 55], [2.2, -.2, -2.2, 9.6, 1.0, 5.6, .2, 57], [3.2, .8, -1.4, 4.6, 1.6, 6.6, .5, 60], [4.4, 1.2, 1.4, 2.0, 1.8, 7.0, .6, 60]]
const RED = [[2.6, -.6, -8.6, 3.2, .1, -.4, .5, 60], [3.8, .5, -6.0, 1.15, .2, 0, .62, 58], [4.8, 1.9, -4.4, .80, .25, .2, .62, 58], [5.8, 2.45, -1.6, .85, -.1, .3, .62, 64], [6.9, 2.35, 2.4, .85, -.4, .1, .60, 64], [7.9, 1.0, 5.6, .80, -1.2, -.4, .62, 60], [8.8, -1.0, 6.6, .74, -1.4, -.6, .62, 58], [9.8, -2.0, 6.4, .76, -2.0, -.6, .70, 57], [11.2, -2.6, 5.4, .9, -2.8, -.6, .8, 58]]
const IN = [[9.0, 1.2, 7.4, .74, .8, .4, .66, 58], [10.2, .75, 6.4, .80, .3, .2, .78, 57], [11.2, .15, 4.4, 1.08, -.20, -.1, .88, 60], [11.9, .08, 2.3, 1.20, -.28, -.3, .90, 65], [12.6, .14, 1.12, 1.045, -.28, -.25, .84, 68], [13.1, .22, .62, .96, -.30, -.14, .80, 75], [13.7, .32, .10, .955, -.33, -.02, .76, 88], [14.4, .350, -.46, .955, -.32, .14, .70, 102], [15.2, .347, -.82, .954, -.31, .265, .669, 109], [END_, .350, -.83, .956, -.305, .268, .670, 109]]
const cam = v => ({ pos: v.slice(0, 3), aim: v.slice(3, 6), fov: v[6] })
export function ride(v, f) { v = Math.round(v * 1e6) / 1e6
  const a = v < 7 ? cam(line(OWN, v)) : cam(line(IN, v)), k = v < 7 ? fade(v, 2.2, 4.2) : 1 - fade(v, 9.0, 11.0), b = cam(line(RED, v)), in_ = fade(v, 12.45, 13.0)
  const o = { race: raceAt(v), rival: rival(v), space: 'own', ...a, two: k > 0 ? { ...b, k } : undefined, io: 1 - in_, out: v < 12.7, soft: .85 * fade(v, 11.7, 12.7) - .85 * fade(v, 13.6, 15.4), calm: 1 - fade(v, 11.1, 12.3), shake: .5 * fade(v, 1.5, 4) * (1 - .4 * fade(v, 12.5, 13.5)) + .7 * fade(v, 13.8, 15.4) }
  if (k > 0) o.fov = a.fov + (b.fov - a.fov) * k
  o.dig = (1 + .4 * fade(v, 1, 3)) * (1 - fade(v, 4.4, 6.2)); o.digFrom = BACK_ - 14; o.mist = 1 - .5 * fade(v, 4.5, 7); o.spray = { slow: v < 3 ? 1 - .5 * fade(v, 0, 2) : .5 + .5 * fade(v, 3, 4.6), ap: .003 * fade(v, 3.2, 4.0) * (1 - fade(v, 4.6, 5.6)), foc: 5.5 }
  o.still = 1 - fade(v, 2.6, 4.2); o.gear = f < SHIFTS[2] + .04 ? 3 : f < SHIFTS[3] + .04 ? 4 : 5; o.lap = 131.85 + v; o.dim = fade(v, DARK, END_ - .1); return o
}
