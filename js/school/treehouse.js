// treehouse.js: the treehouse he builds with his brain, for real, on his own island. Every week he finishes adds one part (see map.js for the
// same house on paper): floor, walls, door and window, roof, lights, and a special thing. Six parts make a house, six houses fill the tree.
//   const h = await treehouse(done)   done: 36 times true or false     h.group   h.tick(t, dt)   h.drop(i): part i falls into its place
import { T, VB, mat } from '../gfx.js';
import { loadKit, kit } from '../kit.js';
import { LOOK } from './map.js';

const PLANK = '#b98a56', BEAM = '#8a5a35', DARK = '#5a3a24', BULBS = ['#ffe27a', '#ff8f7a', '#9fe8ff', '#c9ff9a'];
const W = 1.42, H = 1.02, D = 1.0; // one room
const spotOf = (u) => ({ x: (u % 2 ? -1 : 1) * 1.42, y: 1.12 + Math.floor(u / 2) * 1.92 + (u % 2 ? 0.42 : 0), z: 0.72, side: u % 2 ? -1 : 1 });
const wood = () => mat({ world: false });

// ---------- the parts of one house ----------
function floor(b) {
  for (let i = 0; i < 6; i++) b.box(0.36, 0.1, 1.62, -0.95 + i * 0.38, 0, 0, i % 2 ? PLANK : '#a56c3e', { r: 0.03 });
  b.box(2.3, 0.13, 0.16, 0, -0.1, 0.62, BEAM, { r: 0.04 }).box(2.3, 0.13, 0.16, 0, -0.1, -0.5, BEAM, { r: 0.04 });
  for (const s of [-1, 1]) b.box(0.13, 1.0, 0.13, s * 0.72, -0.52, 0.2, BEAM, { r: 0.04, rot: [0.5, 0, s * 0.42] });
  // a railing on the front corners
  for (const s of [-1, 1]) b.box(0.09, 0.46, 0.09, s * 1.04, 0.26, 0.72, DARK, { r: 0.03 }).box(0.09, 0.46, 0.09, s * 0.86, 0.26, 0.74, DARK, { r: 0.03 }).box(0.32, 0.08, 0.08, s * 0.95, 0.47, 0.73, DARK, { r: 0.03 });
}
function walls(b, c) {
  for (let i = 0; i < 4; i++) b.box(W, H / 4 - 0.015, D, 0, 0.18 + i * (H / 4), -0.06, i % 2 ? c.wall : c.wall2, { r: 0.035 });
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.box(0.13, H + 0.06, 0.13, x * W * 0.5, 0.56, -0.06 + z * D * 0.5, c.trim, { r: 0.035 });
}
function door(b, c) {
  const z = -0.06 + D / 2 + 0.03;
  b.box(0.44, 0.74, 0.07, -0.33, 0.43, z, c.trim, { r: 0.05 }).box(0.34, 0.63, 0.05, -0.33, 0.4, z + 0.03, c.roof, { r: 0.05 }).box(0.06, 0.06, 0.06, -0.21, 0.4, z + 0.08, '#ffc628', { r: 0.03 });
  b.box(0.52, 0.48, 0.06, 0.32, 0.6, z, c.trim, { r: 0.04 }).box(0.56, 0.07, 0.14, 0.32, 0.35, z + 0.04, c.trim, { r: 0.03 });
}
function roof(b, c) {
  const a = 0.62, l = 1.12;
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const k = (i + 0.5) / 4; b.box(l / 4 + 0.05, 0.09, D + 0.42, s * (l * Math.cos(a) * (1 - k)), 1.1 + l * Math.sin(a) * k + 0.02 * (i % 2),
    -0.06, i % 2 ? c.roof : c.roof2, { r: 0.03, rot: [0, 0, -s * a] }); }
  b.box(0.16, 0.13, D + 0.5, 0, 1.78, -0.06, c.trim, { r: 0.05 });
  for (let i = 0; i < 4; i++) b.box(W * (1 - i * 0.25) - 0.06, 0.15, 0.06, 0, 1.2 + i * 0.14, -0.06 + D / 2, c.wall, { r: 0.02 });
}
const SPECIAL = [
  (b) => { for (let i = 0; i < 7; i++) b.box(0.5, 0.06, 0.34, 1.2 + i * 0.2, 0.02 - i * 0.17, 0.2, '#ffc628', { r: 0.03, rot: [0, 0, -0.7] }); for (const z of [-0.02, 0.42]) b.box(1.72, 0.14, 0.05,
    1.8, -0.4, z, '#ff8a2f', { r: 0.03, rot: [0, 0, -0.7] }); }, // a slide
  (b) => { b.box(0.2, 0.2, 0.75, -0.95, 0.95, 0.75, '#2f7fd6', { r: 0.08, rot: [-0.5, 0.3, 0] }).box(0.27, 0.27, 0.2, -0.84, 1.13, 1.06, '#ffc628', { r: 0.08, rot: [-0.5, 0.3, 0] }).box(0.07, 0.75,
    0.07, -0.98, 0.5, 0.66, DARK, { r: 0.03 }); }, // a telescope
  (b) => { for (const x of [0.75, 1.15]) b.box(0.04, 1.0, 0.04, x, -0.55, 0.55, '#e9dcc0', { r: 0.015 }); b.box(0.56, 0.07, 0.26, 0.95, -1.05, 0.55, '#ff8a2f', { r: 0.03 }); }, // a swing
  (b) => { b.box(0.07, 0.62, 0.07, -0.98, 0.36, 0.6, DARK, { r: 0.03 }).box(0.42, 0.07, 0.07, -0.86, 0.68, 0.6, DARK, { r: 0.03 }).box(0.26, 0.24, 0.26, -0.76, 0.5, 0.6, '#ffc628',
    { r: 0.1 }).box(0.09, 0.09, 0.09, -0.76, 0.35, 0.6, '#d98a00', { r: 0.04 }); }, // a bell
  (b) => { b.box(0.34, 0.72, 0.34, 0.95, 0.5, 0.42, '#ffffff', { r: 0.13 }).box(0.24, 0.3, 0.24, 0.95, 0.98, 0.42, '#ff5a3c', { r: 0.12 }).box(0.15, 0.15, 0.06, 0.95, 0.6, 0.6, '#2f9bff',
    { r: 0.06 }); for (const s of [-1, 1]) b.box(0.12, 0.3, 0.2, 0.95 + s * 0.2, 0.2, 0.42, '#ff5a3c', { r: 0.05 }); }, // a rocket
  (b) => { b.box(0.62, 0.16, 0.62, 0, 1.94, -0.06, '#ffc628', { r: 0.05 }); for (const [x, z] of [[-0.24, 0.24], [0.24, 0.24], [-0.24, -0.24], [0.24, -0.24], [0, 0.27], [0, -0.27]]) b.box(0.13, 0.3,
    0.13, x, 2.12, z - 0.06, '#ffd84d', { r: 0.05 }); b.box(0.14, 0.14, 0.06, 0, 1.95, 0.28, '#ff5a3c', { r: 0.05 }); }, // a golden crown
];
const PAINT = [floor, walls, door, roof, null, null];

