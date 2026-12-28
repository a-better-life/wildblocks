// gen/fraction.js: equal parts, naming, same size, adding, multiplying and dividing fractions.
import { section } from './def.js';
import { ri, pick, chance, shuffle, range, until, slip, gcd, lcm, fracWord, parts, word, some, plural, names } from './kit.js';
const def = section('Fractions'),
  X = '×',
  D = '÷',
  M = '−',
  eq = (t) => ({ k: 'eq', t }),
  F = (n, d) => `${n}/${d}`;
export const low = (n, d) => {
  const g = gcd(n, d) || 1;
  return [n / g, d / g];
};
// 7/4 as "1 3/4", 8/4 as 2, 3/4 as "3/4".
export const mixed = (n, d) => (n % d === 0 ? n / d : n > d ? `${Math.floor(n / d)} ${n % d}/${d}` : F(n, d));
const best = (n, d, simplest) => (simplest ? mixed(...low(n, d)) : n % d === 0 ? n / d : F(n, d)),
  bar = (...l) => ({ k: 'fbar', bars: l.map(([n, d, o]) => ({ n, d, ...o })) }),
  okBar = (n, d) => n <= d * 4 && d <= 24;
const notSimple = (n, d) => {
  const [a, b] = low(n, d);
  return a !== n && slip('not-simplest', F(n, d), 'That is the same size! Now use the smallest numbers.');
};

// ---------- equal parts ----------
def('equal_parts', {
  c: ['1.G.A.3', '2.G.A.3', '3.G.A.2'],
  about: 'Which one is cut into fair, equal parts?',
  args: { d: 'how many parts, a list' },
  ex: [{ d: [2, 4] }, { d: [3, 6] }],
  run(r, a) {
    const d = pick(r, a.d || [2, 3, 4]),
      p = chance(r, 0.5),
      good = { k: 'fcircle', list: [{ n: 0, d }], pizza: p, nolab: true },
      bad = { ...good, uneven: true };
    return {
      ask: `Which one is cut into ${d} equal parts?`,
      mode: 'pick',
      ans: 'A',
      opts: shuffle(r, [
        { v: 'A', t: '', b: good },
        { v: 'B', t: '', b: bad, why: 'not-this', say: 'Some pieces are bigger than others. Not fair!' },
      ]),
      steps: [
        { say: 'Equal means every piece is just the same size.', b: bad },
        { say: `${d} equal parts. Now it is fair!`, b: good },
      ],
    };
  },
});
def('part_words', {
  c: ['1.G.A.3', '2.G.A.3'],
  about: 'Color a half, a third, a fourth (or two thirds).',
  args: { d: 'how many parts, a list of 2, 3, 4', more: 'true asks for more than one part' },
  ex: [{ d: [2, 4] }, { d: [2, 3, 4], more: true }],
  run(r, a) {
    const d = pick(r, a.d || [2, 4]),
      n = a.more ? ri(r, 1, d) : 1,
      w = n === d ? `the whole thing. How many ${parts(d)} is that` : n === 1 ? `one ${parts(d, 1)}` : `${word(n)} ${parts(d)}`,
      p = chance(r, 0.5),
      b = { k: 'fcircle', list: [{ n: 0, d }], pizza: p, nolab: true, hands: 'shade' };
    return {
      ask: n === d ? 'Color the whole thing.' : `Color ${w}.`,
      say: n === d ? `Color the whole thing. That is ${word(d)} ${parts(d)}.` : `Color ${w}.`,
      mode: 'build',
      b,
      ans: { n, d },
      slips: [slip('count-white', { n: d - n }, 'Those are the parts to leave white.'), slip('off-by-one', { n: n + 1 }, 'One part too many.')],
      steps: [
        {
          say: `It is cut into ${d} equal parts. Each one is ${d === 4 ? 'a fourth, or a quarter' : `a ${parts(d, 1)}`}.`,
          b: { k: 'fcircle', list: [{ n: 1, d }], pizza: p, nolab: true },
        },
        { say: `Here is ${n === d ? 'the whole' : w}.`, b: { k: 'fcircle', list: [{ n, d }], pizza: p, nolab: true } },
      ],
    };
  },
});
def('parts_in_whole', {
  c: ['1.G.A.3', '2.G.A.3', '3.NF.A.3'],
  about: 'How many halves, thirds or fourths make a whole (or two wholes)?',
  args: { d: 'how many parts, a list', wholes: 'most wholes' },
  ex: [{ d: [2, 3, 4] }, { d: [2, 3, 4, 6, 8], wholes: 3 }],
  run(r, a) {
    const d = pick(r, a.d || [2, 3, 4]),
      w = ri(r, 1, a.wholes ?? 1),
      n = d * w,
      L = Array.from({ length: w }, () => ({ n: d, d }));
    return {
      ask: `How many ${parts(d)} make ${w === 1 ? 'one whole' : `${w} wholes`}?`,
      ans: n,
      slips: [
        w > 1 && slip('one-step', d, `That makes just one whole.`),
        slip('off-by-one', n + 1),
        n > 1 && slip('off-by-one', n - 1),
        slip('added-not-times', d + w),
      ],
      steps: [
        { say: `Cut the whole into ${parts(d)}.`, b: { k: 'fcircle', list: L.slice(0, 1).map((q) => ({ ...q, n: 1 })), nolab: true } },
        { say: `Count them: ${n}.`, b: { k: 'fcircle', list: L, nolab: true, cap: w === 1 ? `${F(d, d)} = 1` : `${F(n, d)} = ${w}` } },
      ],
    };
  },
});

// ---------- sharing stories, before he writes 1/4 ----------
const SHARE = { 2: 'a half', 3: 'a third', 4: 'a fourth' },
  FOOD = ['pizza', 'mud pie', 'brownie', 'giant cookie'];
