import { pull } from './big.js'
// trees, shrubs, weeds and grass as real branches, leaves and blades (tools/export_plants.py). Nearer plants are drawn in finer meshes; from one to the next the leaves change over one by one, so nothing pops.
import * as T from 'three'; import { COMMON } from './glsl.js'; 
const K_ = { f32: Float32Array, u32: Uint32Array, u16: Uint16Array, i16: Int16Array, u8: Uint8Array, i8: Int8Array }, pack = async n => { let [j, b] = await Promise.all([fetch(`data/${n}.json`).then(r => r.json()), pull(`data/${n}.bin`).then(r => r.arrayBuffer())]); let buf = b; b = null; j.get = r => new K_[r.t](buf, r.o, r.n).slice(); j.free = () => buf = null; return j }
const P = await pack('plants'), SW = await fetch('data/swap.json').then(r => r.json()), MAX = 1 << 20
// ---- shared by everything that stands on the land: long shadows and the dusk under trees, from a 2 m map (day shadow height, sunset shadow height, how closed the crowns are, how high they reach)
export const SHADE = /* glsl */`
uniform sampler2D uShade; uniform vec4 uShadeBox; uniform float uGrassR;
vec4 shadeAt(vec2 p) { return textureLod(uShade, (p - uShadeBox.xy) * uShadeBox.zw, 0.); }
float longSun(vec4 m, float z) { float a = sm(-.8, 1.6, z - m.x), b = sm(-.6, 1.4, z - m.y); return mix(1., mix(a, b, uSkyMix), .94); }
float dusk(vec4 m, float z) { return 1. - .62 * m.z * sm(-1., 7., m.w - z); }
float shIn(vec3 p) { vec4 q = uShWorldM * vec4(p, 1.); vec3 a = abs(q.xyz); return uShOn * sm(1., .86, max(a.x, a.y)) * step(a.z, .99); }`
const VS = /* glsl */`
uniform float uTaps; float shV(vec3 p, float r) { vec4 q = uShWorldM * vec4(p, 1.); q.xyz = q.xyz * .5 + .5; if (uTaps < 2.) return texture(uShWorld, q.xyz); float o = 0., a = fract(dot(p, vec3(17.13, 31.7, 23.9))) * 6.283; for (int i = 0; i < 4; i++) { float k = float(i) * 1.5708 + a; o += texture(uShWorld, vec3(q.xy + vec2(cos(k), sin(k)) * r, q.z)); } return o * .25; }
in vec4 aPos, aNrm, aCol, aOcc; in uint iR; uniform sampler2D uRows; uniform mat4 uVP; uniform float uR, uKindH, uLeafK; uniform vec2 uWindK;
out vec3 vP, vN, vC, vO; out vec2 vL; flat out int vM; flat out float vSd;
vec3 form(float s) { return vec3(vec2(mix(.68, 1.26, fract(s * 51.7))), mix(.70, 1.24, fract(s * 91.3))); }      // no two of a kind are as tall and as wide
vec3 rot(vec4 q, vec3 v) { return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
#if defined(GRASS) || defined(LOW)
vec3 wake(vec3 at, float h, float ph) { vec3 o = vec3(0.); if (h < .01) return o; for (int i = 0; i < 2; i++) { mat4 M = uInv[i]; vec3 q = (M * vec4(at, 1.)).xyz; if (abs(q.x) > 7. || q.y > 3.5 || q.y < -24. || abs(q.z) > 3.) continue;
    float k = sm(3.4, .6, q.y) * exp(min(q.y + 1.5, 0.) / 7.) * exp(-max(abs(q.x) - 1.1, 0.) / 1.9), f = sin(uTime * 19. + ph * 6.28 + q.y * 1.1), f2 = sin(uTime * 13. + ph * 17. + q.y * .7); vec3 d = vec3(sign(q.x) * (.62 + .34 * f), -.42 + .40 * f2, 0.) * k * h * min(1., .35 + h * 1.6); o += d * mat3(M); }
  o = o * min(1., h * .85 / max(length(o), 1e-4)); o.z -= dot(o.xy, o.xy) * .5 / max(h, .05); return o; }      // d * mat3(M): back from the car's space to the world
#endif
void main() {
#ifndef DEPTH
  vL = vec2(-99.);      // a corner that is left out: what hangs on it must not be drawn
#endif
  int i = int(iR & 0xFFFFFu); float c = float((iR >> 20) & 0x7FFu) / 2047.; bool late = (iR >> 31) == 1u; ivec2 t = ivec2((i & 511) * 3, i >> 9); vec4 a = texelFetch(uRows, t, 0), b = texelFetch(uRows, t + ivec2(1, 0), 0);
  int m = int(aCol.a * 255. + .5); float ph = aPos.w; if ((m == 0 || m == 4) && fract(ph * 7.31) < .72) { gl_Position = vec4(2., 2., 2., 1.); return; } float k = m == 2 ? .5 : ph; gl_Position = vec4(2., 2., 2., 1.); if (c < 1. && (late ? k < c : k >= c)) return;
  vec4 q = vec4(b.xyz, sqrt(max(0., 1. - dot(b.xyz, b.xyz)))); float seed = b.w; vec3 l = aPos.xyz * uR; 
#ifndef GRASS
  l *= form(seed);
#endif
  float up_ = sprung(a.xyz, seed); if (up_ <= 0.) return; vec3 r = bough(rot(q, l) * a.w, max(uKindH * a.w, .5), up_), p = a.xyz + r;
  // wind from the west with travelling gusts: only the film's time goes in
  { vec2 W = vec2(.94, .34); float al = dot(a.xy, W), sd = dot(a.xy, vec2(-W.y, W.x)); float g = sm(.18, .82, .5 + .22 * sin(al * .21 - uTime * .95 + sin(sd * .13) * 1.7) + .16 * sin(al * .47 - uTime * 2.1 + sd * .29) + .12 * sin(al * .083 - uTime * .37 + sd * .11));
#ifdef GRASS
    float h = max(r.z, 0.), s = sin(uTime * (2.3 + 1.4 * ph) + seed * 6.28 + ph * 5. - al * .6), e = h * h * (.10 + .34 * g) * (1. + .45 * s) / (.35 + h); p.xy += W * e + vec2(-W.y, W.x) * e * .35 * sin(uTime * 3.1 + ph * 6.28); p.z -= e * e * .45 / max(h, .05);
#else
    float h = max(r.z, 0.), H = max(uKindH * a.w, .5), w = h / H, R = length(r.xy), lean = (.10 + .9 * g) * (.7 + .3 * sin(uTime * 1.1 + seed * 6.28)); p.xy += W * (lean * .017 * H * w * w * min(1., H * .12) + .004 * h * w * sin(uTime * 1.9 + seed * 20.));
    vec3 cell = floor(r * .9 + seed * 9.); float f = h1(cell.xy + cell.z * 7.7) * 6.28; p += vec3(sin(uTime * 2.3 + f), cos(uTime * 1.9 + f), sin(uTime * 2.9 + f * 2.)) * vec3(1., 1., .7) * .012 * min(R, 4.) * (.25 + g); if (m == 0 || m == 4) p += vec3(sin(uTime * 8.7 + ph * 63.), cos(uTime * 7.3 + ph * 41.), sin(uTime * 9.9 + ph * 77.)) * .007 * (.3 + g);
#endif
#if defined(GRASS) || defined(LOW)
    p += wake(a.xyz, max(r.z, 0.), ph);
#endif
  }
  gl_Position = uVP * vec4(p, 1.);
#ifndef DEPTH
  bool leafy = m != 2 && m != 3 && m != 6 && (m < 7 || m == 8);
  vSd = seed; vP = p; vN = rot(q, aNrm.xyz); vO = l * a.w; vM = m; vec4 qi = vec4(-q.xyz, q.w); vec3 sl = rot(qi, uSunDir), up = rot(qi, vec3(0., 0., 1.)); vec4 sh = shadeAt(p.xy); float V, A;
#ifdef GRASS
  V = exp(-1.15 * aOcc.w / max(sl.z, .16)); A = mix(1., .30, aOcc.w);
#else
  V = sat(aOcc.w + dot(aOcc.xyz, sl)); A = sat(aOcc.w + .62 * dot(aOcc.xyz, up));
#endif
  float in_ = shIn(p), far_ = longSun(sh, p.z), own = m == 2 || m == 3 ? V : sm(-.22, .22, V - .02 - ph * .96);
#ifdef GRASS
  float map = in_ > 0. ? shV(p + uSunDir * .10, .0008) : 1.; vL.x = mix(far_, map, in_) * V;
#else
  float map = in_ > 0. ? shV(p + uSunDir * .22, .0008) : 1.; vL.x = mix(far_ * own, map * mix(1., own, .35), in_);
#endif
  vL.y = mix(A, 1., .07) * mix(dusk(sh, p.z), 1., .5);
  // colours: plant by plant, in drifts over the land; some crowns have begun to turn
  vec3 C = aCol.rgb * aCol.rgb * .7 * (leafy ? texelFetch(uRows, t + ivec2(2, 0), 0).rgb : vec3(1.));
#ifndef GRASS
  if (m == 0) { float r3 = fract(seed * 23.7); if (r3 > .62) { float t = sm(.93, 1.10, r3 + (vn3(l * .55 + seed * 40.) - .5) * .55); C = mix(C, mix(vec3(.25, .22, .045), vec3(.27, .20, .042), fract(seed * 7.13)) * min(lum(C) * 10.5, 1.5), t * .92); } }
#endif
  vC = C * uLeafK;
#endif
}`
const FS = /* glsl */`
in vec3 vP, vN, vC, vO; in vec2 vL; flat in int vM; flat in float vSd; layout(location = 0) out vec4 o;
void main() {
#ifdef DEPTH
  o = vec4(1.);
#else
  if (min(vL.x, vL.y) < -.01) discard;
  vec3 n = normalize(vN), v = normalize(uEye - vP), C = vC; bool leaf = vM != 2 && vM != 3 && vM != 6 && (vM < 7 || vM == 8), low = dot(n, v) < 0.; if (low) { n = -n; if (vM == 0 || vM == 4) C *= vec3(1.32, 1.22, 1.5); }
  if (vM == 2) { float L = distance(uEye, vP), near = sm(70., 15., L), rd = fb2(vec2(atan(vN.y, vN.x) * 5., vO.z * 1.7) + vO.xy * 9.); C *= mix(1., mix(.45, 1.5, rd), near) * mix(.82, 1.12, vn3(vO * 1.7)); C = mix(C, vec3(.050, .064, .026), .55 * sm(.50, .85, vn3(vO * vec3(1.1, 1.1, .5) + 4.) + .22 * n.y - .05 * vO.z)); }
  float fr = 0.; { vec3 wn = normalize(vN); float a = vn3(vO * 1.9 + 3.), b_ = vn3(vO * 6.3);
#if defined(GRASS) || defined(LOW)
    C = mix(vec3(.30, .215, .105) * clamp(lum(C) * 11., .55, 1.35), SNOW, .28 + .40 * sm(.35, .7, a)); fr = .3;
#else
    if (vM > 6) { if (vM == 7 && !low) { C = SNOW * mix(.93, 1.05, b_); fr = 1.; } else if (vM == 7) { float q = vn3(vO * vec3(34., 34., 13.)), w = vn3(vO * 11.); C = vec3(.026, .040, .023) * mix(.25, 1.7, q * q); fr = .75 * sm(.60, .74, w * .6 + q * .4); C = mix(C, SNOW, fr); } else if (vM == 8) { fr = .30 * sm(.35, .75, a * .5 + b_ * .5) * sm(-.1, .6, wn.z); C *= mix(vec3(1.), vec3(.86, .95, 1.12), h1(vec2(vSd, 3.))); } else if (vM == 11) { C = SNOW * C * 1.75; fr = .8; } } else if (vM == 1) { float k = fract(vSd * 37.3), h = fract(vSd * 17.9); fr = sm(.12, .55, vL.y * .62 + abs(wn.z) * .22 + (a - .5) * .75 + (b_ - .5) * .35 - .62 * k * k); C *= mix(vec3(1.35, 1.15, .62), vec3(.72, 1.02, 1.35), h) * mix(.75, 1.5, fract(vSd * 71.1)); } else if (leaf) fr = sm(.05, .55, vL.y * .85 + .05 + (a - .5) * .5); else fr = max(sm(.25, .65, wn.z + (b_ - .5) * .6), .85 * sm(.45, .8, dot(wn.xy, vec2(-.94, -.34)) + (a - .5) * .7));
    if (vM < 7 || vM == 8) C = mix(vM == 8 ? C : vM == 1 ? C * vec3(.72, .80, .95) : leaf ? vec3(.075, .058, .045) : C, SNOW, fr);
#endif
  }
  float edge, g = greyAt(vP, edge);
  if (vM == 9 || vM == 10) { bool lit = vM == 10; float cap = lit ? 0. : sm(.74, .90, n.z + (vn3(vO * 23.) - .5) * .25); Surf s; s.col = mix(C * 1.35, SNOW, cap); s.rough = mix(.16, .85, cap); s.metal = lit ? 0. : .35 * (1. - cap); s.coat = lit ? 0. : 1. - cap; s.spec = .5; float burn_ = uNight.x > 0. ? sm(uBulb.x - 6., uBulb.x + 6., distance(vP, uEye)) * sm(uBulb.y + 9., uBulb.y - 9., distance(vP, uEye)) : 1.; s.emit = lit ? C * 9. * burn_ : C * .05; s.sky = max(vL.y, .45); s.bent = n; s.bounce = .04; s.thru = 0.; greySurf(s, g, .25); o = done(lightIt(s, vP, n, vL.x, g), vP, g, edge, 0.); return; }
  if (g > .001) { Surf s; s.col = C; s.rough = .8; s.metal = 0.; s.coat = 0.; s.spec = .15; s.emit = vec3(0.); s.sky = vL.y; s.bent = n; s.bounce = .02; s.thru = leaf ? .5 : 0.; greySurf(s, g, vM == 7 && !low || vM == 11 ? .42 : vM > 6 ? .22 : .25); o = done(lightIt(s, vP, n, vL.x, g), vP, g, edge, 0.); return; }
  vec3 S = uSunCol * uDay * vL.x, thin = vM == 8 ? vec3(.16, .20, .05) : vM == 0 || vM == 4 ? vec3(1.10, 1.28, .20) * mix(1., .78, uSkyMix) : vM == 1 ? vec3(.16, .20, .05) : vM == 5 ? mix(vec3(.97, 1.03, .19), vec3(.75, .62, .38), sm(.72, 1.28, C.r / max(C.g, .001))) : vec3(0.); thin = mix(thin * .6, vec3(.34), fr); float nl = dot(n, uSunDir);
  vec3 c = C * .31831 * (S * (sat(nl) + thin * sat(-nl)) + uDay * vL.y * (irr(n) + thin * irr(-n)) + uDay * (1. - vL.y) * irr(vec3(0., 0., 1.)) * C * 1.1);
  float gl = vM == 5 ? .35 : .8, ro = leaf ? .42 : .75, nv = sat(dot(n, v)) + .02; if (nl > 0.) { vec3 h = normalize(uSunDir + v); float a = ro * ro; c += S * min(nl * ggx(sat(dot(n, h)), a) * vis_(nl, nv, a) * (.034 + .966 * pow(1. - sat(dot(v, h)), 5.)) * gl, .035); }      // held down: single blades and needles against a low sun turned into white specks
  if (leaf) c += irr(reflect(-v, n)) * .31831 * uDay * vL.y * (.018 + .22 * pow(1. - nv, 5.)) * gl;
  o = done(c, vP, 0., 0., 0.);
#endif
}`
// ---- far trees: pictures of the same models from six sides, taken once at the start. Two layers: colour, and how the light gets into the crown, so that they are lit like the real ones
const VIEWS = 6, COLS = 24, TW = 192, TH = 256
const BV = /* glsl */`in vec4 aPos, aCol, aOcc; uniform float uR; uniform vec3 uFit; uniform vec2 uGrid; uniform int uTile; out vec3 vC; out vec4 vO;
void main() { float a = float(gl_InstanceID) * 6.2831853 / float(${VIEWS}); vec3 l = aPos.xyz * uR; vec2 d = vec2(cos(a), sin(a)); vec2 q = vec2(dot(l.xy, vec2(-d.y, d.x)) / uFit.x, (l.z - uFit.y) / uFit.z * 2. - 1.) * .97; int t = uTile + gl_InstanceID; vec2 c = vec2(float(t % ${COLS}), float(t / ${COLS})); gl_Position = vec4(((c + q * .5 + .5) / uGrid) * 2. - 1., -dot(l.xy, d) / uR * .5, 1.); vC = aCol.rgb; vO = aOcc; int m = int(aCol.a * 255. + .5); if ((m == 0 || m == 4) && fract(aPos.w * 7.31) < .72) gl_Position = vec4(2., 2., 2., 1.); }`
const BF = /* glsl */`precision highp float; precision highp int; in vec3 vC; in vec4 vO; layout(location = 0) out vec4 a; layout(location = 1) out vec4 b; void main() { a = vec4(vC, 1.); b = vO * .5 + .5; }`
const CV = /* glsl */`
in vec3 position; in uint iR, iK; uniform sampler2D uRows; uniform mat4 uVP; uniform vec4 uKind[128]; uniform vec2 uGrid; out vec3 vP; out vec4 vUv; flat out float vSd; flat out vec3 vSl, vTint; flat out vec4 vI; out float vW;
vec3 form(float s) { return vec3(vec2(mix(.68, 1.26, fract(s * 51.7))), mix(.70, 1.24, fract(s * 91.3))); }      // no two of a kind are as tall and as wide
void main() { int i = int(iR & 0xFFFFFu); ivec2 t = ivec2((i & 511) * 3, i >> 9); vec4 a = texelFetch(uRows, t, 0), b = texelFetch(uRows, t + ivec2(1, 0), 0), K = uKind[int(iK)]; vec4 q = vec4(b.xyz, sqrt(max(0., 1. - dot(b.xyz, b.xyz)))); float yaw = 2. * atan(q.z, q.w), seed = b.w, W = 6.2831853 / float(${VIEWS}); K.xyz *= form(seed).xzz; { float up_ = sprout(a.xyz, seed); if (up_ <= 0.) { gl_Position = vec4(2., 2., 2., 1.); return; } K.xyz *= vec3(min(up_, 1.), up_, up_); } vec2 e = uEye.xy - a.xy, d = normalize(e); vec3 p = a.xyz + vec3(vec2(-d.y, d.x) * position.x * K.x * a.w, (K.y + K.z * position.y) * a.w); { vec2 w = vec2(.94, .34); float al = dot(a.xy, w), sd = dot(a.xy, vec2(-w.y, w.x)), H = K.z * a.w; float g = sm(.18, .82, .5 + .22 * sin(al * .21 - uTime * .95 + sin(sd * .13) * 1.7) + .16 * sin(al * .47 - uTime * 2.1 + sd * .29) + .12 * sin(al * .083 - uTime * .37 + sd * .11)); p.xy += w * position.y * position.y * H * .017 * (.10 + .9 * g) * (.7 + .3 * sin(uTime * 1.1 + seed * 6.28)); }
  float v = fract((atan(d.y, d.x) - yaw) / 6.2831853 + 2.) * float(${VIEWS}); int k = int(v), k1 = (k + 1) % ${VIEWS}, T = int(K.w) & 1023; vec2 u = vec2(position.x * .5, position.y - .5) * .97 + .5; ivec2 c0 = ivec2((T + k) % ${COLS}, (T + k) / ${COLS}), c1 = ivec2((T + k1) % ${COLS}, (T + k1) / ${COLS}); vUv = vec4((vec2(c0) + u) / uGrid, (vec2(c1) + u) / uGrid); vW = sm(.25, .75, fract(v)); float cy = cos(yaw), sy = sin(yaw); vSl = vec3(cy * uSunDir.x + sy * uSunDir.y, -sy * uSunDir.x + cy * uSunDir.y, uSunDir.z);
  float r2 = fract(seed * 7.13), r3 = fract(seed * 23.7); int m = int(K.w) >> 10; vTint = texelFetch(uRows, t + ivec2(2, 0), 0).rgb * (m == 0 ? mix(vec3(1.), vec3(2.6, 1.5, .8), sm(.95, 1., r3)) : vec3(1.)); vSd = seed; vI = vec4(cy, sy, float((iR >> 20) & 0x7FFu) / 2047., float(m)); vP = p; gl_Position = uVP * vec4(p, 1.); }`
