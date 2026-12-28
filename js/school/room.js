// room.js: the treehouse classroom in 3D. The Professor stands on the rug in the left third. The big wooden board of the model is
// stretched around the page's own paper card, so both read as one real board in a real room, on every shape of screen.
//   const room = await classroom();   room.mood('talk' | 'think' | 'point' | 'clap' | 'cheer' | 'comfort' | 'surprise' | 'write' | 'listen' | 'idle', 'prof' | 'blip', seconds)
//   room.burp(1)   room.lookAt('board' | 'me' | 'blip')   room.leave()
import { T, U, VB, mat } from '../gfx.js';
import { G, H, newScene, view, parts, shake } from '../core.js';
import * as M from '../models.js';
import { foeCol } from '../world.js';
import { makeProf, makeBlip, animCast, mouthOf } from '../cast.js';
import { loadKit } from '../kit.js';
import { sfx } from '../audio.js';
import { cur } from '../save.js';
import { voice } from './voice.js';

const V = (x, y, z) => new T.Vector3(x, y, z);
// Places in the model (assets/kit/README.md): the rug, and the clean surface of the board.
const RUG = V(-1.35, 0, 1.0), BOARD = { x0: -0.62, x1: 3.73, y0: 0.85, y1: 3.39, z: -1.17, near: 1.3 }; // near: how close it comes, so that it stands on the floor we see
const SIZE = { prof: 0.72, blip: 0.66, hero: 0.33, pet: 0.3, boss: 0.57 }, CAM = { fov: 36, y: 1.6, z: 6.4 };

