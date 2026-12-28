// The help without AI, for every problem maker there is. This file does its own sums and reads the drawn pictures, so it does not lean on path.js.
//   node test/teacher-path.mjs [maker ...]   with names it prints their help, step by step
import * as gen from '../js/school/gen.js';
import * as boards from '../js/school/boards.js';
import { helpPath, walkPath } from '../js/teacher/path.js';
import { gapIn } from '../js/teacher/look.js';
import { claims, evaluate } from '../js/teacher/reader.js';
import { screenReply } from '../js/teacher/safety.js';
import { boardErrors, useBoards } from '../js/teacher/verify.js';

useBoards(boards);
export const seeded = (a) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' '),
  TENS = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
// Every number a person would read in a text: 1,520 and 3 1/2 and 7:30 and "forty-two".
function numbersIn(t) {
  const out = new Set(),
    s = String(t)
      .toLowerCase()
      .replace(/(\d),(?=\d{3}\b)/g, '$1');
  for (const m of s.matchAll(/\d+ \d+\/\d+|\d+\/\d+|\d+:\d\d|\d*\.\d+|\d+/g)) out.add(m[0]);
  const w = s.match(/[a-z]+/g) || [];
  w.forEach((x, i) => {
    if (/^(hundred|thousand|halves|half|quarters?|\w+(?:ths?|rds?))$/.test(w[i + 1] || '')) return; // "six hundred" and "two thirds" are other numbers
    const one = ONES.indexOf(w[i + 1]);
    if (TENS[x]) out.add(String(TENS[x] + (one > 0 && one < 10 ? one : 0)));
    else if (ONES.indexOf(x) > 1 && !(TENS[w[i - 1]] && ONES.indexOf(x) < 10)) out.add(String(ONES.indexOf(x)));
  });
  return out;
}
const visible = (b) => (b ? [...boards.still(b).matchAll(/<text[^>]*>([\s\S]*?)<\/text>/g)].map((m) => m[1].replace(/<[^>]+>/g, '')).join(' | ') : '');
const amount = (v) => {
  const m = /^\$?(\d+) (\d+)\/(\d+)$|^(\d+)\/(\d+)$/.exec(String(v));
  return m ? (m[3] ? +m[1] + m[2] / m[3] : m[4] / m[5]) : Number(String(v).replace(/[$¢,]/g, ''));
};
// The numbers along a line, a ruler or a clock are its scale, and the 10 over a column of a place value chart is only its name.
// What is put on it (marks, hops, a title) does count.
function seenOn(b) {
  if (!b || b.k === 'place') return '';
  if (/^(eq|fbar|fcircle)$/.test(b.k)) return [b.t, ...(b.lines || []), b.cap, b.title].filter(Boolean).join(' | '); // a drawn fraction is three separate texts
  if (!/^(line|ruler|chart|clock|graph|grid|scale|angle)$/.test(b.k)) return visible(b);
  const { marks, hops, pin, cap, title, mark, len, size, h, m, dig, at, vals } = b;
  return JSON.stringify([
    (marks || []).map((x) => x?.v ?? x),
    (hops || []).map((x) => x.at(-1)),
    pin,
    cap,
    title,
    mark,
    size,
    dig ? `${h}:${m}` : null,
    at,
    vals,
  ]);
}
const has = (t, w) => new RegExp(`(?<!\\w)${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?!\\w)`, 'i').test(t);
// Is his own answer said, written or drawn anywhere in the turns about his own problem?
function told(p, b) {
  const words = [b.say, b.ask.text, ...(b.ask.opts || []), b.head].filter(Boolean).join(' . '),
    drawn = seenOn(b.board),
    before = `${p.ask} ${p.say} ${visible(p.b)} ${seenOn(p.b)}`,
    last = p.steps.at(-1);
  if (p.steps.length > 1 && last.b && JSON.stringify(last.b) === JSON.stringify(b.board) && JSON.stringify(last.b) !== JSON.stringify(p.b))
    return 'the last picture';
  if (p.ans && typeof p.ans === 'object') {
    if (b.board && p.b && b.board.k === p.b.k && JSON.stringify(b.board) !== JSON.stringify(p.b)) {
      try {
        if (boards.fits(boards.read(b.board), p.ans)) return 'the finished work on the board';
      } catch {}
    }
    return '';
  }
  const c = b.board || {},
    things =
      { groups: [c.g, c.s, c.left], array: c.hide ? [] : [c.r, c.c, c.r * c.c], pic: (c.sets || []).map((x) => x.n), tens: [c.n], cubes: [c.l * c.w * c.h] }[
        c.k
      ] || [];
  if (JSON.stringify(c) !== JSON.stringify(p.b || {}) && things.some((v) => v > 1 && v === amount(p.ans) && !numbersIn(before).has(String(v))))
    return 'things he can count on the picture';
  const label = (p.opts || []).find((o) => o.v === p.ans)?.t || String(p.ans);
  if (!/\d/.test(label)) return p.opts?.every((o) => o.b) || label.length < 2 || has(before, label) || !has(words, label) ? '' : `the words "${label}"`;
  const want = amount(p.ans),
    clock = /:/.test(label),
    hit = (t) => [...numbersIn(t)].some((n) => (clock || /:/.test(n) ? n === label : amount(n) === want));
  return hit(before) ? '' : hit(words) ? 'in words' : hit(drawn) ? 'on the picture' : '';
}
// The sum under a number question, done here with plain arithmetic.
function sumOf(e) {
  const m = /^([\d.]+) ([+\-−×÷]) ([\d.]+|\?|□)(?: = ([\d.]+))?$/.exec(
    e
      .replace(/,/g, '')
      .replace(/plus/, '+')
      .replace(/minus|take away/, '-')
      .replace(/times|x/, '×')
      .replace(/divided by/, '÷'),
  );
  if (!m) return null;
  const [a, op, b, r] = [+m[1], m[2], +m[3], +m[4]];
  if (m[4]) return { '+': r - a, '-': a - r, '−': a - r, '×': r / a, '÷': a / r }[op];
  return { '+': a + b, '-': a - b, '−': a - b, '×': a * b, '÷': a / b }[op];
}
// The small questions about a picture, answered here by reading the picture's own numbers once more, in another way than look.js does.
const nth = (n, i) => +([...String(n)].reverse()[i] ?? 0);
const plainN = (t) => +t.replace(/,/g, '');
const READ = [
  [/^How many long tens (?:do you see|are in the first row)\?$/, (b) => (b.rows ? nth(b.rows[0], 1) : b.n != null ? nth(b.n, 1) : b.t)],
  [/^How many little ones/, (b) => (b.n != null ? nth(b.n, 0) : b.o)],
  [/^How many flat hundreds/, (b) => (b.n != null ? nth(b.n, 2) : b.h)],
  [/^How many rows (?:of blocks |of numbers )?do you see/, (b) => (b.k === 'array' ? b.r : b.rows.length)],
  [/^How many are in each row/, (b) => b.c],
  [/^How many are in each one/, (b) => b.s],
  [/^How many boxes (?:in the first frame )?are empty/, (b) => 10 - Math.min(10, b.n)],
  [/^How many boxes are in one frame/, () => 10],
  [/^How many boxes is it cut into/, (b) => b.rows.length * b.cols.length],
  [/^Which number stands on the left side/, (b) => +b.rows[0]],
  [/^How many dots wait outside/, (b) => b.loose],
  [/^How many dots (?:do you see|are in the frame)/, (b) => (b.k === 'dots' ? b.parts.reduce((x, y) => x + y, 0) : b.n)],
  [/^On which number does the first hop start/, (b) => +b.hops[0][0]],
  [/^How many hops do you see/, (b) => b.hops.length],
  [/^How many places are marked/, (b) => b.marks.filter((x) => x != null).length],
  [/^Which number is at the very (left|right) of the line/, (b, m) => +(m[1] === 'left' ? b.from : b.to)],
  [/^How many parts (?:does the bar have|of the same size)/, (b) => (b.type === 'equal' ? b.g : b.parts.length)],
  [/^How much is in each part/, (b) => +b.each],
  [/^Which number is in the first part/, (b) => +b.parts[0]],
  [/^Which number is the whole/, (b) => +b.whole],
  [/^How many shapes do you see|^How many things do you see|^How many cards do you see|^How many jugs do you see/, (b) => b.list.length],
  [/^How many equal parts/, (b) => b.bars[0].d],
  [/^How many parts (?:of the first bar )?are colored/, (b) => b.bars[0].n],
  [/^How many pieces is .* cut into/, (b) => b.list[0].d],
  [/^How many pieces of .* are colored/, (b) => b.list[0].n],
  [/^Which digit is in the (ones|tens) place(?: of ([\d,]+))?\?$/, (b, m) => nth(m[2] ? plainN(m[2]) : b.n, m[1] === 'ones' ? 0 : 1)],
  [/^How many digits does the number have/, (b) => String(b.n).length],
  [/^Which number is first in the top row/, (b) => +b.rows[0][0]],
  [/^How tall is the bar for (.+)\?$/, (b, m) => b.vals[b.cats.indexOf(m[1])]],
  [/^How many bars do you see/, (b) => b.cats.length],
  [/^How many X's do you see/, (b) => (visible(b), b.pts.length)],
  [/^How many (quarters|dimes|nickels|pennies) do you see/, (b, m) => b[m[1][0]]],
  [/^Which number is at the end of the ruler/, (b) => +b.len],
  [/^What is the highest number on the first jug/, (b) => b.list[0].max],
  [/^Which number is first on the left side/, (b) => +b.left[0]],
  [/^How many layers high/, (b) => b.h],
  [/^What is the biggest number on the scale/, (b) => b.max],
  [/^How many numbers are colored/, (b) => b.mark.length],
  [/^What is the last number on the chart/, (b) => +b.to],
];
const SIDES = { tri: 3, squ: 4, rec: 4, rho: 4, tra: 4, kit: 4, pen: 5, hex: 6, oct: 8, rig: 3 };
function readOff(text, b) {
  for (const [rule, f] of READ) {
    const m = rule.exec(text);
    if (m) return f(b, m);
  }
  if (/^How many sides does/.test(text)) return b.k === 'poly' ? b.sides.length : SIDES[b.list[0].s.slice(0, 3)];
  const things = [...(b.sets || []), b.a, b.b].filter((x) => x?.t),
    name = /^How many (\w+) do you see/.exec(text)?.[1];
  if (b.k === 'groups') return b.g;
  return things.find((x) => name?.replace(/^mice$/, 'mouse').slice(0, 3) === x.t.slice(0, 3))?.n;
}
const SURE = {
  'What does the plus sign tell you?': 'putting together',
  'What does the minus sign tell you?': 'taking away',
  'What does the times sign tell you?': 'groups of the same size',
  'What does the divide sign tell you?': 'sharing fairly',
  'Where do you start to measure?': 'At the zero',
  'Which hand tells the hour?': 'The short one',
  'Which hand tells the minutes?': 'The long one',
  'What does a flat balance tell you?': 'Both sides are the same',
  'What is a square corner?': '90 degrees',
  'Which way do you go first?': 'Across',
};
// Small questions on the way: { ok } when it is one of them and right, { why } when it is wrong, null when it is another kind of question.
function smallQuestion(b) {
  const a = b.ask;
  if (a.text === 'Is that what happened?') return a.right === undefined && a.opts.length === 2 ? { ok: true } : { why: 'a slip question with a right answer' };
  if (a.mode === 'pick' && SURE[a.text]) return SURE[a.text] === a.right && a.opts.includes(a.right) ? { ok: true } : { why: 'the sure answer is not there' };
  if (/^Which card is the (smallest|biggest)/.test(a.text)) {
    const l = b.board.list.map(Number),
      want = String((/smallest/.test(a.text) ? Math.min : Math.max)(...l));
    return a.right === want && a.opts.length === l.length ? { ok: true } : { why: `the ${a.text} is ${want}` };
  }
  if (a.mode !== 'num' || !/^\d+$/.test(a.expr)) return null;
  if (b.tell && gapIn(b.tell)?.text === a.text) {
    const n = numbersIn(b.tell.replace(/[\d.]+ (?:tens|ones)/g, (x) => x));
    return n.has(a.expr) && claims(b.tell).every((c) => c.ok === true) ? { ok: true } : { why: 'the sentence behind the gap is not true' };
  }
  const v = readOff(a.text, b.board);
  return v === undefined ? null : v === +a.expr ? { ok: true } : { why: `the picture says ${v}, not ${a.expr}` };
}
function questionTrouble(q, a) {
  if (a.mode === 'num') {
    const mine = sumOf(a.expr),
      theirs = a.ans.q.n / a.ans.q.d;
    if (mine == null) return `can not check the sum ${a.expr}`;
    if (Math.abs(mine - theirs) > 1e-9) return `${a.expr} is ${mine}, not ${theirs}`;
    const said = [...numbersIn(a.text)].map(amount).sort().join();
    const used = [...a.expr.replace(/,/g, '').matchAll(/[\d.]+/g)].map((m) => +m[0]);
    if (!/fit in|in the box/.test(a.text) && said !== [...new Set(used)].sort().join()) return `asks "${a.text}" but works out ${a.expr}`;
    return theirs < 0 ? 'the answer is below zero' : '';
  }
  if (a.mode === 'pick') {
    if (!a.opts.includes(a.right) || new Set(a.opts).size !== a.opts.length || a.opts.length < 2) return 'bad choices';
    if (a.optb || !q) return '';
    if (/^Can you take/.test(a.text) || a.text === 'What do you do first?') return '';
    for (const t of a.opts) {
      const o = (q.opts || []).find((x) => (x.t || String(x.v)) === t),
        v = o ? o.v : q.mode === 'fill' ? { fill: t.split(' and ').map((x) => (/^[\d.]+$/.test(x) ? +x : x)) } : t;
      if (gen.check(q, v).ok !== (t === a.right)) return `the maker does not agree about "${t}"`;
    }
    return '';
  }
  return a.mode === 'build' ? (typeof a.test === 'function' ? '' : 'nothing to test it with') : '';
}
const digits = (v) =>
  String(v)
    .replace(/[.,]/g, '')
    .replace(/^0+|0+$/g, ''); // 5 times 8 may stand beside 50 × 80
// The sums said in full, worked out here and not by the checker: "8 plus 5 is 13", "7 times 6 is 42".
const WORDS = { plus: '+', and: '+', minus: '-', 'take away': '-', times: '×', 'divided by': '÷' };
function plainSums(say) {
  const N = '(\\d[\\d,]*(?:\\.\\d+)?)',
    r = new RegExp(
      `(?<![\\d,.] |and |plus |minus |times |away |by |[\\d.,/])${N} (${Object.keys(WORDS).join('|')}) ${N} (?:is|makes|leaves|equals) ${N}(?:,? and ${N} (?:is|are) left over)?(?![\\d/]| (?:tens|hundreds|left|over))`,
      'g',
    );
  const n = (x) => +x.replace(/,/g, '').replace(/\.$/, '');
  return [...say.matchAll(r)].map((m) => {
    const [a, b, c] = [n(m[1]), n(m[3]), n(m[4])],
      rest = m[5] ? n(m[5]) / b : 0,
      v = { '+': a + b, '-': a - b, '×': a * b, '÷': a / b }[WORDS[m[2]]];
    return [m[0], Math.abs(v - c - rest) < 1e-9, a, b];
  });
}
// Every step the makers say, once for each shape of sentence. They are true, so the checker should let them be.
// Beside each one a twin with its last number one too big.
export function makerLines(seeds = [11, 12]) {
  const seen = new Map();
  for (const name of Object.keys(gen.GENS))
    for (const args of gen.GENS[name].ex?.length ? gen.GENS[name].ex : [{}])
      for (const seed of seeds) {
        const p = gen.make(name, args, seeded(seed * 7919 + name.length)),
          given = (p.ask.match(/\d[\d,]*(?:\.\d+)?/g) || []).map((x) => evaluate(x)?.q).filter(Boolean);
        for (const { say } of p.steps || []) {
          const shape = name + say?.replace(/[\d.,/:]+/g, 'N');
          if (say && (say.match(/\d+/g) || []).length > 1 && !seen.has(shape)) seen.set(shape, { name, say, given });
        }
      }
  return [...seen.values()].map((l) => {
    const m = [...l.say.matchAll(/(?<![\d.,/:])\d+(?![\d/:]|[.,]\d|st|nd|rd|th)/g)].at(-1);
    const twin = m && l.say.slice(0, m.index) + (+m[0] + 1) + l.say.slice(m.index + m[0].length);
    const fine = (t) => claims(t, { given: l.given }).every((c) => c.ok === true);
    return { ...l, twin, ok: fine(l.say), twinOk: twin ? fine(twin) : null };
  });
}
export function tryAll(seeds = [1, 2, 3]) {
  const bad = [],
    count = { makers: 0, talks: 0, turns: 0, does: 0, half: 0, example: 0, sums: 0 };
  const no = (p, why, b) =>
    bad.push(
      `${p.gen} ${JSON.stringify(p.args)} "${p.ask}" (${JSON.stringify(p.ans)}): ${why}${b ? ` | ${b.say} | ${b.ask.text || ''} | ${JSON.stringify(b.board)?.slice(0, 120)}` : ''}`,
    );
  for (const name of Object.keys(gen.GENS)) {
    count.makers++;
    for (const args of gen.GENS[name].ex?.length ? gen.GENS[name].ex : [{}])
      for (const seed of seeds) {
        const p = gen.make(name, args, seeded(seed * 7919 + name.length));
        for (const given of [...p.slips.map((s) => s.v), '', '987654']) {
          const h = helpPath(p, given, { gen, boards, r: seeded(seed + 31) });
          count.talks++;
          if (h.like) count.example++;
          let does = 0;
          for (const b of h.beats) {
            count.turns++;
            const his = b.part !== 'like';
            if (!b.say || b.say.length > 330) no(p, `says ${b.say ? 'too much' : 'nothing'} (${b.say.length})`, b);
            if (/\b1 (pieces|ones|tens|dots|cookies|groups|boxes|rows)\b|undefined|null|NaN|\[object/.test(`${b.say} ${b.ask.text || ''}`))
              no(p, 'broken words', b);
            if (b.board && boardErrors({ ...b.board, hands: undefined }).length && boards.checkSpec(b.board).length)
              no(p, `a picture that can not be drawn: ${boards.checkSpec(b.board)}`, b);
            count.sums += plainSums(b.say).length;
            for (const [t, ok] of plainSums(b.say)) if (!ok) no(p, `false sum: ${t}`, b);
            // a written sum on the board has to be the one he hears
            const heard = plainSums(b.say),
              written = b.board?.k === 'eq' && b.part !== 'mine' ? String(b.board.t || '').match(/\d[\d,.]*/g) || [] : [];
            if (heard.length && written.length > 2 && !heard.some(([, , x, y]) => [x, y].every((v) => written.some((w) => digits(w) === digits(v)))))
              no(p, `the board writes another sum: ${b.board.t}`, b);
            if (/num|pick|build/.test(b.ask.mode)) {
              does++;
              if (!b.board && !b.head) no(p, 'a question with nothing to look at', b);
              const small = smallQuestion(b),
                t = small ? small.why : questionTrouble(b.part === 'own' ? null : h.like, b.ask);
              if (t) no(p, t, b);
              // the question must not be answered by its own turn
              if (
                b.ask.mode === 'num' &&
                !b.ask.text.includes(String(b.ask.ans.q.n)) &&
                numbersIn(`${b.say} ${small && !b.tell ? '' : visible(b.board)}`).has(String(b.ask.ans.q.n)) &&
                b.board?.hands !== 'fill'
              )
                no(p, 'the question answers itself', b);
            }
            if (
              b.ask.mode === 'pick' &&
              !b.ask.optb &&
              b.part === 'like' &&
              !b.board?.tapped &&
              !b.board?.nums &&
              !b.board?.laid &&
              /^[\d.,/: ]+$/.test(b.ask.right)
            ) {
              const heard = numbersIn(`${b.say} ${seenOn(b.board)}`),
                asked = numbersIn(`${h.like.ask} ${h.like.say} ${visible(h.like.b)}`);
              if (heard.has(b.ask.right) && !asked.has(b.ask.right) && !b.ask.opts.some((o) => o !== b.ask.right && heard.has(o)))
                no(p, 'the choice is given away by its own turn', b);
            }
            if (his) {
              const t = told(p, b);
              if (t) no(p, `HIS ANSWER, ${t}`, b);
            }
            const rude = screenReply(h.like ? b.say.replace(h.like.say, 'Count.') : b.say).stop.filter((w) => !/^(every sentence|no secrets)/.test(w)); // the makers' own words need no topic test
            if (rude.length) no(p, `the reply gate says no: ${rude[0]}`, b);
          }
          count.half += does * 2 >= h.beats.length - 1 ? 1 : 0;
          if (does) count.does++;
          else no(p, 'he does nothing');
          const end = h.beats.at(-1);
          if (!end.done || end.part !== 'mine' || (p.b && JSON.stringify(end.board) !== JSON.stringify(p.b)))
            no(p, 'does not end at his own problem with his own board', end);
          if (h.like && JSON.stringify(h.like.b) === JSON.stringify(p.b) && h.like.say === p.say) no(p, 'the example is the same problem');
        }
      }
  }
  return { bad, count };
}
// Walks it like a child: right, wrong once, or wrong all the time. It must always come to the end.
export function walks() {
  const bad = [];
  let n = 0;
  for (const name of Object.keys(gen.GENS))
    for (const [how, wrong] of [
      ['right', 0],
      ['wrong once', 1],
      ['always wrong', 9],
    ]) {
      const p = gen.make(name, gen.GENS[name].ex?.[0] || {}, seeded(n + 3)),
        w = walkPath(p, p.slips[0]?.v ?? '', { gen, boards, r: seeded(n) });
      let b = w.next('', null),
        misses = 0,
        turns = 0;
      while (!b.done && turns++ < 30) {
        if (/num|pick|build/.test(b.ask.mode)) {
          const right = misses >= wrong;
          misses = right ? 0 : misses + 1;
          b = w.next(right ? 'yes' : 'no', { right });
        } else b = w.next('', null);
      }
      if (!b.done) bad.push(`${name}, ${how}: never ends`);
      n++;
    }
  return { bad, n };
}
if (process.argv[1]?.endsWith('teacher-path.mjs')) {
  const names = process.argv.slice(2);
  for (const name of names)
    for (const args of gen.GENS[name].ex || [{}]) {
      const p = gen.make(name, args, seeded(4)),
        h = helpPath(p, p.slips[0]?.v ?? '', { gen, boards, r: seeded(9) });
      console.log(`\n${name} ${JSON.stringify(args)}  HIS: ${p.ask}  (${JSON.stringify(p.ans)})`);
      for (const b of h.beats)
        console.log(`  [${b.part}] ${b.say}\n      ${b.ask.mode}: ${b.ask.text || ''} ${(b.ask.opts || []).join(' / ')}   ${JSON.stringify(b.board)}`);
    }
  if (!names.length) {
    const { bad, count } = tryAll(),
      w = walks();
    console.log(count, 'walked', w.n);
    const kinds = {};
    for (const b of [...bad, ...w.bad]) (kinds[/: (HIS ANSWER, [a-z ]+|[a-z ]+)/i.exec(b.slice(b.indexOf('): ')))?.[1] || '?'] ??= []).push(b);
    for (const k in kinds) console.log(`\n${kinds[k].length} x ${k}\n   ${[...new Set(kinds[k].map((x) => x.slice(0, 330)))].slice(0, 7).join('\n   ')}`);
    console.log(bad.length + w.bad.length ? `${bad.length + w.bad.length} WRONG` : 'ALL PASS');
  }
}
