// gen/puzzle.js: Monster Puzzles with numbers: towers, squares, paths, eaten digits and secret codes.
// Each one is built backwards from a finished answer, then hidden until just enough is left to find it by thinking.
// The other half (scales, clues, shapes, jugs) is in gen/puzzle2.js. Which week gets which puzzle: js/school/puzzles.js.
import '../boards/puzzle.js';
import '../boards/puzzle2.js';
import './puzzle2.js';
import { SPOTS } from '../boards/puzzle2.js';
import { cageOk } from '../boards/puzzle.js';
import {
  def,
  puzzle,
  broke,
  EMPTY,
  tale,
  tries,
  grid,
  cellsOf,
  around,
  has,
  same,
  ways,
  winding,
  dec,
  ri,
  pick,
  chance,
  shuffle,
} from './puzzle_kit.js';
import { range, sum, commas } from './kit.js';

const T = '×';
const put = (op, a, b) => (op === T ? a * b : a + b);
// How many of these equations really say something new.
function rank(rows) {
  const m = rows.map((r) => r.slice());
  let k = 0;
  for (let c = 0; c < m[0].length && k < m.length; c++) {
    const p = m.findIndex((r, i) => i >= k && Math.abs(r[c]) > 1e-9);
    if (p < 0) continue;
    [m[k], m[p]] = [m[p], m[k]];
    m.forEach((r, i) => {
      if (i !== k) {
        const f = r[c] / m[k][c];
        r.forEach((_, j) => {
          r[j] -= f * m[k][j];
        });
      }
    });
    k++;
  }
  return k;
}

// ---------- number towers ----------
const choose = (n, k) => (k < 0 || k > n ? 0 : k === 0 ? 1 : (choose(n - 1, k - 1) * n) / k);
const trios = (n) =>
  range(0, n - 2).flatMap((i) =>
    range(0, i).map((j) => [
      [i, j],
      [i + 1, j],
      [i + 1, j + 1],
    ]),
  );
// Can every brick be found one at a time, from two that touch it?
function oneByOne(n, known) {
  const k = known.map((c) => c.join());
  for (let go = true; go;) {
    go = false;
    for (const t of trios(n)) {
      const miss = t.filter((c) => !k.includes(c.join()));
      if (miss.length === 1) {
        k.push(miss[0].join());
        go = true;
      }
    }
  }
  return k.length === (n * (n + 1)) / 2;
}
function towerHoles(r, n, hard, op) {
  const all = range(0, n - 1).flatMap((i) => range(0, i).map((j) => [i, j])),
    bottom = all.filter((c) => c[0] === n - 1);
  if (!hard) return bottom;
  if (hard === 2)
    return [
      [0, 0],
      [2, 0],
      [2, 2],
    ];
  return tries(() => {
    const l = shuffle(r, all).slice(0, n),
      row = ([i, j]) => range(0, n - 1).map((k) => choose(n - 1 - i, k - j));
    return !bottom.every((c) => has(l, c)) && rank(l.map(row)) === n && oneByOne(n, l) && (op !== T || l.some((c) => c[0] < n - 1)) && l;
  });
}
def('num_tower', {
  about: 'Every brick is the sum (or the product) of the two bricks under it. Fill the tower.',
  args: {
    rows: '2, 3 or 4 rows of bricks',
    max: 'biggest number in the bottom row',
    hard: '0: only add. 1: find the way with adding and taking away. 2: the middle brick is a mystery (3 rows)',
    op: '+ (normal) or ×',
    step: 'count in tens (10), in tenths (0.1) and so on',
  },
  ex: [
    { rows: 2, max: 4, hard: 1 },
    { rows: 3, max: 5, hard: 0 },
    { rows: 3, max: 9, hard: 1 },
    { rows: 3, max: 9, hard: 2 },
    { rows: 4, max: 9, hard: 1 },
    { rows: 3, max: 5, hard: 1, op: T },
    { rows: 3, max: 30, hard: 1, step: 0.1 },
  ],
  run(r, a) {
    const n = a.rows || 3,
      op = a.op || '+',
      hard = a.hard ?? 1,
      step = a.step || 1,
      low = op === T ? 2 : 1;
    const base = tries(() => {
        const l = range(1, n).map(() => ri(r, low, a.max || 9));
        return (n < 3 || new Set(l).size > 1) && l;
      }),
      rows = [base.map((v) => dec(v * step))];
    while (rows[0].length > 1) rows.unshift(rows[0].slice(1).map((v, j) => dec(put(op, rows[0][j], v))));
    const known = towerHoles(r, n, hard, op),
      g = rows.map((l, i) => l.map((v, j) => (has(known, [i, j]) ? v : null)));
    const [x, y] = op === T ? [3, 4] : [4, 5],
      word = op === T ? 'times' : 'and',
      mini = { k: 'tower', op, rows: [[put(op, x, y)], [x, y]] };
    const back = op === T ? `${x * y} shared into ${x}s gives ${y}.` : `${x + y} take away ${x} is ${y}.`;
    const [bl, bm, br] = rows.at(-1);
    return puzzle({
      tale: tale(r, [
        '{M} built a tower and sneezed on it. Now some bricks are blank!',
        'Every time {A} burps, a number falls off this tower.',
        '{A} and {B} stack number bricks. The top one always wobbles.',
        'This tower is held together with {T}. Some numbers slid off.',
      ]),
      ask: op === T ? 'Fill in the tower. Multiply two bricks to get the one on top.' : 'Fill in the tower. Two bricks together make the one on top.',
      mode: 'fill',
      b: { k: 'tower', op, rows: g, hands: 'fill' },
      slips: [
        EMPTY,
        broke(
          'brick',
          `Check three bricks at a time. ${op === T ? 'Multiply the two lower ones, and you must get' : 'The two lower ones together must make'} the one on top.`,
          mini,
        ),
      ],
      hints:
        hard === 2
          ? [
              {
                say: 'You know the top and the two corners. The one in the middle is the mystery. Which bricks sit on it?',
                b: { k: 'tower', rows: [[null], [null, null], [2, null, 3]] },
              },
              { say: 'Both middle row bricks have the mystery inside. So the top brick holds it two times!' },
              { say: 'Take both corners away from the top. What is left is the mystery, two times.' },
            ]
          : [
              {
                say: hard
                  ? 'Look for three bricks that touch, where you know two of them. Start right there.'
                  : 'Start at the bottom. Two neighbors together make the brick on top.',
              },
              {
                say: hard
                  ? `Going up you ${op === T ? 'multiply' : 'add'}. Going down you ${op === T ? 'divide' : 'take away'}. Like this: ${back}`
                  : `Like this: ${x} ${word} ${y} make ${put(op, x, y)}.`,
                b: mini,
              },
            ],
      aha: {
        say:
          hard === 2
            ? `${commas(rows[0][0])} take away ${bl} and ${br} is ${dec(2 * bm)}. That is the middle brick two times, so it is ${bm}. Sneaky!`
            : `Top to bottom it all fits. ${rows.at(-1).slice(0, 2).join(` ${word} `)} make ${rows.at(-2)[0]}, and so on, all the way up to ${commas(rows[0][0])}.`,
        b: { k: 'tower', op, rows },
      },
    });
  },
});

// ---------- rings ----------
def('ring_sums', {
  about: 'Circles in a ring. The number between two circles is their sum (or product). Find the circles.',
  args: {
    n: '3 or 4 circles',
    max: 'biggest number in a circle',
    hard: '0: one circle is known. 1: no circle is known (3 circles)',
    op: '+ (normal) or ×',
    step: 'count in tens (10), in tenths (0.1) and so on',
  },
  ex: [
    { n: 3, max: 9, hard: 0 },
    { n: 4, max: 9, hard: 0 },
    { n: 3, max: 12, hard: 1 },
    { n: 3, max: 9, hard: 1, op: T },
    { n: 4, max: 9, hard: 0, op: T },
  ],
  run(r, a) {
    const n = a.hard ? 3 : a.n || 3,
      op = a.op || '+',
      step = a.step || 1,
      l = tries(() => {
        const q = range(1, n).map(() => ri(r, op === T ? 2 : 1, a.max || 9));
        return new Set(q).size === n && q;
      }).map((v) => dec(v * step)),
      edges = l.map((v, i) => dec(put(op, v, l[(i + 1) % n]))),
      show = ri(r, 0, n - 1),
      corners = l.map((v, i) => (!a.hard && i === show ? v : null)),
      all = dec(sum(edges));
    const next = l[(show + 1) % n],
      e = edges[show];
    const small = { k: 'ring', op, corners: op === T ? [2, 3, 5] : [1, 2, 5], edges: op === T ? [6, 15, 10] : [3, 7, 6] };
    return puzzle({
      tale: tale(r, [
        '{A}, {B} and a pet slug hold hands in a ring and shout numbers.',
        '{M} hides a number in every circle, and he thinks nobody can tell.',
        'The circles are shy. Only the boxes between them talk.',
        '{A} drew a ring of secrets with a burp in every corner.',
      ]),
      ask:
        op === T
          ? 'Multiply two circles to get the box between them. Find the circles.'
          : 'Two circles together make the box between them. Find the circles.',
      mode: 'fill',
      b: { k: 'ring', op, corners, edges, hands: 'fill' },
      slips: [
        EMPTY,
        broke(
          'edge',
          `One box does not fit yet. Check it: ${op === T ? 'multiply the circles on both sides' : 'the circles on both sides together make the box'}.`,
          small,
        ),
      ],
      hints: a.hard
        ? op === T
          ? [
              { say: 'Pick one circle. Its number goes evenly into both boxes that touch it. Which numbers can do that?' },
              { say: 'Try one that fits, find its two neighbors, then check the last box. Too big or too small? Try the next.', b: small },
            ]
          : [
              { say: 'Pretend one circle is 1. Go around the ring. Does the last box fit? If not, try 2.' },
              { say: 'Faster: add up all three boxes. Every circle is in there two times!', b: small },
              { say: 'So half of that is all three circles. Now take away one box, and one circle is left over.' },
            ]
        : [
            { say: 'You know one circle. Look at a box right next to it.' },
            {
              say:
                op === T
                  ? 'What times your circle makes that box? That is the next circle. Keep going around.'
                  : 'How much more does your circle need to make that box? That is the next circle. Keep going around.',
              b: small,
            },
          ],
      aha: {
        say: a.hard
          ? op === T
            ? `${l[0]} fits into ${edges[0]} and into ${edges[2]}. Then the others are ${l[1]} and ${l[2]}, and ${l[1]} times ${l[2]} is ${edges[1]}. It works!`
            : `The boxes make ${all}. Half is ${dec(all / 2)}, that is all three circles. Take away ${edges[1]} and the top circle is ${l[0]}.`
          : `${l[show]} ${op === T ? 'times what makes' : 'and what make'} ${e}? It is ${next}. ${op === T ? 'Each circle is a missing times number.' : 'Each circle is a missing part.'} Around the ring you go!`,
        b: { k: 'ring', op, corners: l, edges },
      },
    });
  },
});

