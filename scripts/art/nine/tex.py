# the drawings turned into paint: one sheet with left side, right side, top, front and rear. Studio light is taken out: every pixel gets the flat colour it belongs to, dark lines (seams, catches, screws) stay
import cv2, numpy as np
D = 720; N = 4096; Y0, Y1, Z0, Z1 = 1.95, -2.6, -.12, 1.16; WS, HS = int((Y0 - Y1) * D), int((Z1 - Z0) * D); HT = 2 * D; HF = int(.92 * D); ROW = dict(L=0, R=HS, T=2 * HS, F=2 * HS + HT, B=2 * HS + HT)
def uv(view, p):       # place on the sheet (0..1, v up) for points p seen in a view
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    if view in 'LR': c, r = (Y0 - y) * D, (Z1 - z) * D
    elif view == 'T': c, r = (Y0 - y) * D, (1 - x) * D
    elif view == 'F': c, r = (1 - x) * D, (.80 - z) * D
    else: c, r = 2 * D + 40 + (x + 1) * D, (.80 - z) * D
    return np.stack([c / N, 1 - (r + ROW[view]) / N], 1)
def warp(im, w, h, fx, fy): X, Y = np.meshgrid(np.arange(w) + .5, np.arange(h) + .5); return cv2.remap(im, fx(X, Y).astype(np.float32), fy(X, Y).astype(np.float32), cv2.INTER_LANCZOS4 if im.dtype == np.uint8 else cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
PAL = dict(green=(20, 78, 52), cream=(232, 217, 186), gold=(190, 158, 104), red=(176, 28, 34), black=(20, 20, 21), leaf=(52, 122, 58))
def clean(bgr, keep=None):
    bgr = cv2.bilateralFilter(bgr, 5, 18, 3); f = bgr[..., ::-1].astype(np.float32); mx, mn = f.max(2), f.min(2); s = (mx - mn) / np.maximum(mx, 1); L = f @ np.float32([.3, .59, .11]); hsv = cv2.cvtColor(f / 255, cv2.COLOR_RGB2HSV); h = hsv[..., 0]
    g = lambda c, w: np.exp(-(((h - c + 180) % 360 - 180) / w) ** 2); st = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1)
    W = dict(green=g(152, 22) * st(.10, .22, s) * st(6, 16, mx), leaf=g(112, 16) * st(.30, .42, s) * st(50, 80, mx) * 1.6, red=np.maximum(g(358, 14), g(8, 10)) * st(.42, .60, s) * st(60, 95, mx) * 1.6, cream=g(38, 16) * st(.05, .12, s) * st(.42, .33, s) * st(95, 140, L) * 1.2, gold=g(37, 12) * st(.27, .36, s) * st(60, 95, L), black=st(.26, .12, s) * st(130, 85, L) * st(13, 5, f[..., 1] - f[..., 0]) + st(20, 8, mx) + .01)
    W['green'] = np.maximum(W['green'], g(152, 40) * st(4, 12, f[..., 1] - f[..., 0]) * st(30, 45, L)); W['red'] = np.maximum(W['red'], st(18, 34, f[..., 0] - f[..., 1]) * st(12, -4, f[..., 1] - f[..., 2]) * st(55, 80, mx) * 1.6)
    w = np.stack([W[k] for k in PAL]) ** 1.5; w /= w.sum(0) + 1e-6; w = np.stack([cv2.GaussianBlur(a, (0, 0), .8) for a in w]); o = np.tensordot(w, np.float32([PAL[k] for k in PAL]), (0, 0)) if False else np.einsum('khw,kc->hwc', w, np.float32([PAL[k] for k in PAL]))
    bh = cv2.morphologyEx(L, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13))) - L; line = np.clip((bh - 7) / 26, 0, 1) * (1 - w[4]) * (1 - np.clip(cv2.dilate(w[3], np.ones((5, 5))) * 1.5, 0, 1)); o *= (1 - .88 * line)[..., None]
    lo = cv2.GaussianBlur(L, (0, 0), 25); k = w[4][..., None]; o = o * (1 - k) + k * np.clip(f * (26 / np.maximum(lo, 26))[..., None], 0, 120); return o, w, line
