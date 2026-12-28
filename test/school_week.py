"""A robot child does whole school weeks in the real browser. usage: school_week.py [rate ...]
rate 1.0: finishes in five days. Below that he takes at most two tests, then he goes on and the idea keeps growing in warm-ups."""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from school_kid import Kid
rates = [float(a) for a in sys.argv[1:]] or [1.0, 0.8, 0.4]
k = Kid('ipad', pace=0.01); bad = 0; seen = set()
for rate in rates:
    k.ev("async () => { const s = K.save; s.store.slots[0] = s.fresh('Sammy'); s.pickSlot(0); }")
    k.open(2)
    k.ev("""(seed) => { let a = seed; window.R = () => (a = (a * 48271) % 2147483647) / 2147483647; window.path = [];
      const S = K.sch.school.S; for (let i = 1; i < 13; i++) K.st.testDone(S, '2-' + String(i).padStart(2, '0'), { r: 9, n: 10 }, Date.now() - 5 * 864e5); K.sch.home(); }""", int(rate * 100) + 7)
    days, start = 0, k.ev("K.st.current(K.sch.school.S)")
    while days < 22:
        cur = k.ev("K.st.current(K.sch.school.S)")
        if cur != start: break
        d = k.ev("w => Math.min(5, K.st.peek(K.sch.school.S, w).d)", start)
        k.ev("([w, d]) => { void K.sch.startDay(w, d).catch((e) => console.error('DAY ' + e.stack)); }", [start, d]); k.pg.wait_for_timeout(40)
        at = k.ev("K.sch.school.at")
        if at == 'need': seen.add('need'); k.ev("document.querySelector('#ok').click()"); k.pg.wait_for_timeout(40)
        k.ev("(r) => void K.play(r, R)", rate); k.wait("/^(end|passed|notyet|home)$/.test(K.sch.school.at)", 90000)
        at = k.ev("K.sch.school.at"); seen.add(at); days += 1
        k.ev("([d, at]) => path.push(d + ':' + at)", [d, at])
        if at == 'notyet': k.ev("document.querySelector('#ok').click()"); k.pg.wait_for_timeout(60); k.ev("(r) => void K.play(r, R)", rate); k.wait("!K.pl || K.sch.school.at !== 'reteach' || K.pl.results.length > 0", 90000); k.pg.wait_for_timeout(120)
        k.ev("K.sch.home()"); k.idle(0.2)
    w = k.ev("w => K.st.peek(K.sch.school.S, w)", start); tests = k.ev("K.sch.school.S.tests.filter(t => t.kind === 'boss' && t.id === '%s').length" % start); path = k.ev("path.join(' ')")
    text = k.ev("document.body.innerText")
    went_on = k.ev("K.st.current(K.sch.school.S)") != start; ok = not k.errs and went_on and tests <= 2 and (w['s'] >= 2 or w.get('grow') == 5) and (rate < 1 or days == 5 and w['s'] == 2)
    bad += not ok; print('OK ' if ok else 'BAD', f'right {int(rate*100)}%: {days} days, {tests} tests, best {w.get("sc")}, week', 'passed' if w['s'] >= 2 else 'still growing, he went on', '|', path, k.errs[:3], flush=True); k.errs.clear()
print('seen', sorted(seen), 'bad', bad); k.close(); sys.exit(1 if bad else 0)
