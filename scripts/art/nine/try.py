import numpy as np, cv2, time; t0 = time.time(); from mesh import nets; from look import *
S = '/tmp/north-pole/'; p, n, T = both(*nets(.014)); print(len(p), len(T), round(time.time() - t0, 1), 's')
A = [view(p, n, T, e, a, fv)[0] for e, a, fv in (((-4.4, 5.6, 1.7), (0, 0, .45), 26), ((-4.6, -5.6, 1.9), (0, -.4, .45), 26), ((0, 8, 1.3), (0, 0, .5), 17), ((-9, -.3, .9), (0, -.3, .5), 20))]
cv2.imwrite(S + 'b1.jpg', np.vstack([np.hstack(A[:2]), np.hstack(A[2:])]))
# over the drawings
im = cv2.imread('side.jpg'); H, W = im.shape[:2]; o, on, *_ = view(p, n, T, W=W, H=H, ortho=(822 + .93 * 555, 857 + .236 * 555, 555., (0, -1, 0), (0, 0, 1), (1, 0, 0))); e = cv2.morphologyEx(on.astype(np.uint8), cv2.MORPH_GRADIENT, np.ones((5, 5))); a = im.copy(); a[e > 0] = (60, 60, 255)
im = cv2.imread('raw/top0.jpg'); o, on, *_ = view(p, n, T, W=W, H=H, ortho=(511 + 1.87 * 459, 667, 459., (0, -1, 0), (.9025, 0, 0), (0, 0, -1))); e = cv2.morphologyEx(on.astype(np.uint8), cv2.MORPH_GRADIENT, np.ones((5, 5))); b = im.copy(); b[e > 0] = (60, 60, 255)
cv2.imwrite(S + 'b2.jpg', cv2.resize(np.vstack([a[250:1100], b[200:1150]]), None, fx=.6, fy=.6, interpolation=cv2.INTER_AREA)); print(round(time.time() - t0, 1), 's')
