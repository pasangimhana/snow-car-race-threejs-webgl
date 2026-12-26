// the track and the land around it
import * as T from 'three'; import { COMMON } from './glsl.js'; import { geometry } from './data.js'; import { Plants, SHADE } from './plants.js'; import { WORDS } from './xmas.js'; import { forest } from './trees.js'; import { Way, S0, floor, sides, sections, blocks, pieces, sign } from './making.js'; import { RIDGE } from './ridge_base.js'; import { Ridge } from './ridge.js'; import { Sea } from './sea.js'; import { Roadside, wood as pines } from './roadside.js'
const V = COMMON.replace('ign(gl_FragCoord.xy)', '0.') + /* glsl */`
in vec3 position; in vec3 normal;
#ifdef UV
in vec2 uv; 
#endif
#ifdef AA
in float aa;
#endif
#ifdef INST
in vec4 i0, i1, i2;
#endif
#ifdef PART
in vec4 aK;
#endif
#define S0_ ${S0.toFixed(1)}
uniform mat4 uVP; uniform vec4 uFlat; uniform vec3 uFeet; out vec3 vP, vN; out vec2 vUv; out float vA, vK;
float fb2_(vec2 p) { return vn2(p) * .65 + vn2(p * 2.1 + 7.) * .35; }
void main() { vec3 p = position; vN = normal; vUv = vec2(0.); vA = 0.; vK = 1.;
#ifdef UV
  vUv = uv;
#endif
#ifdef AA
  vA = aa;
#endif
#ifdef INST
  p = vec3(dot(i0, vec4(position, 1.)), dot(i1, vec4(position, 1.)), dot(i2, vec4(position, 1.))); vN = vec3(dot(i0.xyz, normal), dot(i1.xyz, normal), dot(i2.xyz, normal));
#endif
#ifdef VERGE
  p.z += .20 * sm(.35, 1.25, aa) * (1. - .35 * sm(2.2, 4.5, aa)) + .09 * (fb2_(p.xy * .55) - .4) * sm(.2, .9, aa);      // ploughed up along the road
#endif
#ifdef KERB
  if (!making() && aK.w > 1.5) p.z += .28;
#endif
#if defined(GROUND) || defined(KERB)
  if (uVoid.w < 9e4) { float F = uVoid.w; vK = sm(F * .62, F, distance(p.xy, uEye.xy)); vK = 1. - vK; p.z = mix(p.z, min(p.z, uEye.z - 1.) - 7., 1. - sm(.10, .95, vK)); }      // the land falls away and leaves the road
#endif
#if defined(ROAD)
  if (uVoid.w < 9e4) { float F = uVoid.w, fl = 1. - sm(F, F * .84, distance(p.xy, uEye.xy)); p.z = mix(p.z, uFlat.w - dot(uFlat.xy, p.xy) / uFlat.z, fl * sm(7., 15., distance(p.xy, uVoid.xy))); }      // the studio's floor is level: the land lies down in the plane the cars stand on
#endif
#if defined(METAL) || defined(WIRE) || defined(BOARD) || defined(DIGITS)
  if (uLay.x < 9e4) { float u = clamp(log(max(uLay.x, .01) / max(distance(p.xy, uEye.xy), 1.)) / .55, 0., 1.); p.z -= 13. * (1. - u * u * (3. - 2. * u)); }      // barriers and signs come up out of the ground
#endif
  if (making()) { vec3 w; float u, e;
#if defined(FLOOR)
    w = way(p.xy); p.z = w.z - sunk(w);
#elif defined(SECTION)
    // the road comes in sections: each rises out of the floor beside its place, slides in and settles against the one before. aK: where it begins, from which side it comes, and the way across the road
    u = sat((uMake.z - aK.x) / 13.); if (u <= 0. || aK.x < uRun.y - .01) { gl_Position = vec4(2., 2., 2., 1.); return; } { float a = sm(0., .42, u), b = sm(.30, .97, u); p += vec3(aK.zw * aK.y * 3.4 * (1. - b), -.80 * (1. - a) + .20 * a * (1. - sm(.72, 1., u))); }
#ifdef DEPTH
    p.z -= .07;      // its shadow is cast from a little lower, so that it does not fall on its own top
#endif
#elif defined(FARLAND)
    if (uMake.w <= 0.) { gl_Position = vec4(2., 2., 2., 1.); return; } { vec2 d_ = p.xy - uVoid.xy; e = uMake.w * 2.2 - .5 * sat(length(d_) / 6000.) - .7 * vn2(normalize(d_) * 2.3 + 4.); e = sm(0., 1., e); } p.z = mix(min(p.z, -12.), p.z, e);
#elif defined(GROUND)
    w = way(p.xy); u = swell(w, p.xy); e = pop(u); p.z = mix(w.z - 2.6, p.z, e); vN = normalize(mix(vec3(0., 0., 1.), vN, sat(e))); vK = u;
#elif defined(KERB)
    { w = way(aK.xy); float sd_ = fract(aK.w); u = made(1, w.x + sd_ * .7, 9.); if (u <= 0.) { gl_Position = vec4(2., 2., 2., 1.); return; } float a = sm(0., .50, u), b = sm(.22, .92, u), t = (1. - b) * (sd_ - .5) * .9; vec2 r = across(aK.xy) * sign(w.y); vec3 l = p - aK.xyz; mat2 M = mat2(cos(t), sin(t), -sin(t), cos(t)); l.xy = M * l.xy; vN.xy = M * vN.xy; p = aK.xyz + l + vec3(r * 1.7 * (1. - b), -.50 * (1. - a) + .11 * a * (1. - sm(.70, 1., u))); }      // each block comes out of the ground beside its place, slides in and settles
#elif defined(POST)
    { vec3 at = vec3(i0.w, i1.w, i2.w); u = made(3, way(at.xy).x + 2. * h1(at.xy), 8.); if (u <= 0.) { gl_Position = vec4(2., 2., 2., 1.); return; } p.z -= 1.75 * (1. - pop(u)); }
#elif defined(RAIL)
    { vec3 a0 = vec3(i0.w, i1.w, i2.w), d = vec3(i0.x, i1.x, i2.x) * 4.32; float q0 = way(a0.xy).x, q1 = way((a0 + d).xy).x; u = made(4, (q0 + q1) * .5 + 3. * fract(a0.z * 1.7), 8.); if (u <= 0.) { gl_Position = vec4(2., 2., 2., 1.); return; } float x = position.x, g = sm(0., 1., u); x = q0 < q1 ? min(x, 4.34 * g) : max(x, 4.34 * (1. - g) - .02); vec3 l = vec3(x, position.yz); p = vec3(dot(i0, vec4(l, 1.)), dot(i1, vec4(l, 1.)), dot(i2, vec4(l, 1.))); }
#elif defined(WIRE)
    { float q_ = vUv.y - S0_ + vUv.x * .9; vK = min(uDo[6].x - q_, q_ - uDo[6].y); }
#elif defined(BOARD) || defined(DIGITS)
    { u = made(7, way(aK.xy).x, 10.); if (u <= 0.) { gl_Position = vec4(2., 2., 2., 1.); return; } e = pop(u); vec2 A = vec2(cos(aK.w), sin(aK.w)), B = vec2(-A.y, A.x); float t = (1. - e) * 1.62; vec3 l = p - aK.xyz; float b = dot(l.xy, B), a = dot(l.xy, A), h = l.z; p = vec3(aK.xy + A * a + B * (b * cos(t) + h * sin(t)), aK.z + h * cos(t) - b * sin(t) - .5 * (1. - sat(e))); float nb = dot(vN.xy, B), nh = vN.z; vN = vec3(A * dot(vN.xy, A) + B * (nb * cos(t) + nh * sin(t)), nh * cos(t) - nb * sin(t)); }
#elif defined(METAL)
    if (aK.w < 1.) { u = made(5, way(aK.xy).x + 2. * aK.w, 9.); if (u <= 0.) { gl_Position = vec4(2., 2., 2., 1.); return; } p.z -= 5. * (1. - pop(u)); } else { float q_ = way(p.xy).x + 2. * (aK.w - 1.); vK = min(uDo[6].x - q_, q_ - uDo[6].y); }
#endif
  }
#if defined(ROAD) || defined(SIDE) || defined(FLOOR)
  if (making() && uPool.w > 0.) p.z = mix(p.z, mix(uFeet.z + dot(uFeet.xy, p.xy), uFlat.w - dot(uFlat.xy, p.xy) / uFlat.z, sm(7., 15., distance(p.xy, uVoid.xy))), uPool.w);
#endif
#if defined(ROAD) || defined(SIDE)
#ifdef SIDE
  { float d_ = way(position.xy).z - position.z; if (d_ > .25) p.z += .5 - 1.3 * uMake.y; }      // a sheet at first, then a slab
#endif
  if (making()) { float q_ = vUv.y - S0_, a_ = min(uMake.z - q_, q_ - uRun.z); if (uMake.z > uRun.z) p.z += .34 * sm(-2., 4., a_) * sm(16., 5., a_) * sm(7., 16., distance(p.xy, uVoid.xy)); }      // the road is pushed up a little where it is just being laid
  if (uBent.z > 0.) { float d_ = vUv.y - uBent.x, r_ = vUv.x - uBent.y; vec2 t_ = uBend.xy + uBend.zw * d_ + vec2(uBend.w, -uBend.z) * r_; if (abs(d_) < 600.) { p.xy = mix(p.xy, t_, uBent.z); p.z = mix(p.z, mix(uFeet.z + dot(uFeet.xy, p.xy), uFlat.w - dot(uFlat.xy, p.xy) / uFlat.z, sm(6., 70., abs(d_))), uBent.z); } }
#endif
#if defined(SECTION) || defined(FLOOR) || defined(SIDE)
  if (!making()) { gl_Position = vec4(2., 2., 2., 1.); return; }
#endif
  vP = p; gl_Position = uVP * vec4(p, 1.); }`
