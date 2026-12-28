// gen/column.js: what goes wrong in written sums, and the right help for exactly the box that is wrong.
import { columnCells } from '../boards/written.js';
import { slip } from './kit.js';
const digs = (v) => String(v).split('').map(Number).reverse(),
  up = (s) => 10 ** Math.max(...[s.a, s.b].map((v) => (String(v).split('.')[1] || '').length));
const COL = ['ones', 'tens', 'hundreds', 'thousands', 'ten thousands'];

// A picture of the sum, filled in as far as it is right.
const upTo = (s, i) => ({ k: 'column', op: s.op, a: s.a, b: s.b, ...(s.partial ? { partial: true } : {}), step: i });
// He got every box before number i right. What should he look at now?
export function columnTip(s, i) {
  const C = columnCells(s),
    q = C.cells[i];
  if (!q) return null;
  const k = up(s),
    A = digs(Math.round(s.a * k)),
    B = digs(Math.round(s.b * k)),
    top = (c) => {
      const w = C.cells.find((z) => z.t === 'swap' && z.c === c);
      return w ? +w.v : A[c] || 0;
    },
    car = C.cells.find((z) => z.t === 'carry' && z.c === q.c),
    seat = k > 1 ? 'this' : `the ${COL[q.c] || 'next'}`;
  let t;
  if (s.op === '/') {
    const n = i % 3,
      d = s.b,
      dn = +C.cells[i - n + 1].v + +C.cells[i - n + 2].v; // the piece he is dividing right now
    t = [
      `How many ${d}s fit in ${dn}? Write it on top. No room for one? Then write 0.`,
      `Multiply back. ${C.cells[i - 1]?.v} times ${d}. Write it under the ${dn}.`,
      `Now take away. ${dn} minus ${C.cells[i - 1]?.v}. What is left?`,
    ][n];
  } else if (q.t === 'carry')
    t =
      s.op === '+'
        ? 'That column made ten or more. The new ten goes on top of the next column.'
        : 'How many tens did that make? Write them small, on top of the next column.';
  else if (q.t === 'swap')
    t = top(q.c) > (A[q.c] || 0) ? 'Not enough on top here. It gets ten more from the next place.' : 'This place gave one away. So write one less.';
  else if (C.sum2 && q.r >= C.sum2) t = 'Now add up all the rows. Do the column on the right first.';
  else if (s.op === 'x' && s.partial) t = `This row is just ${C.notes[q.r - 2].replace('×', 'times')}. Count the zeros too.`;
  else if (s.op === 'x' && C.sum2)
    t = q.r === 2 ? `The first row is ${s.a} times ${B[0]}.` : `This row is ${s.a} times ${B[q.r - 2]} tens. So it starts with a zero.`;
  else if (s.op === 'x')
    t =
      q.c < A.length
        ? `${A[q.c]} times ${s.b}${car ? `, then add the little ${car.v} on top` : ''}. Write just the last digit here.`
        : 'The last tens go right here in front.';
  else if (s.op === '+')
    t =
      q.c >= Math.max(A.length, B.length)
        ? 'Ten or more in the last column? The new one goes right here in front.'
        : `Look at ${seat} column. ${A[q.c] || 0} and ${B[q.c] || 0}${car ? ', and the little 1 on top' : ''}. Write only the last digit down here.`;
  else t = `Look at ${seat} column. ${top(q.c)} take away ${B[q.c] || 0}.`;
  return slip('this-box', null, t, upTo(s, i));
}

