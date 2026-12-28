# school_kid.py: opens the school in a real browser. K is a robot child that answers right a given part of the time.
import os, sys, json, time
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shot import serve, browser
SIZES = {'ipad': (1180, 820), 'small': (1024, 768), 'phone': (844, 390), 'upright': (820, 1180), 'tall': (390, 844)}
JS = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'school_kid.js')).read()

class Kid:
    def __init__(s, size='ipad', port=None, touch=True, pace=0.02):
        Kid.n = getattr(Kid, 'n', 0) + 1
        s.port = port or 9100 + os.getpid() % 300 + Kid.n * 301
        s.srv = serve(s.port)
        s.pw = sync_playwright().start()
        s.b = browser(s.pw)
        w, h = SIZES.get(size, size)
        s.ctx = s.b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, has_touch=touch)
        s.pg = s.ctx.new_page()
        s.pg.set_default_timeout(120000)
        s.errs = []
        s.pg.on('console', lambda m: s.errs.append(m.text) if m.type in ('error', 'warning') and 'GPU stall' not in m.text and '404' not in m.text else None)
        s.pg.on('pageerror', lambda e: s.errs.append('PAGE ' + str(e)))
        s.pg.goto(f'http://127.0.0.1:{s.port}/#test')
        s.pg.wait_for_function('window.ready', timeout=120000)
        s.pg.evaluate("document.querySelector('#turnme button')?.click()")  # an upright phone: play this way anyway
        s.pg.evaluate(JS)
        s.pg.evaluate('p => K.boot(p)', pace)
    def ev(s, js, arg=None): return s.pg.evaluate(js, arg)
    def open(s, grade=2): s.ev('g => K.open(g)', grade); s.idle(0.6)
    def idle(s, secs): s.ev('n => { for (let i = 0; i < n; i++) WB.step(1/30); WB.draw(); }', int(secs * 30))
    def wait(s, js, timeout=60000):
        try: s.pg.wait_for_function(js, timeout=timeout)
        except Exception:
            print('STUCK', s.where(), s.errs[:4], flush=True)
            s.pg.screenshot(path='/tmp/stuck.jpg', type='jpeg'); raise
    def where(s): return s.ev("(() => { const p = K.pl; return [K.sch.school.at, p && [p.dead, p.at, p.askText, p.foot.innerText, p.probe && [p.probe.mode, p.probe.p?.gen, JSON.stringify(p.probe.p?.args), JSON.stringify(p.probe.p?.ans)], !!p.answered, K.vo.voice.busy]] })()")
    def shot(s, path): s.idle(0.1); s.pg.screenshot(path=path, type='jpeg', quality=86)
    def close(s): s.b.close(); s.pw.stop(); s.srv.shutdown()
