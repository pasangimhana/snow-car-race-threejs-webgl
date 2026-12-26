# turns the pictures from Nano Banana 3 (art/raw) into the textures the page loads (tex/x_*.webp)
import numpy as np, os; from PIL import Image, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); R = lambda n: Image.open(f'{HERE}/raw/{n}.jpg').convert('RGB')
def save(a, n, q=90): im = a if isinstance(a, Image.Image) else Image.fromarray(np.clip(a, 0, 255).astype('uint8')); im.save(f'{HERE}/../tex/{n}.webp', quality=q, method=4, exact=True); print(n, im.size, os.path.getsize(f'{HERE}/../tex/{n}.webp') // 1024, 'KB')
def key(im):      # the magenta behind a thing becomes nothing, and its tint is taken out of the edges
    c = np.asarray(im).astype(float) / 255; m = np.minimum(c[..., 0], c[..., 2]) - c[..., 1]; a = 1 - np.clip((m - .10) / .62, 0, 1); a = np.where(a > .97, 1, a); f = (c - np.array([1, 0, 1.]) * (1 - a[..., None])) / np.maximum(a[..., None], .08); f = np.clip(f, 0, 1)
    x = np.maximum(np.minimum(f[..., 0], f[..., 2]) - f[..., 1], 0); g = np.minimum(f[..., 0], f[..., 2]); neutral = np.abs(f[..., 0] - f[..., 2]) < .30; f[..., 0] -= x * neutral; f[..., 2] -= x * neutral
    p = Image.fromarray((f * a[..., None] * 255).astype('uint8')); w = Image.fromarray((a * 255).astype('uint8')); out = f.copy(); have = a > .5
    for r in (4, 16, 64):      # colour spreads under the edge, so that small copies of the picture have no rim
        pp = np.asarray(p.filter(ImageFilter.GaussianBlur(r))).astype(float) / 255; ww = np.asarray(w.filter(ImageFilter.GaussianBlur(r))).astype(float)[..., None] / 255; fill = (~have) & (ww[..., 0] > .01); out[fill] = (pp / np.maximum(ww, .004))[fill]; have |= fill
    return np.dstack([np.clip(out, 0, 1), a])
def parts(k, n):      # the things standing side by side, from left to right
    on = (k[..., 3] > .5).sum(0) > 3; xs = np.where(on)[0]; cut = np.where(np.diff(xs) > 12)[0]; s = [xs[0], *xs[cut + 1]]; e = [*xs[cut], xs[-1]]; L = sorted([(b - a, a, b) for a, b in zip(s, e)])[-n:]; return sorted((a, b) for _, a, b in L)
# ---- trees
exec(open(f'{HERE}/trees.py').read())
q = key(R('k_top')); save(Image.fromarray((q * 255).astype('uint8')).resize((768, 768), Image.LANCZOS), 'x_top')
q = key(R('k_bits')); h, w = q.shape[:2]; save(Image.fromarray((q * 255).astype('uint8')).resize((1536, 864), Image.LANCZOS), 'x_bits')
# the rival's print: right side, then the left one with the number the right way round
s = R('r_side'); L = s.transpose(Image.FLIP_LEFT_RIGHT); cx, cy, r = 2048, 505, 312; m = Image.new('L', (r * 2, r * 2), 0); from PIL import ImageDraw; ImageDraw.Draw(m).ellipse((2, 2, 2 * r - 3, 2 * r - 3), fill=255); box = (cx - r, cy - r, cx + r, cy + r); L.paste(s.crop(box), box[:2], m)
o = Image.new('RGB', (2048, 1536)); [o.paste(i.resize((2048, 512), Image.LANCZOS), (0, 512 * k)) for k, i in enumerate((s, L, R('r_top')))]; save(o, 'x_rival', 92)
for n, z in (('knit', 1024), ('leather', 1024), ('snow', 1024)):      # made to repeat: the picture melts into its own shifted copy at the borders
    a = np.asarray(R(n).resize((z, z), Image.LANCZOS)).astype(float); lo = np.asarray(Image.fromarray(a.astype('uint8')).filter(ImageFilter.GaussianBlur(z // 8))).astype(float); a = a - lo + lo.mean((0, 1)); b = np.roll(a, (z // 2, z // 2), (0, 1)); x = np.abs(np.linspace(-1, 1, z)); k = np.clip((np.maximum.outer(x, x) - .72) / .22, 0, 1)[..., None]; k = k * k * (3 - 2 * k); save(a * (1 - k) + b * k, 'x_' + n, 88)
# the helmet's print: the drawn outlines are taken out, the colour next to them grows over the gap
from scipy import ndimage as N
a = np.asarray(R('hel_flat')).astype(float); mx, mn = a.max(2), a.min(2); sat = (mx - mn) / np.maximum(mx, 1); ink = N.binary_dilation((sat < .30) & (mx < 238), iterations=4); ink &= ~N.binary_dilation((sat > .5) & (mx > 60), iterations=1) | (mx < 90)
i = N.distance_transform_edt(ink, return_distances=False, return_indices=True); a = a[tuple(i)]; save(Image.fromarray(a.astype('uint8')).resize((2048, 1536), Image.LANCZOS), 'x_helmet', 92); save(R('glove').resize((1024, 1024), Image.LANCZOS), 'x_glove', 88)