// ---------- cards on lines ----------
// Every way to lay the cards so that all lines make the same.
function layouts(shape, cards, goal) {
  const L = SPOTS[shape].lines,
    n = cards.length,
    out = [],
    at = Array(n).fill(null),
    used = Array(n).fill(false);
  const fine = () => {
    const s = L.filter((l) => l.every((i) => at[i] !== null)).map((l) => dec(sum(l.map((i) => cards[at[i]]))));
    return s.every((v) => v === (goal ?? s[0]));
  };
  const go = (i) => {
    if (i === n) {
      out.push(at.slice());
      return;
    }
    for (let c = 0; c < n; c++)
      if (!used[c]) {
        used[c] = true;
        at[i] = c;
        if (fine()) go(i + 1);
        used[c] = false;
        at[i] = null;
      }
  };
  go(0);
  return out;
}
const HUB = { vee: 'corner spot', plus: 'middle spot', wheel: 'middle spot' };
def('magic_lines', {
  about: 'Lay number cards on crossing lines so that every line makes the same number.',
  args: {
    shape: 'vee (5 cards), plus (5), tri (6) or wheel (7)',
    from: 'smallest card, normal 0 to 3',
    step: 'from card to card, normal 1',
    goal: 'false: he has to find out what every line makes',
    give: 'how many cards lie there already',
  },
  ex: [
    { shape: 'vee' },
    { shape: 'plus' },
    { shape: 'tri' },
    { shape: 'wheel' },
    { shape: 'plus', goal: false },
    { shape: 'tri', from: 10, step: 10 },
  ],
  run(r, a) {
    const shape = a.shape || 'plus',
      n = SPOTS[shape].at.length,
      step = a.step || 1,
      from = a.from ?? (n < 6 ? ri(r, 0, 1) : ri(r, 1, 3)),
      cards = range(0, n - 1).map((i) => dec(from + i * step)),
      all = layouts(shape, cards),
      best = pick(r, all);
    const line = (q) => q.map((i) => cards[best[i]]),
      goal = dec(sum(line(SPOTS[shape].lines[0]))),
      stay = shuffle(r, range(0, n - 1)).slice(0, a.give || 0),
      hub = cards[best[shape === 'vee' ? 2 : 0]],
      total = dec(sum(cards)),
      tri = shape === 'tri';
    const b = {
      k: 'lines',
      shape,
      cards,
      ...(a.goal === false ? {} : { goal }),
      ...(stay.length ? { stay, put: best.map((c, i) => (stay.includes(i) ? c : null)) } : {}),
      hands: 'cards',
    };
    const each = dec((total - hub) / SPOTS[shape].lines.length);
    return puzzle({
      tale: tale(r, [
        '{M} sorts his {T} on magic lines. If one line is heavier, the floor burps.',
        '{A} says every line must taste the same.',
        'Number cards! {A} shuffled them with sticky feet.',
        '{B} wants all the lines to be fair. {B} is very strict about lines.',
      ]),
      ask: a.goal === false ? 'Lay the cards so that every line makes the same number.' : `Lay the cards so that every line makes ${goal}.`,
      b,
      slips: [
        EMPTY,
        broke(
          'line',
          a.goal === false
            ? 'The lines are not the same yet. Add up each one. Which card could swap?'
            : `One line does not make ${goal} yet. Add up each line, then swap two cards.`,
        ),
      ],
      hints: tri
        ? [
            { say: 'Look at the corners. A corner card is in two lines, a side card is only in one.' },
            { say: `All cards together make ${total}. The three lines together make ${dec(goal * 3)}. The extra comes from the corners!` },
          ]
        : [
            { say: `The ${HUB[shape]} is special. The card there is in every line.` },
            { say: 'So leave that spot for last. Make pairs with the other cards that are worth the same.' },
            { say: 'Try a small card with a big card. Small and big makes a fair pair. Which card has no partner?' },
          ],
      aha: {
        say: tri
          ? `The corners are ${[0, 1, 2].map((i) => cards[best[i]]).join(', ')}. They count two times, and that gives the ${dec(goal * 3 - total)} extra. Every line makes ${goal}.`
          : `With ${hub} in the ${HUB[shape]}, the rest splits into pairs of ${each}. ${each} and ${hub} make ${goal} on every line.`,
        b: { k: 'lines', shape, cards, put: best, goal },
      },
    });
  },
});

