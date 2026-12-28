// kit.js: the pencil box every board draws with. Colours, food blocks, text that knows its own width.
export const INK = '#1c2340',
  PAPER = '#fffaf0',
  LINE = '#c9d3e6',
  SOFT = '#eef2fb',
  WHITE = '#ffffff',
  RED = '#ff4b5f',
  GREEN = '#22a75a';
export const ONE = '#3aa0ff',
  TEN = '#ffa321',
  HUN = '#35c46f',
  THO = '#9a6bff',
  PINK = '#ff7ab8',
  TEAL = '#1fc2b8',
  SUN = '#ffc628';
export const COLORS = {
  blue: ONE,
  orange: TEN,
  green: HUN,
  grape: THO,
  pink: PINK,
  teal: TEAL,
  yellow: SUN,
  red: '#ff5a5f',
  white: WHITE,
  grey: '#c3cbdc',
  brown: '#b9793f',
};
export const CYCLE = [TEN, ONE, HUN, PINK, THO, TEAL, SUN, '#ff5a5f'];
export const col = (c, i = 0) => COLORS[c] || (/^#[0-9a-f]{6}$/i.test(c || '') ? c : CYCLE[i % CYCLE.length]);

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const isInt = (v, a = -Infinity, b = Infinity) => Number.isInteger(v) && v >= a && v <= b;
export const isNum = (v, a = -Infinity, b = Infinity) => typeof v === 'number' && Number.isFinite(v) && v >= a && v <= b;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const span = (n, f) => Array.from({ length: Math.max(0, n) }, (_, i) => f(i));
export const round = (v, p = 1e6) => Math.round(v * p) / p;
export const commas = (n) => {
  const [a, b] = String(n).split('.');
  return a.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (b != null ? '.' + b : '');
};
export const shade = (hex, k) =>
  '#' +
  [1, 3, 5]
    .map((i) => {
      const v = parseInt(hex.slice(i, i + 2), 16);
      return Math.round(clamp(k < 0 ? v * (1 + k) : v + (255 - v) * k, 0, 255))
        .toString(16)
        .padStart(2, '0');
    })
    .join('');

// Width of every letter in Lilita One, in hundredths of the font size (from space to ~).
const W = [
  19, 29, 46, 83, 53, 80, 67, 30, 43, 42, 56, 60, 30, 52, 23, 57, 64, 41, 52, 53, 60, 52, 57, 50, 57, 56, 28, 28, 48, 58, 45, 58, 87, 65, 59, 56, 62,
  49, 47, 62, 64, 43, 46, 62, 43, 91, 65, 70, 57, 71, 59, 53, 50, 63, 66, 95, 68, 61, 56, 38, 59, 38, 69, 64, 35, 52, 52, 42, 56, 49, 37, 52, 50, 27,
  27, 53, 27, 79, 55, 51, 55, 51, 40, 45, 37, 54, 52, 75, 56, 54, 45, 36, 63, 36, 46,
];
const chW = (c) => W[c.charCodeAt(0) - 32] ?? 61;
export const plainW = (t, s = 28) => ([...String(t)].reduce((a, c) => a + chW(c), 0) * s) / 100;

const FR = /^(\d+|\?|□)\/(\d+|\?|□)([.,!?]?)$/;
const EX = /^([(\[]*[\d.,]+)\^(\d+|\?|□)([)\].,!?]*)$/;
// Splits "2 3/4 + ? = 5" into words, with fractions as [top, bottom]. 10^3 is a ten with a small raised 3.
export const words = (t) =>
  String(t)
    .split(' ')
    .filter(Boolean)
    .map((w) => {
      const m = FR.exec(w),
        e = EX.exec(w);
      return m ? { f: [m[1], m[2]], end: m[3] } : e ? { t: w, base: e[1], up: e[2], end: e[3] } : { t: w };
    });
const wordW = (w, s) =>
  w.f
    ? Math.max(plainW(w.f[0], s * 0.72), plainW(w.f[1], s * 0.72)) + s * 0.18 + plainW(w.end, s)
    : w.up
      ? plainW(w.base, s) + plainW(w.up, s * 0.62) + s * 0.05 + plainW(w.end, s)
      : w.t === '□' || w.t === '_'
        ? s * 1.05
        : plainW(w.t, s);
export const textW = (t, s = 28) => {
  const l = words(t);
  return l.reduce((a, w) => a + wordW(w, s), 0) + Math.max(0, l.length - 1) * s * 0.24;
};
const raw = (x, y, t, s, c, o) =>
  `<text x="${round(x, 100)}" y="${round(y + s * 0.36, 100)}" font-size="${round(s, 100)}" fill="${c}" text-anchor="middle"${o.halo ? ` stroke="${o.halo}" stroke-width="${s * 0.26}" stroke-linejoin="round" paint-order="stroke"` : ''}>${esc(t)}</text>`;
export const fracT = (x, y, n, d, s = 28, c = INK, o = {}) => {
  const k = s * 0.72,
    w = Math.max(plainW(n, k), plainW(d, k)) + s * 0.16;
  return (
    raw(x, y - k * 0.56, n, k, c, o) +
    raw(x, y + k * 0.58, d, k, c, o) +
    `<rect x="${round(x - w / 2, 100)}" y="${round(y - s * 0.045, 100)}" width="${round(w, 100)}" height="${round(s * 0.09, 100)}" rx="2" fill="${c}"/>`
  );
};
// 10 with a small 3 up in the corner.
const raised = (x, y, q, s, c, o) => {
  const a = plainW(q.base, s),
    b = plainW(q.up, s * 0.62);
  return (
    raw(x + a / 2, y, q.base, s, c, o) +
    raw(x + a + s * 0.05 + b / 2, y - s * 0.3, q.up, s * 0.62, c, o) +
    (q.end ? raw(x + a + s * 0.05 + b + plainW(q.end, s) / 2, y, q.end, s, c, o) : '')
  );
};
// Text with stacked fractions. x is the middle unless a is 'start' or 'end'. o.max squeezes it to fit.
export function txt(x, y, t, o = {}) {
  let s = o.s || 28;
  const c = o.c || INK,
    w0 = textW(t, s);
  if (o.max && w0 > o.max) s = Math.max(9, (s * o.max) / w0);
  const w = textW(t, s),
    x0 = o.a === 'start' ? x : o.a === 'end' ? x - w : x - w / 2,
    l = words(t);
  let at = x0,
    h = '';
  for (const q of l) {
    const ww = wordW(q, s),
      fw = q.f ? ww - plainW(q.end, s) : 0;
    h += q.f
      ? fracT(at + fw / 2, y, q.f[0], q.f[1], s, c, o) + (q.end ? raw(at + fw + plainW(q.end, s) / 2, y, q.end, s, c, o) : '')
      : q.up
        ? raised(at, y, q, s, c, o)
        : q.t === '□' || q.t === '_'
          ? `<rect x="${at + 2}" y="${y - s * 0.55}" width="${s * 0.96}" height="${s * 1.1}" rx="${s * 0.2}" fill="#fff" stroke="${c}" stroke-width="${s * 0.09}" stroke-dasharray="${s * 0.2} ${s * 0.14}"/>`
          : raw(at + ww / 2, y, q.t, s, c, o);
    at += ww + s * 0.24;
  }
  return h;
}
// The same words for normal page elements.
export const mathHtml = (t) =>
  words(t)
    .map((w) =>
      w.f
        ? `<span class="fr"><i>${esc(w.f[0])}</i><i>${esc(w.f[1])}</i></span>${esc(w.end)}`
        : w.up
          ? `${esc(w.base)}<sup class="ex">${esc(w.up)}</sup>${esc(w.end)}`
          : w.t === '□' || w.t === '_'
            ? '<span class="bx"></span>'
            : esc(w.t),
    )
    .join(' ');

// ---------- shapes in one style: thick ink outline, light top, dark bottom ----------
export const rect = (x, y, w, h, r, f, o = {}) =>
  `<rect x="${round(x, 100)}" y="${round(y, 100)}" width="${round(w, 100)}" height="${round(h, 100)}" rx="${r}" fill="${f}"${o.st === 0 ? '' : ` stroke="${o.sc || INK}" stroke-width="${o.st || 3.5}"`}${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}${o.op != null ? ` opacity="${o.op}"` : ''}/>`;
export const line = (x1, y1, x2, y2, o = {}) =>
  `<path d="M${round(x1, 100)} ${round(y1, 100)}L${round(x2, 100)} ${round(y2, 100)}" stroke="${o.c || INK}" stroke-width="${o.w || 3.5}" stroke-linecap="round" fill="none"${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}${o.op != null ? ` opacity="${o.op}"` : ''}/>`;
export const circle = (x, y, r, f, o = {}) =>
  `<circle cx="${round(x, 100)}" cy="${round(y, 100)}" r="${round(r, 100)}" fill="${f}"${o.st === 0 ? '' : ` stroke="${o.sc || INK}" stroke-width="${o.st || 3.5}"`}${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}/>`;
export const path = (d, f = 'none', o = {}) =>
  `<path d="${d}" fill="${f}"${o.st === 0 ? '' : ` stroke="${o.sc || INK}" stroke-width="${o.st || 3.5}" stroke-linejoin="round" stroke-linecap="round"`}${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}${o.op != null ? ` opacity="${o.op}"` : ''}/>`;
// One food block, centred on 0,0.
export const cube = (s, c, o = {}) => {
  const h = s / 2,
    r = s * 0.2,
    st = o.st ?? Math.max(2, s * 0.1);
  return `<rect x="${-h}" y="${-h}" width="${s}" height="${s}" rx="${r}" fill="${shade(c, -0.22)}" stroke="${INK}" stroke-width="${st}"/><rect x="${-h + st / 2}" y="${-h + st / 2}" width="${s - st}" height="${s * 0.78 - st / 2}" rx="${r * 0.8}" fill="${c}"/><rect x="${-h + s * 0.2}" y="${-h + s * 0.17}" width="${s * 0.34}" height="${s * 0.13}" rx="${s * 0.06}" fill="#fff" opacity=".65"/>`;
};
// A stick of ten, standing up. Centred on 0,0. u is the size of one cube.
export const stick = (u, c, o = {}) => {
  const h = u * 10,
    st = o.st ?? Math.max(2, u * 0.16);
  return `<rect x="${-u / 2}" y="${-h / 2}" width="${u}" height="${h}" rx="${u * 0.28}" fill="${c}" stroke="${INK}" stroke-width="${st}"/><rect x="${u * 0.16}" y="${-h / 2 + st / 2}" width="${u * 0.34 - st / 2}" height="${h - st}" rx="${u * 0.14}" fill="${shade(c, -0.2)}"/><path d="${span(9, (i) => `M${-u / 2 + st / 2} ${round(-h / 2 + u * (i + 1), 100)}h${round(u - st, 100)}`).join('')}" stroke="${INK}" stroke-width="${st * 0.55}" opacity=".5"/><rect x="${-u * 0.3}" y="${-h / 2 + u * 0.25}" width="${u * 0.17}" height="${u * 1.2}" rx="${u * 0.08}" fill="#fff" opacity=".7"/>`;
};
// A flat of one hundred. Centred on 0,0.
export const flat = (u, c, o = {}) => {
  const h = u * 10,
    st = o.st ?? Math.max(2.5, u * 0.2);
  return `<rect x="${-h / 2}" y="${-h / 2}" width="${h}" height="${h}" rx="${u * 0.45}" fill="${c}" stroke="${INK}" stroke-width="${st}"/><path d="${span(9, (i) => `M${round(-h / 2 + u * (i + 1), 100)} ${-h / 2 + st / 2}v${h - st}M${-h / 2 + st / 2} ${round(-h / 2 + u * (i + 1), 100)}h${h - st}`).join('')}" stroke="${INK}" stroke-width="${st * 0.4}" opacity=".4"/><rect x="${-h / 2 + u * 0.4}" y="${-h / 2 + u * 0.4}" width="${u * 2.4}" height="${u * 0.32}" rx="${u * 0.15}" fill="#fff" opacity=".7"/>`;
};
// A big cube of one thousand. Centred on 0,0.
export const kilo = (u, c) => {
  const a = u * 8,
    d = u * 2.6,
    x = -(a + d) / 2,
    y = -(a + d) / 2 + d,
    st = Math.max(2.5, u * 0.2);
  return (
    path(`M${x} ${y}l${d} ${-d}h${a}v${a}l${-d} ${d}h${-a}z`, c, { st }) +
    path(`M${x + a} ${y}l${d} ${-d}v${a}l${-d} ${d}z`, shade(c, -0.25), { st }) +
    path(`M${x} ${y}l${d} ${-d}h${a}l${-d} ${d}z`, shade(c, 0.35), { st }) +
    `<path d="${span(9, (i) => `M${x + (a * (i + 1)) / 10} ${y + 2}v${a - 4}M${x + 2} ${y + (a * (i + 1)) / 10}h${a - 4}`).join('')}" stroke="${INK}" stroke-width="${st * 0.35}" opacity=".35"/>`
  );
};
// A round button inside a board, like +10. Centred on 0,0.
export const knob = (t, c, o = {}) => {
  const w = o.w || 84,
    h = o.h || 60,
    s = o.s || 26;
  return `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="17" fill="${shade(c, -0.35)}"/><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h - 7}" rx="17" fill="${c}"/>${o.svg || txt(0, -3, t, { s, c: o.c || INK, max: w - 14 })}`;
};
export const tick = (x, y, s = 1, c = GREEN) =>
  `<path d="M${x - 9 * s} ${y}l${6 * s} ${7 * s} ${12 * s} ${-14 * s}" stroke="${c}" stroke-width="${5 * s}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
export const cross = (x, y, s = 10, c = RED) =>
  `<path d="M${x - s} ${y - s}L${x + s} ${y + s}M${x + s} ${y - s}L${x - s} ${y + s}" stroke="${c}" stroke-width="${Math.max(4, s * 0.45)}" stroke-linecap="round"/>`;
// A box waiting for a typed number. w is its width; v what is typed; on when it is the one being filled.
export const blank = (v, w, h, on, o = {}) =>
  `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="${Math.min(14, h * 0.25)}" fill="${on ? '#fff6d6' : '#fff'}" stroke="${on ? '#d98a00' : '#8fa0c4'}" stroke-width="${on ? 5 : 3.5}"${v ? '' : ' stroke-dasharray="9 7"'}/>${v ? txt(0, 0, v, { s: o.s || h * 0.72, max: w - 8, c: o.c || '#1463b8' }) : on ? `<rect class="caret" x="-2" y="${-h * 0.28}" width="4" height="${h * 0.56}" rx="2" fill="#d98a00"/>` : o.hint ? txt(0, 0, '?', { s: h * 0.6, c: '#8fa0c4' }) : ''}`;

// ---------- keeping score of what is wrong with a spec ----------
export const kinds = {};
export const kind = (k, def) => {
  kinds[k] = { k, ...def };
};
