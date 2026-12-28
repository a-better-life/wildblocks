"""teacher_class.py: "Help me" in the real 3D classroom, with no AI and with the pretend one. His problem must stay in sight, and the lesson must go on after.
usage: python3 test/teacher_class.py [ipad|small|phone|tall]   pictures go to out/teacher (or $LOOKS)"""

import os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import school_kid
from school_kid import Kid

school_kid.SIZES["tall"] = (390, 844)
OUT = os.environ.get("LOOKS", "out/teacher")
MAKERS = [("add_2d", {"regroup": True}, 5), ("column_add", {}, 3), ("count_out", {"max": 10}, 4), ("story_left", {"max": 80, "ask": "left"}, 6), ("equal_parts", {}, 2)]
SETUP = """async () => { const A = await import('/js/school/ask.js'), F = await import('/js/school/rand.js'); window.T = await import('/js/teacher/talk.js'); window.AI = await import('/js/teacher/ai.js');
  K.pl.run = () => new Promise(() => {});
  K.one = (name, args, seed) => { const pl = K.pl; pl.week = pl.week || {}; K.log = null; K.p = K.gen.make(name, args, F.rng(seed)); void A.problem(pl, K.p, {}).then((r) => { K.log = r;
    }).catch((e) => { K.log = { err: String(e.stack || e) }; }); };
  K.miss = () => { const p = K.p, pl = K.pl; if (p.mode === 'num' || p.mode === 'pick') return K.give(pl.probe, false); const v = p.slips[0]?.v || { nope: 1 };
    if (p.mode === 'fill') { for (let i = 0; i < pl.bd.blanks; i++) pl.pad.press('1'); pl.pad.press('go'); return; } pl.bd.read = () => v; pl.probe.done(); }; }"""
TALK = """(() => { const r = document.querySelector('.tk'), box = (s) => { const e = r.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect();
  return b.width && b.height ? [b.left, b.top, b.right, b.bottom].map(Math.round) : null; };
  const out = []; for (const e of r.querySelectorAll('button, .tk-mine, .tk-ask')) { const b = e.getBoundingClientRect(); if (!b.width) continue;
    if (b.right > innerWidth + 1 || b.bottom > innerHeight + 1 || b.left < -1 || b.top < -1) out.push('off screen: ' + (e.textContent.trim().slice(0, 20) || e.className));
    if (e.tagName === 'BUTTON' && !e.classList.contains('tk-prof') && (b.width < 44 || b.height < 40)) out.push('small: ' + (e.textContent.trim().slice(0, 20) || e.className)); }
  const bd = r.querySelector('.tk-board svg')?.getBoundingClientRect();
    return { mine: box('.tk-mine'), minePic: !!r.querySelector('.tk-mine i svg'), text: r.querySelector('.tk-mine b').textContent, board: bd && [Math.round(bd.width),
      Math.round(bd.height)], typing: !!r.querySelector('.tk-text, .tk-mic'), out }; })()"""
bad, n = [], 0


def check(ok, m):
    global n
    n += 1
    print("ok  " if ok else "FAIL", m, flush=True)
    if not ok:
        bad.append(m)


size = sys.argv[1] if len(sys.argv) > 1 else "ipad"
k = Kid(size, pace=0.03)
k.open(2)
k.ev("void K.sch.startDay('2-13', 1)")
k.pg.wait_for_timeout(400)
k.ev(SETUP)
until = lambda js, ms=30000: k.pg.wait_for_function(js, timeout=ms)
foot = lambda t: k.ev("t => { const b = [...K.pl.foot.querySelectorAll('.btn')].find((q) => q.textContent.trim() === t); b && K.press(b); return !!b; }", t)
for i, (name, args, seed) in enumerate(MAKERS):
    k.ev("([n, a, s]) => K.one(n, a, s)", [name, args, seed])
    until("!!(K.pl.answered || K.pl.probe?.done)")
    k.pg.wait_for_timeout(500)
    k.ev("K.miss()")
    until("K.pl.foot.textContent.includes('Help me')")
    k.pg.wait_for_timeout(400)
    foot("Help me")
    until("!!document.querySelector('.tk-say span')")
    turn, seen, asked = 0, [], 0
    while turn < 16:
        k.pg.wait_for_timeout(900)
        s = k.ev(TALK)
        seen.append(s)
        k.idle(0.1)
        if i == 0 or turn in (0, 2):
            k.pg.screenshot(path=f"{OUT}/class_{size}_{name}_{turn}.jpg", type="jpeg", quality=84)
        did = k.ev("""() => { const r = document.querySelector('.tk'); const go = (s) => { const b = r.querySelector(s); if (b) K.press(b); return !!b; };
          if (r.querySelector('[data-do=next]')) return go('[data-do=next]') && 'next'; if (r.querySelector('.tk-opt')) return go('.tk-opt') && 'pick';
          if (r.querySelector('.tk-pad')) { go('[data-key="7"]'); go('.tk-go'); return 'num'; } if (r.querySelector('[data-do=built]')) return go('[data-do=built]') && 'build'; return 'done'; }""")
        asked += did in ("pick", "num", "build")
        if did == "done":
            break
        turn += 1
    check(turn < 16 and asked >= 1, f"{name}: comes to the end in {turn} turns, he does {asked}")
    check(all(s["mine"] and s["text"] for s in seen), f"{name}: his problem is in sight the whole time: {seen[0]['text'][:40]!r}")
    check(not any(s["typing"] for s in seen), f"{name}: no typing and no microphone")
    check(not [x for s in seen for x in s["out"]], f"{name}: everything fits {sorted({x for s in seen for x in s['out']})[:4]}")
    small = [s["board"] for s in seen if s["board"] and max(s["board"]) < 120]
    check(not small, f"{name}: the picture is big enough {small[:2]}")
    k.ev("K.press(document.querySelector('.tk [data-do=close]'))")
    k.pg.wait_for_timeout(700)
    check(k.ev("!document.querySelector('.tk') && !!(K.pl.answered || K.pl.probe?.done)"), f"{name}: back in the lesson, he can answer")
