"""The track: Jingle Bells (James Pierpont, 1857, free to use) as a racing track in A minor that comes home to C major at the end.
Its beat is taken from the film: the two hits lie a whole, even number of beats apart, the first on the first beat of bar 22. Everything is counted from there, so the track fits itself to the film when the times change.
  four bars    inside the car: the verse (dashing through the snow), heard through the cabin, opening as the lens goes out
  to bar 9     on the road: first drop as the lens is out, the chorus; then the light goes and takes the track with it
  bars 10-13   in the dark: the chorus on a music box; bar 13 winds up while the paint comes back
  bars 14-17   second drop, everything
  bars 18-21   the snowman: the second half of the chorus, thinning out, then climbing to the hit
  bar  22      hit one, half time; then hit two; then the last line of the song, slowly, on felt piano and music box"""
import numpy as np
from dsp import *
from voices import *

class Track:
    def __init__(self, n, hits):
        # an even number of beats between the hits, so that the track runs at 125 to 160 a minute, as near to 140 as can be
        gap = hits[1] - hits[0]; self.between = min(range(4, 21, 2), key=lambda k: abs(np.log(60 * k / gap / 140))); self.n = n; self.beat = gap / self.between; self.zero = hits[0] - 88 * self.beat; self.hits = hits
        self.B = {k: np.zeros((n, 2)) for k in ('kick', 'drum', 'top', 'bass', 'growl', 'bell', 'lead', 'chord', 'choir', 'string', 'box', 'jing', 'fx', 'soft', 'hit')}; self.duck = np.ones(n)
    def at(self, bar, beat=0.): return self.zero + (bar * 4 + beat) * self.beat
    def first(self, out): return round((out - self.zero) / self.beat / 4) - 4      # the bar in which the track begins: four bars later the lens is out and the first drop comes
    def put(self, b, x, t, g=1., p=0.):
        i = int(round(t * SR)); x = (x if x.ndim > 1 else pan(x, p)) * g
        if i < 0: x = x[-i:]; i = 0
        j = min(self.n, i + len(x)); 
        if j > i: self.B[b][i:j] += x[:j - i]
    def pump(self, t, depth=.7, r=.20):
        if t < 0: return
        i = int(t * SR); m = int(r * 1.6 * SR); u = np.arange(m) / SR / r; e = 1 - depth * np.clip(1 - u, 0, 1) ** 1.6; j = min(self.n, i + m); k = max(0, i - 96); self.duck[i:j] = np.minimum(self.duck[i:j], e[:j - i]); self.duck[k:i] = np.minimum(self.duck[k:i], np.linspace(1, 1 - depth, i - k))

# the tune, in beats of its own four bars
VERSE = [(0, 67, 1), (1, 76, 1), (2, 74, 1), (3, 72, 1), (4, 67, 2.6), (7, 67, .5), (7.5, 67, .5), (8, 67, 1), (9, 76, 1), (10, 74, 1), (11, 72, 1), (12, 69, 3)]
CHOR = [(0, 76, 1), (1, 76, 1), (2, 76, 2), (4, 76, 1), (5, 76, 1), (6, 76, 2), (8, 76, 1), (9, 79, 1), (10, 72, 1.5), (11.5, 74, .5), (12, 76, 3.6)]
FUN = [(0, 77, 1), (1, 77, 1), (2, 77, 1.5), (3.5, 77, .5), (4, 77, 1), (5, 76, 1), (6, 76, 1), (7, 76, .5), (7.5, 76, .5), (8, 76, 1), (9, 74, 1), (10, 74, 1), (11, 76, 1), (12, 74, 2), (14, 79, 2)]
A, F, C, G, D, E = (57, 60, 64), (53, 57, 60), (55, 60, 64), (55, 59, 62), (50, 57, 65), (52, 56, 59)
OPENING = {-4: (A, 33), -3: (A, 33), -2: (F, 29), -1: (G, 31), 0: (A, 33), 1: (C, 36), 2: (A, 33), 3: (F, 29), 4: (A, 33), 5: (F, 29), 6: (C, 36), 7: (A, 33), 8: (D, 38), 9: (A, 33), 10: (F, 29), 11: (G, 31)}
REST = {14: (A, 33), 15: (F, 29), 16: (C, 36), 17: (A, 33), 18: (D, 38), 19: (A, 33), 20: (F, 29), 21: (G, 31), 22: (A, 33)}

