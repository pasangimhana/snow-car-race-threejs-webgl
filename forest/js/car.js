// our car, the driver and the red car: one shader, points moved by up to four bones, parts that slide in or grow
import { number, stickers, RIVAL, OTHER } from './rival.js'; import * as T from 'three'; import { COMMON } from './glsl.js'; import { geometry, picture } from './data.js'; import { rims } from './rims.js'; import { FROST, FROST_MAIN, SEAT, NINE, skin, park, wipers, sweep } from './wiper.js'; const TWIN = ['helmet', 'suit', 'gloves', 'belts', 'hans', 'rim']; import { hinge } from './hinge.js'; import { paddles, belong, RIGHT, NONE, EXTRA, FACE } from './paddles.js'; import { wheel, gone, HIDES } from './wheel.js'
const VERT = /* glsl */`
in vec3 position; in vec3 normal; in vec4 acol, aprm, sw, sky; in uvec4 si;
#ifdef ORD
in float ord;
#endif
#ifdef UV
in vec2 uv; out vec2 vUv;
#endif
uniform vec4 uShow; out float vHand;
#ifdef HELM
in vec4 iOff;
#endif
#ifdef FING
in vec4 iFin; uniform mat4 uFin[4], uPad, uPadI; uniform vec2 uPadK;      // uPad: from the car to the right paddle, uPadI back; uPadK: the height of the face the fingers lie on, and whether they do
#endif
uniform highp sampler2D uBones; uniform mat4 uCar, uVP; uniform vec3 uOff, uDir; uniform float uFront, uGrow, uSwell;
flat out int vBo; out vec3 vP, vN, vR, vRN, vBent; out vec4 vC; flat out int vCls; out vec4 vQ; out float vSky, vOrd, vCut;
mat4 bone(uint i) { int k = int(i) * 3; vec4 a = texelFetch(uBones, ivec2(k, 0), 0), b = texelFetch(uBones, ivec2(k + 1, 0), 0), c = texelFetch(uBones, ivec2(k + 2, 0), 0); return transpose(mat4(a, b, c, vec4(0, 0, 0, 1))); }
void main() {
  mat4 M = bone(si.x) * sw.x; if (sw.y > 0.) M += bone(si.y) * sw.y; if (sw.z > 0.) M += bone(si.z) * sw.z; if (sw.w > 0.) M += bone(si.w) * sw.w;
  vec3 r = position; vOrd = 0.;
#ifdef ORD
  vOrd = ord;
#endif
  vCut = uFront - dot(r, uDir);
#ifdef GROW
  vCut = uGrow - vOrd;
#endif
#ifdef MUSCLE
  { float e = 1. - 2. * abs(vOrd - .5); vCut = uGrow * 1.15 - (1. - e) ; r -= normal * (1. - uSwell) * .007; }
#endif
  vec3 p = (M * vec4(r, 1.)).xyz + uOff; { uvec4 b = uvec4(greaterThan(si, uvec4(52u))) * 25u; b = si - b; vec4 w = vec4(equal(b, uvec4(33u))) + vec4(equal(b, uvec4(34u))) + .72 * (vec4(equal(b, uvec4(37u))) + vec4(equal(b, uvec4(40u))) + vec4(equal(b, uvec4(43u))) + vec4(equal(b, uvec4(46u)))); vHand = dot(w, sw); }
#ifdef HELM
  p += iOff.xyz * uShow.z;
#endif
  mat3 Mr = mat3(M);
#ifdef FING
  { float f = dot(iFin, vec4(1.)); if (f > .001) { mat4 F = mat4(1.) * (1. - f) + uFin[0] * iFin.x + uFin[1] * iFin.y + uFin[2] * iFin.z + uFin[3] * iFin.w; p = (F * vec4(p, 1.)).xyz; Mr = mat3(F) * Mr; if (uPadK.y > 0.) { vec3 q = (uPad * vec4(p, 1.)).xyz; float in_ = smoothstep(.1690, .1638, q.x) * step(.10, q.x) * uPadK.y; q.z = min(q.z, mix(q.z, uPadK.x, in_)); p = (uPadI * vec4(q, 1.)).xyz; } } /* a soft fingertip goes flat on the blade */ }
#endif
  mat3 R = mat3(uCar) * Mr; vP = (uCar * vec4(p, 1.)).xyz; vN = R * normal;
#ifdef VIS
  { vec3 e = normalize((position - vec3(-.37, -.435, .925)) / vec3(.0172, .0276, .0420)); if (uShow.x > .5) vN = R * normalize(mix(normal, e, .92)); }
#endif
  vR = position; vRN = normal; vBent = R * sky.yzw; vSky = clamp((sky.x * 127. + 128.) / 255., 0., 1.); vC = vec4(acol.rgb * acol.rgb, 1.); vCls = int(acol.a * 255. + .5); vBo = int(si.x); vQ = aprm;
#ifdef UV
  vUv = uv;
#endif
  gl_Position = uVP * vec4(vP, 1.);
#ifdef HELM
  if (uShow.x > .5 && abs(iOff.w) > .5) gl_Position = vec4(9., 9., 9., 1.);
#ifdef LINE
  if (iOff.w < -.5) gl_Position = uVP * vec4(vP, 1.);
  if (iOff.w > .2) gl_Position = vec4(9., 9., 9., 1.);
#endif
  if (false) gl_Position = vec4(9., 9., 9., 1.);
#endif
}`
const FRAG = /* glsl */`
#ifdef FING
#define CUFF true
#else
#define CUFF false
#endif
uniform vec4 uShow; uniform sampler2D uHelT, uGlvT, uKnit, uCamT; in float vHand; uniform float uNet, uDrv; uniform sampler2D uRiv; uniform float uBrk, uOwn, uTail; flat in int vBo; in vec3 vP, vN, vR, vRN, vBent; in vec4 vC, vQ; flat in int vCls; in float vSky, vOrd, vCut;
#ifdef UV
in vec2 vUv;
#endif
uniform float uSunK, uMask, uLit, uBounce, uOpen, uAlpha, uSkyK, uShade, uPaint; uniform sampler2D uTex, uTexB, uTexC, uLeather, uCloth; uniform float uTftK; uniform float uBox; uniform vec3 uTint, uTrim; uniform vec4 uSkin, uBand4; uniform mat4 uCar; uniform float uTurn, uRoad; uniform vec3 uGlove; uniform vec4 uRim;
layout(location = 0) out vec4 o;
vec3 bump(vec3 n, vec3 p, float h) { vec3 a = dFdx(p), b = dFdy(p), r1 = cross(b, n), r2 = cross(n, a); float d = dot(a, r1); vec3 g = sign(d) * (dFdx(h) * r1 + dFdy(h) * r2); return normalize(abs(d) * n - g + n * 1e-12); }
// a racing tyre: grooves round it, cuts in the shoulders, rings and ribs on the wall, dust, worn edges and packed snow. u: across the tread -1..1, r: distance from the hub, R: the tyre's size, a: angle, t: how much it is a blur (1: it turns too fast to see anything but rings)
void rubber(inout Surf s, inout vec3 n, float u, float r, float R, float a, float t, float px) {
  float run = sm(R - .030, R - .012, r), f = sm(.0060, .0012, px), au = abs(u), k = a / 6.2831853, h = 0.;
  float gv = max(max(sm(.075, .050, abs(au - .22)), sm(.060, .038, abs(au - .60))), sm(.028, .012, abs(au - .90)) * .6);
  float cut = fract(k * 58. + au * 1.7 + sign(u) * .23), sl = sm(.09, .055, abs(cut - .5)) * sm(.60, .66, au), sl2 = sm(.050, .030, abs(fract(k * 58. - u * 2.2) - .5)) * sm(.24, .29, au) * sm(.60, .55, au) * .7; float g = max(gv, max(sl, sl2) * (1. - t)) * run;
  float wall = 1. - run, q = r / R, rib = sin(r * 1650.) * sm(.80, .815, q) * sm(.885, .87, q), lip = sm(.006, .002, abs(q - .905) * R) + sm(.005, .002, abs(q - .745) * R), kn = sin(a * 420.) * sm(.915, .925, q) * sm(.955, .945, q) * (1. - t);
  h = -.0065 * g + wall * (.0007 * rib * sm(.0014, .0005, px) + .0016 * lip + .0006 * kn) - .0012 * run * vn2(vec2(u * 9., mix(a * 40., 3., t))) + .0005 * vn2(vec2(r * 900., mix(a * 260., 1., t))) * (1. - g); n = bump(n, vP, h * f);
  float ring = vn2(vec2(r * 260. + u * 11., 4.)) * .6 + vn2(vec2(r * 70. + u * 5., 9.)) * .4, spot = fb2(vec2(a * 7., r * 34. + u * 3.)), du = mix(spot, ring, .35 + .65 * t);
  s.col = mix(vec3(.0125, .0125, .0130), vec3(.050, .049, .047), sm(.30, .78, du) * mix(.55, .85, run)); s.col *= mix(1., .55 + .9 * vn2(vec2(a * 300., r * 700. + u * 90.)), f * (1. - t) * .8); s.col = mix(s.col, vec3(.0045), g * .85 * mix(.45, 1., f)); s.col = mix(s.col, SNOW * .62, clamp(g * sm(.42, .70, mix(vn2(vec2(a * 9., u * 4.)), ring, t)) * .55 + wall * sm(.62, .86, du) * .16 + run * sm(.66, .9, du) * .14, 0., .8));
  s.rough = mix(.62, .80, max(du, run * .6)); s.spec = .42; s.metal = 0.; s.coat = 0.; s.sky *= 1. - .6 * g; }
float seg3(vec3 p, vec3 b) { return length(p - b * sat(dot(p, b) / dot(b, b))); }
float seg2(vec2 p, vec2 b) { return length(p - b * sat(dot(p, b) / dot(b, b))); }
vec3 tri(sampler2D t, vec3 p, vec3 n, float s) { vec3 a = abs(n); vec2 q = a.x > a.y && a.x > a.z ? p.yz : a.y > a.z ? p.xz : p.xy; return texture(t, q * s).xyz * 2. - 1.; }
// what stands round the car, seen in its paint and glass: road, verge, rail and trees at their true height for this point, then the sky. soft 0..1: how blurred
vec3 round_(vec3 p, vec3 r, float soft) {
  float hz = max(length(r.xy), 1e-3), el = r.z / hz; vec2 d = r.xy / hz, w = p.xy + d * 28.; float h = max(dot(p - uCar[3].xyz, uCar[2].xyz) - uRoad, .02); vec3 E = (irr(vec3(0., 0., 1.)) + uSunCol * max(uSunDir.z, 0.)) * .31831, c = skyAt(normalize(vec3(r.xy, max(r.z, .02))), .6 + soft * 7. + 4.6 * uSkyMix); c = mix(vec3(lum(c)), c, mix(.92, .62, uSkyMix)) * mix(.90, .88, uSkyMix);
  float tw = w.x * .23 + w.y * .31, pk = pow(1. - 2. * abs(fract(tw) - .5), 1.4) * (.35 + .65 * h1(vec2(floor(tw), 3.))), wall = .11 + .17 * fb2(w * .21) + .04 * vn2(w * 1.7) + mix(.20 * pk, .08, sat(soft * 3.)), s = .006 + soft * .35; float shade = .35 + 1.1 * fb2(vec2(dot(w, vec2(.9, .7)), el * 22.) * 1.3); vec3 leaf = vec3(.075, .090, .088) * mix(shade, .85, soft) * E * mix(1.5, .7, sat(dot(d, uSunDir.xy) * .5 + .5)); c = mix(leaf, c, sm(wall - s, wall + s, el));
  float at = h + el * 8.5, b = .03 + soft * 2.; vec3 verge = vec3(.56, .60, .66) * E; c = mix(verge, c, sm(.12 - b, .16 + b, at)); float rail = sm(.30 - b, .34 + b, at) * sm(.80 + b, .74 - b, at); c = mix(c, vec3(.42, .43, .44) * E * (.62 + .30 * sin(at * 40.) * (1. - sat(soft * 5.))), rail * .85);
  float g = sm(.02 + soft * .25, -.02 - soft * .25, at); if (g > 0.) { float t = min(h / max(-el, .02), 9.); vec3 q = p + vec3(d * t, -h), a = vec3(.040, .042, .046) * E * mix(.92 + .16 * vn2(q.xy * 3.), 1., soft); a *= mix(1., under(q + uCar[2].xyz * .1), .9); c = mix(c, a, g); }
  return c; }
// two long light boxes above the car, a dim one between them and a low one on each side; q: point, r: direction, both in the car's own space
vec3 boxes(vec3 q, vec3 r, float soft) {
  float s = .10 + soft * 1.6; vec3 o = vec3(.010); if (r.z > .02) { vec2 h = q.xy + r.xy / r.z * (3.1 - q.z); float e = sm(3.4 + s, 2.6 - s, abs(h.y + .2)); o += vec3(1., .975, .94) * sm(.42 + s, .42 - s * .4, abs(abs(h.x) - 1.55)) * e * 1.05 / (1. + soft * 2.) + vec3(.8, .9, 1.) * sm(1.4, .2, abs(h.x)) * e * .10; }
  float a = abs(r.x); if (a > .05) { float t = (3.8 - q.x * sign(r.x)) / a; vec2 h = q.yz + r.yz * t; o += vec3(.82, .91, 1.) * sm(.55 - s, .75 + s, h.y) * sm(1.75 + s, 1.35 - s, h.y) * sm(3.2 + s, 1.6, abs(h.x)) * .42 / (1. + soft); } return o; }
uniform float uCabin;
// daylight in the cabin: the windscreen and the two side windows as bright areas (their exact share of what a surface sees), their mirror image in what shines, and a little light from wall to wall
vec3 side_(vec3 a, vec3 b) { float c = clamp(dot(a, b), -.9999, .9999); vec3 x = cross(a, b); return x * (acos(c) / max(length(x), 1e-5)); }
float seen_(vec3 q, vec3 n, vec3 a, vec3 b, vec3 c, vec3 d) { vec3 m = (a + b + c + d) * .25 - q; a = normalize(a - q); b = normalize(b - q); c = normalize(c - q); d = normalize(d - q); vec3 F = (side_(a, b) + side_(b, c) + side_(c, d) + side_(d, a)) / 6.2831853; if (dot(F, m) < 0.) F = -F; float l = length(F); return max(dot(F, n) + l * l * .35, 0.) / (1. + l * .35); }
float pane_(vec3 q, vec3 r, float w) { const vec3 N = vec3(0., .3078, .9515), P = vec3(0., 1.10, .72); float o = 0., k = dot(r, N), t = dot(P - q, N) / (abs(k) < 1e-4 ? 1e-4 : k); if (t > 0.) { vec3 h = q + r * t; float s = w * (.05 + t); o = sm(.66 + s, .60 - s, abs(h.x)) * sm(.52 + s, .46 - s, abs(h.y - .59)); }
  t = ((r.x < 0. ? -.74 : .74) - q.x) / (abs(r.x) < 1e-4 ? 1e-4 : r.x); if (t > 0.) { vec3 h = q + r * t; float s = w * (.05 + t); o = max(o, sm(.62 + s, .56 - s, abs(h.y - .05)) * sm(.15 + s, .12 - s, abs(h.z - .825))); } return o; }
vec3 cabin(Surf s, vec3 p, vec3 n) {
  mat3 C = mat3(uCar); vec3 q = (uInv[0] * vec4(p, 1.)).xyz, m = n * C, v = normalize(uEye - p), r = reflect(-v, n), e = r * C;
  float in_ = sm(.90, .80, abs(q.x)) * sm(-1.10, -.92, q.y) * sm(1.35, 1.10, q.y) * sm(.10, .20, q.z); if (in_ <= 0.) return vec3(0.);
  vec3 Lf = irr(normalize(C * vec3(0., .93, .36))) * .31831, Ll = irr(normalize(C * vec3(-.97, 0., .24))) * .31831, Lr = irr(normalize(C * vec3(.97, 0., .24))) * .31831; Lf = mix(vec3(lum(Lf)), Lf, .55); Ll = mix(vec3(lum(Ll)), Ll, .55); Lr = mix(vec3(lum(Lr)), Lr, .55);
  float a = seen_(q, m, vec3(-.72, 1.10, .72), vec3(.72, 1.10, .72), vec3(.55, .08, 1.05), vec3(-.55, .08, 1.05)), b = seen_(q, m, vec3(-.84, .72, .69), vec3(-.84, -.52, .69), vec3(-.65, -.42, .97), vec3(-.65, .12, .97)), c = seen_(q, m, vec3(.84, .72, .69), vec3(.84, -.52, .69), vec3(.65, -.42, .97), vec3(.65, .12, .97));
  float open = mix(.30, 1., sm(.0, .25, s.sky)); vec3 all = (Lf * 2. + Ll + Lr) * .25; vec3 E = (Lf * a + Ll * b + Lr * c) * open + all * (.042 + .030 * m.z) * mix(.55, 1., sm(.15, .75, q.z)) * vec3(1.03, 1., .96);
  float nv = sat(dot(n, v)); vec3 f0 = mix(vec3(.08 * s.spec), s.col, s.metal), S = envF(f0, s.rough, nv) * (around(r, 1.5 + s.rough * 7.) * pane_(q, e, s.rough * s.rough * .9) * open + all * .06);
  if (s.coat > 0.) S += (.04 + .96 * pow(1. - nv, 5.)) * s.coat * (around(r, 1.) * pane_(q, e, .01) * open + all * .04);
  return (s.col * (1. - s.metal) * E * uCabin + S * min(uCabin, 1.)) * in_ * uDay; }
// what the mirrors show: inside, the driver's helmet, the back wall with its small window and the side glass; outside, the road behind
vec3 mirror_(vec3 q, vec3 e, vec3 w) {
  vec3 L = irr(normalize(mat3(uCar) * vec3(0., .93, .36))) * .31831; vec3 o = q - vec3(-.370, -.430, .937); float b = dot(o, e), d = b * b - dot(o, o) + .0190;
  if (d > 0. && b < 0.) { vec3 h = o + e * (-b - sqrt(d)), k = normalize(h); float eye = sm(.032, .026, abs(h.z - .002)) * step(.2, k.y); vec3 c = mix(vec3(.50, .49, .46), vec3(.42, .22, .05), sm(.024, .020, abs(h.x)) * step(.02, h.z)); c = mix(c, vec3(.012, .050, .028), sm(-.050, -.058, h.z)); c = mix(c, vec3(.010), eye); return c * L * (.05 + .30 * sat(k.y * .8 + k.z * .4)) + L * eye * .07 * sm(.004, .020, h.z); }
  float t = ((e.x < 0. ? -.74 : .74) - q.x) / (abs(e.x) < 1e-4 ? 1e-4 : e.x), u = (-.86 - q.y) / min(e.y, -1e-3); vec3 g = q + e * t, h = q + e * u;
  if (t > 0. && t < u) return g.z > .69 && g.z < .97 && g.y > -.52 ? around(w, 1.) * .8 : L * .025;
  float pane = sm(.385, .375, abs(h.x)) * sm(.085, .078, abs(h.z - .957)); float bar = sm(.016, .020, abs(h.x - .16 * (h.z - .75) * 4.)); return mix(L * .022, around(w, 1.) * .55, pane) * mix(.12, 1., bar); }
// what a winter road leaves on a car: a dry film of salt dragged backwards, drops with tails, and slush packed along the sills, behind the wheels and on the tail. q: the point in the car's own space
#define AXLES (uOwn > .5 ? vec4(1., .33, -1.7, .355) : vec4(1.25, .351, -1.255, .360))
void grit(inout Surf s, inout vec3 n, vec3 q, vec3 m, float px, float own) {
  if (q.z > 1.05 || m.z > .9) return; vec2 ax = AXLES.xz; vec3 a = abs(m); bool side = a.x > a.y; vec2 u = side ? q.yz : q.xz; float wob = fb2(vec2(q.y * 1.3 + q.x * 2., q.z * 5.)) - .5, up_ = 1. - sm(.55, .9, m.z);
  float beh = max(sm(ax.x - .25, ax.x - .45, q.y) * sm(ax.x - 1.35, ax.x - .55, q.y), sm(ax.y - .22, ax.y - .40, q.y)), tail = sm(-1.75, -2.1, q.y), low = sm(.62, .10, q.z + wob * .35), hit = (own > .5 ? .72 : 1.) * sat(low * (.35 + .65 * beh) + tail * sm(1.0, .30, q.z + wob * .3) * .75) * up_; if (hit < .02) return;
  vec2 st = side ? vec2(u.x * 1.4 - u.y * .5, u.y * 24.) : vec2(u.x * 9., u.y * 3.2); float film = hit * sm(.28, .78, fb2(st) * .65 + fb2(u * 13.) * .35), dr = 0.;
  for (int k = 0; k < 2; k++) { float z = k == 0 ? .034 : .013, f = sm(z * .5, z * .12, px); if (f <= 0.) continue; vec2 w = u / z; if (side) w.x *= .55; vec2 i = floor(w), c = fract(w) - .5; float r = h1(i + float(k) * 19.); if (r < hit * .15 || r > hit) continue; float t = h1(i + 71.); c -= (vec2(t, h1(i + 33.)) - .5) * .5; if (side && c.x < 0.) c.x *= .45; dr = max(dr, sm(.26 * (.35 + t), .12 * (.35 + t), length(c)) * f); }
  float sl = fb2(u * 11.) * .6 + fb2(u * 37.) * .4, pack = sm(.60, .74, sl + (hit - .72) * .55) * sm(.45, .8, hit);
  float k = sat(film * .46 + dr * .55); s.col = mix(s.col, vec3(.37, .385, .40), k); s.rough = mix(s.rough, .85, sat(k * 1.3)); s.coat *= 1. - sat(k * 1.2); s.metal *= 1. - k; s.col = mix(s.col, SNOW * mix(.62, .92, sl), pack); s.rough = mix(s.rough, .82, pack); s.coat *= 1. - pack; s.metal *= 1. - pack; s.thru = max(s.thru, .2 * pack); n = bump(n, vP, (pack * (.0030 + .0050 * sl) + dr * .0006) * sm(.010, .002, px)); }
// hair scratches from years of washing: only the light that grazes them shows them
vec2 hair(vec2 p) { vec2 o = vec2(0.); for (int k = 0; k < 3; k++) { float a = float(k) * 1.13 + .4, c = cos(a), s = sin(a); vec2 q = mat2(c, s, -s, c) * p + fb2(p * 6. + float(k) * 9.) * .012; float id = floor(q.y / .0016), on = step(.86, h1(vec2(id, floor(q.x / .06) + float(k) * 7.))); o += vec2(-s, c) * on * (fract(q.y / .0016) - .5); } return o; }
${OTHER}#ifdef FROST
#ifdef NINE9
${FROST(NINE)}#else
${FROST(SEAT)}#endif
#endif
#ifdef DEC
${RIVAL}#endif
#if defined(NINE9) && defined(UV)
uniform sampler2D uNineC, uNineM;
const vec3 PAINT = vec3(.625, .032, .060), PIN = vec3(.070, .270, .175);
uniform sampler2D uNum;      // the rival's number
// the 911's skin (art/nine): its colours come from the drawings, the broad stripe over the middle is drawn here so that it runs on from panel to panel
void nine(inout Surf s, inout vec3 n, float px) { vec3 c = texture(uNineC, vUv).rgb, m = texture(uNineM, vUv).rgb, rn = normalize(vRN);
  { vec2 q = vec2((vR.y - .07) * sign(vR.x), vR.z - .530), k = q / .43 + .5, dx = dFdx(k), dy = dFdy(k); float l = length(q), w = max(fwidth(l), 1e-4); if (abs(rn.x) > .5 && l < .240) { m = vec3(0., 1., 0.); c = mix(mix(textureGrad(uNum, k, dx, dy).rgb, vec3(.075), sm(.2175 - w, .2175 + w, l)), vec3(.078, .306, .204), sm(.2215 - w, .2215 + w, l)); } }      // the white disc with the number
  float x = abs(vR.x - .005), w = max(fwidth(x), 1e-4), blk = sm(.35, .75, m.r), gn = sat((c.g - c.r) / .227) * (1. - blk) * sm(.18, .36, (c.b - c.r) / (c.g - c.r + .012));
  float band = sm(w, -w, x - .136) * (vR.y > -1.9 ? 1. : sm(.735, .745, vR.z)), pin = sm(w, -w, abs(x - .118) - .0065); vec3 st = mix(vec3(.91, .85, .73), PIN, pin); c = mix(c + gn * (PAINT - vec3(.078, .306, .204)), st, gn * band); 
  s.col = pow(max(c, 0.), vec3(2.2)); s.rough = mix(.30, .55, blk); s.metal = 0.; s.coat = mix(1., .10, blk); s.spec = mix(.4, .16, blk);
  float nv = sat(dot(n, normalize(uEye - vP))), near = sm(.0020, .0003, px), fl = vn3(vR * 1700.) - .5; s.col *= 1. + fl * near * .35 * (1. - blk); s.col += vec3(.020, .024, .034) * pow(1. - nv, 3.) * lum(s.col); n = bump(n, vP, m.g * .0009 * (1. - blk) * sm(.004, .0008, px)); vec3 pl = vec3(vn3(vR * 120.), vn3(vR * 120. + 31.), vn3(vR * 120. + 67.)) - .5; n = normalize(n + pl * .012 * sm(.004, .0010, px) * (1. - blk));
  if (m.b > .06) { s.emit = vec3(1., .020, .010) * m.b * (.55 + .45 * uBrk) * 1.1 / max(uExp, 1e-4); s.col *= 1. - m.b; } }
#endif
${HIDES}void main() {
#ifdef CUT
  if (vCut < 0.) discard;
#endif
#ifdef DEPTH
  o = vec4(gl_FragCoord.z); return;
#else
#ifdef HELM
  float hd = distance(vR, vec3(-.37, -.21, .79)) / .50, hb = uShow.y;
#define ST(a, b) ((hb - a) / (b - a) * 1.16 - .08)
#ifdef LINE
  if (hd < ST(.72, .95)) discard; { float f = abs(dot(normalize(vN), normalize(uEye - vP))); float a = 1.;
#if defined(PIC) || defined(VIS)
    { vec3 h = vR - vec3(-.37, -.43, .93); float A = atan(h.z, h.y) * 57.29578, B = atan(h.x, length(h.yz)) * 57.29578; vec2 q = vec2(A, B) / vec2(6., 5.), w = max(fwidth(q), 1e-4), l = abs(fract(q) - .5); if (w.x > .4) w.x = .001; l = (.5 - l) / w; a = sm(1.1, .4, min(l.x, l.y)); if (a < .1) discard; }
#endif
    o = vec4(vec3(.80, .93, 1.) * mix(.16, .95, f) * a, 1.); return; }
#else
  if (uShow.x > .5 && hd > ST(.72, .95)) discard;
#endif
#endif
  if (uNet > .5) { float f = .30 + .70 * abs(dot(normalize(vN), normalize(uEye - vP))); vec3 c = uOwn < .5 ? vec3(1.5) : uDrv > .5 ? vec3(1.35, .42, .012) : vec3(.42, .45, .48); o = vec4(c * f * f * .8, uOwn > .5 ? 1. : .5); return; }
  vec3 n = normalize(vN), v = normalize(uEye - vP); if (!gl_FrontFacing) n = -n; if (dot(n, v) < -.25) n = normalize(n + v * .3);
  Surf s; s.col = vC.rgb; float sunk = uSunK; s.rough = vQ.x; s.metal = vQ.y; s.coat = vQ.z; s.spec = .5; s.emit = vC.rgb * vQ.w * uLit * uTftK; s.thru = 0.; s.sky = mix(vSky, 1., uOpen * .55) * uSkyK; s.bent = vBent; s.bounce = uBounce * (.25 + .75 * vSky) * (1. - vSky);
  // where this point sits: what lies under it is dark tar in the car's own shadow, not snow; the cabin's glow stays in the cabin; a wheel stands in its arch
  { vec3 q = (uInv[uOwn > .5 ? 0 : 1] * vec4(vP, 1.)).xyz, wn = normalize(vN), no = wn * mat3(uCar); float h = max(dot(vP - uCar[3].xyz, uCar[2].xyz) - uRoad, 0.), side = q.x < 0. ? -1. : 1.; vec3 hz = vec3(wn.xy, 0.);
    gLow = mix(mix(.10, .50, under(vP + hz * (.12 + h * .7))), .70, sm(.35, 2.2, h - q.z));
    s.bounce *= sm(.90, .78, abs(q.x)) * sm(-1.25, -.95, q.y) * sm(1.45, 1.10, q.y) * sm(.12, .26, q.z);
    vec4 w = AXLES; bool fr = q.y > -.2; vec2 ax = fr ? w.xy : w.zw; float r = length(vec2(q.y - ax.x, q.z - ax.y));
    if (abs(q.x) > .52 && r < ax.y + .02) { float out_ = sat(no.x * side), deep = sm(.62, .98, abs(q.x)), low = sm(.0, .30, h), arch = mix(1., .16, sm(ax.y * .9, ax.y * 1.75, q.z)); float tread = .40 * low * arch * mix(.25, 1., deep), wall = mix(.30, .92, sm(.0, .22, h)) * mix(.45, 1., sm(ax.y * 2., ax.y * 1.3, q.z)); float rim = sm(ax.y * .74, ax.y * .60, r); wall *= mix(1., mix(.35, .85, sm(.80, .97, abs(q.x))), rim);
      s.sky = mix(tread, wall, sm(.25, .85, out_)) * step(-.3, no.x * side + (1. - abs(no.x))); s.bent = normalize(wn + vec3(uCar[0].xyz) * side * .5); } }
  float px = length(fwidth(vR));
#ifdef LIVERY
  if (uSkin.x < .5) {
  { float z = vR.z / 1.20, a = (vR.y + 2.75) / 5.; vec4 L = vR.x > 0. ? texture(uTex, vec2(a, z)) : texture(uTexB, vec2(1. - a, z)); if (normalize(vRN).z > .72 && vR.z > .47) L = texture(uTexC, vec2((vR.x + 1.05) / 2.10, a)); s.col = mix(uTint, pow(L.rgb, vec3(2.2)), L.a); s.rough = uPaint; s.metal = .06 * (1. - L.a); s.spec = .4;
    float w = (fb2(vec2(vR.y * 1.6 + vR.x * 5., vR.z * 11.)) - .5) * .55, low = sm(.66, .16, vR.z + w) * .40; float f = low * .6 * mix(.22, 1., vn3(vR * 85.)); s.col = mix(s.col, vec3(.105, .094, .080), f); s.rough = mix(s.rough, .8, f); s.coat *= 1. - f; }
  } else {      // real paint: colour with metal flakes under a thick clear coat; the stripes run over the top by themselves, whatever the panel
    float z = vR.z / 1.20, a = (vR.y + 2.75) / 5.; vec4 L = vR.x > 0. ? texture(uTex, vec2(a, z)) : texture(uTexB, vec2(1. - a, z)); vec3 rn = normalize(vRN); if (uBand4.z > 0.) L.a *= sm(.35, .5, abs(rn.x)); else { vec4 T = texture(uTexC, vec2((vR.x + 1.05) / 2.10, a)); float low = sm(.36, .33, vR.z) * step(1.3, vR.y), up = sm(-.06, .06, rn.z * .85 - abs(rn.x)) * (1. - low); L.a *= max(sm(.12, .22, abs(rn.x)), low); T.a *= sm(.10, .20, rn.z); L = vec4(mix(L.rgb * L.a, T.rgb * T.a, up), mix(L.a, T.a, up)); L.rgb /= max(L.a, 1e-3); L.rgb *= .80; }
    float nv = sat(dot(n, v)), fl = vn3(vR * 1500.) - .5, near = sm(.0022, .0004, px); s.col = uTint * mix(.62, 1.10, nv) * (1. + fl * near * .7); s.metal = uSkin.y; s.rough = uSkin.z; s.spec = .3; s.coat = 1.;
    float x = vR.x - uBand4.x, w = max(fwidth(x), 1e-4), top = sm(.80, .70, abs(rn.x)), d = min(abs(abs(x) - uBand4.y) - uBand4.z, uBand4.w > 0. ? abs(abs(x) - uBand4.y - uBand4.z - uBand4.w * 2.) - uBand4.w * .5 : 9.), st = sm(w, -w, d) * top * step(.001, uBand4.z);
    s.col = mix(s.col, uTrim, st); s.metal *= 1. - st; s.rough = mix(s.rough, .4, st); s.col = mix(s.col, pow(L.rgb, vec3(2.2)), L.a); s.metal *= 1. - L.a; s.rough = mix(s.rough, .4, L.a);
    if (uBand4.z == 0. && uBand4.w > 0.) { float au = L.a * sm(.20, .34, L.r - L.b) * sm(.60, .72, L.g / max(L.r, .01)); s.col = mix(s.col, vec3(.80, .45, .12), au); s.metal = mix(s.metal, .88, au); s.rough = mix(s.rough, .30, au); }      // gold leaf
    float f = sm(.34, .12, vR.z + (fb2(vec2(vR.y * 1.6 + vR.x * 5., vR.z * 11.)) - .5) * .3) * .30; s.col = mix(s.col, vec3(.105, .094, .080), f); s.coat *= 1. - f; s.rough = mix(s.rough, .7, f);
    // wear: vQ.w says how near the panel's edge is (1 on it, 0 seven centimetres in). Dirt sits in the gaps, chips on the edges and wherever stones hit
    { float e = vQ.w, m = fb2(vec2(vR.y * 7. + vR.x * 9., vR.z * 13. + vR.x * 4.)), fine = sm(.0035, .0007, px);
      float gap = pow(e, 7.) * .60 + pow(e, 2.) * .48 * sm(.32, .66, m); s.col = mix(s.col, vec3(.050, .044, .037), gap); s.rough = mix(s.rough, .75, gap); s.coat *= 1. - gap * .8;
      float hit = max(sm(1.15, 1.95, vR.y) * sm(.75, .40, vR.z), sm(.30, .0, abs(vR.y + .85)) * sm(.62, .25, vR.z)), str = fb2(vec2(vR.y * 1.1, vR.z * 26. + vR.x * 14.)); float road = (uBand4.z > 0. ? 1. : 1. - uBand4.w) * sm(.40, .72, str) * (.16 + .40 * hit) * sm(.95, .30, vR.z); s.col = mix(s.col, vec3(.120, .106, .088), road); s.coat *= 1. - road * .7;
      float c = vn3(vR * 210.) * .65 + vn3(vR * 520.) * .35, chip = sm(.0, .05, c - (.85 - .20 * pow(e, 5.) - .135 * hit)) * fine; s.col = mix(s.col, vec3(.030, .029, .028), chip * .9); s.coat *= 1. - chip; s.rough = mix(s.rough, .6, chip);
      if (uSkin.w < 0.) { s.coat *= -uSkin.w; }      // satin: hardly any clear coat
      vec3 pl = vec3(vn3(vR * 95.), vn3(vR * 95. + 31.), vn3(vR * 95. + 67.)) - .5; n = normalize(n + pl * .016 * sm(.004, .0010, px)); s.emit = vec3(0.); }
  }
#endif
#ifdef BODY
  if (uSkin.w < 0. && vCls != 9 && s.coat > .25) s.coat *= .40;      // satin design: carbon and trim lose their mirror too
  if (uSkin.x > .5 && (vCls == 9 || distance(sqrt(vC.rgb) * 255., vec3(17., 27., 60.)) < 1.5)) { s.col = (uBand4.z > 0. ? uTint : vec3(.0075)) * mix(.62, 1.10, sat(dot(n, v))); s.metal = uSkin.y; s.rough = uSkin.z; s.spec = .3; s.coat = uSkin.w < 0. ? -uSkin.w : 1.; }      // window frames, mirrors and shell wear the same paint
#ifdef UV
  if (vCls == 10) { vec3 T = texture(uTex, vUv).rgb; float side = step(.5, vUv.y), far_ = sm(.05, .35, uTurn); vec3 wall = mix(vC.rgb, vec3(.42, .41, .385), T.r * .9 * mix(1., .16, far_)); wall = mix(wall, vec3(.075, .068, .058), T.g * .34); vec3 run = mix(vec3(.030, .0292, .0285), vec3(.0195), T.g * .5); run = mix(run, vec3(.075, .068, .058), T.r * .40); s.col = mix(run, wall, side); s.rough = mix(.80 - .20 * T.g, .74, side); s.spec = .36; }
#endif
  vec2 hw = vR.yz - (vR.y > 0. ? vec2(1., .275) : vec2(-1.7, .3)); float hr = length(hw), ha = atan(hw.y, hw.x);
  if (vCls == 10) { bool fr_ = vR.y > 0.; float letters = sm(.35, .6, s.col.r / .42); rubber(s, n, (abs(vR.x) - (fr_ ? .86 : .85)) / (fr_ ? .127 : .167), hr, fr_ ? .33 : .355, ha, sm(.05, .35, uTurn), px); s.col = mix(s.col, vec3(.40), letters * (1. - sm(.05, .35, uTurn) * .84) * .85); }
  if (vCls == 11) { s.coat = .5; if (uRim.r > 0.) { float g = uRim.w > 0. ? sm(uRim.w - .003, uRim.w + .003, hr) : 1.; s.col = mix(s.col, uRim.rgb, g); s.metal = mix(s.metal, .92, g); s.rough = mix(s.rough, .30, g); } float d = sm(.24, .17, hr) * .10 + .06; s.col = mix(s.col, vec3(.060, .055, .050), d); s.rough += d * .5; }
  else if (vCls == 12) { float ring = floor((hr - .124) / .0155), c = 30., a = (ha / 6.2831853 + ring * .37 / c + ring * .013) * c; vec2 q = vec2((fract(a) - .5) / c * 6.2831853 * hr, (fract((hr - .124) / .0155) - .5) * .0155); float hole = sm(.0040 + px, .0040 - px, length(q)) * step(0., ring) * step(abs(n.x * uCar[0].x + n.y * uCar[0].y + n.z * uCar[0].z), 2.); hole = mix(hole, .11, sm(.05, .4, uTurn)); s.col *= .75 + .35 * vn2(vec2(hr * 900., 1.)); s.col = mix(s.col, vec3(.004), hole); s.metal *= 1. - hole; }
  else if (vCls == 13) { float k = 6.2831853 / .0135; vec2 q = vec2(vR.x, vR.z + vR.y * .25); float h = cos(k * q.x) + cos(k * (-.5 * q.x + .8660254 * q.y)) + cos(k * (-.5 * q.x - .8660254 * q.y)), f = sm(.0030, .0075, px), web = mix(1. - sm(-.75, -.35, h), .30, f); s.col = mix(vec3(.0006), vec3(.028), web); s.spec = .5 * web; s.metal *= web; s.sky *= mix(.25, 1., web); }
  else if (vCls == 14) { s.col = mix(s.col, vec3(.05, .045, .04), .30 * vn3(vR * 40.) + .10); s.coat = .8; }
  else if (vCls == 15) { float rib = .5 + .5 * sin(vR.x * 900.); s.col *= mix(.5, 1.4, rib * sm(.004, .001, px)); if (gl_FrontFacing || vR.y > 0.) s.emit += (vR.y > 0. ? vec3(.55, .75, 1.) * .020 : vec3(1., .012, .006) * .010) * (.4 + rib) * uLit * uTftK; }
  else if (vCls == 16 && vR.y < 0.) { s.emit = vec3(0.); }
  else if (vCls == 40) { float br = sat(uBrk / 14.), on = min(uLit, 1.) / max(uExp, 1e-4), h = vQ.w; s.col = gl_FrontFacing ? s.col : vec3(.004); s.emit = vec3(1., .012, .005) * h * h * mix(.09, .42, br) * (1. + 4. * sm(7., 28., distance(vP, uEye))) * on; }
  else if (vCls == 41) { float br = sat(uBrk / 14.), on = min(uLit, 1.) / max(uExp, 1e-4), core = vQ.y, front = vQ.z, tip = vQ.w; s.metal = 0.; s.coat = .4; float f_ = mix(.24, 1.05, br) + core * core * mix(.50, 1.35, br); s.emit = vec3(1., .012, .005) * mix(mix(.10, .80, br), f_, front) * (1. - .28 * tip * tip) * (1. + 1.4 * sm(7., 28., distance(vP, uEye))) * 1.2 * on; }
  else if (vCls == 17) { vec2 q = vR.xy; float seam = min(min(abs(q.y + .86), abs(q.y + .20)), min(abs(q.y - .36), abs(q.y - 1.28))); seam = min(seam, abs(abs(q.x) - .30) + step(q.y, -1.3) * 9.); float ln = sm(.0012 + px, .0008, seam), t = mod(floor(q.x / .0045) + floor(q.y / .0045) + 4000., 4.); s.col *= mix(t < 1.5 ? .7 : 1.35, 1., sm(.001, .004, px)); float dust = fb2(vec2(q.x * 9., q.y * .8)), cut = sm(.70, .74, vn2(vec2(q.x * 160., q.y * 2.5))) * sm(.5, .7, vn2(q * 3.)); s.col = mix(s.col, vec3(.070, .062, .052), dust * .42); s.col = mix(s.col, vec3(.11), cut * .5 * sm(.006, .001, px)); s.col *= 1. - ln * .85; s.rough = mix(s.rough, .85, dust); }
  else if (vCls == 18) { float f = sm(.0008, .0022, px), a = sm(.25, .55, abs(fract(vR.z / .0095) - .5) * 2.), b = .55 + .45 * sin(vR.x * 2900. + step(.5, fract(vR.z / .019)) * 3.14); s.col *= mix(mix(b, 1.6, a), 1., f); s.rough = .5; }
#endif
#ifdef PIC
  s.col = pow(texture(uTex, vUv).rgb, vec3(2.2));
#ifdef HELM
  { vec2 u = vec2(.05 + (vR.y + .60) / .338 * .90, mix(.07, .99, (vR.z - .805) / .265)); vec3 c = texture(uHelT, u).rgb, rn = normalize(vRN); float x = abs(vR.x + .37), w = fwidth(x), top = step(.0, rn.z + .15) * step(.93, vR.z); if (uShow.x > .5 && hd > ST(2.40, 2.62)) { if (u.x > .09 && u.x < .27 && u.y > .30 && u.y < .49) c = vec3(.97); if (u.x > .27 && u.x < .40 && u.y > .60 && u.y < .74) c = vec3(.73, .07, .15); }
    c = mix(c, vec3(.83, .66, .22), sm(.0265 + w, .0265, x) * top); c = mix(c, vec3(.68, .02, .09), sm(.0235 + w, .0235, x) * top); if (uShow.x > .5 && hd > ST(2.08, 2.32)) c = mix(vec3(.10), vec3(.92), sm(.42, .60, dot(c, vec3(.2, .7, .1))));
    s.col = pow(c, vec3(2.2)); float red = sm(.25, .5, c.r - c.g) * step(c.g, .35), au = sm(.25, .45, c.g - c.b) * sm(.5, .7, c.r); s.metal = .35 * red + .75 * au; s.rough = mix(.45, .30, au); s.coat = 1.; float fl = vn3(vR * 2600.); s.col *= mix(1., .6 + .9 * fl, (red * .7 + au) * sm(.0012, .0003, px)); }
#endif
#endif
#ifdef SUIT
  s.col = pow(texture(uTex, vUv).rgb, vec3(2.2)) * mix(.8, 1.15, vn2(vUv * 900.)); s.rough = .95; s.spec = .12; { vec3 d = texture(uCloth, vUv * 34.).xyz * 2. - 1.; n = normalize(n + (dFdx(vP) * d.x + dFdy(vP) * d.y) / max(length(dFdx(vP)), 1e-6) * .16 * sm(.004, .0006, px)); }
#endif
#ifdef TFT
  s.col = vec3(.012); s.rough = .16; s.emit = pow(texture(uTex, vUv).rgb, vec3(2.2)) * uLit * uTftK;
#endif
  if (uOwn > .5 && vCls == 0 && vR.x > .001 && vR.x < .087 && vR.y > .195 && vR.y < .24 && vR.z > .905 && vR.z < .962) { s.col *= .05; s.rough = .5; vec2 q = vec2(abs(vR.x - .0435), vR.z - .9565); float l = min(length(q), length(q - vec2(.0055, 0.))); s.emit += vec3(.10, 1., .16) * sm(.0014, .0010, l) * step(vR.y, .214) * 2.5 / max(uExp, 1e-4); }      // the lap timer: a dark case with three green lights
  if (uOwn < .5 && vBo > 0 && (vBo & 1) == 0 && vCls == 0 && vC.r > .015 && vC.r < .06 && length(vR.yz) > .262) { bool fr_ = vBo < 5; rubber(s, n, vR.x / (fr_ ? .133 : .168), length(vR.yz), fr_ ? .351 : .360, atan(vR.z, vR.y), sm(.05, .35, uTurn), px);
#ifdef DEC
    float out_ = vBo == 2 || vBo == 6 ? -1. : 1.; if (vR.x * out_ > .05) wall_(s, length(vR.yz), fr_ ? .351 : .360, atan(vR.z, vR.y), out_);
#endif
  }
#ifdef UV
  if (vCls >= 20 && vCls <= 22) hides(s, n, vCls, vUv, px);
#ifdef DEC
  if (vCls == 53) print_(s); else if (vCls == 54) lens_(s, n, v);
  if (vCls == 23) {      // ground and beaded alloy, letters burnt in by a laser
    float f = sm(.0011, .00016, px), a = vn3(vR * vec3(260., 5200., 5200.)), b = vn3(vR * vec3(90., 1700., 1700.)), w = fb2(vec2(vR.x * 60., vR.z * 60. + vR.y * 40.)); s.col *= mix(1., .74 + .5 * (a * .6 + b * .4), f) * mix(.86, 1.08, w); s.rough = sat(s.rough + (b - .5) * .22 * f + (w - .5) * .16); n = bump(n, vP, (a * .6 + b) * .00004 * f);
    if (vUv.x > 0. && vUv.y > 0. && vUv.y < 1.) { float k = floor(vUv.x) - 1.; vec2 u = vec2(fract(vUv.x), vUv.y); if (k == 10. && vUv.x > 11.001 && vUv.x < 11.999) { float t = texture(uDec, vec2((mod(k, 2.) + u.x) * .5, 1. - (floor(k * .5) + 1. - u.y) * .125)).r; s.col = mix(s.col, vec3(.030, .028, .027), t); s.metal *= 1. - t; s.rough = mix(s.rough, .7, t); } } }
#endif
#endif
  if (vCls == 1) { if (uOwn > .5) s.col *= .42; vec3 d = tri(uLeather, vR, vRN, 9.); n = normalize(n + (d.x * normalize(dFdx(vP)) + d.y * normalize(dFdy(vP))) * .22 * sm(.006, .0008, px)); s.spec = .4; }
  else if (vCls == 2) { s.spec = .10; if (vC.b > vC.r * 3. || CUFF) { vec3 a = abs(vRN); vec2 q = a.x > a.y && a.x > a.z ? vR.yz : a.y > a.z ? vR.xz : vR.xy; vec3 k = pow(texture(uKnit, q * 34.).rgb, vec3(2.2)), g = pow(texture(uGlvT, q * 10.5).rgb, vec3(2.2)); float kl = lum(k), w = fwidth(vHand) + .01, e = vHand - .50; s.col = vec3(.040, .045, .051) * mix(.35, 1.9, sm(.02, .30, kl)); s.col = mix(s.col, g * 1.05, sm(-w, w, e)); s.col = mix(s.col, vec3(.11, .008, .012), sm(.055 + w, .055, abs(e)) * .92); n = bump(n, vP, kl * .0034 * sm(.0022, .0004, px)); s.rough = .92; s.thru = .1; } else if (uOwn > .5 && uDrv < .5) { float f = sm(.0026, .0004, px), f2 = sm(.0010, .00018, px), br = fb2(vec2(vR.x * 34. + vR.z * 26., vR.y * 24. - vR.z * 15.)), a = vn3(vR * vec3(2300., 1300., 2300.)), b = vn3(vR.yzx * 900.); s.col *= .46 * mix(.70, 1.40, sm(.28, .72, br)) * mix(1., mix(.60, 1.45, a * .55 + b * .45), f2); n = bump(n, vP, (a * .00018 + b * .00026) * f2 + br * .0004 * f); s.col += vec3(.040, .040, .043) * pow(1. - sat(dot(n, v)), 2.5); s.rough = .96; s.thru = .15; }      // brushed suede
    else s.col *= mix(.72, 1.25, vn3(vR * 420.) * sm(.006, .001, px) + .5 * (1. - sm(.006, .001, px))); }
  else if (vCls == 0 && uOwn > .5 && uGlove.g > 0. && distance(sqrt(vC.rgb) * 255., vec3(34., 63., 118.)) < 3.) { s.col = uGlove * vC.b * 2.6; s.spec = .15; }
  else if (vCls == 0 && uOwn > .5 && vR.y < .41 && vR.y > .27 && vR.z > .62 && vR.z < .81 && abs(vR.x + .37) < .20 && distance(sqrt(vC.rgb), vec3(.46, .48, .51)) < .03) { float b = vn2(vec2(vR.x * 40. + vR.y * 60., vR.z * 2600.)) * .6 + vn2(vec2(vR.x * 90., vR.z * 900.)) * .4, f = sm(.0012, .0002, px); s.col = vec3(.115, .118, .125) * mix(1., .72 + .56 * b, f); s.metal = .92; s.rough = .34 + .14 * b * f; s.coat = .12; n = bump(n, vP, b * .00006 * f); }      // the brushed frame round the dials
  else if (vCls == 63) {      // the paddles: carbon cloth, two over and two under, every tow a bundle of fibres that shines across its own run, sunk in clear lacquer; the milled edge shows its layers
    vec3 a = abs(normalize(vRN)); vec2 q = (a.z > .75 ? vR.xy : a.x > .6 ? vR.yz : vec2(vR.x, vR.z * 1.08)) / .0019; q = mat2(.7071, .7071, -.7071, .7071) * q; vec2 i = floor(q), c = fract(q) - .5; bool up = mod(i.x - i.y + 4000., 4.) < 1.5; float near = sm(.0016, .0004, px), cr = up ? c.x : c.y, along = up ? c.y : c.x, fib = vn2((up ? vec2(q.x * 15., q.y * .8) : vec2(q.y * 15., q.x * .8)) + (up ? 0. : 57.)), own_ = h1(i + (up ? 3. : 91.)); vec3 ux = normalize(uCar[0].xyz - n * dot(uCar[0].xyz, n)), uz = normalize(uCar[2].xyz - n * dot(uCar[2].xyz, n)), f1 = normalize(ux - uz), f2 = normalize(ux + uz), fd = up ? f2 : f1, ac = up ? f1 : f2; float th = dot(normalize(v + n), fd), sheen = pow(sat(1. - th * th * 5.), 6.);
    vec3 cloth = vec3(.0085, .0088, .0095) + vec3(.080, .083, .090) * sheen * (.45 + .75 * fib) * (up ? 1. : .52) * (1. - 1.9 * cr * cr) * (.85 + .3 * own_); cloth *= 1. - .55 * sm(.40, .5, max(abs(c.x), abs(c.y))) * near; s.col = mix(vec3(.030, .031, .034), cloth, near); s.metal = .35 * near; s.rough = mix(.42, .30, near); s.coat = 1.; s.spec = .5; n = normalize(n + (ac * cr * .20 + fd * along * .06) * near);
#if defined(DEC) && defined(UV)
    if (vUv.x > 11.001 && vUv.x < 11.999 && vUv.y > 0. && vUv.y < 1.) { vec2 u = vec2(fract(vUv.x), vUv.y); float t = texture(uDec, vec2(u.x * .5, 1. - (6. - u.y) * .125)).r; s.col = mix(s.col, vec3(.42, .40, .36), t * .8); s.metal *= 1. - t; }      // slot 10, printed in cream under the lacquer
#endif
  }
  else if (vCls == 3) { vec3 a = abs(vRN); vec2 q = (a.z > .6 ? vR.yx : a.x > .6 ? vR.yz : vR.xz) / .0045; float t = mod(floor(q.x) + floor(q.y) + 4000., 4.); float up = t < 1.5 ? 1. : 0., near = sm(.004, .001, px); vec2 c = fract(q) - .5; vec3 g1 = a.x > .6 ? vec3(0., 1., 0.) : a.z > .6 ? vec3(0., 1., 0.) : vec3(1., 0., 0.), g2 = a.z > .6 ? vec3(1., 0., 0.) : vec3(0., 0., 1.); float cr = up > .5 ? c.x : c.y; n = normalize(n + mat3(uCar) * (up > .5 ? g2 : g1) * cr * .34 * near); s.col = mix(s.col, s.col * (up > .5 ? .55 : 1.7) * (1. - .5 * cr * cr * 4.), near);
    float du = fb2(vec2(vR.y * 4. + vR.x * 7., vR.z * 22.)), low3 = sm(.42, .08, vR.z) * sm(.34, .72, du) * .46; s.col = mix(s.col, vec3(.088, .078, .066), low3); s.coat *= 1. - low3; s.rough = mix(s.rough, .8, low3); float nick = sm(.80, .84, vn3(vR * 260.)) * sm(.24, .10, vR.z) * sm(.003, .0008, px); s.col = mix(s.col, vec3(.16, .155, .15), nick * .6); }
  else if (vCls == 4) { if (uOwn > .5) s.col *= .45; float k = vn3(vR * 60.) * .6 + vn3(vR * 240.) * .4; s.col *= mix(.72, 1.15, k); s.spec = .38; s.thru = .12; }
  else if (vCls == 5) { float k = vn2(vec2(vOrd * 3., dot(vR, vec3(310., 270., 350.)))); s.col *= mix(.70, 1.35, k); s.coat = .22; s.rough = .42; }
  else if (vCls == 6) { s.spec = .3; s.col = mix(s.col, vec3(.24, .23, .22), .6 * sm(.022, .0, vCut)); }
  else if (vCls == 8) { float f = pow(1. - sat(dot(n, v)), 1.5); s.col = mix(vec3(.42, .024, .004), vec3(.13, .003, .0012), f); float lowr = sm(.62, .16, vR.z) * .28 * fb2(vR.yz * 6.); s.col = mix(s.col, vec3(.04, .035, .03), lowr); }
  if (uOwn > .5 && vR.y > 1.44 && vR.y < 1.88 && vR.z > .39 && vR.z < .62 && abs(vR.x) > .52 && abs(vR.x) < .84 && (vCls == 0 || vCls == 15 || vCls == 16)) {      // headlamp: strips with a hot middle and a cool edge, their light on the dark housing, a lamp burning behind the round lens
    vec3 P = vec3(abs(vR.x), vR.yz), J = vec3(.6833, 1.6830, .5184), vc = normalize(uEye - vP) * mat3(uCar); vc.x *= sign(vR.x); float d = min(seg3(P - J, vec3(-.1225, .1066, -.0284)), min(seg3(P - J, vec3(-.0226, .1360, -.0727)), seg3(P - J, vec3(.1062, -.1596, .0609)))), on = min(uLit, 1.) / max(uExp, 1e-4);
    if (vCls == 16) { float c = sm(.0061, .0039, d); s.col = vec3(.30); s.rough = .25; s.emit = mix(vec3(.42, .66, 1.) * .85, vec3(1., .97, .93) * 4.5, c) * on; }
    else { vec3 C = vec3(.727, 1.634, .513); bool bulb = distance(P, C) < .037 && vC.r > .4; if (!bulb) s.col *= vCls == 15 ? .30 : .55; s.emit = vec3(.55, .78, 1.) * (.42 / (1. + pow(d / .010, 2.)) + .030 * exp(-d * 30.)) * on; if (bulb) { float l = length(cross(vc, C - P)); s.col *= .45; s.emit = (vec3(1., .97, .92) * 6. * exp(-l * l / .00009) + vec3(.40, .62, 1.) * .55 * exp(-l * l / .00055)) * on; } } }
  if (uOwn > .5 && uDay > .5 && s.metal > .97 && s.rough < .05 && vC.r > .8) { vec3 w = reflect(normalize(vP - uEye), n), q = (uInv[0] * vec4(vP, 1.)).xyz; s.emit = (abs(q.x) < .5 ? mirror_(q, w * mat3(uCar), w) : round_(vP, w, .02) * .85) * uDay; s.col = vec3(0.); s.metal = 0.; s.spec = 0.; s.rough = 1.; s.coat = 0.; }
#ifndef PIC
#ifdef DEC
#if defined(NINE9) && defined(UV)
  if (vCls == 0 && vC.g > vC.r * 4. && vC.g < .1) s.col = pow(PAINT, vec3(2.2)); if (vCls == 60) nine(s, n, px); else if (vCls == 62) wire(s, n, abs(vRN.x) > .6 ? vR.yz : abs(vRN.z) > .75 ? vR.xy : vR.xz, px);
#endif
#ifndef NINE9
  if (uOwn < .5 && vBo == 0 && vCls == 0) { if (vR.y < -1.80 && vR.z > .55 && vR.z < .95 && vC.r > .12 && vC.g < vC.r * .35 && vR.y > -2.198) lamp(s, n, v); else if (vC.r < .02 && vQ.x > .8 && vR.z < .62 && vR.z > .17 && (vR.y > 1.85 || vR.y < -2.02) && abs(vR.x) < .83) wire(s, n, vR.xz, px); }
#endif
#ifdef NINE9
  if (vCls == 3 && (vR.z > .76 && vR.y < -1.88 || vR.z > .72 && vR.y < -1.55)) {      // the 911's wing: carbon cloth, two over and two under, under clear lacquer, a bright line along its edges where they are milled
    vec3 a = abs(normalize(vRN)); vec2 q = (a.z > .6 ? vR.xy : a.x > .6 ? vR.yz : vR.xz) / .0085; q = mat2(.7071, .7071, -.7071, .7071) * q; vec2 i = floor(q), c = fract(q) - .5; bool up = mod(i.x - i.y + 4000., 4.) < 1.5; float near = sm(.0075, .0022, px), cr = up ? c.x : c.y, fib = vn2(up ? vec2(q.x * 11., q.y * .8) : vec2(q.y * 11., q.x * .8) + 57.);
    vec3 ux = normalize(uCar[0].xyz - n * dot(uCar[0].xyz, n) + 1e-4), uz = normalize(cross(n, ux)), f1 = normalize(ux - uz), f2 = normalize(ux + uz), fd = up ? f2 : f1; float th = dot(normalize(v + n), fd), sheen = pow(sat(1. - th * th * 3.), 4.);
    s.col = mix(vec3(.0045), vec3(.0008) + vec3(.0165, .0170, .0185) * (up ? 1. : .16) * (.35 + .65 * sheen) * (.6 + .6 * fib) * (1. - 1.6 * cr * cr), near); s.metal = 0.; s.rough = .30; s.spec = .10; s.coat = .26; n = normalize(n + (up ? f1 : f2) * cr * .10 * near); }      // black on purpose: the snow all round lights it from every side
#endif
  if (uOwn < .5 && vCls == 50) { float lit_ = 1.;
#if defined(NINE9) && defined(UV)
    if (vUv.x > 1.5) { vec2 q = (vUv - 2.5) * 2.; float r = length(q); lit_ = .10 + 2.6 * exp(-dot(q + vec2(0., .10), q + vec2(0., .10)) * 7.) + .30 * sm(.05, .0, abs(r - .72)) + .20 * sm(.04, .0, abs(r - .50)); }      // a projector: its lamp seen through the thick lens
    else if (vUv.x > -.5) { vec2 k = vUv * vec2(15., 7.), f = abs(fract(k) - .5); float near = sm(.35, .08, max(fwidth(k.x), fwidth(k.y))), cell = mix(1., mix(.45, 1.5, h1(floor(k) + 3.)) * mix(1., .45, sm(.34, .5, max(f.x, f.y))), near), t = abs(vUv.y - .5), e = sm(.0, .10, min(vUv.x, 1. - vUv.x)); lit_ = (1.0 * exp(-t * t * 4.) * cell + 2.6 * exp(-t * t * 70.) * e); }      // a crystal block: small prisms, the light behind them brightest in the middle
#endif
    s.emit = vC.rgb * vQ.w * lit_ / max(uExp, 1e-4); s.col = vC.rgb * .05; }
  if (uOwn < .5 && vBo > 0 && (vBo & 1) == 0 && vCls == 0 && vQ.y > .85 && vC.r < .40 && vC.r > .1 && length(vR.yz) > .108 && length(vR.yz) < .206) disc(s, n, px);
  if (uOwn < .5) { if (vCls == 51) spun(s); else if (vCls == 52) disc(s, n, px); 
#ifndef NINE9
    else if (vCls == 0 && vBo == 0) { vec2 q = vec2(vR.y * sign(vR.x), vR.z), dx = dFdx(q), dy = dFdy(q); if (vR.y < -1.95 && vR.z < .158 && abs(vRN.z) < .9 && vC.r < .03) { s.col = vec3(.50, .012, .02); s.coat = .6; } if (abs(vRN.x) > .6 && vR.z > .145 && vR.z < .262 && abs(vR.x) > .81 && abs(vR.y) < .6) s.col = mix(s.col, vec3(.85), ink(q, vec2(-.05 * sign(vR.x), .212), vec2(.28, .035), 0., dx, dy)); else if (abs(vR.x) > .7155 && abs(vR.x) < .735 && vR.z > 1.09 && vR.y < -1.9) { s.col = vec3(.62, .010, .022); s.coat = 1.; s.rough = .3; s.col = mix(s.col, vec3(.85), ink(q, vec2(-2.08 * sign(vR.x), 1.180), vec2(.13, .01625), 6., dx, dy)); } }
#endif
  }
#endif
  if (uOwn < .5 && vCls == 8) {      // the rival's print: candy stripes on its sides, a band over the top, the back half white and half red
    vec3 rn = normalize(vRN), a = abs(rn); vec2 u; float y = (vR.y + 2.3) / 4.6; vec3 c; if (a.z > .62 && vR.z > .5) { float v = .5 - vR.x / 1.66; c = abs(vR.x) < .80 ? texture(uRiv, vec2(y + .075, (1. - clamp(1. - v, .01, .99)) / 3.)).rgb : vec3(.97); } else { float z = clamp((vR.z - .08) / 1.12, .01, .99); c = vR.x > 0. ? texture(uRiv, vec2(y, (2. + z) / 3.)).rgb : texture(uRiv, vec2(1. - y, (1. + z) / 3.)).rgb; }
    if (vR.y < -1.985 - (vR.z - .5) * .10 && a.z < .85) { float d = vR.x - .16 - (vR.z - .6) * .7, w = fwidth(d); c = mix(vec3(.96), vec3(.80, .06, .13), sm(-w, w, d)); c = mix(c, vec3(.05), sm(.045 + w, .045, abs(d + .055))); c = mix(c, vec3(.80, .62, .25), sm(.010 + w, .010, abs(d + .13))); }
    if (vR.y < -1.7 && vR.z > 1.02) { float d = abs(vR.x) + (a.z > .5 ? (vR.y + 2.07) * .8 : (vR.z - 1.2) * 1.), w = fwidth(d) + 1e-4, k = fract(d / .085), band = a.z > .5 ? sm(-w, w, abs(vR.x) - .47) : 1.; c = mix(vec3(.80, .06, .13), vec3(.96), band * sm(.0, w / .085, .25 - abs(k - .5))); if (a.z > .5) c = mix(c, vec3(.80, .62, .25), sm(.004 + w, .004, abs(abs(vR.x) - .462))); } if (vR.y > 1.95 && a.y > .75 && vR.z < .42) c = vec3(.80, .06, .13);
    if (vR.y > 1.70 && a.z <= .62 && vR.z > .42 || a.z > .62 && vR.z > .5 && vR.y > .95 && abs(vR.x) > .50 - (vR.y - .95) * .06) c = vec3(.97); if (abs(vR.x) > .86 && vR.z > .915 && vR.y > .45) c = vec3(.80, .05, .11);
    s.col = pow(c, vec3(2.2)) * .92;
#ifdef DEC
    dress(s, n, a, rn, px);
#endif
    float lowr = sm(.62, .12, vR.z + (fb2(vR.yz * 3.) - .5) * .3) * .35 * fb2(vR.yz * 6.); s.col = mix(s.col, vec3(.30, .31, .33), lowr); }
#endif
#ifdef HELM
  if (uShow.x > .5) { bool clay = hd > ST(1.38, 1.62); if (clay) { s.col = vec3(.36, .335, .31); s.rough = .72; s.metal = 0.; s.coat = 0.; s.emit = vec3(0.); }
#ifdef PIC
    else if (hd > ST(1.90, 2.04)) { vec3 a = abs(vRN); vec2 q = (a.z > .7 ? vR.yx : vR.yz) / .0042; q = mat2(.94, .34, -.34, .94) * q; float t = mod(floor(q.x) + floor(q.y) + 4000., 4.), up = t < 1.5 ? 1. : 0.; vec2 c = fract(q) - .5; float cr = up > .5 ? c.x : c.y, near = sm(.004, .001, px); s.col = mix(vec3(.016), vec3(mix(.007, .034, up)), near) * (1. - near * cr * cr * 2.); n = normalize(n + mat3(uCar) * (up > .5 ? vec3(0., 0., 1.) : vec3(0., 1., 0.)) * cr * .25 * near); s.metal = .3; s.rough = .35; s.coat = 1.; }
#endif
    float gl = 0.; gl += exp(-abs(hd - ST(.72, .95)) * 90.) + exp(-abs(hd - ST(1.38, 1.62)) * 90.) + exp(-abs(hd - ST(2.08, 2.32)) * 90.) + exp(-abs(hd - ST(2.40, 2.62)) * 90.); s.emit += (vec3(3.4, 2.1, .85) * gl + vec3(6., 5., 3.4) * pow(gl, 8.)); }
#endif
#if !defined(GLASS) && !defined(HELM) && !defined(SUIT) && !defined(TFT) && !defined(PIC)
  { vec3 q = (uInv[uOwn > .5 ? 0 : 1] * vec4(vP, 1.)).xyz, m = normalize(vN) * mat3(uCar); bool in_ = abs(q.x) < .80 && q.y > -1.20 && q.y < 1.30 && q.z > .10, wheel = vCls >= 10 && vCls <= 14 || (uOwn < .5 && vBo > 0);
    if (!in_ && !wheel && (uStudio <= 0. || uNight.x > 0.) && uDrv < .5 && lum(s.emit) < 1e-4 && q.z < 1.1 && !(uOwn < .5 && (vCls == 50 || vR.y < -2.0 && (length(vec2(abs(vR.x) - .086, vR.z - .342)) < .064 || abs(vR.x) < .08 && vR.z > .21 && vR.z < .275))) && !(uOwn < .5 && vCls == 3 && (vR.z > .76 && vR.y < -1.88 || vR.z > .72 && vR.y < -1.55))) grit(s, n, q, m, px, uOwn);
    if (in_ && uOwn > .5 && uDrv < .5 && px < .004) { float f = sm(.0022, .0004, px);      // the cabin close up: pebbled plastic, the nap of alcantara, metal that hands have polished
      if (vCls == 0 && s.metal < .3 && s.rough > .3 && lum(s.emit) < 1e-4) { vec3 d = tri(uLeather, vR, vRN, 17.); float p_ = vn3(vR * 1150.), w = fb2(vec2(vR.x * 31. + vR.z * 17., vR.y * 29.)); n = normalize(n + (d.x * normalize(dFdx(vP)) + d.y * normalize(dFdy(vP))) * .13 * f); n = bump(n, vP, p_ * .00016 * f); s.rough = sat(s.rough + (w - .5) * .22); s.col *= mix(1., .82 + .36 * p_, f) * mix(.90, 1.08, w); }
      else if (vCls == 4) { float a = vn3(vR * vec3(1900., 700., 1900.)), b = vn3(vR * 340.); n = bump(n, vP, (a * .00022 + b * .0003) * f); s.col *= mix(1., .62 + .76 * a, f); s.thru = max(s.thru, .22); }
      else if (s.metal >= .3) { float b = vn3(vR * vec3(260., 260., 2600.)), w = fb2(vec2(vR.x * 40. + vR.y * 13., vR.z * 37.)); s.rough = sat(s.rough + (b - .5) * .12 * f + (w - .5) * .18); s.col *= mix(1., .90 + .2 * b, f); } }
#if defined(LIVERY) || defined(BODY)
    if (s.coat > .3 && px < .0012 && !in_) { vec3 a = abs(vRN); vec2 h = hair(a.x > a.y && a.x > a.z ? vR.yz : a.y > a.z ? vR.xz : vR.xy); n = normalize(n + (h.x * normalize(dFdx(vP)) + h.y * normalize(dFdy(vP))) * .035 * sm(.0012, .0003, px)); }
#endif
  }
#endif
  float edge, g = greyAt(vP, edge); float raw_ = lum(s.col); greySurf(s, g, .42);
  if (g > 0.) { vec3 N0 = normalize(vN); if (dot(N0, n) < 0.) N0 = -N0; float gap = sm(.05, .48, s.sky), ridge = sm(45., 190., length(fwidth(N0)) / max(px, 1e-5)), cut_ = 0., lump = vn3(vR * 6.5) * .6 + vn3(vR * 17.) * .4;
#if defined(NINE9) && defined(UV)
    if (vCls == 60) { float c0 = lum(texture(uNineC, vUv, 1.2).rgb); cut_ = sm(.03, .16, lum(texture(uNineC, vUv, 4.5).rgb) - c0) * step(.24, length(vec2((vR.y - .07) * sign(vR.x), vR.z - .530)) + step(abs(normalize(vRN).x), .5)) * sm(.006, .0015, px); }
#endif
    n = normalize(mix(n, N0, g)); n = bump(n, vP, g * lump * .0012); s.col = mix(s.col, vec3(1.02, 1., .965) * (uNight.x > 0. ? uNight.z : .46) * mix(.74, 1., gap) * (1. + .10 * ridge) * (1. - .50 * cut_) * mix(.975, 1.02, lump), g); s.sky = mix(s.sky, mix(.40, 1., s.sky), g); }
  if (g > .0) { float a = vn3(vR * 38.), b = vn3(vR * 140.), c = vn3(vR * 9.); s.col = mix(s.col, s.col * vec3(.95, .99, 1.06) * mix(.965, 1.02, a), g); s.thru = .18 * g; vec3 pl = vec3(vn3(vR * 26.) - vn3(vR * 26. + vec3(.35, 0., 0.)), vn3(vR * 26. + 9.) - vn3(vR * 26. + vec3(9., 9.35, 9.)), vn3(vR * 26. + 21.) - vn3(vR * 26. + vec3(21., 21., 21.35))) * 1.1 + vec3(b - .5, a - .5, c - .5) * .22; n = normalize(n + pl * .035 * g * sm(.012, .002, px)); s.rough = mix(s.rough, uNight.x > 0. ? uNight.w : .72, g); }
  float sh = 1.; if (uShOn > 0.) { vec3 q = vP + n * (uOwn < .5 ? .013 + .016 * (1. - sat(dot(n, uSunDir))) : .006) + uSunDir * .004; sh = cars(q, .0055); if (sh > 0. && uDay > 0.) sh = min(sh, shad(uShWorld, uShWorldM, vP + n * .05 + uSunDir * .05, .00095)); }
#if defined(HELM) && (defined(VIS) || defined(PIC) || defined(HINGE))
  // lacquer and the gilded visor: they mirror the light boxes of the studio, or the land outside
  { bool raw = uShow.x > .5 && hd > ST(1.38, 1.62); float nv = sat(dot(n, v)); vec3 r = reflect(-v, n), d = r * mat3(uCar), q = (uInv[0] * vec4(vP, 1.)).xyz; vec3 F = vec3(.045 + .955 * pow(1. - nv, 5.));
#ifdef HINGE
    if (!raw) { F = mix(F, s.col + (1. - s.col) * pow(1. - nv, 5.), s.metal); s.col *= 1. - s.metal; s.metal = 0.; F *= mix(.55, .85, step(.3, s.col.r + F.r)); }
#endif
#ifdef VIS
    if (!raw) { bool band = vR.z > .9555 - .10 * max(vR.y + .33, 0.); s.rough = .10; s.coat = 0.; s.col = vec3(.004); s.metal = 0.; if (band) { s.col = vec3(.36, .006, .018); s.coat = 1.; float x = abs(vR.x + .37), f = 9.; vec2 c = vec2(fract(x / .030) - .5, (vR.z - .9635) / .030); float an = atan(c.y, c.x), l = length(c); an = abs(mod(an, 1.0472) - .5236); float fk = sm(.03, .015, abs(sin(an) * l)) * step(l, .24) + sm(.03, .015, abs(l - .13) * .8) * sm(.2, .1, an); s.col = mix(s.col, vec3(.8), sat(fk)); } else if (!(uShow.x > .5 && hd > ST(2.40, 2.62))) F = mix(vec3(.62, .36, .085), vec3(1., .86, .6), pow(1. - nv, 4.)); }
#endif
    vec3 L = lightIt(s, vP, n, sh * mix(sunk, 1., g), g); if (uSunK < .999 && uDay > 0. && g < 1.) L += cabin(s, vP, n) * (1. - g) * (1. - uOpen);
    if (!raw && g < .5) { vec3 m = vec3(0.); if (uStudio > 0.) { 
#ifdef HINGE
      m += boxes(q, d, s.rough) * uBox * 1.1 + vec3(.9, .8, .7) * exp(-abs(d.z - .25 - .35 * d.y) * 7.) * 1.1;
#endif
      m += boxes(q, d, .02) * uBox * uStudio * 1.2 * sm(.0, .30, d.z); float a = atan(d.z, d.y), t = mix(-.6, 3.4, sat((hb - 2.75) / .85)); m += vec3(1., .95, .86) * (4. * sm(.055, .02, abs(a - t)) * step(2.7, hb) + 1.3 * sm(.20, .16, abs(d.z - .12)) * sm(.1, .3, d.x) * sm(.95, .7, abs(d.y))) * uStudio; } if (uDay > 0.) m += around(r, 1.5) * uDay * (uSunK < .999 ? pane_(q, d, .01) + .04 : 1.); L = L * (1. - F * .7) + m * F; L += uSunCol * vec3(.80, .93, 1.12) * .050 * pow(1. - nv, 4.) * s.sky * uDay * (.5 + .5 * n.z) * (uSunK < .999 ? .5 : 1.); }
#ifdef VIS
    o = vec4(done(L, vP, g, edge, uMask).rgb, uShow.x > .5 ? 1. : .95); return;
#else
    o = done(L, vP, g, edge, uMask); return;
#endif
  }
#endif
#ifdef SCREEN
  // snow that has hit the glass: small wet stars of crystals, thin at the rim, out of focus where the lens is close to the pane
  if (uShow.w > 0.) { vec2 q = vec2(vR.x, vR.y * 1.12); float a = 0., near = sm(.95, .25, distance(vP, uEye)); for (int k = 0; k < 3; k++) { float z = k == 0 ? .090 : k == 1 ? .034 : .013; vec2 i = floor(q / z), f = fract(q / z) - .5; float r = h1(i + float(k) * 31.), b = h1(i.yx + 7.7), t = h1(i + 91.3); if (r > (k == 0 ? .10 : k == 1 ? .15 : .24) || t * .92 > uShow.w) continue; vec2 c = (vec2(b, h1(i + 3.1)) - .5) * .5, e = f - c; e.y *= mix(1., .55, step(.6, b)); float rad = mix(.07, .20, fract(r * 57.) * fract(r * 57.)), g_ = fb2(q * 210. + b * 40.), d = length(e) / rad + (g_ - .5) * mix(1.5, .7, near), m = sm(1.25, mix(.35, -.15, near), d); a = max(a, m * mix(.45, .85, b) * mix(.70 + .5 * vn2(q * 700.), 1., near)); }
    a *= sm(.70, .55, abs(vR.x)); if (a > .01) { vec3 up_ = irr(normalize(vRN + vec3(0., 0., .5))) * .31831 * uDay; vec3 c = SNOW * (up_ * .42 + uSunCol * .075 * uDay); a = min(a, .80); o = vec4(done(c, vP, 0., 0., 0.).rgb * a, a); return; } }
#endif
#ifdef FROST
${FROST_MAIN}
#endif
#ifdef GLASS
  if (uOwn > .5 && vR.x > .476 && vR.x < .542 && vR.y < .0905 && vR.y > .083 && vR.z > .816 && vR.z < .875) { vec2 u = vec2((vR.x - .4795) / .0590, (vR.z - .8205) / .0500); vec3 c = pow(texture(uCamT, u).rgb, vec3(2.2)) * step(0., min(min(u.x, u.y), min(1. - u.x, 1. - u.y))); float rec = sm(.030, .022, length((u - vec2(.07, .90)) * vec2(1.18, 1.))); c = mix(c, vec3(1.4, .02, .01), rec); float bar = step(u.y, .11); c = mix(c, vec3(.01), bar * .8); o = vec4(done(c * .75 / max(uExp, 1e-4) + vec3(.004), vP, 0., 0., uMask).rgb, 1.); return; }
  if (uTail > .5) { float gr_ = greyAt(vP, edge); if (gr_ < .5) { float far = vQ.w * 25., fw = max(fwidth(far), .05), frit = 1. - sm(10. - fw, 10. + fw, far), nv = abs(dot(n, v)), F = .04 + .96 * pow(1. - nv, 5.); vec3 r = reflect(-v, n), hv = normalize(uSunDir + v); float sh0 = uShOn > 0. ? cars(vP + n * .006 + uSunDir * .004, .0055) : 1.;
    vec3 q = round_(vP, r, .015); q = mix(vec3(lum(q)), q, .6); vec3 c = q * uDay * F + uSunCol * uDay * sh0 * ggx(sat(dot(n, hv)), .03) * vis_(sat(dot(n, uSunDir)), nv, .03) * sat(dot(n, uSunDir)) * F + vec3(.0035) * irr(n) * uDay * .3 * frit; Surf w = s; w.col = vec3(0.); w.emit = vec3(0.); w.rough = .05; w.coat = 0.; w.metal = 0.; if (uStudio > 0.) for (int i = 0; i < 4; i++) { vec3 l = uLamp[i].xyz - vP; float d2 = dot(l, l), d = sqrt(d2); c += one(w, n, v, l / d, uLampCol[i] / d2, uLamp[i].w / d * .5) * uStudio; }
    float salt = .010 * sm(.35, .8, fb2(vR.xz * 23.)); c += vec3(.55, .56, .58) * salt * irr(n) * uDay * .31831 * s.sky; o = vec4(done(c, vP, 0., 0., 0.).rgb, max(mix(.40, 1., frit), F)); return; } }
  { float nv = abs(dot(n, v)), F = mix(.10, .05, uSkyMix) + .90 * pow(1. - nv, 5.); vec3 r = reflect(-v, n), q = round_(vP, r, .02); q = mix(vec3(lum(q)), q, mix(.92, .45, uSkyMix)) * mix(1.1, .85, uSkyMix); q = mix(q, vec3(.27), g) * uDay * sm(-.4, .2, dot(r, normalize(s.bent + n * .01)) - sqrt(1. - s.sky) * .8); 
#ifdef SCREEN
    float outer = sm(.44, .35, uSkyK), veil_ = sm(.04, .85, distance(vP, uEye)); F = mix(F, .09 + .85 * pow(1. - nv, 4.), outer); q = mix(vec3(lum(q)), q, mix(1., .4, max(outer, 1. - veil_))) * mix(1., 1.5, outer);      // seen from outside the glass mirrors more; close to the lens the sky in it fades
#endif
    vec3 c = q * F; float a = max(uAlpha, F * .8);
#ifdef SCREEN
    a = mix(a, max(a, .30), outer);
#endif
     vec3 ir = irr(n); c += s.col * mix(ir, vec3(.85), g) * uDay * .31831 * uAlpha * s.sky; Surf w = s; w.col = vec3(0.); w.rough = .08; w.coat = 0.; w.metal = 0.; c += one(w, n, v, g > .5 ? uGSun : uSunDir, mix(uSunCol, vec3(0.), g) * uDay * sh, .02);
    if (uStudio > 0.) for (int i = 0; i < 4; i++) { vec3 l = uLamp[i].xyz - vP; float d2 = dot(l, l), d = sqrt(d2); c += one(w, n, v, l / d, uLampCol[i] / d2, uLamp[i].w / d * .5) * uStudio; }
    a = mix(a, max(a, .30), g); vec4 e = done(c, vP, g, edge, 0.);
#ifdef SCREEN
    e.rgb *= veil_; a *= veil_;
#endif
    o = vec4(e.rgb, a); return; }
#endif
#if defined(LIVERY) || defined(BODY)
  float clear = s.coat; bool own = uSkin.x > .5 && clear > 0.; if (own) s.coat = 0.; float base = s.metal; vec3 tone = s.col; if (own) { s.metal = 0.; if (base > 0.) s.col *= 1. - base * .6; }
#endif
#if !defined(LIVERY) && !defined(BODY) && !defined(PIC) && !defined(SUIT) && !defined(TFT)
  bool lac = (vCls == 8 || vCls == 60) && g < .5; float lk = s.coat; if (lac) s.coat = 0.;
#endif
#ifdef TWIN
  s.col = other(s.col);
#endif
  vec3 c = lightIt(s, vP, n, sh * mix(sunk, 1., g), g); if (uOwn > .5 && uSunK < .999 && uDay > 0. && g < 1.) c += cabin(s, vP, n) * (1. - g) * (1. - uOpen);
#if !defined(LIVERY) && !defined(BODY) && !defined(PIC) && !defined(SUIT) && !defined(TFT)
  if (lac && uDay > 0.) { float nv = sat(dot(n, v)), F = (.045 + .955 * pow(1. - nv, 5.)) * max(lk, .8); vec3 r = reflect(-v, n), hv = normalize(uSunDir + v), q = round_(vP, r, .03) * uDay * mix(1., s.sky, .5) + uSunCol * uDay * sh * ggx(sat(dot(n, hv)), .035) * vis_(sat(dot(n, uSunDir)), nv, .035) * sat(dot(n, uSunDir)); c = c * (1. - F) + q * F * (1. - 2. * g); c += uSunCol * vec3(.80, .93, 1.12) * .045 * pow(1. - nv, 4.) * s.sky * uDay * sm(-.3, .5, n.z) * (1. - g); }
#endif
#if defined(LIVERY) || defined(BODY)
  if (own && g < 1.) {      // the shine of lacquer and flakes: the coat a little soft, the flakes under it much softer
    float rc = max(uSkin.w, .02), nv = sat(dot(n, v)), F = (.04 + .96 * pow(1. - nv, 5.) * (1. - rc)) * clear; vec3 r = reflect(-v, n), rf = normalize(mix(r, n, .25)); float ca = sqrt(sat(1. - s.sky)), oc = sm(-.42, .12 + rc * .3, dot(r, normalize(s.bent + n * .01)) - ca) * mix(1., s.sky, .35); vec3 add = vec3(0.), low = add;
    if (uDay > 0.) { add = round_(vP, r, rc) * uDay * oc; low = round_(vP, rf, .55) * uDay * oc; vec3 hv = normalize(uSunDir + v); float nh = sat(dot(n, hv)), nl = sat(dot(n, uSunDir)), a = rc * rc + .02; add += uSunCol * uDay * sh * sunk * ggx(nh, a) * vis_(nl, nv, a) * nl; low += uSunCol * uDay * sh * sunk * ggx(nh, .16) * vis_(nl, nv, .16) * nl; }
    if (uStudio > 0.) { vec3 q = (uInv[0] * vec4(vP, 1.)).xyz, d = r * mat3(uCar), e = rf * mat3(uCar); add += boxes(q, d, rc) * uBox * uStudio * mix(.15, 1., s.sky); low += boxes(q, e, .5) * uBox * uStudio * mix(.25, 1., s.sky) * .6; }
    c = c * (1. - F) + (add * F + low * tone * base * .62 * (1. - F)) * (1. - g); c += uSunCol * vec3(.80, .93, 1.12) * .026 * pow(1. - nv, 5.) * s.sky * uDay * sm(-.3, .5, n.z) * clear * (1. - g);
  }
#endif
#ifdef BLUR
  vec4 e = done(c, vP, g, edge, 0.); float al = (gAl >= 0. ? gAl : vOrd) * sm(.08, .30, uTurn); o = vec4(e.rgb * al, al); return;
#endif
  o = done(c, vP, g, edge, uMask);
#endif
}`
// the helmet laid out in its parts: which way each loose piece travels (xyz, metres), w: 1 for what is not shown at all (cables, collar)
function apart(g, kind) {
  const p = g.attributes.position, I = g.index.array, n = p.count, out = new Float32Array(n * 4); if (g.userData.hinge) { for (let i = 0; i < n; i++) out.set([.06, .018, 0, .3], i * 4); return out } if (kind.startsWith('helmet_')) return out; if (kind === 'visor') { for (let i = 0; i < n; i++) out.set([0, .150, -.012, 0], i * 4); return out }
  const at = new Map(), up = new Int32Array(n), root = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i }; for (let i = 0; i < n; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => Math.round(v * 20000)).join(); up[i] = at.get(k) ?? (at.set(k, i), i) } for (let t = 0; t < I.length; t += 3) { const a = root(I[t]); up[root(I[t + 1])] = a; up[root(I[t + 2])] = root(a) }
  const B = new Map(); for (let i = 0; i < n; i++) { const r = root(i), b = B.get(r) ?? B.set(r, [9, 9, 9, -9, -9, -9]).get(r); [p.getX(i), p.getY(i), p.getZ(i)].forEach((v, k) => { b[k] = Math.min(b[k], v); b[k + 3] = Math.max(b[k + 3], v) }) }
  const O = new Map(); for (const [r, b] of B) { const s = [0, 1, 2].map(k => b[k + 3] - b[k]), c = [0, 1, 2].map(k => (b[k + 3] + b[k]) / 2), side = c[0] < -.37 ? -1 : 1; let o = [0, 0, 0, 0]; if (b[0] > -.2475 && c[1] < -.39 && c[2] > .9) o = [.06, .018, 0, -1]; else if (b[2] < .797 || (Math.max(...s) > .08 && s[0] < .06 && b[2] < .83)) o = [0, 0, 0, 1]; else if (c[2] > 1.015 && s[0] < .06) o = [side * .02, c[1] < -.47 ? -.05 : .02, .075, 0]; else if (s[0] > .15 && s[2] > .1 && s[1] > .15) o = [0, 0, 0, .3]; else if (s[0] > .2 && c[1] < -.54 && c[2] > .95) o = [0, -.10, .035, 0]; else if (s[0] > .2 && c[2] < .83) o = [0, 0, -.055, 0]; else if (s[0] > .2 && c[1] > -.37) o = [0, .075, .004, 0]; else if (Math.abs(c[0] + .37) > .115 && Math.max(...s) < .06) o = [side * .06, .025 + .4 * (c[1] + .43), .02 * Math.sign(c[2] - .935), 0]; else if (c[1] < -.52 && Math.max(...s) < .05) o = [side * .02, -.085, -.01, 0]; O.set(r, o) }
  for (let i = 0; i < n; i++) out.set(O.get(root(i)), i * 4); return out }
