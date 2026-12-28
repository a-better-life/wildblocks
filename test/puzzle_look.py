"""Pictures of Monster Puzzles. usage: puzzle_look.py 'k=cells,walk&n=3=>out.jpg' 'week=2-13,2-14&steps=1=>out.jpg' [1300x900]"""

import sys, os

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shot import serve, browser
from playwright.sync_api import sync_playwright

port = 8600 + os.getpid() % 300
serve(port)
args = sys.argv[1:]
size = [int(v) for v in args[-1].split('x')] if '=>' not in args[-1] else [1300, 900]
with sync_playwright() as p:
    b = browser(p)
    for j in [a for a in args if '=>' in a]:
        q, out = j.split('=>')
        g = b.new_page(viewport={'width': size[0], 'height': size[1]})
        err = []
        g.on('console', lambda m: err.append(m.text) if m.type in ('error', 'warning') else None)
        g.on('pageerror', lambda e: err.append(str(e)))
        g.goto(f'http://127.0.0.1:{port}/test/puzzle_look.html?{q}')
        try:
            g.wait_for_function('window.done', timeout=20000)
        except Exception:
            print('did not finish', q)
        g.wait_for_timeout(200)
        g.screenshot(path=out, type='jpeg', quality=80, full_page=True)
        print(out, err[:4])
        g.close()
    b.close()
