"""Tools for the sound: filters, saturation, rooms, compressors, limiter, loudness meter. Nothing here knows the film."""
import numpy as np
from numba import njit
from scipy import fft, signal
SR = 48000
rng = np.random.default_rng(25)

def reseed(k): 
    global rng
    rng = np.random.default_rng(k)
def noise(n): return rng.standard_normal(int(n))
def secs(s): return np.arange(int(round(s * SR))) / SR
def unit(x): return x / (np.sqrt(np.mean(np.square(x))) + 1e-12)
def db(x): return 10 ** (x / 20)
def hz(m): return 440 * 2 ** ((np.asarray(m, float) - 69) / 12)
def both(f, x): return np.stack([f(x[:, 0]), f(x[:, 1])], 1)

# ---------- filters
def _sos(x, sos): return signal.sosfilt(sos, x, axis=0)
def lp(x, f, o=2): return _sos(x, signal.butter(o, min(f, SR * .49), 'low', fs=SR, output='sos'))
def hp(x, f, o=2): return _sos(x, signal.butter(o, f, 'high', fs=SR, output='sos'))
def bp(x, a, b, o=2): return lp(hp(x, a, o), b, o)
def bell(x, f, g, q=1.):
    """one band of an equaliser: g decibels at f"""
    A = 10 ** (g / 40); w = 2 * np.pi * f / SR; al = np.sin(w) / (2 * q); c = np.cos(w); b = np.array([1 + al * A, -2 * c, 1 - al * A]); a = np.array([1 + al / A, -2 * c, 1 - al / A]); return signal.lfilter(b / a[0], a / a[0], x, axis=0)
def shelf(x, f, g, high=True):
    A = 10 ** (g / 40); w = 2 * np.pi * f / SR; c = np.cos(w); al = np.sin(w) / 2 * np.sqrt(2); r = 2 * np.sqrt(A) * al; s = 1 if high else -1
    b = A * np.array([(A + 1) + s * (A - 1) * c + r, -2 * s * ((A - 1) + s * (A + 1) * c), (A + 1) + s * (A - 1) * c - r]); a = np.array([(A + 1) - s * (A - 1) * c + r, 2 * s * ((A - 1) - s * (A + 1) * c), (A + 1) - s * (A - 1) * c - r]); return signal.lfilter(b / a[0], a / a[0], x, axis=0)
@njit(cache=True, fastmath=True)
def _svf(x, g, k, mode):
    y = np.empty_like(x); s1 = s2 = 0.
    for i in range(len(x)):
        a = 1 / (1 + g[i] * (g[i] + k[i])); v1 = a * (s1 + g[i] * (x[i] - s2)); v2 = s2 + g[i] * v1; s1 = 2 * v1 - s1; s2 = 2 * v2 - s2; y[i] = v2 if mode == 0 else v1 * k[i] if mode == 1 else x[i] - k[i] * v1 - v2
    return y
def sweep(x, f, q=.8, kind='low'):
    """a filter whose frequency may move at every sample"""
    f = np.clip(np.broadcast_to(np.asarray(f, float), x.shape[:1]), 15, SR * .45); g = np.tan(np.pi * f / SR); k = np.broadcast_to(1 / np.asarray(q, float), f.shape).copy(); m = {'low': 0, 'band': 1, 'high': 2}[kind]
    return _svf(x.astype(float), g, k, m) if x.ndim == 1 else np.stack([_svf(x[:, c].astype(float).copy(), g, k, m) for c in (0, 1)], 1)
def slow(n, f):
    """a random line that wanders at about f times a second, mean 0, size 1"""
    m = int(n / SR * f * 2) + 8; k = rng.standard_normal(m); t = np.linspace(2, m - 3, int(n)); i = t.astype(int); u = t - i; a, b, c, d = k[i - 1], k[i], k[i + 1], k[i + 2]; return (b + .5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)))) * 1.1
def drive(x, g, bias=0.):
    """saturation, worked out at four times the rate so that it adds no false tones"""
    y = signal.resample_poly(x, 4, 1, axis=0); y = np.tanh(g * y + bias) - np.tanh(bias); return signal.resample_poly(y, 1, 4, axis=0)[:len(x)]

# ---------- space
def pan(x, p):
    a = (np.clip(p, -1, 1) + 1) * np.pi / 4; return np.stack([x * np.cos(a), x * np.sin(a)], 1) * 1.414
def width(x, w): m, s = x.mean(1), (x[:, 0] - x[:, 1]) / 2 * w; return np.stack([m + s, m - s], 1)
def conv(x, ir):
    n = len(x) + len(ir); m = fft.next_fast_len(n, True); return np.stack([fft.irfft(fft.rfft(x[:, c], m) * fft.rfft(ir[:, c], m), m)[:len(x)] for c in (0, 1)], 1)
