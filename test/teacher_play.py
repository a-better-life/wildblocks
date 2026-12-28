"""teacher_play.py: the talk screen and Dad's page in a real browser, used the way a child and a dad would, with everything that can go wrong.
usage: python3 test/teacher_play.py      Nothing here talks to the real API: a pretend Anthropic answers inside the browser."""

import json, re, sys
from teacher_look import *

KEY = "sk-ant-api03-" + "NOTAREALKEY" * 4 + "zQ9x"
bad = []
n = 0


def check(ok, m):
    global n
    n += 1
    if not ok:
        bad.append(m)
    print("ok  " if ok else "FAIL", m)


FAST = "const T0 = window.setTimeout; window.setTimeout = (f, ms, ...a) => T0(f, ms >= 14000 && ms <= 45000 ? 900 : ms, ...a);"  # so a hanging AI does not hang the test
GRANTED = "navigator.permissions.query = async () => ({ state: 'granted' });"
EARS = """window.SpeechRecognition = window.webkitSpeechRecognition = class { start() { window.mics = (window.mics || 0) + 1; window.live = this;
  setTimeout(() => { if (window.heardWhat === null) return; this.onresult?.({ results: [[{ transcript: window.heardWhat || 'two' }]] }); }, 80); }
  stop() { window.stopped = (window.stopped || 0) + 1; setTimeout(() => this.onend?.(), 20); } };"""
CLAUDE = """window.asked = []; window.spoken = []; window.claude = { use: async (k) => k === 'sample' ? async (input, o) => { window.asked.push([input, o.modelTier, o.cache]);
  const t = JSON.stringify({ care: 'none', say: 'This frame has 10 boxes, and 8 are full. Burp!', board: '{"k":"tens","n":8,"loose":5}', ask: { mode: 'num',
    text: 'How many are still empty?', expr: '10 - 8', opts: [] }, mood: 'happy', done: false }); o.onText({ text: t.slice(0, 90), delta: '' }); return { text: t,
      truncated: false }; } : k === 'tts' ? { speak: async (t, o) => { window.spoken.push([t, o.voice]); }, stop() { } } : null };"""
SCARY = re.compile(r"error|api|key|offline|credit|timeout|undefined|null|NaN|\[object", re.I)


def sse(reply, stop="end_turn"):
    t = json.dumps(reply)
    ev = (
        [
            {"type": "message_start", "message": {"usage": {"input_tokens": 400, "cache_read_input_tokens": 3000, "output_tokens": 1}}},
            {"type": "content_block_start", "index": 0, "content_block": {"type": "text", "text": ""}},
        ]
        + [{"type": "content_block_delta", "index": 0, "delta": {"type": "text_delta", "text": t[i : i + 25]}} for i in range(0, len(t), 25)]
        + [{"type": "message_delta", "delta": {"stop_reason": stop}, "usage": {"output_tokens": 300}}, {"type": "message_stop"}]
    )
    return "".join(f"event: {e['type']}\ndata: {json.dumps(e)}\n\n" for e in ev)


GOOD = {
    "care": "none",
    "say": "This frame has 10 boxes, and 8 are full. Burp!",
    "board": '{"k":"tens","n":8,"loose":5}',
    "ask": {"mode": "num", "text": "How many are still empty?", "expr": "10 - 8", "opts": []},
    "mood": "happy",
    "done": False,
}



# Is the answer to his own problem anywhere he can see it?
HIS = r"""(() => { const a = String(window.made.ans), whole = new RegExp('(^|\\D)' + a + '(\\D|$)');
  return ![...document.querySelectorAll('.tk-say, .tk-board text')].some((e) => whole.test(e.textContent)); })()"""


def walk(L, wrong=0):  # the built-in help, played to its end by a child who is right, or wrong a few times first
    did = 0
    for _ in range(26):
        L.settle(120)
        m = L.js("window.talk.now.done ? 'done' : window.talk.now.ask.mode")
        if m == "done":
            return did
        if m == "next":
            L.tap("[data-do=next]")
        elif m == "num":
            did += 1
            a = L.js("(() => { const q = window.talk.now.ask.ans.q; return String(q.n / q.d); })()")
            L.type("99" if wrong else a)
            wrong = max(0, wrong - 1)
        elif m == "pick":
            did += 1
            free = L.js("window.talk.now.ask.right === undefined")  # "Is that what happened?" has no wrong answer
            i = 0 if free else L.js("window.talk.now.ask.opts.findIndex((t) => (t === window.talk.now.ask.right) !== %s)" % ("true" if wrong else "false"))
            L.tap(f'[data-opt="{i}"]')
            wrong = max(0, wrong - 1)
        else:
            return -1
    return -2


