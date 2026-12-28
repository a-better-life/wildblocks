// gen/add.js: adding, taking away, missing numbers, the equal sign, and written adding and subtracting.
import { section } from './def.js';
import { ri, pick, chance, until, slip, names, commas, rnd, plural, FOOD, BEASTS, shuffle, sum, range } from './kit.js';
import { columnSlips } from './column.js';
const def = section('Adding and taking away'),
  M = '−';
const eq = (t) => ({ k: 'eq', t });

// ---------- pictures that show the thinking ----------
// Adding to 20: fill the ten first, then the rest.
export function addSteps(a, b) {
  const [x, y] = a >= b ? [a, b] : [b, a],
    n = a + b;
  if (n > 20) return bigAddSteps(a, b);
  if (n <= 10 || x >= 10)
    return [
      {
        say: x === y ? `Two the same. That is a double!` : `Start at ${x}. Count on ${y} more.`,
        b: { k: 'tens', n: x, loose: Math.min(10, y), frames: n > 10 ? 2 : 1 },
      },
      { say: `${a} and ${b} is ${n}.`, b: { k: 'tens', n, b: y, frames: n > 10 ? 2 : 1, cap: `${a} + ${b} = ${n}` } },
    ];
  const up = 10 - x;
  return [
    { say: `Start with the ${x}. It needs ${up} more to make ten.`, b: { k: 'tens', n: x, loose: y, frames: 2 } },
    { say: `Take ${up} from the ${y}. Now you have ten, and ${y - up} left.`, b: { k: 'tens', n: 10, b: up, loose: y - up, frames: 2 } },
    { say: `Ten and ${y - up} is ${n}.`, b: { k: 'tens', n, b: y, frames: 2, cap: `${a} + ${b} = ${n}` } },
  ];
}
export function subSteps(n, a) {
  const l = n - a;
  if (n > 20) return bigSubSteps(n, a);
  if (n <= 10 || a <= n - 10)
    return [
      { say: `Here is ${n}.`, b: { k: 'tens', n, frames: n > 10 ? 2 : 1 } },
      {
        say: `Take away ${a}. ${l} ${l === 1 ? 'is' : 'are'} left.`,
        b: { k: 'tens', n, cross: a, frames: n > 10 ? 2 : 1, cap: `${n} ${M} ${a} = ${l}` },
      },
    ];
  const o = n - 10;
  return [
    { say: `Take away ${o} first. That gets you back to ten.`, b: { k: 'tens', n, cross: o, frames: 2 } },
    { say: `Now take ${a - o} more. ${l} are left.`, b: { k: 'tens', n, cross: a, frames: 2, cap: `${n} ${M} ${a} = ${l}` } },
  ];
}
const pl = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
export function bigAddSteps(a, b) {
  const n = a + b;
  if (n > 999 || !Number.isInteger(n))
    return [
      { say: 'Write them under each other. Ones under ones.', b: { k: 'column', op: '+', a, b, step: 0 } },
      { say: 'Add from the right. Trade when you make ten.', b: { k: 'column', op: '+', a, b, step: 3 } },
      { say: 'Keep going to the left. Done!', b: { k: 'column', op: '+', a, b } },
    ];
  const D = (v) => [Math.floor(v / 100), Math.floor(v / 10) % 10, v % 10],
    [ah, at, ao] = D(a),
    [bh, bt, bo] = D(b),
    h = ah + bh,
    t = at + bt,
    o = ao + bo,
    s = [{ say: `Here are both numbers, ${a} and ${b}.`, b: { k: 'blocks', rows: [a, b] } }],
    P = n > 99 ? 3 : 2; // hundreds only show up when the answer needs them
  s.push({
    say: `Push them together. ${h ? pl(h, 'hundred') + ', ' : ''}${pl(t, 'ten')} and ${pl(o, 'one')}.`,
    b: { k: 'blocks', h, t, o, places: P },
  });
  let H = h,
    T = t,
    O = o;
  if (O >= 10) {
    O -= 10;
    T++;
    s.push({ say: `${o} ones is too many! Trade ten of them for a ten.`, b: { k: 'blocks', h: H, t: T, o: O, places: P } });
  }
  if (T >= 10) {
    T -= 10;
    H++;
    s.push({ say: 'Ten tens? Trade them for a hundred.', b: { k: 'blocks', h: H, t: T, o: O, places: P } });
  }
  s.push({ say: `That makes ${n}.`, b: { k: 'blocks', h: H, t: T, o: O, places: P, cap: `${a} + ${b} = ${n}` } });
  return s;
}
export function bigSubSteps(n, a) {
  const l = n - a;
  if (n > 999 || !Number.isInteger(n))
    return [
      { say: 'Write the big number on top. Ones under ones.', b: { k: 'column', op: '-', a: n, b: a, step: 0 } },
      { say: 'Not enough on top? Break open the next place.', b: { k: 'column', op: '-', a: n, b: a, step: 3 } },
      { say: 'Take away, from right to left.', b: { k: 'column', op: '-', a: n, b: a } },
    ];
  let [h, t, o] = [Math.floor(n / 100), Math.floor(n / 10) % 10, n % 10];
  const [ah, at, ao] = [Math.floor(a / 100), Math.floor(a / 10) % 10, a % 10],
    P = n > 99 ? 3 : 2,
    B = (x) => ({ k: 'blocks', h, t, o, places: P, ...x }),
    s = [{ say: `This is ${n}. We take away ${a}.`, b: B() }];
  if (o < ao && t === 0 && h) {
    h--;
    t += 10;
    s.push({ say: 'There are no tens to open. So break a hundred into ten tens.', b: B() });
  }
  if (o < ao) {
    t--;
    o += 10;
    s.push({ say: `Not enough ones to take ${ao}. Break a ten into ten ones!`, b: B() });
  }
  if (t < at && h) {
    h--;
    t += 10;
    s.push({ say: `Not enough tens. Break a hundred into ten tens.`, b: B() });
  }
  s.push({
    say: `Now take away ${ah ? pl(ah, 'hundred') + ', ' : ''}${pl(at, 'ten')} and ${pl(ao, 'one')}.`,
    b: B({ cross: { ...(ah ? { h: ah } : {}), t: at, o: ao } }),
  });
  h -= ah;
  t -= at;
  o -= ao;
  s.push({ say: `${l} ${l === 1 ? 'is' : 'are'} left.`, b: B({ cap: `${n} ${M} ${a} = ${l}` }) });
  return s;
}
// The wrong answers children really give.
export function addSlips(a, b) {
  const n = a + b,
    o = (a % 10) + (b % 10),
    big = Math.max(a, b),
    sm = Math.min(a, b);
  return [
    o >= 10 && n > 20 && slip('forgot-ten', n - 10),
    o >= 10 &&
      big >= 10 &&
      sm >= 10 &&
      slip('extra-zero', +`${Math.floor(a / 10) + Math.floor(b / 10)}${o}`, `${o} ones do not fit in one seat. Trade ten of them for a ten.`),
    o < 10 &&
      n > 20 &&
      sm >= 10 &&
      slip(
        'extra-ten',
        n + 10,
        a % 10 || b % 10
          ? `${a % 10} and ${b % 10} is less than ten. So there is no new ten this time.`
          : `One ten too many. Count only the tens: ${Math.floor(a / 10)} and ${Math.floor(b / 10)}.`,
      ),
    big >= 10 && sm < 10 && sm > 0 && n < 100 && slip('wrong-place', big + sm * 10, `The ${sm} is ones, not tens. Put it with the ones.`),
    slip('counted-start', n - 1),
    a !== b && sm > 0 && n <= 100 && slip('subtracted', big - sm),
    slip('off-by-one', n + 1),
  ];
}
export function subSlips(n, a) {
  const l = n - a,
    no = n % 10,
    ao = a % 10;
  return [
    no < ao && n > 20 && slip('small-from-big', Math.floor(n / 10) * 10 - Math.floor(a / 10) * 10 + (ao - no)),
    no < ao && n > 20 && slip('kept-ten', l + 10),
    no >= ao && a >= 10 && slip('wrong-place', l + 10, 'Check the tens. One too many is left.'),
    slip('counted-start', l + 1),
    slip('added', n + a),
    l !== a && slip('same-number', a),
    l > 0 && slip('off-by-one', l - 1),
  ];
}

