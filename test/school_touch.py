"""A real finger on the real board, in the real class: first a wrong try (is the help shown?), then the answer, then Done.
usage: school_touch.py phone|small|ipad [maker ...]   pictures go to /tmp/touch"""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from school_kid import Kid
MAKERS = {'sort_things': {}, 'odd_one': {}, 'bins_count': {}, 'make_same': {}, 'match_more': {}, 'cut_pick': {}, 'cut_ways': {}, 'mirror_half': {}, 'perimeter': {}, 'quick_look': {},
          'shape_pick': {}, 'compare_blocks': {}, 'fill_ten': {}, 'compare_sign': {}, 'column_add': {}, 'column_sub': {}, 'coins': {}}
JS = """async () => {
  const B = await import('/js/school/boards.js'), A = await import('/js/school/ask.js'), F = await import('/js/school/rand.js');
  const rep = (n, id) => Array(Math.max(0, n)).fill(id), COIN = { dollar: 100, half: 50, quarter: 25, dime: 10, nickel: 5, penny: 1 };
  // the touches that finish a picture: 'id' is a tap, ['id', 'to'] a drag
  K.moves = (p) => { const b = p.b, a = p.ans?.any ? p.ans.any[0] : p.ans; if (!b?.hands) return null;
    if (b.k === 'bins') return b.hands === 'sort' ? a.put.map((v, i) => ['i' + i, 'b' + v]) : a.on.map((i) => 'i' + i);
    if (b.k === 'match') return a.b > b.b.n ? rep(a.b - b.b.n, 'more') : rep(b.b.n - a.b, 'b0');
    if (b.k === 'cut') return b.hands === 'pick' ? a.on.map((i) => 'w' + i) : [...rep(a.r - 1, 'r+'), ...rep(a.c - 1, 'c+')];
    if (b.k === 'mirror') return b.cells.map(([x, y]) => `q${2 * b.w - 1 - x},${y}`);
    if (b.k === 'blocks' && b.hands === 'sign') return ['sign:' + a.sign];
    if (b.k === 'tens' && b.hands === 'fill') return Array.from({ length: a.n - b.n }, (_, i) => 'c' + (b.n + i));
    if (b.k === 'eq' && b.hands === 'tiles') return a.fill.map((v) => 't' + b.tiles.indexOf(v));
    if (b.k === 'shapes' && b.hands === 'pick') return a.on.map((i) => 's' + i);
    return null; };
  K.one = async (name, args, seed) => { const pl = K.pl; K.log = null; K.p = K.gen.make(name, args, F.rng(seed)); pl.week = pl.week || {}; K.done = false; void A.problem(pl, K.p, {}).then((r) => { K.log = r; }).catch((e) => { K.log = { err: String(e.stack || e) }; }); };
  K.at = (id) => { const n = B.draw(K.pl.bd.spec).nodes.find((q) => (q.id ?? q.k) === id) || B.draw(K.pl.bd.spec).nodes.find((q) => q.k === id), e = n && [...document.querySelectorAll('.sc-pic > .bd .bn')].find((q) => q.dataset.k === n.k); if (!e) return null; const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, r.width, r.height]; };
}"""
OK = "(() => { const p = K.pl; return { wait: !!(p.answered || p.probe?.done) && !p.foot.querySelector('.soft'), side: !!p.side, foot: [...p.foot.querySelectorAll('.btn')].map((b) => b.textContent), log: K.log, tag: document.querySelector('.sc-tag')?.textContent }; })()"
size, only = sys.argv[1] if len(sys.argv) > 1 else 'ipad', sys.argv[2:]
os.makedirs('/tmp/touch', exist_ok=True)
k = Kid(size, pace=0.03); k.open(2); cdp = k.ctx.new_cdp_session(k.pg); bad = []
def finger(kind, x=0, y=0): cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [] if kind == 'touchEnd' else [{'x': x, 'y': y, 'id': 1}]})
def tap(x, y): finger('touchStart', x, y); finger('touchEnd')
def drag(a, b):
    finger('touchStart', *a)
    for i in range(1, 7): finger('touchMove', a[0] + (b[0] - a[0]) * i / 6, a[1] + (b[1] - a[1]) * i / 6)
    finger('touchEnd')