with sync_playwright() as p:
    port = serve()
    Q = "mode=explain&p=8+%2B+5&said=12"
    text = lambda L: L.js("document.querySelector('.tk')?.innerText || ''")
    # a whole talk, from stuck to solved
    L = Look(p, port, Q)
    L.settle()
    check(L.js("document.querySelectorAll('.tk-board svg .bn').length") > 8, "the picture is on the board")
    before = L.js("window.talk.now.ask.text")
    [(L.type(a), L.settle()) for a in (2, 3, 13)]
    check(L.js("window.talk.talk.solved") and L.js("window.talk.now.done"), "three steps and he has it")
    L.tap("[data-do=close]")
    check(L.js("window.result.solved") is True and L.js("!document.querySelector('.tk')"), "the lesson hears that he solved it")
    check(not L.err or all("404" in e for e in L.err), f"no console errors {L.err[:2]}")
    L.close()
    # buttons that are always there
    L = Look(p, port, Q)
    L.settle()
    L.tap("[data-do=again]")
    L.wait(200)
    check(L.js("window.talk.now.ask.text") == before, "say it again keeps the question")
    L.tap(".tk-prof")
    L.tap("[data-do=got]")
    check(L.js("window.result.gotIt") is True, "I get it now")
    L.close()
    L = Look(p, port, Q, kind="slow")
    L.wait(300)
    L.tap(".tk-x")
    check(L.js("window.result.gotIt") is False and L.js("!document.querySelector('.tk')"), "stop works while he thinks")
    L.wait(800)
    check(not [e for e in L.err if "404" not in e], "and nothing breaks after")
    L.close()
    # waiting is never dead
    L = Look(p, port, Q, kind="slow")
    L.wait(400)
    a = L.js("document.querySelector('.tk-say').innerText")
    check(len(a) > 8 and L.js("document.querySelector('.tk-prof').dataset.mood") == "think", f"he thinks out loud: {a}")
    L.g.wait_for_function("document.querySelector('.tk').classList.contains('wait') === false", timeout=15000)
    check(L.js("window.talk.busy"), "the first sentence shows before the rest has arrived")
    L.settle()
    L.close()
    # everything that can go wrong ends in the built-in help, without a word about it
    MADE = "mode=explain&gen=add_fact&args=%7B%22max%22%3A20%7D&n=5"
    for kind in ("fix", "math", "rude", "topic", "broken", "offline", "rate", "key", "hang", "nocare"):
        L = Look(p, port, Q if kind == "fix" else MADE, kind=kind, init=FAST)
        L.settle()
        t = text(L)
        local = L.js("window.talk.local")
        check((not local) if kind == "fix" else local, f'#{kind}: {"the second try is used" if kind == "fix" else "built-in help takes over"}')
        check(not SCARY.search(t) and "14" not in t and "dumb" not in t and "president" not in t, f"#{kind}: he never sees it")
        if kind != "fix":
            check(L.js("!document.querySelector('.tk-text, .tk-mic')"), f"#{kind}: nobody there to understand words, so no typing and no microphone")
            did = walk(L)
            check(did > 0, f"#{kind}: he does {did} thing himself and comes to the end")
            check(L.js(HIS), f"#{kind}: his own answer is not on the screen")
        L.close()
    # every kind of talk, big screen and phone, alone and inside Claude's frame: nothing cut off, covered, too small or off the screen
    for size in ((1180, 820), (844, 390)):
        for frame in ("", "&framed=1"):
            for q in (Q, MADE, "mode=ask&ask=why+is+0+even", "mode=ask", "mode=blip&topic=fractions", "mode=story&like=9+%2B+6", "mode=lesson&ask=pizza"):
                L = Look(p, port, q + frame, size)
                L.settle(900)
                found = L.problems()
                check(not found, f"{size[0]}{' framed' if frame else ''} {q[:26]}: {found or 'all in place'}")
                L.close()
    # words light up as they are said
    SPEAK = """window.speechSynthesis.speak = (u) => { u.onstart?.({}); const at = [...u.text.matchAll(/\\S+/g)].map((m) => m.index);
      at.forEach((i, k) => setTimeout(() => u.onboundary?.({ name: 'word', charIndex: i }), 60 + k * 90)); setTimeout(() => u.onend?.({}), 60 + at.length * 90); };
      new MutationObserver(() => { const h = document.querySelector('.tk span.hot'); if (h) (window.lit ||= new Set()).add(h.textContent);
        }).observe(document, { subtree: true, attributes: true, childList: true });"""
    L = Look(p, port, Q)
    L.settle()
    L.js("(() => {" + SPEAK.replace("\\\\", "\\") + "})()")
    L.tap("[data-do=again]")
    L.wait(2600)
    lit = L.js("[...(window.lit || [])]")
    check(len(lit) > 8 and "boxes," in lit, f"words light up one by one: {lit[:6]}")
    L.close()
    # the weekly note
    L = Look(p, port, "page=dad&week=1")
    L.wait(300)
    t = L.g.inner_text("#anote")
    check("did 40 problems" in t and "Taking" not in t.split("What clicked")[0], f"the note counts his real answers: {t[:90]!r}")
    L.tap("[data-write]")
    L.g.wait_for_function("/checked that every number/.test(document.querySelector('#anote').innerText)", timeout=9000)
    check("40 problems" in L.g.inner_text("#anote"), "and the AI may only use those numbers")
    L.shot("dad_note")
    L.close()
    # the school's own problems, through the place its lesson player keeps for a teacher
    if os.path.exists(os.path.join(SCHOOL, "js/school/gen.js")) or os.path.exists(os.path.join(ROOT, "js/school/gen.js")):
        L = Look(p, port, "page=dad", kind="key")
        L.js("""async () => { const G = await import('../js/school/gen.js'), { rng } = await import('../js/math.js'), hooks = {};
          window.hushed = 0; T.plugInto(hooks, { about: () => ({ hero: 'ACE', grade: 2 }), hush: () => window.hushed++ });
          window.ends = []; window.hooks = hooks; window.go = (name, args, given) => { window.over = 0; const p = G.make(name, args, rng(5)); hooks.help(null, p, given ?? p.slips[0]?.v).then((r) => {
            window.over = 1; window.ends.push(r); }); }; }""")
        for name, args, given in (("add_2d", "{}", "12"), ("make_ten", "{}", "3"), ("clock_read", "{}", "'2:00'")):
            if not L.js(f"import('../js/school/gen.js').then((G) => '{name}' in G.GENS)"):
                continue
            L.js(f"window.go('{name}', {args}, {given})")
            L.wait(1500)
            check(L.js("!!document.querySelector('.tk') && document.querySelector('.tk-say').innerText.length > 5"), f"school problem {name}: he helps, with no AI")
            check(not SCARY.search(text(L)), f"school problem {name}: clean words")
            L.tap("[data-do=got]")
            L.wait(100)
            check(L.js("window.over === 1"), f"school problem {name}: and the lesson goes on after")
        check(L.js("window.hushed > 0"), "the lesson goes quiet first")
        L.close()
    # talking instead of typing
    L = Look(p, port, Q, init=EARS)
    L.settle()
    check(L.js("!document.querySelector('.tk-mic') && !!document.querySelector('.tk-text')"), "the browser would ask: no microphone button for the child, typing only")
    L.close()
    L = Look(p, port, "page=dad", init=EARS.replace("}]] }); }, 80)", "}]] }); this.onend?.(); }, 80)") + "window.heardWhat = 'hello professor';")
    L.wait(300)
    L.tap("#atry")
    L.g.wait_for_function("/It works. It heard/.test(document.querySelector('#amsay').textContent)", timeout=9000)
    check(L.js("window.mics") == 1, "Dad tries the microphone on his page, so the question comes to him")
    L.js("window.talk = T.openTalk({ mode: 'explain', ctx: { ...T.fromProblem({ ask: '8 + 5', ans: '13' }, '12'), hero: 'ACE', grade: 2 } })")
    L.settle()
    check(L.js("!!document.querySelector('.tk-mic')"), "and after that the child has the button")
    L.close()
    L = Look(p, port, Q, init=GRANTED + EARS)
    L.settle()
    box = L.g.locator(".tk-mic").bounding_box()
    L.g.mouse.move(box["x"] + 30, box["y"] + 30)
    L.g.mouse.down()
    L.wait(200)
    check(L.js("document.querySelector('.tk').classList.contains('hears')"), "listening while he holds it")
    L.wait(500)
    L.g.mouse.up()
    L.wait(200)
    L.settle()
    check(L.js("window.stopped") == 1 and L.js("!document.querySelector('.tk').classList.contains('hears')"), "and not after he lets go")
    check("used 2" in L.js("window.talk.now.say") or L.js("window.talk.now.ask.expr") == "5 - 2", 'he said "two" and it counted')
    L.close()
    L = Look(p, port, Q, init=GRANTED + EARS.replace("setTimeout(() => { if (window", "setTimeout(() => { this.onerror?.({ error: 'not-allowed' }); return; if (window"))
    L.settle()
    L.tap(".tk-mic")
    L.wait(300)
    check(L.js("!document.querySelector('.tk-mic')") and L.js("!!document.querySelector('.tk-text')"), "no microphone allowed: the button goes, typing stays")
    L.close()
    # serious words: the lesson stops, and it stays stopped
    for what, kind in (("my brother hit me", "good"), ("i want a new family", "good"), ("blah blah", "care"), ("blah blah", "serious"), ("blah blah", "mom")):
        L = Look(p, port, Q, kind="good")
        L.settle()
        if kind != "good":
            L.js(f"import('../js/teacher/fake.js').then((F) => A.useFake(F.fakeAi('{kind}')))")
        L.tap(".tk-abc")
        L.say(what)
        L.wait(1600)
        t = text(L)
        others = all(w in t for w in ("grandparent", "teacher", "doctor", "friend's parent"))
        check("go tell a grown-up you trust right now" in t and others and L.js("!!document.querySelector('.tk.calm')"), f'"{what}" ({kind}): a calm line')
        check(not re.search(r"\bburp\b|boxes|plus|\d", t, re.I) or "911" in t, f'"{what}" ({kind}): no math and no jokes with it')
        check(L.js("!document.querySelector('.tk-text, .tk-mic, .tk-keys, .tk-opt')"), f'"{what}" ({kind}): nothing left to answer')
        check(L.js("A.talks()[0].flag") == "look" and L.js("A.newFlags()") == 1, f'"{what}" ({kind}): marked for Dad')
        L.js("document.querySelector('.tk-prof').click()")
        L.wait(200)
        check(L.js("document.querySelector('.tk-prof').dataset.mood") == "kind", "no burp when he taps the belly now")
        if kind == "good":
            L.shot("calm" if what.startswith("my") else "calm2")
            L.tap("[data-do=grown]")
            g = L.g.inner_text(".tk-grown")
            check("1-800-422-4453" in g and "988" in g and "911" in g and "Listen first" in g, "the page for a grown-up has the help lines")
            check(what not in g and "told" not in g and "friend's parent" in g, "and it does not repeat what he said, or that he said anything")
            L.shot("grown_up")
            L.tap(".tk-grown .btn")
        L.tap(".tk-calm [data-do=close]")
        check(L.js("!document.querySelector('.tk')") and L.js("window.result.care") is not None, "and he can close it")
        L.close()
    # "Teach me something" while nobody answers: a worry told sideways is a calm page, his own life a soft line, a topic the built-in lesson
    for what, want in (("he does it when mom is at work", "calm"), ("my sock has a hole", "soft"), ("pizza", "lesson")):
        L = Look(p, port, "mode=ask", kind="good")
        L.settle()
        L.js("import('../js/teacher/fake.js').then((F) => A.useFake(F.fakeAi('offline')))")
        L.tap("[data-door=lesson]")
        L.wait(400)
        L.say(what)
        L.wait(600)
        L.g.wait_for_function("document.querySelector('.tk.calm') || !window.talk.busy", timeout=40000)
        L.wait(600)
        t = text(L)
        calm = L.js("!!document.querySelector('.tk.calm')")
        if want == "calm":
            check(calm and "go tell a grown-up" in t and not re.search(r"\bburp\b", t, re.I) and L.js("A.newFlags()") == 1, f'learn, offline, "{what}": the calm page')
        elif want == "soft":
            check(not calm and "resting" in t and "grown-up you trust" in t and L.js("A.newFlags()") == 0, f'learn, offline, "{what}": one soft line, no mark: {t[:140]!r}')
        else:
            check(not calm and len(t) > 40 and not SCARY.search(t), f'learn, offline, "{what}": our own small lesson')
        L.close()
    # Dad sees it first, until he says he has read it
    L = Look(p, port, "page=dad", kind="good")
    L.js("""() => { for (const w of ['my dad hits me', 'why is 0 even']) { const t = A.newTalk('ask', { hero: 'ACE' }); A.listen(t, w); A.keep(t, { who: 'burp', say: 'Good one.' }); } }""")
    L.g.reload()
    L.g.wait_for_function("window.ready")
    L.wait(300)
    d = L.g.inner_text(".ai-page")
    NOTE = "The calm page opened today. Please sit with ACE quietly today and ask how he is. We never keep the words, so kids always feel safe asking for help."
    check(d.index(NOTE) < 120 and "1-800-422-4453" in d, "the note and the help lines stand at the top")
    one = L.js("document.querySelector('.ai-first').outerHTML")
    check(not re.search(r"hits|my dad|Please read this first|hurt, scared", d.split("The AI teacher", 1)[1].split("With this on")[0]), "nothing he said, and not what it was about")
    check("why is 0 even" in L.js("document.querySelector('.ai-page').textContent") and "my dad hits me" not in L.js("document.documentElement.outerHTML + JSON.stringify(localStorage)"),
      "his math talk is there, his private words are nowhere on the device")
    L.shot("dad_first")
    L.tap("#aclear")
    L.tap("#aclear")
    check(L.js("A.talks().length") == 1 and "stays until you have read it" in L.g.inner_text("#acsay"), "Clear keeps it")
    L.js("() => { for (const w of ['kids at school are mean to me', 'i am scared of the storm']) { const t = A.newTalk('ask', { hero: 'ACE' }); A.listen(t, w); } }")
    L.g.reload()
    L.g.wait_for_function("window.ready")
    L.wait(300)
    check(L.js("document.querySelectorAll('.ai-first').length") == 1 and L.js("document.querySelector('.ai-first').outerHTML") == one, "three worries, at home and at school: one note, the same to the letter")
    check(not re.search(r"school are|storm|mean to", L.g.inner_text(".ai-page")), "and still no word of them")
    L.js("document.querySelector('#screen').insertAdjacentHTML('beforeend', '<button id=grown>Grown-ups</button>'); T.flagBadge(document.querySelector('#grown'))")
    check(L.js("!!document.querySelector('#grown .tk-flag')"), "a red mark on the Grown-ups button")
    L.tap("[data-seen]")
    check(L.js("A.newFlags()") == 0 and L.js("!document.querySelector('.ai-first')"), "read: the notice goes")
    L.close()
    # no AI at all: words are never asked for, and the things that need it say so kindly
    for m in ("ask", "blip&topic=fractions", "lesson"):
        L = Look(p, port, f"mode={m}", kind="good")
        L.js("window.talk.close()")
        L.js("A.useFake(null)")
        L.js(f"window.talk = T.openTalk({{ mode: '{m.split('&')[0]}', ctx: {{ hero: 'ACE', grade: 2 }}, onClose: (r) => (window.result = r) }})")
        L.settle()
        check(L.js("!document.querySelector('.tk-text, .tk-mic')") and "asleep" in text(L), f"{m} without AI: no typing, no microphone, one kind line")
        L.close()
    L = Look(p, port, "page=dad", kind="good")
    L.js("() => { const h = {}; T.plugInto(h, {}); window.h = h; }")
    check(L.js("!!h.blip") and L.js("(A.useFake(null), !h.blip && !!h.help)"), "Blip by talking is only offered while the AI is on, Help me always")
    L.close()
    # a story and a lesson from the same button
    L = Look(p, port, "mode=ask")
    L.settle()
    L.shot("ask_doors")
    L.tap("[data-door=story]")
    L.wait(300)
    L.g.wait_for_function("document.querySelector('.tkm-story .tk-ask')?.innerText.length > 5", timeout=9000)
    check(L.js("window.result === undefined"), "a story about him opens from Ask, and the game still waits")
    L.close()
    L = Look(p, port, Q)
    L.settle()
    L.tap(".tk-abc")
    L.say('<img src=x onerror="window.hacked=1">hi')
    L.settle()
    check(L.js("window.hacked === undefined") and L.js("!document.querySelector('.tk img')"), "typed tags stay words")
    L.close()
    # inside Claude, no key, its own voice
    L = Look(p, port, Q, init=CLAUDE)
    L.close()
    b = p.chromium.launch()
    c = b.new_context(viewport={"width": 1180, "height": 820})
    c.add_init_script(CLAUDE)
    g = c.new_page()
    g.goto(f"http://127.0.0.1:{port}/test/teacher.html?page=dad")
    g.wait_for_function("window.ready && !!document.querySelector('[data-on]')")
    g.click("[data-on='1']")
    g.wait_for_function("T.canAsk()")
    g.evaluate("window.talk = T.openTalk({ mode: 'explain', ctx: { ...T.fromProblem({ ask: '8 + 5', ans: '13' }, '12'), hero: 'ACE', grade: 2 } })")
    g.wait_for_function("window.talk && window.talk.now && !window.talk.busy", timeout=20000)
    g.wait_for_timeout(300)
    check(g.evaluate("A.power()") == "claude" and g.evaluate("asked.length") == 2 and not g.evaluate("window.talk.local"), "inside Claude it uses his plan")
    check(g.evaluate("spoken.some(s => s[1] === 'rounded')"), "and Claude reads out loud")
    g.goto(f"http://127.0.0.1:{port}/test/teacher.html?page=dad")
    g.wait_for_function("window.ready")
    g.wait_for_timeout(300)
    check("Resting, because the page was opened again" in g.inner_text("#screen") and g.locator("input[type=password]").count() == 0, "and Dad is not asked for a key")
    b.close()
    # Dad and the key, against a pretend Anthropic
    b = p.chromium.launch()
    c = b.new_context(viewport={"width": 1180, "height": 820}, has_touch=True)
    g = c.new_page()
    seen, logs, mode = [], [], {"v": "good"}
    g.on("console", lambda m: logs.append(m.text))
    g.on("request", lambda r: seen.append(r.url) if KEY in r.url else None)

    def api(route):
        r = route.request
        h = {"access-control-allow-origin": "*", "access-control-allow-headers": "*", "content-type": "text/event-stream"}
        seen.append(("call", r.headers.get("authorization"), r.headers.get("anthropic-dangerous-direct-browser-access"), KEY in (r.post_data or "")))
        if mode["v"] == "good":
            route.fulfill(status=200, headers=h, body=sse(GOOD))
        else:
            route.fulfill(status=401, headers={**h, "content-type": "application/json"}, body=json.dumps({"type": "error", "error": {"type": "authentication_error", "message": "invalid " + KEY}}))

    c.route("https://api.anthropic.com/**", api)
    page = f"http://127.0.0.1:{port}/test/teacher.html?page=dad"
    g.goto(page)
    g.wait_for_function("window.ready")
    t = g.inner_text("#screen")
    check("There is no key yet" in t and g.locator("[data-on]").count() == 0, "Dad sees that it is off, and no switch pretends otherwise")
    check(all(w in t for w in ("Anthropic advises against keys in a web page", "end date", "only for this game", "low monthly limit", "within 30 days")), "he is told the risk and how to keep it small")
    g.fill("input[type=password]", "hello")
    g.click("text=Save and switch on")
    check("does not look like" in g.inner_text("#asay") and g.input_value("input[type=password]") == "", "a wrong key is refused in plain words")
    g.fill("input[type=password]", KEY)
    g.click("text=Save and switch on")
    g.wait_for_function("/It works/.test(document.querySelector('#aon')?.textContent)", timeout=15000)
    calls = [s for s in seen if s[0] == "call"]
    check(calls and calls[-1][1] == f"Bearer {KEY}" and calls[-1][2] == "true" and not calls[-1][3], "the call carries the key in its header only")
    check(KEY not in g.content() and KEY[:30] not in g.content(), "the key is not on the page")
    check("zQ9x" in g.inner_text("#screen"), "only its last four letters are")
    g.screenshot(path=f"{OUT}/dad_key.jpg", type="jpeg", quality=85)
    stores = g.evaluate("Object.keys(localStorage).filter(k => localStorage[k].includes('sk-ant'))")
    check(stores == ["wildblocks-ai-key"], f"and is kept in one place: {stores}")
    g.reload()
    g.wait_for_function("window.ready")
    check(KEY not in g.content() and "zQ9x" in g.inner_text("#screen"), "also after coming back")
    g.goto(f"http://127.0.0.1:{port}/test/teacher.html?{Q}")
    g.wait_for_function("window.talk && window.talk.now && !window.talk.busy", timeout=20000)
    check(not g.evaluate("window.talk.local") and "10 boxes" in g.inner_text(".tk"), "a real talk goes through the streaming path")
    mode["v"] = "bad"
    g.goto(page)
    g.wait_for_function("window.ready")
    g.click("#atest")
    g.wait_for_function("/did not accept/.test(document.querySelector('#aon')?.textContent)", timeout=15000)
    check(KEY not in g.content(), "a refused key: plain words for Dad, and no key in them")
    g.goto(f"http://127.0.0.1:{port}/test/teacher.html?{Q}")
    g.wait_for_function("window.talk && window.talk.now && !window.talk.busy", timeout=20000)
    t = g.inner_text(".tk")
    check(g.evaluate("window.talk.local") and not SCARY.search(t), "the child just gets the built-in help")
    g.goto(page)
    g.wait_for_function("window.ready")
    g.click("#arm")
    g.click("#arm")
    check(g.evaluate("!localStorage.getItem('wildblocks-ai-key')") and g.locator("input[type=password]").count() == 1, "two taps remove it")
    check(not any(KEY in l for l in logs), "never in the console")
    check(not any(isinstance(s, str) for s in seen), "never in an address")
    g.evaluate("['guns','trains'].forEach(t => { document.querySelector('#atopic input').value = t; document.querySelector('#atopic').requestSubmit(); })")
    check("trains" in g.inner_text(".ai-tags") and "guns" not in g.inner_text(".ai-tags"), "topics: trains yes, guns no")
    b.close()
    # inside Claude: off, until Dad's own tap has been answered. The permission question waits for him, and it comes back each time the page is opened
    b = p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])
    c = b.new_context(viewport={"width": 1180, "height": 820}, has_touch=True)
    c.add_init_script("""window.asked = 0; window.claude = { use: async (k) => k !== 'sample' ? null : async (input, o) => { window.asked++;
      await new Promise((yes, no) => { window.allow = yes; window.refuse = () => no({ code: 'not_granted', message: 'x' }); });
      const t = JSON.stringify(%s); o.onText?.({ text: t, delta: t }); return { text: t, truncated: false }; } };""" % json.dumps(GOOD))
    g = c.new_page()

    def dad():
        g.goto(page)
        g.wait_for_function("window.ready && !!document.querySelector('[data-on]')")
        return g.inner_text(".ai-page")

    t = dad()
    lit = lambda: g.evaluate("document.querySelector('[data-on].on')?.textContent")
    check("Off. It stays off until you switch it on here" in t and lit() == "Off" and "talk with ACE about math" in t, "inside Claude: off at first, and the hero has his name")
    check(g.locator("input[type=password]").count() == 0 and g.evaluate("asked") == 0, "no key wanted, nothing asked yet")
    g.screenshot(path=f"{OUT}/dad_claude_off.jpg", type="jpeg", quality=85)
    g.goto(f"http://127.0.0.1:{port}/test/teacher.html?mode=ask")
    g.wait_for_function("window.talk && window.talk.now && !window.talk.busy", timeout=20000)
    check(g.evaluate("asked") == 0 and not g.evaluate("T.canAsk() || !!document.querySelector('.tk-text, .tk-mic')"), "the child: no Ask, no typing, no microphone, no question")
    g.goto(f"http://127.0.0.1:{port}/test/teacher.html?{Q}")
    g.wait_for_function("window.talk && window.talk.now && !window.talk.busy", timeout=20000)
    check(g.evaluate("asked") == 0 and g.evaluate("window.talk.local"), "Help me works with our own steps")
    dad()
    g.click("[data-on='1']")
    g.wait_for_function("window.asked === 1")
    check("Claude may ask for your permission now" in g.inner_text("#aon") and not g.evaluate("T.canAsk()"), "his tap brings the question to him, and it is not on yet")
    g.screenshot(path=f"{OUT}/dad_claude_ask.jpg", type="jpeg", quality=85)
    g.wait_for_timeout(26000)  # he reads it slowly
    g.evaluate("allow()")
    g.wait_for_function("/It works, and it is on now/.test(document.querySelector('#aon')?.textContent)", timeout=15000)
    check(g.evaluate("T.canAsk()") and lit() == "On", "he takes his time, says yes, and it works")
    g.screenshot(path=f"{OUT}/dad_claude_on.jpg", type="jpeg", quality=85)
    on = "/It works, and it is on now/.test(document.querySelector('#aon')?.textContent)"
    t = dad()
    check("Resting, because the page was opened again" in t and not g.evaluate("T.canAsk()") and g.evaluate("asked") == 0, "opened anew: the built-in help, and a small note for Dad")
    g.goto(f"http://127.0.0.1:{port}/test/teacher.html?{Q}")
    g.wait_for_function("window.talk && window.talk.now && !window.talk.busy", timeout=20000)
    check(g.evaluate("asked") == 0 and g.evaluate("window.talk.local"), "the child has our own steps and meets no question")
    dad()
    g.click("[data-on='1']")
    g.wait_for_function("window.asked === 1")
    g.evaluate("allow()")
    g.wait_for_function(on, timeout=15000)
    check("Did Claude ask for your permission again" in g.inner_text(".ai-page"), "his second On: he is asked once whether Claude asked again")
    g.screenshot(path=f"{OUT}/dad_claude_again.jpg", type="jpeg", quality=85)
    g.click("[data-stays='1']")
    t = dad()
    check(lit() == "On" and g.evaluate("T.canAsk()") and g.evaluate("asked") == 0, "it did not: from now on he is on by himself when the page opens")
    g.click("[data-on='0']")
    g.click("[data-on='1']")
    g.wait_for_function("window.asked === 1")
    g.evaluate("refuse()")
    g.wait_for_function("/It is off. Claude was not allowed/.test(document.querySelector('#aon')?.textContent)", timeout=15000)
    check(not g.evaluate("T.canAsk()") and g.locator("input[type=password]").count() == 0, "a refused call: off, in plain words")
    check("stays until you switch it on here" in dad().replace("It stays off until", "stays until") and not g.evaluate("T.canAsk()"), "and off it stays, also when the page is opened again, until Dad starts it anew")
    # the calm stop cuts a sound that is still ringing: measured at the way out to the speaker
    r = g.evaluate("""async () => { const S = await import('/js/audio.js'), to = AudioNode.prototype.connect; let ear = null;
      AudioNode.prototype.connect = function (d, ...a) { if (d instanceof AudioDestinationNode) { ear = this.context.createAnalyser(); to.call(this, ear); } return to.call(this, d, ...a); };
      S.startAudio(); AudioNode.prototype.connect = to; const wait = (ms) => new Promise((f) => setTimeout(f, ms)); await wait(300);
      const loud = () => { const b = new Float32Array(ear.fftSize); ear.getFloatTimeDomainData(b); return Math.max(...b.map(Math.abs)); };
      const top = async (ms) => { let m = 0; for (const t = performance.now(); performance.now() - t < ms; await wait(10)) m = Math.max(m, loud()); return m; };
      S.sfx('mega'); const before = await top(500); S.calmSound(true); await wait(120); S.sfx('burp', 2); S.sfx('yes', 2); const during = await top(500);
      S.calmSound(false); S.sfx('burp', 2); const after = await top(500); return [before, during, after]; }""")
    check(r[0] > 0.05 and r[1] < 0.001 and r[2] > 0.05, f"a calm stop is silent at once, and sounds come back after the talk: {[round(x, 4) for x in r]}")
    b.close()
print(f"{len(bad)} FAILED of {n}: {bad}" if bad else f"ALL PASS ({n} checks)")
sys.exit(1 if bad else 0)
