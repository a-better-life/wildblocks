"""play.py: run the real game in a headless browser with the robot player.
usage: from play import Game;  g = Game(); g.new('TEST'); g.stage(0,1); g.run(20); g.shot('/tmp/x.jpg')"""
import sys, os, json, time; sys.path.insert(0, os.path.dirname(__file__)); from shot import serve, browser; from playwright.sync_api import sync_playwright
class Game:
    def __init__(s, w=1180, h=820, touch=True, url=None, scale=1):
        s.port = 8900 + os.getpid() % 900; url = url or f'http://127.0.0.1:{s.port}/index.html'; 
        if '127.0.0.1' in url:
            for k in range(40):
                try: serve(s.port + k * 7); url = url.replace(str(s.port), str(s.port + k * 7)); s.port += k * 7; break
                except OSError: pass
        s.p = sync_playwright().start(); s.b = browser(s.p); s.c = s.b.new_context(viewport={'width': w, 'height': h}, has_touch=touch, device_scale_factor=scale); s.g = s.c.new_page(); s.err = []
        s.g.on('console', lambda m: s.err.append(m.text[:600]) if m.type == 'error' or (m.type == 'warning' and 'GPU stall' not in m.text and 'swiftshader' not in m.text.lower()) else None); s.g.on('pageerror', lambda e: s.err.append('PAGEERROR ' + str(e)[:300] + ' ' + str(getattr(e, 'stack', ''))[:500]))
        s.g.goto(url + '#test'); s.g.wait_for_function('window.ready', timeout=60000); s.g.add_script_tag(path=os.path.join(os.path.dirname(__file__), 'bot.js')); 
        if touch: s.js("document.body.classList.add('touch')")
    def js(s, c, a=None): return s.g.evaluate(c, a) if a is not None else s.g.evaluate(c)
    def new(s, name='TEST', slot=0, seen=True): s.js("""async ([n, i, seen]) => { const m = await import('./js/save.js'); m.store.slots[i] = m.fresh(n); m.pickSlot(i); if (seen) { const q = m.cur().seen; for (const k of ['tut','gulper','pair','twins','trio','blockhead','chonk','pack','sharer','greedy','worm','floater','bridge','soccer','mine','vault','stones','boss','wave','build','story','shell','loose','grab','slime','bonk','toy1','toy2','toy3','toy4','toy5','bossT']) q[k] = 1; q.wildN = 2; m.cur().tour = 9; } }""", [name, slot, seen])
    def stage(s, w, i, **o): s.js("([w,i,o]) => { WB.ui.screen(null); WB.ST.startStage(w, i, o); }", [w, i, o])
    def level(s, lvl): s.js("""(l) => { const B = WB.getBrain(); B.place.on = false; import('./js/math.js').then(m => { for (const s of m.SKILLS) B.skills[s.id].m = s.lvl <= l ? 0.85 : s.lvl <= l + 2 ? 0.45 : 0; }); }""", lvl); s.g.wait_for_timeout(100)
    def run(s, sec, dt=1/30, stop=None, bot=True):
        left = sec
        while left > 0:
            k = min(4, left); s.js("async ([k,dt,st,bot]) => { const f = st ? eval(st) : null; if (bot) return Bot.run(k, dt, f); for (let i = 0; i < k / dt; i++) { WB.step(dt); await null; await null; await null; } }", [k, dt, stop, bot]); left -= k
            if s.js("!document.querySelector('#screen').hidden") : s.g.wait_for_timeout(450)
            if stop and s.js(f'({stop})()'): return sec - left
        return sec
    def idle(s, sec, dt=1/30): s.run(sec, dt, bot=False)
    def ready(s): # wait until the pictures and models of this world are here
        for _ in range(300):
            if s.js("!WB.view.busy || !WB.view.busy()"): return
            s.g.wait_for_timeout(100)
        print('pictures never finished loading')
    def shot(s, path, draw=True):
        s.ready()
        if draw: s.js("WB.draw()")
        s.g.wait_for_timeout(60); s.g.screenshot(path=path, type='jpeg', quality=86)
    def info(s): return s.js("""() => { const st = WB.ST.stageState(), B = WB.getBrain(), G = WB.G; return { mode: G.mode, t: +G.t.toFixed(1), room: st?.room, type: G.S?.R?.[st?.room]?.type, done: st?.done, freed: st?.freed, total: st?.total, tries: st?.tries, right: st?.right, hp: WB.H.hp, pos: WB.H.pos.toArray().map(v => +v.toFixed(1)), foes: WB.FO.foes.length, ask: document.querySelector('#ask .q b')?.textContent, screen: !document.querySelector('#screen').hidden, brain: B.gradeLabel(), place: B.place.on, falls: WB.H.falls } }""")
    def close(s): s.b.close(); s.p.stop()
