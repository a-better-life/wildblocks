// gen/riddles.js: shapes and lines that talk about themselves, one brownie cut many ways, and mirror pictures.
import { section } from './def.js';
import { ri, pick, chance, shuffle, range, until, slip, parts, an } from './kit.js';
import { NM, LN } from './shape.js';
import { SIDES } from '../boards/shape.js';
const def = section('Shapes and the grid');

// ---------- who am I? ----------
// Each riddle: the shape, what it says, and shapes that are surely something else.
const R = {
  k: [
    ['circle', 'I am round all the way. I have no corners. Whee, I roll away!', ['square', 'triangle', 'rectangle', 'hexagon']],
    ['triangle', 'I have 3 sides and 3 corners. I look like a slice of pizza.', ['square', 'circle', 'rectangle', 'hexagon']],
    ['square', 'I have 4 sides, and all my sides are the same.', ['rectangle', 'triangle', 'circle', 'hexagon']],
    ['rectangle', 'I have 4 sides. Two are long and two are short, like a door.', ['square', 'triangle', 'circle', 'hexagon']],
    ['hexagon', 'I have 6 sides. Bees build their houses like me!', ['square', 'triangle', 'circle', 'rectangle']],
  ],
  1: [
    ['triangle', 'Count my sides: 1, 2, 3. That is all of them.', ['square', 'trapezoid', 'hexagon', 'semicircle']],
    ['square', 'I have 4 corners, and all my sides are the same.', ['rectangle', 'trapezoid', 'triangle', 'hexagon']],
    ['rectangle', 'I have 4 square corners. Two sides are long and two are short.', ['square', 'trapezoid', 'triangle', 'semicircle']],
    ['trapezoid', 'I was a triangle once. Then somebody bit off my top!', ['square', 'triangle', 'hexagon', 'semicircle']],
    ['semicircle', 'I am half of a pizza. I have one round side and one flat side.', ['circle', 'square', 'triangle', 'trapezoid']],
    ['quarter', 'Cut a pizza into 4 fair pieces. I am one of them.', ['circle', 'semicircle', 'square', 'hexagon']],
    ['hexagon', 'I have 2 more corners than a square.', ['square', 'triangle', 'trapezoid', 'semicircle']],
  ],
  2: [
    ['pentagon', 'I have one more side than a square.', ['square', 'hexagon', 'triangle', 'octagon']],
    ['hexagon', 'I have twice as many sides as a triangle.', ['pentagon', 'square', 'octagon', 'triangle']],
    ['triangle', 'I have one side less than a square.', ['pentagon', 'rectangle', 'hexagon', 'trapezoid']],
    ['quad', 'I have 4 sides, and every one has a different length.', ['square', 'rectangle', 'rhombus', 'pentagon']],
    ['octagon', 'I have 8 sides. Cars stop when they see me.', ['hexagon', 'pentagon', 'square', 'circle']],
    ['rhombus', 'All my 4 sides are the same, but I lean. No square corners!', ['square', 'rectangle', 'trapezoid', 'triangle']],
  ],
  3: [
    ['rhombus', 'My 4 sides are all the same, but I have no right angles.', ['square', 'rectangle', 'trapezoid', 'parallelogram']],
    ['rectangle', 'I have 4 right angles, but my sides are not all the same.', ['square', 'rhombus', 'parallelogram', 'trapezoid']],
    ['square', 'I am a rhombus and a rectangle at the same time!', ['rectangle', 'rhombus', 'trapezoid', 'parallelogram']],
    ['trapezoid', 'I have 4 sides, and just one pair of them is parallel.', ['square', 'rectangle', 'rhombus', 'parallelogram']],
    ['quad', 'I have 4 sides, but I am not a rectangle, a rhombus or a square.', ['square', 'rectangle', 'rhombus', 'pentagon']],
  ],
  4: [
    ['right_triangle', 'I have 3 sides and one right angle.', ['triangle', 'tall_triangle', 'rectangle', 'odd_triangle']],
    [
      'obtuse_triangle',
      'I have 3 sides, and one of my angles is obtuse. That is a wide one!',
      ['right_triangle', 'triangle', 'rectangle', 'rhombus'],
    ],
    ['triangle', 'I have 3 sides, and all my angles are the same.', ['right_triangle', 'obtuse_triangle', 'odd_triangle', 'square']],
    [
      'parallelogram',
      'I have 2 pairs of parallel sides, no right angles, and my sides are not all the same.',
      ['rectangle', 'rhombus', 'trapezoid', 'square'],
    ],
    ['trapezoid', 'Only one pair of my sides is parallel.', ['parallelogram', 'square', 'rhombus', 'kite']],
    ['kite', 'I have no parallel sides, but fold me down the middle and both halves match.', ['parallelogram', 'trapezoid', 'rectangle', 'quad']],
    ['rhombus', 'I have 2 lines of symmetry, 4 equal sides and no right angles.', ['square', 'rectangle', 'kite', 'parallelogram']],
  ],
  solid: [
    ['cube', 'I have 6 faces, and every one of them is a square.', ['sphere', 'cone', 'cylinder', 'box']],
    ['sphere', 'I have no flat face at all. Push me and I roll any way I like.', ['cube', 'cone', 'cylinder', 'pyramid']],
    ['cone', 'I have one round face and one pointy tip. Fill me with ice cream!', ['cylinder', 'cube', 'sphere', 'box']],
    ['cylinder', 'I have 2 round flat faces, like a can of beans.', ['cone', 'sphere', 'cube', 'pyramid']],
    ['box', 'I have 6 flat faces, but they are not all squares. Cereal lives in me.', ['cube', 'cone', 'sphere', 'cylinder']],
  ],
};
const SAY = {
    quad: 'a shape with 4 different sides',
    right_triangle: 'a right triangle',
    odd_triangle: 'a triangle with 3 different sides',
    obtuse_triangle: 'a triangle with one wide corner',
    tall_triangle: 'a tall triangle',
  },
  called = (s) => SAY[s] || an(NM[s]),
  num = { 3: 'three', 4: 'four', 5: 'five', 6: 'six', 8: 'eight' };
