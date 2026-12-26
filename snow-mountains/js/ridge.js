import { pull } from './big.js'
// the mountain the road runs along: heights from art/ridge/shape.py, drawn as nested squares round the lens, each twice as coarse as the one inside it. Where two meet, the finer one takes the shape of the coarser one, so there is no gap and nothing jumps
import * as T from 'three'; import { COMMON } from './glsl.js'; import { SHADE } from './plants.js'; import { LEFT, RIGHT } from './ridge_base.js'; import { UP, LOOK, skins, wide } from './land.js'; import { tufts } from './tufts.js'
const N = 384, CELL = .2, LEVELS = 6, NEAR = 6.4, FAR_ = 17., OUT0 = 780, OUT1 = 1120      // metres: the photographs' width; from where to where the heights go over into the wide map of js/land.js
const LAND = /* glsl */`
uniform sampler2D uN0, uN1; uniform vec4 uB0, uB1; uniform vec2 uS0, uS1;      // the whole mountain and the land by the road: corner, 1 / size
float inner(vec2 p) { vec2 t = (p - uB1.xy) * uB1.zw, d = min(t, 1. - t) / uB1.zw; return sm(1., 11., min(d.x, d.y)); }
vec3 blend3(vec3 n) { vec3 w = abs(n); w = pow(w, vec3(5.)); return w / (w.x + w.y + w.z); }
// the cliff photograph laid on from the east, the north and above. Each side has its own place in it
vec2 fx(vec3 p, float m) { return vec2(p.y, p.z) / m + .13; } vec2 fy(vec3 p, float m) { return vec2(p.x, p.z) / m + vec2(.57, .31); } vec2 fz(vec3 p, float m) { return p.xy / m + vec2(.29, .71); }
`
const V = COMMON.replace('ign(gl_FragCoord.xy)', '0.') + UP + LAND + /* glsl */`
uniform mediump sampler2DArray uSkin; float bulk(vec3 p, vec3 b, float k, float m, float l) { return textureLod(uSkin, vec3(fx(p, m), k), l).z * b.x + textureLod(uSkin, vec3(fy(p, m), k), l).z * b.y + textureLod(uSkin, vec3(fz(p, m), k), l).z * b.z; }
in vec2 position; uniform mat4 uVP; uniform float uCell; uniform highp sampler2D uH0, uH1; out vec3 vP;
float tex_(highp sampler2D s, vec2 p, vec4 b) { ivec2 n = textureSize(s, 0), m = n - 1; vec2 q = (p - b.xy) * b.zw * vec2(n) - .5, f = fract(q); ivec2 a = clamp(ivec2(floor(q)), ivec2(0), m), c = min(a + 1, m); return mix(mix(texelFetch(s, a, 0).x, texelFetch(s, ivec2(c.x, a.y), 0).x, f.x), mix(texelFetch(s, ivec2(a.x, c.y), 0).x, texelFetch(s, c, 0).x, f.x), f.y); }
void main() { float c = uCell; vec2 mid = floor(uEye.xy / (2. * c) + .5) * 2. * c, p = mid + position * c; vec2 e = abs(p - uEye.xy) / c; float k = sm(${(N / 2 - 44).toFixed(1)}, ${(N / 2 - 8).toFixed(1)}, max(e.x, e.y)); p -= mod(position, 2.) * c * k;
  float w = inner(p), h = w >= 1. ? tex_(uH1, p, uB1) : mix(tex_(uH0, p, uB0), w > 0. ? tex_(uH1, p, uB1) : 0., w); vP = vec3(p, h); float L = distance(vP, uEye);
  if (L < 240. && w > 0.) { vec4 q = textureLod(uN1, (p - uB1.xy) * uB1.zw, 0.); if (q.z > .05) { vec3 n = vec3(q.xy * 2. - 1., 0.); n.z = sqrt(max(1. - dot(n.xy, n.xy), .01)); vec3 b = blend3(n); float l = clamp(log2(max(L, 6.) / 6.) + 3.2, 0., 9.), on = sm(.05, .6, q.z) * w; vP += n * ((bulk(vP, b, 1., ${FAR_.toFixed(1)}, l) - .62) * 2.1 * sm(240., 150., L) + (L < 90. ? (bulk(vP, b, 0., ${NEAR}, l) - .58) * .60 * sm(90., 55., L) : 0.)) * on; } }      // the rock stands out as its photographs show it
  float o_ = sm(${OUT0}., ${OUT1}., max(e.x, e.y) * c); if (o_ > 0.) { vP.z = mix(vP.z, high(p), o_); }
  vP.z -= sunken(vP);
  gl_Position = uVP * vec4(vP, 1.); }`
