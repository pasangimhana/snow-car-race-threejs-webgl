# tools for shaping land, from art/alps/shape.py: noise, rivers, falling rock, drops, sun and open sky (numba). h[y, x], metres
import os; os.environ.setdefault('NUMBA_NUM_THREADS', '5')
import numpy as np, cv2, time
from numba import njit, prange
from scipy.ndimage import gaussian_filter as blur
cv2.setNumThreads(4); t0 = time.time(); say = lambda *a: print(round(time.time() - t0, 1), *a, flush=True)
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
        if hard[int(y), int(x)] <= 0.: continue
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
def shade(h, dx, az, el, soft, reach, lift=1.5):      # how much of the sun reaches each place, with a soft edge
    n = h.shape[0]; o = np.ones((n, n), np.float32); cx = np.cos(az); cy = np.sin(az); te = np.tan(el); top = h.max()
    for y in prange(n):
        for x in range(n):
            z = h[y, x] + lift; m = 1.; d = 1.5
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
def open_(h, dx, dirs, far=1400.):      # how much of the sky each place sees
    n = h.shape[0]; o = np.zeros((n, n), np.float32)
    for y in prange(n):
        for x in range(n):
            s = 0.
            for k in range(dirs):
                a = (k + .5 * ((x + y) & 1)) / dirs * 6.2831853; cx = np.cos(a); cy = np.sin(a); d = 1.5; t = 0.
                while d * dx < far:
                    i = int(x + cx * d); j = int(y + cy * d)
                    if i < 0 or j < 0 or i >= n or j >= n: break
                    t = max(t, (h[j, i] - h[y, x]) / (d * dx)); d *= 1.35
                s += 1. / (1. + t * t)
            o[y, x] = s / dirs
    return o
@njit(parallel=True, cache=True)
def shadow_top(h, dx, az, el, reach):      # how high the shadow of the land reaches over each place
    ny, nx = h.shape; o = np.empty((ny, nx), np.float32); cx = np.cos(az); cy = np.sin(az); te = np.tan(el)
    for y in prange(ny):
        for x in range(nx):
            t = -9e3; d = 2.
            while d * dx < reach:
                a = x + cx * d; b = y + cy * d; i = int(a); j = int(b)
                if i < 0 or j < 0 or i >= nx or j >= ny: break
                t = max(t, h[j, i] - d * dx * te); d *= 1.02; d += .7
            o[y, x] = t
    return o
