# what grows and lies on the wide land: python3 art/alps/cover.py [preview.jpg] (after art/ridge/shape.py) -> data/peaks2.bin, data/peaks2.json
# heights (u16), then woods, metres to the river / 120, metres to the valley road / 120, open sky (u8 x 4), then sun (u8)
import sys, json; sys.path.insert(0, 'art/alps'); sys.path.insert(0, 'art/ridge'); from tools import *; import shape as S, shape2 as V; from scipy.spatial import cKDTree; from scipy.ndimage import gaussian_filter1d
sm, mix, W, C = S.sm, S.mix, V.W, V.C; h = np.load('art/ridge/world2.npy').astype('f8'); rock = np.load('art/ridge/world_rock.npy'); sun = np.load('art/ridge/world_sun.npy'); n = len(h); dx = W / n; X, Y, R, _ = V.where(n); da, d, f = V.valley(X, Y); wide = 150 + 70 * noise(n, 14, 71, 3); g = np.hypot(*np.gradient(blur(h, 1.3), dx)); say('read')
floor = sm(.24, .12, g) * sm(60, 25, h - f); hollow = np.clip((blur(h, 5) - blur(h, 1.2)) / 5., -1.5, 1.5); say('floor', floor.mean())
# the river and the road wind about the middle of the floor
def wander(L, seed, by, side=0): r = np.random.default_rng(seed); o = gaussian_filter1d(r.standard_normal(3000 + 400), 34)[200:-200]; o = o / o.std() * by + side; t = np.gradient(L[:, :2], axis=0); t /= np.linalg.norm(t, axis=1)[:, None]; return L[:, :2] + np.c_[t[:, 1], -t[:, 0]] * o[:, None]
def dist(P): p = np.c_[np.interp(np.linspace(0, len(P) - 1, 60000), np.arange(len(P)), P[:, 0]), np.interp(np.linspace(0, len(P) - 1, 60000), np.arange(len(P)), P[:, 1])]; return cKDTree(p).query(np.c_[X.ravel(), Y.ravel()], workers=5, distance_upper_bound=140)[0].reshape(n, n).clip(0, 120)
riv = np.minimum(dist(wander(V.AX, 3, 34)), dist(wander(V.WX, 4, 34))); lane = wander(V.AX, 5, 26, 95); road = np.minimum(dist(lane), dist(wander(V.WX, 6, 24, -90))); say('river, road')
# woods: from the floor up to a ragged tree line, thinner towards it, none where avalanches come down, none on rock
line = -40 + 95 * noise(n, W / 1300, 81, 4) + 60 * noise(n, W / 240, 82, 4, .7) + 90 * sm(2600, 6000, R) - 45 * hollow; up = sm(75, -70, h - line)
steep = blur(sm(.55, .85, g), 6); lanes = sm(.12, .55, hollow + .30 * noise(n, W / 300, 83, 4)) * sm(.05, .30, steep) * sm(-420, -200, h + 110 * noise(n, W / 500, 84, 3)); glade = sm(.95, 1.2, noise(n, W / 330, 85, 5, .6)) * sm(.80, .55, g); fill = sm(-.75, .55, noise(n, W / 210, 86, 5, .75) + .5 * sm(.15, .4, g) - .5 * sm(-250, 0, h - line))
t = up * (1 - .95 * lanes) * (1 - .97 * glade) * (.12 + .88 * fill) * sm(1.45, 1.05, g) * (1 - sm(.18, .5, rock)); low = sm(.55, .95, noise(n, W / 260, 87, 4, .6)) * .95 + .5 * sm(45, 14, riv) * sm(-.2, .5, noise(n, W / 160, 88, 3)); t = mix(t, low, floor); t *= sm(11, 24, riv) * sm(7, 18, road); say('woods')
# near the ridge road js/roadside_wood.js sets the trees. Above it only a few stand
a = slice(int((C[1] - 1700 - C[1]) / dx + n / 2), int(1700 / dx + n / 2)); b = slice(int(-1700 / dx + n / 2), int(1700 / dx + n / 2)); dr = np.full((n, n), 2000.); q = S.lie(X[a, b], Y[a, b])[0]; dr[a, b] = q; t *= np.where(dr < 0, sm(60, 130, -dr) * mix(1, .75 * sm(.2, .8, noise(n, W / 150, 89, 4)), sm(500, 300, -dr)), sm(75, 150, dr)); t = np.clip(t, 0, 1)
sky = open_(h, dx, 14, 1800.); say('light')
# farms and a village, on flat ground beside the road
r = np.random.default_rng(8); H = []; zz = lambda x, y, A: A[int((y - C[1]) / dx + n / 2), int((x - C[0]) / dx + n / 2)]
def houses(k, m, spread):
    p = lane[k]; w = lane[k + 6] - lane[k - 6]; w /= np.linalg.norm(w); o = np.array([w[1], -w[0]]); c = 0
    for _ in range(m * 14):
        s = r.normal() * spread; e = (13 + 14 * r.random() + abs(r.normal()) * spread * .28) * (1 if r.random() < .55 else -1); x, y = p + w * s + o * e
        if zz(x, y, g) > .14 or zz(x, y, riv) < 26 or zz(x, y, road) < 9 or any(np.hypot(x - i[0], y - i[1]) < 17 for i in H): continue
        H.append([round(float(x), 1), round(float(y), 1), round(float(np.arctan2(w[1], w[0]) + (0 if r.random() < .6 else 1.571) + r.normal() * .12), 2), round(float(.85 + .6 * r.random()), 2)]); c += 1
        if c >= m: break
