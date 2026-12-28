// One family code, two devices, one server: his spot follows him and nobody's game gets lost.
import { makeHandler } from '../api/_family.js';
let fails = 0; const check = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); }, sleep = (ms) => new Promise(r => setTimeout(r, ms));
const files = new Map(); let n = 0, ops = { read: 0, write: 0 }, clash = 0;
const box = { async read(k) { ops.read++; await sleep(2); const f = files.get(k); return f ? { ...f } : null; }, async write(k, text, tag) { ops.write++; await sleep(2); const f = files.get(k); if (clash-- > 0) return false; if ((f?.tag || null) !== tag) return false; files.set(k, { text, tag: 'e' + ++n }); return true; } };
const H = makeHandler(box), hit = async (o, raw) => { const r = await H(new Request('http://x/api/save', { method: 'POST', body: raw ?? JSON.stringify(o) })); return [r.status, await r.json()]; };
const doc = (o = {}) => ({ name: 'A', rev: 1, at: 1, json: '{}', ...o }), C = 'TIGER-PIZZA-ROCKET-MOON-47';
{ // the server by itself
  check((await hit({ op: 'all', code: C }))[0] === 404, 'an unknown code is not found, and not made'); check((await hit({ op: 'put', code: C, i: 0, doc: doc() }))[0] === 404 && !files.size, 'nothing can be written under an unknown code');
  check((await hit({ op: 'new', code: C }))[0] === 200, 'a new family'); check((await hit({ op: 'new', code: C }))[0] === 409, 'the same code is never given out twice'); const a = await hit({ op: 'put', code: C, i: 0, doc: doc() }); check(a[0] === 200 && a[1].t, 'saves a player');
  check((await hit({ op: 'put', code: C, i: 0, doc: doc({ rev: 2 }) }))[0] === 409, 'an old page cannot write over a newer game'); check((await hit({ op: 'put', code: C, i: 0, t: a[1].t, doc: doc({ rev: 2 }) }))[0] === 200, 'the page with the last copy can');
  clash = 2; check((await hit({ op: 'put', code: C, i: 1, doc: doc() }))[0] === 200, 'two saves in the same second: both kept'); const l = (await hit({ op: 'all', code: C }))[1].slots; check(l[0].rev === 2 && l[1].rev === 1, 'and both are there');
  for (const [m, o, raw] of [['no words', null, '{oops'], ['a wrong shape of code', { op: 'all', code: '../../x' }], ['slot 9', { op: 'put', code: C, i: 9, doc: doc() }], ['no doc', { op: 'put', code: C, i: 0 }], ['unknown op', { op: 'list', code: C }]]) check((await hit(o, raw))[0] === 400, 'refused: ' + m); check((await hit({ op: 'put', code: C, i: 2, doc: doc({ json: 'x'.repeat(5e5) }) }))[0] === 413, 'refused: far too big');
  check(![...files.keys()].join().includes('TIGER') && ![...files.values()].some(f => f.text.includes('TIGER')), 'the code itself is stored nowhere');
}
let N = 0, down = false, clock = 0; const realNow = Date.now; Date.now = () => realNow() + clock;
async function device(ls = {}) { // its own storage and its own copy of the modules
  const me = { ls, on() { globalThis.localStorage = { getItem: (k) => ls[k] ?? null, setItem: (k, v) => { ls[k] = v; }, removeItem: (k) => { delete ls[k]; } }; globalThis.window = {}; globalThis.location = { protocol: 'https:' }; } };
  globalThis.fetch = async (u, o) => { if (down) throw new TypeError('no internet'); return H(new Request('http://x' + u, { method: 'POST', body: o.body })); }; me.on(); me.m = await import(`../js/save.js?d=${++N}`); await me.m.loadAll(); return me;
}
{ // iPad has his game, the phone joins, he goes back and forth
  files.clear(); const pad = await device(); pad.m.store.slots[0] = pad.m.fresh('SAMMY'); pad.m.pickSlot(0); pad.m.cur().gems = 77; pad.m.cur().stars = { '0-0': 7 }; pad.m.getBrain().next(); pad.m.saveNow(true); check(!pad.m.store.db, 'without a code nothing leaves the device');
  const code = await pad.m.shareStart(); await sleep(60); check(/^[A-Z-]+-\d\d$/.test(code) && pad.m.shareInfo().ok, 'the iPad made a code');
  const ph = await device(); check(!(await ph.m.shareJoin('TIGER-PIZZA-ROCKET-MOON-11')) && !ph.m.shareInfo().code, 'a wrong code is not kept'); check(await ph.m.shareJoin(code), 'the phone joins'); await sleep(60); check(ph.m.store.slots[0]?.name === 'SAMMY' && ph.m.store.slots[0].gems === 77 && ph.m.store.slots[0].stars['0-0'] === 7, 'his game is on the phone');
  ph.m.pickSlot(0); ph.m.cur().gems = 120; ph.m.cur().stars['0-1'] = 3; ph.m.saveNow(); await sleep(40); ph.m.saveNow(true); await sleep(80); check(ops.write > 0 && JSON.parse(JSON.parse([...files.values()][0].text).slots[0].json).gems === 120, 'he puts the phone down: saved at once, even with nothing new since the last save');
  pad.on(); clock += 10000; await sleep(450); await pad.m.recheck(); check(pad.m.cur().gems === 120 && pad.m.cur().stars['0-1'] === 3, 'back on the iPad he goes on from the same spot');
  // both play at the same time
  pad.m.cur().stars['0-2'] = 7; pad.m.cur().gems = 130; pad.m.saveNow(true); await sleep(60); ph.on(); ph.m.cur().stars['1-0'] = 1; ph.m.saveNow(true); await sleep(200); const s = JSON.parse(JSON.parse([...files.values()][0].text).slots[0].json); check(s.stars['0-2'] === 7 && s.stars['1-0'] === 1 && s.gems === 130, 'both played at once: the best of both is kept');
  // no internet on a trip
  down = true; ph.m.cur().gems = 500; ph.m.cur().stars['1-1'] = 7; ph.m.saveNow(true); await sleep(60); check(ph.m.store.fail && JSON.parse(ph.ls['wildblocks-v1']).slots[0].gems === 500, 'no internet: safe on the device'); down = false; const again = await device(ph.ls); await sleep(120); check(JSON.parse(JSON.parse([...files.values()][0].text).slots[0].json).gems === 500, 'next time the game opens it goes out by itself');
  // an old iPad page that slept through all this
  pad.on(); pad.m.cur().gems = 131; pad.m.saveNow(true); await sleep(200); const z = JSON.parse(JSON.parse([...files.values()][0].text).slots[0].json); check(z.stars['1-1'] === 7 && z.gems === 500, 'an old page never undoes newer play');
}
{ // a phone that already has its own hero
  files.clear(); const pad = await device(); pad.m.store.slots[0] = pad.m.fresh('SAMMY'); pad.m.store.slots[0].made = 5; pad.m.pickSlot(0); pad.m.cur().gems = 9; pad.m.saveNow(true); const code = await pad.m.shareStart(); await sleep(60);
  const ph = await device(); ph.m.store.slots[0] = ph.m.fresh('DAD'); ph.m.store.slots[0].made = 6; ph.m.pickSlot(0); ph.m.cur().gems = 3; ph.m.saveNow(true); await ph.m.shareJoin(code); await sleep(1200); const names = ph.m.store.slots.filter(Boolean).map(s => s.name + s.gems); check(names.join() === 'SAMMY9,DAD3', 'both heroes are kept: ' + names); check(Object.values(JSON.parse([...files.values()][0].text).slots).length === 2, 'and both are online');
  pad.on(); clock += 10000; await pad.m.look(); check(pad.m.store.slots.filter(Boolean).length === 2, 'the iPad sees Dad too');
}
{ // how often it saves while he plays for an hour
  files.clear(); const d = await device(); d.m.store.slots[0] = d.m.fresh('W'); d.m.pickSlot(0); d.m.saveNow(true); await d.m.shareStart(); await sleep(60); const w = ops.write, T = globalThis.setTimeout; const jobs = []; globalThis.setTimeout = (f, ms, ...a) => { if (ms > 3000 && ms !== 15000) { const j = { at: Date.now() + ms, f }; jobs.push(j); return j; } return T(f, ms, ...a); }; const C0 = globalThis.clearTimeout; globalThis.clearTimeout = (j) => { const i = jobs.indexOf(j); if (i >= 0) jobs.splice(i, 1); else C0(j); };
  for (let t = 0; t < 360; t++) { clock += 10000; for (const j of jobs.filter(x => x.at <= Date.now())) { jobs.splice(jobs.indexOf(j), 1); j.f(); } await new Promise(r => T(r, 6)); d.m.cur().gems++; d.m.saveNow(); } globalThis.setTimeout = T; globalThis.clearTimeout = C0; check(ops.write - w <= 26 && ops.write - w >= 20, `an hour of play is ${ops.write - w} saves (about 2,000 a month are free)`);
}
console.log(fails ? `${fails} FAILED` : 'ALL PASS'); process.exit(fails ? 1 : 0);
