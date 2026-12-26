# the mountains round the track: python3 art/alps/shape.py -> data/peaks.bin (+ peaks.json)
# the old rough land (data/alps.f16) says where the ranges stand; rivers, frost and rockfall then cut them into ridges, gullies and fans
import numpy as np, json, sys, time, cv2
from numba import njit, prange
from scipy.ndimage import gaussian_filter as blur, zoom, map_coordinates
t0 = time.time(); say = lambda *a: print(round(time.time() - t0, 1), *a, flush=True)
J = json.load(open('data/alps.json')); W = J['w']; old = np.fromfile('data/alps.f16', '<f2').reshape(1536, 1536, 4)[..., 0].astype('f8')
SUN = [float(a) for a in (sys.argv[1:3] or (36, 27))]; rng = np.random.default_rng(7)
def noise(n, f, seed, oct=5, gain=.5):      # smooth noise made of octaves, no grid to be seen
    r = np.random.default_rng(seed); o = np.zeros((n, n)); a = 1; s = 0
    for k in range(oct): m = int(f * 2 ** k) + 4; o += a * cv2.resize(r.standard_normal((m, m)), (n, n), interpolation=cv2.INTER_CUBIC); s += a * a; a *= gain
    return o / np.sqrt(s)
D8 = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]
@njit(cache=True)
def flood(h, base):      # every place gets a neighbour that leads down to the valley, over the lowest pass (a heap of heights)
    n = h.shape[0]; N = n * n; f = h.ravel(); rec = np.arange(N); done = np.zeros(N, np.uint8); order = np.empty(N, np.int64); heap = np.empty(N * 2, np.int64); key = np.empty(N * 2); m = 0
    def_ = 0
    for i in range(N):
        if base.ravel()[i]:
            heap[m] = i; key[m] = f[i]; c = m; m += 1; done[i] = 1
            while c > 0:
                p = (c - 1) >> 1
                if key[p] <= key[c]: break
                key[p], key[c] = key[c], key[p]; heap[p], heap[c] = heap[c], heap[p]; c = p
    k = 0
    while m > 0:
        i = heap[0]; z = key[0]; m -= 1; heap[0] = heap[m]; key[0] = key[m]; c = 0
        while True:
            l = 2 * c + 1
            if l >= m: break
            if l + 1 < m and key[l + 1] < key[l]: l += 1
            if key[c] <= key[l]: break
            key[l], key[c] = key[c], key[l]; heap[l], heap[c] = heap[c], heap[l]; c = l
        order[k] = i; k += 1; y = i // n; x = i % n
        for dy in range(-1, 2):
            for dx in range(-1, 2):
                a = y + dy; b = x + dx
                if (dy or dx) and 0 <= a < n and 0 <= b < n:
                    j = a * n + b
                    if not done[j]:
                        done[j] = 1; rec[j] = i; heap[m] = j; key[m] = max(f[j], z + 1e-5); c = m; m += 1
                        while c > 0:
                            p = (c - 1) >> 1
                            if key[p] <= key[c]: break
                            key[p], key[c] = key[c], key[p]; heap[p], heap[c] = heap[c], heap[p]; c = p
    return rec, order[:k]
@njit(cache=True)
def steep(h, rec, order):      # where there is a steeper way down, take it
    n = h.shape[0]; f = h.ravel(); rank = np.empty(n * n, np.int64)
    for k in range(len(order)): rank[order[k]] = k
    for i in order:
        if rec[i] == i: continue
        y = i // n; x = i % n; best = 0.
        for dy in range(-1, 2):
            for dx in range(-1, 2):
                a = y + dy; b = x + dx
                if (dy or dx) and 0 <= a < n and 0 <= b < n:
                    j = a * n + b; s = (f[i] - f[j]) / (1.41421356 if dy and dx else 1.)
                    if s > best and rank[j] < rank[i]: best = s; rec[i] = j
