// family.js (server): keeps one small file for each family, so a player can go on with his game on another device.
// The family code is the only key. It comes in the body, never in an address, and only a hash of it is stored.
import { createHash, randomUUID } from 'node:crypto';
export const SHAPE = /^[A-Z]{3,7}(-[A-Z]{3,7}){3}-\d{2}$/, SLOTS = 6, MAX = 450000;
const say = (status, o) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
const nameOf = (code) => `family/${createHash('sha256').update('wildblocks family ' + code).digest('hex')}.json`;
const okDoc = (d) => d && typeof d === 'object' && typeof d.json === 'string' && typeof d.name === 'string' && d.name.length <= 24 && Number.isFinite(d.rev) && Number.isFinite(d.at);

// box: { read(name) -> { text, tag } | null, write(name, text, tag | null) -> true, or false when somebody else wrote first }
export function makeHandler(box) {
  return async (request) => {
    let q; try { const t = await request.text(); if (t.length > MAX) return say(413, { error: 'big' }); q = JSON.parse(t); } catch { return say(400, { error: 'bad' }); }
    const code = String(q?.code || ''); if (!SHAPE.test(code)) return say(400, { error: 'code' }); const name = nameOf(code);
    try {
      if (q.op === 'new') return (await box.write(name, JSON.stringify({ v: 1, slots: {} }), null)) ? say(200, { ok: 1 }) : say(409, { error: 'taken' });
      if (q.op === 'all') { const f = await box.read(name); return f ? say(200, { slots: JSON.parse(f.text).slots }) : say(404, { error: 'none' }); }
      if (q.op === 'put' || q.op === 'del') {
        const i = q.i; if (!Number.isInteger(i) || i < 0 || i >= SLOTS || (q.op === 'put' && !okDoc(q.doc))) return say(400, { error: 'bad' });
        for (let k = 0; k < 5; k++) { // a brother may be saving in the same second: read again and try again
          const f = await box.read(name); if (!f) return say(404, { error: 'none' }); const d = JSON.parse(f.text), had = d.slots[i];
          if (q.op === 'put') { if ((had?.t || null) !== (q.t || null)) return say(409, { error: 'newer' }); d.slots[i] = { name: q.doc.name, rev: q.doc.rev, at: q.doc.at, json: q.doc.json, t: randomUUID() }; } else delete d.slots[i];
          const text = JSON.stringify(d); if (text.length > MAX * SLOTS) return say(413, { error: 'big' });
          if (await box.write(name, text, f.tag)) return say(200, { t: d.slots[i]?.t || null }); await new Promise(r => setTimeout(r, 60 + Math.random() * 200));
        } return say(503, { error: 'busy' });
      } return say(400, { error: 'op' });
    } catch (e) { console.error('family', q.op, e?.name, e?.message); return say(500, { error: 'store' }); }
  };
}
