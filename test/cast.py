"""cast.py: a small photo studio for the characters.
usage: python3 test/cast.py prof blip            (sheets named in SHEETS below)
       python3 test/cast.py all --out /tmp/x     (every sheet, somewhere else)
Pictures land in out/cast. Each line also prints draw calls and triangles for one character."""
import base64, json, os, sys, time
sys.path.insert(0, os.path.dirname(__file__))
from shot import serve, browser
from playwright.sync_api import sync_playwright

PAGE = r"""<!DOCTYPE html><html><head><meta charset=utf-8><style>body{margin:0}canvas{display:block}</style></head><body>
<canvas id=c></canvas><script type=module>
import { T, View, U } from '../js/gfx.js';
import * as M from '../js/models.js';
import * as C from '../js/cast.js';
const cv = document.getElementById('c');
cv.style.width = '440px';
cv.style.height = '440px';
const view = new View(cv),
  scene = new T.Scene();
U.uSee.value = 0;
view.mFinal.uniforms.vig.value = 0.1;
const sky = new T.Mesh(
  new T.SphereGeometry(40, 24, 16),
  new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec3 d; void main(){ float y = normalize(d).y; gl_FragColor = vec4(mix(vec3(0.52,0.66,0.62), vec3(0.24,0.48,0.78), smoothstep(-0.1, 0.7, y)), 1.0); }',
  }),
);
const floor = new T.Mesh(new T.CircleGeometry(30, 48).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: '#7f9a62', roughness: 1 }));
floor.receiveShadow = true;
const sun = new T.DirectionalLight('#ffeccb', 2.6),
  hemi = new T.HemisphereLight('#bcdcff', '#8d8a5c', 1.15),
  rim = new T.DirectionalLight('#cfe6ff', 0.7);
sun.position.set(-5, 8, 6.5);
rim.position.set(5, 4, -7);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.bias = -0.0005;
sun.shadow.normalBias = 0.02;
sun.shadow.radius = 3;
Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 24 });
scene.add(sky, floor, sun, hemi, rim);
scene.environment = view.env;
const PET =
  (id, o = {}) =>
  () => {
    const g = M.makeCritter(id, o.happy, o.gold);
    return { g, h: 1.35, step: (t, dt, s) => M.animCritter(g, t, !!s.moving, s.off || 0) };
  };
const GUL = (f, h) => () => {
  const g = f();
  return {
    g,
    h,
    step: (t, dt, s) => {
      if (s.drop) g.position.y = Math.max(0, 9 * (1 - Math.pow(t / 0.6, 2)));
      g.updateMatrixWorld(true);
      M.animGulper(g, t, { look: { x: 0, y: 0 }, ...s });
    },
  };
};
const WHO = {
  prof: () => {
    const g = C.makeProf();
    return { g, h: 2.75, step: (t, dt, s) => C.animCast(g, t, dt, s) };
  },
  blip: () => {
    const g = C.makeBlip();
    return { g, h: 1.1, step: (t, dt, s) => C.animCast(g, t, dt, s) };
  },
  hero: (o) => {
    const g = M.makeHero(o || {});
    return {
      g,
      h: 2.0,
      step: (t, dt, s) => {
        g.userData.ph = (g.userData.ph || 0) + dt * 15 * Math.min(1.2, s.speed || 0);
        M.animHero(g, { speed: 0, phase: g.userData.ph, ...s }, t, dt);
      },
    };
  },
  gulper: (o) => GUL(() => M.makeGulper(o || {}), 1.75)(),
  blabber: (o) => GUL(() => M.makeBlabber(o || {}), 1.9)(),
  worm: (o) => GUL(() => M.makeWorm(o || {}), 2.6)(),
  boss: (o) => {
    const F = M.FOE_COL;
    const col = o.gold ? ['#ffc628', '#ffe08a', '#fff3c0'] : F[o.w % F.length];
    return GUL(() => M.makeBoss(o.w, col, 1), 2.1)();
  },
  block: (o) => {
    const g = M.makeBlockhead(o.n || 13, o);
    return {
      g,
      h: 2.6,
      step: (t) => {
        M.animBlockhead ? M.animBlockhead(g, t, {}) : M.blink(g.userData.eyes, t, 0);
      },
    };
  },
  pet: (o) => PET(o.id, o)(),
  dot: () => {
    const g = M.makeDot();
    g.position.y = 0.5;
    return { g, h: 1, step: (t) => M.blink(g.userData.eyes, t, 1) };
  },
  egg: (o) => ({ g: M.makeEgg(o.r || 0), h: 1.2 }),
  chest: (o) => {
    const g = M.makeChest(o.gold);
    g.userData.lid.rotation.x = -(o.open || 0);
    return { g, h: 1.5 };
  },
  snail: () => ({ g: M.makeSnail(), h: 0.9 }),
  ball: () => {
    const g = M.makeBall();
    g.position.y = 0.46;
    return { g, h: 1 };
  },
  gem: () => {
    const g = M.makeGem();
    g.position.y = 0.5;
    return { g, h: 1 };
  },
  heart: () => {
    const g = M.makeHeart();
    g.position.y = 0.5;
    return { g, h: 1 };
  },
  hat: (o) => {
    const g = new T.Group(),
      h = M.makeHat(o.id);
    h.position.y = 0.3;
    g.add(h);
    return { g, h: 1.5 };
  },
};
const count = (g) => {
  let calls = 0,
    tris = 0;
  g.traverse((o) => {
    if (o.isMesh && o.visible) {
      calls++;
      tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
    }
  });
  return [calls, tris];
};
window.shoot = (tiles, cols, size) => {
  cv.style.width = cv.style.height = size + 'px';
  view.maxDpr = 1;
  view.resize();
  const out = document.createElement('canvas'),
    x = out.getContext('2d');
  out.width = cols * size;
  out.height = Math.ceil(tiles.length / cols) * size;
  const info = [];
  tiles.forEach((q, i) => {
    const t0 = performance.now(),
      a = WHO[q.who](q.o || {}),
      ms = performance.now() - t0;
    scene.add(a.g);
    const S = q.s || {};
    if (S.look3) S.look = new T.Vector3(...S.look3);
    let t = 0;
    const n = Math.round((q.t ?? 1.2) * 30);
    if (a.step)
      for (let k = 0; k < n; k++) {
        t += 1 / 30;
        U.uTime.value = t;
        let s = S;
        if (q.then && k > n - q.then[0] * 30) s = { ...S, ...q.then[1] };
        if (s.talk) s = { ...s, mouth: 0.5 + 0.5 * Math.sin(t * 19) * Math.sin(t * 7) };
        a.step(t, 1 / 30, s);
      }
    const h = q.h ?? a.h,
      yaw = q.yaw ?? 0,
      d = h * (q.d ?? 2.55),
      y = h * (q.y ?? 0.5),
      up = q.up ?? 0.22;
    view.cam.fov = 28;
    view.cam.position.set(Math.sin(yaw) * d, y + d * up, Math.cos(yaw) * d);
    view.cam.lookAt(q.x ?? 0, y, 0);
    view.cam.updateProjectionMatrix();
    U.uHero.value.set(0, -50, 0);
    view.render(scene);
    x.drawImage(cv, (i % cols) * size, Math.floor(i / cols) * size, size, size);
    if (q.label) {
      x.font = '600 15px sans-serif';
      x.fillStyle = '#fff';
      x.strokeStyle = 'rgba(0,0,0,.6)';
      x.lineWidth = 3;
      x.strokeText(q.label, (i % cols) * size + 8, Math.floor(i / cols) * size + 20);
      x.fillText(q.label, (i % cols) * size + 8, Math.floor(i / cols) * size + 20);
    }
    info.push([q.who + (q.o ? JSON.stringify(q.o) : ''), ...count(a.g), Math.round(ms)]);
    scene.remove(a.g);
    a.g.traverse((o) => o.geometry?.dispose());
  });
  return { img: out.toDataURL('image/jpeg', 0.9), info };
};
window.ready = 1;
</script></body></html>"""

