"""The sound of the film, made from nothing but numbers: two engines, tyres, wind, snow, wipers, the clay pause being built up, and Jingle Bells (1857, free to use) as phonk.
node sound/times.mjs /tmp/times.json; python3 sound/make.py /tmp/times.json data/sound25.wav        every time below is a second of the film"""
import json, os, sys, wave
import numpy as np
from scipy import fft
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.dont_write_bytecode = True
from cabin import SR, cabin
M_ = np.array(json.load(open(sys.argv[1]))); FT = np.arange(len(M_)) / 25; LEN = len(M_) / 25; n = int(LEN * SR); T = np.arange(n) / SR; K = T * 30; rng = np.random.default_rng(11); at = lambda f: int(round(f / 30 * SR))
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'kit.py')).read())
S = lambda s: s * 30; R = lambda a, b: ramp(S(a), S(b)); on = lambda a, b, e=.012: np.clip((T - a) / e + .5, 0, 1) * np.clip((b - T) / e + .5, 0, 1); keyt = lambda *k: np.interp(T, *zip(*k)); smooth = lambda x, s: np.convolve(np.pad(x, int(s * SR), 'edge'), np.hanning(2 * int(s * SR) + 1) / np.hanning(2 * int(s * SR) + 1).sum(), 'valid')
film = lambda i: np.interp(T, FT, M_[:, i]); two = lambda a, b: np.stack([hiss(a, b), hiss(a, b)], 1); FREEZE, GO = 12.5, 41.; DROP, GLASS, SEAT, DARK, CREDIT = GO + 4.9, GO + 12.7, GO + 15.2, GO + 17.3, GO + 18.2      # what comes after the pause is counted from GO
# ---------------------------------------- the drive: engine speed (shifts at these moments), pedal, how fast time runs, where the cars are
SH = [2.15, 4.9, GO + 6.9, GO + 16.0]
rpm = keyt((0, 6900), (2.1, 8250), (2.25, 6700), (4.85, 8300), (5.0, 6500), (6.0, 6000), (6.5, 5600), (12.4, 6100), (GO, 6000), (GO + 4, 6300), (GO + 6.85, 8350), (GO + 7.0, 6750), (GO + 15.95, 8350), (GO + 16.12, 6750), (GO + 22, 7800)); rpm = smooth(rpm, .03)
thr = keyt((0, 1), (5.6, 1), (5.9, .25), (6.6, .5), (9.6, .9), (GO + 3.5, .8), (GO + 5, 1), (GO + 40, 1)).copy()
for s in SH: thr *= 1 - .95 * np.exp(-((T - s - .02) / .045) ** 4)
r_ = M_[:, 0].copy(); r_[r_ < 0] = np.nan; r_ = np.interp(FT, FT[~np.isnan(r_)], r_[~np.isnan(r_)]); r_[FT < 12.3] = 1; r_[0] = 1; r_[FT > GO + 7] = 1; r_[(FT >= 12.62) & (FT < GO)] = 0
rate = smooth(np.interp(T, FT, r_), .08); live = np.clip(rate / .05, 0, 1) ** .7; pitch = np.maximum(rate, .012) ** .55; pitch[(T > 12.3) & (T < 13.2)] = np.minimum(pitch, np.maximum(rate, .012))[(T > 12.3) & (T < 13.2)]
v = np.full(n, 62.) + 4 * slow(.3); r2 = keyt((0, 7600), (3, 8500), (3.1, 7000), (6, 8000), (8.4, 7000), (12.4, 7400), (GO + 4, 6900), (GO + 6.0, 8500), (GO + 6.12, 7000), (GO + 11.0, 8700), (GO + 11.15, 7100), (GO + 20, 8500))
V12 = engine(rpm * pitch, thr, 12, (.0036, .0042), 4, ((3, .5), (6, 1.), (9, .3), (12, .6), (18, .3), (24, .12))); SIX = engine(r2 * pitch, np.full(n, .95), 6, (.0047, .0051), 9, ((1.5, .35), (3, 1.), (6, .6), (9, .35), (12, .2)))
pops = np.zeros(n)
for s in SH + [5.75, 6.1, 6.35]:
    for q in np.r_[.02, rng.exponential(.09, 5)]: i = int((s + q) * SR); m = min(int(.07 * SR), n - i); u = np.arange(m) / SR; pops[i:i + m] += rng.uniform(.4, 1.3) * (rng.normal(0, 1, m) * np.exp(-u / .007) + 1.3 * np.sin(2 * np.pi * 120 * u) * np.exp(-u / .02))
