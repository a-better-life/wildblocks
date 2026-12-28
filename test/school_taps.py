"""A finger that comes late must never count. Lets title pages turn by themselves and taps, with real touches, right where the button was,
0.1 to 1.5 seconds later, on six kinds of pages. Then taps an untouched "Done", and the place where he skipped the praise.
usage: school_taps.py [ipad|small|phone]"""
import sys, time
from school_kid import Kid
size = sys.argv[1] if len(sys.argv) > 1 else 'ipad'
WAITS = [0.1, 0.25, 0.4, 0.6, 0.8, 1.0, 1.25, 1.5]
PAGES = {  # what waits behind the title page: [step, maker, arguments]
    'touch and Done': ['ask', 'split_num', {}], 'keys': ['ask', 'add_fact', {}], 'choices': ['ask', 'compare_nums', {}], 'boxes': ['ask', 'column_add', {'digits': 2}],
    'a talk with Next': ['say', None, None], 'hands on': ['do', None, None]}
SETUP = """async () => {
  const { Player } = await import('/js/school/player.js'), F = await import('/js/school/rand.js'), host = document.querySelector('.sc').parentElement;
  window.TURN = (name, [t, gen, args], gate) => {
    window.P?.quit();
    const pl = (window.P = K.sch.school.pl = new Player(host, { room: K.sch.school.room, week: { id: '2-14', week: 14, title: 'Taps' } })), was = pl.taps.turned;
    Object.assign(window, { turns: 0, turnAt: 0, spot: null, OVER: null, touchAt: 0 });
    pl.taps.turned = () => { window.turns++; window.turnAt = performance.now(); was(); };
    const left = pl.taps.left; pl.taps.left = (b) => { const r = b.getBoundingClientRect(); window.spot = [r.x + r.width / 2, r.y + r.height / 2]; left(b); };
    const q = () => K.gen.make(gen, args, F.rng(5)), lay = { k: 'bond', w: 5, a: 2, b: 3 };
    const step = t === 'ask' ? { t, p: q(), week: '2-14', help: 0, quiet: true } : t === 'say' ? { t, say: 'Look at this one.' } : { t, say: 'Make it six.', do: { ask: 'Put 6 in the frame.', want: { n: 6 } }, b: { k: 'tens', n: 4, hands: 'fill' } };
    pl.run({ steps: [{ ...gate }, step, { t: 'say', say: 'The end.' }], r: F.rng(1), seen: new Set() }).then((r) => { window.OVER = r; });
  };
  addEventListener('pointerdown', () => { window.touchAt = performance.now(); }, true); }"""
STATE = "() => { const p = P, b = p.bd; return { at: p.at, n: p.results.length, val: p.pad?.value ?? null, fill: JSON.stringify(b?.spec.fill || ''), over: !!window.OVER }; }"
k = Kid(size, pace=0.05); k.open(2); k.ev("void K.sch.startDay('2-14', 1)"); k.wait('!!K.pl?.card'); k.ev('K.pl.quit()'); k.ev(SETUP)
cdp = k.ctx.new_cdp_session(k.pg); bad = 0; done = 0
def tap(p):
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': p[0], 'y': p[1], 'id': 1}]}); cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
def after(s):  # waits until this long after the page turned
    k.pg.evaluate("(s) => new Promise((r) => { const go = () => (performance.now() - turnAt >= s * 1000 - 12 ? r() : requestAnimationFrame(go)); go(); })", s)
def fail(*a):
    global bad
    bad += 1; print('BAD', *a, flush=True)
for name, page in PAGES.items():
    for gate in ({'t': 'gate', 'part': 'boss', 'say': 'boss'}, {'t': 'build', 'say': 'Let us build.'}):
        for s in WAITS:
            k.ev('([n, p, g]) => TURN(n, p, g)', [name, page, gate]); k.wait('turns === 2 && !!spot', 15000); spot = k.ev('spot'); a0 = k.ev(STATE)
            after(s); tap(spot); k.pg.wait_for_timeout(130); a, late = k.ev(STATE), k.ev('Math.round(touchAt - turnAt)'); done += 1
            if a != a0: fail(name, gate['t'], f'{s} s (really {late} ms): the late tap did something', a0, a)
    # and a tap that is meant for the page works
    k.ev('([n, p, g]) => TURN(n, p, g)', [name, page, {'t': 'gate', 'part': 'boss', 'say': 'boss'}]); k.wait('turns === 2 && !!spot', 15000); after(1.7)
    to = k.ev("""() => { const e = P.ans.querySelector('.key:not(.k-go):not(.k-back), .pick') || P.foot.querySelector('.btn'), r = e?.getBoundingClientRect(); return r && [r.x + r.width / 2, r.y + r.height / 2]; }""")
    b0 = k.ev(STATE)
    if name == 'touch and Done':
        tap(to); k.pg.wait_for_timeout(300)
        if k.ev(STATE) != b0: fail('Done on an untouched picture counts')
        thing = k.ev("() => { const r = P.pic.querySelector('.bn.act').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }")
        tap(thing); k.pg.wait_for_timeout(700); tap(to); k.pg.wait_for_timeout(900)
        if k.ev('P.results.length') != 1: fail('after a touch, Done does not count')
    elif to:
        tap(to); k.pg.wait_for_timeout(500)
        if k.ev(STATE) == b0: fail(name, 'a real tap is not heard')
    print('looked at', name, flush=True)
print(size, done, 'late taps,', bad, 'counted', k.errs[:3]); k.close(); sys.exit(1 if bad else 0)
