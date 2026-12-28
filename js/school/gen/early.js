// gen/early.js: sorting real things, matching two groups, quick looks, filling a ten, comparing with blocks, and which sign a story needs.
import { GENS, section } from './def.js';
import { ri, pick, chance, shuffle, range, until, slip, plural, some, BEASTS } from './kit.js';
import { addSteps } from './add.js';
const M = '−';

// ---------- sorting ----------
const sorts = section('Sorting and data for little ones'),
  COLS = ['red', 'blue', 'yellow', 'green', 'pink', 'orange'],
  WEAR = ['sock', 'hat', 'button', 'balloon', 'crayon', 'marble', 'fish', 'monster', 'flower', 'gem'],
  KINDS = ['sock', 'apple', 'frog', 'star', 'key', 'donut', 'cat', 'leaf', 'fish', 'balloon'],
  RULE = { color: 'Look at the color.', size: 'Is it big or small?', kind: 'What is it? Put the same things together.' };
// Things to sort: every bin gets at least one. When tricky, they also differ in a way that does not matter.
function pile(r, a) {
  const by = a.by && a.by !== 'any' ? a.by : pick(r, ['color', 'size', 'kind']),
    g = by === 'size' ? 2 : a.groups || 2,
    n = a.n || (g === 3 ? 7 : 6),
    t = pick(r, WEAR),
    cols = shuffle(r, COLS).slice(0, 3),
    kinds = shuffle(r, KINDS).slice(0, g),
    bins = {
      color: cols.slice(0, g).map((c) => ({ n: c, c })),
      size: [
        { n: 'big', size: 'big' },
        { n: 'small', size: 'small' },
      ],
      kind: kinds.map((k) => ({ n: plural(k), t: k })),
    }[by],
    put = shuffle(r, [...range(0, g - 1), ...range(1, n - g).map(() => ri(r, 0, g - 1))]),
    list = put.map(
      (b) =>
        ({
          color: { t, c: cols[b], ...(a.tricky ? { size: pick(r, ['big', 'small']) } : {}) },
          size: { t, size: b ? 'small' : 'big', ...(a.tricky ? { c: pick(r, cols.slice(0, 2)) } : {}) },
          kind: { t: kinds[b], ...(a.tricky ? { size: pick(r, ['big', 'small']) } : {}) },
        })[by],
    );
  return { by, g, n, t, bins, put, list, what: by === 'kind' ? 'things' : plural(t) };
}
const ARGS = {
  by: 'color, size, kind or any',
  groups: 'how many bins, 2 or 3 (size has 2)',
  n: 'how many things, 4 to 10',
  tricky: 'true: they are also different in a way that does not matter',
};
sorts('sort_things', {
  c: ['K.MD.B.3', '1.MD.C.4'],
  about: 'Drag real things into bins by color, size or kind.',
  args: ARGS,
  ex: [{ by: 'color' }, { by: 'size', tricky: true }, { by: 'kind', groups: 3, n: 8 }],
  run(r, a) {
    const P = pile(r, a),
      b = { k: 'bins', list: P.list, bins: P.bins },
      other = P.put.map((v) => (v + 1) % P.g);
    return {
      ask: `Sort the ${P.what} by ${P.by}.`,
      say: `Sort the ${P.what} by ${P.by}. ${P.by === 'size' ? 'Big ones here, small ones there.' : `Where do the ${P.bins[0].c ? P.bins[0].n + ' ones' : P.bins[0].n} go?`}`,
      mode: 'sort',
      b: { ...b, hands: 'sort' },
      ans: { put: P.put },
      slips: [
        slip('wrong-way', { put: other }, 'They are all in the wrong bin! Look at the picture on top of each bin.'),
        slip('half-only', { done: false }, 'Somebody is still waiting. Every thing needs a bin.'),
        slip('not-this', { done: true }, `Nearly! One of them is in the wrong bin. ${RULE[P.by]}`),
      ],
      steps: [
        { say: `${RULE[P.by]} Start with the first one.`, b: { ...b, put: P.put.map((v, i) => (i ? -1 : v)) } },
        { say: 'Then the next, until every one has a home.', b: { ...b, put: P.put, count: true } },
      ],
    };
  },
});
sorts('bins_count', {
  c: ['K.MD.B.3', '1.MD.C.4', 'K.CC.B.5'],
  about: 'The things are sorted already. How many in one bin, how many more, or how many together?',
  args: { ...ARGS, ask: 'how (one bin), more (how many more) or total' },
  ex: [{ by: 'color' }, { by: 'kind', groups: 3, n: 9, ask: 'more' }],
  run(r, a) {
    const k = a.ask || 'how',
      P = until(
        r,
        () => pile(r, { n: 7, ...a }),
        (p) => k !== 'more' || p.put.filter((v) => v === 0).length !== p.put.filter((v) => v === 1).length,
      ),
      cnt = P.bins.map((_, i) => P.put.filter((v) => v === i).length),
      nm = P.bins.map((q) => (P.by === 'kind' ? q.n : `${q.n} ${P.what}`)),
      b = { k: 'bins', list: P.list, bins: P.bins, put: P.put },
      [hi, lo] = cnt[0] > cnt[1] ? [0, 1] : [1, 0],
      i = ri(r, 0, P.g - 1),
      ans = { how: cnt[i], more: cnt[hi] - cnt[lo], total: P.n }[k];
    return {
      ask: { how: `How many ${nm[i]}?`, more: `How many more ${nm[hi]} than ${nm[lo]}?`, total: `How many ${P.what} are there in all the bins?` }[k],
      b,
      ans,
      slips:
        k === 'how'
          ? [
              slip('used-total', P.n, `That is all of them. Count just the ${nm[i]}.`),
              slip('wrong-row', cnt[(i + 1) % P.g], 'That is the bin next door. Look at the picture on top.'),
              slip('off-by-one', ans + 1),
              slip('off-by-one', ans - 1),
            ]
          : k === 'more'
            ? [
                slip('used-total', cnt[hi], `That is how many ${nm[hi]} there are. How many MORE is it?`.replace('MORE', 'more')),
                slip('added', cnt[hi] + cnt[lo], 'That is both bins together. Match them up. How many are extra?'),
                slip('off-by-one', ans + 1),
                slip('off-by-one', ans - 1),
              ]
            : [slip('missed-one', P.n - cnt.at(-1), 'One bin got left out.'), slip('off-by-one', ans + 1), slip('off-by-one', ans - 1)],
      steps: [
        { say: k === 'more' ? 'Count both bins.' : 'Find the right bin. Then count.', b },
        { say: k === 'more' ? `${cnt[hi]} and ${cnt[lo]}. That is ${ans} more.` : `There are ${ans}.`, b: { ...b, count: true } },
      ],
    };
  },
});
sorts('odd_one', {
  c: ['K.MD.B.3', 'K.G.A.3'],
  about: 'Tap the one that does not belong.',
  args: { by: 'color, size, kind or any', n: 'how many things, 4 to 6', tricky: ARGS.tricky },
  ex: [{ by: 'color' }, { by: 'size', n: 5 }],
  run(r, a) {
    const n = a.n || 4,
      at = ri(r, 0, n - 1),
      P = pile(r, { ...a, groups: 2, n: 4 }),
      one = P.list[P.put.indexOf(1)],
      many = P.list[P.put.indexOf(0)],
      list = range(0, n - 1).map((i) => (i === at ? one : many)),
      b = { k: 'bins', list },
      w = {
        color: [`All the others are ${many.c}.`, `This one is ${one.c}.`],
        size: ['All the others are big.', 'This one is small.'],
        kind: [`All the others are ${plural(many.t)}.`, `This one is a ${one.t}.`],
      }[P.by];
    return {
      ask: 'Tap the one that does not belong.',
      say: 'One of these does not belong with the others. Tap it!',
      mode: 'mark',
      b: { ...b, hands: 'pick' },
      ans: { on: [at] },
      slips: [
        slip(
          'not-this',
          {
            any: range(0, n - 1)
              .filter((i) => i !== at)
              .map((i) => ({ on: [i] })),
          },
          'That one has friends just like it. Look for the lonely one.',
        ),
        slip('wrong-way', { on: range(0, n - 1).filter((i) => i !== at) }, 'Those all belong together! Who is left out?'),
      ],
      steps: [
        { say: w[0], b },
        { say: `${w[1]} It does not belong.`, b: { ...b, on: [at] } },
      ],
    };
  },
});