// ---------- how many trades a sum needs, and where ----------
const dg = (v, i) => Math.floor(v / 10 ** i) % 10;
// The places that make a new ten when adding (0 is the ones).
export const carries = (x, y) => {
  const out = [];
  for (let i = 0, c = 0; 10 ** i <= Math.max(x, y); i++) {
    c = dg(x, i) + dg(y, i) + c >= 10 ? 1 : 0;
    if (c) out.push(i);
  }
  return out;
};
// The places that need ten more from the left when taking away.
export const borrows = (n, x) => {
  const out = [];
  for (let i = 0, c = 0; 10 ** i <= n; i++) {
    c = dg(n, i) - c < dg(x, i) ? 1 : 0;
    if (c) out.push(i);
  }
  return out;
};
const SPOT = { ones: 0, tens: 1, hundreds: 2 };
// Does this sum have the number of trades the week asks for?
const tradeFit = (l, a) => (a.trades == null || l.length === a.trades) && (a.spot == null || (l.length > 0 && l[0] === SPOT[a.spot]));
const TRADES = { trades: 'exactly how many trades: 0, 1, 2 or more', spot: 'where the first trade is: ones, tens or hundreds' };
// A shorter number written too far to the left: 245 + 30 as if it were 245 + 300.
const slid = (long, short) => short * 10 ** (String(long).length - String(short).length);

