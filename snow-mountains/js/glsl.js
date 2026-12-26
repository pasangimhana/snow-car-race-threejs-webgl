// light, air, shadows and the grey of the ending: shared by every surface of the film. World space, z up, light in the scene's own units.
import { RIDGE } from './ridge_base.js'
// the clear air behind the winter clouds of the ridge road, for the shaders and (dawn) for the light numbers in js/data.js and art/sky/winter.py: keep them the same. Dull blue overhead, pale grey low down, warm white where the sun stands
export const dawn = (d, sun, out = [0, 0, 0]) => { const s = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x) }, m = (a, b, t) => a + (b - a) * t, e = Math.sqrt(Math.max(d[2], 0)), h = Math.hypot(d[0], d[1]) + 1e-5, H = Math.hypot(sun[0], sun[1]), a = .5 + .5 * (d[0] * sun[0] + d[1] * sun[1]) / h / H, mu = Math.max(d[0] * sun[0] + d[1] * sun[1] + d[2] * sun[2], 0), A = a ** 4, u = s(.10, .75, e), l = 1 - s(.05, .42, e)
  return out.map((_, i) => m(m([.50, .60, .72][i], [.17, .28, .46][i], u), m([.56, .60, .65][i], [.98, .90, .78][i], A), l) + [1.5, 1.3, 1.02][i] * (.22 * mu ** 14 + .9 * mu ** 110)) }
const OLD_SKY = /* glsl */`vec3 skyAt(vec3 d, float lod) {
  float az = fract(atan(d.y, d.x) / 6.2831853 + 1.), v = max(sqrt(asin(clamp(d.z, 0., 1.)) / 1.5707963), .04); vec2 uv = vec2(az, 1. - v); vec3 c;
  if (uSkyMix >= 1.) c = textureLod(uSkyB, uv, lod).rgb; else { vec4 q = textureLod(uSkyA, uv, lod); float el = max(d.z, 0.), mu = max(dot(d, uSunDir), 0.); vec3 bl = mix(vec3(.54, .67, .88), vec3(.105, .200, .41), sm(.0, .62, sqrt(el))) * uSky0 * 1.05; bl += uSky0 * vec3(1.6, 1.5, 1.35) * pow(mu, 40.) * .5; c = bl * q.a + q.rgb * q.rgb * 2.5 * uSky0; if (uSkyMix > 0.) c = mix(c, textureLod(uSkyB, uv, lod).rgb, uSkyMix); }      // by day: blue air with sunlit clouds in it (art/sky/clouds.py)
  return mix(uLow, c, sm(-.05 - lod * .03, .0 + lod * .02, d.z)); }`
const NEW_SKY = /* glsl */`vec3 dawn(vec3 d) { float e = sqrt(max(d.z, 0.)), a = .5 + .5 * dot(d.xy, uSunDir.xy) / (length(d.xy) + 1e-5) / length(uSunDir.xy), mu = max(dot(d, uSunDir), 0.); a *= a; vec3 up = mix(vec3(.50, .60, .72), vec3(.17, .28, .46), sm(.10, .75, e)), low = mix(vec3(.56, .60, .65), vec3(.98, .90, .78), a * a); return mix(up, low, 1. - sm(.05, .42, e)) + vec3(1.5, 1.3, 1.02) * (.22 * pow(mu, 14.) + .9 * pow(mu, 110.)); }
vec3 skyAt(vec3 d, float lod) {
  float az = fract(atan(d.y, d.x) / 6.2831853 + 1.), v = max(sqrt(asin(clamp(d.z, 0., 1.)) / 1.5707963), .04); vec2 uv = vec2(az, 1. - v); vec3 c;
  if (uSkyMix >= 1.) c = textureLod(uSkyB, uv, lod).rgb; else { vec4 q = textureLod(uSkyA, uv, lod); c = (dawn(d) * q.a + q.rgb * q.rgb * 2.5) * uSky0; if (uSkyMix > 0.) c = mix(c, textureLod(uSkyB, uv, lod).rgb, uSkyMix); }      // the air, with broken grey clouds before it (art/sky/winter.py)
  return mix(uLow, c, sm(-.05 - lod * .03, .0 + lod * .02, d.z)); }`
