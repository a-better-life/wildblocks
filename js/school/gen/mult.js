// gen/mult.js: equal groups, times tables, dividing, factors, patterns, order of operations.
import { section } from './def.js';
import { ri, pick, chance, shuffle, range, until, slip, choices, commas, plural, some, sum, FOOD } from './kit.js';
import { columnSlips } from './column.js';
const def = section('Multiplying and dividing'),
  X = '×',
  D = '÷',
  M = '−',
  eq = (t) => ({ k: 'eq', t }),
  eqs = (...l) => ({ k: 'eq', lines: l });
const BX = ['plate', 'bag', 'box', 'monster'],
  snack = (r) => pick(r, [...FOOD, 'egg', 'gem', 'star', 'button', 'marble']);

// ---------- pictures that show the thinking ----------
export const groupsPic = (g, s, o = {}) =>
  g <= 12 && s <= 12 && g * s <= 80 ? { k: 'groups', g, s, box: 'plate', thing: 'cookie', ...o } : { k: 'array', as: 'area', rows: [g], cols: [s] };
export const rowsPic = (g, s, o = {}) =>
  g <= 12 && s <= 12 ? { k: 'array', r: g, c: s, thing: 'cookie', nums: s > 1, ...o } : { k: 'array', as: 'area', rows: [g], cols: [s] };
export function mulSteps(g, s) {
  // 5 rows first, then the rest; tens are easy; big numbers are split by place
  const n = g * s;
  if (g > 12 || s > 12) return bigMulSteps(g, s);
  if (!g || !s) return [{ say: 'Zero groups, or groups of zero. There is nothing there!', b: eq(`${g} ${X} ${s} = 0`) }];
  if (s === 9 && g > 2 && g < 11)
    return [
      { say: `Nine is almost ten. ${g} tens is ${g * 10}.`, b: eq(`${g} ${X} 10 = ${g * 10}`) },
      { say: `That is ${g} too many. ${g * 10} take away ${g} is ${n}.`, b: eq(`${g * 10} − ${g} = ${n}`) },
    ];
  if (g > 5)
    return [
      { say: `Do 5 rows first. 5 times ${s} is ${5 * s}.`, b: rowsPic(g, s, { cutr: 5 }) },
      { say: `${g - 5} more row${g > 6 ? 's' : ''} is ${(g - 5) * s}.`, b: rowsPic(g, s, { cutr: 5 }) },
      { say: `${5 * s} and ${(g - 5) * s} is ${n}.`, b: { ...rowsPic(g, s), cap: `${g} ${X} ${s} = ${n}` } },
    ];
  return [
    { say: `${g} group${g > 1 ? 's' : ''} of ${s}.`, b: groupsPic(g, s) },
    {
      say: `Count by ${s}: ${range(1, g)
        .map((i) => i * s)
        .join(', ')}.`,
      b: { ...rowsPic(g, s), cap: `${g} ${X} ${s} = ${n}` },
    },
  ];
}
export const split = (n) =>
  String(n)
    .split('')
    .map((d, i, l) => d * 10 ** (l.length - 1 - i))
    .filter(Boolean);
// Only a number with more than one part gets broken: 40 stays 40.
function breakUp(x, xs, y, ys) {
  const l = [
    [x, xs],
    [y, ys],
  ].filter(([, q]) => q.length > 1);
  if (!l.length)
    return `Leave the zeros out first: ${xs[0] / 10 ** (String(x).length - 1)} times ${ys[0] / 10 ** (String(y).length - 1)}. Then put them back.`;
  return l.map(([n, q], i) => `Break ${commas(n)} into ${q.map(commas).join(' and ')}${i ? ' too' : ''}.`).join(' ');
}
export function bigMulSteps(a, b) {
  const [x, y] = a >= b ? [a, b] : [b, a],
    xs = split(x),
    ys = split(y),
    pr = ys.flatMap((v) => xs.map((u) => u * v)),
    box = { k: 'array', as: 'area', rows: ys, cols: xs };
  return xs.length > 4 || ys.length > 4
    ? [{ say: 'Write it in columns and go one digit at a time.', b: eq(`${commas(x)} ${X} ${commas(y)} = ${commas(x * y)}`) }]
    : [
        { say: breakUp(x, xs, y, ys), b: { ...box, hide: true } },
        { say: 'Multiply every little box.', b: box },
        { say: `Add the boxes: ${commas(x * y)}.`, b: { ...box, cap: `${pr.map(commas).join(' + ')} = ${commas(x * y)}` } },
      ];
}
export function divSteps(n, g, form = 'share') {
  const q = n / g;
  return n <= 40 && g <= 12 && Number.isInteger(q)
    ? [
        {
          say: form === 'share' ? `Share ${n} fairly. One for you, one for you!` : `How many groups of ${g} fit in ${n}?`,
          b: form === 'share' ? { k: 'groups', g, pile: n, box: 'plate', thing: 'cookie' } : { k: 'line', from: 0, to: n, step: 1, label: g },
        },
        {
          say: form === 'share' ? `Everybody gets ${q}.` : `${q} hops of ${g}. So ${q} groups.`,
          b:
            form === 'share'
              ? { k: 'groups', g, s: q, box: 'plate', thing: 'cookie', cap: `${n} ${D} ${g} = ${q}` }
              : { k: 'line', from: 0, to: n, step: 1, label: g, hops: range(0, q - 1).map((i) => [i * g, (i + 1) * g]) },
        },
      ]
    : [
        { say: `Think: ${g} times what is ${commas(n)}?`, b: eq(`${g} ${X} □ = ${commas(n)}`) },
        { say: `${g} times ${commas(q)} is ${commas(n)}. So the answer is ${commas(q)}.`, b: eq(`${commas(n)} ${D} ${g} = ${commas(q)}`) },
      ];
}
export const mulSlips = (g, s) => {
  const n = g * s;
  return [
    slip('added-not-times', g + s),
    slip('one-group-less', n - s),
    slip('one-group-more', n + s),
    slip('one-group-less', n - g),
    slip('one-group-more', n + g),
    slip('off-by-one', n + 1),
  ];
};
export const divSlips = (n, g) => {
  const q = n / g;
  return [slip('subtracted', n - g), slip('same-number', g), slip('off-by-one', q + 1), q > 1 && slip('off-by-one', q - 1), slip('used-total', n)];
};