// ---------- grids with sums ----------
// Which boxes can be emptied so that there is always a line with just one empty box to go on with.
function peel(r, R, C, lines, keep) {
  const holes = [];
  for (const c of shuffle(r, cellsOf(R, C))) {
    const l = [...holes, c];
    let left = l.slice();
    for (let go = true; go;) {
      go = false;
      for (const q of lines) {
        const m = q.filter((x) => has(left, x));
        if (m.length === 1) {
          left = left.filter((x) => !same(x, m[0]));
          go = true;
        }
      }
    }
    if (!left.length && R * C - l.length >= keep) holes.push(c);
  }
  return holes;
}
const rowsCols = (R, C) => [
  ...range(0, R - 1).map((i) => range(0, C - 1).map((j) => [i, j])),
  ...range(0, C - 1).map((j) => range(0, R - 1).map((i) => [i, j])),
];
def('sum_square', {
  about: 'A square of numbers with the sum of every row and column. Some numbers are missing.',
  args: {
    r: 'rows, 2 or 3',
    c: 'columns, 2 to 4',
    max: 'biggest number',
    give: 'how many numbers stay',
    step: 'count in tens (10), in tenths (0.1) and so on',
    op: '+ (normal) or ×',
  },
  ex: [
    { r: 2, c: 2, max: 5, give: 1 },
    { r: 3, c: 3, max: 9, give: 4 },
    { r: 2, c: 3, max: 6, give: 2, op: T },
  ],
  run(r, a) {
    const R = a.r || 3,
      C = a.c || 3,
      op = a.op || '+',
      step = a.step || 1,
      g = grid(R, C, () => dec(ri(r, 1, a.max || 9) * step)),
      holes = peel(r, R, C, rowsCols(R, C), a.give ?? 4),
      tot = (l) => dec(l.reduce((x, y) => put(op, x, y))),
      sumR = g.map(tot),
      sumC = range(0, C - 1).map((j) => tot(g.map((l) => l[j]))),
      seen = g.map((l, i) => l.map((v, j) => (has(holes, [i, j]) ? null : v))),
      word = op === T ? 'multiplied' : 'together';
    return puzzle({
      tale: tale(r, [
        '{M} ate some numbers out of this square. The sums tasted bad, so he left them.',
        '{A} spilled juice on the number square.',
        '{A} hid numbers from {B}, but forgot to hide the sums.',
        'A snail walked over this square and took a few numbers home.',
      ]),
      ask:
        op === T
          ? 'Multiply every row and every column. You must get the number at its end.'
          : 'Every row and every column makes the number at its end.',
      mode: 'fill',
      b: { k: 'cells', rule: 'sums', op, g: seen, sumR, sumC, hands: 'fill' },
      slips: [EMPTY, broke('line', `One row or column does not make its number yet. The green ones are right.`)],
      hints: [
        { say: 'Find a row or a column where only one box is empty. Always start there.' },
        {
          say: `The numbers in the line ${word} make the number at the end. So what is still missing?`,
          b:
            op === T
              ? { k: 'cells', rule: 'sums', op, g: [[2, 4]], sumR: [8], sumC: [null, null] }
              : { k: 'cells', rule: 'sums', g: [[2, 5]], sumR: [7], sumC: [null, null] },
        },
        { say: 'Every box you fill helps the next line. Look for a new line with just one empty box.' },
      ],
      aha: {
        say: `One box at a time, and each one opened the next. The top row is ${g[0].join(op === T ? ' times ' : ' and ')}, and that makes ${sumR[0]}.`,
        b: { k: 'cells', rule: 'sums', op, g, sumR, sumC },
      },
    });
  },
});
const LOSHU = [
  [2, 7, 6],
  [9, 5, 1],
  [4, 3, 8],
];
const spin = (g) => g[0].map((_, j) => g.map((l) => l[j]).reverse());
def('magic_square', {
  about: 'A real magic square: every row, column and slanted line makes the same number.',
  args: {
    from: 'smallest number, normal 1',
    step: 'from number to number, normal 1',
    give: 'how many numbers stay, 3 to 7',
    secret: 'true: the magic number is not told, but one line is full',
  },
  ex: [{ give: 6 }, { give: 4 }, { from: 2, step: 2, give: 4 }, { give: 5, secret: true }, { from: 0.1, step: 0.1, give: 4 }],
  run(r, a) {
    let m = LOSHU;
    for (let i = ri(r, 0, 3); i > 0; i--) m = spin(m);
    if (chance(r, 0.5)) m = m.map((l) => l.slice().reverse());
    const g = m.map((l) => l.map((v) => dec((a.from ?? 1) + (v - 1) * (a.step || 1)))),
      goal = dec(sum(g[0])),
      lines = [
        ...rowsCols(3, 3),
        [
          [0, 0],
          [1, 1],
          [2, 2],
        ],
        [
          [0, 2],
          [1, 1],
          [2, 0],
        ],
      ];
    const holes = tries(() => {
        const h = peel(r, 3, 3, lines, a.give || 4);
        return h.length === 9 - (a.give || 4) && (!a.secret || lines.some((l) => l.every((c) => !has(h, c)))) && h;
      }),
      seen = g.map((l, i) => l.map((v, j) => (has(holes, [i, j]) ? null : v)));
    return puzzle({
      tale: tale(r, [
        'This square is so magic that {M} is scared of it.',
        'A very old turtle had this square on its back. True story! {A} added the burps.',
        '{A} found a magic square under {N}.',
        'Rows, columns, slanted lines: they all make the same!',
      ]),
      ask: a.secret
        ? 'All lines make the same, slanted ones too. Find the magic number, then fill it in.'
        : `Every line makes ${goal}. Rows, columns and the two slanted ones!`,
      mode: 'fill',
      b: { k: 'cells', rule: 'sums', diag: true, goal, ...(a.secret ? { mute: true } : {}), g: seen, hands: 'fill' },
      slips: [EMPTY, broke('line', `One line does not make ${a.secret ? 'the magic number' : goal} yet. Check the slanted ones too.`)],
      hints: [
        ...(a.secret ? [{ say: 'One line is full already. Add it up, and you have the magic number.' }] : []),
        { say: 'Find a line with two numbers and one empty box. It can be a row, a column or a slanted one.' },
        { say: 'Add the two numbers you see. How much is missing to the magic number?' },
      ],
      aha: {
        say: `All 8 lines make ${goal}. And look at the middle: ${g[1][1]}. The magic number is always three times the middle one!`,
        b: { k: 'cells', rule: 'sums', diag: true, goal, g },
      },
    });
  },
});

// ---------- no repeats: cages and snacks ----------
const latin = (r, n) => {
  const a = shuffle(r, range(0, n - 1)),
    b = shuffle(r, range(0, n - 1)),
    c = shuffle(r, range(1, n));
  return grid(n, n, (i, j) => c[(a[i] + b[j]) % n]);
};
// Counts the ways to finish a no-repeat square, two at most: more than one is one too many.
export function fillings(g, { cages = [], box } = {}, max = 2) {
  const n = g.length,
    q = g.map((l) => l.slice()),
    open = cellsOf(n, n).filter(([i, j]) => q[i][j] === null),
    cage = (c) => cages.find((x) => has(x.c, c));
  let k = 0;
  const free = (i, j, v) =>
    !q[i].includes(v) &&
    !q.some((l) => l[j] === v) &&
    !(
      box &&
      cellsOf(n, n).some(
        ([a, b]) => q[a][b] === v && Math.floor(a / box[0]) === Math.floor(i / box[0]) && Math.floor(b / box[1]) === Math.floor(j / box[1]),
      )
    );
  const caged = (c) => {
    const x = cage(c);
    if (!x) return true;
    const v = x.c.map(([i, j]) => q[i][j]);
    return v.includes(null) || cageOk(x.t, v);
  };
  const go = (d) => {
    if (d === open.length) {
      k++;
      return;
    }
    const [i, j] = open[d];
    for (let v = 1; v <= n && k < max; v++)
      if (free(i, j, v)) {
        q[i][j] = v;
        if (caged([i, j])) go(d + 1);
        q[i][j] = null;
      }
  };
  go(0);
  return k;
}
function cagesFor(r, g, ops, size) {
  const n = g.length,
    left = shuffle(r, cellsOf(n, n)),
    out = [];
  while (left.length) {
    const c = [left.shift()],
      want = chance(r, 0.1) ? 1 : ri(r, 2, size);
    while (c.length < want) {
      const next = shuffle(
        r,
        c.flatMap((q) => around(q, n, n)).filter((q) => has(left, q)),
      )[0];
      if (!next) break;
      c.push(next);
      left.splice(
        left.findIndex((q) => same(q, next)),
        1,
      );
    }
    const v = c.map(([i, j]) => g[i][j]),
      hi = Math.max(...v),
      lo = Math.min(...v),
      can = ops.filter((o) => (o === '−' ? c.length === 2 && hi > lo : o === '÷' ? c.length === 2 && hi % lo === 0 && hi > lo : true)),
      op = c.length === 1 ? '' : pick(r, can.length ? can : ['+']);
    out.push({ c, t: (op === '−' ? hi - lo : op === '÷' ? hi / lo : op === T ? v.reduce((x, y) => x * y) : sum(v)) + op });
  }
  return out;
}
const SIGN = {
  '+': 'plus: add them up',
  '−': 'minus: the big one take away the small one',
  '×': 'times: multiply them',
  '÷': 'divided: the big one shared by the small one',
};
def('monster_cages', {
  about: 'Every row and column has each number once. The numbers in a cage make the target in its corner.',
  args: { n: '3 (numbers 1 to 3) or 4 (numbers 1 to 4)', ops: 'signs in the cages, like "+", "+−" or "+−×÷"', size: 'biggest cage, 2 or 3' },
  ex: [
    { n: 3, ops: '+' },
    { n: 3, ops: '+−' },
    { n: 4, ops: '+−' },
    { n: 4, ops: '+×', size: 3 },
    { n: 4, ops: '+−×÷' },
  ],
  run(r, a) {
    const n = a.n || 3,
      ops = [...(a.ops || '+')],
      g = latin(r, n),
      empty = grid(n, n, () => null),
      list = tries(() => {
        const c = cagesFor(r, g, ops, a.size || 2);
        return c.filter((q) => q.c.length === 1).length <= (n === 3 ? 2 : 3) && fillings(empty, { cages: c }) === 1 && c;
      }, 1500);
    const used = ops.filter((o) => list.some((c) => c.t.endsWith(o)));
    return puzzle({
      tale: tale(r, [
        '{M} keeps his numbers in cages. They bite.',
        'Zookeeper {A} needs help: no number may sit twice in a row!',
        'The numbers are grumpy today. Two of the same in one row and they start to burp.',
        '{A} feeds the number zoo with {T}.',
      ]),
      ask: `Use 1 to ${n}. No number twice in a row or column. Each cage makes its target.`,
      mode: 'fill',
      b: { k: 'cells', rule: 'latin', g: empty, cages: list, hands: 'fill' },
      slips: [
        EMPTY,
        broke('repeat', 'Oh no, two of the same in one row or column! They are fighting already.'),
        broke('cage', 'One cage does not make its target yet. Look at the number and the sign in its corner.'),
        broke('range', `Only the numbers 1 to ${n} live here.`),
      ],
      hints: [
        {
          say: list.some((c) => c.c.length === 1)
            ? 'A cage with just one box is a gift. Fill it first.'
            : 'Look for a cage with a very small or very big target. It has just one way to fit.',
        },
        { say: `The sign tells you what to do. ${used.map((o) => o + ' means ' + SIGN[o]).join('. ')}.`.replace(/([+−×÷]) means /g, '') },
        { say: 'Is one row almost full? Then only one number is still missing there.' },
      ],
      aha: {
        say: `Every row and every column has 1 to ${n}, and every cage is happy. You never had to guess, only to think who still fits!`,
        b: { k: 'cells', rule: 'latin', g, cages: list },
      },
    });
  },
});
def('snack_sudoku', {
  about: 'Every row and every column (and every room) gets each snack once.',
  args: { n: '3 or 4 snacks', give: 'how many are there already' },
  ex: [
    { n: 3, give: 5 },
    { n: 3, give: 4 },
    { n: 4, give: 8 },
    { n: 4, give: 6 },
  ],
  run(r, a) {
    const n = a.n || 3,
      box = n === 4 ? [2, 2] : undefined,
      rule = box ? { box } : {},
      g = tries(() => {
        const q = latin(r, n);
        return (
          fillings(q, rule) === 1 &&
          (!box || [0, 2].every((i) => [0, 2].every((j) => new Set([q[i][j], q[i][j + 1], q[i + 1][j], q[i + 1][j + 1]]).size === 4))) &&
          q
        );
      }, 3000),
      seen = g.map((l) => l.slice());
    let left = n * n;
    for (const [i, j] of shuffle(r, cellsOf(n, n))) {
      if (left <= (a.give || n + 1)) break;
      const v = seen[i][j];
      seen[i][j] = null;
      if (fillings(seen, rule) === 1) left--;
      else seen[i][j] = v;
    }
    const pics = shuffle(r, ['cookie', 'apple', 'frog', 'star', 'fish', 'heart', 'donut', 'carrot']).slice(0, n),
      b = { k: 'cells', rule: 'latin', ...rule, pics };
    return puzzle({
      tale: tale(r, [
        '{A} packs the snack shelf. The same snack twice in a row makes {M} yell!',
        'Lunch time! {A} wants every row to be different.',
        '{M} only eats from a perfect shelf.',
      ]),
      ask: `Each snack goes once in every row${box ? ', every column and every room' : ' and every column'}. Tap to change it.`,
      b: { ...b, g: seen, hands: 'spin' },
      slips: [
        EMPTY,
        broke('repeat', 'Look, the same snack two times in one line! One of them has to go.'),
        broke('room', 'Two of the same in one room! Every room of four boxes gets each snack once.'),
      ],
      hints: [
        { say: 'Find a row or a column with just one empty box. Which snack is missing there?' },
        { say: 'Look at one empty box. Cross out what is already in its row, then what is in its column. What is left?' },
      ],
      aha: { say: `All ${n} snacks are in every row and in every column. Only one fits each time. That is thinking, not guessing!`, b: { ...b, g } },
    });
  },
});

