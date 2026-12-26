// the ridge road: what its three parts agree on. js/ridge.js the mountain, js/sea.js sky, sun and the sea of clouds, js/roadside.js what stands and lies beside the road. ?land=old shows the old wood
export const RIDGE = new URLSearchParams(globalThis.location?.search ?? '').get('land') !== 'old'
export const SUN_AZ = -10, SUN_EL = 14, SUN = (a => [Math.cos(a[0]) * Math.cos(a[1]), Math.sin(a[0]) * Math.cos(a[1]), Math.sin(a[1])])([SUN_AZ * Math.PI / 180, SUN_EL * Math.PI / 180])      // degrees from +x towards +y, degrees up: low over the valley on the right
// across the road, metres to the right of its middle: the tar ends at 4.9 either way. js/roadside.js draws the ground from there out to LEFT and RIGHT, js/ridge.js everything beyond (and a little below it, so that no gap shows)
export const TAR = 4.9, LEFT = -9.0, RIGHT = 7.6, RAIL = 5.95
export const CLOUDS = -150      // about how high (world z) the sea of clouds reaches; the road lies between -7 and 7
export const FROM = 0, TO = 1249      // the road's metres
// the height of the tar's edge at metre s, and of the ground where the two parts meet
export const edge = (way, s, side) => way.at(s, side * TAR)[2], seam = (way, s, side) => edge(way, s, side) - .05
// the point s metres along, x to the right
export const spot = (way, s, x) => { const a = way.at(s, x < 0 ? -TAR : TAR), b = way.at(s, x < 0 ? TAR : -TAR), l = Math.hypot(a[0] - b[0], a[1] - b[1]), k = (Math.abs(x) - TAR) / l; return Math.abs(x) <= TAR ? way.at(s, x) : [a[0] + (a[0] - b[0]) * k, a[1] + (a[1] - b[1]) * k, a[2] - .05] }
