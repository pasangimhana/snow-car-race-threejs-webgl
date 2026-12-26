# close-up rock and snow: python3 art/ridge/skin.py -> tex/x_rdg_rock.jpg (colour), tex/x_rdg_rock_n.jpg and tex/x_rdg_snow.png (relief x, relief y, height). They repeat without a seam. The photographs: art/ridge/raw, made by pictures.sh
import numpy as np, cv2, glob
def cutx(a, m):      # lay the right edge over the left one along the path where they differ least
    n = a.shape[1]; w = n - m; L, Q = a[:, :m], a[:, w:]; e = ((cv2.GaussianBlur(L, (0, 0), 2) - cv2.GaussianBlur(Q, (0, 0), 2)) ** 2).reshape(len(a), m, -1).sum(2); c = e.copy()
    for y in range(1, len(c)): p = c[y - 1]; c[y] += np.minimum(p, np.minimum(np.r_[9e9, p[:-1]], np.r_[p[1:], 9e9]))
    x = int(np.argmin(c[-1, 40:-40])) + 40; s = np.empty(len(c))
    for y in range(len(c) - 1, -1, -1): s[y] = x; i = max(x - 1, 20); x = i + int(np.argmin(c[y - 1, i:min(x + 2, m - 20)])) if y else x
    k = np.clip((np.arange(m)[None] - s[:, None]) / 10 + .5, 0, 1)[..., None]; o = a[:, :w].copy(); o[:, :m] = Q * (1 - k) + L * k; return o
def tile(a, m=420): return cutx(cutx(a, m).transpose(1, 0, 2), m).transpose(1, 0, 2)
W = lambda x, s: cv2.GaussianBlur(np.pad(x, 256, mode='wrap'), (0, 0), s)[256:-256, 256:-256]
def slopes(h, k): nx = (np.roll(h, 1, 1) - np.roll(h, -1, 1)) * k; ny = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k; return nx, ny      # to the right, up the picture
enc = lambda nx, ny, h: np.round(np.dstack([h, np.clip(ny, -1, 1) * .5 + .5, np.clip(nx, -1, 1) * .5 + .5]) * 255).clip(0, 255).astype('u1')      # cv2 writes b g r
def rock(key):
    a = cv2.imread(glob.glob(f'art/ridge/raw/*{key}*.jpg')[0]).astype('f4') / 255; a = cv2.resize(a, (2468, 2468), interpolation=cv2.INTER_AREA) if a.shape[0] > 2468 else a; g = a.mean(2); b = cv2.GaussianBlur(g, (0, 0), 260); a = a * (b.mean() / b)[..., None] ** .8; a = cv2.resize(tile(a), (2048, 2048), interpolation=cv2.INTER_AREA).clip(0, 1); g = a @ np.array([.11, .59, .30], 'f4'); snow = np.clip((g - .72) / .1, 0, 1) * (a.max(2) - a.min(2) < .12); a = a * (1 - snow[..., None]) + np.array([.34, .42, .50]) * snow[..., None]; g = a @ np.array([.11, .59, .30], 'f4')
    lo = W(g, 40); h = np.clip(g, .1, .62); h = .35 * W(h, 1.) + .8 * W(h, 4) + 1.5 * W(h, 14) + 1.2 * W(h, 36); h = (h - h.min()) / (h.max() - h.min()); nx, ny = slopes(h, 26.); cv2.imwrite('tex/x_rdg_rock.jpg', (a * 255).round().astype('u1'), [cv2.IMWRITE_JPEG_QUALITY, 90]); cv2.imwrite('tex/x_rdg_rock_n.jpg', enc(nx, ny, h), [cv2.IMWRITE_JPEG_QUALITY, 93, cv2.IMWRITE_JPEG_SAMPLING_FACTOR, cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444]); print('rock', a.mean((0, 1)), 'relief', np.abs(nx).mean(), h.mean())
def firn(key):      # its light came from the left: what is bright faces left. The film's sun never moves, so this stays true on the land
    a = cv2.imread(glob.glob(f'art/ridge/raw/*{key}*.jpg')[0]).astype('f4') / 255; g = cv2.resize(a, (2468, 2468), interpolation=cv2.INTER_AREA).mean(2) if a.shape[0] > 2468 else a.mean(2); g = tile((g - cv2.GaussianBlur(g, (0, 0), 160))[..., None])[..., 0]; g = cv2.resize(g, (1024, 1024), interpolation=cv2.INTER_AREA); g -= g.mean(); nx = -g * 3.2
    fx = 6.2832 * np.fft.fftfreq(1024)[None]; fy = fx.T; F = np.fft.fft2(nx); h = np.real(np.fft.ifft2(F * 1j * fx / (fx * fx + .25 * fy * fy + 4e-4))); h = W(h.astype('f4'), .8); _, ny = slopes(h, .5); ny *= np.abs(nx).mean() / np.abs(ny).mean() * .7; h = (h - np.percentile(h, .5)) / (np.percentile(h, 99.5) - np.percentile(h, .5)); cv2.imwrite('tex/x_rdg_snow.png', enc(nx, ny, h.clip(0, 1))); print('snow', np.abs(nx).mean(), h.mean())
rock('04b2ef0e'); firn('b28df9fa')
