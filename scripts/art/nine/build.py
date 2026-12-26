# our 911: the surface from shape.py with its openings, then every part that is bolted on, packed for the page as data/nine.json + data/nine.bin and tex/x_nine*.webp
import numpy as np, json, sys, time, cv2
from shape import *; import shape as SH; from mesh import nets; import tex
t0 = time.time(); float = lambda q, f=float: f(np.ravel(q)[0]) if isinstance(q, np.ndarray) else f(q); V = lambda *a: np.array(a, 'f8')
def poly(P):      # signed distance to a closed outline, negative inside
    P = np.array(P, 'f8'); A, B = P, np.roll(P, -1, 0)
    def d(u, v):
        s = np.shape(u); u = np.ravel(u); v = np.ravel(v); m = np.full(u.shape, 1e9); c = np.zeros(u.shape, bool)
        for a, b in zip(A, B): e = b - a; t = np.clip(((u - a[0]) * e[0] + (v - a[1]) * e[1]) / (e @ e), 0, 1); m = np.minimum(m, np.hypot(u - a[0] - t * e[0], v - a[1] - t * e[1])); c ^= ((a[1] > v) != (b[1] > v)) & (u < (b[0] - a[0]) * (v - a[1]) / ((b[1] - a[1]) or 1e-12) + a[0])
        return np.where(c, -m, m).reshape(s)
    return d
soft = lambda P, n=3: P if n == 0 else soft([tuple(np.array(a) * (1 - t) + np.array(b) * t) for a, b in zip(P, P[1:] + P[:1]) for t in (.22, .78)], n - 1)      # corners cut round
INTAKE = poly(soft([(-.935, .642), (-1.135, .642), (-1.158, .60), (-1.13, .49), (-1.06, .395), (-.96, .335), (-.845, .305), (-.90, .42), (-.935, .54)], 2)); VENT = poly(soft([(.545, .605), (.50, .618), (.405, .612), (.415, .50), (.43, .36), (.425, .20), (.455, .17), (.49, .30), (.515, .48)], 1)); OUTLET = poly(soft([(1.40, -.40), (1.40, .235), (1.37, .285), (1.21, .295), (1.205, -.40)], 2)); LOUV = poly(soft([(1.035, .672), (1.035, .872), (.735, .884), (.735, .660)], 2))
MOUTH = poly(soft([(-.4, .235), (.44, .235), (.52, .258), (.67, .252), (.735, .225), (.80, .005), (.80, -.2), (-.4, -.2)], 1)); INNER = poly(soft([(-.4, .188), (.50, .188), (.555, .165), (.60, .02), (.60, -.2), (-.4, -.2)], 1)); BACK = poly(soft([(-.4, .352), (.66, .352), (.80, .335), (.845, .29), (.885, .05), (.885, -.2), (-.4, -.2)], 1)); CAVE = poly(soft([(-.4, .235), (.09, .235), (.15, .205), (.50, .198), (.565, .10), (.565, -.2), (-.4, -.2)], 1)); GRILL = poly(soft([(-.4, .688), (.36, .688), (.40, .665), (.36, .645), (-.4, .645)], 1))
SCR = poly(soft([(.20, .745), (.105, .825), (0, .898), (-.10, .953), (-.20, .995), (-.33, 1.022), (-.50, 1.028), (-.70, 1.020), (-.815, 1.006), (-.795, .765), (-.40, .742)], 2)); QTR = poly(soft([(-.935, .985), (-1.08, .948), (-1.24, .893), (-1.375, .832), (-1.30, .805), (-1.10, .785), (-.905, .772)], 2))
LC = (.700, .546); lampd = lambda x, z: np.hypot(np.abs(x) - LC[0], z - LC[1]) - .117
# ---- cutting a mesh along g = 0: gives the part with g < 0 and the part with g > 0
def split(M, g):
    p, n, T = M; g = g(p, n); g = np.where(np.abs(g) < 1e-7, 1e-7, g); s = g[T] < 0; k = s.sum(1); X = T[(k == 1) | (k == 2)]; out = []; lone = np.where((g[X] < 0).sum(1) == 1, np.argmax(g[X] < 0, 1), np.argmin(g[X] < 0, 1)) if len(X) else np.zeros(0, int); R = np.arange(len(X)); a, b, c = X[R, lone], X[R, (lone + 1) % 3], X[R, (lone + 2) % 3]
    E = np.concatenate([np.stack([a, b], 1), np.stack([a, c], 1)]); Es = np.sort(E, 1); U, inv = np.unique(Es, axis=0, return_inverse=True) if len(E) else (np.zeros((0, 2), int), np.zeros(0, int)); inv = np.ravel(inv); t = (g[U[:, 0]] / (g[U[:, 0]] - g[U[:, 1]]))[:, None]; q = p[U[:, 0]] * (1 - t) + p[U[:, 1]] * t; m = n[U[:, 0]] * (1 - t) + n[U[:, 1]] * t; m /= np.linalg.norm(m, axis=1)[:, None] + 1e-12; P2 = np.concatenate([p, q]); N2 = np.concatenate([n, m]); ab, ac = len(p) + inv[:len(X)], len(p) + inv[len(X):]; tip = np.stack([a, ab, ac], 1); rest = np.concatenate([np.stack([ab, b, c], 1), np.stack([ab, c, ac], 1)]); neg = g[a] < 0; nr = np.concatenate([neg, neg])
    for want, whole in ((True, k == 3), (False, k == 0)): out.append(pack3(P2, N2, np.concatenate([T[whole], tip[neg == want], rest[nr != want]])))
    return out