// ---------- the tree ----------
function trunk(b) { // only when the tree model is missing
  for (let i = 0; i < 9; i++) b.box(1.0 - i * 0.055, 0.86, 1.0 - i * 0.055, Math.sin(i * 1.3) * 0.05, 0.4 + i * 0.78, -0.4, i % 2 ? BEAM : '#a56c3e', { r: 0.2, rot: [0, i * 0.5, 0] });
  for (const [x, y, z, s] of [[0, 7.6, -0.5, 2.9], [-1.5, 6.9, -0.6, 2.1], [1.6, 7.0, -0.4, 2.2], [0.3, 8.8, -0.6, 2.0]]) b.box(s, s * 0.78, s, x, y, z, '#4fae48', { r: 0.6 });
}
const lamp = (hex, k) => new T.MeshBasicMaterial({ color: new T.Color(hex).multiplyScalar(k), fog: true });

export async function treehouse(done) {
  const there = await loadKit('w1').catch(() => null), group = new T.Group(), pieces = [], glow = [];
  if (there?.has?.('tree2') || kit.piece?.('tree2')) { const t = kit.mesh('tree2'); t.scale.set(1.45, 1.62, 1.45); t.position.z = -0.45; group.add(t); } else { const b = new VB(); trunk(b); group.add(b.mesh(wood())); }
  const soft = (hex, k) => `#${new T.Color(hex).lerp(new T.Color('#ffffff'), k).getHexString()}`, bulb = new T.SphereGeometry(0.075, 10, 8);
  for (let u = 0; u < 6; u++) {
    if (!done.slice(u * 6, u * 6 + 6).some(Boolean)) continue;
    const at = spotOf(u), c = { ...LOOK[u], wall2: soft(LOOK[u].wall, 0.2), roof2: soft(LOOK[u].roof, 0.18) }, house = new T.Group();
    house.position.set(at.x, at.y, at.z);
    house.rotation.y = -at.side * 0.12;
    for (let i = 0; i < 6; i++) {
      if (!done[u * 6 + i]) continue;
      const g = new T.Group();
      if (i === 4) { // party lights along the front edge of the roof
        for (let k = 0; k < 9; k++) { const x = -1.04 + k * 0.26, m = new T.Mesh(bulb, lamp(BULBS[k % 4], 1.5)); m.position.set(x, 1.0 - Math.abs(Math.sin((k * Math.PI) / 2)) * 0.09, 0.66);
          m.userData.off = k; g.add(m); glow.push(m); }
      } else {
        const b = new VB();
        if (i === 5) SPECIAL[u](b); else PAINT[i](b, c);
        g.add(b.mesh(wood()));
        if (i === 2) { const w = new T.Mesh(new T.BoxGeometry(0.4, 0.36, 0.05), lamp('#ffdf8a', 1.35)); w.position.set(0.32, 0.6, 0.5); g.add(w); }
      }
      house.add(g);
      pieces[u * 6 + i] = g;
    }
    group.add(house);
  }
  const falling = [];
  return {
    group, pieces,
    drop(i) { const g = pieces[i]; if (g) { g.position.y = 5; g.visible = false; falling.push({ g, v: 0, wait: 0.9 }); } return !!g; },
    tick(t, dt, landed) {
      for (const m of glow) m.scale.setScalar(1 + 0.16 * Math.sin(t * 3 + m.userData.off * 1.7));
      for (const f of falling) {
        if ((f.wait -= dt) > 0) continue;
        f.g.visible = true;
        f.v -= 16 * dt;
        f.g.position.y += f.v * dt;
        if (f.g.position.y <= 0) { f.g.position.y = 0; if (f.v < -2.4) { landed?.(f.g); f.v *= -0.3; } else { f.v = 0; f.done = true; } }
      }
      for (let i = falling.length - 1; i >= 0; i--) if (falling[i].done) falling.splice(i, 1);
    },
  };
}
