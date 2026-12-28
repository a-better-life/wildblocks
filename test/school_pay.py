"""What a day of school pays, what the end pages are called, and what grown-ups read. usage: school_pay.py"""
import sys
from school_kid import Kid
k = Kid('ipad', pace=0.02); k.open(2); bad = 0
def ok(name, v, *more):
    global bad
    bad += not v; print('ok  ' if v else 'BAD ', name, *more, flush=True)
def day(id, d, rate, end):
    k.ev("([id, d]) => { K.last = null; window.G0 = K.save.cur().gems; void K.sch.startDay(id, d); }", [id, d]); k.pg.wait_for_timeout(200)
    if k.ev("K.sch.school.at === 'need'"): k.ev("document.querySelector('#no').click()")  # a very low test offers an older idea first
    k.wait('!!(K.pl && !K.pl.dead)'); k.ev('(r) => { void K.play(r, () => (window.Q = ((window.Q || 7) * 48271) % 2147483647) / 2147483647); }', rate)
    k.wait(f"['{end}', 'passed', 'notyet', 'end'].includes(K.sch.school.at) && !!document.querySelector('.fin')"); k.pg.wait_for_timeout(300)
    return k.ev("() => ({ at: K.sch.school.at, title: document.querySelector('.fin h2').textContent, text: document.querySelector('.fin').innerText, got: K.save.cur().gems - G0, shown: +(document.querySelector('.haul')?.innerText.match(/\\+(\\d+)/)?.[1] ?? -1), n: +(document.querySelector('.nums b')?.textContent ?? 0) })")
r = day('2-01', 1, 1, 'end'); ok('a day pays 25 and 3 for every problem', r['got'] >= 25 + 3 * r['n'] and r['got'] == r['shown'], r['got'], 'gems for', r['n'], 'problems'); ok('it is called New Idea', r['title'] == 'New Idea: done!', r['title'])
r = day('2-01', 5, 0, 'notyet'); ok('a missed test shows the gems he earned', r['at'] == 'notyet' and r['got'] == r['shown'] >= 25, r['got'], r['shown'])
r = day('2-01', 1, 1, 'end'); ok('the second look has its own name', r['title'] == 'Another Way: done!', r['title'])
r = day('2-01', 5, 0, 'notyet'); ok('the second missed test: he goes on', 'still growing' in r['text'] and 'warm-ups' in r['text'] and k.ev("K.st.current(K.sch.school.S)") == '2-02', r['text'].replace('\n', ' ')[:130])
ok('nobody reads "failed"', 'fail' not in r['text'].lower())
r = day('2-02', 1, 1, 'end'); ok('the next day starts with a warm-up of the old idea', k.ev("K.pl.results.slice(0, 2).every((q) => q.week === '2-01' && q.part === 'warm')"))
page = lambda secs: k.ev("""async (n) => { const R = await import('/js/school/report.js'), S = K.sch.school.S, t = K.st.dayNo(), dow = K.st.dateOf(t).getDay(); S.time = {}; for (let i = 0; i < n; i++) S.time[t - dow + i] = 600; const e = document.createElement('div'); e.innerHTML = R.schoolSection(K.save.cur()); return e.textContent.replace(/\\s+/g, ' '); }""", secs)
for n, want in ((3, '3 of 5'), (5, '5 of 5'), (6, '5 of 5'), (7, '5 of 5')):
    t = page(n); ok(f'{n} days of school', want + 'school days this week' in t and f'{n} of 5school' not in t.replace(want, ''), t[t.find('school days this week') - 6:][:44])
ok('parents read "still growing"', 'Still growing: ' in page(3)); ok('no errors', not k.errs, k.errs[:3])
print('ALL PASS' if not bad else f'{bad} BAD'); k.close(); sys.exit(1 if bad else 0)