const shareOpts = (r, ans, bad) => shuffle(r, [{ v: ans, t: ans }, ...bad.map(([t, why, say]) => ({ v: t, t, why, say }))]);
const TALES = {
  // "Blip and 2 friends": that is 3 monsters, not 2
  name(r, d, A, B, D) {
    const f = pick(r, FOOD),
      n = d - 1,
      more = D.filter((q) => q !== d);
    return {
      ask: `${A} and ${n} ${plural('friend', n)} share one ${f}. Everybody gets the same. How much of the ${f} does ${A} get?`,
      ans: SHARE[d],
      opts: shareOpts(
        r,
        SHARE[d],
        more
          .map((q) => [
            SHARE[q],
            q === n ? 'counted-start' : 'not-this',
            q === n ? `Count ${A} too! That makes ${d} monsters at the table.` : `That would be ${q} equal shares. Count the monsters again.`,
          ])
          .concat(more.length < 2 ? [['all of it', 'used-total', 'That is all of it! Cut it, so every monster gets the same.']] : []),
      ),
      steps: [
        {
          say: `${A} and ${n} more. That is ${d} monsters, so ${d} equal shares.`,
          b: { k: 'fcircle', list: [{ n: 0, d }], pizza: true, nolab: true },
        },
        { say: `One of ${d} equal shares is ${SHARE[d]}.`, b: { k: 'fcircle', list: [{ n: 1, d }], pizza: true, nolab: true } },
      ],
    };
  },
  left(r, d0, A) {
    const d = Math.max(3, d0),
      f = pick(r, FOOD),
      n = ri(r, 1, d - 1),
      say = (q) => `${word(q)} ${parts(d, q)}`,
      pic = (q) => ({ k: 'fcircle', list: [{ n: q, d }], pizza: true, nolab: true });
    return {
      ask: `A ${f} is cut into ${parts(d)}. ${A} eats ${say(n)}. How much of the ${f} is left?`,
      ans: say(d - n),
      opts: shareOpts(
        r,
        say(d - n),
        [1, 2, 3, 4]
          .filter((q) => q <= d && q !== d - n)
          .slice(0, 3)
          .map((q) => [
            say(q),
            q === n ? 'count-white' : q === d ? 'used-total' : 'not-this',
            q === n
              ? `That is what ${A} ate. How much is left?`
              : q === d
                ? `That is the whole ${f}. Some of it is gone.`
                : `Color ${n} of the ${d} parts and count the white ones.`,
          ]),
      ),
      steps: [
        { say: `Cut it into ${d} equal parts. ${word(n)[0].toUpperCase() + word(n).slice(1)} ${n === 1 ? 'is' : 'are'} eaten.`, b: pic(n) },
        { say: `${d - n} of the ${d} parts ${d - n === 1 ? 'is' : 'are'} left. That is ${say(d - n)}.`, b: pic(d - n) },
      ],
    };
  },
  bigger(r, d, A, B, D) {
    const f = pick(r, FOOD),
      e = pick(
        r,
        D.filter((q) => q !== d),
      ),
      ans = d < e ? A : B,
      pic = {
        k: 'fcircle',
        list: [
          { n: 1, d },
          { n: 1, d: e },
        ],
        pizza: true,
        nolab: true,
      };
    return {
      ask: `${A} cuts a ${f} into ${parts(d)}. ${B} cuts a ${f} that is just as big into ${parts(e)}. Who has the bigger pieces?`,
      ans,
      opts: shareOpts(r, ans, [
        [ans === A ? B : A, 'bigger-bottom', `${Math.max(d, e)} pieces is more pieces. So is each piece bigger or smaller?`],
        ['the same', 'not-this', 'Same food, but not cut the same way. Look at one piece of each.'],
      ]),
      steps: [
        { say: `${A} makes ${d} equal pieces. ${B} makes ${e}.`, b: { ...pic, list: pic.list.map((q) => ({ ...q, n: 0 })) } },
        { say: `More pieces means smaller pieces. So ${ans} has the bigger ones.`, b: pic },
      ],
    };
  },
  feed(r, d, A) {
    const f = pick(r, FOOD),
      w = 2;
    return {
      mode: 'num',
      ask: `${A} has ${w} ${f === 'mud pie' ? 'mud pies' : f + 's'} and cuts both into ${parts(d)}. Every monster gets one piece. How many monsters get a piece?`,
      ans: d * w,
      slips: [
        slip('one-step', d, `That is just the first ${f}. There are two!`),
        d * w !== d + w && slip('added-not-times', d + w, `Count the pieces, not the ${f === 'mud pie' ? 'pies' : f + 's'}. Each one makes ${d}.`),
        slip('off-by-one', d * w + 1),
        slip('off-by-one', d * w - 1),
      ],
      steps: [
        { say: `One ${f} makes ${d} pieces.`, b: { k: 'fcircle', list: [{ n: d, d }], pizza: true, nolab: true } },
        {
          say: `Two of them: ${d} and ${d} is ${d * w}.`,
          b: {
            k: 'fcircle',
            list: [
              { n: d, d },
              { n: d, d },
            ],
            pizza: true,
            nolab: true,
            cap: `${d} + ${d} = ${d * w}`,
          },
        },
      ],
    };
  },
};
def('story_shares', {
  c: ['1.G.A.3', '2.G.A.3'],
  about: 'Fair shares in a story: what is one share called, how much is left, whose pieces are bigger, how many monsters get a piece?',
  args: { d: 'how many shares, a list of 2, 3, 4', ask: 'name, left, bigger, feed or any' },
  ex: [{ d: [2, 4], ask: 'name' }, { ask: 'left' }, { ask: 'bigger' }, { ask: 'feed' }],
  run(r, a) {
    const k = a.ask && a.ask !== 'any' ? a.ask : pick(r, Object.keys(TALES)),
      D = a.d || [2, 3, 4],
      [A, B] = names(r, 2, true);
    return { mode: 'pick', story: true, sit: 'shares', find: k, ...TALES[k](r, pick(r, D), A, B, D) };
  },
});

// ---------- naming ----------
def('frac_name', {
  c: ['3.NF.A.1', '3.G.A.2', '2.G.A.3'],
  about: 'What fraction is colored? Type it.',
  args: { d: 'bottoms to use, a list', pic: 'bar, circle or pizza', max: '1, or 2 for more than one whole', unit: 'true: just one part is colored' },
  ex: [{ d: [2, 3, 4], pic: 'circle' }, { d: [6, 8], pic: 'bar' }, { d: [4], max: 2 }, { unit: true }],
  run(r, a) {
    const d = pick(r, a.d || [2, 3, 4, 6, 8]),
      over = (a.max ?? 1) > 1,
      n = a.unit ? 1 : over ? ri(r, d + 1, d * 2 - 1) : ri(r, 1, d - 1),
      pic = a.pic || pick(r, d > 8 ? ['bar'] : ['bar', 'circle', 'pizza']),
      b =
        pic === 'bar'
          ? { k: 'fbar', bars: [{ n, d }], nolab: true }
          : {
              k: 'fcircle',
              list: over
                ? [
                    { n: d, d },
                    { n: n - d, d },
                  ]
                : [{ n, d }],
              pizza: pic === 'pizza',
              nolab: true,
            },
      ps = `${word(n)} ${parts(d, n)}`;
    return {
      ask: 'What fraction is colored?',
      b,
      ans: F(n, d),
      slips: [
        slip('count-white', F(over ? d * 2 - n : d - n, d)),
        !over && slip('parts-only', F(n, d - n)),
        slip('flip-frac', F(d, n)),
        over && slip('used-total', F(n, d * 2), 'One whole is just one of them. The bottom is the parts in ONE whole.'),
      ],
      steps: [
        {
          say: `One whole is cut into ${d} equal parts. So the bottom is ${d}.`,
          b: pic === 'bar' ? { k: 'fbar', bars: [{ n: 0, d }], nolab: true } : { k: 'fcircle', list: [{ n: 0, d }], nolab: true },
        },
        { say: `${n} ${n === 1 ? 'is' : 'are'} colored. That is ${ps}.`, b: { ...b, cap: F(n, d) } },
      ],
    };
  },
});
def('frac_shade', {
  c: ['3.NF.A.1', '3.G.A.2', '2.G.A.3'],
  about: 'Color the fraction. With cut, he cuts the bar first.',
  args: { d: 'bottoms to use, a list', cut: 'true: he makes the parts too', max: '1, or 2 for more than one whole' },
  ex: [{ d: [3, 4, 6] }, { d: [3, 4, 6], cut: true }],
  run(r, a) {
    const d = pick(r, a.d || [3, 4, 6, 8]),
      over = (a.max ?? 1) > 1 && !a.cut,
      n = over ? ri(r, d + 1, 2 * d - 1) : ri(r, 1, d - 1),
      circ = !a.cut && chance(r, 0.5) && d < 11;
    return {
      ask: `Show ${F(n, d)}.`,
      say: `${a.cut ? 'Cut it, then color' : 'Color'} ${fracWord(n, d)}.`,
      mode: 'build',
      b: circ
        ? {
            k: 'fcircle',
            list: over
              ? [
                  { n: 0, d },
                  { n: 0, d },
                ]
              : [{ n: 0, d }],
            nolab: true,
            hands: 'shade',
          }
        : { k: 'fbar', bars: [{ n: 0, d: a.cut ? 1 : d, ...(over ? { of: 2 } : {}) }], nolab: true, hands: a.cut ? 'both' : 'shade' },
      ans: { n, d },
      slips: [
        slip('count-white', { n: d - n, d }),
        a.cut && slip('parts-only', { d: d + n }, `The bottom is all the parts: ${d}. Not ${d + n}.`),
        a.cut && n > 1 && slip('flip-frac', { d: n }, `The bottom number says how many parts to cut: ${d}.`),
        slip('off-by-one', { n: n + 1, d }),
      ],
      steps: [
        { say: `The bottom is ${d}. Cut it into ${d} equal parts.`, b: { k: 'fbar', bars: [{ n: 0, d }], nolab: true } },
        { say: `The top is ${n}. Color ${n}.`, b: { k: 'fbar', bars: [{ n, d }] } },
      ],
    };
  },
});
def('frac_set', {
  c: ['3.NF.A.1', '4.NF.B.4'],
  about: 'What fraction of a group of things?',
  args: { max: 'most things, up to 12', d: 'group sizes to use, like [4, 6, 8]' },
  ex: [{ max: 8 }],
  run(r, a) {
    const d = a.d ? pick(r, a.d) : ri(r, 3, a.max ?? 8),
      n = ri(r, 1, d - 1),
      [t, u] = shuffle(r, ['frog', 'bug', 'fish', 'cat', 'pig']).slice(0, 2),
      b = {
        k: 'pic',
        sets: [
          { t, n },
          { t: u, n: d - n },
        ],
        how: 'mix',
      };
    return {
      ask: `What fraction are ${plural(t)}?`,
      say: `Look at the whole group. What fraction of them are ${plural(t)}?`,
      b,
      ans: F(n, d),
      slips: [
        slip('parts-only', F(n, d - n), 'The bottom is everybody, not just the others.'),
        slip('count-white', F(d - n, d), `Those are the ${plural(u)}.`),
        slip('flip-frac', F(d, n)),
      ],
      steps: [
        { say: `${d} in the whole group. That is the bottom.`, b },
        { say: `${some(n, t)}. So ${F(n, d)}.`, b: { ...b, cap: F(n, d) } },
      ],
    };
  },
});

