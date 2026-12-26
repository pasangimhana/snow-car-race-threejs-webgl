"""The parts of the track put together: how loud each one is, what gives way to the kick, the rooms they stand in, and the three things the picture does to all of them: the car's walls, the light going out, the breath before each hit."""
import numpy as np
from dsp import *

def mix(T, io, dusk, black):
    """io: 0 in the car, 1 outside. The parts are put together here; the light going down (dusk to black) is a turntable being stopped"""
    n, B, t = T.n, T.B, np.arange(T.n) / SR; dead = 1 - np.clip((t - dusk - .68 * (black - dusk)) / .02, 0, 1) * np.clip((T.at(10) - .004 - t) / .004, 0, 1); B = {k: v if k == 'hit' else v * dead[:, None] for k, v in B.items()};      # what the turntable no longer reaches is not played
    D = T.duck[:, None]; h1, h2 = T.hits; plate = room(2.1, 7500, 260, .018, 1., 7); hall = room(4.2, 5200, 200, .030, 1.8, 8); small = room(.5, 9000, 300, .004, .5, 9)
    quiet = lambda a, z, x, e=.02: 1 - (1 - x) * np.clip((t - a) / e, 0, 1) * np.clip((z - t) / e, 0, 1)
    kick_ = B['kick']; drum = comp(B['drum'], -16, 3, .004, .09) * 1.15; drum = drum + .16 * conv(drum, small) + .05 * conv(drum, plate); top = hp(B['top'], 4000) + .05 * conv(B['top'], small)
    bass = B['bass'] * (.25 + .75 * D); bass = width(lp(bass, 3500), .2); growl_ = hp(B['growl'], 130) * D; bell_ = chorus(B['bell'], .0012, .5, .22); bell_ = bell_ + .30 * echo(bell_, T.beat * .75, .42, 5, 3800, 500) + .11 * conv(bell_, plate); bell_ = hp(bell_, 260) * (.45 + .55 * D)
    lead_ = B['lead'] + .22 * echo(B['lead'], T.beat * .5, .4, 4, 3200, 400) + .16 * conv(B['lead'], plate); lead_ = hp(lead_, 220) * (.35 + .65 * D); chord = hp(chorus(B['chord'], .002, .4, .35), 170); chord = (chord + .20 * conv(chord, plate)) * (.15 + .85 * D); choir_ = hp(B['choir'], 220); choir_ = (choir_ * .8 + .55 * conv(choir_, hall)) * (.4 + .6 * D)
    string = B['string'] + .22 * conv(B['string'], plate); string = hp(string, 190) * (.35 + .65 * D); box_ = B['box'] + .14 * echo(B['box'], T.beat * 1.5, .4, 4, 5000, 600) + .34 * conv(B['box'], hall); jing = hp(B['jing'], 2500) + .12 * conv(B['jing'], plate); fx = hp(B['fx'], 160) + .16 * conv(B['fx'], hall); soft = hp(B['soft'], 45) + .36 * conv(hp(B['soft'], 180), hall); hit = B['hit'] + .10 * conv(hp(B['hit'], 220), hall)
    body = bell(bell(bass, 110, 4, .8), 210, 5, .8); drum = bell(drum, 200, 3, 1.); chord = shelf(chord, 380, 4, False)
    S = {'kick': .66 * bell(kick_, 95, 3, .9), 'drum': 1.50 * drum, 'top': 1.0 * top, 'bass': .66 * body, 'growl': 1.6 * growl_, 'bell': 1.05 * bell_, 'lead': 1.40 * lead_, 'chord': 1.75 * chord, 'choir': .90 * choir_, 'string': 1.05 * lp(shelf(string, 300, 3, False), 6500, 1), 'box': .95 * box_, 'jing': .80 * jing, 'fx': .60 * fx, 'soft': 1.15 * soft, 'hit': .62 * hit}
    gap = quiet(T.at(21, 3.5), h1, .10, .012) * quiet(h2 - .5 * T.beat, h2, .12, .012); 
    loud_ = sum(S[k] for k in S if k not in ('box', 'soft', 'hit')) * gap[:, None]; calm = (S['box'] + S['soft']) * (.35 + .65 * gap)[:, None]
    # the turntable: from dusk on the record slows until it stands, a little before all is black
    a, z = int((dusk + .05) * SR), int((black - .02) * SR); w = np.arange(z - a) / (z - a); pos = a + (z - a) * (w - w ** 2.6 / 2.6) ; whole = loud_ + S['box'] * .6; old = whole.copy(); slowed = np.stack([np.interp(pos, np.arange(n), old[:, c]) for c in (0, 1)], 1); slowed = sweep(slowed, 16000 * (1 - w) ** 2 + 90, .8) * ((1 - w) ** .55)[:, None]; first = np.arange(n) < a
    for q in (loud_, calm): q[a:z] = 0
    loud_[a:z] = slowed; i0 = max(z, int(T.at(10) * SR) - 400); loud_[z:i0] = 0; calm[z:i0] = 0; r_ = np.minimum(1, np.arange(int(.35 * SR)) / (.35 * SR)) ** 1.5; loud_[i0:i0 + len(r_)] *= r_[:, None]
    kn = int(.006 * SR); calm[i0:i0 + kn] *= np.linspace(0, 1, kn)[:, None]
    # heard in the car: through the doors, narrow and dull; it opens as the lens goes out through the glass
    o = np.clip(io, 0, 1); sel = t < T.at(T.I + 4) + .3; m = int(np.argmin(sel)); x = loud_[:m] + calm[:m]; dull = sweep(shelf(x, 200, 1.5, False), 1500 * (16000 / 1500) ** np.clip((t[:m] - T.at(T.I + 2)) / (T.at(T.I + 4) - T.at(T.I + 2)), 0, 1) ** 1.6, .75); y = dull * (1 - o[:m, None]) * .82 + (dull * .4 + x * .6) * o[:m, None]; e = np.clip((t[:m] - T.at(T.I + 4) + .004) / .004, 0, 1)[:, None]; out = loud_ + calm; out[:m] = y * (1 - e) + x * e
    out = out + S['hit'] * np.where((t > dusk) & (t < black + .4), 0, 1)[:, None]; return out, S
