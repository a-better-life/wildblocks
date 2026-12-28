// question.js: turns a school problem with a short answer into a monster question with up to four blocks. No screen code.
import { same, toNum } from './gen/kit.js';
import { fitsBlock } from './days.js';

// ---------- wrong blocks: first the mistakes children really make, then close neighbours ----------
const pad = (n) => String(n).padStart(2, '0');
function near(p) {
  const t = String(p.ans), v = toNum(p.ans);
  if (/:/.test(t)) { const [h, m] = t.split(':').map(Number); return [`${h}:${pad((m + 5) % 60)}`, `${(h % 12) + 1}:${pad(m)}`, `${h}:${pad((m + 30) % 60)}`, `${h}:${pad((m + 55) % 60)}`]; }
  if (/\//.test(t)) { const [, w, n, d] = /^(?:(\d+) )?(\d+)\/(\d+)$/.exec(t), W = w ? w + ' ' : ''; return [`${W}${+n + 1}/${d}`, `${W}${n}/${+d + 1}`, ...(+n > 1 ? [`${W}${n - 1}/${d}`] : []),
    `${w ? +w + 1 : 1} ${n}/${d}`]; }
  if (/¢/.test(t)) return [5, -5, 10, 1].map((k) => `${Math.round(v * 100) + k}¢`);
  if (/\$/.test(t)) return [1, -1, 0.1, 0.05].map((k) => v + k).filter((x) => x > 0).map((x) => `$${x.toFixed(2)}`);
  if (!Number.isFinite(v)) return [];
  if (!Number.isInteger(v)) { const u = 10 ** -t.split('.')[1].length; return [v + u, v - u, v * 10, v + 1].map((x) => +x.toFixed(4)); }
  return (v > 20 ? [v + 1, v + 10, v - 1, v - 10, v + 2] : [v + 1, v - 1, v + 2, v - 2, v + 3]).filter((x) => x >= 0);
}
export const print = (v) => (typeof v === 'number' ? v.toLocaleString('en-US', { maximumFractionDigits: 4 }) : String(v));
// Out there he grabs a block, he does not type.
export const blocky = (t) => String(t).replace(/^Type the number you hear\.$/, 'Grab the number you hear.').replace(/\bType\b/g, 'Grab').replace(/\btype\b/g, 'grab');
export function toQuestion(p, id, r, n = 4) {
  if (!fitsBlock(p)) return null;
  const wrong = p.mode === 'pick' ? p.opts.map((o) => o.v).filter((v) => !same(v, p.ans)) : [...p.slips.map((s) => s.v), ...near(p)], l = [p.ans];
  for (const v of wrong) if (l.length < n && !l.some((x) => same(x, v) || print(x) === print(v)) && print(v).length <= 6) l.push(v);
  if (l.length < Math.min(n, p.mode === 'pick' ? 2 : 3)) return null;
  const mix = l.map((v) => [p.mode === 'pick' && l.length === 2 ? print(v) : r(), v]).sort((a, b) => (a[0] > b[0] ? 1 : -1)).map((x) => x[1]), txt = {}, short = p.ask.replace(/ = \?$/, '');
  mix.forEach((v, i) => (txt[i + 1] = print(v)));
  return {
    school: p, id, fact: { op: 'school' }, ask: blocky(p.ask), say: blocky(p.say), choices: mix.map((_, i) => i + 1), ans: mix.findIndex((v) => same(v, p.ans)) + 1, txt,
    support: 0, meet: 9, tries: 0, uid: `school${Math.floor(r() * 1e9)}`, why: 'school', tag: short.length <= 11 ? short : '?', tall: !!p.story || p.ask.length > 40,
    sum: / = \?$/.test(p.ask) ? `${short} = ${print(p.ans)}` : `${print(p.ans)}${p.unit && p.unit.length < 9 ? ' ' + p.unit : ''}`,
  };
}