def pack3(p, n, T): u, i = np.unique(T, return_inverse=True); return p[u], n[u], i.reshape(-1, 3)
# ---- everything collected here
B = dict(std=[], glass=[], screen=[])
def add(M, col=(.05, .05, .05), prm=(.4, 0, 0, 0), cls=0, uv=None, sky=.8, kind='std', both=False):
    p, n, T = M; p = np.asarray(p, 'f8'); n = np.asarray(n, 'f8'); T = np.asarray(T)
    if both: add((p, n, T), col, prm, cls, uv, sky, kind); p = p * [-1, 1, 1]; n = n * [-1, 1, 1]; T = T[:, ::-1]
    k = len(p); sk = np.broadcast_to(np.asarray(sky, 'f8'), (k,)); view = uv(p) if callable(uv) else np.full((k, 2), -1.) if uv is None else uv
    B[kind].append(dict(p=p, n=n, T=T, col=np.broadcast_to([*np.sqrt(col), cls / 255], (k, 4)), prm=np.broadcast_to(prm, (k, 4)), uv=view, sky=np.column_stack([np.clip(sk * 2 - 1, -1, 1), n])))
def flat(p, T): p = np.asarray(p, 'f8'); T = np.asarray(T); q = p[T]; n = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]); n /= np.linalg.norm(n, axis=1)[:, None] + 1e-15; return q.reshape(-1, 3), np.repeat(n, 3, 0), np.arange(len(T) * 3).reshape(-1, 3)
def grid(P, closed=(False, False), crease=None):      # a net of points as a smooth sheet
    P = np.asarray(P, 'f8'); a, b = P.shape[:2]; d0 = (np.roll(P, -1, 0) - np.roll(P, 1, 0)) if closed[0] else np.gradient(P, axis=0); d1 = (np.roll(P, -1, 1) - np.roll(P, 1, 1)) if closed[1] else np.gradient(P, axis=1); n = np.cross(d0, d1); n /= np.linalg.norm(n, axis=2)[..., None] + 1e-15; I = np.arange(a * b).reshape(a, b); i, j = np.meshgrid(np.arange(a - (not closed[0])), np.arange(b - (not closed[1])), indexing='ij'); i = i.ravel(); j = j.ravel(); i1 = (i + 1) % a; j1 = (j + 1) % b; return P.reshape(-1, 3), n.reshape(-1, 3), np.concatenate([np.stack([I[i, j], I[i1, j], I[i1, j1]], 1), np.stack([I[i, j], I[i1, j1], I[i, j1]], 1)])
def tube(P, r, m=14, n=60):
    from scipy.interpolate import make_interp_spline as mk; P = np.array(P, 'f8'); t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; S = mk(t, P, k=min(3, len(P) - 1)); s = np.linspace(0, t[-1], n); c = S(s); d = np.gradient(c, axis=0); d /= np.linalg.norm(d, axis=1)[:, None]; u = np.cross(d, [.13, .27, .95]); u /= np.linalg.norm(u, axis=1)[:, None]; w = np.cross(d, u); a = np.linspace(0, 2 * np.pi, m, endpoint=False); return grid(c[:, None] + r * (u[:, None] * np.cos(a)[:, None] + w[:, None] * np.sin(a)[:, None]), (False, True))
def tri2(P):      # ears of a simple outline
    P = [np.array(q, 'f8') for q in P]; I = list(range(len(P))); T = []; ar = sum(P[i][0] * P[i - 1][1] - P[i - 1][0] * P[i][1] for i in I); I = I if ar < 0 else I[::-1]; cr = lambda a, b, c: (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); guard = 0
    while len(I) > 3 and guard < 9999:
        guard += 1
        for k in range(len(I)):
            a, b, c = I[k - 1], I[k], I[(k + 1) % len(I)]
            if cr(P[a], P[b], P[c]) <= 1e-12: continue
            if any(cr(P[a], P[b], P[q]) > -1e-12 and cr(P[b], P[c], P[q]) > -1e-12 and cr(P[c], P[a], P[q]) > -1e-12 for q in I if q not in (a, b, c)): continue
            T.append((a, b, c)); I.pop(k); break
        else: break
    T.append(tuple(I[:3])); return np.array(T)
def slab(P, place, d, bev=.002):      # an outline given thickness; place(u, v, w) -> points
    P = np.array(P, 'f8'); T = tri2(P); k = len(P); ar = np.sum(P[:, 0] * np.roll(P[:, 1], -1) - np.roll(P[:, 0], -1) * P[:, 1]); P0 = P if ar > 0 else P[::-1]; T = tri2(P0); f = lambda w: np.stack(place(P0[:, 0], P0[:, 1], np.full(k, w)), 1); lo, hi = f(-d / 2), f(d / 2); q = np.concatenate([lo, hi]); i = np.arange(k); j = (i + 1) % k; F = np.concatenate([T[:, ::-1], T + k, np.stack([i, j, j + k], 1), np.stack([i, j + k, i + k], 1)]); return flat(q, F)
def box(c, h, R=np.eye(3)): c = V(*c); q = np.array([[a, b, d] for a in (-1, 1) for b in (-1, 1) for d in (-1, 1)]) * h @ np.asarray(R).T + c; return flat(q, [(0, 1, 3), (0, 3, 2), (4, 6, 7), (4, 7, 5), (0, 4, 5), (0, 5, 1), (2, 3, 7), (2, 7, 6), (0, 2, 6), (0, 6, 4), (1, 5, 7), (1, 7, 3)])
def xs(y, z, F=f):      # how wide the body is at a place
    y, z = np.broadcast_arrays(np.asarray(y, 'f8'), np.asarray(z, 'f8')); lo = np.zeros(y.shape); hi = np.full(y.shape, 1.1)
    for _ in range(40): m = (lo + hi) / 2; i = F(m, y, z) < 0; lo = np.where(i, m, lo); hi = np.where(i, hi, m)
    return lo
