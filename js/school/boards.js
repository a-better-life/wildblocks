// boards.js: the pictures you can touch. A spec is plain JSON, k names the kind. See BOARDS.md for every field.
//   const b = board(el, { k: 'tens', n: 8 }, { hands: false });   b.set({ k: 'tens', n: 10 });   b.read();
// Every kind is a set of pure functions (check, draw, act, read), so it can be tested without a browser.
// Here is the only part that touches the page: it moves keyed pieces from one picture to the next.
import { kinds, esc, mathHtml } from './boards/kit.js';
import './boards/count.js';
import './boards/base.js';
import './boards/written.js';
import './boards/line.js';
import './boards/parts.js';
import './boards/measure.js';
import './boards/shape.js';
import './boards/more.js';
export { kinds, mathHtml };

const COMMON = ['k', 'cap', 'title', 'hands', 'fill', 'at', 'ids', 'used', 'src', 'total', 'cols', 'keep', '_rm', '_rh', 'top']; // the last few are the boards' own memory
// A list of what is wrong with a spec. Empty means it can be drawn.
export function checkSpec(s) {
  if (!s || typeof s !== 'object' || Array.isArray(s)) return ['a spec is an object like {"k":"tens","n":8}'];
  const d = Object.prototype.hasOwnProperty.call(kinds, s.k) ? kinds[s.k] : null;
  if (!d) return [`unknown kind "${s.k}". Kinds: ${Object.keys(kinds).join(', ')}`];
  const bad = [];
  try {
    if (JSON.stringify(s).length > 6000) return ['spec is too big'];
  } catch {
    return ['spec is not plain JSON'];
  }
  for (const k in s) if (!COMMON.includes(k) && !(k in d.fields)) bad.push(`${s.k} has no field "${k}". Fields: ${Object.keys(d.fields).join(', ')}`);
  for (const f of ['cap', 'title'])
    if (s[f] != null && (typeof s[f] !== 'string' || s[f].length > 90)) bad.push(`${f} must be text of 90 letters or less`);
  if (s.hands != null && s.hands !== false && s.hands !== true && !(s.hands in (d.hands || {})))
    bad.push(`${s.k} hands must be one of: ${Object.keys(d.hands || {}).join(', ') || 'none, it is only for show'}`);
  if (s.fill != null && (!Array.isArray(s.fill) || s.fill.length > 40)) bad.push('fill must be a list');
  try {
    d.check?.(s, (m) => bad.push(`${s.k}: ${m}`));
    if (!bad.length) draw(s);
  } catch (e) {
    bad.push(`${s.k}: cannot be drawn (${e.message})`);
  }
  return bad;
}
const handsOf = (s) => {
  const d = kinds[s.k];
  return s.hands === true ? Object.keys(d.hands || {})[0] || null : s.hands || null;
};
export const normal = (s) => {
  const d = kinds[s.k],
    q = { ...s, hands: handsOf(s) };
  return d.norm ? d.norm(q) : q;
};
export function draw(s, prev = null) {
  const n = normal(s),
    p = prev && prev.k === s.k ? normal(prev) : null;
  return kinds[s.k].draw(n, p);
}
export const read = (s) => {
  const n = normal(s),
    d = kinds[s.k],
    o = d.read ? d.read(n) : {};
  if (blanks(s)) o.fill = Array.from({ length: blanks(s) }, (_, i) => toVal(n.fill?.[i]));
  return o;
};
export const act = (s, ev) => kinds[s.k].act?.(normal(s), ev) || null;
export const blanks = (s) => (handsOf(s) === 'fill' ? kinds[s.k].blanks?.(normal(s)) || 0 : 0);
const toVal = (v) => (v == null || v === '' ? null : /^-?\d+(\.\d+)?$/.test(v) ? +v : v);

// Does what he built match what was asked? Every part named in want must be the same. { any: [..] } means one of these.
export function fits(state, want) {
  if (want && typeof want === 'object' && Array.isArray(want.any)) return want.any.some((w) => fits(state, w));
  if (typeof want === 'number') return typeof state === 'number' && Math.abs(state - want) < 1e-6;
  if (Array.isArray(want)) return Array.isArray(state) && state.length === want.length && want.every((w, i) => w === null || fits(state[i], w));
  if (want && typeof want === 'object') return !!state && typeof state === 'object' && Object.keys(want).every((k) => fits(state[k], want[k]));
  return state === want;
}

