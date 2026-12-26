"""How close the car made by js/lambo is to the earlier one: python3 compare.py <folder of tools/lambo.mjs>  (needs data/car2.*)
Per step and kind: triangles, distance both ways in mm (half, 95 %, 99.5 %, most), and how the normals agree."""
import json, sys, numpy as np; from scipy.spatial import cKDTree
D = '../../data/'; P = json.load(open(D + 'car2.json')); raw = open(D + 'car2.bin', 'rb').read(); T = dict(f32='<f4', u32='<u4', u8='u1', i8='i1'); g = lambda r: np.frombuffer(raw, T[r['t']], r['n'], r['o']).reshape(-1, r['k'])
F = sys.argv[1]; Q = json.load(open(F + '/lambo.json')); b = open(F + '/lambo.bin', 'rb').read(); N = dict(Float32Array='<f4', Int8Array='i1', Uint8Array='u1', Uint32Array='<u4'); h = lambda r, k: np.frombuffer(b, N[r[2]], r[1], r[0]).reshape(-1, k)
rng = np.random.default_rng(1)
def pts(v, n, f, c, m=60000):
    t = v[f].astype(float); x = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); a = np.linalg.norm(x, axis=1); k = rng.choice(len(f), m, p=a / a.sum()); u = rng.random((m, 2)); s = u.sum(1) > 1; u[s] = 1 - u[s]; w = np.c_[1 - u.sum(1), u]; p = (t[k] * w[..., None]).sum(1); q = (n[f[k]] * w[..., None]).sum(1); return p, q / np.maximum(np.linalg.norm(q, axis=1)[:, None], 1e-9), c[f[k, 0]], a.sum() / 2
old = {(m['step'], m['kind']): m for m in P['meshes'] if m['step'].startswith(('x_', 'omirror')) or m.get('extra')}; new = {(m['step'], m['kind']): m for m in Q}
for k in sorted(set(old) | set(new)):
    if k not in old or k not in new: print(k, 'only', 'new' if k in new else 'old'); continue
    a, c = old[k], new[k]; A = pts(g(a['pos']), g(a['nrm'])[:, :3].astype(float), g(a['idx']).reshape(-1, 3).astype(int), g(a['col'])); B = pts(h(c['position'], 3), h(c['normal'], 4)[:, :3].astype(float), h(c['index'], 3).astype(int), h(c['acol'], 4)); o = []
    for X, Y in ((A, B), (B, A)):
        d, i = cKDTree(Y[0]).query(X[0], k=6); e = np.abs(((X[0][:, None] - Y[0][i]) * Y[1][i]).sum(2)); off = np.linalg.norm(X[0][:, None] - Y[0][i], axis=2); j = np.arange(len(e)); near = off[:, 0] < .02; e = np.where(near, e.min(1), off[:, 0]); s = (X[1] * Y[1][i[:, 0]]).sum(1); ok = near & (np.abs(s) > .5); q = np.percentile(e * 1e3, [50, 95, 99.5, 100]); o.append(f"{q[0]:.2f} {q[1]:.2f} {q[2]:.1f} {q[3]:.0f} | flipped {(s[ok] < 0).mean() * 100:.1f}%"); fl = ok & (s < 0); uu, nn = np.unique(X[2][fl], axis=0, return_counts=True); o[-1] += ' of colours ' + ', '.join(f'{u.tolist()}: {n / max((ok & (X[2] == u).all(1)).sum(), 1) * 100:.0f}%' for u, n in zip(uu, nn) if n > 600) if fl.mean() > .02 else ''; far = X[0][e > .012]; fc = X[2][e > .012]
        if len(far) > 60: u, n = np.unique(fc, axis=0, return_counts=True); w = u[n.argmax()]; m = (fc == w).all(1); o[-1] += f' | {len(far)} far, colour {w.tolist()} near {np.median(far[m], 0).round(2).tolist()}'
    print(f"{k[0]:16s}{k[1]:8s}{a['tris']:7d} ->{c['tris']:7d}  area {A[3]:.3f} {B[3]:.3f}\n      old to new {o[0]}\n      new to old {o[1]}")