const told = (s) =>
  ({
    circle: 'It has no straight sides.',
    semicircle: 'One side is flat, one is round.',
    quarter: 'It has one round side and one square corner.',
    square: 'All 4 sides are the same, with square corners.',
    rectangle: 'It has 4 square corners, 2 long sides and 2 short ones.',
    rhombus: 'All 4 sides are the same, but it leans.',
    parallelogram: 'It has 2 pairs of parallel sides.',
    trapezoid: 'It has one pair of parallel sides.',
    kite: 'It has 2 short sides next to each other, and 2 long ones.',
    cube: 'All its faces are squares.',
    sphere: 'It is round all over.',
    cone: 'It has a pointy tip.',
    cylinder: 'It has 2 round faces.',
    box: 'It has 6 flat faces.',
    pyramid: 'It has a pointy top and a flat bottom.',
    right_triangle: 'One corner is a square corner.',
    obtuse_triangle: 'One corner is wider than a square corner.',
    odd_triangle: 'Its 3 sides are all different.',
    triangle: 'All 3 sides are the same.',
    tall_triangle: 'All its corners are smaller than a square corner.',
  })[s] || `It has ${num[SIDES[s]] || SIDES[s]} sides.`;
def('shape_riddle', {
  c: ['K.G.B.4', 'K.G.A.2', '1.G.A.1', '2.G.A.1', '3.G.A.1', '4.G.A.2'],
  about: 'A shape says who it is: "I have 4 sides, all the same." Tap the right one.',
  args: { set: 'k, 1, 2, 3, 4 or solid: which shapes', n: 'how many to choose from, 3 to 5' },
  ex: [{ set: 'k' }, { set: '1' }, { set: '2' }, { set: '3' }, { set: '4' }, { set: 'solid' }],
  run(r, a) {
    const [s, t, no] = pick(r, R[a.set || 'k']),
      l = shuffle(r, [s, ...shuffle(r, no).slice(0, (a.n || 4) - 1)]),
      list = l.map((q) => ({
        s: q,
        ...(!['k', 'solid'].includes(a.set || 'k') && !/circle|quarter/.test(q) && chance(r, 0.3) ? { r: pick(r, [15, -20, 90]) } : {}),
      })),
      at = l.indexOf(s);
    return {
      story: true,
      ask: `${t} Who am I?`,
      riddle: true,
      mode: 'mark',
      b: { k: 'shapes', list, hands: 'pick' },
      ans: { on: [at] },
      slips: l.map((q, j) => j !== at && slip('not-this', { on: [j] }, `That is ${called(q)}. ${told(q)} Listen to the riddle again.`)),
      steps: [
        { say: 'Check them one by one. Does every word of the riddle fit?', b: { k: 'shapes', list } },
        { say: `It is ${called(s)}!`, b: { k: 'shapes', list, on: [at] } },
      ],
    };
  },
});
const L = {
  parallel: ['We are two train tracks side by side. We never, ever meet.', ['perpendicular', 'crossing', 'ray', 'segment']],
  perpendicular: ['We are two streets that cross and make square corners.', ['parallel', 'crossing', 'ray', 'segment']],
  crossing: ['We are two roads. We cross, but we do not make square corners.', ['parallel', 'perpendicular', 'ray', 'segment']],
  ray: ['I am the light of a flashlight. I start at one spot and go on forever.', ['line', 'segment', 'parallel', 'point']],
  line: ['I have no ends. I go on forever, both ways.', ['ray', 'segment', 'parallel', 'point']],
  segment: ['I am a piece of dry spaghetti. I am straight, and I have two ends.', ['line', 'ray', 'point', 'parallel']],
  point: ['I am just one tiny spot. A crumb is a giant next to me.', ['line', 'segment', 'ray', 'parallel']],
};
const A = {
  acute: ['I am a beak that opens just a little. I am smaller than a square corner.', ['right_angle', 'obtuse', 'straight']],
  right_angle: ['I am the corner of a book. I am a perfect square corner.', ['acute', 'obtuse', 'straight']],
  obtuse: ['I am a lazy chair that leans far back. I am wider than a square corner, but not flat.', ['acute', 'right_angle', 'straight']],
  straight: ['I am a book lying wide open on the floor. I am flat, like a straight line.', ['acute', 'right_angle', 'obtuse']],
};
def('line_riddle', {
  c: ['4.G.A.1', '4.MD.C.5'],
  about: 'Lines, rays and angles in a riddle: train tracks, a flashlight, a lazy chair. Tap the right one.',
  args: { set: 'lines, angles or all' },
  ex: [{ set: 'lines' }, { set: 'angles' }],
  run(r, a) {
    const T = a.set === 'lines' ? L : a.set === 'angles' ? A : { ...L, ...A },
      s = pick(r, Object.keys(T)),
      [t, no] = T[s],
      l = shuffle(r, [s, ...shuffle(r, no).slice(0, 3)]),
      list = l.map((q) => ({ s: q })),
      at = l.indexOf(s),
      nm = (q) => (q === 'straight' ? 'a straight angle' : q === 'crossing' ? 'crossing lines' : /s$/.test(LN[q][0]) ? LN[q][0] : an(LN[q][0])),
      those = (q) => (/s$/.test(nm(q)) ? 'Those are ' : 'That is ') + nm(q);
    return {
      story: true,
      ask: `${t} ${/^We/.test(t) ? 'Who are we?' : 'What am I?'}`,
      riddle: true,
      mode: 'mark',
      b: { k: 'shapes', list, hands: 'pick' },
      ans: { on: [at] },
      slips: l.map((q, j) => j !== at && slip('not-this', { on: [j] }, `${those(q)}. Read the riddle again.`)),
      steps: [
        { say: 'Do they meet? Do they end? How wide is the corner?', b: { k: 'shapes', list } },
        { say: `${those(s)}!`, b: { k: 'shapes', list, on: [at] } },
      ],
    };
  },
});

