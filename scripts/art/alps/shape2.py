# the land round the ridge road, 20 km across, down to the valley floor: python3 art/alps/shape2.py [preview.jpg] -> art/ridge/world.npy (heights, squares of 10 m). art/ridge/shape.py refines the part near the road from it, art/alps/cover.py adds light, forest and what can be seen
# a deep valley runs past the road on its right and away from it to the north-east and to the south-south-east, where the film looks along it. Rivers cut the land down to that valley; near the road the mountain keeps the shape art/ridge/shape.py plans for it
# nothing stands higher over the horizon than the angle in LIMIT: low where the sun is, so that the road is lit
import sys, json; sys.path.insert(0, 'art/ridge'); from tools import *; import shape as S; from scipy.interpolate import PchipInterpolator, CubicSpline; from scipy.spatial import cKDTree; from scipy.ndimage import maximum_filter
W, C, SUN = 20480., (160., 470.), (-10., 14.); sm = S.sm; mix = S.mix
line = lambda P: (lambda P, k: np.stack([CubicSpline(k, P[:, i])(np.linspace(0, k[-1], 3000)) for i in range(P.shape[1])], 1))(*(lambda P: (P, np.r_[0, np.cumsum(np.hypot(*np.diff(P[:, :2], axis=0).T))]))(np.array(P, float)))
# x, y, height of the floor. It winds a little, so that spurs reach in from both sides one behind the other
AX = line([(8200, 10800, -380), (6000, 8000, -470), (4300, 6350, -530), (3250, 4350, -585), (1950, 3000, -630), (1700, 1750, -670), (1370, 700, -700), (1330, -250, -725), (1130, -1200, -745), (1720, -2350, -765), (1950, -3600, -785), (2900, -4900, -800), (3150, -6500, -815), (4300, -8000, -830), (4900, -10800, -845)])
WX = line([(-1500, 10800, -420), (-2100, 6000, -470), (-1650, 2500, -520), (-1900, -800, -560), (-1500, -4200, -600), (-2300, -10800, -640)])
ax, wx = cKDTree(AX[:, :2]), cKDTree(WX[:, :2])
def valley(X, Y): p = np.c_[X.ravel(), Y.ravel()]; (d, i), (e, j) = ax.query(p, workers=5), wx.query(p, workers=5); f = np.where(d < e, AX[i, 2], WX[j, 2]); return d.reshape(X.shape), np.minimum(d, e).reshape(X.shape), f.reshape(X.shape)
def where(n): q = (np.arange(n) + .5) / n - .5; X, Y = np.meshgrid(q * W + C[0], q * W + C[1]); R = np.hypot(X - C[0], Y - C[1]); a = np.degrees(np.arctan2(Y - C[1], X - C[0])); return X, Y, R, np.abs((a - SUN[0] + 180) % 360 - 180)
def build(prev, n, steps, U0, K0, tilt, seed):
    X, Y, R, off = where(n); dx = W / n; da, d, f = valley(X, Y); wide = 150 + 70 * noise(n, 14, 71, 3); bank = f + 10 * sm(.3, 1., d / wide)
    near = np.abs(X - 160) < 1700; near &= np.abs(Y - 470) < 2500; w = np.zeros((n, n)); own = np.zeros((n, n)); ys, xs = np.where(near); a = slice(ys.min(), ys.max() + 1), slice(xs.min(), xs.max() + 1); p, dr, *_ = S.plan(X[a], Y[a]); own[a] = p; w[a] = 1 - sm(420, 980, np.abs(dr))
    U = sm(150, 2600, d) ** .8 * (1 + .5 * np.clip(noise(n, 13, 7, 4), -1.3, 1.6)); base = d < wide * .75; edge = np.zeros((n, n), bool); edge[0] = edge[-1] = True; edge[:, 0] = edge[:, -1] = True; base |= edge
    if prev is None: h = np.where(w > 0, mix(f + 40, own, w), f + 40 + 60 * sm(200, 1500, d) + 14 * noise(n, 40, 11, 4))
    else: h = cv2.resize(prev, (n, n), interpolation=cv2.INTER_CUBIC) + tilt * noise(n, W / 420, seed, 5, .6) * sm(200, 500, d); h = mix(h, own, w * w)
    h = np.where(base, bank, np.maximum(h, bank + 1)).astype('f8'); K = K0 * np.exp(.7 * noise(n, 18, 5, 5, .65) + .3 * noise(n, W / 260, seed + 1, 4, .7)) * mix(1, .10, w); top = np.clip(.80 + .22 * noise(n, 30, 9, 4, .7) + .20 * noise(n, W / 230, seed + 2, 4, .75), .50, 1.7); top = np.maximum(top, w * 1.2)
    A = grow(h, base, U0 * U * (1 - w), K, dx, steps, 1., top, .012 if n < 2000 else .004); say(n, h.max()); return h, A, w, X, Y, R, off, d, f
