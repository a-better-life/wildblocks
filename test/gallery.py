"""Pictures of every screen and every kind of math. usage: gallery.py outdir width height"""
import sys, os; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__))); from play import Game
out = sys.argv[1]; w, h = int(sys.argv[2]), int(sys.argv[3]); only = sys.argv[4].split(',') if len(sys.argv) > 4 else None; os.makedirs(out, exist_ok=True); g = Game(w, h); W = g.g.wait_for_timeout
def do(n): return not only or n in only
def shot(n): g.shot(f'{out}/{n}.jpg'); e = [x for x in g.err if '404' not in x]; print(n, e[:3]) if e else None; g.err.clear()
g.idle(1); 
if do('title'): shot('title')
if do('players'): g.js("void WB.SC.players()"); g.idle(.2); shot('players')
if do('creator'): g.js("import('./js/save.js').then(m=>{m.pickSlot(0);WB.SC.creator(true)})"); W(300); g.idle(1); shot('creator')
g.new('ACE'); g.level(9); g.js("(()=>{const s=WB.cur(); s.gems=235; s.pets={fox:2,bunny:1,penguin:1,octo:3,dragon:1,frog:1}; s.pet='fox'; for(let i=0;i<5;i++) s.stars['0-'+i]=[7,3,5,1,3][i]; s.stars['1-0']=3; s.egg.warm=17; s.hats.push('viking','dino'); s.look.hat='viking'; Object.assign(s.blocks,{grass:40,wood:30,stone:20,gold:8,glass:9,tnt:4,bounce:3,glow:5}); s.stat.best=6; s.prizes=1; s.gift={day:'x',n:1};})()")
if do('map'): g.js("WB.SC.map(1)"); W(700); g.idle(.6); shot('map')
if do('map0'): g.js("WB.SC.map(0)"); W(700); g.idle(.6); shot('map0'); g.js("WB.SC.map(3)"); W(700); g.idle(.6); shot('map3')
F = {'twins': ('add20', 0), 'trio': ('three', 1), 'gulper': ('part20', 2), 'pair': ('make10', 0), 'blockhead': ('sub20', 3), 'chonk': ('place50', 0), 'pack': ('grp2', 4), 'sharer': ('share2', 5), 'greedy': ('cmp100', 1), 'worm': ('skip10', 2), 'floater': ('line100', 0), 'blockbig': ('sub22', 5), 'packbig': ('grp34', 2)}
for i, (k, (sk, w_)) in enumerate(F.items()):
    if not (do(k) or do('foes')): continue
    g.stage(w_, 2, seed=100 + i, puzzle='mine'); g.js("""([k,sk]) => { const G = WB.G, q = G.S.R[1]; G.S.R[1].waves = []; WB.H.pos.set(q.cx, q.y, q.cz + 3); WB.ST.stageState().act.add(0); WB.ST.stageState().act.add(1); G.snap = true; G.fight = true; G.focus = { x: q.cx, z: q.cz, k: .5 }; const real = k.replace('big',''); let f, n = 0; do { if (f) { G.scene.remove(f.g); WB.FO.foes.length = 0; G.target = null; } const p = WB.getBrain().next({ skill: sk }); f = WB.FO.makeFoe(p, q.cx + .5, q.cz - 1.5, q); } while (f.kind !== real && n++ < 30); window.F = f; }""", [k, sk]); g.idle(3.2); g.js("WB.ui.bubble(null)"); shot('foe_' + k)
    if k in ('twins', 'blockhead', 'gulper', 'pack', 'worm', 'blockbig', 'greedy', 'sharer', 'chonk'): g.js("WB.FO.showHint(F, false)"); W(1500); g.idle(.3); shot('hint_' + k)
    if k == 'twins': g.js("Bot.acc=1;Bot.think=.1;Bot.key=null"); g.run(1.05); shot('burp')
    if k == 'gulper': g.js("Bot.acc=0;Bot.think=.1;Bot.key=null"); g.run(1.2); shot('wrong'); g.js("Bot.acc=1")
def room(n, w_, i, puz, t, seed=5):
    g.stage(w_, i, seed=seed, puzzle=puz); g.js("""(ty) => { const S = WB.G.S, st = WB.ST.stageState(), q = S.R.find(r => r.type === ty), k = q.id; for (let i = 0; i < k; i++) st.act.add(i); WB.H.pos.set(ty === 'stones' || ty === 'parkour' ? q.cx : q.cx, q.y, ty === 'stones' || ty === 'parkour' ? q.zS + 1 : q.cz + 3); WB.H.safe.copy(WB.H.pos); WB.G.snap = true; }""", puz); g.idle(t); g.js("WB.ui.bubble(null)"); shot(n)
if do('soccer'): room('soccer', 0, 4, 'soccer', 2.2)
if do('mine'): room('mine', 2, 1, 'mine', 2.2)
if do('stones'): room('stones', 1, 4, 'stones', 2.2)
if do('parkour'): room('parkour', 3, 1, 'parkour', 1.5)
if do('vault'): room('vault', 4, 1, 'vault', 1.2); g.js("(()=>{const q=WB.G.S.R.find(r=>r.type==='vault'); WB.H.pos.set(q.cx,q.y,q.cz-Math.round(q.rz*.42)+2)})()"); g.idle(.4); W(300); shot('vault_dial'); g.js("WB.ui.screen(null);WB.G.paused=false")
if do('bridge'):
    g.stage(0, 1, seed=7); g.js("(()=>{const S=WB.G.S,st=WB.ST.stageState(),q=S.R[1],k=S.G[1]; st.act.add(0);st.act.add(1); WB.H.pos.set(k.lane,q.y,k.za+1.4); WB.H.safe.copy(WB.H.pos); WB.G.snap=true;})()"); g.idle(1); shot('bridge'); g.js("Bot.acc=1;Bot.think=.2"); g.run(1.0); shot('bridge2'); g.run(2.2); shot('bridge3')