// ---------- the same size ----------
def('frac_equiv', {
  c: ['3.NF.A.3', '4.NF.A.1', '5.NF.B.5'],
  about: 'Fill in the box to make the same size: 1/2 = □/8.',
  args: { d: 'first bottoms, a list', max: 'biggest bottom, up to 100', hide: 'top, bottom or any' },
  ex: [{ d: [2, 3, 4], max: 8 }, { max: 24 }, { d: [10], max: 100 }],
  run(r, a) {
    const m = a.max ?? 12,
      [d, k] = until(
        r,
        () => [pick(r, a.d || [2, 3, 4, 5, 6]), m >= 100 ? 10 : ri(r, 2, 6)],
        ([d, k]) => d * k <= m,
      ),
      n = ri(r, 1, d - 1),
      top = (a.hide || 'top') === 'top' || (a.hide === 'any' && chance(r, 0.6)),
      N = n * k,
      E = d * k,
      pic = E <= 24,
      show = pic ? bar([n, d], [N, E]) : { k: 'blocks', dec: 2, n: N / 100 };
    return {
      ask: 'Same size! What goes in the box?',
      say: top ? `${fracWord(n, d)} is the same as how many ${parts(E)}?` : `${fracWord(n, d)} is the same as ${word(N)} over what?`,
      mode: 'fill',
      b: { k: 'eq', t: top ? `${F(n, d)} = □/${E}` : `${F(n, d)} = ${N}/□`, hands: 'fill' },
      ans: { fill: [top ? N : E] },
      slips: [
        slip('top-only', { fill: [top ? n : d] }, top ? 'The pieces got smaller, so you need more of them.' : undefined),
        slip('added', { fill: [top ? n + (E - d) : d + (N - n)] }, `Do times, not plus. ${d} times ${k} is ${E}. Do the same to the top.`),
      ],
      steps: [
        {
          say: pic ? `Cut every piece into ${k}.` : 'Ten times as many pieces, and ten times as many colored.',
          b: pic ? bar([n, d], [0, E]) : { k: 'blocks', dec: 2, n: N / 100 },
        },
        { say: `${n} times ${k} is ${N}. ${d} times ${k} is ${E}. Same size!`, b: { ...show, cap: `${F(n, d)} = ${F(N, E)}` } },
      ],
    };
  },
});
def('frac_equiv_build', {
  c: ['3.NF.A.3', '4.NF.A.1'],
  about: 'Color the second bar so it is just as long as the first.',
  args: { d: 'first bottoms', max: 'biggest bottom, up to 16' },
  ex: [{ d: [2, 3, 4], max: 12 }],
  run(r, a) {
    const [d, k] = until(
        r,
        () => [pick(r, a.d || [2, 3, 4]), ri(r, 2, 4)],
        ([d, k]) => d * k <= (a.max ?? 12),
      ),
      n = ri(r, 1, d - 1);
    return {
      ask: 'Make the second bar just as long.',
      say: `The top bar shows ${fracWord(n, d)}. Color the second bar until it is just as long.`,
      mode: 'build',
      b: {
        k: 'fbar',
        bars: [
          { n, d },
          { n: 0, d: d * k },
        ],
        hands: 'shade',
        dash: true,
      },
      ans: { n: n * k, d: d * k },
      slips: [
        slip('top-only', { n }, 'Same number of parts, but these parts are smaller. You need more!'),
        slip('off-by-one', { n: n * k + 1 }, 'A little too long.'),
        slip('off-by-one', { n: n * k - 1 }, 'Almost! One more.'),
      ],
      steps: [
        { say: `Each big piece is as long as ${k} little ones.`, b: bar([1, d], [k, d * k]) },
        { say: `So ${F(n, d)} is ${F(n * k, d * k)}.`, b: bar([n, d], [n * k, d * k]) },
      ],
    };
  },
});
def('frac_simplify', {
  c: ['4.NF.A.1', '5.NF.B.5'],
  about: 'Say it with the smallest numbers.',
  args: { max: 'biggest bottom' },
  ex: [{ max: 24 }],
  run(r, a) {
    const [n, d, k] = until(
        r,
        () => {
          const d = pick(r, [2, 3, 4, 5, 6, 8]),
            n = ri(r, 1, d - 1),
            k = ri(r, 2, 6);
          return [n, d, k];
        },
        ([n, d, k]) => gcd(n, d) === 1 && d * k <= (a.max ?? 24),
      ),
      g = range(2, k).find((q) => k % q === 0),
      half = g !== k ? [(n * k) / g, (d * k) / g] : null;
    return {
      ask: `Write ${F(n * k, d * k)} with the smallest numbers.`,
      ans: F(n, d),
      simplest: true,
      slips: [
        slip('not-simplest', F(n * k, d * k)),
        half && slip('not-simplest', F(...half), 'Good, that is smaller! You can go one more step.'),
        slip('top-only', F(n, d * k)),
        slip('flip-frac', F(d, n)),
      ],
      steps: [
        { say: `What number fits into both ${n * k} and ${d * k}? ${k} does!`, b: d * k <= 24 ? bar([n * k, d * k]) : eq(`${F(n * k, d * k)}`) },
        {
          say: `Divide both by ${k}. That is ${F(n, d)}.`.replace(F(n, d), fracWord(n, d)),
          b: d * k <= 24 ? bar([n * k, d * k], [n, d]) : eq(`${F(n * k, d * k)} = ${F(n, d)}`),
        },
      ],
    };
  },
});
def('frac_whole', {
  c: ['3.NF.A.3', '4.NF.B.3', '5.NF.B.3'],
  about: 'Whole numbers and fractions: 3 = □/4, or 8/4 = ?',
  args: { d: 'bottoms', form: 'to (3 = □/4) or from (8/4 = ?)' },
  ex: [{ form: 'to' }, { form: 'from' }],
  run(r, a) {
    const d = pick(r, a.d || [1, 2, 3, 4, 6, 8]),
      w = ri(r, d === 1 ? 2 : 1, 4),
      n = d * w,
      f = a.form || pick(r, ['to', 'from']),
      pic = d <= 12 ? { k: 'fcircle', list: Array.from({ length: w }, () => ({ n: d, d })), nolab: true } : null;
    if (f === 'to')
      return {
        ask: d === 1 ? `Write ${w} as a fraction.` : `How many ${parts(d)} are in ${w} whole${w > 1 ? 's' : ''}?`,
        say: d === 1 ? `Write ${w} as a fraction. What goes over the one?` : `How many ${parts(d)} are in ${w} whole${w > 1 ? 's' : ''}?`,
        mode: 'fill',
        b: { k: 'eq', t: `${w} = □/${d}`, hands: 'fill' },
        ans: { fill: [n] },
        slips: [
          w !== n && slip('same-number', { fill: [w] }, `That is only ${w} piece${w > 1 ? 's' : ''}. Every whole has ${d} of them.`),
          slip('one-step', { fill: [d] }, 'That is one whole.'),
        ],
        steps: [
          { say: `One whole is ${d} ${parts(d) === 'oneths' ? 'piece' : parts(d, d)}.`, b: { k: 'fcircle', list: [{ n: d, d }], nolab: true } },
          { say: `${w} times ${d} is ${n}.`, b: { ...pic, cap: `${w} = ${F(n, d)}` } },
        ],
      };
    return {
      ask: `${F(n, d)} = ?`,
      say: `${d === 1 ? `${n} over one` : fracWord(n, d)} is how many wholes?`,
      ans: w,
      type: 'int',
      slips: [slip('subtracted', n - d, `How many times does ${d} fit in ${n}?`), slip('used-total', n), slip('same-number', d)],
      steps: [
        {
          say: d === 1 ? 'Nothing is cut. Every piece is a whole.' : `${d} ${parts(d)} make one whole.`,
          b: { k: 'fcircle', list: [{ n: d, d }], nolab: true },
        },
        { say: `${n} of them make ${w}.`, b: { ...pic, cap: `${F(n, d)} = ${w}` } },
      ],
    };
  },
});
// 1 3/8 is 8/8 and 3/8 more: the whole is made of pieces too.
function splitWhole(r, a) {
  const d = pick(r, a.d || [3, 4, 5, 6, 8]),
    x = ri(r, 1, d - 1),
    n = d + x,
    mix = chance(r, 0.6),
    ask = mix ? chance(r, 0.5) : false, // which box is empty: the whole as pieces, or the rest
    left = mix ? `1 ${F(x, d)}` : F(n, d),
    ans = ask ? d : x;
  return {
    ask: 'Break it into a whole and some more.',
    say: `${mix ? `one and ${fracWord(x, d)}` : fracWord(n, d)} is ${ask ? `how many ${parts(d)} plus ${fracWord(x, d)}` : `${fracWord(d, d)} plus how many ${parts(d)}`}?`,
    mode: 'fill',
    b: { k: 'eq', t: ask ? `${left} = □/${d} + ${F(x, d)}` : `${left} = ${F(d, d)} + □/${d}`, hands: 'fill' },
    ans: { fill: [ans] },
    slips: [
      slip('used-total', { fill: [n] }, `That is all of it: ${fracWord(n, d)}. We want just one part.`),
      ask
        ? slip('whole-lost', { fill: [1] }, `One whole is not one piece. It is ${d} pieces!`)
        : slip('whole-lost', { fill: [d] }, 'That is the whole. How much more is there?'),
      slip('off-by-one', { fill: [ans - 1] }),
      slip('off-by-one', { fill: [ans + 1] }),
    ],
    steps: [
      { say: `One whole is ${d} ${parts(d)}.`, b: { k: 'fbar', bars: [{ n: d, d }] } },
      { say: `And ${fracWord(x, d)} more.`, b: { k: 'fbar', bars: [{ n, d, segs: [d, x] }], cap: `${left} = ${F(d, d)} + ${F(x, d)}` } },
    ],
  };
}
def('frac_split', {
  c: ['4.NF.B.3'],
  about: 'Break a fraction into two: 5/8 = 2/8 + □/8. With max 2 it is more than a whole: 1 3/8 = 8/8 + □/8.',
  args: { d: 'bottoms', max: '1, or 2 to go past one whole' },
  ex: [{ d: [4, 5, 6, 8] }, { max: 2 }],
  run(r, a) {
    if ((a.max ?? 1) > 1) return splitWhole(r, a);
    const d = pick(r, a.d || [4, 5, 6, 8, 10]),
      n = ri(r, 2, d),
      x = ri(r, 1, n - 1);
    return {
      ask: 'Break it into two parts.',
      say: `${fracWord(n, d)} is ${fracWord(x, d)} plus how many ${parts(d)}?`,
      mode: 'fill',
      b: { k: 'eq', t: `${F(n, d)} = ${F(x, d)} + □/${d}`, hands: 'fill' },
      ans: { fill: [n - x] },
      slips: [slip('added', { fill: [n + x] }), slip('used-total', { fill: [n] })],
      steps: [
        { say: `${n} pieces in all. ${x} are here.`, b: { k: 'fbar', bars: [{ n, d, segs: [x, n - x] }] } },
        { say: `So ${n - x} more.`, b: { k: 'fbar', bars: [{ n, d, segs: [x, n - x] }], cap: `${F(x, d)} + ${F(n - x, d)} = ${F(n, d)}` } },
      ],
    };
  },
});