const F = COMMON + SHADE + LAND + LOOK + /* glsl */`
in vec3 vP; layout(location = 0) out vec4 o; uniform sampler2D uSun0, uSun1; vec3 skin(float k, vec2 u) { return texture(uSkin, vec3(u, k)).xyz; }
float glint(vec2 p, vec3 v, float L) { float z = exp2(ceil(log2(max(L, .4) * .0030))), a = 0.; for (int k = 0; k < 2; k++) { vec2 u = p / z + float(k) * 17.3, i = floor(u), f = fract(u) - .5; float r = h1(i), t = h1(i + 53.1); vec3 m = normalize(vec3(h1(i + 9.1) - .5, h1(i + 27.7) - .5, .55)); float s = pow(sat(dot(m, normalize(v + uSunDir))), 90.); a += step(.80, r) * s * sm(.42, .12, length(f - (vec2(r * 7. - floor(r * 7.), t) - .5) * .4)); z *= .5; } return a; }
vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }
void main() {
#ifdef DEPTH
  o = vec4(1.); return;
#else
  vec3 v = normalize(uEye - vP); float L = distance(uEye, vP), w = inner(vP.xy); vec2 t0 = (vP.xy - uB0.xy) * uB0.zw, t1 = (vP.xy - uB1.xy) * uB1.zw; vec4 q = mix(texture(uN0, t0), texture(uN1, t1), w); float sun = mix(texture(uSun0, t0).x, texture(uSun1, t1).x, w);
  vec3 n0 = vec3(q.xy * 2. - 1., 0.); n0.z = sqrt(max(1. - dot(n0.xy, n0.xy), .01)); n0 = normalize(n0); vec3 ng = cross(dFdx(vP), dFdy(vP)); ng *= sign(dot(ng, v)) / max(length(ng), 1e-9); vec3 b = blend3(normalize(n0 + ng * 1.3 * sm(80., 40., L))); float rock = q.z, big = fb2(vP.xy / 37.), mid = fb2(vP.xy / 6.1 + vP.z * .11);
  // rock: a cliff's faces, cracks and overhangs, with the grain of the stone on them
  vec3 col = vec3(0.), nr = n0; float hr = .58, near_ = sm(150., 40., L), hc = .6, L_ = sm(320., 760., L), dark = 1.;
  if (rock > .004 && L_ < 1.) { vec2 ux = fx(vP, ${FAR_.toFixed(1)}), uy = fy(vP, ${FAR_.toFixed(1)}), uz = fz(vP, ${FAR_.toFixed(1)}); vec3 k2 = lin(texture(uTone, ux).rgb) * b.x + lin(texture(uTone, uy).rgb) * b.y + lin(texture(uTone, uz).rgb) * b.z; float k1 = pow(texture(uTone, fx(vP, ${NEAR})).r, 2.2) * b.x + pow(texture(uTone, fy(vP, ${NEAR})).r, 2.2) * b.y + pow(texture(uTone, fz(vP, ${NEAR})).r, 2.2) * b.z;
    vec3 x1 = skin(0., fx(vP, ${NEAR})), y1 = skin(0., fy(vP, ${NEAR})), z1 = skin(0., fz(vP, ${NEAR})), x2 = skin(1., ux), y2 = skin(1., uy), z2 = skin(1., uz); hr = x1.z * b.x + y1.z * b.y + z1.z * b.z; hc = x2.z * b.x + y2.z * b.y + z2.z * b.z;
    vec3 a1 = vec3(0., x1.xy * 2. - 1.) * b.x + vec3(y1.x * 2. - 1., 0., y1.y * 2. - 1.) * b.y + vec3(z1.xy * 2. - 1., 0.) * b.z, a2 = vec3(0., x2.xy * 2. - 1.) * b.x + vec3(y2.x * 2. - 1., 0., y2.y * 2. - 1.) * b.y + vec3(z2.xy * 2. - 1., 0.) * b.z; nr = normalize(n0 + a1 * .60 * near_ + a2 * 1.35);
    dark = sm(.10, .50, hc) * mix(1., sm(.16, .50, hr), .7 * near_); col = vec3(mix(k1, .165, 1. - near_ * .5) * k2.g / .165) * mix(vec3(.80, .92, 1.04), vec3(.92, .97, 1.03), sm(.35, .65, big)) * 1.10; col *= mix(vec3(1.), vec3(1.10, 1., .88), .35 * sat(k2.b * 5.)); col *= mix(.42, 1., dark); hr = mix(hc, hr, .5 * near_); }      // grey limestone, as in the Alps
  // snow lies in the cracks and on every little shelf
  float cover = sm(.28, .62, rock + ((hr - .60) * 1.2 * mix(.6, 1., near_) + (mid - .5) * .7) * sm(0., .12, rock)), shelf = sm(.62, .80, nr.z + (mid - .5) * .30 + (big - .5) * .2) * sm(.985, .8, rock * .9), bare = cover * (1. - .92 * shelf);
  // the crust: the light in its photograph came from where the sun stands here
  vec2 s0 = vec2(-vP.x, vP.y); vec3 f1 = skin(4., s0 / 3.7), f2 = skin(4., s0 / 13.3 + .37), f3 = skin(4., s0.yx * vec2(1., -1.) / 41. + .11); vec2 df = (f1.xy * 2. - 1.) * vec2(-1., 1.) * .55 * sm(90., 20., L) + (f2.xy * 2. - 1.) * vec2(-1., 1.) * .60 + (f3.xy * 2. - 1.) * .30 * sm(30., 120., L); float gr_ = (vn2(vP.xy * 46.) + vn2(vP.xy * 91.) - 1.) * sm(14., 3., L); df += gr_ * vec2(.16, .10);
  vec3 ns = normalize(n0 + vec3(df * mix(1., 1.4, big), 0.)); vec3 sn = SNOW * mix(.84, .68, sm(30., 260., L)) * mix(.90, 1.04, f2.z) * mix(1., .94, sm(.5, .8, mid));
  vec3 n = normalize(mix(ns, nr, bare)); col = mix(sn, col, bare); float snowK = 1. - bare;
  Land w_; if (L_ > 0.) { vec2 wt = wideAt(vP.xy), wd = abs(vP.xy - uEye.xy); vec3 nw = texture(uPn, wt).xyz * 2. - 1.; nw.z = sqrt(max(1. - dot(nw.xy, nw.xy), .01)); float o_ = sm(${OUT0}., ${OUT1}., max(wd.x, wd.y)); w_ = look(vP, normalize(mix(n0, nw, o_)), wt, L); sun = mix(sun, w_.sun, L_); q.w = mix(q.w, w_.sky, L_); n = normalize(mix(n, w_.n, L_)); col = mix(col, w_.col, L_); bare = mix(bare, w_.bare, L_); snowK = mix(snowK, 0., L_); hr = mix(hr, .6, L_); dark = mix(dark, 1., L_); }
  Surf s; s.col = col; s.rough = mix(.80, .88, bare); s.metal = 0.; s.coat = 0.; s.spec = mix(.16, .22, bare); s.emit = vec3(0.); s.sky = mix(q.w, 1., .12) * mix(1., mix(.30, 1., dark), bare); s.bent = n0; s.bounce = .16 * (1. - q.w) + .05 * bare; s.thru = .20 * snowK;
  float edge, g = greyAt(vP, edge); if (uHueFar.y > .5) g = mix(g, 1. - sm(0., .3, uHueFar.x * 1.4 - 2.4 * clamp(-v.z, 0., .42)), sm(110., 260., L));      // near the road the colour comes along it, far away with the hills
  greySurf(s, g, .31); s.spec = mix(s.spec, .05, g); s.rough = mix(s.rough, .92, g); if (g > 0.) { n = normalize(mix(n, n0, g * .55)); n = normalize(mix(n, vec3(0., 0., 1.), g * .5 * sm(80., 400., L))); }
  float in_ = shIn(vP), sh = uShOn > 0. ? shad(uShWorld, uShWorldM, vP + n0 * .10 + uSunDir * .12, .00036) : 1.; sh = min(sh, mix(sun, 1., g)); vec4 cr = shadeAt(vP.xy); s.sky *= mix(mix(dusk(cr, vP.z), 1., .5), 1., g);
  vec3 c = lightIt(s, vP, n, sh, g);
  if (snowK > .01 && g < 1.) { float nv = sat(dot(n, v)), on = snowK * (1. - g) * uDay; c = mix(c, c * vec3(.86, .95, 1.08), on * (1. - sh) * .5); c += vec3(.055, .095, .150) * lum(uSunCol) * .31831 * on * (1. - .75 * sh) * (.18 + .62 * pow(1. - nv, 2.)) * .55; if (L < 45.) c += uSunCol * glint(vP.xy, v, L) * sh * on * sm(45., 12., L) * 1.5; }
  float own_ = 0.; if (min(length((uInv[0] * vec4(vP, 1.)).xyz), length((uInv[1] * vec4(vP, 1.)).xyz)) < 16. && uShOn > 0.) own_ = .02 + .22 * sat(1. - lum(lightIt(s, vP, n, 0., g)) / max(lum(c), 1e-5));
  o = done(c, vP, g, edge, own_);
#endif
}`
let files; export const load = () => files ??= (async () => {      // files it needs, fetched before the page builds the world
  const [j, b, skin, W] = await Promise.all([fetch('data/ridge.json').then(r => r.json()), pull('data/ridge.bin').then(r => r.arrayBuffer()), skins(), wide()]); let at = 0
  for (const m of j.maps) { const n = m.nx * m.ny, u = new Uint16Array(b, at, n), k = (m.hi - m.lo) / 65535; m.h = new Float32Array(n); for (let i = 0; i < n; i++) m.h[i] = m.lo + u[i] * k; at += n * 2; m.n = new Uint8Array(b, at, n * 4); at += n * 4; m.sun = new Uint8Array(b, at, n); at += n }
  j.top = new Uint16Array(b, at, j.shade.n ** 2); return { ...j, skin, W } })()