// ---------- groups you can see ----------
def('equal_groups', {
  c: ['3.OA.A.1', '2.OA.C.4', '3.OA.A.3'],
  about: 'See equal groups. How many in all?',
  args: {
    g: 'most groups, up to 10',
    s: 'most in a group, up to 10',
    times: 'true writes it as 4 × 3',
    form: 'total (words) or times (4 × 3), same as times',
  },
  ex: [
    { g: 4, s: 5 },
    { g: 6, s: 6, times: true },
  ],
  run(r, a) {
    const g = ri(r, 2, a.g ?? 5),
      s = ri(r, 2, a.s ?? 5),
      t = snack(r),
      box = pick(r, BX),
      w = { plate: 'plates', bag: 'bags', box: 'boxes', monster: 'monsters' }[box],
      b = groupsPic(g, s, { thing: t, box });
    return {
      ask: a.times || a.form === 'times' ? `${g} ${X} ${s} = ?` : `${g} ${w} with ${s} each. How many ${plural(t)}?`,
      say: `${g} ${w}. ${s} ${plural(t, s)} in each one. How many ${plural(t)} in all?`,
      b,
      ans: g * s,
      slips: mulSlips(g, s)
        .filter(Boolean)
        .map((q) => ({
          ...q,
          say:
            {
              'one-group-less': `One ${box} got left out. All ${g} ${w} have ${s}.`,
              'one-group-more': `One ${box} too many. There are just ${g} ${w}.`,
              'added-not-times': `You added ${g} and ${s}. But every ${box} has ${s}!`,
            }[q.why] || q.say,
        })),
      steps: [
        { say: `Every group has ${s}. Count by ${s}.`, b: { ...b, nums: b.k === 'groups' || undefined } },
        {
          say: `${range(1, g)
            .map((i) => i * s)
            .join(', ')}! ${g} ${a.times || a.form === 'times' ? 'times' : 'groups of'} ${s} is ${g * s}.`,
          b: {
            ...b,
            nums: b.k === 'groups' || undefined,
            cap: a.times || a.form === 'times' ? `${g} ${X} ${s} = ${g * s}` : `${Array(g).fill(s).join(' + ')} = ${g * s}`,
          },
        },
      ].map((q) => (q.b.nums === undefined ? (delete q.b.nums, q) : q)),
    };
  },
});
def('share_out', {
  c: ['3.OA.A.2', '2.OA.C.4'],
  about: 'Share a pile so everyone gets the same, by touching.',
  args: { n: 'most things, up to 30', g: 'most groups, up to 6', sign: 'true writes 12 ÷ 3 = 4 at the end (grade 3 and up)' },
  ex: [
    { n: 12, g: 4 },
    { n: 24, g: 6 },
  ],
  run(r, a) {
    const [g, s] = until(
        r,
        () => [ri(r, 2, a.g ?? 4), ri(r, 2, 8)],
        ([g, s]) => g * s <= (a.n ?? 15),
      ),
      t = snack(r),
      n = g * s;
    return {
      ask: `Share ${some(n, t)} fairly.`,
      say: `Share ${some(n, t)} so ${g === 2 ? 'both' : `all ${g}`} monsters get the same.`,
      mode: 'build',
      b: { k: 'groups', g, pile: n, thing: t, box: 'monster', hands: 'share' },
      ans: { pile: 0, same: true },
      slips: [
        {
          ...slip('not-equal', { pile: 0, same: false }, 'Someone got more. That is not fair! Even them out.'),
          show: { each: range(1, g).map((i) => s + (i === 1 ? 1 : i === g ? -1 : 0)), pile: 0 },
        },
        {
          ...slip('half-only', { same: true }, 'There are still some left to share. One more for everybody!'),
          show: { each: range(1, g).map(() => s - 1), pile: g },
        },
      ],
      steps: [
        { say: 'One for you, one for you, one for you.', b: { k: 'groups', g, s: 1, pile: n - g, thing: t, box: 'monster' } },
        {
          say: `Everybody gets ${s}.`,
          b: { k: 'groups', g, s, thing: t, box: 'monster', cap: a.sign ? `${n} ${D} ${g} = ${s}` : `${g} groups of ${s}` },
        },
      ],
    };
  },
});
const facts = (r, a, lo = 1) => {
  const t = a.t?.length ? pick(r, a.t) : ri(r, 2, 9),
    o = ri(r, lo, a.max ?? 10);
  return [t, o];
};
def('share_fact', {
  c: ['3.OA.A.2', '3.OA.A.3'],
  about: 'Share a number of things between groups. How many in each?',
  args: { max: 'most things', t: 'how many groups can be, a list' },
  ex: [{ max: 30 }, { max: 81 }],
  run(r, a) {
    const [g, s] = until(
        r,
        () => [a.t ? pick(r, a.t) : ri(r, 2, 9), ri(r, 2, 10)],
        ([g, s]) => g * s <= (a.max ?? 40),
      ),
      n = g * s,
      t = snack(r);
    return {
      ask: `${some(n, t)}, ${g} plates. How many on each?`,
      say: `${some(n, t)} are shared fairly on ${g} plates. How many on each plate?`,
      ans: s,
      b: n <= 40 && g <= 8 ? { k: 'groups', g, pile: n, thing: t, box: 'plate' } : null,
      slips: divSlips(n, g),
      steps: divSteps(n, g),
    };
  },
});
def('group_fact', {
  c: ['3.OA.A.2', '3.OA.A.3'],
  about: 'Pack a number of things into groups of one size. How many groups?',
  args: { max: 'most things', t: 'how many go in a group, a list' },
  ex: [{ max: 30 }, { max: 81 }],
  run(r, a) {
    const [s, g] = until(
        r,
        () => [a.t ? pick(r, a.t) : ri(r, 2, 9), ri(r, 2, 10)],
        ([s, g]) => g * s <= (a.max ?? 40),
      ),
      n = g * s,
      t = snack(r);
    return {
      ask: `${some(n, t)}, ${s} in a bag. How many bags?`,
      say: `You have ${some(n, t)}. ${s} go in every bag. How many bags do you need?`,
      ans: g,
      slips: divSlips(n, s),
      steps: divSteps(n, s, 'group'),
    };
  },
});
def('array_total', {
  c: ['2.OA.C.4', '3.OA.A.1', '3.OA.A.3'],
  about: 'Rows and columns. How many in all?',
  args: { r: 'most rows', c: 'most columns', times: 'true writes 3 × 4 at the end (grade 3 and up), else 4 + 4 + 4' },
  ex: [
    { r: 5, c: 5 },
    { r: 9, c: 9, times: true },
  ],
  run(r, a) {
    const g = ri(r, 2, a.r ?? 5),
      s = ri(r, 2, a.c ?? 5),
      t = snack(r),
      b = { k: 'array', r: g, c: s, thing: t };
    return {
      ask: `${g} rows of ${s}. How many ${plural(t)}?`,
      b,
      ans: g * s,
      slips: mulSlips(g, s),
      steps: [
        { say: 'Count one row at a time.', b: { ...b, nums: true, shown: 1 } },
        {
          say: `${range(1, g)
            .map((i) => i * s)
            .join(', ')}.`,
          b: { ...b, nums: true, cap: a.times || g > 6 ? `${g} ${X} ${s} = ${g * s}` : `${Array(g).fill(s).join(' + ')} = ${g * s}` },
        },
      ],
    };
  },
});
def('array_build', {
  c: ['2.OA.C.4', '3.OA.A.1', '2.G.A.2'],
  about: 'Drag the corner to make the right rows and columns.',
  args: { max: 'most rows and columns, up to 10', r: 'exact rows', c: 'exact columns' },
  ex: [{ max: 5 }, { max: 10 }],
  run(r, a) {
    const m = a.max ?? 6,
      g = a.r ?? ri(r, 2, m),
      s = a.c ?? ri(r, 2, m);
    return {
      ask: `Make ${g} rows of ${s}.`,
      mode: 'build',
      b: { k: 'array', as: 'tiles', r: 1, c: 1, hands: 'size' },
      ans: { r: g, c: s },
      slips: [
        g !== s && slip('wrong-way', { r: s, c: g }, 'Rows go across, like seats at the movies. You have them turned!'),
        slip('off-by-one', { r: g + 1, c: s }),
        slip('off-by-one', { r: g, c: s + 1 }),
      ],
      steps: [
        { say: `One row of ${s} goes across.`, b: { k: 'array', as: 'tiles', r: g, c: s, shown: 1 } },
        { say: `Now ${g} rows. That is ${g * s} squares.`, b: { k: 'array', as: 'tiles', r: g, c: s, cap: `${g} rows of ${s}` } },
      ],
    };
  },
});
def('array_add', {
  c: ['2.OA.C.4', '3.OA.A.1'],
  about: 'Write rows as adding (and as times).',
  args: { r: 'most rows, up to 5', c: 'most columns, up to 6', times: 'true also asks for 3 × 5' },
  ex: [
    { r: 4, c: 5 },
    { r: 5, c: 6, times: true },
  ],
  run(r, a) {
    const [g, s] = until(
        r,
        () => [ri(r, 2, a.r ?? 4), ri(r, 2, a.c ?? 5)],
        ([g, s]) => g * s !== g + s,
      ),
      n = g * s,
      l = Array(g).fill(s).join(' + '),
      t = snack(r);
    return {
      ask: 'Fill in the boxes.',
      say: `${g} rows of ${s}. Add them up${a.times ? ', and write it with times' : ''}.`,
      mode: 'fill',
      b: a.times ? { k: 'eq', lines: [`${l} = □`, `${g} ${X} □ = □`], hands: 'fill' } : { k: 'eq', t: `${l} = □`, hands: 'fill' },
      ans: { fill: a.times ? [n, s, n] : [n] },
      slips: [slip('added-not-times', { fill: a.times ? [g + s, s, g + s] : [g + s] })],
      steps: [
        { say: `${g} rows, ${s} in every row.`, b: { k: 'array', r: g, c: s, thing: t, nums: true } },
        { say: `${l} is ${n}.`, b: a.times ? eqs(`${l} = ${n}`, `${g} ${X} ${s} = ${n}`) : eq(`${l} = ${n}`) },
      ],
    };
  },
});

