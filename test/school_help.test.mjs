// Is the help true for HIS problem, and does every picture show what is said with it? Runs over all six grades.
//   node test/school_help.test.mjs [samples per problem, normal 12] [grade]
// a) the first words after a mistake only name numbers of his problem, his answer, or numbers worked out from them
// b) "Look: 5 tens and 13 ones" stands with a picture of 5 tens and 13 ones
// c) the Big Idea picture (paper) shows the idea of the week
// d) in a second lesson every number that is said is on the picture at that moment
import { load, weeks } from '../js/school/plan.js';
import { make, SLIPS } from '../js/school/gen.js';
import { helpFor } from '../js/school/gen/help.js';
import { rng } from '../js/math.js';
import { seen, numbers, notSeen, amounts } from './seen.mjs';
import { ideaTrouble } from './ideas.mjs';

const N = +process.argv[2] || 12,
  only = process.argv[3],
  bad = {},
  n = { a: 0, b: 0, c: 0, d: 0 };
let fails = 0;
const fail = (kind, where, text) => {
  fails++;
  (bad[kind] ||= new Map()).set(`${where} ${text}`.replace(/\d+/g, '#').slice(0, 70), `${where}: ${text}`);
};
const round = (v) => Math.round(v * 1e6) / 1e6;

// ---------- a: his numbers ----------
const nums = (o) => (o == null ? [] : typeof o === 'object' ? Object.values(o).flatMap(nums) : numbers(o).map((q) => q.v));
const WORD =
  'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const TEN = '. . twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
// "three hundred forty-two" -> 342
function inWords(t) {
  const out = [];
  let run = null,
    big = 0;
  const end = () => {
    if (run != null) out.push(run + big, run, big);
    run = null;
    big = 0;
  };
  for (const q of String(t || '')
    .toLowerCase()
    .split(/[^a-z]+/)) {
    if (WORD.includes(q)) run = (run || 0) + WORD.indexOf(q);
    else if (TEN.includes(q)) run = (run || 0) + TEN.indexOf(q) * 10;
    else if (q === 'hundred') run = (run || 1) * 100;
    else if (q === 'thousand') {
      big = (run || 1) * 1000;
      run = 0;
    } else if (q !== 'and') end();
  }
  end();
  return out;
}
const texts = (o) => (o == null ? [] : typeof o === 'object' ? Object.values(o).flatMap(texts) : [String(o)]);
const said = (l) => l.flatMap(nums).concat(l.flatMap(texts).flatMap(inWords));
// Every number of the problem.
function ofProblem(p) {
  const own = new Set(said([p.ask, p.say, p.ans, p.opts?.map((o) => o.v)]));
  if (p.b) seen(p.b).forEach((v) => own.add(v));
  p.steps.forEach((s) => {
    nums(s.say).forEach((v) => own.add(v));
    if (s.b) seen(s.b).forEach((v) => own.add(v));
  });
  return kin([...own].slice(0, 400));
}
// These numbers and what you get from one of them alone: its digits, its places, ten times and a tenth of it, one more, half, double.
function kin(l) {
  const out = new Set([...l, 0, 1, 2, 10, 100, 1000]),
    floor = (v) => Math.floor(round(v) + 1e-9);
  for (const v of l) {
    [...String(v).replace(/[^\d]/g, '')].forEach((d) => {
      out.add(+d);
      out.add(+d + 10);
    });
    for (let k = -4; k < 7; k++) {
      out.add(round(v * 10 ** k));
      out.add(floor(v / 10 ** k));
      out.add((floor(v / 10 ** k) % 10) * 10 ** k);
    }
    [v - 1, v + 1, v / 2, v * 2].forEach((q) => out.add(round(q)));
  }
  return out;
}
// Is v one of these numbers, or one sum away from two of them?
function from(F, v) {
  if (F.has(v)) return true;
  for (const a of F)
    if (
      F.has(round(v - a)) ||
      F.has(round(a - v)) ||
      F.has(round(v + a)) ||
      (a && F.has(round(v / a)) && round(round(v / a) * a) === v) ||
      (a && F.has(round(v * a)))
    )
      return true;
  return false;
}
// Numbers that belong to the way we talk, not to a sum: 5 or more goes up, 60 minutes, 12 on the clock, 90 degrees.
const TALK = [
  /\b(triangle|square|rectangle|rhombus|quadrilateral|pentagon|hexagon|octagon|trapezoid|parallelogram|kite|cube)s?\b.*\d+ (equal |square |long )?(side|corner|face)/i,
  /\b5 or more|less than 5|[Cc]ount by (fives|\d+s)|5, 10, 15|2, 3, 5 and 7/,
  /\b(60|15|30|45) (minutes|degrees)|\b(12|90|180|360)\b/,
];
function hisNumbers(w, part, g) {
  for (let i = 0; i < N; i++) {
    const p = make(g[0], g[1] || {}, rng(i * 53 + w.week + w.grade * 991));
    if (!p || p.mode === 'explain') continue; // his reason is answered with an example of its own
    let S = null;
    for (const s of p.slips) {
      n.a++;
      const { first, more } = helpFor(p, s, { week: w, step: { week: w.id, part }, given: s.v }),
        where = `${w.id} ${part} ${p.gen} ${s.why}`;
      if (first.say === SLIPS[s.why] && numbers(first.say).length) fail('a', where, `general line with numbers: ${first.say}`);
      if (more && more.say === first.say) fail('a', where, 'the same words come twice');
      for (const q of numbers(first.say)) {
        S ||= ofProblem(p);
        if (!from(new Set([...S, ...kin(said([s.v]))]), q.v) && !TALK.some((re) => re.test(first.say)))
          fail('a', where, `${q.t} is not from "${p.ask}", he said ${JSON.stringify(s.v)}: ${first.say}`);
      }
      const shown = first.b || (p.b && !p.b.hands ? p.b : null); // no picture of its own: his own picture stays
      if (shown) looks(where, first.say, shown);
    }
    p.steps.forEach((s) => s.b && looks(`${w.id} ${p.gen} step`, s.say, s.b));
  }
}

