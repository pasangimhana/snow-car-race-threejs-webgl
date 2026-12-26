# the tree sheet, tex/x_trees.webp: 8 across, 3 down, feet on the bottom edge of each cell. Row 0 is decorated, rows 1 and 2 are forest. js/xmas.js lists the cells in this order. Run through build.py, or alone: python3 art/trees.py
if 'key' not in globals(): import os as _o; exec(open(_o.path.join(_o.path.dirname(_o.path.abspath(__file__)), 'build.py')).read().split('# ---- trees')[0])
from scipy import ndimage as N
def trees(n, k, cuts=()):      # tells apart trees whose twigs reach over each other: every speck goes to the big shape it touches, or else to the nearest
    q = key(R(n)); H, W = q.shape[:2]; yy, xx = np.mgrid[:H, :W] / np.array([H, W]).reshape(2, 1, 1)
    if cuts:      # neighbours that have grown into each other are parted along lines given by hand: across at the top, across at the bottom
        L = [np.zeros((H, W)), *[a + (b - a) * yy for a, b in cuts], np.ones((H, W))]; return [alone(np.dstack([q[..., :3], q[..., 3] * ((xx >= l) & (xx < r))])) for l, r in zip(L, L[1:])]
    a = q[..., 3]; lab, m = N.label(a > .45); size = N.sum_labels(np.ones_like(lab), lab, range(1, m + 1)); big = [i + 1 for i in np.argsort(size)[::-1][:k]]; seed = np.where(np.isin(lab, big), lab, 0); near = N.distance_transform_edt(seed == 0, return_distances=False, return_indices=True); own = seed[tuple(near)]; box = N.find_objects(seed); out = []
    for i in sorted(big, key=lambda i: N.center_of_mass(seed == i)[1]): t = q.copy(); t[..., 3] *= own == i; out.append(t)
    return out
def alone(t):      # drops the neighbours' torn-off twigs: what is not close to the tree itself
    lab, m = N.label(t[..., 3] > .30); size = N.sum_labels(np.ones_like(lab), lab, range(1, m + 1)); near = N.binary_dilation(lab == size.argmax() + 1, iterations=9); keep = np.unique(lab[near]); t[..., 3] *= near | (np.isin(lab, keep) & (lab > 0)); return t
def fit(t, W=512, H=768):
    on = t[..., 3] > .4; ys = np.where(on.sum(1) > 1)[0]; xs = np.where(on.sum(0) > 1)[0]; t = t[ys[0]:ys[-1] + 1, xs[0]:xs[-1] + 1]; h, w = t.shape[:2]; s = min((W - 14) / w, (H - 10) / h); m = t[t[..., 3] > .5][:, :3].mean(0); pre = np.dstack([t[..., :3] * t[..., 3:], t[..., 3]]); im = np.dstack([np.asarray(Image.fromarray(pre[..., c].astype('float32')).resize((int(w * s), int(h * s)), Image.LANCZOS)) for c in range(4)]); al = np.clip(im[..., 3:], 0, 1); rgb = np.where(al > .02, im[..., :3] / np.maximum(al, .02), m)
    # colour is carried out under the edge, so that small copies have no rim
    i = N.distance_transform_edt(al[..., 0] < .35, return_distances=False, return_indices=True); rgb = np.where(al < .35, rgb[tuple(i)], rgb); cell = np.zeros((H, W, 4)); cell[..., :3] = m; x0 = (W - im.shape[1]) // 2; cell[H - im.shape[0]:, x0:x0 + im.shape[1]] = np.dstack([np.clip(rgb, 0, 1), al]); return cell, round(im.shape[0] / H, 3)
X, F, A, B, D = trees('k_xmas', 5), trees('k_frost', 6), trees('k_forest_a', 5), trees('k_forest_b', 5, [(.186, .180), (.500, .450), (.655, .650), (.782, .772)]), trees('k_deco_a', 5)
for t in B[:2]: t[..., 1] = np.minimum(t[..., 1], np.maximum(t[..., 0], t[..., 2]))      # frosted twigs too thin for a clean cut: no green rim
B[2][..., 2] = np.minimum(B[2][..., 2], np.where(B[2][..., 0] > .72, B[2][..., 1], B[2][..., 1] * .62))
B[2][..., 0] *= .86; B[2][..., 1] *= 1.02; B[2][..., 2] *= .62      # needles of old gold, not pink
ROWS = [[X[0], X[3], *D, X[4]], [*A, F[0], F[1], F[4]], [*B, F[2], F[3], F[5]]]; made = [[fit(t) for t in r] for r in ROWS]; print('how much of its cell each fills:', [[f for _, f in r] for r in made]); save(np.vstack([np.hstack([c for c, _ in r]) for r in made]) * 255, 'x_trees', 88)
