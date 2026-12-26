# tools, engine and song from the earlier film (aventador-onboard/v6/tools/sound6.py); make.py reads this file into itself
def filt(x, g): m = fft.next_fast_len(len(x) + min(len(x), SR), True); h = np.asarray(g(fft.rfftfreq(m, 1 / SR))); return fft.irfft(fft.rfft(np.asarray(x, np.float32), m) * h.astype(np.complex64 if np.iscomplexobj(h) else np.float32), m)[:len(x)]
def band(x, a, b, p=2): return filt(x, lambda q: 1 / np.sqrt(1 + (q / b) ** (2 * p)) * (1 - 1 / np.sqrt(1 + (q / a) ** (2 * p))))
def low(x, c, p=2): return filt(x, lambda q: 1 / np.sqrt(1 + (q / c) ** (2 * p)))
unit = lambda x: x / (x.std() + 1e-12); noise = lambda s: rng.normal(0, 1, int(s * SR)); hiss = lambda a, b, p=2: unit(band(rng.normal(0, 1, n), a, b, p)); slow = lambda c: unit(low(rng.normal(0, 1, n), c))
def ramp(a, b): u = np.clip((K - a) / (b - a), 0, 1); return u * u * (3 - 2 * u)
def key(*k): return np.interp(K, *zip(*k))
def bus(): return np.zeros((n, 2))
def put(B, x, f, g=1., pan=0.):
    i = at(f); q = (pan * .7 + 1) * np.pi / 4; y = g * np.stack([x * np.cos(q), x * np.sin(q)], 1) * 1.41
    if i < 0: y = y[-i:]; i = 0
    y = y[:max(0, n - i)]; B[i:i + len(y)] += y
def modes(fr, dec, amp, s=.6): t = np.arange(int(s * SR)) / SR; return sum(a * np.sin(2 * np.pi * f * t + rng.uniform(0, 6)) * np.exp(-t / d) for f, d, a in zip(fr, dec, amp)) * np.minimum(1, t / .0006)
def thud(f=70, d=.07, click=.25, s=.5): t = np.arange(int(s * SR)) / SR; x = np.sin(2 * np.pi * (f * t + f * .5 * .02 * (1 - np.exp(-t / .02)))) * np.exp(-t / d) * np.minimum(1, t / .001); k = band(noise(s), 200, 2600) * np.exp(-t / .012); return x + click * k / np.abs(k).max()
def metal(f=420, d=.12, s=.9): r = np.array([1, 1.59, 2.31, 2.92, 4.2, 5.7]) * rng.uniform(.985, 1.015, 6); x = modes(f * r, d / r ** .6, [1, .7, .5, .45, .25, .15], s); return x / np.abs(x).max() + .8 * thud(95, .05, .5, s)
def swish(s, a, b, peak=.6): x = unit(band(noise(s), a, b)) * .3; t = np.linspace(0, 1, len(x)); return x * np.where(t < peak, (t / peak) ** 2, ((1 - t) / (1 - peak)) ** 1.2) * (1 + .3 * np.sin(2 * np.pi * np.cumsum(rng.uniform(18, 34, len(x))) / SR))
def click(f=2600): return modes([f, f * 1.7, f * 2.9], [.006, .004, .003], [1, .6, .4], .08)
def boom(f0, f1, d, s): t = np.arange(int(s * SR)) / SR; f = f1 + (f0 - f1) * np.exp(-t / .09); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / d) * np.minimum(1, t / .003)
def room(x, tail, a, b, seed):
    ir = np.random.default_rng(seed).normal(0, 1, (int(tail * 5 * SR), 2)) * np.exp(-np.arange(int(tail * 5 * SR)) / (tail * SR))[:, None]; m = fft.next_fast_len(n + len(ir), True); o = []
    for c in (0, 1): k = band(ir[:, c], a, b); k /= np.sqrt((k ** 2).sum()); o.append(fft.irfft(fft.rfft(x[:, c], m) * fft.rfft(k, m), m)[:n])
    return np.stack(o, 1)