// ---------- number snake ----------
function snakePath(r, R, C) {
  const all = R * C;
  return tries(() => {
    const p = [pick(r, cellsOf(R, C))];
    while (p.length < all) {
      const free = (c) => around(c, R, C).filter((q) => !has(p, q)),
        next = shuffle(r, free(p.at(-1))).sort((a, b) => free(a).length - free(b).length)[0];
      if (!next) return null;
      p.push(next);
    }
    return p;
  }, 2000);
}
// How many snakes fit these numbers? at[i] is where number i must be, or null.
export function snakes(R, C, at, max = 2) {
  const all = R * C,
    fixed = (c) => at.findIndex((q) => q && same(q, c));
  let k = 0;
  const go = (p) => {
    if (p.length === all) {
      k++;
      return;
    }
    for (const c of around(p.at(-1), R, C))
      if (k < max && !has(p, c)) {
        const f = fixed(c),
          want = at[p.length];
        if (want ? same(want, c) : f < 0) go([...p, c]);
      }
  };
  if (at[0]) go([at[0]]);
  else for (const c of cellsOf(R, C)) if (fixed(c) < 0) go([c]);
  return k;
}
def('number_snake', {
  about: 'The numbers make a snake: each one touches the next. Fill in the ones that hide.',
  args: { r: 'rows, 2 to 4', c: 'columns, 3 to 5', from: 'first number, normal 1', step: 'count by, normal 1', give: 'how many numbers are shown' },
  ex: [
    { r: 2, c: 3, give: 3 },
    { r: 3, c: 3, give: 4 },
    { r: 3, c: 4, from: 5, step: 5, give: 5 },
    { r: 4, c: 4, give: 6 },
    { r: 3, c: 4, from: 0.1, step: 0.1, give: 5 },
  ],
  run(r, a) {
    const R = a.r || 3,
      C = a.c || 3,
      step = a.step || 1,
      n = R * C;
    const [p, at] = tries(() => {
      const q = snakePath(r, R, C),
        show = q.map((c) => c);
      let left = n;
      for (const i of shuffle(r, range(1, n - 2))) {
        if (left <= (a.give || 4)) break;
        show[i] = null;
        if (snakes(R, C, show) === 1) left--;
        else show[i] = q[i];
      }
      return left <= (a.give || 4) + 1 && [q, show];
    }, 60);
    const val = (i) => dec((a.from ?? 1) + i * step),
      g = grid(R, C, (i, j) => val(p.findIndex((c) => same(c, [i, j])))),
      seen = grid(R, C, (i, j) => (at.some((c) => c && same(c, [i, j])) ? g[i][j] : null)),
      last = val(n - 1);
    return puzzle({
      tale: tale(r, [
        'A number snake fell asleep on the floor. Some of its spots rubbed off!',
        '{A} has a pet snake who can count. It is very proud.',
        'Do not step on the snake! It burps when you do.',
        '{M} tried to knit a scarf. It came out as a snake.',
      ]),
      ask:
        step === 1
          ? `Go from ${val(0)} to ${last}. Each number touches the next one.`
          : `Count by ${step} from ${val(0)} to ${commas(last)}. Each number touches the next.`,
      mode: 'fill',
      b: { k: 'cells', rule: 'snake', step, g: seen, hands: 'fill' },
      slips: [
        EMPTY,
        broke('repeat', 'One number is there two times. The snake has only one of each.'),
        broke('snake', 'The snake is torn somewhere. Every number must touch the next one, up, down or beside. No corners!'),
      ],
      hints: [
        { say: 'Find two numbers with a gap of just one between them. Which box touches both?' },
        { say: 'Corners are tricky for a snake. It can only go in one side and out the other.' },
        { say: 'Follow the snake with your finger. If it leaves a box alone, that box can never be reached again.' },
      ],
      aha: {
        say: `There it goes, from ${val(0)} to ${commas(last)}, and not one box is left out. Look at that beautiful snake!`,
        b: { k: 'cells', rule: 'snake', step, g },
      },
    });
  },
});