// ---------- adding and taking away ----------
const like = (r, a, sub) => {
  const d = pick(r, a.d || [3, 4, 5, 6, 8, 10, 12]),
    big = (a.max ?? 1) > 1;
  if (sub) {
    const n = ri(r, 2, big ? d + Math.floor(d / 2) : d),
      x = ri(r, 1, n - 1);
    return [n, x, d];
  }
  const n = ri(r, big ? d + 1 : 2, big ? 2 * d - 1 : d),
    x = ri(r, Math.max(1, n - d + 1), Math.min(d - 1, n - 1));
  return [x, n - x, d];
};
def('frac_add', {
  c: ['4.NF.B.3'],
  about: 'Add fractions with the same bottom.',
  args: { d: 'bottoms', max: '1, or 2 to go past one whole', simplest: 'true: wants the smallest numbers' },
  ex: [{ d: [4, 5, 8] }, { max: 2 }, { simplest: true, d: [6, 8, 10, 12] }],
  run(r, a) {
    const [x, y, d] = until(
        r,
        () => like(r, a),
        (v) => !a.simplest || gcd(v[0] + v[1], v[2]) > 1,
      ),
      n = x + y;
    return {
      ask: `${F(x, d)} + ${F(y, d)} = ?`,
      type: 'frac',
      ans: best(n, d, a.simplest),
      simplest: !!a.simplest,
      slips: [
        slip('tops-and-bottoms', F(n, d * 2)),
        slip('subtracted', F(Math.abs(x - y), d)),
        a.simplest && notSimple(n, d),
        slip('off-by-one', F(n + 1, d)),
      ],
      steps: [
        {
          say: `The pieces are all ${parts(d)}. Just count them.`,
          b: {
            k: 'fbar',
            bars: [
              { n: x, d },
              { n: y, d, c: 'pink' },
            ],
          },
        },
        {
          say: `${x} and ${y} is ${n}. ${n} ${parts(d, n)}.`,
          b: { k: 'fbar', bars: [{ n, d, segs: [x, y] }], cap: `${F(x, d)} + ${F(y, d)} = ${F(n, d)}` },
        },
      ],
    };
  },
});
def('frac_sub', {
  c: ['4.NF.B.3'],
  about: 'Take away fractions with the same bottom.',
  args: { d: 'bottoms', max: '1, or 2 to start past one whole', simplest: 'true: wants the smallest numbers' },
  ex: [{ d: [4, 5, 8] }, { max: 2 }],
  run(r, a) {
    const [n, x, d] = until(
        r,
        () => like(r, a, true),
        (v) => !a.simplest || gcd(v[0] - v[1], v[2]) > 1,
      ),
      l = n - x;
    return {
      ask: `${F(n, d)} ${M} ${F(x, d)} = ?`,
      type: 'frac',
      ans: best(l, d, a.simplest),
      simplest: !!a.simplest,
      slips: [
        slip('tops-and-bottoms', l, 'The bottom does not go away. The pieces are still the same size.'),
        slip('added', F(n + x, d)),
        a.simplest && notSimple(l, d),
        slip('off-by-one', F(l + 1, d)),
      ],
      steps: [
        { say: `Start with ${n} ${parts(d, n)}.`, b: bar([n, d]) },
        {
          say: `Take away ${x}. ${l} ${l === 1 ? 'is' : 'are'} left.`,
          b: { ...bar([n, d, { cross: x }]), cap: `${F(n, d)} ${M} ${F(x, d)} = ${F(l, d)}` },
        },
      ],
    };
  },
});
const unlike = (r, a) =>
  until(
    r,
    () => {
      const l = a.dens || [2, 3, 4, 5, 6, 8, 10, 12],
        d1 = pick(r, l),
        d2 = pick(r, l);
      return [ri(r, 1, d1 - 1), d1, ri(r, 1, d2 - 1), d2];
    },
    ([n1, d1, n2, d2]) => d1 !== d2 && gcd(n1, d1) === 1 && gcd(n2, d2) === 1 && lcm(d1, d2) <= (a.easy ? Math.max(d1, d2) : 24),
  );