@njit(cache=True)
def cut(h, rec, order, U, K, dx, dt, m, top):      # rivers: solved from the valley upwards, stable for any step
    n = h.shape[0]; f = h.ravel(); A = np.full(n * n, dx * dx); u = U.ravel(); kk = K.ravel(); tt = top.ravel()
    for q in range(len(order) - 1, -1, -1):
        i = order[q]
        if rec[i] != i: A[rec[i]] += A[i]
    for i in order:
        r = rec[i]
        if r == i: continue
        d = dx * (1.41421356 if (abs(i // n - r // n) + abs(i % n - r % n)) == 2 else 1.); c = kk[i] * dt * A[i] ** m / d; z = f[i] + u[i] * dt; z = (z + c * f[r]) / (1. + c); f[i] = min(z, f[r] + tt[i] * d)      # rock steeper than this falls down
    return A
def grow(h, base, U, K, dx, steps, dt, top, creep):
    for s in range(steps):
        rec, order = flood(h, base); steep(h, rec, order); A = cut(h, rec, order, U, K, dx, dt, .45, top)
        if creep: h[:] = np.where(base, h, h + creep * (blur(h, 1) - h))
    return A.reshape(h.shape)
@njit(cache=True)
def drops(h, hard, count, seed):      # single drops that carry rock down, and lay it down in fans
    np.random.seed(seed); n = h.shape[0]
    for _ in range(count):
        x = np.random.random() * (n - 5) + 2; y = np.random.random() * (n - 5) + 2; dx = dy = 0.; v = 1.; w = 1.; s = 0.
        if h[int(y), int(x)] < 90.: continue
        for _k in range(48):
            i = int(x); j = int(y); u = x - i; t = y - j; a = h[j, i]; b = h[j, i + 1]; c = h[j + 1, i]; d = h[j + 1, i + 1]
            gx = (b - a) * (1 - t) + (d - c) * t; gy = (c - a) * (1 - u) + (d - b) * u; z = a * (1 - u) * (1 - t) + b * u * (1 - t) + c * (1 - u) * t + d * u * t
            dx = dx * .12 - gx * .88; dy = dy * .12 - gy * .88; l = np.sqrt(dx * dx + dy * dy)
            if l < 1e-6: break
            dx /= l; dy /= l; x2 = x + dx; y2 = y + dy
            if x2 < 2 or y2 < 2 or x2 > n - 4 or y2 > n - 4: break
            i2 = int(x2); j2 = int(y2); u2 = x2 - i2; t2 = y2 - j2; z2 = h[j2, i2] * (1 - u2) * (1 - t2) + h[j2, i2 + 1] * u2 * (1 - t2) + h[j2 + 1, i2] * (1 - u2) * t2 + h[j2 + 1, i2 + 1] * u2 * t2; dz = z2 - z
            cap = max(-dz, .05) * v * w * .55
            if dz > 0 or s > cap: q = min(s, dz) if dz > 0 else (s - cap) * .25; s -= q
            else: q = -min((cap - s) * .22 * hard[j, i], -dz * .8); s -= q
            h[j, i] += q * (1 - u) * (1 - t); h[j, i + 1] += q * u * (1 - t); h[j + 1, i] += q * (1 - u) * t; h[j + 1, i + 1] += q * u * t
            v = min(np.sqrt(max(v * v - dz * .12, .01)), 4.); w *= .975; x = x2; y = y2
@njit(parallel=True, cache=True)
def shade(h, dx, az, el, soft, reach):      # how much of the sun reaches each place, with a soft edge
    n = h.shape[0]; o = np.ones((n, n), np.float32); cx = np.cos(az); cy = np.sin(az); te = np.tan(el); top = h.max()
    for y in prange(n):
        for x in range(n):
            z = h[y, x] + 1.5; m = 1.; d = 1.5
            while d * dx < reach:
                a = x + cx * d; b = y + cy * d; i = int(a); j = int(b)
                if i < 0 or j < 0 or i >= n - 1 or j >= n - 1: break
                ray = z + d * dx * te
                if ray > top: break
                u = a - i; t = b - j; q = h[j, i] * (1 - u) * (1 - t) + h[j, i + 1] * u * (1 - t) + h[j + 1, i] * (1 - u) * t + h[j + 1, i + 1] * u * t; m = min(m, .5 + (ray - q) / (d * dx * soft))
                if m <= 0: m = 0.; break
                d *= 1.018; d += .6
            o[y, x] = m
    return o
@njit(parallel=True, cache=True)
def open_(h, dx, dirs):      # how much of the sky each place sees
    n = h.shape[0]; o = np.zeros((n, n), np.float32)
    for y in prange(n):
        for x in range(n):
            s = 0.
            for k in range(dirs):
                a = (k + .5 * ((x + y) & 1)) / dirs * 6.2831853; cx = np.cos(a); cy = np.sin(a); d = 1.5; t = 0.
                while d * dx < 1400:
                    i = int(x + cx * d); j = int(y + cy * d)
                    if i < 0 or j < 0 or i >= n or j >= n: break
                    t = max(t, (h[j, i] - h[y, x]) / (d * dx)); d *= 1.35
                s += 1. / (1. + t * t)
            o[y, x] = s / dirs
    return o
# ---- the plan: where it rises
def plan(n):
    q = (np.arange(n) + .5) / n - .5; X, Y = np.meshgrid(q * W, q * W); R = np.hypot(X, Y); o = cv2.resize(old, (n, n), interpolation=cv2.INTER_CUBIC); s = blur(o, 160 / (W / n)); return X, Y, R, o, s
n = 768; X, Y, R, o, s = plan(n); keep = np.clip((blur(np.where(R < 2100, o, 400.), 40 / (W / n)) - 55) / 70, 0, 1)      # 0: the valley floor stays as it was
base = (keep <= 0) & (R < 2600) | (R > 7450); U = np.clip(s / 900, .06, 1.5) ** 1.15 * (1 + .55 * np.clip(noise(n, 9, 3, 4), -1.2, 1.6)) * keep * np.clip((7400 - R) / 500, 0, 1); U = np.maximum(U, .02)
K = np.exp(.75 * noise(n, 14, 5, 5, .65)); top = np.clip(1.15 + .45 * noise(n, 22, 9, 4, .7), .62, 2.3); h = np.where(base, np.minimum(np.maximum(o, -45), 60), 30 + 50 * keep + 25 * noise(n, 40, 11, 5)); dx = W / n
A = grow(h, base, U * 8, K * .0085, dx, 110, 1., top, .015); say('coarse', h.max(), np.percentile(h[(R > 2000) & (R < 6500)], [50, 90, 99]))
def finer(n1, steps, creep, amp, seed):
    global n, X, Y, R, o, s, dx, h, A
    n0, n = n, n1; H = cv2.resize(h, (n, n), interpolation=cv2.INTER_CUBIC); X, Y, R, o, s = plan(n); k = cv2.resize(keep, (n, n), interpolation=cv2.INTER_LINEAR); b = (k <= .002) & (R < 2600) | (R > 7450); dx = W / n
    H += amp * noise(n, W / 420, seed, 5, .6) * k; H = np.where(b, np.maximum(o * .5 + H * .5, -45), H); u = cv2.resize(U, (n, n)); K1 = np.exp(.75 * cv2.resize(noise(768, 14, 5, 5, .65), (n, n)) + .35 * noise(n, W / 160, seed + 1, 4, .7)); t = np.clip(1.25 + .45 * cv2.resize(noise(768, 22, 9, 4, .7), (n, n)) + .35 * noise(n, W / 210, seed + 2, 4, .75), .62, 3.2)
    h = H; A = grow(h, b, u * 8, K1 * .0085, dx, steps, 1., t, creep); return k, b
k, b = finer(1536, 26, .010, 26, 21); say('middle', h.max())
k, b = finer(3072, 5, .0, 10, 31); say('fine', h.max())
hard = np.clip(.8 + .5 * noise(n, W / 130, 41, 4, .7), .15, 1.6) * k; drops(h, hard, 2500000, 5); say('drops')
# ledges: beds of harder rock stand out where it is steep
g = np.hypot(*np.gradient(blur(h, 1.2), dx)); st = np.clip((g - .75) / .7, 0, 1); bed = h + .10 * X + .05 * Y + 30 * noise(n, W / 900, 51, 3); some = np.clip(noise(n, W / 480, 61, 4) - .2, 0, 1); h += k * st * some * (4.0 * np.sin((bed + 22 * noise(n, W / 300, 62, 4)) / 58 * 6.2832) + 1.6 * np.sin(bed / 21 * 6.2832 + 1.)) * .6
h *= np.clip((7690 - R) / 260, 0, 1); h = np.where(R > 7300, h - 45 * np.clip((R - 7300) / 300, 0, 1), h)
gy, gx = np.gradient(h, dx); az, el = np.radians(SUN[0]), np.radians(SUN[1]); sun = shade(h, dx, az, el, .022, 6500.); say('sun'); sky = open_(h, dx, 16); say('sky'); cur = np.clip(.5 + (h - blur(h, 5)) / 26, 0, 1); flow = np.clip(np.log(A / dx ** 2 + 1) / 11, 0, 1)
u8 = lambda a: np.round(np.clip(a, 0, 1) * 255).astype('u1'); l = np.sqrt(gx * gx + gy * gy + 1); nx, ny = -gx / l, -gy / l
v = 2048; hv = cv2.resize(h, (v, v), interpolation=cv2.INTER_AREA).astype('<f4')
open('data/peaks.bin', 'wb').write(hv.tobytes() + np.dstack([u8(nx * .5 + .5), u8(ny * .5 + .5), u8(sun), u8(sky)]).tobytes() + np.dstack([u8(cur), u8(flow)]).tobytes())
json.dump(dict(v=v, n=n, w=W, c=J['c'], peak=float(h.max()), houses=J['houses'], sun=SUN), open('data/peaks.json', 'w')); say('written', h.max())
if len(sys.argv) > 3: li = np.clip((nx * np.cos(az) + ny * np.sin(az)) * np.cos(el) + np.sin(el) / l, 0, 1); cv2.imwrite(sys.argv[3], u8(.25 * sky + .75 * li * sun)[::-1][::2, ::2])