// ---------- paths over stones ----------
const steps = (p) => p.length - 1;
def('snack_trail', {
  about: 'Walk to the flag and eat every number on the way. The snacks must make exactly the goal.',
  args: {
    r: 'rows, 3 or 4',
    c: 'columns, 3 to 5',
    max: 'biggest number',
    step: 'count in tens (10), in tenths (0.1) and so on',
    op: '+ (normal) or ×',
  },
  ex: [
    { r: 3, c: 3, max: 3 },
    { r: 3, c: 4, max: 9 },
    { r: 3, c: 3, max: 4, op: T },
    { r: 3, c: 4, max: 9, step: 0.1 },
  ],
  run(r, a) {
    const R = a.r || 3,
      C = a.c || 3,
      op = a.op || '+',
      from = [0, 0],
      to = [R - 1, C - 1],
      all = ways(R, C, from, to),
      tot = (g, p) => dec(p.map(([i, j]) => g[i][j]).reduce((x, y) => put(op, x, y)));
    const [g, p] = tries(() => {
      const q = grid(R, C, () => dec(ri(r, 1, a.max || 9) * (a.step || 1))),
        w = pick(r, all),
        t = tot(q, w);
      return new Set(q.flat()).size > 1 && all.filter((x) => tot(q, x) === t).length <= (R * C > 9 ? 3 : 2) && (op !== T || t <= 400) && [q, w];
    });
    const goal = tot(g, p),
      l = p.map(([i, j]) => g[i][j]),
      b = { k: 'walk', rule: 'sum', op, goal, g, from, to };
    return puzzle({
      tale: tale(r, [
        '{M} is on a diet. He may eat exactly one amount, not a crumb more.',
        '{A} walks to the flag and eats every number on the way. Crunch!',
        'Numbers taste best when they make just the right burp.',
        '{A} left a trail of {T}. {B} eats all of it.',
      ]),
      ask:
        op === T
          ? `Walk to the flag. Multiply all the stones you step on and get exactly ${goal}.`
          : `Walk to the flag. All the numbers you step on make exactly ${goal}.`,
      how: `Walk to the flag. ${op === T ? `Multiply every number he steps on. It must be` : 'The numbers he steps on must make'} exactly ${goal}. The first and the last one count too.`,
      b: { ...b, hands: 'walk' },
      slips: [
        broke('end', 'He is not at the flag yet. Keep walking, one stone at a time.'),
        broke('sum', `He is at the flag, but the snacks do not make ${goal}. Add them up again. Too much or too little?`),
      ],
      hints: [
        { say: 'The first and the last stone are always eaten. How much do those two make already?' },
        {
          say:
            op === T
              ? 'Which stones can never be on the way, because the goal cannot be shared by them?'
              : 'Take that away from the goal. The stones in between must make the rest.',
        },
        { say: 'Try a short way first. Too little? Then take a longer way around. Too much? Leave a big number out.' },
      ],
      aha: {
        say: `${l.join(op === T ? ' times ' : ' and ')} ${op === T ? 'is' : 'make'} ${goal}. Exactly full, and here comes the burp!`,
        b: { ...b, path: p },
      },
    });
  },
});
// What the stones have to be. good and bad make a number (or a little sum) that fits, or that nearly fits.
const primes = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97];
const EQUAL = {
  '1/2': ['2/4', '3/6', '4/8', '5/10', '6/12'],
  '1/3': ['2/6', '3/9', '4/12'],
  '2/3': ['4/6', '6/9', '8/12'],
  '1/4': ['2/8', '3/12'],
  '3/4': ['6/8', '9/12'],
  '3/2': ['6/4', '9/6', '12/8', '1 1/2'],
  1: ['2/2', '3/3', '4/4', '6/6', '8/8'],
  2: ['4/2', '6/3', '8/4', '12/6'],
};
const fact = (r, n, ops, max) => {
  const o = pick(r, [...ops]);
  if (o === '+') {
    const x = ri(r, 0, n);
    return `${x}+${n - x}`;
  }
  if (o === '−') {
    const x = ri(r, n, Math.max(n + 1, max));
    return `${x}−${x - n}`;
  }
  if (o === T) {
    const d = pick(
      r,
      range(1, 12).filter((v) => n % v === 0 && n / v <= 12),
    );
    return d ? `${d}${T}${n / d}` : `1${T}${n}`;
  }
  const y = ri(r, 2, 9);
  return `${n * y}÷${y}`;
};
const STONES = {
  even: (r, a) => ({
    say: 'even numbers',
    good: () => 2 * ri(r, 1, a.max / 2),
    bad: () => 2 * ri(r, 1, a.max / 2) - 1,
    why: 'Even numbers end in 0, 2, 4, 6 or 8. Everybody has a buddy.',
  }),
  odd: (r, a) => ({
    say: 'odd numbers',
    good: () => 2 * ri(r, 1, a.max / 2) - 1,
    bad: () => 2 * ri(r, 1, a.max / 2),
    why: 'Odd numbers end in 1, 3, 5, 7 or 9. One is always left without a buddy.',
  }),
  over: (r, a) => ({
    say: `numbers bigger than ${a.k}`,
    good: () => ri(r, a.k + 1, a.max),
    bad: () => ri(r, 0, a.k),
    why: `Count up from ${a.k}. Every number after it is bigger. ${a.k} itself is not!`,
  }),
  teen: (r) => ({
    say: 'numbers that are ten and some more',
    good: () => ri(r, 11, 19),
    bad: () => pick(r, [1, 2, 4, 5, 7, 8, 9, 10, 20]),
    why: 'Eleven to nineteen all have one full ten and some extra ones.',
  }),
  tens: (r, a) => ({
    say: `numbers with ${a.k} tens`,
    good: () => a.k * 10 + ri(r, 0, 9),
    bad: () =>
      pick(
        r,
        [ri(r, 1, 9) * 10 + a.k, (a.k + 1) * 10 + ri(r, 0, 9), (a.k - 1 || 9) * 10 + ri(r, 0, 9)].filter((v) => Math.floor(v / 10) !== a.k),
      ),
    why: `The tens digit comes first. It must be a ${a.k}.`,
  }),
  mult: (r, a) => ({
    say: a.say === 'mult' ? `multiples of ${a.k}` : `numbers you say when you count by ${a.k}s`,
    good: () => a.k * ri(r, 1, Math.floor(a.max / a.k)),
    bad: () => {
      const v = ri(r, 1, a.max);
      return v % a.k ? v : v + 1;
    },
    why: `Count by ${a.k}s: ${range(1, 5)
      .map((i) => i * a.k)
      .join(', ')}. Those are safe.`,
  }),
  prime: (r, a) => ({
    say: 'prime numbers',
    good: () =>
      pick(
        r,
        primes.filter((p) => p <= a.max),
      ),
    bad: () =>
      pick(
        r,
        range(1, a.max).filter((v) => !primes.includes(v) && (v % 2 || v < 12)),
      ),
    why: 'A prime has just two factors: 1 and itself. 9 and 15 only look like primes, and 1 is not one.',
  }),
  factor: (r, a) => ({
    say: `factors of ${a.k}`,
    good: () =>
      pick(
        r,
        range(1, a.k).filter((v) => a.k % v === 0),
      ),
    bad: () =>
      pick(
        r,
        range(2, a.k).filter((v) => a.k % v && v < 30),
      ),
    why: `A factor goes into ${a.k} with nothing left over.`,
  }),
  makes: (r, a) => ({
    say: `stones that make ${a.k}`,
    good: () => fact(r, a.k, a.ops || '+', a.max),
    bad: () => fact(r, Math.max(0, a.k + pick(r, [-2, -1, 1, 2])), a.ops || '+', a.max),
    why: `Work out the little sum on each stone. Only ${a.k} is safe.`,
  }),
  round: (r, a) => ({
    say: `numbers that round to ${commas(a.k)}`,
    good: () => dec(a.k + ri(r, -5, 4) * (a.unit / 10)),
    bad: () => dec(a.k + pick(r, [-9, -8, -7, -6, 5, 6, 7, 8, 9]) * (a.unit / 10)),
    why: `Halfway or more goes up, less goes down. ${commas(dec(a.k - a.unit / 2))} still goes up to ${commas(a.k)}. But ${commas(dec(a.k + a.unit / 2))} goes up to the next one.`,
  }),
  equal: (r, a) => ({
    say: `fractions equal to ${a.k}`,
    good: () => (a.div && chance(r, 0.5) ? pick(r, [a.k, ...EQUAL[a.k]]).replace('/', '÷') : pick(r, EQUAL[a.k])),
    bad: () =>
      a.div && chance(r, 0.4)
        ? `${ri(r, 3, 8)}÷${ri(r, 2, 3)}`
        : tries(() => {
            const d = pick(r, [3, 4, 5, 6, 8, 10, 12]),
              n = ri(r, 1, d + (+a.k > 1 ? d : 0)),
              [x, y] = String(a.k).includes('/') ? a.k.split('/').map(Number) : [+a.k, 1];
            return n * y !== d * x && `${n}/${d}`;
          }),
    why: a.div
      ? `Sharing is a fraction: 3 ÷ 4 is 3/4. And ${EQUAL[a.k][0]} is just another name for it.`
      : String(a.k) === '1/2'
        ? 'Half means the top is half of the bottom.'
        : `Cut ${a.k} into smaller pieces: ${EQUAL[a.k].slice(0, 3).join(', ')} are all the same amount.`,
  }),
  less: (r, a) => ({
    say: 'fractions smaller than 1/2',
    good: () =>
      tries(() => {
        const d = pick(r, [3, 4, 5, 6, 8, 10]),
          n = ri(r, 1, d);
        return 2 * n < d && `${n}/${d}`;
      }),
    bad: () =>
      tries(() => {
        const d = pick(r, [3, 4, 5, 6, 8, 10]),
          n = ri(r, 1, d);
        return 2 * n >= d && `${n}/${d}`;
      }),
    why: 'Take half of the bottom number. If the top is less than that, it is smaller than 1/2.',
    a,
  }),
};
def('stone_path', {
  about: 'Step only on the right stones: even ones, primes, stones that make 10, fractions equal to 1/2 and so on.',
  args: {
    of: Object.keys(STONES).join(', '),
    k: 'the number it is about (for over, tens, mult, factor, makes, round, equal)',
    max: 'biggest number on a stone',
    ops: 'for makes: the signs, like "+−"',
    unit: 'for round: 10, 100, 1, 0.1 ...',
    say: 'mult: say "multiples of"',
    div: 'equal: true also writes 3 ÷ 4',
    r: 'rows, 3 to 5',
    c: 'columns, 3 to 6',
  },
  ex: [
    { of: 'over', k: 5, max: 10 },
    { of: 'even', max: 30 },
    { of: 'makes', k: 10, ops: '+', max: 20 },
    { of: 'mult', k: 6, max: 72 },
    { of: 'prime', max: 50, r: 4, c: 5 },
    { of: 'factor', k: 24 },
    { of: 'round', k: 40, unit: 10 },
    { of: 'equal', k: '1/2' },
    { of: 'less' },
  ],
  run(r, a) {
    const o = { of: 'even', max: 20, ...a },
      S = STONES[o.of](r, o),
      R = a.r || 4,
      C = a.c || 5,
      from = [0, 0],
      to = [R - 1, C - 1],
      p = winding(r, R, C, from, to, R + C + (R * C > 12 ? 1 : -1)) || winding(r, R, C, from, to, R + C - 1);
    const g = grid(R, C, (i, j) => (has(p, [i, j]) ? S.good() : S.bad())),
      wide = o.of === 'makes',
      b = { k: 'walk', rule: 'only', good: p, g, from, to };
    return puzzle({
      tale: tale(r, [
        'The wrong stones wobble, and under them is a swamp of {T}.',
        '{A} must cross the swamp. {M} is taking a bath in it. Ew!',
        'Hop, hop! One wrong stone and it burps you right back.',
        '{A} dropped a sock on the other side. Somebody has to get it.',
      ]),
      ask: `Walk to the flag. Step only on ${S.say}.`,
      b: { ...b, hands: 'walk' },
      slips: [
        broke('end', 'You are not at the flag yet. Which stone next to you is safe?'),
        broke('step', `One of those stones is a wobbly one! ${S.why}`),
      ],
      hints: [
        { say: S.why },
        { say: 'Look at all the stones that touch you. Check each one. Only one of them goes on.' },
        { say: 'Stuck? Start at the flag and walk back.' },
      ],
      aha: {
        say: `Safe! ${p
          .slice(0, wide ? 2 : 4)
          .map(([i, j]) => String(g[i][j]).replace(/[+−×÷]/, ' $& '))
          .join(wide ? ' and ' : ', ')} and all the others ${wide ? `make ${o.k}` : `are ${S.say}`}. ${steps(p)} steps and no wet socks.`,
        b: { ...b, path: p },
      },
    });
  },
});
const oneOf = (r, p) => dec(ri(r, 1, 10 ** p - 1) / 10 ** p); // 0.7 or 0.35
const FRACS = ['1/8', '1/6', '1/5', '1/4', '1/3', '3/8', '2/5', '1/2', '3/5', '5/8', '2/3', '3/4', '4/5', '5/6', '7/8', '9/10'];
def('climb_path', {
  about: 'Every step must go to a bigger number. Find the way up.',
  args: {
    of: 'whole (normal), frac (fractions) or dec (decimals)',
    max: 'whole: biggest number',
    r: 'rows, 3 or 4',
    c: 'columns, 3 to 5',
    places: 'dec: 1 to 3 decimal places',
  },
  ex: [{ max: 10, r: 3, c: 3 }, { max: 100 }, { max: 1000 }, { of: 'frac', r: 3, c: 3 }, { of: 'dec', places: 2 }],
  run(r, a) {
    const R = a.r || 3,
      C = a.c || 4,
      from = [0, 0],
      to = [R - 1, C - 1],
      size = (t) => (typeof t === 'string' ? t.split('/').reduce((x, y) => x / y) : t);
    const some = (n) => {
      if (a.of === 'frac') return shuffle(r, FRACS).slice(0, n);
      const top = a.max || 100,
        out = new Set(),
        P = a.places || 2;
      while (out.size < n) out.add(a.of === 'dec' ? oneOf(r, chance(r, 0.4) && P > 1 ? P - 1 : P) : ri(r, top > 100 ? 100 : 1, top));
      return [...out];
    };
    const [g, p] = tries(() => {
      const w = winding(r, R, C, from, to, R + C - 1),
        l = some(R * C),
        on = shuffle(r, l)
          .slice(0, w.length)
          .sort((x, y) => size(x) - size(y)),
        rest = l.filter((v) => !on.includes(v));
      if (size(on[0]) > size(rest[0] ?? on[1])) return null;
      const q = grid(R, C, (i, j) => {
          const k = w.findIndex((c) => same(c, [i, j]));
          return k >= 0 ? on[k] : rest.pop();
        }),
        at = ([i, j]) => size(q[i][j]),
        up = ways(R, C, from, to, (c, x) => at(c) > at(x.at(-1)), 3);
      return up.length <= 2 && [q, w];
    }, 900);
    const b = { k: 'walk', rule: 'grow', g, from, to },
      l = p.map(([i, j]) => g[i][j]);
    return puzzle({
      tale: tale(r, [
        'The treasure is on top of the mountain. Numbers get bigger all the way up.',
        '{A} climbs up a giant. The giant is asleep. Shhh, no burping!',
        '{M} rolls down if he ever steps on a smaller number.',
        'Up, up, up! {A} smells {T} at the top.',
      ]),
      ask: 'Walk to the flag. Every step must go to a bigger number.',
      b: { ...b, hands: 'walk' },
      slips: [
        broke('end', 'Not at the flag yet. Which stone next to you is bigger?'),
        broke(
          'step',
          a.of === 'frac'
            ? 'One step went down! Compare with 1/2, or think how big the pieces are.'
            : a.of === 'dec'
              ? 'One step went down! Compare the tenths first. More digits does not mean bigger.'
              : 'One step went down! Check each number with the one before it.',
        ),
      ],
      hints: [
        {
          say:
            a.of === 'frac'
              ? 'Use 1/2 as a landmark. Is it smaller than 1/2, or bigger?'
              : a.of === 'dec'
                ? 'Look at the tenths first. Only when they are the same, look at the hundredths.'
                : 'Compare from the front: the biggest place first.',
        },
        { say: 'Do not jump to a very big number too soon. Then nothing bigger is left.' },
        { say: 'You can also start at the flag and go down, always to a smaller number.' },
      ],
      aha: { say: `${l.join(', ')}. Every one is bigger than the last. What a view from up here!`, b: { ...b, path: p } },
    });
  },
});

