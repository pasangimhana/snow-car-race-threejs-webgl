import { pull } from './big.js'
// ploughed snow beside the road: a bank on each side whose shape is worked out on the graphics card (macro shape + broken blocks from art/roadside/plough.py), and loose lumps lying on it and at the edge of the tar
import * as T from 'three'; import { COMMON } from './glsl.js'; import { SHADE } from './plants.js'; import { TAR, LEFT, RIGHT } from './ridge_base.js'; import { LINE, VCOMMON, Herd, dice } from './roadside_line.js'
const IN = 4.6, CH = 8, TW = 2048, TH = 512, D = .0075
const raw = await pull('data/roadside.bin').then(r => { if (!r.ok) throw new Error('data/roadside.bin missing'); return r.arrayBuffer() })
const lumpTex = () => { const h = new Uint16Array(raw, 0, TW * TH), c = new Uint8Array(raw, TW * TH * 2), d = new Uint16Array(TW * TH * 4), H = new Uint16Array(256).map((_, i) => T.DataUtils.toHalfFloat(i / 255)); for (let i = 0; i < TW * TH; i++) { d[i * 4] = h[i]; for (let k = 0; k < 3; k++) d[i * 4 + 1 + k] = H[c[i * 3 + k]] } const t = new T.DataTexture(d, TW, TH, T.RGBAFormat, T.HalfFloatType); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; t.onUpdate = () => { t.image.data = null; t.onUpdate = null }; return t }
// the bank. s metres along, x metres to the right. Gives the height over the tar's edge; k: how open, the block's shade, grit, how broken it is; gT: metres behind the cut
export const BANK = /* glsl */`
uniform sampler2D uLump; float gT = 0., gD = 0.;
#ifdef VERT
float gLod = 0.; vec4 tap_(vec2 q) { return textureLod(uLump, q * vec2(${(1 / (TW * D)).toFixed(6)}, ${(1 / (TH * D)).toFixed(6)}), gLod); }
#else
vec2 gX = vec2(0.), gY = vec2(0.); vec4 tap_(vec2 q) { const vec2 z = vec2(${(1 / (TW * D)).toFixed(6)}, ${(1 / (TH * D)).toFixed(6)}); return textureGrad(uLump, q * z, gX * z, gY * z); }
#endif
vec4 tap(vec2 q, float sd) { float u = q.x / 9.7, i = floor(u), w = sm(.93, 1., u - i); vec4 a = tap_(q + vec2(h1(vec2(i, sd)), h1(vec2(i, sd + 5.))) * vec2(15.36, 3.84)); if (w > 0.) { i += 1.; a = mix(a, tap_(q + vec2(h1(vec2(i, sd)), h1(vec2(i, sd + 5.))) * vec2(15.36, 3.84)), w); } return a; }
float bankH(float s, float x, out vec4 k) {
  float L = step(x, 0.), S = s + L * 431.7, d = abs(x) - ${TAR.toFixed(2)}, w1 = vn2(vec2(S * .23, 3.)), w2 = vn2(vec2(S * .95, 7.)), w3 = vn2(vec2(S * .075, 11.)), w4 = vn2(vec2(S * 2.7, 17.));
  float t = d + .02 - .34 * (w1 - .5) - .20 * (w2 - .5) - .08 * (w4 - .5); t = min(t, d - .03); float lim = mix(${(RIGHT - TAR).toFixed(2)}, ${(-LEFT - TAR).toFixed(2)}, L), H = mix(.19, .50, L) * mix(.62, 1.32, w3) * mix(.82, 1.18, w2), fall = 1. - sm(mix(1.0, 1.25, L), lim - .1, d), rim = sm(0., .5, lim - d); gT = t;
  float cut = sm(.0, mix(.16, .34, w4), t), body = sm(.12, mix(.80, 1.15, L), t), m = fall * (.03 * sm(-.1, .1, d) + H * (.46 * cut + .54 * body));
  float c = sm(-.22, .10, t) * (1. - sm(mix(.55, .9, L), mix(1.25, 2.1, L), t + (vn2(vec2(S * .6, d * 1.3)) - .5) * 1.3)); c = max(c, .55 * sm(.66, .80, vn2(vec2(S * .45 + 9., d * .9))) * sm(0., .3, t));
  gD = d + m * .95; vec4 a = tap(vec2(s, gD), L * 3. + 1.), b = tap(vec2(s, gD) * .46 + 4.7, L * 3. + 2.);      // gD: metres across, measured on the slope, so that nothing is drawn out on the cut face
  float soft_ = .10 * (fb2(vec2(S * .55, d * .8)) - .45) + .030 * (vn2(vec2(S * 1.7 + d * .8, d * 2.6)) - .5);
  k = vec4(mix(1., a.g, mix(.25, 1., c)) * mix(1., b.g, c), mix(b.b, a.b, .4), max(a.a, b.a) , c);
  return -.05 + m + rim * (a.r * mix(.10, .95, c) + b.r * mix(1.25, 2.0, L) * c * sm(-.05, .30, t) + soft_ * sm(.2, .9, t)); }
`
const HEADV = VCOMMON + '\n#define VERT\n' + LINE + BANK
const BV = HEADV + /* glsl */`in vec3 position; in vec4 iA, iB; uniform mat4 uVP; out vec3 vP; out vec2 vS; out vec3 vAl, vRi;
void main() { float s = iA.x + position.x * ${CH.toFixed(1)}, x = iA.y * (${IN.toFixed(2)} + position.y * iA.z); gLod = position.z > 0. ? position.z - 1. : -position.z - 1.; vec4 k; float h = bankH(s, x, k); vec3 p; frame(s, x, p, vAl, vRi); p.z += h - (position.z < 0. ? .10 : 0.);
#ifdef DEPTH
  p.z -= .025;
#endif
  vS = vec2(s, x); p.z -= sunken(p); vP = p; gl_Position = uVP * vec4(p, 1.); }`