def build():
    side, top, front, rear = (cv2.imread(n) for n in ('side.jpg', 'raw/top0.jpg', 'raw/front1.jpg', 'raw/rear0.jpg')); A = np.zeros((N, N, 3), np.float32); A[:] = PAL['green']; M = np.zeros((N, N, 3), np.float32)
    ys = lambda X: Y0 - X / D
    S = warp(side, WS, HS, lambda X, Y: 822 - (ys(X) - .93) * 555, lambda X, Y: 857 - (Z1 - Y / D - .236) * 555); T = warp(top, WS, HT, lambda X, Y: 511 + (1.87 - ys(X)) * 459, lambda X, Y: 667 - (1 - Y / D) * 459 / 1.108)
    F = warp(front, 2 * D, HF, lambda X, Y: 1168 - (1 - X / D) / .954 * 755, lambda X, Y: 1450 - (.115 + .80 - Y / D) * 755); B = warp(rear, 2 * D, HF, lambda X, Y: 1168 + (X / D - 1) / .954 * 755, lambda X, Y: 1435 - (.115 + .80 - Y / D) * 755); R = {}
    for k, im in dict(L=S, T=T, F=F, B=B).items(): R[k] = [*clean(im), im[..., ::-1].astype(np.float32)]
    def raw(k, box, gain=1.):      # leave a patch as drawn: box in sheet metres (c0, c1, r0, r1)
        o, w, l, f = R[k]; c0, c1, r0, r1 = (int(v * D) for v in box); m = np.zeros(o.shape[:2], np.float32); m[r0:r1, c0:c1] = 1; m = cv2.GaussianBlur(m, (0, 0), 3)[..., None]; o[:] = o * (1 - m) + f * gain * m
    # the stripes over the middle are drawn by the shader: here only what crosses them
    x = np.abs(1 - (np.arange(HT) + .5) / D)[:, None]; y = ys(np.arange(WS) + .5)[None]; o, w, l, f = R['T']; m = ((x < .235) | ((x < .50) & (y < .0) & (y > -1.2))).astype(np.float32); m = m * np.clip(w[1] + w[2] + w[3] + w[5], 0, 1); m = cv2.dilate(m, np.ones((3, 3))); o[:] = o * (1 - m[..., None]) + np.float32(PAL['green']) * (1 - .88 * l)[..., None] * m[..., None]
    for k, zz in (('F', 1), ('B', 1)): o, w, l, f = R[k]; x = np.abs((np.arange(2 * D) + .5) / D - 1)[None]; m = (x < .19) * np.clip(w[1] + w[2] + w[3], 0, 1) * ((np.arange(HF)[:, None] / D > .0) if k == 'F' else (np.arange(HF)[:, None] / D < .155)); m = cv2.dilate(m.astype(np.float32), np.ones((3, 3))); o[:] = o * (1 - m[..., None]) + np.float32(PAL['green']) * (1 - .88 * l)[..., None] * m[..., None]
    q = 1.9006 / D      # places read off the sheet as shown at 1736 pixels across
    yT = ys(np.arange(WS) + .5); xT = np.abs(1 - (np.arange(HT) + .5) / D)
    def plain(k, m, col='green'): o, w, l, f = R[k]; m = np.clip(m, 0, 1); o[:] = o * (1 - m[..., None]) + np.float32(PAL[col]) * m[..., None]; w[4][:] = w[4] * (1 - m) + (m if col == 'black' else 0); l[:] = l * (1 - m)
    def wipe(k, *boxes, row=0, stripes=False):      # shadows and reflections that are no part of the car; stripes: leave those alone
        m = np.zeros(R[k][2].shape, np.float32)
        for c0, c1, r0, r1 in boxes: m[int((r0 - row) * 1.9006):int((r1 - row) * 1.9006), int(c0 * 1.9006):int(c1 * 1.9006)] = 1
        w = R[k][1]; plain(k, m * (cv2.dilate(w[1] + w[2] + w[3], np.ones((3, 3))) < .25) if stripes else m)
    def oval(k, *C, row=0):
        m = np.zeros(R[k][2].shape, np.float32)
        for c, r_, a, b in C: cv2.ellipse(m, (int(c * 1.9006), int((r_ - row) * 1.9006)), (int(a * 1.9006), int(b * 1.9006)), 0, 0, 360, 1, -1)
        plain(k, cv2.GaussianBlur(m, (0, 0), 1))
    # the crest, cut out along its shield, for the nose
    f = R['F'][3]; c0, c1, r0, r1 = int(.965 * D), int(1.035 * D), int((.80 - .474) * D), int((.80 - .398) * D); cr = f[r0:r1, c0:c1].copy(); far = (np.abs(cr - cr[2:5, 2:-2].mean((0, 1))).max(2) > 34).astype(np.uint8); far[:3] = far[-3:] = 0; hull = cv2.convexHull(np.concatenate([c for c in cv2.findContours(far, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0]])); al = np.zeros(far.shape, np.float32); cv2.fillConvexPoly(al, hull, 1); al = cv2.GaussianBlur(al, (0, 0), .6)
    wipe('T', (146, 235, 1190, 1252), (266, 384, 1145, 1217), (266, 384, 1486, 1540), (128, 206, 1284, 1312), (128, 206, 1394, 1416), (376, 471, 1284, 1308), (376, 471, 1386, 1404), (140, 172, 1076, 1114), (142, 172, 1600, 1634), (94, 128, 1332, 1372), (466, 520, 1116, 1192), (466, 520, 1506, 1584), row=969); wipe('F', (14, 138, 1897, 1931), (586, 742, 1897, 1931), (215, 276, 1806, 1856), (360, 395, 1846, 1880), row=1726)
    oval('T', (217, 1087, 64, 62), (217, 1608, 64, 62), row=969); oval('F', (111, 1825, 64, 64), (646, 1825, 64, 64), row=1726); wipe('L', (148, 272, 180, 276)); wipe('L', (1150, 1340, 146, 180), stripes=True); wipe('L', (700, 756, 206, 274), (908, 966, 308, 366), (736, 768, 196, 212), (896, 928, 196, 212), (1478, 1662, 240, 312), (1164, 1202, 246, 288)); wipe('B', (14, 38, 1836, 1882), (716, 741, 1836, 1882), row=1726)
    m = np.zeros(R['B'][2].shape, np.float32); m[:int(.179 * D), int(.852 * D):int(1.148 * D)] = 1; plain('B', m); m = ((xT[:, None] > .137) & (xT[:, None] < .25) & (yT[None] < -1.735) & (yT[None] > -2.02)).astype(np.float32); plain('T', m, 'black')
    raw('T', (700 * q, 774 * q, (1140 - 969) * q, (1590 - 969) * q), 1.)
    for k, c, r_, im, a in (('T', int((1.95 - 1.655) * D), D, cr[::-1].transpose(1, 0, 2), al[::-1].T), ): h, w_ = a.shape; o = R[k][0]; sl = (slice(r_ - h // 2, r_ - h // 2 + h), slice(c - w_ // 2, c - w_ // 2 + w_)); o[sl] = o[sl] * (1 - a[..., None]) + im * a[..., None]; R[k][1][4][sl] *= 1 - a; R[k][2][sl] *= 1 - a
    o = R['L'][0]; r = o[:, :].copy(); 
    def flip(y0, y1, z0, z1, disc=None):      # letters and numbers read the right way on the other side too
        c0, c1, r0, r1 = int((Y0 - y0) * D), int((Y0 - y1) * D), int((Z1 - z1) * D), int((Z1 - z0) * D); q = o[r0:r1, c0:c1][:, ::-1]
        if disc: yy, xx = np.mgrid[0:q.shape[0], 0:q.shape[1]]; m = (np.hypot(xx - q.shape[1] / 2, yy - q.shape[0] / 2) < disc * D)[..., None]; r[r0:r1, c0:c1] = np.where(m, q, r[r0:r1, c0:c1])
        else: r[r0:r1, c0:c1] = q
    flip(-.015, -.485, .185, .645, .222); flip(-.485, -1.155, .018, .088)
    put = lambda k, im, c=0, A=A: A.__setitem__((slice(ROW[k], ROW[k] + im.shape[0]), slice(c, c + im.shape[1])), im)
    for k, im, c in (('L', o, 0), ('R', r, 0), ('T', R['T'][0], 0), ('F', R['F'][0], 0), ('B', R['B'][0], 2 * D + 40)): put(k, im, c)
    for k, q, c in (('L', 'L', 0), ('R', 'L', 0), ('T', 'T', 0), ('F', 'F', 0), ('B', 'B', 2 * D + 40)):      # r: black, carbon or rubber; g: height (lines lie deep); b: red light
        o_, w, l, f = R[q]; lit = np.clip((f[..., 0] - 190) / 50, 0, 1) * np.clip((f[..., 0] - f[..., 1] - 50) / 60, 0, 1); zone = np.zeros(l.shape, np.float32)
        if k in 'LR': zone[int((Z1 - .66) * D):int((Z1 - .59) * D), int((Y0 + 2.1) * D):int((Y0 + 2.46) * D)] = 1
        if k == 'B': zone[int((.80 - .63) * D):int((.80 - .56) * D)] = 1
        put(k, np.stack([w[4] * 255, 255 * (1 - l), np.clip(lit * zone * 1.3, 0, 1) * 255], -1), c, M)
    import PIL.Image as I
    a = np.clip(A, 0, 255).astype(np.uint8); m = np.clip(M, 0, 255).astype(np.uint8); I.fromarray(a).save('../../tex/x_nine.webp', quality=93, method=4); I.fromarray(m).resize((2048, 2048), I.LANCZOS).save('../../tex/x_nine_m.webp', lossless=True, method=4)
    cv2.imwrite('sheet.png', np.clip(A, 0, 255).astype(np.uint8)[..., ::-1]); cv2.imwrite('sheet_m.png', np.clip(M, 0, 255).astype(np.uint8)[..., ::-1]); return A, M
if __name__ == '__main__':
    import time; t = time.time(); A, M = build(); S = '/tmp/north-pole/'; cv2.imwrite(S + 'sheet.jpg', cv2.resize(np.clip(A, 0, 255).astype(np.uint8)[:, :3300, ::-1], None, fx=.6, fy=.6, interpolation=cv2.INTER_AREA)); print(round(time.time() - t, 1), 's', HS, HT, HF, ROW['F'] + HF)
