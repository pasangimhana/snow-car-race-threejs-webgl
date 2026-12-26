"""The driver's gear, thinned by our own tools: python3 thin.py [--dry]      full surfaces (Python, ../aventador-onboard/v4/data/gear_*.npz) -> tools/simplify.mjs (meshoptimizer) -> data/cockpit.*
Every point that is left is a point of the full surface, so its normal, joint weights and picture place are read straight from there. The older file, thinned by another program, is only asked for what is not shape: the parts' colours, how much sky a place sees, when it was built, and how far the helmet's lining was moved inwards."""
import json, os, subprocess, sys, tempfile, numpy as np
from scipy.spatial import cKDTree
HERE = os.path.dirname(os.path.abspath(__file__)); R = HERE + '/../..'; V4 = R + '/../aventador-onboard/v4'; HC = np.array([-.37, -.45427051, .93196107]); T = dict(f32='<f4', u32='<u4', u16='<u2', u8='u1', i8='i1'); OLD = os.environ.get('OLD', R + '/data/cockpit')
P = json.load(open(OLD + '.json')); raw = open(OLD + '.bin', 'rb').read(); get = lambda r: np.frombuffer(raw, T[r['t']], r['n'], r['o']).reshape(-1, r['k'])
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)
J = [str(x) for x in np.load(V4 + '/data/body_joints.npz')['names']]; BONE = {n: i + 2 for i, n in enumerate(J)}; BONE.update(car=0, wheel=1, trunk=BONE['t3'], pelvic=BONE['l3'])
def wts(names, w):
    w = np.asarray(w, float); i = np.argsort(-w, 1)[:, :4]; q = np.take_along_axis(w, i, 1); b = np.array([BONE[n] for n in names])[i]
    if q.shape[1] < 4: k = 4 - q.shape[1]; q = np.c_[q, np.zeros((len(q), k))]; b = np.c_[b, np.zeros((len(q), k), int)]
    s = q.sum(1, keepdims=True); return b, np.where(s > 1e-6, q / np.maximum(s, 1e-9), [1, 0, 0, 0])
F_ = {}; full = lambda n: F_.setdefault(n, np.load(f'{V4}/data/gear_{n}.npz')); LITE = {}; lite = lambda n: LITE.setdefault(n, np.load(f'{V4}/data/gear_lite_{n}.npz')) if n not in LITE else LITE[n]
# order inside each mesh, as the packer laid it: file, part, may be off by (mm)
H = lambda *p: [('helmet', q, .5) for q in p]
PARTS = {('belts', 'std'): [('belts', q, .5) for q in 'web thread steel steel_dark red cap bolt padding tab label'.split()], ('boots', 'std'): [('boots', f'{s}_{q}', .5) for s in 'RL' for q in ('upper', 'lace', 'strap')], ('soles', 'std'): [('boots', s + '_sole', .5) for s in 'RL'],
         ('face', 'std'): [('face', q, .5) for q in ('skin', 'hood', 'hair', 'eyes')], ('gloves', 'std'): [('gloves', q, .4) for q in ('R', 'R_tab', 'L', 'L_tab')], ('hans', 'std'): [('hans', q, .5) for q in ('carbon', 'pad')], ('helmet', 'helmet_L'): [('helmet', 'shell', .4)], ('helmet', 'helmet_R'): [('helmet', 'shell', .4)], ('helmet', 'visor'): [('helmet', 'visor', .6)],
         ('helmet', 'std'): [('helmet', 'shell', .6), *H('trim', 'visorseal', 'necktrim', 'eps', 'lining', 'cheek', 'roll', 'spoiler', 'ventcover', 'pivot', 'stud', 'post', 'grille', 'visortab', 'strap', 'dring'), *[('extra', q, .5) for q in 'ring disc lever pin cable plug collar band clip pair'.split()], *[('tether', q, .5) for q in ('web', 'clip')]]}