CARB = dict(col=(.030, .030, .031), prm=(.34, .1, .75, 0), cls=3); DARK = dict(col=(.012, .012, .013), prm=(.8, 0, 0, 0)); BLK = dict(col=(.016, .016, .017), prm=(.38, 0, .3, 0)); MET = dict(col=(.42, .41, .40), prm=(.30, .95, 0, 0)); TITAN = dict(col=(.40, .34, .29), prm=(.30, .95, 0, 0)); LED = lambda c, e: dict(col=c, prm=(.3, 0, 0, e), cls=50)
# ==== the shell
H = float(sys.argv[1]) if len(sys.argv) > 1 else .010
shell = nets(H); print('shell', len(shell[2]), round(time.time() - t0, 1), 's'); outer = nets(.014, lo=(0, -2.0, .40), hi=(.86, 1.75, 1.17))
arch = lambda p, n: np.minimum(np.hypot(p[:, 1] - .93, p[:, 2] - .236) - .386, np.hypot(p[:, 1] + 1.575, p[:, 2] - .245) - .396) + 9 * (p[:, 0] < .45)
low = lambda p, n: p[:, 2] - np.interp(p[:, 1], [-2.6, -1.95, -1.9, .60, 1.2, 1.3], [.045, .045, .085, .085, .012, .012])
in_cab = lambda p: cabin(*p.T) - lower(*p.T)      # negative: this point belongs to the cabin
def ws(p, n): x, y, z = p.T; w = BELT(y) - .42 * (z - .72) - .36 * np.maximum(z - .72, 0) ** 2; d = np.minimum(w - .062 - x, np.minimum(y - (.075 - .15 * x * x), .648 - .80 * x * x - y)); return np.where(n[:, 2] > .3, -d, 9)
def rw(p, n): x, y, z = p.T; d = np.minimum(.425 - x, np.minimum(y + 1.735, -1.205 - y)); return np.where(n[:, 2] > .3, -d, 9)
def sw(p, n): return np.where(p[:, 0] > .3, np.minimum(SCR(p[:, 1], p[:, 2]), QTR(p[:, 1], p[:, 2])), 9)
lampg = lambda p, n: np.where(p[:, 1] > 1.1, lampd(p[:, 0], p[:, 2]), 9)
body = split(shell, lambda p, n: -arch(p, n))[0]; body = split(body, lambda p, n: -low(p, n))[0]
def rim(M):      # the open edges of a piece, without those on the middle of the car
    p, n, T = M; k = len(p); E = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); key = E[:, 0] * k + E[:, 1]; back = E[:, 1] * k + E[:, 0]; E = E[~np.isin(key, back)]; return E[(p[E[:, 0], 0] > 2e-3) | (p[E[:, 1], 0] > 2e-3)]
def wall(p, E, D, **kw): a, b = E[:, 0], E[:, 1]; k = len(p); add(flat(np.concatenate([p, p + D]), np.concatenate([np.stack([a, b, b + k], 1), np.stack([a, b + k, a + k], 1)])), both=True, **kw)
SOOT = dict(col=(.014, .014, .015), prm=(.62, 0, .1, 0)); MESH = dict(col=(.012, .012, .012), prm=(.9, 0, 0, 0), cls=62); FL = []
def carve(M, g, depth, floor=None, way=None, sky=.35):      # an opening: cut out, its bottom set back, a wall round it. floor: how the bottom looks; None keeps the drawing on it
    a, b = split(M, g); p, n, T = a; D = -n * depth if way is None else np.broadcast_to(V(*way) * depth, p.shape); wall(p, rim(a), D, **SOOT, sky=sky * .7); q = (p + D, n, T)
    if floor == 'keep': return b, q
    if floor is None: FL.append((q, sky))
    else: add(q, sky=sky * .6, both=True, **floor)
    return b
