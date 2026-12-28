// voice.js: the one place where lesson lines are spoken.   await speak('Trade ten ones for a ten.', { who: 'prof', onWord })
// A recorded clip plays when audio/school/index.json has one for this exact line, else the browser reads it.
// index.json = { lineId: [pack, startSeconds, lengthSeconds] }, sound in audio/school/<pack>.mp3 (constant bit rate, so a line can be cut out by itself).
// While it talks: voice.level (0 to 1) moves the mouth, onWord(i) says which word to light up.
import { hush as hushGame } from '../audio.js';
import { turn as phone } from '../turn.js';
import { lineId, sayable as spoken } from './lines.js';
export { lineId };

export const voice = { level: 0, who: 'prof', busy: false, on: true, pace: 1, clips: 0, read: 0 };
let index = null, ctx = null, out = null, now = null, turn = 0;
const packs = {}, bufs = new Map(), LEAD = 0.15; // seconds of silence taken along before a line

// ---------- recorded clips ----------
const DIR = new URL('../../audio/school/', import.meta.url);
export async function loadVoices() {
  if (index) return index;
  try {
    const r = await fetch(new URL('index.json', DIR));
    index = r.ok ? await r.json() : {};
  } catch { index = {}; }
  return index;
}
export const useIndex = (i) => (index = i); // for tests
// Must be called from a touch, or Apple devices stay silent.
export function wake() {
  try {
    if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); out = ctx.createGain(); out.connect(ctx.destination); }
    if (ctx.state !== 'running') ctx.resume?.();
  } catch { /* no sound on this device */ }
}
const RATE1 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], RATE2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160];
// Reads the first sound frame of an mp3: where it starts and how many bytes are one second.
function mp3Head(u) {
  let i = u[0] === 0x49 && u[1] === 0x44 && u[2] === 0x33 ? 10 + (u[6] << 21 | u[7] << 14 | u[8] << 7 | u[9]) : 0;
  for (; i < u.length - 4; i++) if (u[i] === 0xff && (u[i + 1] & 0xe6) === 0xe2) {
    const kbps = ((u[i + 1] >> 3 & 3) === 3 ? RATE1 : RATE2)[u[i + 2] >> 4];
    if (kbps) return { at: i, bps: kbps * 125 };
  }
  return null;
}
async function packOf(name) {
  return (packs[name] ||= (async () => {
    const url = new URL(`${name}.mp3`, DIR), r = await fetch(url, { headers: { Range: 'bytes=0-8191' } }), u = new Uint8Array(await r.arrayBuffer());
    if (!r.ok) throw new Error('no pack ' + name);
    const head = mp3Head(u);
    if (!head) throw new Error('not an mp3');
    return { url, ...head, all: r.status === 206 ? null : u };
  })().catch((e) => { delete packs[name]; throw e; }));
}
export async function clip(id) {
  if (bufs.has(id)) return bufs.get(id);
  const [name, start, len] = index[id], p = await packOf(name), from = Math.max(0, start - LEAD), a = Math.floor(p.at + from * p.bps), z = Math.ceil(p.at + (start + len + 0.12) * p.bps);
  let bytes = p.all?.slice(a, z).buffer;
  if (!bytes) bytes = await (await fetch(p.url, { headers: { Range: `bytes=${a}-${z}` } })).arrayBuffer();
  const buf = await ctx.decodeAudioData(bytes);
  buf.skip = Math.max(0, start - from - 0.03); // the first bit of a cut mp3 is noise or silence
  bufs.set(id, buf);
  if (bufs.size > 40) bufs.delete(bufs.keys().next().value);
  return buf;
}
// Fetches the next lines ahead of time so there is no wait between steps.
export const prepare = (lines) => { if (ctx && index) for (const [t, w] of lines) { const id = lineId(t, w); if (index[id] && !bufs.has(id)) clip(id).catch(() => {}); } };

// ---------- which word is it now ----------
// Long words and numbers take longer to say, so every printed word gets a share of the time.
export const wordsOf = (text) => String(text).trim().split(/\s+/);
const shares = (words) => {
  const w = words.map((t) => spoken(t).length + 1.5 + (/[.!?]$/.test(t) ? 5 : /,$/.test(t) ? 2 : 0));
  let sum = 0;
  const ends = w.map((v) => (sum += v));
  return ends.map((e) => e / sum);
};
const wordAt = (ends, k) => { const i = ends.findIndex((e) => k < e); return i < 0 ? ends.length - 1 : i; };
const guess = (text) => 0.35 + spoken(text).length / 14.5; // seconds a calm reader needs