// ---------- one brownie, cut in different ways ----------
const cuts = section('Fractions'),
  ways = (n) =>
    range(1, 6)
      .filter((v) => n % v === 0 && n / v <= 6)
      .map((v) => ({ r: v, c: n / v }));
cuts('cut_ways', {
  c: ['2.G.A.3', '1.G.A.3', '3.G.A.2'],
  about: 'Cut a brownie into equal parts with the buttons. Then: not the way Blip did it!',
  args: { d: 'how many parts, a list of 2, 3, 4, 6 or 8', other: 'false: any way is fine' },
  ex: [{ d: [2, 3, 4] }, { d: [6, 8] }, { d: [4], other: false }],
  run(r, a) {
    const d = pick(r, a.d || [2, 3, 4]),
      W = shuffle(r, ways(d)),
      old = a.other === false ? null : W[0],
      ok = old ? W.slice(1) : W,
      me = { r: 1, c: 1, ...(old ? { t: 'you' } : {}) },
      list = old ? [me, { ...old, t: 'Blip' }] : [me],
      b = { k: 'cut', list };
    return {
      ask: old ? `Cut yours into ${d} equal parts, but not like Blip.` : `Cut it into ${d} equal parts.`,
      say: old
        ? `Blip cut his brownie into ${d} equal parts. Cut yours into ${d} equal parts too, but another way!`
        : `Cut the brownie into ${d} equal parts.`,
      mode: 'build',
      b: { ...b, hands: 'cut' },
      ans: ok.length > 1 ? { any: ok } : ok[0],
      slips: [
        old && slip('same-number', old, `That is just how Blip did it. Try your cuts the other way.`),
        slip('off-by-one', { parts: d + 1 }, `That made ${d + 1} parts. Count the parts, not the cuts.`),
        d > 2 && slip('off-by-one', { parts: d - 1 }, `That is ${d - 1} parts. Cut one more time.`),
        slip(
          'not-this',
          { any: [1, 2, 3, 4, 5, 6, 8, 9, 10, 12].filter((q) => Math.abs(q - d) > 1).map((q) => ({ parts: q })) },
          `Count the parts. We want ${d}.`,
        ),
      ],
      steps: [
        {
          say: `${d} equal parts. How many rows, and how many in each row?`,
          b: { ...b, list: [{ ...me, ...(ok[0].r > 1 ? { r: ok[0].r } : { c: ok[0].c }) }, ...list.slice(1)] },
        },
        {
          say: `${old ? 'Other cuts, but still' : 'Look,'} ${d} equal parts. So every part is one ${parts(d, 1)}.`,
          b: { ...b, list: [{ ...me, ...ok[0], n: 1 }, ...(old ? [{ ...old, t: 'Blip', n: 1 }] : [])] },
        },
      ],
    };
  },
});
cuts('cut_pick', {
  c: ['2.G.A.3', '1.G.A.3', '3.G.A.2'],
  about: 'Tap every brownie that is cut into halves (or thirds, fourths). Equal parts can have different shapes!',
  args: { d: 'how many parts, a list of 2, 3 or 4' },
  ex: [{ d: [2, 4] }, { d: [3] }],
  run(r, a) {
    const d = pick(r, a.d || [2, 3, 4]),
      good = shuffle(
        r,
        {
          2: [{ r: 1, c: 2 }, { r: 2, c: 1 }, { how: 'corner' }],
          3: [
            { r: 1, c: 3 },
            { r: 3, c: 1 },
          ],
          4: [{ r: 1, c: 4 }, { r: 2, c: 2 }, { how: 'x' }, { r: 4, c: 1 }],
        }[d],
      ).slice(0, d === 3 ? 2 : ri(r, 2, 3)),
      bad = [
        { how: 'uneven', c: d },
        pick(r, [
          { r: 1, c: d + 1 },
          { r: 1, c: d === 2 ? 3 : d - 1 },
        ]),
        ...(good.length < 3 ? [{ r: d === 3 ? 2 : 1, c: d === 3 ? 2 : 3 }] : []),
      ].slice(0, 2),
      l = shuffle(r, [...good.map((q) => [q, 1]), ...bad.map((q) => [q, 0])]),
      list = l.map((q) => q[0]),
      on = range(0, l.length - 1).filter((i) => l[i][1]),
      un = list.findIndex((q) => q.how === 'uneven'),
      b = { k: 'cut', list };
    return {
      ask: `Tap every brownie cut into ${parts(d)}.`,
      mode: 'mark',
      b: { ...b, hands: 'pick' },
      ans: { on },
      slips: [
        slip(
          'not-equal',
          { on: [...on, un].sort((x, y) => x - y) },
          'Look at the one with a big piece and a tiny piece. Would you want the tiny one? Not fair!',
        ),
        ...on.map((i) =>
          slip(
            'missed-one',
            { on: on.filter((q) => q !== i) },
            `One is missing. The parts look different, but there are ${d}, and they are all the same size.`,
          ),
        ),
        slip('wrong-way', { on: range(0, l.length - 1).filter((i) => !l[i][1]) }, 'Those are the ones that do not fit!'),
      ],
      steps: [
        { say: `We need ${d} parts, all the same size. The shape does not matter.`, b },
        { say: `These are all cut into ${parts(d)}.`, b: { ...b, on } },
      ],
    };
  },
});

