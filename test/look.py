"""Same views every time, so two versions of the look can be compared.
usage: look.py outdir [names,comma,separated] [quality 0..3] [width height]
names: w0..w5 mid-fight with the colour back, s0..s5 the sleepy state, e0..e5 the wave half way, map, map2.., boss, home, close, finale"""
import sys, os, json, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from play import Game

FIGHT = """([w]) => { const G = WB.G, H = WB.H, q = G.S.R[1], st = WB.ST.stageState(); G.S.R[1].waves = []; st.act.add(0); st.act.add(1);
  H.pos.set(q.cx - 1.2, q.y, q.cz + 2.6); H.safe.copy(H.pos); H.yaw = 2.6; G.snap = true; G.fight = true; G.focus = { x: q.cx, z: q.cz, k: .5 };
  const p = WB.getBrain().next({ skill: 'add20' }); window.F = WB.FO.makeFoe(p, q.cx + .6, q.cz - 1.4, q); }"""
ALL = ['w0', 'w1', 'w2', 'w3', 'w4', 'w5', 'map', 'boss']


class Look(Game):
    def awake(s, k=1):
        s.js("""async (k) => { const C = WB.core, q = WB.G.S.R[1]; const { U } = await import('./js/gfx.js'); if (k === 1) { for (const r of WB.G.S.R) C.bake(r.cx, r.cz, 24); U.uSea.value = 1; } else { void C.splat(q.cx + .6, q.cz - 1.4, 11, 1.1); U.uSea.value = .7; } }""", k)

    def fight(s, w, state):
        s.js("document.querySelector('#hud').style.visibility = ''")
        s.stage(w, 2, seed=100 + w, puzzle='mine'); s.js(FIGHT, [w]); s.idle(3.0)
        s.js("WB.ui.bubble(null)")
        if state == 'w': s.awake(1); s.idle(.4)
        if state == 'e': s.awake(.5); s.idle(.3)

    def boss(s, w=0):
        s.js("document.querySelector('#hud').style.visibility = ''")
        s.stage(w, 5, seed=9); s.js("""() => { const S = WB.G.S, st = WB.ST.stageState(), q = S.R.find(r => r.type === 'boss'); for (let i = 0; i < q.id; i++) st.act.add(i);
          WB.H.pos.set(q.cx, q.y, q.cz + 6); WB.H.safe.copy(WB.H.pos); WB.G.snap = true; }"""); s.idle(6.0); s.js("WB.ui.bubble(null)")

    def view(s, n):
        if n[0] in 'wse' and n[1:].isdigit(): s.fight(int(n[1]), n[0])
        elif n.startswith('map'): s.js("(w) => { void WB.SC.map(w); }", int(n[3:] or 0)); s.g.wait_for_timeout(1200); s.idle(.8)
        elif n.startswith('boss'): s.boss(int(n[4:] or 0)) # add 'w' views by hand: C.bake wakes the arena
        elif n[0] == 'b' and n[1:].isdigit(): s.boss(int(n[1])); s.js("(() => { const q = WB.G.S.R.find(r => r.type === 'boss'); WB.core.bake(q.cx, q.cz, 30); })()"); s.idle(.3)
        elif n == 'home': s.js("void WB.SC.homeIsland()"); s.g.wait_for_timeout(1200); s.idle(1); s.js("WB.ui.bubble(null)")
        elif n[0] in 'kn' and n[1:].isdigit(): # the characters up close at the game's own angle: k awake, n asleep
            s.fight(int(n[1]), 'w' if n[0] == 'k' else 's'); s.js("WB.H.yaw = 1.1; WB.G.focus = { x: WB.H.pos.x + 1.1, z: WB.H.pos.z - 1.6, k: 1 }; WB.G.zoom = .4; WB.G.zz = .4; WB.G.snap = true; document.querySelector('#ask').hidden = true; document.querySelector('#hud').style.visibility = 'hidden'"); s.idle(.1)
        elif n.startswith('close'):
            s.fight(int(n[5:] or 0), 'w'); s.js("WB.G.show = 1; WB.H.yaw = .5"); s.idle(2)


def main():
    out = sys.argv[1]; names = (sys.argv[2] if len(sys.argv) > 2 and sys.argv[2] else ','.join(ALL)).split(',')
    q = int(sys.argv[3]) if len(sys.argv) > 3 else 0; w, h = (int(sys.argv[4]), int(sys.argv[5])) if len(sys.argv) > 5 else (1180, 820)
    os.makedirs(out, exist_ok=True)
    for n in names: # never leave an old picture behind when something fails
        if os.path.exists(f'{out}/{n}.jpg'): os.remove(f'{out}/{n}.jpg')
    g = Look(w, h); g.new('ACE'); g.level(9)
    g.js("(q) => { const s = WB.cur(); for (let w = 0; w < 6; w++) for (let i = 0; i < 6; i++) s.stars[`${w}-${i}`] = 7; s.prizes = 9; s.egg.warm = 0; s.gift = { day: 'x', n: 1 }; WB.setQ?.(q); }", q)
    rows = []
    for n in names:
        t = time.time(); g.view(n); g.ready(); g.shot(f'{out}/{n}.jpg')
        i = g.js("({ c: WB.view.r.info.render.calls, t: WB.view.r.info.render.triangles, g: WB.view.r.info.memory.geometries, x: WB.view.r.info.memory.textures, p: WB.view.r.info.programs.length, mb: WB.view.texMB ? +WB.view.texMB().toFixed(1) : 0 })")
        rows.append((n, i)); e = [x for x in g.err if '404' not in x]; g.err.clear()
        print(f"{n:7} calls {i['c']:4} triangles {i['t']:7} geometries {i['g']} textures {i['x']} programs {i['p']} texture MB {i['mb']}  {time.time() - t:.0f}s", e[:3] or '', flush=True)
    g.close(); json.dump(rows, open(f'{out}/numbers{q}.json', 'w'))


if __name__ == '__main__': main()