export async function classroom() {
  const kit = await Promise.race([loadKit('classroom'), new Promise((r) => setTimeout(r, 9000))]);
  newScene(0);
  G.mode = 'menu';
  const scene = G.scene, set = kit?.has('board') ? kit.room('classroom') : plainRoom();
  scene.add(set);
  light(scene);
  if (scene.userData.air) scene.userData.air.visible = false; // no leaves blowing about indoors
  const prof = put(makeProf(), RUG.x, RUG.z, SIZE.prof, 0.12), blip = put(makeBlip(), RUG.x + 0.42, RUG.z + 0.42, SIZE.blip, -0.25);
  const hero = safely(() => put(M.makeHero(cur()?.look), RUG.x + 0.84, RUG.z + 0.38, SIZE.hero, -0.3)), pet = safely(petHere);
  const shade = shadows(5), fall = () => shade.userData.under([[prof, 0.86], [blip, 0.36], [hero, 0.26], [pet?.visible ? pet : null, 0.22], [boss?.g, 0.74 * (boss?.in || 0)]]);
  scene.add(...[prof, blip, hero, pet].filter(Boolean), shade);
  const seats = seating(prof, blip, hero, pet);
  const near = { k: 0, to: 0, x: 0, y: 0, z: 0, stage: 0 }, frame = framer(set.getObjectByName('board'), near), who = { prof: actor(prof), blip: actor(blip) }, look = { prof: 'board', blip: 'prof' };
  const spots = { me: V(0, 1.7, 6), board: V(1.6, 1.9, -0.6), blip: V(RUG.x + 0.5, 0.5, 2.2), prof: V(RUG.x, 1.7, RUG.z) }, mouth = V(0, 0, 0);
  let hush = 0; // goes up when the room must be calm: a burp that was on its way does not come any more
  let t = 0, happy = 0, boss = null, guest = null; // guest: another voice is talking through him (js/teacher), so the mouth moves by itself

  function target(k, mood, talking) {
    if (k === 'blip') return talking ? 'me' : look.blip;
    if (mood === 'point' || mood === 'think' || mood === 'write') return 'board';
    if (mood === 'listen' || mood === 'comfort') return 'me';
    return talking && Math.sin(t * 0.7) > 0.1 ? 'me' : look.prof; // he looks at the board and at the child in turn
  }
  function tick(dt) {
    t += dt;
    near.k += Math.sign(near.to - near.k) * Math.min(Math.abs(near.to - near.k), dt * 1.9);
    frame();
    spots.me.set(view.cam.position.x - 0.6, 1.7, view.cam.position.z);
    for (const k of ['prof', 'blip']) {
      const a = who[k], other = guest === k, talking = other || (voice.busy && voice.who === k);
      if (a.left > 0 && (a.left -= dt) <= 0) a.now = null;
      const mood = a.now || (talking && a.base === 'idle' ? 'talk' : a.base);
      animCast(a.g, t, dt, { mood, mouth: a.bite > 0 ? Math.min(1, a.bite * 5) : other ? 0.28 + 0.34 * Math.abs(Math.sin(t * 13)) + 0.12 * Math.sin(t * 31) : talking ? voice.level : 0,
        look: spots[target(k, mood, talking)] });
    }
    if (pet) M.animCritter(pet, t, happy > 0 || Math.sin(t * 0.6) > 0.8);
    for (const k of ['prof', 'blip']) if (who[k].bite > 0) who[k].bite -= dt;
    if (boss) { bossTick(dt); if (boss.in < 1 || boss.gulp > 0) fall(); }
    if (hero) M.animHero(hero, { speed: 0, phase: 0, cheer: happy > 0 }, t, dt);
    happy -= dt;
    dust(dt);
    G.light.follow(H.pos);
  }
  G.tick = tick;
  H.pos.set(0, 0, 0);
  fall();
  frame();

  // ---------- the monster of the Boss Test ----------
  // It jumps in from above, opens wide for every answer, gets rounder with each one, and burps as big as the score at the end.
  function bossTick(dt) {
    const b = boss, g = b.g;
    b.in = Math.min(1, b.in + dt * 1.6);
    b.fat += (b.eaten * 0.012 - b.fat) * Math.min(1, dt * 5);
    b.gulp = Math.max(0, b.gulp - dt * 3);
    b.roar = Math.max(0, b.roar - dt);
    // held upright the paper hides the rug, so he stands on top of the board. For his big moment he hops down.
    const drop = 1 - b.in, high = near.stage ? (1 - near.k) ** 2 : 0, up = near.stage * high, size = SIZE.boss * (1 - 0.2 * high) * (1 + b.fat * 0.8);
    g.position.x = RUG.x + (near.stage ? 0.62 : 0.34);
    g.position.y = up + drop * drop * 3.2;
    g.scale.setScalar(size);
    M.animGulper(g, t, { open: b.roar > 0 ? 1.3 : b.wide ? 1 : 0.12 + 0.1 * Math.max(0, Math.sin(t * 1.3)), snap: b.roar > 0 ? 1 : 0, fat: b.fat + Math.sin(b.gulp * Math.PI) * 0.16, happy: b.gulp > 0,
      look: { x: b.wide ? 0.7 : Math.sin(t * 0.6) * 0.5, y: b.wide ? 0.2 : 0 } });
  }
  const face = (k) => {
    if (k === 'boss') return boss && mouth.set(0, 0.62, 0.7).multiplyScalar(boss.g.scale.x).add(boss.g.position);
    return mouthOf(who[k].g, mouth);
  };

  return {
    prof, blip,
    // n picks which boss comes, another one every week. The class moves aside for him.
    boss(n) {
      if (boss || !kit) return;
      const w = [1, 0, 3, 4, 5][n % 5], g = M.makeBoss(w, foeCol(w), 1); // not the green one, he looks like the Professor's cousin
      g.position.set(RUG.x + 0.34, 5, RUG.z + 0.42);
      g.rotation.y = 0.1;
      boss = { g, in: 0, fat: 0, eaten: 0, gulp: 0, roar: 0, wide: false };
      seats.exam();
      fall();
      scene.add(g);
      setTimeout(() => { if (boss) { sfx('slam'); shake(0.35); parts.burst(g.position.x, 0.1, g.position.z + 0.5, ['#fff', '#ffe9c0'], 16, { size: 0.12, up: 2, speed: 2.4 }); } }, 560);
    },
    bossGo() {
      if (!boss) return;
      scene.remove(boss.g);
      boss = null;
      near.to = 0;
      seats.lesson();
      fall();
    },
    get hasBoss() { return !!boss; },
    // Where a mouth is on the page, so the answer knows where to fly. wide: it opens.
    mouth(k, wide) {
      const p = face(k);
      if (!p || G.scene !== scene) return null;
      if (k === 'boss') boss.wide = !!wide; else if (wide) who[k].bite = 1.1;
      p.project(view.cam);
      return [((p.x + 1) / 2) * innerWidth, ((1 - p.y) / 2) * innerHeight];
    },
    gulp(k, size = 1) {
      sfx('gulp');
      if (k === 'boss') { if (boss) { boss.wide = false; boss.gulp = 1; boss.eaten++; } return; }
      who[k].bite = 0;
      who[k].now = 'cheer';
      who[k].left = 0.7;
      who[k].fed = (who[k].fed || 0) + 1;
      if (k === 'blip') blip.scale.setScalar(SIZE.blip * (1 + 0.022 * who.blip.fed * size));
    },
    // Ten snacks later: a very big burp for a very small monster.
    blipBurp() {
      sfx('mega', 1.3);
      who.blip.now = 'surprise';
      who.blip.left = 1.6;
      who.blip.bite = 1.3;
      const p = face('blip').clone();
      for (let i = 0; i < 4; i++) setTimeout(() => { if (G.scene === scene) puff(p, 1.3); }, i * 220);
      shake(0.6);
      this.mood('surprise', 'prof', 1.8);
    },
    // The camera goes to the monster for his big moment, and comes back when closeUp(false).
    closeUp(on) {
      if (on && boss) Object.assign(near, { x: boss.g.position.x, y: 0.72, z: boss.g.position.z, to: 1 }); else near.to = 0;
    },
    // how: 0 to 1, how much of the test was right.
    bossBurp(how) {
      if (!boss) return;
      boss.wide = false;
      boss.roar = 0.7 + how * 1.5;
      sfx(how > 0.65 ? 'mega' : 'burp', 0.7 + how);
      const p = face('boss').clone(), waves = 1 + Math.round(how * 4);
      for (let i = 0; i < waves; i++) setTimeout(() => { if (G.scene === scene) puff(p, 0.8 + how); }, i * 230);
      boss.eaten = 0;
      shake(0.2 + how * 0.7);
    },
    // With seconds: a short feeling, then back. Without: the way he is until something else happens.
    mood(name, k = 'prof', secs = 0) {
      const a = who[k];
      if (!a) return;
      if (k === 'blip' && name === 'cheer') happy = secs || 1.5; // the whole class is happy with him
      if (secs) { a.now = name; a.left = secs; } else { a.base = name; if (a.now !== 'burp') a.now = null; }
    },
    lookAt(where) { look.prof = where; },
    // For the talk screen: it says how he feels and when he speaks, in its own words.
    guest() {
      const feel = { happy: 'idle', think: 'think', wow: 'surprise', kind: 'comfort', silly: 'cheer' }, room = this;
      return {
        mood(m, k = 'prof') { if (m === 'burp') room.burp(1); else room.mood(feel[m] || 'idle', k, m === 'wow' || m === 'silly' ? 1.6 : 0); },
        talk(on, k = 'prof') { guest = on ? k : null; },
        still() { room.still(); },
        done() { guest = null; room.mood('idle'); room.mood('idle', 'blip'); },
      };
    },
    burp(size = 1) {
      who.prof.now = 'burp';
      who.prof.left = 1.7;
      const mine = hush;
      setTimeout(() => {
        if (mine !== hush) return;
        sfx(size > 1.2 ? 'mega' : 'burp', size);
        if (G.scene === scene) puff(mouthOf(prof, mouth), size);
      }, 420);
    },
    // A serious moment: no cloud, no cheer, no shaking picture. Everybody stands still and looks at him.
    still() {
      hush++;
      happy = 0;
      for (const a of [who.prof, who.blip]) Object.assign(a, { now: null, left: 0, bite: 0 });
      this.mood('comfort', 'prof');
      this.mood('listen', 'blip');
      parts.clear();
      G.shake = 0;
    },
    reframe: () => frame(true),
    leave() { if (G.tick === tick) G.tick = null; },
    get on() { return G.scene === scene; },
  };
}
// Where everybody stands. On a test day they step back and to the side, so the boss has the rug.
function seating(prof, blip, hero, pet) {
  const move = (g, x, z, s) => g && (g.position.x = x, g.position.z = z, g.scale.setScalar(s));
  return {
    lesson() { move(prof, RUG.x, RUG.z, SIZE.prof); move(blip, RUG.x + 0.42, RUG.z + 0.42, SIZE.blip); move(hero, RUG.x + 0.84, RUG.z + 0.38, SIZE.hero); if (pet) pet.visible = true; },
    exam() { move(prof, RUG.x - 0.4, RUG.z - 1.05, SIZE.prof * 0.9); move(blip, RUG.x - 0.66, RUG.z + 0.3, SIZE.blip * 0.86); move(hero, RUG.x - 0.45, RUG.z + 0.92, SIZE.hero * 0.94); if (pet) pet.visible = false; },
  };
}
const actor = (g) => ({ g, base: 'idle', now: null, left: 0 });
function put(g, x, z, size, turn) {
  g.position.set(x, 0, z);
  g.rotation.y = turn;
  g.scale.setScalar(size);
  return g;
}
// A guest who cannot come (an old save, an unknown pet) never keeps the class from starting.
const safely = (f) => { try { return f(); } catch (e) { console.warn('guest', e.message); return null; } };
function petHere() {
  const s = cur();
  return s?.pet && s.pets?.[s.pet] ? put(M.makeCritter(s.pet), RUG.x - 0.36, RUG.z + 0.5, SIZE.pet, 0.35) : null;
}
// Gold dust drifting in the light of the round window.
let owed = 0;
function dust(dt) {
  if ((owed += dt * 5) < 1) return;
  owed = 0;
  parts.add(-3.2 + Math.random() * 2.9, 0.9 + Math.random() * 2.1, -1.2 + Math.random() * 1.6, 0.05, 0.02, 0.03,
    { color: '#ffd98a', size: 0.012 + Math.random() * 0.012, life: 4 + Math.random() * 3, g: -0.004, glow: 1, bright: 0.9 });
}
function puff(p, size) {
  const c = ['#a8f25a', '#c9ff8a', '#8fe05a', '#eaffc8']; // these greens come out as soft puffs, see js/air.js
  for (let i = 0; i < 26 * size; i++) {
    const a = Math.random() * 1.7 - 0.45, v = (2.4 + Math.random() * 4) * (0.7 + size * 0.3);
    parts.add(p.x, p.y, p.z + 0.12, Math.sin(a) * v, Math.random() * 2.2 - 0.2, Math.cos(a) * v * 0.2, { color: c[i % 4], size: 0.06 + Math.random() * 0.11, life: 0.5 + Math.random() * 0.5, g: 1.5,
      drag: 2.4, grow: 0.7 });
  }
  shake(0.1 * size);
}

