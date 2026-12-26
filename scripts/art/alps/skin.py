# rock and snow for the mountains: python3 art/alps/skin.py -> tex/x_alp_rock.png, tex/x_alp_snow.png (R brightness, G B relief), both repeat without a seam
import numpy as np, cv2, glob
def cutx(a, m):      # lay the right edge over the left one along the path where they differ least
    n = a.shape[1]; w = n - m; L, Q = a[:, :m], a[:, w:]; e = (cv2.GaussianBlur(L, (0, 0), 2) - cv2.GaussianBlur(Q, (0, 0), 2)) ** 2; c = e.copy()
    for y in range(1, len(c)): p = c[y - 1]; c[y] += np.minimum(p, np.minimum(np.r_[9e9, p[:-1]], np.r_[p[1:], 9e9]))
    x = int(np.argmin(c[-1, 40:-40])) + 40; s = np.empty(len(c))
    for y in range(len(c) - 1, -1, -1): s[y] = x; i = max(x - 1, 20); x = i + int(np.argmin(c[y - 1, i:min(x + 2, m - 20)])) if y else x
    k = np.clip((np.arange(m)[None] - s[:, None]) / 14 + .5, 0, 1); o = a[:, :w].copy(); o[:, :m] = Q * (1 - k) + L * k; return o
def tile(a, m=512): return cutx(cutx(a, m).T, m).T
def make(f, name, flat, relief):
    a = cv2.imread(f)[..., ::-1].astype('f4') / 255; g = cv2.resize(a @ np.array([.3, .59, .11], 'f4'), (2048, 2048), interpolation=cv2.INTER_AREA); b = cv2.GaussianBlur(g, (0, 0), 220); g = np.clip(g * (1 + flat * (b.mean() / b - 1)), 0, 1); g = cv2.resize(tile(g), (2048, 2048), interpolation=cv2.INTER_CUBIC).clip(0, 1)
    W = lambda x, s: cv2.GaussianBlur(np.pad(x, 64, mode='wrap'), (0, 0), s)[64:-64, 64:-64]; h = .5 * W(g, 1.2) + .9 * W(g, 4) + 1.6 * W(g, 14); nx = (np.roll(h, 1, 1) - np.roll(h, -1, 1)) * relief; ny = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * relief; l = np.sqrt(nx * nx + ny * ny + 1)
    cv2.imwrite(name, np.round(np.dstack([ny / l * .5 + .5, nx / l * .5 + .5, g]) * 255).clip(0, 255).astype('u1')); print(name, g.mean(), np.percentile(g, [5, 50, 95]))
P = lambda k: glob.glob(f'art/alps/raw/*{k}*.jpg')[0]
make(P('a7b6a272'), 'tex/x_alp_rock.png', .6, 5.); make(P('131da7e9'), 'tex/x_alp_snow.png', .7, 7.)
