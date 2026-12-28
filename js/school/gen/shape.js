// gen/shape.js: naming, sorting and building shapes, lines and angles, folding, families, and the grid.
import { GENS, section } from './def.js';
import { ri, pick, chance, shuffle, range, until, slip, choices, names } from './kit.js';
import { SIDES, FOLDS } from '../boards/shape.js';
const def = section('Shapes and the grid'),
  sh = (list, o) => ({ k: 'shapes', list, ...o });
export const NM = {
  triangle: 'triangle',
  square: 'square',
  rectangle: 'rectangle',
  circle: 'circle',
  oval: 'oval',
  hexagon: 'hexagon',
  pentagon: 'pentagon',
  octagon: 'octagon',
  trapezoid: 'trapezoid',
  rhombus: 'rhombus',
  parallelogram: 'parallelogram',
  kite: 'kite',
  cube: 'cube',
  sphere: 'sphere',
  cone: 'cone',
  cylinder: 'cylinder',
  pyramid: 'pyramid',
  box: 'rectangular prism',
  semicircle: 'half circle',
  quarter: 'quarter circle',
};
const SETS = {
  k: ['circle', 'square', 'triangle', 'rectangle', 'hexagon'],
  1: ['square', 'rectangle', 'triangle', 'trapezoid', 'semicircle', 'quarter', 'hexagon'],
  2: ['triangle', 'square', 'rectangle', 'pentagon', 'hexagon', 'octagon'],
  3: ['square', 'rectangle', 'rhombus', 'trapezoid', 'parallelogram'],
  4: ['rhombus', 'trapezoid', 'parallelogram', 'kite', 'octagon', 'pentagon'],
  solid: ['cube', 'sphere', 'cone', 'cylinder'],
  solid2: ['cube', 'sphere', 'cone', 'cylinder', 'pyramid', 'box'],
};
const WHY = {
  triangle: 'A triangle has 3 sides.',
  square: 'A square has 4 sides, all the same, and square corners.',
  rectangle: 'A rectangle has 4 square corners.',
  circle: 'A circle is round. No corners at all.',
  hexagon: 'A hexagon has 6 sides.',
  pentagon: 'A pentagon has 5 sides.',
  octagon: 'An octagon has 8 sides, like a stop sign.',
  trapezoid: 'A trapezoid has one pair of sides that never meet, like a lamp shade.',
  rhombus: 'A rhombus has 4 sides that are all the same.',
  parallelogram: 'A parallelogram has two pairs of sides that never meet.',
  kite: 'A kite has two short sides next to each other, and two long ones.',
  cube: 'A cube is a box with 6 square faces, like a dice.',
  sphere: 'A sphere is a ball.',
  cone: 'A cone has one point and one circle, like a party hat.',
  cylinder: 'A cylinder has a circle on both ends, like a can.',
  pyramid: 'A pyramid has a flat bottom and one point on top.',
  box: 'A rectangular prism is a box, like a shoe box.',
  semicircle: 'A half circle is a circle cut in two.',
  quarter: 'A quarter circle is one slice out of four.',
  oval: 'An oval is a stretched circle.',
};
// Some names fit more than one shape: every square is also a rectangle. Those never stand next to each other as choices.
const CLASH = {
  square: ['rectangle', 'rhombus', 'parallelogram', 'kite'],
  rectangle: ['square', 'parallelogram'],
  rhombus: ['square', 'parallelogram', 'kite'],
  parallelogram: ['square', 'rectangle', 'rhombus'],
  kite: ['square', 'rhombus'],
  cube: ['box'],
  box: ['cube'],
};
for (const s of ['square', 'rectangle', 'rhombus', 'parallelogram']) CLASH[s].push('trapezoid'); // some books count these as trapezoids too
const LCLASH = {
  right_angle: ['perpendicular'],
  line: ['parallel', 'perpendicular'],
  parallel: ['line'],
  perpendicular: ['line', 'right_angle'],
  point: ['ray', 'segment', 'acute', 'right_angle', 'obtuse'],
};
const turned = (r, s) =>
  ['circle', 'sphere', 'cube', 'cone', 'cylinder', 'pyramid', 'box', 'semicircle'].includes(s) || chance(r, 0.4) ? 0 : pick(r, [15, 30, -20, 45, 90]);

