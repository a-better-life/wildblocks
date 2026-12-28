"""Pictures of the model kit. usage: kit.py out.jpg 'f=w1&e=30' [out2.jpg 'f=w1&p=tree1&a=90' ...] ; env SIZE=1180x820"""

import os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shot import serve, browser
from playwright.sync_api import sync_playwright

OUT = 'out/kit/'


def main(jobs):
    w, h = map(int, os.environ.get('SIZE', '1180x820').split('x'))
    port = 8300 + os.getpid() % 400
    serve(port)
    os.makedirs(OUT, exist_ok=True)
    with sync_playwright() as p:
        b = browser(p)
        for out, q in jobs:
            pg, err = b.new_page(viewport={'width': w, 'height': h}), []
            pg.on('console', lambda m: err.append(m.text[:300]) if 'GPU stall' not in m.text and 'GL Driver' not in m.text else None)
            pg.on('pageerror', lambda e: err.append('PAGE ' + str(e)[:300]))
            pg.goto(f'http://127.0.0.1:{port}/test/kit.html?{q}')
            try:
                pg.wait_for_function('window.done', timeout=90000)
            except Exception:
                print('timeout', q)
            pg.screenshot(path=out if '/' in out else OUT + out, type='jpeg', quality=88)
            print(out, 'calls, triangles', pg.evaluate('window.info'), err[:4])
            pg.close()
        b.close()


if __name__ == '__main__':
    a = sys.argv[1:]
    main(list(zip(a[::2], a[1::2])))
