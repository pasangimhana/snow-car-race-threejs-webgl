"""The sound of the film: the track (sound/music.py), everything else (sound/fx.py), and here the mix.
node sound/times.mjs /tmp/times.json; nice -n 15 python3 sound/make.py /tmp/times.json data/sound27.wav [folder for the parts]      (writes the .m4a beside it)
python3 sound/check.py /tmp/times.json data/sound27.wav      says whether it fits the film
With a folder the parts are kept there and used again as long as their own file has not changed; without one everything is made anew (about a minute)."""
import hashlib, json, os, subprocess, sys, wave
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.dont_write_bytecode = True
from types import SimpleNamespace as Bag
import dsp, music, blend, fx
from dsp import *
FILM, OUT, KEEP = sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else None
D = json.load(open(FILM)); n = round(D['frames'] / 25 * SR); M = np.array(D['rows']); t = np.arange(n) / SR; h1, h2 = D['hits']; Y = D['longer']; col = lambda c: np.interp(t, np.arange(len(M)) / D['hz'], M[:, c]); io = np.clip(col(7), 0, 1)
G_ = music.Track(1, (h1, h2)); beat, bar = G_.beat, G_.at; OUT_ = float(t[np.argmax(io > .999)]); I = G_.first(OUT_)
def kept(name, files, f):
    if not KEEP: return f()
    k = hashlib.md5(b''.join(open(p, 'rb').read() for p in [FILM, *(os.path.join(HERE, q) for q in files)])).hexdigest()[:10]; p = os.path.join(KEEP, f'{name}-{k}.npz')
    if os.path.exists(p): z = np.load(p); return {q: z[q].astype(float) for q in z.files}
    for q in os.listdir(KEEP):
        if q.startswith(name + '-') and q.endswith('.npz'): os.remove(os.path.join(KEEP, q))
    o = f(); np.savez(p, **{q: v.astype(np.float32) for q, v in o.items()}); return o
def notes(): dsp.reseed(25); T = music.write(n, (h1, h2), OUT_, D['paint'], D['end']); return {**T.B, 'duck': T.duck}
def song():
    B = kept('notes', ('dsp.py', 'voices.py', 'music.py'), notes); duck = B.pop('duck'); dsp.reseed(27); m, S = blend.mix(Bag(n=n, B=B, duck=duck, beat=beat, hits=(h1, h2), at=bar, I=I), io, D['dusk'], D['black']); return {'all': m, **{'m_' + k: v for k, v in S.items()}}
