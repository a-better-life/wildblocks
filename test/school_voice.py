"""Does speak() play the right piece of a recorded pack? Builds a small fake pack (each line is a tone of its own pitch), then listens to what comes out."""
import sys, os, json, subprocess, struct, math, wave, tempfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from school_kid import Kid
tmp = tempfile.mkdtemp(); rate = 24000; lines = ['Trade ten ones for one ten.', 'So 38 plus 27 is 65. That is a 65 pea burp!', 'Yes!', 'Look at all those ones. Can you count them for me, one by one?']; hz = [300, 520, 800, 1200]; lens = [1.4, 2.9, 0.6, 3.3]
pcm = []; index = []
for f, d in zip(hz, lens):
    index.append([round(len(pcm) / rate, 3), d]); pcm += [int(12000 * math.sin(2 * math.pi * f * i / rate)) for i in range(int(d * rate))] + [0] * int(0.25 * rate)
w = wave.open(tmp + '/a.wav', 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(rate); w.writeframes(struct.pack('<%dh' % len(pcm), *pcm)); w.close()
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp + '/a.wav', '-ac', '1', '-ar', '24000', '-b:a', '40k', '-write_xing', '0', tmp + '/fake.mp3'], check=True); mp3 = open(tmp + '/fake.mp3', 'rb').read()
bad = 0
for ranged in (True, False):
    k = Kid('ipad', pace=1)
    def serve(route):
        h = route.request.headers.get('range')
        if ranged and h: a, b = h.split('=')[1].split('-'); route.fulfill(status=206, body=mp3[int(a):int(b) + 1], content_type='audio/mpeg')
        else: route.fulfill(status=200, body=mp3, content_type='audio/mpeg')
    k.pg.route('**/audio/school/fake.mp3', serve)
    r = k.ev("""async ([lines, index]) => { const v = K.vo, out = []; v.useIndex(Object.fromEntries(lines.map((l, i) => [v.lineId(l, 'prof'), ['fake', ...index[i]]]))); v.wake(); await new Promise((r) => setTimeout(r, 200));
      for (const l of lines) { const seen = new Set(); let top = 0; const t0 = performance.now(), go = setInterval(() => { top = Math.max(top, v.voice.level); }, 15); const ok = await v.speak(l, { onWord: (i) => seen.add(i) }); clearInterval(go); const b = await v.clip(v.lineId(l, 'prof')), d = b.getChannelData(0), a0 = Math.floor((b.skip + 0.1) * b.sampleRate); let z = 0; for (let i = a0; i < a0 + b.sampleRate * 0.3; i++) if (d[i] < 0 && d[i + 1] >= 0) z++; out.push({ hz: z / 0.3, ok, secs: (performance.now() - t0) / 1000, words: seen.size - 1, of: l.split(' ').length, top }); }
      const t0 = performance.now(), p = v.speak(lines[3]); await new Promise((r) => setTimeout(r, 300)); v.hush(); const cut = await p; return { out, clips: v.voice.clips, read: v.voice.read, cut, cutMs: performance.now() - t0 - 300, busy: v.voice.busy }; }""", [lines, index])
    ok = r['clips'] >= 5 and r['read'] == 0 and r['cut'] is False and r['cutMs'] < 80 and not r['busy'] and all(o['ok'] and abs(o['hz'] - f) < 12 and abs(o['secs'] - d) < 0.55 and o['words'] >= o['of'] - 1 and o['top'] > 0.25 for o, d, f in zip(r['out'], lens, hz)) and not k.errs
    bad += not ok; print('OK ' if ok else 'BAD', 'cut out by bytes' if ranged else 'whole pack', [(round(o['secs'], 2), d, o['words'], o['of'], round(o['top'], 2), round(o['hz'])) for o, d in zip(r['out'], lens)], {q: r[q] for q in ('clips', 'read', 'cut', 'cutMs')}, k.errs[:3]); k.close()
sys.exit(1 if bad else 0)