pops = band(pops, 80, 5200)
def moved(x, d, side, near=4., fall=.85): y = np.interp(T - d / 343., T, x); m = np.clip((d - 8) / 50, 0, .85); y = (y * (1 - m) + low(y, 1500, 1) * m) * (near / np.maximum(d, 1.6)) ** fall; a = (side * .75 + 1) * np.pi / 4; return 1.41 * np.stack([y * np.cos(a), y * np.sin(a)], 1)
io = smooth(film(5), .10); IN = (1 - io) * (T < DARK + 1.2); d1, s1, d2, s2 = [smooth(film(i), .10) for i in (1, 2, 3, 4)]
# in the cabin
l, q, _ = cabin(v, .8 * slow(.8), 2 * slow(.5), rpm, thr, 4); C = np.stack([l, q], 1); C /= C[at(30):at(150)].std(); X = bus()
X += .125 * C * IN[:, None] * (1 - .62 * R(6.2, 6.7) * (T < 9))[:, None]
# out on the road, both cars where the picture has them
tyre = (.5 * hiss(120, 900) + .42 * hiss(900, 4200) + .35 * hiss(2500, 9000)) * rate; Y = .40 * moved(V12 + .5 * pops, d1, s1) + .52 * moved(SIX, d2, s2) + .16 * moved(tyre, d1, s1) + .22 * moved(tyre, d2, s2); Y *= .155 / Y[at(S(GO + 7)):at(S(GO + 11))].std()
X += Y * (io * live * keyt((0, .8), (12.3, .8), (GO, .8), (GO + 3.5, .9), (GO + 5, 1), (GO + 40, 1)))[:, None] + (io * rate * .032)[:, None] * np.stack([hiss(90, 700) * (1 + .3 * slow(.6)) for _ in (0, 1)], 1)
FX = bus()
# the snow that hits the car and the glass, and the wipers that clear it: rubber on wet glass, a knock at each end
for s in np.r_[rng.uniform(5.95, 8.2, 60), rng.uniform(9.0, 12.2, 26), rng.uniform(GLASS - 1.6, GLASS, 10), rng.uniform(GLASS + .6, DARK, 14)]: put(FX, band(noise(.12), 900, 6500) * np.exp(-np.arange(int(.12 * SR)) / SR / .012) * .3, S(s), rng.uniform(.06, .42), rng.uniform(-.9, .9))
for k in range(24):
    s = 1.5 + 3.2 * k; g = float(np.interp(s, (0, 8.5, 9.5, 12.0, 12.4, GLASS - 2, GLASS - .6, GLASS + 1, DARK, DARK + .2), (.55, .55, .9, .9, 0, 0, .8, .6, .6, 0)))
    if g > 0: put(FX, swish(.80, 260, 1900, .5), S(s), .20 * g, -.2); put(FX, thud(95, .03, .5, .2), S(s + .80), .20 * g, .3); put(FX, swish(.90, 240, 1600, .5), S(s + .86), .17 * g, .2); put(FX, thud(80, .035, .5, .2), S(s + 1.76), .22 * g, -.3)