// a mesh as its net of four-sided patches: the edges of its triangles without the slanting ones
function net(g) { const p = g.attributes.position, I = g.index.array, n = p.count, key = new Map(), id = new Int32Array(n); for (let i = 0; i < n; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => Math.round(v * 20000)).join(); id[i] = key.get(k) ?? (key.set(k, i), i) }
  const E = new Map(), d = (a, b) => (p.getX(a) - p.getX(b)) ** 2 + (p.getY(a) - p.getY(b)) ** 2 + (p.getZ(a) - p.getZ(b)) ** 2; for (let t = 0; t < I.length; t += 3) { const v = [I[t], I[t + 1], I[t + 2]], L = [d(v[0], v[1]), d(v[1], v[2]), d(v[2], v[0])], m = Math.max(...L); for (let k = 0; k < 3; k++) { const a = v[k], b = v[(k + 1) % 3], x = id[a], y = id[b], q = x < y ? x * n + y : y * n + x, e = E.get(q) ?? E.set(q, [a, b, 0, 0]).get(q); e[2]++; if (L[k] >= m * .999) e[3]++ } }
  const o = new T.BufferGeometry(); for (const k in g.attributes) o.setAttribute(k, g.attributes[k]); o.setIndex([...E.values()].filter(e => !(e[2] === 2 && e[3] === 2)).flatMap(e => [e[0], e[1]])); return o }
