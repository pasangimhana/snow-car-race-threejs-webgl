# the ridge the road runs along: python3 art/ridge/shape.py [folder for preview pictures] -> data/ridge.bin, data/ridge.json. First art/alps/shape2.py makes the wide land this one is cut out of; afterwards art/alps/cover.py
# a mountain left of the road, a drop right of it: rivers cut it a little, rock breaks into ledges and blocks, snow lies on everything that is not too steep. The road's bed is exact.
# two maps: the whole mountain in squares of 2 m, and the land beside the road in squares of half a metre. Each: height (u16), then normal x, normal y, bare rock, open sky (u8 x 4), then sun (u8)
import sys, json; sys.path.insert(0, 'art/ridge'); from tools import *; import road as R; from scipy.spatial import cKDTree; from scipy.ndimage import gaussian_filter1d, map_coordinates
C = (160., 470.); WW = 3072.; AZ, EL = np.radians(-10), np.radians(14); sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); mix = lambda a, b, k: a + (b - a) * k
smin = lambda a, b, k: (lambda t: mix(b, a, t) - k * t * (1 - t))(np.clip(.5 + .5 * (b - a) / k, 0, 1))
# the road's line, carried on as a snowed-in shelf beyond both ends
M, W, s = R.M, R.W, R.s; dirs = np.c_[-W[:, 1], W[:, 0]]; le, ri = R.spot(R.LEFT), R.spot(R.RIGHT)
def on(p, z, a, turn, slope, n=1300):      # turn: degrees for each half metre
    o = []; p = p.copy(); a = np.arctan2(a[1], a[0])
    for k in range(n): a += np.radians(turn(k)); p = p + np.array([np.cos(a), np.sin(a)]) * .5; z += slope * .5; o.append([p[0], p[1], z, a])
    return np.array(o)
N_ = on(M[-1][:2], 0, dirs[-1], lambda k: .19 if k < 420 else -.05, -.03); S_ = on(M[0][:2], 0, -dirs[0], lambda k: -.16 if k < 420 else .06, -.03)[::-1]
way = lambda a, sg: np.c_[np.sin(a), -np.cos(a)] * sg
P = np.r_[S_[:, :2], M[:, :2], N_[:, :2]]; T = np.r_[way(S_[:, 3], -1), W, way(N_[:, 3], 1)]; Zl = np.r_[S_[:, 2] + le[0, 2], le[:, 2], N_[:, 2] + le[-1, 2]]; Zr = np.r_[S_[:, 2] + ri[0, 2], ri[:, 2], N_[:, 2] + ri[-1, 2]]; Q = np.r_[np.arange(-len(S_), 0) * .5, s, s[-1] + .5 + np.arange(len(N_)) * .5]; tree = cKDTree(P)
Ps = gaussian_filter1d(P, 200, axis=0); ds = np.gradient(Ps, axis=0); ds /= np.linalg.norm(ds, axis=1)[:, None]; Ts = np.c_[ds[:, 1], -ds[:, 0]]; Zs = gaussian_filter1d(.5 * (Zl + Zr), 200); trees = cKDTree(Ps)      # the same line without its bends: far slopes follow this one
def near(t, P, T, X, Y): v = np.c_[X.ravel(), Y.ravel()]; d, i = t.query(v, workers=5); e = ((v - P[i]) * T[i]).sum(1); return np.where(e < 0, -d, d).reshape(X.shape), i.reshape(X.shape)
def lie(X, Y): d, i = near(tree, P, T, X, Y); return d, Q[i], Zl[i], Zr[i]
def nz(X, Y, m, seed, oct=5, gain=.5, n=1024, size=4096.): a = noise(n, size / m, seed, oct, gain).astype('f4'); return cv2.remap(a, ((X - C[0]) / size * n + n / 2).astype('f4'), ((Y - C[1]) / size * n + n / 2).astype('f4'), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)      # waves of m metres, tied to the land
def fine(X, Y, m, seed, oct=4, gain=.5):      # the same for small waves (it repeats every 500 waves)
    o = 0; a = 1.; t = 0
    for k in range(oct): g = np.random.default_rng(seed + k).standard_normal((512, 512)).astype('f4'); c, q = np.cos(k * 1.1 + .4), np.sin(k * 1.1 + .4); u, v = (X * c - Y * q) / (m / 2 ** k), (X * q + Y * c) / (m / 2 ** k); o = o + a * cv2.remap(g, np.mod(u, 508).astype('f4') + 1, np.mod(v, 508).astype('f4') + 1, cv2.INTER_CUBIC); t += a * a; a *= gain
    return o / np.sqrt(t)