// ---------- matching two groups ----------
const count = section('Counting, comparing and number lines'),
  WANT = [
    ['monster', 'cookie', 'wants a cookie'],
    ['dog', 'sock', 'steals a sock'],
    ['frog', 'hat', 'wants a hat'],
    ['cat', 'fish', 'dreams of a fish'],
    ['bunny', 'carrot', 'wants a carrot'],
    ['mouse', 'balloon', 'wants a balloon'],
    ['pig', 'donut', 'wants a donut'],
  ];
count('make_same', {
  c: ['K.CC.C.6', 'K.OA.A.1', '1.OA.D.7'],
  about: 'Add or take away until both rows have the same number.',
  args: { max: 'most in a row, up to 9', more: 'true: always add, false: always take some away' },
  ex: [{ max: 6 }, { max: 9, more: false }],
  run(r, a) {
    const m = Math.min(9, a.max ?? 6),
      [t, u, w] = pick(r, WANT),
      up = a.more ?? chance(r, 0.75),
      n = up ? ri(r, 3, m) : ri(r, 2, m - 1),
      k = up ? ri(r, Math.max(0, n - 5), n - 1) : ri(r, n + 1, Math.min(m, n + 4)),
      b = { k: 'match', a: { t, n }, b: { t: u, n: k } };
    return {
      ask: 'Make both rows the same.',
      say: `Every ${t} ${w}. ${up ? 'Add some' : 'There are too many! Tap some away'} until it is fair.`,
      mode: 'build',
      b: { ...b, hands: 'even' },
      ans: { b: n },
      slips: [
        slip('off-by-one', { b: n - 1 }, `One ${t} still has nothing. Add one more.`),
        slip('off-by-one', { b: n + 1 }, `One ${u} is left over. Tap it away.`),
        slip(
          'half-only',
          {
            any: range(0, 10)
              .filter((v) => Math.abs(v - n) > 1)
              .map((v) => ({ b: v })),
          },
          'Follow the lines. Is anybody left without a partner?',
        ),
      ],
      steps: [
        { say: `Match them up, one ${t} with one ${u}.`, b: { ...b, ring: true } },
        { say: `${n} and ${n}. Now everybody has one!`, b: { ...b, b: { t: u, n } } },
      ],
    };
  },
});
count('match_more', {
  c: ['K.CC.C.6', '1.OA.A.1', '1.MD.C.4'],
  about: 'Two rows matched one with one. How many more, or how many fewer?',
  args: { max: 'most in a row, up to 10', want: 'more or fewer', lines: 'false: no matching lines' },
  ex: [{ max: 6 }, { max: 10, want: 'fewer' }],
  run(r, a) {
    const m = Math.min(10, a.max ?? 7),
      [t, u] = shuffle(
        r,
        BEASTS.filter((q) => q !== 'fish'),
      ).slice(0, 2),
      hi = ri(r, 4, m),
      lo = ri(r, Math.max(1, hi - 5), hi - 1),
      top = chance(r, 0.5),
      b = {
        k: 'match',
        a: top ? { t, n: hi } : { t: u, n: lo },
        b: top ? { t: u, n: lo } : { t, n: hi },
        ...(a.lines === false ? { lines: false } : {}),
      },
      w = a.want || pick(r, ['more', 'more', 'fewer']);
    return {
      ask: w === 'more' ? `How many more ${plural(t)} than ${plural(u)}?` : `How many fewer ${plural(u)} than ${plural(t)}?`,
      b,
      ans: hi - lo,
      slips: [
        slip('used-total', hi, `That is all the ${plural(t)}. Count only the ones with no partner.`),
        slip('same-number', lo, `Those have a partner. Count the ones that do not.`),
        slip('added', hi + lo, 'That is everybody together. We want the extra ones.'),
        slip('off-by-one', hi - lo + 1),
        slip('off-by-one', hi - lo - 1),
      ],
      steps: [
        { say: 'Match them up, one with one.', b: { ...b, lines: true } },
        {
          say: `${some(hi - lo, t)} ${hi - lo === 1 ? 'has' : 'have'} no partner. So that is ${hi - lo} ${w}.`,
          b: { ...b, lines: true, ring: true },
        },
      ],
    };
  },
});
count('quick_look', {
  c: ['K.CC.B.4', 'K.CC.B.5', 'K.OA.A.5', '1.OA.C.6'],
  about: 'A sleepy monster hides the dots and lets him peek for two seconds. How many? Good for seeing amounts without counting.',
  args: { max: 'most dots, up to 10 (12 for two)', min: 'fewest', how: 'dice, row (rows of five) or two (two groups to put together)' },
  ex: [{ max: 5 }, { max: 10, min: 6, how: 'row' }, { max: 10, how: 'two' }],
  run(r, a) {
    const how = a.how || 'dice',
      two = how === 'two',
      m = Math.min(two ? 12 : how === 'dice' ? 6 : 10, a.max ?? 5),
      n = ri(r, a.min ?? (two ? 3 : 1), m),
      x = two ? ri(r, Math.max(1, n - 6), Math.min(6, n - 1)) : n,
      ps = two ? shuffle(r, [x, n - x]) : [n],
      b = { k: 'dots', parts: ps, how: how === 'row' ? 'row' : 'dice' };
    return {
      ask: 'How many dots?',
      say: 'Quick look! The sleepy monster peeks for just a moment. How many dots do you see?',
      b: { ...b, peek: true },
      ans: n,
      slips: [
        two && slip('missed-one', ps[0], 'That is one group. Put the other group with it!', { ...b, nums: true }),
        two && slip('missed-one', ps[1], 'That is one group. Put the other group with it!', { ...b, nums: true }),
        how === 'row' && n > 5 && slip('missed-one', n - 5, 'The full row on top is 5. Count it too!', b),
        slip('off-by-one', n + 1, 'So close! Look at the shape the dots make.', b),
        n > 1 && slip('off-by-one', n - 1, 'So close! Look at the shape the dots make.', b),
      ],
      steps: [
        {
          say: two
            ? `See ${ps[0]} and ${ps[1]}.`
            : how === 'row' && n > 5
              ? `A full row is 5, and ${n - 5} more.`
              : 'Dots like these look the same every time, like a face.',
          b: two ? { ...b, nums: true } : b,
        },
        { say: two ? `${ps[0]} and ${ps[1]} is ${n}.` : `That is ${n}!`, b: { ...b, nums: true } },
      ],
    };
  },
});
count('compare_blocks', {
  c: ['1.NBT.B.3', '2.NBT.A.4'],
  about: 'Two numbers in blocks. Tap <, > or = between them.',
  args: { max: 'biggest number, up to 999', min: 'smallest', flip: 'true: often the same digits turned around, like 34 and 43' },
  ex: [
    { max: 99, min: 11 },
    { max: 999, min: 101 },
  ],
  run(r, a) {
    const max = a.max ?? 99,
      min = a.min ?? 11,
      x = until(
        r,
        () => ri(r, min, max),
        (v) => v % 10 !== 0 || max < 30,
      ),
      sw = x > 99 ? Math.floor(x / 100) * 100 + (x % 10) * 10 + (Math.floor(x / 10) % 10) : (x % 10) * 10 + Math.floor(x / 10),
      y = chance(r, 0.12) ? x : (a.flip || chance(r, 0.4)) && sw >= min && sw <= max ? sw : ri(r, min, max),
      s = x === y ? '=' : x < y ? '<' : '>',
      b = { k: 'blocks', rows: [x, y], sign: '?' },
      big = x > 99 || y > 99,
      dif = Math.floor(x / 100) !== Math.floor(y / 100) ? 'hundreds' : Math.floor(x / 10) !== Math.floor(y / 10) ? 'tens' : 'ones';
    return {
      ask: 'Which sign goes between them?',
      say: 'Look at the top number and the bottom number. Which sign goes between them?',
      mode: 'build',
      b: { ...b, hands: 'sign' },
      ans: { sign: s },
      slips:
        s === '='
          ? ['<', '>'].map((v) => slip('not-this', { sign: v }, `Count the ${big ? 'hundreds, the ' : ''}tens and the ones. Is anybody bigger?`))
          : [
              slip('wrong-way', { sign: s === '<' ? '>' : '<' }, `Look at the ${dif} first. The open mouth wants to eat the bigger number!`),
              slip('not-this', { sign: '=' }, `They are not the same. Look at the ${dif}.`),
            ],
      steps: [
        { say: s === '=' ? 'Same tens, same ones.' : `The ${dif} tell us who is bigger.`, b },
        {
          say: `${x} ${{ '=': 'is the same as', '<': 'is less than', '>': 'is greater than' }[s]} ${y}.`,
          b: { ...b, sign: s, cap: `${x} ${s} ${y}` },
        },
      ],
    };
  },
});

