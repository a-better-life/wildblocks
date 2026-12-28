import sys, asyncio, http.server, threading, functools
from playwright.sync_api import sync_playwright
import os
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def serve(port=8765):
    H=functools.partial(http.server.SimpleHTTPRequestHandler,directory=root)
    class Q(http.server.SimpleHTTPRequestHandler):
        def __init__(s,*a,**k): super().__init__(*a,directory=root,**k)
        def log_message(s,*a): pass
        def end_headers(s): s.send_header('Cache-Control','no-store'); super().end_headers()
    s=http.server.ThreadingHTTPServer(('127.0.0.1',port),Q); threading.Thread(target=s.serve_forever,daemon=True).start(); return s
def browser(p): return p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
if __name__=='__main__':
    port=8700+os.getpid()%200; serve(port)
    with sync_playwright() as p:
        b=browser(p)
        for a in sys.argv[1:]:
            q,out=a.split('=>'); pg=b.new_page(viewport={'width':1100,'height':760}); errs=[]
            pg.on('console',lambda m: errs.append(m.text) if m.type in('error','warning') else None); pg.on('pageerror',lambda e: errs.append(str(e)))
            pg.goto(f'http://127.0.0.1:{port}/test/viewer.html?{q}')
            try: pg.wait_for_function('window.done',timeout=60000)
            except Exception as e: print('timeout',q)
            pg.screenshot(path=out,type='jpeg',quality=85); print(q,pg.evaluate('window.info&&[info.calls,info.triangles]'),[e for e in errs if 'GPU stall' not in e][:4]); pg.close()
        b.close()
