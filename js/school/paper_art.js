// paper_art.js: everything that is drawn for paper. Black ink only: colours become white and soft grey, so it prints cheaply and can be coloured in.
import { still, mathHtml } from './boards.js';
import { esc, INK, ONE, TEN, HUN, THO, PINK, TEAL, SUN } from './boards/kit.js';
import { THINGS, thing } from './boards/things.js';

// ---------- colours to ink ----------
const TONE = {
  [TEN]: '#c6c6c6',
  [ONE]: '#ececec',
  [HUN]: '#d9d9d9',
  [THO]: '#bdbdbd',
  [PINK]: '#e2e2e2',
  [TEAL]: '#d0d0d0',
  [SUN]: '#efefef',
  '#ff5a5f': '#c9c9c9',
  '#ffb347': '#cccccc',
};
const TOYS = new Set(
  Object.values(THINGS)
    .join('')
    .match(/#[0-9a-f]{6}/gi)
    .map((c) => c.toLowerCase()),
); // a frog stays white, so he can colour it green
const light = (h) => 0.299 * parseInt(h.slice(1, 3), 16) + 0.587 * parseInt(h.slice(3, 5), 16) + 0.114 * parseInt(h.slice(5, 7), 16);
const six = (h) => (h.length === 4 ? '#' + [...h.slice(1)].map((c) => c + c).join('') : h).toLowerCase();
function fillTone(c) {
  const h = six(c);
  if (h === INK) return '#111';
  if (TONE[h]) return TONE[h];
  const v = light(h);
  if (TOYS.has(h)) return v < 75 ? '#444' : '#fff';
  return v > 214 ? '#fff' : v > 120 ? '#e6e6e6' : v > 60 ? '#c4c4c4' : '#222';
}
const lineTone = (c) => {
  const h = six(c),
    v = light(h);
  return h === INK || v < 60 ? '#111' : v > 190 ? '#b4b4b4' : '#555';
};
export const ink = (svg) =>
  svg
    .replace(/(<rect [^>]*?)fill="#1c2340"/gi, '$1fill="#ffffff" stroke="#1c2340" stroke-width="3"')
    .replace(/fill="rgba\((\d+),(\d+),(\d+),([\d.]+)\)"/g, (_, r, g, b, a) =>
      r + g + b === '255255255' ? 'fill="none"' : `fill="rgba(0,0,0,${(a * 0.38).toFixed(2)})"`,
    )
    .replace(/<text ([^>]*?)fill="#[0-9a-f]{3,6}"/gi, '<text $1fill="#111"')
    .replace(/(?<!<text [^>]*)fill="(#[0-9a-f]{3,6})"/gi, (m, c) => `fill="${fillTone(c)}"`)
    .replace(/<text ([^>]*?)stroke="#[0-9a-f]{3,6}"/gi, '<text $1stroke="white"') // the clear edge around a label stays clear
    .replace(/stroke="(#[0-9a-f]{3,6})"/gi, (_, c) => `stroke="${lineTone(c)}"`)
    .replace(/ class="[^"]*"/g, '');
// A board as a printed picture. k: inches for one step of the drawing. The page crops it later, when it can be measured (see fitPictures).
// Grass and table lines only muddle a count on paper, so scenes stay on the screen.
// A tiny head and a tiny name on every coin do not print: on paper the name fills the coin.
const COINS = { PENNY: 21, NICKEL: 20, DIME: 24, QUARTER: 19, HALF: 27 };
const named = (svg) =>
  svg.replace(
    /<path [^>]*?(?:\/>|><\/path>)\s*<text [^>]*>(PENNY|NICKEL|DIME|QUARTER|HALF)<\/text>/g,
    (_, n) => `<text x="0" y="5" font-size="${COINS[n]}" text-anchor="middle" fill="#111" font-family="var(--big)">${n}</text>`,
  );
const calm = (b) => (b.k === 'pic' && b.scene ? { ...b, scene: 'none' } : b);
export const picture = (spec, o = {}) =>
  `<span class="pic" data-k="${o.k || 0.0064}"${o.max ? ` data-max="${o.max}"` : ''}${o.high ? ` data-high="${o.high}"` : ''}>${ink(spec.k === 'coins' ? named(still(spec)) : still(calm(spec)))}</span>`;
export const drawing = (svg, w, h, inches) =>
  `<span class="pic" style="width:${inches}in;height:${(inches * h) / w}in"><svg viewBox="0 0 ${w} ${h}" width="100%" height="100%">${svg}</svg></span>`;
// Cuts the empty edges off and gives every picture its real size. Needs a browser, because only that knows how big a drawing is.
const roomIn = (e) => (e.parentElement?.classList.contains('in') && e.parentElement.clientWidth / 96) || 99; // never wider than its own column
// The smallest letters of a drawing, in its own steps. A picture may grow a bit until they can be read.
function smallest(s) {
  const one = s.getScreenCTM().a;
  return Math.min(
    60,
    ...[...s.querySelectorAll('text')]
      .filter((t) => t.textContent.trim())
      .map((t) => (parseFloat(getComputedStyle(t).fontSize) * Math.abs(t.getScreenCTM().a || one)) / one),
  );
}
export function fitPictures(root) {
  for (const e of root.querySelectorAll('.pic[data-k]')) {
    const s = e.querySelector('svg'),
      g = [...s.children];
    if (!s || !g.length) continue;
    let x0 = 1e9,
      y0 = 1e9,
      x1 = -1e9,
      y1 = -1e9;
    const m = s.getScreenCTM().inverse();
    for (const q of g) {
      const b = q.getBBox(),
        c = m.multiply(q.getScreenCTM());
      if (!b.width && !b.height) continue;
      for (const [x, y] of [
        [b.x, b.y],
        [b.x + b.width, b.y],
        [b.x, b.y + b.height],
        [b.x + b.width, b.y + b.height],
      ]) {
        const X = c.a * x + c.c * y + c.e,
          Y = c.b * x + c.d * y + c.f;
        x0 = Math.min(x0, X);
        x1 = Math.max(x1, X);
        y0 = Math.min(y0, Y);
        y1 = Math.max(y1, Y);
      }
    }
    if (x0 > x1) continue;
    x0 -= 5;
    y0 -= 5;
    x1 += 5;
    y1 += 5;
    const w = x1 - x0,
      h = y1 - y0,
      room = Math.min(+(e.dataset.max || 3.3), roomIn(e)),
      high = +(e.dataset.high || 3.2),
      k = Math.min(Math.max(+e.dataset.k, 0.1 / smallest(s)), room / w, high / h, Math.max(+e.dataset.k * 1.8, 0.0066));
    s.setAttribute('viewBox', [x0, y0, w, h].map((v) => v.toFixed(1)).join(' '));
    e.style.width = `${(w * k).toFixed(3)}in`;
    e.style.height = `${(h * k).toFixed(3)}in`;
    e.dataset.scale = k.toFixed(5);
    e.removeAttribute('data-k');
  }
}

// ---------- the Professor, Blip and friends, as line drawings ----------
const L = 'fill="none" stroke="#111" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"',
  W = L.replace('"none"', '"#fff"'),
  B = 'fill="#111"';
const FACES = {
  prof: `<path d="M34 26Q18 20 18 4Q32 6 42 20" ${W}/><path d="M86 26Q102 20 102 4Q88 6 78 20" ${W}/><path d="M22 48Q8 44 6 58Q10 68 22 64M98 48Q112 44 114 58Q110 68 98 64" ${W}/><rect x="22" y="18"
    width="76" height="70" rx="25" ${W}/><path d="M50 18q1-9 8-11q0 7 5 9q5-7 11-6" ${L}/>
    <circle cx="44" cy="47" r="15" ${W}/><circle cx="76" cy="47" r="15" ${W}/><path d="M59 46q1-2 2 0M29 44l-6-3M91 44l6-3" ${L}/><circle cx="47" cy="49" r="4.500" ${B}/><circle cx="73" cy="49"
      r="4.500" ${B}/><path d="M40 71q20 14 40 0" ${L}/><path d="M46 74v-8h7v10M74 74v-8h-7v10" ${W}/><path d="M60 101l-19-10v20zM60 101l19-10v20z" ${W}/><circle cx="60" cy="101" r="5" ${B}/>`,
  blip: `<path d="M44 30L38 12M76 30L82 12" ${L}/><circle cx="37" cy="10" r="5" ${B}/><circle cx="83" cy="10" r="5" ${B}/><rect x="25" y="28" width="70" height="66" rx="28" ${W}/><circle cx="46"
    cy="50" r="11" ${W}/><circle cx="74" cy="50" r="11" ${W}/><circle cx="49" cy="52" r="4.500" ${B}/><circle cx="71" cy="52" r="4.500" ${B}/>
    <path d="M40 70h40q-2 16-20 16t-20-16z" ${W}/><path d="M50 70v7h8v-7M64 70v6h7v-6" ${W}/><path d="M25 66q-14 4-16 16M95 66q14 4 16 16M46 94v10h-9M74 94v10h9" ${L}/>`,
  burp: `<path d="M24 82c-20 0-20-26-2-28-4-22 26-30 36-14 10-14 38-6 32 14 20 0 20 28 0 28z" ${W}/><path d="M38 96l-8 12M60 96v14M82 96l8 12" ${L}/><text x="59" y="70" font-size="23"
    text-anchor="middle" font-family="var(--big)" fill="#111">BURP</text>`,
  whale: `<g transform="translate(60 62) scale(2.700)">${ink(thing('whale', 40))}</g>`,
  frog: `<g transform="translate(60 62) scale(2.500)">${ink(thing('frog', 40))}</g>`,
  slime: `<g transform="translate(60 62) scale(2.600)">${ink(thing('slime', 40))}</g>`,
};
export const face = (who, size = 0.8) =>
  `<svg class="face" viewBox="0 0 120 116" style="width:${size}in;height:${size}in" aria-hidden="true">${FACES[who] || FACES.prof}</svg>`;

// ---------- writing numbers ----------
// Every digit as the way a pencil goes, in a box 60 wide and 90 tall. Two strokes are split by a |.
const PEN = [
  'M30 2C11 2 4 24 4 45S11 88 30 88 56 66 56 45 49 2 30 2',
  'M30 2V88',
  'M6 22C8 7 20 2 31 2 47 2 54 13 54 25 54 46 20 64 5 88H57',
  'M8 11C14 4 22 2 30 2 45 2 52 11 52 22 52 34 42 42 27 42 45 42 56 51 56 65 56 80 45 88 30 88 18 88 9 84 4 75',
  'M14 2L6 52H57|M43 22V88',
  'M12 2L8 41C15 35 24 32 32 32 48 32 56 44 56 59 56 78 44 88 28 88 17 88 9 83 4 75|M12 2H52',
  'M47 4C22 13 6 38 6 63 6 79 16 88 30 88 44 88 54 78 54 64 54 50 44 42 31 42 19 42 9 50 6 63',
  'M4 2H56L22 88',
  'M50 17C48 6 40 2 30 2 18 2 10 10 10 21 10 43 52 42 52 66 52 80 42 88 30 88 18 88 8 80 8 66 8 43 50 42 50 17',
  'M54 24C54 10 44 2 30 2 16 2 6 12 6 26 6 40 16 48 29 48 43 48 54 38 54 24V88',
];
const START = [
  [30, 2],
  [30, 2],
  [6, 22],
  [8, 11],
  [14, 2],
  [12, 2],
  [47, 4],
  [4, 2],
  [50, 17],
  [54, 24],
];
const wideOf = (n) => String(n).length * 68 - 8;
function penned(n, x, how) {
  return [...String(n)]
    .map((d, i) => {
      const at = `translate(${x + i * 68} 14)`,
        p = PEN[d]
          .split('|')
          .map((q) => `<path d="${q}"/>`)
          .join('');
      if (how === 'solid')
        return `<g transform="${at}" fill="none" stroke="#111" stroke-width="8" stroke-linecap="round" stroke-linejoin="round">${p}</g><g transform="${at}"><circle cx="${START[d][0]}"
          cy="${START[d][1]}" r="7" fill="#fff" stroke="#111" stroke-width="3"/></g>`;
      return `<g transform="${at}" fill="none" stroke="#8a8a8a" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="0.500 11">${p}</g><circle
        cx="${x + i * 68 + START[d][0]}" cy="${14 + START[d][1]}" r="4.500" fill="#777"/>`;
    })
    .join('');
}
const RULES = (w) =>
  `<path d="M0 14H${w}M0 104H${w}" stroke="#777" stroke-width="2"/><path d="M0 59H${w}" stroke="#999" stroke-width="2" stroke-dasharray="10 9"/>`;
// One line to practice a number: the model with its starting dot, dotted ones to trace, then room to write alone.
export function traceRow(n, inches = 7.3, tall = 0.72, dotted = 3) {
  const w = (inches / tall) * 118,
    step = wideOf(n) + 46;
  let x = 14,
    h = penned(n, x, 'solid');
  for (let i = 0; i < dotted; i++) {
    x += step;
    h += penned(n, x, 'dots');
  }
  return drawing(RULES(w) + h, w, 118, inches);
}
export const writingLine = (tall = 0.42) => `<i class="wline" style="height:${tall}in"></i>`;

// ---------- a clock without hands, and other blanks ----------
const spot = (a, r) => [100 + r * Math.sin(a), 100 - r * Math.cos(a)].map((v) => v.toFixed(1));
export function clockFace(o = {}) {
  let t = `<circle cx="100" cy="100" r="96" fill="#fff" stroke="#111" stroke-width="4"/><circle cx="100" cy="100" r="3.500" fill="#111"/>`;
  for (let i = 0; i < 60; i++) {
    const [x, y] = spot((i * Math.PI) / 30, 94),
      [u, v] = spot((i * Math.PI) / 30, i % 5 ? 89 : 85);
    t += `<path d="M${x} ${y}L${u} ${v}" stroke="#111" stroke-width="${i % 5 ? 1 : 2.6}"/>`;
  }
  for (let i = 1; i <= 12; i++) {
    const [x, y] = spot((i * Math.PI) / 6, 72);
    t += `<text x="${x}" y="${+y + 7}" font-size="20" text-anchor="middle" font-family="var(--big)">${i}</text>`;
  }
  if (o.h) {
    const hand = (a, r, w) => {
      const [x, y] = spot(a, r);
      return `<path d="M100 100L${x} ${y}" stroke="#111" stroke-width="${w}" stroke-linecap="round"/>`;
    };
    t += hand(((o.h % 12) * 30 + o.m / 2) * (Math.PI / 180), 44, 7) + hand((o.m * Math.PI) / 30, 66, 4);
  }
  return t;
}
export const emptyClock = (inches = 1.7) => drawing(clockFace(), 200, 200, inches);
// Squares to draw on.
export function squares(cols, rows, inches) {
  let d = '';
  for (let i = 0; i <= cols; i++) d += `M${i * 10} 0V${rows * 10}`;
  for (let j = 0; j <= rows; j++) d += `M0 ${j * 10}H${cols * 10}`;
  return drawing(`<path d="${d}" stroke="#aaa" stroke-width=".5" fill="none"/>`, cols * 10, rows * 10, inches);
}

// Squared paper, 12 squares wide, with a stacked sum or a division already written in it. Without nums it is empty.
const SQ = 0.26; // inches
export function squaredSum({ op, nums = [], rows, cols = 12 }) {
  const S = 20,
    put = (t, c, r) =>
      `<text x="${(c + 0.5) * S}" y="${(r + 0.8) * S}" font-size="17" text-anchor="middle" fill="#111" font-family="var(--big)">${t}</text>`,
    digits = (v, end, r) =>
      [...String(v)]
        .reverse()
        .map((d, i) => put(d, end - i, r))
        .join('');
  let d = '',
    ink = '';
  for (let i = 0; i <= cols; i++) d += `M${i * S} 0V${rows * S}`;
  for (let j = 0; j <= rows; j++) d += `M0 ${j * S}H${cols * S}`;
  if (op === '÷') {
    const [a, b] = nums.map(String),
      at = b.length + 1; // the first square of the big number
    ink = digits(b, b.length - 1, 1) + digits(a, at + a.length - 1, 1);
    ink += `<path d="M${(at - 0.35) * S} ${2 * S}q${0.34 * S} ${-0.5 * S} 0 ${-S}H${(at + a.length + 0.3) * S}" fill="none" stroke="#111" stroke-width="2.4"/>`;
  } else if (nums.length) {
    const wide = Math.max(...nums.map((v) => String(v).length)),
      end = op === '×' ? Math.max(wide + 2, 8) : wide + 2,
      last = nums.length; // row 0 stays free for the trades
    ink = nums.map((v, i) => digits(v, end, i + 1)).join('') + put(op, end - wide - 1, last);
    ink += `<path d="M${(end - wide - 1.6) * S} ${(last + 1) * S}H${(end + 1.3) * S}" stroke="#111" stroke-width="2.6"/>`;
  }
  return drawing(`<path d="${d}" stroke="#b9b9b9" stroke-width=".7" fill="none"/>${ink}`, cols * S, rows * S, cols * SQ);
}

// ---------- words with sums in them ----------
const BLANK = '<u class="p-gap"></u>';
// "38 + 27 = ?" gets a line to write on, 3/4 is stacked, □ is a box.
export const line = (t) =>
  String(t)
    .split(' ')
    .map((w) => (/^[?],?$/.test(w) ? w.replace('?', BLANK) : mathHtml(w)))
    .join(' ');
export { esc, BLANK };
