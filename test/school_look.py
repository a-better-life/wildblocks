"""Pictures of boards. usage: school_look.py 'k=tens,groups&n=3&h=300=>out.jpg' [1300x900], or problems: 'list=[["add_2d",{}]]=>out.jpg'"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from shot import serve, browser; from playwright.sync_api import sync_playwright
port = 8300 + os.getpid() % 300; serve(port); args = sys.argv[1:]; size = [int(v) for v in args[-1].split('x')] if 'x' in args[-1] and args[-1].replace('x', '').isdigit() else [1300, 900]; jobs = [a for a in args if '=>' in a]
with sync_playwright() as p:
    b = browser(p)
    for j in jobs:
        q, out = j.split('=>'); page = 'school_problems' if q.startswith('list=') else 'school_gallery'; g = b.new_page(viewport={'width': size[0], 'height': size[1]}); err = []; g.on('console', lambda m: err.append(m.text) if m.type in ('error', 'warning') else None); g.on('pageerror', lambda e: err.append(str(e)))
        g.goto(f'http://127.0.0.1:{port}/test/{page}.html?{q}'); g.wait_for_function('window.done', timeout=20000); g.wait_for_timeout(200); g.screenshot(path=out, type='jpeg', quality=82, full_page=True); print(out, err[:4]); g.close()
    b.close()