const vec = w => `vec4(${w.slice(2).map(v => v.toFixed(2))})`, NW = WORDS.length
const F = /* glsl */`uniform sampler2D uWords;

in vec3 vP, vN; in vec2 vUv; in float vA, vK; layout(location = 0) out vec4 o; uniform sampler2D uAsphalt, uGround, uGravel, uLand, uWide; uniform float uGrassK, uRoadK;
// the same square of asphalt laid in turned, shifted pieces that melt into each other, so it never shows as a pattern
uniform sampler2D uRoadC, uRoadN; vec3 roadN; vec3 roadTex(vec2 p, out float e_) { e_ = 0.; vec2 q = p * .9, sk = mat2(1., 0., -.57735, 1.1547) * q, b = floor(sk), f = fract(sk); float z = 1. - f.x - f.y; vec3 w; vec2 v[3]; if (z > 0.) { w = vec3(z, f.y, f.x); v[0] = b; v[1] = b + vec2(0., 1.); v[2] = b + vec2(1., 0.); } else { w = vec3(-z, 1. - f.y, 1. - f.x); v[0] = b + 1.; v[1] = b + vec2(1., 0.); v[2] = b + vec2(0., 1.); }
  vec2 gx = dFdx(p), gy = dFdy(p); vec3 C[3], N[3]; for (int i = 0; i < 3; i++) { float a = h1(v[i] + 5.1) * 6.2832, c = cos(a), s = sin(a); mat2 R = mat2(c, s, -s, c); vec2 u = R * p + vec2(h1(v[i] + 11.7), h1(v[i] + 23.9)); C[i] = pow(textureGrad(uRoadC, u, R * gx, R * gy).rgb, vec3(2.2)) * .25; vec3 t = textureGrad(uRoadN, u, R * gx, R * gy).rgb; N[i] = vec3((t.rg * 2. - 1.) * R, t.b); w[i] = pow(w[i], 5.) * (.15 + t.b); }
  w /= w.x + w.y + w.z; roadN = N[0] * w.x + N[1] * w.y + N[2] * w.z; return C[0] * w.x + C[1] * w.y + C[2] * w.z; }
// the grid that is left of the road: lines every metre, stronger ones every five, and its two edges
float rule(vec2 g, float w) { vec2 px = max(fwidth(g), 1e-4), d = abs(fract(g - .5) - .5), a = max(vec2(w), px); vec2 l = (1. - smoothstep(a * .5, a * .5 + px, d)) * w / a; return max(l.x, l.y); }
float grid(vec2 u) { vec2 g = vec2(u.x / .98, u.y - uBent.w); return max(max(.6 * rule(g, .016), rule(g / 5., .0075)), sm(.045, .02, 4.9 - abs(u.x))); }
float laidRoad(float y) { float q = y - ${S0.toFixed(1)}; return making() ? sm(0., 3., min(uMake.z - q, q - uRun.z)) : 0.; }      // 0 only the grid, 1 the finished road
float hgt = 0.; float calmGrey(vec3 p) { float e; return 1. - .8 * greyAt(p, e); } vec3 bump(vec3 n, vec3 p, float h) { vec3 a = dFdx(p), b = dFdy(p), r1 = cross(b, n), r2 = cross(n, a); float d = dot(a, r1); vec3 g = sign(d) * (dFdx(h) * r1 + dFdy(h) * r2); return normalize(abs(d) * n - g + n * 1e-12); }
float stones(vec2 p, out float id) { vec2 i = floor(p), f = fract(p); float a = 9., b = 9.; id = 0.; for (int x = -1; x < 2; x++) for (int y = -1; y < 2; y++) { vec2 c = vec2(float(x), float(y)), j = i + c, o = c + .5 + (vec2(h1(j + 3.7), h1(j + 19.1)) - .5) * .8 - f; float d = dot(o, o); if (d < a) { b = a; a = d; id = h1(j + 41.3); } else b = min(b, d); } return clamp((sqrt(b) - sqrt(a)) * 1.6, 0., 1.); }      // broken stone in the tar: how high it stands, and which one it is
vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }
// what stands in the wet tar: sky, the frosted wood, the rail, and both cars as rounded boxes with the rival's lit tail; rough 0..1 blurs it
vec3 wetMirror(vec3 p, vec3 r, float rough) {
  r.z = max(abs(r.z), .004); r = normalize(r); float hz = length(r.xy), el = r.z / hz; vec2 d = r.xy / hz, w = p.xy + d * 22.; vec3 E = vec3(lum(uSunCol) * .13) * vec3(.94, .98, 1.06) * uDay; vec3 c = skyAt(normalize(vec3(r.xy, r.z + .03)), .6 + rough * 6.) * uDay;
#ifdef RIDGE
  { float s = .03 + rough * .30, up_ = sm(.30, -.75, d.x), wall = .05 + .62 * up_ * (.75 + .5 * vn2(w * .06)) + .05 * vn2(w * .5) * up_, rk = sm(.5, .7, vn2(w * .11 + el * 3.)); vec3 slope = mix(vec3(.58, .60, .63), vec3(.17, .18, .19), rk * .6) * vec3(lum(uSunCol) * .17) * uDay; c = mix(slope * mix(1., .75, sm(0., wall, el)), c, sm(wall - s, wall + s, el)); }
#else
  float s = .02 + rough * .30, wall = .15 + .17 * vn2(w * .33) + .06 * vn2(w * 1.9), sh = mix(.45 + .9 * vn2(vec2(dot(w, vec2(.9, .7)) * 1.4, el * 26.)), .85, sat(rough * 3.)); c = mix(vec3(.40, .45, .52) * E * sh, c, sm(wall - s, wall + s, el)); float at = el * 6.; c = mix(vec3(.62, .66, .72) * E, c, sm(.10, .20 + s, at)); c = mix(c, vec3(.40, .41, .43) * E, .7 * sm(.22 - s, .28, at) * sm(.80 + s, .70, at));
#endif
  for (int i = 0; i < 2; i++) { vec3 q = (uInv[i] * vec4(p, 1.)).xyz; if (dot(q, q) > 900.) continue; vec3 e = mat3(uInv[i]) * r; e += step(abs(e), vec3(1e-4)) * 1e-4; float wd = .06 + rough * 1.6; vec2 u_ = normalize(vec2(-e.y, e.x)); float in_ = dot(vec2(.92, 2.075), abs(u_)) - abs(dot(vec2(0., -.075) - q.xy, u_)); vec3 m = 1. / e, a = (vec3(-.92 - wd, -2.15 - wd, .16) - q) * m, b = (vec3(.92 + wd, 2.0 + wd, .86) - q) * m, lo = min(a, b), hi = max(a, b); float t0 = max(lo.x, max(lo.y, lo.z)), t1 = min(hi.x, min(hi.y, hi.z)), sf = .02 + rough * .5, k = sm(-sf, sf, t1 - max(t0, 0.)) * step(0., t1) * sm(-wd, wd, in_); if (k <= 0.) continue; vec3 h = q + e * max(t0, 0.);
    vec3 body = i == 0 ? vec3(.030, .110, .070) : mix(vec3(.62, .62, .64), vec3(.46, .020, .030), step(h.y, -1.9) * .8 + step(.0, sin(h.y * 9. + h.z * 6.)) * .45 * step(-1.9, h.y)); body *= E * mix(.10, .75, sm(.22, .60, h.z)); if (i == 1 && q.y < -2.0 && e.y > 0.) { float z = q.z + e.z * (-2.15 - q.y) / e.y, x = q.x + e.x * (-2.15 - q.y) / e.y; body += vec3(1., .035, .02) * 2.6 / max(uExp, .05) * exp(-abs(z - .74) / (.035 + rough * .35)) * sm(1., .7, abs(x)); } c = mix(c, body, k); }
  return c; }
float glint(vec2 p, vec3 v, float L) { float z = exp2(ceil(log2(max(L, .4) * .0030))), a = 0.; for (int k = 0; k < 2; k++) { vec2 u = p / z + float(k) * 17.3, i = floor(u), f = fract(u) - .5; float r = h1(i), t = h1(i + 53.1); vec3 m = normalize(vec3(h1(i + 9.1) - .5, h1(i + 27.7) - .5, .55)); float s = pow(sat(dot(m, normalize(v + uSunDir))), 90.); a += step(.80, r) * s * sm(.42, .12, length(f - (vec2(r * 7. - floor(r * 7.), t) - .5) * .4)); z *= .5; } return a; }
vec3 macro(vec2 p) { vec2 a = p / 9216. + .5; vec3 c = lin(texture(uWide, p / 23040. + .5).rgb); float e = sm(.5, .485, max(abs(a.x - .5), abs(a.y - .5))); return mix(c, lin(texture(uLand, a).rgb), e); }
float laid(float F, float L) { float q_ = vUv.y - ${S0.toFixed(1)}; return making() ? sm(0., .12, min(uDo[2].x - q_, q_ - uDo[2].y)) : upTo(F, L); }      // paint: how far the line has been drawn
void main() { if (vK <= 0.) discard;
  if (making()) {
#if defined(ROAD) || defined(SIDE)
#endif
#ifdef FLOOR
    vec3 w_ = way(vP.xy); if (swell(w_, vP.xy) > 0. || abs(w_.y) < 4.72 && w_.x < uRun.y + 4.9 && w_.x > uRun.z + .2) discard;
#endif
  }
#ifdef DEPTH
  o = vec4(1.); return;
#else
  vec3 n = normalize(vN), v = normalize(uEye - vP); if (!gl_FrontFacing) n = -n; float L = distance(uEye, vP); Surf s; s.metal = 0.; s.coat = 0.; s.spec = .2; s.emit = vec3(0.); s.sky = 1.; s.bent = n; s.bounce = 0.; s.thru = 0.; s.rough = .9; s.col = vec3(.2); float k = .27, wetK = 0., snowK = 0.;
#ifdef ROAD
  { float x = vUv.x, y = vUv.y, ax = abs(x), e; vec3 R0 = roadTex(vUv / .8, e), Rn = roadN; float h_ = Rn.z, gk = greyAt(vP, e); vec2 px2 = fwidth(vUv); float px = max(px2.x, px2.y);
    // laid in three runs, each of its own load of tar; the joints between them crumble a little
    float wb = (vn2(vec2(3., y * .22)) - .5) * .07 + (vn2(vec2(9., y * 4.1)) - .5) * .014, j1 = x + 1.72 + wb, j2 = x - 1.58 + wb, run = step(0., j1) + step(0., j2), jd = min(abs(j1), abs(j2)); float tone = mix(.86, 1.14, h1(vec2(run * 7.3 + 1.7, floor((y + run * 61.) / 170.)))) * mix(.90, 1.10, fb2(vec2(x * .30 + 4., y * .035))) * mix(.92, 1.08, fb2(vUv * 1.3 + 31.));
    // where the cars run: rubber fills the gaps between the stones and lies dark over them
    float c0 = (vn2(vec2(5.7, y * .007)) - .5) * 2.0, rub = 0., sk = 0.; { float d = abs(abs(x - c0) - .82); rub = exp(-d * d * 7.) * .75 + .32 * exp(-pow((x - c0) / 1.9, 2.)); rub *= mix(.65, 1.1, vn2(vec2(x * 2.6, y * .05))); }
    for (int i = 0; i < 5; i++) { float f = float(i), sd = 17.7 + f * 9.1, u = y * .0125 + f * .37, g = floor(u), t = fract(u), on = step(.50, h1(vec2(g, sd))), cx = (h1(vec2(g, sd + 3.)) - .5) * 4.6 + (t - .5) * (h1(vec2(g, sd + 5.)) - .5) * 2.4, l0 = .12 + .3 * h1(vec2(g, sd + 7.)), ln = sm(l0, l0 + .10, t) * sm(l0 + .52, l0 + .30, t), dw = abs(abs(x - cx) - .80); sk = max(sk, on * ln * sm(.150, .115, dw + (vn2(vec2(x * 40., y * .8)) - .5) * .03) * mix(.45, 1., vn2(vec2((x - cx) * 46., y * .06)))); }
    sk = max(sk, min(vA, 1.) * mix(.35, .9, vn2(vec2(x * 38., y * .07)))); rub = sat(rub);
    // a cut and mended piece here and there, and cracks sealed with poured tar
    float q = floor(y / 83.), r1 = h1(vec2(q, 1.)), r2 = h1(vec2(q, 2.)), r3 = h1(vec2(q, 3.)); vec2 hs = vec2(mix(.6, 1.45, r2), mix(1.6, 7., r3)), dd = abs(vec2(x - mix(-3., 3., r1), y - (q + .25 + .5 * r2) * 83.)) - hs; float pe = max(dd.x, dd.y), pt = (r3 < .55 ? 1. : 0.) * step(pe, 0.), ps = (r3 < .55 ? 1. : 0.) * sm(.034 + px, .020, abs(pe + (vn2(vUv * 9.) - .5) * .02));
    float sn = x - 2.7 * (h1(vec2(floor(y / 47.), 8.)) - .5) * 2. - (fb2(vec2(y * .55, 3.)) - .5) * 1.5 - (vn2(vec2(y * 5., 1.)) - .5) * .06, seal = step(.62, h1(vec2(floor(y / 47.), 6.))) * sm(.0, .06, fract(y / 47.)) * sm(1., .94, fract(y / 47.)) * sm(.030 + px, .014, abs(sn)); seal = max(max(seal, ps), .75 * sm(.016 + px, .004, jd) * mix(.4, 1., vn2(vec2(y * 2.3, run))));
    s.col = R0 * 1.35 * tone * mix(1., .80, pt) * mix(1., .52, rub) * mix(1., .36, sk) * mix(1., 1.18, sm(.10, .03, jd)); s.col = mix(s.col, vec3(.0125, .0125, .0135), seal * mix(.92, .6, uSkyMix)); s.col = mix(vec3(lum(s.col)), s.col, ${RIDGE ? '.12' : '.75'}) * ${RIDGE ? 'vec3(1.0, 1.05, 1.11)' : '1.05'} * mix(vec3(1.), vec3(.92, 1.45, 2.20), uSkyMix); s.rough = mix(.88, .70, max(rub, sk)); s.rough = mix(s.rough, .84, seal); s.spec = mix(.20, .30, rub) * (1. - .75 * seal);
    // damp left in the low places; it is only a darker, smoother tar, never a mirror
    float wet = sm(.56, .74, fb2(vec2(x * .5 + 9., y * .06))) * (1. - .5 * rub); s.col *= mix(1., .70, wet); s.rough = mix(s.rough, .56, wet * .8); s.spec = mix(s.spec, .42, wet) * mix(1., .45, uSkyMix);
    // cracks where the frost has opened the tar, and the film of melt water the tyres draw out along the racing line: smooth, dark, a mirror at a low angle
    float id_, cr = sm(.62, .74, fb2(vec2(x * .55 + 40., y * .16))) * sm(.012, .003, px); if (cr > .01) { vec2 cu = vUv * 1.7 + (vec2(vn2(vUv * 6.), vn2(vUv * 6. + 40.)) - .5) * .55; cr *= sm(.085, .015, stones(cu, id_)); s.col *= 1. - .72 * cr; s.rough = mix(s.rough, .95, cr); }
    float stk = fb2(vec2(x * 2.7 + 3. * vn2(vec2(x * .3, y * .012)), y * .030)), thin = fb2(vec2(x * 8., y * .22)); wetK = max(sm(.47, .66, stk * .72 + rub * .26 + (thin - .5) * .20) * .95, wet * .75) * sm(4.7, 3.7, ax) * (1. - gk) * mix(1., mix(1.10, .35, sm(.45, .9, h_)), sm(.008, .002, px)); wetK = sat(wetK); s.col *= mix(1., .52, wetK); s.rough = mix(s.rough, .15, wetK);
    // blown snow: it stays in the gaps between the stones, thicker towards the edges, swept away where the cars run
    float dr = fb2(vec2(x * 1.25 + y * .10 + 3. * vn2(vec2(x * .35, y * .05)), y * .13)), am = sm(3.3, 5.0, ax + (dr - .5) * 1.5), dust = sat((am * .60 + sm(.50, .82, dr) * .34) * (1. - .85 * rub) * (1. - .6 * sk)), hs_ = mix(.5, h_, sm(.012, .002, px)), veil = sm(hs_ - .34, hs_ + .55, dust) * sm(.0, .10, dust) * mix(.7, 1., fb2(vUv * 6.)) * .82, pit = fb2(vUv * 9.), bank = sm(4.74, 5.02, ax + (fb2(vUv * 1.6) - .5) * .34 + (pit - .5) * .10);
    // painted edge line: thin paint, worn off the highest stones
    float l2 = sm(.080 + px, .080, abs(ax - 4.58)) * mix(1., .55, sm(.80, .98, h_) * sm(.006, .001, px)) * mix(.80, 1., sm(.22, .5, fb2(vec2(x * 9., y * 1.1)))); s.col = mix(s.col, vec3(.62, .62, .61), l2); s.rough = mix(s.rough, .62, l2); float mk = 0.;
#ifdef RIDGE
    { float pw = sm(.065 + px, .065, ax) * sm(-px, px, 3. - abs(mod(y, 9.) - 4.5) * 2.), words_ = 0.; mk = pw;      // a broken line along the middle, as on a pass road
#else
    { const vec4 RW[${NW}] = vec4[${NW}](${WORDS.map(vec).join()}); const vec2 RK[${NW}] = vec2[${NW}](${WORDS.map(w => `vec2(${w[0]}., ${w[1]}.)`).join()}); float pw = 0.; for (int i = 0; i < ${NW}; i++) { vec4 q = RW[i]; if (x < q.x || x > q.y || y < q.z || y > q.w) continue; vec2 k = (vec2(x, y) - q.xz) / (q.yw - q.xz); if (RK[i].y < .5) k = vec2(1. - k.y, k.x); pw = textureGrad(uWords, vec2(k.x, 1. - (RK[i].x + 1. - k.y) / 6.), dFdx(vUv) / 12., dFdy(vUv) / 12.).r; } float words_ = pw;
      // the stretch the scan shows is freshly painted: dashes along the middle, arrows, a chequered line
      if (y > 380. && y < 700.) { mk = sm(.075 + px, .075, abs(x)) * step(mod(y, 6.), 3.); for (int i = 0; i < 2; i++) { float yy = mod(y - (i == 0 ? 450. : 452.), 44.), a = abs(x - (i == 0 ? -2.3 : 2.3)); mk = max(mk, max(step(yy, 3.2) * sm(.13 + px, .13, a), step(3.2, yy) * step(yy, 5.4) * sm(px, 0., a - .62 * (5.4 - yy) / 2.2))); } float cq = y - 492.; if (cq > 0. && cq < 1.6 && ax < 4.5) mk = max(mk, mod(floor(cq / .4) + floor(x / .4) + 40., 2.)); pw = max(pw, mk); }
#endif
      gTone = mix(1.02, .92, rub) * mix(.94, 1.05, h_) * (making() ? mix(.92, 1., uMake.w) : 1.); gInk = .66; gInkA = max(max(l2 * laid(uDraw.x, L), mk * laid(uDraw.y, L)), words_ * (making() && abs(vUv.y - ${(S0 + 3.5).toFixed(1)}) < 6. ? sm(0., .12, vUv.y - ${S0.toFixed(1)} - uRun.w) : laid(uDraw.w, L)));
      float worn = sm(.30, .62, fb2(vec2(x * 3.1, y * 1.3)) * .65 + h_ * .35 + .12) * mix(.75, 1., vn2(vec2(x * 60., y * 3.))); pw *= mix(.25, 1., worn) * mix(1., .55, rub); s.col = mix(s.col, vec3(.60, .60, .59), pw); s.rough = mix(s.rough, .6, pw); }
    s.col = mix(s.col, SNOW * .82, veil * (1. - .5 * l2)); s.rough = mix(s.rough, .9, veil); s.col = mix(s.col, SNOW * mix(.84, 1., pit), bank); s.rough = mix(s.rough, .85, bank);
    // the slope of the stones, turned from the road's own directions into the world's
    { vec3 dx = dFdx(vP), dy = dFdy(vP); vec2 ux = dFdx(vUv), uy = dFdy(vUv); float D = ux.x * uy.y - ux.y * uy.x; vec3 Tx = (dx * uy.y - dy * ux.y) / (abs(D) > 1e-14 ? D : 1e-14), Ty = (dy * ux.x - dx * uy.x) / (abs(D) > 1e-14 ? D : 1e-14); vec2 sl = Rn.xy * 1.25 * (1. - .45 * rub) * (1. - .8 * seal) * (1. - .7 * veil) * (1. - .5 * l2) * (1. - bank) * (1. - .8 * gk) * (1. - .86 * wetK); if (dot(Tx, Tx) < 4. && dot(Ty, Ty) < 4.) n = normalize(n - Tx * sl.x - Ty * sl.y); n = bump(n, vP, (.016 * fb2(vUv * 1.1) * (1. - .8 * wetK) + .004 * pit * bank - .003 * cr) * (1. - .8 * gk)); }
    wetK *= (1. - veil) * (1. - bank) * (1. - .6 * l2); snowK = max(veil * .5, bank);
    s.sky *= mix(1., mix(.72, 1.08, h_), sm(.006, .001, px) * (1. - bank)); s.bent = normalize(vN); k = .27; }
#endif
#ifdef GROUND
  { gTone = mix(.82, 1.12, fb2(vP.xy * .9)); vec3 g = lin(texture(uGround, vP.xy * .42).rgb), g2 = lin(texture(uGround, vP.yx * .071).rgb), m = macro(vP.xy); float near = sm(260., 30., L); vec3 d = mix(g2, g, sm(60., 12., L)) / vec3(.14, .16, .055); m = max(m, vec3(.012)); s.col = m * mix(vec3(1.), clamp(d, .25, 2.6), near * .85) * mix(.78, 1.25, fb2(vP.xy * .021)) * uGrassK; s.col.r = min(s.col.r, s.col.g * 1.14); s.col.b = min(s.col.b, s.col.g * .52); s.col *= mix(1., .62, sm(uGrassR * 1.15, uGrassR * .55, L));
#ifdef VERGE
    vec3 gr = lin(texture(uGravel, vP.xy * .8).rgb) * .42; float e = sm(1.1, .25, vA + (fb2(vP.xy * 1.7) - .5) * 1.0); s.col = mix(s.col, gr, e);
#endif
    { float fo = sm(.060, .030, lum(m)), dr = fb2(vP.xy * .16), f1 = fb2(vP.xy * 1.9), f2 = fb2(vP.xy * 9.); vec3 dirt = s.col; vec3 sn = SNOW * mix(.88, 1.05, dr) * mix(1., mix(.90, 1.06, f1), sm(140., 20., L)); s.col = mix(sn, mix(vec3(.070, .085, .090), SNOW * .55, .42 * fb2(vP.xy * .05)), fo * sm(90., 420., L) * .85);
      float bare = sm(.60, .72, f1 * .55 + f2 * .30 + dr * .15) * sm(70., 25., L) * .55; s.col = mix(s.col, dirt * .8 + vec3(.04, .03, .015), bare);
#ifdef VERGE
      s.col = mix(s.col, vec3(.40, .40, .41) * mix(.7, 1.25, f2), .55 * sm(.95, .15, vA + (f1 - .5) * .8));      // grey from the plough beside the tar
#endif
      snowK = (1. - bare) * (1. - fo * sm(90., 420., L));
      if (L < 70.) { float h = .06, q = fb2(vP.xy * 1.3) * .75 + f2 * .07; vec2 g_ = vec2(fb2((vP.xy + vec2(h, 0.)) * 1.3) * .75 + fb2((vP.xy + vec2(h, 0.)) * 9.) * .07 - q, fb2((vP.xy + vec2(0., h)) * 1.3) * .75 + fb2((vP.xy + vec2(0., h)) * 9.) * .07 - q) / h; n = normalize(n - vec3(g_, 0.) * .46 * sm(70., 15., L) * calmGrey(vP)); s.bent = n; } }
    s.rough = .80; s.spec = .16; s.thru = .22; k = .27; }
#endif
#ifdef KERB
  { float a = fract(vUv.y * .33333) < .5 ? 1. : 0.; gInk = mix(.17, .56, a); gInkA = making() ? 1. : upTo(uDraw.z * mix(.85, 1.15, h1(vec2(floor(vUv.y * .66667), 3.))), L); s.col = mix(vec3(.34, .016, .014), vec3(.40, .40, .39), a); float w = sm(.52, .75, fb2(vP.xy * 4.)); s.col = mix(s.col, vec3(.105, .102, .096), w * .7); s.col *= mix(1., .62, vn2(vP.xy * 1.1)); s.col = mix(s.col, vec3(.018), .45 * sm(.54, .74, fb2(vec2(vUv.x * 9., vUv.y * .12)))); float r = sin(vUv.y * 50.265) * sm(30., 8., L); vec3 t = normalize(dFdy(vP) * dFdx(vUv.y) - dFdx(vP) * dFdy(vUv.y) + 1e-6); s.col *= 1. + .25 * r; { float sn = sm(.66, .78, fb2(vP.xy * 1.15) * .7 + fb2(vP.xy * 7.) * .3); s.col = mix(s.col, SNOW * mix(.85, 1., vn2(vP.xy * 6.)), sn * .7); r *= 1. - sn; } s.rough = .7; s.spec = .2; k = .27; }
#endif
#ifdef PLAIN
  n = normalize(mix(n, uUp, uPool.w)); s.bent = n; gTone = mix(.58, .36, sm(.01, .26, uMake.y)); s.spec = .1;
#ifdef SIDE
  gTone = mix(.58, .66, sm(.01, .26, uMake.y));
#endif
#endif
#ifdef METAL
  { float q = fb2(vP.xy * 1.3 + vP.z * 3.); s.col = vec3(.30, .305, .31) * mix(.55, 1.15, q) * mix(.72, 1.08, fb2(vec2((vP.x + vP.y) * 7., vP.z * .9))); s.metal = .55; s.rough = .46; s.spec = .5; s.sky = .75; k = .27; float sn = max(sm(.52, .80, n.z + (q - .5) * .35), .55 * sm(.64, .80, fb2(vP.xy * 2.3 + vP.z * 5.))); s.col = mix(s.col, SNOW, sn); s.metal *= 1. - sn; s.rough = mix(s.rough, .85, sn); }
#endif
#ifdef BOARD
  s.col = vec3(.018, .020, .024); s.rough = .45;
#endif
#ifdef DIGITS
  s.col = vec3(.78); s.rough = .5;
#endif
#ifdef WIRE
  { vec2 q = vUv.xy; float f = sm(16., 5., L); vec2 a = abs(fract(vec2(q.x + q.y, q.x - q.y) * 14.14) - .5); float w = max(step(a.x, .035), step(a.y, .035)), al = mix(mix(.025, .10, uMake.w), w, f); if (al < .01) discard; s.col = vec3(.17, .175, .18); s.rough = .45; float ed, gg = greyAt(vP, ed); greySurf(s, gg, .27); vec3 c = lightIt(s, vP, n, 1., gg); vec4 e = done(c, vP, gg, ed, 0.); o = vec4(e.rgb * al, al); return; }
#endif
  float edge, g = greyAt(vP, edge); greySurf(s, g, .31); s.spec = mix(s.spec, .05, g); s.rough = mix(s.rough, .92, g);
#if defined(ROAD) || defined(GROUND) || defined(KERB)
  if (g > 0. && (uVoid.w < 9e4 || making())) { float fl = g * max(uVoid.w < 9e4 ? 1. - upTo(uVoid.w, L) : 0., uPool.w); 
#ifdef ROAD
    float fg = making() ? g * (1. - laidRoad(vUv.y)) : fl;
#else
    float fg = fl;
#endif
    gTone = mix(gTone, .58, fg); gInkA *= 1. - fg; gInk = mix(gInk, .31, fg); n = normalize(mix(n, uUp, fl)); s.bent = n; s.sky = mix(s.sky, 1., fl); s.bounce *= 1. - fl; s.thru *= 1. - fl; 
#ifdef ROAD
    gTone *= 1. - .5 * fg * grid(vUv);
#endif
  }      // the bare road
#endif
  s.col = mix(s.col, vec3(mix(.31 * gTone, gInk, gInkA)), g);
#ifdef GROUND
  if (g > 0.) { n = normalize(mix(n, vec3(0., 0., 1.), g * .82 * sm(50., 240., L))); s.bent = n; }      // the hills in clay: no rougher than the ground in front
#endif
  float sh = uShOn > 0. ? shad(uShWorld, uShWorldM, vP + n * .04 + uSunDir * .06, .00036) : 1.;
#if defined(ROAD) || defined(GROUND) || defined(KERB) || defined(PLAIN)
  { vec4 q = shadeAt(vP.xy); float in_ = shIn(vP); sh = min(sh, mix(mix(longSun(q, vP.z), 1., in_), 1., g)); s.sky *= mix(mix(dusk(q, vP.z), 1., .5), 1., g);
#ifdef GROUND
    s.col = mix(s.col, vec3(.052, .037, .020) * mix(.6, 1.3, fb2(vP.xy * 1.3)), .12 * sm(.25, .8, q.z) * (1. - g));      // old leaves lie on the floor of the wood
#endif
  }
#endif
 
  vec3 c1 = lightIt(s, vP, n, sh, g);
  if (snowK > .01 && g < 1.) { float nv = sat(dot(n, v)), on = snowK * (1. - g) * uDay; vec3 up_ = vec3(lum(uSunCol)) * .31831; c1 = mix(c1, c1 * vec3(.86, .95, 1.08), on * (1. - sh) * .5); c1 += vec3(.055, .095, .150) * up_ * on * (1. - .75 * sh) * (.18 + .62 * pow(1. - nv, 2.)) * .55;      // light that has been inside the snow comes out blue, most of all in the shade and at a low angle
    if (L < 45.) c1 += uSunCol * glint(vP.xy, v, L) * sh * on * sm(45., 12., L) * 1.5; }
#ifdef ROAD
  if (wetK > .01) { vec3 nr = normalize(vec3(n.xy * .35 + (vec2(vn2(vUv * vec2(9., 3.)), vn2(vUv * vec2(9., 3.) + 50.)) - .5) * .016, n.z)); float nv = sat(dot(nr, v)), F = min(.02 + .98 * pow(1. - nv, 5.), .80) * wetK; if (F > .012) { float rr = mix(.22, .05, wetK); c1 = mix(c1, wetMirror(vP, reflect(-v, nr), rr), F); } c1 += uSunCol * sh * uDay * wetK * ggx(sat(dot(nr, normalize(v + uSunDir))), .035) * .012; }
#endif
  float own_ = 0.; if (min(length((uInv[0] * vec4(vP, 1.)).xyz), length((uInv[1] * vec4(vP, 1.)).xyz)) < 16. && uShOn > 0.) own_ = .02 + .22 * sat(1. - lum(lightIt(s, vP, n, 0., g)) / max(lum(c1), 1e-5));      // how much of this light is the sun: what a car can take away here
  o = done(c1, vP, g, edge, own_);
#if defined(GROUND) || defined(KERB)
  if (uVoid.w < 9e4 || making()) o.rgb = mix(hazeAt(normalize(vP - uEye).z), o.rgb, making() ? sm(0., .45, vK) : sm(.35, .95, vK));      // what falls goes down into the haze, and comes up out of it
#endif
#endif
}`
const PV = /* glsl */`
in vec3 position; in vec4 iA, iB; uniform mat4 uVP; uniform vec4 uPics[64]; uniform float uSheet[64]; uniform vec3 uEye; uniform float uMySheet, uFace, uReach; uniform vec2 uLay; out vec3 vP, vN; out vec2 vUv; out float vS; flat out float vH;
void main() { int k = int(iB.z + .5); vec4 q = uPics[k]; float a = iB.y + position.z; vec2 d = vec2(cos(a), sin(a)); vec3 c = iA.xyz; vec2 e = uEye.xy - c.xy; float L = length(e);
  if (uFace > .5) d = normalize(vec2(-e.y, e.x) + 1e-5);
  float up_ = 1.; if (uLay.y < 9e4) { up_ = clamp(log(max(uLay.y, .01) * mix(.45, 1., fract(iB.y * 13.7)) / max(L, 1.)) / 1.2, 0., 1.); up_ = up_ * up_ * (3. - 2. * up_); } vec3 p = c + vec3(d * position.x * iB.x * min(1., up_ * 1.4), position.y * iA.w * up_); vUv = vec2(mix(q.x, q.z, position.x + .5), mix(q.w, q.y, position.y)); vP = p; vec2 out_ = d * position.x * 1.3 + e / max(L, .1) * .6; vN = normalize(vec3(out_, .25 + position.y * .8)); vS = iB.w * mix(.45, 1.05, position.y); vH = iA.w;
  gl_Position = uVP * vec4(p, 1.); if (abs(uSheet[k] - uMySheet) > .5 || L > uReach || up_ <= 0.) gl_Position = vec4(2., 2., 2., 1.); }`