def blocks(X, Y, m, seed):      # rock broken into blocks about m metres wide: one number for each block
    r = np.random.default_rng(seed); x0, y0 = X.min() - m, Y.min() - m; nx, ny = int((X.max() - x0) / m) + 3, int((Y.max() - y0) / m) + 3; i, j = np.meshgrid(np.arange(nx), np.arange(ny)); p = np.c_[(x0 + (i + r.random(i.shape)) * m).ravel(), (y0 + (j + r.random(i.shape)) * m).ravel()]; return r.standard_normal(len(p))[cKDTree(p).query(np.c_[X.ravel(), Y.ravel()], workers=5)[1]].reshape(X.shape)
def grid(nx, ny, x0, y0, dx): return np.meshgrid(x0 + (np.arange(nx) + .5) * dx, y0 + (np.arange(ny) + .5) * dx)
# ---- the plan: a crest west of the road, slopes down to the road, the drop beyond it
crest = np.array([(-600, -700, -40), (-440, -420, 130), (-320, -130, 205), (-285, 130, 185), (-222, 330, 240), (-140, 520, 305), (-128, 700, 215), (-84, 880, 210), (0, 1050, 275), (-70, 1190, 190), (-260, 1240, 90), (-460, 1250, -60)], float)
u = np.linspace(0, 1, 900); k = np.linspace(0, 1, len(crest)); from scipy.interpolate import PchipInterpolator; cr = PchipInterpolator(k, crest)(u); ctree = cKDTree(cr[:, :2])
def plan(X, Y):
    d, q, zl, zr = lie(X, Y); a, i = near(trees, Ps, Ts, X, Y); zs = Zs[i]; t = -d + R.LEFT; u = d - R.RIGHT; wx, wy = X + 34 * nz(X, Y, 260, 31, 4), Y + 34 * nz(X, Y, 260, 32, 4); dc, ic = ctree.query(np.c_[wx.ravel(), wy.ravel()], workers=5); dc = dc.reshape(X.shape); hc = cr[ic, 2].reshape(X.shape); ridge = hc - .66 * (np.sqrt(dc * dc + 400) - 20)
    prof = lambda t, a: a * np.maximum(t - 1.6, 0) + .10 * np.clip(t, 0, 1.6); ts = np.maximum(-a + R.LEFT, 0); tt = mix(np.maximum(t, 0), ts, .65 * sm(12, 110, t)); up = zl + prof(tt, .50 + .10 * nz(X, Y, 210, 6, 3)) + 20 * nz(X, Y, 170, 3, 4) * sm(14, 120, t); up = smin(up, np.maximum(ridge + 14 * nz(X, Y, 120, 7, 4), zl + .30 * tt * sm(430, 230, tt) - 400 * sm(300, 700, tt)), np.clip(.22 * (t - 4), .05, 40))
    us = np.maximum(a - R.RIGHT, 0); uu = mix(np.maximum(u, 0), us, .6 * sm(12, 120, u)); dn = zr - prof(uu, .62 + .07 * nz(X, Y, 180, 8, 3)) + 22 * nz(X, Y, 200, 4, 4) * sm(10, 140, u) + 7 * nz(X, Y, 55, 5, 3) * sm(4, 40, u)
    return np.where(d < 0, up, dn), d, q, zl, zr
bedded = lambda d, q: (d > R.LEFT) & (d < R.RIGHT)
def ledge(h, w, tread):      # stairs: treads that lean back, and steep faces between them
    i = np.floor(h); f = h - i; return i + np.where(f < 1 - w, f / (1 - w) * tread, tread + (f - 1 + w) / w * (1 - tread))
def cells(X, Y, m, seed):      # the same, and three numbers for each block
    r = np.random.default_rng(seed); x0, y0 = X.min() - m, Y.min() - m; nx, ny = int((X.max() - x0) / m) + 3, int((Y.max() - y0) / m) + 3; i, j = np.meshgrid(np.arange(nx), np.arange(ny)); p = np.c_[(x0 + (i + r.random(i.shape)) * m).ravel(), (y0 + (j + r.random(i.shape)) * m).ravel()]; k = cKDTree(p).query(np.c_[X.ravel(), Y.ravel()], workers=5)[1]; return [r.random(len(p))[k].reshape(X.shape) for _ in range(3)]