def around(who, o=None, s=None, **k): return [dict(who=who, o=o or {}, s=s or {}, yaw=y, label=l, **k) for y, l in [(0.0, 'front'), (0.7, '3/4'), (1.57, 'side'), (3.14, 'back')]]
MOODS = ['idle', 'talk', 'think', 'point', 'clap', 'cheer', 'burp', 'comfort', 'surprise', 'write', 'listen']
def moods(who): return [dict(who=who, s=dict(mood=m, talk=m == 'talk', look3=[5, 1.9, 1.8] if m in ('point', 'write') else [0.6, 1.8, 5]), yaw=0.35, t=2.0, label=m) for m in MOODS]
PETS = 'bunny chick pig fox crab turtle octo owl frog hedge penguin bear yeti dragon lava phoenix alien robo unicorn trex cosmo'.split()
HATS = 'none cap pot party viking chef shark crown ninja wizard robot dino astro toilet star'.split()
SKIN = ['#ffd9b8', '#f2b98c', '#d1915f', '#9a6238', '#6b4226', '#8be0a4']; HAIR = ['#5a3418', '#2a1c14', '#f0c04a', '#d2602a', '#8a8f9c', '#3fb6ff', '#ff5fa2']; SHIRT = ['#ff5a3c', '#2f8cff',
    '#22b573', '#8a4dff', '#ffb52e', '#20293f', '#ff6fb1']
