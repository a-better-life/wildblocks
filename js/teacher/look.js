// look.js: small questions about a picture or a sentence that the maker of a problem made. The answer is read from the picture's own numbers,
// so it is always right, and he has something to do on the way instead of only tapping Next.
//   looksAt({ k: 'array', as: 'tiles', r: 4, c: 3 }) -> [{ mode: 'num', text: 'How many rows do you see?', expr: '4', ans }, ...]
//   gapIn('4 tens make 40.')                        -> { mode: 'num', text: '4 tens make what?', expr: '40', ans }
import { claims, evaluate, num } from './reader.js';

const MANY = {
  fish: 'fish',
  sheep: 'sheep',
  bunny: 'bunnies',
  puppy: 'puppies',
  kitty: 'kitties',
  berry: 'berries',
  penny: 'pennies',
  cherry: 'cherries',
  box: 'boxes',
  foot: 'feet',
  mouse: 'mice',
  goose: 'geese',
  leaf: 'leaves',
};
export const many = (t) => MANY[t] || (/s$/.test(t) ? t : `${t}s`);
const ask = (text, n) => (Number.isInteger(n) && n >= 0 && n < 10000 ? { mode: 'num', text, expr: String(n), ans: evaluate(String(n)) } : null);
const pick = (text, opts, right) =>
  opts.length > 1 && opts.length < 5 && new Set(opts).size === opts.length && opts.includes(right) ? { mode: 'pick', text, opts, right } : null;
const whole = (l) => l.every((x) => /^\d+$/.test(String(x)));

const SIDES = { triangle: 3, right_triangle: 3, square: 4, rectangle: 4, rhombus: 4, trapezoid: 4, kite: 4, pentagon: 5, hexagon: 6, octagon: 8 };
const OPS = { '+': 'putting together', '−': 'taking away', '-': 'taking away', '×': 'groups of the same size', '÷': 'sharing fairly' };
const NAMES = { '+': 'plus', '−': 'minus', '-': 'minus', '×': 'times', '÷': 'divide' };
const digits = (n) => [...String(n)].reverse().map(Number);
const comma = (n) => Number(n).toLocaleString('en-US');
const ends = (l) => (l.length > 1 && whole(l) ? [Math.min(...l.map(Number)), Math.max(...l.map(Number))].map(String) : null);

