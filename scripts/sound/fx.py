"""Everything that is not music: two engines, tyres on wet tar and snow, wind, wipers, lamps, the snowman and the carrot. Each sound follows the numbers sound/times.mjs has read out of the film."""
import numpy as np
from numba import njit
from dsp import *
from voices import deep, chime
import dsp

@njit(cache=True, fastmath=True)
def _fire(rpm, thr, cyl, own, jit, tur, l1, l2, sr, hard):
    """single explosions, one cylinder after the other, into two banks of pipes: each pipe throws part of the pulse back, duller each time"""
    n = len(rpm); out = np.zeros((n, 2)); N = 4096; d1 = np.zeros((2, N)); d2 = np.zeros((2, N)); f1 = np.zeros(2); f2 = np.zeros(2); e = np.zeros(2); q = np.zeros(2); c = 0.; k = 0; w = 0
    for i in range(n):
        c += rpm[i] / 120. / sr * cyl; per = sr / max(5., rpm[i] / 120. * cyl)
        if c >= k + 1: k += 1; b = k % 2; e[b] += own[k % cyl] * (1 + jit[k % len(jit)]) * (.35 + .65 * thr[i])
        for b in range(2):
            e[b] *= np.exp(-1 / (per * .62)); q[b] += (e[b] - q[b]) * min(1., 1 / (per * hard)); p = q[b] * (1 + tur[i] * (.25 + .5 * thr[i])); a = (w - l1[b]) % N; r1 = d1[b, a]; f1[b] += (r1 - f1[b]) * .42; x = p - .48 * f1[b]; d1[b, w % N] = x; a = (w - l2[b]) % N; r2 = d2[b, a]; f2[b] += (r2 - f2[b]) * .30; y = x - .55 * f2[b]; d2[b, w % N] = y; out[i, b] = y
        w += 1
    return out
def engine(rpm, thr, cyl, seed):
    g = np.random.default_rng(seed); n = len(rpm); X = 2; from_ = np.arange(n * X) / X; r = np.interp(from_, np.arange(n), rpm * (1 + (w7 := .0034 * slow(n, 6) + .0030 * slow(n, 2.3)) + .0022 * slow(n, 27))); th = np.interp(from_, np.arange(n), thr); tur = lp(g.standard_normal(n * X), 7000, 1) * 1.4
    v12 = cyl == 12; o = _fire(r, th, cyl, 1 + g.normal(0, .13 if v12 else .15, cyl), g.normal(0, .12 if v12 else .11, 4096), tur, np.array([188, 203] if v12 else [262, 291]), np.array([610, 655] if v12 else [820, 905]), SR * X * 1., .065 if v12 else .055)
    o = np.stack([signal.resample_poly(o[:, b], 1, X)[:n] for b in (0, 1)], 1); o = hp(o, 55, 1); x = unit(o[:, 0] * 1.18 + o[:, 1] * .82); ph = 2 * np.pi * np.cumsum(rpm * (1 + w7)) / 60 / SR      # and the tones of the crankshaft, which give the note its line
    if v12: h = sum(a * np.sin(ph * k + 1.7 * k) * (1 + .35 * slow(n, 17)) for k, a in ((1.5, .10), (3, .55), (4.5, .20), (6, 1.), (7.5, .20), (9, .45), (10.5, .12), (12, .62), (15, .25), (18, .36), (24, .18), (30, .08))); y = x * 1.0 + unit(h) * .29
    else: h = sum(a * np.sin(ph * k + k) * (1 + .32 * slow(n, 15)) for k, a in ((1.5, .30), (3, 1.), (4.5, .34), (6, .60), (7.5, .20), (9, .42), (12, .25), (15, .12))); y = x * 1.0 + unit(h) * .36
    y = drive(y * (.55 + .55 * thr), 1.15 if v12 else 1.7, .12); y = y + .16 * bp(noise(n), 900, 6000, 1) * (.3 + .7 * thr) * np.clip(unit(np.abs(x)), 0, 3)
    for f, q, w in (((240, 2, 1.2), (620, 4, 1.4), (1350, 3.5, 1.3), (3000, 3, 1.)) if v12 else ((170, 3, 1.1), (430, 4, 1.5), (980, 3, 1.4), (3900, 4, 1.))): y = bell(y, f, q, w)
    return unit(lp(y, 6400 if v12 else 5600, 1)) * (.35 + .65 * thr)