export class Cars {
  constructor(S, L) { this.S = S; this.L = L; this.items = [] }        // S: shared light, L: loaded packs and pictures
  bones(n) { const t = new T.DataTexture(new Float32Array(n * 12), n * 3, 1, T.RGBAFormat, T.FloatType); t.needsUpdate = true; for (let i = 0; i < n; i++) t.image.data.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0], i * 12); return t }
  // metres driven while the shutter is open: past a point the arms of our wheels are drawn as the grey ring they turn into (not in fine.js: there they really turn)
  // the driver's own pictures for a design: suit<n>, helmet_L<n>, helmet_R<n>; without them the everyday ones
  dress(t, n, glove, rim) { this.rim.value.set(...(rim ?? [0, 0, 0, 0])); for (const [k, u] of this.worn ?? []) u.uTex.value = t[k + n] ?? t[k]; this.glove.value.set(...(glove ?? [0, 0, 0])) }
  // the wipers and the snow on our windscreen at this moment of the film (seconds)
  snowed(t, on) { this.S.u.uWipe.value.set(t, on ? 1 : 0, 0, 0); if (this.wipe) sweep(this.wipe, t); if (this.wipe9) sweep(this.wipe9, t) }
  spin(m) { const a = this.turn.value = Math.abs(m) / .34; for (const q of this.items) if (q.kind === 'blur') q.mesh.visible &&= a > .08; else if (q.kind === 'spokes') q.mesh.visible &&= a < .30 }
  // takes away the packed pieces that js/wheel.js models anew: points that touch are one piece, each judged by its box
  clear(g, step) {
    const p = g.attributes.position, s = g.attributes.si, n = p.count, I = g.index.array, V = this.W.clone().invert(), v = new T.Vector3(), up = new Int32Array(n), at = new Map(), B = new Map(), root = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i }
    for (let i = 0; i < n; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(x => Math.round(x * 5000)).join(); up[i] = at.get(k) ?? (at.set(k, i), i) } for (let t = 0; t < I.length; t += 3) { const a = root(I[t]); up[root(I[t + 1])] = a; up[root(I[t + 2])] = a }
    for (let i = 0; i < n; i++) { const r = root(i); if (!B.has(r)) B.set(r, [9, -9, 9, -9, 9, -9]); const b = B.get(r); v.fromBufferAttribute(p, i).applyMatrix4(V); for (const [j, x] of [v.x, v.y, v.z].entries()) { b[j * 2] = Math.min(b[j * 2], x); b[j * 2 + 1] = Math.max(b[j * 2 + 1], x) } }
    const out = new Set([...B].filter(([, b]) => gone(step, b)).map(([r]) => r)); for (let i = 0; i < n; i++) if (out.has(root(i))) s.setX(i, NONE)
  }
  // the rival's packed driver, steering wheel, bulbs, brakes and rims give way to better ones (rims.js, rival.js, the second driver below)
  bare(g) { const p = g.attributes.position, c = g.attributes.acol, s = g.attributes.si, is = (i, r, G, b) => Math.abs(c.getX(i) * 255 - r) < 1.5 && Math.abs(c.getY(i) * 255 - G) < 1.5 && Math.abs(c.getZ(i) * 255 - b) < 1.5; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), b = s.getX(i), cab = x > -.57 && x < -.15; if (b > 0 ? !is(i, 44, 44, 45) : is(i, 54, 62, 79) || is(i, 213, 215, 216) && cab && y > -.29 && y < .06 && z > .91 || is(i, 26, 26, 28) && cab && y > -.27 && y < .07 && z > .98 || is(i, 28, 28, 29) && cab && y > .21 && y < .39 && z > .61 && z < .99 || is(i, 221, 221, 224) && Math.abs(x) > .55 && y > 1.70 && y < 1.85 && z > .64) s.setX(i, 9) } }
  // of the rival's packed body only what turns is kept: the tyres. All the rest is the 911 of art/nine
  tyres(g) { const s = g.attributes.si, I = g.index.array, J = []; for (let i = 0; i < I.length; i += 3) { const b = s.getX(I[i]); if (b > 0 && b < 9) J.push(I[i], I[i + 1], I[i + 2]) } g.setIndex(J) }
  add(P, own) {
    const { L, S } = this, bones = this.bones(own ? P.nbones + EXTRA : 10), car = { value: new T.Matrix4() }; if (own) { this.boneT = bones; this.carM = car.value } else { this.redT = bones; this.redM = car.value; bones.image.data.fill(0, 9 * 12, 10 * 12) }
    for (const m of own ? [...P.meshes, { step: 'rim', kind: 'std', made: wheel(this.W), uv: true, tris: 0, lo: [-.56, .05, .50], hi: [-.17, .33, .86] }, { step: 'rim', kind: 'std', once: true, made: paddles(this.W), uv: true, tris: 0, lo: [-.55, .05, .55], hi: [-.18, .26, .82] }, { step: 'helmet', kind: 'std', made: hinge(), tris: 0, lo: [-.26, -.48, .90], hi: [-.23, -.39, .96] }, { step: 'screen', kind: 'std', made: () => this.wipe = wipers(), tris: 0, lo: [-.6, .2, .7], hi: [.6, 1.2, 1] }, ...['std', 'glass'].map(kind => ({ step: 'screen', kind, frost: true, made: () => skin(this.pane2), tris: 0, lo: [-.6, .2, .7], hi: [.6, 1.2, 1] }))] : [...P.meshes.filter(m => m.kind === 'std'), ...L.nine.meshes.filter(m => m.kind !== 'screen').map(m => ({ ...m, step: 'red', pack: L.nine, nine: true })), { step: 'red', kind: 'std', nine: true, made: () => this.wipe9 = wipers(NINE), tris: 0, lo: [-.6, 0, .8], hi: [.6, .8, 1.3] }, ...['std', 'glass'].map(kind => ({ step: 'red', kind, nine: true, frost: true, made: () => skin(geometry(L.nine, L.nine.meshes.find(m => m.kind === 'screen')), () => true, .003), tris: 0, lo: [-.6, 0, .8], hi: [.6, .8, 1.3] })), ...['std', 'spokes', 'blur'].map(kind => ({ step: 'red', kind, made: rims(kind), uv: true, tris: 0, lo: [-1, -2, 0], hi: [1, 2, 1], ord: true }))]) {
      const g = typeof m.made === 'function' ? m.made() : m.made ?? m.geo ?? geometry(m.pack ?? P, m), k = m.kind, D = {}, tex = L.tex, u = { uBones: { value: bones }, uCar: car, uOff: { value: new T.Vector3() }, uDir: { value: new T.Vector3(0, 0, 1) }, uFront: { value: 99 }, uGrow: { value: 2 }, uSwell: { value: 1 }, uMask: { value: own ? (['suit', 'gloves', 'helmet', 'belts', 'hans', 'boots', 'face', 'soles'].includes(m.step) ? .9975 : 1) : .5 }, uLit: S.lit, uBrk: S.brake, uCabin: S.cabin, uTail: { value: k === 'lens' && m.step === 'x_tail' ? 1 : 0 }, uOwn: { value: own ? 1 : 0 }, uBounce: own ? S.bounce : { value: .25 }, uOpen: own ? S.open : { value: 0 }, uAlpha: { value: .06 }, uSkyK: { value: 1 }, uSunK: own && !m.step.startsWith('x_') ? S.inside : { value: 1 }, uShade: { value: own ? 1 : 0 }, uPaint: S.paint, uTex: { value: null }, uTexB: { value: null }, uTexC: { value: null }, uLeather: { value: tex.leather }, uRiv: { value: tex.x_rival }, uDrv: { value: own && ['suit', 'gloves', 'helmet', 'belts', 'hans', 'boots', 'face', 'soles'].includes(m.step) ? 1 : 0 }, uCloth: { value: tex.cloth }, uHelT: { value: tex.x_helmet }, uGlvT: { value: tex.x_glove }, uKnit: { value: tex.x_knit }, uCamT: { value: tex.x_cam }, uFlk: { value: tex.x_flakes }, uFro: { value: tex.x_frost }, uTftK: { value: 1 }, uTurn: this.turn ??= { value: 0 }, uGlove: this.glove ??= { value: new T.Vector3() }, uRim: this.rim ??= { value: new T.Vector4() }, uRoad: { value: own ? -.055 : -.02 }, uTint: S.tint, uTrim: S.trim, uSkin: S.skin, uBox: S.box, uBand4: S.band }
      let front = false; if (m.nine) { D.NINE9 = 1; u.uNineC = { value: tex.x_nine }; u.uNineM = { value: tex.x_nine_m }; u.uNum = this.num ??= { value: number('25') } } if (m.frost) { D.FROST = 1; if (k === 'glass') D.FILM = 1 } if (own && !m.made && m.step === 'screen') { if (k === 'glass') this.pane2 = g; else if (k === 'std') park(g, NONE) } if (!own && k === 'blur') { D.DEC = 1; u.uDec = this.dec ??= { value: stickers() } } if (!own && k === 'std') { D.DEC = 1; u.uDec = this.dec ??= { value: stickers() }; if (!m.made && !m.nine) { this.bare(g); this.tyres(g) } } if (own && m.uv && m.made) { D.DEC = 1; u.uDec = this.dec ??= { value: stickers() } }
      if (own && ['std', 'tyre', 'spokes', 'blur'].includes(k)) D.BODY = 1; if (k === 'blur') { D.BLUR = 1; front = true } if (k === 'tyre') { (L.tex.tyre ? Promise.resolve(L.tex.tyre) : this.tyre ??= picture('tyre', { aniso: 8 })).then(t => { L.tex.tyre = t; u.uTex.value = t }) } if (k === 'std' && m.step === 'x_tail') u.uTftK.value = .35; if (k === 'std' && m.step.startsWith('x_wings')) u.uTftK.value = .5
      if (k === 'livery') { D.LIVERY = 1; (this.skins ??= []).push(u); u.uTex.value = tex.livery_R; u.uTexB.value = tex.livery_L; u.uTexC.value = tex.livery_T }
      if (k.startsWith('helmet_')) { D.PIC = 1; u.uTex.value = tex[k]; if (own) (this.worn ??= []).push([k, u]) } if (own && m.step === 'screen' && k === 'glass') D.SCREEN = 1; if (own && m.step === 'helmet') { D.HELM = 1; if (g.userData.hinge) D.HINGE = 1; if (k === 'visor') D.VIS = 1; g.setAttribute('iOff', new T.BufferAttribute(apart(g, k), 4)) } if (k === 'plate') { D.PIC = 1; u.uTex.value = tex.plate }
      if (k === 'suit') { D.SUIT = 1; u.uTex.value = tex.suit; if (own) (this.worn ??= []).push([k, u]) } if (k.startsWith('tft_')) { D.TFT = 1; u.uTex.value = tex[k]; u.uTftK.value = { tft_main: .5, tft_nav: .36, tft_timer: .42 }[k] * 1.6 }
      if (k === 'glass' || k === 'lens' || k === 'visor') { D.GLASS = 1; front = true; u.uAlpha.value = k === 'visor' ? .90 : k === 'lens' ? .55 : m.step.startsWith('x_wings') ? .08 : m.step.startsWith('x_') ? .55 : own ? .035 : .45 }
      if (k === 'brake') { u.uLit = S.brake } else if (!own) u.uLit = { value: 5 }
      if (m.ord) D.ORD = 1; if (m.uv) D.UV = 1; if (['belts', 'gloves', 'boots', 'rim', 'suit'].includes(m.step)) D.GROW = 1; if (k === 'muscles') D.MUSCLE = 1; if (k === 'form') D.GROW = 1; if (own) D.CUT = 1; if (own && m.step === 'gloves') { D.FING = 1; u.uFin = this.fin ??= { value: [0, 1, 2, 3].map(() => new T.Matrix4()) }; this.pad ??= { uPad: { value: new T.Matrix4() }, uPadI: { value: new T.Matrix4() }, uPadK: { value: new T.Vector2(FACE, 0) } }; Object.assign(u, this.pad); g.setAttribute('iFin', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 4), 4)); (this.hands ??= []).push(g) }
      const mk = d => new T.RawShaderMaterial({ glslVersion: T.GLSL3, defines: { TINT: 0, ...D, ...d }, uniforms: { ...S.u, ...u }, vertexShader: 'precision highp float; precision highp int;\n' + VERT, fragmentShader: COMMON + FRAG, side: T.DoubleSide })
      const mat = mk({}), dep = m.frost || front && k !== 'visor' ? null : mk({ DEPTH: 1 }); if (dep) { dep.uniforms.uVP = S.shVP; dep.side = T.DoubleSide }
      if (front) { mat.transparent = true; mat.depthWrite = false; mat.blending = T.CustomBlending; mat.blendSrc = T.OneFactor; mat.blendDst = T.OneMinusSrcAlphaFactor; mat.blendSrcAlpha = T.ZeroFactor; mat.blendDstAlpha = T.OneFactor }
      if (own && m.step === 'column' && k === 'std') { const p = g.attributes.position, s = g.attributes.si; for (let i = 0; i < p.count; i++) { const x = Math.abs(p.getX(i) + .37), y = p.getY(i), z = p.getZ(i); if (x > .0555 && x < .165 && y > .1755 && y < .2465 && z > .5785 && z < .7485) { s.setX(i, NONE) } } }
      if (own && !m.made && k === 'std' && ['rim', 'hub', 'column'].includes(m.step)) this.clear(g, m.step)
      if (k === 'visor') { mat.depthWrite = true; mat.blendSrcAlpha = T.ConstantAlphaFactor; mat.blendDstAlpha = T.ZeroFactor; mat.blendAlpha = 1 }
      if (k === 'plate') { mat.polygonOffset = true; mat.polygonOffsetFactor = -2; mat.polygonOffsetUnits = -60 }
      if (k === 'blur') { mat.blendSrcAlpha = T.ConstantAlphaFactor; mat.blendDstAlpha = T.OneMinusSrcAlphaFactor; mat.blendAlpha = own ? 1 : .5 }      // a spinning rim counts as car, not as the road behind it
      const q = new T.Mesh(g, mat); q.frustumCulled = false; q.matrixAutoUpdate = false; q.renderOrder = k === 'blur' ? 9 : front ? 10 : own ? 0 : 1; if (D.HELM) { const lm = mk({ LINE: 1 }), solid = k !== 'std', l = solid ? new T.Mesh(g, lm) : new T.LineSegments(net(g), lm); l.frustumCulled = false; l.matrixAutoUpdate = false; l.visible = false; (this.lines ??= []).push(l); S.scene.add(l) } this.items.push({ mesh: q, mat, dep, u, step: m.step, kind: k, own, lo: m.lo, hi: m.hi, tris: m.tris }); S.scene.add(q)
      if (own && TWIN.includes(m.step) && !g.userData.hinge && !m.once && !(m.step === 'rim' && !m.made)) {      // the same driver again, in the rival's seat, in the other colours
        const { HELM, HINGE, VIS, ...E } = D, w = { ...u, uCar: this.twinM ??= { value: new T.Matrix4() }, uMask: { value: .5 }, uSunK: { value: 1 }, uOpen: { value: 1 }, uBounce: { value: .25 }, uDrv: { value: 1 }, uOff: { value: new T.Vector3() }, uFront: { value: 99 }, uGrow: { value: 9 }, uSwell: { value: 1 }, uLit: { value: 1 } }, mk2 = d => new T.RawShaderMaterial({ glslVersion: T.GLSL3, defines: { ...E, TWIN: 1, ...d }, uniforms: { ...S.u, ...w }, vertexShader: 'precision highp float; precision highp int;\n' + VERT, fragmentShader: COMMON + FRAG, side: T.DoubleSide }), mat2 = mk2({}); for (const a of ['transparent', 'depthWrite', 'blending', 'blendSrc', 'blendDst', 'blendSrcAlpha', 'blendDstAlpha', 'blendAlpha']) mat2[a] = mat[a]; if (k === 'visor') mat2.blendAlpha = .5
        const gt = new T.BufferGeometry(), I = g.index.array, zs = g.attributes.position, cut = m.step === 'helmet' ? 0 : m.step === 'suit' ? .48 : .56; for (const a in g.attributes) gt.setAttribute(a, g.attributes[a]); { const J = []; for (let i = 0; i < I.length; i += 3) if (zs.getZ(I[i]) > cut && (m.step !== 'rim' || zs.getY(I[i]) < .24)) J.push(I[i], I[i + 1], I[i + 2]); gt.setIndex(J); (this.saved ??= []).push([m.step, k, I.length / 3 | 0, J.length / 3 | 0]) }      // what lies below the windows is left out
        const t = new T.Mesh(gt, mat2); t.frustumCulled = false; t.matrixAutoUpdate = false; t.renderOrder = front ? 9 : 1; this.items.push({ mesh: t, mat: mat2, dep: null, u: w, step: 'red', kind: 'twin', own: false, lo: [-1, -1, 0], hi: [1, 1, 1.2], tris: m.tris }); S.scene.add(t); if (this.worn) for (const [n, uu] of [...this.worn]) if (uu === u) this.worn.push([n, w]) }
    }
  }
}