put(FX, swish(2.4, 250, 5000, .25), S(5.75), .42, .5); put(FX, swish(.9, 180, 3200, .55), S(8.2), .45); put(FX, thud(60, .1, .6, .6), S(8.75), .30); put(FX, swish(1.5, 300, 6000, .5), S(9.7), .55, .6)
# time stops. Clay runs over the cars and the land, everything goes, two cars in the dark, then the land is put together again
D = sum(g * np.sin(2 * np.pi * f * T + p) for f, g, p in ((36.7, 1, 0), (55, .55, 1), (73.6, .35, 2), (110.2, .12, .5))) * (1 + .15 * slow(.4)); G = sum(a * np.sin(2 * np.pi * f * T + p) * (1 + .6 * slow(.35)) for f, a, p in ((293.7, .5, 0), (440, .4, 1), (587.3, .28, 2), (880, .12, 3), (1174.7, .07, 4)))
still = R(12.5, 13.3) * (1 - R(GO - .4, GO + 1.5)); dark = R(16.4, 18.0) * (1 - R(27., 33.)); FX += (still * (.030 * D * (1 + .5 * dark) + .009 * G * (1 - .6 * dark) + .010 * hiss(150, 900) * (1 - .9 * dark) * (1 + .5 * slow(.5))))[:, None]
put(FX, boom(80, 27, 1.0, 3.2), S(12.46), .75); put(FX, swish(2.6, 200, 5200, .55), S(12.4), .55, -.3); put(FX, swish(1.3, 260, 6500, .7), S(14.1), .40, .2)
put(FX, swish(2.4, 180, 4200, .75), S(15.5), .45, .3); put(FX, boom(62, 26, 1.1, 3.0), S(17.9), .55); put(FX, swish(4.2, 120, 900, .5), S(18.0), .16, -.3)      # the land goes; the lens passes along our car
put(FX, swish(1.5, 90, 900, .6), S(21.0), .30); put(FX, thud(52, .2, .5, 1.), S(22.3), .40)      # the road slab comes up out of the floor
roll = R(21.5, 24.) * (1 - R(35.5, 37.5)); FX += (roll * (.020 * hiss(50, 260) * (1 + .5 * slow(1.2)) + .006 * hiss(700, 2600) * (1 + .8 * slow(3.))))[:, None]      # both cars roll slowly along it
SC = (64, 67, 69, 72, 74, 76, 79, 81, 84, 86, 88); last_ = {}
for x_, what, d_, sd in json.load(open(sys.argv[1] + '.built')):      # each part sounds as it lands: sections of the road, posts, kerb blocks, trees
    if x_ - last_.get(what, 0) < {'road': .13, 'post': .10, 'kerb': .085, 'tree': .15}[what] or x_ > 35.6: continue
    last_[what] = x_; g_ = 1 / (1 + (abs(d_) / 26) ** 1.5); z_ = np.clip((x_ - 23) / 11, 0, 1); w_ = sd * rng.uniform(.35, .8)
    if what == 'road': put(FX, thud(62 + rng.uniform(-6, 6), .10, .6, .8), S(x_), .62 * g_, .35 * sd); put(FX, swish(.45, 140, 1300, .7), S(x_ - .32), .22 * g_, .5 * sd)
    if what == 'post': put(FX, metal(330 + rng.uniform(0, 160), .045, .4), S(x_), .20 * g_, w_); put(FX, thud(120, .03, .7, .2), S(x_), .28 * g_, w_)
    if what == 'kerb': put(FX, thud(210 + rng.uniform(-25, 25), .018, .8, .1), S(x_), .17 * g_, w_)
    if what == 'tree': put(FX, box(SC[min(10, int(z_ * 8 + rng.uniform(0, 3)))], 1.4), S(x_), .10 * g_, w_); put(FX, swish(.7, 260 + 400 * z_, 3800 + 2600 * z_, .35), S(x_ - .35), .20 * g_, w_)
