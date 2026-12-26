# makes the ploughed snow: a tile of 15.36 x 3.84 m (7.5 mm a point) that repeats both ways, built from thousands of broken blocks stamped into each other.
# out: data/roadside.bin  height as half floats (metres), then three bytes a point: how open it lies, the block's own shade, grit in the hollows. And the two photo tiles tex/x_side_*.webp
import numpy as np; from PIL import Image; from pathlib import Path
R = Path(__file__).resolve().parents[2]; W, H, D = 2048, 512, .0075; g = np.random.default_rng(5)
fx, fy = np.meshgrid(np.fft.fftfreq(W, D), np.fft.rfftfreq(H, D)); fx, fy = fx.T, fy.T; F = np.hypot(fx, fy)      # [W, H/2+1]
def noise(lo, hi, p=1.2):      # rough only between two sizes (metres)
    n = np.fft.rfft2(g.standard_normal((W, H))); k = np.maximum(F, 1e-6); n *= k ** -p * (1 - np.exp(-(k * hi) ** 4)) * np.exp(-(k * lo * 2.2) ** 2); a = np.fft.irfft2(n, (W, H)); return a / a.std()
blur = lambda a, s: np.fft.irfft2(np.fft.rfft2(a) * np.exp(-2 * (np.pi * F * s) ** 2), (W, H))
h = .012 * noise(.05, 1.2) + .004 * noise(.02, .15); tone = np.zeros((W, H)); grain = noise(.022, .09, .9); fine = noise(.012, .04, .3)
def stamp(r, flat, lift):
    x, y = g.random() * W, g.random() * H; n = int(np.ceil(r * 1.35 / D)); ix, iy = np.arange(int(x) - n, int(x) + n + 1), np.arange(int(y) - n, int(y) + n + 1); X, Y = np.meshgrid((ix - x) * D / r, (iy - y) * D / r, indexing='ij'); I = np.ix_(ix % W, iy % H)
    a = g.random() * 6.283; e = g.uniform(.65, 1); X, Y = X * np.cos(a) + Y * np.sin(a), (Y * np.cos(a) - X * np.sin(a)) / e; X = X + grain[I] * .035; Y = Y + np.roll(grain, 300, 0)[I] * .035
    k = g.integers(5, 8); A = np.sort(g.random(k) * .7 / k * 6.283 + np.arange(k) / k * 6.283); side = np.full(X.shape, 9.)
    for b in A: s = g.uniform(1.1, 3.2); side = np.minimum(side, (g.uniform(.72, 1.) - (X * np.cos(b) + Y * np.sin(b))) * s)      # steep broken sides
    t = side; tx, ty = g.normal(0, .28, 2); top = flat * (1 + tx * X + ty * Y); m = g.normal(0, .5, 2); top2 = flat * (1.12 + m[0] * X + m[1] * Y); top = np.minimum(top, top2); c = .10      # one or two broken faces on top, edges a little rounded
    q = np.maximum(c - np.abs(t - top), 0) / c; z = np.minimum(t, top) - q * q * c * .25 + (fine[I] * .004 + grain[I] * .010) * min(1, .03 / r + .5); z = z * r
    old = h[I]; base = np.quantile(old[(X * X + Y * Y) < .5], .35) if r > .02 else old[n, n]; new = base + z - r * (flat * (1 - lift)); w = new > old; o = old.copy(); o[w] = new[w]; h[I] = o; T = tone[I]; T[w] = g.random(); tone[I] = T
area = W * H * D * D
for lo, hi, per, flat, lift in [(.018, .035, 70, .8, .8), (.035, .07, 34, .8, .7), (.06, .12, 9, .75, .66), (.11, .24, 3, .66, .6), (.02, .05, 14, .8, .85)]:
    for _ in range(int(area * per)): stamp(lo * (hi / lo) ** (g.random() ** 1.7), flat * g.uniform(.7, 1.3), lift)
for _ in range(int(area * 45)): stamp(.014 * g.uniform(.9, 1.5), .9, .9)
h += .00015 * fine + .0004 * grain; h -= np.quantile(h, .30); ao = np.ones((W, H))
for s, k in [(.012, .55), (.03, .75), (.08, .9), (.2, .8)]: ao *= np.clip(1 - k * np.maximum(blur(h, s) - h, 0) / s, .15, 1)
grit = np.clip((blur(h, .05) - h) / .02 * .6 + .35 * noise(.02, .4, 1) - .1, 0, 1) * np.clip(.5 + .5 * noise(.008, .03, .2), 0, 1)
print('height', h.min(), h.max(), np.quantile(h, [.05, .5, .95]), 'ao', ao.mean(), 'grit', grit.mean())
b = lambda a: np.round(np.clip(a, 0, 1) * 255).astype(np.uint8)
with open(R / 'data/roadside.bin', 'wb') as f: f.write(h.T.astype('<f2').tobytes()); f.write(np.stack([b(ao).T, b(tone).T, b(grit).T], -1).tobytes())
# photo tiles: the picture melted into itself shifted by half, so that the edges meet
def tile(n, out, size, flat):
    a = np.asarray(Image.open(R / f'art/roadside/raw/{n}.jpg').convert('RGB').resize((size, size), Image.LANCZOS), np.float32); 
    k = np.fft.fftfreq(size)[:, None] ** 2 + np.fft.fftfreq(size)[None] ** 2; low = np.fft.ifft2(np.fft.fft2(a, axes=(0, 1)) * np.exp(-k * (size * .22) ** 2 * 20)[..., None], axes=(0, 1)).real; a = a - (low - low.mean((0, 1))) * flat
    s = np.roll(a, (size // 2, size // 2), (0, 1)); t = np.minimum(np.arange(size), np.arange(size)[::-1]) / size; w = np.clip(t / .10, 0, 1); w = np.minimum(w[:, None], w[None]); l = a.mean(-1) - s.mean(-1); w = np.clip(w + (w * (1 - w)) * l / 30, 0, 1); w = w * w * (3 - 2 * w); o = a * w[..., None] + s * (1 - w[..., None]); Image.fromarray(np.clip(o, 0, 255).astype(np.uint8)).save(R / f'tex/{out}.webp', quality=90)
tile('zinc', 'x_side_zinc', 1024, .6); tile('plough', 'x_side_plough', 1024, .8)
L = np.array([.35, .25, .9]); L /= np.linalg.norm(L); gx, gy = np.gradient(h, D); nl = np.clip((-gx * .8 - gy * .3 + .35) / np.sqrt(1 + gx ** 2 + gy ** 2), 0, 1); Image.fromarray(b((nl * .8 + ao * .35).T[:, :1400])).save('/tmp/north-pole/rs_h.png')
