// small things on the rival's body, made in code and set down on its packed shape: exhausts, mesh and slats, tow loops, bonnet pins, canards, fuel cap, rain light, bolts; and the stickers and seams the shader draws on it
// Places are in the car's own space (metres): x right, y forward, z up. Every piece hangs on bone 0, the body.
import * as T from 'three'; import { PRINT } from './rims.js'; 
const v = (...a) => new T.Vector3(...a)
export const LED = 50, WEAVE = 3, LENS = 54
// ---- one picture with sixteen lines of lettering, white on black, two to a row
export const SLOTS = ['SLEIGHTECH RACING', 'NORTH STAR OIL', 'RUDOLPH BRAKES', 'MINT TYRES', 'TINSEL ELECTRONICS', '▲  TOW  ▲', 'MERRY  XMAS', 'HO HO HO', 'UP', 'DOWN', 'NORTH POLE RACING DEPT.', 'S. NICHOLAS', '✱ ✱ ✱ ✱ ✱ ✱', 'PUSH  /  RELEASE', 'JINGLE SUSPENSION', 'NOEL 98 OCTANE']
export const stickers = (own = {}) => { const c = Object.assign(document.createElement('canvas'), { width: 2048, height: 1024 }), g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 2048, 1024); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'
  SLOTS.forEach((s, i) => { s = own[i] ?? s; g.save(); if (own[i] === 'PORSCHE') { g.translate(512 + (i & 1) * 1024, 64 + (i >> 1) * 128); g.font = '800 92px "Avenir Next", Futura, Arial, sans-serif'; g.letterSpacing = '14px'; g.scale(980 / g.measureText(s).width, 1.12); g.fillText(s, 0, 5); g.restore(); return } g.translate(512 + (i & 1) * 1024, 64 + (i >> 1) * 128); g.font = [`italic 900 100px "Arial Black", Impact, sans-serif`, `800 104px "Avenir Next Condensed", "Arial Narrow", Arial, sans-serif`, `900 96px Futura, "Arial Black", sans-serif`][i % 3]; const w = g.measureText(s).width; g.scale(Math.min(1, 980 / w), 1); g.fillText(s, 0, 6); g.restore() }); const t = new T.CanvasTexture(c); t.colorSpace = T.NoColorSpace; t.anisotropy = 16; return t }