const PF = /* glsl */`
in vec3 vP, vN; in vec2 vUv; in float vS; flat in float vH; layout(location = 0) out vec4 o; uniform sampler2D uTex; uniform float uGrassK; uniform vec3 uLeaf;
void main() { vec4 t = texture(uTex, vUv); vec2 z = vUv * vec2(textureSize(uTex, 0)); float lod = max(0., .5 * log2(max(dot(dFdx(z), dFdx(z)), dot(dFdy(z), dFdy(z))))); if (t.a * (1. + lod * .28) < .45) discard;
#ifdef DEPTH
  o = vec4(1.); return;
#else
  Surf s; s.col = pow(t.rgb, vec3(2.2)); s.col = mix(s.col * .7, SNOW * mix(.7, 1., vS), .30 + .55 * sm(.02, .16, lum(s.col))) * min(vS + .25, 1.); s.rough = .9; s.metal = 0.; s.coat = 0.; s.spec = .08; s.emit = vec3(0.); s.sky = mix(.55, 1., vS); vec3 n = normalize(vN); s.bent = n; s.bounce = 0.; s.thru = .55; float edge, g = greyAt(vP, edge); greySurf(s, g, .27); float sh = uShOn > 0. ? shad(uShWorld, uShWorldM, vP + uSunDir * .5, .0012) : 1.; o = done(lightIt(s, vP, n, sh, g), vP, g, edge, 0.);
#endif
}`
const SF = /* glsl */`in vec2 q; uniform mat4 uIVP; layout(location = 0) out vec4 o; void main() { vec4 a = uIVP * vec4(q, 1., 1.); vec3 d = normalize(a.xyz / a.w - uEye); vec3 c = skyAt(d, 0.); float edge, g = greyAt(uEye + d * 20000., edge); c = mix(c, mix(.25, .14, sat(d.z / .7)) * (uNight.x > 0. ? vec3(.60) : vec3(1.09, 1., .87)), g) * uDay; o = vec4(mix(hazeAt(d.z), c * mix(uExp, uExpGrey, g) + edge * vec3(.10, .095, .085), (making() ? sm(0., .02, uDome - d.z - .05 * vn2(vec2(atan(d.y, d.x) * 7., 3.))) : pool(9000.) * risen(uEye + d * 20000.))), 0.); }`
const FV = /* glsl */`in vec3 position; in vec3 iP; uniform mat4 uCar, uVP; out vec3 vP, vR; void main() { vR = position; vP = (uCar * vec4(position, 1.)).xyz; gl_Position = uVP * vec4(vP, 1.); }`
const FF = /* glsl */`in vec3 vP, vR; uniform float uFloor; uniform vec3 uKey; layout(location = 0) out vec4 o; void main() { float r = length(vR.xy), k = sm(7.5, 2., r) * uFloor; if (k < .002) discard; vec3 l = uKey - vP; float d = length(l); float sh = shadS(uShCar, uShCarZ, uShCarM, vP, .014); vec3 c = vec3(.030, .032, .036) * .31831 * (l.z / d) * vec3(1., .93, .84) * 303. * uAmb * 40. / (d * d) * mix(.12, 1., sh); c += .0016 * vec3(.8, .9, 1.) * uAmb * 160.; o = vec4(c * uExp * k, 1.); }`
export class World {
  constructor(S, L) {
    this.S = S; this.items = []; const green = []; const W = L.world; { const w = this.way = new Way(W), m = w.map(); S.u.uWay.value = m.tex; S.u.uWayBox.value.copy(m.box); this.mid = m.mid } this.ridge = RIDGE ? new Ridge(S, L, this.way) : null; const wood = RIDGE ? pines(this.way, this.ridge, Plants.count) : forest(W, Plants.count); this.canes = wood.canes; this.plants = new Plants(S, green, wood); this.ridge?.shadeAgain?.(); const tex = L.tex, u = { ...S.u, uRoadC: { value: tex.road_c }, uRoadN: { value: tex.road_n }, uAsphalt: { value: tex.asphalt }, uGround: { value: tex.ground }, uGravel: { value: tex.gravel }, uLand: { value: tex.land }, uWide: { value: tex.wide }, uGrassK: S.grassK, uRoadK: S.roadK, uWords: { value: tex.words } }
    const DEF = { road: ['ROAD'], verge: ['GROUND', 'VERGE'], kerb: ['KERB', 'PART'], rail: ['METAL', 'INST'], fence: ['METAL', 'PART'], wire: ['WIRE'], board: ['BOARD', 'PART'], digits: ['DIGITS', 'PART'], near: ['GROUND'], far: ['GROUND', 'FARLAND'], wide: ['GROUND', 'FARLAND'] }, CAST = { rail: 1, fence: 1, board: 1 }
    const of = d => d.includes('FARLAND') ? 4 : d.includes('GROUND') ? 3 : d.some(k => ['ROAD', 'KERB', 'SIDE', 'FLOOR'].includes(k)) ? 1 : 2, mk = (def, dep) => new T.RawShaderMaterial({ glslVersion: T.GLSL3, defines: { TINT: of(def), ...(RIDGE ? { RIDGE: 1 } : {}), ...Object.fromEntries([...def, ...(dep ? ['DEPTH'] : [])].map(k => [k, 1])) }, uniforms: dep ? { ...u, uVP: S.shVP } : u, vertexShader: V, fragmentShader: COMMON + SHADE + F, side: T.DoubleSide }), mats = {}; let board
    const add = (g, def, cast, order = 3, wire) => { const key = def.join(); const m = mats[key] ??= [mk(def), cast ? mk(def, 1) : null]; const q = new T.Mesh(g, m[0]); q.frustumCulled = !!g.boundingSphere; q.matrixAutoUpdate = false; q.renderOrder = order; if (wire) { m[0].transparent = true; m[0].depthWrite = false; m[0].blending = T.CustomBlending; m[0].blendSrc = T.OneFactor; m[0].blendDst = T.OneMinusSrcAlphaFactor; m[0].blendSrcAlpha = T.ZeroFactor; m[0].blendDstAlpha = T.OneFactor } this.items.push({ mesh: q, mat: m[0], dep: m[1] }); S.scene.add(q); return q }
    for (const m of W.meshes) { if (RIDGE && m.kind !== 'road') continue
      const def = [...DEF[m.kind]]; if (m.uv) def.push('UV'); if (m.a) def.push('AA')
      if (!m.inst) { let g = geometry(W, m); if (m.kind === 'kerb') g = blocks(g); else if (m.kind === 'fence') pieces(g); else if (m.kind === 'board') board = sign(g); else if (m.kind === 'digits') sign(g, board); g.computeBoundingSphere(); g.boundingSphere.radius += 6; add(g, def, CAST[m.kind], m.kind === 'wire' ? 9 : 4, m.kind === 'wire'); continue }
      const a = W.get(m.inst), n = a.length / 12, C = new Map(); for (let i = 0; i < n; i++) { const k = Math.floor(a[i * 12 + 3] / 90) + ',' + Math.floor(a[i * 12 + 7] / 90); if (!C.has(k)) C.set(k, []); C.get(k).push(i) }      // in squares of 90 m, so that what lies behind the camera is left out
      const base = geometry(W, m); base.computeBoundingBox(); def.push(base.boundingBox.max.z > .8 ? 'POST' : 'RAIL')
      for (const L_ of C.values()) { const g = new T.InstancedBufferGeometry(); g.index = base.index; g.attributes = { ...base.attributes }; const b = [0, 1, 2].map(() => new Float32Array(L_.length * 4)), box = new T.Box3(), p = new T.Vector3(); L_.forEach((i, k) => { for (let r = 0; r < 3; r++) b[r].set(a.subarray(i * 12 + r * 4, i * 12 + r * 4 + 4), k * 4); box.expandByPoint(p.set(a[i * 12 + 3], a[i * 12 + 7], a[i * 12 + 11])) }); b.forEach((x, r) => g.setAttribute('i' + r, new T.InstancedBufferAttribute(x, 4))); g.instanceCount = L_.length; g.boundingSphere = box.getBoundingSphere(new T.Sphere()); g.boundingSphere.radius += 5; add(g, def, true) }
    }
    { const own = [add(sides(this.way), ['SIDE', 'PLAIN', 'UV'])]; for (const q of own) { q.frustumCulled = false; q.visible = false } this.made = own }
    // plants: two crossed pictures each, far ones a single one that faces the lens
    const pics = W.pics, uv = Array.from({ length: 64 }, (_, i) => new T.Vector4(...(pics[i]?.uv ?? [0, 0, 0, 0]))), sh = Array.from({ length: 64 }, (_, i) => pics[i]?.sheet === 'near' ? 1 : 0)
    const quad = two => { const g = new T.InstancedBufferGeometry(), p = [], ix = []; for (let k = 0; k < (two ? 2 : 1); k++) { const b = k * 4; p.push(-.5, 0, k * 1.5708, .5, 0, k * 1.5708, .5, 1, k * 1.5708, -.5, 1, k * 1.5708); ix.push(b, b + 1, b + 2, b, b + 2, b + 3) } g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); return g }
    const plant = (rows, two, face, reach, cell, cast, leaf) => { const a = W.get(rows), n = a.length / 8, C = new Map(), sheets = new Set(); for (let i = 0; i < n; i++) { const s = sh[a[i * 8 + 6]]; const k = Math.floor(a[i * 8] / cell) + ',' + Math.floor(a[i * 8 + 1] / cell) + ',' + s; if (!C.has(k)) C.set(k, []); C.get(k).push(i) }
      const M = [0, 1].map(s => { const uu = { ...S.u, uPics: { value: uv }, uSheet: { value: sh }, uMySheet: { value: s }, uFace: { value: face }, uReach: { value: reach }, uTex: { value: s ? tex.near : tex.trees }, uGrassK: S.leafK, uLeaf: { value: new T.Vector3(...leaf) } }, f = d => new T.RawShaderMaterial({ glslVersion: T.GLSL3, defines: d ? { DEPTH: 1 } : {}, uniforms: d ? { ...uu, uVP: S.shVP } : uu, vertexShader: 'precision highp float; precision highp int;\n' + PV, fragmentShader: COMMON + PF, side: T.DoubleSide }); return [f(0), cast ? f(1) : null] })
      for (const [key, L_] of C) { const g = quad(two), A = new Float32Array(L_.length * 4), B = new Float32Array(L_.length * 4), box = new T.Box3(), p = new T.Vector3(); L_.forEach((i, k) => { A.set(a.subarray(i * 8, i * 8 + 4), k * 4); B.set(a.subarray(i * 8 + 4, i * 8 + 8), k * 4); box.expandByPoint(p.set(a[i * 8], a[i * 8 + 1], a[i * 8 + 2])) }); g.setAttribute('iA', new T.InstancedBufferAttribute(A, 4)); g.setAttribute('iB', new T.InstancedBufferAttribute(B, 4)); g.instanceCount = L_.length; g.boundingSphere = box.getBoundingSphere(new T.Sphere()); g.boundingSphere.radius += 25; const m = M[+key.split(',')[2]], q = new T.Mesh(g, m[0]); q.matrixAutoUpdate = false; q.renderOrder = 5; this.items.push({ mesh: q, mat: m[0], dep: m[1], reach }); S.scene.add(q) } }
    this.items.push(...green); if (RIDGE) { this.sea = new Sea(S, L, this.way, this.ridge); this.roadside = new Roadside(S, L, this.way, this.ridge); this.items.push(...this.ridge.items, ...this.sea.items, ...this.roadside.items) }
    const tri = new T.BufferGeometry(); tri.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const sky = new T.Mesh(tri, new T.RawShaderMaterial({ glslVersion: T.GLSL3, defines: { TINT: 4 }, uniforms: S.u, vertexShader: 'in vec3 position; out vec2 q; void main() { q = position.xy; gl_Position = vec4(position.xy, 1., 1.); }', fragmentShader: COMMON + SF, depthFunc: T.LessEqualDepth, depthWrite: false })); sky.frustumCulled = false; sky.renderOrder = 6; S.scene.add(sky); this.items.push({ mesh: sky, mat: sky.material })
    const fl = new T.CircleGeometry(16, 96); fl.translate(0, 0, -.055); fl.deleteAttribute('uv'); this.floor = new T.Mesh(fl, new T.RawShaderMaterial({ glslVersion: T.GLSL3, uniforms: { ...S.u, uCar: S.carM, uFloor: S.floor, uKey: S.key }, vertexShader: 'precision highp float; precision highp int;\n' + FV.replace('in vec3 iP;', ''), fragmentShader: COMMON + FF, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor })); this.floor.frustumCulled = false; this.floor.matrixAutoUpdate = false; this.floor.renderOrder = 8; S.scene.add(this.floor)
  }
}