// ---------- facts ----------
def('add_pic', {
  c: ['K.OA.A.1', 'K.OA.A.5', '1.OA.C.5'],
  about: 'Two groups of things in a picture. How many in all?',
  args: { max: 'biggest answer, up to 20' },
  ex: [{ max: 5 }, { max: 10 }],
  run(r, a) {
    const n = ri(r, 2, a.max ?? 10),
      x = ri(r, 1, n - 1),
      y = n - x,
      [t1, t2] = shuffle(r, chance(r, 0.5) ? BEASTS : FOOD).slice(0, 2),
      b = {
        k: 'pic',
        sets: [
          { t: t1, n: x },
          { t: t2, n: y },
        ],
        how: 'rows',
      };
    return {
      ask: `${x} + ${y} = ?`,
      say: `${x} ${plural(t1, x)} and ${y} ${plural(t2, y)}. How many in all?`,
      b,
      ans: n,
      slips: addSlips(x, y),
      steps: [
        { say: `Count the ${plural(t1)}, then keep going.`, b: { ...b, tapped: Array.from({ length: x }, (_, i) => i) } },
        { say: `${x} and ${y} is ${n}.`, b: { ...b, tapped: Array.from({ length: n }, (_, i) => i) } },
      ],
    };
  },
});
def('sub_pic', {
  c: ['K.OA.A.1', 'K.OA.A.5', '1.OA.C.5'],
  about: 'Some things are crossed out. How many are left?',
  args: { max: 'biggest number to start with' },
  ex: [{ max: 5 }, { max: 10 }],
  run(r, a) {
    const n = ri(r, 2, a.max ?? 10),
      x = ri(r, 1, n),
      t = pick(r, [...BEASTS, ...FOOD]),
      b = { k: 'pic', sets: [{ t, n }], how: 'rows', cross: x };
    return {
      ask: `${n} ${M} ${x} = ?`,
      say: `${n} ${plural(t, n)}. ${x} go away. How many are left?`,
      b,
      ans: n - x,
      slips: [
        slip('used-total', n, 'That is how many there were at the start.'),
        slip('same-number', x, 'That is how many went away. Count the ones that stay.'),
        slip('off-by-one', n - x + 1),
        n - x > 0 && slip('off-by-one', n - x - 1),
      ],
      steps: [
        { say: `Start with ${n}.`, b: { ...b, cross: 0 } },
        { say: `${x} go away. Count the rest: ${n - x}.`, b },
      ],
    };
  },
});
def('add_fact', {
  c: ['K.OA.A.5', '1.OA.C.6', '2.OA.B.2'],
  about: 'An adding fact. Good for sprints too.',
  args: { max: 'biggest answer', min: 'smallest answer', past10: 'true: only facts that go past ten', plus: 'only facts with this number' },
  ex: [{ max: 5 }, { max: 10 }, { max: 20, past10: true }, { max: 20 }],
  run(r, a) {
    const m = a.max ?? 10,
      [x, y] = until(
        r,
        () => (a.plus != null ? shuffle(r, [a.plus, ri(r, 0, Math.min(10, m - a.plus))]) : [ri(r, 0, Math.min(10, m)), ri(r, 0, Math.min(10, m))]),
        ([x, y]) => x + y <= m && x + y >= (a.min ?? 1) && (!a.past10 || (x + y > 10 && x < 10 && y < 10)),
      );
    return { ask: `${x} + ${y} = ?`, ans: x + y, slips: addSlips(x, y), steps: addSteps(x, y) };
  },
});
def('sub_fact', {
  c: ['K.OA.A.5', '1.OA.C.6', '2.OA.B.2'],
  about: 'A taking-away fact.',
  args: { max: 'biggest number to start with', past10: 'true: only facts that go back past ten', minus: 'only facts that take away this number' },
  ex: [{ max: 5 }, { max: 10 }, { max: 20, past10: true }],
  run(r, a) {
    const m = a.max ?? 10,
      [n, x] = until(
        r,
        () => [ri(r, 1, m), a.minus ?? ri(r, 0, Math.min(10, m))],
        ([n, x]) => x <= n && n - x <= 10 && (!a.past10 || (n > 10 && x > n - 10 && x < 10)),
      );
    return { ask: `${n} ${M} ${x} = ?`, ans: n - x, slips: subSlips(n, x), steps: subSteps(n, x) };
  },
});
def('make_ten', {
  c: ['K.OA.A.4', '1.OA.C.6'],
  about: 'What goes with it to make ten (or 5, 20, 100)?',
  args: { to: '10, 5, 20 or 100', form: 'blank first, last or any' },
  ex: [{}, { to: 20 }, { to: 100 }],
  run(r, a) {
    const to = a.to || 10,
      st = to === 100 ? pick(r, [10, 10, 5]) : 1,
      x = st * ri(r, 1, to / st - 1),
      y = to - x,
      first = a.form === 'first' || (a.form !== 'last' && chance(r, 0.25)),
      b1 =
        to <= 20
          ? { k: 'tens', n: x, frames: to > 10 ? 2 : 1, ...(to === 5 ? { five: true, frames: undefined } : {}) }
          : { k: 'line', from: 0, to: 100, step: 10, label: 1, marks: [x] };
    if (to === 5) delete b1.frames;
    return {
      ask: first ? `? + ${x} = ${to}` : `${x} + ? = ${to}`,
      say: `${x} and what make ${to}?`,
      ans: y,
      slips: [
        slip('used-total', to),
        slip('off-by-one', y + 1),
        y > 1 && slip('off-by-one', y - 1),
        to === 100 && x % 10 === 0 && slip('digit-only', y / 10, 'Those are tens. How much is that?'),
        to === 100 && slip('extra-ten', y + 10),
        slip('added', to + x),
        slip('same-number', x),
      ],
      steps: [
        { say: to <= 20 ? 'Look at the empty boxes.' : 'How many tens to one hundred?', b: b1 },
        { say: `${x} and ${y} make ${to}.`, b: to <= 20 ? { ...b1, n: to, b: y } : { ...b1, hops: [[x, 100]] } },
      ],
    };
  },
});
def('doubles', {
  c: ['1.OA.C.6', '2.OA.B.2'],
  about: 'Doubles, and doubles plus one.',
  args: { max: 'biggest number to double', near: 'true: doubles plus one' },
  ex: [{ max: 10 }, { max: 9, near: true }],
  run(r, a) {
    const x = ri(r, a.near ? 2 : 1, a.max ?? 10),
      y = a.near ? x + 1 : x,
      s = chance(r, 0.5) ? [x, y] : [y, x],
      n = x + y,
      bd = (l) => ({ k: 'groups', g: 2, each: l, thing: 'bug', box: 'box' });
    return {
      ask: `${s[0]} + ${s[1]} = ?`,
      ans: n,
      slips: [
        a.near && slip('forgot-ten', x * 2, 'That is the double. One more!'),
        slip('off-by-one', n + 1),
        slip('off-by-one', n - 1),
        a.near && slip('extra-ten', n + 1, 'Just one more than the double.'),
      ],
      steps: a.near
        ? [
            { say: `You know ${x} and ${x}. That is ${x * 2}.`, b: bd([x, x]) },
            { say: `One more makes ${n}.`, b: bd([x, y]) },
          ]
        : [
            { say: 'Two groups, just the same.', b: bd([x, x]) },
            { say: `Double ${x} is ${n}.`, b: { k: 'eq', t: `${x} + ${x} = ${n}` } },
          ],
    };
  },
});
def('add_three', {
  c: ['1.OA.A.2', '1.OA.B.3', '2.OA.B.2'],
  about: 'Three small numbers. Look for two that make ten.',
  args: { max: 'biggest answer', ten: 'true: two of them always make ten' },
  ex: [{ max: 20, ten: true }, { max: 20 }],
  run(r, a) {
    const m = a.max ?? 20,
      l = until(
        r,
        () => {
          const x = ri(r, 1, 9),
            y = a.ten ? 10 - x : ri(r, 1, 9);
          return shuffle(r, [x, y, ri(r, 1, 9)]);
        },
        (v) => sum(v) <= m,
      ),
      n = sum(l),
      pr = [
        [0, 1, 2],
        [0, 2, 1],
        [1, 2, 0],
      ].find(([i, j]) => l[i] + l[j] === 10) || [0, 1, 2],
      p2 = l[pr[0]] + l[pr[1]],
      rest = l[pr[2]];
    return {
      ask: `${l.join(' + ')} = ?`,
      ans: n,
      slips: [slip('missed-one', l[0] + l[1]), slip('missed-one', l[1] + l[2]), slip('missed-one', l[0] + l[2]), slip('off-by-one', n + 1)],
      steps: [
        {
          say: `${l[pr[0]]} and ${l[pr[1]]} make ${p2}. ${p2 === 10 ? 'Do those first!' : ''}`.trim(),
          b: { k: 'bonds', whole: p2, parts: [l[pr[0]], l[pr[1]]] },
        },
        {
          say: `${p2} and ${rest} is ${n}.`,
          b: n <= 20 ? { k: 'tens', n, b: rest, frames: n > 10 ? 2 : 1, cap: `${p2} + ${rest} = ${n}` } : eq(`${p2} + ${rest} = ${n}`),
        },
      ],
    };
  },
});
def('add_flip', {
  c: ['1.OA.B.3'],
  about: 'Turn-around facts: 3 + 8 is the same as 8 + 3.',
  args: { max: 'biggest answer' },
  ex: [{ max: 20 }],
  run(r, a) {
    const m = a.max ?? 20,
      [x, y] = until(
        r,
        () => [ri(r, 1, 9), ri(r, 1, 9)],
        (v) => v[0] !== v[1] && v[0] + v[1] <= m,
      );
    return {
      ask: `${x} + ${y} = ${y} + ?`,
      ans: x,
      slips: [slip('used-total', x + y, 'That is all of them. The two sides only need to match.'), slip('same-number', y), slip('off-by-one', x + 1)],
      steps: [
        { say: `Both sides have the same blocks.`, b: { k: 'balance', left: [x, y], right: [y, '?'], x } },
        { say: `Turn it around! ${x} plus ${y} is the same as ${y} plus ${x}.`, b: { k: 'balance', left: [x, y], right: [y, x] } },
      ],
    };
  },
});
def('fact_family', {
  c: ['1.OA.B.4', '1.OA.C.6'],
  about: 'Use an adding fact to solve a taking-away one.',
  args: { max: 'biggest number' },
  ex: [{ max: 10 }, { max: 20 }],
  run(r, a) {
    const m = a.max ?? 20,
      [x, y] = until(
        r,
        () => [ri(r, 1, 10), ri(r, 1, 10)],
        (v) => v[0] !== v[1] && v[0] + v[1] <= m && v[0] + v[1] > m / 3,
      ),
      n = x + y;
    return {
      ask: `${x} + ${y} = ${n}. So ${n} ${M} ${y} = ?`,
      say: `${x} plus ${y} is ${n}. So what is ${n} take away ${y}?`,
      ans: x,
      slips: [
        slip('same-number', y, 'That is the part we took away. The other part is left.'),
        slip('used-total', n),
        slip('off-by-one', x + 1),
        slip('added', n + y),
      ],
      steps: [
        { say: `${n} is made of two parts, ${x} and ${y}.`, b: { k: 'bonds', whole: n, parts: [x, y] } },
        { say: `Take away the ${y}. The ${x} is left.`, b: { k: 'eq', lines: [`${x} + ${y} = ${n}`, `${n} ${M} ${y} = ${x}`] } },
      ],
    };
  },
});
def('sub_as_add', {
  c: ['1.OA.B.4', '2.OA.B.2', '1.OA.C.6'],
  about: 'Think of taking away as finding the missing part.',
  args: { max: 'biggest number' },
  ex: [{ max: 20 }],
  run(r, a) {
    const m = a.max ?? 20,
      n = ri(r, 6, m),
      x = ri(r, Math.max(1, n - 10), Math.min(10, n - 1)),
      y = n - x;
    return {
      ask: `${n} ${M} ${x} = ?`,
      say: `${n} take away ${x}. Think: ${x} and what make ${n}?`,
      ans: y,
      slips: subSlips(n, x),
      steps: [
        { say: `Think: ${x} plus what makes ${n}?`, b: { k: 'line', from: 0, to: Math.max(10, n + 1), marks: [x, n] } },
        {
          say: `Hop from ${x} up to ${n}. That is ${y}.`,
          b: {
            k: 'line',
            from: 0,
            to: Math.max(10, n + 1),
            hops:
              x < 10 && n > 10
                ? [
                    [x, 10],
                    [10, n],
                  ]
                : [[x, n]],
            cap: `${x} + ${y} = ${n}`,
          },
        },
      ],
    };
  },
});
def('missing', {
  c: ['1.OA.D.8', '1.OA.C.6', '2.NBT.B.5', '1.OA.B.4'],
  about: 'Find the missing number in an adding or taking-away sentence.',
  args: { op: '+ or - or any', max: 'biggest number', spot: 'first, second or any: where the blank is' },
  ex: [
    { op: '+', max: 20 },
    { op: '-', max: 20, spot: 'second' },
    { op: '-', max: 20, spot: 'first' },
    { op: '+', max: 100 },
  ],
  run(r, a) {
    const m = a.max ?? 20,
      op = a.op && a.op !== 'any' ? a.op : pick(r, ['+', '-']),
      n = ri(r, Math.max(4, Math.floor(m * 0.3)), m),
      x = ri(r, m > 20 ? 5 : 1, n - 1),
      y = n - x,
      sp = a.spot && a.spot !== 'any' ? a.spot : pick(r, ['first', 'second']);
    let ask, ans, sl;
    if (op === '+') {
      ask = sp === 'first' ? `? + ${x} = ${n}` : `${x} + ? = ${n}`;
      ans = y;
      sl = [slip('added', n + x), slip('used-total', n), slip('same-number', x)];
    } else if (sp === 'first') {
      ask = `? ${M} ${x} = ${y}`;
      ans = n;
      sl = [
        slip('subtracted', Math.abs(y - x), 'Something was here before we took some away. So it is bigger. Put them back together.'),
        slip('same-number', y),
        slip('same-number', x),
      ];
    } else {
      ask = `${n} ${M} ? = ${y}`;
      ans = x;
      sl = [
        slip('added', n + y, `The answer goes away from ${n}. It cannot be bigger than ${n}.`),
        slip('used-total', n),
        slip('same-number', y, `That is what is left. How many went away?`),
      ];
    }
    return {
      ask,
      ans,
      slips: [
        ...sl,
        slip('off-by-one', ans + 1),
        slip('off-by-one', ans - 1),
        m > 20 && slip('forgot-ten', ans + 10),
        m > 20 && slip('forgot-ten', ans - 10),
      ],
      steps: [
        {
          say: op === '-' && sp === 'first' ? 'Put the two parts back together.' : `${n} is the whole. One part is ${op === '+' ? x : y}.`,
          b: { k: 'bonds', whole: op === '-' && sp === 'first' ? null : n, parts: op === '-' ? (sp === 'first' ? [x, y] : [null, y]) : [x, null] },
        },
        { say: `The missing number is ${ans}.`, b: { k: 'bonds', whole: n, parts: op === '-' ? [x, y] : [x, y] } },
      ],
    };
  },
});
def('bond_missing', {
  c: ['K.OA.A.3', '1.OA.C.6', 'K.OA.A.4'],
  about: 'A number bond with one part missing. Type it.',
  args: { max: 'biggest whole', whole: 'always this whole' },
  ex: [{ max: 10 }, { whole: 7 }],
  run(r, a) {
    const n = a.whole || ri(r, 3, a.max ?? 10),
      x = ri(r, 1, n - 1);
    return {
      ask: `${n} is ${x} and ?`,
      say: `${n} is ${x} and what?`,
      b: { k: 'bonds', whole: n, parts: [x, null] },
      ans: n - x,
      slips: [slip('used-total', n), slip('same-number', x), slip('added', n + x), slip('off-by-one', n - x + 1)],
      steps: [
        {
          say: `Start with ${n} cookies. ${x} go on this side.`,
          b: n <= 20 ? { k: 'tens', n, b: n - x, frames: n > 10 ? 2 : 1 } : { k: 'bonds', whole: n, parts: [x, null] },
        },
        {
          say: `So ${n - x} go on the other side.`,
          b: n <= 20 ? { k: 'bonds', whole: n, parts: [x, n - x], dots: true } : { k: 'bonds', whole: n, parts: [x, n - x] },
        },
      ],
    };
  },
});
def('split_num', {
  c: ['K.OA.A.3'],
  about: 'Split a group into two parts, by touching.',
  args: { max: 'biggest whole, up to 12' },
  ex: [{ max: 10 }],
  run(r, a) {
    const n = ri(r, 3, a.max ?? 10),
      x = ri(r, 1, n - 1),
      t = pick(r, [...FOOD, ...BEASTS]);
    return {
      ask: `Put ${x} in the pink circle.`,
      say: `Here are ${n} ${plural(t, n)}. Put ${x} in the pink circle.`,
      mode: 'build',
      b: { k: 'bonds', whole: n, parts: [n, 0], thing: t, hands: 'split' },
      ans: { parts: [n - x, x] },
      slips: [
        slip('off-by-one', { parts: [n - x - 1, x + 1] }),
        slip('off-by-one', { parts: [n - x + 1, x - 1] }),
        slip('wrong-way', { parts: [x, n - x] }, 'Those are in the blue circle. Pink, please!'),
      ],
      steps: [
        { say: 'Move them one at a time.', b: { k: 'bonds', whole: n, parts: [n - 1, 1], dots: true, thing: t } },
        { say: `${n} is ${n - x} and ${x}.`, b: { k: 'bonds', whole: n, parts: [n - x, x], dots: true, thing: t } },
      ],
    };
  },
});