def grains(n, dens, a, b, dec=.004, heavy=2.):
    """crumbling: single small cracks, dens of them a second (it may change), each a click between a and b hertz"""
    r = dsp.rng; d = np.broadcast_to(np.asarray(dens, float), (n,)); hit = r.random(n) < d / SR; x = np.zeros(n); k = np.nonzero(hit)[0]; x[k] = r.choice((-1, 1), len(k)) * (1 - r.random(len(k))) ** (-1 / heavy).__abs__() ** .0 * r.pareto(heavy, len(k)).clip(0, 8); m = int(dec * 6 * SR); ir = noise(m) * np.exp(-np.arange(m) / SR / dec); return bp(signal.fftconvolve(x, ir)[:n], a, b, 1)
def panel(f, s=.35, d=.05):      # a knock on a car's skin
    t = secs(s); return sum(a * np.sin(2 * np.pi * f * r * t + dsp.rng.uniform(0, 6)) * np.exp(-t / (d / r ** .5)) for r, a in ((1, 1), (1.47, .6), (2.09, .45), (2.8, .25), (3.9, .15))) * np.minimum(1, t / .0008) + bp(noise(len(t)), 300, 3000) * np.exp(-t / .008) * .4
def whoosh(s, a, b, peak=.5, sharp=2.):
    n = int(round(s * SR)); u = np.linspace(0, 1, n); e = np.where(u < peak, (u / peak) ** sharp, ((1 - u) / (1 - peak)) ** (sharp * .8)); f = a + (b - a) * e; return np.stack([sweep(noise(n), f, .7) - .6 * sweep(noise(n), f * .3, .7) for _ in (0, 1)], 1) * e[:, None]