def engine(rpm, thr, cyl, pipes, seed, tone):
    """a row of single firings, a little different from one another, through two exhaust banks"""
    g = np.random.default_rng(seed); ph = np.cumsum(rpm / 120) / SR * cyl; k = ph.astype(int); u = ph - k; own = 1 + g.normal(0, .09, cyl); A = own[k % cyl] * (1 + g.normal(0, .10, k[-1] + 1))[k]; p = np.minimum(1, u / .13) * np.exp(-u * 5.2) * A; b = [np.where(k % 2 == s, p, 0) for s in (0, 1)]; o = 0
    for s, L in zip(b, pipes): o = o + filt(s, lambda q: (q / 45) ** 2 / (1 + (q / 45) ** 2) / np.abs(1 - .62 * np.exp(-q / 3200) * np.exp(-2j * np.pi * q * L)))
    ck = 2 * np.pi * ph / cyl * 2; h = sum(a * np.sin(ck * m + 1.7 * m) for m, a in tone); air = unit(band(g.normal(0, 1, n), 500, 6500)) * p; x = unit(o) + .55 * unit(h) * (.4 + .6 * thr) + .22 * unit(air) * thr
    x = np.tanh(x * (.75 + .8 * thr)); x = filt(x, lambda q: (1 + 1.1 * np.exp(-((q - 190) / 90) ** 2) + .8 * np.exp(-((q - 720) / 220) ** 2) + .6 * np.exp(-((q - 2300) / 700) ** 2)) / np.sqrt(1 + (q / 7200) ** 4)); d = low(x, 850); m = np.clip(.25 + .75 * thr, 0, 1); return unit(d * (1 - m) + x * m) * (.40 + .60 * thr)
hz = lambda m: 440 * 2 ** ((m - 69) / 12); BEAT = 7.2
TUNE = [(0, 76), (1, 76), (2, 76), (4, 76), (5, 76), (6, 76), (8, 76), (9, 79), (10, 72), (11.5, 74), (12, 76), (16, 77), (17, 77), (18, 77), (19.5, 77), (20, 77), (21, 76), (22, 76), (23, 76), (23.5, 76), (24, 79), (25, 79), (26, 77), (27, 74), (28, 72)]
ROOT = (33, 33, 29, 36, 38, 33, 31, 36); CHORD = ((57, 60, 64), (57, 60, 64), (57, 60, 65), (55, 60, 64), (57, 62, 65), (57, 60, 64), (55, 59, 62), (55, 60, 64))      # under the old tune: A minor, F, C, D minor, A minor, G, C
def box(m, s=1.6): f = hz(m); x = modes([f, f * 2.003, f * 3.98, f * 6.27, f * 9.1], [.42, .25, .14, .05, .02], [1, .28, .34, .16, .06], s); k = np.arange(int(s * SR)) / SR; return x + .06 * unit(band(noise(s), 2500, 9000)) * np.exp(-k / .004)
def bell(m, s=.42):
    """the cowbell of the car videos: two square waves, the second out of tune with the first"""
    f = hz(m); q = np.arange(int(s * SR)) / SR; sq = lambda f: sum(np.sin(2 * np.pi * f * k * q) / k for k in (1, 3, 5, 7, 9) if f * k < 15000); x = sq(f) + .42 * sq(f * 1.483); return band(np.tanh(1.6 * x) * (.75 * np.exp(-q / .085) + .25 * np.exp(-q / .02)), 420, 7500) * np.minimum(1, q / .001)