if do('boss'):
    g.js("WB.getBrain()"); g.stage(0, 5, seed=9); g.js("""() => { const S = WB.G.S, st = WB.ST.stageState(), q = S.R.find(r => r.type === 'boss'); for (let i = 0; i < q.id; i++) st.act.add(i); WB.H.pos.set(q.cx, q.y, q.cz + 6); WB.H.safe.copy(WB.H.pos); WB.G.snap = true; }"""); g.idle(1.6); shot('boss1'); g.js("Bot.acc=1;Bot.think=1"); g.run(4.4); shot('boss2'); g.run(60, stop="()=>!!document.querySelector('#ask .num')"); g.idle(.5); shot('boss3'); g.run(90, stop="()=>WB.G.slow<1"); g.idle(.7); shot('boss4')
if do('wild'): g.stage(2, 2, seed=8); g.idle(1); g.js("WB.H.wild=1; WB.G.goWild(); WB.G.move.x=1;"); g.idle(.9); shot('wild')
if do('cards'): g.js("void WB.ST.powerCards()"); W(700); shot('cards'); g.js("WB.ui.screen(null);WB.G.paused=false")
if do('results'): g.stage(1, 2, seed=8); g.idle(.5); g.js("(()=>{const st=WB.ST.stageState(), q=st&&WB.G.S.R.at(-1); st.snail=true; st.freed=13; st.gems=62; st.right=15; st.learned=['add20']; WB.H.comboBest=7; st.act.add(q.id); WB.H.pos.set(q.cx,q.y,q.cz-1.4); WB.G.snap=true;})()"); g.idle(2.4); W(900); g.idle(1.5); shot('results')
if do('home'): g.js("(()=>{const h=WB.cur().home={}; for(let x=-3;x<=3;x++)for(let z=-4;z<=-1;z++)for(let y=0;y<3;y++) if(x===-3||x===3||z===-4||z===-1) if(!(x===0&&z===-1&&y<2)) h[`${x},${y},${z}`]=y===1&&(x+z)%2===0?'glass':y===2?'wood':'stone'; h['5,0,2']='tnt';h['6,0,2']='tnt';h['5,1,2']='gold';h['8,0,-2']='bounce'; WB.SC.homeIsland()})()"); W(800); g.idle(1.5); shot('home'); g.js("document.querySelector('#hbuild').click()"); W(100); g.idle(.3); g.js("WB.ui.bubble(null)"); shot('build')
if do('pets'): g.js("WB.SC.petBook(()=>{})"); W(900); shot('pets')
if do('shop'): g.js("WB.SC.shop(()=>{})"); W(400); shot('shop')
if do('hatch'): g.js("WB.cur().egg={warm:30,rar:2}; WB.SC.hatch(()=>{})"); W(800); g.idle(.5); shot('hatch1'); [ (g.js("document.querySelector('#tap')?.click()"), g.idle(.3)) for _ in range(5)]; g.idle(2.2); W(200); shot('hatch2')
if do('grown'): g.js("(()=>{const B=WB.getBrain(); for(let i=0;i<60;i++){const p=B.next(); B.record(p,{ok:Math.random()<.85,ms:4000,tries:1,picked:p.bad[0]?.v});} WB.SC.grown(()=>{})})()"); W(200); shot('grown'); g.js("document.querySelector('#screen').scrollTop=1500"); shot('grown2'); g.js("WB.SC.gateGrown(()=>{})"); W(100); shot('gate')
if do('story'):
    g.stage(3, 2, seed=140, puzzle='mine'); g.js("() => { const G = WB.G, q = G.S.R[1]; q.waves = []; WB.H.pos.set(q.cx, q.y, q.cz + 3); WB.ST.stageState().act.add(0); WB.ST.stageState().act.add(1); G.snap = true; G.fight = true; G.focus = { x: q.cx, z: q.cz, k: .5 }; const p = WB.getBrain().next({ skill: 'add20', story: true }); window.F = WB.FO.makeFoe(p, q.cx + .5, q.cz - 1.5, q); }"); g.idle(3.2); g.js("WB.ui.bubble(null)"); shot('foe_story')
if do('loose'):
    g.stage(2, 3, seed=31); g.js("Bot.acc=1;Bot.think=1.5")
    for _ in range(200):
        g.run(.5)
        if g.js("()=>!!WB.G.loose?.length || !!WB.G.loose?.blocks"): break
    g.idle(.6); g.js("WB.ui.bubble(null)"); shot('loose')
if do('trophies'): g.js("WB.cur().stat.burps=137; WB.cur().stat.streak=14; WB.SC.homeIsland()"); W(800); g.idle(1); g.js("[...document.querySelectorAll('#hbar button, #ui button')].find(b=>/roph/i.test(b.getAttribute('aria-label')||b.id||''))?.click()"); W(500); shot('trophies')
if do('prizes'): g.js("WB.SC.map(1)"); W(800); g.idle(.5); g.js("document.querySelector('#stars')?.click()"); W(500); shot('prizes')
g.close()
