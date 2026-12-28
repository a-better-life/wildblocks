// merge.js: the shape of s.school, and how two devices' copies become one. No imports, so the save code stays light.
export const NEW = 0, LEARNING = 1, PASSED = 2, KNEW = 3;
export const MAX_TESTS = 14, MAX_LOG = 40;

export const fresh = () => ({ v: 1, g: -1, at: null, att: 0, set: { days: [1, 2, 3, 4, 5], mins: 10, t: 0 }, wk: {}, best: {}, time: {}, tests: [], log: [], placed: 0, fx: {}, did: {} });
// The school part of a save, always complete, even from an old or half-broken save.
export function schoolOf(save) {
  const a = fresh(), o = save.school;
  if (!o || typeof o !== 'object') return (save.school = a);
  for (const k in a) if (o[k] == null || typeof o[k] !== typeof a[k] && a[k] !== null) o[k] = a[k];
  o.set = { ...a.set, ...o.set };
  return o;
}

// ---------- two devices ----------
const newer = (a, b, k = 't') => ((a?.[k] || 0) >= (b?.[k] || 0) ? [a, b] : [b, a]);
function mergeWeek(a, b) {
  if (!a || !b) return { ...(a || b) };
  const [n, o] = newer(a, b), far = n.s === o.s ? (n.s === LEARNING && !n.again && o.d > n.d && !o.again ? o : n) : n.s > o.s ? n : o;
  const out = { ...far, r: Math.max(a.r, b.r), n: Math.max(a.n, b.n) };
  if (n.t) out.t = n.t;
  if (out.r > out.n) out.r = out.n;
  if (a.sc || b.sc) out.sc = Math.max(a.sc || 0, b.sc || 0);
  if (a.ow || b.ow) out.ow = Math.max(a.ow || 0, b.ow || 0);
  if (!(a.pl && b.pl) && (a.pl || b.pl) && out.s >= PASSED && (a.pl ? b : a).s >= PASSED) delete out.pl; // on one device he really showed it
  if (a.k || b.k) out.k = Math.max(a.k || 0, b.k || 0);
  if (n.s >= PASSED && o.s >= PASSED) { out.b = n.b; out.u = n.u; if (n.lost) out.lost = 1; else delete out.lost; }
  return out;
}
const union = (a, b, key, max) => {
  const m = new Map([...a, ...b].map((x) => [key(x), x]));
  return [...m.values()].sort((x, y) => (x.t ?? x[0]) - (y.t ?? y[0])).slice(-max);
};
const most = (a, b) => { const o = { ...a }; for (const k in b) o[k] = Math.max(o[k] || 0, b[k]); return o; };
// Nothing he learned on either device is ever lost.
export function mergeSchool(a, b) {
  if (!a || !b) return a || b || null;
  a = schoolOf({ school: { ...a } });
  b = schoolOf({ school: { ...b } });
  const [n] = newer(a, b, 'att'), out = { ...fresh(), g: n.g, at: n.at, att: n.att, wk: {} };
  if (out.g < 0) Object.assign(out, { g: Math.max(a.g, b.g), at: a.at || b.at });
  for (const id of new Set([...Object.keys(a.wk), ...Object.keys(b.wk)])) out.wk[id] = mergeWeek(a.wk[id], b.wk[id]);
  out.set = { ...newer(a.set, b.set)[0] };
  out.best = most(a.best, b.best);
  out.time = most(a.time, b.time);
  out.tests = union(a.tests, b.tests, (x) => `${x.id}${x.kind}${x.t}`, MAX_TESTS);
  out.log = union(a.log, b.log, (x) => x.join('|'), MAX_LOG);
  out.placed = Math.max(a.placed || 0, b.placed || 0);
  for (const k of new Set([...Object.keys(a.fx), ...Object.keys(b.fx)])) out.fx[k] = (a.fx[k]?.[3] || 0) >= (b.fx[k]?.[3] || 0) ? a.fx[k] : b.fx[k]; // the copy that was asked more often
  for (const d of new Set([...Object.keys(a.did), ...Object.keys(b.did)])) out.did[d] = [0, 1, 2, 3].map((i) => Math.max(a.did[d]?.[i] || 0, b.did[d]?.[i] || 0));
  const mid = newer(a.mid, b.mid)[0];
  if (mid && !(out.wk[mid.id]?.s >= PASSED && a.fin !== b.fin)) out.mid = mid;
  if (a.fin || b.fin) out.fin = Math.max(a.fin || 0, b.fin || 0);
  if (n.now) out.now = n.now;
  for (const k of ['trip', 'grad', 'pz']) if (a[k] || b[k]) out[k] = most(a[k] || {}, b[k] || {});
  return out;
}