def('shape_name', {
  c: ['K.G.A.2', '1.G.A.1', '2.G.A.1', '3.G.A.1', '4.G.A.2'],
  about: 'What is this shape called?',
  args: { set: 'k, 1, 2, 3, 4, solid or solid2: which shapes', turn: 'false: never turned' },
  ex: [{ set: 'k' }, { set: 'solid' }, { set: '2' }, { set: '4' }],
  run(r, a) {
    const l = SETS[a.set || 'k'] || SETS.k,
      s = pick(r, l),
      t = a.turn === false ? 0 : s === 'square' ? 0 : turned(r, s),
      free = (q) => q !== s && !(CLASH[s] || []).includes(q),
      no = [...shuffle(r, l.filter(free)), ...shuffle(r, ['triangle', 'pentagon', 'hexagon']).filter((q) => free(q) && !l.includes(q))];
    return {
      ask: 'What is this shape called?',
      mode: 'pick',
      b: sh([{ s, r: t }]),
      ans: NM[s],
      opts: choices(
        r,
        NM[s],
        no.slice(0, 3).map((q) => slip('not-this', NM[q], WHY[q])),
      ),
      steps: [
        {
          say: SIDES[s] ? 'Count the sides.' : 'Look closely. Is it round? Does it have a point?',
          b: sh([{ s, r: t }], SIDES[s] ? { mark: 'sides' } : {}),
        },
        { say: WHY[s], b: sh([{ s, r: t, t: NM[s].length < 18 ? NM[s] : undefined }].map((q) => (q.t ? q : { s: q.s, r: q.r }))) },
      ],
    };
  },
});
def('shape_sides', {
  c: ['K.G.B.4', '1.G.A.1', '2.G.A.1'],
  about: 'How many sides or corners does it have?',
  args: { set: 'k, 2 or 4', ask: 'sides, corners or any' },
  ex: [{ set: 'k' }, { set: '2', ask: 'corners' }],
  run(r, a) {
    const l = [...(SETS[a.set || 'k'] || SETS.k), 'odd_triangle', 'quad'].filter((s) => SIDES[s]),
      s = pick(r, l),
      w = a.ask && a.ask !== 'any' ? a.ask : pick(r, ['sides', 'corners']),
      n = SIDES[s],
      q = [{ s, r: turned(r, s) }];
    return {
      ask: `How many ${w}?`,
      b: sh(q),
      ans: n,
      slips: [
        slip('off-by-one', n + 1, 'You counted one of them two times. Mark where you start.'),
        slip('off-by-one', n - 1, 'One got left out. Go all the way around.'),
      ],
      steps: [
        { say: 'Put a finger on one and go around.', b: sh(q) },
        { say: `${n} ${w}.`, b: sh(q, { mark: w }) },
      ],
    };
  },
});
def('shape_pick', {
  c: ['K.G.A.2', '1.G.A.1', '2.G.A.1', '3.G.A.1', '4.G.A.2', 'K.G.B.4'],
  about: 'Tap every shape that fits the rule.',
  args: {
    rule: 'triangle, square, rectangle, circle, four (sides), corners, right (has a right angle), parallel, equal (all sides the same) or closed',
  },
  ex: [{ rule: 'triangle' }, { rule: 'four' }, { rule: 'right' }, { rule: 'parallel' }],
  run(r, a) {
    const k = a.rule || pick(r, ['triangle', 'four', 'right']),
      P = {
        triangle: [
          'every triangle',
          ['triangle', 'right_triangle', 'tall_triangle', 'odd_triangle'],
          ['open', 'wavy', 'square', 'kite', 'quarter', 'trapezoid'],
          'Three straight sides, and all closed up.',
        ],
        square: [
          'every square',
          ['square'],
          ['rectangle', 'rhombus', 'trapezoid', 'triangle', 'circle', 'parallelogram'],
          'Four sides the same, and four square corners.',
        ],
        rectangle: [
          'every rectangle',
          ['rectangle', 'square'],
          ['parallelogram', 'trapezoid', 'triangle', 'oval', 'quad', 'rhombus'],
          'Four square corners. A square is a special rectangle!',
        ],
        circle: ['every circle', ['circle'], ['oval', 'semicircle', 'hexagon', 'quarter', 'octagon'], 'Perfectly round, all the way.'],
        four: [
          'every shape with 4 sides',
          ['square', 'rectangle', 'rhombus', 'trapezoid', 'kite', 'quad', 'parallelogram'],
          ['triangle', 'pentagon', 'hexagon', 'circle', 'odd_triangle', 'octagon'],
          'Count the sides, all the way around.',
        ],
        corners: [
          'every shape with no corners',
          ['circle', 'oval'],
          ['square', 'triangle', 'hexagon', 'rhombus', 'semicircle'],
          'Round shapes have no corners.',
        ],
        right: [
          'every shape with a right angle',
          ['square', 'rectangle', 'right_triangle'],
          ['triangle', 'rhombus', 'parallelogram', 'hexagon', 'odd_triangle', 'pentagon'],
          'Look for a corner like the corner of a book.',
        ],
        parallel: [
          'every shape with parallel sides',
          ['square', 'rectangle', 'trapezoid', 'parallelogram', 'hexagon', 'rhombus'],
          ['triangle', 'kite', 'quad', 'right_triangle', 'pentagon'],
          'Parallel sides never meet, like train tracks.',
        ],
        equal: [
          'every shape with all sides the same',
          ['square', 'rhombus', 'triangle', 'pentagon', 'hexagon'],
          ['rectangle', 'kite', 'right_triangle', 'trapezoid', 'quad', 'odd_triangle'],
          'Every side must be just as long.',
        ],
        closed: [
          'every shape that is closed',
          ['square', 'triangle', 'circle', 'hexagon', 'quad'],
          ['open'],
          'Closed means a bug inside cannot get out.',
        ],
      }[k];
    let good = shuffle(r, P[1]).slice(0, ri(r, 2, 3));
    if (P[1].length === 1) good = Array(ri(r, 2, 3)).fill(P[1][0]);
    const l = shuffle(r, [
        ...good.map((s) => [s, 1]),
        ...shuffle(r, P[2])
          .slice(0, k === 'closed' ? 1 : 3)
          .map((s) => [s, 0]),
      ]),
      list = l.map(([s]) => {
        const q = { s },
          t = k === 'right' ? pick(r, [0, 0, 20]) : turned(r, s);
        if (t) q.r = t;
        if (chance(r, 0.4)) q.size = 0.8;
        return q;
      }),
      on = l.map((q, i) => (q[1] ? i : -1)).filter((i) => i >= 0),
      off = l.map((q, i) => (q[1] ? -1 : i)).filter((i) => i >= 0);
    return {
      ask: `Tap ${P[0]}.`,
      mode: 'mark',
      b: sh(list, { hands: 'pick' }),
      ans: { on },
      slips: [
        slip('wrong-way', { on: off }, 'Those are the ones that do not fit!'),
        slip('missed-one', { on: on.slice(0, -1) }, 'There is one more hiding!'),
        slip('missed-one', { on: on.slice(1) }, 'There is one more hiding!'),
      ],
      steps: [
        { say: P[3], b: sh(list, k === 'right' ? { mark: 'right' } : ['four', 'triangle'].includes(k) ? { mark: 'sides' } : {}) },
        { say: `There are ${on.length}.`, b: sh(list, { on }) },
      ],
    };
  },
});
const SORTS = {
  sides: [
    ['3 sides', '4 sides'],
    (s) => (SIDES[s] === 3 ? 0 : 1),
    ['triangle', 'right_triangle', 'tall_triangle', 'odd_triangle'],
    ['square', 'rectangle', 'rhombus', 'trapezoid', 'kite', 'quad'],
  ],
  round: [['round', 'has corners'], (s) => (SIDES[s] ? 1 : 0), ['circle', 'oval'], ['square', 'triangle', 'hexagon', 'rectangle', 'pentagon']],
  solid: [
    ['flat', 'solid'],
    (s) => (SETS.solid2.includes(s) ? 1 : 0),
    ['square', 'circle', 'triangle', 'rectangle', 'hexagon'],
    ['cube', 'sphere', 'cone', 'cylinder', 'pyramid', 'box'],
  ],
  right: [
    ['right angle', 'no right angle'],
    (s) => (['square', 'rectangle', 'right_triangle'].includes(s) ? 0 : 1),
    ['square', 'rectangle', 'right_triangle'],
    ['triangle', 'hexagon', 'rhombus', 'odd_triangle', 'parallelogram'],
  ],
  parallel: [
    ['parallel sides', 'none'],
    (s) => (['square', 'rectangle', 'trapezoid', 'parallelogram', 'hexagon', 'rhombus'].includes(s) ? 0 : 1),
    ['square', 'trapezoid', 'parallelogram', 'hexagon'],
    ['triangle', 'kite', 'quad', 'pentagon'],
  ],
};
def('shape_sort', {
  c: ['K.G.A.3', 'K.G.B.4', '1.G.A.1', '3.G.A.1', '4.G.A.2', '5.G.B.4', 'K.MD.B.3'],
  about: 'Sort shapes into two bins.',
  args: { by: 'sides, round, solid, right or parallel', n: 'how many shapes, 4 to 6' },
  ex: [{ by: 'sides' }, { by: 'solid' }, { by: 'parallel' }],
  run(r, a) {
    const [bins, f, A, B] = SORTS[a.by || pick(r, ['sides', 'round'])],
      n = a.n || 5,
      h = ri(r, 2, Math.min(A.length, n - 2)),
      l = shuffle(r, [...shuffle(r, A).slice(0, h), ...shuffle(r, B).slice(0, n - h)]),
      put = l.map(f),
      list = l.map((s) => ({ s }));
    return {
      ask: 'Sort the shapes.',
      say: `Sort the shapes. ${bins[0]}, or ${bins[1]}?`,
      mode: 'sort',
      b: sh(list, { bins, hands: 'sort' }),
      ans: { put },
      slips: [slip('wrong-way', { put: put.map((v) => 1 - v) }, 'All of them are in the other bin. Swap!')],
      steps: [
        {
          say:
            {
              sides: 'Count the sides of each one.',
              round: 'Does it roll, or does it poke?',
              solid: 'Could you hold it in your hand, or is it flat like paper?',
              right: 'Look for corners like the corner of a book.',
              parallel: 'Do two sides run along like train tracks?',
            }[a.by] || 'Look at each one.',
          b: sh(list, { bins, put: l.map(() => -1) }),
        },
        { say: 'All sorted!', b: sh(list, { bins, put }) },
      ],
    };
  },
});
def('shape_puzzle', {
  c: ['K.G.B.6', '1.G.A.2', 'K.G.B.5'],
  about: 'Put small shapes together to make a big one.',
  args: { make: 'house, rectangle, big_square, square, hexagon, triangle, trapezoid, rhombus, fish, rocket or circle' },
  ex: [{}, { make: 'hexagon' }],
  run(r, a) {
    const m =
        a.make || pick(r, ['house', 'rectangle', 'big_square', 'square', 'hexagon', 'triangle', 'trapezoid', 'rhombus', 'fish', 'rocket', 'circle']),
      w = m.replace('_', ' ');
    return {
      ask: `Make a ${w}.`,
      say: `Make a ${w} out of the little shapes.`,
      mode: 'build',
      b: { k: 'puzzle', make: m, hands: 'build' },
      ans: { done: true },
      slips: [slip('half-only', { done: false }, 'One spot is still empty. Which piece fits there?')],
      steps: [
        { say: 'Find the piece that fits the shadow.', b: { k: 'puzzle', make: m, placed: [0] } },
        { say: `A ${w}!`, b: { k: 'puzzle', make: m, placed: 'all' } },
      ],
    };
  },
});
def('puzzle_count', {
  c: ['1.G.A.2', '2.G.A.1', 'K.G.B.6'],
  about: 'How many small shapes make the big one?',
  args: {},
  ex: [{}],
  run(r) {
    const [m, n, t] = pick(r, [
        ['hexagon', 6, 'triangles'],
        ['triangle', 4, 'triangles'],
        ['trapezoid', 3, 'triangles'],
        ['rhombus', 2, 'triangles'],
        ['big_square', 4, 'squares'],
        ['square', 2, 'triangles'],
      ]),
      w = m.replace('_', ' ');
    return {
      ask: `How many ${t} make this ${w}?`,
      b: { k: 'puzzle', make: m, placed: 'all' },
      ans: n,
      slips: [
        slip('off-by-one', n + 1),
        slip('off-by-one', n - 1),
        slip('same-number', SIDES[m] && SIDES[m] !== n ? SIDES[m] : null, 'Those are the sides of the big shape. Count the little shapes inside.'),
      ],
      steps: [
        { say: 'Count the little ones.', b: { k: 'puzzle', make: m, placed: 'all' } },
        { say: `${n} ${t} make a ${w}.`, b: { k: 'puzzle', make: m, placed: 'all', cap: String(n) } },
      ],
    };
  },
});
const RELW = { above: 'above', below: 'below', beside: 'next to', in: 'in', on: 'on', behind: 'behind', front: 'in front of' },
  HOME = ['cat', 'frog', 'bunny', 'pig', 'mouse', 'dog'];
