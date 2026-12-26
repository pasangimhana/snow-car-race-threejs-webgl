# the winter sky over the ridge road: python3 art/sky/winter.py [width=6144] [preview.jpg] [seed] -> data/clouds2.bin (RGBA8: root of the light / 2.5, and how much of the clear air shows through)
# broken grey cloud in a layer that nearly closes, with a torn gap low where the sun stands (its light comes through thin cloud there) and a few small ones elsewhere. From art/sky/clouds.py, which makes the sky of ?land=old
# a block of air 44 km wide with cumulus in it; the sun's way through it is worked out first, then one ray for every point of the sky (across: compass, up: root of the height, as in js/data.js)
import numpy as np, sys, time, cv2
from numba import njit, prange, set_num_threads; set_num_threads(5)
t0 = time.time(); say = lambda *a: print(round(time.time() - t0, 1), *a, flush=True)
WID = int(sys.argv[1]) if len(sys.argv) > 1 else 6144; HEI = WID // 4; N, M = 704, 80; D = 44000.; Z0, Z1 = 1000., 3400.; dx, dz = D / N, (Z1 - Z0) / M; AZ, EL = np.radians(-10), np.radians(14); SUN = np.array([np.cos(AZ) * np.cos(EL), np.sin(AZ) * np.cos(EL), np.sin(EL)])
@njit(cache=True)
def h3(x, y, z, s):
    q = (x * 374761393 + y * 668265263 + z * 2147483647 + s * 1274126177) & 0xffffffff; q = ((q ^ (q >> 13)) * 1274126177) & 0xffffffff; return ((q ^ (q >> 16)) & 0xffffff) / 16777216.
@njit(cache=True)
def vn(x, y, z, p, s):      # smooth noise that repeats after p cells
    i = int(np.floor(x)); j = int(np.floor(y)); k = int(np.floor(z)); u = x - i; v = y - j; w = z - k; u = u * u * u * (u * (u * 6 - 15) + 10); v = v * v * v * (v * (v * 6 - 15) + 10); w = w * w * w * (w * (w * 6 - 15) + 10); o = 0.
    for a in range(2):
        for b in range(2):
            for c in range(2): o += h3((i + a) % p, (j + b) % p, (k + c) % p, s) * (u if a else 1 - u) * (v if b else 1 - v) * (w if c else 1 - w)
    return o
@njit(cache=True)
def wo(x, y, z, p, s):      # round heads: 1 in the middle of a cell, 0 between them
    i = int(np.floor(x)); j = int(np.floor(y)); k = int(np.floor(z)); m = 9.
    for a in range(-1, 2):
        for b in range(-1, 2):
            for c in range(-1, 2):
                q, r, t = (i + a) % p, (j + b) % p, (k + c) % p; e = i + a + h3(q, r, t, s) - x; f = j + b + h3(q, r, t, s + 1) - y; g = k + c + h3(q, r, t, s + 2) - z; m = min(m, e * e + f * f + g * g)
    return max(0., 1. - np.sqrt(m))
@njit(cache=True)
def sm(a, b, x):
    x = min(max((x - a) / (b - a), 0.), 1.); return x * x * (3 - 2 * x)
@njit(parallel=True, cache=True)
def body(cov, tall, foot):
    o = np.zeros((N, N, M), np.float32)
    for y in prange(N):
        for x in range(N):
            c = cov[y, x]
            if c <= 0: continue
            for z in range(M):
                H = z * dz - foot[y, x]; f = H / (420. + 1500. * tall[y, x])
                if f >= 1.05: break
                X = x * dx; Y = y * dx; s = D / 26; w = vn(X / s * 2, Y / s * 2, H / s * 2, 52, 61) - .5; w2 = vn(X / s * 2 + 9.3, Y / s * 2, H / s * 2, 52, 67) - .5; q = .34 * wo(X / s + w * .9, Y / s + w2 * .9, H / s * 1.5, 26, 3) + .24 * wo(X / s * 2 + w2 * 1.3, Y / s * 2 - w * 1.3, H / s * 2.8, 52, 7) + .14 * wo(X / s * 5, Y / s * 5, H / s * 6, 130, 11) + .52 * (vn(X / s * 1.5, Y / s * 1.5, H / s * 2.2, 39, 19) - .5) + .36 * (vn(X / s * 4, Y / s * 4, H / s * 5.5, 104, 23) - .5) + .22 * (vn(X / s * 9, Y / s * 9, H / s * 10., 234, 29) - .5) + .19
                pro = sm(-.03, .10, f) * (1 - sm(.35, 1.05, f) * .80); d = q - (1. - c * pro) * .78
                if d > 0: o[y, x, z] = min(d * 2.3, 1.) * (.55 + .45 * sm(.0, .4, f))
    return o