// ---------- times tables ----------
def('mul_fact', {
  c: ['3.OA.C.7', '3.OA.A.1', '4.OA.A.1'],
  about: 'A times table fact. Good for sprints.',
  args: { t: 'tables to use, like [2,5,10]', max: 'biggest other number, normal 10' },
  ex: [{ t: [2, 5, 10] }, { t: [6, 7, 8, 9] }, {}],
  run(r, a) {
    const [t, o] = facts(r, a),
      [g, s] = chance(r, 0.5) ? [t, o] : [o, t];
    return { ask: `${g} ${X} ${s} = ?`, ans: g * s, slips: mulSlips(g, s), steps: mulSteps(g, s) };
  },
});
def('div_fact', {
  c: ['3.OA.C.7', '3.OA.A.2', '3.OA.B.6'],
  about: 'A dividing fact.',
  args: { t: 'divide by these', max: 'biggest answer, normal 10' },
  ex: [{ t: [2, 5, 10] }, { t: [6, 7, 8, 9] }],
  run(r, a) {
    const [t, o] = facts(r, a),
      n = t * o;
    return { ask: `${n} ${D} ${t} = ?`, ans: o, slips: divSlips(n, t), steps: divSteps(n, t, chance(r, 0.5) ? 'share' : 'group') };
  },
});
def('mul_missing', {
  c: ['3.OA.A.4', '3.OA.B.6', '3.OA.C.7'],
  about: 'Find the missing number in a times or dividing sentence.',
  args: { t: 'tables to use', op: 'x, / or any', max: 'biggest other number' },
  ex: [{ op: 'x' }, { op: '/' }, { op: 'any', t: [3, 4] }],
  run(r, a) {
    const [g, s] = facts(r, a, 2),
      n = g * s,
      op = a.op && a.op !== 'any' ? a.op : pick(r, ['x', '/']),
      f = ri(r, 0, 1);
    let ask, ans, sl;
    if (op === 'x') {
      ask = f ? `? ${X} ${g} = ${n}` : `${g} ${X} ? = ${n}`;
      ans = s;
      sl = [slip('subtracted', n - g, 'We want how many groups, not how much more.'), slip('used-total', n), slip('same-number', g)];
    } else if (f) {
      ask = `? ${D} ${g} = ${s}`;
      ans = n;
      sl = [slip('added-not-times', g + s, 'Put the groups back together. That is times.'), slip('same-number', s), slip('one-group-less', n - g)];
    } else {
      ask = `${n} ${D} ? = ${s}`;
      ans = g;
      sl = [slip('subtracted', n - s), slip('used-total', n), slip('same-number', s)];
    }
    return {
      ask,
      ans,
      slips: [...sl, slip('off-by-one', ans + 1), slip('off-by-one', ans - 1)],
      steps: [
        {
          say: op === '/' && f ? `${g} groups with ${s} in each. How many were there?` : `Think: ${op === 'x' ? g : s} times what makes ${n}?`,
          b: op === '/' && f ? groupsPic(g, s) : eq(`${op === 'x' ? g : s} ${X} □ = ${n}`),
        },
        { say: `The missing number is ${ans}.`, b: eq(ask.replace('?', String(ans))) },
      ],
    };
  },
});
def('mul_flip', {
  c: ['3.OA.B.5'],
  about: 'Turn it around: 3 × 8 is the same as 8 × 3.',
  args: { max: 'biggest number' },
  ex: [{ max: 9 }],
  run(r, a) {
    const [x, y] = until(
      r,
      () => [ri(r, 2, a.max ?? 9), ri(r, 2, a.max ?? 9)],
      (v) => v[0] !== v[1],
    );
    return {
      ask: `${x} ${X} ${y} = ${y} ${X} ?`,
      ans: x,
      slips: [slip('used-total', x * y, 'That is all of them. The two sides only need to match.'), slip('same-number', y), slip('off-by-one', x + 1)],
      steps: [
        { say: `${x} rows of ${y}.`, b: { k: 'array', r: x, c: y, thing: 'star' } },
        { say: `Turn it on its side. ${y} rows of ${x}. Same stars!`, b: { k: 'array', r: y, c: x, thing: 'star' } },
      ],
    };
  },
});
def('mul_split', {
  c: ['3.OA.B.5', '3.MD.C.7', '3.OA.C.7'],
  about: 'Break one table fact into two easy ones.',
  args: { t: 'tables to use', at: 'where to cut, normal 5' },
  ex: [{ t: [6, 7, 8] }],
  run(r, a) {
    const g = a.t?.length ? pick(r, a.t) : ri(r, 6, 9),
      s = ri(r, 3, 9),
      at = Math.min(a.at ?? 5, g - 1),
      re = g - at,
      n = g * s;
    return {
      ask: `Break it apart: ${g} ${X} ${s}`,
      say: `Break ${g} times ${s} into two easy ones. Fill in the boxes.`,
      mode: 'fill',
      b: { k: 'eq', lines: [`${at} ${X} ${s} = □`, `${re} ${X} ${s} = □`, `${g} ${X} ${s} = □`], hands: 'fill' },
      ans: { fill: [at * s, re * s, n] },
      slips: [slip('one-step', { fill: [at * s, re * s, at * s] }, 'Now add the two parts together.')],
      steps: [
        { say: `Cut after ${at} rows.`, b: { k: 'array', r: g, c: s, thing: 'cookie', cutr: at } },
        {
          say: `${at * s} and ${re * s} is ${n}.`,
          b: eqs(`${at} ${X} ${s} = ${at * s}`, `${re} ${X} ${s} = ${re * s}`, `${at * s} + ${re * s} = ${n}`),
        },
      ],
    };
  },
});
def('mul_assoc', {
  c: ['3.OA.B.5'],
  about: 'Three numbers to multiply. Do the easy pair first.',
  args: { max: 'biggest single number' },
  ex: [{ max: 5 }],
  run(r, a) {
    const m = a.max ?? 5,
      [x, y] = pick(r, [
        [2, 5],
        [2, 3],
        [2, 4],
        [5, 2],
        [3, 3],
      ]),
      z = ri(r, 2, Math.max(4, m)),
      l = shuffle(r, [x, y, z]),
      n = x * y * z;
    return {
      ask: `${l.join(` ${X} `)} = ?`,
      ans: n,
      slips: [slip('missed-one', l[0] * l[1]), slip('added-not-times', sum(l)), slip('added', l[0] * l[1] + l[2], 'The last one is times too.')],
      steps: [
        { say: `Start with the easy pair. ${x} times ${y} is ${x * y}.`, b: eq(`${x} ${X} ${y} = ${x * y}`) },
        { say: `${x * y} times ${z} is ${n}.`, b: eq(`${x * y} ${X} ${z} = ${n}`) },
      ],
    };
  },
});
def('mul_zero_one', {
  c: ['3.OA.C.7', '3.OA.B.5', '3.OA.D.9'],
  about: 'Times zero and times one.',
  args: {},
  ex: [{}],
  run(r) {
    const z = ri(r, 0, 1),
      n = ri(r, 2, 10),
      f = chance(r, 0.5),
      [g, s] = f ? [z, n] : [n, z];
    return {
      ask: `${g} ${X} ${s} = ?`,
      ans: g * s,
      slips: [
        slip('added-not-times', g + s),
        z ? slip('added', 1, 'One group of them. How many are in that group?') : slip('same-number', n, 'Zero groups means nothing at all!'),
      ],
      steps: [
        {
          say: z
            ? f
              ? `One plate with ${n} on it.`
              : `${n} plates with one on each.`
            : f
              ? 'No plates at all!'
              : `${n} plates, and every plate is empty.`,
          b: g ? { k: 'groups', g, s, box: 'plate', thing: 'cookie' } : { k: 'word', big: '0', small: 'nothing here' },
        },
        { say: `So it is ${g * s}.`, b: eq(`${g} ${X} ${s} = ${g * s}`) },
      ],
    };
  },
});
def('fact_family_mul', {
  c: ['3.OA.B.6', '3.OA.C.7'],
  about: 'Use a times fact to solve a dividing one.',
  args: { t: 'tables to use' },
  ex: [{ t: [3, 4, 6] }],
  run(r, a) {
    const [g, s] = until(
        r,
        () => facts(r, a, 2),
        (v) => v[0] !== v[1],
      ),
      n = g * s;
    return {
      ask: `${g} ${X} ${s} = ${n}. So ${n} ${D} ${g} = ?`,
      say: `${g} times ${s} is ${n}. So what is ${n} divided by ${g}?`,
      ans: s,
      slips: [slip('same-number', g), slip('used-total', n), slip('subtracted', n - g), slip('off-by-one', s + 1)],
      steps: [
        { say: `${n} is ${g} groups of ${s}.`, b: groupsPic(g, s) },
        { say: `So ${n} shared by ${g} gives ${s}.`, b: eqs(`${g} ${X} ${s} = ${n}`, `${n} ${D} ${g} = ${s}`) },
      ],
    };
  },
});