def rocky(h, X, Y, dx, d, m, big, small):      # rock comes through where m is high: every buttress has ledges of its own height, so that they never run on like the lines of a map
    t = np.where(d < 0, -d + R.LEFT, d - R.RIGHT); m = m * sm(1.0, 5.0, t); w1, w2 = big * .45 * fine(X, Y, big * 2.4, 41, 3), big * .45 * fine(X, Y, big * 2.4, 42, 3); gy, gx = np.gradient(blur(h, 2.5 / dx), dx); g = np.hypot(gx, gy); a = h + m * big * (.26 + .28 * fine(X, Y, big * 3.1, 45, 3)); rib = big * .55 * (np.abs(fine(X, Y, big * 1.5, 46, 2)) - .8) * m + .30 * big * fine(X, Y, big * .8, 48, 3); part = np.clip(.40 * g - .02, .13, .52)
    for P, wide, sd, k in ((big, 2.1, 51, .95), (big * .42, 1.5, 52, .45)) + (((small, 1.0, 53, .75),) if small else ()):
        f0, f1, f2 = cells(X + w1 * min(1, P / big + .25), Y + w2 * min(1, P / big + .25), P * wide, sd); p = P * (.65 + 1.1 * f0 * f0); dip = (f1 - .5) * .34 * X + (f2 - .5) * .34 * Y; b = ledge((a + dip + rib) / p + f1 * 7, part * (.8 + .5 * f2), .30 - .25 * part); a = mix(a, (b - f1 * 7) * p - dip - rib + .10 * P * (f2 - .5), m * k)
    low = h - np.clip(.4 + .11 * t, .4, 6); a = np.where(m > 0, -smin(-a, -low, .8), a); k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * int(round(big * .15 / dx)) + 1,) * 2); r = (a - h).astype('f4'); return h + cv2.morphologyEx(cv2.morphologyEx(r, cv2.MORPH_OPEN, k), cv2.MORPH_CLOSE, k)      # no thin pillars, no cracks a man could not stand in
         # ledges build up, they do not dig ditches beside the road
def snowed(r, dx, d, deep, wide):      # snow lies where it can: thick and smooth on treads, none on faces, and it rounds what it covers
    b = blur(r, .7 / dx if dx < 1 else .6); gy, gx = np.gradient(b, dx); g = np.hypot(gx, gy); k = 1 - sm(.92, 1.32, g); k = blur(k, .45 / dx if dx < 1 else .5); w = k + 1e-4; soft = blur(r * w, wide / dx) / blur(w, wide / dx); n = mix(r, soft + deep * k, sm(.25, .8, k)); return n, 1 - sm(.30, .75, k)
def fall(h, d, zr): u = d - R.RIGHT; return np.where(u > 0, smin(h, zr - .30 * u + 900 * sm(300, 900, u), np.clip(.5 * u, .05, 2.)), h)      # the valley side never stands up in front of the view
def finish(h, d, q, zl, zr):      # the bed: the seams are exact, and between them the land dives under the road
    t = np.where(d < 0, -d + R.LEFT, d - R.RIGHT); z = np.where(d < 0, zl, zr); under = z - .02 - .5 * np.clip(-t - .5, 0, 5); return np.where(t < 0, under, mix(z + (.10 if 0 else .06) * t, h, sm(.4, 4.5, t)))
def out(h, dx, name):
    gy, gx = np.gradient(h, dx); l = np.sqrt(gx * gx + gy * gy + 1); return gx / -l, gy / -l
def look(h, dx, rock, sun, sky, f, x0=None):
    nx, ny = out(h, dx, ''); nz_ = np.sqrt(1 - nx * nx - ny * ny); li = np.clip((nx * np.cos(AZ) + ny * np.sin(AZ)) * np.cos(EL) + nz_ * np.sin(EL), 0, 1) * sun; c = mix(np.array([.95, .92, .90]), np.array([.22, .32, .42]), rock[..., None]); a = c * (li[..., None] * np.array([.75, .95, 1.15]) + sky[..., None] * np.array([.42, .34, .28])); cv2.imwrite(f, (np.clip(a, 0, 1) ** .6 * 255).astype('u1')[::-1])