def room(tail, bright=7000, dark=180, pre=.012, size=1., seed=3, dens=1.):
    """the answer of a room: a few early echoes, then a thick tail whose top end dies first"""
    g = np.random.default_rng(seed); n = int((tail * 1.25 + pre) * SR); t = np.arange(n) / SR; o = np.zeros((n, 2)); F = [90, 250, 700, 1800, 4200, 9000, 16000]
    for c in (0, 1):
        w = g.standard_normal(n); y = 0
        for a, b in zip(F, F[1:]):
            m = np.sqrt(a * b)
            if m < dark * .5: continue
            d = tail * (1. if m < 1500 else (1500 / m) ** .45) * (1 if m > 200 else .8); y = y + bp(w, a, b, 1) * 10 ** (-3 * t / d) * (1 / (1 + (m / bright) ** 2))
        o[:, c] = y * np.minimum(1, (t / (.03 * size)) ** 1.2)
        for k in range(14): i = int((.004 + .055 * size * g.random() ** 1.3) * SR); o[i, c] += g.choice((-1, 1)) * .9 * np.exp(-i / SR / .04) * o[:, c].std() * 22
    o = np.concatenate([np.zeros((int(pre * SR), 2)), o])[:n]; o = hp(o, dark); return o / np.sqrt((o ** 2).sum(0).mean())
def echo(x, t, fb=.4, n=6, cut=3500, low=300, cross=True):
    """a repeating echo that jumps from side to side and grows duller"""
    o = np.zeros_like(x); y = x.copy()
    for k in range(1, n + 1):
        y = both(lambda q: hp(lp(q, cut, 1), low, 1), y) * (fb if k > 1 else 1); d = int(round(k * t * SR)); 
        if d >= len(x): break
        z = y[:, ::-1] if cross and k % 2 else y; o[d:] += z[:len(x) - d]
    return o
@njit(cache=True, fastmath=True)
def _tap(x, d):
    n = len(x); y = np.zeros(n)
    for i in range(n):
        p = i - d[i]; j = int(np.floor(p)); u = p - j
        if j < 1 or j + 2 >= n: continue
        a, b, c, e = x[j - 1], x[j], x[j + 1], x[j + 2]; y[i] = b + .5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - e + u * (3 * (b - c) + e - a)))
    return y
def delayed(x, s): return _tap(x.astype(float), np.broadcast_to(np.asarray(s, float) * SR, x.shape).copy())      # s: seconds, may move: that bends the pitch as a passing car does
def chorus(x, depth=.0025, rate=.6, mix=.5):
    n = len(x); t = np.arange(n) / SR; o = []
    for c in (0, 1): o.append((1 - mix) * x[:, c] + mix * sum(delayed(x[:, c], .010 + .004 * k + depth * np.sin(2 * np.pi * rate * (1 + .23 * k) * t + c * 1.7 + k * 2.1)) for k in range(3)) / 1.7)
    return np.stack(o, 1)

# ---------- level
@njit(cache=True, fastmath=True)
def _follow(x, a, r):
    y = np.empty_like(x); e = 0.
    for i in range(len(x)): v = x[i]; e = v + (e - v) * (a if v > e else r); y[i] = e
    return y
def follow(x, a, r): return _follow(np.abs(x).astype(float), np.exp(-1 / (a * SR)), np.exp(-1 / (r * SR)))
def comp(x, thr, ratio, a=.01, r=.12, knee=6., side=None):
    s = x if side is None else side; e = 20 * np.log10(follow(np.abs(s).max(1) if s.ndim > 1 else s, a, r) + 1e-9) - thr; o = np.where(e < -knee / 2, 0, np.where(e > knee / 2, e, (e + knee / 2) ** 2 / (2 * knee))); g = 10 ** (-o * (1 - 1 / ratio) / 20); return x * (g[:, None] if x.ndim > 1 else g)
def peak4(x): return np.maximum.reduce([np.abs(signal.resample_poly(x[:, c], 4, 1)) for c in (0, 1)])
def limit(x, top=-1.2, look=.004, rel=.09):
    """nothing passes above top (decibels), measured between the samples too"""
    c = db(top); p = peak4(x)[:len(x) * 4].reshape(-1, 4).max(1); need = np.minimum(1, c / (p + 1e-12)); k = int(look * SR)
    from scipy.ndimage import minimum_filter1d, uniform_filter1d
    g = minimum_filter1d(need, 2 * k + 1); g = 1 - _follow(1 - g, np.exp(-1 / (.0008 * SR)), np.exp(-1 / (rel * SR))); g = np.minimum(g, minimum_filter1d(need, 2 * k + 1)); g = uniform_filter1d(uniform_filter1d(g, k), k); return x * g[:, None], g
def _kw(x):
    a = signal.lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, .73248077421585], x, axis=0); return signal.lfilter([1., -2., 1.], [1, -1.99004745483398, .99007225036621], a, axis=0)
def loud(x, win=.4, hop=.1):
    """loudness over time (LUFS, windows of win seconds)"""
    y = (_kw(x) ** 2).sum(1); c = np.r_[0, np.cumsum(y)]; w, h = int(win * SR), int(hop * SR); i = np.arange(0, len(x) - w, h); return -.691 + 10 * np.log10((c[i + w] - c[i]) / w + 1e-12)
def lufs(x):
    L = loud(x); L = L[L > -70]; m = lambda q: 10 * np.log10(np.mean(10 ** (q / 10))); return m(L[L > m(L) - 10])
