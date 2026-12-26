"""The instruments, each one built from sums and noise. A voice returns one note (mono, or left and right where it is wide)."""
import numpy as np
from dsp import *
import dsp
R = lambda: dsp.rng
def env(n, a, r): t = np.arange(n) / SR; return np.minimum(1, t / max(a, 1e-4)) * np.clip((n / SR - t) / r, 0, 1)
def blep_saw(f, n, ph=0.):
    """a saw without false tones; f may move"""
    dt = np.broadcast_to(np.asarray(f, float) / SR, (n,)); p = (ph + np.cumsum(dt)) % 1; y = 2 * p - 1; a = p < dt; b = p > 1 - dt; u = p[a] / dt[a]; y[a] -= 2 * u - u * u - 1; u = (p[b] - 1) / dt[b]; y[b] -= u * u + 2 * u + 1; return y
def blep_sq(f, n, ph=0., w=.5): return (blep_saw(f, n, ph) - blep_saw(f, n, ph + w)) * .5

# ---------- drums
def kick(hard=1., s=.42):
    t = secs(s); f = 47 + 95 * np.exp(-t / .030) + 420 * np.exp(-t / .0045); x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-(t / .165) ** 1.5); x = drive(x, 1.6 + 1.3 * hard) * .8
    c = bp(noise(len(t)), 1800, 9000) * np.exp(-t / .0035) * .30 + bell(noise(len(t)) * np.exp(-t / .010), 420, 8, 1.2) * .05; return (x + c * (.6 + .5 * hard)) * env(len(t), .0004, .04)
def clap(s=.5):
    """a clap over a snare: three hands a little apart, a tuned skin under them, a bright tail"""
    t = secs(s); o = []
    for c in (0, 1):
        e = sum(a * np.where(t >= d, np.exp(-np.maximum(t - d, 0) / k), 0) for d, k, a in ((0, .004, .7), (.0095 + .001 * c, .004, .75), (.0195, .0045, .8), (.029 - .001 * c, .060, 1.))); o.append(bp(noise(len(t)), 850, 7500, 1) * e * .55)
    skin = (np.sin(2 * np.pi * np.cumsum(188 + 90 * np.exp(-t / .012)) / SR) * np.exp(-t / .060) * .55 + np.sin(2 * np.pi * 331 * t) * np.exp(-t / .035) * .22); wire = hp(noise(len(t)), 3500) * np.exp(-t / .075) * .10
    x = np.stack(o, 1) + (skin + wire)[:, None]; return both(lambda q: drive(q, 1.5), bell(x, 1900, 2.5)) * .75 * env(len(t), .0003, .05)[:, None]
_M = np.array([205.3, 369.6, 304.4, 522.7, 800., 540.])
def hat(o=.030, tone=1.):
    n = int((o * 5 + .03) * SR); t = np.arange(n) / SR; m = sum(blep_sq(f * 1.62 * tone * R().uniform(.995, 1.005), n, R().random()) for f in _M) / 6; x = bp(m, 6500, 14500) * 2.2 + hp(noise(n), 8200) * .35; return x * (np.exp(-t / o) * .8 + .5 * np.exp(-t / .004)) * env(n, .0003, .01) * .6
def ride(s=.5): n = int(s * SR); t = np.arange(n) / SR; m = sum(np.sin(2 * np.pi * f * t + R().uniform(0, 6)) * np.exp(-t / R().uniform(.08, .30)) for f in R().uniform(3200, 11000, 46)) / 9; return (m + hp(noise(n), 7000) * np.exp(-t / .02) * .25) * env(n, .0004, .08) * .5
def crash(s=3.2):
    n = int(s * SR); t = np.arange(n) / SR; o = []
    for c in (0, 1): m = sum(np.sin(2 * np.pi * f * t + R().uniform(0, 6)) * np.exp(-t / d) for f, d in zip(R().uniform(900, 12500, 90), R().uniform(.2, 1.1, 90))) / 11; o.append(m * .6 + hp(noise(n), 3800) * (.55 * np.exp(-t / .55) + .5 * np.exp(-t / .06)))
    return np.stack(o, 1) * env(n, .0008, .5)[:, None] * .45