const OLD_LOW = 'vec3(.46, .50, .55)', NEW_LOW = 'vec3(.52, .55, .59)'      // what stands in front of the lowest sky in a mirror: trees; or mountains
const OLD_FOG = /* glsl */`vec3 fogIt(vec3 c, vec3 p, float g) { vec3 v = p - uEye; float L = length(v); vec3 d = v / max(L, 1e-4); float dz = p.z - uEye.z, e0 = exp((3. - max(uEye.z, -110.)) / 70.), e1 = exp((3. - max(p.z, -110.)) / 70.), m = abs(dz) < .5 ? e1 : (e0 - e1) * 70. / dz, t = L * uFog * (.35 + .65 * m); float mu = max(dot(d, uSunDir), 0.);
  vec3 a = .3 * (uAir[0] * .92 + uAir[1] * .8 * pow(mu, 3.) + uAir[2] * .55 * pow(mu, 14.)) + skyAt(normalize(vec3(d.xy, .02)), 5.) * vec3(.62, .76, .74); a = mix(a, vec3(.27), g) * uDay; return mix(a, c, exp(-t * vec3(.97, .92, 1.12))); }`
const NEW_FOG = /* glsl */`
// mountain air: blue-grey, more of it with every kilometre, and thicker towards the floor of the valley (S: metres in which it thins to a third). The road and what is near stay clear
vec3 fogIt(vec3 c, vec3 p, float g) { vec3 v = p - uEye; float L = length(v); vec3 d = v / max(L, 1e-4); const float S = 330., Z = -520.; float dz = v.z, e0 = exp(-max(uEye.z - Z, 0.) / S), e1 = exp(-max(p.z - Z, 0.) / S), m = abs(dz) < 2. ? e1 : (e0 - e1) * S / dz, t = max(L - 25., 0.) * uFog * (.26 + .95 * clamp(m, 0., 1.));
  float mu = max(dot(d, uSunDir), 0.); vec3 a = skyAt(normalize(vec3(d.xy, .07)), 6.) * vec3(.70, .77, .86) + uSunCol * .030 * pow(mu, 5.); a = mix(a, vec3(.27), g) * uDay; return mix(a, c, exp(-t * vec3(.92, .99, 1.09))); }`