on = lambda c, d: np.where(c, d, 9.)
body = carve(body, lambda p, n: on((p[:, 0] > .6) & (n[:, 0] > .2) & (p[:, 1] < -.8) & (p[:, 1] > -1.2), INTAKE(p[:, 1], p[:, 2])), .055, None, (-1, .15, 0)); body = carve(body, lambda p, n: on((p[:, 0] > .6) & (n[:, 0] > .2) & (p[:, 1] < .6) & (p[:, 1] > .35), VENT(p[:, 1], p[:, 2])), .050, SOOT)
body = carve(body, lambda p, n: on((n[:, 2] > .3) & (p[:, 1] > 1.1) & (p[:, 1] < 1.5), OUTLET(p[:, 1], p[:, 0])), .075, MESH, (0, .3, -1)); body = carve(body, lambda p, n: on((n[:, 2] > .3) & (p[:, 0] > .6) & (p[:, 1] > .7) & (p[:, 1] < 1.1), LOUV(p[:, 1], p[:, 0])), .030, SOOT)
body, low_ = carve(body, lambda p, n: on((n[:, 1] > 0) & (p[:, 1] > 1.35), MOUTH(p[:, 0], p[:, 2])), .022, 'keep', (0, -1, 0)); low_ = carve(low_, lambda p, n: INNER(p[:, 0], p[:, 2]), .070, MESH, (0, -1, 0)); FL.append((low_, .6))
body, low_ = carve(body, lambda p, n: on((n[:, 1] < 0) & (p[:, 1] < -2), BACK(p[:, 0], p[:, 2])), .028, 'keep', (0, 1, 0)); low_ = carve(low_, lambda p, n: CAVE(p[:, 0], p[:, 2]), .13, SOOT, (0, 1, 0)); FL.append((low_, .6)); body = carve(body, lambda p, n: on((p[:, 1] < -2.2) & (p[:, 2] > .6) & (p[:, 2] < .73), GRILL(p[:, 0], p[:, 2])), .035, MESH, (0, 1, 0))
for g in (ws, rw, sw, lampg): a_, body = split(body, g); wall(a_[0], rim(a_), -a_[1] * .014, **BLK, sky=.5)
# glass: the untouched surface inside those holes, set in by a hair
for g, name in ((ws, 'ws'), (rw, 'rw'), (sw, 'sw'), (lampg, 'lamp')):
    q = split(outer, lambda p, n: g(p, n) - .012)[0]; q = (q[0] - q[1] * .004, q[1], q[2]); add(q, (.02, .024, .024) if name != 'lamp' else (.03, .03, .03), (.03, 0, 1, 0), 0, sky=.9, kind='glass', both=True)
    if name == 'ws': add(q, sky=.9, kind='screen', both=True)
# each piece takes its paint from the drawing it faces
front_ = lambda p, n: np.maximum(np.abs(n[:, 0]) * .95, n[:, 2] * .80) - n[:, 1] + 9 * (p[:, 1] < 1.2); rear_ = lambda p, n: np.maximum(np.abs(n[:, 0]) * .95, n[:, 2] * .75) + n[:, 1] + 9 * (p[:, 1] > -1.9)
def side_(p, n):
    cab = np.abs(n[:, 0]) - .52 * n[:, 2] + np.clip((1.085 - .13 * np.clip(-.8 - p[:, 1], 0, 1) - p[:, 2]) * 0, 0, 0); return -(cab + np.where(p[:, 2] > .73, 0, .52 * n[:, 2] - .75 * n[:, 2]))
def views(M, sky):
    F_, r = split(M, front_); K_, r = split(r, rear_); S_, T_ = split(r, side_)
    for Q, vw in ((F_, 'FF'), (K_, 'BB'), (S_, 'RL'), (T_, 'TT')):
        if len(Q[2]) == 0: continue
        for sgn, v_ in zip((1, -1), vw): p, n, T = Q; q = p * [sgn, 1, 1]; m = n * [sgn, 1, 1]; add((q, m, T if sgn > 0 else T[:, ::-1]), (.01, .08, .04), (.30, 0, 1, 0), 60, tex.uv(v_, q), sky=np.clip(.52 + .30 * n[:, 2], .3, .85) * sky)
views(body, 1)
for Q, k in FL: views(Q, k)
# ==== lamps, as in the drawing (raw/front0.jpg): a black ring with screws, a silvery bowl, two projector units one over the other, and beside them four crystal blocks that glow
a = np.linspace(0, 2 * np.pi, 72, endpoint=False)
def ysurf(x, z): lo, hi = np.full(np.shape(x), 1.0), np.full(np.shape(x), 1.95); 
def ysurf(x, z):
    lo = np.full(np.shape(x), .9); hi = np.full(np.shape(x), 1.95)
    for _ in range(40): m = (lo + hi) / 2; i = f(x, m, z) < 0; lo = np.where(i, m, lo); hi = np.where(i, hi, m)
    return lo
ring = lambda r, dy=0., back=None: (lambda x, z: np.stack([x, (ysurf(x, z) if back is None else np.full(x.shape, back) - (z - LC[1]) * .75) + dy, z], 1))(LC[0] + r * np.cos(a), LC[1] + r * np.sin(a))
add(grid([ring(.1185, .001), ring(.1165, -.004), ring(.112, -.008), ring(.1045, -.010), ring(.1035, -.016), ring(.1035, -.034)], (False, True)), (.016, .016, .017), (.36, 0, .5, 0), sky=.6, both=True)
add(grid([ring(.1035, -.034), ring(.100, 0, 1.362), ring(.088, 0, 1.338), ring(.05, 0, 1.33), ring(.001, 0, 1.33)], (False, True)), (.62, .64, .67), (.38, .60, .4, 0), sky=.8, both=True)
rr = lambda w, h, r, m=6: [(sx * (w - r) + r * np.cos(t), sy * (h - r) + r * np.sin(t)) for sx, sy, t0_ in ((1, 1, 0), (-1, 1, 1), (-1, -1, 2), (1, -1, 3)) for t in np.linspace(t0_ * np.pi / 2, (t0_ + 1) * np.pi / 2, m)]
face = lambda cu, cv, w, h, gap: min(float(ysurf(np.array([LC[0] + cu + i * w]), np.array([LC[1] + cv + j * h]))) for i in (-1, 1) for j in (-1, 1)) - gap      # a unit stands upright, as near to the glass as its corners let it
def block(cu, cv, w, h, r, yf, d, col, prm, cls=0, uv=False, sky=.6): add(slab(rr(w, h, r), lambda u, v, k: (LC[0] + cu + u, yf - d / 2 + k, LC[1] + cv + v), d), col, prm, cls, (lambda p: np.stack([(np.abs(p[:, 0]) - LC[0] - cu) / w * .5 + .5, (p[:, 2] - LC[1] - cv) / h * .5 + .5], 1)) if uv else None, sky, both=True)
def dome(cu, cv, R, high, yf, col, prm, cls=0, uv=None, sky=.7, n=12):
    t = np.linspace(np.pi / 2, .02, n); p, m, T = grid(np.stack([np.stack([LC[0] + cu + R * np.sin(q) * np.cos(a), yf + high * np.cos(q) + 0 * a, LC[1] + cv + R * np.sin(q) * np.sin(a)], 1) for q in t]), (False, True))
    if m[:, 1].mean() < 0: m = -m; T = T[:, ::-1]
    add((p, m, T), col, prm, cls, uv, sky, both=True)