// ---------- bigger times ----------
def('mul_tens', {
  c: ['3.NBT.A.3', '4.NBT.B.5'],
  about: 'One digit times tens, hundreds or thousands.',
  args: { max: 'biggest round number: 90, 900 or 9000', by: 'biggest one-digit number', both: 'true: both numbers are tens, like 30 × 40' },
  ex: [{ max: 90 }, { max: 9000 }, { both: true }],
  run(r, a) {
    const e = a.both ? 1 : ri(r, 1, Math.round(Math.log10((a.max ?? 90) / 9))),
      p = 10 ** e,
      x = ri(r, 2, a.by ?? 9),
      y = ri(r, 2, 9),
      q = a.both ? 10 : 1,
      n = x * q * y * p,
      w = { 1: 'tens', 2: 'hundreds', 3: 'thousands' }[e];
    return {
      ask: `${x * q} ${X} ${commas(y * p)} = ?`,
      ans: n,
      slips: [
        slip('extra-zero', n * 10),
        slip('extra-zero', n / 10),
        slip('digit-only', x * y, `That is ${x} times ${y}. But it was ${w}!`),
        slip('added-not-times', x * q + y * p),
      ],
      steps: [
        {
          say: `${commas(y * p)} is ${y} ${w}.`,
          b: p <= 100 && !a.both ? { k: 'blocks', n: y * p } : eq(`${commas(y * p)} = ${y} ${X} ${commas(p)}`),
        },
        {
          say: a.both ? `${x} times ${y} is ${x * y}. Tens times tens is hundreds.` : `${x} times ${y} ${w} is ${x * y} ${w}.`,
          b: eq(`${x * q} ${X} ${commas(y * p)} = ${commas(n)}`),
        },
      ],
    };
  },
});
const dn = (r, d) => ri(r, d === 1 ? 3 : 10 ** (d - 1) + 1, 10 ** d - 1);
const pair = (r, a, dflt) => {
  const [d1, d2] = a.digits || dflt;
  return until(
    r,
    () => [dn(r, d1), dn(r, d2)],
    ([x, y]) => x % 10 !== 0 && y % 10 !== 0 && (!a.max || x * y <= a.max),
  );
};
const bigSlips = (x, y) => {
  const n = x * y,
    xs = split(x),
    ys = split(y),
    pr = ys.flatMap((v) => xs.map((u) => u * v));
  return [
    ys.length > 1 &&
      slip('missed-one', xs[0] * ys[0] + xs.at(-1) * ys.at(-1), 'You did tens times tens and ones times ones. Two boxes got left out!'),
    slip('missed-one', n - pr.at(-1), 'One little box is missing.'),
    slip('extra-zero', n * 10),
    ys.length > 1 &&
      slip(
        'wrong-place',
        ys.reduce((s, v) => s + x * +String(v)[0], 0),
        'The second row is tens. It needs a zero at the end.',
      ),
    slip('added-not-times', x + y),
    slip('forgot-ten', n - 10),
  ];
};
def('mul_big', {
  c: ['4.NBT.B.5', '5.NBT.B.5'],
  about: 'Bigger multiplying. Type the answer.',
  args: { digits: 'how many digits, like [2,1], [4,1], [2,2] or [3,2]', max: 'biggest answer' },
  ex: [{ digits: [2, 1] }, { digits: [2, 2] }, { digits: [4, 1] }, { digits: [3, 2] }],
  run(r, a) {
    const [x, y] = pair(r, a, [2, 1]);
    return { ask: `${commas(x)} ${X} ${y} = ?`, ans: x * y, slips: bigSlips(x, y), steps: bigMulSteps(x, y) };
  },
});
def('mul_area', {
  c: ['4.NBT.B.5', '3.OA.B.5', '5.NBT.B.5'],
  about: 'Fill in the little boxes of an area model.',
  args: { digits: 'like [2,1], [3,1] or [2,2]' },
  ex: [{ digits: [2, 1] }, { digits: [2, 2] }],
  run(r, a) {
    const [x, y] = pair(r, a, [2, 1]),
      xs = split(x),
      ys = split(y),
      b = { k: 'array', as: 'area', rows: ys, cols: xs },
      pr = ys.flatMap((v) => xs.map((u) => u * v));
    return {
      ask: `${commas(x)} ${X} ${y}. Fill in every box.`,
      mode: 'fill',
      b: { ...b, hands: 'fill' },
      ans: { fill: pr },
      slips: [
        slip(
          'digit-only',
          { fill: ys.flatMap((v) => xs.map((u) => +String(u)[0] * +String(v)[0])) },
          'Those are tens, not ones. Do not forget the zeros.',
        ),
        slip('added-not-times', { fill: ys.flatMap((v) => xs.map((u) => u + v)) }),
      ],
      steps: [
        { say: 'Every box is its side times its top.', b: { ...b, hide: true } },
        { say: `Then add them all: ${commas(x * y)}.`, b: { ...b, cap: `${pr.map(commas).join(' + ')} = ${commas(x * y)}` } },
      ],
    };
  },
});
def('column_mul', {
  c: ['4.NBT.B.5', '5.NBT.B.5'],
  about: 'Multiply in columns: fill in every step.',
  args: {
    digits: 'like [2,1], [3,1], [4,1] or [2,2]',
    partial: 'true: every little product gets its own row, like 30 × 40 and 30 × 6, and then he adds them',
  },
  ex: [{ digits: [2, 1] }, { digits: [3, 1] }, { digits: [2, 2] }, { digits: [2, 2], partial: true }],
  run(r, a) {
    const [x, y] = until(
        r,
        () => pair(r, a, [2, 1]),
        ([x, y]) => (x % 10) * (y % 10) >= 10 && y > 1 && (!a.partial || !/0/.test(`${x}${y}`)),
      ),
      b = { k: 'column', op: 'x', a: x, b: y, ...(a.partial ? { partial: true } : {}) },
      two = y > 9;
    if (a.partial) {
      const rows = split(y).length * split(x).length,
        tens = split(x).at(-2),
        one = String((x % 10) * (y % 10)).length;
      return {
        ask: `${commas(x)} ${X} ${y}. One row for every little product.`,
        say: `Multiply every part of ${x} by every part of ${y}. One row for each. Then add the rows.`,
        mode: 'fill',
        b: { ...b, hands: 'fill' },
        ans: { right: true },
        slips: columnSlips(b),
        steps: [
          { say: `Ones first: ${y % 10} times ${x % 10}.`, b: { ...b, step: one } },
          {
            say: `Then ${y % 10} times ${tens}. The ${String(tens)[0]} means ${tens}, so count the zero.`,
            b: { ...b, step: one + String(tens * (y % 10)).length },
          },
          { say: `${rows} rows. Add them all: ${commas(x * y)}.`, b },
        ],
      };
    }
    return {
      ask: `${commas(x)} ${X} ${y}. Fill in every box.`,
      say: 'Start with the ones. Trade the tens up to the next column.',
      mode: 'fill',
      b: { ...b, hands: 'fill' },
      ans: { right: true },
      slips: columnSlips(b),
      steps: [
        { say: `Ones first: ${x % 10} times ${y % 10}. Write the ones, trade the tens.`, b: { ...b, step: two ? 1 : 2 } },
        {
          say: two ? 'The second row is tens, so it starts with a zero.' : 'Now the next digit. Then add the little one on top.',
          b: { ...b, step: two ? String(x * (y % 10)).length + 1 : 3 },
        },
        { say: `Done! ${commas(x * y)}.`, b },
      ],
    };
  },
});

// ---------- bigger dividing ----------
def('div_big', {
  c: ['4.NBT.B.6', '5.NBT.B.6', '4.OA.A.3'],
  about: 'Bigger dividing, with or without leftovers.',
  args: { digits: 'like [2,1], [3,1], [4,1] or [4,2]', rem: 'true: there are leftovers, he fills in both numbers' },
  ex: [{ digits: [2, 1] }, { digits: [2, 1], rem: true }, { digits: [4, 1] }, { digits: [4, 2] }],
  run(r, a) {
    const [d1, d2] = a.digits || [2, 1],
      [q, d, m] = until(
        r,
        () => {
          const d = d2 === 1 ? ri(r, 2, 9) : ri(r, 11, 49),
            q = ri(r, 2, Math.floor((10 ** d1 - 1) / d));
          return [q, d, a.rem ? ri(r, 1, d - 1) : 0];
        },
        ([q, d, m]) => String(q * d + m).length === d1 && (d1 > 2 || q > 10 || (d1 === 2 && q > 3)),
      ),
      n = q * d + m,
      st = [
        { say: `How many ${d}s fit? Break ${commas(n)} into friendly pieces.`, b: { k: 'column', op: '/', a: n, b: d, step: 1 } },
        { say: 'Divide, multiply, take away, bring down. Again and again!', b: { k: 'column', op: '/', a: n, b: d, step: 4 } },
        { say: m ? `${commas(q)}, with ${m} left over.` : `It comes out just right: ${commas(q)}.`, b: { k: 'column', op: '/', a: n, b: d } },
      ];
    if (a.rem)
      return {
        ask: `${commas(n)} ${D} ${d}`,
        say: `${n} divided by ${d}. How many, and how many are left over?`,
        mode: 'fill',
        b: { k: 'eq', t: `${commas(n)} ${D} ${d} = □ R □`, hands: 'fill', title: 'R means left over' },
        ans: { fill: [q, m] },
        slips: [
          slip('ignored-left', { fill: [q, 0] }, 'Some do not fit in a group. How many are left?'),
          slip('off-by-one', { fill: [q - 1, m + d] }, `${m + d} are left? That is enough for one more group!`),
          slip('wrong-way', { fill: [m, q] }, 'Those two are swapped.'),
        ],
        steps: st,
      };
    return {
      ask: `${commas(n)} ${D} ${d} = ?`,
      ans: q,
      slips: [
        slip('extra-zero', q * 10),
        q % 10 === 0 && slip('extra-zero', q / 10),
        /0/.test(String(q).slice(1, -1)) && slip('extra-zero', +String(q).replace('0', ''), 'A place with nothing still needs a zero.'),
        slip('off-by-one', q + 1),
        slip('off-by-one', q - 1),
        slip('subtracted', n - d),
      ],
      steps: st,
    };
  },
});
def('column_div', {
  c: ['4.NBT.B.6', '5.NBT.B.6'],
  about: 'Long division: fill in every step.',
  args: { digits: 'like [2,1], [3,1], [4,1] or [3,2]' },
  ex: [{ digits: [2, 1] }, { digits: [3, 1] }],
  run(r, a) {
    const [d1, d2] = a.digits || [3, 1],
      [n, d] = until(
        r,
        () => [dn(r, d1), d2 === 1 ? ri(r, 2, 9) : ri(r, 11, 39)],
        ([n, d]) => n > d * 10,
      ),
      b = { k: 'column', op: '/', a: n, b: d };
    return {
      ask: `${commas(n)} ${D} ${d}. Fill in every box.`,
      say: 'Divide, multiply, take away, bring down. One box at a time.',
      mode: 'fill',
      b: { ...b, hands: 'fill' },
      ans: { right: true },
      slips: columnSlips(b),
      steps: [
        { say: `How many ${d}s fit in the first part? Write it on top.`, b: { ...b, step: 1 } },
        { say: 'Multiply back, take away, and bring down the next digit.', b: { ...b, step: 3 } },
        { say: `Keep going until nothing is left to bring down.`, b },
      ],
    };
  },
});
def('div_tens', {
  c: ['5.NBT.B.6', '4.NBT.B.6', '3.NBT.A.3'],
  about: 'Dividing with tens and hundreds: 2,400 ÷ 6 or 1,200 ÷ 30.',
  args: { both: 'true: divide by tens too', max: 'biggest answer: 90 or 900' },
  ex: [{}, { both: true }],
  run(r, a) {
    const x = ri(r, 2, 9),
      y = ri(r, 2, 9),
      e = (a.max ?? 900) < 100 ? 1 : ri(r, 1, 2),
      q = a.both ? 10 : 1,
      d = x * q,
      ans = y * 10 ** e,
      n = d * ans;
    return {
      ask: `${commas(n)} ${D} ${d} = ?`,
      ans,
      slips: [slip('extra-zero', ans * 10), slip('extra-zero', ans / 10), slip('digit-only', y)],
      steps: [
        { say: `Think small first. ${x * y} divided by ${x} is ${y}.`, b: eq(`${x * y} ${D} ${x} = ${y}`) },
        { say: `Then put the zeros back: ${commas(ans)}.`, b: eq(`${commas(n)} ${D} ${d} = ${commas(ans)}`) },
      ],
    };
  },
});

// ---------- factors, multiples, primes ----------
const factors = (n) => range(1, n).filter((d) => n % d === 0),
  prime = (n) => n > 1 && factors(n).length === 2;