// ---------- b: "Look: 5 tens" ----------
const ONE = {
  tens: 'ten',
  ones: 'one',
  hundreds: 'hundred',
  thousands: 'thousand',
  rows: 'row',
  columns: 'column',
  dimes: 'dime',
  pennies: 'penny',
  nickels: 'nickel',
  quarters: 'quarter',
  groups: 'group',
  plates: 'plate',
  bags: 'bag',
  boxes: 'box',
  nests: 'nest',
};
const amountsSaid = (t) =>
  [...t.matchAll(/(?<![\d.,/])(\d+) (?:more |full |loose |big |little |whole |equal )?([a-z]+)/g)].map((m) => [+m[1], ONE[m[2]] || m[2], m[0]]);
// A sentence about what he made, or about what goes away, is not about the picture.
const other = (say, at) =>
  /^\s*(That is|You made|That makes|Try|Now take away|Take away|Is that)|\b(pop|can go|turn into|go away|instead of)\b/.test(
    say.slice(say.slice(0, at).search(/[^.!?]*$/)).match(/^[^.!?]*/)[0],
  );
function looks(where, say, b) {
  const A = amounts(b);
  if (!A) return;
  // the first amount of every kind after "Look", "Here are", "Now it is"
  for (const m of say.matchAll(/\b(?:Look[:!,]?|Here (?:is|are)|Now (?:it is|there are|you have)|You have)\s+([^.!?]*)/g)) {
    const kinds = new Set();
    for (const [v, u, t] of amountsSaid(m[1])) {
      if (!(u in A) || kinds.has(u) || /\bonly |\bneeds? |\bwants? /.test(m[1])) continue;
      kinds.add(u);
      n.b++;
      if (!A[u].includes(v)) fail('b', where, `says "${t}", the picture has ${A[u].join(' and ')}: ${say}`);
    }
  }
  // "5 tens and 13 ones", "6 bags of 4" anywhere in the line
  for (const m of say.matchAll(/(?<![\d.,/])(\d+) tens? and (\d+) ones?/g)) {
    if (b.k !== 'blocks' || b.rows || /\bis\b|\bthe same\b/.test(say.slice(m.index + m[0].length, m.index + m[0].length + 12))) continue;
    if (other(say, m.index)) continue;
    n.b++;
    if (+m[1] !== A.ten[0] || +m[2] !== A.one[0]) fail('b', where, `says "${m[0]}", the picture has ${A.ten[0]} and ${A.one[0]}: ${say}`);
  }
  for (const m of say.matchAll(/(?<![\d.,/])(\d+) ([a-z]+) (?:of|with) (\d+)(?![\d/])/g)) {
    const u = ONE[m[2]];
    if (!u || !['row', 'column', 'group', 'plate', 'bag', 'box', 'nest'].includes(u) || !(u in A) || other(say, m.index)) continue;
    n.b++;
    if (!A[u].includes(+m[1]) || !A.each?.includes(+m[3]))
      fail('b', where, `says "${m[0]}", the picture has ${A[u].join(' and ')} of ${A.each}: ${say}`);
  }
}

for (const g of only ? [+only] : [0, 1, 2, 3, 4, 5]) {
  await load(g);
  for (const w of weeks(g)) {
    n.c++;
    ideaTrouble(w).forEach((t) => fail('c', w.id, t));
    for (const part of ['together', 'solo', 'story', 'test']) w[part].forEach((x) => hisNumbers(w, part, x));
    w.build.items.forEach((x) => hisNumbers(w, 'build', x));
    [
      ...w.learn.map((s, i) => [`learn ${i + 1}`, s]),
      ...w.again.map((s, i) => [`second lesson ${i + 1}`, s]),
      ...Object.entries(w.why).map(([k, y]) => [`why ${k}`, y]),
    ].forEach(([at, s]) => s.b && !s.do && looks(`${w.id} ${at}`, s.say, s.b));
    w.again.forEach((s, i) => {
      n.d++;
      if (!s.b) return;
      const miss = notSeen(s.say, s.b, [s.do?.ask]);
      if (miss.length) fail('d', `${w.id} second lesson ${i + 1}`, `${miss.join(', ')} not on the picture: ${s.say}`);
    });
  }
}
for (const k in bad) {
  console.log(`\n${k}: ${bad[k].size} kinds`);
  [...bad[k].values()].slice(0, 60).forEach((t) => console.log('  ' + t));
}
console.log(
  `${n.a} mistakes helped, ${n.b} amounts looked up on their picture, ${n.c} Big Idea pictures, ${n.d} steps of second lessons, ${fails} problems`,
);
process.exit(fails ? 1 : 0);