def hoop(cu, cv, R, r, yf, col, prm, sky=.7): add(tube([(LC[0] + cu + R * np.cos(q), yf, LC[1] + cv + R * np.sin(q)) for q in np.linspace(0, 2 * np.pi, 25)], r, 8, 72), col, prm, sky=sky, both=True)
CH = dict(col=(.62, .63, .65), prm=(.14, .95, 0, 0)); ICE = (.86, .93, 1)
for cv in (.0375, -.0275):      # a projector unit: dark housing, chrome hoop, thick lens, a strip of prisms under it
    yf = face(0, cv, .0265, .0300, .016); block(0, cv, .0265, .0300, .0065, yf, .060, (.020, .020, .022), (.22, .2, .9, 0)); block(0, cv + .0035, .0245, .0245, .0060, yf + .0015, .003, (.20, .205, .215), (.22, .8, .6, 0)); hoop(0, cv + .0045, .0205, .0016, yf + .0035, **CH)
    dome(0, cv + .0045, .0198, .0085, yf + .0030, ICE, (.04, 0, 1, 2.4), 50, lambda p, cv=cv: np.stack([2.5 + (np.abs(p[:, 0]) - LC[0]) / .0396, 2.5 + (p[:, 2] - LC[1] - cv - .0045) / .0396], 1)); block(0, cv - .0252, .0235, .0034, .0008, yf + .0025, .004, ICE, (.10, 0, 1, .40), 50, True)
for cu in (-.0555, .0555):
    for cv in (.0370, -.0270): yf = face(cu, cv, .0232, .0158, .014); block(cu, cv, .0232, .0158, .0035, yf, .050, (.030, .030, .033), (.20, .3, .9, 0)); block(cu, cv, .0212, .0138, .0028, yf + .0045, .006, ICE, (.08, 0, 1, 4.), 50, True, .8)
for q in np.radians([20, 70, 118, 165, 215, 262, 318]): x_, z_ = .1083 * np.cos(q), .1083 * np.sin(q); dome(x_, z_, .0027, .0014, float(ysurf(np.array([LC[0] + x_]), np.array([LC[1] + z_]))) - .0095, (.25, .25, .26), (.28, .9, 0, 0), n=5)
# ==== round the wheels: dark liners, a rolled lip
for (cy, cz, r) in ((.93, .236, .386), (-1.575, .245, .396)):
    t = np.linspace(-.35, np.pi + .35, 80); yy, zz = cy + r * np.cos(t), cz + r * np.sin(t); w = xs(yy, np.maximum(zz, .02)); add(grid([np.stack([w - .001, yy, zz], 1), np.stack([w - .006, cy + (r - .004) * np.cos(t), cz + (r - .004) * np.sin(t)], 1), np.stack([w - .022, cy + (r - .003) * np.cos(t), cz + (r - .003) * np.sin(t)], 1)]), (.006, .045, .022), (.35, 0, .8, 0), sky=.4, both=True); add(grid([np.stack([w - .022, yy, zz], 1), np.stack([np.full(80, .52), yy, zz], 1)]), **DARK, sky=.10, both=True); add(slab([(cy + r * np.cos(q), cz + r * np.sin(q)) for q in np.linspace(0, 2 * np.pi, 40, endpoint=False)], lambda u, v, w: (.52 + w, u, v), .004), **DARK, sky=.05, both=True)