def tom(m, s=.55): t = secs(s); f = hz(m) * (1 + .9 * np.exp(-t / .028)); return drive(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / .16), 1.8) * .7 + bp(noise(len(t)), 250, 3500) * np.exp(-t / .012) * .22
def snare(s=.24, v=1.): t = secs(s); return (np.sin(2 * np.pi * np.cumsum(205 + 80 * np.exp(-t / .01)) / SR) * np.exp(-t / .045) * .5 + bp(noise(len(t)), 1200, 9500, 1) * np.exp(-t / (.03 + .05 * v)) * .42) * env(len(t), .0004, .03)
def sleigh(s=.34, v=1.):
    """a strap of small round bells, shaken once: a dozen of them, none quite at the same moment"""
    n = int(s * SR); t = np.arange(n) / SR; x = np.zeros((n, 2))
    for k in range(13):
        f = R().uniform(3100, 5600); d = int(abs(R().normal(0, .009)) * SR); u = t[:n - d]; y = sum(a * np.sin(2 * np.pi * f * r * u + R().uniform(0, 6)) * np.exp(-u / (q * R().uniform(.7, 1.3))) for r, a, q in ((1, 1, .075), (1.53, .6, .055), (2.11, .45, .040), (2.74, .22, .028))); p = R().uniform(.15, .85); x[d:, 0] += y * (1 - p); x[d:, 1] += y * p
    return (x / 7 + pan(bp(noise(n), 5200, 13000) * np.exp(-t / .022), 0) * .06) * v * env(n, .0015, .05)[:, None]
# ---------- low
def sub(m, s, g=2.4, slide=None, a=.003, hold=.65):
    """the 808: a sine that starts high for an instant and is driven until small speakers hear it too. slide: (note, second) it moves to"""
    t = secs(s); f = np.full(len(t), hz(m))
    if slide: k = np.clip((t - slide[1]) / .09, 0, 1); f = f * (hz(slide[0]) / hz(m)) ** (k * k * (3 - 2 * k))
    x = np.sin(2 * np.pi * np.cumsum(f * (1 + 1.1 * np.exp(-t / .013))) / SR) * np.exp(-(t / (s * hold + .25)) ** 2 * .9); y = drive(x, g, .18); y = y * .78 + lp(bp(drive(x, g * 3.2, .3), 140, 1500, 1), 1100, 1) * .24; return y * env(len(t), a, .018)
def growl(ms, s, f0=260, f1=1500, seed=0, wob=0.):
    """the rough bass above the 808"""
    n = int(s * SR); t = np.arange(n) / SR; o = []
    for c in (0, 1): x = sum(blep_saw(hz(m) * d, n, R().random()) for m in ms for d in (.9925 - .001 * c, 1.0006, 1.0083 + .001 * c)) / len(ms) / 3; cut = f0 + (f1 - f0) * np.exp(-t / .11) * (1 + wob * np.sin(2 * np.pi * 4.6 * t)); o.append(sweep(drive(x, 2.6), cut, 1.5))
    return np.stack(o, 1) * env(n, .003, .03)[:, None]
# ---------- the tune
def cowbell(m, s=.40, bite=1.):
    """the cowbell of drift phonk: two square waves a rough fifth apart, short, driven hard"""
    n = int(s * SR); t = np.arange(n) / SR; f = hz(m) * (1 + .012 * np.exp(-t / .006)); x = blep_sq(f, n) * .8 + blep_sq(f * 1.4826, n, .3) * .52 + blep_sq(f * .5, n, .1) * .16; e = .62 * np.exp(-t / .105) + .38 * np.exp(-t / .018); x = drive(bp(x * e, 380, 7800, 1), 2.6 + bite) ; return bell(bell(x, 1050, 3), 2600, 3 * bite) * env(n, .0006, .04) * .55
def lead(m, s, m0=None):
    """three saws and a square that slide into the note; the tune at full strength"""
    n = int(s * SR); t = np.arange(n) / SR; f = hz(m) * np.ones(n)
    if m0: f = f * (hz(m0) / hz(m)) ** np.exp(-t / .018)
    f = f * (1 + .0035 * np.sin(2 * np.pi * 5.3 * t) * np.clip((t - .14) / .2, 0, 1)); o = []
    for c in (0, 1): x = sum(blep_saw(f * d, n, R().random()) for d in (.9945 - .0012 * c, 1., 1.0055 + .0012 * c)) / 3 + .35 * blep_sq(f * .5, n, .2); o.append(sweep(drive(x, 1.5), 1500 + 4200 * np.exp(-t / .16), 1.1))
    return np.stack(o, 1) * (env(n, .004, .05) * (.72 + .28 * np.exp(-t / .12)))[:, None] * .5
