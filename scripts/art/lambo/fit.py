"""The Lamborghini's measured shape as numbers for js/lambo: python3 fit.py [folder with exterior_panels.npz]  ->  data/lambo.json
Each panel is a border (points, normals, how far its edge is rolled in) and a net of spline control heights over a flat plane; long narrow ones are two rails. js/lambo/panels.js makes the surfaces. Needs numpy and scipy."""
import sys, json, os, time, numpy as np, scipy.sparse as sp
from scipy.sparse.linalg import splu
from scipy.spatial import cKDTree
from concurrent.futures import ProcessPoolExecutor
SRC = sys.argv[1] if len(sys.argv) > 1 else '../../../aventador-onboard/v4/data'; z = np.load(SRC + '/exterior_panels.npz', allow_pickle=True); unit = lambda a: a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-20)
REG = .01; SINK = dict(lamp_bowl=.055, tail_bowl=.030, grille=.050, well=.045, scoop_mouth=.060, exhaust=.10, tail_open=.07, bumper_vent=.04, tail_panel=.014); CREASED = ('door_side',); POINTS = ('wing',)
def basis(x, n, g):      # uniform cubic: index of the first of four, weights, slopes
    i = np.clip(np.floor(x).astype(int), 0, n - 4); t = x - i; a = [(1 - t) ** 3 / 6, (3 * t ** 3 - 6 * t * t + 4) / 6, (-3 * t ** 3 + 3 * t * t + 3 * t + 1) / 6, t ** 3 / 6]; b = [-(1 - t) ** 2 / 2, (9 * t * t - 12 * t) / 6, (-9 * t * t + 6 * t + 3) / 6, t * t / 2]; return i, np.stack(a, 1), np.stack(b, 1) / g
def rows(q, lo, g, nx, ny):
    i, a, da = basis((q[:, 0] - lo[0]) / g, nx, g); j, b, db = basis((q[:, 1] - lo[1]) / g, ny, g); r = np.repeat(np.arange(len(q)), 16); c = ((i[:, None] + np.arange(4))[:, :, None] * ny + (j[:, None] + np.arange(4))[:, None, :]).ravel(); M = lambda u, w: sp.csr_matrix(((u[:, :, None] * w[:, None, :]).ravel(), (r, c)), (len(q), nx * ny)); return M(a, b), M(da, b), M(a, db)