const CF = /* glsl */`
in vec3 vP; in vec4 vUv; flat in float vSd; flat in vec3 vSl, vTint; flat in vec4 vI; in float vW; layout(location = 0) out vec4 o; uniform sampler2D uA0, uA1; uniform float uLeafK;
void main() { vec4 c = mix(texture(uA0, vUv.xy), texture(uA0, vUv.zw), vW); float al = c.a; if (al < .06) discard; vec4 b = mix(texture(uA1, vUv.xy), texture(uA1, vUv.zw), vW) / al * 2. - 1.; vec3 C = c.rgb / al; C = C * C * .7 * vTint * uLeafK * (vI.w < .5 ? 1.12 : 1.);
  vec2 z = vUv.xy * vec2(textureSize(uA0, 0)) * .5; float lod = .5 * log2(max(dot(dFdx(z), dFdx(z)), dot(dFdy(z), dFdy(z)))), V = sat(b.w + dot(b.xyz, vSl)), A = sat(b.w + .62 * b.z); V = mix(sm(-.25, .25, V - h1(floor(z))), V, sm(-1.2, .8, lod) * .75 + .25);
  vec4 sh = shadeAt(vP.xy); float su = V * longSun(sh, vP.z), sk = A * dusk(sh, vP.z), edge, g = greyAt(vP, edge); vec3 v = normalize(uEye - vP), bn = normalize(vec3(vI.x * b.x - vI.y * b.y, vI.y * b.x + vI.x * b.y, b.z) + v * .3 + vec3(0., 0., .25)), thin = vI.w < .5 ? vec3(1.10, 1.28, .20) * mix(1., .78, uSkyMix) : vI.w < 1.5 ? vec3(.16, .20, .05) : vec3(0.); if (vI.w > 2.5) C = c.rgb / al * c.rgb / al * .74;
  { float q = vn2(z * .10) * .6 + vn2(z * .27) * .4, fr = vI.w < .5 ? sm(.0, .50, A * .9 + (q - .5) * .5 + .04) : vI.w < 1.5 ? sm(.05, .55, A * .85 + (q - .5) * .6 - .62 * pow(fract(vSd * 37.3), 2.)) : vI.w < 2.5 ? .5 : 0.; if (vI.w > .5 && vI.w < 1.5) C *= mix(vec3(1.35, 1.15, .62), vec3(.72, 1.02, 1.35), fract(vSd * 17.9)) * mix(.75, 1.5, fract(vSd * 71.1)); C = mix(vI.w < .5 ? vec3(.075, .060, .048) : vI.w > 2.5 ? C : C * vec3(.72, .80, .95), SNOW * .96, fr); thin = mix(thin * .6, vec3(.34), fr); sk = mix(sk, 1., .08); }
  C = mix(C, vec3(.25), g); vec3 S = mix(uSunCol, vec3(3.), g) * uDay * su, r = C * .31831 * (S * .55 * mix(thin, vec3(1.), .5 + .5 * dot(v, uSunDir)) + uDay * sk * (irr(bn) + thin * irr(-bn)) * mix(1., .8, g) + uDay * (1. - sk) * irr(vec3(0., 0., 1.)) * C * 1.1);
  o = vec4(done(r, vP, g, edge, 0.).rgb, sat((al - .06) * 1.35) * vI.z); }`
