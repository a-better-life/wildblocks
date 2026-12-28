// gen/decimal.js: decimals as blocks and fractions, and the four operations with them.
import { section } from './def.js';
import { ri, pick, chance, until, slip, rnd, decWord, commas, plural } from './kit.js';
const def = section('Decimals'),
  X = '×',
  D = '÷',
  M = '−',
  eq = (t) => ({ k: 'eq', t }),
  len = (v) => (String(v).split('.')[1] || '').length,
  dc = (r, p, lo, hi) =>
    until(
      r,
      () => rnd(ri(r, Math.ceil(lo * 10 ** p), Math.floor(hi * 10 ** p)) / 10 ** p, 4),
      (v) => len(v) === p,
    );

def('dec_frac', {
  c: ['4.NF.C.6', '4.NF.C.5', '5.NBT.A.3'],
  about: 'The same number as a fraction and as a decimal.',
  args: { places: '1, 2 or 3', to: 'dec or frac' },
  ex: [
    { places: 1, to: 'dec' },
    { places: 2, to: 'dec' },
    { places: 2, to: 'frac' },
  ],
  run(r, a) {
    const p = a.places || pick(r, [1, 2]),
      E = 10 ** p,
      n = until(
        r,
        () => ri(r, 1, E - 1),
        (v) => v % 10,
      ),
      v = rnd(n / E, 4),
      to = a.to || pick(r, ['dec', 'frac']),
      pic = p < 3 ? { k: 'blocks', dec: 2, n: v } : { k: 'place', n: v, dec: 3 };
    if (to === 'frac')
      return {
        ask: `Write ${v} as a fraction.`,
        say: `Write ${decWord(v)} as a fraction.`,
        type: 'frac',
        ans: `${n}/${E}`,
        slips: [
          slip('wrong-place', `${n}/${E * 10}`),
          p > 1 &&
            slip('wrong-place', `${n}/${E / 10}`, `Count the seats after the dot. ${p} seats means ${E === 100 ? 'hundredths' : 'thousandths'}.`),
          slip('flip-frac', `${E}/${n}`),
        ],
        steps: [
          { say: `Read it out loud: ${decWord(v)}.`, b: pic },
          { say: `So ${n} on top and ${commas(E)} below.`, b: eq(`${v} = ${n}/${E}`) },
        ],
      };
    return {
      ask: `Write ${n}/${E} as a decimal.`,
      type: 'dec',
      ans: v,
      slips: [
        p > 1 && n < E / 10 && slip('point-slide', rnd(n / (E / 10), 4), 'Hundredths need two seats. Put a zero in the empty one.'),
        slip('point-slide', rnd(v / 10, 5)),
        slip('point-slide', n, 'That is a whole number. We want less than one.'),
      ],
      steps: [
        { say: `${n} ${E === 10 ? 'tenths' : E === 100 ? 'hundredths' : 'thousandths'}.`, b: pic },
        {
          say: `The last digit sits in the ${E === 10 ? 'tenths' : E === 100 ? 'hundredths' : 'thousandths'} seat.`,
          b: { k: 'place', n: v, dec: p },
        },
      ],
    };
  },
});
def('dec_blocks', {
  c: ['4.NF.C.6', '5.NBT.A.3', '5.NBT.A.1'],
  about: 'The big square is one whole. What decimal do the blocks show?',
  args: { max: 'biggest number, up to 9', places: '1: only tenths, 2: hundredths too' },
  ex: [{ max: 1 }, { max: 4 }],
  run(r, a) {
    const n = until(
        r,
        () => rnd(ri(r, 5, (a.max ?? 1) * 100 - 1) / 100, 3),
        (v) => len(v) === (a.places ?? 2),
      ),
      t = Math.floor(n * 10 + 1e-9) % 10,
      h = Math.round(n * 100) % 10,
      w = Math.floor(n),
      b = { k: 'blocks', dec: 2, n, places: 3 };
    return {
      ask: 'What number is this?',
      say: 'The big square is one whole. What number do the blocks show?',
      type: 'dec',
      b,
      ans: n,
      slips: [
        slip('flip-digits', rnd(w + h / 10 + t / 100, 3), 'Sticks are tenths, little cubes are hundredths.'),
        slip('point-slide', Math.round(n * 100), 'The big square is one, not one hundred.'),
        !t && slip('point-slide', rnd(w + h / 10, 3), 'No tenths! Put a zero there.'),
      ],
      steps: [
        { say: `${w} whole${w === 1 ? '' : 's'}, and ${t} tenth${t === 1 ? '' : 's'}.`, b: { k: 'blocks', dec: 2, h: w, t, o: 0, places: 3 } },
        { say: `And ${h} hundredth${h === 1 ? '' : 's'}.`, b: { ...b, cap: String(n) } },
      ],
    };
  },
});
def('dec_build', {
  c: ['4.NF.C.6', '5.NBT.A.3'],
  about: 'Build the decimal with ones, tenths and hundredths.',
  args: { max: 'biggest number', places: '1: only tenths, 2: hundredths too' },
  ex: [{ max: 3 }],
  run(r, a) {
    const n = until(
        r,
        () => rnd(ri(r, 5, (a.max ?? 2) * 100 - 1) / 100, 3),
        (v) => len(v) === (a.places ?? 2),
      ),
      t = Math.floor(n * 10 + 1e-9) % 10,
      h = Math.round(n * 100) % 10,
      w = Math.floor(n);
    return {
      ask: `Build ${n}.`,
      say: `Build ${decWord(n)}.`,
      mode: 'build',
      b: { k: 'blocks', dec: 2, h: 0, t: 0, o: 0, places: 3, hands: 'build' },
      ans: { h: w, t, o: h },
      slips: [
        slip('flip-digits', { h: w, t: h, o: t }, 'Tenths are the sticks. Hundredths are the little cubes.'),
        w > 0 && slip('whole-lost', { h: 0, t, o: h }, `Do not forget the ${w === 1 ? 'whole' : `${w} wholes`} in front of the dot.`),
        t > 0 && slip('wrong-place', { h: t, t: h, o: 0 }, 'The first number after the dot is tenths. Those are the sticks.'),
      ],
      steps: [
        { say: `${w} whole${w === 1 ? '' : 's'} and ${t} tenths.`, b: { k: 'blocks', dec: 2, h: w, t, o: 0, places: 3 } },
        { say: `Then ${h} hundredths.`, b: { k: 'blocks', dec: 2, h: w, t, o: h, places: 3 } },
      ],
    };
  },
});
const two = (r, a) => {
  const p = a.places || 2,
    m = a.max ?? 20,
    x = dc(r, p, 0.2, m),
    y = dc(r, a.uneven ? Math.max(1, p - 1) : p, 0.2, m);
  return chance(r, 0.5) ? [x, y] : [y, x];
};
def('dec_add', {
  c: ['5.NBT.B.7', '4.MD.A.2'],
  about: 'Add decimals.',
  args: { places: 'digits after the dot, 1 or 2', max: 'biggest single number', uneven: 'true: one has fewer digits after the dot, like 3.4 + 1.25' },
  ex: [
    { places: 1, max: 9 },
    { places: 2, uneven: true },
  ],
  run(r, a) {
    const [x, y] = two(r, a),
      n = rnd(x + y, 4),
      k = 10 ** Math.max(len(x), len(y)),
      bad = rnd((+String(x).replace('.', '') + +String(y).replace('.', '')) / k, 4);
    return {
      ask: `${x} + ${y} = ?`,
      type: 'dec',
      ans: n,
      slips: [len(x) !== len(y) && slip('lined-up-wrong', bad), slip('point-slide', rnd(n * 10, 4)), slip('forgot-ten', rnd(n - 1, 4))],
      steps: [
        { say: 'Line up the dots, one under the other.', b: { k: 'column', op: '+', a: x, b: y, step: 0 } },
        { say: `Now add like always. ${n}.`, b: { k: 'column', op: '+', a: x, b: y } },
      ],
    };
  },
});
def('dec_sub', {
  c: ['5.NBT.B.7', '4.MD.A.2'],
  about: 'Take away decimals.',
  args: { places: 'digits after the dot, 1 or 2', max: 'biggest number', uneven: 'true: different lengths, like 5 − 1.25' },
  ex: [
    { places: 1, max: 9 },
    { places: 2, uneven: true },
  ],
  run(r, a) {
    let [x, y] = until(
      r,
      () => two(r, a),
      ([x, y]) => Math.abs(x - y) > 0.05,
    );
    if (x < y) [x, y] = [y, x];
    const n = rnd(x - y, 4),
      k = 10 ** Math.max(len(x), len(y)),
      bad = rnd(Math.abs(+String(x).replace('.', '') - +String(y).replace('.', '')) / k, 4);
    return {
      ask: `${x} ${M} ${y} = ?`,
      type: 'dec',
      ans: n,
      slips: [len(x) !== len(y) && slip('lined-up-wrong', bad), slip('kept-ten', rnd(n + 1, 4)), slip('added', rnd(x + y, 4))],
      steps: [
        { say: 'Line up the dots. Fill empty seats with zeros.', b: { k: 'column', op: '-', a: x, b: y, step: 0 } },
        { say: `Take away like always. ${n}.`, b: { k: 'column', op: '-', a: x, b: y } },
      ],
    };
  },
});
// 4.1 × 2.9 and 0.35 × 1.2: guess first, multiply without the dots, then the guess says where the dot goes.
function bigDec(r, hund) {
  const no0 = (k) => k % 10 !== 0,
    [i, j] = until(
      r,
      () => (hund ? [ri(r, 11, 89), ri(r, 11, 59)] : [ri(r, 12, 98), ri(r, 12, 59)]),
      ([i, j]) => no0(i) && no0(j) && no0(i * j) && Math.round(i / (hund ? 100 : 10)) + 1 > 1,
    ),
    A = hund ? 100 : 10,
    x = rnd(i / A),
    y = rnd(j / 10),
    n = rnd(x * y, 5),
    [t, o] = [Math.floor(j / 10) * 10, j % 10],
    near = (v) => (v < 1 ? Math.max(0.1, rnd(Math.round(v * 10) / 10)) : Math.round(v)), // 0.61 is about 0.6
    [gx, gy] = [near(x), near(y)],
    places = hund ? 3 : 2;
  return {
    ask: `${x} ${X} ${y} = ?`,
    type: 'dec',
    ans: n,
    slips: [
      slip('point-slide', rnd(n * 10, 5), `The digits are right. But ${gx} times ${gy} is ${rnd(gx * gy, 3)}, so the answer is close to that.`),
      slip('point-slide', rnd(n / 10, 6), `The digits are right. But ${gx} times ${gy} is ${rnd(gx * gy, 3)}, so the answer is close to that.`),
      slip('point-slide', i * j, `That is ${i} times ${j}. Now put the dot back in: ${places} digits go after it.`),
      slip(
        'missed-one',
        rnd((Math.floor(i / 10) * 10 * t + (i % 10) * o) / A / 10, 5),
        `Every part of ${i} has to meet every part of ${j}. Two of the four parts got left out.`,
      ),
    ],
    steps: [
      {
        say: `Guess first: ${x} is about ${gx}, ${y} is about ${gy}. So the answer is around ${rnd(gx * gy, 3)}.`,
        b: eq(`${gx} ${X} ${gy} = ${rnd(gx * gy, 3)}`),
      },
      {
        say: `Forget the dots. ${i} times ${j} is ${commas(i * j)}.`,
        b: { k: 'eq', lines: [`${i} ${X} ${t} = ${i * t}`, `${i} ${X} ${o} = ${i * o}`, `${i * t} + ${i * o} = ${i * j}`] },
      },
      {
        say: `${hund ? 'Hundredths times tenths makes thousandths' : 'Tenths times tenths makes hundredths'}: ${places} digits after the dot. ${n}.`,
        b: eq(`${x} ${X} ${y} = ${n}`),
      },
    ],
  };
}
def('dec_mul', {
  c: ['5.NBT.B.7', '5.NBT.A.2'],
  about: 'Multiply with decimals.',
  args: { form: 'whole (4 × 0.3), dec (0.4 × 0.3), big (4.1 × 2.9) or hund (0.35 × 1.2)', places: 'digits after the dot in the first number' },
  ex: [{ form: 'whole' }, { form: 'dec' }, { form: 'whole', places: 2 }, { form: 'big' }, { form: 'hund' }],
  run(r, a) {
    if (a.form === 'big' || a.form === 'hund') return bigDec(r, a.form === 'hund');
    const dec = a.form === 'dec',
      x = dec ? rnd(ri(r, 2, 9) / 10) : ri(r, 2, 9),
      y = a.places === 2 ? dc(r, 2, 0.05, 3) : dec ? rnd(ri(r, 2, 9) / 10) : dc(r, 1, 0.2, 4),
      n = rnd(x * y, 5),
      i = Math.round(x * 10 ** len(x)) * Math.round(y * 10 ** len(y)),
      z = len(x) + len(y);
    return {
      ask: `${x} ${X} ${y} = ?`,
      type: 'dec',
      ans: n,
      slips: [
        slip('point-slide', rnd(n * 10, 5)),
        slip('point-slide', rnd(n / 10, 6)),
        slip('point-slide', i, 'Now put the dot back in.'),
        slip('added-not-times', rnd(x + y, 4)),
      ],
      steps:
        dec && a.places !== 2
          ? [
              { say: `${y} across and ${x} down.`, b: { k: 'array', as: 'frac', rows: [Math.round(x * 10), 10], cols: [Math.round(y * 10), 10] } },
              { say: `${i} little squares out of one hundred. That is ${n}.`, b: eq(`${x} ${X} ${y} = ${n}`) },
            ]
          : [
              {
                say: `Forget the dot for a moment. ${Math.round(x * 10 ** len(x))} times ${Math.round(y * 10 ** len(y))} is ${i}.`,
                b: eq(`${Math.round(x * 10 ** len(x))} ${X} ${Math.round(y * 10 ** len(y))} = ${i}`),
              },
              { say: `There ${z === 1 ? 'is 1 digit' : `are ${z} digits`} after the dots. Put it back: ${n}.`, b: eq(`${x} ${X} ${y} = ${n}`) },
            ],
    };
  },
});
// 0.36 ÷ 0.04 and 7.5 ÷ 0.25: count both in hundredths, then it is an easy whole number problem.
function hundDiv(r) {
  const [d, q] = until(
      r,
      () => (chance(r, 0.4) ? [pick(r, [25, 25, 50, 20, 75]), ri(r, 3, 40)] : [ri(r, 2, 15), ri(r, 3, 25)]),
      ([d, q]) => d * q <= 1000 && (d % 10 !== 0 || (d * q) % 10 !== 0),
    ),
    N = d * q,
    x = rnd(N / 100),
    y = rnd(d / 100);
  return {
    ask: `${x} ${D} ${y} = ?`,
    type: 'dec',
    ans: q,
    slips: [
      slip('point-slide', rnd(q / 10, 4), `Check it: ${rnd(q / 10, 4)} times ${y} is only ${rnd((q / 10) * y, 5)}. More of them fit!`),
      slip('point-slide', q * 10, `Check it: ${q * 10} times ${y} is ${rnd(q * 10 * y, 4)}. That is too much.`),
      slip('point-slide', rnd(q / 100, 5), `Check it: ${rnd(q / 100, 5)} times ${y} is only ${rnd((q / 100) * y, 6)}. Many more of them fit!`),
    ],
    steps: [
      {
        say: `Count both in hundredths. ${x} is ${commas(N)} hundredths, and ${y} is ${d} hundredths.`,
        b: { k: 'eq', lines: [`${x} = ${N}/100`, `${y} = ${d}/100`] },
      },
      {
        say: `How many groups of ${d} are in ${commas(N)}? ${commas(N)} divided by ${d} is ${q}.`,
        b: { k: 'eq', lines: [`${N} ${D} ${d} = ${q}`, `${x} ${D} ${y} = ${q}`] },
      },
    ],
  };
}
def('dec_div', {
  c: ['5.NBT.B.7', '5.NBT.A.2'],
  about: 'Divide with decimals.',
  args: { form: 'whole (3.6 ÷ 4), dec (2 ÷ 0.4) or hund (0.36 ÷ 0.04, 7.5 ÷ 0.25)' },
  ex: [{ form: 'whole' }, { form: 'dec' }, { form: 'hund' }],
  run(r, a) {
    if (a.form === 'hund') return hundDiv(r);
    if (a.form === 'dec') {
      const d = rnd(ri(r, 1, 9) / 10),
        q = ri(r, 2, 12),
        n = rnd(d * q, 3),
        D10 = Math.round(d * 10),
        N10 = Math.round(n * 10);
      return {
        ask: `${n} ${D} ${d} = ?`,
        type: 'dec',
        ans: q,
        slips: [
          slip('point-slide', rnd(q / 10, 3), 'Tenths are small. Lots of them fit!'),
          slip('point-slide', q * 10),
          slip('wrong-way', rnd(n * d, 4), 'That is times.'),
        ],
        steps: [
          {
            say: `Think in tenths. ${N10} ${plural('tenth', N10)} divided by ${D10} ${plural('tenth', D10)}.`,
            b:
              n > 10
                ? eq(`${N10} ${D} ${D10}`)
                : {
                    k: 'line',
                    from: 0,
                    to: Math.max(1, Math.ceil(n)),
                    step: 0.1,
                    label: 10,
                    hops: q <= 12 ? Array.from({ length: q }, (_, i) => [rnd(i * d, 3), rnd((i + 1) * d, 3), '']) : [],
                  },
          },
          { say: `${N10} divided by ${D10} is ${q}.`, b: eq(`${n} ${D} ${d} = ${q}`) },
        ],
      };
    }
    const d = ri(r, 2, 9),
      q = dc(r, chance(r, 0.7) ? 1 : 2, 0.2, 9),
      n = rnd(d * q, 4);
    return {
      ask: `${n} ${D} ${d} = ?`,
      type: 'dec',
      ans: q,
      slips: [slip('point-slide', rnd(q * 10, 4)), slip('point-slide', rnd(q / 10, 5)), slip('subtracted', rnd(n - d, 4))],
      steps: [
        {
          say: `Forget the dot. ${Math.round(q * 10 ** len(q) * d)} divided by ${d} is ${Math.round(q * 10 ** len(q))}.`,
          b: eq(`${Math.round(q * 10 ** len(q) * d)} ${D} ${d} = ${Math.round(q * 10 ** len(q))}`),
        },
        { say: `Put the dot back. ${q}. Check: ${d} times ${q} is ${n}.`, b: eq(`${n} ${D} ${d} = ${q}`) },
      ],
    };
  },
});