// ---------- light ----------
// The room's own light is painted on it. Only the living things need lamps: gold from the window behind them, soft from the front.
function light(scene) {
  const L = G.light, dir = V(-0.62, 0.62, -0.34).normalize(), front = new T.DirectionalLight('#ffe2bd', 1.5), glow = new T.PointLight('#ff9d4a', 7, 5, 1.6);
  L.sky.visible = false;
  L.sun.castShadow = false;
  L.sun.color.set('#ffc277');
  L.sun.intensity = 3.1;
  L.dir.copy(dir);
  U.uSunDir.value.copy(dir);
  U.uSunCol.value.set(1, 0.66, 0.34);
  U.uAmbUp.value.set(0.5, 0.42, 0.33);
  U.uAmbDn.value.set(0.34, 0.2, 0.11);
  front.position.set(1.4, 2.6, 6);
  glow.position.set(-2.6, 2.3, 0.4);
  scene.fog.near = 60;
  scene.fog.far = 200;
  scene.add(front, glow);
  view.grade?.({ ...L.look, expo: 1, sat: 1.06, con: 0.12, warm: [1, 1, 1], cool: [1, 1, 1], bloom: 0.3 });
}
// Soft round shadows, all in one drawing. under(list) puts them below the ones who stand there: [[who, how wide], ...]
function shadows(most) {
  const c = document.createElement('canvas'), x = c.getContext('2d');
  c.width = c.height = 64;
  const g = x.createRadialGradient(32, 32, 4, 32, 32, 31);
  g.addColorStop(0, 'rgba(48,20,6,.62)');
  g.addColorStop(0.55, 'rgba(48,20,6,.34)');
  g.addColorStop(1, 'rgba(48,20,6,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  const look = new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, toneMapped: false }), d = new T.Object3D();
  const m = new T.InstancedMesh(new T.PlaneGeometry(2, 1.5).rotateX(-Math.PI / 2), look, most);
  m.renderOrder = 1;
  m.frustumCulled = false;
  m.userData.under = (list) => {
    let n = 0;
    for (const [q, r] of list) {
      if (!q || !(r > 0.01)) continue;
      d.position.set(q.position.x + r * 0.12, 0.035, q.position.z + r * 0.1);
      d.scale.setScalar(r);
      d.updateMatrix();
      m.setMatrixAt(n++, d.matrix);
    }
    m.count = n;
    m.instanceMatrix.needsUpdate = true;
  };
  return m;
}

// ---------- the camera, and the board that fits the page ----------
// Keeps the Professor in the middle of the left part, then stretches the wooden frame until its clean surface lies exactly behind the card.
function framer(board, near) {
  const geo = board?.geometry, from = geo && loose(geo), was = { k: '' }, at = V(0, 0, 0);
  if (board) { board.geometry = from.geo; board.frustumCulled = false; }
  return (again) => {
    const c = view.cam, w = innerWidth, h = innerHeight, tall = h > w, card = place(document.querySelector('.sc-card'));
    const half = Math.tan((CAM.fov * Math.PI) / 360) * (CAM.z - RUG.z) * (tall ? 1.9 : 1), dist = half / Math.tan((c.fov * Math.PI) / 360), left = tall ? 0 : 0.67;
    c.position.set(RUG.x + left * half * c.aspect, CAM.y + (tall ? -half * 0.42 : 0), RUG.z + dist);
    c.rotation.set(0, 0, 0);
    if (near.k > 0) { const e = near.k * near.k * (3 - 2 * near.k); c.position.lerp(at.set(near.x, near.y + 0.28, near.z + dist * 0.62), e); }
    c.updateMatrixWorld();
    if (!board || !card?.width || near.k > 0) return;
    near.stage = tall ? Math.max(0, c.position.y + (1 - (2 * (card.top - 6)) / h) * Math.tan((c.fov * Math.PI) / 360) * (c.position.z - RUG.z - 0.42)) : 0; // how high the top of the paper is there
    const k = [w, h, card.left, card.top, card.right, card.bottom].map(Math.round).join();
    if (k === was.k && !again) return;
    was.k = k;
    const d = c.position.z - BOARD.near, wy = Math.tan((c.fov * Math.PI) / 360) * d, wx = wy * c.aspect, X = (px) => c.position.x + ((px / w) * 2 - 1) * wx, Y = (py) => c.position.y + (1 - (py / h) * 2) * wy;
    from.fit({ x0: X(card.left), x1: X(card.right), y0: Y(card.bottom), y1: Y(card.top) });
  };
}
// Where the paper lies on the page. Its little jumps and shakes do not count, or the wooden frame would twitch with them.
function place(e) {
  if (!e?.offsetWidth) return null;
  let x = 0, y = 0;
  for (let q = e; q; q = q.offsetParent) { x += q.offsetLeft; y += q.offsetTop; }
  return { left: x, top: y, right: x + e.offsetWidth, bottom: y + e.offsetHeight, width: e.offsetWidth };
}
// The corners and beams keep their thickness, only the middle grows, like a picture frame made to measure.
function loose(geo) {
  const g = geo.clone(), p = geo.attributes.position, n = p.count, out = new T.BufferAttribute(new Float32Array(n * 3), 3);
  g.setAttribute('position', out);
  const to = (v, a0, a1, b0, b1) => (v <= a0 ? v + b0 - a0 : v >= a1 ? v + b1 - a1 : b0 + ((v - a0) / (a1 - a0)) * (b1 - b0));
  return {
    geo: g,
    fit(r) {
      for (let i = 0; i < n; i++) out.setXYZ(i, to(p.getX(i), BOARD.x0, BOARD.x1, r.x0, r.x1), to(p.getY(i), BOARD.y0, BOARD.y1, r.y0, r.y1), p.getZ(i) + BOARD.near - BOARD.z);
      out.needsUpdate = true;
    },
  };
}
// Only when the model did not arrive: a floor, a wall and a rug, so there is always a room.
function plainRoom() {
  const g = new T.Group(), b = new VB().box(16, 0.2, 9, 1, -0.1, 0, '#a5652e', { r: 0 }).box(16, 7, 0.3, 1, 3.4, -3, '#c08a52', { r: 0 }).box(3.6, 0.04, 2.6, RUG.x, 0.02, RUG.z, '#e8574a', { r: 0 });
  g.add(b.mesh(mat({ world: false }), false));
  return g;
}