export function hush() {
  turn++;
  if (now) { now.stop(); now = null; }
  voice.busy = false;
  voice.level = 0;
  hushGame();
}
// While the phone asks to be turned, nobody talks. The line starts again afterwards.
addEventListener('wb-turn', () => { if (phone.on && now) { const n = now; now = null; n.stop(); } });
// Says a line. Resolves true when it is finished, false when something else cut in.
export async function speak(text, o = {}) {
  hush();
  if (!text) return true;
  const mine = turn, who = o.who || 'prof', words = wordsOf(o.show || text), ends = shares(words), tell = (i) => o.onWord?.(i);
  voice.who = who;
  voice.busy = true;
  let ok = false;
  try {
    const id = lineId(text, who);
    for (;;) {
      if (phone.on) await phone.back;
      if (mine !== turn) break;
      if (!voice.on || voice.pace < 1) ok = await silent(text, ends, tell, mine);
      else if (index?.[id] && ctx?.state === 'running') ok = await playClip(id, ends, tell, mine).catch(() => readAloud(text, who, ends, tell, mine));
      else ok = await readAloud(text, who, ends, tell, mine);
      if (!phone.on) break;
    }
  } finally {
    if (mine === turn) { voice.busy = false; voice.level = 0; now = null; tell(-1); }
  }
  return ok && mine === turn;
}
const frames = (f) => { let on = true; const go = () => { if (on) { f(); requestAnimationFrame(go); } }; go(); return () => (on = false); };

async function playClip(id, ends, tell, mine) {
  const buf = await clip(id);
  if (mine !== turn) return false;
  voice.clips++;
  const src = ctx.createBufferSource(), data = buf.getChannelData(0), t0 = ctx.currentTime - buf.skip;
  src.buffer = buf;
  src.connect(out);
  return new Promise((res) => {
    const stop = frames(() => {
      const t = ctx.currentTime - t0, i = Math.floor(t * buf.sampleRate);
      let e = 0;
      for (let k = 0; k < 900; k += 3) e += Math.abs(data[i + k] || 0);
      voice.level += (Math.min(1, (e / 300) * 6) - voice.level) * 0.5;
      tell(wordAt(ends, (t - buf.skip) / Math.max(0.2, buf.duration - buf.skip - 0.14)));
    });
    now = { stop() { stop(); src.onended = null; try { src.stop(); } catch { /* not started */ } res(false); } };
    src.onended = () => { stop(); res(true); };
    src.start(0, buf.skip);
  });
}
let picked = null;
function pickVoice(s) {
  const all = s.getVoices().filter((v) => /^en/i.test(v.lang)), like = (re) => all.find((v) => re.test(v.name));
  return like(/samantha|ava|allison|evan|google us english|aria|jenny|guy/i) || all.find((v) => /en[-_]US/i.test(v.lang)) || all[0] || null;
}
function readAloud(text, who, ends, tell, mine) {
  const s = window.speechSynthesis, say = spoken(text), secs = guess(text);
  if (!s || !window.SpeechSynthesisUtterance || !(picked ||= pickVoice(s))) return silent(text, ends, tell, mine, 1);
  voice.read++;
  return new Promise((res) => {
    const u = new SpeechSynthesisUtterance(say), t0 = performance.now();
    let k = 0, kt = t0, marks = 0, over = false;
    const end = (ok) => { if (over) return; over = true; stop(); clearTimeout(late); res(ok); };
    u.voice = picked;
    u.lang = picked.lang;
    u.rate = who === 'blip' ? 1.05 : 0.92;
    u.pitch = who === 'blip' ? 1.6 : 0.85;
    u.onboundary = (e) => { marks++; k = e.charIndex / say.length; kt = performance.now(); };
    u.onend = () => end(true);
    u.onerror = () => end(true);
    const stop = frames(() => {
      const t = performance.now(), at = marks ? k + Math.min(0.12, (t - kt) / 1000 / secs) : (t - t0) / 1000 / secs;
      voice.level = 0.28 + 0.3 * Math.abs(Math.sin(t * 0.016)) + 0.18 * Math.sin(t * 0.037);
      tell(wordAt(ends, at));
    });
    const late = setTimeout(() => end(true), secs * 2200 + 2500); // some browsers never say they are done
    now = { u, stop() { u.onend = u.onerror = null; try { s.cancel(); } catch { /* fine */ } end(false); } };
    s.speak(u);
  });
}
// No sound: the words still light up at a reading pace.
function silent(text, ends, tell, mine, slow = 0.8) {
  const secs = guess(text) * slow * voice.pace;
  return new Promise((res) => {
    const t0 = performance.now(), end = (ok) => { stop(); clearTimeout(tm); res(ok); };
    const stop = frames(() => { const k = (performance.now() - t0) / 1000 / secs; voice.level = 0.3 + 0.3 * Math.abs(Math.sin(k * secs * 14)); tell(wordAt(ends, k)); });
    const tm = setTimeout(() => end(true), secs * 1000);
    now = { stop: () => end(false) };
    void mine;
  });
}