@njit(parallel=True, cache=True)
def fine(n):      # small curls, repeating
    o = np.empty((n, n, n), np.float32)
    for x in prange(n):
        for y in range(n):
            for z in range(n): a, b, c = x / n, y / n, z / n; o[x, y, z] = .42 * wo(a * 6, b * 6, c * 6, 6, 31) + .24 * wo(a * 13, b * 13, c * 13, 13, 37) + .16 * wo(a * 27, b * 27, c * 27, 27, 41) + .30 * vn(a * 9, b * 9, c * 9, 9, 51) + .20 * vn(a * 19, b * 19, c * 19, 19, 53) + .12 * vn(a * 38, b * 38, c * 38, 38, 57) - .12
    return o
@njit(cache=True)
def tri(v, x, y, z):
    i = int(np.floor(x)); j = int(np.floor(y)); k = int(np.floor(z)); a = x - i; b = y - j; c = z - k; n = v.shape[0]; m = v.shape[2]
    if k < 0 or k >= m - 1: return 0.
    i0 = i % n; i1 = (i + 1) % n; j0 = j % n; j1 = (j + 1) % n
    return ((v[j0, i0, k] * (1 - a) + v[j0, i1, k] * a) * (1 - b) + (v[j1, i0, k] * (1 - a) + v[j1, i1, k] * a) * b) * (1 - c) + ((v[j0, i0, k + 1] * (1 - a) + v[j0, i1, k + 1] * a) * (1 - b) + (v[j1, i0, k + 1] * (1 - a) + v[j1, i1, k + 1] * a) * b) * c
@njit(cache=True)
def per(v, x, y, z):
    n = v.shape[0]; i = int(np.floor(x)); j = int(np.floor(y)); k = int(np.floor(z)); a = x - i; b = y - j; c = z - k; i %= n; j %= n; k %= n; I = (i + 1) % n; J = (j + 1) % n; K = (k + 1) % n
    return ((v[i, j, k] * (1 - a) + v[I, j, k] * a) * (1 - b) + (v[i, J, k] * (1 - a) + v[I, J, k] * a) * b) * (1 - c) + ((v[i, j, K] * (1 - a) + v[I, j, K] * a) * (1 - b) + (v[i, J, K] * (1 - a) + v[I, J, K] * a) * b) * c
@njit(parallel=True, cache=True)
def deep(v, S, up):      # how much cloud lies on the way to the sun (metres of full cloud), or straight above
    o = np.zeros(v.shape, np.float32)
    for y in prange(N):
        for x in range(N):
            for z in range(M):
                t = 25.; a = 0.; st = 50.
                for _ in range(26):
                    q = z * dz + S[2] * t
                    if q > Z1 - Z0: break
                    a += tri(v, x + S[0] * t / dx, y + S[1] * t / dx, q / dz) * st; t += st; st *= 1.13
                o[y, x, z] = a
    return o
