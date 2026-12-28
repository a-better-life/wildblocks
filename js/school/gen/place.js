// gen/place.js: tens and ones, big numbers, rounding, powers of ten.
import { section } from './def.js';
import { ri, pick, chance, until, slip, word, commas, rnd, choices, range, decWord, shuffle } from './kit.js';
const def = section('Place value and rounding'),
  PLACE = ['ones', 'tens', 'hundreds', 'thousands', 'ten thousands', 'hundred thousands', 'millions'],
  DPL = ['', 'tenths', 'hundredths', 'thousandths'];
const digits = (n) => String(n).split('').map(Number),
  stretch = (n) =>
    digits(n)
      .map((d, i, l) => d * 10 ** (l.length - 1 - i))
      .filter(Boolean);

def('teen_build', {
  c: ['K.NBT.A.1', '1.NBT.B.2'],
  about: 'A teen number is ten ones and some more.',
  args: { form: 'eq (14 = 10 + ?), count (see it) or both' },
  ex: [{ form: 'eq' }, { form: 'count' }],
  run(r, a) {
    const n = ri(r, 11, 19),
      o = n - 10,
      f = a.form && a.form !== 'both' ? a.form : pick(r, ['eq', 'count']);
    if (f === 'count')
      return {
        ask: 'What number is this?',
        b: { k: 'blocks', t: 1, o },
        ans: n,
        slips: [
          slip('missed-one', o, 'Do not forget the ten!'),
          slip('added', 1 + o, 'That tall stick is worth ten, not one.'),
          slip('flip-digits', o * 10 + 1),
        ],
        steps: [
          { say: 'The stick is ten.', b: { k: 'blocks', t: 1, o: 0, places: 2 } },
          { say: `Ten and ${o} is ${word(n)}.`, b: { k: 'blocks', t: 1, o } },
        ],
      };
    return {
      ask: `${n} = 10 + ?`,
      say: `${word(n)} is ten and how many more?`,
      ans: o,
      slips: [slip('used-total', n), slip('off-by-one', o + 1), slip('added', n + 10)],
      steps: [
        { say: 'Fill one ten frame. That is ten.', b: { k: 'tens', n: 10, frames: 2 } },
        { say: `${o} more makes ${word(n)}.`, b: { k: 'tens', n, b: o, frames: 2 } },
      ],
    };
  },
});
def('tens_ones', {
  c: ['1.NBT.B.2', '2.NBT.A.1'],
  about: 'How many tens and ones (and hundreds)? Read the blocks or fill in the words.',
  args: {
    max: 'biggest number, up to 999',
    min: 'smallest',
    form: 'read (blocks to number), split (number to tens and ones), join (words to number) or tens (how many tens in all)',
  },
  ex: [
    { max: 99, form: 'read' },
    { max: 99, form: 'split' },
    { max: 999, min: 101, form: 'join' },
    { max: 999, min: 101, form: 'read' },
  ],
  run(r, a) {
    const big = (a.max ?? 99) > 99,
      n = until(
        r,
        () => ri(r, a.min ?? 11, a.max ?? 99),
        (v) => v % 10 && Math.floor(v / 10) % 10,
      ),
      f = a.form || pick(r, ['read', 'split', 'join']),
      h = Math.floor(n / 100),
      t = Math.floor(n / 10) % 10,
      o = n % 10,
      flip = h ? h * 100 + o * 10 + t : o * 10 + t,
      w = `${h ? `${h} hundred${h > 1 ? 's' : ''}, ` : ''}${t} ten${t > 1 ? 's' : ''} and ${o} one${o > 1 ? 's' : ''}`,
      steps = [
        {
          say: h ? `${h} flat${h > 1 ? 's' : ''} make ${h * 100}.` : `${t} tens make ${t * 10}.`,
          b: { k: 'blocks', h, t: h ? 0 : t, o: 0, places: h ? 3 : 2 },
        },
        { say: `${w} is ${n}.`, b: { k: 'blocks', h, t, o } },
      ];
    if (f === 'read')
      return {
        ask: 'What number is this?',
        b: { k: 'blocks', n },
        ans: n,
        slips: [
          flip !== n && slip('flip-digits', flip),
          slip('added', h + t + o, 'You counted every block as one. A tall stick is ten!'),
          slip('off-by-one', n + 10, 'Count the sticks again.'),
          slip('off-by-one', n - 1),
        ],
        steps,
      };
    if (f === 'split')
      return {
        ask: `${n} is how many tens and ones?`.replace('tens', h ? 'hundreds, tens' : 'tens'),
        mode: 'fill',
        b: h ? { k: 'eq', lines: [`${n} is □ hundreds`, '□ tens and □ ones'], hands: 'fill' } : { k: 'eq', t: `${n} = □ tens □ ones`, hands: 'fill' },
        ans: { fill: h ? [h, t, o] : [t, o] },
        slips: [
          slip('flip-digits', { fill: h ? [h, o, t] : [o, t] }),
          slip('wrong-place', { fill: h ? [h * 100, t * 10, o] : [t * 10, o] }, `${t * 10} is how many ones that is. How many sticks of ten?`),
        ],
        steps,
      };
    if (f === 'tens')
      return {
        ask: `How many tens are in ${n - o}?`,
        ans: (n - o) / 10,
        slips: [
          slip('used-total', n - o, 'That is how many ones. How many sticks of ten?'),
          h && slip('digit-only', t, `Every hundred has ten tens inside too.`),
        ],
        steps: [
          { say: h ? 'One hundred is ten tens.' : 'Count by tens.', b: { k: 'blocks', n: n - o } },
          { say: `${n - o} is ${(n - o) / 10} tens.`, b: { k: 'word', big: `${(n - o) / 10} tens`, small: `${n - o}` } },
        ],
      };
    return {
      ask: `${w} make what number?`,
      ans: n,
      slips: [
        flip !== n && slip('flip-digits', flip),
        slip('added', h + t + o, 'Tens are worth ten each.'),
        big && slip('extra-zero', +`${h * 100}${t * 10}${o}`, 'One digit for each place. No extra zeros.'),
      ],
      steps,
    };
  },
});
def('build_num', {
  c: ['1.NBT.B.2', '2.NBT.A.1', 'K.NBT.A.1'],
  about: 'Build the number with hundreds, tens and ones.',
  args: { max: 'biggest number, up to 999', min: 'smallest', short: 'true asks for as few blocks as he can' },
  ex: [{ max: 99 }, { max: 999, min: 101 }],
  run(r, a) {
    const n = ri(r, a.min ?? 11, a.max ?? 99),
      big = (a.max ?? 99) > 99,
      h = Math.floor(n / 100),
      t = Math.floor(n / 10) % 10,
      o = n % 10;
    return {
      ask: `Build ${n}.`,
      say: `Build ${n} with the blocks.`,
      mode: 'build',
      b: { k: 'blocks', h: 0, t: 0, o: 0, places: big ? 3 : 2, hands: 'build' },
      ans: a.short === false ? { total: n } : big ? { h, t, o } : { t, o },
      slips: [
        slip('flip-digits', big ? { h, t: o, o: t } : { t: o, o: t }),
        slip('off-by-one', { total: n + 1 }),
        slip('not-this', { total: n }, 'That is the right amount! Now trade ten ones for a ten.'),
      ],
      steps: [
        {
          say: big ? `${h} hundred${h === 1 ? '' : 's'} first.` : `${t} ten${t === 1 ? '' : 's'} first.`,
          b: { k: 'blocks', h, t: big ? 0 : t, o: 0, places: big ? 3 : 2 },
        },
        { say: `Then ${big ? `${t} tens and ` : ''}${o} ones. ${n}!`, b: { k: 'blocks', h, t, o, places: big ? 3 : 2 } },
      ],
    };
  },
});
def('digit_value', {
  c: ['2.NBT.A.1', '4.NBT.A.1', '5.NBT.A.1', '5.NBT.A.3'],
  about: 'How much is this digit worth in the number?',
  args: { max: 'biggest number', min: 'smallest', dec: 'digits after the dot, 0 to 3' },
  ex: [
    { max: 999, min: 100 },
    { max: 999999, min: 10000 },
    { max: 99, dec: 2 },
  ],
  run(r, a) {
    const dec = a.dec || 0,
      n = until(
        r,
        () => rnd(ri(r, (a.min ?? 1) * 10 ** dec, (a.max ?? 999) * 10 ** dec) / 10 ** dec, 3),
        (v) => {
          const l = String(v).replace('.', '').split('');
          return new Set(l).size === l.length && !l.includes('0') && (!dec || (String(v).split('.')[1] || '').length === dec);
        },
      ),
      [w, f = ''] = String(n).split('.'),
      i = dec && chance(r, 0.65) ? -ri(r, 1, dec) : ri(r, dec ? 0 : 1, w.length - 1),
      d = i >= 0 ? +w[w.length - 1 - i] : +f[-i - 1],
      val = rnd(d * 10 ** i, 3),
      nm = i >= 0 ? PLACE[i] : DPL[-i];
    return {
      ask: `In ${commas(n)}, how much is the ${d} worth?`,
      say: `In this number, how much is the ${d} worth?`,
      ans: val,
      b: { k: 'place', n, ...(dec ? { dec } : {}), hi: i },
      slips: [
        slip('digit-only', d),
        slip('wrong-place', rnd(val * 10, 3)),
        slip('wrong-place', rnd(val / 10, 4)),
        slip('used-total', n, 'That is the whole number. Just the one digit!'),
      ],
      steps: [
        { say: `The ${d} sits in the ${nm}.`, b: { k: 'place', n, ...(dec ? { dec } : {}), hi: i } },
        {
          say: `${d} ${nm} is ${i >= 0 ? commas(val) : decWord(val)}.`,
          b: { k: 'eq', t: `${d} ${d === 1 ? nm.replace(/s$/, '') : nm} = ${commas(val)}` },
        },
      ],
    };
  },
});
def('ten_times', {
  c: ['4.NBT.A.1', '5.NBT.A.1'],
  about: 'One place to the left is ten times as much, one place to the right is a tenth.',
  args: { form: 'times (how many times as much) or tenth', max: 'biggest number' },
  ex: [{ form: 'times' }, { form: 'tenth' }],
  run(r, a) {
    const d = ri(r, 2, 9),
      e = ri(r, 1, 4),
      big = d * 10 ** (e + 1),
      sm = d * 10 ** e;
    if (a.form === 'tenth') {
      const x = d * 10 ** ri(r, 1, 4);
      return {
        ask: `What is 1/10 of ${commas(x)}?`,
        ans: x / 10,
        slips: [
          slip('wrong-way', x * 10, 'That is ten times as much. A tenth is smaller.'),
          slip('extra-zero', x / 100 >= 1 ? x / 100 : x),
          slip('same-number', x),
        ],
        steps: [
          { say: 'Every digit slides one seat to the right.', b: { k: 'place', n: x } },
          { say: `One tenth of ${commas(x)} is ${commas(x / 10)}.`, b: { k: 'place', n: x / 10, cols: String(x).length } },
        ],
      };
    }
    return {
      ask: `${commas(big)} is how many times as much as ${commas(sm)}?`,
      ans: 10,
      slips: [slip('extra-zero', 100), slip('subtracted', big - sm, 'We want how many times, not how much more.'), slip('digit-only', d)],
      steps: [
        { say: `Here is ${commas(sm)}.`, b: { k: 'place', n: sm, cols: String(big).length } },
        { say: 'One seat to the left is ten times as much.', b: { k: 'place', n: big } },
      ],
    };
  },
});
def('num_words', {
  c: ['2.NBT.A.3', '4.NBT.A.2', '5.NBT.A.3'],
  about: 'Read a number in words and type it.',
  args: { max: 'biggest number', min: 'smallest', dec: 'digits after the dot, 0 to 3' },
  ex: [
    { max: 999, min: 100 },
    { max: 999999, min: 1000 },
    { max: 9, dec: 2 },
  ],
  run(r, a) {
    const dec = a.dec || 0,
      n = until(
        r,
        () => rnd(ri(r, (a.min ?? 0) * 10 ** dec, (a.max ?? 999) * 10 ** dec) / 10 ** dec, 3),
        (v) => !dec || (String(v).split('.')[1] || '').length === dec,
      ),
      [w, f = ''] = String(n).split('.'),
      low = n % 1000,
      sq = !dec && n >= 1000 && low < 100 ? +`${Math.floor(n / 1000)}${low}` : null;
    return {
      ask: dec ? decWord(n) : word(n),
      say: `Type this number. ${dec ? decWord(n) : word(n)}.`,
      ans: n,
      slips: dec
        ? [
            slip('point-slide', +`${w}.0${f}`),
            +f < 10 && slip('point-slide', +`${w}.${+f}`, 'Hundredths need two seats after the dot.'),
            slip('point-slide', +(w + f)),
          ]
        : [
            n > 100 && n % 100 && slip('extra-zero', +`${Math.floor(n / 100)}00${n % 100}`),
            sq && slip('extra-zero', sq, 'Every place needs a digit. Use a zero to hold an empty seat.'),
            n % 10 && slip('flip-digits', +[...String(n)].reverse().join('')),
            n > 99 && slip('extra-zero', n * 10, 'One zero too many. Say it out loud: every group of three digits has its own name.'),
          ],
      steps: [
        { say: 'Put each part in its place.', b: { k: 'place', n, ...(dec ? { dec } : {}), hide: [] } },
        { say: 'An empty place gets a zero.', b: { k: 'word', big: commas(n) } },
      ],
    };
  },
});
// 347.39 = 3 × 100 + 4 × 10 + 7 × 1 + 3 × (1/10) + 9 × (1/100). One seat may stay empty: that is where the zero goes.
function timesForm(r, a) {
  const D = a.dec || 2,
    X = '×',
    w = String(a.max ?? 99).length,
    seats = range(0, w + D - 1).map((i) => w - 1 - i), // 2, 1, 0, -1, -2 ...
    d = until(
      r,
      () => seats.map((_, i) => (i && i < seats.length - 1 && chance(r, 0.25) ? 0 : ri(r, 1, 9))),
      (d) => d.filter(Boolean).length >= 3 && d.filter((q) => !q).length < 2 && new Set(d).size >= 3,
    ),
    worth = (e) => (e >= 0 ? commas(10 ** e) : `(1/${10 ** -e})`),
    val = (l) =>
      rnd(
        l.reduce((s, v, i) => s + v * 10 ** seats[i], 0),
        4,
      ),
    used = seats.map((e, i) => [d[i], e]).filter((q) => q[0]),
    n = val(d),
    hole = d.indexOf(0),
    shut = hole >= 0 ? +[...d.slice(0, w), '.', ...d.slice(w)].filter((v, i) => i !== (hole < w ? hole : hole + 1)).join('') : null,
    [k, l] = [d[w], d[w + 1]];
  return {
    ask: `${used.map(([v, e]) => `${v} ${X} ${worth(e)}`).join(' + ')} = ?`,
    type: 'dec',
    ans: n,
    slips: [
      shut &&
        slip(
          'wrong-place',
          shut,
          `There is no part for the ${seats[hole] >= 0 ? PLACE[seats[hole]] : DPL[-seats[hole]]}. Put a 0 in that seat, so the others stay where they are.`,
        ),
      k !== l &&
        slip(
          'flip-digits',
          val([...d.slice(0, w), l, k, ...d.slice(w + 2)]),
          `Look at the seats after the dot: ${k ? `${k} times one tenth goes first` : 'no tenths, so a 0 goes first'}.`,
        ),
      slip('point-slide', rnd(n * 10, 4), `Your dot is one seat too far to the right. Tenths sit in the first seat after the dot.`),
    ],
    steps: [
      { say: 'Every part has its own seat. Tenths are the first seat after the dot.', b: { k: 'place', n, dec: D, parts: true } },
      { say: `Read the seats from left to right: ${n}.`, b: { k: 'word', big: commas(n) } },
    ],
  };
}
def('expanded', {
  c: ['2.NBT.A.3', '4.NBT.A.2', '1.NBT.B.2', '5.NBT.A.3'],
  about: 'The stretched-out form: 300 + 40 + 6.',
  args: {
    max: 'biggest number',
    min: 'smallest',
    form: 'join (add it up), missing (one part is missing) or times (4 × 10 + 3 × (1/10), with dec)',
    dec: 'digits after the dot',
  },
  ex: [
    { max: 99, form: 'join' },
    { max: 999, min: 100, form: 'missing' },
    { max: 99999, min: 1000 },
    { max: 9, dec: 2 },
    { max: 99, dec: 2, form: 'times' },
  ],
  run(r, a) {
    if (a.form === 'times') return timesForm(r, a);
    const dec = a.dec || 0,
      n = until(
        r,
        () => rnd(ri(r, (a.min ?? 11) * 10 ** dec * (dec && (a.min ?? 11) > (a.max ?? 99) ? 0 : 1), (a.max ?? 99) * 10 ** dec) / 10 ** dec, 3),
        (v) =>
          String(v)
            .replace('.', '')
            .split('')
            .filter((q) => q !== '0').length >= 2 &&
          (!dec || (String(v).split('.')[1] || '').length === dec),
      ),
      l = dec
        ? (() => {
            const [w, f] = String(n).split('.');
            return [
              ...stretch(+w),
              ...f
                .split('')
                .map((d, i) => rnd(d / 10 ** (i + 1), 3))
                .filter(Boolean),
            ];
          })()
        : stretch(n),
      f = a.form || pick(r, ['join', 'missing']);
    if (f === 'missing') {
      const i = ri(r, 0, l.length - 1),
        ans = l[i],
        d = +String(ans).replace(/[0.]/g, '');
      return {
        ask: `${commas(n)} = ${l.map((v, q) => (q === i ? '?' : commas(v))).join(' + ')}`,
        ans,
        slips: [slip('digit-only', d), slip('wrong-place', rnd(ans * 10, 3)), slip('wrong-place', rnd(ans / 10, 4)), slip('used-total', n)],
        steps: [
          { say: 'Look at what each digit is worth.', b: { k: 'place', n, ...(dec ? { dec } : {}) } },
          { say: `The missing part is ${commas(ans)}.`, b: { k: 'place', n, ...(dec ? { dec } : {}), parts: true } },
        ],
      };
    }
    const mash = dec ? null : +l.join('');
    return {
      ask: `${l.map(commas).join(' + ')} = ?`,
      ans: n,
      slips: [
        mash && mash < 1e9 && slip('extra-zero', mash, 'Do not glue them together. Put each part in its place.'),
        slip(
          'digit-only',
          rnd(
            l.reduce((s, v) => s + +String(v).replace(/[0.]/g, ''), 0),
            3,
          ),
          `You added only the digits. The ${String(l[0]).replace(/[0.]/g, '')} stands for ${commas(l[0])}!`,
        ),
      ],
      steps: [
        { say: 'Each part gets its own seat.', b: { k: 'place', n, ...(dec ? { dec } : {}), parts: true } },
        { say: `That makes ${dec ? decWord(n) : commas(n)}.`, b: { k: 'word', big: commas(n) } },
      ],
    };
  },
});
def('make_digits', {
  c: ['2.NBT.A.1', '2.NBT.A.4', '4.NBT.A.2'],
  about: 'Use digit cards to make the biggest or the smallest number.',
  args: { n: 'how many digits, 2 to 5', want: 'biggest or smallest' },
  ex: [{ n: 3 }, { n: 4, want: 'smallest' }],
  run(r, a) {
    const n = a.n || 3,
      big = a.want ? a.want === 'biggest' : chance(r, 0.6),
      l = shuffle(r, range(1, 9)).slice(0, n),
      so = l.slice().sort((x, y) => (big ? y - x : x - y)),
      ans = +so.join(''),
      back = +so.slice().reverse().join('');
    return {
      ask: `Make the ${big ? 'biggest' : 'smallest'} number you can.`,
      mode: 'build',
      b: { k: 'place', cols: n, tray: l, hands: 'cards' },
      ans: { n: ans },
      slips: [slip('wrong-way', { n: back }, `That is the ${big ? 'smallest' : 'biggest'} one. Which seat is worth the most?`)],
      steps: [
        {
          say: `The first seat is worth the most. Put the ${big ? 'biggest' : 'smallest'} digit there.`,
          b: { k: 'place', cols: n, tray: l, put: [so[0], ...Array(n - 1).fill(null)] },
        },
        { say: `${commas(ans)}!`, b: { k: 'place', n: ans } },
      ],
    };
  },
});
def('round_num', {
  c: ['3.NBT.A.1', '4.NBT.A.3', '5.NBT.A.4'],
  about: 'Round to the nearest ten, hundred, thousand, whole number or tenth.',
  args: { to: '10, 100, 1000, 10000, 100000, 1 or 0.1 or 0.01', max: 'biggest number', min: 'smallest' },
  ex: [
    { to: 10, max: 99 },
    { to: 100, max: 999, min: 100 },
    { to: 1000, max: 99999, min: 1000 },
    { to: 0.1, max: 9 },
    { to: 1, max: 20 },
  ],
  run(r, a) {
    const to = a.to || 10,
      fine = to >= 10 ? 1 : to / 10,
      n = until(
        r,
        () => rnd(ri(r, Math.ceil((a.min ?? to * 1.1) / fine), Math.floor((a.max ?? to * 10) / fine)) * fine, 3),
        (v) => Math.abs(v / to - Math.round(v / to)) > 1e-6,
      ),
      lo = rnd(Math.floor(n / to + 1e-9) * to, 3),
      hi = rnd(lo + to, 3),
      mid = rnd(lo + to / 2, 4),
      ans = n >= mid - 1e-9 ? hi : lo,
      other = ans === hi ? lo : hi,
      nm = {
        10: 'ten',
        100: 'hundred',
        1000: 'thousand',
        10000: 'ten thousand',
        100000: 'hundred thousand',
        1: 'whole number',
        0.1: 'tenth',
        0.01: 'hundredth',
      }[to],
      base = { k: 'line', from: lo, to: hi, step: rnd(to / 10, 4), label: 10 };
    return {
      ask: `Round ${commas(n)} to the nearest ${nm}.`,
      type: to <= 1 ? 'dec' : 'int',
      ans,
      slips: [
        slip('rounded-wrong', other),
        to >= 100 &&
          slip(
            'wrong-place',
            Math.round(n / (to / 10)) * (to / 10),
            `That is the nearest ${{ 100: 'ten', 1000: 'hundred', 10000: 'thousand', 100000: 'ten thousand' }[to]}.`,
          ),
        slip('no-round', n),
        slip('extra-zero', rnd(ans / to, 3), 'Fill the empty seats with zeros.'),
      ],
      steps: [
        { say: `It lives between ${commas(lo)} and ${commas(hi)}.`, b: { ...base, marks: [{ v: n, t: commas(n) }] } },
        {
          say:
            n === mid
              ? `Right in the middle! Halfway goes up, to ${commas(hi)}.`
              : `The middle is ${commas(mid)}. So it is closer to ${commas(ans)}.`,
          b: {
            ...base,
            marks: [
              { v: mid, t: 'middle', c: 'grey' },
              { v: n, t: n === mid ? '' : commas(n) },
            ],
            hops: [[n, ans, '']],
          },
        },
      ],
    };
  },
});
def('power_ten', {
  c: ['5.NBT.A.2', '4.NBT.A.1', '3.NBT.A.3'],
  about: 'Multiply or divide by 10, 100 or 1,000. The digits slide.',
  args: { op: 'x or /', max: 'biggest power, 10, 100 or 1000', dec: 'digits after the dot in the start number, 0 to 2' },
  ex: [
    { op: 'x', max: 100 },
    { op: 'x', max: 1000, dec: 2 },
    { op: '/', max: 100, dec: 1 },
  ],
  run(r, a) {
    const op = a.op || pick(r, ['x', '/']),
      p = pick(
        r,
        [10, 100, 1000].filter((v) => v <= (a.max ?? 100)),
      ),
      dec = a.dec || 0,
      z = Math.log10(p),
      n =
        op === '/' && !dec
          ? ri(r, 2, 99) * p
          : until(
              r,
              () => rnd(ri(r, 11, 999) / 10 ** dec, 3),
              (v) => (String(v).split('.')[1] || '').length === dec && v % 10 !== 0,
            ),
      ans = rnd(op === 'x' ? n * p : n / p, 6),
      wrong = rnd(op === 'x' ? n / p : n * p, 6);
    return {
      ask: `${commas(n)} ${op === 'x' ? '×' : '÷'} ${commas(p)} = ?`,
      type: dec ? 'dec' : 'int',
      ans,
      slips: [
        slip('wrong-way', wrong, op === 'x' ? 'Times makes it bigger. Slide the digits left.' : 'Dividing makes it smaller. Slide the digits right.'),
        slip('extra-zero', rnd(ans * 10, 6)),
        slip('extra-zero', rnd(ans / 10, 6)),
        slip('added', rnd(n + p, 4), 'You added. We want times.'),
      ],
      steps: [
        {
          say: `Start with ${commas(n)}.`,
          b:
            ans <= 9999999 && n <= 9999999 && Math.abs(rnd(n, 3) - n) < 1e-9
              ? {
                  k: 'place',
                  n,
                  cols: Math.max(String(Math.floor(n)).length, String(Math.floor(ans)).length),
                  dec: Math.min(3, Math.max((String(n).split('.')[1] || '').length, (String(ans).split('.')[1] || '').length)),
                }
              : null,
        },
        {
          say: `${commas(p)} has ${z} zero${z > 1 ? 's' : ''}, so every digit slides ${z} seat${z > 1 ? 's' : ''} to the ${op === 'x' ? 'left' : 'right'}.`,
          b:
            ans <= 9999999 && Math.abs(rnd(ans, 3) - ans) < 1e-9
              ? {
                  k: 'place',
                  n: ans,
                  cols: Math.max(String(Math.floor(n)).length, String(Math.floor(ans)).length),
                  dec: Math.min(3, Math.max((String(n).split('.')[1] || '').length, (String(ans).split('.')[1] || '').length)),
                }
              : { k: 'eq', t: `${commas(n)} ${op === 'x' ? '×' : '÷'} ${commas(p)} = ${commas(ans)}` },
        },
      ].filter((s) => s.b),
    };
  },
});
def('power_exp', {
  c: ['5.NBT.A.2'],
  about: 'Powers of ten with the little raised number: 10^3 is 1,000. The ^ is drawn as a small number up high.',
  args: {
    form: 'value (10^3 = ?), times (4 × 10^3), over (45,000 ÷ 10^3), count (1,000 is 10 to which power?) or any',
    max: 'biggest little number, up to 6',
    dec: 'digits after the dot in the start number, 0 to 2',
  },
  ex: [{ form: 'value' }, { form: 'times' }, { form: 'times', dec: 2, max: 3 }, { form: 'over', max: 3 }, { form: 'count' }],
  run(r, a) {
    const f = a.form && a.form !== 'any' ? a.form : pick(r, ['value', 'times', 'count']),
      e = ri(r, 2, a.max ?? (f === 'value' || f === 'count' ? 6 : 4)),
      p = 10 ** e,
      many = Array(e).fill(10).join(' × ');
    if (f === 'value' || f === 'count') {
      const v = f === 'value';
      return {
        ask: v ? `10^${e} = ?` : `${commas(p)} = 10 to which power?`,
        ans: v ? p : e,
        slips: v
          ? [
              slip('added', 10 * e, `The little ${e} does not mean times ${e}. It says how many tens to multiply.`),
              slip('extra-zero', p * 10),
              slip('extra-zero', p / 10),
            ]
          : [
              slip('off-by-one', e + 1, 'Count the zeros.'),
              slip('off-by-one', e - 1, 'Count the zeros.'),
              slip('digit-only', 10, 'The big number is always 10. How many tens get multiplied?'),
            ],
        steps: [
          {
            say: `The little number says how many tens we multiply. Here it is ${e}.`,
            b: { k: 'eq', lines: e < 5 ? [many] : [`10 × 10 × 10`, `× 10 ${'× 10 '.repeat(e - 4).trim()}`.trim()] },
          },
          { say: `A one with ${e} zeros: ${commas(p)}.`, b: { k: 'eq', t: `10^${e} = ${commas(p)}` } },
        ],
      };
    }
    const dec = a.dec || 0,
      over = f === 'over',
      n = until(
        r,
        () => rnd(ri(r, 2, dec ? 999 : over ? 99 : 99) / 10 ** dec, 3),
        (v) => (String(v).split('.')[1] || '').length === dec && v % 10 !== 0 && v > 0.1,
      ),
      s = over ? rnd(n * p, 4) : n,
      ans = over ? n : rnd(n * p, 4),
      sg = over ? '÷' : '×',
      cols = Math.min(7, Math.max(String(Math.floor(s)).length, String(Math.floor(ans)).length)),
      dp = Math.max(...[s, ans].map((v) => (String(v).split('.')[1] || '').length)),
      pl = (v) => (v <= 9999999 && dp <= 3 ? { k: 'place', n: v, cols, ...(dp ? { dec: dp } : {}) } : { k: 'eq', t: commas(v) });
    return {
      ask: `${commas(s)} ${sg} 10^${e} = ?`,
      type: Number.isInteger(ans) ? 'int' : 'dec',
      ans,
      slips: [
        slip('added', rnd(over ? s / (10 * e) : s * 10 * e, 6), `10^${e} is not 10 times ${e}. It is ${commas(p)}.`),
        slip('extra-zero', rnd(ans * 10, 6)),
        slip('extra-zero', rnd(ans / 10, 6)),
        slip(
          'wrong-way',
          rnd(over ? s * p : s / p, 6),
          over ? 'Dividing makes it smaller. Slide the digits right.' : 'Times makes it bigger. Slide the digits left.',
        ),
      ],
      steps: [
        { say: `10^${e} is ${commas(p)}. Start with ${commas(s)}.`.replace(`10^${e}`, `Ten to the power ${e}`), b: pl(s) },
        { say: `Every digit slides ${e} seat${e > 1 ? 's' : ''} to the ${over ? 'right' : 'left'}.`, b: pl(ans) },
      ],
    };
  },
});
def('dec_words', {
  c: ['5.NBT.A.3', '4.NF.C.6'],
  about: 'Read a decimal out loud: 0.047 is 47 ... what? Drag the word: tenths, hundredths or thousandths.',
  args: { places: '1, 2 or 3 digits after the dot (left out: mixed)', whole: 'true: also something in front of the dot, like 3.07' },
  ex: [{}, { places: 3 }, { places: 2, whole: true }],
  run(r, a) {
    const p = a.places || ri(r, 1, 3),
      f = until(
        r,
        () => ri(r, 1, 10 ** p - 1),
        (v) => v % 10 !== 0 && v > 1,
      ),
      w = a.whole ? ri(r, 1, 9) : 0,
      n = rnd(w + f / 10 ** p, 3),
      T = ['tenths', 'hundredths', 'thousandths'],
      b = { k: 'eq', t: `${n} = ${w ? `${w} and ` : ''}${f} □`, tiles: T, hands: 'tiles' };
    return {
      ask: 'How do we say it? Pick the last word.',
      say: 'How do we read this number out loud? Pick the last word.',
      mode: 'build',
      b,
      ans: { fill: [T[p - 1]] },
      slips: T.map((t, i) => i !== p - 1 && slip('wrong-place', { fill: [t] }, `Look where the last digit sits. That seat is called ${T[p - 1]}.`)),
      steps: [
        { say: 'Find the seat of the last digit.', b: { k: 'place', n, dec: p, hi: -p } },
        { say: `We say: ${decWord(n)}.`, b: { k: 'eq', t: `${n} = ${w ? `${w} and ` : ''}${f} ${T[p - 1]}` } },
      ],
    };
  },
});
def('round_back', {
  c: ['3.NBT.A.1', '4.NBT.A.3'],
  about: 'Rounding backwards: which numbers round to 40?',
  args: { to: '10, 100 or 1000', max: 'biggest number', form: 'small (the smallest one), big (the biggest one), sort (cards in two bins) or any' },
  ex: [{ form: 'sort' }, { form: 'small' }, { to: 100, max: 999, form: 'big' }],
  run(r, a) {
    const to = a.to || 10,
      f = a.form && a.form !== 'any' ? a.form : pick(r, ['small', 'big', 'sort']),
      c = to * ri(r, 2, Math.max(2, Math.floor((a.max ?? to * 9) / to) - (f === 'sort' ? 1 : 0))),
      nm = { 10: 'ten', 100: 'hundred', 1000: 'thousand' }[to],
      h = to / 2,
      line = { k: 'line', from: c - to, to: c + to, step: to / 10, label: 10 };
    if (f === 'sort') {
      const lo = shuffle(r, range(1, h - 1))
          .slice(0, 2)
          .map((v) => c + v),
        hi = [
          c + h,
          ...shuffle(r, range(h + 1, to - 1))
            .slice(0, 2)
            .map((v) => c + v),
        ],
        l = shuffle(r, [...lo, c - ri(r, 1, h - 1), ...hi]).map(commas),
        bins = [commas(c), commas(c + to)],
        up = new Set(hi.map(commas)),
        so = (q) => l.filter(q).sort();
      return {
        ask: `Which ${nm} is each number closest to?`,
        say: `Round every card to the nearest ${nm}. Which bin does it go in?`,
        mode: 'sort',
        b: { k: 'cards', mode: 'sort', list: l, bins, hands: 'move' },
        ans: { bins: { [bins[0]]: so((v) => !up.has(v)), [bins[1]]: so((v) => up.has(v)) }, done: true },
        slips: [
          slip(
            'rounded-wrong',
            { bins: { [bins[0]]: so((v) => !up.has(v) || v === commas(c + h)), [bins[1]]: so((v) => up.has(v) && v !== commas(c + h)) } },
            `${commas(c + h)} is right in the middle. Halfway goes up!`,
          ),
          slip(
            'wrong-way',
            { bins: { [bins[0]]: so((v) => up.has(v)), [bins[1]]: so((v) => !up.has(v)) } },
            'All of them are in the other bin. Swap!',
          ),
          slip('half-only', { done: false }, 'Some cards are still waiting.'),
        ],
        steps: [
          {
            say: `The middle is ${commas(c + h)}. Below it goes down, from there on it goes up.`,
            b: { ...line, from: c, to: c + to, marks: [{ v: c + h, t: 'middle' }] },
          },
          { say: 'So this is where they go.', b: { k: 'cards', mode: 'sort', list: l, bins, put: l.map((v) => (up.has(v) ? 1 : 0)) } },
        ],
      };
    }
    const small = f === 'small',
      ans = small ? c - h : c + h - 1;
    return {
      ask: `What is the ${small ? 'smallest' : 'biggest'} whole number that rounds to ${commas(c)}? (nearest ${nm})`,
      say: `Round to the nearest ${nm}. What is the ${small ? 'smallest' : 'biggest'} whole number that rounds to ${c}?`,
      ans,
      slips: small
        ? [
            slip('rounded-wrong', ans + 1, `Almost! What does ${commas(ans)} round to? Halfway goes up.`),
            slip('rounded-wrong', ans - 1, `${commas(ans - 1)} is closer to ${commas(c - to)}.`),
            slip('no-round', c - 1, 'That one rounds to it. But can you go lower?'),
            slip('same-number', c),
          ]
        : [
            slip('rounded-wrong', ans + 1, `${commas(ans + 1)} is right in the middle. Halfway goes up, to ${commas(c + to)}.`),
            slip('no-round', c + 1, 'That one rounds to it. But can you go higher?'),
            slip('rounded-wrong', c + to - 1, `${commas(c + to - 1)} is closer to ${commas(c + to)}.`),
            slip('same-number', c),
          ],
      steps: [
        { say: `Go ${small ? 'down' : 'up'} from ${commas(c)} until it flips.`, b: { ...line, marks: [{ v: c, t: commas(c) }] } },
        {
          say: small
            ? `${commas(ans)} is halfway, and halfway goes up. So it still counts!`
            : `${commas(ans + 1)} is halfway and goes up. So ${commas(ans)} is the last one.`,
          b: {
            ...line,
            marks: [
              { v: c, t: commas(c) },
              { v: small ? ans : ans + 1, t: commas(small ? ans : ans + 1), c: 'pink' },
            ],
          },
        },
      ],
    };
  },
});
// 38 × 42 is about 40 × 40, and 239 ÷ 6 is about 240 ÷ 6.
function estTimes(r, a) {
  const [d1, d2] = a.digits || (a.op === 'x' ? [2, 2] : [3, 1]),
    off = (u) => pick(r, [-3, -2, -1, 1, 2, 3]) * (u / 10);
  let x, y, X, Y, ans, tip;
  if (a.op === 'x') {
    const u = 10 ** (d1 - 1);
    do {
      X = u * ri(r, 2, 9);
      x = Math.round(X + off(u));
      Y = d2 === 1 ? ri(r, 3, 9) : 10 * ri(r, 2, 9);
      y = d2 === 1 ? Y : Y + off(10);
      ans = X * Y;
    } while (Math.abs(x * y - ans) > X * (d2 === 1 ? 2 : 10) * 0.45); // the rounded answer stays the closest choice
    tip = `${commas(X)} times ${commas(Y)}`;
  } else {
    Y = y = ri(r, 3, 9);
    ans = ri(r, 2, 9) * 10 ** (d1 - 2);
    X = ans * Y;
    while (String(X).length !== d1) {
      Y = y = ri(r, 3, 9);
      ans = ri(r, 2, 9) * 10 ** (d1 - 2);
      X = ans * Y;
    }
    x = X + pick(r, [-2, -1, 1, 2]) * (d1 > 3 ? 7 : 1);
    if (String(x).length !== d1) x = 2 * X - x;
    tip = `${commas(X)} divided by ${Y}`;
  }
  const s = a.op === 'x' ? '×' : '÷',
    real = a.op === 'x' ? x * y : x / y;
  return {
    ask: `About how much is ${commas(x)} ${s} ${commas(y)}?`,
    mode: 'pick',
    ans,
    opts: choices(r, ans, [
      slip('extra-zero', ans / 10, `Too small. Try ${tip}.`),
      slip('extra-zero', ans * 10, `Much too big. Try ${tip}.`),
      slip('rounded-wrong', a.op === 'x' ? ans + X * (d2 === 1 ? 2 : 10) : ans * 2, `Too much. Try ${tip}.`),
    ]).map((o) => ({ ...o, t: 'about ' + commas(o.v) })),
    steps: [
      {
        say: `Use friendly numbers close by: ${tip}.`,
        b: { k: 'eq', lines: x === X ? [`${commas(X)} ${s} ${commas(Y)}`] : [`${commas(x)} ${s} ${commas(y)}`, `${commas(X)} ${s} ${commas(Y)}`] },
      },
      {
        say: `So it is about ${commas(ans)}. ${Number.isInteger(real) ? `Really it is ${commas(real)}.` : 'The real answer is very close.'}`,
        b: { k: 'eq', t: `${commas(X)} ${s} ${commas(Y)} = ${commas(ans)}` },
      },
    ],
  };
}
def('estimate', {
  c: ['3.OA.D.8', '4.OA.A.3', '2.MD.A.3'],
  about: 'About how much? Round first, then add, take away, multiply or divide.',
  args: {
    op: '+, -, x or /',
    to: 'for + and -: round to 10 or 100',
    max: 'biggest number',
    digits: 'for x: [2,1], [2,2] or [3,1]. For /: [3,1] or [4,1]',
  },
  ex: [
    { op: '+', to: 100, max: 900 },
    { op: '-', to: 10, max: 99 },
    { op: 'x', digits: [2, 2] },
    { op: '/', digits: [3, 1] },
  ],
  run(r, a) {
    if (a.op === 'x' || a.op === '/') return estTimes(r, a);
    const op = a.op || '+',
      to = a.to || 100,
      m = a.max ?? to * 9,
      ok = (v) => {
        const q = v % to;
        return q && q !== to / 2 && (q < to * 0.4 || q > to * 0.6);
      },
      [x, y] = until(
        r,
        () => [ri(r, to, m), ri(r, to, m)],
        (v) =>
          ok(v[0]) &&
          ok(v[1]) &&
          (op === '+' || Math.round(v[0] / to) > Math.round(v[1] / to)) &&
          // the rounded answer must also be the closest choice to the real one, or the question would not be fair
          Math.abs(
            (op === '+' ? v[0] + v[1] : v[0] - v[1]) -
              (op === '+' ? Math.round(v[0] / to) + Math.round(v[1] / to) : Math.round(v[0] / to) - Math.round(v[1] / to)) * to,
          ) <
            to * 0.45,
        900,
      ),
      X = Math.round(x / to) * to,
      Y = Math.round(y / to) * to,
      ans = op === '+' ? X + Y : X - Y,
      ex = op === '+' ? x + y : x - y;
    return {
      ask: `About how much is ${x} ${op === '+' ? '+' : '−'} ${y}?`,
      mode: 'pick',
      ans,
      opts: choices(r, ans, [
        slip('rounded-wrong', ans + to),
        slip('rounded-wrong', ans - to >= 0 ? ans - to : ans + 2 * to),
        slip('extra-zero', ans * 10 || to * 10, 'That is much too big. Try it out in your head.'),
      ]).map((o) => ({ ...o, t: 'about ' + commas(o.v) })),
      steps: [
        { say: `Round them. ${x} is about ${X}, and ${y} is about ${Y}.`, b: { k: 'eq', lines: [`${x} is about ${X}`, `${y} is about ${Y}`] } },
        { say: `So it is about ${ans}. The real answer is ${ex}.`, b: { k: 'eq', t: `${X} ${op === '+' ? '+' : '−'} ${Y} = ${ans}` } },
      ],
    };
  },
});
