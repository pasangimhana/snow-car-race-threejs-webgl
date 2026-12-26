// what lies and stands beside the ridge road: ploughed snow and lumps (roadside_snow.js), guard rail, snow poles and delineators (roadside_rail.js), the few trees (roadside_wood.js, drawn by js/plants.js)
import { picture } from './data.js'; import { FROM, TO } from './ridge_base.js'; import { Line } from './roadside_line.js'; import { snow } from './roadside_snow.js'; import { made } from './roadside_rail.js'
export { wood } from './roadside_wood.js'
const [ZINC, PLOUGH] = await Promise.all(['x_side_zinc', 'x_side_plough'].map(n => picture(n, {}, true)))
export class Roadside {
  constructor(S, L, way, ridge) {
    this.S = S; this.items = []; const line = this.line = new Line(way); this.herds = [...snow(S, this.items, line, FROM + 1, TO - 9, PLOUGH), ...made(S, this.items, line, FROM + 1, TO - 5, ZINC)]
    const was = S.scene.onBeforeRender; S.scene.onBeforeRender = (r, sc, cam, ...x) => { was?.(r, sc, cam, ...x); this.prepare(cam) }      // before each picture: what is near is drawn finer
  }
  prepare(cam) { const shadow = cam.projectionMatrix.elements[15] === 1, k = this.S.full ? 1.6 : 1; for (const h of this.herds) h.prepare(shadow, shadow ? Math.min(k, 1) : k) }
}