def sub808(m, s, g=2.2): f = hz(m + 12 if m < 31 else m); q = np.arange(int(s * SR)) / SR; x = np.sin(2 * np.pi * np.cumsum(f * (1 + 1.6 * np.exp(-q / .018))) / SR) * np.exp(-q / (s * .75)); return np.tanh(g * x) * .8 * np.minimum(1, q / .002) * np.minimum(1, (s - q) / .02)
def kick(s=.32): q = np.arange(int(s * SR)) / SR; return np.tanh(2.2 * np.sin(2 * np.pi * np.cumsum(48 + 170 * np.exp(-q / .022)) / SR) * np.exp(-q / .11)) + .25 * unit(band(noise(s), 1500, 7000)) * np.exp(-q / .004)
def clap(s=.26): q = np.arange(int(s * SR)) / SR; e = sum(np.where(q >= d, np.exp(-np.maximum(q - d, 0) / c), 0) * a for d, c, a in ((0, .005, .7), (.011, .005, .7), (.023, .055, 1))); return unit(band(noise(s), 900, 5200)) * e * .33
def hat(o=.022): s = o * 6; q = np.arange(int(s * SR)) / SR; return unit(band(noise(s), 7000, 15000)) * np.exp(-q / o) * .3
def sleigh(g=1.): s = .22; q = np.arange(int(s * SR)) / SR; x = sum(rng.uniform(.5, 1) * np.sin(2 * np.pi * f * q + rng.uniform(0, 6)) * np.exp(-q / rng.uniform(.03, .07)) for f in rng.uniform(4300, 9800, 22)); return g * (x / 14 + .10 * unit(band(noise(s), 5500, 13000)) * np.exp(-q / .03)) * np.minimum(1, q / .002)
def saws(ms, s, c, a=.01, seed=0): g = np.random.default_rng(seed); q = np.arange(int(s * SR)) / SR; x = sum(2 * ((hz(m) * d * q + g.uniform()) % 1) - 1 for m in ms for d in (.993, 1., 1.007)); return low(x / 5, c) * np.minimum(1, q / a) * np.minimum(1, (s - q) / .03)
def song(t0, a, b, drop, full, big=0):
    """beats a to b of the chorus, its first beat at picture t0; from beat `drop` with drums and bass, from `full` with cowbell. big: wide chords and high bells for the sunset"""
    M, DR = bus(), np.ones(n); at_ = lambda q: t0 + q * BEAT; sec = BEAT / 30
    for q, m in TUNE:
        if not a <= q < b: continue
        put(M, box(m + 12), at_(q), .20 if q < full else .12, .15); put(M, box(m), at_(q), .15 if q < full else .08, -.15)
        if q >= full: put(M, bell(m), at_(q), .30); put(M, bell(m), at_(q + .75), .07, .7); put(M, bell(m), at_(q + 1.5), .035, -.7)
        if big: put(M, box(m + 24, .9), at_(q), .05, .5); put(M, bell(m - 12), at_(q), .10, -.25)
    P = bus()
    for q in np.arange(np.ceil(a), b, 1.):
        w = int(q) % 8; put(P, sleigh(), at_(q), (.13 if q < drop else .19) * (1 if q % 2 else .6), (-.35, .35)[int(q) % 2])
        if q < drop: continue
        if w in (0, 3, 6): put(P, kick(), at_(q), .46 if w else .55); i = at(at_(q)); j = min(n, i + int(.16 * SR)); DR[i:j] = np.minimum(DR[i:j], .35 + .65 * np.arange(j - i) / (.16 * SR))
        if w in (2, 6): put(P, clap(), at_(q), .42)
        put(P, hat(), at_(q), .20, .3); put(P, hat(), at_(q + .5), .13, .3)
        if w == 7: [put(P, hat(.014), at_(q + k / 6), .16, .3 - .1 * k) for k in range(6)]
        if w % 4 == 0: put(P, sub808(ROOT[int(q // 4) % 8], 2.7 * sec), at_(q), .50); put(P, sub808(ROOT[int(q // 4) % 8], 1.1 * sec), at_(q + 3), .42)
    for k in range(8):
        q = 4 * k
        if q < max(a, drop) or q >= b: continue
        put(P, saws([CHORD[k][0] - 12, *CHORD[k]], 1.2 * sec, 1500, .004, k), at_(q), .17, -.1); put(P, saws(CHORD[k], .7 * sec, 1900, .004, k + 9), at_(q + 2.5), .10, .15)
        if big: [put(M, saws([m + o for m in CHORD[k]], 4 * sec, 2600, .06, k + 20 + o), at_(q), .115, w_) for o, w_ in ((0, -.8), (12, .8))]
    return M * DR[:, None] + P