// ---------- mirror pictures ----------
def('mirror_half', {
  c: ['4.G.A.3'],
  about: 'Half a picture and a mirror line. Paint the other half.',
  args: { size: '1 small, 2 middle or 3 big' },
  ex: [{ size: 1 }, { size: 2 }],
  run(r, a) {
    const z = a.size || 1,
      w = { 1: 3, 2: 4, 3: 5 }[z],
      h = { 1: 3, 2: 4, 3: 5 }[z],
      // every row starts at the mirror and goes out a different way, so sliding it over looks wrong
      len = until(
        r,
        () => range(1, h).map(() => ri(r, 0, w)),
        (v) => new Set(v).size > 1 && v.filter(Boolean).length >= h - 1 && v.reduce((x, y) => x + y, 0) <= 4 + 3 * z && v.some((x) => x > 0 && x < w),
      ),
      cells = len.flatMap((n, y) => range(1, n).map((i) => [w - i, y])),
      flip = cells.map(([x, y]) => [2 * w - 1 - x, y]),
      slide = cells.map(([x, y]) => [x + w, y]),
      key = (l) =>
        l
          .map((p) => p.join(','))
          .sort()
          .join(' '),
      b = { k: 'mirror', w, h, cells };
    return {
      ask: 'Paint the other half.',
      say: 'The red line is a mirror. Paint the squares on the right, so both halves match.',
      mode: 'build',
      b: { ...b, hands: 'paint' },
      ans: { sym: true },
      slips: [
        {
          ...slip(
            'wrong-way',
            { right: key(slide) },
            'You slid the picture over. A mirror flips it! What is close to the line stays close to the line.',
          ),
          show: { paint: slide },
        },
        { ...slip('missed-one', { n: cells.length - 1 }, 'One square is missing. Count both sides.'), show: { paint: flip.slice(0, -1) } },
        {
          ...slip('not-this', { n: cells.length }, 'The right number of squares, but not all in the right spots. Go row by row.'),
          show: { paint: slide },
        },
      ],
      steps: [
        {
          say: 'Go row by row. As far from the line on this side as on that side.',
          b: { ...b, hint: true, paint: flip.filter((p) => p[1] === flip[0][1]) },
        },
        { say: 'Fold it on the red line, and both halves match!', b: { ...b, paint: flip } },
      ],
    };
  },
});