def('factor_pair', {
  c: ['4.OA.B.4', '3.OA.B.6'],
  about: 'Find the partner: 24 = 3 × ?',
  args: { max: 'biggest number, up to 100' },
  ex: [{ max: 40 }, { max: 100 }],
  run(r, a) {
    const [x, y] = until(
        r,
        () => [ri(r, 2, 9), ri(r, 2, 12)],
        ([x, y]) => x * y <= (a.max ?? 60) && x !== y,
      ),
      n = x * y;
    return {
      ask: `${n} = ${x} ${X} ?`,
      ans: y,
      slips: [slip('subtracted', n - x), slip('same-number', x), slip('off-by-one', y + 1), slip('used-total', n)],
      steps: [
        { say: `Make ${x} rows out of ${n}.`, b: { k: 'array', as: 'tiles', r: x, c: y } },
        { say: `Each row has ${y}. ${x} and ${y} are a factor pair of ${n}.`, b: eq(`${n} = ${x} ${X} ${y}`) },
      ],
    };
  },
});
// Both numbers of every pair are empty. Each pair may be written either way round.
function factorHunt(n, ps) {
  const all = ps.slice(1).reduce(
      (l, [x, y]) =>
        l.flatMap((q) =>
          x === y
            ? [[...q, x, y]]
            : [
                [...q, x, y],
                [...q, y, x],
              ],
        ),
      [[n]],
    ),
    [c, d] = ps.at(-1),
    row = (l) => ({ k: 'eq', lines: l.map(([x, y]) => `${x} ${X} ${y} = ${n}`) });
  return {
    ask: `${n} has ${ps.length} factor pairs. Find them all. Does 2 fit? Does 3 fit? Keep going up.`,
    mode: 'fill',
    b: { k: 'eq', lines: ps.map((_, i) => (i ? `□ ${X} □ = ${n}` : `1 ${X} □ = ${n}`)), hands: 'fill' },
    ans: { any: all.map((fill) => ({ fill })) },
    slips: [
      slip(
        'missed-one',
        { fill: [n, ...ps.slice(1, -1).flat(), ...(ps[ps.length - 2] || ps[0])] },
        `You have that pair two times. Another one is hiding: ${c} times something.`,
      ),
    ],
    steps: [
      { say: `Go up from 1. 1 times ${n} always works. Which number comes next that fits with nothing left over?`, b: row(ps.slice(0, 1)) },
      { say: `${ps[1][0]} fits: ${ps[1][0]} times ${ps[1][1]}. Keep going up until the pairs turn around.`, b: row(ps.slice(0, 2)) },
      { say: `The last pair is ${c} times ${d}. The factors of ${n} are ${factors(n).join(', ')}.`, b: row(ps) },
    ],
  };
}
def('factors_all', {
  c: ['4.OA.B.4'],
  about: 'Fill in every factor pair of a number.',
  args: { max: 'biggest number, up to 100', both: 'true: only the first pair has a start, he finds both numbers of the others' },
  ex: [{ max: 36 }, { max: 100, both: true }],
  run(r, a) {
    const pairs = (v) =>
        factors(v)
          .filter((d) => d * d <= v)
          .map((d) => [d, v / d]),
      n = pick(
        r,
        range(a.both ? 12 : 6, Math.min(100, a.max ?? 36)).filter((v) => pairs(v).length > (v > 20 ? 2 : 1) && pairs(v).length < 6),
      ),
      ps = pairs(n);
    if (a.both) return factorHunt(n, ps);
    return {
      ask: `Find every factor pair of ${n}.`,
      mode: 'fill',
      b: { k: 'eq', lines: ps.map(([x]) => `${x} ${X} □ = ${n}`), hands: 'fill' },
      ans: { fill: ps.map((p) => p[1]) },
      slips: [
        slip('subtracted', { fill: ps.map(([x]) => n - x) }, `You took it away. ${ps[1] ? `${ps[1][0]} times what makes ${n}?` : ''}`.trim()),
        slip('same-number', { fill: ps.map(([x]) => x) }, 'Same number two times? Check it: does it really make that much?'),
      ],
      steps: [
        { say: 'Go up from one. Does it fit evenly?', b: { k: 'eq', lines: ps.slice(0, 1).map(([x, y]) => `${x} ${X} ${y} = ${n}`) } },
        { say: `The factors of ${n} are ${factors(n).join(', ')}.`, b: { k: 'eq', lines: ps.map(([x, y]) => `${x} ${X} ${y} = ${n}`) } },
      ],
    };
  },
});
def('factor_which', {
  c: ['4.OA.B.4'],
  about: 'Which one is a factor?',
  args: { max: 'biggest number' },
  ex: [{ max: 60 }],
  run(r, a) {
    const n = pick(
        r,
        [12, 15, 16, 18, 20, 24, 27, 28, 30, 32, 35, 36, 40, 42, 45, 48, 50, 54, 56, 60, 64, 72].filter((v) => v <= (a.max ?? 60)),
      ),
      y = pick(
        r,
        factors(n).filter((d) => d > 1 && d < 13),
      ),
      no = shuffle(
        r,
        range(2, 12).filter((d) => n % d),
      ).slice(0, 2);
    return {
      ask: `Which is a factor of ${n}?`,
      mode: 'pick',
      ans: y,
      opts: choices(r, y, [
        ...no.map((v) => slip('not-this', v, `${v} does not fit evenly into ${n}. Some would be left over.`)),
        slip('wrong-way', n * 2, `That is a multiple of ${n}. A factor fits inside it.`),
      ]),
      steps: [
        { say: 'A factor fits evenly, with nothing left.', b: { k: 'word', big: 'factor', small: `fits into ${n} with nothing left` } },
        { say: `${y} times ${n / y} is ${n}.`, b: eq(`${y} ${X} ${n / y} = ${n}`) },
      ],
    };
  },
});
def('multiple_which', {
  c: ['4.OA.B.4'],
  about: 'Which one is a multiple?',
  args: { t: 'numbers to use', max: 'biggest choice' },
  ex: [{}],
  run(r, a) {
    const t = a.t ? pick(r, a.t) : ri(r, 3, 9),
      y = t * ri(r, 3, Math.max(4, Math.min(10, Math.floor((a.max ?? 90) / t)))),
      no = shuffle(
        r,
        range(y - t + 1, y + t - 1).filter((v) => v % t),
      ).slice(0, 3);
    return {
      ask: `Which is a multiple of ${t}?`,
      mode: 'pick',
      ans: y,
      opts: choices(
        r,
        y,
        no.map((v) => slip('next-by-one', v, `Count by ${t}. Do you ever say ${v}?`)),
      ),
      steps: [
        {
          say: `Count by ${t}.`,
          b: { k: 'chart', from: 1, to: Math.min(100, Math.ceil(y / 10) * 10), mark: range(1, Math.floor(y / t)).map((i) => i * t) },
        },
        { say: `${t} times ${y / t} is ${y}.`, b: eq(`${t} ${X} ${y / t} = ${y}`) },
      ],
    };
  },
});
def('prime_which', {
  c: ['4.OA.B.4'],
  about: 'Is this number prime or not (composite)?',
  args: { max: 'biggest number, up to 100' },
  ex: [{ max: 30 }, { max: 100 }],
  run(r, a) {
    const m = a.max ?? 40,
      want = chance(r, 0.5),
      n = until(
        r,
        () => ri(r, 2, m),
        (v) => prime(v) === want,
      ),
      f = factors(n),
      mid = f[Math.floor(f.length / 2)];
    return {
      ask: `Is ${n} prime or composite?`,
      mode: 'pick',
      ans: want ? 'prime' : 'composite',
      opts: [
        { v: 'prime', why: 'not-this', say: 'Can you make more than one row? Then it is not prime.' },
        { v: 'composite', why: 'not-this', say: 'Try 2, 3, 5 and 7. Does any fit evenly? None do!' },
      ],
      steps: [
        {
          say: 'Try to put it in even rows, more than one.',
          b:
            want || n > 100
              ? { k: 'word', big: String(n), small: 'only one long row fits' }
              : n / f[1] <= 20 && f[1] <= 12
                ? { k: 'array', as: 'tiles', r: f[1], c: n / f[1] }
                : { k: 'word', big: `${f[1]} ${X} ${n / f[1]}` },
        },
        {
          say: want ? `Only 1 times ${n} works. It is prime.` : `${mid} times ${n / mid} is ${n}. So it is composite.`,
          b: eq(want ? `1 ${X} ${n} = ${n}` : `${mid} ${X} ${n / mid} = ${n}`),
        },
      ],
    };
  },
});

