"""Paper pages, checked in a real browser.
usage: paper.py weeks [seed] [week ...]   every week: nothing cut off, nothing tiny, enough to do, answers right
       paper.py pdf                       one week in each grade and all sheets to PDF and pictures (out/paper), and a ruler that is true
       paper.py open                      the preview: chips, print, and the way out when printing is blocked"""

import sys, os, subprocess, json, glob

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shot import serve, browser
from playwright.sync_api import sync_playwright
from PIL import Image

OUT = 'out/paper'
WEEKS = ['0-07', '0-28', '1-15', '2-13', '3-22', '4-18', '5-09', '5-28']
LOOK = r"""async ([id, seed]) => {
  const host = document.getElementById('host'),
    bad = [],
    say = (d, t) => bad.push(`${id} ${d}: ${t}`);
  host.replaceChildren();
  const pages = await P.weekPages(id, { host, seed }),
    PX = 96 / 72,
    sizes = {};
  let n = 0,
    sums = 0;
  if (pages.length !== (+id[0] > 1 ? 6 : 5)) say('all', pages.length + ' pages'); // from 2nd grade on there is a page of written work
  for (const p of pages) {
    const e = p.el,
      R = e.getBoundingClientRect(),
      main = e.querySelector('main'),
      M = main.getBoundingClientRect(),
      text = e.textContent;
    if (main.scrollHeight > main.clientHeight + 2) say(p.id, `too full by ${main.scrollHeight - main.clientHeight}px`);
    if (e.scrollHeight > e.clientHeight + 2) say(p.id, 'page too long');
    if (/answer is \d*\.\d|undefined|NaN|\[object|null/.test(text)) say(p.id, 'strange word: ' + /.{0,20}(undefined|NaN|\[object|null).{0,20}/.exec(text)[0]);
    if (/\u2014/.test(text)) say(p.id, 'long dash');
    for (const q of e.querySelectorAll('.pic svg > *, .p-q, .big, .ans, .opts, .bins, .p-draw, .kd, .tile, .idea, .life')) {
      const b = q.getBoundingClientRect();
      if (b.width && (b.right > M.right + 3 || b.left < M.left - 3) && (b.right > R.right - 30 || b.left < R.left + 30))
        say(p.id, `sticks out: ${q.className.baseVal ?? q.className} ${q.textContent.slice(0, 30)}`);
    }
    // no two problems on top of each other
    const its = [...e.querySelectorAll('.it, .idea, .cap')].map((q) => {
      const b = q.getBoundingClientRect();
      let r = b.right,
        m = b.bottom;
      q.querySelectorAll('.pic svg > *').forEach((z) => {
        const c = z.getBoundingClientRect();
        if (c.width) {
          r = Math.max(r, c.right);
          m = Math.max(m, c.bottom);
        }
      });
      return [b.left, b.top, r, m, q];
    });
    for (let i = 0; i < its.length; i++)
      for (let j = i + 1; j < its.length; j++) {
        const [a, b] = [its[i], its[j]];
        if (a[0] < b[2] - 4 && b[0] < a[2] - 4 && a[1] < b[3] - 4 && b[1] < a[3] - 4)
          say(p.id, `on top of each other: ${a[4].textContent.slice(0, 26)} / ${b[4].textContent.slice(0, 26)}`);
      }
    // the smallest letters, in printed points
    const walk = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
    for (let t = walk.nextNode(); t; t = walk.nextNode()) {
      const q = t.parentElement;
      if (!t.data.trim() || q.closest('style')) continue;
      let s = parseFloat(getComputedStyle(q).fontSize);
      if (q.closest('svg')) {
        const m = q.getScreenCTM?.();
        s *= m ? Math.hypot(m.a, m.b) : 1;
      }
      s /= PX;
      if (s < (p.id === 'key' ? 6.5 : 7.5)) {
        const k = `${p.id === 'key' ? 'key' : 'page'} in ${(q.closest('.it,.kd,.idea') || q).textContent
          .trim()
          .replace(/[\d,]+/g, '#')
          .slice(0, 34)}`;
        sizes[k] = Math.min(sizes[k] || 99, +s.toFixed(1));
      }
    }
    if (p.id === 'key') continue;
    const had = e.querySelectorAll('.it > .no').length;
    n += had;
    if (had !== p.key.length) say(p.id, `${had} problems but ${p.key.length} answers`);
    if (p.key.some((k) => !String(k.key).trim())) say(p.id, 'an empty answer');
    if (had < { d1: 2, d2: 2, d3: 2, d4: 1, d5: 6 }[p.id]) say(p.id, `only ${had} problems`);
    if (p.id === 'd4' && !e.querySelector('.puzzle .in > *')) say(p.id, 'no puzzle');
    // plain sums are done again here
    [...e.querySelectorAll('.it > .no')].forEach((no, i) => {
      const b = no.parentElement.querySelector('.big'),
        m = b && /^([\d,]+) ([+−×÷]) ([\d,]+) =$/.exec(b.textContent.trim());
      if (!m || b.querySelector('.fr, sup') || !p.key[i]) return;
      const [x, y] = [m[1], m[3]].map((v) => +v.replace(/,/g, '')),
        v = { '+': x + y, '−': x - y, '×': x * y, '÷': x / y }[m[2]],
        k = +String(p.key[i].key).replace(/,/g, '');
      sums++;
      if (Math.abs(v - k) > 1e-6 && !/R/.test(p.key[i].key)) say(p.id, `${b.textContent} is not ${p.key[i].key}`);
    });
    // every quick fact is a real fact, and the answer page has it right
    const said = [...pages.at(-1).el.querySelectorAll('.kf i')].map((q) => parseInt(q.nextSibling.textContent));
    e.querySelectorAll('.qf .p-grid span').forEach((q, i) => {
      const [x, op, y, , z] = q.textContent.replace(/^[a-z]/, '').trim().replace('−', '-').split(/\s+/);
      if (!/^\d+$/.test(x) || !/^\d+$/.test(y) || z) return;
      const v = { '+': +x + +y, '-': x - y, '×': x * y, '÷': x / y }[op];
      sums++;
      if (v !== said[i]) say(p.id, `fact ${q.textContent} is not ${said[i]}`);
      if (Math.max(x, y, v) > (/[×÷]/.test(op) ? 144 : 20)) say(p.id, `not a fact: ${q.textContent}`);
    });
  }
  return { bad, n, sums, sizes };
}"""