def chime(m, s=2.6, v=1.):
    """a music box: a steel tooth over a small wooden box"""
    n = int(s * SR); t = np.arange(n) / SR; f = hz(m); y = 0
    for r, a, d in ((1, 1., 1.15), (2.002, .26, .60), (3.01, .10, .30), (5.42, .16 * v, .11), (8.9, .07 * v, .045), (13.2, .03 * v, .022)):
        if f * r < 17000: y = y + a * np.sin(2 * np.pi * f * r * t + R().uniform(0, 6)) * np.exp(-t / (d * (880 / f) ** .35))
    k = bp(noise(n), 1800, 7000) * np.exp(-t / .003) * .05 + np.sin(2 * np.pi * 410 * t) * np.exp(-t / .012) * .05; return (y * .55 + k * v) * env(n, .0009, .2) * v
def tubular(m, s=4.):
    n = int(s * SR); t = np.arange(n) / SR; f = hz(m); y = sum(a * np.sin(2 * np.pi * f * r * t + R().uniform(0, 6)) * np.exp(-t / d) for r, a, d in ((.5, .32, 2.4), (1, 1, 2.2), (1.5, .30, 1.5), (2.0, .62, 1.4), (2.51, .24, .8), (2.99, .34, .8), (4.05, .20, .45), (5.2, .12, .25))); return (y + bp(noise(n), 1500, 6500) * np.exp(-t / .004) * .3) * env(n, .0008, .6) * .4
def felt(m, s=3.5, v=.6):
    """a piano with felt before its strings: partials pulled a little sharp by the stiffness of the wire, two strings a note, a soft hammer"""
    n = int(s * SR); t = np.arange(n) / SR; f0 = hz(m); B = 3.2e-4 * 2 ** ((m - 60) / 14); o = np.zeros((n, 2))
    for k in range(1, 26):
        f = k * f0 * np.sqrt(1 + B * k * k)
        if f > 9000: break
        a = np.exp(-f / (700 + 1500 * v)) / k ** .35 * abs(np.sin(np.pi * k * .121)) * 1.6; d = 3.4 * (262 / f0) ** .45 / (1 + (f / 1500) ** 1.15)
        for c, q in ((0, .99972), (1, 1.00031)): e = .72 * np.exp(-t / (d * .32)) + .28 * np.exp(-t / d); y = a * np.sin(2 * np.pi * f * q * t + R().uniform(0, 6)) * e; o[:, c] += y; o[:, 1 - c] += y * .55
    h = lp(noise(n), 420) * np.exp(-t / .018) * .10 * v; return (o * .36 + h[:, None]) * env(n, .004, .35)[:, None] * v
# ---------- wide
def pad(ms, s, bright=2400, a=.35, r=.5, move=.3):
    """many saws, slightly apart, behind a filter that opens slowly"""
    n = int(s * SR); t = np.arange(n) / SR; o = []
    for c in (0, 1): x = sum(blep_saw(hz(m) * 2 ** ((d + (c * 2 - 1) * 1.6) / 1200) * (1 + .0008 * slow(n, .6)), n, R().random()) for m in ms for d in (-13, -5, 4, 12)) / len(ms) ** .7 / 4; o.append(sweep(x, bright * (1 - move * np.cos(2 * np.pi * t / max(s, .1) * .5)), .7))
    return np.stack(o, 1) * env(n, a, r)[:, None]