// the number on the doors, as wide as its white disc
export const number = t => { const c = Object.assign(document.createElement('canvas'), { width: 512, height: 512 }), g = c.getContext('2d'); g.fillStyle = 'rgb(232,217,186)'; g.fillRect(0, 0, 512, 512); g.fillStyle = 'rgb(18,18,19)'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = '700 330px "Helvetica Neue", Helvetica, Arial, sans-serif'; g.letterSpacing = '-10px'; g.fillText(t, 251, 374); const x = new T.CanvasTexture(c); x.colorSpace = T.NoColorSpace; x.anisotropy = 16; return x }
// ---- shader: letters, seams, wire mesh, lamps
export const OTHER = /* glsl */`
// the same car in our colours: what is white, red and gold on the rival is pine green, gold and cream on ours
#define C_W vec3(.97)
#define C_R vec3(.80, .06, .13)
#define C_G vec3(.80, .62, .25)
#define C_M C_R
float gAl = -1.;      // how much a spinning rim covers, where rival.js says so
// the second driver: what is green on ours is red here, and the other way round; gold, white and black stay
vec3 other(vec3 c) { float hi = max(c.r, max(c.g, c.b)) + 1e-4, k = sm(.25, .45, abs(c.r - c.g) / hi) * sm(.003, .012, hi); return c.r > c.g ? mix(c, vec3(c.g * .35 + .02 * c.r, c.r * .34, c.b * .6 + c.r * .07), k * sm(.45, .30, c.g / max(c.r, 1e-4))) : mix(c, vec3(min(c.g * 6.5, .62), c.g * .10, c.g * .16), k); }
`
export const RIVAL = /* glsl */`
uniform sampler2D uDec;
float ink(vec2 p, vec2 c, vec2 h, float k, vec2 dx, vec2 dy) { vec2 u = (p - c) / h * .5 + .5; if (min(u.x, u.y) < 0. || max(u.x, u.y) > 1.) return 0.; vec2 m = vec2(.25, .0625) / h; return textureGrad(uDec, vec2((mod(k, 2.) + u.x) * .5, 1. - (floor(k * .5) + 1. - u.y) * .125), dx * m, dy * m).r; }
float seg_(vec2 p, vec2 a, vec2 b) { p -= a; b -= a; return length(p - b * sat(dot(p, b) / dot(b, b))); }
float box_(vec2 p, vec2 h, float r) { vec2 q = abs(p) - h + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
// stickers and shut lines on the shell; a: which way the panel looks
void dress(inout Surf s, inout vec3 n, vec3 a, vec3 rn, float px) {
  vec3 p = vR; float d = 9.; 
  const vec3 K = vec3(.012, .012, .014), W = vec3(.90, .89, .86);
  vec2 q, dx, dy;
  if (a.y > a.x && a.y > .45 && p.y < -1.6) { q = p.xz; dx = dFdx(q); dy = dFdy(q);
    float split = .16 + (p.z - .6) * .7; s.col = mix(s.col, K, ink(q, vec2(-.375, .612), vec2(.165, .0206), 0., dx, dy)); s.col = mix(s.col, K, ink(q, vec2(-.385, .432), vec2(.155, .0194), 1., dx, dy)); s.col = mix(s.col, W, ink(q, vec2(.400, .612), vec2(.140, .0175), 2., dx, dy)); s.col = mix(s.col, W, ink(q, vec2(.400, .432), vec2(.140, .0175), 14., dx, dy));
    d = min(abs(abs(p.x) - .556) + step(.655, p.z) + step(p.z, .335), abs(p.z - .398) + step(.556, abs(p.x))); d = min(d, abs(box_(p.xz - vec2(0., .519), vec2(.285, .078), .012))); }
  else if (a.y > a.x && a.y > .45 && p.y > 1.6) { q = vec2(-p.x, p.z); dx = dFdx(q); dy = dFdy(q); s.col = mix(s.col, K, ink(q, vec2(0., .468), vec2(.17, .0212), 0., dx, dy)); s.col = mix(s.col, K, max(ink(q, vec2(-.50, .53), vec2(.10, .0125), 3., dx, dy), ink(q, vec2(.50, .53), vec2(.10, .0125), 1., dx, dy))); d = abs(abs(p.x) - .60) + step(.60, p.z); }
  else if (a.x > .55) { float e = sign(p.x); q = vec2(p.y * e, p.z); dx = dFdx(q); dy = dFdy(q); float y0 = .492 * e; float k = 0.; k = max(k, ink(q, vec2(y0, .790), vec2(.128, .0160), 11., dx, dy)); k = max(k, ink(q, vec2(y0, .744), vec2(.128, .0160), 4., dx, dy)); k = max(k, ink(q, vec2(y0, .698), vec2(.128, .0160), 2., dx, dy)); s.col = mix(s.col, K, k); s.col = mix(s.col, lum(s.col) > .35 ? K : W, ink(q, vec2(-1.75 * e, .72), vec2(.14, .0175), 3., dx, dy)); 
    d = min(abs(p.y + 1.985 + (p.z - .5) * .10) + step(.665, p.z), abs(p.y - 1.93 + (p.z - .5) * .25) + step(.62, p.z)); d = min(d, abs(length(p.yz - vec2(-.80, .80)) - .066)); }
  else if (rn.z > .5 && p.y > .95) { d = min(abs(abs(p.x) - .50 + (p.y - .95) * .06) + step(1.98, p.y), abs(p.y - 1.98 + p.x * p.x * .22) + step(.45, abs(p.x))); }
  else if (rn.z < -.4 && p.z > 1.1) { q = p.xy * vec2(1., -1.); dx = dFdx(q); dy = dFdy(q); s.col = mix(s.col, W, ink(q, vec2(0., 2.05), vec2(.56, .070), 6., dx, dy)); }
  if (rn.z > .4 && p.y < -1.7 && p.z > 1.1) { q = p.xy; dx = dFdx(q); dy = dFdy(q); s.col = mix(s.col, W, ink(q, vec2(0., -2.065), vec2(.42, .0525), 6., dx, dy)); d = min(d, abs(abs(p.x) - .60)); }
  float ln = sm(.0021 + px, .0011, d); s.col *= 1. - .92 * ln; s.coat *= 1. - ln; s.rough = mix(s.rough, .9, ln); n = bump(n, vP, -.0022 * sm(.0052, .0010, d) * sm(.004, .0008, px));
  float nv = sat(dot(n, normalize(uEye - vP))), fl = vn3(vR * 1700.) - .5, near = sm(.0020, .0003, px); s.col *= 1. + fl * near * .35; s.col += vec3(.020, .024, .034) * pow(1. - nv, 3.) * lum(s.col); s.rough = min(s.rough, .34); s.coat = max(s.coat, .9 * (1. - ln)); vec3 pl = vec3(vn3(vR * 120.), vn3(vR * 120. + 31.), vn3(vR * 120. + 67.)) - .5; n = normalize(n + pl * .012 * sm(.004, .0010, px)); }
// six-sided wire in front of the dark openings; q: the opening's plane
void wire(inout Surf s, inout vec3 n, vec2 q, float px) { float k = 6.2831853 / .0165, h = cos(k * q.x) + cos(k * (-.5 * q.x + .8660254 * q.y)) + cos(k * (-.5 * q.x - .8660254 * q.y)), f = sm(.0028, .0075, px), web = mix(sm(-.55, -.95, h), .30, f); s.col = mix(vec3(.0012), vec3(.16, .16, .17), web); s.metal = .8 * web; s.rough = mix(.9, .38, web); s.sky *= mix(.12, .9, web); n = bump(n, vP, web * .0016 * (1. - f)); }
// the lamps: behind a clear skin three light pipes lie in a black trough, each a row of cells; seen from the side they move against the frame
void lamp(inout Surf s, vec3 n, vec3 v) { vec3 e = v * mat3(uCar); float x = abs(vR.x), z = vR.z; vec2 par = vec2(e.x * sign(vR.x), e.z) / max(abs(e.y), .35) * .012; x -= par.x; z -= par.y; float t = (z - .748 - (x - .66) * .012) / .024, row = floor(t + .5), f = t - row, on = step(abs(row), 1.5), c = fract(x / .0125) - .5; float pipe = sm(.36, .22, abs(f)) * on, cell = sm(.47, .36, abs(c)), hot = exp(-f * f * 60.) * (.55 + .45 * exp(-c * c * 18.));
  float rim = sm(.0040, .0016, abs(abs(z - .748) - .0405)); s.col = vec3(.022, .002, .002); s.coat = 1.; s.rough = .12; s.emit = (vec3(1., .020, .010) * (.035 + pipe * mix(.35, 1., cell) * (.55 + 1.6 * hot) + rim * .9) + vec3(1., .30, .16) * pipe * cell * hot * hot * .55) * (.62 + uBrk * .42) / max(uExp, 1e-4) * .62; }
// light on turned metal: bright fans where the grooves stand across the way to the sun and to the eye
float fan(vec3 axis, vec3 rad) { vec3 t = normalize(cross(axis, rad)), h = normalize(uSunDir + normalize(uEye - vP)), k = normalize(vec3(0., 0., 1.) + normalize(uEye - vP)); float a = dot(t, h), b = dot(t, k); return exp(-a * a * 60.) + .55 * exp(-b * b * 26.); }
// the spokes at speed: each pair drawn out along its path, so that a soft picture of it stays
void spun(inout Surf s) { float r = length(vR.yz), a = atan(vR.z, vR.y), q = clamp((r - .050) / .200, 0., 1.), off = (.0085 + .030 * pow(q, 1.3)) / r, w = .0072 / r, h = .085, m = 6.2831853 / 10., x = (fract(a / m) - .5) * m, c = 0.; for (int i = -1; i < 2; i++) for (int j = 0; j < 2; j++) { float d = abs(x - float(i) * m - (j == 0 ? -off : off)); c += clamp((w + h - d) / (2. * min(w, h)), 0., 1.) * min(1., w / h); }
  float mean = 4. * w / m, k = mix(mean, c, .8); vec3 ax = uCar[0].xyz, rd = normalize(uCar[1].xyz * vR.y + uCar[2].xyz * vR.z); gAl = clamp(k * 1.05 + .10 + .5 * sm(.225, .246, r) + .6 * sm(.062, .050, r), 0., .93); s.col = vec3(.86, .60, .22) * mix(.55, 1.05, sat(k * 1.4)); s.metal = .85; s.rough = .36; s.coat = 0.; float f = fan(ax, rd); s.emit = vec3(1., .74, .34) * f * .30 * (.35 + k) * s.sky * uDay * dot(uSunCol, vec3(.33)) * .30; }
// what is written on the tyre's wall, and the red ring of the soft mixture; at speed the letters are drawn out
void wall_(inout Surf s, float r, float R, float a, float side) { float t = sm(.05, .35, uTurn), q = r / R, k = 0., v = (r - (R * .885)) / .032 + .5; if (v > 0. && v < 1.) for (int i = 0; i < 9; i++) { float u = (fract((-side * a + (float(i) - 4.) * .020 * t) / 6.2831853 * 3.) - .5) * 2.0943951 * r / .256 + .5; if (u > 0. && u < 1.) k += textureLod(uDec, vec2((1. + u) * .5, 1. - (2. - v) * .125), 1.5).r / 9.; }
  s.col = mix(s.col, vec3(.74, .73, .70), k * .9); float ring = sm(.0032, .0020, abs(r - R * .800)); s.col = mix(s.col, vec3(.52, .018, .028), ring * .92); s.rough = mix(s.rough, .5, max(k, ring)); }
// a lamp's glass: a hot burner behind a thick lens with a cut-off edge, rings where the glass is stepped
#ifdef UV
void lens_(inout Surf s, vec3 n, vec3 v) { float r = length(vUv), nv = sat(dot(n, v)), core = exp(-r * r * 5.) * (.35 + .65 * nv), step_ = sm(.03, .0, abs(r - .80)) + sm(.02, .0, abs(r - .92)); s.col = vec3(.02, .024, .03); s.metal = 0.; s.rough = .04; s.coat = 1.; s.emit = (vec3(1., .95, .84) * core * 5.5 + vec3(.40, .60, 1.) * (.10 + .55 * step_) * .8) / max(uExp, 1e-4) * .55; }
#endif
// brake discs: turned rings, drilled holes drawn out into circles, a dull glow when the car slows
void disc(inout Surf s, inout vec3 n, float px) { float r = length(vR.yz), a = atan(vR.z, vR.y), t = sm(.05, .35, uTurn), g = vn2(vec2(r * 1500., 1.)) * .55 + vn2(vec2(r * 380., 5.)) * .45, c = 0.; float fr = step(.028, abs(abs(vR.x) - .072)), R = vBo < 5 ? .204 : .192, q = (r - .116) / (R - .116);
  float sw = (fract((a + q * 1.1 * sign(vR.x)) / 6.2831853 * 12.) - .5) / 12. * 6.2831853 * r, slot = sm(.0022, .0014, abs(sw)) * step(.10, q) * step(q, .92), row = q * 5.4, f = (fract((a + floor(row) * .13 + q * .4) / 6.2831853 * 30.) - .5) / 30. * 6.2831853 * r, hole = sm(.0036, .0026, length(vec2(f, (fract(row) - .5) / 5.4 * (R - .116)))) * step(.06, q) * step(q, .96); float still = max(slot, hole), run = .10 + .26 * sm(.0040, .0018, abs(fract(row) - .5) / 5.4 * (R - .116)); float h = mix(still, run + still * .22, t);
  vec3 ax = uCar[0].xyz, rd = normalize(uCar[1].xyz * vR.y + uCar[2].xyz * vR.z); float fl = fan(ax, rd); s.col = vec3(.50, .505, .52) * mix(.70, 1.12, g) * (.62 + .9 * fl) * (1. - .85 * h); s.col = mix(s.col, vec3(.30, .34, .48), .35 * sm(.55, .95, q) * (1. - h)); s.metal = 1. - .6 * h; s.rough = .26 + .16 * g; s.coat = 0.; s.emit = vec3(1., .20, .03) * sm(.35, 1., q) * (.0005 + .0045 * max(uBrk - 4., 0.)) / max(uExp, 1e-4) * .4 * (1. - h) + uSunCol * vec3(.9, .95, 1.) * fl * .016 * s.sky * uDay * (1. - h); }
// paint with a line of letters in white; the slot is counted from 1 in the whole part of vUv.x
#ifdef UV
void print_(inout Surf s) { if (vUv.x > 1. && vUv.y > 0. && vUv.y < 1.) { float k = floor(vUv.x) - 1., f = fract(vUv.x); float t = f < .002 || f > .998 ? 0. : textureLod(uDec, vec2((mod(k, 2.) + f) * .5, 1. - (floor(k * .5) + 1. - vUv.y) * .125), max(0., log2(length(vec2(dFdx(vUv.y), dFdy(vUv.y))) * 128.) - .5)).r; s.col = mix(s.col, vec3(.90, .89, .86), t); } }
#endif

`
