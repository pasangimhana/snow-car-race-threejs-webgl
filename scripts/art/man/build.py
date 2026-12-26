"""The snowman's textures: photographs drawn with Nano Banana (art/man/raw/) made seamless.   python3 art/man/build.py   -> tex/x_man_*.webp
snow, break: slope across and up, and height, taken from the light and dark of the picture. felt, bark: colour with the light taken out. yarn: five strands of wool, one above the other."""
import glob, os, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as G
H = os.path.dirname(os.path.abspath(__file__)); OUT = f'{H}/../../tex/'
load = lambda n, s=2048: np.asarray(Image.open(sorted(glob.glob(f'{H}/raw/{n}/*.jpg'))[0]).convert('RGB').resize((s, s), Image.LANCZOS), np.float32) / 255
blur = lambda a, s: np.stack([G(a[..., k], s, mode='wrap') for k in range(a.shape[-1])], -1) if a.ndim == 3 else G(a, s, mode='wrap')
def flat(a, s): m = np.stack([G(a[..., k], s, mode='reflect') for k in range(a.shape[-1])], -1); return a / m * m.mean((0, 1))
def seamless(a, b=.16):      # the picture and itself moved by half, laid over each other where the edges are; the edge between them follows the light and dark
    n = a.shape[0]; s = np.roll(a, (n // 2, n // 2), (0, 1)); t = np.minimum(np.arange(n), np.arange(n)[::-1]) / n; l = a.mean(-1); d = np.minimum(t[:, None], t[None]); w = np.clip((d - b * .5 + (G(l, 6) - G(l, 40)) * .5) / (b * .35) + .2, 0, 1); w = w * w * (3 - 2 * w); w = np.clip(G(w, 5), 0, 1); w *= np.clip(d * n / 12, 0, 1); return a * w[..., None] + s * (1 - w[..., None])
def save(n, a, q=92): Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{OUT}x_man_{n}.webp', quality=q, method=5); print(n, a.shape, [round(float(v), 3) for v in a.reshape(-1, a.shape[-1]).mean(0)])
for n in ['snow', 'break']:
    a = seamless(flat(load(n), 220)); l = a.mean(-1); h = 1.0 * (blur(l, 1.2) - blur(l, 7)) + 1.5 * (blur(l, 7) - blur(l, 28)) + 2.0 * (blur(l, 28) - blur(l, 110)); h /= h.std() * 6
    gx, gy = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * 512, (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * -512; k = 1 / 60; save(n, np.stack([gx * k + .5, gy * k + .5, h + .5], -1), 95)      # slope: height (0..1) per picture width, x 60
save('felt', seamless(flat(load('felt', 1024), 60))); save('bark', seamless(flat(load('bark'), 200)))
y = load('yarn'); l = G(y.mean(-1).mean(1), 6); d = [i for i in range(40, 2008) if l[i] == l[max(0, i - 40):i + 41].min()]; print('gaps', d)
S = [(a, b) for a, b in zip(d, d[1:]) if 100 < b - a < 180][3:8]; R = [np.asarray(Image.fromarray((y[a:b] * 255).astype(np.uint8)).resize((2048, 128), Image.LANCZOS), np.float32) / 255 for a, b in S]
def ends(a, w=120): a = a.copy(); t = np.linspace(0, 1, w)[None, :, None]; a[:, :w] = a[:, :w] * t + a[:, -w:] * (1 - t); return a[:, :-w]
R = [np.asarray(Image.fromarray((ends(r) * 255).astype(np.uint8)).resize((2048, 128), Image.LANCZOS), np.float32) / 255 for r in R]; save('yarn', np.concatenate(R, 0))