// ---------- the equal sign ----------
def('eq_true', {
  c: ['1.OA.D.7'],
  about: 'Is this number sentence true or false?',
  args: { max: 'biggest number' },
  ex: [{ max: 10 }, { max: 20 }],
  run(r, a) {
    const m = a.max ?? 10,
      x = ri(r, 1, m - 2),
      y = ri(r, 1, m - x),
      n = x + y,
      tr = chance(r, 0.5),
      off = tr ? 0 : pick(r, n > 2 ? [1, -1] : [1]),
      f = ri(r, 0, 3),
      p = f === 2 ? ri(r, 1, n - 1) : 0,
      L =
        f === 0
          ? [`${x} + ${y}`, n, n + off, `${n + off}`]
          : f === 1
            ? [`${n + off}`, n + off, n, `${x} + ${y}`]
            : f === 2
              ? [`${x} + ${y}`, n, n + off, `${p} + ${n - p + off}`]
              : [`${n}`, n, n + off, `${n + off}`],
      ok = L[1] === L[2];
    return {
      ask: `${L[0]} = ${L[3]}`,
      say: `Is this true? ${L[0].replace('+', 'plus')} is the same as ${L[3].replace('+', 'plus')}.`,
      mode: 'pick',
      b: eq(`${L[0]} = ${L[3]}`),
      ans: ok ? 'true' : 'false',
      opts: [
        { v: 'true', why: 'other-side' },
        { v: 'false', why: 'other-side', say: 'Work out both sides. They really are the same!' },
      ],
      steps: [
        { say: `One side is ${L[1]}. The other side is ${L[2]}.`, b: { k: 'balance', left: [L[1]], right: [L[2]] } },
        {
          say: ok ? 'Level! It is true.' : 'It tips! So it is false.',
          b: { k: 'balance', left: [L[1]], right: [L[2]], cap: ok ? 'the same on both sides' : 'not the same' },
        },
      ],
    };
  },
});
def('balance_it', {
  c: ['1.OA.D.7', '1.OA.D.8'],
  about: 'Put number blocks in the pan until the balance is level.',
  args: { max: 'biggest side' },
  ex: [{ max: 10 }, { max: 20 }],
  run(r, a) {
    const m = a.max ?? 10,
      L = ri(r, 5, m),
      x = ri(r, 1, L - 2),
      g = L - x,
      tray = [...new Set([1, 2, g > 5 ? 5 : 3, 3])].slice(0, 4),
      two = chance(r, 0.5) && L > 6,
      l1 = ri(r, 2, L - 2),
      left = two ? [l1, L - l1] : [L];
    return {
      ask: 'Make both sides the same.',
      mode: 'build',
      b: { k: 'balance', left, right: [x], tray, hands: 'even' },
      ans: { even: true },
      slips: [
        slip('other-side', { right: L + x }, `You put in all of the ${L}. But ${x} was there already! Only fill up what is missing.`),
        slip('off-by-one', { right: L - 1 }, 'So close! It needs just one more.'),
        slip('off-by-one', { right: L + 1 }, 'One too many. Tap a block to take it out.'),
      ],
      steps: [
        { say: `This side is ${L}. That side is ${x}.`, b: { k: 'balance', left, right: [x] } },
        { say: `${g} more makes it level.`, b: { k: 'balance', left, right: [x, g] } },
      ],
    };
  },
});
def('balance_eq', {
  c: ['1.OA.D.8', '1.OA.D.7', '1.OA.B.3'],
  about: 'What is hiding in the mystery box so both sides are equal?',
  args: { max: 'biggest side' },
  ex: [{ max: 20 }, { max: 100 }],
  run(r, a) {
    const m = a.max ?? 20,
      n = ri(r, Math.ceil(m / 3), m),
      x = ri(r, 1, n - 1),
      y = ri(r, 1, n - 1),
      ans = n - y;
    return {
      ask: `${x} + ${n - x} = ? + ${y}`,
      say: `${x} plus ${n - x} is the same as what, plus ${y}?`,
      b: { k: 'balance', left: [x, n - x], right: ['?', y], x: ans },
      ans,
      slips: [
        slip('other-side', n, 'That is one whole side. The mystery box is only a part of the other side.'),
        slip('added', n + y),
        slip('off-by-one', ans + 1),
        slip('same-number', n - x),
        slip('same-number', x),
      ],
      steps: [
        { say: `One side is ${n}. So the other side is ${n} too.`, b: { k: 'balance', left: [n], right: ['?', y], x: ans } },
        { say: `${n} take away ${y} is ${ans}.`, b: { k: 'balance', left: [x, n - x], right: [ans, y] } },
      ],
    };
  },
});