# ==== splitter with turned-up ends, skirts, floor
nose = lambda x, o: 1.80 - NX(x) + o
xx = np.linspace(0, .945, 60); plan = [(x, float(nose(x * .985, .085))) for x in xx] + [(.985, 1.31), (.985, 1.20)]; plan = [(-x, y) for x, y in plan[:0:-1]] + plan
P = np.array(plan); inn = P.copy(); inn[:, 1] = np.minimum(P[:, 1] - .32, 1.52); inn[:, 1] = np.maximum(inn[:, 1], 1.19); rise = np.clip((np.abs(P[:, 0]) - .80) / .18, 0, 1) ** 2 * .012; sec = lambda k, z: np.column_stack([P * (1 - k) + inn * k, z + rise * (1 - k)]); add(grid([sec(1, .004), sec(.10, .000), sec(.03, .004), sec(0, -.002), sec(-.006, -.012), sec(0, -.024), sec(.05, -.030), sec(1, -.034)]), **CARB, sky=.55)
yy = np.linspace(.47, -1.20, 90); wd = lambda z: xs(yy, np.full(90, z)); w0 = wd(.09); fl = np.interp(yy, [-1.2, -1.1, .40, .47], [.0, .0, 0, -.02]); SEC = [(-.012, .125), (.002, .092), (.008, .080), (.012, .020), (.020, .010), (.052, .004), (.060, -.006), (.056, -.024), (.040, -.032), (-.30, -.034)]
sk = [np.stack([w0 + a_ + fl, yy, np.full(90, z)], 1) for a_, z in SEC]; m = grid(sk[1:4]); m = (m[0], m[1] * np.sign((m[1] * [1, 0, 0]).sum(1))[:, None], m[2])
for s_, vw in ((1, 'R'), (-1, 'L')): q = m[0] * [s_, 1, 1]; add((q, m[1] * [s_, 1, 1], m[2]), (.03, .03, .03), (.36, 0, .6, 0), 60, tex.uv(vw, q), sky=.45)
add(grid(sk[3:]), **CARB, sky=.4, both=True); add(grid(sk[:2]), (.006, .045, .022), (.3, 0, .9, 0), sky=.5, both=True); add(flat([(-.90, 1.5, -.034), (.90, 1.5, -.034), (.90, -2.1, -.034), (-.90, -2.1, -.034)], [(0, 1, 2), (0, 2, 3)]), **DARK, sky=.05)
# ==== canards: thin plates that follow the corner of the bumper
for z0, z1 in ((.165, .275), (.052, .130)):
    t = np.linspace(0, 1, 40); y = 1.665 - .235 * t; z = z0 + (z1 - z0) * t ** 1.35; x = xs(y, z); g_ = grad(x, y, z); g_ /= np.linalg.norm(g_, axis=1)[:, None]; c = np.stack([x, y, z], 1); w = (.052 * np.sin(np.pi * np.clip(t * .62 + .06, 0, 1)) ** .7)[:, None]; o = g_ * [1, 1, 0]; o /= np.linalg.norm(o, axis=1)[:, None]; U = V(0, 0, 1); add(grid([c - o * .006 + U * .002, c + o * w * .95 + U * .003, c + o * w + U * .010, c + o * (w + .004) + U * .010, c + o * (w + .004) - U * .003, c - o * .006 - U * .002]), **CARB, sky=.6, both=True)
# ==== slats: over the front wheels, in the vents behind them, in the outlet of the bonnet
for i in range(5):
    y = 1.005 - i * .058; X = np.linspace(.672, .873, 24); zt = lambda yy: ZT.ev(X, np.full(24, yy)); top_ = np.stack([X, np.full(24, y - .050), zt(y - .050) + .016 - .010 * ((X - .772) / .10) ** 4], 1); mid = np.stack([X, np.full(24, y - .022), zt(y - .022) + .008], 1); bot = np.stack([X, np.full(24, y), zt(y) - .016], 1); add(grid([bot, mid, top_, top_ - [0, 0, .003], mid - [0, 0, .004], bot - [0, 0, .003]]), **CARB, sky=.6, both=True)
for i in range(4):
    z = .565 - i * .085; y0, y1 = .535 - i * .022, .415; X = xs(np.array([y0, y1]), np.array([z, z])); add(grid([[(X[0] - .040, y0, z + .014), (X[0] - .012, (y0 + y1) / 2, z + .006), (X[1] + .004, y1 + .005, z - .020)], [(X[0] - .040, y0, z + .010), (X[0] - .012, (y0 + y1) / 2, z + .002), (X[1] + .004, y1 + .005, z - .024)]]), **CARB, sky=.5, both=True)
for i in range(5): x = i * .062; add(box((x, 1.30, .515), (.0025, .085, .030)), **BLK, sky=.25, both=i > 0)
# ==== mirrors
c = V(.905, .035, .782); u, v_ = np.meshgrid(np.linspace(-np.pi / 2, np.pi / 2, 26), np.linspace(0, 2 * np.pi, 44, endpoint=False), indexing='ij'); pw = lambda q, e: np.sign(q) * np.abs(q) ** e; q = np.stack([.112 * pw(np.cos(u), .75) * pw(np.cos(v_), .8), .085 * pw(np.sin(u), .9), .058 * pw(np.cos(u), .75) * pw(np.sin(v_), .8)], -1); q[..., 1] = np.maximum(q[..., 1], -.040); q[..., 2] += q[..., 0] * .10; q[..., 1] -= q[..., 0] * .22; m = grid(q + c, (False, True)); s_ = np.sign(((m[0] - c) * m[1]).sum(1))[:, None]; add((m[0], m[1] * s_, m[2]), (.006, .060, .030), (.28, 0, 1, 0), sky=.75, both=True)
t = np.linspace(0, 2 * np.pi, 48, endpoint=False)
def face(a_, b_, y): q = np.stack([a_ * pw(np.cos(t), .75), np.full(48, y), b_ * pw(np.sin(t), .8)], 1); q[:, 2] += q[:, 0] * .10; q[:, 1] -= q[:, 0] * .22; return q + c
add(grid([face(.111, .0575, -.039), face(.112, .058, -.047), face(.108, .055, -.052), face(.101, .049, -.052), face(.099, .047, -.0475)], (False, True)), **BLK, sky=.6, both=True); q = face(.1, .048, -.048); add(flat(np.concatenate([q, [c + V(0, -.048, 0)]]), [(i, (i + 1) % 48, 48) for i in range(48)]), (.30, .32, .34), (.10, .95, 0, 0), sky=.8, both=True); add(tube([(.70, .105, .690), (.79, .075, .705), (.865, .045, .742)], .014, 12, 20), **BLK, sky=.6, both=True)
# ==== wing: a cambered blade, end plates, two arms that hold it from above
t = np.linspace(0, 2 * np.pi, 64, endpoint=False); cx = .5 + .5 * np.cos(t); th = .60 * .115 * 5 * .6 * (.2969 * np.sqrt(cx) - .126 * cx - .3516 * cx ** 2 + .2843 * cx ** 3 - .1015 * cx ** 4) * 1.9; yc = -2.262 - cx * .350; zc = 1.075 - .034 * np.sin(np.pi * cx ** .8) + .050 * cx ** 1.6 + np.sign(np.sin(t)) * th * .62; X = np.linspace(-.925, .925, 41); add(grid([np.column_stack([np.full(64, x), yc, zc - .018 * (abs(x) / .925) ** 3]) for x in X], (False, True)), **CARB, sky=.8)
END = soft([(-2.285, 1.135), (-2.30, .925), (-2.36, .905), (-2.52, .92), (-2.62, .95), (-2.665, 1.12), (-2.655, 1.142)], 2); add(slab(END, lambda u, v, w: (.930 + w, u, v), .010), **CARB, sky=.8, both=True)
ARM = soft([(-1.90, .815), (-1.945, .98), (-1.985, 1.085), (-2.04, 1.145), (-2.12, 1.165), (-2.36, 1.165), (-2.43, 1.150), (-2.435, 1.122), (-2.36, 1.125), (-2.17, 1.120), (-2.10, 1.090), (-2.055, 1.02), (-2.02, .90), (-2.005, .765), (-1.96, .77)], 2); add(slab(ARM, lambda u, v, w: (.435 + w + (v - .8) * .05, u, v), .013), **CARB, sky=.7, both=True)
for y in (-2.30, -2.38): add(box((.452, y, 1.168), (.012, .010, .004)), **MET, both=True)
# ==== tail: two pipes, rain light, diffuser with fins
for s_ in (1, -1):
    c = V(s_ * .062, -2.36, .158); R = lambda r, y: np.stack([c[0] + r * np.cos(a), np.full(72, y), c[2] + r * np.sin(a)], 1); add(grid([R(.044, -2.20), R(.046, -2.44), R(.0475, -2.462), R(.046, -2.468), R(.0435, -2.462), R(.041, -2.44)], (False, True)), **TITAN, sky=.6); add(grid([R(.041, -2.44), R(.039, -2.26), R(.001, -2.26)], (False, True)), (.012, .010, .009), (.7, .3, 0, 0), sky=.12)
