"""The small bolts of the Lamborghini: python3 bolts.py  ->  'bolts' in data/lambo.json (step, place, direction, size)
Drawn as lines along the joints of the right side (metres: right, ahead, up), evenly spaced and mirrored; each bolt is then seated on the panels that js/lambo builds: it slides up to 12 mm to the flattest spot and stands square to it."""
import json, os, subprocess, sys, tempfile, numpy as np; from scipy.spatial import cKDTree
LINES = [      # step, how many, corners of the line
    ('x_front', 3, (.842, 1.675, .465), (.790, 1.760, .455), (.705, 1.835, .440)),      # joint of nose and wing
    ('x_front', 3, (.860, 1.660, .200), (.840, 1.690, .280), (.825, 1.712, .350)), ('x_front', 1, (.975, 1.350, .445)),      # front of the wheel arch
    ('x_front', 2, (.755, 1.840, .388), (.790, 1.740, .335)), ('x_front', 3, (.690, 1.810, .136), (.650, 1.860, .136), (.640, 1.950, .082)), ('x_front', 2, (.535, 1.937, .220), (.467, 1.984, .286)),      # frame of the air inlet
    ('x_wings', 3, (.774, 1.765, .461), (.813, 1.560, .571)), ('x_wings', 1, (.868, .575, .669)),
    ('x_sills', 9, (.950, -.850, .163), (.950, .350, .163)), ('x_sills', 3, (.923, .440, .076), (.930, .610, .077)),
    ('x_rear_wings', 4, (1.001, -.811, .342), (1.005, -.910, .495), (1.002, -.997, .645)), ('x_rear_wings', 2, (.984, -1.227, .430), (1.003, -1.315, .485)),      # behind the side inlet
    ('x_rear_wings', 3, (.955, -1.170, .330), (.950, -1.225, .125)), ('x_rear_wings', 3, (.968, -.566, .244), (.989, -.767, .305)), ('x_rear_wings', 2, (.908, -2.278, .552), (.888, -2.311, .657)),
    ('x_tail', 7, (.396, -2.549, .575), (.490, -2.553, .518), (.604, -2.531, .413), (.689, -2.483, .350), (.769, -2.434, .280), (.834, -2.379, .204), (.867, -2.290, .179)), ('x_tail', 2, (.397, -2.474, .577), (.464, -2.450, .530)), ('x_tail', 2, (.942, -2.200, .177), (.957, -2.087, .146))]
CAP = ('x_rear_wingsR', .815, -.975, .0585)      # the filler cap: a ring of six, looked for from above
FEET = [(x, y) for x in (.309, .361) for y in (-2.53, -2.43, -2.33)]; ENDS = [(-2.58, 1.03), (-2.45, 1.005), (-2.30, .985)]      # feet and end plates of the rear wing
HERE = os.path.dirname(os.path.abspath(__file__)); R = HERE + '/../..'; D = tempfile.mkdtemp(); DATA = R + '/data/lambo.json'; J = json.load(open(DATA)); old = J['bolts']; was = open(DATA).read()
J['bolts'] = []; js = open(R + '/tools/lambo.mjs').read().replace("D + 'data/lambo.json'", f"'{D}/shape.json'"); json.dump(J, open(D + '/shape.json', 'w')); open(R + '/tools/.bolts.mjs', 'w').write(js)
try: subprocess.run(['node', R + '/tools/.bolts.mjs', D], check=True)
finally: os.remove(R + '/tools/.bolts.mjs')
L = json.load(open(D + '/lambo.json')); raw = open(D + '/lambo.bin', 'rb').read(); T = dict(Float32Array='<f4', Int8Array='i1', Uint8Array='u1', Uint32Array='<u4'); g = lambda r, k: np.frombuffer(raw, T[r[2]], r[1], r[0]).reshape(-1, k); rng = np.random.default_rng(3); SK = {}
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)
def skin(step):
    """a dense cloud of places on one step's panels, with directions"""
    if step in SK: return SK[step]
    P, N = [], []
    for m in L:
        if m['step'] != step or m['kind'] in ('glass', 'lens'): continue
        v, n, f = g(m['position'], 3).astype(float), g(m['normal'], 4)[:, :3].astype(float), g(m['index'], 3).astype(int); t = v[f]; a = np.linalg.norm(np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]), axis=1); k = rng.choice(len(f), 900000, p=a / a.sum()); u = rng.random((len(k), 2)); s = u.sum(1) > 1; u[s] = 1 - u[s]; w = np.c_[1 - u.sum(1), u][..., None]; P.append((t[k] * w).sum(1)); N.append(unit((n[f[k]] * w).sum(1)))
    P, N = np.vstack(P), np.vstack(N); SK[step] = P, N, cKDTree(P); return SK[step]
