"""Nothing may jump when a button comes or goes. Asks one problem of every maker, answers it right and wrong, and measures if the picture,
the question or the answer box moved. usage: school_still.py [ipad|small|phone] [maker ...]"""
import sys
from school_kid import Kid
size, only = sys.argv[1] if len(sys.argv) > 1 else 'ipad', sys.argv[2:]
SETUP = """async () => {
  const { Player } = await import('/js/school/player.js'), A = await import('/js/school/ask.js'), F = await import('/js/school/rand.js');
  const frames = async (n) => { for (let i = 0; i < n; i++) await new Promise((r) => requestAnimationFrame(r)); };
  const rest = () => { for (const a of document.getAnimations()) try { a.finish(); } catch {} };
  const rect = (e) => { if (!e || !e.offsetWidth) return null; const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, r.width]; };
  const look = async (ms = 480) => { await frames(3); rest(); await new Promise((r) => setTimeout(r, ms)); rest(); await frames(1); const pl = window.P, m = pl.bd && pl.pic.querySelector(':scope > .bd svg')?.getScreenCTM();
    return { board: m && [m.e, m.f, m.a * 100], ask: rect(pl.ask.querySelector('p')), box: rect(pl.ans.querySelector('.abox')), side: !!pl.side, k: pl.bd && JSON.stringify(pl.bd.spec), foot: pl.foot.innerText }; };
  const far = (a, b) => ['board', 'ask', 'box'].filter((q) => a[q] && b[q] && a[q].some((v, i) => Math.abs(v - b[q][i]) > 3)).map((q) => q + ' ' + a[q].map((v, i) => Math.round(b[q][i] - v)).join('/'));
  const host = document.querySelector('.sc').parentElement, until = async (f) => { for (let i = 0; i < 400; i++) { if (f()) return true; await new Promise((r) => setTimeout(r, 10)); } return false; };
  window.STILL = async (name, args, right) => {
    window.P?.quit();
    const p = K.gen.make(name, args, F.rng(11)), pl = (window.P = K.sch.school.pl = new Player(host, { room: K.sch.school.room, week: { id: '2-14', week: 14 } }));
    void pl.play({ t: 'ask', p, help: 0, part: 'solo', week: '2-14' }, {}).catch(() => {});
    if (!(await until(() => pl.probe && (pl.answered || pl.probe.done)))) return ['never ready'];
    const a = await look();
    K.give(pl.probe, right);
    const b = await look(right ? 480 : 0), out = right || (a.k === b.k && !b.side) ? far(a, b) : [];
    if (right) return out;
    if (!(await until(() => /Try again/.test(pl.foot.innerText)))) return [];
    const c = await look();
    if (!c.side && c.k === a.k) out.push(...far(a, c).map((q) => 'help: ' + q)); // another picture may take another place
    return out;
  }; }"""
k = Kid(size, pace=0.03); k.open(2); k.ev("void K.sch.startDay('2-14', 1)"); k.wait("!!K.pl?.card"); k.ev("K.pl.quit()"); k.ev(SETUP)
# one maker for every kind of board with every kind of answer
ALL = """async () => { const F = await import('/js/school/rand.js'), seen = {}; for (const n of Object.keys(K.gen.GENS)) { try { const p = K.gen.make(n, K.gen.GENS[n].ex?.[0] || {}, F.rng(11)); p.mode === 'fill' || (seen[[p.mode, p.b?.k, p.b?.hands, !!p.fit].join()] ||= n); } catch {} } return Object.values(seen); }"""
names = only or k.ev(ALL); bad = 0
for n in names:
    args = k.ev("(n) => K.gen.GENS[n].ex?.[0] || {}", n)
    for right in (True, False):
        r = k.ev("([n, a, r]) => STILL(n, a, r)", [n, args, right])
        if r: bad += 1; print(n, 'right' if right else 'wrong', r, flush=True)
print(size, len(names), 'makers,', bad, 'moved', k.errs[:3]); k.close(); sys.exit(1 if bad else 0)