@njit(parallel=True, cache=True)
def look(v, L, U, F, w, h, S, SIG, cir):
    o = np.zeros((h, w, 4), np.float32); R = 6371000. ; nf = F.shape[0]
    for y in prange(h):
        for x in range(w):
            e = (1. - (y + .5) / h) ** 2 * 1.5707963; a = (x + .5) / w * 6.2831853; ce = np.cos(e); d0 = np.cos(a) * ce; d1 = np.sin(a) * ce; d2 = np.sin(e); mu = d0 * S[0] + d1 * S[1] + d2 * S[2]
            b = R * d2; t0 = -b + np.sqrt(b * b + 2 * R * Z0 + Z0 * Z0); t1 = -b + np.sqrt(b * b + 2 * R * Z1 + Z1 * Z1); t1 = min(t1, t0 + 60000.); T = 1.; c0 = c1 = c2 = 0.; far = 0.; t = t0 + h3(x, y, 0, 5) * 60.; em = 0
            ph0 = .55 * (1 - .64) / (12.566 * (1 + .64 - 1.6 * mu) ** 1.5) + .45 * (1 - .0625) / (12.566 * (1.0625 + .5 * mu) ** 1.5); ph1 = .7 * (1 - .16) / (12.566 * (1.16 - .8 * mu) ** 1.5) + .3 / 12.566
            while t < t1 and T > .012:
                px = d0 * t; py = d1 * t; wz = 260. * np.sin(px / 1370. + py / 2100.) + 90. * np.sin(py / 410. + 1.3 * np.sin(px / 530.)); px += wz; py -= wz * .7; H = np.sqrt((R + d2 * t) ** 2 + (ce * t) ** 2) - R - Z0; q = tri(v, px / dx + 20.5, py / dx + 20.5, H / dz); st = max(22., t * .0018)
                if q <= .002: t += st * (3.2 if em > 2 else 1.6); em += 1; continue
                if em > 2: t -= st * 2.2; em = 0; continue      # step back to the edge
                em = 0; g = per(F, px / 1900. * nf, py / 1900. * nf, H / 1900. * nf); g2 = per(F, px / 520. * nf + 9. + 46. * g, py / 520. * nf - 30. * g, H / 520. * nf); g3 = per(F, px / 150. * nf + 60. * g2, py / 150. * nf + 5. + 40. * g, H / 150. * nf - 40. * g2); lo = sm(700., 150., H); e = .50 * (1 - g) + .40 * (1 - g2) + .26 * (1 - g3); e = e * (1 - lo) + (.40 * g + .36 * g2 + .24 * g3) * 1.15 * lo; q = max(0., q - (1. - q * .62) * e * .92) * 1.7
                if q > .004:
                    s = q * SIG; l = tri(L, px / dx + 20.5, py / dx + 20.5, H / dz) * SIG * .62 + s * 26.; u = tri(U, px / dx + 20.5, py / dx + 20.5, H / dz) * SIG; f = min(H / 2600., 1.)
                    sun = 1.75 * (ph0 * np.exp(-l) + 1.02 * ph1 * np.exp(-l * .20) + .034 * np.exp(-l * .055)); am = (.10 + .90 * np.exp(-u * .10)) * (.55 + .45 * f); k = 1. - np.exp(-s * st)
                    c0 += T * k * (sun * 6.7 + am * .46 + .052); c1 += T * k * (sun * 6.0 + am * .478 + .055); c2 += T * k * (sun * 5.1 + am * .505 + .060); far += T * k * t; T *= 1. - k
                t += st
            if T < .999:
                far /= 1. - T; hz = 1. - np.exp(-(far / 30000.) ** 1.6) ; m = (1. - T) * (1. - hz); c0 = c0 * (1. - hz) ; c1 = c1 * (1. - hz); c2 = c2 * (1. - hz); T = 1. - m      # far clouds sink into the haze
            tc = (9000. / max(d2, .03)); u = d0 * tc / 60000.; w_ = d1 * tc / 60000.; n = cir.shape[0]; ci = cir[int((w_ % 1.) * n) % n, int((u % 1.) * n) % n] * sm(.03, .20, d2) * .62
            c0 += T * ci * (.60 + 1.5 * ph0); c1 += T * ci * (.63 + 1.3 * ph0); c2 += T * ci * (.67 + 1.05 * ph0); T *= 1. - ci
            o[y, x, 0] = c0; o[y, x, 1] = c1; o[y, x, 2] = c2; o[y, x, 3] = T
    return o
def field(f, seed, oct=4, gain=.5, n=N):      # repeating noise in the plane
    r = np.random.default_rng(seed); o = np.zeros((n, n)); a = 1.; s = 0
    for k in range(oct): m = f * 2 ** k; g = np.pad(r.standard_normal((m, m)), 3, mode='wrap'); z = n / m; q = cv2.resize(g, None, fx=z, fy=z, interpolation=cv2.INTER_CUBIC); p = int(round(3 * z)); o += a * q[p:p + n, p:p + n]; s += a * a; a *= gain
    return o / np.sqrt(s)
