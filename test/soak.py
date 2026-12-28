"""Robot plays whole islands and reports anything stuck or broken. usage: soak.py '[[w,i,level,seed,puzzle|null],...]'"""
import sys, json, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from play import Game
g = Game(); g.new('SOAK'); bad = 0
for w, i, lvl, seed, pz in json.loads(sys.argv[1]):
    g.level(lvl); o = dict(seed=seed); 
    if pz and pz.startswith('day:'): o['daily'] = dict(day='2026-01-%02d' % (seed % 28 + 1), twist=pz[4:])
    elif pz and pz.startswith('plan:'): o['daily'] = dict(day='2026-01-%02d' % (seed % 28 + 1), plan=pz[5:].split('/')[0], twist=pz[5:].split('/')[1])
    elif pz == 'gold': o['gold'] = 1
    elif pz: o['puzzle'] = pz
    if i > 5: o.update(endless=True, floor=i); 
    g.stage(w, min(i, 5), **o); g.js("Bot.acc=.85;Bot.think=1.2;Bot.key=null;Bot.wantV=null"); t = g.run(420, stop="()=>!!WB.ST.stageState()?.done"); n = g.info(); e = [x for x in g.err if '404' not in x]; g.err.clear(); ok = n['done'] and not e; bad += not ok
    print('OK ' if ok else 'BAD', w, i, pz, f"{t:.0f}s tries {n['tries']} right {n['right']} hp {n['hp']} falls {n['falls']}", '' if ok else (n, e[:3]), flush=True); 
    if not n['done']: g.shot(f'/tmp/soak_{os.getpid()}_{w}{i}.jpg')
    g.js("Bot.log=[]"); g.run(2.6, bot=False)
print('bad', bad); g.close()
