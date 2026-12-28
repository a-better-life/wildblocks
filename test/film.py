"""film.py out.jpg world island level accuracy seconds every: a contact sheet of the robot really playing."""
import sys; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__))); from play import Game; import subprocess, os
out, w, i, lvl, acc, secs, every = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]), float(sys.argv[5]), float(sys.argv[6]), float(sys.argv[7])
g = Game(1024, 700); g.new('ACE', seen=lvl > 0); 
if lvl > 0: g.level(lvl)
g.js(f"Bot.acc={acc}; Bot.think=2.2"); g.stage(w, i, seed=int(os.environ.get('SEED', '77'))); fs = []; t = 0; log = []
while t < secs:
    g.run(every); t += every; f = f'/tmp/film_{os.getpid()}_{len(fs):03d}.jpg'; g.shot(f); fs.append(f); s = g.info(); log.append((round(t, 1), s['type'], s['ask'], s['hp'], s['tries'], s['right']))
    if s['done']: break
for l in log: print(*l)
print('errors', [e for e in g.err if '404' not in e][:5]); g.close(); subprocess.run(['python3', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sheet.py'), out, '4', '620', *fs])
