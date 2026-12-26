# cliff and spruces from the photographs in raw2: python3 art/ridge/skin2.py
# -> tex/x_rdg_skin.jpg (R rock from close by, G cliff 30 m wide, B where the cliff has warm stains), tex/x_rdg_cliff_n.jpg (relief x, relief y, height), tex/x_rdg_spruce.png + .json (eight spruces beside each other, and their outlines)
import numpy as np, cv2, glob, json, sys; sys.argv = sys.argv[:1]
import importlib.util as I; src = open('art/ridge/skin.py').read().split("rock('04b2ef0e')")[0]; exec(src)
P = lambda n: glob.glob(f'art/ridge/raw2/{n}-*.jpg')[0]
def cliff():
    a = cv2.imread(P('cliff')).astype('f4') / 255; a = cv2.resize(a, (2468, 2468), interpolation=cv2.INTER_CUBIC); g = a.mean(2); b = cv2.GaussianBlur(g, (0, 0), 260); a = a * (b.mean() / b)[..., None] ** .8; a = cv2.resize(tile(a), (2048, 2048), interpolation=cv2.INTER_AREA).clip(0, 1); L = np.array([.11, .59, .30], 'f4'); g = a @ L
    snow = np.clip((g - .60) / .10, 0, 1) * (a.max(2) - a.min(2) < .14); snow = np.clip(W(snow.astype('f4'), 1.2) * 1.6, 0, 1); warm = np.clip((a[..., 2] - a[..., 0] + .005) * 9, 0, 1); warm = W(warm, 3.); f = W(g * (1 - snow), 9) / (W(1 - snow, 9) + 1e-3); g = g * (1 - snow) + f * snow
    h = np.clip(g, .06, .60); h = .30 * W(h, 1.) + .9 * W(h, 4) + 1.9 * W(h, 14) + 1.6 * W(h, 40); lo, hi = np.percentile(h, [.3, 99.7]); h = ((h - lo) / (hi - lo)).clip(0, 1); nx, ny = slopes(h, 24.); cv2.imwrite('tex/x_rdg_cliff_n.jpg', enc(nx, ny, h), [cv2.IMWRITE_JPEG_QUALITY, 93, cv2.IMWRITE_JPEG_SAMPLING_FACTOR, cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444]); r = cv2.imread('tex/x_rdg_rock.jpg').astype('f4') / 255 @ L; cv2.imwrite('tex/x_rdg_skin.jpg', np.round(np.dstack([warm, g, r]) * 255).clip(0, 255).astype('u1'), [cv2.IMWRITE_JPEG_QUALITY, 93, cv2.IMWRITE_JPEG_SAMPLING_FACTOR, cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444]); print('cliff', g.mean(), r.mean(), 'relief', np.abs(nx).mean(), h.mean(), 'stained', warm.mean())
def cut_out(f, key, cells, cw, ch, name, tone):      # each plant alone in its cell, colour bled outwards, so that far copies get no rim
    a = cv2.imread(f).astype('f4') / 255; b, g, r = a[..., 0], a[..., 1], a[..., 2]
    if key == 'm': k = np.minimum(r, b) - g; al = 1 - np.clip((k - .10) / .45, 0, 1); spill = np.clip(k, 0, None); a[..., 0] -= spill; a[..., 2] -= spill
    else: k = b - np.maximum(r, g); al = 1 - np.clip((k - .06) / .40, 0, 1); a[..., 0] -= np.clip(k, 0, None)
    a = a.clip(0, 1); col = (al > .5).any(0); e = np.flatnonzero(np.diff(np.r_[0, col, 0].astype(int))); runs = [(x0, x1) for x0, x1 in e.reshape(-1, 2) if x1 - x0 > 60]; print(name, 'plants', len(runs)); runs = sorted(sorted(runs, key=lambda q: q[0] - q[1])[:cells]); O = np.zeros((ch, cw * cells, 4), 'f4'); J = []
    for i, (x0, x1) in enumerate(runs):
        m = al[:, x0:x1]; ys = np.flatnonzero((m > .5).any(1)); y0, y1 = ys[0], ys[-1] + 1; c, m = a[y0:y1, x0:x1], m[y0:y1]; J.append((x1 - x0) / (y1 - y0)); pw, ph = cw - 12, ch - 12; c = cv2.resize(c * m[..., None], (pw, ph), interpolation=cv2.INTER_AREA); m = cv2.resize(m, (pw, ph), interpolation=cv2.INTER_AREA); q = np.zeros((ch, cw, 4), 'f4'); q[6:6 + ph, 6:6 + pw] = np.dstack([c, m]); s = q.copy()
        for k in (2, 5, 12, 30, 80): w = cv2.GaussianBlur(q, (0, 0), k); s = np.where(s[..., 3:] > .15, s, w / np.maximum(w[..., 3:], 1e-4) * np.where(w[..., 3:] > 1e-3, 1, 0)); 
        u = np.where(q[..., 3:] > .15, q[..., :3] / np.maximum(q[..., 3:], .15), s[..., :3]); O[:, i * cw:(i + 1) * cw] = np.dstack([u, q[..., 3]])
    g = O[..., :3] @ np.array([.11, .59, .30], 'f4'); snow = np.clip((g - .42) / .2, 0, 1)[..., None]; O[..., :3] = np.where(True, (O[..., :3] * (1 - snow) * np.array(tone, 'f4') + O[..., :3] * snow), 0); cv2.imwrite(f'tex/{name}.png', np.round(O * 255).clip(0, 255).astype('u1')); return O, J
def outline(m, teeth):      # rows from the foot to the tip: how far it reaches to both sides (share of the cell), out and in for every bough
    h, w = m.shape; c = w / 2; rows = []; e = np.array([[c - (np.flatnonzero(r > .5)[0] if (r > .5).any() else c), (np.flatnonzero(r > .5)[-1] if (r > .5).any() else c) - c] for r in m]) / w; top, bot = 6, h - 6; lo = .94      # the trunk stands in the snow
    for t in range(teeth):
        a, b = lo - (lo - 0) * (t / teeth) ** .92, lo - lo * ((t + 1) / teeth) ** .92; y0, y1 = int(top + b * (bot - top)), int(top + a * (bot - top)); q = e[y0:max(y1, y0 + 2)]; rows.append((1 - (a * .78 + b * .22), *np.percentile(q, 82, axis=0))); rows.append((1 - (a * .12 + b * .88), *(np.percentile(q, 22, axis=0) * (.72 if teeth > 3 else .9))))
    rows[-1] = (1., .004, .004); rows.insert(0, (1 - lo, *(np.array(rows[0][1:]) * .7))); return [[round(float(v), 4) for v in r] for r in rows]
if __name__ == '__main__':
    cliff(); O, J = cut_out(P('spruce'), 'm', 8, 256, 1024, 'x_rdg_spruce', (.98, .92, .72)); json.dump(dict(wide=J, outline=[[outline(O[:, i * 256:(i + 1) * 256, 3], t) for i in range(8)] for t in (11, 5, 2)]), open('tex/x_rdg_spruce.json', 'w')); print(np.round(J, 3))
