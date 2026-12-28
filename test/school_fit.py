"""Is anything cut off, too small to touch, or on top of something else? Plays real days at a screen size and measures every step.
usage: school_fit.py phone|small|ipad week/day [week/day ...]   (default: a sample of all grades. 2-13/1a is the week again after a missed test)"""
import sys, os, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from school_kid import Kid
CUT = """(() => { for (const a of document.getAnimations()) try { a.finish(); } catch {} const out = [], vw = innerWidth, vh = innerHeight, box = document.querySelector('.sc-card')?.getBoundingClientRect(); if (!box) return ['no card'];
  for (const e of document.querySelectorAll('.sc-card *, .sc-bub, .sc-top *')) { const r = e.getBoundingClientRect(); if (!r.width || (e.closest('svg') && e.tagName !== 'svg') || e.closest('.fly,.rays,.sunray,.conf,.treebox,.sc-lane,.tk-full')) continue;
    const c = e.closest('.sc-card') ? box : { left: 0, top: 0, right: vw, bottom: vh }; if (r.left < c.left - 3 || r.right > c.right + 3 || r.top < c.top - 3 || r.bottom > c.bottom + 3) out.push('cut ' + (e.className?.baseVal ?? e.className) + ' ' + (e.textContent || '').slice(0, 24)); }
  for (const b of document.querySelectorAll('.sc button')) { const w = b.offsetWidth, h = b.offsetHeight; if (w && (w < 46 || h < 46)) out.push(`small ${b.className} ${w}x${h}`); }
  for (const s of document.querySelectorAll('.sc-ask p, .pick, .sc-bub p, .words p, .words b')) if (s.scrollWidth > s.clientWidth + 4) out.push('wide ' + s.textContent.slice(0, 40));
  const pic = document.querySelector('.sc-pic:not(.none) .bd-svg')?.getBoundingClientRect(); if (pic && (pic.height < 70 || pic.width < 120)) out.push(`tiny picture ${Math.round(pic.width)}x${Math.round(pic.height)}`);
  const over = document.querySelector('.sc-foot.over'), ans = (over ? document.querySelector('.abox') : document.querySelector('.sc-ans')?.firstElementChild)?.getBoundingClientRect(), foot = document.querySelector('.sc-foot')?.firstElementChild?.getBoundingClientRect(); if (ans && foot && foot.width && ans.bottom > foot.top + 3 && ans.top < foot.bottom && ans.right > foot.left && ans.left < foot.right) out.push('answer under button');
  return [...new Set(out)].slice(0, 5); })()"""
STEP = """async () => { const p = K.pl; if (!p || p.dead) return { at: K.sch.school.at }; const pr = p.probe, live = pr && (p.answered || pr.done); const st = { at: K.sch.school.at, key: [p.at, p.askText, live ? pr.mode : '', p.foot.innerText].join('|'), gen: pr?.p?.gen || '', live: !!live, foot: p.foot.innerText }; return st; }"""
GO = """async () => { const p = K.pl; if (!p || p.dead) return; const pr = p.probe; if (pr && pr !== K.last && (p.answered || pr.done)) { K.last = pr; if (pr.mode === 'do') { pr.board.read = () => pr.want.any?.[0] ?? pr.want; pr.done(); } else { K.c = (K.c || 0) + 1; K.give(pr, K.c % 5 !== 2); } } else if (!p.answered) { const b = [...p.foot.querySelectorAll('.btn')].find((q) => q.textContent !== 'Talk to Blip'); if (b) b.click(); } await K.nap(); }"""
size = sys.argv[1] if len(sys.argv) > 1 else 'phone'
days = sys.argv[2:] or [f'{g}-{w:02d}/{d}' for g in range(6) for w, d in ((3 + g, 1), (11 + g, 2), (20 + g, 3), (29 + g, 5), (8 + g, 5), (25 + g, 1))]
k = Kid(size, pace=0.01); k.open(0); bad = {}; steps = 0
for q in days:
    wk, d = q.split('/'); again = d.endswith('a'); d = d.rstrip('a'); k.ev("async ([w, d, again]) => { await K.plan.load(+w[0]); const r = K.st.rec(K.sch.school.S, w); if (again) r.again = 1; else delete r.again; K.last = null; void K.sch.startDay(w, d).catch((e) => console.error('DAY ' + e.stack)); }", [wk, int(d), again]); seen = set(); t0 = time.time(); k.pg.wait_for_timeout(60)
    while time.time() - t0 < 60:
        s = k.ev(STEP)
        if not s['at'].startswith('day'): break
        if s['key'] not in seen and (s['live'] or s['foot']):
            seen.add(s['key']); steps += 1; k.pg.wait_for_timeout(90); c = k.ev(CUT)
            if c:
                name = f"{size}_{len(bad)}"; bad[f'{q} {s["key"][:70]} {s["gen"]}'] = c
                if len(bad) <= 14: k.shot(f'/tmp/fit_{name}.jpg')
        k.ev(GO); k.pg.wait_for_timeout(12)
    else: bad[q + ' never ended'] = [k.where()]
    k.ev("K.sch.home()")
print(size, len(days), 'days', steps, 'steps', len(bad), 'with trouble')
for b, c in bad.items(): print(' ', b.replace('\n', ' '), c)
print(k.errs[:5]); k.close(); sys.exit(1 if bad or k.errs else 0)