// ---------- patterns and rules ----------
def('rule_next', {
  c: ['4.OA.C.5', '3.OA.D.9'],
  about: 'Follow the rule. What comes next?',
  args: { op: '+, - or x', max: 'biggest jump', find: 'next, or rule (what is the jump?)' },
  ex: [{ op: '+' }, { op: 'x' }, { op: '-', find: 'rule' }],
  run(r, a) {
    const op = a.op || pick(r, ['+', '-', 'x']),
      d = op === 'x' ? ri(r, 2, 4) : ri(r, 3, a.max ?? 12),
      s = op === '-' ? d * 5 + ri(r, 5, 40) : ri(r, 1, op === 'x' ? 5 : 20),
      f = (v) => (op === '+' ? v + d : op === '-' ? v - d : v * d),
      l = [s];
    while (l.length < 5) l.push(f(l.at(-1)));
    const w = op === '+' ? `Add ${d}` : op === '-' ? `Take away ${d}` : `Times ${d}`,
      ans = a.find === 'rule' ? d : l[4];
    if (a.find === 'rule')
      return {
        ask: `${l.slice(0, 4).join(', ')}. Every time, ${op === '+' ? 'add' : op === '-' ? 'take away' : 'times'} what?`,
        ans,
        slips: [
          slip('used-total', l[0]),
          slip('off-by-one', d + 1),
          op === 'x' && slip('added', l[1] - l[0], 'That works one time. Try it on the next two!'),
        ],
        steps: [
          { say: `Look at the first two: ${l[0]} and ${l[1]}.`, b: { k: 'table', rows: [l.slice(0, 4)] } },
          { say: `The rule is: ${w.toLowerCase()}.`, b: { k: 'table', rows: [l] } },
        ],
      };
    return {
      ask: `${w}: ${l.slice(0, 4).join(', ')}, ?`,
      say: `The rule is ${w.toLowerCase()}. ${l.slice(0, 4).join(', ')}. What comes next?`,
      ans,
      slips: [
        slip('step-too-far', f(l[4])),
        slip('next-by-one', l[3] + 1),
        slip(
          op === 'x' ? 'added-not-times' : 'wrong-way',
          op === '-' ? l[3] + d : op === '+' ? l[3] - d : l[3] + d,
          op === 'x' ? `You added ${d}. The rule says times ${d}.` : `You did the opposite. The rule makes it ${op === '-' ? 'smaller' : 'bigger'}.`,
        ),
        slip('same-number', l[3]),
      ],
      steps: [
        { say: `Each one follows the rule: ${w.toLowerCase()}.`, b: { k: 'table', rows: [l.slice(0, 4)] } },
        { say: `So after ${l[3]} comes ${l[4]}.`, b: { k: 'table', rows: [l], hi: [[0, 4]] } },
      ],
    };
  },
});
def('io_table', {
  c: ['3.OA.D.9', '4.OA.C.5', '4.MD.A.1'],
  about: 'A machine changes every number the same way. Fill in the table.',
  args: { op: '+, - or x', max: 'biggest number in the rule' },
  ex: [{ op: '+' }, { op: 'x' }],
  run(r, a) {
    const op = a.op || pick(r, ['+', 'x']),
      d = ri(r, 2, a.max ?? 9),
      f = (v) => (op === '+' ? v + d : op === '-' ? v - d : v * d),
      ins = shuffle(r, range(op === '-' ? d + 1 : 1, op === '-' ? d + 12 : 10))
        .slice(0, 4)
        .sort((x, y) => x - y),
      rows = ins.map((v, i) => [v, i < 2 ? f(v) : null]);
    return {
      ask: 'What does the machine do? Fill in the table.',
      mode: 'fill',
      b: { k: 'table', head: ['in', 'out'], rows, hands: 'fill' },
      ans: { fill: ins.slice(2).map(f) },
      slips: [
        slip('next-by-one', { fill: ins.slice(2).map((v, i) => f(ins[1]) + i + 1) }, 'Do not go down the side. Go across, from in to out.'),
        op === 'x'
          ? slip('added', { fill: ins.slice(2).map((v) => v + f(ins[0]) - ins[0]) }, `That works for the first row only. Try it on the second one!`)
          : slip(
              'wrong-way',
              { fill: ins.slice(2).map((v) => (op === '+' ? Math.max(0, v - d) : v + d)) },
              'Look at the first row. Does the number grow or shrink?',
            ),
      ],
      steps: [
        {
          say: `${ins[0]} turns into ${f(ins[0])}. How?`,
          b: {
            k: 'table',
            head: ['in', 'out'],
            rows: rows.slice(0, 2),
            hi: [
              [0, 0],
              [0, 1],
            ],
          },
        },
        {
          say: `The machine ${op === '+' ? 'adds' : op === '-' ? 'takes away' : 'does times'} ${d}.`,
          b: { k: 'table', head: ['in', 'out'], rows: ins.map((v) => [v, f(v)]) },
        },
      ],
    };
  },
});
// The same two rules, but now he looks across: what is the link, and what do the pairs look like on a grid?
function rulePair(r, a) {
  const m = ri(r, 2, a.ask === 'graph' ? 3 : 5),
    x = ri(r, 1, a.ask === 'graph' ? 2 : (a.max ?? 4)),
    y = x * m,
    rows = range(0, 4).map((i) => [i * x, i * y]),
    T = { k: 'table', head: [`add ${x}`, `add ${y}`], rows };
  if (a.ask === 'link')
    return {
      ask: `Left adds ${x}. Right adds ${y}. The right number is always how many times the left number?`,
      b: T,
      ans: m,
      slips: [
        slip(
          'subtracted',
          y - x,
          `${rows[1][1]} is ${y - x} more than ${rows[1][0]}. But look at the next row: ${rows[2][1]} is ${rows[2][1] - rows[2][0]} more than ${rows[2][0]}. So it is times.`,
        ),
        slip('used-total', y, `${y} is how much the right side grows. How many times does ${x} fit in ${y}?`),
        slip('same-number', x, `${x} is how much the left side grows. How many times does ${x} fit in ${y}?`),
        slip('off-by-one', m + 1),
      ],
      steps: [
        {
          say: `Look across one row. ${rows[1][0]} on the left, ${rows[1][1]} on the right.`,
          b: {
            ...T,
            hi: [
              [1, 0],
              [1, 1],
            ],
          },
        },
        {
          say: `${rows[1][1]} is ${m} times ${rows[1][0]}. ${rows[2][1]} is ${m} times ${rows[2][0]}. It is ${m} times in every row!`,
          b: {
            ...T,
            hi: [
              [2, 0],
              [2, 1],
            ],
          },
        },
      ],
    };
  const P = rows.slice(0, 4),
    st = P[3][1] > 9 ? 2 : 1, // big squares are easier to hit with a finger
    G = { k: 'grid', maxX: Math.max(3, P[3][0]), maxY: Math.max(3, P[3][1] / st), step: st, x: 'left', y: 'right' };
  const mark = (l) => ({ all: l.map(([p, q]) => `${p},${q}`).sort() });
  return {
    // he works out the pairs himself: 0 and 0, then one more step on both sides each time
    ask: `Both start at 0. Left adds ${x}, right adds ${y}. Work out the first 4 pairs and tap their points.`,
    say: `Both start at zero. On the left, add ${x} each time. On the right, add ${y}. Work out the first 4 pairs, and put a point for each one on the grid.`,
    mode: 'mark',
    b: { ...G, hands: 'point' },
    ans: mark(P),
    slips: [
      slip('missed-one', mark(P.slice(1)), 'One is missing. Both start at 0, so the first pair is 0 and 0. That point sits right in the corner.'),
      ...(P.every(([p]) => p % st === 0) && y > x
        ? [slip('wrong-row', mark(P.map(([p]) => [p, p])), `You used add ${x} on both sides. The right side adds ${y}.`)]
        : []),
      ...(P.every(([p, q]) => q <= G.maxX && p % G.step === 0) ? [slip('across-up', mark(P.map(([p, q]) => [q, p])))] : []),
      slip('missed-one', mark(P.slice(0, 3)), `Good start! The last pair is still missing: ${P[3][0]} across, ${P[3][1]} up.`),
    ],
    steps: [
      {
        say: `Write the pairs first. Left adds ${x}, right adds ${y}: ${P[1].join(' and ')}, then ${P[2].join(' and ')}, then ${P[3].join(' and ')}.`,
        b: { k: 'table', head: [`add ${x}`, `add ${y}`], rows: P },
      },
      {
        say: `The first number goes across, the second goes up. Here is ${P[1][0]} across and ${P[1][1]} up.`,
        b: { ...G, pts: [{ x: P[1][0], y: P[1][1] }], walk: true },
      },
      {
        say: 'All four points sit on one straight line. That is what two times rules do!',
        b: { ...G, pts: P.map(([p, q]) => ({ x: p, y: q })), path: true },
      },
    ],
  };
}
def('two_rules', {
  c: ['5.OA.B.3'],
  about: 'Two rules side by side. Fill in both and see how they go together.',
  args: { max: 'biggest jump', ask: 'fill (normal), link (how many times is the right side the left side) or graph (put the pairs on a grid)' },
  ex: [{}, { ask: 'link' }, { ask: 'graph' }],
  run(r, a) {
    if (a.ask === 'link' || a.ask === 'graph') return rulePair(r, a);
    const x = ri(r, 1, a.max ?? 4),
      m = ri(r, 2, 4),
      y = x * m,
      l = range(0, 4),
      full = l.map((i) => [i * x, i * y]),
      rows = full.map(([p, q], i) => [i < 2 ? p : i === 2 ? p : p, i < 2 ? q : null]);
    return {
      ask: `Left: add ${x}. Right: add ${y}.`,
      say: `Both start at zero. On the left, add ${x} each time. On the right, add ${y}. Fill in the right side.`,
      mode: 'fill',
      b: { k: 'table', head: [`add ${x}`, `add ${y}`], rows, hands: 'fill' },
      ans: { fill: full.slice(2).map((q) => q[1]) },
      slips: [slip('wrong-row', { fill: full.slice(2).map((q) => q[0] + (y - x)) }, 'Keep adding to the right side only.')],
      steps: [
        { say: `Add ${y} each time on the right.`, b: { k: 'table', head: [`add ${x}`, `add ${y}`], rows: full } },
        {
          say: `Look across: the right is always ${m} times the left!`,
          b: {
            k: 'grid',
            maxX: Math.max(3, Math.min(12, full[3][0])),
            maxY: Math.min(12, Math.max(3, Math.ceil(full[3][1] / m))),
            step: m,
            pts: full
              .slice(0, 4)
              .filter((q) => q[0] <= Math.min(12, Math.max(3, full[3][0])) && q[1] <= Math.min(12, Math.max(3, Math.ceil(full[3][1] / m))) * m)
              .map(([p, q]) => ({ x: p, y: q })),
            path: true,
          },
        },
      ],
    };
  },
});