export const COMMON = /* glsl */`
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DShadow;
uniform vec3 uGSun; uniform float uSky0; uniform vec3 uEye, uSunDir, uSunCol, uLow; uniform vec3 uSH[9]; uniform sampler2D uSkyA, uSkyB; uniform float uSkyMix, uDay, uFog, uExp, uExpGrey; uniform vec3 uAir[3];
uniform sampler2DShadow uShCar, uShWorld; uniform mat4 uShCarM, uShWorldM; uniform float uShOn; uniform highp sampler2DShadow uShRed; uniform highp sampler2D uShCarZ, uShRedZ; uniform mat4 uShRedM;
uniform vec4 uLamp[4]; uniform vec3 uLampCol[4]; uniform float uStudio, uAmb;
uniform vec4 uNight;      // the clay part (js/clay.js). x 1 while it is dark: the lamps are the only light; y how bright what shines by itself is; z the shade of the clay, w how smooth it is
uniform vec2 uBulb;      // the lights on the trees burn from x to y metres from the lens
uniform vec4 uWave; uniform vec2 uBand; uniform vec2 uGreyK; uniform float uTime;      // wave: centre, front; greyK: share before the front, share behind it
const vec3 SNOW = vec3(.765, .82, .89);
float sat(float x) { return clamp(x, 0., 1.); } vec3 sat3(vec3 x) { return clamp(x, 0., 1.); } float lum(vec3 c) { return dot(c, vec3(.2126, .7152, .0722)); } float sm(float a, float b, float x) { x = sat((x - a) / (b - a)); return x * x * (3. - 2. * x); }
float h1(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vn2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
float fb2(vec2 p) { return vn2(p) * .5 + vn2(p * 2.03 + 7.1) * .27 + vn2(p * 4.1 + 3.7) * .15 + vn2(p * 8.3 + 1.3) * .08; }
float vn3(vec3 p) { float z = floor(p.z), f = fract(p.z); f = f * f * (3. - 2. * f); return mix(vn2(p.xy + z * 37.13), vn2(p.xy + (z + 1.) * 37.13), f); }
${RIDGE ? NEW_SKY : OLD_SKY}
vec3 irr(vec3 n) { return max(uSH[0] * .282095 + .488603 * (uSH[1] * n.y + uSH[2] * n.z + uSH[3] * n.x) + 1.092548 * (uSH[4] * n.x * n.y + uSH[5] * n.y * n.z + uSH[7] * n.x * n.z) + uSH[6] * .315392 * (3. * n.z * n.z - 1.) + uSH[8] * .546274 * (n.x * n.x - n.y * n.y), 0.); }
vec3 calm(vec3 c) { return mix(vec3(lum(c)), c, mix(.64, .62, uSkyMix)); }      // what mirrors the blue sky by day keeps its own colour
vec3 around(vec3 d, float lod) { return calm(skyAt(d, lod)) * mix(${RIDGE ? NEW_LOW : OLD_LOW}, vec3(1.), sm(.02 - lod * .02, .20 + lod * .04, d.z)); }      // what a surface mirrors: trees stand in front of the lowest sky
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
float turn(vec3 p) { return ign(gl_FragCoord.xy); }
float shadS(highp sampler2DShadow s, highp sampler2D zs, mat4 m, vec3 p, float k) {      // k: how wide the light is (the sun: .0055)
  vec4 q = m * vec4(p, 1.); q.xyz = q.xyz * .5 + .5; if (any(lessThan(q.xyz, vec3(.002))) || any(greaterThan(q.xyz, vec3(.998)))) return 1.; const float W = 5.5, D = 38.; float a = turn(p) * 6.2832, zb = 0., c = 0., o = 0.; mat2 R = mat2(cos(a), sin(a), -sin(a), cos(a)); float R0 = max(.0025, min(k * 4., .09)) / W;
  for (int i = 0; i < 14; i++) { float f = float(i); vec2 d = R * (vec2(cos(f * 2.39996), sin(f * 2.39996)) * sqrt((f + .5) / 14.)); float z = textureLod(zs, q.xy + d * R0, 0.).r; if (z > 0. && z < q.z) { zb += z; c++; } } if (c < .5) return 1.;
  float r = clamp((q.z - zb / c) * D * k, .0022, .09) / W; for (int i = 0; i < 20; i++) { float f = float(i); vec2 d = R * (vec2(cos(f * 2.39996), sin(f * 2.39996)) * sqrt((f + .5) / 20.)); o += texture(s, vec3(q.xy + d * r, q.z)); } return o / 20.; }
float cars(vec3 p, float k) { float a = shadS(uShCar, uShCarZ, uShCarM, p, k); return a > 0. ? min(a, shadS(uShRed, uShRedZ, uShRedM, p, k)) : a; }
float shad(sampler2DShadow s, mat4 m, vec3 p, float r) { vec4 q = m * vec4(p, 1.); q.xyz = q.xyz * .5 + .5; if (any(lessThan(q.xyz, vec3(.002))) || any(greaterThan(q.xyz, vec3(.998)))) return 1.; float a = turn(p) * 6.283, o = 0.; mat2 R = mat2(cos(a), sin(a), -sin(a), cos(a));
  for (int i = 0; i < 16; i++) { float k = float(i); vec2 d = vec2(cos(k * 2.4), sin(k * 2.4)) * sqrt((k + .5) / 16.) * 1.7; o += texture(s, vec3(q.xy + R * d * r, q.z)); } return o / 16.; }
${RIDGE ? NEW_FOG : OLD_FOG}
uniform mat4 uInv[2]; float under(vec3 p) { float o = 1.; for (int i = 0; i < 2; i++) { vec3 q = (uInv[i] * vec4(p, 1.)).xyz; vec2 d = abs(q.xy - vec2(0., -.2)) - vec2(.86, 2.15); float e = length(max(d, 0.)) + min(max(d.x, d.y), 0.); float on = sm(-.50, -.14, q.z) * step(q.z, 1.5); o *= mix(1., mix(.05, 1., sm(-.45, .40, e)), on); vec4 w = i == 0 ? vec4(.86, 1., .85, -1.7) : vec4(.78, 1.25, .75, -1.255); float f = min(length(max(abs(vec2(abs(q.x) - w.x, q.y - w.y)) - vec2(.12, .06), 0.)), length(max(abs(vec2(abs(q.x) - w.z, q.y - w.w)) - vec2(.15, .06), 0.))); o *= mix(1., mix(.08, 1., 1. - exp(-f * 7.)), on); } return o; }
// the colour comes back to one kind of part after another (js/pause.js): TINT says which kind a surface is. 0 the cars, 1 the road, 2 fences and signs, 3 ground and plants, 4 hills and sky
// uHue: how far the colour has come (x: metres ahead of our car's middle; y: metres along the road to both sides of z, where our car is; what it has reached has its colour, the rest is clay). uHueFar: x the same for hills and sky, y 0 off, 1 to 2: how light the clay of the land is
#ifndef TINT
#define TINT 3
#endif
uniform sampler2D uWay; uniform vec4 uWayBox, uHue; uniform vec2 uHueFar; vec3 way(vec2 p) { return textureLod(uWay, (p - uWayBox.xy) * uWayBox.zw, 0.).xyz; }
float greyAt(vec3 p, out float edge) { if (uHueFar.y > .5) { edge = 0.;
#if TINT == 0
  return 1. - sm(-.5, .5, uHue.x - (uInv[0] * vec4(p, 1.)).y);
#elif TINT == 1
  return 1. - sm(-1.6, 1.6, uHue.y - abs(way(p.xy).x - uHue.z));
#elif TINT == 2
  return 1. - sm(-1.6, 1.6, uHue.y - abs(way(p.xy).x - uHue.z) - 2.);
#elif TINT == 3
  return 1. - sm(-3., 3., uHue.y - abs(way(p.xy).x - uHue.z) - 3. * vn2(p.xy * .3) - 3.);
#else
  return 1. - sm(0., .3, uHueFar.x * 1.4 - 2.4 * clamp(normalize(p - uEye).z, 0., .42));
#endif
  } float d = min(log2(1. + distance(p, uWave.xyz)) / 13., .80), x = sat((uWave.w - d) / uBand.x + .5), k = x * x * (3. - 2. * x); edge = 4. * k * (1. - k) * abs(uGreyK.y - uGreyK.x); edge *= edge * uBand.y; return mix(uGreyK.x, uGreyK.y, k); }
float ggx(float nh, float a) { float a2 = a * a, q = nh * nh * (a2 - 1.) + 1.; return a2 / (3.14159 * q * q); }
float vis_(float nl, float nv, float a) { return .5 / (mix(2. * nl * nv, nl + nv, a) + 1e-4); }
vec3 envF(vec3 f0, float r, float nv) { vec4 c0 = vec4(-1., -.0275, -.572, .022), c1 = vec4(1., .0425, 1.04, -.04), q = r * c0 + c1; float a = min(q.x * q.x, exp2(-9.28 * nv)) * q.x + q.y; vec2 ab = vec2(-1.04, 1.04) * a + q.zw; return f0 * ab.x + ab.y; }
struct Surf { vec3 col; float rough, metal, coat, spec; vec3 emit; float sky; vec3 bent; float bounce; float thru; };
vec3 one(Surf s, vec3 n, vec3 v, vec3 l, vec3 c, float wide) { float nl = dot(n, l), w = s.thru; vec3 o = s.col * (1. - s.metal) * .31831 * (sat(nl) * (1. - w * .4) + w * sat(-nl) * .8); nl = sat(nl); vec3 h = normalize(l + v); float nh = sat(dot(n, h)), nv = sat(dot(n, v)) + 1e-3, vh = sat(dot(v, h)), a = max(s.rough * s.rough, .02), a2 = min(1., a + wide); vec3 f0 = mix(vec3(.08 * s.spec), s.col, s.metal), F = f0 + (1. - f0) * pow(1. - vh, 5.) * (1. - s.rough) ; o += F * ggx(nh, a2) * vis_(nl, nv, a) * nl * (a * a) / (a2 * a2) * mix(1., a2 / a, .6);
  if (s.coat > 0.) { float b = .03 + wide; o = o * (1. - .04 * s.coat) + s.coat * (.04 + .96 * pow(1. - vh, 5.)) * ggx(nh, b) * vis_(nl, nv, .03) * nl * .0009 / (b * b) * mix(1., b / .03, .6); } return o * c; }
uniform float uSoft; float gLow = 1.;
vec3 lightIt(Surf s, vec3 p, vec3 n, float sun, float g) { { float k = lum(s.col), a = s.sky / (1. - .85 * k * (1. - s.sky)); s.bounce = mix(s.bounce, .20 * k * (1. - s.sky), g); s.sky = mix(s.sky, a, g); } vec3 sd = g > .5 ? uGSun : uSunDir;
  vec3 v = normalize(uEye - p), sc = mix(uSunCol, vec3(4.1, 3.55, 2.90), g) * uDay, o = one(s, n, v, sd, sc * sun, .02 + .05 * g); float nv = sat(dot(n, v));
  vec3 bn = normalize(s.bent + n * .35), E = irr(bn); if (gLow < 1.) E = max(E - uLow * 3.14159 * .5 * (1. - bn.z) * (1. - gLow), E * .03); E = mix(E, vec3(gLow < 1. ? mix(.42, .80, .5 + .5 * bn.z) : .66) * vec3(.94, .98, 1.07), g) * uDay; o += s.col * (1. - s.metal) * .31831 * (E * s.sky + s.bounce * vec3(1., .97, .92) * uDay);
  vec3 r = reflect(-v, n), f0 = mix(vec3(.08 * s.spec), s.col, s.metal); float ca = sqrt(sat(1. - s.sky)), oc = sm(-.42, .12 + s.rough * .3, dot(r, normalize(s.bent + n * .01)) - ca) * mix(1., s.sky, .35); vec3 q = around(normalize(mix(r, n, s.rough * s.rough * .5)), 1.5 + s.rough * 7.); if (s.metal > .97 && s.rough < .05) { float hz = r.z * 9. + fb2(vec2(atan(r.y, r.x) * 40., 3.)) * 1.4; q = mix(vec3(.060, .060, .062), mix(vec3(.05, .062, .03), q * .55, sm(.7, 1.1, hz)), sm(-.25, .0, hz)) * mix(.12, 1., sm(.05, .35, s.sky)); oc = 1.; } if (gLow < 1.) q *= mix(1., gLow, sm(.05 + .30 * s.rough, -.05 - .30 * s.rough, r.z)); q = mix(q, vec3(.25), g) * uDay * oc + s.bounce * .30 * uDay; o += envF(f0, s.rough, nv) * q * (1. - .5 * s.rough * (1. - s.metal));
  if (s.coat > 0.) { vec3 qc = around(r, 1.); qc = mix(qc, vec3(.25), g) * uDay * oc; float F = .04 + .96 * pow(1. - nv, 5.); o = o * (1. - F * s.coat) + qc * F * s.coat; }
  if (uStudio > 0.) { for (int i = 0; i < 4; i++) { vec3 l = uLamp[i].xyz - p; float d2 = dot(l, l), d = sqrt(d2); float sh = i == 0 ? sun : mix(.35, 1., sat(s.sky * 1.6)); o += one(s, n, v, l / d, uLampCol[i] / d2 * sh, uLamp[i].w / d * .5) * uStudio; } o += s.col * uAmb * mix(.35, 1., s.sky); }
  return o + s.emit * (uNight.x > 0. ? uNight.y : 1.); }
void greySurf(inout Surf s, float g, float k) { if (uNight.x > 0.) { s.col = mix(s.col, vec3(uNight.z), g); s.metal *= 1. - g; s.rough = mix(s.rough, uNight.w, g); s.coat *= 1. - g; s.spec = mix(s.spec, TINT == 0 ? .4 : .2, g); s.emit *= 1. - g; return; } s.col = mix(s.col, vec3(k), g); s.metal *= 1. - g; s.rough = mix(s.rough, .55, g); s.coat *= 1. - g; s.spec = mix(s.spec, .35, g); s.emit *= 1. - g; }
// the land built up in clay. uDraw: how far ahead (metres) the edge lines, the arrows and dashes, the kerbs and the words are there; uLay: the same for the barriers and for the trees
uniform vec4 uVoid; uniform float uAirK;      // the pause's empty studio: xy the middle, z how far the light reaches (black beyond), w how far ahead the land has its own shape and marks (a flat floor beyond); uAirK: snow in the air
float pool(float d) { return uVoid.z > 9e4 ? 1. : sm(uVoid.z, uVoid.z * .28, d); }
// the scene put together along the road (js/pause.js, js/making.js). uWay: a place on the land -> metres along the road from the cars, metres to the right of its middle, the road's height there.
// uMake: x how far along the road the work has come (1e5: all of it stands), y how thick the road slab stands on the floor, z how far the sections of the road have come, w how far the hills have risen. uDome: how high the sky is drawn up. uPool: a second lamp over the work (w: share of the flat floor through both cars, from before the race moved)
// uRun: x the stretch being worked on at once (it grows as the work speeds up, so nothing is ever put up in less than about a second), y where the last section that lies in its place begins, z where the road begins, w how far the words beside the cars are painted
uniform vec4 uMake, uPool, uRun; uniform float uDome;
bool making() { return uMake.x < 9e4; }
uniform vec3 uUp;      // the way the flat floor faces: it keeps its slope to the light while the race moves to another stretch
uniform vec4 uDo[9];      // how far each kind of part has come: x forwards, y backwards along the road, z and w how much of that is being worked on at once. 0 ground, 1 kerbs, 2 paint, 3 posts, 4 rails, 5 fence posts, 6 wire, 7 boards, 8 plants
float made(int k, float q, float len) { vec4 d = uDo[k]; return sat(min((d.x - q) / max(len, d.z), (q - d.y) / max(len, d.w))); }      // 0 to 1: a piece q metres along the road, finished within len metres
float pop(float u) { u = sat(u) - 1.; return 1. + 2.5 * u * u * u + 1.5 * u * u; }      // up, a little too far, and back
float swell(vec3 w, vec2 p) { return made(0, w.x + .45 * max(abs(w.y) - 5., 0.) + 4. * vn2(p * .16), 12.); }      // the ground: from the road outwards
float sunk(vec3 w) { return uMake.y; }      // how far the floor lies under the top of the slab
vec2 across(vec2 p) { vec2 e = vec2(2., 0.); return normalize(vec2(way(p + e).y - way(p - e).y, way(p + e.yx).y - way(p - e.yx).y) + 1e-6); }      // to the right of the road
uniform vec2 uHaze;      // the empty stage round the road, x: how light it is at the horizon, y: the share of it left overhead. It is black (0)
uniform vec4 uBend, uBent;      // the road drawn straight while the race moves to another stretch of it. uBend: xy the place it runs through, zw its direction; uBent: x, y the road's own metres at that place (along, right of the middle), z how straight it is, w what its lines are shifted by
vec3 hazeAt(float z) { return uHaze.x * mix(1., uHaze.y, sm(0., .45, z)) * vec3(1.05, 1., .93); }
float lamps(vec2 p) { float a = pool(distance(p, uVoid.xy)); return uPool.z > 0. ? max(a, .9 * sm(uPool.z, uPool.z * .30, distance(p, uPool.xy))) : a; }
uniform vec4 uDraw; uniform vec2 uLay; float gTone = 1., gInk = .31, gInkA = 0.;      // clay: how dark the ground is, the shade of what is painted on it, and where
float upTo(float F, float L) { return F > 9e4 ? 1. : sm(F, F * .84, L); }
// the clay part builds the land up one kind after another (js/clay.js, handed over by js/making.js). uDo[0]: how many metres from the cars the rail (x) and the ground with its plants (y) have come, w 1 while this is in use. uDo[1]: the far mountains, the sea of clouds and the sky, 0 to 1
float risen(vec3 p) { if (uNight.x <= 0. || uDo[0].w < .5) return 1.;      // 0 nothing of it yet, 1 it stands
#if TINT < 2
  return 1.;
#elif TINT == 2
  return sat((uDo[0].x - distance(p.xy, uVoid.xy)) / (5. + .22 * uDo[0].x));
#elif TINT == 3
  return sat((uDo[0].y - distance(p.xy, uVoid.xy) - 1.6 * max(abs(way(p.xy).y) - 5., 0.) - (4. + .10 * uDo[0].y) * vn2(p.xy * .13)) / (7. + .45 * uDo[0].y));
#else
  { vec3 v = p - uEye; float L = length(v), n = vn2(normalize(v.xy) * 4. + 3.); v /= L; return L > 15000. ? sat(uDo[1].z * 1.6 - 1.2 * max(v.z, 0.)) : v.z < -.004 ? sat(uDo[1].y * 1.6 - .25 * (1. - sat(-v.z * 5.)) - .3 * n) : sat(uDo[1].x * 1.5 - .5 * n); }
#endif
}
float sunken(vec3 p) { float u = risen(p), w = 1. - u; if (u >= 1.) return 0.;      // how far a place still lies below where it belongs
#if TINT == 2
  return 2.1 * (1. - pop(u));
#elif TINT == 3
  return w * w * w * clamp(2.5 + .95 * abs(p.z - way(p.xy).z), 2.5, 90.);
#else
  return w * w * (3. - 2. * w) * max(p.z - uEye.z + 120., 25.);
#endif
}
float sprung(vec3 at, float seed) { if (uDo[0].w > .5 && uNight.x > 0.) return sat(risen(at) * 1.35 - .35 * fract(seed * 13.7)); if (making()) { vec3 w = way(at.xy); return made(8, w.x + .55 * max(abs(w.y) - 8., 0.) + 9. * fract(seed * 13.7), 15.); } if (uLay.y > 9e4) return 1.; return clamp(log(max(uLay.y, .01) * mix(.45, 1., fract(seed * 13.7)) / max(distance(at.xy, uEye.xy), 1.)) / 2.1, 0., 1.); }      // 0 to 1: how far a plant has grown
float sprout(vec3 at, float seed) { float u = sprung(at, seed); return u <= 0. ? 0. : pop(u); }
// a plant at a stage of its growth: first the stem goes up with the branches folded against it, then they open from the lowest to the highest. r: the point from the foot, H: its full height, u: sprung()
vec3 bough(vec3 r, float H, float u) { if (u >= 1.) return r; if (H < 3.2) return r * pop(u); float h = pop(u / .62), f = sat(r.z / H), k = pop((u - .16 - .40 * f) / .44), R = length(r.xy), c = min(R, .020 * H), b = R - c; r.xy *= (c * min(1., u * 5.) + b * k) / max(R, 1e-4); r.z = r.z * h + b * (1. - min(k, 1.)) * .55 * h; return r; }      // how tall a tree stands while the front goes by: up, a little too far, and back
vec4 done(vec3 c, vec3 p, float g, float edge, float mask) { if (any(isnan(c))) c = vec3(0.); if (uNight.x > 0.) { if (lamps(p.xy) <= 0.) return vec4(hazeAt(normalize(p - uEye).z), mask); if (TINT > 1) c *= 1. - g * (1. - max(uHueFar.y - 1., 0.)); } c = fogIt(c, p, g) * (g <= 0. ? uExp : exp2(mix(log2(uExp), log2(uExpGrey), g))) * (1. - .45 * g * (1. - g)); c = mix(c, lum(c) * (uNight.x > 0. ? vec3(1.) : vec3(1.09, 1., .87)), .85 * g); c = mix(hazeAt(normalize(p - uEye).z), c, lamps(p.xy) * sm(0., .45, risen(p))); if (uSoft > 0.) { float l = lum(c), h = max(l - .9, 0.); c *= mix(1., (min(l, .9) + h / (1. + h * 1.1)) / max(l, 1e-4), uSoft); } return vec4(max(c, 0.) + edge * vec3(.10, .095, .085), mask); }
`
