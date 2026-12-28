// gen/count.js: counting, comparing, order, odd and even, number lines.
import { section } from './def.js';
import { ri, pick, chance, shuffle, range, until, slip, choices, word, names, plural, FOOD, BEASTS, commas, rnd, spoken } from './kit.js';
const def = section('Counting, comparing and number lines'),
  SC = {
    frog: 'pond',
    fish: 'pond',
    whale: 'pond',
    worm: 'grass',
    bug: 'grass',
    bunny: 'grass',
    chick: 'grass',
    pig: 'grass',
    cookie: 'table',
    donut: 'table',
    cupcake: 'table',
    apple: 'table',
    star: 'sky',
    balloon: 'sky',
    rocket: 'sky',
  };
const T = (r) => pick(r, [...BEASTS, ...FOOD, 'star', 'balloon', 'gem', 'shell']);
const near = (n, step = 1) => [slip('off-by-one', n + step), slip('off-by-one', n - step)];

def('count_things', {
  c: ['K.CC.B.4', 'K.CC.B.5'],
  about: 'Count the things in a picture and type how many.',
  args: { max: 'most things, up to 20', min: 'fewest', how: 'mix (scattered), rows or ring' },
  ex: [{ max: 5 }, { max: 10 }, { max: 20, min: 11, how: 'rows' }],
  run(r, a) {
    const n = ri(r, a.min ?? 1, a.max ?? 10),
      t = T(r),
      b = { k: 'pic', sets: [{ t, n }], how: a.how || pick(r, n > 9 ? ['rows', 'mix'] : ['mix', 'mix', 'rows', 'ring']), scene: SC[t] || 'none' };
    return {
      ask: `How many ${plural(t)}?`,
      b,
      ans: n,
      slips: near(n),
      steps: [
        { say: 'Point at each one and count it one time.', b: { ...b, tapped: range(0, Math.min(n, 3) - 1) } },
        { say: `The last number you say is how many. ${n}!`, b: { ...b, tapped: range(0, n - 1) } },
      ],
    };
  },
});
def('count_touch', {
  c: ['K.CC.B.4'],
  about: 'Tap every thing once to count it. A number lands on each.',
  args: { max: 'most things', min: 'fewest' },
  ex: [{ max: 8 }],
  run(r, a) {
    const n = ri(r, a.min ?? 3, a.max ?? 8),
      t = T(r),
      b = { k: 'pic', sets: [{ t, n }], scene: SC[t] || 'none', hands: 'count' };
    return {
      ask: `Tap every ${t === 'fish' ? 'fish' : t} one time.`,
      mode: 'build',
      b,
      ans: { count: n },
      slips: [
        slip('missed-one', { count: n - 1 }, 'Somebody did not get a number yet. Who is still waiting?'),
        n > 3 && slip('missed-one', { count: n - 2 }, 'Two of them did not get a number yet. Find them!'),
      ],
      steps: [
        { say: 'Touch each one just one time.', b: { ...b, tapped: [0, 1] } },
        { say: `${n} in all!`, b: { ...b, tapped: range(0, n - 1) } },
      ],
    };
  },
});
def('count_out', {
  c: ['K.CC.B.5', 'K.NBT.A.1'],
  about: 'Put exactly that many blocks into the ten frame.',
  args: { max: 'biggest number, up to 20', min: 'smallest' },
  ex: [{ max: 10 }, { max: 19, min: 11 }],
  run(r, a) {
    const n = ri(r, a.min ?? 2, a.max ?? 10),
      f = n > 10 ? 2 : 1;
    return {
      ask: `Put in ${n} blocks.`,
      mode: 'build',
      b: { k: 'tens', n: 0, frames: f, hands: 'make' },
      ans: { n },
      slips: [slip('off-by-one', { n: n + 1 }), slip('off-by-one', { n: n - 1 })],
      steps: [
        {
          say: n > 10 ? 'Fill the first frame. That is ten.' : 'The top row holds five.',
          b: { k: 'tens', n: Math.min(n, n > 10 ? 10 : 5), frames: f },
        },
        { say: `Keep going until you say ${n}.`, b: { k: 'tens', n, frames: f } },
      ],
    };
  },
});
def('write_frame', {
  c: ['K.CC.A.3', 'K.CC.B.5', 'K.NBT.A.1'],
  about: 'See a ten frame and type how many, without counting them one by one.',
  args: { max: 'biggest number, up to 20', min: 'smallest' },
  ex: [{ max: 10 }, { max: 20, min: 11 }],
  run(r, a) {
    const n = ri(r, a.min ?? 0, a.max ?? 10),
      b = { k: 'tens', n, frames: n > 10 || (a.max ?? 10) > 10 ? 2 : 1 };
    return {
      ask: 'How many blocks?',
      b,
      ans: n,
      slips: [
        ...near(n),
        n > 10 && slip('missed-one', n - 10, 'Count the full frame too. That is ten.'),
        n < 10 && slip('count-white', 10 - n, 'You counted the empty boxes. Count the blocks.'),
      ],
      steps: [
        {
          say: n > 10 ? 'One full frame is ten.' : n >= 5 ? 'A full top row is five.' : 'Count them.',
          b: { k: 'tens', n: n > 10 ? 10 : Math.min(n, 5), frames: b.frames },
        },
        { say: n > 10 ? `Ten and ${n - 10} more is ${n}.` : n > 5 ? `Five and ${n - 5} more is ${n}.` : `${n}!`, b },
      ],
    };
  },
});
def('count_next', {
  c: ['K.CC.A.1', 'K.CC.A.2', '1.NBT.A.1', '2.NBT.A.2'],
  about: 'What number comes next (or before)?',
  args: {
    max: 'biggest number',
    min: 'smallest',
    step: 'counting by 1, 2, 5, 10, 25 or 100',
    back: 'true counts backwards',
    cross: 'true always walks past a new ten or hundred',
    middle: 'true hides the one in the middle',
    any: 'true starts anywhere, like 7, 17, 27 when counting by 10',
  },
  ex: [
    { max: 20 },
    { max: 120, min: 80, cross: true },
    { step: 10, max: 100 },
    { step: 100, max: 1000 },
    { max: 20, back: true },
    { step: 5, max: 1000, min: 100 },
    { max: 50, middle: true },
    { step: 10, max: 99, any: true },
  ],
  run(r, a) {
    const st = a.step || 1,
      max = a.max ?? 20,
      lo = Math.ceil((a.min ?? 0) / st) * st,
      back = !!a.back;
    let s = until(
      r,
      () => lo + st * ri(r, 0, Math.max(0, Math.floor((max - 3 * st - lo) / st))),
      (v) =>
        !a.cross ||
        Math.floor((v + 3 * st) / (st * 10)) !== Math.floor((v + 2 * st) / (st * 10)) ||
        Math.floor((v + 2 * st) / (st * 10)) !== Math.floor((v + st) / (st * 10)),
    );
    if (st > 1 && a.any) s += s + 4 * st > max + st ? ri(r, 1, st - 1) - st * (s >= st ? 1 : 0) : ri(r, 1, st - 1);
    const l = [0, 1, 2, 3].map((i) => s + i * st);
    if (back) l.reverse();
    const h = a.middle ? 1 : 3,
      ans = l[h],
      d = back ? -st : st,
      prev = l[h - 1],
      shown = l.map((v, i) => (i === h ? '?' : commas(v)));
    return {
      ask: shown.join(', '),
      say: a.middle ? `${l[0]}, what, ${l[2]}, ${l[3]}?` : `${l.slice(0, 3).join(', ')}. What comes next?`,
      ans,
      slips: [
        slip('step-too-far', ans + d),
        st > 1 && slip('next-by-one', prev + Math.sign(d)),
        slip('wrong-way', prev - d),
        slip('same-number', prev, 'That one we said already. What comes after it?'),
      ],
      steps: [
        {
          say: st === 1 ? (back ? 'We count down, one each time.' : 'One more each time.') : `Every hop is ${st}.`,
          b: {
            k: 'line',
            from: Math.min(...l) - st,
            to: Math.max(...l) + st,
            step: st,
            label: 1,
            hops: [
              [l[0], l[1]],
              [l[1], l[2]],
            ].slice(0, a.middle ? 0 : 2),
            hide: [ans],
          },
        },
        {
          say: `After ${prev} comes ${ans}.`,
          b: { k: 'line', from: Math.min(...l) - st, to: Math.max(...l) + st, step: st, label: 1, hops: [[prev, ans]], marks: [ans] },
        },
      ],
    };
  },
});
def('one_more', {
  c: ['K.CC.B.4', '1.NBT.C.5', '2.NBT.B.8'],
  about: 'One more, one less, ten more, ten less, a hundred more or less.',
  args: { by: '1, 10 or 100', max: 'biggest number', min: 'smallest', dir: 'more, less or both' },
  ex: [
    { by: 1, max: 10 },
    { by: 10, max: 99, min: 11 },
    { by: 100, max: 900, min: 100 },
    { by: 10, max: 120, dir: 'less', min: 20 },
  ],
  run(r, a) {
    const by = a.by || 1,
      more = a.dir === 'more' || (a.dir !== 'less' && chance(r, 0.5)),
      max = a.max ?? 10,
      n = ri(r, Math.max(a.min ?? 0, more ? 0 : by), more ? Math.max(by, max - by) : max),
      ans = more ? n + by : n - by,
      w = by === 1 ? 'one' : by === 10 ? 'ten' : 'one hundred',
      bl = (v) =>
        by === 1 && v <= 20
          ? { k: 'tens', n: v, frames: Math.max(n, ans) > 10 ? 2 : 1 }
          : v < 200 && by === 10 && Math.max(n, ans) >= 100
            ? { k: 'blocks', n: v, places: 3 }
            : { k: 'blocks', n: v, places: by === 100 || Math.max(n, ans) > 99 ? 3 : 2 };
    return {
      ask: `What is ${by} ${more ? 'more' : 'less'} than ${n}?`,
      say: `What is ${w} ${more ? 'more' : 'less'} than ${n}?`,
      ans,
      slips: [
        slip('wrong-way', more ? n - by : n + by, more ? 'That is less. More makes the number grow.' : 'That is more. Less makes the number shrink.'),
        by > 1 &&
          slip('wrong-place', more ? n + by / 10 : n - by / 10, `Only the ${by === 10 ? 'tens' : 'hundreds'} change. The rest stays the same.`),
        by === 1 && slip('step-too-far', more ? n + 2 : n - 2),
      ],
      steps: [
        { say: `This is ${n}.`, b: bl(n) },
        {
          say:
            by === 1
              ? `${more ? 'Put one in' : 'Take one out'}. Now it is ${ans}.`
              : `${more ? 'Add' : 'Take away'} just one ${by === 10 ? 'ten' : 'hundred'}. Now it is ${ans}.`,
          b: bl(ans),
        },
      ],
    };
  },
});
def('skip_count', {
  c: ['2.NBT.A.2', '3.OA.C.7'],
  about: 'Fill in the missing numbers when you skip count.',
  args: {
    step: 'the jump, 2 to 12, 25, 50 or 100',
    max: 'biggest number',
    holes: 'how many are missing, 1 to 3',
    any: 'true does not start at zero',
  },
  ex: [
    { step: 5, max: 50 },
    { step: 10, max: 300, any: true },
    { step: 3, max: 36 },
  ],
  run(r, a) {
    const st = a.step || 5,
      n = 6,
      max = Math.max(a.max || st * 10, st * 6),
      s = a.any ? st * ri(r, 1, Math.max(1, Math.floor(max / st) - n)) : st,
      l = range(0, n - 1).map((i) => s + i * st),
      h = shuffle(r, range(1, n - 1))
        .slice(0, a.holes || 2)
        .sort((x, y) => x - y),
      row = l.map((v, i) => (h.includes(i) ? null : v)),
      b = { k: 'table', rows: [row], hands: 'fill' };
    return {
      ask: `Count by ${st}s. Fill in the holes.`,
      mode: 'fill',
      b,
      ans: { fill: h.map((i) => l[i]) },
      slips: [slip('next-by-one', { fill: h.map((i) => l[i - 1] + 1) })],
      steps: [
        {
          say: `Every jump is ${st}.`,
          b: {
            k: 'line',
            from: s - st,
            to: l[n - 1],
            step: st,
            label: 1,
            hops: [
              [l[0], l[1]],
              [l[1], l[2]],
            ],
          },
        },
        { say: `${l.join(', ')}.`, b: { k: 'table', rows: [l] } },
      ],
    };
  },
});
def('chart_find', {
  c: ['K.CC.A.1', '1.NBT.A.1'],
  about: 'One number is missing on the hundred chart.',
  args: { from: 'first number', to: 'last number, 20 to 50 numbers look best' },
  ex: [
    { from: 1, to: 50 },
    { from: 71, to: 120 },
  ],
  run(r, a) {
    const f = a.from ?? 1,
      to = a.to ?? 50,
      n = ri(r, f + 2, to - 1),
      b = { k: 'chart', from: f, to, hide: [n], ring: n };
    return {
      ask: 'Which number is hiding?',
      b,
      ans: n,
      slips: [
        ...near(n),
        slip('off-by-one', n + 10, 'One row up. Look at the numbers right next to it.'),
        slip('off-by-one', n - 10, 'One row down. Look at the numbers right next to it.'),
        n > 9 && n < 100 && slip('flip-digits', +[...String(n)].reverse().join('')),
      ],
      steps: [
        { say: `It comes right after ${n - 1}.`, b: { ...b, mark: [n - 1] } },
        { say: `So it is ${n}.`, b: { k: 'chart', from: f, to, mark: [n] } },
      ],
    };
  },
});
def('chart_mark', {
  c: ['2.NBT.A.2', '3.OA.D.9', '4.OA.B.4', '2.OA.C.3'],
  about: 'Color every number you say when you skip count, on the hundred chart.',
  args: { step: 'the jump', to: 'last number on the chart, up to 60', word: 'multiples says "multiples of", else "count by"' },
  ex: [
    { step: 5, to: 50 },
    { step: 10, to: 60 },
    { step: 7, to: 50, word: 'multiples' },
  ],
  run(r, a) {
    const st = a.step || pick(r, [2, 5, 10]),
      to = a.to || Math.min(60, st * (a.step ? 6 : ri(r, 5, 9))),
      all = range(1, Math.floor(to / st)).map((i) => i * st),
      given = all.slice(0, Math.min(ri(r, 1, 3), all.length - 1)),
      b = { k: 'chart', from: 1, to, mark: given, hands: 'mark' };
    return {
      ask: a.word === 'multiples' ? `Color all the multiples of ${st}.` : `Count by ${st}s. Color every number you say.`,
      mode: 'mark',
      b,
      ans: { mark: all },
      slips: [
        slip('missed-one', { mark: all.slice(0, -1) }, 'You stopped one jump too early. Is there room for one more?'),
        slip('step-too-far', { mark: given }, `Keep jumping! After ${given.at(-1)} comes the next one. Jump ${st}.`),
        st > 1 && slip('next-by-one', { mark: range(1, to) }, `Those are all the numbers. Only color every ${st === 2 ? 'second' : st === 3 ? 'third' : st + 'th'} one.`),
      ],
      steps: [
        { say: `Start at ${st} and jump ${st} each time.`, b: { k: 'chart', from: 1, to, mark: given } },
        { say: 'See the pattern? It looks like a path.', b: { k: 'chart', from: 1, to, mark: all } },
      ],
    };
  },
});
// Numbers that children write as each other, and how to tell them apart.
const LOOK = {
  6: [9, 'A six has its ball at the bottom. A nine has it on top.'],
  9: [6, 'A nine has its ball on top. A six has it at the bottom.'],
  2: [5, 'A two has a round head and a flat foot. A five has a flat hat and a round belly.'],
  5: [2, 'A five has a flat hat and a round belly. A two has a round head and a flat foot.'],
  1: [7, 'A one is just a stick. A seven has a flat hat.'],
  7: [1, 'A seven has a flat hat. A one is just a stick.'],
  3: [8, 'A three is open on one side. An eight is all closed up.'],
  8: [3, 'An eight is all closed up, like a snowman. A three is open.'],
};
def('hear_num', {
  c: ['K.CC.A.3', '1.NBT.A.1', '2.NBT.A.3'],
  about: 'Hear a number and type it. Nothing is printed.',
  args: { max: 'biggest', min: 'smallest', teen: 'true picks 13 to 19 and 30, 40, 50 lookalikes' },
  ex: [{ max: 20 }, { max: 100, min: 21 }, { teen: true }, { max: 999, min: 101 }],
  run(r, a) {
    const n = a.teen ? pick(r, [13, 14, 15, 16, 17, 18, 19, 30, 40, 50, 60, 70, 80, 90]) : ri(r, a.min ?? 0, a.max ?? 20),
      t = Math.floor(n / 10) % 10,
      o = n % 10;
    return {
      ask: 'Type the number you hear.',
      say: `Type the number ${word(n)}.`,
      listen: true,
      ans: n,
      slips: [
        n in LOOK && slip('look-alike', LOOK[n][0], LOOK[n][1], { k: 'tens', n, frames: 1 }),
        n === 0 && slip('extra-zero', 10, 'Zero is nothing at all. It is just one round digit.', { k: 'tens', n: 0, frames: 1 }),
        n > 2 && n < 10 && slip('flip-digits', n + 10, `Listen to the end. ${word(n)}, not ${word(n + 10)}.`, { k: 'tens', n, frames: 1 }),
        n === 10 && slip('extra-zero', 1, 'Ten has two digits. A one, and then a zero.', { k: 'tens', n: 10, frames: 1 }),
        n === 11 && slip('off-by-one', 12, 'Eleven is ten and one more.', { k: 'tens', n: 11, frames: 2 }),
        (n === 12 || n === 20) &&
          slip(
            'flip-digits',
            n === 12 ? 21 : 12,
            `${word(n)} is ${n === 12 ? 'one ten and two ones. The ten goes first' : 'two tens and no ones. The two goes first'}.`,
            { k: 'blocks', n, places: 2 },
          ),
        n > 12 && n < 20 && slip('flip-digits', (n - 10) * 10, `Listen to the end: teen, not ty. ${word(n)} is ten and ${n - 10}.`),
        n >= 30 && n < 100 && !o && slip('flip-digits', 10 + t, `Listen to the end: ty, not teen. ${word(n)} is ${t} tens.`),
        n > 12 && n < 100 && o && t !== o && slip('flip-digits', o * 10 + t),
        n > 20 &&
          n < 100 &&
          o &&
          slip('extra-zero', +`${t}0${o}`, `Do not write the whole ${t}0 first. Just a ${t} in the tens seat, then the ${o}.`),
        n > 100 && n % 100 && slip('extra-zero', +`${Math.floor(n / 100)}00${n % 100}`, `${word(n)} has just three digits.`),
        n > 100 && !(n % 100) && slip('extra-zero', +`${n / 100}100`, `Not a ${n / 100} and then a hundred. Just a ${n / 100} with two zeros.`),
      ],
      steps: [
        {
          say: n < 20 && n > 10 ? `${word(n)} is ten and ${n - 10} more.` : `Listen again: ${word(n)}.`,
          b: n <= 20 ? { k: 'tens', n, frames: 2 } : { k: 'blocks', n },
        },
        { say: `We write it like this.`, b: { k: 'place', n } },
      ],
    };
  },
});
def('compare_groups', {
  c: ['K.CC.C.6'],
  about: 'Two rows of things. Who has more, who has fewer, or is it the same?',
  args: { max: 'most in a row, up to 10', want: 'more, fewer or same (any when left out)' },
  ex: [{ max: 6 }, { max: 10, want: 'fewer' }],
  run(r, a) {
    const w = a.want || pick(r, ['more', 'fewer']),
      m = a.max || 8,
      [t1, t2] = shuffle(r, BEASTS.slice(0, 9)).slice(0, 2),
      n1 = ri(r, 2, m),
      n2 =
        a.want === 'same' && chance(r, 0.5)
          ? n1
          : until(
              r,
              () => ri(r, 1, m),
              (v) => v !== n1 && Math.abs(v - n1) < 4,
            ),
      b = {
        k: 'pic',
        sets: [
          { t: t1, n: n1 },
          { t: t2, n: n2 },
        ],
        how: 'rows',
      };
    if (a.want === 'same')
      return {
        ask: `Are there the same number of ${plural(t1)} and ${plural(t2)}?`,
        mode: 'pick',
        b,
        ans: n1 === n2 ? 'yes' : 'no',
        opts: [
          { v: 'yes', why: 'not-this', say: 'Match them up, one with one. Somebody is left alone!' },
          { v: 'no', why: 'not-this', say: 'Match them up, one with one. Is anybody left alone? Nobody!' },
        ],
        steps: [
          { say: 'Match them up, one with one.', b },
          { say: n1 === n2 ? 'Everybody has a partner. The same!' : 'Somebody has no partner. Not the same.', b },
        ],
      };
    const big = n1 > n2 === (w === 'more') ? t1 : t2,
      no = big === t1 ? t2 : t1;
    return {
      ask: `Which group has ${w}?`,
      say: `Which group has ${w}? The ${plural(t1)}, or the ${plural(t2)}?`,
      mode: 'pick',
      b,
      ans: plural(big),
      opts: shuffle(r, [
        { v: plural(big), b: { k: 'pic', sets: [{ t: big, n: 1 }] } },
        {
          v: plural(no),
          why: 'wrong-way',
          say: w === 'more' ? 'Match them up one with one. Who has extra?' : 'Fewer means not as many. Who runs out first?',
        },
      ]),
      steps: [
        { say: 'Match them up, one with one.', b },
        { say: `${n1} ${plural(t1)} and ${n2} ${plural(t2)}. There are ${w} ${plural(big)}.`, b },
      ],
    };
  },
});
def('compare_nums', {
  c: ['K.CC.C.7', '1.NBT.B.3', '2.NBT.A.4', '4.NBT.A.2'],
  about: 'Tap the biggest or the smallest number.',
  args: { max: 'biggest number', min: 'smallest', n: 'how many cards, 2 to 4', want: 'biggest or smallest' },
  ex: [
    { max: 10, n: 2 },
    { max: 100, min: 10, n: 3 },
    { max: 9999, min: 1000, n: 3 },
  ],
  run(r, a) {
    const max = a.max ?? 10,
      min = a.min ?? 0,
      n = a.n || 2,
      big = a.want ? a.want === 'biggest' : chance(r, 0.65),
      l = [ri(r, min, max)];
    if (l[0] > 11 && l[0] < 100) {
      const f = +[...String(l[0])].reverse().join('');
      if (f !== l[0] && f >= min && f <= max) l.push(f);
    }
    let g = 0;
    while (l.length < n && g++ < 300) {
      const v = Math.max(min, Math.min(max, l[0] + ri(r, -Math.ceil((max - min) / 5) - 2, Math.ceil((max - min) / 5) + 2)));
      if (!l.includes(v)) l.push(v);
    }
    const c = l.slice(0, n),
      ans = big ? Math.max(...c) : Math.min(...c),
      w = n === 2 ? (big ? 'bigger' : 'smaller') : big ? 'biggest' : 'smallest';
    return {
      ask: `Which number is ${w}?`,
      say: `Which number is ${w}? ${c.join(', or ')}?`,
      mode: 'pick',
      ans,
      opts: choices(
        r,
        ans,
        c
          .filter((v) => v !== ans)
          .map((v) =>
            slip(
              'wrong-way',
              v,
              max > 20
                ? `Look at the ${max > 999 ? 'thousands' : max > 100 ? 'hundreds' : 'tens'} first.`
                : `Count up. Which one do you say ${big ? 'last' : 'first'}?`,
            ),
          ),
      ).map((o) => ({ ...o, t: commas(o.v) })),
      steps: [
        max <= 20
          ? { say: 'Find them on the number line. Bigger numbers live to the right.', b: { k: 'line', from: 0, to: Math.max(10, max), marks: c } }
          : { say: 'Look at the biggest place first.', b: { k: 'cards', mode: 'order', list: c.map(String), put: c.map((_, i) => i) } },
        { say: `${ans} is the ${w} one.`, b: { k: 'word', big: commas(ans) } },
      ],
    };
  },
});
const cmpVal = (r, a) => {
  const k = a.kind || 'int',
    max = a.max ?? 100,
    min = a.min ?? 10;
  if (k === 'int') {
    const x = ri(r, min, max),
      sw = +[...String(x)].reverse().join(''),
      y = chance(r, 0.12)
        ? x
        : chance(r, 0.4) && sw >= min && sw <= max
          ? sw
          : Math.max(min, Math.min(max, x + ri(r, -Math.ceil((max - min) / 6), Math.ceil((max - min) / 6))));
    return [commas(x), commas(y), x, y];
  }
  if (k === 'dec') {
    const p = a.places || 2,
      x = ri(r, 1, 10 ** p * (a.max ?? 1) - 1) / 10 ** p,
      y = chance(r, 0.45) ? rnd(ri(r, 1, 9) / 10) : ri(r, 1, 10 ** p * (a.max ?? 1) - 1) / 10 ** p;
    return [String(rnd(x)), String(rnd(y)), rnd(x), rnd(y)];
  }
  const D = a.dens || [2, 3, 4, 6, 8];
  let d1 = pick(r, D),
    d2 = a.same === 'bottom' ? d1 : pick(r, D),
    n1 = ri(r, 1, d1 - 1 || 1),
    n2 = ri(r, 1, d2 - 1 || 1);
  if (a.same === 'top') {
    n1 = n2 = ri(r, 1, Math.max(1, Math.min(d1, d2) - 1));
  }
  if (!a.same && chance(r, 0.25)) {
    const m = pick(r, [2, 3]);
    if (d1 * m <= 12) {
      d2 = d1 * m;
      n2 = n1 * m;
    }
  }
  return [`${n1}/${d1}`, `${n2}/${d2}`, n1 / d1, n2 / d2];
};
def('compare_sign', {
  c: ['1.NBT.B.3', '2.NBT.A.4', '3.NF.A.3', '4.NBT.A.2', '4.NF.A.2', '4.NF.C.7', '5.NBT.A.3'],
  about: 'Drag <, > or = between two numbers, decimals or fractions.',
  args: {
    kind: 'int, dec or frac',
    max: 'biggest number',
    min: 'smallest',
    places: 'for dec: 1, 2 or 3 digits after the dot',
    dens: 'for frac: bottoms to use, like [2,4,8]',
    same: 'for frac: "top" or "bottom" makes those the same',
  },
  ex: [
    { max: 99, min: 10 },
    { max: 999, min: 100 },
    { kind: 'dec', places: 2 },
    { kind: 'frac', same: 'top', dens: [2, 3, 4, 6, 8] },
    { kind: 'frac', dens: [2, 3, 4, 6, 12] },
  ],
  run(r, a) {
    const [t1, t2, x, y] = until(
        r,
        () => cmpVal(r, a),
        (v) => a.kind !== 'frac' || v[0] !== v[1],
      ),
      s = Math.abs(x - y) < 1e-9 ? '=' : x < y ? '<' : '>',
      k = a.kind || 'int',
      w = s === '=' ? 'is the same as' : s === '<' ? 'is less than' : 'is greater than',
      fb = k === 'frac' ? { k: 'fbar', bars: [t1, t2].map((t) => ({ n: +t.split('/')[0], d: +t.split('/')[1] })), dash: true } : null,
      say2 =
        k === 'int'
          ? 'Line up the places. Start with the biggest place.'
          : k === 'dec'
            ? 'Compare the tenths first, then the hundredths.'
            : a.same === 'top'
              ? 'Same number of pieces. Whose pieces are bigger?'
              : a.same === 'bottom'
                ? 'The pieces are the same size. Who has more of them?'
                : 'Look at the bars. Which one reaches further?';
    return {
      ask: 'Which sign goes in the box?',
      say: `${spoken(t1)}, or ${spoken(t2)}. Which sign fits?`,
      mode: 'build',
      b: { k: 'eq', t: `${t1} □ ${t2}`, tiles: ['<', '>', '='], hands: 'tiles' },
      ans: { fill: [s] },
      slips: [
        s !== '=' &&
          slip(
            k === 'frac' ? 'bigger-bottom' : k === 'dec' ? 'longer-is-bigger' : 'wrong-way',
            { fill: [s === '<' ? '>' : '<'] },
            k === 'int' ? 'The open mouth wants to eat the bigger number!' : undefined,
            fb,
          ),
        slip('not-this', { fill: ['='] }, 'Not quite the same. Look closely.', fb),
        s === '=' && slip('not-this', { fill: ['<'] }, 'Look closely. Is one of them really smaller?', fb),
        s === '=' && slip('not-this', { fill: ['>'] }, 'Look closely. Is one of them really bigger?', fb),
      ],
      steps: [
        {
          say: say2,
          b:
            fb ||
            (k === 'dec'
              ? {
                  k: 'line',
                  from: Math.floor(Math.min(x, y)),
                  to: Math.floor(Math.min(x, y)) + Math.max(1, Math.ceil(Math.max(x, y) - Math.floor(Math.min(x, y)))),
                  step: 0.1,
                  label: 5,
                  marks: [
                    { v: x, t: t1 },
                    { v: y, t: t2 },
                  ].slice(0, x === y ? 1 : 2),
                }
              : x < 10000 && y < 10000
                ? {
                    k: 'table',
                    head:
                      x > 999 || y > 999
                        ? ['thousands', 'hundreds', 'tens', 'ones']
                        : x > 99 || y > 99
                          ? ['hundreds', 'tens', 'ones']
                          : ['tens', 'ones'],
                    rows: [x, y].map((v) =>
                      String(v)
                        .padStart(x > 999 || y > 999 ? 4 : x > 99 || y > 99 ? 3 : 2, '0')
                        .split('')
                        .map(Number),
                    ),
                  }
                : { k: 'cards', mode: 'order', list: [t1, t2 + (t1 === t2 ? ' ' : '')], put: [0, 1] }),
        },
        { say: `${spoken(t1)} ${w} ${spoken(t2)}.`, b: { k: 'eq', t: `${t1} ${s} ${t2}` } },
      ],
    };
  },
});
// Thousandths that start alike and are not all the same length, so only looking at the places helps.
const closeDec = (r, max = 1) => {
  const w = max > 1 ? ri(r, 0, max - 1) : 0,
    p = pick(r, [1, 2, 3, 3]),
    t = pick(r, [3, 4, 5]);
  return rnd(w + (p === 1 ? t / 10 : p === 2 ? (t * 10 + ri(r, 1, 9)) / 100 : (t * 100 + ri(r, 1, 9) * 10 + ri(r, 1, 9)) / 1000), 3);
};
def('order_nums', {
  c: ['K.CC.C.7', '1.NBT.B.3', '2.NBT.A.4', '3.NF.A.3', '4.NF.A.2', '5.NBT.A.3'],
  about: 'Put number cards in order from smallest to biggest.',
  args: {
    kind: 'int, dec or frac',
    max: 'biggest number',
    min: 'smallest',
    n: 'how many cards, 3 to 5',
    dens: 'for frac: the bottoms',
    places: 'for dec: 1, 2 or 3 digits after the dot. With 3 the lengths are mixed, like 0.4 and 0.345',
  },
  ex: [
    { max: 20, n: 3 },
    { max: 999, min: 100, n: 4 },
    { kind: 'dec', n: 4 },
    { kind: 'dec', n: 4, places: 3 },
    { kind: 'frac', dens: [2, 3, 4, 6, 8], n: 3 },
  ],
  run(r, a) {
    const n = a.n || 4,
      k = a.kind || 'int',
      one = () =>
        k === 'int'
          ? ri(r, a.min ?? 0, a.max ?? 20)
          : k === 'dec'
            ? a.places === 3
              ? closeDec(r, a.max)
              : rnd(ri(r, 1, (a.max ?? 1) * 10 ** (a.places || 2) - 1) / 10 ** (a.places || 2))
            : (() => {
                const d = pick(r, a.dens || [2, 3, 4, 6, 8]);
                return `${ri(r, 1, d - 1)}/${d}`;
              })(),
      val = (v) => (k === 'frac' ? v.split('/')[0] / v.split('/')[1] : v),
      l = until(
        r,
        () => range(1, n).map(one),
        (v) =>
          new Set(v.map((q) => rnd(val(q), 5))).size === n &&
          (k !== 'int' || (a.max ?? 20) < 99 || Math.max(...v) - Math.min(...v) < (a.max ?? 20) * 0.6),
      ),
      so = l.slice().sort((x, y) => val(x) - val(y)),
      str = l.map((v) => (k === 'int' ? commas(v) : String(v))),
      ord = so.map((v) => (k === 'int' ? commas(v) : String(v))),
      b = { k: 'cards', mode: 'order', list: str, ends: ['smallest', 'biggest'], hands: 'move' };
    return {
      ask: 'Put them in order, smallest first.',
      mode: 'order',
      b,
      ans: { order: ord },
      slips: [
        slip('wrong-way', { order: ord.slice().reverse() }, 'That is biggest first. Turn it around!'),
        k === 'dec' &&
          slip(
            'longer-is-bigger',
            { order: str.slice().sort((x, y) => x.length - y.length || +x - +y) },
            'More digits does not mean bigger. Look at the tenths first, then the hundredths.',
          ),
        k === 'frac' &&
          slip(
            'bigger-bottom',
            { order: str.slice().sort((x, y) => x.split('/')[1] - y.split('/')[1] || x.split('/')[0] - y.split('/')[0]) },
            'A bigger bottom does not mean a bigger number. Look at the bars.',
          ),
        slip(
          'not-this',
          { any: ord.slice(0, -1).map((_, i) => ({ order: ord.map((v, j) => (j === i ? ord[i + 1] : j === i + 1 ? ord[i] : v)) })) },
          'Nearly! Two neighbors need to swap.',
        ),
      ],
      steps: [
        {
          say: k === 'frac' ? 'Bars show how far each one reaches.' : 'Find the smallest one first. Then the next.',
          b:
            k === 'frac'
              ? { k: 'fbar', bars: so.map((v) => ({ n: +v.split('/')[0], d: +v.split('/')[1] })) }
              : { k: 'cards', mode: 'order', list: str, put: [str.indexOf(ord[0]), ...Array(n - 1).fill(null)], ends: b.ends },
        },
        { say: 'Smallest to biggest!', b: { k: 'cards', mode: 'order', list: str, put: ord.map((t) => str.indexOf(t)), ends: b.ends } },
      ],
    };
  },
});
def('odd_even', {
  c: ['2.OA.C.3'],
  about: 'Is it odd or even? Pair them up.',
  args: { max: 'biggest number, 20 shows a picture', min: 'smallest' },
  ex: [
    { max: 20, min: 3 },
    { max: 99, min: 21 },
  ],
  run(r, a) {
    const n = ri(r, a.min ?? 3, a.max ?? 20),
      t = pick(r, ['sock', 'bug', 'frog', 'cookie']),
      ev = n % 2 === 0,
      half = Math.floor(n / 2),
      pr =
        n <= 20
          ? {
              k: 'groups',
              g: Math.min(12, half + (ev ? 0 : 1)) || 1,
              each: range(1, Math.min(12, half + (ev ? 0 : 1)) || 1).map((_, i) => (i < half ? 2 : 1)),
              thing: t,
              box: 'box',
            }
          : { k: 'place', n, hi: 0 };
    return {
      ask: `Is ${n} odd or even?`,
      mode: 'pick',
      b: n <= 20 ? { k: 'pic', sets: [{ t, n }], how: 'rows' } : null,
      ans: ev ? 'even' : 'odd',
      opts: [
        { v: 'odd', why: 'not-this', say: 'Try to make pairs. Is anyone left alone?' },
        { v: 'even', why: 'not-this', say: 'Try to make pairs. Is anyone left alone?' },
      ],
      steps: [
        { say: n <= 20 ? 'Give everyone a partner.' : 'Just look at the ones.', b: pr },
        { say: ev ? `Nobody is left alone. ${n} is even.` : `One is left alone. ${n} is odd.`, b: pr },
      ],
    };
  },
});
def('even_double', {
  c: ['2.OA.C.3'],
  about: 'Write an even number as two equal parts.',
  args: { max: 'biggest even number' },
  ex: [{ max: 20 }],
  run(r, a) {
    const h = ri(r, 2, Math.floor((a.max ?? 20) / 2)),
      n = h * 2;
    return {
      ask: 'Same number in both boxes!',
      say: `${n} equals what plus what? Put the same number in both boxes.`,
      mode: 'fill',
      b: { k: 'eq', t: `${n} = □ + □`, hands: 'fill' },
      ans: { fill: [h, h] },
      slips: [slip('not-this', { fill: [n, 0] }, 'Both boxes need the same number. Share fairly!')],
      steps: [
        { say: 'Share them in two fair groups.', b: { k: 'groups', g: 2, s: h, box: 'plate' } },
        { say: `${n} is ${h} plus ${h}.`, b: { k: 'eq', t: `${n} = ${h} + ${h}` } },
      ],
    };
  },
});
def('sort_nums', {
  c: ['2.OA.C.3', '4.OA.B.4', '1.NBT.B.3'],
  about: 'Sort number cards into two bins.',
  args: {
    by: 'odd (odd or even), size (less or more than a number), prime (prime or not), factor (factor of a number or not)',
    max: 'biggest number',
    of: 'for factor and size: the number',
  },
  ex: [
    { by: 'odd', max: 30 },
    { by: 'size', of: 50, max: 99 },
    { by: 'prime', max: 30 },
    { by: 'factor', of: 24 },
  ],
  run(r, a) {
    const by = a.by || 'odd',
      of = a.of || (by === 'factor' ? pick(r, [12, 18, 20, 24, 30, 36]) : 50),
      max = a.max || (by === 'factor' ? 12 : 30),
      prime = (n) => n > 1 && range(2, Math.floor(Math.sqrt(n))).every((d) => n % d),
      test = { odd: (v) => v % 2 === 1, size: (v) => v < of, prime, factor: (v) => of % v === 0 }[by],
      bins = {
        odd: ['odd', 'even'],
        size: [`less than ${of}`, `more than ${of}`],
        prime: ['prime', 'not prime'],
        factor: [`factor of ${of}`, 'not a factor'],
      }[by],
      pool = range(by === 'prime' ? 2 : 1, max).filter((v) => v !== of || by !== 'size'),
      A = shuffle(r, pool.filter(test)).slice(0, 3),
      B = shuffle(
        r,
        pool.filter((v) => !test(v)),
      ).slice(0, 3),
      l = shuffle(r, [...A, ...B]).map(String),
      so = (q) => q.map(String).sort(),
      tip = {
        odd: 'Even numbers end in 0, 2, 4, 6 or 8.',
        size: max > 99 ? `${of} has ${of / 100} hundreds. Look at the hundreds first.` : `${of} has ${of / 10} tens. Look at the tens first.`,
        prime: 'A prime number has just two factors: one and itself.',
        factor: `Can you share ${of} into groups that big with nothing left?`,
      }[by];
    return {
      ask: 'Sort the cards.',
      say: `Sort the cards. ${bins[0]}, or ${bins[1]}?`,
      mode: 'sort',
      b: { k: 'cards', mode: 'sort', list: l, bins, hands: 'move' },
      ans: { bins: { [bins[0]]: so(A), [bins[1]]: so(B) }, done: true },
      slips: [slip('wrong-way', { bins: { [bins[0]]: so(B), [bins[1]]: so(A) } }, 'All of them are in the other bin. Swap!')],
      steps: [
        { say: tip, b: { k: 'cards', mode: 'sort', list: l, bins } },
        {
          say: `${A.sort((x, y) => x - y).join(', ')} go in the first bin.`,
          b: { k: 'cards', mode: 'sort', list: l, bins, put: l.map((v) => (test(+v) ? 0 : 1)) },
        },
      ],
    };
  },
});
// Number lines: whole numbers, tens, fractions or decimals.
const lineSpec = (r, a) => {
  const den = a.den,
    from = a.from ?? 0,
    st = a.step || (den ? 1 / den : 1),
    to = a.to ?? (den ? 1 : 20),
    n = Math.round((to - from) / st),
    i = ri(r, 1, n - (den && to - from > 1 ? 0 : 1));
  return {
    from,
    to,
    st,
    den,
    v: rnd(from + i * st, 9),
    i,
    n,
    T: (v) =>
      den
        ? (() => {
            const q = Math.round(v * den);
            return q % den === 0 && !a.improper
              ? String(q / den)
              : a.improper || q < den
                ? `${q}/${den}`
                : `${Math.floor(q / den)} ${q % den}/${den}`;
          })()
        : commas(rnd(v, 4)),
  };
};
def('line_find', {
  c: ['2.MD.B.6', '3.NF.A.2', '4.NF.C.6', '2.NBT.A.2'],
  about: 'Drag the pin to the number on the number line.',
  args: {
    from: 'left end',
    to: 'right end',
    step: 'space between ticks',
    den: 'fractions: parts in a whole',
    label: 'a number at every how many ticks',
    improper: 'true asks for 5/4 and not 1 1/4',
  },
  ex: [
    { to: 20, label: 5 },
    { to: 100, step: 5, label: 10 },
    { den: 4 },
    { den: 3, to: 2 },
    { step: 0.1, to: 1, label: 5 },
    { to: 1000, step: 50, label: 10 },
  ],
  run(r, a) {
    const L = lineSpec(r, a),
      t = L.T(L.v),
      lab = a.label ?? (L.den ? L.den : L.n > 20 ? 10 : L.n > 10 ? 5 : L.n),
      base = { k: 'line', from: L.from, to: L.to, step: L.den ? undefined : L.st, den: L.den, label: lab, improper: a.improper };
    if (!L.den) {
      delete base.den;
      delete base.improper;
    } else delete base.step;
    if (!a.improper) delete base.improper;
    const lo = L.from + Math.floor(L.i / lab) * lab * L.st;
    return {
      ask: `Put the pin on ${t}.`,
      mode: 'mark',
      b: { ...base, pin: L.from, hands: 'pin' },
      ans: { at: L.v },
      slips: [
        slip('off-by-one', { at: rnd(L.v + L.st, 6) }, 'One tick too far.'),
        slip('off-by-one', { at: rnd(L.v - L.st, 6) }, 'One more tick to go.'),
      ],
      steps: [
        {
          say: L.den ? `Each whole is cut into ${L.den} equal parts. Count the jumps from zero.` : `One tick is ${L.T(L.st)}. Start at ${L.T(lo)}.`,
          b: {
            ...base,
            hops: L.den ? range(1, Math.min(L.i, 12)).map((i) => [rnd(L.from + (i - 1) * L.st, 9), rnd(L.from + i * L.st, 9), '']) : [],
            marks: L.den ? [] : [{ v: rnd(lo, 6) }],
          },
        },
        { say: `Here lives ${spoken(t)}.`, b: { ...base, marks: [{ v: L.v, t }] } },
      ],
    };
  },
});
def('line_read', {
  c: ['2.MD.B.6', '3.NF.A.2', '4.NF.C.6'],
  about: 'What number is at the dot on the number line?',
  args: {
    from: 'left end',
    to: 'right end',
    step: 'space between ticks',
    den: 'fractions: parts in a whole',
    label: 'a number at every how many ticks',
    improper: 'true wants 5/4 and not 1 1/4',
  },
  ex: [
    { to: 20, label: 5 },
    { to: 100, step: 10, label: 5 },
    { den: 6 },
    { step: 0.1, to: 1, label: 10 },
    { from: 200, to: 300, step: 10, label: 5 },
  ],
  run(r, a) {
    const lab0 = a.label ?? (a.den || 5),
      L = until(
        r,
        () => lineSpec(r, a),
        (v) => v.i % lab0 !== 0,
      ),
      t = L.T(L.v),
      base = { k: 'line', from: L.from, to: L.to, label: lab0 };
    if (L.den) base.den = L.den;
    else base.step = L.st;
    const ans = L.den ? `${Math.round(L.v * L.den)}/${L.den}` : L.v;
    return {
      ask: 'What number is at the dot?',
      type: L.den ? 'frac' : undefined,
      b: { ...base, marks: [L.v] },
      ans,
      slips: L.den
        ? [
            slip('off-by-one', `${Math.round(L.v * L.den) + 1}/${L.den}`, 'Count the jumps, not the ticks. Zero is not a jump.'),
            L.v < 1 && slip('count-white', `${L.den - Math.round(L.v * L.den)}/${L.den}`, 'You counted from the right end. Start at zero.'),
          ]
        : [
            slip('off-by-one', rnd(L.v + L.st, 6)),
            slip('off-by-one', rnd(L.v - L.st, 6)),
            L.st !== 1 && slip('read-scale', rnd(L.from + L.i, 6), `One tick is worth ${L.T(L.st)}, not one.`),
          ],
      steps: [
        {
          say: L.den ? `${L.den} equal jumps make one whole. So each jump is ${spoken(`1/${L.den}`)}.` : `Every tick is ${L.T(L.st)}.`,
          b: { ...base, hops: L.i <= 12 ? range(1, L.i).map((i) => [rnd(L.from + (i - 1) * L.st, 9), rnd(L.from + i * L.st, 9), '']) : [] },
        },
        { say: `The dot is at ${spoken(t)}.`, b: { ...base, marks: [{ v: L.v, t }] } },
      ],
    };
  },
});
def('how_far', {
  c: ['2.MD.B.6', '2.MD.A.4'],
  about: 'How far is it from one number to another on the number line?',
  args: { max: 'right end' },
  ex: [{ max: 20 }, { max: 100 }],
  run(r, a) {
    const m = a.max ?? 20,
      st = m > 50 ? 5 : 1,
      x = st * ri(r, 1, Math.floor(m / st / 2)),
      d = st * ri(r, 2, Math.floor((m - x) / st)),
      y = x + d,
      base = { k: 'line', from: 0, to: m, step: st, label: m > 50 ? 4 : 5 },
      who = names(r, 1, true)[0];
    return {
      ask: `${who} hops from ${x} to ${y}. How far is that?`,
      b: { ...base, hops: [[x, y, '?']], marks: [x, y] },
      ans: d,
      slips: [
        slip('counted-start', d + st),
        slip('added', x + y, 'You added them. We want the space between them.'),
        slip('used-total', y, 'That is where the hop ends. How long is the hop?'),
      ],
      steps: [
        { say: `Start at ${x} and count the jumps to ${y}.`, b: { ...base, marks: [x, y] } },
        { say: `${y} minus ${x} is ${d}.`, b: { ...base, hops: [[x, y]], cap: `${y} − ${x} = ${d}` } },
      ],
    };
  },
});
