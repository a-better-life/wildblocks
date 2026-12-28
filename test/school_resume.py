# school_resume.py: closes the page in the middle of a day, opens it again, and looks if the day goes on at the very same problem.
#   python3 test/school_resume.py [week ...]
import sys
from school_kid import Kid
weeks = sys.argv[1:] or ['2-14', '3-05']
NOW = """(() => { const p = K.pl, S = K.sch.school.S; if (!p || p.dead || !S.mid) return null;
  const live = p.probe && (p.answered || p.probe.done) ? 1 : 0;
  return { at: p.at, mid: S.mid.at, res: S.mid.res.length, ask: p.askText, live, seed: S.mid.seed, foot: p.foot.innerText }; })()"""
STEP = """(rate) => { const p = K.pl, pr = p.probe, b = [...p.foot.querySelectorAll('.btn')].find((q) => q.textContent !== 'Talk to Blip');
  if (pr && pr !== K.last && (p.answered || pr.done)) { K.last = pr; if (pr.mode === 'do') { pr.board.read = () => pr.want.any?.[0] ?? pr.want; pr.done(); } else K.give(pr, Math.random() < rate); } else if (b) b.click(); }"""
bad = 0
for wk in weeks:
    k = Kid('ipad', pace=0.02)
    k.open(int(wk[0]))
    g, w = wk.split('-')
    k.ev("([g,w]) => { const S = K.sch.school.S; for (let i = 1; i < +w; i++) K.st.testDone(S, g + '-' + String(i).padStart(2, '0'), { r: 9, n: 10, own: [5, 6] }, Date.now() - 9 * 864e5); K.save.saveNow?.(true); }", [g, w])
    for day in range(1, 6):
        k.ev("([id, d]) => { K.last = null; void K.sch.startDay(id, d); }", [wk, day])
        k.wait("!!(K.pl && !K.pl.dead && K.sch.school.S.mid)")
        for i in range(900):  # until three answers are in and a new problem waits
            s = k.ev(NOW)
            if s and s['res'] >= 3 and s['live'] and s['mid'] == s['at']: break
            k.ev(STEP, 0.8); k.pg.wait_for_timeout(25)
        before = k.ev(NOW)
        k.pg.reload(); k.pg.wait_for_function('window.ready', timeout=120000)
        k.pg.evaluate(open(__file__.replace('school_resume.py', 'school_kid.js')).read()); k.pg.evaluate('p => K.boot(p)', 0.02)
        k.ev("(id) => { void K.sch.open(() => {}, { start: true }); }", wk)
        k.wait("!!(K.pl && !K.pl.dead && K.pl.askText && K.sch.school.S.mid)")
        for i in range(200):
            after = k.ev(NOW)
            if after and after['live']: break
            k.pg.wait_for_timeout(25)
        same = all(before[q] == after[q] for q in ('at', 'res', 'ask', 'seed'))
        k.ev("() => { K.last = null; void K.play(0.95); }")
        k.wait("!/^day/.test(K.sch.school.at)")
        end = k.ev("([id, d]) => { const S = K.sch.school.S, r = S.wk[id]; return [K.sch.school.at, r.d, r.n, S.mid ? 1 : 0, document.querySelector('.nums b')?.textContent, document.querySelectorAll('.meter i').length]; }", [wk, day])
        ok = same and not end[3] and not k.errs and (day < 5 or end[5] == 10)
        bad += not ok
        print('ok ' if ok else 'BAD', wk, 'day', day, 'left at step', before['at'], 'with', before['res'], 'answers; back at', after['at'], after['res'], '| end', end, k.errs[:2], '' if same else (before, after), flush=True)
        k.errs.clear()
    k.close()
print('ALL OK' if not bad else f'{bad} BAD')