export class Ridge {
  constructor(S, L, way) {
    this.S = S; this.items = []; const R = this.R = L.ridge, [A, B] = R.maps, tex = (d, m, f, t, near) => { const x = new T.DataTexture(d, m.nx, m.ny, f, t); x.minFilter = near ? T.NearestFilter : T.LinearMipmapLinearFilter; x.magFilter = near ? T.NearestFilter : T.LinearFilter; x.generateMipmaps = !near; x.anisotropy = near ? 1 : 8; x.unpackAlignment = 1; x.needsUpdate = true; return x }, box = m => ({ value: new T.Vector4(m.x0, m.y0, 1 / (m.nx * m.c), 1 / (m.ny * m.c)) })
    { const n = R.shade.n, half = T.DataUtils.toHalfFloat(-900), d = new Uint16Array(n * n * 4); for (let i = 0; i < n * n; i++) { d[i * 4] = R.top[i]; d[i * 4 + 1] = half; d[i * 4 + 3] = half } const x = new T.DataTexture(d, n, n, T.RGBAFormat, T.HalfFloatType); x.minFilter = x.magFilter = T.LinearFilter; x.needsUpdate = true; this.shadeMap = { uShade: { value: x }, uShadeBox: { value: new T.Vector4(R.shade.x0, R.shade.y0, 1 / (n * R.shade.c), 1 / (n * R.shade.c)) } }; S.u.uShade ??= { value: null }; S.u.uShadeBox ??= { value: new T.Vector4() }; this.shadeAgain() }
    const u = { ...S.u, ...this.shadeMap, uH0: { value: tex(A.h, A, T.RedFormat, T.FloatType, true) }, uH1: { value: tex(B.h, B, T.RedFormat, T.FloatType, true) }, uN0: { value: tex(A.n, A, T.RGBAFormat, T.UnsignedByteType) }, uN1: { value: tex(B.n, B, T.RGBAFormat, T.UnsignedByteType) }, uSun0: { value: tex(A.sun, A, T.RedFormat, T.UnsignedByteType) }, uSun1: { value: tex(B.sun, B, T.RedFormat, T.UnsignedByteType) }, uB0: box(A), uB1: box(B), uSkin: { value: R.skin.array }, uTone: { value: R.skin.tone }, ...R.W.u }
    const square = hole => { const p = new Float32Array((N + 1) ** 2 * 2), ix = [], H = N / 2, q = N / 4 - 2; for (let y = 0; y <= N; y++) for (let x = 0; x <= N; x++) { const i = y * (N + 1) + x; p[i * 2] = x - H; p[i * 2 + 1] = y - H; if (x < N && y < N && !(hole && x - H >= -q && x - H < q && y - H >= -q && y - H < q)) (x + y) & 1 ? ix.push(i, i + 1, i + N + 1, i + 1, i + N + 2, i + N + 1) : ix.push(i, i + 1, i + N + 2, i, i + N + 2, i + N + 1) } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 2)); g.setIndex(new T.BufferAttribute(new Uint32Array(ix), 1)); g.boundingSphere = new T.Sphere(new T.Vector3(), 1e5); return g }, full = square(false), ring = square(true)
    for (let k = 0; k < LEVELS; k++) { const cell = { value: CELL * 2 ** k }, mk = dep => new T.RawShaderMaterial({ glslVersion: T.GLSL3, defines: { TINT: 3, ...(dep ? { DEPTH: 1 } : {}) }, uniforms: dep ? { ...u, uCell: cell, uVP: S.shVP } : { ...u, uCell: cell }, vertexShader: V, fragmentShader: F, side: T.DoubleSide }), mat = mk(false), mesh = new T.Mesh(k ? ring : full, mat); mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.renderOrder = 3.5 + k * .05; S.scene.add(mesh); this.items.push({ mesh, mat, dep: k < 2 ? mk(true) : null }) }
    this.items.push(...tufts(S, way, this))
  }
  shadeAgain() { const u = this.S.u; u.uShade.value = this.shadeMap.uShade.value; u.uShadeBox.value = this.shadeMap.uShadeBox.value }      // Plants puts its own map there when it is made
  bare(x, y) { const m = this.R.maps[1], i = Math.floor((x - m.x0) / m.c), j = Math.floor((y - m.y0) / m.c); return i < 0 || j < 0 || i >= m.nx || j >= m.ny ? 0 : m.n[(j * m.nx + i) * 4 + 2] / 255 }      // 1 where bare rock is: no tree or pole can stand there
  z(x, y) {      // the height of the land
    const at = m => { const u = (x - m.x0) / m.c - .5, v = (y - m.y0) / m.c - .5, i = Math.min(Math.max(Math.floor(u), 0), m.nx - 2), j = Math.min(Math.max(Math.floor(v), 0), m.ny - 2), a = Math.min(Math.max(u - i, 0), 1), b = Math.min(Math.max(v - j, 0), 1), k = j * m.nx + i, h = m.h; return (h[k] * (1 - a) + h[k + 1] * a) * (1 - b) + (h[k + m.nx] * (1 - a) + h[k + m.nx + 1] * a) * b }
    const [A, B] = this.R.maps, d = Math.min(x - B.x0, B.x0 + B.nx * B.c - x, y - B.y0, B.y0 + B.ny * B.c - y), t = Math.min(Math.max((d - 1) / 10, 0), 1), w = t * t * (3 - 2 * t); return w >= 1 ? at(B) : w <= 0 ? at(A) : at(A) * (1 - w) + at(B) * w }
}