put(FX, swish(4.6, 90, 700, .7), S(28.9), .34); put(FX, boom(58, 30, .9, 2.4), S(31.6), .36)      # the hills
put(FX, swish(4.4, 300, 6500, .7), S(31.0), .26, -.3); put(FX, swish(2.4, 160, 5200, .55), S(33.0), .44, .2)      # the sky is drawn up; the work runs off to the horizon
for k, m in enumerate((76, 79, 79, 84, 84, 88)): put(FX, box(m, 2.), S(33.95 + .36 * k), .11, -.4 + .16 * k)      # HO HO HO! painted letter by letter
put(FX, swish(3.2, 250, 9500, .45), S(36.8), .62); [put(FX, box(m, 2.6), S(37.0 + .45 * k), .11, -.5 + .2 * k) for k, m in enumerate((60, 64, 67, 72, 76, 79))]; [put(FX, sleigh(), S(37.1 + .25 * k), .08 + .008 * k, .3 * (-1) ** k) for k in range(12)]      # the colours
# time crawls on: a low heart, single crumbs of snow, a breath in that ends when the race is back at full speed
crawl = R(GO - .2, GO + 1.5) * (1 - R(DROP - .6, DROP)); FX += (crawl * (.050 * D + .026 * hiss(40, 260) * (1 + .6 * slow(2.)) + .010 * hiss(400, 3000)))[:, None]; put(FX, boom(85, 28, .9, 3.), S(GO - .1), .60); put(FX, swish(2.6, 150, 2600, .6), S(GO + 1), .34, .2)
for s in rng.uniform(GO + 2.2, DROP - .2, 40): put(FX, band(noise(.5), 180, 1500) * np.exp(-np.arange(int(.5 * SR)) / SR / .09) * .3, S(s), rng.uniform(.06, .40) * (s - GO - 1) / 4, rng.uniform(-.9, .9))
for k in range(5): put(FX, thud(46, .16, .25, .8), S(GO + 1.4 + .72 * k), .30 + .03 * k); put(FX, thud(43, .12, .2, .7), S(GO + 1.4 + .72 * k + .19), .18)
q = np.clip((T - DROP + 2.2) / 2.2, 0, 1); FX += ((.080 * np.sin(2 * np.pi * np.cumsum(55 + 330 * q ** 2) / SR) * q ** 2 + .09 * hiss(700, 7500) * q ** 3) * (1 - R(DROP, DROP + .1)))[:, None]
put(FX, swish(1.2, 350, 8500, .30), S(DROP - .3), .70); put(FX, boom(110, 32, .6, 2.), S(DROP), .85)
# along the rival, round its nose, both cars side by side, over our nose, through the glass
put(FX, swish(1.5, 220, 3800, .5), S(GO + 5.2), .34, .5); put(FX, swish(1.3, 250, 5000, .5), S(GO + 7.0), .55, -.5); put(FX, swish(1.2, 200, 4200, .5), S(GO + 8.6), .40, .4); put(FX, swish(1.5, 180, 3600, .75), S(GLASS - 1.4), .45); put(FX, thud(58, .12, .7, .7), S(GLASS + .05), .50); put(FX, swish(.6, 150, 1500, .2), S(GLASS + .05), .30)
for s, g in ((SH[3], .55),): put(FX, metal(620, .035, .4), S(s), g * .8); put(FX, thud(150, .035, .9, .3), S(s), g); put(FX, thud(58, .10, .4, .6), S(s + .05), g)
put(FX, boom(70, 27, .8, 3.), S(DARK + .5), .50); FX += .24 * room(FX, .55, 150, 5500, 2)
# ---------------------------------------- the music: 125 quarter notes a minute; the tune in half that count. It stops with time, comes back as a music box, and drops when the race is back at full speed
MU = bus(); B = BEAT / 30; inwall = lambda x, c=2600: np.stack([low(x[:, k], c, 1) for k in (0, 1)], 1)
A = song(0, 0, 32, 0, 0) + song(S(32 * B), 0, 24, 0, 0); a_in = np.clip(1 - io, 0, 1)[:, None]; A = (inwall(A) * a_in + A * .8 * (1 - a_in)) * (on(0, 12.6, .1) * (1 - .70 * R(6.2, 6.8) * (1 - R(8.6, 9.2))))[:, None]
i, j = at(S(12.25)), at(S(12.95)); w = np.arange(j - i) / (j - i); src = i + (j - i) * .5 * (1 - (1 - w) ** 2); full_ = (song(0, 0, 32, 0, 0) + song(S(32 * B), 0, 32, 0, 0)) * .8; A[i:j] = np.stack([np.interp(src, np.arange(i, j), full_[i:j, k]) for k in (0, 1)], 1) * ((1 - w) ** .7)[:, None]; A[j:] = 0; MU += .58 * A
for t0, g in ((14.3, .11), (23.9, .08), (31.3, .10)):
    for q_, m in TUNE[:11] if t0 < 30 else TUNE[:12]: put(MU, box(m, 3.), S(t0 + q_ * .46), g, .4 * np.sin(q_ * 2.1)); put(MU, box(m - 12, 3.), S(t0 + .02 + q_ * .46), g * .45, -.4 * np.sin(q_ * 2.1))