def tame(h, w, R, off, f, n):      # each massif gets the height it may have
    lim = R * np.tan(np.radians((5.0 + 2.4 * sm(24, 55, off)) * (1 + .26 * np.clip(noise(n, 10, 77, 3), -1.4, 1.1)))); lim = np.maximum(lim, 130 + 90 * noise(n, 12, 78, 3)); m = 320; big = blur(maximum_filter(cv2.resize(h.astype('f4'), (m, m), interpolation=cv2.INTER_AREA), 15), 7); big = cv2.resize(big, (n, n), interpolation=cv2.INTER_CUBIC); return mix(f + (h - f) * np.clip((lim - f) / np.maximum(big - f, 120), .3, 1.5), h, w)
def mend(h, w, n, seed):      # on slopes that were too even the rivers ran side by side along the grid: take those combs out, and give the slope waves of its own
    for k in range(3): a = h - blur(h, 1.1); comb = np.maximum(np.abs(np.roll(a, 1, 0) + np.roll(a, -1, 0) - 2 * a), np.abs(np.roll(a, 1, 1) + np.roll(a, -1, 1) - 2 * a)); m = sm(5.5, 12., blur(np.minimum(comb, 40), 2.5)) * (1 - w); m = np.minimum(blur(m, 2.) * 1.7, 1); say('combs', m.mean()); h = mix(h, blur(h, 3.0), m); h = np.where(m > .02, h + m * (5 if k == 0 else 1) * noise(n, W / 160, seed + k, 4, .6), h)
    return h
if __name__ == '__main__':
    h, A, w, X, Y, R, off, d, f = build(None, 640, 80, 10., .0085, 0, 3); h = tame(h, w, R, off, f, 640); say('tamed', h.max())
    h, A, w, X, Y, R, off, d, f = build(h, 1280, 14, 3., .0040, 14, 21); h = tame(h, w, R, off, f, 1280)
    h = mend(h, w, 1280, 91); h, A, w, X, Y, R, off, d, f = build(h, 2048, 5, 1., .0030, 6, 31); n = 2048; dx = W / n; h = mend(h, w, n, 95); h, A, w, X, Y, R, off, d, f = build(h, 2048, 3, .6, .0030, 5, 41)
    g = np.hypot(*np.gradient(blur(h, 1.2), dx)); st = np.clip((g - .75) / .7, 0, 1) * (1 - w); bed = h + .12 * X + .05 * Y + 30 * noise(n, W / 900, 51, 3); h += st * np.clip(noise(n, W / 480, 61, 4) - .2, 0, 1) * 3.2 * np.sin((bed + 22 * noise(n, W / 300, 62, 4)) / 52 * 6.2832)
    drops(h, np.clip(.8 + .5 * noise(n, W / 130, 41, 4, .7), .15, 1.6) * sm(250, 600, d) * (1 - w), 1500000, 5); say('drops')
    hi = np.degrees(np.arctan2(h, R)); o = R > 1700; print('highest over the horizon: near the sun', hi[(off < 25) & o].max().round(2), 'elsewhere', hi[(off >= 25) & o].max().round(2)); g = np.hypot(*np.gradient(h, dx)); print('slopes', np.degrees(np.arctan(np.percentile(g[(d > 400) & (w < .1)], [10, 50, 90]))).round()); np.save('art/ridge/world.npy', h.astype('f4')); np.save('art/ridge/world_flow.npy', np.log(A / dx ** 2 + 1).astype('f4')); say('written')
    if len(sys.argv) > 1: gy, gx = np.gradient(h, dx); l = np.sqrt(gx * gx + gy * gy + 1); cv2.imwrite(sys.argv[1], (np.clip(.30 + .8 * (-gx * .7 - gy * .5 + .45) / l, 0, 1) * np.clip((h + 1100) / 1500, .25, 1) * 255).astype('u1')[::-1][::2, ::2])
