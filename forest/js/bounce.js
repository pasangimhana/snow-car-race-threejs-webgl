// Light that bounces between surfaces, and the dark of corners, worked out from the finished picture and its depth.
// The way of marking 32 slices of the half circle over a point as hidden or free is taken from three.js, examples/jsm/tsl/display/SSGINode.js
// (MIT licence, copyright 2010-2026 three.js authors), itself a port of SSRT3 (MIT licence, copyright 2024 CDRIN), after Therrien, Levesque and Gilet,
// "Screen Space Indirect Lighting with Visibility Bitmask". Rewritten here for WebGL2; both licences are in licences/.
const RAY = /* glsl */`
uniform vec3 uA, uB, uC; uniform vec2 uW, uTan_;      // the ray through a point of the picture, one metre deep: uA + x uB + y uC (worked out in double precision: far down the track the shader's own numbers are too coarse)
vec3 ray(vec2 u) { return normalize(uA + u.x * uB + u.y * uC); }
`
// 1: the picture at half size with the cars' shadow already on the road (rgb), how much of the sun arrives (a)
export const SRC = dev => dev + /* glsl */`
void main() { vec4 c = textureLod(uCol, q, 0.); float z = textureLod(uDep, q, 0.).r, a = 1.; vec3 k = min(c.rgb, vec3(6.)); k *= min(1., 4. / max(max(k.r, max(k.g, k.b)), 1e-4));
  if (z < .99999 && uOnRoad > .5) { if (c.a > .004 && c.a <= .243) { vec3 m = fac(q, c.a); k *= m; a = dot(m, vec3(.2126, .7152, .0722)); } else if (c.a > .4) { vec4 P = uIVP2 * vec4(q * 2. - 1., z * 2. - 1., 1.); vec3 g = P.xyz / P.w + uSunD * .02; a = min(shadS(uShCar, uShCarZ, uShCarM, g, .0055), shadS(uShRed, uShRedZ, uShRedM, g, .0055)); } }
  o = vec4(k, a); }`
// 2: which way each point faces (rgb) and how far it is (a)
export const NOR = H => H + RAY + /* glsl */`
uniform sampler2D uDep; uniform vec2 uRes;
vec3 P(ivec2 i) { ivec2 S = textureSize(uDep, 0); i = clamp(i, ivec2(0), S - 1); vec2 u = (vec2(i) + .5) / vec2(S); return (uA + u.x * uB + u.y * uC) / (uW.x * (texelFetch(uDep, i, 0).r * 2. - 1.) + uW.y); }      // whole pixels only: halfway between two of them the choice flickers from row to row
void main() { o = vec4(0., 0., 1., 900.); if (textureLod(uDep, q, 0.).r > .99985) return; ivec2 i = ivec2(q * vec2(textureSize(uDep, 0)) + .01); vec3 p = P(i), a = P(i + ivec2(1, 0)) - p, a2 = p - P(i - ivec2(1, 0)), b = P(i + ivec2(0, 1)) - p, b2 = p - P(i - ivec2(0, 1));
  ivec2 E = textureSize(uDep, 0) - 1; if (i.x >= E.x || i.x > 0 && dot(a2, a2) < dot(a, a)) a = a2; if (i.y >= E.y || i.y > 0 && dot(b2, b2) < dot(b, b)) b = b2; vec3 n = cross(a, b); float l = length(n); if (!(l > 1e-20)) return; n /= l;      // at the rim there is only one neighbour
  if (dot(n, p) > 0.) n = -n; o = vec4(n, min(length(p), 900.)); }`