def stab(ms, s=.34, bright=3800): n = int(s * SR); t = np.arange(n) / SR; o = [sweep(sum(blep_saw(hz(m) * 2 ** (d / 1200), n, R().random()) for m in ms for d in (-16 - c * 3, -6, 5, 15 + c * 3)) / len(ms) ** .6 / 4, 350 + bright * np.exp(-t / .085), 1.2) for c in (0, 1)]; return np.stack(o, 1) * env(n, .002, .05)[:, None]
_AH = ((700, 1., 95), (1120, .50, 110), (2600, .28, 170), (3400, .16, 220)); _OO = ((330, 1., 70), (780, .22, 90), (2400, .06, 160), (3200, .04, 200))
def choir(m, s, vowel=.8, a=.12, r=.35, people=7):
    """a small choir: every singer a little off in pitch, time and vibrato; the vowel lies in the filters. vowel: 0 oo, 1 ah"""
    n = int(s * SR); t = np.arange(n) / SR; o = np.zeros((n, 2))
    for k in range(people):
        d = R().normal(0, 7); v = R().uniform(4.6, 6.); f = hz(m) * 2 ** ((d + 14 * np.sin(2 * np.pi * v * t + R().uniform(0, 6)) * np.clip((t - .15) / .5, 0, 1) + 5 * slow(n, 3)) / 1200); x = blep_saw(f, n, R().random()) + .10 * noise(n) * env(n, a, r); y = 0; g = R().uniform(.95, 1.06)
        for (f1, a1, b1), (f0, a0, b0) in zip(_AH, _OO): F = (f0 + (f1 - f0) * vowel) * g; y = y + (a0 + (a1 - a0) * vowel) * sweep(x, F, F / (b0 + (b1 - b0) * vowel) * .8, 'band')
        p = (k / max(1, people - 1)) * .9 + .05; e = env(n, a * R().uniform(.8, 1.3), r); o[:, 0] += y * e * np.cos(p * np.pi / 2); o[:, 1] += y * e * np.sin(p * np.pi / 2)
    return o / people ** .5 * .9
def bowed(m, s, short=True, v=1.):
    """strings: short strokes that drive, or long ones. Six players"""
    n = int(s * SR); t = np.arange(n) / SR; o = np.zeros((n, 2))
    for k in range(6):
        vib = 0 if short else 9 * np.sin(2 * np.pi * R().uniform(5, 6.2) * t + R().uniform(0, 6)) * np.clip((t - .2) / .4, 0, 1); x = blep_saw(hz(m) * 2 ** ((R().normal(0, 6) + vib + (25 * np.exp(-t / .012) if short else 0)) / 1200), n, R().random()); e = (np.minimum(1, t / .010) * np.exp(-t / .11)) if short else env(n, .16 * R().uniform(.7, 1.4), .3); y = (x + (.16 if short else .04) * bp(noise(n), 1500, 6000, 1)) * e; p = k / 5; o[:, 0] += y * np.cos(p * np.pi / 2); o[:, 1] += y * np.sin(p * np.pi / 2)
    x = lp(hp(o / 3.5, 150, 1), 4200 if short else 3000, 1)
    for f, g, q in ((290, 3, 1.5), (520, 2.5, 2), (1150, 2, 1.5), (2700, 2.5, 1.2)): x = bell(x, f, g, q)
    return x * v * env(n, .001, .03)[:, None] * .6
# ---------- movement
def rise(s, a=300, b=9000, p=2.2, tone=None):
    n = int(s * SR); u = np.linspace(0, 1, n); f = a * (b / a) ** u; x = np.stack([sweep(noise(n), f, 1.3, 'band') for _ in (0, 1)], 1) * .8
    if tone: g = hz(tone) * 2 ** (u ** 1.5 * 2); x = x * .8 + pan(sweep(sum(blep_saw(g * d, n, R().random()) for d in (.993, 1, 1.007)) / 3, 400 + 5000 * u ** 2, 1.), 0) * .35
    return x * (u ** p)[:, None] * env(n, .01, .008)[:, None]
def fall(s, a=9000, b=200): n = int(s * SR); u = np.linspace(0, 1, n); return np.stack([sweep(noise(n), a * (b / a) ** u ** .6, 1., 'band') for _ in (0, 1)], 1) * ((1 - u) ** 2.2)[:, None] * env(n, .003, .05)[:, None]
def deep(f0, f1, d, s, g=1.4, k=.09): t = secs(s); return drive(np.sin(2 * np.pi * np.cumsum(f1 + (f0 - f1) * np.exp(-t / k)) / SR) * np.exp(-t / d), g) * env(len(t), .002, .1) / np.tanh(g)
