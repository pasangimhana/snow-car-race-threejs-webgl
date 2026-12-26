# a quick look at the land without the browser: python3 art/ridge/view.py out.jpg  -> what the film's lenses see over the rail (heights only, plain colours)
import sys, json; sys.path.insert(0, 'art/ridge'); from tools import *
@njit(parallel=True, cache=True)
def march(h, dx, x0, y0, ex, ey, ez, yaw, pitch, fov, w, hh):
    D = np.full((hh, w), 1e9, np.float32); n = h.shape[0]; f = w / 2 / np.tan(fov / 2)
    for i in prange(w):
        for j in range(hh):
            u = (i - w / 2) / f; v = (hh / 2 - j) / f; cp = np.cos(pitch); sp = np.sin(pitch); fw = cp - v * sp; up = sp + v * cp; X = np.cos(yaw) * fw + np.sin(yaw) * u; Y = np.sin(yaw) * fw - np.cos(yaw) * u; l = np.sqrt(X * X + Y * Y + up * up); X /= l; Y /= l; Z = up / l; t = 14.
            while t < 13000:
                a = (ex + X * t - x0) / dx - .5; b = (ey + Y * t - y0) / dx - .5; ia = int(a); ib = int(b)
                if ia < 0 or ib < 0 or ia >= n - 1 or ib >= n - 1: break
                p = a - ia; q = b - ib; z = (h[ib, ia] * (1 - p) + h[ib, ia + 1] * p) * (1 - q) + (h[ib + 1, ia] * (1 - p) + h[ib + 1, ia + 1] * p) * q; g = ez + Z * t - z
                if g < 0: D[j, i] = t; break
                t += max(g * .5, 3. + t * .002)
    return D
def view(h, dx, c, eye, yaw, pitch=-4., fov=62, w=900, hh=383, tree=None):
    n = h.shape[0]; x0, y0 = c[0] - n * dx / 2, c[1] - n * dx / 2; D = march(h.astype('f4'), dx, x0, y0, *eye, np.radians(yaw), np.radians(pitch), np.radians(fov), w, hh); gy, gx = np.gradient(h, dx); l = np.sqrt(gx * gx + gy * gy + 1); az, el = np.radians(-10), np.radians(14); li = np.clip((-gx * np.cos(az) - gy * np.sin(az)) * np.cos(el) + np.sin(el), 0, None) / l; c_ = np.clip(.42 + .20 / l + .6 * li, 0, 1)[..., None] * np.array([1., .97, .94]); g = np.hypot(gx, gy); c_ = np.where((g > .95)[..., None], c_ * .5, c_)
    if tree is not None: c_ = c_ * (1 - .8 * tree[..., None])
    f = w / 2 / np.tan(np.radians(fov) / 2); i, j = np.meshgrid(np.arange(w), np.arange(hh)); u, v = (i - w / 2) / f, (hh / 2 - j) / f; cp, sp, yw = np.cos(np.radians(pitch)), np.sin(np.radians(pitch)), np.radians(yaw); fw = cp - v * sp; X = np.cos(yw) * fw + np.sin(yw) * u; Y = np.sin(yw) * fw - np.cos(yw) * u; l = np.sqrt(X * X + Y * Y + (sp + v * cp) ** 2); sky = D > 1e8; t = np.where(sky, 0, D); a = ((eye[0] + X / l * t - x0) / dx).astype(int).clip(0, n - 1); b = ((eye[1] + Y / l * t - y0) / dx).astype(int).clip(0, n - 1); o = c_[b, a]; k = np.exp(-t / 6500.)[..., None]; o = o * k + np.array([.80, .74, .70]) * (1 - k); o[sky] = (.86, .83, .82); return (np.clip(o, 0, 1) * 255).astype('u1')
SEEN = [((71, 221, 4), 70, '300'), ((60, 262, 3), 0, '360'), ((181, 570, 8), 298, '740'), ((200, 713, 8), 50, '900'), ((226, 768, 4.5), 13, '972'), ((228, 772, 4.5), 293, '1100+')]
if __name__ == '__main__':
    h = np.load('art/ridge/world.npy'); d = h.shape[0]; T = None
    try: T = np.load('art/ridge/world_tree.npy') if len(sys.argv) > 2 else None
    except Exception: pass
    P = [cv2.putText(view(h, 20480 / d, (160., 470.), e, y, tree=T).copy(), n, (12, 30), 0, .8, (0, 0, 200), 2) for e, y, n in SEEN]; cv2.imwrite(sys.argv[1], np.vstack([np.hstack(P[k:k + 2]) for k in (0, 2, 4)]))