add(tube([(-.50, -2.30, .150), (0, -2.29, .155), (.50, -2.30, .150)], .040), (.16, .13, .11), (.42, .9, 0, 0), sky=.25)
add(grid([[(x, -1.98, -.030), (x, -2.12, -.018), (x, -2.28, .018), (x, -2.44, .062), (x, -2.505, .078), (x, -2.508, .070), (x, -2.44, .052), (x, -2.28, .008)] for x in np.linspace(-.60, .60, 9)]), **CARB, sky=.45)
fin = [(-2.05, -.026), (-2.28, .012), (-2.505, .068), (-2.52, .02), (-2.52, -.085), (-2.30, -.095), (-2.08, -.070)]
for x in (.16, .345): add(slab(fin, lambda u, v, w: (x + w, u, v), .006), **CARB, sky=.4, both=True)
add(slab([(-2.02, .02), (-2.525, .075), (-2.53, -.08), (-2.30, -.10), (-2.05, -.08)], lambda u, v, w: (.600 + w, u, v), .010), **CARB, sky=.5, both=True); add(box((.655, -2.34, -.015), (.055, .175, .006)), **CARB, sky=.5, both=True); add(slab([(-2.16, .035), (-2.515, .035), (-2.52, -.085), (-2.18, -.09)], lambda u, v, w: (.712 + w, u, v), .010), **CARB, sky=.5, both=True)
yb = float(TZ(.32)); add(box((0, yb + .020, .318), (.060, .010, .036)), **BLK, sky=.6)
for i in range(5):
    for j in range(3): add(box(((i - 2) * .021, yb + .0085, .318 + (j - 1) * .020), (.0062, .0018, .0062)), **LED((1, .03, .015), 1.1))