COL = [['#8a5cff', '#b697ff', '#ffe066'], ['#ff6a4d', '#ff9d85', '#7ef0ff'], ['#2fb48a', '#79e0bd', '#ffd23f'], ['#3f9bff', '#8ec6ff', '#ff8fc0'], ['#ff8a1f', '#ffc06a', '#8a5cff'], ['#e14fc0',
    '#ff9ae4', '#7ef0ff']]
SHEETS = {
    'prof': (around('prof', t=1.0), 4, 440), 'prof_face': ([dict(who='prof', yaw=0.25, y=0.78, d=1.25, up=0.08, t=1.0), dict(who='prof', yaw=-0.5, y=0.55, d=1.6, up=0.1, t=1.0)], 2,
        760), 'prof_moods': (moods('prof'), 4, 340),
    'prof_burp': ([dict(who='prof', s=dict(mood='burp', look3=[0, 1.8, 5]), yaw=0.3, t=t, label=f'{t}s') for t in (0.5, 0.95, 1.15, 1.35, 1.7, 2.2, 3.0, 4.5)], 4, 300),
    'blip': (around('blip', t=1.0), 4, 440), 'blip_face': ([dict(who='blip', yaw=0.3, y=0.6, d=1.5, t=1.0)], 1, 760), 'blip_moods': (moods('blip'), 4, 340),
    'hero': (around('hero', {'hat': 'cap'}), 4, 440), 'hero_face': ([dict(who='hero', o={'hat': 'none'}, yaw=0.3, y=0.7, d=1.35, up=0.08), dict(who='hero', o={'hat': 'cap'}, yaw=2.5, y=0.6, d=1.7,
        up=0.12)], 2, 760),
    'hero_do': ([dict(who='hero', o={'hat': 'cap'}, yaw=0.5, s=s, t=t, label=l) for l, s, t in [('idle', {}, 1), ('run a', {'speed': 1}, 1.0), ('run b', {'speed': 1}, 1.2), ('jump', {'air': True},
        1), ('throw', {'throwT': 0.2}, 1), ('carry', {'carry': True}, 1), ('cheer', {'cheer': True}, 1), ('sad', {'sad': True}, 1)]], 4, 340),
    'hats': ([dict(who='hero', o=dict(hat=h, skin=SKIN[i % 6], hair=HAIR[i % 7], shirt=SHIRT[i % 7], long=i % 3 == 1), yaw=0.35, y=0.62, d=2.5, label=h) for i, h in enumerate(HATS)], 5, 300),
    'gulper': (around('gulper', s={'open': 0.25}), 4, 440), 'gulper_face': ([dict(who='gulper', o={'horn': 1, 'col': COL[5]}, yaw=0.35, s={'open': 0.6}, d=1.7), dict(who='gulper', o={'horn': 3,
        'col': COL[3]}, yaw=-0.3, s={'open': 0}, d=1.7)], 2, 760),
    'gulper_all': ([dict(who='gulper', o=dict(horn=i % 5, eyes=[2, 1, 3, 2, 2, 1][i % 6], col=COL[i % 6], lite=i > 5), yaw=0.3, s={'open': [0, 0.3, 0.6][i % 3]},
        label='lite' if i > 5 else '') for i in range(12)], 6, 260),
    'gulper_do': ([dict(who='gulper', o={'horn': 1}, yaw=0.4, t=1.4, label=l, s=s, then=n) for l, s, n in [('walk', {'moving': True}, None), ('walk 2', {'moving': True, 'off': 1.6}, None),
        ('hungry', {'open': 0.6}, None), ('fill up', {'fat': 0.32, 'pose': {'squint': 1, 'lean': -0.2}}, None), ('BURP', {'fat': 0.3}, [0.2, {'open': 1.2, 'snap': 1, 'pose': {'lean': 0.28, 'sy': 1.12}}]), ('after', {'open': 1.2, 'snap': 1}, [0.6, {'open': 0.1, 'snap': 0}]), ('happy', {'happy': True, 'cheer': True}, None), ('dizzy', {'dizzy': True}, None)]], 4, 340),
    'boss': ([dict(who='boss', o={'w': w}, yaw=0.3, s={'open': 0.35}, label=str(w)) for w in range(6)], 3, 460), 'boss_back': ([dict(who='boss', o={'w': w}, yaw=2.6, s={'open': 0.1},
        label=str(w)) for w in range(6)], 3, 400),
    'entrance': ([dict(who='boss', o={'w': 0}, yaw=0.3, s={'drop': 1}, t=t, d=3.4, y=0.75, label=f'{t}s') for t in (0.45, 0.63, 0.7, 0.8, 1.0, 1.4, 1.9, 2.9)], 4, 340),
    'foes': ([dict(who='blabber', yaw=0.3, s={'open': 0.2}), dict(who='worm', yaw=0.2, s={}, x=1, d=3.4, y=0.3), dict(who='block', o={'n': 13}, yaw=0.3), dict(who='block', o={'n': 48,
        'col': COL[0]}, yaw=0.3), dict(who='block', o={'n': 4, 'col': COL[2]}, yaw=0.3), dict(who='worm', o={'col': COL[4]}, yaw=-0.3, s={'moving': True}, x=1, d=3.4, y=0.3)], 3, 420),
    'pets': ([dict(who='pet', o={'id': p}, yaw=0.4, t=1, label=p) for p in PETS], 7, 260), 'pets_back': ([dict(who='pet', o={'id': p}, yaw=2.4, t=1, label=p) for p in PETS], 7,
        260), 'pets_do': ([dict(who='pet', o={'id': p, 'happy': True}, yaw=0.6, t=1.1, s={'moving': True}, label=p) for p in PETS], 7, 260),
    'gold': ([dict(who='hero', o={'gold': True, 'hat': 'crown'}, yaw=0.3), *[dict(who='pet', o={'id': p, 'gold': True}, yaw=0.4) for p in ('fox', 'turtle', 'dragon')], dict(who='boss', o={'w': 0,
        'gold': 1}, yaw=0.3, s={'open': 0.3}), dict(who='boss', o={'w': 3, 'gold': 1}, yaw=0.3, s={'open': 0.3})], 3, 340),
    'things': ([dict(who='dot'), *[dict(who='egg', o={'r': r}) for r in range(4)], dict(who='chest', yaw=0.5), dict(who='chest', o={'gold': 1, 'open': 1.6}, yaw=0.5), dict(who='snail', yaw=0.4),
        dict(who='ball'), dict(who='gem'), dict(who='heart')], 4, 300),
}