def one(n):
    G = lambda k: z[f'{n}|{k}']; v, nr, f, nb, sym, w = G('v'), G('n'), G('f'), int(G('nb')), bool(G('sym')), unit(G('w')); T = v[f]; roll = len(v) > 4 * nb - 1 and np.allclose(v[-3 * nb:-2 * nb], v[:nb], atol=1e-9); L = len(v) - 3 * nb if roll else len(v); o = dict(mat=str(G('mat')), sym=int(sym))
    lip = np.zeros(nb); wt = np.zeros(nb)
    if roll: r1, r2, r3 = v[L:L + nb], v[L + nb:L + 2 * nb], v[L + 2 * nb:]; wt = np.linalg.norm(r2 - r1, axis=1) / (.0009 * np.hypot(1, .4)); lip = np.linalg.norm(r3 - r2, axis=1)
    o['b'] = np.round(v[:nb] * 5e4).astype(int).ravel().tolist(); o['n'] = np.round(unit(nr[:nb]) * 1e3).astype(int).ravel().tolist()
    if roll: o['r'] = np.round(lip * 1e4).astype(int).tolist()
    if n in SINK: o['sink'] = SINK[n]
    for m in range(2, 60):       # two rails? then the border runs along one, down, back along the other
        if 2 * m - 4 > nb or (nb - 2 * m + 4) % 2: continue
        k = (nb - 2 * m + 4) // 2
        if k < 2 or L != m * k: continue
        a = v[:k]; b = v[k + m - 2:2 * k + m - 2][::-1]; s = np.linspace(0, 1, m)[1:-1, None, None]; g = (a * (1 - s) + b * s)[:, 1:-1].reshape(-1, 3)
        if len(g) == 0 or np.linalg.norm(g - v[nb:L], axis=1).max() < .006: o.update(rail=[m, k], w=np.round(w, 5).tolist()); return n, o, f'{n:14s} rails {m} x {k}, {0 if not len(g) else np.linalg.norm(g - v[nb:L], axis=1).max() * 1e3:.2f} mm'
    if n in POINTS: i = np.unique(f[(f < L).all(1)]); i = i[i >= nb]; c = v[:nb].mean(0); o.update(p=np.round(v[i] * 5e4).astype(int).ravel().tolist(), m=np.round(unit(nr[i]) * 1e3).astype(int).ravel().tolist(), O=np.round(c, 6).tolist(), w=np.round(w, 6).tolist()); return n, o, f'{n:14s} {len(i)} measured points'      # noisy heights under calm directions: no surface through them is smooth, the points with their own directions are
    e1 = np.array([1., 0, 0]) if sym else unit(np.cross([0, 1., 0] if abs(w[1]) < .9 else [0, 0, 1.], w)); e2 = np.cross(w, e1); O = v[:nb].mean(0) * ([0, 1, 1] if sym else [1, 1, 1]); q = (v[:L] - O) @ np.stack([e1, e2, w]).T; N = nr[:L] @ np.stack([e1, e2, w]).T; use = np.unique(f[(f < L).all(1)]); inn = use[(use >= nb) & (np.abs(N[use, 2]) > .15)]
    tt = f[(f < L).all(1)]; F_ = unit(np.cross(v[tt[:, 1]] - v[tt[:, 0]], v[tt[:, 2]] - v[tt[:, 0]])); off = np.zeros(len(v)); np.maximum.at(off, tt.ravel(), np.degrees(np.arccos(np.clip(np.abs((F_[:, None] * nr[tt]).sum(-1)), 0, 1))).ravel()); ok = off < 5
    near = cKDTree(v[use]).query_ball_point(v[use], .014); calm = np.zeros(len(v), bool); calm[use] = [np.percentile(np.degrees(np.arccos(np.clip(nr[use[p]] @ nr[i], -1, 1))), 80) < 9 for i, p in zip(use, near)]; good = ok | calm; trust = np.where(ok, 1., np.where(calm, .02, 1.))      # where facets and directions disagree: with calm directions the heights are noisy and hardly count, otherwise it is a crease and the directions are left out
    inn = inn[good[inn]]; a_, b_ = tt.ravel(), tt[:, [1, 2, 0]].ravel(); s_ = ((nr[a_] * nr[b_]).sum(1) > .9986) & (np.abs(N[a_, 2]) > .15) & (np.abs(N[b_, 2]) > .15) & (np.linalg.norm(q[a_] - q[b_], axis=1) < .025) & ok[a_] & ok[b_]; a_, b_ = a_[s_], b_[s_]
    def mid(t): d = q[b_] - q[a_]; sa, sb = [-(N[i, :2] * d[:, :2]).sum(1) / N[i, 2] for i in (a_, b_)]; w_ = t * t * (3 - 2 * t); return np.c_[q[a_, :2] + d[:, :2] * t, q[a_, 2] * (1 - w_) + q[b_, 2] * w_ + sa * t * (1 - t) ** 2 - sb * t * t * (1 - t)], unit(N[a_] * np.sign(N[a_, 2:]) * (1 - t) + N[b_] * np.sign(N[b_, 2:]) * t)
    (M1, N1), (M2, N2) = [[np.vstack(x) for x in zip(*[mid(t) for t in ts])] for ts in ((.25, .5, .75), (.125, .375, .625))]
    for g in (.060, .042, .030, .021, .015, .0105, .0075, .0055):
        lo = q[use, :2].min(0) - g; nx, ny = [int(np.ceil((q[use, k].max() - lo[k]) / g)) + 4 for k in (0, 1)]
        if nx * ny > 60000: break
        A, _, _ = rows(q[use], lo, g, nx, ny); _, X, Y = rows(q[inn], lo, g, nx, ny); k, on = (.012, .7) if g < .011 else (.25 * g, 0.); W = np.where(use < nb, .15, 1.) * trust[use]; I = sp.identity; d2 = lambda n_: sp.diags([1., -2., 1.], [0, 1, 2], (n_ - 2, n_)); B1, X1, Y1 = rows(M1, lo, g, nx, ny); S = sp.vstack([sp.kron(d2(nx), I(ny)), sp.kron(I(nx), d2(ny))]) * REG
        M = sp.vstack([sp.diags(W) @ A, k * X, k * Y, on * B1, on * k * X1, on * k * Y1, S]).tocsr(); y = np.r_[W * q[use, 2], -k * N[inn, 0] / N[inn, 2], -k * N[inn, 1] / N[inn, 2], on * M1[:, 2], -on * k * N1[:, 0] / N1[:, 2], -on * k * N1[:, 1] / N1[:, 2], np.zeros(S.shape[0])]; h = splu((M.T @ M + 1e-12 * I(nx * ny)).tocsc()).solve(M.T @ y); _, Xm, Ym = rows(M2, lo, g, nx, ny); Pm = unit(np.c_[-(Xm @ h), -(Ym @ h), np.ones(len(M2))]); wav = np.degrees(np.arccos(np.clip((Pm * N2).sum(1), -1, 1))) if len(M2) else np.zeros(1); e = np.abs(A @ h - q[use, 2])[(use >= nb) & (trust[use] > .5)] * 1e3; e = e if len(e) else np.zeros(1); P = unit(np.c_[-(X @ h), -(Y @ h), np.ones(len(inn))]); an = np.degrees(np.arccos(np.clip((P * N[inn] * np.sign(N[inn, 2:])).sum(1), -1, 1))) if len(inn) else np.zeros(1)
        if np.percentile(e, 98) < .20 and np.percentile(an, 90) < 1.5: break
    o.update(O=np.round(O, 6).tolist(), w=np.round(w, 6).tolist(), g=g, lo=np.round(lo, 6).tolist(), nx=nx, ny=ny, h=np.round(h * 1e5).astype(int).tolist(), cell=.005 if n in CREASED else .010); return n, o, f'{n:14s} net {nx:3d} x {ny:3d} at {g * 1e3:4.1f} mm; off by {np.median(e):.3f} mm, 98% {np.percentile(e, 98):.2f}, most {e.max():.2f}; slope 90% {np.percentile(an, 90):.2f} deg; between points 95% {np.percentile(wav, 95):.2f}, 99.5% {np.percentile(wav, 99.5):.2f}'
