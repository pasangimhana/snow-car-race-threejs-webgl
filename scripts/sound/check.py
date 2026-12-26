"""Does the sound fit the film?   python3 sound/check.py /tmp/times.json data/sound27.wav"""
import json, os, sys, wave
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.dont_write_bytecode = True
from dsp import *
D = json.load(open(sys.argv[1])); w = wave.open(sys.argv[2]); x = np.frombuffer(w.readframes(w.getnframes()), '<i2').reshape(-1, 2) / 32768; ok = lambda b: 'ok ' if b else 'BAD'
print(ok(len(x) == round(D['frames'] / 25 * SR)), 'length', len(x) / SR, 'film', D['frames'] / 25); L = lufs(x); p = 20 * np.log10(peak4(x).max()); print(ok(abs(L + 14) < .3), f'loudness {L:.2f} LUFS'); print(ok(p < -1), f'true peak {p:.2f} dB'); print(ok(np.abs(x).max() < .999), 'nothing is clipped')
e = np.sqrt(np.convolve((x ** 2).mean(1), np.ones(48) / 48, 'same'))
for k, h in enumerate(D['hits']): a = int((h - .06) * SR); q = e[a:a + int(.16 * SR)]; on = (a + int(np.argmax(q > .4 * q.max()))) / SR; print(ok(abs(on - h) < .04), f'hit {k + 1} is heard at {on:.4f} s, seen at {h:.4f} s: {1000 * (on - h):+.1f} ms, {(on - h) * 25:+.2f} pictures;  just before it {20 * np.log10(np.sqrt((x[int((h - .05) * SR):int((h - .01) * SR)] ** 2).mean()) + 1e-9):.0f} dB, just after {20 * np.log10(np.sqrt((x[int(h * SR):int((h + .1) * SR)] ** 2).mean())):.0f} dB')
M = loud(x, .4, .05); T = np.arange(len(M)) * .05; near = np.zeros(len(M), bool)
for h in D['hits']: near |= (T > h - .4) & (T < h + .8)
print(ok(min(M[(T > h - .4) & (T < h + .8)].max() for h in D['hits']) > M[~near].max()), 'loudest moments: hits', ' '.join(f"{M[(T > h - .4) & (T < h + .8)].max():.1f}" for h in D['hits']), f'  everything else {M[~near].max():.1f} at {T[~near][M[~near].argmax()]:.1f} s'); print(' '.join(f'{int(s)}:{M[int(s / .05)]:.0f}' for s in range(0, int(T[-1]), 2)))