def seat(step, p, reach=.012, out=None, face=.0062):
    """the flattest spot near p: a plane through the places under the head, facing out"""
    P, N, K = skin(step); d, i = K.query(p); best = None; q0 = P[i]; mid = N[i]
    c = [i, *rng.permutation(K.query_ball_point(q0, reach))[:260]]
    for j in c:
        n = N[j]
        if n @ mid < .6 or out is not None and n @ out < .3: continue
        k = np.array(K.query_ball_point(P[j], face * 1.5)); k = k[N[k] @ n > .5]
        if len(k) < 12: continue
        e = unit(np.linalg.svd(P[k] - P[k].mean(0), full_matrices=False)[2][2]); e = e * np.sign(e @ n); h = (P[k] - P[j]) @ e; bump = np.percentile(np.abs(h - np.median(h)), 95); a, b = np.linalg.svd(e[None])[2][1:]; ang = np.arctan2((P[k] - P[j]) @ a, (P[k] - P[j]) @ b); hole = np.diff(np.sort(np.r_[ang, ang.min() + 2 * np.pi])).max()      # a gap in the round means the spot hangs over an edge
        cost = bump * 1e3 + np.linalg.norm(P[j] - q0) * 60 + max(hole - 1.2, 0) * 2
        if best is None or cost < best[0]: best = (cost, P[j] + e * np.median(h), e, bump, d)
    return best
B, far = [], []
def put(step, p, r, on=None, **o):
    s = seat(on or step, np.array(p, float), **o); assert s, (step, p); far.append((s[4] * 1e3, s[3] * 1e3, step)); B.append([step, *(s[1] + s[2] * .0004 * r).round(4).tolist(), *s[2].round(3).tolist(), r])
for step, n, *c in LINES:
    c = np.array(c); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))]; at = np.stack([np.interp(np.linspace(0, s[-1], n), s, c[:, k]) for k in range(3)], 1)
    for p in at:
        for sd, side in ((1, 'R'), (-1, 'L')): put(step + side if step in ('x_wings', 'x_sills', 'x_rear_wings') else step, p * [sd, 1, 1], 1.)
P, N, K = skin(CAP[0])
for a in np.arange(6) * np.pi / 3: x, y = CAP[1] + CAP[3] * np.cos(a), CAP[2] + CAP[3] * np.sin(a); k = np.flatnonzero((np.hypot(P[:, 0] - x, P[:, 1] - y) < .004) & (N[:, 2] > .5)); put(CAP[0], (x, y, P[k, 2].max()), .9, reach=.002, out=np.array([0, 0, 1.]))
P, N, K = skin('x_tail')      # the feet are screwed to the tail panel, but come and go with the wing
for x, y in FEET:
    for sd in (1, -1): k = np.flatnonzero((np.hypot(P[:, 0] - sd * x, P[:, 1] - y) < .006) & (N[:, 2] > .5) & (P[:, 2] < .9)); put('x_spoiler', (sd * x, y, P[k, 2].max()), 1.2, on='x_tail', reach=.003, out=np.array([0, 0, 1.]))
for y, z in ENDS:
    for sd in (1, -1): put('x_spoiler', (sd * .833, y, z), 1.1, reach=.003, out=np.array([sd, 0, 0.]))
far = sorted(far, reverse=True); print(len(old), 'before,', len(B), 'now; drawn line to panel, most (mm):', [(round(a, 1), s) for a, b, s in far[:6]], ' unevenness under a head, most (mm):', [(round(b, 2), s) for b, s in sorted(((b, s) for a, b, s in far), reverse=True)[:6]])
if old: d = cKDTree(np.array([b[1:4] for b in old])).query(np.array([b[1:4] for b in B]))[0] * 1e3; print('to the nearest earlier bolt (mm): half within %.1f, 90 %% within %.0f, most %.0f' % tuple(np.percentile(d, [50, 90, 100])))
if '--dry' in sys.argv: sys.exit()
assert open(DATA).read() == was; J['bolts'] = B; json.dump(J, open(DATA, 'w'), separators=(',', ':'))
