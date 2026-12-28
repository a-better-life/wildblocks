"""An upright phone gets one friendly page, the game stands still behind it, and it is gone the moment the phone is turned.
usage: turn_me.py"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
from shot import serve, browser
PORT = 9400 + os.getpid() % 300
UP, SIDE = {'width': 390, 'height': 844}, {'width': 844, 'height': 390}
srv = serve(PORT); bad = 0
def ok(name, v, *more):
    global bad
    bad += not v; print('ok  ' if v else 'BAD ', name, *more, flush=True)
with sync_playwright() as pw:
    b = browser(pw); errs = []
    def page(size):
        p = b.new_context(viewport=size, has_touch=True, is_mobile=True).new_page(); p.on('pageerror', lambda e: errs.append(str(e))); p.set_default_timeout(60000)
        p.goto(f'http://127.0.0.1:{PORT}/'); return p
    up = lambda p: p.evaluate("!!document.querySelector('#turnme')")
    time = lambda p: p.evaluate("import('/js/core.js').then((m) => m.G.t + m.G.run)")
    p = page(UP); p.wait_for_selector('#turnme')
    ok('it covers everything', p.evaluate("[[5, 5], [195, 420], [380, 838]].every(([x, y]) => document.elementFromPoint(x, y).closest('#turnme'))"))
    ok('the link is big enough for a finger', p.evaluate("document.querySelector('#turnme button').offsetHeight >= 48"))
    p.wait_for_timeout(4000); a = time(p); p.wait_for_timeout(1500); ok('the game stands still behind it', time(p) == a, a)
    p.set_viewport_size(SIDE); p.wait_for_timeout(150); ok('gone when he turns the phone', not up(p))
    p.wait_for_function("import('/js/core.js').then((m) => m.G.t > 0)"); ok('and the game goes on', True)
    p.set_viewport_size(UP); p.wait_for_timeout(200); ok('back when it is upright again', up(p))
    p.tap('#turnme button'); p.wait_for_timeout(200); ok('"Play this way anyway" works', not up(p))
    p.reload(); p.wait_for_timeout(1500); ok('and is remembered', not up(p))
    p.set_viewport_size(SIDE); p.wait_for_timeout(200); p.set_viewport_size(UP); p.wait_for_timeout(200); ok('until the phone was sideways once', up(p))
    p.close()
    for name, size in (('an upright iPad', {'width': 820, 'height': 1180}), ('a small upright iPad', {'width': 768, 'height': 1024}), ('a sideways phone', SIDE)):
        q = page(size); q.wait_for_timeout(1200); ok(f'never on {name}', not up(q)); q.close()
    ok('no errors', not errs, errs[:2]); b.close()
srv.shutdown(); print('ALL PASS' if not bad else f'{bad} BAD'); sys.exit(1 if bad else 0)