// ---------- order of operations and expressions ----------
// One pair inside another: 2 × [3 + (4 − 1)]. The inside pair always goes first.
function nested(r) {
  const [a, b, c, k] = until(
      r,
      () => [ri(r, 2, 9), ri(r, 5, 12), ri(r, 2, 6), ri(r, 2, 5)],
      ([a, b, c, k]) => b > c && a !== b - c && k !== a,
    ),
    f = ri(r, 0, 3),
    [big, small] = f === 3 ? ['{ }', '( )'] : ['[ ]', '( )'],
    [o1, o2] = big.split(' '),
    // each: the line, the inside, the middle, the answer, what comes out left to right, and the working
    [t, in1, mid, n, l2r, w] = [
      [
        `${k} ${X} ${o1}${a} + (${b} − ${c})${o2}`,
        b - c,
        a + b - c,
        k * (a + b - c),
        k * a + b - c,
        [`${k} ${X} ${o1}${a} + ${b - c}${o2}`, `${k} ${X} ${a + b - c}`],
      ],
      [
        `${o1}(${a} + ${b}) − ${c}${o2} ${X} ${k}`,
        a + b,
        a + b - c,
        (a + b - c) * k,
        a + b - c * k,
        [`${o1}${a + b} − ${c}${o2} ${X} ${k}`, `${a + b - c} ${X} ${k}`],
      ],
      [
        `${a * 10} − ${o1}${k} ${X} (${c} + ${2})${o2}`,
        c + 2,
        k * (c + 2),
        a * 10 - k * (c + 2),
        (a * 10 - k) * c + 2,
        [`${a * 10} − ${o1}${k} ${X} ${c + 2}${o2}`, `${a * 10} − ${k * (c + 2)}`],
      ],
      [
        `${k} ${X} ${o1}${b} + ${a} − (${c} + 1)${o2}`,
        c + 1,
        b + a - c - 1,
        k * (b + a - c - 1),
        k * b + a - c + 1,
        [`${k} ${X} ${o1}${b} + ${a} − ${c + 1}${o2}`, `${k} ${X} ${b + a - c - 1}`],
      ],
    ][f];
  if (n <= 0) return nested(r);
  return {
    ask: `${t} = ?`,
    say: 'One hug inside another! Start with the inside one, then go out, one hug at a time.',
    ans: n,
    slips: [
      slip('left-to-right', l2r, 'Do the inside hug first. Not just from left to right.'),
      slip('one-step', mid, 'Good, the brackets are done! One more thing to do outside.'),
      slip('one-step', in1, 'That is the inside. Now go out, one hug at a time.'),
    ],
    steps: [
      { say: `The inside hug first: ${in1}.`, b: eq(w[0]) },
      { say: `Then the outside fence: ${mid}.`, b: eq(w[1]) },
      { say: `And last: ${n}.`, b: eq(`${w[1]} = ${n}`) },
    ],
  };
}
def('letter_eq', {
  c: ['3.OA.D.8', '4.OA.A.3', '3.OA.A.4'],
  about: 'A letter stands for a number: 3 × 4 + n = 20. What is n?',
  args: { max: 'biggest number', steps: '1 or 2 (normal)', op: '+, - or x: the last sign (left out: mixed)' },
  ex: [{ max: 50 }, { max: 100 }, { steps: 1, max: 60 }],
  run(r, a) {
    const m = a.max ?? 60,
      L = pick(r, ['n', 'b', 'p', 'k']),
      [g, s] = until(
        r,
        () => [ri(r, 2, 9), ri(r, 2, 10)],
        ([g, s]) => g * s <= m - 4 && g * s >= 6,
      ),
      p = g * s;
    if (a.steps === 1) {
      const d = chance(r, 0.4);
      return {
        ask: d ? `${p} ÷ ${L} = ${s}. What is ${L}?` : `${L} ${X} ${s} = ${p}. What is ${L}?`,
        ans: g,
        slips: [
          slip('subtracted', p - s, `${L} is how many groups. Think: what times ${s} makes ${p}?`),
          slip('used-total', p),
          slip('same-number', s),
          slip('off-by-one', g + 1),
          slip('off-by-one', g - 1),
        ],
        steps: [
          { say: `${L} is just a number that hides. What times ${s} makes ${p}?`, b: eq(`□ ${X} ${s} = ${p}`) },
          { say: `${g} times ${s} is ${p}. So ${L} is ${g}.`, b: eq(`${L} = ${g}`) },
        ],
      };
    }
    const f = a.op ? { '+': 0, '-': 1, x: 2 }[a.op] : ri(r, 0, 2);
    if (f === 2) {
      const q = ri(r, 2, 20),
        T = p + q;
      return {
        ask: `${L} ${X} ${s} + ${q} = ${T}. What is ${L}?`,
        ans: g,
        slips: [
          slip('one-step', p, `Good first step: ${L} times ${s} is ${p}. Now, what is ${L}?`),
          slip('subtracted', T - q - s > 0 ? T - q - s : null, `${L} times ${s}, not plus ${s}.`),
          slip('off-by-one', g + 1),
          slip('off-by-one', g - 1),
          slip('used-total', T),
        ],
        steps: [
          { say: `Take the ${q} off first. ${T} take away ${q} is ${p}.`, b: eq(`${L} ${X} ${s} = ${p}`) },
          { say: `What times ${s} is ${p}? ${L} is ${g}.`, b: eq(`${g} ${X} ${s} + ${q} = ${T}`) },
        ],
      };
    }
    const plus = f === 0,
      n = plus ? ri(r, 2, Math.max(3, Math.min(30, m - p))) : ri(r, 2, p - 2),
      T = plus ? p + n : p - n;
    return {
      ask: `${g} ${X} ${s} ${plus ? '+' : '−'} ${L} = ${T}. What is ${L}?`,
      ans: n,
      slips: [
        slip('one-step', p, `Good first step: ${g} times ${s} is ${p}. How far is it from ${p} to ${T}?`),
        slip('used-total', T),
        slip('added', p + T, `Find how far it is from ${p} to ${T}.`),
        slip('added-not-times', Math.abs(T - g - s), `${g} times ${s}, not ${g} plus ${s}.`),
        slip('off-by-one', n + 1),
      ],
      steps: [
        { say: `Times first. ${g} times ${s} is ${p}.`, b: eq(`${p} ${plus ? '+' : '−'} ${L} = ${T}`) },
        {
          say: plus ? `${p} and what makes ${T}? ${L} is ${n}.` : `${p} take away what leaves ${T}? ${L} is ${n}.`,
          b: eq(`${p} ${plus ? '+' : '−'} ${n} = ${T}`),
        },
      ],
    };
  },
});
def('order_ops', {
  c: ['5.OA.A.1', '3.OA.D.8'],
  about: 'Several steps in one line. Parentheses first, then × and ÷, then + and −.',
  args: { level: '1 (no parentheses), 2 (parentheses), 3 (two of them) or 4 (parentheses inside brackets)' },
  ex: [{ level: 1 }, { level: 2 }, { level: 3 }, { level: 4 }],
  run(r, a) {
    if (a.level === 4) return nested(r);
    const L = a.level ?? 2,
      x = ri(r, 2, 9),
      y = ri(r, 2, 9),
      z = ri(r, 2, 6),
      w = ri(r, 2, 5);
    if (L === 1) {
      const minus = chance(r, 0.4),
        p = x + y * z + (minus ? y * z : 0),
        n = minus ? p - y * z : x + y * z,
        q = minus ? p : x;
      return {
        ask: `${q} ${minus ? '−' : '+'} ${y} ${X} ${z} = ?`,
        ans: n,
        slips: [
          slip('times-first', (minus ? q - y : q + y) * z, `Times goes before plus and minus. So first ${y} ${X} ${z}.`),
          slip('added-not-times', minus ? q - y - z : q + y + z),
        ],
        steps: [
          { say: `Times first: ${y} times ${z} is ${y * z}.`, b: eq(`${q} ${minus ? '−' : '+'} ${y * z}`) },
          { say: `Then ${q} ${minus ? 'minus' : 'plus'} ${y * z} is ${n}.`, b: eq(`${q} ${minus ? '−' : '+'} ${y * z} = ${n}`) },
        ],
      };
    }
    if (L === 2) {
      const n = (x + y) * z;
      return {
        ask: `(${x} + ${y}) ${X} ${z} = ?`,
        say: `${x} plus ${y} in parentheses, times ${z}. What is it?`,
        ans: n,
        slips: [slip('left-to-right', x + y * z), slip('missed-one', x + y, 'Good first step! Now times.'), slip('added-not-times', x + y + z)],
        steps: [
          { say: `Parentheses first: ${x} plus ${y} is ${x + y}.`, b: eq(`${x + y} ${X} ${z}`) },
          { say: `${x + y} times ${z} is ${n}.`, b: eq(`${x + y} ${X} ${z} = ${n}`) },
        ],
      };
    }
    const [p, q] = x >= y ? [x + 2, y] : [y + 2, x],
      n = (p - q) * (z + w);
    return {
      ask: `(${p} − ${q}) ${X} (${z} + ${w}) = ?`,
      say: `${p} minus ${q}, times, ${z} plus ${w}. Do both parentheses first.`,
      ans: n,
      slips: [
        slip('left-to-right', p - q * z + w),
        slip('left-to-right', (p - q) * z + w, 'The second parentheses go first too.'),
        slip('added', p - q + z + w),
      ],
      steps: [
        { say: `First ${p - q}, then ${z + w}.`, b: eq(`${p - q} ${X} ${z + w}`) },
        { say: `${p - q} times ${z + w} is ${n}.`, b: eq(`${p - q} ${X} ${z + w} = ${n}`) },
      ],
    };
  },
});
// He builds the line himself. Turning the two sides of a plus or a times around is just as right.
function buildExpr(r, a) {
  const k = ri(r, 0, a.level === 1 ? 1 : 3),
    [x, y, z] = until(
      r,
      () => [ri(r, 2, 9), ri(r, 2, 9), ri(r, 2, 9)],
      ([x, y, z]) => new Set([x, y, z, x + y]).size === 4,
    ),
    both = (p, op, q) => [
      [...p, op, ...q],
      [...q, op, ...p],
    ],
    n = (v) => [String(v)],
    par = (l) => ['(', ...l, ')'];
  const [ask, any, wrong, tip, first] = [
    [
      `Add ${x} and ${y}, then multiply by ${z}.`,
      both(n(x), '+', n(y)).flatMap((q) => both(par(q), X, n(z))),
      [par([...n(y), X, ...n(z)]), '+', x],
      `That multiplies ${y} and ${z} first. The words say add ${x} and ${y} first.`,
      `${x} + ${y}`,
    ],
    [
      `Multiply ${x} and ${y}, then add ${z}.`,
      both(n(x), X, n(y)).flatMap((q) => both(q, '+', n(z))),
      [n(y), '+', n(z), X, n(x)],
      `That multiplies ${z} and ${x}. The words say multiply ${x} and ${y}.`,
      `${x} ${X} ${y}`,
    ],
    [
      `Take ${y} away from ${x + y}, then multiply by ${z}.`,
      both(par([...n(x + y), M, ...n(y)]), X, n(z)),
      [par([...n(y), M, ...n(x + y)]), X, n(z)],
      `That starts with ${y} and takes ${x + y} away. Start with ${x + y}.`,
      `${x + y} ${M} ${y}`,
    ],
    [
      `${z} groups, each with ${x} plus ${y}.`,
      both(n(x), '+', n(y)).flatMap((q) => both(par(q), X, n(z))),
      [par([...n(z), X, ...n(x)]), '+', n(y)],
      `That makes ${z} groups of just ${x}. Each group has ${x} plus ${y} in it.`,
      `${x} + ${y}`,
    ],
  ][k];
  const list = any.at(-1),
    nice = any[0].join(' ').replace('( ', '(').replace(' )', ')');
  return {
    ask: `${ask} Build it with the cards.`,
    mode: 'order',
    b: { k: 'cards', mode: 'order', list: shuffle(r, list), hands: 'move' },
    ans: { any: any.map((order) => ({ order })) },
    slips: [slip('left-to-right', { order: wrong.flat().map(String) }, tip)],
    steps: [
      { say: `What happens first? ${first.replace(X, 'times').replace('+', 'plus').replace(M, 'take away')}.`, b: eq(first) },
      {
        say: k === 1 ? 'Times goes first all by itself, so this one needs no parentheses.' : 'Hug it with parentheses, so it goes first.',
        b: eq(nice),
      },
    ],
  };
}
def('write_expr', {
  c: ['5.OA.A.2'],
  about: 'Turn the words into a line of numbers and signs: tap the right one, or build it from cards.',
  args: { level: '1: add and multiply, 2: all kinds', form: 'build: he makes it himself from cards. Normal: he picks the right one' },
  ex: [{}, { form: 'build' }],
  run(r, a) {
    if (a.form === 'build') return buildExpr(r, a);
    const k = ri(r, 0, a.level === 1 ? 1 : 3),
      [x, y, z] = until(
        r,
        () => [ri(r, 2, 9), ri(r, 2, 9), ri(r, 2, 9)],
        ([x, y, z]) => new Set([x, y, z]).size === 3 && new Set([(x + y) * z, x + y * z, x * y + z, x * (y + z), z * (x + y), z * x + y]).size === 5,
      ),
      T = [
        [`Add ${x} and ${y}, then multiply by ${z}.`, `(${x} + ${y}) ${X} ${z}`, `${x} + ${y} ${X} ${z}`, `${x} ${X} ${y} + ${z}`],
        [`Multiply ${x} and ${y}, then add ${z}.`, `${x} ${X} ${y} + ${z}`, `${x} ${X} (${y} + ${z})`, `${x} + ${y} ${X} ${z}`],
        [`Take ${y} from ${y + x}, then double it.`, `(${y + x} − ${y}) ${X} 2`, `${y + x} − ${y} ${X} 2`, `(${y} − ${y + x}) ${X} 2`],
        [`${z} groups, each with ${x} plus ${y}.`, `${z} ${X} (${x} + ${y})`, `${z} ${X} ${x} + ${y}`, `${z} + ${x} ${X} ${y}`],
      ][k];
    return {
      ask: T[0],
      mode: 'pick',
      ans: T[1],
      opts: choices(r, T[1], [
        slip(
          'left-to-right',
          T[2],
          k === 1
            ? `Those parentheses add ${y} and ${z} first. The words say multiply first.`
            : 'Without parentheses, times goes first. The words want something else first.',
        ),
        slip(
          'not-this',
          T[3],
          [
            `That multiplies ${x} and ${y} first. The words add them first.`,
            `That multiplies ${y} and ${z}. The words multiply ${x} and ${y}.`,
            `That starts with ${y} and takes ${y + x} away. Start with ${y + x}.`,
            `That adds ${z} one time. We want ${z} groups, so it is times ${z}.`,
          ][k],
        ),
      ]),
      steps: [
        { say: 'What happens first? Put that part in parentheses.', b: { k: 'word', big: 'first things first', small: T[0] } },
        { say: 'This one says it right.', b: eq(T[1]) },
      ],
    };
  },
});
def('expr_compare', {
  c: ['5.OA.A.2', '5.NF.B.5'],
  about: 'How many times as big? No working out needed.',
  args: {},
  ex: [{}],
  run(r) {
    const k = ri(r, 2, 6),
      x = ri(r, 101, 989),
      y = ri(r, 101, 989);
    return {
      ask: `${k} ${X} (${x} + ${y}) is how many times as big as ${x} + ${y}?`,
      say: `Look closely. No need to work it all out. How many times as big is the first one?`,
      ans: k,
      slips: [slip('used-total', x + y, 'No need to add them. What happens to that sum?'), slip('off-by-one', k + 1), slip('off-by-one', k - 1)],
      steps: [
        { say: `The part in the parentheses is the same number.`, b: eqs(`(${x} + ${y})`, `${k} ${X} (${x} + ${y})`) },
        {
          say: `We take it ${k} times. So it is ${k} times as big.`,
          b: {
            k: 'bar',
            type: 'times',
            rows: [
              { n: 'sum', v: '?' },
              { n: 'ours', v: '?', x: k },
            ],
          },
        },
      ],
    };
  },
});
def('times_as_many', {
  c: ['4.OA.A.1', '4.OA.A.2'],
  about: 'Times as many: 35 is 5 times as many as 7.',
  args: { max: 'biggest number', find: 'big, small or times', form: 'same as find' },
  ex: [{ max: 50 }, { find: 'times' }],
  run(r, a) {
    const x = ri(r, 2, 9),
      k = until(
        r,
        () => ri(r, 2, 9),
        (v) => v * x <= (a.max ?? 81),
      ),
      n = x * k,
      f = a.find || a.form || pick(r, ['big', 'small', 'times']),
      bar = (o) => ({
        k: 'bar',
        type: 'times',
        rows: [
          { n: 'small', v: o.s ?? x },
          { n: 'big', v: o.b ?? n, x: k },
        ],
      });
    const q = {
      big: {
        ask: `What is ${k} times as many as ${x}?`,
        ans: n,
        sl: [slip('added-not-times', x + k, `${k} times as many is not ${k} more.`), slip('one-group-less', n - x)],
      },
      small: {
        ask: `${n} is ${k} times as many as what?`,
        ans: x,
        sl: [slip('wrong-way', n * k, 'The other number is the small one.'), slip('subtracted', n - k)],
      },
      times: {
        ask: `${n} is how many times as many as ${x}?`,
        ans: k,
        sl: [slip('subtracted', n - x, 'That is how many more. We want how many times.'), slip('off-by-one', k + 1)],
      },
    }[f];
    return {
      ask: q.ask,
      ans: q.ans,
      slips: q.sl,
      steps: [
        { say: 'One small bar, and the big one made of copies.', b: bar(f === 'small' ? { s: '?' } : f === 'big' ? { b: '?' } : {}) },
        { say: `${k} times ${x} is ${n}.`, b: bar({}) },
      ],
    };
  },
});
def('square_fact', {
  c: ['3.OA.C.7'],
  about: 'A number times itself: 7 × 7.',
  args: { max: 'biggest number, normal 10' },
  ex: [{}],
  run(r, a) {
    const n = ri(r, 2, a.max ?? 10);
    return {
      ask: `${n} ${X} ${n} = ?`,
      ans: n * n,
      slips: [slip('added', n + n, 'That is two of them. We want as many rows as there are in a row.'), ...mulSlips(n, n)],
      steps: [{ say: `${n} rows of ${n} make a perfect square.`, b: { k: 'array', as: 'tiles', r: n, c: n } }, ...mulSteps(n, n).slice(-1)],
    };
  },
});