def('where_is', {
  c: ['K.G.A.1'],
  about: 'Where is the animal? Above, below, next to, behind...',
  args: {},
  ex: [{}],
  run(r) {
    const t = pick(r, HOME),
      k = pick(r, ['above', 'below', 'beside', 'in', 'behind', 'front']),
      no = shuffle(
        r,
        ['above', 'below', 'beside', 'in', 'behind', 'front'].filter((q) => q !== k),
      ).slice(0, 2),
      b = { k: 'where', a: t, rel: k };
    return {
      ask: `Where is the ${t}?`,
      say: `Where is the ${t}? Is it ${shuffle(r, [k, ...no])
        .map((q) => RELW[q])
        .join(', or ')} the box?`,
      mode: 'pick',
      b,
      ans: RELW[k],
      opts: choices(
        r,
        RELW[k],
        no.map((q) => slip('not-this', RELW[q], `${RELW[q][0].toUpperCase() + RELW[q].slice(1)} looks like this.`, { k: 'where', a: t, rel: q })),
      ),
      steps: [
        { say: 'Find the box first. Now where is the animal?', b },
        { say: `The ${t} is ${RELW[k]} the box.`, b: { ...b, cap: `${RELW[k]} the box` } },
      ],
    };
  },
});
def('where_put', {
  c: ['K.G.A.1'],
  about: 'Drag the animal to the right place.',
  args: {},
  ex: [{}],
  run(r) {
    const t = pick(r, HOME),
      k = pick(r, ['above', 'below', 'beside', 'in', 'on']);
    return {
      ask: `Put the ${t} ${RELW[k]} the box.`,
      mode: 'build',
      b: { k: 'where', a: t, hands: 'put' },
      ans: { rel: k },
      slips: ['above', 'below', 'beside', 'in', 'on']
        .filter((q) => q !== k)
        .map((q) => slip('not-this', { rel: q }, `Now it is ${RELW[q]} the box. We want ${RELW[k]}.`)),
      steps: [{ say: `${RELW[k][0].toUpperCase() + RELW[k].slice(1)} the box is here.`, b: { k: 'where', a: t, rel: k } }],
    };
  },
});
def('solid_faces', {
  c: ['1.G.A.1', '2.G.A.1', 'K.G.B.4'],
  about: 'Faces and corners of solid shapes.',
  args: {},
  ex: [{}],
  run(r) {
    const [s, w, n, say, seen] = pick(r, [
      ['cube', 'faces', 6, 'Top, bottom, and four around the middle.', 3],
      ['cube', 'corners', 8, 'Four on top and four on the bottom.', 7],
      ['box', 'faces', 6, 'Top, bottom, and four around the middle.', 3],
      ['cone', 'flat faces', 1, 'Just the circle at the bottom.'],
      ['cylinder', 'flat faces', 2, 'A circle on each end.'],
      ['sphere', 'flat faces', 0, 'A ball has none at all. It rolls!'],
      ['pyramid', 'faces', 5, 'One square on the bottom and four triangles.', 2],
      ['pyramid', 'corners', 5, 'Four at the bottom and one on top.', 4],
    ]);
    const b = { k: 'shapes', list: [{ s }], ...(w === 'corners' ? { mark: 'corners' } : {}) }; // the white dot is the corner behind
    return {
      ask: `How many ${w} does a ${NM[s]} have?`,
      b: sh([{ s }]),
      ans: n,
      slips: [
        seen && slip('not-this', seen, `You counted what is in front. The dashed lines show what hides behind. Count that, too!`),
        slip('off-by-one', n + 1),
        slip('off-by-one', n > 0 ? n - 1 : null),
      ],
      steps: [
        { say, b },
        { say: `${n}!`, b: { ...b, cap: `${n} ${n === 1 ? w.replace(/s$/, '') : w}` } },
      ],
    };
  },
});