for k_, q_ in enumerate((0, 1, 2, 4, 5, 6)): put(MU, box(76, 3.), S(GO + .5 + q_ * .68), .09, .3 * (-1) ** k_); put(MU, sleigh(), S(GO + .5 + q_ * .68), .09)
FIN = DROP + 32 * B; Z1 = song(S(DROP), 0, 32, 0, 0)      # one round of the tune outside; the last chorus begins as the lens goes through the glass
MU += .68 * Z1 * on(DROP - .05, FIN)[:, None] + .80 * song(S(FIN), 0, 32, 0, 0, 1) * on(FIN - .02, CREDIT + .1, .06)[:, None]
for m, w in ((84, 0), (72, -.4), (76, .4), (79, .2)): put(MU, box(m, 2.8), S(CREDIT + .1), .16, w)
put(MU, bell(72), S(CREDIT + .1), .30); [put(MU, sleigh(), S(CREDIT + .1 + .24 * k), .16 * .8 ** k, .3 * (-1) ** k) for k in range(6)]; MU += .16 * room(MU, .32, 250, 8000, 6)
Z = X * 1.05 * (1 - R(DARK + .1, CREDIT + .1))[:, None] + .60 * MU * (1 - .30 * smooth(np.clip(IN, 0, 1), .1))[:, None] + .62 * FX; Z *= keyt((0, 0), (.12, 1), (LEN - 1., 1), (LEN - .05, 0), (LEN, 0))[:, None]; Z = np.stack([band(Z[:, k], 24, 17000) for k in (0, 1)], 1); Z = np.tanh(Z * 1.25); Z *= .89 / np.abs(Z).max()
with wave.open(sys.argv[2], 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((Z * 32767).astype('<i2').tobytes())
db = lambda x: 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9); print('last chorus at', round(FIN, 2), 'length', LEN)
for nm, a, b in (('cabin', 0, 5.5), ('swerve', 6.5, 8), ('whip', 9.2, 12), ('clay', 13, 15.5), ('dark', 18, 21), ('road', 22, 26), ('sides', 27, 33), ('horizon', 33, 36), ('colour', 37, 40), ('crawl', GO + 1, GO + 4.5), ('rival', GO + 5, GO + 7.5), ('beside', GO + 7.5, GO + 11), ('seat', GO + 14, GO + 17), ('end', GO + 18.5, GO + 21)): i, j = int(a * SR), int(b * SR); print(f'{nm:7s} all {db(Z[i:j]):6.1f}   engines {db(X[i:j]):6.1f}   music {db(.6 * MU[i:j]):6.1f}   effects {db(.62 * FX[i:j]):6.1f}')