// ---------- adding: fill the ten, plus or minus ----------
const add = section('Adding and taking away');
add('fill_ten', {
  c: ['1.OA.C.6', 'K.OA.A.4', '2.OA.B.2'],
  about: 'Add past ten with a ten frame: he drags loose blocks in until the ten is full, sees what is left, and types the sum.',
  args: { max: 'biggest answer, 11 to 18', big: 'biggest number in the frame at the start, 9' },
  ex: [{ max: 18 }],
  run(r, a) {
    const [x, y] = until(
        r,
        () => [ri(r, 6, a.big ?? 9), ri(r, 2, 9)],
        ([x, y]) => x + y > 10 && x + y <= (a.max ?? 18),
      ),
      up = 10 - x,
      L = y - up;
    return {
      ask: `${x} + ${y} = ?`,
      say: `Here is ${x}, and ${y} more are waiting. Drag blocks in until the ten is full. How many are there in all?`,
      b: { k: 'tens', n: x, loose: y, frames: 1, hands: 'fill' }, // the picture helps, the answer is typed
      ans: x + y,
      slips: [
        slip('one-step', 10, `That is just the full ten. ${L} ${L === 1 ? 'is' : 'are'} still waiting outside.`),
        L !== 10 && slip('forgot-ten', L, 'Those are the ones outside. The full ten wants to be counted, too!'),
        slip('off-by-one', x + y - 1),
        slip('off-by-one', x + y + 1),
      ],
      steps: addSteps(x, y),
    };
  },
});
const SIGNS = { '+-': ['+', M], 'x/': ['×', '÷'], all: ['+', M, '×', '÷'] };
add('pick_op', {
  c: ['1.OA.A.1', 'K.OA.A.2', '2.OA.A.1', '3.OA.A.3', '4.OA.A.2'],
  about: 'Read a story and choose the sign: plus or minus, times or divided by. No working out.',
  args: { ops: '+- (normal), x/ or all', max: 'biggest number' },
  ex: [{ max: 10 }, { max: 100 }, { ops: 'x/', max: 50 }, { ops: 'all', max: 60 }],
  run(r, a) {
    const ops = SIGNS[a.ops] ? a.ops : '+-',
      op = pick(r, SIGNS[ops]),
      m = a.max ?? 20;
    let p, eq;
    if (op === '+' || op === M) {
      const f = m <= 10 ? 0 : ri(r, 0, 2),
        [g, args] =
          op === '+'
            ? [
                ['story_join', {}],
                ['story_parts', { find: 'whole' }],
                ['story_compare', { find: 'big' }],
              ][f]
            : [
                ['story_leave', {}],
                ['story_leave', {}],
                ['story_compare', { find: 'diff' }],
              ][f];
      p = GENS[g].run(r, { max: m, ...args });
      const [x, y] = nums(p.ask);
      eq = op === '+' ? [x, y] : [Math.max(x, y), Math.min(x, y)];
    } else {
      p = GENS.story_groups.run(r, { max: m, find: op === '×' ? 'total' : pick(r, ['each', 'groups']) });
      const [x, y] = nums(p.ask);
      eq = op === '×' ? [x, y] : [Math.max(x, y), Math.min(x, y)];
    }
    const t = `${eq[0]} □ ${eq[1]}`,
      why = {
        '+': 'Do some come, or do some go? Here they go together, so the number grows.',
        [M]: 'Do some come, or do some go? Here we want what is left, or how many more.',
        '×': 'Every group has the same number, and we want all of them. That is times.',
        '÷': 'We know all of them, and we split them into equal groups. That is dividing.',
      };
    return {
      story: true,
      ask: `${p.ask} Which sign do we need?`,
      mode: 'build',
      b: { k: 'eq', t: `${t} = ?`, tiles: SIGNS[ops], hands: 'tiles' },
      ans: { fill: [op] },
      sit: p.sit,
      find: 'sign',
      slips: SIGNS[ops].filter((q) => q !== op).map((q) => slip('wrong-sign', { fill: [q] }, why[op])),
      steps: [
        { say: why[op], b: p.steps[0].b },
        { say: 'So this is the sign.', b: { k: 'eq', t: `${t.replace('□', op)} = ?`, hi: [1] } },
      ],
    };
  },
});
const nums = (t) => (t.match(/\d[\d,]*/g) || []).map((v) => +v.replace(/,/g, ''));
