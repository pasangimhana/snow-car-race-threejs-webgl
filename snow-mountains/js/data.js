import { pull } from './big.js'
// reads the packed files that tools/meshes.py writes: name.json says where each array sits in name.bin
import * as T from 'three'; import { RIDGE, SUN } from './ridge_base.js'; import { dawn } from './glsl.js'
const K = { f32: Float32Array, u32: Uint32Array, u16: Uint16Array, u8: Uint8Array, i8: Int8Array }
const BR = 1, SKY0 = 1.15
export async function pack(name, tick) {
  const [j, b] = await Promise.all([fetch(`data/${name}.json`).then(r => r.json()), pull(`data/${name}.bin`).then(r => r.arrayBuffer())]); tick?.()
  j.get = r => new K[r.t](b, r.o, r.n); return j
}
export function geometry(P, m, names) {
  const g = new T.BufferGeometry(), A = (n, r, norm) => r && g.setAttribute(n, new T.BufferAttribute(P.get(r), r.k, norm))
  A('position', m.pos); A('normal', m.nrm, true); A('acol', m.col, true); A('aprm', m.prm, true); if (m.si) { A('si', m.si); g.attributes.si.gpuType = T.IntType; A('sw', m.sw, true) } A('sky', m.sky, true); A('ord', m.ord); A('uv', m.uv); A('aa', m.a)
  if (m.step === 'hub') { const c = g.attributes.acol = g.attributes.acol.clone(), a = c.array; for (let i = 0; i < a.length; i += 4) if (a[i] === 83 && a[i + 1] === 84 && a[i + 2] === 86 && !a[i + 3]) a[i + 3] = 63; else if (a[i] === 187 && a[i + 1] === 187 && !a[i + 3]) a[i] = a[i + 1] = a[i + 2] = 70 }      // the bare metal covers on the old spokes become carbon like the paddles, their trims dark
  g.setIndex(new T.BufferAttribute(P.get(m.idx), 1)); return g
}
// pictures come at half size in the light version (whole, they take about 0.45 GB of graphics memory) and their copy in ordinary memory is let go once they are on the graphics card
const bit = async (name, flip, full) => {
  const o = { imageOrientation: flip ? 'flipY' : 'from-image', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }, r = await fetch(`tex/${name}.webp`); if (!r.ok) throw new Error(`picture missing: ${name}`); const i = await createImageBitmap(await r.blob(), o); if (full || Math.max(i.width, i.height) <= 1024) return i
  const h = await createImageBitmap(i, { premultiplyAlpha: 'none', colorSpaceConversion: 'none', resizeWidth: i.width >> 1, resizeHeight: i.height >> 1, resizeQuality: 'high' }); i.close(); return h
}
const put = (t, image, free) => { t.dispose(); t.image = image; t.needsUpdate = true; t.onUpdate = () => { free(); t.onUpdate = null } }
export async function picture(name, o = {}, full) {
  const t = new T.Texture(), size = async full => { const i = await bit(name, o.flip ?? true, full); put(t, i, () => i.close()) }
  t.colorSpace = T.NoColorSpace; t.wrapS = t.wrapT = o.clamp ? T.ClampToEdgeWrapping : T.RepeatWrapping; t.anisotropy = 16; t.flipY = false; t.userData.size = size; await size(full); return t
}
const half = (a, w, h) => { const { fromHalfFloat: F, toHalfFloat: H } = T.DataUtils, W = w >> 1, o = new Uint16Array(W * (h >> 1) * 4); for (let y = 0, k = 0; y < h >> 1; y++) for (let x = 0; x < W; x++) for (let c = 0; c < 4; c++, k++) { const i = 4 * (2 * y * w + 2 * x) + c; o[k] = H((F(a[i]) + F(a[i + 4]) + F(a[i + 4 * w]) + F(a[i + 4 * w + 4])) / 4) } return o }
// a sky picture: across the compass, up by the square root of the height; row 0 is the top
export async function sky(name, w, h, info, tick, full, turn = 0) {      // turn: degrees the whole sky is turned to the left
  if (turn) { const c = Math.cos(turn * Math.PI / 180), s = Math.sin(turn * Math.PI / 180), [x, y, z] = info.sun; info = { ...info, sun: [x * c - y * s, x * s + y * c, z] } } const by = ((Math.round(turn / 360 * w) % w) + w) % w * 4
  const round = a => { if (by) for (let y = 0; y < h; y++) { const r = a.slice(y * w * 4, (y + 1) * w * 4); a.set(r.subarray(0, w * 4 - by), y * w * 4 + by); a.set(r.subarray(w * 4 - by), y * w * 4) } return a }, read = async () => !turn ? null : round(new Uint16Array(await pull(`data/${name}.f16`).then(r => r.arrayBuffer()))), a = await read(); tick?.()
  const t = new T.DataTexture(null, 1, 1, T.RGBAFormat, T.HalfFloatType), set = (a, full) => { const i = full ? { data: a, width: w, height: h } : { data: half(a, w, h), width: w >> 1, height: h >> 1 }; put(t, i, () => i.data = null) }; t.wrapS = T.RepeatWrapping; t.wrapT = T.ClampToEdgeWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.userData.size = async full => { if (turn) set(await read(), full) }; let cl = null; if (turn) set(a, full); else { cl = new Uint8Array(await fetch(RIDGE ? 'data/clouds2.bin' : 'data/clouds.bin').then(r => r.arrayBuffer())); w = 6144; h = 1536; t.type = T.UnsignedByteType; put(t, { data: cl, width: w, height: h }, () => {}); tick?.() }      // by day: the clouds of art/sky/clouds.py, root of the light and how much blue shows between them
  if (!turn) { const a = 36 * Math.PI / 180, e = 27 * Math.PI / 180; info = { ...info, sun: [Math.cos(a) * Math.cos(e), Math.sin(a) * Math.cos(e), Math.sin(e)], sun_irradiance: [11.2, 10.3, 8.9].map(x => x * BR), fog: info.fog * .30, air: [[.32, .52, .95], [.5, .55, .6], [.6, .55, .5]].map(v => v.map(x => x * BR)) } } const ridge = RIDGE && !turn; if (ridge) info = { ...info, sun: SUN, sun_irradiance: [5.6, 5.05, 4.25], fog: .00016 }      // the ridge road in winter: the sun comes through thin cloud, soft and nearly white, and the sky counts for more; the light from below is a valley of snow and dark forest
  const F = T.DataUtils.fromHalfFloat, sun = info.sun, low = ridge ? [.46, .49, .53] : (turn ? [.42, .45, .50] : [.47, .49, .52]).map((x, i) => x * (info.sky_irradiance[i] + info.sun_irradiance[i] * sun[2])), sh = Array.from({ length: 9 }, () => [0, 0, 0]), n = 4000, mid = [0, 0, 0]
  for (let i = 0; i < n; i++) {       // the light of the whole sky as nine numbers per colour
    const z = 1 - 2 * (i + .5) / n, f = i * 2.399963, r = Math.sqrt(1 - z * z), x = r * Math.cos(f), y = r * Math.sin(f); let c = low
    if (z > 0) { const u = ((Math.atan2(y, x) / 6.2831853) + 1) % 1, v = Math.max(Math.sqrt(Math.asin(z) / 1.5707963), .04), k = 4 * (Math.min(h - 1, Math.floor((1 - v) * h)) * w + Math.min(w - 1, Math.floor(u * w))); if (turn) c = [Math.min(F(a[k]), 2.5), Math.min(F(a[k + 1]), 2.5), Math.min(F(a[k + 2]), 2.5)]; else if (ridge) c = dawn([x, y, z], sun).map((v, j) => Math.min((v * cl[k + 3] / 255 + 2.5 * (cl[k + j] / 255) ** 2) * SKY0, 2.5)); else { const t = Math.min(1, Math.sqrt(z) / .62), q = t * t * (3 - 2 * t); c = [[.52, .085], [.64, .165], [.84, .40]].map(([p, r]) => (p + (r - p) * q) * SKY0 * 1.05); const l = .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; c = c.map((v, j) => Math.min(((v * .66 + l * .34) * .92) * cl[k + 3] / 255 + 2.5 * (cl[k + j] / 255) ** 2 * SKY0, 2.5)) } }
    const B = [.282095, .488603 * y, .488603 * z, .488603 * x, 1.092548 * x * y, 1.092548 * y * z, .315392 * (3 * z * z - 1), 1.092548 * x * z, .546274 * (x * x - y * y)], q = [3.141593, 2.094395, 2.094395, 2.094395, .785398, .785398, .785398, .785398, .785398]
    for (let k = 0; k < 9; k++) for (let j = 0; j < 3; j++) sh[k][j] += c[j] * B[k] * q[k] * 12.56637 / n
  }
  return { tex: t, sh, low, info }
}