if __name__ == '__main__':
    pic = sys.argv[1] if len(sys.argv) > 1 else None
    # ---- the whole mountain
    n = 768; dx = WW / n; X, Y = grid(n, n, C[0] - WW / 2, C[1] - WW / 2, dx); h, d, q, zl, zr = plan(X, Y); say('plan', h.max())
    sys.path.insert(0, 'art/alps'); import shape2 as V; world = np.load('art/ridge/world.npy'); wn = len(world); wide = lambda X, Y: cv2.remap(world, (((X - C[0]) / V.W + .5) * wn - .5).astype('f4'), (((Y - C[1]) / V.W + .5) * wn - .5).astype('f4'), cv2.INTER_CUBIC).astype('f8'); rim = lambda X, Y: WW / 2 - np.maximum(np.abs(X - C[0]), np.abs(Y - C[1])); _, dv, fv = V.valley(X, Y); far = sm(80, 260, np.abs(d)); h = mix(h, wide(X, Y), far); low = (h < fv + 16) | (dv < 90)
    def rivers(h, X, Y, d, q, zl, zr, dx, steps, K, creep):
        bed = bedded(d, q); h = np.where(bed, np.where(d < 0, zl, zr), h); base = low | bed; base[0] = base[-1] = True; base[:, 0] = base[:, -1] = True; top = np.clip(1.15 + .4 * nz(X, Y, 150, 12, 4, .7), .7, 2.2); k = K * np.exp(.8 * nz(X, Y, 190, 11, 5, .6)); h = h.astype('f8').copy(); h0 = h.copy(); grow(h, base, np.zeros(h.shape), k, dx, steps, 1., top, creep); return mix(h0, h, sm(6, 70, np.abs(d) - 8) * sm(0, 200, rim(X, Y)))
    h += 7 * nz(X, Y, 70, 22, 4, .6) * sm(20, 110, np.abs(d)) * sm(10, 60, h - fv); h = rivers(h, X, Y, d, q, zl, zr, dx, 4, .0045, .08); h = mix(h, blur(h, 1.), .7); say('rivers', h.max())
    n = 1536; dx = WW / n; X, Y = grid(n, n, C[0] - WW / 2, C[1] - WW / 2, dx); h = cv2.resize(h, (n, n), interpolation=cv2.INTER_CUBIC); d, q, zl, zr = lie(X, Y); _, dv, fv = V.valley(X, Y); up_ = sm(8, 50, h - fv) * sm(60, 160, dv); h += 2.6 * nz(X, Y, 44, 21, 4, .6, 2048) * sm(20, 90, np.abs(d)) * up_; h = mix(h, blur(h, 1.6), sm(6, 12, np.abs(d))); say('finer', h.max()); smooth = h.copy(); steepness = lambda h, dx, s: (lambda g: np.hypot(*g))(np.gradient(blur(h, s / dx), dx))
    high = sm(60, 190, h); side = np.where(d < 0, 1., .8); patch = nz(X, Y, 95, 61, 4, .55, 2048); side = side * mix(1., .25, sm(90, 260, d)); m = np.maximum(sm(.45, .85, patch + .9 * high) * side, sm(.72, .98, steepness(h, dx, 5.)) * mix(1., .8, sm(90, 260, d))) * up_ * sm(5, 120, rim(X, Y))
    H = rocky(h, X, Y, dx, d, m, 17., 0); H += .9 * m * fine(X, Y, 9, 47, 2); H, rk = snowed(H, dx, d, .5, 5.); H = finish(fall(H, d, zr), d, q, zl, zr); H = mix(wide(X, Y), H, sm(6, 110, rim(X, Y))); say('whole', H.max())
    # ---- beside the road
    e = .5; bx = (-120., -160., 1040, 2520); x, y = grid(bx[2], bx[3], bx[0], bx[1], e); up = lambda a, i=cv2.INTER_CUBIC: cv2.remap(a.astype('f4'), ((x - C[0] + WW / 2) / dx - .5).astype('f4'), ((y - C[1] + WW / 2) / dx - .5).astype('f4'), i); d2, q2, zl2, zr2 = lie(x, y); t = np.where(d2 < 0, -d2 + R.LEFT, d2 - R.RIGHT)
    base = blur(up(smooth), 3.); p0, *_ = plan(x, y); base = mix(p0, base, sm(6, 30, t)) + (.75 * fine(x, y, 12, 71, 3) + .22 * np.abs(fine(x, y, 4.2, 73, 3)) + .10 * fine(x, y, 1.9, 75, 2)) * sm(2, 9, t); say('near')
    edge = np.minimum(np.minimum(x - bx[0], bx[0] + bx[2] * e - x), np.minimum(y - bx[1], bx[1] + bx[3] * e - y)); inn = sm(8, 40, edge) * sm(120, 80, t)      # out there the coarse map takes over
    pn = nz(x, y, 95, 61, 4, .55, 2048); p2 = fine(x, y, 26, 81, 3); mm = np.maximum(np.where(d2 < 0, sm(.16, .42, .45 * pn + .80 * p2 + .30 * sm(40, 12, t)), sm(.75, 1.05, .55 * pn + .80 * p2) * sm(8, 20, t)), sm(.74, .98, steepness(base, e, 4.)))
    # bluffs: where the road was cut into the hill, rock faces of 3 to 7 m stand a few metres from it, snow slopes back above them
    line = lambda seed, m: (lambda v: v / v.std())(gaussian_filter1d(np.random.default_rng(seed).standard_normal(8000), m)); at = lambda v: np.interp(q2, np.arange(8000) * .5 - 1000, v)
    on_ = at(np.clip((line(5, 26) + .42) / .7, 0, 1)); tc = 4.2 + 2.6 * np.clip(at(line(6, 34)), -1, 2) + 1.25 * fine(x, y, 8, 95, 3) + 1.7 * (cells(x, y, 4.5, 96)[0] - .5) + .6; hc = on_ * np.clip(4.9 + 1.7 * at(line(7, 20)) + 1.5 * (cells(x, y, 6., 97)[0] - .5), 2.4, 8.); lean = 1.1 + 1.1 * cells(x, y, 5., 98)[1]
    left = (d2 < 0) * (tc > 0); base = base + left * hc * np.clip((t - tc) / lean, 0, 1) * np.exp(-np.maximum(t - tc - lean, 0) / 24); mm = np.maximum(mm, left * sm(.1, .5, on_) * sm(-1, 0, t - tc) * sm(7, 3, t - tc))
    h2 = rocky(base, x, y, e, d2, mm, 8., 0); h2 += .06 * mm * fine(x, y, 2.4, 91, 2) * sm(2, 6, t); h2, rk2 = snowed(h2, e, d2, .4, 2.2); h2 = mix(up(H, cv2.INTER_LINEAR), h2, inn); rk2 = mix(up(rk, cv2.INTER_LINEAR), rk2, inn); h2 = finish(fall(h2, d2, zr2), d2, q2, zl2, zr2); rk2 *= sm(.8, 2.5, t); say('near done', h2.min(), h2.max())
    # the coarse map learns what the fine one has
    k = int(dx / e); s_ = cv2.resize(h2.astype('f4'), (bx[2] // k, bx[3] // k), interpolation=cv2.INTER_AREA); r_ = cv2.resize(rk2.astype('f4'), (bx[2] // k, bx[3] // k), interpolation=cv2.INTER_AREA); i0 = int(round((bx[0] - C[0] + WW / 2) / dx)); j0 = int(round((bx[1] - C[1] + WW / 2) / dx)); assert abs((bx[0] - C[0] + WW / 2) / dx - i0) < 1e-6; H[j0:j0 + s_.shape[0], i0:i0 + s_.shape[1]] = s_; rk[j0:j0 + s_.shape[0], i0:i0 + s_.shape[1]] = r_
    # the wide land learns it too, and gives its shadows back
    gx_, gy_ = np.meshgrid(*[((np.arange(wn) + .5) / wn - .5) * V.W + c for c in C]); inn_ = rim(gx_, gy_) > 12; at_ = lambda a: map_coordinates(blur(a, 2.2), [(gy_[inn_] - C[1] + WW / 2) / dx - .5, (gx_[inn_] - C[0] + WW / 2) / dx - .5], order=1); world[inn_] = at_(H); np.save('art/ridge/world2.npy', world); rk_ = np.zeros((wn, wn), 'f4'); rk_[inn_] = at_(rk); np.save('art/ridge/world_rock.npy', rk_); say('wide land')
    ws = shade(world.astype('f8'), V.W / wn, AZ, EL, .03, 7000., 3.); np.save('art/ridge/world_sun.npy', ws); sun = np.minimum(shade(H, dx, AZ, EL, .02, 2600.), cv2.remap(ws, (((X - C[0]) / V.W + .5) * wn - .5).astype('f4'), (((Y - C[1]) / V.W + .5) * wn - .5).astype('f4'), cv2.INTER_LINEAR) * 1.3); sky = open_(H, dx, 12, 700.); say('light')
    sq = np.full((bx[3], bx[3]), -9e3); sq[:, :bx[2]] = h2; sun2 = np.minimum(shade(sq, e, AZ, EL, .02, 260., .12)[:, :bx[2]], up(sun, cv2.INTER_LINEAR)); sq[:, bx[2]:] = h2[:, -1:]; sky2 = open_(sq, e, 12, 40.)[:, :bx[2]] * mix(1, up(sky, cv2.INTER_LINEAR), .6); say('light near')
    top = shadow_top(cv2.resize(H, (768, 768), interpolation=cv2.INTER_AREA), 4., AZ, EL, 2600.); say('shadow')
    f = open('data/ridge.bin', 'wb'); J = {'maps': []}
    for (a, r, su, sk, x0, y0, c) in ((H, rk, sun, sky, C[0] - WW / 2, C[1] - WW / 2, dx), (h2, rk2, sun2, sky2, bx[0], bx[1], e)):
        lo, hi = float(a.min()), float(a.max()); nx, ny = out(a, c, ''); f.write(np.round((a - lo) / (hi - lo) * 65535).astype('<u2').tobytes()); f.write(np.round(np.dstack([nx * .5 + .5, ny * .5 + .5, r, np.clip(sk, 0, 1)]) * 255).clip(0, 255).astype('u1').tobytes()); f.write(np.round(np.clip(su, 0, 1) * 255).astype('u1').tobytes()); J['maps'].append(dict(nx=a.shape[1], ny=a.shape[0], x0=x0, y0=y0, c=c, lo=lo, hi=hi))
        if a.size % 2: raise SystemExit('odd')
    f.write(top.astype('<f2').tobytes()); J['shade'] = dict(n=768, x0=C[0] - WW / 2, y0=C[1] - WW / 2, c=4.); json.dump(J, open('data/ridge.json', 'w')); say('written', f.tell() / 1e6, 'MB')
    gy, gx = np.gradient(h2, e); g = np.hypot(gx, gy)
    for nme, w in (('left 2-60', (d2 < R.LEFT - 2) & (d2 > -60)), ('right 2-60', (d2 > R.RIGHT + 2) & (d2 < 60))): print(nme, 'slope', np.degrees(np.arctan(np.percentile(g[w], [10, 50, 90, 99]))).round(), 'rock', rk2[w].mean().round(3))
    for nme, r, w in (('left', le, R.LEFT), ('right', ri, R.RIGHT)):
        zz = cv2.remap(h2.astype('f4'), ((r[:, 0] - bx[0]) / e - .5).astype('f4')[None], ((r[:, 1] - bx[1]) / e - .5).astype('f4')[None], cv2.INTER_LINEAR)[0]; print('seam', nme, 'error', np.abs(zz - r[:, 2]).max().round(3), 'mean', (zz - r[:, 2]).mean().round(3))
    zz = lambda p: cv2.remap(h2.astype('f4'), ((p[:, 0] - bx[0]) / e - .5).astype('f4')[None], ((p[:, 1] - bx[1]) / e - .5).astype('f4')[None], cv2.INTER_LINEAR)[0]
    for w in (-11, -14, -20, -30, 10, 16, 25): r = R.spot(w); print('across the road at', w, 'over the seam', np.percentile(zz(r) - r[:, 2], [0, 10, 50, 90, 100]).round(1))
    for w in (-4.9, 0, 4.9): r = R.at(R.s, w); zz = cv2.remap(h2.astype('f4'), ((r[:, 0] - bx[0]) / e - .5).astype('f4')[None], ((r[:, 1] - bx[1]) / e - .5).astype('f4')[None], cv2.INTER_LINEAR)[0]; print('under the tar at', w, 'at least', (r[:, 2] - zz).min().round(2))
    if pic: look(H, dx, rk, sun, sky, pic + '/mt_a.jpg'); a = slice(700, 1500); look(h2[a], e, rk2[a], sun2[a], sky2[a], pic + '/mt_b.jpg')