// ---------- lines, angles, folding ----------
export const LN = {
  line: ['line', 'A line goes on forever both ways.'],
  segment: ['line segment', 'A segment stops at both ends.'],
  ray: ['ray', 'A ray starts at a point and goes on forever one way.'],
  parallel: ['parallel lines', 'Parallel lines never meet.'],
  perpendicular: ['perpendicular lines', 'Perpendicular lines cross with square corners.'],
  acute: ['acute angle', 'An acute angle is smaller than a square corner.'],
  right_angle: ['right angle', 'A right angle is a square corner.'],
  obtuse: ['obtuse angle', 'An obtuse angle is wider than a square corner, but not flat.'],
  point: ['point', 'A point is just one spot.'],
};
def('lines_name', {
  c: ['4.G.A.1'],
  about: 'Name lines, rays, segments and angles.',
  args: { set: 'lines, angles or all' },
  ex: [{ set: 'lines' }, { set: 'angles' }],
  run(r, a) {
    const l =
        { lines: ['line', 'segment', 'ray', 'parallel', 'perpendicular', 'point'], angles: ['acute', 'right_angle', 'obtuse'] }[a.set] ||
        Object.keys(LN),
      s = pick(r, l);
    return {
      ask: 'What is this called?',
      mode: 'pick',
      b: sh([{ s }]),
      ans: LN[s][0],
      opts: choices(
        r,
        LN[s][0],
        shuffle(
          r,
          l.filter((q) => q !== s && !(LCLASH[s] || []).includes(q)),
        )
          .slice(0, 2)
          .map((q) => slip('not-this', LN[q][0], LN[q][1])),
      ),
      steps: [
        { say: 'Look at the ends. Are there arrows or dots?', b: sh([{ s }]) },
        { say: LN[s][1], b: sh([{ s, t: LN[s][0].length < 18 ? LN[s][0] : 'perpendicular' }]) },
      ],
    };
  },
});
def('lines_pick', {
  c: ['4.G.A.1', '4.G.A.2'],
  about: 'Tap the one with that name.',
  args: {},
  ex: [{}],
  run(r) {
    const k = Object.keys(LN),
      s = pick(r, k),
      l = shuffle(r, [
        s,
        ...shuffle(
          r,
          k.filter((q) => q !== s && !(LCLASH[s] || []).includes(q)),
        ).slice(0, 3),
      ]),
      i = l.indexOf(s),
      list = l.map((q) => ({ s: q }));
    return {
      ask: `Tap the ${LN[s][0]}.`,
      mode: 'mark',
      b: sh(list, { hands: 'pick' }),
      ans: { on: [i] },
      slips: l.map(
        (q, j) =>
          j !== i &&
          slip(
            'not-this',
            { on: [j] },
            `That is ${/^[aeiou]/.test(LN[q][0]) ? 'an' : 'a'} ${LN[q][0]}. ${LN[q][1]}`
              .replace(/ a (parallel|perpendicular)/, ' $1')
              .replace('That is a p', 'That is p'),
          ),
      ),
      steps: [{ say: LN[s][1], b: sh(list, { on: [i] }) }],
    };
  },
});
def('right_angles', {
  c: ['3.G.A.1', '4.G.A.2', '2.G.A.1'],
  about: 'How many right angles does the shape have?',
  args: {},
  ex: [{}],
  run(r) {
    const [s, n] = pick(r, [
      ['square', 4],
      ['rectangle', 4],
      ['right_triangle', 1],
      ['triangle', 0],
      ['rhombus', 0],
      ['parallelogram', 0],
      ['hexagon', 0],
      ['ell', 5],
    ]);
    return {
      ask: 'How many right angles (square corners) are inside?',
      say: 'How many right angles, or square corners, are inside this shape?',
      b: sh([{ s }]),
      ans: n,
      slips: [
        SIDES[s] !== n && slip('not-this', SIDES[s], 'Those are all the corners. Which ones are like the corner of a book?'),
        slip('off-by-one', n + 1),
        n > 0 && slip('off-by-one', n - 1),
      ],
      steps: [
        { say: 'Hold the corner of a book next to each one.', b: sh([{ s }], { mark: 'corners' }) },
        { say: `${n || 'No'} right angle${n === 1 ? '' : 's'}.`, b: sh([{ s }], s === 'ell' ? {} : { mark: 'right' }) },
      ],
    };
  },
});
def('sym_count', {
  c: ['4.G.A.3'],
  about: 'How many lines of symmetry?',
  args: {},
  ex: [{}],
  run(r) {
    const s = pick(r, [
        'triangle',
        'tall_triangle',
        'square',
        'rectangle',
        'rhombus',
        'trapezoid',
        'kite',
        'pentagon',
        'hexagon',
        'arrow',
        'heart',
        'parallelogram',
        'right_triangle',
      ]),
      n = FOLDS[s].length;
    return {
      ask: 'How many ways can you fold it so both halves match?',
      b: sh([{ s }]),
      ans: n,
      slips: [
        slip('off-by-one', n + 1, 'Try that fold in your head. Do both halves really match?'),
        n > 0 && slip('off-by-one', n - 1, 'There is one more. Try top to bottom, side to side, and corner to corner.'),
        SIDES[s] && SIDES[s] !== n && slip('same-number', SIDES[s], 'Those are the sides. Count the folds that match.'),
      ],
      steps: [
        { say: 'Fold it side to side, top to bottom, and corner to corner.', b: sh([{ s }]) },
        {
          say: n ? `${n} fold${n > 1 ? 's' : ''} match. Those are lines of symmetry.` : 'No fold works. It has none!',
          b: sh([{ s }], { mark: FOLDS[s].length && s !== 'heart' ? 'sym' : 'corners' }),
        },
      ],
    };
  },
});
def('sym_fold', {
  c: ['4.G.A.3'],
  about: 'Turn the fold line until both halves match.',
  args: {},
  ex: [{}],
  run(r) {
    const s = pick(r, ['square', 'rectangle', 'rhombus', 'trapezoid', 'kite', 'pentagon', 'hexagon', 'arrow', 'triangle', 'tall_triangle']),
      t = pick(r, [0, 0, 20, 40, -30]);
    return {
      ask: 'Turn the line so both halves match.',
      mode: 'build',
      b: sh([{ s, r: t }], { fold: (FOLDS[s][0] + t + 25) % 180, hands: 'fold' }),
      ans: { folds: true },
      slips: [
        slip(
          'not-this',
          { folds: false },
          'Fold it in your head. Would both sides land right on top of each other? The dashed lines show where it works.',
          sh([{ s, r: t }], { mark: 'sym' }),
        ),
      ],
      steps: [{ say: 'Both sides must land right on top of each other.', b: sh([{ s, r: t }], { mark: 'sym' }) }],
    };
  },
});
const FAM = [
    ['Every square is a rectangle.', true, 'A square has 4 right angles, so yes!'],
    ['Every rectangle is a square.', false, 'A long rectangle does not have 4 equal sides.'],
    ['Every square is a rhombus.', true, 'A square has 4 equal sides, so yes!'],
    ['Every rhombus is a square.', false, 'A leaning rhombus has no right angles.'],
    ['Every rectangle has 4 right angles.', true, 'That is what makes it a rectangle.'],
    ['Every shape with 4 sides is a square.', false, 'Think of a kite or a trapezoid.'],
    ['A trapezoid has 4 sides.', true, 'Yes, it is part of the four-sided family.'],
    ['Every rhombus has 4 equal sides.', true, 'That is what makes it a rhombus.'],
    ['Every rhombus has 4 right angles.', false, 'Only when it is a square.'],
  ],
  FAM5 = [
    ['Every rectangle is a parallelogram.', true, 'Both pairs of its sides are parallel.'],
    ['Every parallelogram is a rectangle.', false, 'A leaning one has no right angles.'],
    ['Every square is a parallelogram.', true, 'Both pairs of its sides are parallel.'],
    ['Every rhombus is a parallelogram.', true, 'Both pairs of its sides are parallel.'],
    ['Every parallelogram is a rhombus.', false, 'Its sides do not all have to match.'],
    ['Every parallelogram is a quadrilateral.', true, 'Quadrilateral just means four sides.'],
    ['Every quadrilateral is a parallelogram.', false, 'A kite has four sides but no parallel ones.'],
    ['Every square is a quadrilateral.', true, 'It has four sides.'],
    ['Every rhombus is a rectangle.', false, 'A leaning rhombus has no right angles.'],
  ];