WHOLE = 'cap bolt tab label R_lace L_lace R_tab L_tab stud post visortab pin cable plug collar band pair'.split()      # never went through the other program
def run(list_):
    d = tempfile.mkdtemp(); o = 0; b = bytearray(); L = []
    for v, f, err, ratio, area in list_: v = (v - v.mean(0)).astype('<f4').tobytes(); f = f.astype('<u4').tobytes(); L.append(dict(v=[len(b), len(v) // 12], i=[len(b) + len(v), len(f) // 4], err=err * 1e-3, ratio=ratio, area=area)); b += v + f
    json.dump(L, open(d + '/a.json', 'w')); open(d + '/a.bin', 'wb').write(b); subprocess.run(['node', R + '/tools/simplify.mjs', d + '/a.json', d + '/a.bin', d + '/b.bin'], check=True); n = json.load(open(d + '/b.bin.json')); q = np.fromfile(d + '/b.bin', '<u4'); out = np.split(q, np.cumsum(n)[:-1]); return [x.reshape(-1, 3).astype(int) for x in out]
# where each part lies in the old mesh
old, jobs = {}, []
for m in P['meshes']:
    key = (m['step'], m['kind'])
    if key not in PARTS: continue
    v, f = get(m['pos']).astype(float), get(m['idx']).reshape(-1, 3).astype(int); inner = key == ('helmet', 'std'); at = 0; seg = []
    own = np.full(len(v), -1)
    for i, (file, p, e) in enumerate(PARTS[key]):
        head = file in ('helmet', 'face') or p in ('ring', 'disc', 'lever', 'pin'); q = lite(file)[p + '_v'].astype(float) + (HC if head else 0); hit = cKDTree(q).query(v)[0] < 2e-6; own[hit & (own < 0)] = i
    if inner: u = own < 0; own[:np.flatnonzero(own == 1)[0]] = 0; r = np.flatnonzero(u & (own != 0)); c = get(m['col'])[r]; own[r] = np.where((c == c[0]).all(1), 4, 5)
    own = np.maximum.accumulate(own); assert (np.diff(own) >= 0).all() and own[0] == 0, key; old[key] = (m, v, f, own)
    for i, (file, p, e) in enumerate(PARTS[key]):
        head = file in ('helmet', 'face') or p in ('ring', 'disc', 'lever', 'pin'); k = np.flatnonzero(own == i); part = dict(key=key, i=i, file=file, p=p, k=k, tris=int((own[f[:, 0]] == i).sum())); jobs.append(part)
        if p in WHOLE: part['keep'] = True; continue
        z = full(file); V = z[p + '_v'].astype(float) + (HC if head else 0); F = z[p + '_f'].astype(int); F = np.vstack([F[:, :3], F[:, [0, 2, 3]]]) if F.shape[1] == 4 else F; F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]; N = unit(z[p + '_n'].astype(float))
        if p == 'shell': c = V[F].mean(1) - HC; out = (N[F].mean(1) * unit(c - [0, .015, 0])).sum(1) > -.15; sd = c[:, 0] >= 0; F = F[~out if key[1] == 'std' else out & (sd == (key[1] == 'helmet_R'))]
        u, inv = np.unique(F, return_inverse=True); part.update(V=V[u], N=N[u], F=inv.reshape(-1, 3), u=u, err=e, z=z)
todo = [j for j in jobs if 'keep' not in j]
GOAL = float(os.environ.get('TRIS', 1.)); wait = todo; most = dict(eps=2., lining=2.); fine = lambda j: j['p'] == 'visor' or j['p'] == 'shell' and j['key'][1] != 'std'      # the polished parts mirror every facet: there the error counts, not the number
for turn in range(9):      # as many triangles as before: where the allowed error leaves more, it grows step by step, but never past 1.2 mm (2 mm inside the helmet)
    for j, F in zip(wait, run([(j['V'], j['F'], (.2 if j['p'] == 'visor' else .15) if fine(j) else j['err'], 0 if fine(j) else j['tris'] * GOAL / len(j['F']), .03 if turn < 3 else .10 if turn < 6 else .3) for j in wait])): j['F2'] = F
    wait = [j for j in wait if not fine(j) and len(j['F2']) > (1.5 if j['p'] == 'web' else 1.12) * GOAL * j['tris'] + 60 and (j['err'] < most.get(j['p'], 1.2) or turn < 7)]
    for j in wait: j['err'] = min(j['err'] * 1.35, most.get(j['p'], 1.2))
    if not wait: break
def bary(p, V, F, k=12):
    """how far points are from a surface (nearest of the triangles round the nearest points)"""
    t = V[F]; c = t.mean(1); r = np.linalg.norm(t - c[:, None], axis=2).max(1); _, i = cKDTree(c).query(p, k=min(max(k, 200 if len(F) < 6000 else k), len(F))); best = np.full(len(p), 9.)
    for q in i.reshape(len(p), -1).T:
        a, b, d = t[q, 0], t[q, 1], t[q, 2]; e0, e1, w = b - a, d - a, p - a; A, B, C, D, E = [(x * y).sum(1) for x, y in ((e0, e0), (e0, e1), (e1, e1), (w, e0), (w, e1))]; g = np.maximum(A * C - B * B, 1e-20); y, z = (C * D - B * E) / g, (A * E - B * D) / g; ins = (y >= 0) & (z >= 0) & (y + z <= 1); d1 = np.linalg.norm(w - y[:, None] * e0 - z[:, None] * e1, axis=1)
        def seg(o, s): x = p - o; h = np.clip((x * s).sum(1) / np.maximum((s * s).sum(1), 1e-20), 0, 1); return np.linalg.norm(x - h[:, None] * s, axis=1)
        best = np.minimum(best, np.where(ins, d1, np.minimum(np.minimum(seg(a, e0), seg(a, e1)), seg(b, d - b))))
    return best
new = {}; rng = np.random.default_rng(1); print(f'{"part":22s}{"full":>8s}{"before":>8s}{"now":>8s}   full surface lies within, 99 % (mm): before, now')
for key, (m, v, f, own) in old.items():
    S = {k: [] for k in ('pos', 'nrm', 'col', 'prm', 'si', 'sw', 'ord', 'uv', 'sky')}; I = []; n = 0; a = {k: get(m[k]) for k in S if isinstance(m.get(k), dict)}
    for j in (j for j in jobs if j['key'] == key):
        k = j['k']; ff = f[own[f[:, 0]] == j['i']]
        if 'keep' in j:
            for q in a: S[q].append(a[q][k])
            I.append(ff - k[0] + n); n += len(k); continue
        u, inv = np.unique(j['F2'], return_inverse=True); p, N, F = j['V'][u], j['N'][u], inv.reshape(-1, 3); src = j['u'][u]; ov, on = v[k], unit(a['nrm'][k][:, :3].astype(float))
        inner = key == ('helmet', 'std') and j['i'] in (0, 4, 5)
        if inner:      # the old lining was pulled inwards by 2 to 16 mm so that it cannot show through the shell; the new one follows the same field
            q = json.load(open(R + '/../aventador-onboard/workflow/app/data/car2.json')); mm = [x for x in q['meshes'] if (x['step'], x['kind']) == key][0]['pos']; was = np.fromfile(R + '/../aventador-onboard/workflow/app/data/car2.bin', '<f4', mm['n'], offset=mm['o']).reshape(-1, 3).astype(float)[k]; d, i = cKDTree(was).query(p, k=8); w = 1 / (d + 1e-4) ** 2; w /= w.sum(1, keepdims=True); p = p + ((ov - was)[i] * w[..., None]).sum(1)
        d, i = cKDTree(np.c_[ov, on * .012]).query(np.c_[p, N * .012], k=min(4, len(ov))); w = 1 / (d + 1e-5) ** 2; w /= w.sum(1, keepdims=True); mix = lambda q: (q[i].astype(float) * w[..., None]).sum(1)      # nearest places that face the same way
        S['pos'].append(p.astype('<f4')); S['nrm'].append(np.c_[np.round(N * 127), np.zeros(len(N))].astype(np.int8)); sky = mix(a['sky'][k]); sky[:, 1:] = unit(sky[:, 1:]) * 127; S['sky'].append(np.round(sky).clip(-128, 127).astype(np.int8)); z = j['z']; names = None
        if 'ord' in a: S['ord'].append(mix(a['ord'][k]).astype('<f4'))
        if 'uv' in a: import importlib; sys.path[:0] = [V4 + '/scripts']; sys.dont_write_bytecode = True; chart = importlib.import_module('gear_body').chart; S['uv'].append(np.asarray(chart(z['shell_v'].astype(float), 1 if key[1] == 'helmet_R' else -1))[src].astype('<f4'))
        if j['p'] in 'RL' and j['file'] == 'gloves':      # the glove: seams darker, a white piping on the back of the hand
            s = j['p']; C0, W0 = a['col'][k][:, :3], None; back = np.clip((z[s + '_dors'][src] - .02) / .2, 0, 1); pipe = np.abs(z[s + '_pipe'][src] - .0062) < .0014; white = pipe & (back > .3); deep = np.clip(z[s + '_deep'][src], 0, 1); top = np.unique(C0, axis=0); j['cols'] = len(top); base, wh = np.array(j_base := [C0[C0.sum(1) < 330].max(0), C0[C0.sum(1) >= 330].max(0) if (C0.sum(1) >= 330).any() else C0.max(0)]); c = np.round(base * (1 - .35 * deep)[:, None]); c[white] = wh; S['col'].append(np.c_[c, np.full(len(c), a['col'][k[0], 3])].astype(np.uint8))
        else: assert (a['col'][k] == a['col'][k[0]]).all(), (key, j['p']); S['col'].append(np.repeat(a['col'][k[:1]], len(u), 0))
        assert (a['prm'][k] == a['prm'][k[0]]).all(); S['prm'].append(np.repeat(a['prm'][k[:1]], len(u), 0))
        if j['file'] in ('gloves', 'boots', 'belts', 'tether') or j['file'] == 'extra' and j['p'] == 'clip':
            names = ['trunk', 'pelvic', 'car'] if j['file'] == 'belts' else ['head', 'trunk'] if j['file'] in ('tether', 'extra') else [str(x) for x in z[j['p'][0] + '_names']]; b, w = wts(names, z[j['p'] + '_w'][src]); w = np.round(w * 255).astype(int); w[:, 0] += 255 - w.sum(1); S['si'].append(b.astype(np.uint8)); S['sw'].append(w.astype(np.uint8))
            one = lambda b, w: np.stack([(np.asarray(w, float) * (b == q)).sum(1) for q in range(80)], 1) / 255; j['w'] = np.abs(one(a['si'][k], a['sw'][k])[i[:, 0]] - one(S['si'][-1], S['sw'][-1])).sum(1).mean()
        else: assert (a['si'][k] == a['si'][k[0]]).all() and (a['sw'][k] == a['sw'][k[0]]).all(), (key, j['p']); S['si'].append(np.repeat(a['si'][k[:1]], len(u), 0)); S['sw'].append(np.repeat(a['sw'][k[:1]], len(u), 0))
        I.append(F + n); n += len(u); s = rng.permutation(len(j['V']))[:1500]; q = j['V'][s]; o_ = np.percentile(bary(q, ov, ff - k[0]), 99) * 1e3 if not inner else np.nan; j['err'] = round(j['err'], 2); j['err'] = (.2 if j['p'] == 'visor' else .15) if fine(j) else j['err']; print(f'{j["file"] + "." + j["p"]:22s}{len(j["F"]):8d}{len(ff):8d}{len(F):8d}   {o_:.2f} {np.percentile(bary(q, j["V"][u], F), 99) * 1e3:.2f}' + f'   err {j["err"]}' + (f'   weights differ {j["w"]:.3f}' if 'w' in j else ''))
    new[key] = ({q: np.concatenate(S[q]) for q in a}, np.vstack(I))
print('triangles', sum(len(f) for _, _, f, _ in old.values()), '->', sum(len(I) for _, I in new.values()))
if '--dry' in sys.argv: sys.exit()
out = bytearray(); put = lambda b: (out.extend(b'\0' * (-len(out) % 4)), len(out), out.extend(b))[1]
for m in P['meshes']:
    key = (m['step'], m['kind']); A, I = new.get(key, (None, None))
    for k, r in list(m.items()):
        if not isinstance(r, dict): continue
        if A is None: size = np.dtype(T[r['t']]).itemsize; m[k] = {**r, 'o': put(raw[r['o']:r['o'] + r['n'] * size])}
        else: x = I.astype('<u4') if k == 'idx' else A[k]; m[k] = dict(o=put(x.tobytes()), t=r['t'], n=int(x.size), k=r['k'])
    if A is not None: m['tris'] = len(I); m['lo'], m['hi'] = A['pos'].min(0).round(4).tolist(), A['pos'].max(0).round(4).tolist(); m['lo'], m['hi'] = [[float(x) for x in q] for q in (m['lo'], m['hi'])]
json.dump(P, open(R + '/data/cockpit.json', 'w'), separators=(',', ':')); open(R + '/data/cockpit.bin', 'wb').write(out); print(round(len(out) / 1e6, 1), 'MB written')
