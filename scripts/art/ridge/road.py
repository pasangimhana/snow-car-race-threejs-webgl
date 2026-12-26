# the road as js/making.js (class Way) and js/ridge_base.js see it: rows of the tar, places beside it, and maps of "how far from the road" over the land
import json, numpy as np
from scipy.spatial import cKDTree
TAR, LEFT, RIGHT = 4.9, -9.0, 7.6
def rows():
    P = json.load(open('data/world.json')); raw = open('data/world.bin', 'rb').read(); g = lambda r: np.frombuffer(raw, '<f4', r['n'], r['o']).reshape(-1, r['k'])
    m = [m for m in P['meshes'] if m['kind'] == 'road'][0]; p, u = g(m['pos']), g(m['uv']); M = {}
    for (x, s), v in zip(u.tolist(), p.tolist()): M.setdefault(round(s * 100), [s, []])[1].append([x, *v])
    R = sorted((s, np.array(sorted(v))) for s, v in M.values() if len(v) > 10); return R
R = rows(); S = np.array([r[0] for r in R])
def at(s, x):      # Way.at, for arrays of s and one x
    s = np.asarray(s, float); C = np.array([[np.interp(x, r[1][:, 0], r[1][:, k]) for k in (1, 2, 3)] for r in R]); return np.stack([np.interp(s, S, C[:, k]) for k in range(3)], -1)
s = np.arange(0, 1249.01, .5); L = at(s, -TAR); Q = at(s, TAR); M = at(s, 0.); W = (Q - L)[:, :2]; W /= np.linalg.norm(W, axis=1)[:, None]      # W: to the right
def spot(x): a, b = (L, Q) if x < 0 else (Q, L); d = (a - b)[:, :2]; l = np.linalg.norm(d, axis=1)[:, None]; return np.c_[a[:, :2] + d * (abs(x) - TAR) / l, a[:, 2] - .05]
