// things.js: everything there is to count, share and measure. Each is drawn in a 40 by 40 box around 0,0 in the same thick-line style.
import { INK, shade, round, span } from './kit.js';
const S = `stroke="${INK}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"`;
const p = (d, f, o = '') => `<path d="${d}" fill="${f}" ${o || S}/>`,
  c = (x, y, r, f, o = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${o || S}/>`,
  e = (x, y, a, b, f, o = '') => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" ${o || S}/>`,
  r = (x, y, w, h, q, f, o = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${q}" fill="${f}" ${o || S}/>`;
const N = 'stroke="none"',
  eye = (x, y, k = 1) => c(x, y, 2.3 * k, INK, N) + c(x + 0.8 * k, y - 0.8 * k, 0.8 * k, '#fff', N),
  shine = (x, y, w = 7) => `<rect x="${x}" y="${y}" width="${w}" height="3" rx="1.500" fill="#fff" opacity=".7"/>`;
const smile = (x, y, w = 5) => `<path d="M${x - w} ${y}q${w} ${w * 0.9} ${w * 2} 0" fill="none" ${S}/>`;
const critter = (f, ears, more = '') => ears + r(-14, -9, 28, 25, 9, f) + eye(-6, 1) + eye(6, 1) + more;
export const THINGS = {
  cookie:
    c(0, 0, 16, '#e2a055') +
    [
      [-6, -6],
      [6, -4],
      [-3, 6],
      [8, 7],
      [-10, 2],
    ]
      .map((q) => c(q[0], q[1], 2.6, '#6b3d1c', N))
      .join(''),
  apple:
    p('M0 -8c4-5 16-3 15 7s-8 17-13 15c-2-1-2-1-4 0-5 2-13-5-13-15s11-12 15-7z', '#ff4f55') +
    p('M0 -8c0-5 2-8 6-9', 'none') +
    p('M2 -12c4-6 9-5 11-4-2 4-6 6-11 4z', '#5fcf52') +
    shine(-11, -4, 6),
  gem:
    p('M-9 -13h18l8 10-17 18-17-18z', '#2fc8f5') +
    p('M-9 -13h18l-4 10h-10zM-5 -3h10L0 15z', '#a5f0ff', N) +
    p('M-9 -13h18l8 10-17 18-17-18z', 'none'),
  star:
    p('M0 -17l5 10.500 11.500 1.500-8.500 8 2.200 11.500L0 9l-10.200 5.500L-8 3l-8.500-8L-5 -6.500z', '#ffc628') +
    eye(-3.6, 0, 0.8) +
    eye(3.6, 0, 0.8),
  fish: p('M8 0l10-9v18z', '#ff9f3a') + e(-2, 0, 14, 10, '#ff9f3a') + p('M-2 -9q6 9 0 18', 'none') + eye(-9, -2),
  frog: c(-8, -10, 5.5, '#66d255') + c(8, -10, 5.5, '#66d255') + r(-16, -9, 32, 24, 11, '#66d255') + eye(-8, -10) + eye(8, -10) + smile(0, 3, 7),
  bunny:
    p('M-9 -7c-3-12 1-12 3-11s4 6 2 12zM9 -7c3-12-1-12-3-11s-4 6-2 12z', '#fff') +
    r(-14, -9, 28, 25, 11, '#fff') +
    eye(-6, 1) +
    eye(6, 1) +
    e(0, 6, 2.4, 1.8, '#ff8fb0', N),
  egg:
    p('M0 -17c8 0 13 12 13 19a13 14 0 0 1-26 0c0-7 5-19 13-19z', '#fff2d8') +
    c(-4, 3, 2.5, '#8fd6ff', N) +
    c(5, -3, 2.5, '#ffb0cf', N) +
    c(3, 9, 2.5, '#b5e58a', N),
  donut:
    c(0, 0, 16, '#ffb7d5') +
    c(0, 0, 5.5, '#fffaf0') +
    [
      [-9, -6, '#3aa0ff'],
      [4, -11, '#ffc628'],
      [10, 3, '#35c46f'],
      [-6, 9, '#9a6bff'],
      [5, 11, '#ff5a5f'],
    ]
      .map((q) => r(q[0] - 2.5, q[1] - 1.2, 5, 2.6, 1.3, q[2], N))
      .join(''),
  sock: p('M-7 -16h13v16l9 6c4 3 1 9-4 9h-10c-5 0-8-4-8-9z', '#7ad0ff') + p('M-7 -16h13v6h-13z', '#fff') + p('M-7 -3h13', 'none'),
  banana: p('M-13 -12c2 16 12 21 27 17 3-1 3 4 0 6-16 8-32-4-32-21 0-4 5-5 5-2z', '#ffd84a') + p('M-18 -13l4-3 2 4', '#7a5a20'),
  ball:
    c(0, 0, 16, '#fff') +
    p(
      'M0 -7l6.500 4.700-2.500 7.600h-8l-2.500-7.600zM0 -7v-9M6.500 -2.300l8.500-3M4 5.300l5.500 8M-4 5.300l-5.500 8M-6.500 -2.300l-8.500-3',
      INK,
      `stroke="${INK}" stroke-width="2.200"`,
    ) +
    c(0, 0, 16, 'none'),
  bug:
    e(0, 2, 14, 13, '#ff5a5f') +
    p('M0 -10v25', 'none') +
    c(-6, 1, 2.8, INK, N) +
    c(6, 1, 2.8, INK, N) +
    c(-5, 9, 2.2, INK, N) +
    c(5, 9, 2.2, INK, N) +
    p('M-9 -9a9 9 0 0 1 18 0z', INK) +
    c(-4, -12, 1.6, '#fff', N) +
    c(4, -12, 1.6, '#fff', N),
  monster:
    p('M-9 -13l-3-6M9 -13l3-6', 'none') +
    r(-16, -14, 32, 30, 10, '#9a6bff') +
    c(-6, -6, 4.8, '#fff') +
    c(6, -6, 4.8, '#fff') +
    c(-5.5, -5.5, 1.9, INK, N) +
    c(6.5, -5.5, 1.9, INK, N) +
    p('M-10 3h20c0 8-4 10-10 10s-10-2-10-10z', '#5a1330') +
    r(-6, 3, 4, 4, 1, '#fff', N) +
    r(2, 3, 4, 4, 1, '#fff', N),
  shell: p('M0 14l-15-13c-1-9 6-15 15-15s16 6 15 15z', '#ffb48f') + p('M0 14V-13M0 14L-9 -10M0 14L9 -10', 'none'),
  flower: [0, 72, 144, 216, 288].map((a) => `<g transform="rotate(${a})">${e(0, -10, 6.5, 7, '#ff8fc8')}</g>`).join('') + c(0, 0, 5.5, '#ffd84a'),
  cupcake:
    p('M-11 1h22l-4 15h-14z', '#7ad0ff') + p('M-13 2c-5-6 2-10 4-10 0-7 9-10 12-5 6-1 9 4 7 7 5 3 3 8-1 8z', '#ffb7d5') + c(1, -14, 3.4, '#ff4f55'),
  pizza:
    p('M-16 -11c10-6 22-6 32 0L0 17z', '#ffd84a') +
    p('M-16 -11c10-6 22-6 32 0l-3 5c-8-4-18-4-26 0z', '#d98a45') +
    c(-4, -1, 3, '#ff5a3c', N) +
    c(5, 0, 3, '#ff5a3c', N) +
    c(0, 8, 2.6, '#ff5a3c', N),
  whale:
    p('M-17 3c0-11 9-14 17-14s14 5 14 14c0 6-5 9-13 9h-9c-5 0-9-3-9-9z', '#4c9dff') +
    p('M13 -1c1-7 0-10 5-12-1 4 0 5 2 7-3 1-4 4-7 5z', '#4c9dff') +
    p('M-16 5c6 5 14 6 20 6h-9c-5 0-9-1-11-6z', '#d9efff', N) +
    eye(-9, -1) +
    p('M-4 -11c0-4-3-5-4-4M-4 -11c0-4 3-5 4-4', 'none', `stroke="#4cc7f5" stroke-width="2.600" stroke-linecap="round"`),
  leaf: p('M-14 13C-17 -6 -4 -17 15 -15 16 4 6 16 -12 12z', '#5fcf52') + p('M-15 16C-9 6 -2 -2 8 -8', 'none'),
  chick: c(0, 1, 15, '#ffd84a') + p('M-3 -14l3-5 3 5z', '#ff9f3a') + eye(-6, -2) + eye(6, -2) + p('M-4 3h8l-4 5z', '#ff8a2e'),
  acorn: p('M-11 -4h22c1 11-5 17-11 20-6-3-12-9-11-20z', '#c98a45') + p('M-14 -4c0-8 6-11 14-11s14 3 14 11z', '#8a5a2a') + p('M0 -15v-3', 'none'),
  balloon:
    p('M0 11c-9 0-14-8-14-15s6-13 14-13 14 6 14 13-5 15-14 15z', '#ff5a8a') +
    p('M-3 13l3-3 3 3z', '#ff5a8a') +
    p('M0 14c-3 2 3 3 0 5', 'none') +
    shine(-9, -10, 6),
  hat: p('M-11 6c0-14 4-19 11-19s11 5 11 19z', '#ff5a3c') + p('M-11 6h27c2 6-1 7-4 7h-23z', '#ff5a3c') + p('M-10 0h20', 'none'),
  key: c(-9, 0, 8, '#ffc628') + c(-9, 0, 2.8, '#fffaf0') + p('M-1 -2.500h18v9h-4v-4h-3v4h-4v-4H-1z', '#ffc628'),
  worm:
    p('M-17 8c0-12 10-12 10-3s9 8 9-2 13-10 13 1', 'none', `stroke="${INK}" stroke-width="12" stroke-linecap="round"`) +
    p('M-17 8c0-12 10-12 10-3s9 8 9-2 13-10 13 1', 'none', `stroke="#ff8fa8" stroke-width="7" stroke-linecap="round"`) +
    c(14, 1, 1.7, INK, N),
  rock: p('M-16 10l3-15 9-7 11 2 9 12-2 11h-26z', '#a8b2c6') + p('M-4 -12l3 9 9 3', 'none'),
  cloud: p('M-11 11c-8 0-8-11-1-11-1-10 13-13 16-5 8-2 12 4 9 8 5 3 2 8-2 8z', '#fff'),
  heart: p('M0 15C-19 2 -17 -13 -8 -13c5 0 7 3 8 6 1-3 3-6 8-6 9 0 11 15-8 28z', '#ff5a7a') + shine(-11, -8, 5),
  button:
    c(0, 0, 15, '#35c46f') +
    c(0, 0, 10, 'none') +
    [
      [-3.5, -3.5],
      [3.5, -3.5],
      [-3.5, 3.5],
      [3.5, 3.5],
    ]
      .map((q) => c(q[0], q[1], 1.9, INK, N))
      .join(''),
  block: r(-14, -14, 28, 28, 6, '#3aa0ff') + shine(-9, -10, 9),
  pig: critter(
    '#ffa8bd',
    p('M-12 -7l-1-8 8 4zM12 -7l1-8-8 4z', '#ffa8bd'),
    e(0, 6, 6, 4.2, '#ff86a3') + c(-2, 6, 1.1, INK, N) + c(2, 6, 1.1, INK, N),
  ),
  cat: critter('#ffb35c', p('M-13 -5v-12l9 7zM13 -5v-12l-9 7z', '#ffb35c'), p('M-2 5h4l-2 2.500z', '#ff6f91', N) + p('M-15 6h-5M15 6h5', 'none')),
  dog: critter('#d9a066', p('M-12 -8c-8-2-8 12-4 13zM12 -8c8-2 8 12 4 13z', '#9c6a38'), e(0, 5, 3.2, 2.4, INK, N) + smile(0, 9, 3.5)),
  mouse: c(-10, -9, 7, '#b9c3d8') + c(10, -9, 7, '#b9c3d8') + critter('#b9c3d8', '', c(0, 6, 2.2, '#ff6f91', N)),
  spider:
    p('M-7 -3l-6-8-5 2M-9 0l-10-2M-9 4l-9 4-1 5M-6 8l-6 5v5M7 -3l6-8 5 2M9 0l10-2M9 4l9 4 1 5M6 8l6 5v5', 'none') +
    c(0, 2, 11, '#8f6bd8') +
    eye(-4, -1, 1.1) +
    eye(4, -1, 1.1) +
    smile(0, 6, 3.5),
  slime: p('M-17 14c-2-14 4-27 17-27s19 13 17 27z', '#8be04a') + eye(-6, -1, 1.2) + eye(6, -1, 1.2) + smile(0, 6, 4) + shine(-10, -7, 5),
  rocket:
    p('M-7 8l-8 7V4l5-5zM7 8l8 7V4l-5-5z', '#ff5a5f') +
    p('M0 -19c9 6 10 18 7 28H-7c-3-10-2-22 7-28z', '#fff') +
    c(0, -5, 4, '#3aa0ff') +
    p('M-4 10h8l-4 9z', '#ffa321'),
  book:
    p('M-16 -11c6-3 12-2 16 2 4-4 10-5 16-2v22c-6-3-12-2-16 2-4-4-10-5-16-2z', '#fff') +
    p('M0 -9v22M-11 -5c3-1 6 0 7 1M-11 1c3-1 6 0 7 1M11 -5c-3-1-6 0-7 1M11 1c-3-1-6 0-7 1', 'none'),
  crayon: `<g transform="rotate(-45)">${r(-15, -5.5, 24, 11, 2.5, '#ff5a5f') + p('M9 -5l9 5-9 5z', '#ff8a8e') + p('M-9 -5.500v11M3 -5.500v11', 'none')}</g>`,
  marble: c(0, 0, 14, '#7a5cff') + p('M-9 4c6-12 12-12 18-6-5 1-9 5-9 13-4 0-8-3-9-7z', '#c3b3ff', N) + shine(-8, -9, 6) + c(0, 0, 14, 'none'),
  sandwich: p('M-17 8L0 -13 17 8z', '#ffe0a8') + r(-18, 8, 36, 4.5, 2, '#66d255') + r(-18, 12, 36, 5, 2.5, '#e2a055'),
  carrot:
    p('M-12 -7c4-5 11-4 13 0L14 17z', '#ff9f3a') +
    p('M-10 -9c-6-2-6-6-3-9 2 3 4 3 5 7 1-4 4-6 8-6 0 5-3 8-7 9z', '#5fcf52') +
    p('M-3 0l5-3M2 6l5-4', 'none'),
};
export const thingNames = Object.keys(THINGS);
export const isThing = (t) => Object.prototype.hasOwnProperty.call(THINGS, t);
export const thing = (name, s = 40) => `<g transform="scale(${round(s / 40, 1000)})">${THINGS[name] || THINGS.block}</g>`;
// The same thing in another color. The second list is its lighter part.
const MAIN = {
  sock: ['#7ad0ff'],
  button: ['#35c46f'],
  balloon: ['#ff5a8a'],
  hat: ['#ff5a3c'],
  block: ['#3aa0ff'],
  monster: ['#9a6bff'],
  heart: ['#ff5a7a'],
  star: ['#ffc628'],
  flower: ['#ff8fc8'],
  slime: ['#8be04a'],
  fish: ['#ff9f3a'],
  bug: ['#ff5a5f'],
  shell: ['#ffb48f'],
  key: ['#ffc628'],
  leaf: ['#5fcf52'],
  egg: ['#fff2d8'],
  donut: ['#ffb7d5'],
  gem: ['#2fc8f5', '#a5f0ff'],
  crayon: ['#ff5a5f', '#ff8a8e'],
  marble: ['#7a5cff', '#c3b3ff'],
};
export const TINTS = Object.keys(MAIN);
export const tinted = (name, s, c) => {
  const [a, b] = MAIN[name] || [];
  let t = thing(name, s);
  if (a) t = t.replaceAll(a, c);
  return b ? t.replaceAll(b, shade(c, 0.5)) : t;
};
export const PLURAL = {
  cookie: 'cookies',
  apple: 'apples',
  gem: 'gems',
  star: 'stars',
  fish: 'fish',
  frog: 'frogs',
  bunny: 'bunnies',
  egg: 'eggs',
  donut: 'donuts',
  sock: 'socks',
  banana: 'bananas',
  ball: 'balls',
  bug: 'bugs',
  monster: 'monsters',
  shell: 'shells',
  flower: 'flowers',
  cupcake: 'cupcakes',
  pizza: 'pizzas',
  whale: 'whales',
  leaf: 'leaves',
  chick: 'chicks',
  acorn: 'acorns',
  balloon: 'balloons',
  hat: 'hats',
  key: 'keys',
  worm: 'worms',
  rock: 'rocks',
  cloud: 'clouds',
  heart: 'hearts',
  button: 'buttons',
  block: 'blocks',
  pig: 'pigs',
  cat: 'cats',
  dog: 'dogs',
  mouse: 'mice',
  slime: 'slimes',
  spider: 'spiders',
  rocket: 'rockets',
  book: 'books',
  crayon: 'crayons',
  marble: 'marbles',
  sandwich: 'sandwiches',
  carrot: 'carrots',
};

// Long things to measure. x from 0 to w, centred on y = 0, h tall.
const LONG = {
  worm: (w, h) => {
    const n = Math.max(2, Math.round(w / (h * 0.62))),
      k = w / n;
    return span(n, (i) => e(k * (i + 0.5), 0, k * 0.62, h * 0.42, i % 2 ? '#ffb0c4' : '#ff8fa8')).join('') + eye(w - k * 0.4, -h * 0.08, h / 26);
  },
  pencil: (w, h) =>
    r(0, -h * 0.3, Math.max(4, w - h * 0.7), h * 0.6, 3, '#ffc628') +
    r(0, -h * 0.3, h * 0.35, h * 0.6, 3, '#ff8fb0') +
    p(`M${w - h * 0.7} ${-h * 0.3}L${w} 0L${w - h * 0.7} ${h * 0.3}z`, '#ffe3b8') +
    p(`M${w - h * 0.22} ${-h * 0.1}L${w} 0L${w - h * 0.22} ${h * 0.1}z`, INK, N),
  crayon: (w, h) =>
    r(0, -h * 0.32, Math.max(4, w - h * 0.6), h * 0.64, 4, '#ff5a5f') +
    p(`M${w - h * 0.6} ${-h * 0.22}L${w} ${-h * 0.08}v${h * 0.16}L${w - h * 0.6} ${h * 0.22}z`, '#ff8a8e') +
    p(`M${h * 0.4} ${-h * 0.32}v${h * 0.64}M${w - h} ${-h * 0.32}v${h * 0.64}`, 'none'),
  snake: (w, h) => {
    const n = Math.max(1, Math.round((w - h * 0.6) / (h * 1.5))),
      k = (w - h * 0.7) / n / 2;
    let d = `M${h * 0.2} 0`;
    for (let i = 0; i < n * 2; i++) d += `q${k / 2} ${(i % 2 ? 1 : -1) * h * 0.55} ${k} 0`;
    return (
      p(d, 'none', `stroke="${INK}" stroke-width="${h * 0.42}" stroke-linecap="round" stroke-linejoin="round"`) +
      p(d, 'none', `stroke="#66d255" stroke-width="${h * 0.27}" stroke-linecap="round" stroke-linejoin="round"`) +
      e(w - h * 0.34, 0, h * 0.32, h * 0.26, '#66d255') +
      eye(w - h * 0.26, -h * 0.06, h / 30)
    );
  },
  ribbon: (w, h) =>
    p(`M0 ${-h * 0.24}h${w}l0 ${h * 0.48}h${-w}l${h * 0.2} ${-h * 0.24}z`, '#9a6bff') +
    p(`M${h * 0.3} ${-h * 0.05}h${Math.max(2, w - h * 0.5)}`, 'none', 'stroke="#fff" stroke-width="3" opacity=".6" stroke-linecap="round"'),
  tongue: (w, h) =>
    p(`M0 ${-h * 0.3}h${w - h * 0.3}a${h * 0.3} ${h * 0.3} 0 0 1 0 ${h * 0.6}h${-(w - h * 0.3)}z`, '#ff7a98') +
    p(`M4 0h${Math.max(2, w - h * 0.5)}`, 'none', `stroke="${shade('#ff7a98', -0.25)}" stroke-width="3" stroke-linecap="round"`),
  bar: (w, h) => r(0, -h * 0.3, w, h * 0.6, 4, '#3aa0ff'),
};
export const longNames = Object.keys(LONG);
export const long = (name, w, h = 40) => (LONG[name] || LONG.bar)(w, h);
