"""A robot plays whole Field Trips. usage: school_trip.py 2-13 3-31 ...   Every monster has to ask a school question, and the answers have to reach the school."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from play import Game
g = Game(); g.new('TRIP'); g.level(12); bad = 0
for wk in sys.argv[1:] or ['2-13', '3-31']:
    g.js("""async (w) => { const st = await import('./js/school/state.js'), f = await import('./js/school/field.js'), pl = await import('./js/school/plan.js'), d = await import('./js/school/days.js'); await pl.load(+w[0]);
      const S = st.schoolOf(WB.cur()); st.pickGrade(S, +w[0]); window.S = S; window.back = undefined; window.sum = {}; window.odd = [];
      for (const q of pl.weeks(+w[0])) if (q.id < w) st.testDone(S, q.id, { r: 9, n: 10 }); window.n0 = Object.values(S.wk).reduce((a, q) => a + q.n, 0);
      f.start(w, (r) => { window.back = r; }); }""", wk)
    g.g.wait_for_timeout(700)
    g.js("Bot.acc=.85;Bot.think=1.2;Bot.key=null;Bot.wantV=null")
    shots = [0]
    t = 0
    while t < 420:
        t += g.run(8, stop="()=>window.back!==undefined||!!WB.ST.stageState()?.done")
        g.js("() => { for (const f of WB.FO.foes) { const p = f.p; if (p.school) { sum.school = (sum.school||0)+1; if (!p.txt[p.ans] || new Set(Object.values(p.txt)).size !== p.choices.length) odd.push(p.ask); } else sum.other = (sum.other||0)+1; } }")
        if shots[0] < 3 and g.js("!!document.querySelector('#ask .q')"): g.shot(f'out/school/trip_{wk}_{shots[0]}.jpg'); shots[0] += 1
        if g.js("window.back!==undefined||!!WB.ST.stageState()?.done"): break
    g.js("Bot.log=[]"); g.run(4, bot=False); g.g.wait_for_timeout(2200)
    r = g.js("() => ({ back: window.back, sum, odd: odd.slice(0, 3), counted: Object.values(S.wk).reduce((a, q) => a + q.n, 0) - n0, own: Object.keys(WB.getBrain()).filter(k => ['next','record','ease'].includes(k)), mode: WB.G.mode })")
    e = [x for x in g.err if '404' not in x]; g.err.clear()
    ok = r['back'] and r['back']['n'] > 5 and r['counted'] >= r['back']['n'] and not r['odd'] and not r['own'] and not e and r['sum'].get('school', 0) > 5
    bad += not ok
    print('OK ' if ok else 'BAD', wk, f'{t:.0f}s', r, e[:3], flush=True)
print('bad', bad); g.close(); sys.exit(1 if bad else 0)