const unlikeSteps = (n1, d1, n2, d2, op) => {
  const L = lcm(d1, d2),
    a = (n1 * L) / d1,
    b = (n2 * L) / d2,
    n = op === '+' ? a + b : a - b;
  return [
    { say: `The pieces are not the same size. Cut them all into ${parts(L)}.`, b: bar([n1, d1], [n2, d2, { c: 'pink' }]) },
    { say: `${fracWord(n1, d1)} is ${fracWord(a, L)}. ${fracWord(n2, d2)} is ${fracWord(b, L)}.`, b: bar([a, L], [b, L, { c: 'pink' }]) },
    {
      say: `Now they match! ${a} ${op === '+' ? 'plus' : 'minus'} ${b} is ${n}.`,
      b: {
        ...(okBar(Math.max(n, 0), L) ? (op === '+' ? { k: 'fbar', bars: [{ n, d: L, segs: [a, b] }] } : bar([a, L, { cross: b }])) : bar([a, L])),
        cap: `${F(a, L)} ${op === '+' ? '+' : M} ${F(b, L)} = ${F(n, L)}`,
      },
    },
  ];
};
def('frac_add_unlike', {
  c: ['5.NF.A.1'],
  about: 'Add fractions with different bottoms.',
  args: { dens: 'bottoms to use', easy: 'true: one bottom fits into the other' },
  ex: [{ dens: [2, 4, 8], easy: true }, { dens: [2, 3, 4, 5, 6] }],
  run(r, a) {
    const [n1, d1, n2, d2] = unlike(r, a),
      L = lcm(d1, d2),
      n = (n1 * L) / d1 + (n2 * L) / d2;
    return {
      ask: `${F(n1, d1)} + ${F(n2, d2)} = ?`,
      type: 'frac',
      ans: n % L === 0 ? n / L : F(n, L),
      slips: [
        slip('tops-and-bottoms', F(n1 + n2, d1 + d2), 'You cannot add pieces of different sizes. Cut them the same first.'),
        slip('top-only', F(n1 + n2, L), 'You changed the bottoms. The tops must change too.'),
        slip('same-number', F(n1 + n2, d1)),
      ],
      steps: unlikeSteps(n1, d1, n2, d2, '+'),
    };
  },
});
def('frac_sub_unlike', {
  c: ['5.NF.A.1'],
  about: 'Take away fractions with different bottoms.',
  args: { dens: 'bottoms to use', easy: 'true: one bottom fits into the other' },
  ex: [{ dens: [2, 4, 8], easy: true }, { dens: [2, 3, 4, 5, 6] }],
  run(r, a) {
    let [n1, d1, n2, d2] = unlike(r, a);
    if (n1 / d1 < n2 / d2) [n1, d1, n2, d2] = [n2, d2, n1, d1];
    const L = lcm(d1, d2),
      n = (n1 * L) / d1 - (n2 * L) / d2;
    return {
      ask: `${F(n1, d1)} ${M} ${F(n2, d2)} = ?`,
      type: 'frac',
      ans: F(n, L),
      slips: [
        n1 !== n2 && slip('tops-and-bottoms', F(Math.abs(n1 - n2), Math.abs(d1 - d2)), 'Different sizes! Cut them the same first.'),
        n1 !== n2 && slip('top-only', F(Math.abs(n1 - n2), L), 'You changed the bottoms. The tops must change too.'),
        slip('added', F((n1 * L) / d1 + (n2 * L) / d2, L)),
      ],
      steps: unlikeSteps(n1, d1, n2, d2, '-'),
    };
  },
});

// ---------- mixed numbers ----------
def('mixed_to_improper', {
  c: ['4.NF.B.3', '3.NF.A.3'],
  about: 'Turn 1 3/4 into fourths.',
  args: { d: 'bottoms' },
  ex: [{ d: [2, 3, 4] }],
  run(r, a) {
    const d = pick(r, a.d || [2, 3, 4, 5, 6, 8]),
      w = ri(r, 1, 3),
      n = ri(r, 1, d - 1),
      N = w * d + n,
      L = [...Array.from({ length: w }, () => ({ n: d, d })), { n, d }];
    return {
      ask: `${w} ${F(n, d)} is how many ${parts(d)}?`,
      ans: N,
      slips: [
        slip('whole-lost', n, `Cut the whole${w > 1 ? 's' : ''} into ${parts(d)} too.`),
        slip('added', w + n, `One whole is not one piece. It is ${d} pieces!`),
        slip('one-group-less', N - d),
      ],
      steps: [
        { say: `Every whole is ${d} ${parts(d)}.`, b: { k: 'fcircle', list: L } },
        { say: `${w * d} and ${n} more is ${N}.`, b: { k: 'fcircle', list: L, cap: `${w} ${F(n, d)} = ${F(N, d)}` } },
      ],
    };
  },
});
def('improper_to_mixed', {
  c: ['4.NF.B.3', '5.NF.B.3', '3.NF.A.3'],
  about: 'Turn 7/4 into 1 3/4.',
  args: { d: 'bottoms' },
  ex: [{ d: [2, 3, 4] }],
  run(r, a) {
    const d = pick(r, a.d || [2, 3, 4, 5, 6, 8]),
      w = ri(r, 1, 3),
      n = ri(r, 1, d - 1),
      N = w * d + n,
      L = [...Array.from({ length: w }, () => ({ n: d, d })), { n, d }];
    return {
      ask: `Write ${F(N, d)} as a mixed number.`,
      type: 'mixed',
      ans: `${w} ${F(n, d)}`,
      needMixed: true,
      slips: [
        slip('whole-lost', F(n, d)),
        slip('off-by-one', `${w + 1} ${F(n, d)}`, 'One whole too many.'),
        slip('flip-frac', `${n} ${F(w, d)}`, 'The wholes and the pieces traded seats.'),
      ],
      steps: [
        { say: `${d} ${parts(d)} make one whole. How many wholes?`, b: { k: 'fbar', bars: [{ n: N, d }] } },
        { say: `${w} whole${w > 1 ? 's' : ''}, and ${n} ${parts(d, n)} left.`, b: { k: 'fcircle', list: L, cap: `${F(N, d)} = ${w} ${F(n, d)}` } },
      ],
    };
  },
});
// Different bottoms are hard enough: 5/6 and 1/2, not 5/6 and 4/8. Every fraction is in its smallest form then.
const mix = (r, a) => {
  const l = a.d || [2, 3, 4, 5, 6, 8],
    d1 = pick(r, a.unlike && !a.d ? [2, 3, 4, 6, 8] : l),
    near = l.filter((v) => v !== d1 && lcm(v, d1) <= (a.d ? 24 : 12)),
    d2 = a.unlike && near.length ? pick(r, near) : d1,
    top = (d) =>
      until(
        r,
        () => ri(r, 1, d - 1),
        (n) => !a.unlike || gcd(n, d) === 1,
      );
  return [ri(r, 1, 5), top(d1), d1, ri(r, 1, 4), top(d2), d2];
};
const TRADE = { regroup: 'true: the pieces always make a new whole (or a whole must be broken), false: never' };
def('mixed_add', {
  c: ['4.NF.B.3', '5.NF.A.1'],
  about: 'Add mixed numbers.',
  args: { d: 'bottoms', unlike: 'true: different bottoms', ...TRADE },
  ex: [{ d: [4, 5, 8] }, { d: [4, 5, 8], regroup: false }, { unlike: true }],
  run(r, a) {
    const [w1, n1, d1, w2, n2, d2] = until(
        r,
        () => mix(r, a),
        ([, n1, d1, , n2, d2]) => a.regroup == null || (a.regroup ? n1 / d1 + n2 / d2 > 1 + 1e-9 : n1 / d1 + n2 / d2 < 1 - 1e-9),
      ),
      L = lcm(d1, d2),
      A = (n1 * L) / d1,
      B = (n2 * L) / d2,
      N = (w1 + w2) * L + A + B;
    return {
      ask: `${w1} ${F(n1, d1)} + ${w2} ${F(n2, d2)} = ?`,
      type: 'mixed',
      ans: mixed(N, L),
      slips: [
        slip('tops-and-bottoms', `${w1 + w2} ${F(n1 + n2, d1 + d2)}`),
        A + B > L && slip('whole-lost', `${w1 + w2} ${F(A + B - L, L)}`, 'The pieces made a new whole! Add it on.'),
        slip('whole-lost', F(A + B, L)),
      ],
      steps: [
        { say: `Wholes first: ${w1} and ${w2} is ${w1 + w2}.`, b: eq(`${w1} + ${w2} = ${w1 + w2}`) },
        {
          say:
            d1 === d2
              ? `Then the pieces: ${n1} and ${n2} is ${n1 + n2} ${parts(d1, n1 + n2)}.`
              : `Cut the pieces the same size: ${parts(L)}. ${A} and ${B} is ${A + B}.`,
          b: eq(`${F(A, L)} + ${F(B, L)} = ${F(A + B, L)}`),
        },
        {
          say: A + B > L ? 'That is more than a whole. Trade it up!' : A + B === L ? 'That is one whole. Trade it up!' : 'Put them together.',
          b: eq(`${w1} ${F(n1, d1)} + ${w2} ${F(n2, d2)} = ${mixed(N, L)}`),
        },
      ],
    };
  },
});
def('mixed_sub', {
  c: ['4.NF.B.3', '5.NF.A.1'],
  about: 'Take away mixed numbers. Sometimes a whole must be broken.',
  args: { d: 'bottoms', unlike: 'true: different bottoms', ...TRADE },
  ex: [{ d: [4, 5, 8] }, { d: [4, 5, 8], regroup: true }, { unlike: true }],
  run(r, a) {
    const [w1, n1, d1, w2, n2, d2] = until(
        r,
        () => mix(r, a),
        ([w1, n1, d1, w2, n2, d2]) => w1 > w2 && (a.regroup == null || (a.regroup ? n1 / d1 < n2 / d2 - 1e-9 : n1 / d1 > n2 / d2 + 1e-9)),
      ),
      L = lcm(d1, d2),
      A = (n1 * L) / d1,
      B = (n2 * L) / d2,
      N = (w1 - w2) * L + A - B,
      br = A < B;
    return {
      ask: `${w1} ${F(n1, d1)} ${M} ${w2} ${F(n2, d2)} = ?`,
      type: 'mixed',
      ans: N % L === 0 ? N / L : mixed(N, L),
      slips: [
        br && slip('small-from-big', `${w1 - w2} ${F(B - A, L)}`, 'Not enough pieces to take from. Break a whole!'),
        br && slip('kept-ten', mixed(N + L, L), 'You broke a whole, so one whole less is left.'),
        !br && d1 === d2 && A !== B && slip('whole-lost', F(A - B, L), 'Those are the pieces. Take away the wholes too.'),
        !br && slip('kept-ten', mixed(N + L, L), 'Look at the wholes again. One too many is left.'),
        slip('added', mixed((w1 + w2) * L + A + B, L)),
      ],
      steps: [
        {
          say: d1 === d2 ? `Look at the pieces: ${A} take away ${B}.` : `Make the pieces the same: ${parts(L)}.`,
          b: eq(`${w1} ${F(A, L)} ${M} ${w2} ${F(B, L)}`),
        },
        ...(br ? [{ say: `Not enough! Break one whole into ${L} ${parts(L)}.`, b: eq(`${w1 - 1} ${F(A + L, L)} ${M} ${w2} ${F(B, L)}`) }] : []),
        { say: 'Take away the pieces, then the wholes.', b: eq(`${w1} ${F(n1, d1)} ${M} ${w2} ${F(n2, d2)} = ${N % L === 0 ? N / L : mixed(N, L)}`) },
      ],
    };
  },
});

