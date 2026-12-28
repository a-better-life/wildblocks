// Draws every board example without a browser: specs are valid, pieces stay on the board, no two pieces share a key.
import { kinds, checkSpec, draw, read, act, normal, blanks } from '../js/school/boards.js';
let fails = 0;
const check = (c, m) => {
  if (!c) {
    fails++;
    if (fails < 40) console.log('FAIL', m);
  }
};
const show = process.argv[2];
for (const k in kinds) {
  const d = kinds[k],
    list = [d.ex, ...(d.exs || []), d.exh].filter(Boolean);
  check(d.ex && d.about && d.state && d.fields, `${k} needs its notes`);
  for (const s of list) {
    const bad = checkSpec(s);
    check(!bad.length, `${k} ${JSON.stringify(s)} ${bad}`);
    if (bad.length) continue;
    const o = draw(s),
      keys = o.nodes.map((n) => n.k);
    check(new Set(keys).size === keys.length, `${k} has two pieces with one key: ${keys.filter((q, i) => keys.indexOf(q) !== i)}`);
    for (const n of o.nodes) {
      check(
        Number.isFinite(n.x ?? 0) && Number.isFinite(n.y ?? 0) && !/NaN|undefined|Infinity/.test(n.svg),
        `${k} broken piece ${n.k} ${JSON.stringify(s)} ${(/.{20}(NaN|undefined|Infinity).{10}/.exec(n.svg) || [])[0]}`,
      );
      check(
        (n.x ?? 0) >= -4 && (n.x ?? 0) <= o.w + 4 && (n.y ?? 0) >= -4 && (n.y ?? 0) <= o.h + 4,
        `${k} piece ${n.k} is off the board at ${n.x},${n.y} of ${o.w}x${o.h} ${JSON.stringify(s)}`,
      );
    }
    check(o.h >= 90 && o.h <= 470, `${k} is ${o.h} tall`);
    check(o.alt, `${k} says nothing to a screen reader`);
    JSON.stringify(read(s));
    if (show) console.log(k, o.w, Math.round(o.h), o.nodes.length, o.alt, JSON.stringify(read(s)));
    // a clumsy finger: random taps and drops never break it
    if (s.hands) {
      let q = s,
        z = 7;
      const r = () => (z = (z * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 300; i++) {
        const dd = draw(q),
          l = dd.nodes.filter((n) => n.on),
          n = l[Math.floor(r() * l.length)];
        if (!n) break;
        const ev = {
          type: n.on === 'slide' ? 'slide' : n.on === 'carry' && r() < 0.6 ? 'drop' : 'tap',
          id: n.id ?? n.k,
          x: r() * dd.w,
          y: r() * dd.h,
        };
        if (/^blank:/.test(ev.id)) continue;
        const m = act(q, ev);
        if (m) {
          q = m;
          const b = checkSpec(JSON.parse(JSON.stringify(q)));
          check(!b.length, `${k} breaks after a tap: ${b} ${JSON.stringify(ev)} ${JSON.stringify(q)}`);
          if (b.length) break;
        }
      }
    }
  }
  for (const junk of [{ k }, { k, n: -4 }, { k, n: 'x', parts: 'no', list: 5, rows: 3 }, { k, zzz: 1 }]) {
    const b = checkSpec(junk);
    check(Array.isArray(b), `${k} checker`);
  }
}
for (const junk of [null, 5, 'x', [], {}, { k: 'constructor' }, { k: 'nope' }])
  check(checkSpec(junk).length > 0, `junk accepted ${JSON.stringify(junk)}`);
void normal;
void blanks;
console.log(fails ? `${fails} FAILED` : `ALL PASS, ${Object.keys(kinds).length} kinds`);
process.exit(fails ? 1 : 0);