near = lambda x, y: int(np.argmin(np.hypot(lane[:, 0] - x, lane[:, 1] - y)))
for x, y, m, s in ((1800, 2300, 34, 95), (1330, -500, 26, 80), (1600, 1300, 5, 40), (1400, 500, 4, 40), (2500, 3700, 9, 60), (1300, -1500, 5, 45), (1900, -2900, 12, 70)): houses(near(x, y), m, s)
for x, y, *_ in H: j, i = int((y - C[1]) / dx + n / 2), int((x - C[0]) / dx + n / 2); t[j - 1:j + 2, i - 1:i + 2] *= .1
lo, hi = float(h.min()), float(h.max()); o = open('data/peaks2.bin', 'wb'); o.write(np.round((h - lo) / (hi - lo) * 65535).astype('<u2').tobytes()); o.write(np.round(np.dstack([t, riv / 120, road / 120, np.clip(sky, 0, 1)]) * 255).clip(0, 255).astype('u1').tobytes()); o.write(np.round(np.clip(sun, 0, 1) * 255).astype('u1').tobytes()); json.dump(dict(n=n, w=W, c=C, lo=lo, hi=hi, houses=H), open('data/peaks2.json', 'w')); np.save('art/ridge/world_tree.npy', t.astype('f4')); say('written', o.tell() / 1e6, 'MB, houses', len(H), 'woods', t[R < 5000].mean().round(3), 'trees about', int((t[R < 3100] ** 1).sum() * 100 / 28 + (t[(R > 3100) & (R < 6500)]).sum() * 100 / 58))
if len(sys.argv) > 1: gy, gx = np.gradient(h, dx); l = np.sqrt(gx * gx + gy * gy + 1); c = np.clip(.35 + .75 * (-gx * .7 - gy * .5 + .45) / l, 0, 1)[..., None] * np.ones(3); c = c * (1 - .75 * t[..., None]) + np.array([.05, .10, .06]) * t[..., None] * .7; c[riv < 9] = (.5, .25, .1); c[road < 6] = (.2, .2, .6); cv2.imwrite(sys.argv[1], (c * 255).clip(0, 255).astype('u1')[::-1][512:1536, 512:1536])