// ---------- multiplying and dividing ----------
def('frac_times_whole', {
  c: ['4.NF.B.4', '5.NF.B.4'],
  about: 'A whole number times a fraction: 3 × 2/5.',
  args: { d: 'bottoms', unit: 'true: only one-piece fractions like 1/5' },
  ex: [{ d: [4, 5, 8], unit: true }, { d: [3, 4, 5, 6] }],
  run(r, a) {
    const d = pick(r, a.d || [3, 4, 5, 6, 8, 10]),
      n = a.unit ? 1 : ri(r, 1, d - 1),
      k = until(
        r,
        () => ri(r, 2, 6),
        (v) => v * n <= d * 4,
      ),
      N = k * n;
    return {
      ask: `${k} ${X} ${F(n, d)} = ?`,
      type: 'frac',
      ans: N % d === 0 ? N / d : F(N, d),
      slips: [
        slip('tops-and-bottoms', F(N, k * d), 'The pieces stay the same size. You just have more of them.'),
        slip('added-not-times', F(k + n, d)),
        slip('whole-lost', `${k} ${F(n, d)}`, `That means ${k} and a bit. We want ${k} copies.`),
      ],
      steps: [
        { say: `${k} copies of ${fracWord(n, d)}.`, b: { k: 'fbar', bars: Array.from({ length: Math.min(k, 5) }, () => ({ n, d })) } },
        { say: `${k} times ${n} is ${N}. So ${N} ${parts(d, N)}.`, b: { k: 'fbar', bars: [{ n: N, d }], cap: `${k} ${X} ${F(n, d)} = ${F(N, d)}` } },
      ],
    };
  },
});
def('frac_of', {
  c: ['4.NF.B.4', '5.NF.B.4', '5.NF.B.6'],
  about: 'A fraction of a number: 3/4 of 12.',
  args: { d: 'bottoms', max: 'biggest number' },
  ex: [{ d: [2, 3, 4], max: 20 }, { max: 60 }],
  run(r, a) {
    const [d, q] = until(
        r,
        () => [pick(r, a.d || [2, 3, 4, 5, 6, 8]), ri(r, 2, 10)],
        ([d, q]) => d * q <= (a.max ?? 40),
      ),
      n = ri(r, 1, d - 1),
      N = d * q,
      ans = n * q;
    return {
      ask: `${F(n, d)} of ${N} = ?`,
      say: `What is ${fracWord(n, d)} of ${N}?`,
      type: 'int',
      ans,
      slips: [
        n > 1 && slip('one-step', q, `That is one ${parts(d, 1)}. We want ${n} of them.`),
        slip('subtracted', N - n),
        slip('count-white', N - ans, 'That is the part that is left.'),
        slip('flip-frac', N * n > 0 ? N * n : null, `First share ${N} into ${d} groups.`),
      ],
      steps: [
        {
          say: `Share ${N} into ${d} equal groups. ${q} in each.`,
          b:
            N <= 40 && d <= 12
              ? { k: 'groups', g: d, s: q, thing: 'gem', box: 'plate' }
              : { k: 'bar', type: 'equal', total: N, each: q, g: d, gword: 'parts' },
        },
        {
          say: `Take ${n} group${n > 1 ? 's' : ''}: ${ans}.`,
          b: { k: 'bar', type: 'equal', total: N, each: q, g: d, gword: 'parts', cap: `${n} ${X} ${q} = ${ans}` },
        },
      ],
    };
  },
});
def('frac_times_frac', {
  c: ['5.NF.B.4', '5.NF.B.6'],
  about: 'A fraction of a fraction: 2/3 × 3/4.',
  args: { d: 'bottoms', unit: 'true: only one-piece fractions', simplest: 'true: wants the smallest numbers' },
  ex: [{ unit: true }, { d: [2, 3, 4, 5] }],
  run(r, a) {
    const l = a.d || [2, 3, 4, 5, 6],
      d1 = pick(r, l),
      d2 = pick(r, l),
      n1 = a.unit ? 1 : ri(r, 1, d1 - 1),
      n2 = a.unit ? 1 : ri(r, 1, d2 - 1),
      N = n1 * n2,
      E = d1 * d2;
    return {
      ask: `${F(n1, d1)} ${X} ${F(n2, d2)} = ?`,
      ans: best(N, E, a.simplest),
      type: 'frac',
      simplest: !!a.simplest,
      slips: [
        slip('tops-and-bottoms', F(n1 + n2, d1 + d2), 'That is adding. This is a piece OF a piece.'),
        d1 === d2 && slip('same-number', F(N, d1), 'A piece of a piece is smaller. The bottoms multiply too.'),
        a.simplest && notSimple(N, E),
        slip('flip-frac', F(n1 * d2, d1 * n2), 'You flipped one of them. Just go across.'),
      ],
      steps: [
        {
          say: `${fracWord(n2, d2)} this way, and ${fracWord(n1, d1)} of it that way.`,
          b: { k: 'array', as: 'frac', rows: [n1, d1], cols: [n2, d2] },
        },
        {
          say: `${N} little box${N === 1 ? '' : 'es'} out of ${E}.`,
          b: { k: 'array', as: 'frac', rows: [n1, d1], cols: [n2, d2], cap: `${F(n1, d1)} ${X} ${F(n2, d2)} = ${F(N, E)}` },
        },
      ],
    };
  },
});
def('mixed_mul', {
  c: ['5.NF.B.6', '5.NF.B.4', '5.NF.B.5'],
  about: 'Multiply mixed numbers: 2 1/2 × 1 1/3. Cut a rectangle in four parts, or turn both into fractions.',
  args: { d: 'bottoms', whole: 'true: one of the numbers is a whole number' },
  ex: [{ whole: true }, { d: [2, 3, 4] }],
  run(r, a) {
    const D = a.d || [2, 3, 4, 5],
      [w1, n1, d1, w2, n2, d2] = until(
        r,
        () => {
          const d1 = pick(r, D),
            d2 = pick(r, D);
          return [a.whole ? ri(r, 2, 6) : ri(r, 1, 3), a.whole ? 0 : ri(r, 1, d1 - 1), a.whole ? 1 : d1, ri(r, 1, 3), ri(r, 1, d2 - 1), d2];
        },
        ([, n1, d1, , n2, d2]) => (!n1 || low(n1, d1)[1] === d1) && low(n2, d2)[1] === d2 && d1 * d2 <= 20,
      ),
      A = w1 * d1 + n1,
      B = w2 * d2 + n2,
      T = d1 * d2,
      ans = mixed(...low(A * B, T)),
      x = n1 ? `${w1} ${F(n1, d1)}` : `${w1}`,
      y = `${w2} ${F(n2, d2)}`,
      cell = (n, d) => (n % d === 0 ? n / d : F(...low(n, d))),
      box = {
        k: 'array',
        as: 'area',
        rows: n1 ? [w1, F(n1, d1)] : [w1],
        cols: [w2, F(n2, d2)],
        prods: [[w1 * w2, cell(w1 * n2, d2)], ...(n1 ? [[cell(n1 * w2, d1), cell(n1 * n2, T)]] : [])],
      },
      two = mixed(...low(w1 * w2 * T + n1 * n2, T));
    return {
      ask: `${x} ${X} ${y} = ?`,
      type: 'mixed',
      ans,
      slips: [
        n1
          ? slip('missed-one', two, 'You did wholes times wholes and pieces times pieces. Two boxes got left out!', { ...box, hide: true })
          : slip('missed-one', `${w1 * w2} ${F(n2, d2)}`, `The piece is there ${w1} times too, not just once.`),
        slip('whole-lost', w1 * w2, 'Those are only the wholes. The pieces want to be multiplied too.'),
        slip('added-not-times', mixed(...low((w1 + w2) * T + n1 * d2 + n2 * d1, T)), 'You added them. This time it is times.'),
      ],
      steps: [
        {
          say: n1 ? 'Cut both sides into wholes and pieces. Four boxes!' : 'Cut the side into wholes and a piece. Two boxes!',
          b: { ...box, hide: true },
        },
        { say: 'Multiply every box.', b: box },
        {
          say: `Now add the boxes. Or use fractions: ${fracWord(B, d2)} times ${n1 ? fracWord(A, d1) : w1}.`,
          b: { k: 'eq', lines: [`${n1 ? F(A, d1) : w1} ${X} ${F(B, d2)} = ${F(A * B, T)}`, `${x} ${X} ${y} = ${ans}`] },
        },
      ],
    };
  },
});
def('frac_area', {
  c: ['5.NF.B.4', '4.MD.A.3'],
  about: 'The area of a rectangle with fraction sides.',
  args: { d: 'bottoms' },
  ex: [{}],
  run(r, a) {
    const l = a.d || [2, 3, 4, 5],
      d1 = pick(r, l),
      d2 = pick(r, l),
      n1 = ri(r, 1, d1 - 1),
      n2 = ri(r, 1, d2 - 1),
      N = n1 * n2,
      E = d1 * d2;
    return {
      ask: `A tile is ${F(n1, d1)} ft by ${F(n2, d2)} ft. What is its area?`,
      type: 'frac',
      unit: 'square ft',
      ans: F(N, E),
      slips: [
        slip('area-perimeter', F(n1 * d2 + n2 * d1, E), 'You added the sides. Area is side times side.'),
        slip('tops-and-bottoms', F(n1 + n2, d1 + d2)),
      ],
      steps: [
        { say: 'Draw it inside one square foot.', b: { k: 'array', as: 'frac', rows: [n1, d1], cols: [n2, d2] } },
        { say: `The green part is ${fracWord(N, E)} of a square foot.`, b: { k: 'array', as: 'frac', rows: [n1, d1], cols: [n2, d2], cap: F(N, E) } },
      ],
    };
  },
});
def('frac_scale', {
  c: ['5.NF.B.5'],
  about: 'Will the answer be bigger, smaller or the same? No working out.',
  args: {},
  ex: [{}],
  run(r) {
    const w = ri(r, 11, 99),
      d = pick(r, [3, 4, 5, 6, 8]),
      k = ri(r, 0, 2),
      n = k === 0 ? ri(r, 1, d - 1) : k === 1 ? d : ri(r, d + 1, 2 * d - 1),
      ans = ['smaller', 'the same', 'bigger'][k];
    return {
      ask: `Is ${w} ${X} ${F(n, d)} bigger or smaller than ${w}?`,
      say: `Do not work it out. If you take ${w} times ${fracWord(n, d)}, is it smaller than ${w}, the same, or bigger?`,
      mode: 'pick',
      ans,
      opts: ['smaller', 'the same', 'bigger'].map((v) => ({
        v,
        why: 'not-this',
        say: `Is ${F(n, d)} less than one, one, or more than one?`.replace(F(n, d), fracWord(n, d)),
      })),
      steps: [
        { say: `${fracWord(n, d)} is ${k === 0 ? 'less than one' : k === 1 ? 'exactly one' : 'more than one'}.`, b: bar([n, d]) },
        {
          say:
            k === 0
              ? 'Part of it is less than all of it. Smaller!'
              : k === 1
                ? 'One whole of it is just the same.'
                : 'More than one of it is bigger!',
          b: { k: 'word', big: ans, small: `${w} ${X} ${F(n, d)}` },
        },
      ],
    };
  },
});
def('frac_as_div', {
  c: ['5.NF.B.3'],
  about: 'Sharing gives a fraction: 3 pizzas for 4 friends.',
  args: { form: 'story or numbers' },
  ex: [{ form: 'story' }, { form: 'numbers' }],
  run(r, a) {
    const [n, d] = until(
        r,
        () => [ri(r, 1, 9), ri(r, 2, 9)],
        ([n, d]) => n % d !== 0 && gcd(n, d) === 1,
      ),
      st = (a.form || 'story') === 'story',
      t = pick(r, ['pizza', 'sandwich', 'cookie']);
    return {
      ask: st ? `${some(n, t)}, ${d} monsters. How much for each?` : `${n} ${D} ${d} = ?`,
      say: st ? `${d} monsters share ${some(n, t)} fairly. How much does each one get?` : null,
      type: 'frac',
      ans: F(n, d),
      slips: [
        slip('flip-frac', F(d, n), `${n} ${plural('thing', n)} for ${d} friends. The things go on top.`),
        slip('one-step', F(1, d), `That is one piece of one ${st ? t : 'whole'}. There ${n === 1 ? 'is' : 'are'} ${n}.`),
      ],
      steps: [
        {
          say: `Cut each one into ${d} equal parts.`,
          b: { k: 'fbar', bars: Array.from({ length: Math.min(n, 5) }, () => ({ n: 1, d })), nolab: true },
        },
        { say: `Everybody gets one part of each. That is ${fracWord(n, d)}.`, b: eq(`${n} ${D} ${d} = ${F(n, d)}`) },
      ],
    };
  },
});
def('unit_div', {
  c: ['5.NF.B.7'],
  about: 'Dividing with one-piece fractions: 3 ÷ 1/4, or 1/4 ÷ 3.',
  args: { form: 'whole (3 ÷ 1/4) or unit (1/4 ÷ 3)' },
  ex: [{ form: 'whole' }, { form: 'unit' }],
  run(r, a) {
    const d = ri(r, 2, 8),
      k = ri(r, 2, 6),
      f = a.form || pick(r, ['whole', 'unit']);
    if (f === 'whole')
      return {
        ask: `${k} ${D} ${F(1, d)} = ?`,
        type: 'int',
        ans: k * d,
        slips: [
          slip('flip-frac', F(k, d), `How many little ${parts(d)} fit in ${k}? A lot!`),
          slip('added', k + d),
          slip('one-step', d, 'That is how many fit in one whole.'),
        ],
        steps: [
          { say: `How many ${parts(d)} fit in one whole? ${d}.`, b: bar([d, d]) },
          {
            say: `In ${k} wholes: ${k} times ${d} is ${k * d}.`,
            b: {
              ...(k <= 4 ? { k: 'fbar', bars: [{ n: k * d, d }], nolab: true } : eq(`${k} ${X} ${d} = ${k * d}`)),
              cap: `${k} ${D} ${F(1, d)} = ${k * d}`,
            },
          },
        ],
      };
    return {
      ask: `${F(1, d)} ${D} ${k} = ?`,
      type: 'frac',
      ans: F(1, d * k),
      slips: [
        slip('flip-frac', F(k, d), 'It gets smaller when you share it.'),
        slip('added', F(1, d + k)),
        slip('wrong-way', d * k, 'Share a small piece and you get an even smaller piece.'),
      ],
      steps: [
        { say: `Take one ${parts(d, 1)} and share it ${k} ways.`, b: { k: 'array', as: 'frac', rows: [1, k], cols: [1, d] } },
        {
          say: `One little box out of ${d * k}.`,
          b: { k: 'array', as: 'frac', rows: [1, k], cols: [1, d], cap: `${F(1, d)} ${D} ${k} = ${F(1, d * k)}` },
        },
      ],
    };
  },
});
// About how much? Every fraction here is close to 0, 1/2 or 1.
const NEAR = {
    0: ['1/8', '1/9', '1/10', '1/12', '2/25'],
    1: ['4/9', '5/9', '3/7', '4/7', '5/11', '6/11', '7/12'],
    2: ['7/8', '8/9', '9/10', '11/12', '9/8', '10/9'],
  },
  HALF = ['0', '1/2', '1', '1 1/2', '2'];