const NS = 'http://www.w3.org/2000/svg',
  el = (t, a = {}) => {
    const e = document.createElementNS(NS, t);
    for (const k in a) e.setAttribute(k, a[k]);
    return e;
  };
const pose = (n) => `translate(${n.x || 0}px,${n.y || 0}px) rotate(${n.r || 0}deg) scale(${n.s ?? 1})`;
// sound: a function(name) the page gives us, so boards work with or without the game's audio.
export const boardSound = { play: null };

export function board(host, spec, opts = {}) {
  const root = document.createElement('div'),
    cap = document.createElement('div'),
    title = document.createElement('div'),
    svg = el('svg', { class: 'bd-svg', role: 'img' }),
    layers = {},
    live = new Map(),
    subs = new Set();
  root.className = 'bd';
  title.className = 'bd-title';
  cap.className = 'bd-cap';
  root.append(title, svg, cap);
  host.append(root);
  let cur = null,
    locked = false,
    gone = false,
    grab = null,
    view = { w: 640, h: 320 };
  const layer = (z) => {
    if (layers[z]) return layers[z];
    const g = (layers[z] = el('g', { 'data-z': z })),
      next = [...svg.children].find((c) => +c.dataset.z > z);
    svg.insertBefore(g, next || null);
    return g;
  };
  const sound = (n) => {
    if (!opts.quiet) boardSound.play?.(n);
  };

  function paint(s, prev, how = '') {
    let d;
    try {
      d = draw(s, prev);
    } catch (e) {
      console.warn('board', s?.k, e.message);
      d = { w: 640, h: 200, nodes: [] };
    }
    if (d.mem && s === cur) Object.assign(s, d.mem);
    view = d;
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    svg.setAttribute('aria-label', d.alt || s.k);
    root.style.setProperty('--ar', (d.w / d.h).toFixed(3));
    title.innerHTML = s.title ? mathHtml(s.title) : '';
    title.hidden = !s.title;
    if (cap.dataset.t !== (s.cap || '')) {
      cap.dataset.t = s.cap || '';
      cap.innerHTML = s.cap ? `<span>${mathHtml(s.cap)}</span>` : '';
    }
    cap.hidden = !s.cap;
    const seen = new Set(),
      still = opts.still || how === 'live',
      fresh = [];
    for (const n of d.nodes) {
      seen.add(n.k);
      let o = live.get(n.k);
      const z = n.z || 0;
      if (o && o.z !== z) {
        o.g.remove();
        live.delete(n.k);
        o = null;
      }
      if (!o) {
        const g = el('g', { class: 'bn', 'data-k': n.k }),
          i = el('g', { class: 'bi' });
        i.innerHTML = n.svg;
        g.append(i);
        o = { g, i, svg: n.svg, z };
        live.set(n.k, o);
        const f = n.from || { s: 0.2 };
        g.style.transition = 'none';
        g.style.transform = pose({ ...n, ...f });
        g.style.opacity = still ? 1 : (f.o ?? 0);
        layer(z).append(g);
        fresh.push([o, n]);
      } else {
        if (o.svg !== n.svg) {
          const old = boxOf(o.i);
          o.i.innerHTML = n.svg;
          o.svg = n.svg;
          if (!still && how !== 'live') grow(o.i, old, n);
        }
        move(o, n, still || (grab?.k === n.k && how === 'live'));
      }
      o.n = n;
      o.g.classList.toggle('act', !!n.on && !locked);
      o.g.classList.toggle('dim', !!n.dim);
    }
    if (fresh.length) {
      if (!still) void svg.getBoundingClientRect();
      for (const [o, n] of fresh) move(o, n, still);
    }
    for (const [k, o] of live)
      if (!seen.has(k)) {
        live.delete(k);
        const t = d.gone?.[k] || { s: 0.3 };
        if (still) {
          o.g.remove();
          continue;
        }
        o.g.style.transition = `transform .42s cubic-bezier(.4,0,.3,1) ${t.delay || 0}ms, opacity .18s ${(t.delay || 0) + (t.hold ?? 220)}ms`;
        o.g.style.transform = pose({ ...o.n, ...t });
        o.g.style.opacity = 0;
        o.g.classList.remove('act');
        setTimeout(() => o.g.remove(), 620 + (t.delay || 0) + (t.hold ?? 220));
      }
    zoom(frameOf(d, !!prev && prev.k === s.k && how !== 'set'), still || !box);
  }
  // Small pictures come closer: the frame is only as wide as what is on it. While he is touching it never jumps in.
  let box = null,
    zooming = 0;
  function frameOf(d, keep) {
    let x0 = 1e9,
      x1 = -1e9,
      y0 = 1e9,
      y1 = -1e9;
    for (const o of live.values()) {
      const r = o.i.getBBox(),
        n = o.n,
        s = n.s ?? 1,
        half = (Math.hypot(r.width, r.height) * s) / 2;
      if ((!r.width && !r.height) || n.o === 0) continue;
      const a = ((n.r || 0) * Math.PI) / 180,
        mx = (r.x + r.width / 2) * s,
        my = (r.y + r.height / 2) * s,
        cx = (n.x || 0) + mx * Math.cos(a) - my * Math.sin(a),
        cy = (n.y || 0) + mx * Math.sin(a) + my * Math.cos(a),
        hw = n.r ? half : (r.width * s) / 2,
        hh = n.r ? half : (r.height * s) / 2;
      x0 = Math.min(x0, cx - hw);
      x1 = Math.max(x1, cx + hw);
      y0 = Math.min(y0, cy - hh);
      y1 = Math.max(y1, cy + hh);
    }
    if (x0 > x1) return [0, 0, d.w, d.h];
    const [x, w] = side(x0, x1, d.w, 250),
      [y, h] = side(y0, y1, d.h, 120);
    if (!keep || !box) return [x, y, w, h];
    const bx = Math.min(x, box[0]),
      by = Math.min(y, box[1]);
    return [bx, by, Math.max(x + w, box[0] + box[2]) - bx, Math.max(y + h, box[1] + box[3]) - by];
  }
  // From a little before the first thing to a little after the last one, but never closer than min and never outside the board.
  function side(a, b, all, min) {
    a = Math.max(0, a - 14);
    b = Math.min(all, b + 14);
    const len = Math.min(all, Math.max(b - a, min));
    return [Math.max(0, Math.min(all - len, (a + b) / 2 - len / 2)), len];
  }
  function zoom(to, now) {
    const from = box,
      put = (v) => svg.setAttribute('viewBox', v.map((q) => q.toFixed(1)).join(' '));
    box = to;
    const mine = ++zooming;
    if (now || !from || from.every((v, i) => Math.abs(v - to[i]) < 1)) return put(to);
    const t0 = performance.now(),
      go = () => {
        if (mine !== zooming || gone) return;
        const k = Math.min(1, (performance.now() - t0) / 420),
          e = 1 - (1 - k) ** 3;
        put(to.map((v, i) => from[i] + (v - from[i]) * e));
        if (k < 1) requestAnimationFrame(go);
      };
    go();
  }
  // A bar that gets longer grows, in step with the way it moves (the same time and curve), so its fixed end stays where it is.
  const boxOf = (g) => {
    const r = g.firstElementChild;
    return r?.tagName === 'rect' ? ['x', 'y', 'width', 'height'].map((a) => +r.getAttribute(a) || 0) : null;
  };
  function grow(g, a, n) {
    const b = boxOf(g);
    if (!a || !b || !b[2] || !b[3] || a.every((v, i) => Math.abs(v - b[i]) < 2)) return;
    const sx = a[2] / b[2],
      sy = a[3] / b[3];
    g.firstElementChild.animate([{ transform: `translate(${a[0] - sx * b[0]}px, ${a[1] - sy * b[1]}px) scale(${sx}, ${sy})` }, { transform: 'none' }], {
      duration: n.dur || 460,
      easing: n.ease || 'cubic-bezier(.3,1.3,.5,1)',
      delay: n.delay || 0,
      fill: 'backwards',
    });
  }
  function move(o, n, still) {
    const g = o.g;
    g.style.transition = still
      ? 'none'
      : `transform ${n.dur || 460}ms ${n.ease || 'cubic-bezier(.3,1.3,.5,1)'} ${n.delay || 0}ms, opacity 160ms ${n.delay || 0}ms`;
    g.style.transform = pose(n);
    g.style.opacity = n.o ?? 1;
  }

  // ---------- fingers ----------
  const at = (e) => {
    const m = svg.getScreenCTM();
    if (!m) return { x: 0, y: 0, k: 1 };
    return { x: (e.clientX - m.e) / m.a, y: (e.clientY - m.f) / m.d, k: m.a };
  };
  // A small thing is easy to grab: the nearest one within a fingertip counts.
  function nearest(e, p) {
    const hit = e.target.closest?.('.bn'),
      h = hit && live.get(hit.dataset.k);
    if (h?.n.on) return h;
    let best = null,
      bd = 34 / p.k;
    for (const o of live.values())
      if (o.n.on) {
        const [hw, hh] = o.n.hit || [20, 20],
          dx = Math.max(0, Math.abs(p.x - o.n.x) - hw),
          dy = Math.max(0, Math.abs(p.y - o.n.y) - hh),
          q = Math.hypot(dx, dy);
        if (q < bd) {
          bd = q;
          best = o;
        }
      }
    return best;
  }
  function step(ev, how) {
    ev.sfx = null;
    let n = null;
    try {
      n = act(cur, ev);
    } catch (e) {
      console.warn('board act', e.message);
    }
    if (!n) return false;
    const old = cur;
    cur = n;
    paint(cur, old, how);
    if (ev.sfx !== '') sound(ev.sfx || 'plank');
    tell();
    return true;
  }
  const tell = () => {
    const st = read(cur);
    for (const f of subs) f(st, cur);
  };
  svg.addEventListener('pointerdown', (e) => {
    if (locked || grab || !handsOf(cur)) return;
    const p = at(e),
      o = nearest(e, p),
      bg = kinds[cur.k].bg?.(normal(cur));
    if (!o && !bg) return;
    e.preventDefault();
    e.stopPropagation();
    try {
      svg.setPointerCapture(e.pointerId);
    } catch {}
    const id = o ? (o.n.id ?? o.n.k) : 'bg',
      on = o ? o.n.on : bg;
    grab = { id, k: o?.n.k, o, on, pid: e.pointerId, x0: p.x, y0: p.y, nx: o?.n.x || 0, ny: o?.n.y || 0, far: 0 };
    if (on === 'slide') {
      step({ type: 'slide', id, x: p.x, y: p.y, first: true }, 'live');
    } else if (on === 'carry') {
      o.g.classList.add('held');
      o.g.parentNode.append(o.g);
    }
  });
  svg.addEventListener('pointermove', (e) => {
    if (!grab || e.pointerId !== grab.pid) return;
    const p = at(e),
      dx = p.x - grab.x0,
      dy = p.y - grab.y0;
    grab.far = Math.max(grab.far, Math.hypot(dx, dy) * p.k);
    if (grab.on === 'slide') step({ type: 'slide', id: grab.id, x: p.x, y: p.y, sfx: '' }, 'live');
    else if (grab.on === 'carry') {
      grab.o.g.style.transition = 'none';
      grab.o.g.style.transform = pose({ ...grab.o.n, x: grab.nx + dx, y: grab.ny + dy, s: (grab.o.n.s ?? 1) * 1.15 });
    }
  });
  const up = (e) => {
    if (!grab || e.pointerId !== grab.pid) return;
    const p = at(e),
      g = grab;
    grab = null;
    if (g.o) g.o.g.classList.remove('held');
    if (e.type === 'pointercancel') {
      paint(cur, cur);
      return;
    }
    if (g.on === 'slide') {
      step({ type: 'end', id: g.id, x: p.x, y: p.y, sfx: 'plank' });
      return;
    }
    const m = /^blank:(\d+)$/.exec(g.id);
    if (m) {
      api.focus(+m[1]);
      return;
    }
    const tap = g.far < 9 || g.on === 'tap',
      ok = tap ? step({ type: 'tap', id: g.id, x: p.x, y: p.y }) : step({ type: 'drop', id: g.id, x: g.nx + p.x - g.x0, y: g.ny + p.y - g.y0 });
    if (!ok) {
      paint(cur, cur);
      if (g.on === 'carry' && !tap) sound('wob');
    }
  };
  svg.addEventListener('pointerup', up);
  svg.addEventListener('pointercancel', up);

  const api = {
    get state() {
      return read(cur);
    },
    get spec() {
      return cur;
    },
    get size() {
      return view;
    },
    el: root,
    // keep: the frame stays as it is, so nothing that is still there moves
    set(s, keep) {
      if (gone) return;
      const bad = checkSpec(s);
      if (bad.length) {
        console.warn('bad board', bad.join('; '));
        if (cur) return;
        s = { k: 'word', big: s?.cap || '...' };
      }
      const old = cur;
      cur = { ...s };
      grab = null;
      if (old && old.k !== s.k) {
        root.classList.remove('swap');
        void root.offsetWidth;
        root.classList.add('swap');
        for (const o of live.values()) o.g.remove();
        live.clear();
      }
      root.classList.toggle('hands', !!handsOf(cur));
      paint(cur, old, keep ? 'keep' : 'set');
    },
    lock(v = true) {
      locked = v;
      root.classList.toggle('locked', v);
      for (const o of live.values()) o.g.classList.toggle('act', !!o.n.on && !v);
    },
    // Make a part jump: a part name from BOARDS.md ("ones"), or the start of a piece's key.
    flash(part) {
      let n = 0;
      for (const [k, o] of live)
        if (!part || o.n.p === part || k.startsWith(part)) {
          n++;
          o.i.classList.remove('fl');
          void o.i.getBoundingClientRect();
          o.i.classList.add('fl');
          setTimeout(() => o.i.classList.remove('fl'), 1500);
        }
      return n;
    },
    read: () => read(cur),
    on(f) {
      subs.add(f);
      return () => subs.delete(f);
    },
    destroy() {
      gone = true;
      subs.clear();
      root.remove();
    },
    // Typing into the empty boxes of a written problem (column, eq, table, area model).
    get blanks() {
      return blanks(cur);
    },
    get full() {
      const n = blanks(cur);
      return !n || Array.from({ length: n }, (_, i) => cur.fill?.[i]).every((v) => v != null && v !== '');
    },
    focus(i) {
      const n = blanks(cur);
      if (!n) return;
      const old = cur;
      cur = { ...cur, at: Math.max(0, Math.min(n - 1, i)) };
      paint(cur, old, 'live');
      sound('click');
    },
    type(ch) {
      const n = blanks(cur);
      if (!n || locked) return;
      const old = cur,
        i = cur.at || 0,
        fill = Array.from({ length: n }, (_, k) => cur.fill?.[k] ?? ''),
        d = kinds[cur.k],
        max = d.maxLen?.(normal(cur), i) ?? 7;
      let to = i;
      if (ch === 'back') {
        if (fill[i] === '' && i > 0) {
          to = i - 1;
        }
        fill[to] = String(fill[to]).slice(0, -1);
      } else if (ch === 'next') to = (i + 1) % n;
      else if (String(fill[i]).length < max) {
        fill[i] += ch;
        if (max === 1 || d.jump?.(normal({ ...cur, fill }), i)) to = Math.min(n - 1, i + 1);
      } else if (max === 1) fill[i] = ch;
      cur = { ...cur, fill, at: to };
      paint(cur, old, 'live');
      sound('click');
      tell();
    },
  };
  svg.addEventListener('contextmenu', (e) => e.preventDefault());
  api.set(spec);
  return api;
}
// A finished picture as plain text, for places that cannot hold a live board (the monster's question card).
export function still(s) {
  let d;
  try {
    d = draw(s);
  } catch {
    return '';
  }
  const g = d.nodes
    .slice()
    .sort((a, b) => (a.z || 0) - (b.z || 0))
    .map((n) => `<g transform="translate(${n.x || 0} ${n.y || 0}) rotate(${n.r || 0}) scale(${n.s ?? 1})"${n.o != null ? ` opacity="${n.o}"` : ''}>${n.svg}</g>`)
    .join('');
  return `<svg viewBox="0 0 ${d.w} ${d.h}" width="100%" height="100%" font-family="var(--big)" role="img" aria-label="${esc(d.alt || s.k)}">${g}</svg>`;
}
export const altText = (s) => {
  try {
    return esc(draw(s).alt || s.k);
  } catch {
    return '';
  }
};
