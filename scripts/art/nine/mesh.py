import numpy as np, sys
from shape import f, grad
# surface nets on one half, points then moved exactly onto the surface
def nets(h=.010, lo=(0, -2.56, -.10), hi=(1.03, 1.90, 1.17), f=f, grad=grad):
    X = [np.arange(a, b + h, h) for a, b in zip(lo, hi)]; n = [len(a) for a in X]; V = np.empty(n, np.float32)
    for i, x in enumerate(X[0]): b, c = np.meshgrid(X[1], X[2], indexing='ij'); V[i] = f(np.full(b.shape, x), b, c)
    s = V < 0; m = tuple(k - 1 for k in n); cnt = np.zeros(m); P = np.zeros(m + (3,)); from itertools import product
    C = list(product((0, 1), repeat=3))
    for a in C:
        for d in range(3):
            if a[d]: continue
            b = list(a); b[d] = 1; A = V[a[0]:n[0] - 1 + a[0], a[1]:n[1] - 1 + a[1], a[2]:n[2] - 1 + a[2]]; B = V[b[0]:n[0] - 1 + b[0], b[1]:n[1] - 1 + b[1], b[2]:n[2] - 1 + b[2]]; q = (A < 0) != (B < 0); t = np.where(q, A / np.where(q, A - B, 1), 0)
            for k in range(3): P[..., k] += np.where(q, a[k] + (t if k == d else 0), 0)
            cnt += q
    on = cnt > 0; idx = np.full(m, -1); idx[on] = np.arange(on.sum()); I = np.stack(np.nonzero(on), 1); p = (I + P[on] / cnt[on][:, None]) * h + np.array(lo); Q = []
    for d in range(3):
        u, v = (d + 1) % 3, (d + 2) % 3; sl = [slice(1, k - 1) for k in n]; sl[d] = slice(0, n[d] - 1)
        if u == 0 or v == 0: sl[0] = slice(1, n[0] - 1)
        A = s[tuple(sl)]; sl2 = list(sl); sl2[d] = slice(1, n[d]); B = s[tuple(sl2)]; e = np.stack(np.nonzero(A != B), 1); off = np.array([q.start for q in sl]); e = e + off; inside = s[tuple(e.T)]
        g = lambda du, dv: idx[tuple((e - np.eye(3, dtype=int)[u] * du - np.eye(3, dtype=int)[v] * dv).T)]
        q = np.stack([g(1, 1), g(0, 1), g(0, 0), g(1, 0)], 1); q[~inside] = q[~inside][:, ::-1]; Q.append(q)
    Q = np.concatenate(Q); Q = Q[(Q >= 0).all(1)]
    for _ in range(5): v = f(*p.T); g = grad(*p.T); p -= (v / np.maximum((g * g).sum(1), 1e-3))[:, None] * g * .9
    p[I[:, 0] == 0, 0] = 0      # the first column lies on the middle plane
    d1 = ((p[Q[:, 0]] - p[Q[:, 2]]) ** 2).sum(1) < ((p[Q[:, 1]] - p[Q[:, 3]]) ** 2).sum(1); T = np.concatenate([Q[d1][:, [0, 1, 2]], Q[d1][:, [0, 2, 3]], Q[~d1][:, [0, 1, 3]], Q[~d1][:, [1, 2, 3]]]); g = grad(*p.T); return p, g / np.linalg.norm(g, axis=1)[:, None], T
