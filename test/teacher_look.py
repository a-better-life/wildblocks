"""teacher_look.py: open the talk screen in a real browser, use it like a child would, and take pictures to look at.
usage: python3 test/teacher_look.py [name ...]   pictures go to out/teacher (or $LOOKS)"""

import os, sys, threading, http.server, json
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCHOOL = os.environ.get("SCHOOL", ".")
OUT = os.environ.get("LOOKS", "out/teacher")
os.makedirs(OUT, exist_ok=True)


class Files(http.server.SimpleHTTPRequestHandler):
    def translate_path(s, path):  # the school boards may still live in another worktree
        p = path.split("?")[0].split("#")[0]
        here = os.path.join(ROOT, p.lstrip("/"))
        there = os.path.join(SCHOOL, p.lstrip("/"))
        return there if not os.path.exists(here) and p.startswith(("/js/school", "/css/school")) and os.path.exists(there) else here

    def log_message(s, *a):
        pass

    def end_headers(s):
        s.send_header("Cache-Control", "no-store")
        super().end_headers()


def serve():
    for port in range(8300 + os.getpid() % 300, 9400, 7):
        try:
            h = http.server.ThreadingHTTPServer(("127.0.0.1", port), Files)
            break
        except OSError:
            continue
    threading.Thread(target=h.serve_forever, daemon=True).start()
    return port


class Look:
    def __init__(s, p, port, query, size=(1180, 820), kind="good", voice=0, init=None):
        s.b = p.chromium.launch()
        s.c = s.b.new_context(viewport={"width": size[0], "height": size[1]}, has_touch=True, device_scale_factor=1)
        s.g = s.c.new_page()
        s.err = []
        s.g.on("console", lambda m: s.err.append(m.text[:300]) if m.type == "error" else None)
        s.g.on("pageerror", lambda e: s.err.append("PAGE " + str(e)[:300]))
        s.c.add_init_script("window.speechSynthesis && (window.speechSynthesis.speak = (u) => { setTimeout(() => { u.onstart?.({}); u.onend?.({}); }, %d); });" % (20 if not voice else voice))
        if init:
            s.c.add_init_script(init)
        s.g.goto(f"http://127.0.0.1:{port}/test/teacher.html?{query}#fakeai:{kind}")
        s.g.wait_for_function("window.ready", timeout=20000)

    def js(s, c):
        return s.g.evaluate(c)

    def wait(s, ms):
        s.g.wait_for_timeout(ms)

    def settle(s, ms=700):
        s.g.wait_for_function('!window.talk || !document.querySelector(".tk") || (window.talk.now && !window.talk.busy)', timeout=40000)
        s.wait(ms)

    def tap(s, sel):
        s.g.locator(sel).first.click()

    def say(s, t):
        s.g.fill(".tk-text", t)
        b = s.g.locator(".tk-send").bounding_box()
        s.g.touchscreen.tap(b["x"] + b["width"] / 2, b["y"] + b["height"] / 2)
        s.wait(120)

    def type(s, t):
        for ch in str(t):
            s.tap(f'.tk-keys [data-key="{ch}"]')
        s.tap(".tk-go")

    def shot(s, name):
        s.g.screenshot(path=f"{OUT}/{name}.jpg", type="jpeg", quality=88)
        print("picture", name)

    def problems(s):  # text cut off, tap targets too small, things off the screen or under the corner bubble
        return s.js(
            """() => { const W = innerWidth, H = innerHeight, out = [];
              for (const e of document.querySelectorAll('.tk button, .tk input, .ai-page button, .ai-page a.btn')) { const r = e.getBoundingClientRect(); if (!r.width) continue;
              const n = e.getAttribute('aria-label') || e.textContent.trim().slice(0, 20) || e.className;
              if (e.closest('.tk') && (r.right > W + 1 || r.bottom > H + 1 || r.left < -1 || r.top < -1)) out.push('off screen: ' + n);
              if ((r.width < 47 || r.height < 47) && !(e.className === 'tk-x' && r.height >= 40)) out.push(`small ${Math.round(r.width)}x${Math.round(r.height)}: ` + n);
              if (document.documentElement.classList.contains('framed') && r.right > W - 58 && r.bottom > H - 58) out.push('under the corner: ' + n); }
          const B = [...document.querySelectorAll('.tk button, .tk-num')].map((e) => [e, e.getBoundingClientRect()]).filter(([e, r]) => r.width && !e.classList.contains('tk-prof'));
            B.forEach(([a, r], i) => B.slice(i + 1).forEach(([b, q]) => {
              if (Math.min(r.right, q.right) - Math.max(r.left, q.left) > 2 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 2) out.push(`overlap: ${a.textContent.trim() || a.className}
                / ${b.textContent.trim() || b.className}`); }));
          for (const e of document.querySelectorAll('.tk-ask, .tk-opt, .tk-row .btn, .tk-help .btn, .tk-chip, .tk-name')) if (e.scrollWidth > e.clientWidth + 2)
            out.push('cut off: ' + e.textContent.slice(0, 30)); const b = document.querySelector('.tk-board'), a = document.querySelector('.tk-ans');
            if (b && a && b.clientHeight > 10 && b.getBoundingClientRect().bottom > a.getBoundingClientRect().top + 2) out.push('board over answers'); return out; }"""
        )

    def close(s):
        s.b.close()