// ---------- the number chart ----------
def('chart_scrap', {
  about: 'A torn piece of a number chart with just one number on it. Fill in the others.',
  args: {
    max: 'biggest number on the chart',
    cells: 'how many boxes the piece has, 3 to 8',
    step: 'the chart counts by this, normal 1',
    min: 'smallest number',
  },
  ex: [
    { max: 30, cells: 3 },
    { max: 100, cells: 5 },
    { max: 120, min: 80, cells: 6 },
    { max: 1000, step: 10, cells: 6 },
    { max: 3, step: 0.01, cells: 6 },
  ],
  run(r, a) {
    const step = a.step || 1,
      n = a.cells || 5,
      top = Math.round((a.max || 100) / step),
      low = Math.round((a.min || step) / step),
      rows = Math.ceil(top / 10);
    const l = tries(() => {
      const s = [[ri(r, Math.floor((low - 1) / 10), rows - 1), ri(r, 0, 9)]];
      while (s.length < n)
        s.push(
          pick(
            r,
            s.flatMap((c) => around(c, rows, 10)).filter((c) => !has(s, c)),
          ),
        );
      const v = s.map(([i, j]) => i * 10 + j + 1),
        i = s.map((c) => c[0]),
        j = s.map((c) => c[1]);
      return (
        Math.max(...v) <= top &&
        Math.min(...v) >= low &&
        new Set(i).size > 1 &&
        new Set(j).size > 1 &&
        Math.max(...i) - Math.min(...i) < 4 &&
        Math.max(...j) - Math.min(...j) < 5 &&
        s
      );
    });
    const i0 = Math.min(...l.map((c) => c[0])),
      j0 = Math.min(...l.map((c) => c[1])),
      R = Math.max(...l.map((c) => c[0])) - i0 + 1,
      C = Math.max(...l.map((c) => c[1])) - j0 + 1,
      val = (i, j) => dec(((i + i0) * 10 + j + j0 + 1) * step),
      g = grid(R, C, (i, j) => (has(l, [i + i0, j + j0]) ? val(i, j) : '#')),
      show = pick(r, l),
      seen = g.map((q, i) => q.map((v, j) => (v === '#' || same([i + i0, j + j0], show) ? v : null))),
      down = dec(step * 10),
      s0 = val(show[0] - i0, show[1] - j0);
    const mini = {
      k: 'cells',
      rule: 'scrap',
      step,
      g: [
        [dec(step * 11), dec(step * 12)],
        [dec(step * 21), dec(step * 22)],
      ],
    };
    return puzzle({
      tale: tale(r, [
        '{M} bit a piece out of the number chart. Then he burped this piece back out.',
        '{A} found a torn piece of a number chart in a sock.',
        'Rip! {A} sat on the number chart. This piece is all that is left.',
        'A mouse made a bed out of the number chart. Only one number is still clean.',
      ]),
      ask:
        step === 1
          ? 'This piece is from the number chart. Which numbers are missing?'
          : `This chart counts by ${step}, ten in a row. Which numbers are missing?`,
      mode: 'fill',
      b: { k: 'cells', rule: 'scrap', step, g: seen, hands: 'fill' },
      slips: [EMPTY, broke('chart', `One number is in the wrong place. One box to the right is ${step} more, one box down is ${down} more.`, mini)],
      hints: [
        { say: 'Think of the whole chart, with ten numbers in every row. What happens when you go one box to the right?' },
        { say: 'And one box down? You jump over a whole row, and a row has ten boxes.', b: mini },
        { say: `Start at ${s0} and walk box by box. Left is less, right is more. Up is less, down is more.` },
      ],
      aha: {
        say: `One box right is ${step} more, one box down is ${down} more. That is why the chart is so friendly: ${s0} and ${dec(s0 + down)} always sit on top of each other.`,
        b: { k: 'cells', rule: 'scrap', step, g },
      },
    });
  },
});
def('hop_path', {
  about: 'Hop over the number chart in an exact number of hops, around the sleeping monsters.',
  args: {
    max: 'biggest number on the chart',
    r: 'rows, 3 to 5',
    c: 'columns, 4 to 7',
    nap: 'how many sleeping monsters',
    step: 'the chart counts by this, normal 1',
  },
  ex: [
    { max: 30, r: 3, c: 4, nap: 2 },
    { max: 100, r: 4, c: 6, nap: 5 },
    { max: 1000, r: 4, c: 6, nap: 6, step: 10 },
  ],
  run(r, a) {
    const R = a.r || 4,
      C = a.c || 6,
      step = a.step || 1,
      rows = Math.ceil((a.max || 100) / step / 10),
      i0 = ri(r, 0, Math.max(0, rows - R)),
      j0 = ri(r, 0, 10 - C),
      g = grid(R, C, (i, j) => dec(((i + i0) * 10 + j + j0 + 1) * step));
    const near = (x, y) => Math.abs(x[0] - y[0]) + Math.abs(x[1] - y[1]);
    const [from, to, sleep, p] = tries(() => {
      const [x, y, ...z] = shuffle(r, cellsOf(R, C)),
        s = z.slice(0, a.nap ?? 4);
      if (near(x, y) < Math.min(4, R + C - 4)) return null;
      const best = shortest(R, C, x, y, s);
      return best && best.length - 1 > near(x, y) && [x, y, s, best];
    }, 3000);
    const hops = p.length - 1,
      A = g[from[0]][from[1]],
      B = g[to[0]][to[1]],
      b = { k: 'walk', rule: 'hops', hops, look: 'chart', g, from, to, sleep },
      straight = near(from, to);
    return puzzle({
      tale: tale(r, [
        'Shhh! Some monsters fell asleep right on the number chart.',
        '{M} snores like {N}. Do not wake him up!',
        '{A} plays hopscotch on the chart, but the floor is full of sleepers.',
      ]),
      ask: `Hop from ${commas(A)} to ${commas(B)} in exactly ${hops} hops. Do not wake the monsters!`,
      b: { ...b, hands: 'walk' },
      slips: [
        broke('end', `Not at ${commas(B)} yet. Keep hopping!`),
        broke('hops', `You got there, but not in ${hops} hops. Count your hops. Where can you save some?`),
      ],
      hints: [
        {
          say: `How far is it from ${commas(A)} to ${commas(B)}? Count the rows, that is hops of ${dec(step * 10)}. Then count the boxes, that is hops of ${step}.`,
        },
        { say: `Without monsters it is ${straight} hops. You have ${hops}, so there is one little way around.` },
        { say: 'Start from the end, too. Which box next to the flag is free?' },
      ],
      aha: {
        say: `${hops} hops! ${straight} to get there, and ${hops - straight} more to go around the sleepers. Down one row is ${dec(step * 10)} more, one box right is ${step} more.`,
        b: { ...b, path: p },
      },
    });
  },
});
function shortest(R, C, a, b, sleep) {
  let edge = [[a]];
  const seen = [a];
  while (edge.length) {
    const next = [];
    for (const p of edge)
      for (const c of around(p.at(-1), R, C))
        if (!has(seen, c) && !has(sleep, c)) {
          seen.push(c);
          if (same(c, b)) return [...p, c];
          next.push([...p, c]);
        }
    edge = next;
  }
  return null;
}