def make(D, n):
    M = np.array(D['rows']); ft = np.arange(len(M)) / D['hz']; t = np.arange(n) / SR; r = dsp.rng; from scipy.interpolate import PchipInterpolator as P
    ext = lambda c: np.where(t <= ft[-1], P(ft, M[:, c])(np.minimum(t, ft[-1])), M[-1, c]); smooth = lambda x, s: both(lambda q: lp(q, 1 / s / 3, 1), x) if x.ndim > 1 else lp(np.r_[np.full(SR, x[0]), x], 1 / s / 3, 1)[SR:]; key = lambda *k: np.interp(t, *zip(*k)); step = lambda a, b: (lambda u: u * u * (3 - 2 * u))(np.clip((t - a) / (b - a), 0, 1))
    rate, d1, s1, f1, d2, s2, f2, io, go, dm, sm, fm, life = [ext(c) for c in range(13)]; io = np.clip(io, 0, 1); rate = np.clip(rate, .004, 1); h1, h2 = D['hits']; black, dusk, paint, day = D['black'], D['dusk'], D['paint'], D['day']; end = D['fade'][1]; pulls = D['pulls']; Y = D['longer']      # Y: how much later everything after the opening comes since the two gear changes are seen close
    S = {k: np.zeros((n, 2)) for k in ('cabin', 'v12', 'six', 'road', 'wind', 'fx', 'snow', 'air')}
    def put(b, x, at, level, p=0.):      # level: decibels of the loudest twentieth of a second
        x = x if x.ndim > 1 else pan(x, p); w = int(round(.05 * SR)); c = np.r_[0, np.cumsum((x ** 2).mean(1))]; m = np.sqrt((c[w:] - c[:-w]).max() / w) if len(x) > w else np.sqrt((x ** 2).mean()); x = x * db(level) / (m + 1e-9); i = int(round(at * SR))
        if i < 0: x = x[-i:]; i = 0
        j = min(n, i + len(x)); S[b][i:j] += x[:j - i]
    # ---------- engines. In slow motion the note sinks and the top goes, as on a tape
    low_ = rate ** .78; dull = 16000 * rate ** 1.05 + 150
    shift = lambda T, x: x * (1 - .96 * np.exp(-((t - T - .045) / .036) ** 4))
    rv = key((0, 7300), *[q for p in pulls for q in ((p + .01, 8380), (p + .085, 6720), (p + .13, 6650))], (6.5 + Y, 7560), (9.42 + Y, 8380), (9.51 + Y, 6700), (9.55 + Y, 6620), (10.95 + Y, 7120), (11.95 + Y, 6750), (13.2 + Y, 7050), (16.2 + Y, 8000), (22 + Y, 7600), (27 + Y, 7500), (28.95 + Y, 8400), (29.04 + Y, 6760), (31.6 + Y, 7700), (h1 - 1.6, 7600), (h1, 8150), (h2, 8300), (99, 8400)); rs = key((0, 7700), (3.35 + Y, 8850), (3.44 + Y, 7150), (8.6 + Y, 8800), (8.69 + Y, 7050), (13.4 + Y, 8750), (13.49 + Y, 7100), (16.5 + Y, 7700), (24 + Y, 7500), (27 + Y, 7900), (30.35 + Y, 8900), (30.44 + Y, 7150), (34 + Y, 7600), (h1, 8100), (h2 + .8, 8700), (99, 8900))
    tv = key((0, .95), (6.4 + Y, 1), (10.9 + Y, 1), (11.0 + Y, .22), (11.9 + Y, .30), (12.05 + Y, 1), (52, 1)); ts = key((0, 1), (52, 1)).copy(); [tv := shift(x, tv) for x in (*(p + .01 for p in pulls), 9.44 + Y, 28.98 + Y)]; [ts := shift(x, ts) for x in (3.36 + Y, 8.61 + Y, 13.41 + Y, 30.36 + Y)]; tv = smooth(tv, .004); ts = smooth(ts, .004)
    V = engine(rv * low_, tv, 12, 4); X = engine(rs * low_, ts, 6, 9); fade = 1 - step(end - 1.4, end)
    def bang(T, big=1.): m = int(round(.28 * SR)); u = np.arange(m) / SR; return (np.sin(2 * np.pi * np.cumsum(70 + 130 * np.exp(-u / .012)) / SR) * np.exp(-u / .035) * 1.2 + bp(noise(m), 180, 4200, 1) * np.exp(-u / .010) * .9) * big
    def pops(y, times):
        for T, g in times: i = int(round(T * SR)); b = bang(T, g); y[i:i + len(b)] += b * 1.5
    pops(V, [(p + .075, 1.1) for p in pulls] + [(a + Y, g) for a, g in ((9.5, 1.1), (29.03, 1.0), (11.05, .5), (11.32, .7), (11.71, .4), (12.04, .5))]); pops(X, [(a + Y, g) for a, g in ((3.44, 1.), (8.69, 1.2), (8.86, .5), (13.49, 1.2), (13.62, .4), (30.44, 1.3), (30.63, .5), (30.80, .35))])
    def out(y, d, s, f, near=3.4, fall=1.0):      # from where the car is to where the lens is: late, quieter, duller, to one side, and less bright from in front than from behind
        z = delayed(y, np.minimum(d, 70) / 343); z = sweep(z, np.minimum(dull, 17000 / (1 + (d / 34) ** 1.3)) * np.where(f > 0, 1 - .22 * f, 1 - .55 * -f * 0), .7); return pan(z, s * .78) * ((near / np.maximum(d, 2.2)) ** fall)[:, None]
    lvl = (rate ** .30)[:, None] * fade[:, None]; O1 = out(V, d1, s1, f1) * lvl; O2 = out(X, d2, s2, f2) * lvl; wood = room(1.1, 2600, 160, .045, 1.6, 12); rail = np.zeros((int(round(.09 * SR)), 2)); rail[int(round(.021 * SR)), 0] = .5; rail[int(round(.034 * SR)), 1] = .45; rail[int(round(.061 * SR)), 0] = .25; rail[int(round(.079 * SR)), 1] = .22
    for k, O in (('v12', O1), ('six', O2)): S[k] += (O + .30 * both(lambda q: lp(q, 3800, 1), conv(O, rail)) + .20 * conv(O, wood)) * (io ** .7)[:, None]
    # ---------- in the seat
    v = 1 - io; body = room(.16, 2300, 60, .001, .25, 21); C = lp(shelf(V, 180, 4, False), 3600, 1); C = bell(bell(bell(C, 145, 4, 1.4), 410, 3, 1.6), 1500, -3, 1.); C = pan(C, 0) * .9 + .55 * conv(pan(C, 0), body)
    turn = 2 * np.pi * np.cumsum(rv / 60) / SR; whine = lp(np.sin(turn * 13.7 / 6 * 6 + .4 * np.sin(turn)) * .6 + np.sin(turn * 9.2) * .4 + np.sin(turn * 21.3) * .22, 6000, 1) * (.55 + .45 * tv); tar = bp(noise(n), 70, 420, 1) * (1 + .35 * slow(n, 5)); spray = np.stack([bp(noise(n), 1300, 7500, 1) * (1 + .4 * np.clip(slow(n, 2.5), -1.5, 2)) for _ in (0, 1)], 1); arch = grains(n, 60 + 45 * np.clip(slow(n, 1.2), 0, 3), 160, 1300, .012, 2.2); buffet = bp(noise(n), 35, 140, 1) * (1 + .5 * slow(n, 3))
    six_in = sweep(delayed(X, d2 / 343), 1500, .7) * np.minimum(1, 4 / np.maximum(d2, 3))
    cab = C * .20 + pan(unit(lp(hp(V, 60, 1), 240)) * .035, 0) + pan(unit(whine) * .016 + unit(tar) * .030 + unit(arch) * .020 + unit(buffet) * .024, 0) + spray / spray.std() * .013 + pan(six_in, .5) * .055; S['cabin'] += cab * (v ** .7)[:, None] * (t < 8 + Y)[:, None]
    for k in range(26): T = r.uniform(.2, 6.2 + Y); put('cabin', panel(r.uniform(700, 1900), .12, .010), T, r.uniform(-47, -39), r.uniform(-.7, .7))      # small things that rattle
    for pull in pulls:      # seen close, so heard close: the blade leaves its magnet, lands, comes back; then the gear itself
        put('cabin', panel(2350, .09, .006), pull - .028, -23, -.15); put('cabin', panel(1480, .10, .009), pull + .004, -19, -.1); put('cabin', panel(1900, .09, .006), pull + .20, -28, -.15); put('cabin', deep(120, 58, .10, .4, 1.6, .02) + .25 * np.pad(panel(330, .3, .05), (0, int(round(.4 * SR)) - int(round(.3 * SR)))), pull + .080, -17); put('cabin', whoosh(.5, 200, 2600, .15, 1.), pull + .06, -33)
    # ---------- tyres, wet tar, snow thrown up, wind past the lens
    for k, d, s, f, g in (('road', d1, s1, f1, 1.), ('road', d2, s2, f2, 1.15)):
        w = .8 * unit(bp(noise(n), 900, 7800, 1)) * (1 + .22 * slow(n, 4)) + .7 * unit(bp(noise(n), 90, 520, 1)) + .55 * unit(grains(n, 700, 500, 4200, .003)) * (1 + .5 * np.clip(slow(n, 1.6), -1, 2)); S[k] += out(w, d, s, f, 3.2, 1.05) * (rate ** .55 * fade * io ** .7 * .042 * g)[:, None]
    w = np.clip(go / 34, 0, 1.15); wind = np.stack([sweep(noise(n), 260 + 900 * w * (1 + .2 * slow(n, 1.1)), .7) for _ in (0, 1)], 1); S['wind'] += unit(wind) * (.034 * w ** 1.6 * io * fade)[:, None]
    # ---------- out through the glass; then snow against our windscreen and the wiper that clears it
    put('fx', whoosh(1.5, 180, 6500, .55, 2.4), 5.78 + Y, -19); put('fx', deep(75, 40, .18, .7, 1.4), 6.42 + Y, -20); put('fx', whoosh(1.7, 160, 2600, .5), 8.6 + Y, -27)
    for T in Y + np.r_[r.uniform(6.6, 9., 44), r.uniform(9., 14., 46)]: put('fx', bp(noise(.05 * SR), 700, 5200, 1) * np.exp(-secs(.05) / .006), T, r.uniform(-46, -34), r.uniform(-.9, .9))
    for k in range(6):
        T = 1.5 + 3.2 * k; g = float(np.interp(T, (0, 5, 7.9, 9.5, 11.1, 14.3, 15), (-37, -37, -38, -30, -24, -36, -60)))
        if T > 14.9: break
        w0, w1, w2, w3 = D['wipe'][k]
        for a, s, q in ((w0, w1 - w0, -.35), (w2, w3 - w2, .3)):
            m = int(round(s * SR)); u = np.linspace(0, 1, m); vel = np.sin(np.pi * u) ** .7; rub = np.stack([sweep(noise(m), 500 + 2300 * vel, 1.2, 'band') for _ in (0, 1)], 1) + pan(np.sin(2 * np.pi * np.cumsum(185 + 60 * vel + 6 * slow(m, 30)) / SR) * (1 + .6 * slow(m, 45)) * .10, 0); slush = grains(m, 900, 400, 3000, .004) * .5; put('cabin' if T < 5 else 'fx', (rub + slush[:, None]) * vel[:, None] * pan(np.ones(m), np.linspace(q, -q, m)), a, g); put('cabin' if T < 5 else 'fx', panel(150, .2, .022), a + s - .01, g - 1, -q)
    # ---------- the light goes: its hum runs down, relays let go one after the other far off, then almost nothing
    m = int((black - dusk + .1) * SR); u = np.linspace(0, 1, m); f = 100 * (1 - u) ** .7 + 18; hum = sum(np.sin(2 * np.pi * np.cumsum(f * k) / SR) * a for k, a in ((1, 1), (2, .7), (3, .5), (5, .28), (7, .15), (11, .06))) * np.sin(np.pi * u ** .6) ** .8; put('fx', drive(hum, 1.4), dusk, -24)
    hall = room(3.4, 2400, 90, .03, 2., 31)
    for T, g, p in ((dusk + .22, -25, -.6), (dusk + .52, -23, .5), (dusk + .80, -24, -.2), (black - .10, -17, 0)): x = np.zeros((int(round(2.6 * SR)), 2)); a = pan(deep(92, 48, .10, .5, 1.6, .02) + .5 * panel(260, .5, .05), p); x[:len(a)] = a; put('fx', x + .8 * conv(x, hall), T, g)
    dark = step(black - .3, black + .5) * (1 - step(paint + .3, day - .8)); br = 1 + .28 * np.sin(2 * np.pi * t / 4.3) ; hush = np.stack([lp(noise(n), 130) for _ in (0, 1)], 1); drone = pan(np.sin(2 * np.pi * 55 * t) + .45 * np.sin(2 * np.pi * 82.4 * t + .6 * slow(n, .4)) + .18 * np.sin(2 * np.pi * 110.3 * t), 0); S['air'] += (unit(hush) * .010 + unit(drone) * .011) * (dark * br)[:, None]
    # the lamps: a filament wakes, sings very softly; light passing over the paint is a breath with a little metal in it
    on = step(black + .05, black + 1.3) * (1 - step(day - 1.6, day - .2)); sing = sum(a * np.sin(2 * np.pi * q * t + 3 * slow(n, .5)) for q, a in ((120, .8), (240, .5), (1318.5, .10), (1975.5, .06), (2637, .03))); S['air'] += pan(sing * .0045, .15) * (on * (1 + .15 * slow(n, 2)))[:, None]
    put('fx', panel(3100, .2, .012), black + .16, -40, .4); put('fx', panel(210, .3, .03), black + .15, -30, .4)
    def glide(T, s, p0, p1, g, hi=2600): m = int(round(s * SR)); u = np.linspace(0, 1, m); e = np.sin(np.pi * u) ** 2.2; x = sweep(noise(m), 180 + hi * e, .8) * e + .10 * e * sum(np.sin(2 * np.pi * q * secs(s)[:m] + r.uniform(0, 6)) * (.5 + .5 * slow(m, 2)) for q in (880, 1318.5, 1760, 2637)); put('fx', pan(x, np.linspace(p0, p1, m)), T, g)
    glide(black + .85, 2.2, .7, .0, -33); glide(D['rise'][0] - .1, D['rise'][1] - D['rise'][0] + .5, .6, -.6, -25, 4800); glide(paint - .15, 1.9, -.5, .3, -23, 6500); glide(paint + .9, 1.6, -.2, .7, -23, 7500)
    # the lights on the trees come on, one tree after the other, nearer and nearer together
    N = (69, 72, 76, 81, 84, 88, 93, 96)
    for k in range(20): T = paint + .95 + 1.65 * (k / 20) ** .62; put('fx', chime(N[min(7, k * 8 // 18)] , .9, .9) + np.pad(panel(2800, .05, .004), (0, int(round(.9 * SR)) - int(round(.05 * SR)))) * .25, T, -33 + .2 * k, .85 * (-1) ** k * (1 - k / 30))
    put('fx', whoosh(2.3, 150, 7000, .80, 2.6), 25.0 + Y, -22)      # day
    # our side goes past the lens, then the Porsche's
    put('fx', whoosh(1.7, 140, 3600, .5, 2.4), 29.2 + Y, -21); put('fx', whoosh(1.3, 160, 4200, .5, 2.2), 30.2 + Y, -22)
    # ---------- the snowman. Time crawls: the cars are far and deep, near the lens there is only cold air, a scarf in the wind, snow that creaks
    crawl = step(31.6 + Y, 32.8 + Y) * (1 - step(h1 - 1.3, h1 - .3)); cold = np.stack([bp(noise(n), 180, 1100, 1) * (1 + .45 * slow(n, .5)) for _ in (0, 1)], 1); S['air'] += unit(cold) * (.0085 * crawl)[:, None]; put('fx', whoosh(2.6, 60, 900, .25, 1.4), 31.5 + Y, -23)
    def flap(s, f, top): m = int(round(s * SR)); w = np.clip(slow(m, f) + .2, 0, 3) ** 1.6; return np.stack([sweep(noise(m), 180 + top * w / 2, .8) * w for _ in (0, 1)], 1)
    put('fx', flap(3.8, 7, 1500) * np.sin(np.pi * np.linspace(0, 1, int(round(3.8 * SR))))[:, None], h1 - 4.4, -36)
    for T in r.uniform(h1 - 4.2, h1 - 1.2, 9): put('fx', grains(int(round(.35 * SR)), 260, 500, 2600, .005) * np.exp(-secs(.35) / .10), T, r.uniform(-44, -38), r.uniform(-.5, .5))
    # ---------- the hits. Soft and heavy: a fist of air, packed snow giving way, then a cloud that hangs and comes down
    def burst(T, big, p):
        m = int(round(3.4 * SR)); u = np.arange(m) / SR; atk = np.minimum(1, u / .0025); w = np.stack([sweep(noise(m), 140 + 2600 * np.exp(-u / .055), .8) for _ in (0, 1)], 1) * (atk * np.exp(-u / .17))[:, None]; put('snow', both(lambda q: drive(q, 1.8), w), T, -10.5 + big); put('snow', deep(118 - 14 * big, 37, .42, 1.8, 1.9, .05), T, -11 + big)
        pack = np.stack([grains(m, 5200 * np.exp(-u / .16) + 520 * np.exp(-u / .8), 380, 5200, .0045, 1.8) for _ in (0, 1)], 1); put('snow', both(lambda q: drive(unit(q) * .5, 1.6), pack) * (atk * np.exp(-u / .50))[:, None], T, -14.5 + big)
        cloud = np.stack([sweep(noise(m), 650 + 7200 * np.exp(-u / .50), .7) - .7 * sweep(noise(m), 200 + 500 * np.exp(-u / .5), .7) for _ in (0, 1)], 1) * (np.minimum(1, u / .012) * (.75 * np.exp(-u / .38) + .25 * np.exp(-u / 1.1)))[:, None]; put('snow', width(cloud, 1.5), T + .004, -17 + big)
        for k in range(17): q = .03 + r.exponential(.26); put('snow', lp(panel(r.uniform(130, 520), .3, r.uniform(.02, .05)), 2400, 1), T + q, r.uniform(-34, -23) - 5 * q, p + r.uniform(-.5, .5))
    burst(h1, 0., -.1); burst(h2, 1.2, .1)
    x = secs(.5); put('snow', np.sin(2 * np.pi * np.cumsum(230 + 210 * np.exp(-x / .016)) / SR) * np.exp(-x / .045) + .4 * bp(noise(len(x)), 500, 2600, 1) * np.exp(-x / .02), h2, -15)      # the head is small and hard: it knocks
    put('fx', flap(2.3, 11, 2600) * (np.exp(-secs(2.3) / 1.0) * np.minimum(1, secs(2.3) / .1))[:, None], h1 + .20, -25); put('fx', flap(1.3, 8, 1500) * np.exp(-secs(1.3) / .6)[:, None], h2 + .15, -31)      # the scarf is torn off and swims in the air
    put('fx', lp(panel(170, .4, .05), 900), h2 + .10, -23, .2); [put('fx', whoosh(.34, 120, 900, .5), h2 + .45 + .42 * k, -33 - 3 * k, .3 - .4 * k) for k in range(3)]      # the hat: felt, turning
    near = lambda c, a, b: ft[int(a * D['hz']) + int(np.argmin(M[int(a * D['hz']):int(b * D['hz']), c]))]; put('fx', whoosh(2.2, 70, 1500, .48, 1.8), near(1, h1 + .3, h2 - .2) - 1.05, -21, -.3); put('fx', whoosh(2.4, 80, 1800, .40, 1.8), near(4, h2, h2 + 3) - .95, -21, .2)      # both cars go by, heavy and slow
    # ---------- lumps come down on snow and wet tar
    for T, px, py, rad in D['land']:
        g = -37 + 9 * np.log2(rad / .012) - .8 * abs(py - 3); s = .22; q = secs(s); y = lp(np.sin(2 * np.pi * np.cumsum(r.uniform(90, 170) * (1 + .6 * np.exp(-q / .01))) / SR) * np.exp(-q / .030), 600) + .55 * grains(len(q), 1500 * np.exp(-q / .03), 350, 2600, .004); put('fx', lp(y, 1500) * np.minimum(1, q / .005), T, float(np.clip(g - 7, -58, -39)), float(np.clip(px / 4, -.8, .8)))
    # ---------- the carrot, alone: hardly any wind, its slow turning, dust of snow that glitters
    solo = step(h2 + .8, h2 + 2.4) * (1 - step(end - .5, end + .5)); S['air'] += unit(np.stack([bp(noise(n), 220, 1500, 1) * (1 + .4 * slow(n, .4)) for _ in (0, 1)], 1)) * (.0068 * solo)[:, None]
    for k, z in enumerate((.12, .30, .43, .52, .575)): L = D['T1'] + z; j = int(np.searchsorted(M[:, 12], L)); T = ft[min(j, len(ft) - 1)]; s = .5 + .22 * k; put('fx', whoosh(s, 110, 1100 - 130 * k, .5, 1.6), T - s / 2, -30 - 1.6 * k, .25 * (-1) ** k)
    for T in h2 + 1.2 + (end - h2 - 1.4) * r.random(34) ** .9: put('fx', chime(r.choice((88, 91, 95, 96, 100, 103)), .7, .3), T, r.uniform(-54, -45), r.uniform(-.9, .9))
    F = hp(S['fx'], 28); S['fx'] = F + .10 * conv(F, hall); S['snow'] = S['snow'] + .07 * conv(hp(S['snow'], 150), hall); return S