q = np.concatenate([m['p'] for m in B['screen']]); C_ = np.linalg.lstsq(np.stack([q[:, 0] ** (2 * i) * q[:, 1] ** j for i in range(3) for j in range(4)], 1), q[:, 2], rcond=None)[0]; ZS = lambda x, y: sum(C_[i * 4 + j] * x ** (2 * i) * y ** j for i in range(3) for j in range(4))
# ==== inside: floor, dash, bulkhead, cage, seat back
add(box((0, -.40, .30), (.66, 1.05, .01)), **DARK, sky=.10); D_ = []
for x in np.linspace(-.60, .60, 25): yb = .640 - .80 * x * x; z0 = lambda y: ZS(x, y); D_.append([(x, yb - .004, z0(yb) - .12), (x, yb - .006, z0(yb) - .012), (x, yb - .05, min(z0(yb - .05) - .022, .80)), (x, min(yb - .10, .40), min(z0(min(yb - .10, .40)) - .03, .795)), (x, min(yb - .14, .30), .775), (x, min(yb - .15, .285), .60)])
add(grid(D_), (.022, .022, .023), (.85, 0, 0, 0), 4, sky=.35); add(slab([(.60, .30), (.60, .74), (.50, .86), (-.50, .86), (-.60, .74), (-.60, .30)], lambda u, v, w: (u, -1.22 + w, v), .01), (.018, .018, .019), (.7, 0, 0, 0), sky=.25)
CG = dict(col=(.10, .10, .105), prm=(.42, .1, .4, 0)); wi = lambda y, z, o=.045: float(BELT(y) - .42 * (z - .72) - .36 * max(z - .72, 0) ** 2 - o); ro = lambda y, x, o=.045: float(ROOF(y) - BOW(y) * x * x - o)
hoop = [(wi(-.66, .5), -.66, .32), (wi(-.66, .75), -.66, .75), (wi(-.66, .93), -.66, .93), (.42, -.66, ro(-.66, .42)), (.2, -.66, ro(-.66, .2)), (0, -.66, ro(-.66, 0))]; add(tube(hoop + [(-x, y, z) for x, y, z in hoop[-2::-1]], .021, 14, 120), **CG, sky=.45)
add(tube([(wi(.44, .72), .44, .60), (wi(.30, .78), .30, .775), (wi(.05, .92), .05, ro(.05, .55, .06)), (.455, -.12, ro(-.12, .455, .05)), (.45, -.35, ro(-.35, .45)), (.44, -.66, ro(-.66, .44))], .019, 14, 90), **CG, sky=.45, both=True); add(tube([(.42, -.66, 1.03), (.40, -1.10, .93), (.40, -1.55, .74)], .019), **CG, sky=.45, both=True); add(tube([(.40, -1.20, .895), (0, -.68, .60), ], .016), **CG, sky=.4, both=True); add(tube([(wi(.0, .62), .30, .52), (.56, -.62, .47)], .019), **CG, sky=.4, both=True); add(tube([(.45, -.16, ro(-.16, .45, .05)), (0, -.42, ro(-.42, 0, .04)), (-.44, -.64, ro(-.64, .44, .045))], .016), **CG, sky=.4)
# aerials on the roof
z = float(ROOF(-.72)); add(tube([(0, -.72, z - .005), (0, -.735, z + .10), (0, -.775, z + .26)], .0019, 8, 20), **BLK); add(tube([(0, -.30, float(ROOF(-.30)) - .004), (0, -.308, float(ROOF(-.30)) + .055)], .0035, 8, 8), **BLK)
# ==== pack (OFF: from the cabin's space to the hull's, see HULL in js/stage.js)
OFF = V(.005, .32, .115)
J = dict(meshes=[]); BIN = bytearray()
def put(a_, t, k): 
    while len(BIN) % 4: BIN.append(0)
    a_ = np.ascontiguousarray(a_, dict(f32='<f4', u32='<u4', u8='u1', i8='i1')[t]); r = dict(o=len(BIN), t=t, n=int(a_.size), k=k); BIN.extend(a_.tobytes()); return r
for kind, L in B.items():
    o = np.cumsum([0] + [len(m['p']) for m in L]); g = {k: np.concatenate([m[k] for m in L]) for k in ('p', 'n', 'col', 'prm', 'uv', 'sky')}; T = np.concatenate([m['T'] + s for m, s in zip(L, o)]); g['p'] = g['p'] + OFF; k = len(g['p']); u8 = lambda q: np.round(np.clip(q, 0, 1) * 255); em = g['prm'].copy(); em[:, 3] /= 4; sw_ = np.zeros((k, 4)); sw_[:, 0] = 255
    J['meshes'].append(dict(step='nine', kind=kind, tris=len(T), lo=g['p'].min(0).tolist(), hi=g['p'].max(0).tolist(), pos=put(g['p'], 'f32', 3), nrm=put(np.round(np.column_stack([g['n'], np.zeros(k)]) * 127), 'i8', 4), col=put(u8(g['col']), 'u8', 4), prm=put(u8(em), 'u8', 4), si=put(np.zeros((k, 4)), 'u8', 4), sw=put(sw_, 'u8', 4), sky=put(np.round(np.clip(g['sky'], -1, 1) * 127), 'i8', 4), idx=put(T, 'u32', 3), **({} if kind != 'std' else dict(uv=put(g['uv'], 'f32', 2))))); print(kind, k, len(T))
D = '../../data/nine'; json.dump(J, open(D + '.json', 'w')); open(D + '.bin', 'wb').write(BIN); print(len(BIN) / 1e6, 'MB', round(time.time() - t0, 1), 's')
np.savez('/tmp/north-pole/nine.npz', **{f'{kind}_{k}': np.concatenate([m[k] for m in L]) for kind, L in B.items() for k in ('p', 'n', 'col', 'uv', 'prm')}, **{f'{kind}_T': np.concatenate([m['T'] + s for m, s in zip(L, np.cumsum([0] + [len(m['p']) for m in L]))]) for kind, L in B.items()})
# windscreen for the wipers: its shape as a small polynomial
p = np.concatenate([m['p'] for m in B['screen']]) + V(0, .32, .115); A = np.stack([p[:, 0] ** (2 * i) * p[:, 1] ** j for i in range(3) for j in range(4)], 1); C = np.linalg.lstsq(A, p[:, 2], rcond=None)[0]; print('Z', C.reshape(3, 4).round(5).tolist(), 'err mm', np.abs(A @ C - p[:, 2]).max().round(4) * 1000)

yy = np.linspace(.40, .95, 12); w = BELT(yy - .32); z_ = np.array([float(ZZ) for ZZ in (np.stack([0 * yy + .5 ** (2 * i) * yy ** j for i in range(3) for j in range(4)], 1) @ C)]) - .115; hw = w - .42 * (z_ - .72) - .36 * np.maximum(z_ - .72, 0) ** 2 - .062; print('half width', np.polyfit(yy, hw, 2).round(4).tolist(), hw.round(3).tolist(), 'slope', ((z_[0] - z_[-1]) / .55).round(3)); print('body at the wheels', xs([.93, -1.575], [.63, .65]).round(3), 'roof', float(ROOF(-.45)))
