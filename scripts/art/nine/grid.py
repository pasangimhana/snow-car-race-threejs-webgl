# puts a grid in metres (10 cm thin, 50 cm bold) over a view. Car space: y forward, z up, x to the side; ground z = -.115
import cv2, numpy as np, sys
# side: px = 822 - (y - .93) * s ; py = 857 - (z - .236) * s
def grid(im, X, Y, s, sx, box, out, k=1.):       # X, Y: pixel of zero; sx: sign of the horizontal axis; box in metres (left, right, bottom, top)
    f = lambda a, b: (X + sx * a * s, Y - b * s); (x0, y1), (x1, y0) = f(box[0], box[2]), f(box[1], box[3]); x0, x1 = sorted((x0, x1)); M = np.float32([[k, 0, -x0 * k], [0, k, -y0 * k]]); o = cv2.warpAffine(im, M, (int((x1 - x0) * k), int((y1 - y0) * k)), flags=cv2.INTER_AREA if k < 1 else cv2.INTER_CUBIC, borderValue=(90, 90, 90))
    for v, horiz in ((0, 0), (1, 1)):
        lo, hi = (min(box[:2]), max(box[:2])) if not horiz else box[2:]
        for i in range(int(np.ceil(lo * 10 - 1e-6)), int(np.floor(hi * 10 + 1e-6)) + 1):
            a = i / 10; c = (60, 255, 255) if i % 5 == 0 else (200, 200, 200); L = o.copy()
            if not horiz: p = int((X + sx * a * s - x0) * k); cv2.line(L, (p, 0), (p, o.shape[0]), c, 1); cv2.putText(L, f'{a:.1f}', (p + 2, 12), 0, .42, (0, 255, 255), 1)
            else: p = int((Y - a * s - y0) * k); cv2.line(L, (0, p), (o.shape[1], p), c, 1); cv2.putText(L, f'{a:.1f}', (2, p - 2), 0, .42, (0, 255, 255), 1)
            o = cv2.addWeighted(L, .55, o, .45, 0); 
    cv2.imwrite(out, o, [cv2.IMWRITE_JPEG_QUALITY, 90])
S = '/tmp/north-pole/'
if __name__ == '__main__':
    im = cv2.imread('side.jpg'); X, Y, s = 822 + .93 * 555, 857 + .236 * 555, 555.
    grid(im, X, Y, s, -1, (1.95, .0, -.15, 1.2), S + 'g1.jpg', 1.35); grid(im, X, Y, s, -1, (.1, -2.7, -.15, 1.25), S + 'g2.jpg', 1.0)