def press(text):
    r = k.ev("t => { const b = [...K.pl.foot.querySelectorAll('.btn')].find((q) => q.textContent === t), r = b?.getBoundingClientRect(); return r && [r.x + r.width / 2, r.y + r.height / 2]; }", text)
    if r: tap(*r)
    return bool(r)
def until(js, ms=20000): k.pg.wait_for_function(js, timeout=ms)
k.ev("void K.sch.startDay('2-13', 1)"); k.pg.wait_for_timeout(300); k.ev(JS)
# the class is on, but this test decides what is on the board
k.ev("() => { const pl = K.pl; pl.run = () => new Promise(() => {}); }")
def fill(tag):
    # written sums: ones in every box, then the real digits
    k.ev("() => { const p = K.pl.pad; for (let i = 0; i < 14 && !p.ready; i++) p.press('1'); p.press('go'); }"); until("K.pl.foot.textContent.includes('Try again') || !!K.log"); k.pg.wait_for_timeout(500); side = k.ev("!!K.pl.side"); k.shot(f'/tmp/touch/{tag}_b.jpg')
    if k.ev("!!K.log"): return 'ones are right here'
    press('Try again'); k.pg.wait_for_timeout(900); k.shot(f'/tmp/touch/{tag}_c.jpg')
    return 'OK' + ('' if side else ', but no picture with the help')
def play(name, args, seed):
    k.ev("([n, a, s]) => K.one(n, a, s)", [name, args, seed]); until("!!(K.pl.answered || K.pl.probe?.done)"); k.pg.wait_for_timeout(500); tag = f'{size}_{name}'
    k.shot(f'/tmp/touch/{tag}_a.jpg'); m = k.ev("K.moves(K.p)")
    if k.ev("K.p.mode === 'fill'"): return fill(tag)
    if m is None: return 'looked at only'
    if m == []: return 'nothing to do'
    if not press('Done'): return 'no Done button'
    until("K.pl.foot.textContent.includes('Try again') || !!K.log"); k.pg.wait_for_timeout(500); side = k.ev("!!K.pl.side"); k.shot(f'/tmp/touch/{tag}_b.jpg')
    if k.ev("!!K.log"): return 'an untouched picture counts as right'
    press('Try again'); until("K.pl.foot.textContent === 'Done'"); k.pg.wait_for_timeout(500)
    for q in m:
        ids = [q] if isinstance(q, str) else q; pts = [k.ev("i => K.at(i)", i) for i in ids]
        if None in pts: return f'no piece {ids}'
        tap(*pts[0][:2]) if len(pts) == 1 else drag(pts[0][:2], pts[1][:2]); k.pg.wait_for_timeout(560)
    k.shot(f'/tmp/touch/{tag}_c.jpg'); press('Done'); k.pg.wait_for_timeout(300); until("!!K.log || K.pl.foot.textContent.includes('Try again') || K.pl.foot.textContent.includes('Next')"); log = k.ev("K.log")
    if not log or not log.get('ok'): return f"the right answer was not taken: {k.ev('JSON.stringify([K.p.ans, K.pl.bd?.read()])')}"
    return 'OK' + ('' if side else ', but no picture with the help')
for name in only or MAKERS:
    ex = k.ev("n => K.gen.GENS[n]?.ex", name)
    if not ex: print(name, 'no such maker'); continue
    for i, args in enumerate(ex[:3]):
        k.ev("() => { K.pl.waiting?.clear?.(); K.pl.answered = null; K.pl.probe = null; }")
        try: r = play(name, args, 5 + i)
        except Exception as e: r = 'STUCK ' + str(e)[:80] + str(k.where())
        print(name, json.dumps(args), r, flush=True)
        if not r.startswith(('OK', 'looked', 'nothing')): bad.append(name)
print(k.errs[:5], 'bad:', bad); k.close(); sys.exit(1 if bad else 0)