def('quad_family', {
  c: ['3.G.A.1', '5.G.B.3', '5.G.B.4', '4.G.A.2'],
  about: 'True or false about the four-sided family.',
  args: { level: '3 or 5' },
  ex: [{ level: 3 }, { level: 5 }],
  run(r, a) {
    const [q, ok, why] = pick(r, a.level === 5 ? FAM5 : FAM),
      l = sh(['square', 'rectangle', 'rhombus', 'parallelogram'].map((s) => ({ s, t: s })));
    return {
      ask: q,
      say: `True or false? ${q}`,
      mode: 'pick',
      b: l,
      ans: ok ? 'true' : 'false',
      opts: ['true', 'false'].map((v) => ({ v, why: 'not-this', say: why })),
      steps: [
        { say: 'Think of the strangest one you can. Does it still fit?', b: l },
        { say: `${ok ? 'True' : 'False'}! ${why}`, b: l },
      ],
    };
  },
});
def('partition', {
  c: ['2.G.A.2', '3.MD.C.5'],
  about: 'A rectangle cut into rows and columns of squares. How many?',
  args: { max: 'most rows and columns' },
  ex: [{ max: 5 }],
  run(r, a) {
    const m = a.max ?? 5,
      h = ri(r, 2, m),
      w = ri(r, 2, m),
      b = { k: 'array', as: 'tiles', r: h, c: w };
    return {
      ask: 'How many squares in all?',
      b,
      ans: h * w,
      slips: [
        slip('added-not-times', h + w, 'That is one row and one column. Count every square.'),
        slip('one-group-less', h * w - w),
        slip('off-by-one', h * w + 1),
      ],
      steps: [
        { say: `${w} in every row.`, b: { ...b, shown: 1 } },
        {
          say: `${range(1, h)
            .map((i) => i * w)
            .join(', ')}.`,
          b: { ...b, nums: true },
        },
      ],
    };
  },
});