def('estimate_frac', {
  c: ['5.NF.A.2', '4.NF.A.2'],
  about: 'About how much? Is each fraction close to 0, a half or 1? Or: could this answer be right?',
  args: { op: '+, - or any', form: 'about (pick 0, 1/2, 1 ...) or silly (Blip gives an answer: could it be right?)' },
  ex: [{ op: '+' }, { op: '-' }, { form: 'silly' }],
  run(r, a) {
    if (a.form === 'silly') {
      const [n1, d1, n2, d2] = until(
          r,
          () => {
            const d1 = pick(r, [2, 3, 4, 5]),
              d2 = pick(r, [3, 4, 5, 6, 8]);
            return [ri(r, 1, d1 - 1), d1, ri(r, 1, d2 - 1), d2];
          },
          ([n1, d1, n2, d2]) => d1 !== d2 && low(n1, d1)[1] === d1 && low(n2, d2)[1] === d2 && n1 / d1 + n2 / d2 < 1.6,
        ),
        L = lcm(d1, d2),
        good = chance(r, 0.4),
        v = good ? mixed((n1 * L) / d1 + (n2 * L) / d2, L) : F(n1 + n2, d1 + d2),
        hi = n1 / d1 > n2 / d2 ? F(n1, d1) : F(n2, d2),
        pic = {
          k: 'fbar',
          bars: [
            { n: n1, d: d1 },
            { n: n2, d: d2, c: 'pink' },
          ],
        };
      return {
        ask: `Blip says ${F(n1, d1)} + ${F(n2, d2)} = ${v}. Could that be right?`,
        mode: 'pick',
        ans: good ? 'yes' : 'no',
        opts: [
          {
            v: 'yes',
            why: 'tops-and-bottoms',
            say: `${fracWord(n1 + n2, d1 + d2)} is less than ${hi}. How can it shrink when he adds more? He added the bottoms!`,
          },
          { v: 'no', why: 'not-this', say: 'Line up the bars. It is more than each one, and just about as much as both. It fits!' },
        ],
        steps: [
          { say: 'Adding makes it grow. The answer must be more than each part.', b: pic },
          {
            say: good ? 'It is more than each part, and the size fits.' : `But ${v} is less than ${hi}. That cannot be right.`,
            b: { k: 'fbar', bars: good ? pic.bars : [...pic.bars, { n: n1 + n2, d: d1 + d2, c: 'red' }] },
          },
        ],
      };
    }
    const op = a.op && a.op !== 'any' ? a.op : pick(r, ['+', '-']),
      [i, j] = until(
        r,
        () => [ri(r, 0, 2), ri(r, 0, 2)],
        ([i, j]) => (op === '+' ? i + j > 0 : i > j),
      ),
      x = pick(r, NEAR[i]),
      y = until(
        r,
        () => pick(r, NEAR[j]),
        (v) => v !== x,
      ),
      k = op === '+' ? i + j : i - j,
      nm = ['0', '1/2', '1'],
      wrong = [k + 1, k - 1, k + 2, k - 2].filter((v) => v >= 0 && v < 5).slice(0, 2);
    return {
      ask: `About how much is ${x} ${op === '+' ? '+' : M} ${y}?`,
      mode: 'pick',
      ans: HALF[k],
      opts: [k, ...wrong]
        .sort((p, q) => p - q)
        .map((v) => ({ v: HALF[v], t: `about ${HALF[v]}`, why: 'rounded-wrong', say: `Think: ${x} is about ${nm[i]}, and ${y} is about ${nm[j]}.` })),
      steps: [
        {
          say: `${fracWord(...x.split('/').map(Number))} is about ${nm[i] === '1/2' ? 'a half' : nm[i]}. ${fracWord(...y.split('/').map(Number))} is about ${nm[j] === '1/2' ? 'a half' : nm[j]}.`,
          b: { k: 'eq', lines: [`${x} is about ${nm[i]}`, `${y} is about ${nm[j]}`] },
        },
        {
          say: `So it is about ${HALF[k] === '1/2' ? 'a half' : HALF[k] === '1 1/2' ? 'one and a half' : HALF[k]}.`,
          b: eq(`${nm[i]} ${op === '+' ? '+' : M} ${nm[j]} = ${HALF[k]}`),
        },
      ],
    };
  },
});
def('tenths_hundredths', {
  c: ['4.NF.C.5'],
  about: 'Tenths plus hundredths: 3/10 + 4/100.',
  args: {},
  ex: [{}],
  run(r) {
    const t = ri(r, 1, 9),
      h = ri(r, 1, 9),
      f = chance(r, 0.5),
      n = t * 10 + h;
    return {
      ask: f ? `${F(t, 10)} + ${F(h, 100)} = ?` : `${F(h, 100)} + ${F(t, 10)} = ?`,
      type: 'frac',
      ans: F(n, 100),
      slips: [
        slip('tops-and-bottoms', F(t + h, 110)),
        slip('top-only', F(t + h, 100), `${t} tenths is ${t * 10} hundredths, not ${t}.`),
        slip('top-only', F(t + h, 10)),
      ],
      steps: [
        { say: `One tenth is ten hundredths. So ${t} tenths is ${t * 10} hundredths.`, b: { k: 'blocks', dec: 2, n: t / 10 } },
        {
          say: `${t * 10} and ${h} is ${n} hundredths.`,
          b: { k: 'blocks', dec: 2, n: n / 100, cap: `${F(t * 10, 100)} + ${F(h, 100)} = ${F(n, 100)}` },
        },
      ],
    };
  },
});
