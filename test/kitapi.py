"""Checks the kit files and js/kit.js in a real browser. usage: kitapi.py   (prints problems, or 'all good')"""

import json, os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shot import serve, browser
from playwright.sync_api import sync_playwright

FILES = ['w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'shared', 'classroom', 'land_treehouse', 'land_stonehead', 'land_shipwreck', 'land_mushrooms', 'land_icecastle', 'land_skullgate', 'land_rocket']
LIMIT = dict(shared=2.5e6, classroom=2.5e6)
# outer size of today's block versions (width, height, depth), 6 cm of play allowed
SAME = dict(
    crate=(0.98, 0.95, 0.98),
    chest=(1.4, 0.74, 1.04),
    plank=(2.5, 0.16, 0.44),
    spring=(1.7, 0.92, 1.7),
    goal=(2.68, 1.79, 0.9),
    ball=(0.92, 0.92, 0.92),
    gem=(0.41, 0.6, 0.41),
    gatepost1=(0.74, 1.3, 0.6),
    gatepost2=(0.74, 1.6, 0.6),
)
JS = """async (files) => {
  const T = await import('/vendor/three.module.min.js'), { loadKit, kit } = await import('/js/kit.js'), bad = [], out = [];
  if (await loadKit('nope') !== null) bad.push('a missing file must give null');
  for (const f of files) {
    const t0 = performance.now(), a = await loadKit(f), b = await loadKit(f); if (!a || a !== b) { bad.push(f + ' did not load'); continue; }
    const mats = []; kit.eachMaterial(m => mats.push(m), f); if (mats.length > 4) bad.push(f + ' has ' + mats.length + ' materials');
    let mem = 0; const seen = new Set(); for (const m of mats) for (const k of ['map', 'normalMap', 'emissiveMap', 'roughnessMap']) if (m[k] && !seen.has(m[k].source)) {
      seen.add(m[k].source); mem += m[k].image.width * m[k].image.height * 4 * 1.34; }
    for (const n of kit.names(f)) {
      const p = kit.piece(n); if (!p.geo || !p.mat || !p.size) { bad.push(n + ' is not complete'); continue; }
      for (const g of [p.geo, p.far?.geo]) if (g) for (const k in g.attributes) { const v = g.attributes[k].array; for (let i = 0; i < v.length; i++) if (!Number.isFinite(v[i])) {
        bad.push(n + ' has broken numbers in ' + k); break; } }
      const c = p.geo.attributes.color; let lo = 9, hi = -9; for (let i = 0; i < c.count; i++) { lo = Math.min(lo, c.getY(i)); hi = Math.max(hi, c.getY(i)); }
      if (hi > 1.001 || lo < 0.02) bad.push(n + ' shade out of range ' + [lo, hi]);
      if (p.far) { const s = p.far.geo.boundingBox.getSize(new T.Vector3())
        for (const k of ['x', 'y', 'z']) if (Math.abs(s[k] - p.size[k]) > 0.35 * p.size[k] + 0.25)
          bad.push(n + ' far version differs in ' + k + ': ' + s[k].toFixed(2) + ' and ' + p.size[k].toFixed(2));
        if (p.far.geo.index.count > p.geo.index.count * 0.75) bad.push(n + ' far version is hardly lighter'); }
      const m = kit.instances(n, [{ x: 1, y: 0, z: 2, r: 1, s: 1.2 }, { x: -3, y: 1, z: 0 }]); if (!m || m.count !== 2 || !m.castShadow || !m.receiveShadow) bad.push(n + ' instances');
      out.push([f, n, p.geo.index.count / 3, p.size.toArray(), p.geo.boundingBox.min.y]);
    }
    out.push([f, null, Math.round(performance.now() - t0), Math.round(mem / 1e6), mats.map(m => m.name)]);
  }
  const before = kit.names().length; kit.drop('w1'); if (kit.names().length >= before || kit.has('tree1')) bad.push('drop'); if (!await loadKit('w1') || !kit.has('tree1')) bad.push('load again after drop');
  return [bad, out];
}"""


def main():
    port = 8200 + os.getpid() % 90
    serve(port)
    root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'kit')
    with sync_playwright() as p:
        b = browser(p)
        pg = b.new_page()
        pg.on('pageerror', lambda e: print('PAGE', e))
        pg.goto(f'http://127.0.0.1:{port}/test/')
        bad, out = pg.evaluate(JS, FILES)
        b.close()
    for f in FILES:
        n = os.path.getsize(f'{root}/{f}.glb')
        lim = LIMIT.get(f, 3e6 if f[0] == 'w' else 900 * 1024)
        if n > lim:
            bad.append(f'{f} is {n / 1e6:.2f} MB')
    for f, n, tris, size, low in out:
        if n is None:
            print(f'{f:16s} ready in {tris} ms, pictures {size} MB on the graphics card, {len(low)} materials')
        elif n in SAME and any(abs(a - b) > 0.06 + 0.05 * b for a, b in zip(size, SAME[n])):
            bad.append(f'{n} size {[round(v, 2) for v in size]} but today {SAME[n]}')
    print('\n'.join(bad) if bad else 'all good', f'({len([o for o in out if o[1]])} pieces)')


if __name__ == '__main__':
    main()
