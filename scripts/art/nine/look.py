# quick pictures of a mesh without a graphics card: light, soft stripes that show whether the surface flows
import numpy as np, numba as nb, cv2
@nb.njit(cache=True)
def ras(P, T, W, H):
    Z = np.full((H, W), 1e9); ID = np.full((H, W), -1); B = np.zeros((H, W, 3))
    for t in range(len(T)):
        a, b, c = P[T[t, 0]], P[T[t, 1]], P[T[t, 2]]; d = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
        if abs(d) < 1e-9: continue
        for y in range(max(0, int(np.ceil(min(a[1], b[1], c[1])))), min(H - 1, int(max(a[1], b[1], c[1]))) + 1):
            for x in range(max(0, int(np.ceil(min(a[0], b[0], c[0])))), min(W - 1, int(max(a[0], b[0], c[0]))) + 1):
                u = ((x - a[0]) * (c[1] - a[1]) - (y - a[1]) * (c[0] - a[0])) / d; v = ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / d
                if u < -1e-6 or v < -1e-6 or u + v > 1 + 1e-6: continue
                z = a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2])
                if z < Z[y, x]: Z[y, x] = z; ID[y, x] = t; B[y, x, 0] = 1 - u - v; B[y, x, 1] = u; B[y, x, 2] = v
    return Z, ID, B
def view(p, n, T, eye=None, at=None, fov=30, W=1000, H=560, ortho=None, col=None):
    if ortho is None: F = np.array(at, float) - eye; F /= np.linalg.norm(F); R = np.cross(F, [0, 0, 1.]); R /= np.linalg.norm(R); U = np.cross(R, F); q = p - np.array(eye); z = q @ F; k = H / 2 / np.tan(np.radians(fov / 2)); S = np.stack([W / 2 + q @ R / z * k, H / 2 - q @ U / z * k, z], 1); D = F
    else: X0, Y0, s, R, U, D = ortho; R, U, D = map(np.array, (R, U, D)); S = np.stack([X0 + p @ R * s, Y0 - p @ U * s, p @ D], 1)
    Z, ID, B = ras(S, T, W, H); on = ID >= 0; t = T[np.maximum(ID, 0)]; N = (n[t] * B[..., None]).sum(2); N /= np.maximum(np.linalg.norm(N, axis=2), 1e-9)[..., None]; r = D - 2 * (N @ D)[..., None] * N; c = .16 + .32 * np.clip(N @ np.array([.3, .4, .86]), 0, 1); c = c + .42 * np.clip(np.sin(np.arcsin(np.clip(r[..., 2], -1, 1)) * 13) * 4, 0, 1) * np.clip(r[..., 2] * 6, 0, 1); base = np.array([.45, .75, .5]) if col is None else (col[t] * B[..., None]).sum(2); o = c[..., None] * base * 1.5; o[~on] = .38; return (np.clip(o, 0, 1) * 255).astype(np.uint8), on, ID, B, Z
def both(p, n, T): k = len(p); return np.concatenate([p, p * [-1, 1, 1]]), np.concatenate([n, n * [-1, 1, 1]]), np.concatenate([T, T[:, ::-1] + k])