// For each kind of picture a few questions, the best one first. What is asked can be counted or read off, and is never the whole problem.
const LOOK = {
  eq: (b) => {
    const ops = [...new Set((`${b.t || ''} ${(b.lines || []).join(' ')}`.match(/ [+−×÷-] /g) || []).map((x) => x.trim()))];
    return ops.length === 1
      ? [pick(`What does the ${NAMES[ops[0]]} sign tell you?`, ['putting together', 'taking away', 'groups of the same size', 'sharing fairly'], OPS[ops[0]])]
      : [];
  },
  blocks: (b) => {
    if (b.rows)
      return whole(b.rows)
        ? [ask('How many long tens are in the first row?', Math.floor((b.rows[0] % 100) / 10)), ask('How many rows of blocks do you see?', b.rows.length)]
        : [];
    const d = Number.isInteger(b.n) ? digits(b.n) : [b.o ?? 0, b.t ?? 0, b.h ?? 0];
    return [
      d[1] > 0 && ask('How many long tens do you see?', d[1]),
      d[0] > 0 && ask('How many little ones do you see?', d[0]),
      d[2] > 0 && ask('How many flat hundreds do you see?', d[2]),
    ];
  },
  tens: (b) => [
    b.n > 0 && ask(b.loose ? 'How many dots are in the frame?' : 'How many dots do you see?', b.n),
    b.n < 10 && ask(b.frames > 1 || b.loose ? 'How many boxes in the first frame are empty?' : 'How many boxes are empty?', 10 - b.n),
    b.loose > 0 && ask('How many dots wait outside the frame?', b.loose),
    ask('How many boxes are in one frame?', 10),
  ],
  line: (b) => {
    const h = (b.hops || []).filter(whole),
      m = (b.marks || []).filter((x) => x != null);
    return [
      h.length > 0 && ask('On which number does the first hop start?', +h[0][0]),
      h.length > 1 && ask('How many hops do you see?', h.length),
      m.length > 1 && ask('How many places are marked on the line?', m.length),
      whole([b.from, b.to]) && ask('Which number is at the very left of the line?', +b.from),
      whole([b.from, b.to]) && ask('Which number is at the very right of the line?', +b.to),
    ];
  },
  array: (b) =>
    b.as === 'area'
      ? [
          ask('How many boxes is it cut into?', (b.rows?.length || 0) * (b.cols?.length || 0)),
          whole([b.rows?.[0] ?? 'x']) && ask('Which number stands on the left side?', +b.rows[0]),
        ]
      : [ask('How many rows do you see?', b.r), ask('How many are in each row?', b.c)],
  bar: (b) =>
    b.type === 'equal'
      ? [ask('How many parts of the same size do you see?', b.g), whole([b.each]) && ask('How much is in each part?', +b.each)]
      : [
          b.parts && ask('How many parts does the bar have?', b.parts.length),
          whole([b.parts?.[0] ?? 'x']) && ask('Which number is in the first part?', +b.parts[0]),
        ],
  shapes: (b) => [
    b.list?.length > 1 && ask('How many shapes do you see?', b.list.length),
    SIDES[b.list?.[0]?.s] && ask(b.list.length > 1 ? 'How many sides does the first shape have?' : 'How many sides does it have?', SIDES[b.list[0].s]),
  ],
  fbar: (b) => [
    ask(b.bars?.length > 1 ? 'How many equal parts does the first bar have?' : 'How many equal parts do you see?', b.bars?.[0]?.d),
    ask(b.bars?.length > 1 ? 'How many parts of the first bar are colored?' : 'How many parts are colored?', b.bars?.[0]?.n),
  ],
  fcircle: (b) => {
    const [f] = b.list || [],
      it = b.list?.length > 1 ? 'the first one' : 'it';
    return [ask(`How many pieces is ${it} cut into?`, f?.d), f?.n > 0 && ask(`How many pieces of ${it} are colored?`, f.n)];
  },
  column: (b) =>
    whole([b.a, b.b])
      ? [b.a, b.b].flatMap((n) => [
          ask(`Which digit is in the ones place of ${comma(n)}?`, digits(n)[0]),
          n > 9 && ask(`Which digit is in the tens place of ${comma(n)}?`, digits(n)[1]),
        ])
      : [],
  place: (b) =>
    whole([b.n])
      ? [
          ask('Which digit is in the ones place?', digits(b.n)[0]),
          b.n > 9 && ask('Which digit is in the tens place?', digits(b.n)[1]),
          ask('How many digits does the number have?', digits(b.n).length),
        ]
      : [],
  table: (b) => {
    const first = (b.rows?.[0] || []).filter((x) => whole([x]));
    return [
      first.length === b.rows?.[0]?.length && ask('Which number is first in the top row?', +first[0]),
      b.rows?.length > 1 && ask('How many rows of numbers do you see?', b.rows.length),
    ];
  },
  graph: (b) =>
    b.type === 'bar' && b.cats?.length
      ? [ask(`How tall is the bar for ${b.cats[0]}?`, b.vals?.[0]), ask('How many bars do you see?', b.cats.length)]
      : b.pts
        ? [ask("How many X's do you see?", b.pts.length)]
        : [],
  cards: (b) => {
    const e = ends(b.list || []),
      all = (b.list || []).map(String);
    return [
      e && pick('Which card is the smallest?', all, e[0]),
      e && pick('Which card is the biggest?', all, e[1]),
      b.list?.length > 1 && ask('How many cards do you see?', b.list.length),
    ];
  },
  groups: (b) => [ask(`How many ${many(b.box || 'group')} do you see?`, b.g), b.s > 0 && !b.each && ask('How many are in each one?', b.s)],
  pic: (b) => (b.sets || []).slice(0, 2).map((x) => ask(`How many ${many(x.t)} do you see?`, x.n)),
  coins: (b) =>
    Object.entries({ q: 'quarters', d: 'dimes', n: 'nickels', p: 'pennies' })
      .filter(([x]) => b[x] > 0)
      .map(([x, name]) => ask(`How many ${name} do you see?`, b[x])),
  bonds: (b) => [
    whole([b.whole ?? 'x']) && ask('Which number is the whole?', +b.whole),
    whole([b.parts?.[0] ?? 'x']) && ask('Which number is in the first part?', +b.parts[0]),
  ],
  ruler: (b) => [
    whole([b.len]) && ask('Which number is at the end of the ruler?', b.unit === 'block' ? null : +b.len),
    b.hands !== undefined && pick('Where do you start to measure?', ['At the zero', 'In the middle'], 'At the zero'),
  ],
  clock: () => [
    pick('Which hand tells the hour?', ['The short one', 'The long one'], 'The short one'),
    pick('Which hand tells the minutes?', ['The short one', 'The long one'], 'The long one'),
  ],
  jugs: (b) => [
    b.list?.length > 1 && ask('How many jugs do you see?', b.list.length),
    whole([b.list?.[0]?.max ?? 'x']) && ask('What is the highest number on the first jug?', b.list[0].max),
  ],
  balance: (b) => [
    whole([b.left?.[0] ?? 'x']) && ask('Which number is first on the left side?', +b.left[0]),
    pick('What does a flat balance tell you?', ['Both sides are the same', 'One side is more'], 'Both sides are the same'),
  ],
  cubes: (b) => [ask('How many layers high is it?', b.h)],
  dots: (b) => [
    !b.peek &&
      whole(b.parts || ['x']) &&
      ask(
        'How many dots do you see?',
        b.parts.reduce((x, y) => x + y, 0),
      ),
  ],
  scale: (b) => [whole([b.max]) && ask('What is the biggest number on the scale?', b.max)],
  poly: (b) => [ask('How many sides does it have?', b.sides?.length)],
  match: (b) => [b.a && ask(`How many ${many(b.a.t)} do you see?`, b.a.n), b.b && ask(`How many ${many(b.b.t)} do you see?`, b.b.n)],
  bins: (b) => [b.list?.length > 1 && ask('How many things do you see?', b.list.length)],
  angle: (b) => [pick('What is a square corner?', ['90 degrees', '180 degrees'], '90 degrees')],
  chart: (b) => [
    b.mark?.length > 1 && ask('How many numbers are colored?', b.mark.length),
    whole([b.to]) && ask('What is the last number on the chart?', +b.to),
  ],
  grid: () => [pick('Which way do you go first?', ['Across', 'Up'], 'Across')],
};
export function looksAt(b) {
  if (!b || !LOOK[b.k]) return [];
  try {
    return LOOK[b.k](b).filter(Boolean);
  } catch {
    return [];
  }
}
// A true sentence with its last number taken out: "35 is 3 tens and 5 ones" -> "35 is 3 tens and how many ones?"
export function gapIn(say) {
  for (const c of claims(say)) {
    const m = c.ok === true && /^(?:first|then|now|so|and)? ?(.*\d.*?) (\d[\d,]*)((?: [a-z]+)?)$/i.exec(c.t.trim());
    if (!m || /[=:]|\bnot\b|\bor\b|,.*,/.test(c.t) || c.t.length > 60) continue;
    const n = num(evaluate(m[2])?.q ?? { n: NaN, d: 1 });
    const q = ask(m[3] ? `${m[1]} how many${m[3]}?` : `${m[1]} what?`, n);
    if (q) return { ...q, text: q.text[0].toUpperCase() + q.text.slice(1) };
  }
  return null;
}