def write(n, hits, out, paint, end):
    """out: the second the lens is out of the car; paint: the colours begin to come back; end: the picture is gone and the card begins"""
    T = Track(n, hits); I = T.first(out); PLAN = {**{I + k: v for k, v in OPENING.items()}, **REST}; at, put, b = T.at, T.put, T.beat; s16 = b / 4; hum = lambda k=.004: dsp.rng.normal(0, k)
    def beat(bar, kicks, claps=(4, 12), hats=1., open_=(), roll=None, g=1., soft=False):
        for k in kicks: t = at(bar, k / 4); put('kick', kick(.4 if soft else 1.), t, .92 * g * (1 if k % 8 == 0 else .9)); T.pump(t, .74 * g)
        for k in claps: put('drum', clap(), at(bar, k / 4), .60 * g)
        for k in range(16):
            v = (1, .38, .68, .45)[k % 4] * hats * dsp.rng.uniform(.85, 1.1); late = s16 * .10 * (k % 2)
            if k in open_: put('top', hat(.13), at(bar, k / 4), .34 * hats, .12)
            elif hats and not (roll and k >= roll): put('top', hat(.024 if k % 2 else .034, dsp.rng.uniform(.98, 1.02)), at(bar, k / 4) + late + hum(.0012), .30 * v, -.28 if k % 2 else .22)
        if roll: m = (16 - roll) * 3 // 2 * 2 // 2; [put('top', hat(.018, 1 + .012 * q), at(bar, roll / 4 + q / m * (16 - roll) / 4), .20 + .16 * q / m, -.5 + q / m) for q in range(m)]
    def low(bar, steps, g=.80, hard=2.4):
        r = PLAN[bar][1]; s = [*steps, 16]
        for a, z in zip(s, s[1:]): st = a if not isinstance(a, tuple) else a[0]; e = z if not isinstance(z, tuple) else z[0]; o = a[1] if isinstance(a, tuple) else 0; d = (e - st) * s16 * .96; put('bass', sub(r + o, d, hard), at(bar, st / 4), g)
    def shake(bar, v=1., step=2): [put('jing', sleigh(v=(1, .55)[(k // step) % 2] * v * dsp.rng.uniform(.85, 1.1)), at(bar, k / 4) + hum(.003), .30) for k in range(0, 16, step)]
    def tune(notes, bar, f, stop=99): [f(at(bar, q), m, d * b, q) for q, m, d in notes if q < stop]
    def cow(g, up=0, ghost=True):
        def f(t, m, d, q):
            put('bell', cowbell(m + up), t, g)
            if ghost and d > 1.4 * b: put('bell', cowbell(m + up - 12, .25, .3), t + 1.5 * b, g * .36, .35); put('bell', cowbell(m + up, .25, .3), t + 1.75 * b if d > 1.9 * b else t + 1.25 * b, g * .30, -.35)
            elif ghost and d > .9 * b: put('bell', cowbell(m + up - 12, .2, .2), t + .75 * b, g * .28, .3 * (-1) ** int(q))
        return f
    def box(g, up=12, s=2.6, v=1.): return lambda t, m, d, q: put('box', chime(m + up, s, v), t + abs(hum(.004)), g, .35 * np.sin(q * 1.9))
    def run(bar, g, notes=None, bright=1.):      # short strings in sixteenths: root, fifth, octave and the notes of the chord
        c, r = PLAN[bar]; R0 = r + 24; pat = [R0, R0 + 12, c[1] + 12, R0 + 12, c[2] + 12, R0 + 12, c[1] + 12, R0 + 12]
        for k in range(16): put('string', bowed(pat[k % 8], .22, True, (1, .55, .72, .6)[k % 4]), at(bar, k / 4) + hum(.0025), g * bright)

    # ---- the bars before the verse, while the gear changes are seen close: only the chords, the bells and a slow pulse, coming nearer
    lead_in = max(0, int(np.ceil(at(I) / (4 * b) - .02)))
    for j in range(lead_in):
        bar = I - lead_in + j; c, r = PLAN[bar]; k_ = (j + 1) / lead_in; put('chord', pad([r + 12, *c], 4 * b + .3, 500 + 400 * k_, .3 if j == 0 else .05, .3), at(bar), .20); shake(bar, .45 + .3 * k_); run(bar, .10 + .08 * k_); put('bass', sub(r, 3.8 * b, 1.5, None, .03, .4), at(bar), .34)
        for k in (0, 8): at(bar, k / 4) > 0 and put('kick', kick(.35), at(bar, k / 4), .44)
        if j == lead_in - 1: tune(((0, 76, 1), (1, 76, 1), (2, 76, 2)), bar, box(.15))
    # ---- bars 0-3: in the car
    at(I) > .2 and put('fx', rise(at(I) + .02, 400, 6000, 1.6), 0, .16); put('hit', deep(95, 41, .5, 1.6), at(I), .45); put('fx', crash(2.4), at(I), .14)
    tune(VERSE, I + 0, cow(.40)); tune(VERSE, I + 0, box(.13))
    for bar in range(4):
        shake(I + bar, .8 if bar < 2 else 1.); c, r = PLAN[I + bar]; put('chord', pad([r + 12, *c, c[0] + 12], 4 * b + .3, 900 + 350 * bar, .05, .3), at(I + bar), .20); run(I + bar, .20 + .06 * bar)
        if bar < 2: beat(I + bar, (0, 8), (), .5 + .3 * bar, g=.72); low(I + bar, (0, 8), .55, 1.8)
        elif bar == 2: beat(I + bar, (0, 6, 8, 14), (4, 12), .9, g=.82); low(I + bar, (0, 6, 10), .66, 2.)
        else: beat(I + bar, (0, 6, 8), (4,), .9, g=.85); low(I + bar, (0, 6), .66, 2.)
    for k, q in enumerate((2, 2.5, 2.75, 3, 3.25, 3.5, 3.625, 3.75, 3.875)): put('drum', snare(v=.5), at(I + 3, q), .20 + .045 * k)
    put('fx', rise(3.2 * b, 300, 9500, 2.2, 57), at(I + 3, .8), .34); put('bell', cowbell(76, .3), at(I + 3, 3.5), .16); put('bell', cowbell(79, .3), at(I + 3, 3.75), .18)
    # ---- bars 4-9: first drop
    put('fx', crash(), at(I + 4), .55); put('fx', fall(1.8), at(I + 4), .22); put('hit', deep(120, 36, .55, 1.8), at(I + 4), .60)
    tune(CHOR, I + 4, cow(.62)); tune(CHOR, I + 4, box(.075)); tune(CHOR, I + 4, lambda t, m, d, q: put('lead', lead(m - 12, d * .92), t, .13))
    tune(FUN, I + 8, cow(.62), (10 - I - 8) * 4 - .6); tune(FUN, I + 8, lambda t, m, d, q: put('lead', lead(m - 12, d * .92), t, .15), (10 - I - 8) * 4 - .6); tune(FUN, I + 8, box(.075), (10 - I - 8) * 4 - .6)
    for bar in range(4, 10 - I):
        alt = bar % 2; c, r = PLAN[I + bar]; beat(I + bar, (0, 6, 10) if not alt else (0, 3, 6, 10, 14), open_=(2, 14) if not alt else (2, 10), roll=12 if bar in (5, 7) else None); low(I + bar, (0, 6, 10, (14, 12)) if not alt else (0, 3, 6, 10, (14, 7)), .80); shake(I + bar, 1.); run(I + bar, .30)
        for k in (0, 6, 11): put('chord', stab([*c, c[0] + 12], .30, 2600), at(I + bar, k / 4), .22)
        put('chord', pad([*c, c[1] + 12], 4 * b + .15, 1500, .02, .15), at(I + bar), .16); put('growl', growl([r + 12], 3.6 * b, 220, 900), at(I + bar), .20)
    for k in range(4): put('drum', tom(50 - 3 * k), at(I + 7, 3 + k * .25), .36, -.5 + .33 * k)
    put('fx', crash(2.6), at(I + 8), .34)
    # ---- bars 10-13: in the dark
    tune(CHOR, 10, box(.23, 12, 3.6, .9)); tune(CHOR, 10, lambda t, m, d, q: put('box', chime(m, 3.2, .5), t + .012, .20, -.3 * np.sin(q)), 11)
    for bar, (c, r) in zip((10, 11, 12), ((A, 33), (F, 29), (C, 36))): put('soft', choir(c[0], 4 * b + .9, .12, .7, .9, 5), at(bar), .10); put('soft', choir(c[2], 4 * b + .9, .10, .8, .9, 5), at(bar), .085); put('bass', sub(r, 4 * b, 1.3, None, .25, 1.4), at(bar), .30)
    for k in range(12): put('kick', lp(kick(.2), 160), at(10, k), (.30 if k % 4 == 0 else .0) + (.14 if k % 4 == .5 else 0))
    for bar in (11, 12): put('jing', sleigh(v=.5), at(bar, 0), .16); put('jing', sleigh(v=.4), at(bar, 2), .14)
    put('soft', pad([45, 57, 64, 69], 4 * b, 2600, 3.2 * b, .02, .7), at(13), .34); up = min(at(13), max(paint, at(12))); put('fx', rise(at(14) - up, 220, 11000, 2.4, 57), up, .62); put('soft', choir(69, 4 * b, .9, 3 * b, .03, 7), at(13), .26); put('soft', choir(76, 4 * b, .9, 3.2 * b, .03, 7), at(13), .24)
    for k in range(28): q = 4 * (k / 28) ** .72; put('drum', snare(v=.3 + .5 * q / 4), at(13, q), .05 + .22 * (q / 4) ** 1.6, .25 * (-1) ** k)
    for k in range(4): put('kick', kick(.7), at(13, k), .38 + .10 * k)
    for k in range(8): put('string', bowed((57, 60, 64, 69, 72, 76, 81, 84)[k], .22, True), at(13, 2 + k * .25), .20 + .03 * k)
    # ---- bars 14-17: second drop
    put('fx', crash(3.6), at(14), .75); put('fx', fall(2.2), at(14), .30); put('hit', deep(140, 34, .7, 2.2, 1.8), at(14), .85); put('fx', crash(), at(16), .40)
    tune(CHOR, 14, cow(.70)); tune(CHOR, 14, lambda t, m, d, q: put('lead', lead(m, d * .94, m - 2 if q % 4 == 0 else None), t, .26)); tune(CHOR, 14, lambda t, m, d, q: put('choir', choir(m, d * .98, .95, .03, .12), t, .24)); tune(CHOR, 14, lambda t, m, d, q: put('box', tubular(m, 2.6), t, .12, .2)); tune(CHOR, 14, box(.09))
    for bar in range(14, 18):
        c, r = PLAN[bar]; beat(bar, (0, 4, 8, 12) if bar % 2 == 0 else (0, 4, 8, 11, 12), open_=(2, 6, 10, 14), roll=13 if bar == 15 else None, hats=1.05); low(bar, (0, 3, 6, 8, 11, (14, 12)) if bar % 2 else (0, 3, 6, 8, (11, 7), (14, 12)), .84, 2.8); shake(bar, 1.25); run(bar, .40)
        for k in range(0, 16, 4): put('top', ride(), at(bar, k / 4), .22, .4)
        for k in (0, 3, 6, 8, 11, 14): put('chord', stab([c[0] - 12, *c, c[0] + 12, c[1] + 12], .32, 4600), at(bar, k / 4), .27)
        put('chord', pad([*c, c[0] + 12, c[1] + 12, c[2] + 12], 4 * b + .12, 3600, .01, .12), at(bar), .28); put('choir', choir(c[0] + 12, 4 * b, .8, .05, .2, 5), at(bar), .09); put('choir', choir(c[1] + 12, 4 * b, .8, .05, .2, 5), at(bar), .08)
        for k in (2, 6, 10, 14): put('growl', growl([r + 12, r + 24], 1.7 * s16, 300, 2200), at(bar, k / 4), .32)
    for k in range(6): put('drum', tom((55, 55, 50, 50, 45, 45)[k]), at(17, 2.5 + k * .25), .44, -.6 + .24 * k)
    # ---- bars 18-21: the snowman
    put('fx', crash(4.), at(18), .40); put('fx', fall(3., 7000, 160), at(18), .28); put('hit', deep(100, 36, .9, 2.6), at(18), .55)
    tune(FUN, 18, box(.24, 12, 3., .9)); tune(FUN, 18, lambda t, m, d, q: put('choir', choir(m, d * .98, .15 + .055 * q, .07, .25), t, .11 + .010 * q)); tune(FUN, 18, lambda t, m, d, q: put('bell', cowbell(m), t, .10 + .040 * max(0, q - 7)))
    for bar in range(18, 22):
        c, r = PLAN[bar]; k_ = bar - 18; put('chord', pad([*c, c[0] + 12, c[2] + 12], 4 * b + .2, 700 * 1.75 ** k_, .06, .2), at(bar), .20 + .04 * k_); put('soft', bowed(r + 24, 4 * b + .1, False), at(bar), .20 + .05 * k_); run(bar, (.16, .20, .32, .46)[k_]); put('bass', sub(r, 4 * b, 1.6 + .4 * k_, None, .02, 1.6), at(bar), (.42, .42, .5, .5)[k_] * (1 if k_ < 3 else .8)); shake(bar, (.7, .7, .9, 1.2)[k_])
    for k in (0, 8): put('kick', kick(.3), at(18, k / 4), .42); put('kick', kick(.3), at(19, k / 4), .42); T.pump(at(18, k / 4), .4)
    for k in range(4): put('kick', kick(.7), at(20, k), .52 + .04 * k); T.pump(at(20, k), .5)
    for k in range(7): put('kick', kick(1.), at(21, k * .5), .62 + .02 * k); T.pump(at(21, k * .5), .55, .15)
    for k in range(4): put('drum', clap(), at(20, 1 + 2 * (k % 2)), .15)
    for q in np.r_[np.arange(0, 2, .5), np.arange(2, 4, .25)]: put('drum', snare(v=.4), at(20, q), .10 + .035 * q)
    for q in np.r_[np.arange(0, 2, .25), np.arange(2, 3.5, .125)]: put('drum', snare(v=.7), at(21, q), .24 + .075 * q, .2 * np.sin(q * 9))
    put('fx', rise(7.45 * b, 200, 12000, 2.6, 55), at(20), .72)
    # ---- the two hits
    h1, h2 = hits
    def slam(t, big):
        put('hit', deep(150, 33, 1.0 + .5 * big, 3.2, 1.9, .07), t, 1.0 + .10 * big); put('hit', kick(1.), t, .95); put('hit', clap(.7), t, .55 + .1 * big); put('fx', crash(4.2), t, .72 + .16 * big); put('hit', tom(38, .9), t, .55)
    slam(h1, 0); put('choir', choir(57, 2.4 * b, .9, .004, .8), h1, .22); put('choir', choir(69, 2.4 * b, .9, .004, .8), h1, .16); put('chord', stab([45, 57, 60, 64, 69], .9, 5200), h1, .50); put('box', tubular(69, 4.5), h1, .30); put('bass', sub(33, 3.7 * b, 2.6, (29, 1.9 * b) if T.between < 8 else None, .003, 1.2), h1, .82); N = T.between
    for q, m in ((1, 64), (2, 64), (3, 64)): put('bell', cowbell(m, .7, .4), h1 + q * b, .34, .2 * (-1) ** q)      # the tune, an octave down, as if time had grown thick
    put('drum', clap(), h1 + 2 * b, .55); put('kick', kick(1.), h1 + 3 * b, .8); put('kick', kick(1.), h1 + 3.5 * b, .7); put('kick', kick(1.), h1 + 1.5 * b, .5)
    for k in range(6): put('drum', tom(43 + (k // 2) * 3), h1 + (N - 2 + k * .25) * b, .30 + .05 * k, -.4 + .16 * k)
    put('fx', rise((N - 3.55) * b, 250, 11000, 2.4, 57), h1 + 3. * b, .62); [put('jing', sleigh(v=.9), h1 + k * b, .3) for k in range(1, N - 1)]
    if N >= 8: put('bass', sub(29, (N - 4.6) * b, 2.4, None, .003, 1.2), h1 + 4 * b, .70); put('kick', kick(1.), h1 + 4 * b, .85); put('kick', kick(1.), h1 + 5.5 * b, .6); put('drum', clap(), h1 + (N - 2) * b, .5); put('chord', stab([41, 53, 57, 60, 64], .8, 3600), h1 + 4 * b, .34); [put('bell', cowbell(m, .7, .4), h1 + q * b, .32, .2 * (-1) ** q) for q, m in ((5, 64), (6, 67))]
    slam(h2, 1); put('chord', stab([41, 53, 57, 60, 64, 69], 1.2, 5200), h2, .50); put('box', tubular(72, 5.), h2, .34); put('choir', choir(72, 5 * b, .8, .004, 1.6), h2, .16); put('choir', choir(60, 5 * b, .8, .004, 1.6), h2, .16); put('choir', choir(65, 5 * b, .8, .004, 1.6), h2, .12); put('bass', sub(29, 4.5 * b, 1.7, None, .003, 1.3), h2, .62)
    # ---- the carrot and the card: F, C over G, G seven, C. The last line of the song, half as fast
    home = round((end + .72 - h2) / b) - 16; z = lambda q: h2 + (q + home) * b; warm = ((2.5 - home, 3.8 + home, (53, 57, 60, 64)), (6, 2.3, (52, 60, 67)), (8, 4.2, (55, 60, 64, 72)), (12, 4.2, (55, 59, 65, 74)), (16, 7.6, (48, 55, 60, 64, 67, 72)))
    for q, d, c in warm: put('soft', pad(c, d * b + 1.0, 1150, .9, 1.2, .2), z(q), .150); [put('soft', bowed(m + (0 if m > 50 else 12), d * b + .8, False), z(q), .070) for m in c]; put('bass', sub(c[0] - 12, d * b + .3, 1.05, None, .20, 1.6), z(q), .17)
    LINE = [(6, 76, .50), (7, 76, .46), (8, 79, .60), (10, 79, .54), (12, 77, .54), (14, 74, .48), (16, 72, .62)]
    for q, m, v in LINE: t = z(q) + hum(.006) * (q < 16); put('soft', felt(m, 4.2, v), t, .62); put('box', chime(m + 12, 3.8, .7), t + .010, .17, .2)
    for q, m in ((6, 60), (8, 48), (9, 60), (10, 64), (11, 67), (12, 43), (13, 59), (14, 65), (15, 67), (16, 48), (16.5, 55), (17, 60), (17.5, 64), (18, 67), (18.5, 72)): put('soft', felt(m, 4.5, .34), z(q) + hum(.006), .46)
    for k, m in enumerate((79, 84, 88, 91)): put('box', chime(m, 3.4, .55), z(19 + k * .5), .10 - .012 * k, -.5 + .33 * k)
    for q in (16, 18, 20): put('jing', sleigh(.4, .5), z(q), .17 - .02 * (q - 16))
    return T
