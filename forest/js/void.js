// the empty dark: a floor that stands still in the world while the car runs over it, with painted lines and bars of light to tell the speed, and a ramp at its end
import * as T from 'three'; import { COMMON } from './glsl.js'; import { DECK, RAMP, deck } from './start.js'
const V = `precision highp float; precision highp int; in vec3 position; uniform mat4 uAt, uVP; uniform float uUp; out vec3 vP, vR; void main() { vR = position; vP = (uAt * vec4(position + vec3(0., 0., uUp), 1.)).xyz; gl_Position = uVP * vec4(vP, 1.); }`
const F = COMMON + `
in vec3 vP, vR; uniform float uFloor, uRun, uCarY, uStart; uniform vec3 uKey; layout(location = 0) out vec4 o;
void main() {
  vec2 r = vec2(vR.x, vR.y - uCarY); r.y *= mix(1., .42, uRun); float k = sm(7.5, 2., length(r)) * uFloor; float far = sm(60., 12., abs(vR.y - uCarY)) * sm(9., 5., abs(vR.x)) * uRun * uFloor; if (max(k, max(far, uRun * uFloor * step(abs(vR.x), 9.5) * step(abs(vR.y - uCarY), 46.))) < .002) discard;
  vec3 l = uKey - vP; float d = length(l), sh = shadS(uShCar, uShCarZ, uShCarM, vP, .014); float grain = mix(.75, 1.25, vn2(vR.xy * vec2(3., 1.1))) * mix(.85, 1.15, vn2(vR.xy * 21.));
  float y = vR.y - uStart, on = sm(0., .3, y), w = max(fwidth(vR.x), .004), line = sm(.07 + w, .07 - w * .5, abs(abs(vR.x) - 2.55)) * on + sm(.05 + w, .05 - w * .5, abs(vR.x - 1.65) - 9.) * 0.; float bar = exp(-pow((fract(y / 11.) - .5) * 11., 2.) * 1.6) * on;
  vec3 alb = mix(vec3(.030, .032, .036) * grain, vec3(.42), line * .8), c = alb * .31831 * (l.z / d) * vec3(1., .93, .84) * 303. * uAmb * 40. / (d * d) * mix(.12, 1., sh) * k; c += .0016 * vec3(.8, .9, 1.) * uAmb * 160. * k;
  c += (alb * 2.2 + .012 * grain) * vec3(.72, .86, 1.) * bar * uAmb * 34. * far * mix(.10, 1., sh) + alb * line * uAmb * 24. * far; c *= mix(1., under(vP), .85 * uRun); float cov = min(max(k, far), 1.) * mix(1., uFloor, step(uFloor, .999)); cov = max(cov, sm(9.5, 8.5, abs(vR.x)) * sm(46., 30., abs(vR.y - uCarY)) * uRun * uFloor); o = vec4(c * uExp, cov);
}`
export class Floor {
  constructor(S, scene) {
    const g = new T.PlaneGeometry(24, 220, 1, 440); g.translate(0, -110, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, deck(p.getY(i))); g.deleteAttribute('uv'); g.deleteAttribute('normal'); this.at = new T.Matrix4()
    this.u = { uAt: { value: this.at }, uUp: { value: 0 }, uFloor: S.floor, uRun: { value: 0 }, uCarY: { value: 0 }, uStart: { value: 0 }, uKey: S.key }; this.mesh = new T.Mesh(g, new T.RawShaderMaterial({ glslVersion: T.GLSL3, uniforms: { ...S.u, ...this.u }, vertexShader: V, fragmentShader: F, side: T.DoubleSide, transparent: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.ZeroFactor }))
    this.mesh.frustumCulled = false; this.mesh.matrixAutoUpdate = false; this.mesh.renderOrder = 8; this.mesh.visible = false; scene.add(this.mesh)
  }
}