// 3: bounced light (rgb), free share of the half sphere within about a metre (a)
export const GI = H => H + RAY + /* glsl */`
uniform sampler2D uSrc, uNor; uniform vec2 uRes; uniform int uSl, uSt; uniform float uOnRoad;
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
float h1(vec2 p) { vec3 a = fract(vec3(p.xyx) * .1031); a += dot(a, a.yzx + 33.33); return fract((a.x + a.y) * a.z); }
float ones(uint i) { i = i - ((i >> 1) & 0x55555555u); i = (i & 0x33333333u) + ((i >> 2) & 0x33333333u); return float((((i + (i >> 4)) & 0x0F0F0F0Fu) * 0x01010101u) >> 24); }
uint span(float a, float b, float j) { float x = min(a, b) * 32., y = max(a, b) * 32.; int i = int(clamp(floor(x + j), 0., 32.)), k = int(clamp(floor(y + j), 0., 32.)) - i; if (k <= 0 || i > 31) return 0u; return (k > 31 ? 0xFFFFFFFFu : ((1u << uint(k)) - 1u)) << uint(i); }
void main() { ivec2 I = ivec2(gl_FragCoord.xy); vec4 N = texelFetch(uNor, I, 0); o = vec4(0., 0., 0., 1.); if (N.w > 160.) return;
  vec3 n = N.xyz, d0 = ray(q), v = -d0, X = normalize(uB), Y = normalize(uC), p = d0 * N.w * .9985, gi = vec3(0.); float turn = ign(gl_FragCoord.xy), off = h1(gl_FragCoord.xy), ao = 0.;
  float R = N.w < 1.3 ? .9 : 3.2, px = clamp(R / (N.w * 2. * uTan_.y) * uRes.y, 6., uRes.y * .42);
  for (int s = 0; s < uSl; s++) { float a = (float(s) + turn) * 3.14159 / float(uSl); vec2 sd = vec2(cos(a), sin(a)); vec3 S = sd.x * X + sd.y * Y, pl = normalize(cross(S, v)), tg = cross(v, pl); float gn = atan(dot(n, tg), dot(n, v)), wn = length(n - pl * dot(n, pl)); uint all = 0u, near = 0u; float j = fract(off + float(s) * .618);
    for (int k = 0; k < 2; k++) { float dir = k == 0 ? 1. : -1.; for (int i = 0; i < uSt; i++) { float f = (float(i) + fract(j + float(k) * .5)) / float(uSt); vec2 u = q + sd * dir * max(f * f * px, float(i) + 1.) / uRes; if (u.x <= 0. || u.y <= 0. || u.x >= 1. || u.y >= 1.) break;
      vec4 M = textureLod(uNor, u, 0.); if (M.w > 160.) continue; vec3 w = ray(u) * M.w - p, b = w - v * (.22 + .02 * M.w); float L = length(w); if (L < 1e-4) continue; vec3 l = w / L;
      float x = (atan(dir * max(dir * dot(w, tg), 0.), dot(w, v)) - gn) / 3.14159, y = (atan(dir * max(dir * dot(b, tg), 1e-5), dot(b, v)) - gn) / 3.14159; x -= dir * .018; y = dir > 0. ? max(x, y) : min(x, y); uint m = span(clamp(x + .5, 0., 1.), clamp(y + .5, 0., 1.), fract(j + .37));
      if (L < 1.25 * (.55 + .9 * off)) near |= m; uint fresh = m & ~all; all |= m; if (fresh == 0u) continue; float c = max(dot(n, l), 0.), t = smoothstep(.0, .3, dot(M.xyz, -l)); gi += textureLod(uSrc, u, 0.).rgb * (ones(fresh) / 32. * c * t * wn); } }
    ao += ones(near) / 32. * wn; }
  if (!(ao >= 0.) || !(gi.r + gi.g + gi.b >= 0.)) return;
  o = vec4(min(gi * 1.5708 / float(uSl), vec3(4.)), 1. - clamp(ao / float(uSl), 0., 1.)); }`
