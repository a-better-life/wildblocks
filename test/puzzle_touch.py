"""A real finger solves a Monster Puzzle of every kind on the real lesson card: hint, wrong try, right answer.
usage: puzzle_touch.py ipad|phone|small [maker or week ...]   pictures go to /tmp/puz"""

import sys, os, json

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from school_kid import Kid

JS = r"""async () => {
  const B = await import('/js/school/boards.js'),
    A = await import('/js/school/ask.js'),
    F = await import('/js/school/rand.js'),
    P = await import('/js/school/puzzles.js');
  K.P = P;
  const end = (p) => p.steps.at(-1).b,
    rep = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  // the touches that solve a puzzle: 'key' is a tap, ['a', 'b', ...] one stroke over these pieces
  K.moves = (p) => {
    const b = p.b,
      e = end(p),
      a = p.ans;
    if (!b.hands) return [];
    if (b.k === 'walk') return [e.path.map(([i, j]) => `s${i}_${j}`)];
    if (b.k === 'pairs') return e.put.map((q) => q.map(([i, j]) => `c${i}_${j}`));
    if (b.k === 'fence') return e.boxes.map(([i, j, h, w]) => ['@' + i + '_' + j, '@' + (i + h - 1) + '_' + (j + w - 1)]);
    if (b.k === 'paint') return e.on.map(([i, j]) => `c${i}_${j}`);
    if (b.k === 'lines') return e.put.map((c, i) => (b.put?.[i] == null ? ['t' + c, 's' + i] : null)).filter(Boolean);
    if (b.k === 'slots') return e.put.map((c, i) => ['t' + c, 'b' + i]);
    if (b.k === 'logic') return [a.pick, a.pick2].filter(Boolean).flatMap((l, q) => l.flatMap((j, i) => [`c${q}_${i}_${j}`, `?c${q}_${i}_${j}`]));
    if (b.k === 'clues') return b.hands === 'pick' ? ['q' + a.on] : ['n' + a.ring, 'n' + a.ring];
    if (b.k === 'stack') return e.plan.flatMap((r, i) => r.flatMap((v, j) => rep(v, () => `f${i}_${j}`)));
    if (b.k === 'cells' && b.hands === 'spin')
      return b.g.flatMap((r, i) => r.flatMap((v, j) => (v === null ? rep(e.g[i][j], () => `c${i}_${j}`) : [])));
    if (b.k === 'bins') return a.on.map((i) => 'i' + i);
    if (b.k === 'grid') return ['@@' + a.x + '_' + a.y];
    return null;
  };
  K.puz = (gen, seed) => {
    const pl = K.pl;
    K.log = null;
    K.p = P.make(...gen, F.rng(seed));
    pl.week = {};
    void A.problem(pl, K.p, {})
      .then((r) => {
        K.log = r;
      })
      .catch((e) => {
        K.log = { err: String(e.stack || e) };
      });
  };
  K.at = (k) => {
    const svg = document.querySelector('.sc-pic > .bd svg'),
      m = svg.getScreenCTM(),
      on = (x, y) => [m.e + x * m.a, m.f + y * m.d],
      q = K.pl.bd.spec;
    if (k.startsWith('@@')) {
      const [x, y] = k.slice(2).split('_').map(Number),
        M = q.max,
        u = Math.min(560 / M, 340 / M);
      return on((640 - u * M) / 2 + 14 + x * u, 22 + u * M - y * u);
    }
    if (k[0] === '@') {
      const [i, j] = k.slice(1).split('_').map(Number),
        u = Math.min(80, 392 / q.r, 620 / q.c);
      return on((640 - u * q.c) / 2 + (j + 0.5) * u, 12 + (i + 0.5) * u);
    }
    const n = B.draw(q).nodes.find((z) => z.k === k);
    return n && on(n.x, n.y);
  };
  K.small = () => {
    const m = document.querySelector('.sc-pic > .bd svg').getScreenCTM(),
      l = B.draw(K.pl.bd.spec)
        .nodes.filter((n) => n.on && n.hit)
        .map((n) => 2 * Math.min(...n.hit) * m.a);
    return l.length ? Math.round(Math.min(...l)) : null;
  };
}"""
size, only = sys.argv[1] if len(sys.argv) > 1 else 'ipad', sys.argv[2:]
os.makedirs('/tmp/puz', exist_ok=True)
k = Kid(size, pace=0.03)
k.open(2)
cdp = k.ctx.new_cdp_session(k.pg)
bad = []


def finger(kind, x=0, y=0):
    cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [] if kind == 'touchEnd' else [{'x': x, 'y': y, 'id': 1}]})


def stroke(pts):
    finger('touchStart', *pts[0])
    for a, b in zip(pts, pts[1:]):
        for i in range(1, 5):
            finger('touchMove', a[0] + (b[0] - a[0]) * i / 4, a[1] + (b[1] - a[1]) * i / 4)
    finger('touchEnd')


