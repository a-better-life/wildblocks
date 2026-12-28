# readme.py: writes assets/kit/README.md and assets/CREDITS.md from the tables every build leaves in WORK/tables
import glob, json, os
from kitlib import ROOT, WORK

ORDER = ['w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'shared', 'classroom']
TITLE = dict(
    w1='World 1, Sunny Stacks',
    w2='World 2, Splash Cove',
    w3='World 3, Glow Grove',
    w4='World 4, Frosty Peaks',
    w5='World 5, Ember Forge',
    w6='World 6, Starfall Station',
    shared='Shared play props',
    classroom='Treehouse School classroom',
)
HOW = '''# The model kit

Made by the scripts in `art/`. Load it with `js/kit.js`:

```js
import { loadKit, kit } from './kit.js';
const ok = await loadKit('w1');          // null when the file is missing or broken: draw the simple version instead
kit.names('w1');                         // the pieces of one file
const p = kit.piece('tree1');            // { geo, mat, far: { geo, mat } | null, size }   mat is an array when a piece uses two materials
scene.add(kit.instances('tree1', [{ x: 1, y: 0, z: 2, r: 0.5, s: 1.1 }], { far: false, shadow: true }));
scene.add(kit.mesh('chest'));            // one movable copy
kit.eachMaterial(m => { ... }, 'w1');    // every material of a file (or of all files)
kit.drop('w1');                          // free it again
```

1. y is up, metres are the game's metres (the hero is about 1.6 tall), the origin is the ground centre, the front looks at +z.
2. `geo.attributes.color`: red = how much it moves in the wind (0 to 1), green = baked shade, blue = a random tint (0 cool, 1 warm).
   The colours are data, not paint. The kit's own shader words turn them into light. If you set your own `onBeforeCompile`, call
   `kit.patch(shader, material)` first, then add wind, fog and sleepy colour. Do not use `instanceColor`, it would mix with this data.
3. Leaf materials have `alphaTest` and `alphaToCoverage` (soft edges on a multisampled target).
4. `far` is the light version for things far from the camera. The far landmarks are rough: use them beyond about 40 m.
   Trees, palms and bushes have none: `geo.attributes._card` tells for every leaf where it hangs (x, y, z), when it goes away with distance
   and its beat in the wind (both packed in w: rank * 128 + beat, an odd rank means it keeps its size). `js/scenery.js` thins them out smoothly.
5. `kit.instances(name, list)` items: x, y, z, r (turn round y), s (size), and rx, rz for a lean.
6. Glow (crystals, lava, gills, lamps) sits in `material.emissiveMap`. `material.emissiveIntensity` turns it up or down for a whole world.
7. The classroom: `scene.add(kit.room('classroom'))`. Camera: PerspectiveCamera(36) at (0.35, 1.75, 6.4) looking at (0.35, 1.62, 0).
   The light is painted in, so its materials ignore lamps. Draw it without extra tone mapping, or it gets duller.
   The board's clean surface: x -0.62 to 3.73, y 0.85 to 3.39, z -1.17. Project these corners to place the page's own board on top.
   Teacher spot: (-1.35, 0, 1.0), the middle of the rug. For him, a warm light from the back left (window) and a soft one from the front.
   Movable children: globe, abacus, bell, desk, stars, board, plants, room.
8. Build again: `art/all.sh` (all) or `python3 art/w1.py`. Look: `python3 test/kit.py out.jpg 'f=w1&m=scene'`. Check: `python3 test/kitapi.py`.

'''


def row(p):
    w, h, d = p['size']
    return f"| {p['name']} | {p['tris']} | {p['far'] or ''} | {w} x {round(h, 2)} x {d} | {', '.join(p['mats'])} | {p['note']} |\n"


def main():
    out, used = [HOW], set()
    for f in sorted(glob.glob(f'{WORK}/tables/*.json'), key=lambda p: (ORDER.index(k) if (k := os.path.basename(p)[:-5]) in ORDER else 99, p)):
        t = json.load(open(f))
        used |= set(t['used'])
        out.append(
            f"## {TITLE.get(t['file'], t['file'])} (`{t['file']}.glb`, {t['bytes'] / 1e6:.2f} MB)\n\n| piece | triangles | far | size (w x h x d) | materials | note |\n|---|---|---|---|---|---|\n"
        )
        out += [row(p) for p in t['pieces']]
        out.append('\n')
    open(f'{ROOT}/assets/kit/README.md', 'w').write(''.join(out))
    ph, am = sorted(u for u in used if u[0].islower()), sorted(u for u in used if u[0].isupper())
    models = json.load(open(f'{WORK}/models.json')) if os.path.exists(f'{WORK}/models.json') else []
    p = f'{ROOT}/assets/CREDITS.md'
    top = open(p).read().split('# Outside assets')[0] if os.path.exists(p) else ''  # the part above belongs to the ground, the sea and the sky
    from leaves import SETS

    c = [top + '# Outside assets\n\nEverything here is CC0 (public domain): free to use, change and publish, no credit needed. Listed so we always know where a thing came from.\n\n']
    c += ['## Poly Haven textures (polyhaven.com, CC0)\n\n'] + [f'1. [{u}](https://polyhaven.com/a/{u})\n' for u in ph]
    c += ['\n## ambientCG textures (ambientcg.com, CC0)\n\n'] + [f'1. [{u}](https://ambientcg.com/view?id={u})\n' for u in am]
    c += ['\n## Poly Haven scanned plants (CC0): single leaves cut out, recoloured and photographed in bunches (`art/leaves.py`, `art/cards.py`)\n\n'] + [f'1. [{u}](https://polyhaven.com/a/{u})\n' for u in sorted({v[0] for v in SETS.values()})]
    if models:
        c += ['\n## Poly Haven models (CC0), reduced and repainted\n\n'] + [f'1. [{u}](https://polyhaven.com/a/{u})\n' for u in models]
    c += [
        '\n## Made for this game\n\n1. The seven landmarks (`land_*.glb`): generated for us, source files in `art/src` (not in git), thinned and baked by `art/landmarks.py`.\n'
        '1. Every other shape: built by our own scripts in `art/`. The photos above are only used as paint. The petals, light threads and seed stars of Starfall are drawn with numbers (`art/alien.py`).\n'
    ]
    c += ['\n## Code\n\n1. `vendor/three.module.min.js`, `vendor/GLTFLoader.js`, `vendor/BufferGeometryUtils.js`: three.js 0.160.1, MIT licence, imports changed to local paths.\n']
    open(p, 'w').write(''.join(c))


if __name__ == '__main__':
    main()
