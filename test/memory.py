"""Plays islands and watches graphics memory. It must stay flat."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from play import Game
g = Game(800, 560); g.new('MEM'); g.level(9); out = []
for k in range(int(sys.argv[1]) if len(sys.argv) > 1 else 10):
    g.js("WB.cur().egg.warm=0;WB.cur().prizes=5;WB.cur().stars={}"); g.stage(k % 6, 1 + k % 4, seed=50 + k); g.js("Bot.acc=.85;Bot.think=.8;Bot.key=null;Bot.wantV=null"); 
    for _ in range(40):
        g.run(5, dt=1/24, stop="()=>!!WB.ST.stageState()?.done"); g.js("WB.draw()")
        if g.info()['done']: break
    d = g.info()['done']; g.run(1.5, bot=False); g.js("WB.ST.leaveStage()"); g.js("void WB.SC.map(0)"); g.g.wait_for_timeout(900); g.js("WB.draw()"); m = g.js("({g:WB.view.r.info.memory.geometries,t:WB.view.r.info.memory.textures,p:WB.view.r.info.programs.length})"); out.append(m); print(k, d, m, [e for e in g.err if '404' not in e][:2], flush=True); g.err.clear()
g.close()