def png(pdf, tag, dpi=70):
    subprocess.run(['pdftoppm', '-r', str(dpi), '-png', pdf, f'/tmp/paper_{tag}'], check=True)
    return sorted(glob.glob(f'/tmp/paper_{tag}-*.png'))


def sheet(files, out, cols=3):
    im = [Image.open(f).convert('RGB') for f in files]
    w, h = im[0].size
    rows = -(-len(im) // cols)
    S = Image.new('RGB', (w * cols, h * rows), '#8894a8')
    for i, m in enumerate(im):
        S.paste(m.resize((w - 6, h - 6)), (i % cols * w + 3, i // cols * h + 3))
    S.save(out, quality=86)
    [os.remove(f) for f in files]


def go(g, url):
    g.goto(url)
    g.wait_for_function('window.done', timeout=40000)


how = sys.argv[1] if len(sys.argv) > 1 else 'weeks'
port = 8350 + os.getpid() % 90
serve(port)
B = f'http://127.0.0.1:{port}/test'
bad = []
os.makedirs(OUT, exist_ok=True)
with sync_playwright() as p:
    b = browser(p)
    ctx = b.new_context(viewport={'width': 1180, 'height': 820}, accept_downloads=True)
    g = ctx.new_page()
    g.on(
        'console',
        lambda m: (
            bad.append('console: ' + m.text[:200])
            if m.type in ('error', 'warning') and 'favicon' not in m.text and '404' not in m.text and 'sandbox' not in m.text
            else None
        ),
    )
    g.on('pageerror', lambda e: bad.append('page: ' + str(e)[:200]))
    if how == 'weeks':
        go(g, B + '/paper.html')
        seed = int(sys.argv[2]) if len(sys.argv) > 2 else 1
        n = sums = 0
        small = {}
        for w in sys.argv[3:] or [f'{q}-{i:02d}' for q in range(6) for i in range(1, 37)]:
            r = g.evaluate(LOOK, [w, seed])
            bad += r['bad']
            n += r['n']
            sums += r['sums']
            for k, v in r['sizes'].items():
                small.setdefault(k, (v, w))
                small[k] = min(small[k], (v, w))
        print(f'{n} problems on paper, {sums} plain sums done again')
        print('smallest letters (points):', json.dumps(dict(sorted(small.items(), key=lambda q: q[1])[:24])))
        bad += [f'tiny letters: {k} {v}' for k, v in small.items() if v[0] < (4.8 if k.startswith('key') else 5.6)]
    if how == 'pdf':
        for w in WEEKS:
            go(g, f'{B}/paper.html?week={w}')
            g.pdf(path=f'/tmp/w{w}.pdf', prefer_css_page_size=True, print_background=True)
            f = png(f'/tmp/w{w}.pdf', w)
            if len(f) != (6 if w[0] > '1' else 5):
                bad.append(f'{w}: {len(f)} sheets of paper')
            sheet(f, f'{OUT}/week_{w}.jpg')
        go(g, f'{B}/paper.html?sheet=ruler&g=3')
        g.pdf(path='/tmp/ruler.pdf', prefer_css_page_size=True, print_background=True)
        f = png('/tmp/ruler.pdf', 'ruler', 300)
        m = Image.open(f[0]).convert('L')
        print('ruler page in inches:', m.size[0] / 300, m.size[1] / 300)

        # the longest unbroken dark run in every row: the check line first, further down the edges of the 6 inch and 15 cm rulers
        def run(y):
            row = m.crop((0, y, m.size[0], y + 1)).tobytes()
            return max((len(q) for q in bytes(1 if v < 110 else 0 for v in row).split(b'\0')), default=0) / 300

        runs = [run(y) for y in range(360, 3300)]
        got = min((v for v in runs if v > 2), key=lambda v: abs(v - 3.37))
        six = [v for v in runs if 6.1 < v < 6.5]
        print('ruler edge', six[:1])
        print(f'the 3.37 inch line is {got:.3f} inches on paper')
        abs(got - 3.37) > 0.02 and bad.append('the ruler is not true')
        go(g, f'{B}/paper.html?sheet=facts,hundred,frames,lines,ruler,strips,clock,money,blocks,times,angles,grid,write&g=4')
        g.pdf(path='/tmp/sheets.pdf', prefer_css_page_size=True, print_background=True)
        sheet(png('/tmp/sheets.pdf', 'sheets', 60), f'{OUT}/sheets.jpg', 5)
    if how == 'open':
        go(g, B + '/paper_open.html')
        print('err', g.evaluate('window.err'))
        g.screenshot(path=f'{OUT}/preview.jpg', type='jpeg', quality=85)
        print(
            'starts at',
            g.evaluate("document.querySelector('.pu h2').textContent"),
            '| pages',
            g.evaluate("document.querySelectorAll('.pu .sheets .pp').length"),
        )
        g.pdf(path='/tmp/open.pdf', prefer_css_page_size=True, print_background=True)
        f = png('/tmp/open.pdf', 'open', 40)
        len(f) != 6 and bad.append(f'printing the preview gives {len(f)} sheets')
        sheet(f, '/tmp/open_print.jpg', 6)
        small = g.evaluate(
            "[...document.querySelectorAll('.pu button')].map((q) => [q.textContent, Math.round(q.getBoundingClientRect().height), Math.round(q.getBoundingClientRect().width)]).filter((q) => q[1] < 48 || q[2] < 48)"
        )
        small and bad.append(f'small buttons {small}')
        for c in ['Day 3', 'Pencil Power', 'Answers', 'Fact practice', 'Real ruler', 'Whole week']:
            g.click(f'.pu .puwhich button:has-text("{c}")')
            g.wait_for_function("document.querySelector('.pu .sheets .pp')")
            g.wait_for_timeout(150)
            print(c, g.evaluate("[...document.querySelectorAll('.pu .sheets .pp header b')].map((q) => q.textContent)"))
        t = g.evaluate("document.querySelector('.pu .sheets').textContent")
        g.click('.pu [data-do=again]')
        g.wait_for_timeout(1500)
        t == g.evaluate("document.querySelector('.pu .sheets').textContent") and bad.append('new numbers are the old ones')
        g.click('.pu [data-do=next]')
        g.wait_for_timeout(1500)
        print('next:', g.evaluate("document.querySelector('.pu h2').textContent"))
        g.click('.pu [data-do=close]')
        g.wait_for_timeout(200)
        g.evaluate("!!document.querySelector('.pu') || !window.closed2") and bad.append('it did not close')
        # inside a page that forbids printing
        g.set_content(
            f'<iframe id=f sandbox="allow-scripts allow-same-origin allow-downloads allow-popups" style="width:1100px;height:760px" src="{B}/paper_open.html?week=1-15&show=d1"></iframe>'
        )
        g.wait_for_timeout(800)
        fr = g.frames[1]
        fr.wait_for_function('window.done', timeout=30000)
        fr.evaluate('window.err') and bad.append('framed: ' + fr.evaluate('window.err'))
        fr.click('.pu [data-do=print]', timeout=8000)
        g.wait_for_timeout(1300)
        print('framed:', fr.evaluate("document.querySelector('.pu .putip').textContent"))
        'blocked' in fr.evaluate("document.querySelector('.pu .putip').textContent") or bad.append('no word about blocked printing')
        with g.expect_download() as d:
            fr.click('.pu [data-do=file]')
        d.value.save_as('/tmp/paper_file.html')
        print('file', d.value.suggested_filename, os.path.getsize('/tmp/paper_file.html'))
        g.screenshot(path=f'{OUT}/framed.jpg', type='jpeg', quality=85)
        q = ctx.new_page()
        q.goto('file:///tmp/paper_file.html')
        q.wait_for_timeout(400)
        q.pdf(path='/tmp/file.pdf', prefer_css_page_size=True, print_background=True)
        f = png('/tmp/file.pdf', 'file', 70)
        len(f) != 1 and bad.append(f'the file prints {len(f)} sheets')
        sheet(f, '/tmp/file_print.jpg', 1)
    b.close()
print('\n'.join(bad[:60]))
print(len(bad), 'troubles')
sys.exit(bool(bad))