const SNOWF = /* glsl */`layout(location = 0) out vec4 o; uniform sampler2D uPlough; uniform float uFineS;
float glint(vec3 p3, vec3 n, vec3 v, float L) { vec2 p = abs(n.z) > .5 ? p3.xy : abs(n.x) > abs(n.y) ? p3.yz : p3.xz; float z = exp2(ceil(log2(max(L, .4) * .0026))), a = 0.; for (int k = 0; k < 2; k++) { vec2 u = p / z + float(k) * 17.3, i = floor(u), f = fract(u) - .5; float r = h1(i), t = h1(i + 53.1); vec3 m = normalize(n * .55 + vec3(h1(i + 9.1) - .5, h1(i + 27.7) - .5, h1(i + 71.3) - .5)); float s = pow(sat(dot(m, normalize(v + uSunDir))), 90.); a += step(.80, r) * s * sm(.42, .12, length(f - (vec2(r * 7. - floor(r * 7.), t) - .5) * .4)); z *= .5; } return a; }
vec3 bump(vec3 n, vec3 p, float h) { vec3 a = dFdx(p), b = dFdy(p), r1 = cross(b, n), r2 = cross(n, a); float d = dot(a, r1); vec3 g = sign(d) * (dFdx(h) * r1 + dFdy(h) * r2); return normalize(abs(d) * n - g + n * 1e-12); }
// snow lit: broad, the wide direction of the surface; wet 0..1 slush; own: light that its own lumps let through
vec4 snowOut(vec3 col, vec3 n, vec3 broad, float ao, float wet, float own) {
  float L = distance(uEye, vP), edge, g = greyAt(vP, edge); vec3 v = normalize(uEye - vP); Surf s; s.col = col; s.rough = mix(.80, .30, wet); s.metal = 0.; s.coat = 0.; s.spec = mix(.16, .55, wet); s.emit = vec3(0.); s.sky = ao; s.bent = broad; s.bounce = .10 * (1. - ao); s.thru = 0.; greySurf(s, g, .31); s.spec = mix(s.spec, .05, g); s.rough = mix(s.rough, .92, g);
  float sh = uShOn > 0. ? shad(uShWorld, uShWorldM, vP + broad * .03 + uSunDir * .05, .00030) : 1.; { vec4 q = shadeAt(vP.xy); float in_ = shIn(vP); sh = min(sh, mix(mix(longSun(q, vP.z), 1., in_), 1., g)); s.sky *= mix(mix(dusk(q, vP.z), 1., .5), 1., g); }
  float hard = sh * own; vec3 c = lightIt(s, vP, n, hard, g); if (g < 1.) { float on = (1. - g) * uDay * (1. - .7 * wet), nl = dot(n, uSunDir), bl = dot(broad, uSunDir), w = sat((bl * .5 + nl * .5 + .38) / 1.38); w = w * w; vec3 sun = uSunCol * .31831 * col, u_ = vec3(lum(uSunCol)) * .31831;
    c += on * sun * sh * max(w * mix(.55, 1., own) - sat(nl) * own, 0.) * vec3(.62, .60, .66);      // what goes into the snow comes out again beside it: edges of shade are soft
    c = mix(c, c * vec3(.87, .95, 1.07), on * (1. - hard) * .5); c += vec3(.055, .095, .150) * u_ * on * ao * (1. - .75 * hard) * (.18 + .62 * pow(1. - sat(dot(n, v)), 2.)) * .5;
    if (L < 40.) c += uSunCol * glint(vP, broad, v, L) * hard * on * sm(40., 10., L) * 1.3; }
  float own_ = 0.; if (min(length((uInv[0] * vec4(vP, 1.)).xyz), length((uInv[1] * vec4(vP, 1.)).xyz)) < 16. && uShOn > 0.) own_ = .02 + .22 * sat(1. - lum(lightIt(s, vP, n, 0., g)) / max(lum(c), 1e-5));
  return done(c, vP, g, edge, own_); }
// grey of the road in the snow. t: metres behind the cut
float speck(vec2 p) { vec2 i = floor(p), f = fract(p) - .5, c = vec2(h1(i + 3.1), h1(i + 8.7)) - .5; float r = h1(i + 21.3); return step(.86, r) * sm(.34, .10, length((f - c * .5) * vec2(1., .6 + r * .6)) + .10 * vn2(p * 5.)); }
vec3 dirty(vec3 c, vec2 q, float t, float grit, float up_, out float wet) { float f = fb2(q * 1.9), f2 = vn2(q * 37.), near = sm(.75, -.05, t + (f - .5) * .7), spl = near * mix(.55, 1., vn2(q * 23.)); c = mix(c, vec3(.42, .41, .40), .40 * spl * mix(.7, 1., up_)); c = mix(c, vec3(.13, .115, .10), sat(grit * mix(.25, 1.6, near)) * sm(.45, .75, vn2(q * 85.) * .6 + vn2(q * 31.) * .4) * .7); c = mix(c, vec3(.10, .092, .085), near * speck(q * 95.) * .7); wet = sm(.10, -.16, t + (f - .5) * .3 + (f2 - .5) * .05); return mix(c, c * vec3(.40, .42, .45), wet * .8); }
`
const BF = COMMON + SHADE + LINE + BANK + /* glsl */`in vec3 vP; in vec2 vS; in vec3 vAl, vRi;
` + SNOWF + /* glsl */`
void main() {
#ifdef DEPTH
  o = vec4(1.); return;
#else
  gX = dFdx(vS); gY = dFdy(vS); { float m = .02; gX = clamp(gX, -m * 20., m * 20.); gY = clamp(gY, -m * 20., m * 20.); } float L = distance(uEye, vP), px = max(length(gX), length(gY)), e = clamp(px * .7, .005, .25); vec4 k, k_; float h = bankH(vS.x, vS.y, k), t = gT; vec2 Q = vec2(vS.x, gD); float hs = bankH(vS.x + e, vS.y, k_), hx = bankH(vS.x, vS.y + e, k_), near = sm(14., 5., L);
  vec2 g_ = vec2(hs - h, hx - h) / e; float up_ = 1.;
  float sl = length(g_); g_ *= min(1., 2.6 / max(sl, 1e-3)); 
  vec3 z_ = normalize(cross(vRi, vAl)), n = normalize(z_ - vAl * g_.x - vRi * g_.y); vec4 kk; vec3 broad; { float E = .16, a = bankH(vS.x + E, vS.y, kk) - bankH(vS.x - E, vS.y, kk), b = bankH(vS.x, vS.y + E, kk) - bankH(vS.x, vS.y - E, kk); broad = normalize(z_ - (vAl * a + vRi * b) / (2. * E)); }
  if (near > 0.) n = bump(n, vP, near * k.w * (.0060 * vn3(vP * 46.) + .0032 * vn3(vP * 118.) + .0014 * vn3(vP * 300.)));
  vec3 ph = vec3(.79); if (near > 0.) { vec3 w = pow(abs(n) + .01, vec3(5.)), a = dFdx(vP) * 2.1, b = dFdy(vP) * 2.1, q = vP * 2.1; w /= w.x + w.y + w.z; ph = textureGrad(uPlough, q.xy, a.xy, b.xy).rgb * w.z; if (w.x > .02) ph += textureGrad(uPlough, q.yz, a.yz, b.yz).rgb * w.x; if (w.y > .02) ph += textureGrad(uPlough, q.xz, a.xz, b.xz).rgb * w.y; n = bump(n, vP, near * k.w * .011 * ph.g); }      // the photo of broken snow, laid on from three sides
  // the lumps' own shade, followed towards the sun through the heights
  float own = 1.; if (L < 32.) { vec3 l = vec3(dot(uSunDir, vAl), dot(uSunDir, vRi), dot(uSunDir, z_)); float r = .010 + .004 * ign(gl_FragCoord.xy), z = h + .003; for (int i = 0; i < 8; i++) { float H = bankH(vS.x + l.x * r, vS.y + l.y * r, k_); own = min(own, sat((z + l.z * r - H) / (r * .10) + .6)); r *= 1.62; } own = mix(1., own, sm(32., 20., L)); }
  float ao = sat(k.x); ao = ao / (1. - .5 * (1. - ao)) * mix(.80, 1., sm(-.15, .35, t)); vec3 col = SNOW * mix(1.02, .90 + .14 * k.y, k.w) * mix(.95, 1.03, fb2(Q * .7)); col *= mix(vec3(1.), clamp(ph * ph / .62, .5, 1.12), near * mix(.12, .42, k.w)); float wet; col = dirty(col, Q, t, k.z * k.w, n.z, wet);
  o = snowOut(col, n, broad, ao, wet, own);
#endif
}`
// lumps
const LV = HEADV + /* glsl */`in vec3 position, normal; in vec4 iA, iB; uniform mat4 uVP; out vec3 vP, vN, vL; out vec4 vK; flat out float vSd;
void main() { gLod = 2.5; vec4 k; float s = iA.x, x = iA.y, h = bankH(s, x, k); vec3 c, al, ri; frame(s, x, c, al, ri); c.z += h + iA.z * iB.w; float a = iB.x, b = iB.y; mat3 A = mat3(cos(a), sin(a), 0., -sin(a), cos(a), 0., 0., 0., 1.), B = mat3(1., 0., 0., 0., cos(b), sin(b), 0., -sin(b), cos(b)); vec3 z = vec3(1., .82, iB.z); mat3 M = A * B; vec3 r = M * (position * z) * iA.z; vL = position * iA.z; vP = c + r; vN = M * normalize(normal / z); vK = vec4(r.z / iA.z, abs(x) - ${TAR.toFixed(2)}, gT, k.x); vSd = iA.w; gl_Position = uVP * vec4(vP, 1.); }`
const LF = COMMON + SHADE + /* glsl */`in vec3 vP, vN, vL; in vec4 vK; flat in float vSd;
` + SNOWF + /* glsl */`
void main() {
#ifdef DEPTH
  o = vec4(1.); return;
#else
  vec3 n0 = normalize(vN), n = n0; float L = distance(uEye, vP), f = sm(12., 3., L), wet; vec3 q = vL * 1. + vSd * 7.; if (f > 0.) n = bump(n, vP, f * (.010 * vn3(q * 42.) + .0045 * vn3(q * 120.) + .0016 * vn3(q * 310.)));
  float ao = mix(.34, 1., sm(-.55, .55, vK.x)) * mix(.8, 1., .5 + .5 * n0.z); vec3 col = SNOW * mix(.90, 1.04, vSd) * mix(.93, 1.04, vn3(q * 30.)); col = dirty(col, vL.xy * 3. + vSd * 40., vK.z + .12 + vSd * .3, .5 * sm(.62, .8, vn3(q * 26.)), n.z, wet); o = snowOut(col, n, normalize(n0 + vec3(0., 0., .25)), ao, wet * .5, 1.);
#endif
}`
// a broken block of snow: a ball cut by flat faces, its edges rounded, a few dents
const block = (det, seed) => { const g = new T.IcosahedronGeometry(1, det), r = dice(seed), P = g.getAttribute('position'), F = Array.from({ length: 15 }, () => { const z = r() * 2 - 1, a = r() * 6.283, q = Math.sqrt(1 - z * z); return [q * Math.cos(a), q * Math.sin(a), z, .50 + r() * .34] }), m = new Map(), key = (x, y, z) => [x, y, z].map(v => Math.round(v * 1e4)).join(), pos = [], ix = []
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = key(x, y, z); if (!m.has(k)) { let s = 0; for (const f of F) { const c = x * f[0] + y * f[1] + z * f[2]; if (c > .02) s += (c / f[3]) ** 22 } const R = Math.min(1.12, s ? s ** (-1 / 22) : 1.12) * (1 + .035 * Math.sin(x * 9 + seed) * Math.cos(y * 11 + seed * 2) + .025 * Math.sin(z * 17 + x * 13)); m.set(k, pos.length / 3); pos.push(x * R, y * R, z * R) } ix.push(m.get(k)) }
  const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); o.setIndex(ix); o.computeVertexNormals(); return o }