SEED = int(sys.argv[3]) if len(sys.argv) > 3 else 12; c = field(6, SEED, 5, .58); band = field(3, SEED + 5, 3, .5); cov = np.clip(.86 + .34 * c + .16 * band, .30, 1.10); tall = np.clip(.44 + .42 * field(7, SEED + 11, 5, .6) + .22 * c, .06, 1.); foot = np.clip(260 + 170 * field(9, SEED + 31, 5, .62), 0, 700)
ys, xs = np.mgrid[0:N, 0:N]; q = Z0 + 500; ex, ey = SUN[0] / np.hypot(*SUN[:2]), SUN[1] / np.hypot(*SUN[:2]); far_ = q / np.tan(EL); u_, v_ = [((a - 20.5 + N / 2) % N - N / 2) * dx for a in (xs, ys)]; al, ac = u_ * ex + v_ * ey - far_ * 1.25, -u_ * ey + v_ * ex; wob = 1600 * field(8, SEED + 21, 4, .6); gap = np.hypot((al + wob) / 7000, (ac + .7 * wob) / 3600); g_ = np.clip((gap - .55) / .75, 0, 1); cov *= .60 + .40 * g_ * g_ * (3 - 2 * g_); tall *= .35 + .65 * g_      # thin and torn round the sun
v = body(cov.astype('f4'), tall.astype('f4'), foot.astype('f4')); say('bodies', float((v.max(2) > .1).mean())); F = fine(128); say('curls'); L = deep(v, SUN, 0); U = deep(v, np.array([0., 0., 1.]), 1); say('light')
ci = field(5, 77, 7, .62, 2048); wx = field(4, 78, 3, .5, 2048); gx, gy = np.meshgrid(np.arange(2048.), np.arange(2048.)); ci = cv2.remap(ci.astype('f4'), ((gx + gy + 160 * wx) % 2048).astype('f4'), ((gy * 3 - gx + 200 * wx) % 2048).astype('f4'), cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP); ci = np.clip((ci - .35) / 2.2, 0, 1).astype('f4')
o = look(v, L, U, F, WID, HEI, SUN, .024, ci); say('rays', o.max((0, 1)), 'cover', float((1 - o[HEI // 4:, :, 3]).mean()))
E8 = np.dstack([np.sqrt(np.clip(o[..., :3] / 2.5, 0, 1)), np.clip(o[..., 3], 0, 1)]); E8 = np.floor(E8 * 255 + np.random.default_rng(1).random(E8.shape)).clip(0, 255).astype('u1')
if len(sys.argv) > 2:
    def view(az, el, fov, w=1100, h=470):      # a look at one part of the sky
        X, Y = np.meshgrid((np.arange(w) / w * 2 - 1) * np.tan(np.radians(fov / 2)), -(np.arange(h) / h * 2 - 1) * np.tan(np.radians(fov / 2)) * h / w); a, e = np.radians(az), np.radians(el); f = np.array([np.cos(a) * np.cos(e), np.sin(a) * np.cos(e), np.sin(e)]); r = np.array([np.sin(a), -np.cos(a), 0]); u = np.cross(r, f); d = f + X[..., None] * r + Y[..., None] * u; d /= np.linalg.norm(d, axis=2)[..., None]; z = np.clip(d[..., 2], 0, 1)
        U_ = (np.arctan2(d[..., 1], d[..., 0]) / 6.2831853 % 1) * WID; V_ = (1 - np.sqrt(np.arcsin(z) / 1.5707963)) * HEI; q = cv2.remap(o, U_.astype('f4'), V_.astype('f4'), cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP); sm_ = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))[..., None]; e_ = np.sqrt(z); A_ = (.5 + .5 * (d[..., 0] * ex + d[..., 1] * ey) / np.hypot(d[..., 0], d[..., 1]))[..., None] ** 4; mu = np.clip(d @ SUN, 0, 1)[..., None]; t = sm_(.10, .75, e_); b = np.array([.50, .60, .72]) * (1 - t) + np.array([.17, .28, .46]) * t; l_ = 1 - sm_(.05, .42, e_); b = b * (1 - l_) + l_ * (np.array([.56, .60, .65]) * (1 - A_) + np.array([.98, .90, .78]) * A_) + np.array([1.5, 1.3, 1.02]) * (.22 * mu ** 14 + .9 * mu ** 110)
        c = (b * q[..., 3:] + q[..., :3]) * 1.15 * .72; c = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14); c[d[..., 2] < 0] = .12; return (np.clip(c, 0, 1) ** (1 / 2.2) * 255)[..., ::-1]
    cv2.imwrite(sys.argv[2], np.vstack([np.hstack([view(-52, 13, 60), view(-20, 13, 60)]), np.hstack([view(54, 10, 60), view(-80, 20, 80)])]).astype("u1"))
if WID != 6144: E8 = cv2.resize(E8, (6144, 1536), interpolation=cv2.INTER_CUBIC)      # a trial
open('data/clouds2.bin', 'wb').write(E8.tobytes())
say('done')