// The wrong sums children really write. v is what to look for (null: any digit), show is the whole wrong sum, for Blip.
export function columnSlips(s) {
  const C = columnCells(s).cells,
    k = up(s),
    A = digs(Math.round(s.a * k)),
    B = digs(Math.round(s.b * k)),
    out = [],
    add = (why, f, say) => {
      // f gives a wrong digit for a result box, null when that box is as it should be, NaN when he would leave it empty
      const wrong = C.map((q, i) => {
        const d = q.t === 'carry' || q.t === 'swap' ? NaN : (f(q, i) ?? +q.v);
        return Number.isNaN(d) ? null : d;
      });
      if (wrong.every((v, i) => v == null || v === +C[i].v)) return;
      // with these mistakes he never trades, so the little boxes on top stay empty
      const plain = ['small-from-big', 'subtracted', 'added'].includes(why);
      const first = C.findIndex((q, i) => wrong[i] != null && wrong[i] !== +q.v);
      out.push({
        ...slip(why, { fill: wrong }, say, upTo(s, first)),
        show: wrong.map((v, i) => (v == null && /carry|swap/.test(C[i].t) && !plain ? +C[i].v : v)),
      });
    },
    n = A.length;
  if (s.op === '+') {
    const last = Math.max(A.length, B.length);
    add(
      'forgot-ten',
      (q) => (q.c >= last ? 0 : ((A[q.c] || 0) + (B[q.c] || 0)) % 10),
      'You wrote the little one on top, but it did not get counted. Add it to that column too!',
    );
    add(
      'subtracted',
      (q) => (q.c >= last ? NaN : Math.abs((A[q.c] || 0) - (B[q.c] || 0))),
      'You took away. Look at the sign: this time they go together.',
    );
  }
  if (s.op === '-') {
    add(
      'small-from-big',
      (q) => (q.c < n ? Math.abs((A[q.c] || 0) - (B[q.c] || 0)) : null),
      'You took the small digit from the big one, but the bigger one is at the bottom. Open the next place first!',
    );
    const top = (c) => +(C.find((z) => z.t === 'swap' && z.c === c)?.v ?? A[c] ?? 0);
    // the next place was opened, but it still counts as if nobody took from it
    const short = A.map((d, c) => d < (B[c] || 0)),
      f = (q) =>
        q.c < n && short[q.c - 1]
          ? short[q.c]
            ? (A[q.c] + 10 - (B[q.c] || 0)) % 10
            : A[q.c] - (B[q.c] || 0)
          : q.c < n
            ? (top(q.c) - (B[q.c] || 0)) % 10
            : null;
    add('kept-ten', f, 'You opened the next place, so it has one less now. Use the little new number on top.');
    add('added', (q) => (q.c < n ? ((A[q.c] || 0) + (B[q.c] || 0)) % 10 : null), 'You put them together. Look at the sign: this time some go away.');
  }
  if (s.op === 'x' && B.length === 1 && !s.partial) {
    const b = B[0];
    add(
      'forgot-ten',
      (q) => (q.c < n ? (A[q.c] * b) % 10 : Math.floor((A[n - 1] * b) / 10)),
      'Multiply first, then add the little number on top. It got left out!',
    );
  }
  if (s.op === 'x' && B.length === 2 && !s.partial) {
    const r1 = digs(s.a * B[0]),
      r2 = digs(s.a * B[1]),
      sum = digs(s.a * B[0] + s.a * B[1]);
    add(
      'wrong-place',
      (q) => (q.r === 2 ? r1 : q.r === 3 ? r2 : sum)[q.c] ?? NaN,
      'The second row is tens, so it starts with a zero. Put the zero first, then multiply.',
    );
  }
  if (s.op === 'x' && s.partial) {
    const N = columnCells(s).notes.map((t) => t.split(' × ').reduce((a, v) => a * +String(+v).replace(/0+$/, ''), 1)),
      sum = digs(N.reduce((a, b) => a + b, 0)),
      R = 2 + N.length;
    add(
      'digit-only',
      (q) => (q.r >= R ? sum : digs(N[q.r - 2]))[q.c] ?? NaN,
      'Those are tens, not ones. Count the zeros in the little sum next to the row.',
    );
  }
  if (s.op === '/') {
    const k0 = +C[0].v,
      cur = +C[1].v + +C[2].v;
    if (k0 > 1) {
      const part = [k0 - 1, (k0 - 1) * s.b, cur - (k0 - 1) * s.b];
      out.push({
        ...slip(
          'one-group-less',
          { fill: C.map((_, i) => (i ? null : part[0])) },
          `One more ${s.b} fits in there! What is left must be smaller than ${s.b}.`,
          upTo(s, 0),
        ),
        show: C.map((q, i) => (i < 3 ? part[i] : null)),
      });
      if (String(part[2]).length > C[2].w) out.at(-1).show = C.map((q, i) => (i < 2 ? part[i] : null));
    }
    if (k0 < 9 && (k0 + 1) * s.b < 100)
      out.push({
        ...slip(
          'one-group-more',
          { fill: C.map((_, i) => (i ? null : k0 + 1)) },
          `${k0 + 1} times ${s.b} is ${(k0 + 1) * s.b}. That is too much for ${cur}.`,
          upTo(s, 0),
        ),
        show: C.map((q, i) => (i ? null : k0 + 1)),
      });
  }
  return out;
}
