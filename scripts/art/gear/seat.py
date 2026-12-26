"""The surface of the seat (shell, rims, side pads) that the sleeves keep clear of, from the cabin as our own Python makes it:  python3 seat.py <cabin folder> <out.npz>
The cabin folder comes from ../aventador-onboard/workflow/tools/dump_cabin.py <folder> cabin   (numpy only)"""
import sys, json, numpy as np
D, out = sys.argv[1:3]; z = np.load(D + '/cabin.npz'); V, N, F, n = [], [], [], 0
for i, o in enumerate(json.load(open(D + '/cabin.json'))['objs']):
    if not (o['name'] in ('cabin_seat_shell', 'cabin_seat_rim1', 'cabin_seat_rim-1') or o['name'].startswith(('cabin_seat_pad_rib', 'cabin_seat_pad_side', 'cabin_seat_pad_thigh'))): continue
    v = z[f'o{i}v'].astype(float); f = z[f'o{i}l'][z[f'o{i}t']]; c = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); q = np.stack([np.bincount(f.ravel(), np.repeat(c[:, k], 3), len(v)) for k in range(3)], 1); q /= np.maximum(np.linalg.norm(q, axis=1, keepdims=True), 1e-12)
    print(o['name'], len(v), 'volume %.1f cm3' % ((v[f[:, 0]] * np.cross(v[f[:, 1]], v[f[:, 2]])).sum() / 6e-6)); V.append(v); N.append(q); F.append(f + n); n += len(v)
np.savez_compressed(out, v=np.vstack(V).astype(np.float32), n=np.vstack(N).astype(np.float32), f=np.vstack(F).astype(np.int32)); print('seat', n)