// ---------- eaten digits and secret codes ----------
const doSum = (op, a, b) => (op === '-' ? a - b : op === 'x' ? a * b : a + b);
const asText = (v, d) => (d ? (v / 10 ** d).toFixed(d) : String(v));
// Fill the holes in every possible way: how many are true? Two is enough to know that it is not a good puzzle.
export function digitWays(op, rows, res, max = 2) {
  const base = [0, 0, 0],
    holes = [];
  [...rows, res].forEach((t, i) => {
    const d = t.replace('.', '');
    [...d].forEach((c, j) => {
      const w = 10 ** (d.length - 1 - j);
      if (c === '_') holes.push([i, w, j === 0 && d.length > 1 ? 1 : 0]);
      else base[i] += +c * w;
    });
  });
  let k = 0;
  const go = (n) => {
    if (n === holes.length) {
      if (doSum(op, base[0], base[1]) === base[2]) k++;
      return;
    }
    const [i, w, low] = holes[n];
    for (let v = low; v < 10 && k < max; v++) {
      base[i] += v * w;
      go(n + 1);
      base[i] -= v * w;
    }
  };
  go(0);
  return k;
}
const D = (n) => [10 ** (n - 1) + (n === 1 ? 1 : 0), 10 ** n - 1];
def('ate_digits', {
  about: 'Monsters ate some digits of a written sum. Put them back.',
  args: {
    op: '+, - or x',
    a: 'digits of the top number',
    b: 'digits of the bottom number',
    holes: 'how many digits are gone',
    dec: 'decimal places, 1 or 2',
    carry: 'true: with trading, false: without',
    top: 'biggest number in the sum',
  },
  ex: [
    { op: '+', a: 2, b: 1, holes: 1, carry: false },
    { op: '+', a: 2, b: 2, holes: 2 },
    { op: '-', a: 3, b: 2, holes: 3 },
    { op: 'x', a: 2, b: 1, holes: 3 },
    { op: '+', a: 3, b: 3, holes: 3, dec: 2 },
  ],
  run(r, a) {
    const op = a.op || '+',
      na = a.a || 2,
      nb = a.b || 2,
      d = a.dec || 0,
      want = a.holes || 2;
    const { full, seen, x, y, z } = tries((i) => {
      const p = ri(r, ...D(na)),
        q = ri(r, ...D(nb)),
        v = doSum(op, p, q);
      if (
        v <= (op === '-' ? 1 : 0) ||
        q < 2 ||
        (a.top && Math.max(p, v) > a.top) ||
        (d && (p % 10 === 0 || q % 10 === 0 || p < 10 ** d || q < 10 ** d))
      )
        return null;
      const trade =
        op === '+'
          ? [...String(p)].reverse().some((c, i) => +c + +([...String(q)].reverse()[i] || 0) > 9)
          : op === '-'
            ? [...String(q)].reverse().some((c, i) => +c > +([...String(p)].reverse()[i] || 0))
            : true;
      if (a.carry != null && trade !== a.carry) return null;
      const f = [p, q, v].map((n) => asText(n, d)),
        spots = f.flatMap((s, i) => [...s].map((c, j) => (c === '.' ? null : [i, j])).filter(Boolean)),
        gone = shuffle(r, spots).slice(0, i > 1200 ? want - 1 : want); // one digit less when four are too many
      if (new Set(gone.map((g) => g[0])).size < Math.min(2, want)) return null;
      const s = f.map((t, i) => [...t].map((c, j) => (has(gone, [i, j]) ? '_' : c)).join(''));
      if (s.some((t) => !/\d/.test(t) && t.length > 1)) return null;
      return digitWays(op, s.slice(0, 2), s[2]) === 1 && { full: f, seen: s, x: f[0], y: f[1], z: f[2] };
    }, 2000);
    const word = { '+': 'plus', '-': 'minus', x: 'times' }[op],
      sample = { '+': { rows: ['_8', '15'], res: '43' }, '-': { rows: ['5_', '17'], res: '36' }, x: { rows: ['1_', '4'], res: '72' } }[op],
      done = { '+': ['28', '15'], '-': ['53', '17'], x: ['18', '4'] }[op];
    return puzzle({
      tale: tale(r, [
        '{M} was hungry and ate some digits right off the page. BURP!',
        '{A} left the homework next to {M}. Never do that.',
        'Crumbs everywhere! Somebody had digits for breakfast.',
        '{A} says the dog ate the homework. The dog says it was {A}.',
      ]),
      ask: 'Which digits did he eat? Make the sum true again.',
      mode: 'fill',
      b: { k: 'digits', op, rows: seen.slice(0, 2), res: seen[2], hands: 'fill' },
      slips: [
        EMPTY,
        broke('sum', 'It is not true yet. Work it out from the right, one place at a time, and watch the trades.'),
        broke('zero', 'A number does not start with 0 here. Try another digit in front.'),
      ],
      hints: [
        { say: 'Start on the right, just like you always do. Is there a place with only one digit gone?' },
        {
          say:
            op === '+'
              ? 'Ask: what plus this digit ends in that one? It can also be a teen. Then a ten moves over.'
              : op === '-'
                ? 'Turn it around: the answer plus the bottom number makes the top number.'
                : 'Which times fact ends in that digit? There may be more than one. The next place tells you which.',
          b: { k: 'digits', op, ...sample },
        },
        { say: 'Did a ten move to the next place? Count it too.', b: { k: 'digits', op, rows: done, res: sample.res } },
      ],
      aha: {
        say: `${commas(x)} ${word} ${commas(y)} is ${commas(z)}. The digits next door gave it away. Every digit has just one place where it fits.`,
        b: { k: 'digits', op, rows: full.slice(0, 2), res: full[2] },
      },
    });
  },
});
const CODES = ['BURP', 'SLIME', 'GLOBE', 'CRUMB', 'STINK', 'GOBLN', 'MUNCH', 'SPLAT', 'WORMS'];
// Try every digit for every letter: how many codes are true?
export function codeWays(op, rows, res, known = {}, max = 2) {
  const all = [...rows, res],
    L = [...new Set(all.join(''))],
    first = new Set(all.filter((t) => t.length > 1).map((t) => t[0])),
    sums = [0, 0, 0],
    used = Array(10).fill(false);
  const worthOf = L.map((c) => all.map((t) => [...t].reduce((x, q, i) => x + (q === c ? 10 ** (t.length - 1 - i) : 0), 0)));
  let k = 0;
  const go = (i) => {
    if (i === L.length) {
      if (doSum(op, sums[0], sums[1]) === sums[2]) k++;
      return;
    }
    const w = worthOf[i],
      told = known[L[i]];
    for (let v = told ?? (first.has(L[i]) ? 1 : 0); v <= (told ?? 9) && k < max; v++) {
      if (used[v]) continue;
      used[v] = true;
      w.forEach((q, j) => {
        sums[j] += q * v;
      });
      go(i + 1);
      w.forEach((q, j) => {
        sums[j] -= q * v;
      });
      used[v] = false;
    }
  };
  go(0);
  return k;
}
def('secret_code', {
  about: 'Every letter stands for one digit. Crack the code so that the sum is true.',
  args: {
    op: '+ or x',
    a: 'digits of the first number',
    b: 'digits of the second number',
    letters: 'most different letters: 3 or 4 for +, up to 5 for x',
    tip: 'true: one letter is told',
  },
  ex: [
    { a: 2, b: 1, letters: 3, tip: true },
    { a: 2, b: 2, letters: 3 },
    { a: 2, b: 2, letters: 4, tip: true },
    { a: 2, b: 2, letters: 4 },
    { op: 'x', a: 2, b: 1, letters: 4 },
  ],
  run(r, a) {
    const op = a.op || '+',
      most = a.letters || 3;
    const [rows, res, map, tip] = tries(() => {
      const x = ri(r, ...D(a.a || 2)),
        y = ri(r, ...D(a.b || 1)),
        z = doSum(op, x, y),
        t = [x, y, z].map(String),
        ds = [...new Set(t.join(''))],
        word = pick(r, CODES);
      if (ds.length > most || ds.length < Math.max(2, most - (op === 'x' ? 1 : 0)) || y < 2) return null;
      const m = Object.fromEntries(ds.map((d, i) => [d, word[i]])),
        l = t.map((s) => [...s].map((d) => m[d]).join('')),
        told = a.tip ? pick(r, ds) : null;
      return codeWays(op, l.slice(0, 2), l[2], told ? { [m[told]]: +told } : {}) === 1 && [l.slice(0, 2), l[2], m, told];
    }, 4000);
    const back = Object.fromEntries(Object.entries(map).map(([d, l]) => [l, d])),
      L = Object.keys(back).sort(),
      nums = [...rows, res].map((t) => [...t].map((c) => back[c]).join('')),
      long = res.length > Math.max(...rows.map((q) => q.length)),
      same2 = rows[0].at(-1) === rows[1].at(-1);
    return puzzle({
      tale: tale(r, [
        '{M} writes his diary in secret code. Of course we read it.',
        'Secret agent {A} got this note. It smells like {T}.',
        'Top secret! Every letter is a digit in disguise.',
        '{A} and {B} have a secret club. This is the door code.',
      ]),
      ask: `Each letter is one digit, and no two letters are the same.${tip ? ` ${map[tip]} is ${tip}.` : ' Crack the code!'}`,
      mode: 'fill',
      b: { k: 'digits', op, rows, res, hands: 'fill' },
      slips: [
        EMPTY,
        broke('twin', 'Two letters have the same digit. Every letter needs its own!'),
        broke('zero', 'A number cannot start with 0. Look at the letter in front.'),
        broke('sum', 'The sum is not true yet. Put your digits in and work it out, from the right.'),
      ],
      hints: [
        {
          say: tip
            ? `Write ${tip} for ${map[tip]} everywhere first. That helps a lot.`
            : long && op === '+'
              ? `The answer is one digit longer. When two numbers are added, that new front digit can only be a 1!`
              : 'Look at the last letters first. What do the ones make?',
        },
        {
          say:
            same2 && op === '+'
              ? 'In the ones, the same letter is there two times. So it is a double!'
              : 'Try a digit for one letter and see what the others must be. If it breaks, try the next one.',
        },
        { say: 'No two letters have the same digit. Cross out the ones you have used.' },
      ],
      aha: {
        say: `${L.map((l) => `${l} is ${back[l]}`).join(', ')}. So the sum says ${nums[0]} ${op === 'x' ? 'times' : 'plus'} ${nums[1]} is ${nums[2]}. Code cracked!`,
        b: { k: 'digits', op, rows: nums.slice(0, 2), res: nums[2] },
      },
    });
  },
});