def main():
    args = sys.argv[1:]; out = 'out/cast'; tag = ''
    if '--out' in args: i = args.index('--out'); out = args[i + 1]; del args[i:i + 2]
    if '--tag' in args: i = args.index('--tag'); tag = args[i + 1]; del args[i:i + 2]
    names = list(SHEETS) if args == ['all'] or not args else args; os.makedirs(out, exist_ok=True); port = 8300 + os.getpid() % 300; serve(port)
    with sync_playwright() as p:
        b = browser(p); g = b.new_page(viewport={'width': 900, 'height': 900}); errs = []
        g.on('console', lambda m: errs.append(m.text[:900]) if m.type in ('error', 'warning') and 'GPU stall' not in m.text else None); g.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)[:600]))
        g.route('**/test/_studio.html', lambda r: r.fulfill(body=PAGE, content_type='text/html')); g.goto(f'http://127.0.0.1:{port}/test/_studio.html')
        try: g.wait_for_function('window.ready', timeout=60000)
        except Exception: print('studio did not start', errs[:6]); b.close(); sys.exit(1)
        for n in names:
            t0 = time.time(); tiles, cols, size = SHEETS[n]; r = g.evaluate('([t, c, s]) => shoot(t, c, s)', [json.loads(json.dumps(tiles)), cols, size]); f = os.path.join(out, tag + n + '.jpg')
            open(f, 'wb').write(base64.b64decode(r['img'].split(',')[1])); print(n, f'{time.time() - t0:.1f}s', *[' '.join(map(str, i)) for i in {json.dumps(x[:3]): x for x in r['info']}.values()][:12], sep=' | ')
        if errs: print('PROBLEMS', *errs[:8], sep='\n')
        b.close(); sys.exit(1 if errs else 0)
if __name__ == '__main__': main()