// ---------- the grid ----------
const spot = (r, m) =>
  until(
    r,
    () => [ri(r, 1, m), ri(r, 1, m)],
    (v) => v[0] !== v[1],
  );
def('grid_read', {
  c: ['5.G.A.1'],
  about: 'Where is the treasure? Type how far across, then how far up.',
  args: { max: 'size of the grid' },
  ex: [{ max: 8 }],
  run(r, a) {
    const m = a.max ?? 8,
      [x, y] = spot(r, m),
      t = pick(r, ['gem', 'star', 'cookie', 'key']);
    return {
      ask: `Where is the ${t}?`,
      say: `Where is the ${t}? First type how far across. Then type how far up.`,
      mode: 'fill',
      b: { k: 'grid', max: m, pts: [{ x, y, thing: t }], hands: 'fill' },
      ans: { fill: [x, y] },
      slips: [slip('across-up', { fill: [y, x] }), slip('off-by-one', { fill: [x + 1, y] }, 'Start at zero and count the jumps across.')],
      steps: [
        { say: `Start at zero. Go across ${x}.`, b: { k: 'grid', max: m, pts: [{ x, y: 0, t: `${x}` }], walk: true } },
        { say: `Then go up ${y}. We write (${x}, ${y}).`, b: { k: 'grid', max: m, pts: [{ x, y, thing: t }], walk: true } },
      ],
    };
  },
});
def('grid_put', {
  c: ['5.G.A.1'],
  about: 'Tap the point on the grid.',
  args: { max: 'size of the grid' },
  ex: [{ max: 6 }, { max: 10 }],
  run(r, a) {
    const m = a.max ?? 6,
      [x, y] = spot(r, m);
    return {
      ask: `Put a point at (${x}, ${y}).`,
      say: `Put a point at ${x} across, ${y} up.`,
      mode: 'mark',
      b: { k: 'grid', max: m, hands: 'move' },
      ans: { x, y },
      slips: [slip('across-up', { x: y, y: x })],
      steps: [
        { say: `Go across ${x} first.`, b: { k: 'grid', max: m, pts: [{ x, y: 0 }], walk: true } },
        { say: `Then up ${y}.`, b: { k: 'grid', max: m, pts: [{ x, y }], walk: true } },
      ],
    };
  },
});
def('grid_story', {
  c: ['5.G.A.2'],
  about: 'Read a real story off a grid.',
  args: { max: 'size of the grid' },
  ex: [{}],
  run(r) {
    const k = ri(r, 2, 4),
      n = ri(r, 2, 5),
      who = names(r, 1, true)[0],
      [w1, w2, q] = pick(r, [
        ['minutes', 'cookies', 'eats'],
        ['days', 'inches', 'grows'],
        ['jumps', 'burps', 'does'],
      ]),
      pts = range(0, 5).map((i) => ({ x: i, y: i * k })),
      g = { k: 'grid', maxX: 6, maxY: 10, step: k > 2 ? 2 : 1, pts: pts.filter((p) => p.y <= 10 * (k > 2 ? 2 : 1)), path: true, x: w1, y: w2 };
    return {
      ask: `How many ${w2} after ${n} ${w1}?`,
      say: `This grid is about ${who}. How many ${w2} after ${n} ${w1}?`,
      b: g,
      ans: n * k,
      slips: [slip('across-up', n, `That is the ${w1}. Go up from there to the line.`), slip('off-by-one', n * k + k), slip('off-by-one', n * k - k)],
      steps: [
        { say: `Go across to ${n} ${w1}.`, b: { ...g, pts: [{ x: n, y: 0 }], path: false } },
        {
          say: `Then go up to the point: ${n * k} ${w2}.`,
          b: { ...g, walk: false, pts: g.pts.map((p) => (p.x === n ? { ...p, t: `${n * k}` } : p)) },
        },
      ],
    };
  },
});
def('flat_solid', {
  c: ['K.G.A.3', '1.G.A.1'],
  about: 'Flat like paper, or solid like a ball? Sort them.',
  args: { n: 'how many shapes, 4 to 6' },
  ex: [{}],
  run: (r, a) => GENS.shape_sort.run(r, { ...a, by: 'solid' }),
});
