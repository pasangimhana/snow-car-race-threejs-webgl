# the body of our 911 as one smooth function of space, from curves traced off the drawings. f < 0 inside. x to the side (only |x| matters), y forward, z up, metres
import numpy as np
from scipy.interpolate import PchipInterpolator as P1, RectBivariateSpline as B2
from scipy.ndimage import gaussian_filter
def curve(*q): a = np.array(sorted(zip(q[::2], q[1::2]))); f = P1(a[:, 0], a[:, 1]); lo, hi = a[0, 0], a[-1, 0]; return lambda t: f(np.clip(t, lo, hi))
def smooth(f, dx=.01, s=(3, 3), lo=None, hi=None):       # a curve made softer
    t = np.arange(lo, hi, dx); v = gaussian_filter(f(t), s[0], mode='nearest'); from scipy.interpolate import CubicSpline as C; g = C(t, v); return lambda q: g(np.clip(q, lo, t[-1]))
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def smax(a, b, k): h = np.maximum(k - np.abs(a - b), 0) / k; return np.maximum(a, b) + h * h * h * k / 6
def smin(a, b, k): return -smax(-a, -b, k)
# ---- top of the lower body: heights along five lines from the middle to the outside
Y = [1.95, 1.86, 1.8, 1.7, 1.6, 1.5, 1.4, 1.3, 1.2, 1.1, 1., .9, .8, .7, .6, .45, .3, 0, -.4, -.8, -1., -1.2, -1.4, -1.6, -1.8, -2., -2.2, -2.32, -2.4, -2.55]
MID = [.315, .355, .387, .432, .472, .508, .542, .573, .606, .640, .670, .700, .725, .744, .752, .752, .74, .72, .72, .72, .72, .72, .73, .735, .737, .738, .748, .765, .772, .775]
CRN = [.29, .333, .365, .412, .470, .543, .606, .655, .681, .694, .698, .696, .691, .686, .682, .680, .682, .688, .694, .700, .708, .722, .732, .730, .712, .684, .655, .640, .632, .62]
Y, MID, CRN = map(np.array, (Y, MID, CRN)); front = sm(.9, 1.5, Y); back = sm(-1., -1.8, Y); LIP = sm(-1.95, -2.3, Y)
rows = np.array([MID, MID - .004, MID * (.62 + .1 * front) + CRN * (.38 - .1 * front) - .012 * front * sm(1.8, 1.5, Y) + LIP * .02, CRN - .016 * front * sm(1.8, 1.5, Y) + (.006 * back), CRN, CRN - .030, CRN - .115])
XK = np.array([0, .25, .48, .62, .745, .86, 1.0]); gx = np.arange(-1.2, 1.2001, .01); gy = np.arange(-2.7, 2.1, .01)
a = P1(Y[::-1], rows[:, ::-1], axis=1)(np.clip(gy, Y[-1], Y[0])); Z = P1(XK, a, axis=0)(np.clip(np.abs(gx), 0, 1.0)); 
gX, gY = np.meshgrid(gx, gy, indexing='ij'); aX = np.abs(gX)
Z -= .030 * sm(.40, .22, aX) * sm(1.32, 1.20, gY) * sm(.74, 1.12, gY)      # the hollow behind the outlet in the bonnet
ZT = B2(gx, gy, gaussian_filter(Z, (2.6, 2.6), mode='nearest'))
# ---- the sides: greatest half width along the car, and how it draws in with height
W = smooth(curve(1.9, .955, 1.3, .957, 1.05, .967, .75, .965, .60, .955, .48, .915, .38, .872, .2, .855, -.3, .852, -.6, .858, -.78, .872, -.95, .912, -1.1, .952, -1.25, .972, -1.6, .974, -1.8, .958, -2., .925, -2.6, .86), s=(3.5, 0), lo=-2.6, hi=1.95)
IN = smooth(curve(-.2, .02, 0, .012, .12, .005, .28, 0, .4, .002, .5, .012, .58, .032, .66, .07, .75, .13, .9, .25), s=(2.5, 0), lo=-.2, hi=1.2)
# ---- nose and tail: how far they reach, by height and by width
NZ = smooth(curve(-.2, 1.80, 0, 1.802, .1, 1.812, .2, 1.835, .28, 1.852, .34, 1.852, .42, 1.83, .6, 1.76), s=(1.6, 0), lo=-.2, hi=1.2)
NX = smooth(lambda x: curve(0, 0, .2, .010, .4, .048, .55, .104, .7, .190, .8, .283, .88, .390, .93, .50, .97, .72, 1.1, 1.1)(np.abs(x)), s=(3, 0), lo=-1.1, hi=1.1)
TZ = smooth(curve(-.2, -2.40, .28, -2.415, .345, -2.42, .385, -2.462, .44, -2.482, .5, -2.482, .555, -2.458, .60, -2.425, .65, -2.385, .69, -2.355, .735, -2.372, .775, -2.392, .9, -2.40), s=(1.1, 0), lo=-.2, hi=1.2)
TX = smooth(lambda x: curve(0, 0, .3, .016, .5, .055, .65, .115, .78, .215, .87, .345, .93, .50, .98, .72, 1.1, 1.1)(np.abs(x)), s=(3, 0), lo=-1.1, hi=1.1)
# ---- the cabin
ROOF = smooth(curve(.95, .635, .80, .70, .66, .768, .5, .838, .35, .900, .2, .959, .05, 1.015, -.05, 1.049, -.13, 1.074, -.22, 1.097, -.32, 1.114, -.45, 1.127, -.6, 1.128, -.8, 1.111, -1., 1.083, -1.2, 1.041, -1.4, .982, -1.6, .911, -1.8, .836, -2., .762, -2.2, .69, -2.6, .55), s=(4, 0), lo=-2.6, hi=1.)
BOW = smooth(curve(1., .36, .4, .35, .1, .27, -.1, .18, -.3, .13, -1., .12, -1.4, .11, -2.2, .10), s=(6, 0), lo=-2.6, hi=1.)
BELT = smooth(curve(1., .70, .35, .705, 0, .703, -.4, .70, -.8, .686, -1., .668, -1.2, .636, -1.4, .596, -1.6, .562, -1.8, .535, -2.2, .50), s=(5, 0), lo=-2.6, hi=1.)
def lower(x, y, z):
    ax = np.abs(x); t = z - ZT.ev(x, y); s = ax - (W(y) - IN(z)); tail = sm(-1.9, -2.3, y) * sm(.80, .55, ax); f = smax(t, s, .115)
    f = smax(f, y - (NZ(z) - NX(x)), .10 + 0 * y); return smax(f, (TZ(z) + TX(x)) - y, .07 - .052 * tail)
def cabin(x, y, z):
    ax = np.abs(x); dz = z - .72; t = (z - (ROOF(y) - BOW(y) * x * x)) * .92; w = BELT(y) - .42 * dz - .36 * np.maximum(dz, 0) ** 2; return np.maximum(smax(t, (ax - w) * .92, .055 + .05 * sm(0, -.4, y)), np.maximum(y - .88, -2.2 - y))
def f(x, y, z): return smin(lower(x, y, z), cabin(x, y, z), .030 + .10 * sm(-.7, -1.5, y))
def grad(x, y, z, e=.002): g = np.stack([f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)], -1) / (2 * e); return g
