"""The film's one exposure, metered on our own browser pictures: python3 expo.py [ev used for them]      reads shots/met_*.jpg, writes data/expo.json
First: bash tools/one.sh node tools/shoot.mjs 0,60,240,330,420,500,820,860,900,960,1000,1080,1160,1240 name=met w=640 q=1
Lens and light change by themselves (js/stage.js light()), so the film needs a single number and nothing can pump. It is right when the middle of the daylight pictures, weighted towards the centre, is GOAL: a quarter of white, two stops below it (picked to keep the look the film already had); each step of ev doubles the light. After a big step meter again with the new ev."""
import glob, json, os, sys, numpy as np, cv2
R = os.path.dirname(os.path.abspath(__file__)) + '/../..'; ev = float(sys.argv[1]) if len(sys.argv) > 1 else 2.14; GOAL = .25; L = {}
for p in sorted(glob.glob(R + '/shots/met_*.jpg')):
    a = cv2.imread(p).astype(float)[..., ::-1] / 255; a = np.where(a < .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4) @ [.2126, .7152, .0722]; h, w = a.shape; y, x = np.mgrid[0:h, 0:w]; k = np.exp(-((x / w - .5) / .33) ** 2 - ((y / h - .55) / .33) ** 2); L[int(p[-8:-4])] = round(float(2 ** ((np.log2(np.clip(a, 2e-4, 1)) * k).sum() / k.sum())), 3)
mid = float(np.median([v for f, v in L.items() if f >= 300])); new = ev + float(np.clip(np.log2(GOAL / mid), -.6, .6))
print('pictures', L, '\nmiddle of the daylight ones', round(mid, 3), 'goal', GOAL, '\nev', round(new, 2)); json.dump(dict(ev=round(new, 2), used=ev, middle=round(mid, 3), pictures=L), open(R + '/data/expo.json', 'w'), indent=0)