// ---------- two digits and more ----------
const two = (r, m, reg) =>
  until(
    r,
    () => [ri(r, 11, m - 11), ri(r, 11, m - 11)],
    ([x, y]) => x + y <= m && (reg == null || reg === 'any' || (x % 10) + (y % 10) >= 10 === !!reg) && x % 10 && y % 10,
    900,
  );
def('add_tens', {
  c: ['1.NBT.C.4', '2.NBT.B.5', '1.NBT.C.5'],
  about: 'Add tens: 30 + 40, or 34 + 20.',
  args: { max: 'biggest answer', plain: 'true: only whole tens like 30 + 40' },
  ex: [{ max: 100, plain: true }, { max: 99 }],
  run(r, a) {
    const m = a.max ?? 99,
      y = 10 * ri(r, 1, Math.floor(m / 10) - 2),
      x = a.plain ? 10 * ri(r, 1, Math.floor((m - y) / 10)) : ri(r, 11, m - y),
      n = x + y;
    return {
      ask: `${x} + ${y} = ?`,
      ans: n,
      slips: [
        slip('digit-only', x + y / 10, 'Those are tens, not ones. Add them to the tens.'),
        slip('extra-ten', n + 10),
        slip('forgot-ten', n - 10, 'Count the tens again. One got lost.'),
        x !== y && slip('subtracted', Math.abs(x - y)),
      ],
      steps: [
        { say: `Only the tens grow.`, b: { k: 'blocks', rows: [x, y] } },
        {
          say: `${Math.floor(x / 10)} tens and ${y / 10} tens is ${Math.floor(n / 10)} tens. ${n}.`,
          b: { k: 'blocks', n, cap: `${x} + ${y} = ${n}` },
        },
      ],
    };
  },
});
def('sub_tens', {
  c: ['1.NBT.C.6', '2.NBT.B.5'],
  about: 'Take away tens: 70 − 30, or 74 − 30.',
  args: { max: 'biggest number to start with', plain: 'true: only whole tens' },
  ex: [{ max: 90, plain: true }, { max: 99 }],
  run(r, a) {
    const m = a.max ?? 90,
      t = ri(r, 2, Math.floor(m / 10)),
      x = 10 * ri(r, 1, t - 1),
      n = a.plain ? t * 10 : Math.min(m, t * 10 + ri(r, 1, 9)),
      l = n - x;
    return {
      ask: `${n} ${M} ${x} = ?`,
      ans: l,
      slips: [
        slip('digit-only', n - x / 10, 'Those are tens, not ones.'),
        slip('extra-ten', l + 10, 'One more ten should go.'),
        slip('added', n + x),
        l >= 10 && slip('forgot-ten', l - 10, 'One ten too many went away.'),
      ],
      steps: [
        { say: `Take away ${x / 10} ten${x > 10 ? 's' : ''}. The ones stay.`, b: { k: 'blocks', n, cross: { t: x / 10 } } },
        { say: `${l} ${l === 1 ? 'is' : 'are'} left.`, b: { k: 'blocks', n: l, places: 2, cap: `${n} ${M} ${x} = ${l}` } },
      ],
    };
  },
});
def('add_2d1d', {
  c: ['1.NBT.C.4', '2.NBT.B.5'],
  about: 'Two digits plus one digit.',
  args: { max: 'biggest answer', regroup: 'true makes a new ten, false never does' },
  ex: [
    { max: 99, regroup: false },
    { max: 99, regroup: true },
  ],
  run(r, a) {
    const m = a.max ?? 99,
      [x, y] = until(
        r,
        () => [ri(r, 11, m - 1), ri(r, 1, 9)],
        ([x, y]) => x + y <= m && x % 10 && (a.regroup == null || (x % 10) + y >= 10 === !!a.regroup),
      );
    return { ask: `${x} + ${y} = ?`, ans: x + y, slips: addSlips(x, y), steps: bigAddSteps(x, y) };
  },
});
def('sub_2d1d', {
  c: ['2.NBT.B.5', '1.NBT.C.6'],
  about: 'Two digits take away one digit.',
  args: { max: 'biggest number', regroup: 'true breaks a ten, false never does' },
  ex: [
    { max: 99, regroup: true },
    { max: 99, regroup: false },
  ],
  run(r, a) {
    const [n, x] = until(
      r,
      () => [ri(r, 21, a.max ?? 99), ri(r, 1, 9)],
      ([n, x]) => a.regroup == null || n % 10 < x === !!a.regroup,
    );
    return { ask: `${n} ${M} ${x} = ?`, ans: n - x, slips: subSlips(n, x), steps: bigSubSteps(n, x) };
  },
});
def('add_2d', {
  c: ['2.NBT.B.5', '1.NBT.C.4', '2.NBT.B.9'],
  about: 'Two digits plus two digits.',
  args: { max: 'biggest answer', regroup: 'true makes a new ten, false never does, any mixes' },
  ex: [
    { max: 99, regroup: false },
    { max: 100, regroup: true },
    { max: 180, regroup: 'any' },
  ],
  run(r, a) {
    const [x, y] = two(r, a.max ?? 100, a.regroup);
    return { ask: `${x} + ${y} = ?`, ans: x + y, slips: addSlips(x, y), steps: bigAddSteps(x, y) };
  },
});
def('sub_2d', {
  c: ['2.NBT.B.5', '2.NBT.B.9'],
  about: 'Two digits take away two digits.',
  args: { max: 'biggest number', regroup: 'true breaks a ten, false never does, any mixes' },
  ex: [
    { max: 99, regroup: false },
    { max: 99, regroup: true },
  ],
  run(r, a) {
    const m = a.max ?? 99,
      [n, x] = until(
        r,
        () => [ri(r, 21, m), ri(r, 11, m - 5)],
        ([n, x]) => n - x > 1 && (a.regroup == null || a.regroup === 'any' || n % 10 < x % 10 === !!a.regroup),
        900,
      );
    return { ask: `${n} ${M} ${x} = ?`, ans: n - x, slips: subSlips(n, x), steps: bigSubSteps(n, x) };
  },
});
// In these three the picture is for his fingers and the answer is typed. A picture that is done with one tap asks for nothing.
def('add_trade', {
  c: ['2.NBT.B.5', '2.NBT.B.7', '2.NBT.B.9'],
  about: 'Add with blocks: he trades ten ones for a ten with his own fingers and types the sum.',
  args: { max: 'biggest answer' },
  ex: [{ max: 99 }],
  run(r, a) {
    const [x, y] = two(r, a.max ?? 99, true),
      t = Math.floor(x / 10) + Math.floor(y / 10),
      o = (x % 10) + (y % 10);
    return {
      ask: `${x} + ${y} = ?`,
      say: `${x} plus ${y}. There are too many ones, so trade ten of them for a ten. How much is it now?`,
      b: { k: 'blocks', t, o, places: 2, hands: 'trade' },
      ans: x + y,
      slips: addSlips(x, y),
      steps: bigAddSteps(x, y).slice(1),
    };
  },
});
def('sub_feed', {
  c: ['2.NBT.B.5', '2.NBT.B.7', '2.NBT.B.9'],
  about: 'Take away with blocks: he feeds them to the monster, breaks a ten when he needs more ones, and types what is left.',
  args: { max: 'biggest number', regroup: 'true always needs a broken ten' },
  ex: [
    { max: 60, regroup: true },
    { max: 60, regroup: false },
  ],
  run(r, a) {
    const [n, x] = until(
      r,
      () => [ri(r, 21, a.max ?? 60), ri(r, 11, 40)],
      ([n, x]) => n - x > 3 && n % 10 < x % 10 === (a.regroup ?? true),
    );
    return {
      ask: `${n} ${M} ${x} = ?`,
      say: `You have ${n} blocks. The monster wants exactly ${x}. Feed it! How many are left?`,
      b: { k: 'blocks', n, places: 2, hands: 'take' },
      ans: n - x,
      slips: subSlips(n, x),
      steps: bigSubSteps(n, x),
    };
  },
});
def('hop_add', {
  c: ['2.MD.B.6', '2.NBT.B.5', '2.NBT.B.9'],
  about: 'Hop along the number line with tens and ones to add or take away, and type where you land.',
  args: { op: '+ or -', max: 'biggest number, up to 100' },
  ex: [
    { op: '+', max: 100 },
    { op: '-', max: 100 },
  ],
  run(r, a) {
    const m = a.max ?? 100,
      up = (a.op || '+') === '+',
      [x, y] = until(
        r,
        () => [ri(r, up ? 5 : 30, up ? m - 21 : m), ri(r, 11, 45)],
        ([x, y]) => (up ? x + y <= m : x - y >= 0) && y % 10 && (y % 10 <= 4 || y % 10 >= 8),
      ),
      ans = up ? x + y : x - y,
      T = Math.floor(y / 10),
      o = y % 10,
      base = { k: 'line', from: 0, to: m, step: m > 100 ? 5 : 1, label: 10 },
      hops = [];
    let at = x;
    for (let i = 0; i < T; i++) hops.push([at, (at += up ? 10 : -10)]);
    if (o) hops.push([at, up ? at + o : at - o]);
    return {
      ask: `${x} ${up ? '+' : M} ${y} = ?`,
      say: `Start at ${x}. ${up ? 'Hop forward' : 'Hop back'} ${y}. Where do you land?`,
      b: { ...base, pin: x, tools: up ? [10, 1, -1] : [-10, -1, 1], hands: 'hop' },
      ans,
      slips: [
        slip('wrong-way', up ? x - y : x + y),
        slip('off-by-ten', ans + (up ? -10 : 10), 'One big hop is missing. Count your tens again.'),
        slip('off-by-one', ans + 1),
        slip('off-by-one', ans - 1),
      ].filter((s) => s.v >= 0),
      steps: [
        { say: `First the tens: ${T} big hop${T > 1 ? 's' : ''}.`, b: { ...base, hops: hops.slice(0, T) } },
        { say: `Then ${o} little one${o > 1 ? 's' : ''}. You land on ${ans}.`, b: { ...base, hops, marks: [ans] } },
      ],
    };
  },
});
const TRIPS = [
  [1, -1, '{A} sits on spot {x}. {A} hops forward {y}, sees a ghost, and hops back {z}.'],
  [-1, 1, '{A} sits on spot {x}. A bee! {A} hops back {y}. The bee is gone, so {A} hops forward {z}.'],
  [1, 1, '{A} sits on spot {x}. {A} hops forward {y}, eats a worm, and hops forward {z} more.'],
];
def('hop_two', {
  c: ['2.OA.A.1', '2.MD.B.6'],
  about: 'A story with two trips on the number line. Hop both, then type where it ends.',
  args: { max: 'biggest number, up to 100' },
  ex: [{ max: 100 }],
  run(r, a) {
    const m = a.max ?? 100,
      [s, t, words] = pick(r, TRIPS),
      size = () => ri(r, 1, 2) * 10 + ri(r, 1, 3), // one or two big hops and a few little ones
      [x, y, z] = until(
        r,
        () => [ri(r, 5, m - 5), size(), size()],
        ([x, y, z]) => y !== z && [x + s * y, x + s * y + t * z].every((v) => v > 1 && v <= m) && x + s * y + t * z !== x,
      ),
      mid = x + s * y,
      ans = mid + t * z,
      A = names(r, 1, true)[0],
      base = { k: 'line', from: 0, to: m, step: 1, label: 10 },
      go = (at, d, n) => {
        const l = [];
        for (let i = 0; i < Math.floor(n / 10); i++) l.push([at, (at += 10 * d)]);
        return [...l, [at, at + (n % 10) * d]];
      };
    return {
      story: true,
      ask: `${words.replaceAll('{A}', A).replace('{x}', x).replace('{y}', y).replace('{z}', z)} Which spot is that?`,
      b: { ...base, pin: x, tools: [-10, -1, 1, 10], hands: 'hop' },
      ans,
      sit: 'two',
      find: `${s},${t}`,
      slips: [
        slip('one-step', mid, `${mid} is where the first trip ends. Now do the second one.`),
        slip('wrong-way', mid - t * z, `The second trip goes ${t > 0 ? 'forward' : 'back'}. Read it again.`),
        slip('off-by-ten', ans + 10, `Count the big hops again: ${Math.floor(y / 10)} in the first trip, ${Math.floor(z / 10)} in the second.`),
        slip('off-by-ten', ans - 10, `Count the big hops again: ${Math.floor(y / 10)} in the first trip, ${Math.floor(z / 10)} in the second.`),
        slip('off-by-one', ans + 1),
      ].filter((q) => q.v >= 0),
      steps: [
        { say: `First trip: ${x} ${s > 0 ? 'plus' : 'take away'} ${y} is ${mid}.`, b: { ...base, hops: go(x, s, y), marks: [mid] } },
        { say: `Second trip: ${mid} ${t > 0 ? 'plus' : 'take away'} ${z} is ${ans}.`, b: { ...base, hops: go(mid, t, z), marks: [ans] } },
      ],
    };
  },
});
def('add_many', {
  c: ['2.NBT.B.6'],
  about: 'Add three or four two-digit numbers.',
  args: { n: 'how many numbers, 3 or 4', max: 'biggest answer' },
  ex: [
    { n: 3, max: 150 },
    { n: 4, max: 200 },
  ],
  run(r, a) {
    const n = a.n || 3,
      m = a.max ?? 150,
      l = until(
        r,
        () => {
          const v = Array.from({ length: n }, () => ri(r, 11, Math.floor(m / n) + 9));
          if (chance(r, 0.6)) v[1] = Math.floor(v[1] / 10) * 10 + ((10 - (v[0] % 10)) % 10);
          return shuffle(r, v);
        },
        (v) => sum(v) <= m && v.every((q) => q > 10),
      ),
      t = sum(l),
      ts = l.map((v) => Math.floor(v / 10) * 10),
      os = l.map((v) => v % 10);
    return {
      ask: `${l.join(' + ')} = ?`,
      ans: t,
      slips: [
        slip('missed-one', t - l[n - 1]),
        slip('missed-one', t - l[0]),
        sum(os) >= 10 && slip('forgot-ten', t - 10),
        sum(os) >= 20 && slip('forgot-ten', t - 20),
        slip('extra-ten', t + 10),
      ],
      steps: [
        { say: `Add all the tens: ${sum(ts)}.`, b: eq(`${ts.join(' + ')} = ${sum(ts)}`) },
        { say: `Add all the ones: ${sum(os)}. Look for a ten in there.`, b: eq(`${os.join(' + ')} = ${sum(os)}`) },
        { say: `Now put them together: ${t}.`, b: eq(`${sum(ts)} + ${sum(os)} = ${t}`) },
      ],
    };
  },
});
def('comp_add', {
  c: ['2.NBT.B.5', '3.NBT.A.2', '2.NBT.B.9'],
  about: 'Make it friendly: 38 + 27 is the same as 40 + ?',
  args: { max: 'biggest answer' },
  ex: [{ max: 100 }],
  run(r, a) {
    const m = a.max ?? 100,
      [x, y] = until(
        r,
        () => [ri(r, 1, Math.floor(m / 20)) * 10 + ri(r, 7, 9), ri(r, 11, m - 20)],
        ([x, y]) => x + y <= m && y % 10 > 10 - (x % 10),
      ),
      up = 10 - (x % 10),
      ans = y - up;
    return {
      ask: `${x} + ${y} = ${x + up} + ?`,
      ans,
      slips: [
        slip('same-number', y, `We gave ${up} to the ${x}. So the other one has ${up} less.`),
        slip('wrong-way', y + up, `The ${up} moved over. It must come off, not go on.`),
        slip('used-total', x + y),
      ],
      steps: [
        {
          say: `Move ${up} from the ${y} to the ${x}. Now it is a friendly ${x + up}.`,
          b: { k: 'eq', lines: [`${x} + ${y}`, `${x + up} + ${ans}`] },
        },
        { say: `Same amount, easier numbers. Both make ${x + y}.`, b: eq(`${x + up} + ${ans} = ${x + y}`) },
      ],
    };
  },
});
const dn = (r, d) => ri(r, (10 ** (d - 1) * (d > 1 ? 1.1 : 1)) | 0, 10 ** d - 1);
def('add_big', {
  c: ['2.NBT.B.7', '3.NBT.A.2', '4.NBT.B.4'],
  about: 'Add numbers with three or more digits. Type the answer.',
  args: {
    digits: 'how many digits, 3 to 6',
    max: 'biggest answer',
    regroup: 'false: never trades',
    ...TRADES,
    short: 'true: the second number has one digit less, like 245 + 30',
  },
  ex: [{ digits: 3, max: 1000 }, { digits: 3, max: 1000, regroup: false }, { digits: 3, max: 999, trades: 1, spot: 'tens' }, { digits: 5 }],
  run(r, a) {
    const d = a.digits || 3,
      m = a.max ?? 10 ** (d + 1) - 1,
      two = a.short || (a.short !== false && a.trades == null),
      [x, y] = until(
        r,
        () => [dn(r, d), d > 2 && two && (a.short || chance(r, 0.25)) ? dn(r, d - 1) : dn(r, d)],
        ([x, y]) => x + y <= m && (a.regroup !== false || !carries(x, y).length) && tradeFit(carries(x, y), a),
        6000,
      ),
      n = x + y,
      no = sum(range(0, String(n).length).map((i) => ((dg(x, i) + dg(y, i)) % 10) * 10 ** i));
    return {
      ask: `${commas(x)} + ${commas(y)} = ?`,
      ans: n,
      slips: [
        slip('forgot-ten', no),
        slip('forgot-ten', n - 10),
        slip('forgot-ten', n - 100),
        String(x).length !== String(y).length &&
          slip('lined-up-wrong', x + slid(x, y), `Line them up on the right side. The ones of ${commas(y)} go under the ones of ${commas(x)}.`),
        slip('extra-ten', n + 10),
        slip('subtracted', Math.abs(x - y)),
      ],
      steps: bigAddSteps(x, y),
    };
  },
});
def('sub_big', {
  c: ['2.NBT.B.7', '3.NBT.A.2', '4.NBT.B.4'],
  about: 'Take away with three or more digits. Type the answer.',
  args: {
    digits: 'how many digits, 3 to 6',
    regroup: 'false: never trades',
    zeros: 'true: the top number has zeros, like 402',
    ...TRADES,
    short: 'true: the second number has one digit less, like 345 − 62',
  },
  ex: [{ digits: 3 }, { digits: 3, zeros: true }, { digits: 3, regroup: false }, { digits: 3, trades: 1, spot: 'tens' }, { digits: 5 }],
  run(r, a) {
    const d = a.digits || 3,
      two = a.short || (a.short !== false && a.trades == null),
      [n, x] = until(
        r,
        () => {
          let n = dn(r, d);
          if (a.zeros) n = n - dg(n, 1) * 10 - (d > 3 && chance(r, 0.5) ? dg(n, 2) * 100 : 0);
          return [n, d > 2 && two && (a.short || chance(r, 0.25)) ? dn(r, d - 1) : dn(r, d)];
        },
        ([n, x]) =>
          n - x > 9 &&
          n > 10 ** (d - 1) &&
          (a.regroup !== false || !borrows(n, x).length) &&
          tradeFit(borrows(n, x), a) &&
          (!a.zeros || dg(n, 0) < dg(x, 0)),
        8000,
      ),
      l = n - x,
      flip = sum(range(0, d - 1).map((i) => Math.abs(dg(n, i) - dg(x, i)) * 10 ** i)),
      bad = n - slid(n, x);
    return {
      ask: `${commas(n)} ${M} ${commas(x)} = ?`,
      ans: l,
      slips: [
        slip('small-from-big', flip),
        slip('kept-ten', l + 10),
        slip('kept-ten', l + 100),
        String(n).length !== String(x).length &&
          bad > 0 &&
          slip('lined-up-wrong', bad, `Line them up on the right side. The ones of ${commas(x)} go under the ones of ${commas(n)}.`),
        slip('added', n + x),
      ],
      steps: bigSubSteps(n, x),
    };
  },
});
def('column_add', {
  c: ['3.NBT.A.2', '4.NBT.B.4', '2.NBT.B.7'],
  about: 'Add in columns: fill in every step, the little traded tens too.',
  args: { digits: 'how many digits, 2 to 5', max: 'biggest answer', dec: 'digits after the dot, 0 to 2', ...TRADES },
  ex: [{ digits: 2, max: 99 }, { digits: 3 }, { digits: 3, max: 999, trades: 2 }, { digits: 3, dec: 2 }],
  run(r, a) {
    const d = a.digits || 3,
      k = 10 ** (a.dec || 0),
      free = a.trades == null && !a.spot,
      [x, y] = until(
        r,
        () => [dn(r, d), dn(r, d)],
        ([x, y]) => (!a.max || (x + y) / k <= a.max) && (free ? dg(x, 0) + dg(y, 0) >= 10 : tradeFit(carries(x, y), a) && x % 10 && y % 10),
        6000,
      ).map((v) => rnd(v / k, 3)),
      b = { k: 'column', op: '+', a: x, b: y },
      none = !carries(Math.round(x * k), Math.round(y * k)).length;
    return {
      ask: `${commas(x)} + ${commas(y)}. Fill in every box.`,
      say: none ? 'Add them. Start on the right, one column at a time.' : 'Add them. Start on the right, and trade when you make ten.',
      mode: 'fill',
      b: { ...b, hands: 'fill' },
      ans: { right: true },
      slips: columnSlips(b),
      steps: [
        {
          say: none
            ? 'Start on the right. Add that column first.'
            : 'Start on the right. Ten or more? Trade! Put a little one on top of the next column.',
          b: { ...b, step: none ? 1 : 2 },
        },
        { say: none ? 'Now the next column.' : 'Now the next column. Do not forget the little one on top.', b: { ...b, step: none ? 2 : 3 } },
        { say: `Done! ${commas(rnd(x + y, 3))}.`, b },
      ],
    };
  },
});
def('column_sub', {
  c: ['3.NBT.A.2', '4.NBT.B.4', '2.NBT.B.7'],
  about: 'Take away in columns: fill in every step, broken tens too.',
  args: {
    digits: 'how many digits, 2 to 5',
    zeros: 'true: zeros on top, like 80 or 402',
    dec: 'digits after the dot, 0 to 2',
    max: 'biggest top number',
    ...TRADES,
  },
  ex: [{ digits: 2 }, { digits: 2, zeros: true }, { digits: 3 }, { digits: 3, zeros: true }, { digits: 3, trades: 1, spot: 'tens' }],
  run(r, a) {
    const d = a.digits || 3,
      k = 10 ** (a.dec || 0),
      free = a.trades == null && !a.spot,
      [n, x] = until(
        r,
        () => {
          const n = dn(r, d);
          // two digits: the ones are zero. More digits: the tens are zero, so he has to walk past an empty seat
          return [!a.zeros ? n : d === 2 ? n - (n % 10) : n - dg(n, 1) * 10, dn(r, d)];
        },
        ([n, x]) => n - x >= 10 && n / k <= (a.max ?? 1e9) && x % 10 !== 0 && (free ? dg(n, 0) < dg(x, 0) : tradeFit(borrows(n, x), a)),
        8000,
      ).map((v) => rnd(v / k, 3)),
      b = { k: 'column', op: '-', a: n, b: x },
      none = !borrows(Math.round(n * k), Math.round(x * k)).length;
    return {
      ask: `${commas(n)} ${M} ${commas(x)}. Fill in every box.`,
      say: none
        ? 'Take away, one column at a time. Start on the right.'
        : 'Is there enough on top? If not, open the next place first. Then take away.',
      mode: 'fill',
      b: { ...b, hands: 'fill' },
      ans: { right: true },
      slips: columnSlips(b),
      steps: none
        ? [
            { say: 'Enough on top everywhere. So start on the right.', b: { ...b, step: 1 } },
            { say: `Column by column. ${commas(rnd(n - x, 3))}.`, b },
          ]
        : [
            { say: 'Break open the next place. Write the new little numbers on top.', b: { ...b, step: 2 } },
            { say: 'Now take away, from right to left.', b: { ...b, step: 3 } },
            { say: `Done! ${commas(rnd(n - x, 3))}.`, b },
          ],
    };
  },
});