// 4: laid over the full picture. A surface gives back only its own share of the light: its colour is told from how bright it is under the light known to fall on it
export const LAY = dev => dev + RAY + /* glsl */`
uniform sampler2D uGi, uNor, uSrc; uniform vec3 uSH[9], uSunCol; uniform float uDay, uExp, uExpGrey, uGiK;
vec3 irr(vec3 n) { return max(uSH[0] * .282095 + .488603 * (uSH[1] * n.y + uSH[2] * n.z + uSH[3] * n.x) + 1.092548 * (uSH[4] * n.x * n.y + uSH[5] * n.y * n.z + uSH[7] * n.x * n.z) + uSH[6] * .315392 * (3. * n.z * n.z - 1.) + uSH[8] * .546274 * (n.x * n.x - n.y * n.y), 0.); }
void main() { vec4 c = textureLod(uCol, q, 0.); o = c; ivec2 S = textureSize(uGi, 0), I = clamp(ivec2(q * vec2(S)), ivec2(0), S - 1); float z = textureLod(uDep, q, 0.).r; if (z > .99985) return; vec4 P = uIVP2 * vec4(q * 2. - 1., z * 2. - 1., 1.); vec3 g = P.xyz / P.w; float L = length((uA + q.x * uB + q.y * uC) / (uW.x * (z * 2. - 1.) + uW.y)); if (L > 150.) return;
  vec4 N = texelFetch(uNor, I, 0); float best = abs(N.w - L); for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec4 M = texelFetch(uNor, clamp(I + ivec2(x, y), ivec2(0), S - 1), 0); if (abs(M.w - L) < best * .8) best = abs(M.w - L), N = M; }
  vec4 s = vec4(0.); float t = 1e-5; for (int y = -4; y < 5; y++) for (int x = -4; x < 5; x++) { ivec2 J = I + ivec2(x, y); if (J.x < 0 || J.y < 0 || J.x >= S.x || J.y >= S.y) continue; vec4 M = texelFetch(uNor, J, 0); float w = exp(-float(x * x + y * y) * .085 - abs(M.w - L) / (.010 * L + .01)) * (.02 + pow(max(dot(M.xyz, N.xyz), 0.), 12.)); s += texelFetch(uGi, J, 0) * w; t += w; } s /= t; if (t < .002) s = vec4(0., 0., 0., 1.);
  float e, gr = greyAt(g, e), X = mix(uExp, uExpGrey, gr), sun = textureLod(uSrc, q, 0.).a, car = step(.4, c.a), road = step(.004, c.a) * step(c.a, .243); vec3 n = N.xyz, Ea = mix(irr(n) * mix(1., .6, car), vec3(.8), gr) * uDay * .31831, Es = uSunCol * uDay * .31831 * max(dot(n, uSunD), 0.) * mix(1., sun, car) * (1. - gr) + vec3(.6) * gr * uDay * max(n.z, 0.);
  vec3 al = clamp(c.rgb / max((Ea + Es) * X, vec3(1e-4)), 0., .75); float m = max(c.r, max(c.g, c.b)); al = mix(c.rgb / max(m, 1e-4) * min(.5, m * 1.5), al, clamp(uDay, 0., 1.)); al = mix(al, vec3(.55), gr);
  float sh = road > .5 ? (c.a - .02) / .22 : dot(Es, vec3(.2126, .7152, .0722)) / max(dot(Ea + Es, vec3(.2126, .7152, .0722)), 1e-5), lamp = clamp((max(m, 0.) - 1.) / 3., 0., .85), near = mix(.68, 1., smoothstep(1.1, 3., L)), far = smoothstep(150., 80., L);
  float occ = pow(clamp(s.a, 0., 1.), 1.35); occ = mix(1., mix(1., occ, 1. - .8 * clamp(sh, 0., 1.) * uDay), (1. - lamp) * near * far);
  vec3 add = al * s.rgb * uGiK * far * mix(.5, 1., smoothstep(1.1, 3., L)) * mix(mix(.35, 1., car), .9, road) * mix(.3, 1., clamp(uDay, 0., 1.)); if (road > .5) add /= max(sun, .15);
  o = vec4(c.rgb * occ + add, c.a); }`