# with the pretend AI: his problem still in sight, and serious words stop the lesson right there in class
k.ev("import('/js/teacher/fake.js').then((F) => AI.useFake(F.fakeAi('good')))")
check(k.ev("import('/js/school/player.js').then((m) => !!m.hooks.blip)"), "with AI, Blip can be taught by talking")
k.ev("([n, a, s]) => K.one(n, a, s)", list(MAKERS[0]))
until("!!(K.pl.answered || K.pl.probe?.done)")
k.pg.wait_for_timeout(500)
k.ev("K.miss()")
until("K.pl.foot.textContent.includes('Help me')")
k.pg.wait_for_timeout(400)
foot("Help me")
until("!!document.querySelector('.tk-text')")
k.pg.wait_for_timeout(1200)
k.shot(f"{OUT}/class_{size}_ai.jpg")
s = k.ev(TALK)
check(s["mine"] and s["typing"], "with AI: his problem is in sight, and he may type or talk")
k.ev("K.pl.room.burp(1.4)")
k.pg.wait_for_timeout(650)
AIR = "import('/js/core.js').then((c) => ({ balls: c.parts.burps.all.filter((o) => o.visible).length, bits: c.parts.p.filter((q) => q.life > 0 && q.gr > q.r && q.gr > q.b).length }))"
cloud = k.ev(AIR)
k.pg.fill(".tk-text", "my mom has a black eye")
k.ev("window.calmAir = null; new MutationObserver((_, o) => { if (document.querySelector('.tk.calm') && !window.calmAir) { o.disconnect(); "
     + AIR + ".then((a) => (window.calmAir = a)); } }).observe(document.querySelector('.tk'), { attributes: true, attributeFilter: ['class'] })")
k.ev("K.pl.room.burp(1.4)")  # and one more that is still on its way
k.ev("document.querySelector('.tk-send').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }))")
until("!!document.querySelector('.tk.calm')")
k.pg.wait_for_timeout(1500)
k.shot(f"{OUT}/class_{size}_calm.jpg")
air, late = k.ev("window.calmAir"), k.ev(AIR)
# every calm line, also the longest, must be readable in full on this screen
FIT = """(t) => { const w = document.querySelector('.tk-say'), b = document.querySelector('.tk-bubble').getBoundingClientRect(), r = document.querySelector('.tk-right').getBoundingClientRect();
  w.textContent = t; const q = document.querySelector('.tk-bubble').getBoundingClientRect(), up = r.top > 100; return [q.bottom <= (up ? document.querySelector('.tk-right').getBoundingClientRect().top + 1
    : innerHeight), q.top >= 0, w.scrollHeight <= w.clientHeight + 2, Math.round(q.bottom), Math.round(document.querySelector('.tk-calm .btn.huge').getBoundingClientRect().bottom)]; }"""
for kind, line in k.ev("import('/js/teacher/safety.js').then((S) => ['care', 'danger', 'trusted', 'serious', 'maybe'].map((x) => [x, S.LINES[x]]))"):
    f = k.ev(FIT, line)
    k.shot(f"{OUT}/class_{size}_calm_{kind}.jpg") if kind == "serious" else None
    check(all(f[:3]) and f[4] <= k.ev("innerHeight"), f"the {kind} line can be read in full, and the button is there: {f}")
check(cloud["balls"] + cloud["bits"] > 5 and air and not air["balls"] and not air["bits"] and not late["balls"] and not late["bits"], f"the burp cloud is gone at once, and none comes late: {cloud} {air} {late}")
check(k.ev("import('/js/audio.js').then((a) => a.audio.calm)"), "and it is quiet")
check("Get a grown-up" in k.pg.inner_text(".tk") and not k.ev("!!document.querySelector('.tk-text')"), "serious words: a calm stop, in class too")
k.ev("K.press(document.querySelector('.tk [data-do=close]'))")
k.pg.wait_for_timeout(500)
# the mark on the Grown-ups button of the real title screen
check(not k.ev("import('/js/audio.js').then((a) => a.audio.calm)"), "after the talk the sounds are back")
k.ev("import('/js/screens.js').then((m) => { void m.title(); })")
try:
    k.pg.wait_for_function("!!document.querySelector('#grown .tk-flag')", timeout=15000)
    ok = True
except Exception:
    ok = False
k.pg.wait_for_timeout(600)
k.shot(f"{OUT}/class_{size}_badge.jpg")
check(ok, "a red mark on the Grown-ups button of the title screen")
k.shot(f"{OUT}/class_{size}_after.jpg")
check(not [e for e in k.errs if "GL" not in e], f"no console errors {k.errs[:2]}")
k.close()
print(f"{len(bad)} FAILED of {n}" if bad else f"ALL PASS ({n} checks)")
sys.exit(1 if bad else 0)