def press(text):
    r = k.ev(
        "t => { const b = [...K.pl.foot.querySelectorAll('.btn')].find((q) => q.textContent === t), r = b?.getBoundingClientRect(); return r && [r.x + r.width / 2, r.y + r.height / 2]; }",
        text,
    )
    if r:
        stroke([r])
    return bool(r)


def until(js, ms=15000):
    k.pg.wait_for_function(js, timeout=ms)


k.ev("void K.sch.startDay('2-13', 1)")
k.pg.wait_for_timeout(300)
k.ev(JS)
k.ev("() => { K.pl.run = () => new Promise(() => {}); }")
names = k.ev("() => { const o = {}; for (const w of K.P.puzzleWeeks()) o[K.P.puzzleFor(w)[0]] ??= w; return o; }")


def play(week, tag):
    k.ev("w => K.puz(K.P.puzzleFor(w), 5)", week)
    until("!!(K.pl.answered || K.pl.probe?.done)")
    k.pg.wait_for_timeout(450)
    k.shot(f'/tmp/puz/{tag}_a.jpg')
    small = k.ev("K.small()")
    k.ev("K.pl.bulb.click()")
    k.pg.wait_for_timeout(500)
    k.ev("K.pl.unpeek()")
    k.pg.wait_for_timeout(200)
    m, mode = k.ev("[K.moves(K.p), K.p.mode]")
    if mode in ('fill', 'num'):
        k.ev("""() => { const p = K.p, pad = K.pl.pad, e = p.steps.at(-1).b, b = p.b; let l;
          if (p.mode === 'num') l = [p.ans];
          else if (p.ans.fill) l = p.ans.fill;
          else if (b.k === 'mix') l = b.ask.map((t) => e.is[t]);
          else if (b.k === 'tower') l = b.rows.flatMap((r, i) => r.map((v, j) => (v === null ? e.rows[i][j] : null)));
          else if (b.k === 'ring') l = [...b.corners.map((v, i) => (v === null ? e.corners[i] : null)), ...b.edges.map((v, i) => (v === null ? e.edges[i] : null))];
          else if (b.k === 'cells') l = b.g.flatMap((r, i) => r.map((v, j) => (v === null ? e.g[i][j] : null)));
          else if (b.k === 'chain') l = b.vals.map((v, i) => (v === null ? e.vals[i] : null));
          else { const A = [...b.rows, b.res], E = [...e.rows, e.res], 
              L = [...new Set(A.join('').match(/[A-Z]/g) || [])].sort();
            l = L.length ? L.map((c) => { const i = A.findIndex((t) => t.includes(c)); return E[i][A[i].indexOf(c)]; })
              : A.flatMap((t, i) => [...t].map((c, j) => (c === '_' ? E[i][j] : null))); }
          l.filter((v) => v !== null).forEach((v, i) => { if (p.mode === 'fill') K.pl.bd.focus(i); for (const c of String(v)) pad.press(c); }); }""")
        k.pg.wait_for_timeout(300)
        k.shot(f'/tmp/puz/{tag}_b.jpg')
        k.ev("K.pl.pad.press('go')")
    elif m is None:
        return 'looked at only', small
    else:
        for q in m:
            if isinstance(q, str) and q[0] == '?':
                if k.ev("([q, i, j]) => K.pl.bd.spec.put[q][i][j] === 1", [int(v) for v in q[2:].split('_')]):
                    continue
                q = q[1:]
            pts = [k.ev("i => K.at(i)", i) for i in ([q] if isinstance(q, str) else q)]
            if None in pts:
                return f'no piece {q}', small
            stroke(pts)
            k.pg.wait_for_timeout(90)
        k.pg.wait_for_timeout(450)
        k.shot(f'/tmp/puz/{tag}_b.jpg')
        if not press('Done'):
            return 'no Done button', small
    k.pg.wait_for_timeout(250)
    until("!!K.log || K.pl.foot.textContent.includes('Try again') || K.pl.foot.textContent.includes('Next')")
    log = k.ev("K.log")
    if not log or not log.get('ok'):
        return f"not taken: {k.ev('JSON.stringify([K.p.ans, K.pl.bd?.read()])')}", small
    return 'OK', small


for name in only or names:
    week = name if name[0].isdigit() else names[name]
    k.ev("() => { K.pl.waiting?.clear?.(); K.pl.answered = null; K.pl.probe = null; }")
    try:
        r, small = play(week, f'{size}_{name}')
    except Exception as e:
        r, small = 'STUCK ' + str(e)[:90] + str(k.where()), None
    if small and small < 47 and size != 'phone':
        r += f' SMALL {small}px'
    print(name, week, r, f'smallest touch {small}px' if small else '', flush=True)
    if not r.startswith(('OK', 'looked')) or 'SMALL' in r:
        bad.append(name)
print(k.errs[:5], 'bad:', bad)
k.close()
sys.exit(1 if bad else 0)
