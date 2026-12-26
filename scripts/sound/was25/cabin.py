"""Cabin sound made from the drive itself, so it agrees with the gauges: third gear throughout, engine speed as scripts/dash.py shows it.
V12, gear whine, wind, damp tyres, barriers rushing past, the flat six ahead, rattles.     python3 tools/sound.py out.wav [frames=420]"""
import os, sys, wave
import numpy as np
SR = 48000
def cabin(v, ax, ay, rpm=None, thr=None, seed=4):
    """left and right of the cabin sound for speed, forward and sideways acceleration given for every sample; engine speed and throttle follow from them unless given (tools/sound_build.py starts the engine itself)"""
    n = len(v); t = np.arange(n) / SR; rng = np.random.default_rng(seed)
    def filt(x, gain): X = np.fft.rfft(x, 2 * len(x)); fr = np.fft.rfftfreq(2 * len(x), 1 / SR); return np.fft.irfft(X * gain(fr), 2 * len(x))[:len(x)]
    lp = lambda x, c, p=2: filt(x, lambda q: 1 / np.sqrt(1 + (q / c) ** (2 * p))); bp = lambda x, a, b, p=2: filt(x, lambda q: 1 / np.sqrt(1 + (q / b) ** (2 * p)) * (1 - 1 / np.sqrt(1 + (q / a) ** (2 * p))))
    unit = lambda x: x / (x.std() + 1e-9); noise = lambda: rng.normal(0, 1, n); slow = lambda c: unit(lp(np.r_[noise()], c))
    if rpm is None: rpm = (v * 3.6 / 19.6 + .018 * np.sin(t * 23.) * np.sin(t * 7.1) + .012 * ax / 3) * 1000                       # the same line as drive() in scripts/dash.py
    thr = lp(np.clip(.55 + ax * .17, .03, 1), 6.) if thr is None else thr; rs = rpm * (1 + .0016 * slow(9.) + .0009 * slow(28.)); ph = 2 * np.pi * np.cumsum(rs / 60) / SR
    e = 0                                                                                                          # orders of the crankshaft: 6 is the firing order, 3 one bank
    for h, a in ((.5, .05), (1.5, .11), (3, .46), (4.5, .15), (6, 1.), (7.5, .13), (9, .40), (12, .50), (15, .17), (18, .24), (24, .11), (30, .05)): e = e + a * (.30 + .70 * thr ** (h / 14 + .3)) * np.sin(ph * h + 1.7 * h ** 1.3 + .12 * np.sin(ph * .5 + h)) * (1 + .10 * slow(14.))
    e = np.tanh(1.5 * e); e = e + .10 * thr * bp(noise(), 300, 3000) * (1 + np.sin(ph * 6)) ; e = filt(e, lambda q: 1 + 1.3 * np.exp(-((q - 210) / 80) ** 2) + .9 * np.exp(-((q - 640) / 170) ** 2) + .5 * np.exp(-((q - 1500) / 380) ** 2)); e = unit(e) * (.42 + .58 * thr)       # intake and body resonances
    pops = np.zeros(n)
    for i in np.nonzero(np.diff((thr < .20).astype(int)) == 1)[0]:
        for q in rng.uniform(.04, .8, 8):
            j = int(i + q * SR); m = min(2600, n - j)
            if m > 0: pops[j:j + m] += rng.normal(0, 1, m) * np.exp(-np.arange(m) / 380) * rng.uniform(.3, 1)
    wh = 2 * np.pi * np.cumsum(rs / 60) / SR; whine = np.sin(wh * 17.3) * .6 + np.sin(wh * 34.6 + .4) * .25 + np.sin(wh * 23.1) * .35; whine = whine * (.55 + .45 * np.abs(ax) / 3)
    u = v / 40; wind = unit(bp(noise(), 160, 850)) * u ** 2 * (1 + .12 * slow(1.5)); wet = unit(bp(noise(), 1500, 7500)) * u * (1 + .5 * np.abs(ay) / 15); rum = unit(bp(noise(), 26, 90)) * (1 + .25 * np.clip(slow(3.), -2, 2)); squeal = unit(bp(noise(), 620, 760, 5)) * np.clip((np.abs(ay) - 11) / 5, 0, 1) ** 2
    post = 2 * np.pi * np.cumsum(v / 4.) / SR; rail = unit(bp(noise(), 500, 2600)) * (.5 + .5 * np.cos(post)) ** 3 * u              # barrier posts every four metres
    r6 = v * 3.6 / 18.6 * 1000 * (1 + .002 * slow(7.)); p6 = 2 * np.pi * np.cumsum(r6 / 60) / SR; six = unit(lp(np.tanh(sum(a * np.sin(p6 * h + h) for h, a in ((3, 1.), (1.5, .45), (6, .5), (4.5, .3), (9, .25)))), 1100.)) * (.5 + .5 * thr)
    hits = np.zeros(n); k = rng.uniform(0, n / SR, 34)
    for q in k: j = int(q * SR); m = min(1800, n - j); hits[j:j + m] += np.sin(np.arange(m) / SR * 2 * np.pi * rng.uniform(900, 2600)) * np.exp(-np.arange(m) / 260) * rng.uniform(.2, 1)
    mono = .30 * lp(e, 5200.) + .020 * whine + .060 * wind + .030 * wet + .085 * rum + .012 * squeal + .10 * bp(pops, 90, 1900) + .018 * hits
    def side(x, d, g): return g * np.roll(x, int(d * SR))
    L = mono + .040 * rail + .035 * six + .012 * unit(bp(noise(), 200, 2500)) * u; R = side(mono, .00045, 1.) + .016 * side(rail, .0007, 1.) + .045 * six + .012 * unit(bp(noise(), 200, 2500)) * u
    room = sum(side(mono, d, g) for d, g in ((.0031, .20), (.0053, .15), (.0079, .10), (.0118, .06))); L = L + room; R = R + side(room, .0011, .95)
    return L, R, rpm
if __name__ == '__main__':
    D = np.load(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'data', 'drive.npz')); N = int(sys.argv[2]) if len(sys.argv) > 2 else 420; n = int(N / 30 * SR); t = np.arange(n) / SR; L, R, rpm = cabin(*(np.interp(t, D['t'], D[k]) for k in ('v', 'ax', 'ay')))
    o = np.tanh(np.stack([L, R], 1) * .9); o *= np.minimum(1, np.minimum(t / .25, (t[-1] - t) / .7))[:, None]; o = o / np.abs(o).max() * .84
    with wave.open(sys.argv[1], 'wb') as q: q.setnchannels(2); q.setsampwidth(2); q.setframerate(SR); q.writeframes((o * 32767).astype('<i2').tobytes())
    print('seconds', n / SR, 'rpm', rpm.min().round(), rpm.max().round())
    for s in (1., 7., 11., 13.):
        i = int(s * SR); w = o[i:i + SR // 4].mean(1) * np.hanning(SR // 4); X = np.abs(np.fft.rfft(w, SR * 2)); q = np.arange(len(X)) / 2; a = rpm[i:i + SR // 4].mean() / 10; z = (q > a - 60) & (q < a + 60); print(f'at {s:4.1f} s gauge {rpm[i]:.0f} rpm, firing note should be {a:.0f} Hz, loudest near it {q[z][X[z].argmax()]:.0f} Hz')