const gone = function () { this.array = null }
const EDGE = { own: [0, 66, 130, 420], tree: [0, 80, 200, 420], shrub: [16, 60, 140, 420], herb: [20, 95] }, sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x) }, code = (i, c, late) => (i | Math.round(Math.min(1, Math.max(0, c)) * 2047) << 20 | (late ? 1 << 31 : 0)) >>> 0
// the colour of each plant against its kind: drifts over the land for grass, tree by tree for the rest (green leaves only)
const fr = x => x - Math.floor(x), h1 = (x, y) => { let a = fr(x * .1031), b = fr(y * .1031), c = a; const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33); a += d; b += d; c += d; return fr((a + b) * c) }, vn2 = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return (h1(i, j) * (1 - u) + h1(i + 1, j) * u) * (1 - v) + (h1(i, j + 1) * (1 - u) + h1(i + 1, j + 1) * u) * v }, mix = (a, b, t) => a + (b - a) * t
const tint = (d, R, kinds) => { for (const K of kinds) { const grass = K.cls === 'grass' || K.cls === 'herb', needle = /spruce|pine|larch|fir|juniper/.test(K.name), flower = /^h_(daisy|hawkbit|knapweed|carrot|milfoil|leaf|chicory|poppy|tansy|harebell|rosebay|mullein)/.test(K.name); for (let i = K.start; i < K.start + K.n; i++) { const o = i * 12, q = i * 8; for (let k = 0; k < 8; k++) d[o + k] = R[q + k]; const x = R[q], y = R[q + 1], s = R[q + 7], r2 = fr(s * 7.13); let c = [1, 1, 1]; if (flower) { if (/carrot|milfoil|daisy/.test(K.name)) { const f = mix(.32, .54, r2); c = [f, f, f * .94] } } else if (grass) { const f = mix(.80, 1.18, sm(.30, .70, vn2(x * .10, y * .10) * .7 + vn2(x * .31, y * .31) * .3)) * mix(.78, 1.22, sm(.28, .72, vn2(x * .75, y * .75))) * mix(.9, 1.1, s), dry = sm(.46, .72, vn2(x * .22 + 11, y * .22 + 11)) * .55; c = [f * mix(.97, 1.12, dry), f * mix(1.03, 1.07, dry), f * mix(.86, .80, dry)]; const rust = sm(.56, .76, vn2(x * .13 + 31, y * .13 + 5)) * .5, lush = sm(.58, .78, vn2(x * .11 + 60, y * .11 + 17)) * .8 * (1 - rust), pale = sm(.62, .80, vn2(x * .19 + 83, y * .19 + 41)) * .7 * (1 - rust) * (1 - lush); c = [c[0] * (1 + .24 * rust - .20 * lush + .22 * pale), c[1] * (1 - .13 * rust + .02 * lush + .15 * pale), c[2] * (1 - .02 * rust - .10 * lush + .24 * pale)] } else if (needle) { const f = mix(.62, 1.24, s), w = r2 - .5; c = [f * (1 + .24 * w), f, f * (1 - .22 * w)] } else { const g = sm(.25, .75, vn2(x * .055 + 3, y * .055 + 7)), f = mix(.60, 1.22, s) * mix(.80, 1.14, g), u = r2 * .6 + (1 - g) * .4; c = [f * mix(1.24, .78, u), f * mix(1.02, .95, u), f * mix(.74, 1.18, u)] } d[o + 8] = c[0]; d[o + 9] = c[1]; d[o + 10] = c[2]; d[o + 11] = 1 } } }
export class Plants {
  static count = P.rows.n / 8
  // more: further kinds made in the page (js/trees.js)
  constructor(S, items, more = { kinds: [], rows: [], tint: [] }) {
    this.S = S; this.items = items; this.have = false; this.only = more.only; const R0 = P.get(P.rows), R = new Float32Array(R0.length + more.rows.length), n = R.length / 8, all = P.kinds.concat(more.kinds); R.set(R0); R.set(more.rows, R0.length); const W = 1536, H = Math.ceil(n / 512), d = new Float32Array(W * H * 4); this.R = R; for (const [i, s] of SW.rows) R[8 * i + 3] = s; tint(d, R, P.kinds.map(k => SW.map[k.name] ? { ...k, name: SW.map[k.name] } : k)); const rows = (more.tint.forEach((c, i) => { const o = (R0.length / 8 + i) * 12; for (let k = 0; k < 8; k++) d[o + k] = R[R0.length + i * 8 + k]; d.set(c, o + 8); d[o + 11] = 1 }), new T.DataTexture(d, W, H, T.RGBAFormat, T.FloatType)); rows.needsUpdate = true; rows.onUpdate = () => { rows.image.data = null }
    const b = P.shade_box, sh = new T.DataTexture(P.get(P.shade), b[3], b[4], T.RGBAFormat, T.HalfFloatType); sh.magFilter = sh.minFilter = T.LinearFilter; sh.needsUpdate = true; sh.onUpdate = () => { sh.image.data = null }
    this.u = { uShade: { value: sh }, uShadeBox: { value: new T.Vector4(b[0] - b[2] / 2, b[1] - b[2] / 2, 1 / (b[2] * b[3]), 1 / (b[2] * b[4])) } }; this.u.uTaps = { value: 1 }; this.u.uGrassR = { value: 72 }; Object.assign(S.u, this.u); this.kinds = all.map(k => ({ ...k, L: {}, of: SW.map[k.of] ?? k.of, skip: more.only && !k.own || SW.map[k.name] ? true : k.cls === 'grass' ? !/^(oat|hay|cock[123])/.test(k.name) : k.cls === 'herb' ? !/^h_(stems|rush|dock|hogweed|carrot0|yarrow0|thistle0)/.test(k.name) : /^(bracken|nettle)/.test(k.name) })); this.meshes = []
    for (const K of this.kinds) {
      const cast = K.cls !== 'grass' && K.cls !== 'herb', def = K.cls === 'grass' ? { GRASS: 1 } : K.cls === 'herb' ? { LOW: 1 } : {}, big = Math.max(0, ...Object.values(K.levels).map(m => Math.max(m.h, m.w))); K.big = big; K.pic = undefined
      for (const [l, m] of Object.entries(K.levels)) {
        const g = new T.InstancedBufferGeometry(), at = new T.InstancedBufferAttribute(new Uint32Array(64), 1); at.setUsage(T.DynamicDrawUsage); g.instanceCount = 0; const uu = { ...S.u, uRows: { value: rows }, uR: { value: m.R }, uKindH: { value: m.h }, uLeafK: K.cls === 'grass' || K.cls === 'herb' ? S.grassK : S.leafK }
        const mk = dep => new T.RawShaderMaterial({ glslVersion: T.GLSL3, defines: { ...def, ...(dep ? { DEPTH: 1 } : {}) }, uniforms: dep ? { ...uu, uVP: S.shVP } : uu, vertexShader: COMMON.replace('ign(gl_FragCoord.xy)', 'fract(dot(p, vec3(17.13, 31.7, 23.9)))') + SHADE + VS, fragmentShader: COMMON + FS, side: T.DoubleSide }), mat = mk(false), mesh = new T.Mesh(g, mat); mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.renderOrder = K.cls === 'grass' ? 5 : 4
        const q = K.L[l] = { mesh, at, n: 0, a: at.array, m, ready: false }, it = { mesh, mat, dep: cast ? mk(true) : null, plant: true }; q.it = it; items.push(it); S.scene.add(mesh); this.meshes.push(q); if (!m.full) this.fill(K.own ? more : P, q); else mesh.visible = false
      }
      // squares of 32 m, for leaving out what cannot be seen
      K.C = K.cells.slice(0, -1).map((a, j) => { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; let s = 0; for (let i = K.start + a; i < K.start + K.cells[j + 1]; i++) { for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], R[8 * i + k]); hi[k] = Math.max(hi[k], R[8 * i + k]) } s = Math.max(s, R[8 * i + 3]) } return [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2, Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2 + big * s, K.start + a, K.start + K.cells[j + 1]] })
    }
    { const F = this.kinds.filter(k => k.cls === 'tree' || k.cls === 'shrub'), rows_ = Math.ceil(F.length * VIEWS / COLS), kt = Array.from({ length: 128 }, () => new T.Vector4()), g = new T.InstancedBufferGeometry(); this.pics = F; this.rows_ = rows_; g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); F.forEach((K, i) => { const m = K.levels[2] ?? K.levels[1], ty = K.own ? 3 : /^(spruce|pine|larch|fir|juniper)/.test(K.name) ? 1 : /^(snag|tangle|herbdry|whip)/.test(K.name) ? 2 : 0; K.pic = i; kt[i].set(m.w * 1.02, -.25, m.h + .3, i * VIEWS + (ty << 10)) }); for (const K of this.kinds) if (K.of) { const o = F.find(q => q.name === K.of); K.pic = o.pic; K.big = o.big }
      const uu = { ...S.u, uRows: { value: rows }, uKind: { value: kt }, uGrid: { value: new T.Vector2(COLS, rows_) }, uA0: { value: null }, uA1: { value: null }, uLeafK: S.leafK }, mat = new T.RawShaderMaterial({ glslVersion: T.GLSL3, uniforms: uu, vertexShader: COMMON.replace('ign(gl_FragCoord.xy)', '0.') + CV, fragmentShader: COMMON + SHADE + CF, side: T.DoubleSide, alphaToCoverage: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.ZeroFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.ZeroFactor }), mesh = new T.Mesh(g, mat); mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.renderOrder = 5; this.card = { mesh, n: 0, a: new Uint32Array(4096), b: new Uint32Array(4096), u: uu, kt }; this.grow(); items.push({ mesh, mat, dep: null }); S.scene.add(mesh) }
    for (const K of this.kinds) { const o = SW.map[K.name] && this.kinds.find(q => q.name === SW.map[K.name]); if (o) o.C = o.C.concat(K.C.map(c => { const e = [...c]; e[3] += Math.max(0, o.big - K.big) * 1.4; return e })) }
    for (const K of this.kinds) if (K.cls === 'far') K.C = K.C.map(c => { c[3] += K.big; return c })
    this.one = this.kinds[0].L[3]; P.free(); S.scene.onBeforeRender = (r, sc, cam) => this.prepare(cam, r)
  }
  fill(D, q) { const g = q.mesh.geometry, m = q.m, A = (n, r, norm = true) => { const x = new T.BufferAttribute(D.get(r), r.k, norm); x.onUpload(gone); g.setAttribute(n, x) }; A('aPos', m.pos); A('aNrm', m.nrm); A('aCol', m.col); A('aOcc', m.occ); g.setAttribute('iR', q.at); { const x = new T.BufferAttribute(D.get(m.idx), 1); x.onUpload(gone); g.setIndex(x) } q.ready = true }
  // the closest meshes, for finished pictures: await world.plants.more() once before the first of them
  more() { if (this.only) { this.have = true; return this._more ??= Promise.resolve() } return this._more ??= pack('plants_full').then(D => { for (const q of this.meshes) if (q.m.full) this.fill(D, q); D.free(); this.have = true }) }
  grow() { const c = this.card, g = c.mesh.geometry; g._maxInstanceCount = undefined;      // three.js keeps the first length for ever otherwise, and leaves out what comes after it
    for (const [n, k] of [['a', 'iR'], ['b', 'iK']]) { const x = new T.InstancedBufferAttribute(c[n], 1); x.setUsage(T.DynamicDrawUsage); g.setAttribute(k, x); c['at' + n] = x } }
  // takes the pictures of the far trees; runs once, before the first picture
  shoot(r) {
    const W = COLS * TW, H = this.rows_ * TH, rt = new T.WebGLRenderTarget(W, H, { count: 2, samples: 4, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, depthBuffer: true }), sc = new T.Scene(), cam = new T.Camera(), was = r.getRenderTarget(), cc = r.getClearColor(new T.Color()), ca = r.getClearAlpha(), ms = []; for (const t of rt.textures) t.anisotropy = 4
    for (const K of this.pics) { const q = K.L[2] ?? K.L[1], s = q.mesh.geometry, g = new T.InstancedBufferGeometry(); g.index = s.index; for (const k of ['aPos', 'aCol', 'aOcc']) g.setAttribute(k, s.attributes[k]); g.instanceCount = VIEWS; const v = this.card.kt[K.pic], m = new T.RawShaderMaterial({ glslVersion: T.GLSL3, vertexShader: 'precision highp float; precision highp int;\n' + BV, fragmentShader: BF, side: T.DoubleSide, uniforms: { uR: { value: q.m.R }, uFit: { value: new T.Vector3(v.x, v.y, v.z) }, uGrid: { value: new T.Vector2(COLS, this.rows_) }, uTile: { value: K.pic * VIEWS } } }), o = new T.Mesh(g, m); o.frustumCulled = false; sc.add(o); ms.push(m) }
    r.setRenderTarget(rt); r.setClearColor(0, 0); r.clear(true, true, false); r.render(sc, cam); r.setRenderTarget(was); r.setClearColor(cc, ca); ms.forEach(m => m.dispose()); this.card.u.uA0.value = rt.textures[0]; this.card.u.uA1.value = rt.textures[1]; this.rt = rt
  }
  push(q, v) { if (q.n >= q.a.length) { const b = new Uint32Array(q.a.length * 2); b.set(q.a); q.a = b; q.at = new T.InstancedBufferAttribute(b, 1); q.at.setUsage(T.DynamicDrawUsage); q.mesh.geometry.setAttribute('iR', q.at); q.mesh.geometry._maxInstanceCount = undefined } q.a[q.n++] = v }
  prepare(cam, r) {
    if (!this.rt) this.shoot(r); const on = this.one.mesh.visible; if (!on) return; if (this.S.bare) { for (const q of [...this.meshes, this.card]) if (q.mesh) q.mesh.visible = false; return } if (this.S.full && !this.have) this.more(); const shadow = cam === undefined || cam.projectionMatrix.elements[15] === 1, S = this.S, full = !!S.full && this.have, M = (shadow ? S.shVP : S.u.uVP).value.elements, e = S.u.uEye.value, R = this.R, pl = []; { const q = S.u.uInv.value[0].elements, X = [0, 1, 2].map(i => q[i] * e.x + q[4 + i] * e.y + q[8 + i] * e.z + q[12 + i]); this.seat = 1 - sm(.7, 1.9, Math.hypot(X[0], X[1] + .5, X[2] - .8)) } this.k = full ? (this.fine ?? .62) * (1 - .55 * this.seat) : (this.light ?? .24) * (1 - .22 * this.seat); this.kg = full ? .75 * (1 - .65 * this.seat) : this.k * .7 * (1 - .25 * this.seat); const reach = full ? 200 - 100 * this.seat : (this.reach ?? 72) - 14 * this.seat; this.u.uGrassR.value = reach; S.u.uTaps.value = full ? 4 : 1
    for (let i = 0; i < 6; i++) { const s = i & 1 ? -1 : 1, r = i >> 1, a = M[3] + s * M[r], b = M[7] + s * M[4 + r], c = M[11] + s * M[8 + r], d = M[15] + s * M[12 + r], l = Math.hypot(a, b, c); pl.push(a / l, b / l, c / l, d / l) } const inside = (x, y, z, r) => { for (let i = 0; i < 24; i += 4) if (pl[i] * x + pl[i + 1] * y + pl[i + 2] * z + pl[i + 3] < -r) return false; return true }
    for (const q of this.meshes) q.n = 0; const cd = this.card, F3 = full ? 260 - 120 * this.seat : (this.cards ?? 42) - 4 * this.seat, card = (i, K, c) => { if (cd.n >= cd.a.length) { for (const k of 'ab') { const b = new Uint32Array(cd[k].length * 2); b.set(cd[k]); cd[k] = b } this.grow() } cd.a[cd.n] = code(i, c); cd.b[cd.n++] = K.pic }; cd.n = 0
    for (const K of this.kinds) {
      if (K.skip) continue; if (K.cls === 'far') { if (!shadow) for (const c of K.C) if (inside(c[0], c[1], c[2], c[3])) for (let i = c[4]; i < c[5]; i++) card(i, K, 1); continue }
      if (shadow && !K.L[Object.keys(K.L).at(-1)].it.dep) continue; const k = this.k, g = K.cls === 'grass', l = K.level, E = P.edges, G = this.kg / this.k; let lo = 0, hi = 1e9, ED
      if (g) { if (l === 0 && !full) continue; const first = full ? 0 : 1; lo = l > first ? E[l - 1] * k * G * .82 : 0; hi = (l === 3 ? reach : E[l] * k * G) * 1.22 } else { ED = K.own ? EDGE.own : EDGE[K.cls]; if (K.cls === 'herb') hi = 95 * Math.max(k, .5) }
      const Lv = K.L, has = [0, 1, 2, 3].map(i => Lv[i]?.ready), first = g ? l : has.indexOf(true), last = g ? l : has.lastIndexOf(true), big = K.big
      for (const c of K.C) {
        const d = Math.hypot(c[0] - e.x, c[1] - e.y, c[2] - e.z); if (d - c[3] > hi || d + c[3] < lo || !inside(c[0], c[1], c[2], c[3])) continue
        for (let i = c[4]; i < c[5]; i++) {
          const o = 8 * i, x = R[o], y = R[o + 1], z = R[o + 2], s = R[o + 3], D = Math.hypot(x - e.x, y - e.y, z - e.z); if (D > hi || D < lo || !inside(x, y, z + big * s * .45, big * s * .95)) continue
          if (g) { const f = Math.log(D), up = E => sm(Math.log(E * .82), Math.log(E * 1.22), f), a = lo ? up(E[l - 1] * k * G) : 1, w = a * (1 - up(l === 3 ? reach : E[l] * k * G)); if (w > .004) this.push(Lv[l], code(i, w)); continue }
          let j = first; while (j < last && D > ED[j] * k * 1.1) j++; if (shadow) { if (!full && (big * s < 1.7 && D > 13 || big * s < 3.2 && D > 38)) continue; this.push(Lv[Math.min(last, Math.max(j, full && D < 24 ? 2 : 3))], code(i, 1)); continue }
          if (K.pic !== undefined && D > F3 * .9) { const a = sm(F3 * .9, F3 * 1.1, D); card(i, K, a); if (a < 1) this.push(Lv[last], code(i, 1 - a)); continue }
          const E1 = ED[j] * k, a = j < last || K.cls === 'herb' ? sm(E1 * 1.1, E1 * .9, D) : 1; if (a > 0) this.push(Lv[j], code(i, a)); if (a < 1 && j < last) this.push(Lv[j + 1], code(i, a, true))
        }
      }
    }
    if (cd.mesh.visible) { if (!cd.n) cd.mesh.visible = false; else { cd.mesh.geometry.instanceCount = cd.n; for (const x of [cd.ata, cd.atb]) { x.clearUpdateRanges(); x.addUpdateRange(0, cd.n); x.needsUpdate = true } } }
    let tris = 0; if (this.count) { const by = {}; for (const K of this.kinds) for (const [l, q] of Object.entries(K.L)) if (q.n) { const k = K.cls + l; by[k] = +((by[k] ?? 0) + q.n * q.m.tris / 1e6).toFixed(2) } this.stats = { ...this.stats, [shadow ? 'sBy' : 'mBy']: by } } for (const q of this.meshes) { if (!q.mesh.visible) continue; q.mesh.geometry.instanceCount = q.n; if (!q.n) { q.mesh.visible = false; continue } q.at.clearUpdateRanges(); q.at.addUpdateRange(0, q.n); q.at.needsUpdate = true; tris += q.n * q.m.tris } this.stats = { ...this.stats, [shadow ? 'shadow' : 'main']: tris, cards: cd.n }
  }
}