def rest(): dsp.reseed(26); return fx.make(D, n)
MU = kept('music', ('dsp.py', 'voices.py', 'music.py', 'blend.py'), song); FX = kept('fx', ('dsp.py', 'voices.py', 'fx.py'), rest)
line = lambda *k: np.interp(t, *zip(*k)); part = lambda x, a, b: x[int(a * SR):int(b * SR)]; power = lambda x: -.691 + 10 * np.log10((dsp._kw(x) ** 2).sum(1).mean() + 1e-12)
# ---------- levels. The track is set by its second drop, the engines by the stretch before the dark
mu = MU['all'] * db(-13.5 - power(part(MU['all'], bar(14), bar(18))))
mu = mu * db(line((0, -.8), (6.2 + Y, -.8), (bar(I + 4), -.4), (16.6 + Y, -.6), (bar(10), -3.2), (bar(12.5), -3.2), (bar(13), -.5), (bar(14) - .01, 0), (bar(14), 1.4), (bar(18), 1.4), (bar(18) + .3, -1.4), (bar(20), -.4), (h1 - .1, 2.2), (h1, 0), (h2 - .1, -1.), (h2, 0), (h2 + 1.6, 2.6), (D['end'], 3.), (99, 3.)))[:, None]
cars = FX['v12'] * .92 + FX['six']; cars = cars * db(-19.0 - power(part(cars, 12 + Y, 16 + Y))); cab = FX['cabin'] * db(-18.8 - power(part(FX['cabin'], .5, 5.5))); road = (FX['road'] + FX['wind']); road = road * db(-24.5 - power(part(road, 12 + Y, 16 + Y)))
cars = cars * db(line((0, 0), (7.1 + Y, .5), (8.2 + Y, -2.5), (11 + Y, -2), (13.6 + Y, 0), (16.4 + Y, 0), (18.2 + Y, -5), (22.8 + Y, -5), (bar(14), 0), (28.5 + Y, .5), (29.3 + Y, 2.), (31 + Y, 2.), (32 + Y, 4), (h1 - 1.77, 5), (h1 - .97, 9), (h1 - .12, 8), (h1, 4), (h2, 4), (h2 + 1.8, 4), (h2 + 3.8, 0), (99, 0)))[:, None]
# room for each other: the track gives way a little in the middle where an engine is near; engines give way under the drums' low end; both bow to the hits
e = follow(cars.sum(1) + cab.sum(1), .03, .25); g = 1 - .30 * np.clip(e / .22, 0, 1); mid = both(lambda q: bp(q, 220, 2600, 1), mu); mu = mu - mid * ((1 - g) * .8)[:, None]; cars = hp(cars, 75); cab = bell(shelf(hp(cab, 42, 1), 190, 4, False), 900, -3, .8)
bow = np.ones(n)
for h, deep_ in ((h1, .55), (h2, .72)): u = t - h; bow *= 1 - deep_ * np.clip((u + .012) / .012, 0, 1) * np.exp(-np.maximum(u, 0) / .34)
low = np.where(t < h1 - .30, 1, np.where(t < h1, .75, 1))
rest_ = (cars * low[:, None] + cab + road * low[:, None]) * bow[:, None]; fxs = FX['fx'] + FX['air']; snow = FX['snow'] * db(3.2)
z = mu + rest_ + fxs + snow
# ---------- the last hand on it: a little less mud, a little air, glue, then loudness
z = hp(z, 26); m_, s_ = z.mean(1), (z[:, 0] - z[:, 1]) / 2; s_ = s_ + .45 * hp(s_, 350, 1); z = np.stack([m_ + s_, m_ - s_], 1); z = shelf(z, 6500, -2.5); z = bell(z, 700, -1.5, .9); z = comp(z, -15, 1.7, .025, .16, 8); z = z * np.minimum(1, t / .02)[:, None] * np.clip((n / SR - t) / 1.1, 0, 1)[:, None] ** 1.3
gain = 0.
for k in range(6): q, G = limit(np.tanh(z * db(gain) * .9) / .9, -2.8); L = lufs(q); gain += -14.0 - L
z = q
with wave.open(OUT, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(z + np.random.default_rng(1).triangular(-1, 0, 1, z.shape) / 32768, -1, 1) * 32767).round().astype('<i2').tobytes())
M4A = os.path.splitext(OUT)[0] + '.m4a'; subprocess.run(['nice', '-n', '15', 'ffmpeg', '-v', 'error', '-y', '-i', OUT, '-c:a', 'aac_at', '-b:a', '320k', '-movflags', '+faststart', M4A], check=True)      # Apple's coder: even so it comes out about 1.3 dB higher at the hits than the wav, which is why the wav stops at -2.8
print(f'length {n / SR} s   loudness {L:.2f} LUFS   true peak {20 * np.log10(peak4(z).max()):.2f} dB   limiter takes at most {-20 * np.log10(G.min()):.1f} dB, more than 3 dB for {100 * np.mean(G < db(-3)):.2f} % of the film')
print(f'{60 / beat:.2f} beats a minute, {G_.between} between the hits; first drop {bar(I + 4):.2f} (lens out {OUT_:.2f}), dark box {bar(10):.2f}, second drop {bar(14):.2f}, last chord {h2 + round((D["end"] + .72 - h2) / beat) * beat:.2f} (card from {D["end"]:.2f})', 'hits', round(h1, 4), round(h2, 4)); m = db(gain)
print(f'{"":9s}   all   track engines cabin  road   fx   snow   peak')
for nm, a, b in (('cabin', .5, 5.8 + Y), ('out', 6.2 + Y, 7.4 + Y), ('drop 1', bar(I + 4), bar(I + 8)), ('front', 12 + Y, 16 + Y), ('dusk', 16.6 + Y, 18.1 + Y), ('dark', 18.5 + Y, 23 + Y), ('paint', bar(13), bar(14)), ('drop 2', bar(14), bar(18)), ('pass', 29 + Y, 31 + Y), ('snowman', 32.5 + Y, h1 - 2), ('climb', h1 - 2, h1 - .05), ('hit 1', h1, h1 + .4), ('between', h1 + .5, h2 - .3), ('hit 2', h2, h2 + .4), ('carrot', h2 + 1.8, D['end']), ('card', D['end'] + .2, n / SR - 1.3)): print(f'{nm:9s}' + ''.join(f'{power(part(x, a, b) * s):6.1f} ' for x, s in ((z, 1), (mu, m), (cars, m), (cab, m), (road, m), (fxs, m), (snow, m))) + f'{20 * np.log10(np.abs(part(z, a, b)).max()):6.1f}')