// a sheet of one stretch: position.x along 0..1, position.y across 0..1, position.z how coarse its picture may be (+1); below 0: the skirt that closes the joint
const sheet = (na, nc, lod) => { const p = [], ix = [], A = [[0, 1], ...Array.from({ length: na + 1 }, (_, i) => [i / na, 0]), [1, 1]]; for (const [a, k] of A) for (let j = 0; j <= nc; j++) { const u = j / nc; p.push(a, .42 * u + .58 * u ** 2.1, (k ? -1 : 1) * (lod + 1)) } for (let i = 0; i < A.length - 1; i++) for (let j = 0; j < nc; j++) { const a = i * (nc + 1) + j, b = a + nc + 1; ix.push(a, b, a + 1, a + 1, b, b + 1) } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); return g }
export function snow(S, items, line, from, to, tex) {
  const own = { ...line.u, uLump: { value: lumpTex() }, uPlough: { value: tex } }, mk = (v, f, dep) => new T.RawShaderMaterial({ glslVersion: T.GLSL3, defines: { TINT: 3, ...(dep ? { DEPTH: 1 } : {}) }, uniforms: dep ? { ...S.u, ...own, uVP: S.shVP } : { ...S.u, ...own }, vertexShader: v, fragmentShader: f, side: T.DoubleSide }), herds = []
  const banks = []; for (let s = from; s < to; s += CH) for (const q of [-1, 1]) { const w = (q < 0 ? -LEFT : RIGHT) - IN, c = line.at(s + CH / 2, q * (IN + w / 2)); banks.push({ at: c, r: 5.2, a: [s, q, w, 0], b: [0, 0, 0, 0] }) }
  herds.push(new Herd(S, items, [{ g: sheet(230, 92, 1.4), to: 7 }, { g: sheet(110, 48, 2.6), to: 26 }, { g: sheet(40, 22, 4), to: 90 }, { g: sheet(10, 10, 6) }], banks, mk(BV, BF), mk(BV, BF, 1), 3, 1))
  const r = dice(4242), kinds = [0, 1, 2, 3].map(() => []); for (let s = from; s < to; s += .021) for (const q of [-1, 1]) { const u = r(), big = r() < .010, size = big ? .055 + .085 * r() : .0085 + .050 * r() ** 4; let d = u < .5 ? -.02 + .55 * r() ** 1.2 : .1 + (q < 0 ? 1.5 : 1.0) * r() ** 1.3; if (size < .017 && r() < .22) d = -.03 - .45 * r() ** 2.4; if (size >= .015) d = Math.max(d, .11 + size); const x = q * (TAR + d), at = line.at(s, x); at[2] += .15; kinds[Math.floor(r() * 4)].push({ at, r: .3, to: 5 + size * 620, a: [s, x, size, r()], b: [r() * 6.283, r() * 6.283, .62 + r() * .4, d < 0 ? .45 : .1 + .4 * r()] }) }
  const lm = mk(LV, LF), ld = mk(LV, LF, 1); kinds.forEach((L, i) => herds.push(new Herd(S, items, [{ g: block(8, 31 + i * 7), to: 2.2 }, { g: block(3, 31 + i * 7), to: 6 }, { g: block(1, 31 + i * 7), to: 20 }, { g: block(0, 31 + i * 7) }], L, lm, ld, 4, 2)))
  return herds }
