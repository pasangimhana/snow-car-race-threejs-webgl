"""data/car2.* without the outside of our car, which js/lambo makes: python3 tools/slim.py  ->  data/cockpit.json/.bin (cabin and driver)"""
import json
P = json.load(open('data/car2.json')); raw = open('data/car2.bin', 'rb').read(); out = bytearray(); size = dict(f32=4, u32=4, u16=2, u8=1, i8=1); keep = [m for m in P['meshes'] if not (m['step'].startswith(('x_', 'omirror')) or m.get('extra'))]
for m in keep:
    for k, r in m.items():
        if isinstance(r, dict): out += b'\0' * (-len(out) % 4); n = r['n'] * size[r['t']]; m[k] = {**r, 'o': len(out)}; out += raw[r['o']:r['o'] + n]
json.dump({**P, 'meshes': keep}, open('data/cockpit.json', 'w'), separators=(',', ':')); open('data/cockpit.bin', 'wb').write(out); print(len(keep), 'of', len(P['meshes']), 'meshes', round(len(out) / 1e6, 1), 'MB')