// ---------- pairs ----------
// How many ways are there to join all neighbours in pairs that make the goal?
export function pairings(g, fits, max = 50) {
  const R = g.length,
    C = g[0].length,
    used = grid(R, C, () => false),
    out = [],
    l = [];
  const go = () => {
    if (out.length >= max) return;
    const c = cellsOf(R, C).find(([i, j]) => !used[i][j]);
    if (!c) {
      out.push(l.slice());
      return;
    }
    for (const q of [
      [c[0], c[1] + 1],
      [c[0] + 1, c[1]],
    ])
      if (q[0] < R && q[1] < C && !used[q[0]][q[1]] && fits(g[c[0]][c[1]], g[q[0]][q[1]])) {
        used[c[0]][c[1]] = used[q[0]][q[1]] = true;
        l.push([c, q]);
        go();
        l.pop();
        used[c[0]][c[1]] = used[q[0]][q[1]] = false;
      }
  };
  go();
  return out;
}
def('pair_up', {
  about: 'Join neighbours two by two, so that every pair makes the goal and nobody is alone.',
  args: {
    r: 'rows, 2 to 4',
    c: 'columns, 3 to 5',
    goal: 'what every pair makes. With den it counts in parts: goal 1, den 8',
    op: '+ (normal) or ×',
    den: 'fractions with this bottom number',
    mixed: 'true: write 1 3/4, not 7/4',
    step: 'count in tens (10), in tenths (0.1) and so on',
    min: 'smallest number',
  },
  ex: [
    { r: 2, c: 3, goal: 5 },
    { r: 3, c: 4, goal: 10 },
    { r: 4, c: 4, goal: 20 },
    { r: 3, c: 4, goal: 24, op: T },
    { r: 3, c: 4, goal: 1, den: 8 },
    { r: 3, c: 4, goal: 4, den: 4, mixed: true },
    { r: 3, c: 4, goal: 10, step: 0.1 },
  ],
  run(r, a) {
    const R = a.r || 3,
      C = a.c || 4,
      op = a.op || '+',
      G = a.den ? a.goal * a.den : a.goal || 10,
      step = a.step || 1,
      low = a.min ?? (G > 5 ? 1 : 0),
      div = range(1, G).filter((v) => G % v === 0 && G / v <= 12 && v <= 12),
      show = (v) =>
        !a.den
          ? dec(v * step)
          : v % a.den === 0
            ? v / a.den
            : a.mixed && v > a.den
              ? `${Math.floor(v / a.den)} ${v % a.den}/${a.den}`
              : `${v}/${a.den}`;
    const fits = (x, y) => put(op, x, y) === G,
      blank = grid(R, C, () => 0),
      all = pairings(blank, () => true, 400);
    const [g, p] = tries(() => {
      const w = pick(r, all),
        q = grid(R, C, () => 0),
        few = G > 16 && op !== T ? range(1, 4).map(() => ri(r, low, G - low)) : null;
      w.forEach(([c, d]) => {
        const v = op === T ? pick(r, div) : few ? pick(r, few) : ri(r, low, G - low),
          f = chance(r, 0.5);
        q[c[0]][c[1]] = f ? v : op === T ? G / v : G - v;
        q[d[0]][d[1]] = f ? (op === T ? G / v : G - v) : v;
      });
      const n = pairings(q, fits, 4).length,
        loose = cellsOf(R, C).filter((c) => around(c, R, C).filter((d) => fits(q[c[0]][c[1]], q[d[0]][d[1]])).length > 1).length;
      return n <= 3 && loose >= Math.min(4, R * C - 4) && [q, w];
    }, 3000);
    const goal = a.den ? a.goal : dec(G * step),
      G2 = g.map((l) => l.map(show)),
      b = { k: 'pairs', goal, op, g: G2 },
      [c, d] = p[0],
      one = [G2[c[0]][c[1]], G2[d[0]][d[1]]];
    return puzzle({
      tale: tale(r, [
        'The numbers go for a walk, and everybody needs a hand to hold.',
        '{M} only dances in pairs. Alone, he trips and burps.',
        'Time to go home! Every number needs a buddy.',
        '{A} is the bus driver. Only pairs may get on the bus.',
      ]),
      ask: `Join neighbors in pairs. ${op === T ? 'Multiply each pair to get' : 'Every pair makes'} ${goal}. Nobody is left alone!`,
      b: { ...b, hands: 'join' },
      slips: [
        broke('left', 'Somebody is still alone. Maybe a pair has to let go and swap partners.'),
        broke('sum', `One pair does not make ${goal}. Tap it to let go, then look for a better friend.`),
      ],
      hints: [
        { say: 'Start with a number that has only one friend next to it. That pair is sure.' },
        {
          say: `For every number ask: ${op === T ? `what times this makes ${goal}?` : `how much more to make ${goal}?`} Then look around it, not across the corner.`,
        },
        { say: 'Someone left over? Let go of the pair beside him and join them another way.' },
      ],
      aha: {
        say: `Everybody holds hands! ${one[0]} ${op === T ? 'times' : 'and'} ${one[1]} make ${goal}, and so does every other pair. The numbers with only one friend had to go first.`,
        b: { ...b, put: p },
      },
    });
  },
});
