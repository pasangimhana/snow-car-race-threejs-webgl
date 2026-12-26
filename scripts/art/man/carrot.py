"""The carrot's skin, unrolled from four photographs of whole carrots (art/man/raw/carrot2, drawn with Nano Banana 3).   python3 art/man/carrot.py   -> tex/x_man_carrot.webp
Across: once round it. Down: from the crown (top) to the tip. Each photograph gives a quarter turn and a bit; where two meet, the seam follows the light and dark. Height: tex/x_man_carrot_h.webp; the coarse of it, for the mesh: js/carrot_skin.js"""
import glob, os, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as G, map_coordinates as M, gaussian_filter1d as G1
H = os.path.dirname(os.path.abspath(__file__)); W, L = 2048, 4096; out = np.zeros((L, W, 3)); wt = np.zeros((L, W, 1)); F = sorted(glob.glob(f'{H}/raw/carrot2/*.jpg'))
for k, p in enumerate(F):
    a = np.asarray(Image.open(p).convert('RGB'), np.float32) / 255; m = (a[..., 0] > .20) & (a[..., 0] > a[..., 2] * 1.25); n = m.sum(0); cols = np.where(n > 14)[0]
    ys = np.arange(a.shape[0])[:, None]; mid = (ys * m).sum(0) / np.maximum(n, 1); r = n / 2; full = np.where(r > r.max() * .62)[0]; x0 = full[0]      # the crown's shoulder; before it come the stalks
    end = cols[-1]; tail = np.where(r > r.max() * .20)[0][-1]; s = np.linspace(0, 1, L) ** 1.0; x = x0 - 6 + s * (tail - x0 + 6)      # the thin root at the end is left out
    c = G1(np.interp(x, np.arange(a.shape[1]), mid), 30); R = G1(np.interp(x, np.arange(a.shape[1]), r), 16); f = np.linspace(-.5, .5, W // 2 + 1)[:-1] * np.pi * .86 * 1.0      # 155 degrees of it are used
    yy = c[:, None] + np.sin(f)[None] * R[:, None] * .985; b = np.stack([M(a[..., q], [yy, np.repeat(x[:, None], len(f), 1)], order=3, mode='nearest') for q in range(3)], -1); b = np.clip(b, .001, 1)
    if k % 2: b = b[:, ::-1]
    lum = b.mean(-1); lo = np.stack([G(b[..., q], (260, 70), mode='nearest') for q in range(3)], -1); across = lo.mean(0, keepdims=True); b = b * (across.mean(1, keepdims=True) / across) ** .9      # the shade towards its edges out
    e = np.linspace(-1, 1, len(f)); d = 1 - np.abs(e); l = b.mean(-1); w = np.clip((d * 1.0 - .10 + (G(l, 5) - G(l, 40)) * 1.2) / .16, 0, 1); w = np.clip(G(w * w * (3 - 2 * w), 3), 0, 1) * np.clip(d / .03, 0, 1) + 1e-5
    o = (k * W // 4 - W // 4) % W; ix = (np.arange(len(f)) + o) % W; mine = w[..., None] * (1 if k < 2 else 1); out[:, ix] += b * mine * (1 + 0 * k); wt[:, ix] += mine
c = out / wt; W2 = ('nearest', 'wrap')
lo = np.stack([G(c[..., q], (420, 45), mode=W2) for q in range(3)], -1); c = c * (lo.mean(1, keepdims=True) / lo) ** .92      # the shine along the middle of each photograph out
l = np.clip(c, 0, 1) @ [.3, .55, .15]; h = 1.2 * (G(l, 1.2, mode=('nearest', 'wrap')) - G(l, 9, mode=('nearest', 'wrap'))) + 1.4 * (G(l, (5, 9), mode=('nearest', 'wrap')) - G(l, (26, 40), mode=('nearest', 'wrap'))); 
sat = (c.max(-1) - c.min(-1)) / c.max(-1); scar = np.clip((G(sat, (3, 5)) - G(sat, (40, 60))) * -5, 0, 1); h = h - scar * .10      # pale, dry lines are the creases: they lie deeper
h = np.clip(h / (h.std() * 7) + .5, 0, 1)
T = f'{H}/../../tex/x_man_carrot'; Image.fromarray((np.clip(c, 0, 1) * 255 + .5).astype(np.uint8)).save(T + '.webp', quality=93, method=4); Image.fromarray((h * 255 + .5).astype(np.uint8)).convert('RGB').save(T + '_h.webp', quality=90, method=4)
# the mesh: rows along it, places round it; only what is wider than half a millimetre
import base64; NS, NF = 700, 128; g = G(h - .5, (2.6, 9), mode=W2) - G(h - .5, (45, 90), mode=W2); g = np.clip(g / (np.abs(g).max() * .55), -1, 1); z = np.asarray(Image.fromarray(g.astype(np.float32)).resize((NF, NS), Image.BOX)); b = np.round(z * 127).astype(np.int8).tobytes()
open(f'{H}/../../js/carrot_skin.js', 'w').write('// made by art/man/carrot.py: how the skin of the carrot rises and sinks, rows from the crown to the tip, places round it (-127 to 127)\nexport const ROWS = %d, ROUND = %d, SKIN = "%s"\n' % (NS, NF, base64.b64encode(b).decode()))
Image.fromarray((np.clip(c, 0, 1) * 255).astype(np.uint8)).resize((900, 1500)).save('/tmp/north-pole/skin.jpg'); print(c.reshape(-1, 3).mean(0), 'relief', z.std(), z.min(), z.max())