if __name__ == '__main__':
    t = time.time(); names = [str(n) for n in z['names'] if str(n)[:-5] not in SINK and str(n) != 'tail_bowl']; out = {}
    with ProcessPoolExecutor(5) as E:
        for n, o, m in E.map(one, names): out[n] = o; print(m)
    v = z['taillight|v'][:, [0, 2]]; y = z['taillight|v'][:, 1]; c = np.array([.67, .59]); s = np.array([.25, .15]); q = (v - c) / s; T = [(i, j) for i in range(4) for j in range(4 - i)]; k = np.linalg.lstsq(np.stack([q[:, 0] ** i * q[:, 1] ** j for i, j in T], 1), y, rcond=None); print('lamp glass as a cubic, off by mm', np.abs(np.stack([q[:, 0] ** i * q[:, 1] ** j for i, j in T], 1) @ k[0] - y).max() * 1e3)
    marks = dict(zip(z['marks'].tolist(), z['marks_p'].round(5).tolist())); keep = ['61924', '55386', '53130', '52526', '56551', '60468'] + [f'cap{i}' for i in range(7)]
    old = json.load(open('../../data/lambo.json')) if os.path.exists('../../data/lambo.json') else {}; J = dict(bolts=old.get('bolts', []), panels=out, marks={m: marks[m] for m in keep}, glass=k[0].round(7).tolist()); p = '../../data/lambo.json'; json.dump(J, open(p, 'w'), separators=(',', ':')); print(len(out), 'panels', round(os.path.getsize(p) / 1e6, 2), 'MB', round(time.time() - t, 1), 's')
