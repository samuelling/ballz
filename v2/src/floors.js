// The floors. Each one is a function that takes the engine and returns { scene, camera, resize, update }.
// They share the ball and the tilt and nothing else: every floor after the first seven changes what tilting means.
import * as THREE from 'three';
import { ASSET, BR, TAU, clamp, lerp, rng, tex, boardTex, pit, grain, steel, lights, fitCam, wallMesh, hitCircle, keepIn, roll, ringSegs, polar, maze } from './kit.js';
import { abTest, scale, runway, sheet, shadow, bubble } from './floors2.js';
import { creep, lag, hype, founder } from './floors3.js';
import { engage, personal } from './floors4.js';
import { TIN1 } from './tin1.js';

const A = 640, GS = 720;   // how hard a full tilt pushes; how hard real gravity pulls when the board stands on edge
const txt = (c, s, x, y, size, col, o = {}) => { c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); c.font = `${o.w || 'bold'} ${size}px ${o.font || 'Georgia, serif'}`; c.textAlign = o.align || 'center'; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(s, 0, 0); c.restore(); };
function litho(c, hw, hh, bg, a, kind, seed) {
  c.fillStyle = bg; c.fillRect(-hw, -hh, 2 * hw, 2 * hh); c.fillStyle = a; const m = Math.hypot(hw, hh);
  if (kind === 'rays') for (let i = 0; i < 24; i += 2) { c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, m, i * TAU / 24, (i + 1) * TAU / 24); c.fill(); }
  if (kind === 'check') for (let y = -hh, j = 0; y < hh; y += 16, j++) for (let x = -hw, i = 0; x < hw; x += 16, i++) if ((i + j) & 1) c.fillRect(x, y, 16, 16);
  if (kind === 'dots') for (let y = -hh + 8, j = 0; y < hh; y += 14, j++) for (let x = -hw + 8 + (j & 1) * 7; x < hw; x += 14) { c.beginPath(); c.arc(x, y, 2.6, 0, TAU); c.fill(); }
  if (kind === 'stripe') { c.save(); c.rotate(0.6); for (let x = -m; x < m; x += 18) c.fillRect(x, -m, 9, 2 * m); c.restore(); }
  grain(c, hw, hh, seed);
}
const ringLines = (c, rs, col) => { c.strokeStyle = col; c.lineWidth = 1.2; for (const r of rs) { c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); } };
// the ball going down a hole: slide to the middle, shrink, then say so
function Sink(mesh, place) { let s = null; return { get on() { return !!s; }, go(h, x, y, cb) { s = { h, x, y, t: 0, cb }; }, step(dt) { if (!s) return; s.t += dt / 0.3; const u = Math.min(1, s.t); place(lerp(s.x, s.h.x, u), lerp(s.y, s.h.y, u), u); mesh.scale.setScalar(1 - 0.5 * u); if (u >= 1) { const cb = s.cb; s = null; mesh.scale.setScalar(1); cb(); } } }; }
const tableOf = (scene, col, z = -17) => { const t = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.MeshStandardMaterial({ color: col, roughness: 1 })); t.position.z = z; t.receiveShadow = true; scene.add(t); };

// ---------- the portal: a hole that opens, sometimes, onto the old tin. it looks like the old tin's front door. ----------
const PR = 6.2;
function portalMesh() {
  const t = tex(256, 256, c => { c.translate(128, 128); for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#f2c230' : '#b3261e'; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 128, i * TAU / 16, (i + 1) * TAU / 16); c.fill(); }
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 128); g.addColorStop(0, '#1a0508'); g.addColorStop(0.3, 'rgba(26,5,8,.85)'); g.addColorStop(0.62, 'rgba(26,5,8,0)'); c.fillStyle = g; c.fillRect(-128, -128, 256, 256); });
  const g = new THREE.Group(), disc = new THREE.Mesh(new THREE.CircleGeometry(PR, 40), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })), ring = new THREE.Mesh(new THREE.TorusGeometry(PR, 0.55, 10, 48), new THREE.MeshStandardMaterial({ color: 0xf2c230, emissive: 0xf2c230, emissiveIntensity: 0.6, metalness: 0.6, roughness: 0.3 }));
  const rip = new THREE.Mesh(new THREE.RingGeometry(PR + 0.3, PR + 1.5, 48), new THREE.MeshBasicMaterial({ color: 0xffd84a, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));   // ripples, so it is noticed
  disc.position.z = 0.3; ring.position.z = 0.5; rip.position.z = 0.22; g.add(disc, ring, rip); g.userData.disc = disc; g.userData.rip = rip; return g;
}
const segDist = (x, y, s) => { const dx = s[2] - s[0], dy = s[3] - s[1], l2 = dx * dx + dy * dy, u = l2 ? clamp(((x - s[0]) * dx + (y - s[1]) * dy) / l2, 0, 1) : 0; return Math.hypot(x - s[0] - dx * u, y - s[1] - dy * u); };

// ---------- a tin: the ordinary toy. walls, holes, pegs, a cup. ----------
function tin(def) {
  return E => {
    const round = !!def.R, hw = def.R || def.w / 2, hh = def.R || def.h / 2, L = Object.assign({ table: '#211d19', wall: 0xcda349, rim: 0xb58a34, metal: 0.85, rough: 0.35, wallH: 7, wallT: 3 }, def.look);
    const scene = new THREE.Scene(); scene.background = new THREE.Color(L.table); scene.environment = E.env;
    const cam = fitCam(hw + 13, hh + 13); lights(scene, Math.max(hw, hh), L.light); tableOf(scene, L.table);
    const board = new THREE.Group(); scene.add(board);
    const holes = def.holes || [], pegs = (def.pegs || []).map(p => ({ ...p })), coins = (def.coins || []).map(c => ({ ...c })), ex = def.exit;
    const pits = c => { for (const h of holes) pit(c, h.x, h.y, h.r); pit(c, ex.x, ex.y, ex.r, L.cup || '#e0b040'); }, map = boardTex(hw, hh, c => { def.paint(c, hw, hh); pits(c); });
    if (def.img) { const im = new Image(); im.onload = () => { const cn = map.image, c = cn.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(im, 0, 0, cn.width, cn.height); c.setTransform(cn.width / (2 * hw), 0, 0, cn.height / (2 * hh), cn.width / 2, cn.height / 2); pits(c); map.needsUpdate = true; }; im.src = def.img; }   // the artwork is a picture; the paint above is only there until it arrives
    const base = new THREE.Mesh(round ? new THREE.CircleGeometry(hw, 96) : new THREE.PlaneGeometry(2 * hw, 2 * hh), new THREE.MeshStandardMaterial({ map, roughness: L.fr ?? 0.5, metalness: L.fm ?? 0.2 })); base.receiveShadow = true; board.add(base);
    const wm = new THREE.MeshStandardMaterial({ color: L.wall, metalness: L.metal, roughness: L.rough }), rm = new THREE.MeshStandardMaterial({ color: L.rim, metalness: L.metal, roughness: L.rough });
    if (def.walls.length) board.add(wallMesh(def.walls, L.wallH, L.wallT, wm));
    if (round) { const rim = new THREE.Mesh(new THREE.TorusGeometry(hw + 3.5, 4.5, 16, 120), rm); rim.position.z = 2.5; rim.castShadow = rim.receiveShadow = true; board.add(rim); }
    else board.add(wallMesh([[-hw - 3, -hh - 3, hw + 3, -hh - 3], [-hw - 3, hh + 3, hw + 3, hh + 3], [-hw - 3, -hh - 3, -hw - 3, hh + 3], [hw + 3, -hh - 3, hw + 3, hh + 3]], L.wallH + 3, 6, rm));
    for (const p of pegs) {
      const bell = p.bell != null, g = bell ? new THREE.SphereGeometry(p.r, 24, 12, 0, TAU, 0, Math.PI / 2) : new THREE.CylinderGeometry(p.r, p.r, 8, 20); g.rotateX(Math.PI / 2);
      p.m = new THREE.Mesh(g, bell ? new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL((p.bell * 0.13) % 1, 0.72, 0.5), metalness: 0.55, roughness: 0.25, emissive: 0xffffff, emissiveIntensity: 0 }) : wm);
      p.m.position.set(p.x, -p.y, bell ? 0 : 4); p.m.castShadow = true; board.add(p.m);
    }
    const cm = new THREE.MeshStandardMaterial({ color: 0xf2c230, metalness: 1, roughness: 0.25 });
    for (const c of coins) { const g = new THREE.CylinderGeometry(4.2, 4.2, 1.2, 28); g.rotateX(Math.PI / 2); c.m = new THREE.Mesh(g, cm); c.m.position.set(c.x, -c.y, 5.5); c.m.castShadow = true; board.add(c.m); }
    const br = def.ballR || BR, ball = steel(br); board.add(ball);
    const b = { x: def.start.x, y: def.start.y, vx: 0, vy: 0 }, W = { segs: def.walls, t: L.wallT, pegs, R: round ? hw : 0, hw, hh, r: br, damp: def.damp, onPeg(p) { if (p.bell != null) { E.bell(p.bell); E.toy(); p.fl = 1; } } };
    const sink = Sink(ball, (x, y, u) => ball.position.set(x, -y, br - 9 * u)); let over = false, t = 0;
    if (def.label) E.label(def.label);
    // the portal: somewhere the ball can reach, away from the ball, the cup and the holes. it stays a while, then closes.
    let pt = null, ptAt = E.portalRoll() ? 4 + Math.random() * 11 : Infinity;
    const spot = () => { for (let i = 0; i < 80; i++) { const x = (Math.random() * 2 - 1) * (hw - 11), y = (Math.random() * 2 - 1) * (hh - 11); if (round && Math.hypot(x, y) > hw - 11) continue; if (Math.hypot(x - b.x, y - b.y) < 28 || Math.hypot(x - ex.x, y - ex.y) < ex.r + PR + 5) continue;
      if (holes.some(h => Math.hypot(x - h.x, y - h.y) < h.r + PR + 4) || pegs.some(q => Math.hypot(x - q.x, y - q.y) < q.r + PR + 2) || def.walls.some(w => segDist(x, y, w) < br + L.wallT / 2 + 0.6)) continue; return { x, y, r: PR }; } return null; };
    const portal = dt => {
      if (!pt) { if (E.portalAsk()) ptAt = 0; if (t < ptAt) return false; const q = spot(); ptAt = Infinity; if (!q) return false; pt = { ...q, m: portalMesh(), age: 0 }; pt.m.position.set(q.x, -q.y, 0); pt.m.scale.setScalar(0.001); board.add(pt.m); E.portalCue(); return false; }
      pt.age += dt; const k = Math.min(1, pt.age / 0.5) * clamp((16 - pt.age) / 0.6, 0, 1); pt.m.scale.setScalar(Math.max(0.001, k * (1 + 0.06 * Math.sin(pt.age * 7)))); pt.m.userData.disc.rotation.z -= dt * 2.6; { const u = (pt.age % 1.3) / 1.3, rp = pt.m.userData.rip; rp.scale.setScalar(1 + 1.5 * u); rp.material.opacity = 0.75 * (1 - u); }
      if (pt.age > 16) { board.remove(pt.m); pt.m.traverse(o => { if (o.geometry) { o.geometry.dispose(); if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); pt = null; ptAt = t + 14 + Math.random() * 20; return false; }
      return k > 0.9 && Math.hypot(pt.x - b.x, pt.y - b.y) < PR - 1.2;
    };
    return { scene, camera: cam, resize: cam.fit, b, get bx() { return b.x / hw; }, get pt() { return pt; },
      update(dt) {
        t += dt; if (def.side) board.rotation.z = E.spin; else board.rotation.set(E.tilt.y * 0.09, E.tilt.x * 0.09, 0);
        for (const p of pegs) if (p.fl > 0) { p.fl = Math.max(0, p.fl - dt * 2.5); p.m.material.emissiveIntensity = p.fl * 0.8; }
        for (const c of coins) if (!c.got) { c.m.rotation.y = t * 3 + c.x; if (!over && Math.hypot(c.x - b.x, c.y - b.y) < 10) { c.got = 1; board.remove(c.m); E.coin(); } }
        if (over) return; if (sink.on) return sink.step(dt);
        const imp = def.side ? roll(b, E.grav.x * GS, E.grav.y * GS, dt, W) : roll(b, E.tilt.x * A, E.tilt.y * A, dt, W);
        if (imp > 30) E.tick(imp); E.roll(Math.hypot(b.vx, b.vy)); ball.position.set(b.x, -b.y, br);
        if (portal(dt)) return sink.go(pt, b.x, b.y, () => { over = true; ball.visible = false; E.portal(); });
        for (const h of holes) if (Math.hypot(h.x - b.x, h.y - b.y) < h.r - 1) { E.fell(); return sink.go(h, b.x, b.y, () => { b.x = def.start.x; b.y = def.start.y; b.vx = b.vy = 0; ball.position.set(b.x, -b.y, br); }); }
        if (Math.hypot(ex.x - b.x, ex.y - b.y) < ex.r - 1) sink.go(ex, b.x, b.y, () => { over = true; ball.visible = false; E.done(); });
      } };
  };
}

// ---------- the seven tins, and the last one ----------
const R3 = [76, 52, 28], UP = -Math.PI / 2, DOWN = Math.PI / 2;
const rings3 = (g1, g2, g3) => [...ringSegs(76, g1), ...ringSegs(52, g2), ...ringSegs(28, g3)];
// the first tin is the first tin of the original game: its artwork as a picture, its walls measured off it
const t0 = tin({ R: 100, walls: TIN1.walls, start: TIN1.start, exit: TIN1.exit, ballR: 4.7, img: ASSET + 'v2/assets/tin1.webp', look: { wall: 0xd9d4ca, rim: 0xc6cacf, metal: 0.8, rough: 0.28, wallT: 2.35, wallH: 5, cup: '#8f1c24' },
  paint(c) { litho(c, 100, 100, '#efe3c4', '#e9d6a8', 'rays', 1); } });
const m1 = maze(5, 7, 32, 11);
const t1 = tin({ w: m1.w, h: m1.h, walls: m1.segs, start: m1.start, exit: { ...m1.exit, r: 9 }, pegs: m1.dead.slice(0, 1).map(d => ({ ...d, r: 5.5, bell: 0 })), look: { wall: 0xd8d2c4, rim: 0x2f6f73, metal: 0.6 },
  paint(c, hw, hh) { litho(c, hw, hh, '#cfe0c0', '#c3d6b2', 'check', 2); } });
const t2 = tin({ R: 100, walls: rings3(UP, DOWN, UP), start: { x: 0, y: 88 }, exit: { x: 0, y: 0, r: 9 }, holes: [{ ...polar(88, Math.PI), r: 7.5 }, { ...polar(64, 0), r: 7.5 }, { ...polar(40, Math.PI), r: 7.5 }], look: { wall: 0xb9c0c8, rim: 0x23344d, metal: 0.9 },
  paint(c) { litho(c, 100, 100, '#bcd9e6', '#aecddc', 'stripe', 3); ringLines(c, [88, 64, 40], 'rgba(35,52,77,.5)'); c.beginPath(); c.arc(0, 0, 21, 0, TAU); c.fillStyle = '#d9a53a'; c.fill(); } });
const pins = []; for (let j = 0; j < 6; j++) { const odd = j & 1, n = odd ? 6 : 5; for (let i = 0; i < n; i++) pins.push({ x: (i - (n - 1) / 2) * 27, y: -66 + j * 22, r: 3.5 }); }
[[7, 0], [16, 2], [18, 4]].forEach(([i, n]) => { pins[i].bell = n; pins[i].r = 7; });
const t3 = tin({ w: 160, h: 220, walls: [], pegs: pins, start: { x: 0, y: -98 }, exit: { x: 0, y: 94, r: 10 }, holes: [{ x: -58, y: 92, r: 8 }, { x: 58, y: 92, r: 8 }], look: { rim: 0xc8452f, metal: 0.5 },
  paint(c, hw, hh) { litho(c, hw, hh, '#f1dfb4', '#ecd29c', 'dots', 4); c.strokeStyle = 'rgba(200,69,47,.5)'; c.lineWidth = 2; c.strokeRect(-hw + 8, -hh + 8, 2 * hw - 16, 2 * hh - 16); } });
const m4 = maze(6, 8, 28, 23);
const t4 = tin({ w: m4.w, h: m4.h, walls: m4.segs, start: m4.start, exit: { ...m4.exit, r: 9 }, holes: m4.dead.slice(0, 3).map(d => ({ ...d, r: 7.5 })), pegs: m4.dead.slice(3, 4).map(d => ({ ...d, r: 5.5, bell: 5 })), look: { rim: 0xc8452f },
  paint(c, hw, hh) { litho(c, hw, hh, '#efe2c0', '#e6d3a2', 'dots', 5); c.save(); c.translate(-hw + 30, -hh + 30); c.rotate(-0.3); c.fillStyle = '#c8452f'; c.beginPath(); for (let i = 0; i < 24; i++) { const r = i & 1 ? 15 : 21, a = i * TAU / 24; c.lineTo(r * Math.cos(a), r * Math.sin(a)); } c.fill(); txt(c, '25¢', 0, 1, 13, '#fff'); c.restore(); } });
const t5 = tin({ R: 100, walls: rings3(0, Math.PI, DOWN), start: { x: 0, y: -88 }, exit: { x: 0, y: 0, r: 9 }, holes: [{ ...polar(88, -Math.PI / 4), r: 7.5 }, { ...polar(64, DOWN), r: 7.5 }, { ...polar(40, Math.PI * 0.75), r: 7.5 }],
  coins: [polar(88, Math.PI), polar(88, DOWN), polar(88, -0.38), polar(64, UP), polar(64, 2.1), polar(40, UP), polar(40, 0)], look: { wall: 0xe6c558, rim: 0xc8452f },
  paint(c) { litho(c, 100, 100, '#23344d', '#2a3d5a', 'rays', 6); ringLines(c, [88, 64, 40], 'rgba(217,165,58,.6)'); for (let i = 0; i < 4; i++) txt(c, 'INSERT COIN', 0, 0, 7, '#d9a53a', { rot: i * Math.PI / 2 + 0.78 }); c.beginPath(); c.arc(0, 0, 21, 0, TAU); c.fillStyle = '#c8452f'; c.fill(); } });
const m6 = maze(7, 9, 24, 41);
const t6 = tin({ w: m6.w, h: m6.h, walls: m6.segs, start: m6.start, exit: { ...m6.exit, r: 8.5 }, holes: m6.dead.slice(0, 4).map(d => ({ ...d, r: 7 })), coins: m6.dead.slice(4, 9), pegs: m6.dead.slice(9, 10).map(d => ({ ...d, r: 5, bell: 7 })), look: { wall: 0xe8e2ff, rim: 0x6d28d9, metal: 0.7 },
  paint(c, hw, hh) { litho(c, hw, hh, '#efe2c0', '#e6d6b6', 'check', 7); c.fillStyle = '#6d28d9'; c.fillRect(-hw, -9, 2 * hw, 18); txt(c, '✨ NOW WITH A.I. ✨', 0, 1, 11, '#fff', { font: 'Arial, sans-serif' }); } });
// the wheel: it only works standing up. real gravity pulls the ball; you turn the whole thing to lift it on the spokes.
const A1 = UP - 0.9, wheel = [...ringSegs(76, A1, 36), ...ringSegs(52, A1 + Math.PI, 36), ...ringSegs(28, A1, 38)];
[[100, 70, A1], [76, 46, A1 + Math.PI], [52, 22, A1]].forEach(([r0, r1, a]) => wheel.push([r0 * Math.cos(a), r0 * Math.sin(a), r1 * Math.cos(a), r1 * Math.sin(a)]));
const tWheel = tin({ R: 100, side: true, walls: wheel, start: { x: 0, y: 88 }, exit: { ...polar(19, A1 + 2.2), r: 7.5 }, damp: 0.5, label: 'stand it up. turn it.', look: { table: '#17130f', wall: 0x8d8272, rim: 0x6f6658, metal: 0.05, rough: 0.95, wallH: 12, wallT: 4, fr: 0.95, fm: 0, cup: '#c8642b', light: { key: 3, amb: 0.45, col: 0xffd9a8 } },
  paint(c) { c.fillStyle = '#6b6154'; c.fillRect(-100, -100, 200, 200); for (let r = 4; r < 100; r += 3.2) { c.strokeStyle = `rgba(${r * 7 % 2 ? 0 : 255},${r * 7 % 2 ? 0 : 240},${r * 7 % 2 ? 0 : 220},.07)`; c.lineWidth = 1 + (r * 13 % 3) * 0.5; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); } grain(c, 100, 100, 8, 2600, 0.09); } });
const tApp = tin({ R: 100, walls: TIN1.walls, start: TIN1.start, exit: TIN1.exit, ballR: 4.7, look: { wallT: 2.35, wallH: 5, table: '#1b1030', wall: 0xffffff, rim: 0xa78bfa, metal: 0.3, rough: 0.3, cup: '#fde047' },
  paint(c) { const g = c.createLinearGradient(-100, -100, 100, 100); g.addColorStop(0, '#7c3aed'); g.addColorStop(0.6, '#c026d3'); g.addColorStop(1, '#f43f5e'); c.fillStyle = g; c.fillRect(-100, -100, 200, 200); const o = { font: 'Arial, sans-serif' }; txt(c, 'Ballz™', 0, -90, 9, '#fff', o); txt(c, 'personalized for you', 0, 91, 6, 'rgba(255,255,255,.85)', { ...o, w: 'normal' }); txt(c, 'AI-powered rolling', -64, 0, 5.5, 'rgba(255,255,255,.8)', { ...o, rot: -Math.PI / 2, w: 'normal' }); txt(c, 'join the waitlist', 64, 0, 5.5, 'rgba(255,255,255,.8)', { ...o, rot: Math.PI / 2, w: 'normal' }); } });

// ---------- liquidity: the ball is mercury. it splits on the rods and has to be pooled again in the dish. ----------
function mercury(E) {
  const Rr = 96, N = 36, D = 5.2, rd = 2.6, need = 26, scene = new THREE.Scene(); scene.background = new THREE.Color('#aeb9bf'); scene.environment = E.env;
  const cam = fitCam(Rr + 13, Rr + 13); lights(scene, Rr, { col: 0xf2f8ff, ground: 0x9aa8b0, amb: 1.1, key: 2 }); tableOf(scene, '#aeb9bf');
  const board = new THREE.Group(); scene.add(board);
  const pegs = []; for (let j = 0; j < 4; j++) { const n = j % 2 ? 5 : 4; for (let i = 0; i < n; i++) pegs.push({ x: (i - (n - 1) / 2) * 30, y: -24 + j * 18, r: 4.2, cd: 0 }); } pegs[6].bell = 1; pegs[11].bell = 6;
  const holes = [{ x: -60, y: 40, r: 8.5 }, { x: 60, y: 40, r: 8.5 }], cup = { x: 0, y: 79, r: 17 };
  const map = boardTex(Rr, Rr, c => { c.fillStyle = '#eef2f4'; c.fillRect(-Rr, -Rr, 2 * Rr, 2 * Rr); c.strokeStyle = 'rgba(60,120,190,.22)'; c.lineWidth = 0.4; for (let v = -Rr; v <= Rr; v += 8) { c.beginPath(); c.moveTo(v, -Rr); c.lineTo(v, Rr); c.moveTo(-Rr, v); c.lineTo(Rr, v); c.stroke(); }
    txt(c, 'Hg', -70, -52, 9, 'rgba(40,80,130,.6)', { font: 'Courier New, monospace' }); txt(c, 'sample 80', -70, -44, 4, 'rgba(40,80,130,.6)', { font: 'Courier New, monospace', w: 'normal' }); for (const h of holes) pit(c, h.x, h.y, h.r); pit(c, cup.x, cup.y, cup.r, '#2f6f73'); });
  const base = new THREE.Mesh(new THREE.CircleGeometry(Rr, 96), new THREE.MeshStandardMaterial({ map, roughness: 0.25, metalness: 0.05 })); base.receiveShadow = true; board.add(base);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(Rr + 3.5, 4.5, 16, 120), new THREE.MeshStandardMaterial({ color: 0xf4f6f7, roughness: 0.2 })); rim.position.z = 2.5; rim.castShadow = true; board.add(rim);
  const glass = new THREE.MeshStandardMaterial({ color: 0x9fd0e8, transparent: true, opacity: 0.6, roughness: 0.08, metalness: 0.2 });
  for (const p of pegs) { const g = new THREE.CylinderGeometry(p.r, p.r, 11, 20); g.rotateX(Math.PI / 2); p.m = new THREE.Mesh(g, p.bell != null ? new THREE.MeshStandardMaterial({ color: 0xe0b040, metalness: 0.9, roughness: 0.25, emissive: 0xffffff, emissiveIntensity: 0 }) : glass); p.m.position.set(p.x, -p.y, 5.5); p.m.castShadow = true; board.add(p.m); }
  const hg = new THREE.MeshStandardMaterial({ color: 0xe8ecef, metalness: 1, roughness: 0.06, envMapIntensity: 1.5 }), uP = Array.from({ length: N }, () => new THREE.Vector3());
  // drawn as one liquid: every pixel adds up how near each drop is, and where the sum is high enough there is mercury
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(2 * Rr, 2 * Rr), new THREE.ShaderMaterial({ transparent: true, uniforms: { uP: { value: uP } }, vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 uP[${N}]; varying vec2 vP;
      void main(){ float f = 0.0; vec2 g = vec2(0.0);
        for (int i = 0; i < ${N}; i++) { vec2 d = vP - uP[i].xy; float d2 = dot(d, d) + 5.0, w = uP[i].z * 20.0 / d2; f += w; g -= 2.0 * w / d2 * d; }
        if (f < 1.0) discard;
        vec3 n = normalize(vec3(-g * 3.4 / f, 1.0)), L = normalize(vec3(-0.45, 0.55, 0.7));
        float spec = pow(max(dot(reflect(-L, n), vec3(0.0, 0.0, 1.0)), 0.0), 60.0), sky = smoothstep(-0.7, 0.8, n.y * 0.8 - n.x * 0.4);
        vec3 col = mix(vec3(0.16, 0.18, 0.21), vec3(0.86, 0.9, 0.94), sky); col = mix(col, vec3(0.05), smoothstep(0.55, 0.0, n.z) * 0.6) + spec * 1.2;
        gl_FragColor = vec4(col, smoothstep(1.0, 1.08, f));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); blob.position.z = 2; board.add(blob);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(1, 40), hg); pool.position.set(cup.x, -cup.y, 0.3); pool.scale.setScalar(0.001); board.add(pool);
  let P = [], got = 0, over = false;
  const spawn = () => { P = []; got = 0; for (let i = 0; i < N; i++) P.push({ x: ((i % 9) - 4) * 5.4 + ((i / 9 | 0) & 1) * 2.7, y: -78 + (i / 9 | 0) * 4.8, vx: 0, vy: 0, on: true }); }; spawn();
  return { scene, camera: cam, resize: cam.fit, get P() { return P; }, get bx() { return P[0].x / Rr; },
    update(dt) {
      board.rotation.set(E.tilt.y * 0.09, E.tilt.x * 0.09, 0); for (const p of pegs) { p.cd -= dt; if (p.bell != null) p.m.material.emissiveIntensity = Math.max(0, p.cd * 2); }
      if (over) return; const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n, k = Math.exp(-0.9 * h), ax = E.tilt.x * A * h, ay = E.tilt.y * A * h; let imp = 0, sp = 0, alive = 0;
      for (let s = 0; s < n; s++) {
        for (let i = 0; i < N; i++) { const a = P[i]; if (!a.on) continue; a.vx += ax; a.vy += ay;
          for (let j = i + 1; j < N; j++) { const q = P[j]; if (!q.on) continue; const dx = q.x - a.x, dy = q.y - a.y, d2 = dx * dx + dy * dy; if (d2 > 90 || d2 < 1e-6) continue;
            const d = Math.sqrt(d2), f = (d < D ? -5200 * (D - d) : 70 * Math.min(d - D, 2.5)) * h / d, vx = (q.vx - a.vx) * 3 * h, vy = (q.vy - a.vy) * 3 * h; a.vx += f * dx + vx; a.vy += f * dy + vy; q.vx -= f * dx + vx; q.vy -= f * dy + vy; } }
        for (const a of P) { if (!a.on) continue; a.vx *= k; a.vy *= k; a.x += a.vx * h; a.y += a.vy * h;
          for (const p of pegs) { const q = hitCircle(a, p.x, p.y, p.r + rd); if (q > imp) imp = q; if (q > 45 && p.bell != null && p.cd <= 0) { p.cd = 0.4; E.bell(p.bell); E.toy(); } }
          imp = Math.max(imp, keepIn(a, { R: Rr }, rd));
          if (Math.hypot(a.x - cup.x, a.y - cup.y) < cup.r - 1) { a.on = false; got++; E.ping(500 + got * 22, 0.06); } else for (const hh of holes) if (Math.hypot(a.x - hh.x, a.y - hh.y) < hh.r - 1) a.on = false; }
      }
      P.forEach((a, i) => { if (a.on) { alive++; sp += Math.hypot(a.vx, a.vy); } uP[i].set(a.x, -a.y, a.on ? 1 : 0); });
      pool.scale.setScalar(Math.max(0.001, (cup.r - 1.5) * Math.sqrt(got / N))); if (imp > 60) E.tick(imp * 0.5); E.roll(alive ? sp / alive : 0);
      if (got >= need) { over = true; E.done(); } else if (alive + got < need) { E.fell(); spawn(); }
    } };
}

// ---------- the roadmap: a to-do list. the ball is a pen, and what it has drawn is a wall for a while. ----------
function ink(E) {
  const hw = 82, hh = 112, paperCol = '#f4eedb', scene = new THREE.Scene(); scene.background = new THREE.Color('#2b2017'); scene.environment = E.env;
  const cam = fitCam(hw + 12, hh + 12); lights(scene, hh, { amb: 1 }); tableOf(scene, '#2b2017');
  const board = new THREE.Group(); scene.add(board);
  const boxes = ['validate the idea', 'find one user', 'add AI', 'raise a seed'].map((s, i) => ({ x: -54 + (i & 1) * 22, y: -58 + i * 36, s, got: false })), ex = { x: 50, y: 84, r: 9.5 };
  const hand = { font: 'Caveat, "Bradley Hand", cursive', w: '500', align: 'left' };
  const map = boardTex(hw, hh, c => { c.fillStyle = paperCol; c.fillRect(-hw, -hh, 2 * hw, 2 * hh); c.strokeStyle = 'rgba(60,110,180,.3)'; c.lineWidth = 0.5; for (let y = -hh + 22; y < hh; y += 12) { c.beginPath(); c.moveTo(-hw, y); c.lineTo(hw, y); c.stroke(); }
    c.strokeStyle = 'rgba(210,60,60,.45)'; c.beginPath(); c.moveTo(-70, -hh); c.lineTo(-70, hh); c.stroke(); txt(c, 'to do', -60, -92, 20, '#1d2b50', hand);
    for (const b of boxes) { c.strokeStyle = '#1d2b50'; c.lineWidth = 1.3; c.strokeRect(b.x - 7, b.y - 7, 14, 14); txt(c, b.s, b.x + 13, b.y, 13, '#1d2b50', hand); } txt(c, 'exit', ex.x - 34, ex.y, 15, '#1d2b50', hand); pit(c, ex.x, ex.y, ex.r, '#1d2b50'); grain(c, hw, hh, 9, 500, 0.03); });
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(2 * hw, 2 * hh), new THREE.MeshStandardMaterial({ map, roughness: 0.95 })); paper.receiveShadow = true; board.add(paper);
  const cover = new THREE.Mesh(new THREE.CircleGeometry(ex.r + 2.5, 32), new THREE.MeshStandardMaterial({ color: paperCol, roughness: 0.95 })); cover.position.set(ex.x, -ex.y, 0.2); board.add(cover);
  for (const b of boxes) { b.m = new THREE.Mesh(new THREE.CircleGeometry(10, 28), new THREE.MeshBasicMaterial({ color: 0xc0281c, transparent: true, opacity: 0 })); b.m.position.set(b.x, -b.y, 0.25); board.add(b.m); }
  const MAXT = 340, trailM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0x0b0b14, roughness: 0.25 }), MAXT), o = new THREE.Object3D(); board.add(trailM);
  const ball = steel(BR, { color: 0x14141c, metalness: 0.5, roughness: 0.18 }); board.add(ball);
  const b = { x: 44, y: -92, vx: 0, vy: 0 }, sink = Sink(ball, (x, y, u) => ball.position.set(x, -y, BR - 9 * u)); let trail = [], lx = b.x, ly = b.y, t = 0, open = false, over = false;
  return { scene, camera: cam, resize: cam.fit, b, get bx() { return b.x / hw; },
    update(dt) {
      t += dt; board.rotation.set(E.tilt.y * 0.09, E.tilt.x * 0.09, 0); if (over) return; if (sink.on) return sink.step(dt);
      trail = trail.filter(s => t - s[4] < 9.5); const imp = roll(b, E.tilt.x * A, E.tilt.y * A, dt, { segs: trail.filter(s => t - s[4] > 0.5), t: 2.4, hw, hh });
      if (imp > 30) E.tick(imp); E.roll(Math.hypot(b.vx, b.vy)); ball.position.set(b.x, -b.y, BR);
      if (Math.hypot(b.x - lx, b.y - ly) > 5) { trail.push([lx, ly, b.x, b.y, t]); lx = b.x; ly = b.y; if (trail.length > MAXT) trail.shift(); }
      trail.forEach((s, i) => { const age = t - s[4], w = 2.4 * Math.min(1, (9.5 - age) / 1.5), dx = s[2] - s[0], dy = s[3] - s[1]; o.position.set((s[0] + s[2]) / 2, -(s[1] + s[3]) / 2, 0.4); o.rotation.set(0, 0, -Math.atan2(dy, dx)); o.scale.set(Math.hypot(dx, dy) + w, w, 0.7); o.updateMatrix(); trailM.setMatrixAt(i, o.matrix); }); trailM.count = trail.length; trailM.instanceMatrix.needsUpdate = true;
      boxes.forEach((q, i) => { if (!q.got && Math.hypot(q.x - b.x, q.y - b.y) < 9) { q.got = true; q.m.material.opacity = 0.7; E.bell(i * 2); } });
      if (!open && boxes.every(q => q.got)) { open = true; board.remove(cover); E.tick(300); }
      if (open && Math.hypot(ex.x - b.x, ex.y - b.y) < ex.r - 1) sink.go(ex, b.x, b.y, () => { over = true; ball.visible = false; E.done(); });
    } };
}

// ---------- stealth mode: no picture. a ping that quickens as you near the way down, and a flash whenever you knock into something. ----------
function dark(E) {
  const Rr = 96, scene = new THREE.Scene(); scene.background = new THREE.Color(0x000000);
  const cam = fitCam(Rr + 10, Rr + 10); scene.add(new THREE.AmbientLight(0xffffff, 0.012));
  const holes = [{ x: -10, y: 8, r: 11 }, { x: 52, y: -30, r: 10 }, { x: -58, y: 44, r: 10 }, { x: 20, y: -70, r: 9 }], ex = { x: -44, y: -50, r: 10 }, pegs = [{ x: 30, y: 30, r: 7, bell: 0 }, { x: -70, y: -6, r: 7, bell: 3 }, { x: 8, y: -36, r: 7, bell: 5 }, { x: 62, y: 44, r: 7, bell: 8 }];
  const map = boardTex(Rr, Rr, c => { c.fillStyle = '#8f98a6'; c.fillRect(-Rr, -Rr, 2 * Rr, 2 * Rr); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 0.6; for (let r = 12; r < Rr; r += 12) { c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); } for (const h of holes) pit(c, h.x, h.y, h.r, '#c0281c'); pit(c, ex.x, ex.y, ex.r, '#7dffb0'); grain(c, Rr, Rr, 10, 1500, 0.08); });
  const base = new THREE.Mesh(new THREE.CircleGeometry(Rr, 96), new THREE.MeshStandardMaterial({ map, roughness: 0.85 })); scene.add(base);
  for (const p of pegs) { const g = new THREE.SphereGeometry(p.r, 20, 10, 0, TAU, 0, Math.PI / 2); g.rotateX(Math.PI / 2); p.m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xd9a53a, roughness: 0.4, emissive: 0xffe0a0, emissiveIntensity: 0 })); p.m.position.set(p.x, -p.y, 0); scene.add(p.m); }
  const flash = new THREE.PointLight(0xcfe6ff, 0, 0, 2); flash.position.z = 70; scene.add(flash);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(BR, 24, 16), new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xffffff, emissiveIntensity: 0.2 })); scene.add(ball);
  const b = { x: 34, y: 66, vx: 0, vy: 0 }, W = { segs: [], pegs, R: Rr, onPeg(p) { E.bell(p.bell); E.toy(); p.fl = 1; lit = Math.max(lit, 1.3); } }; let lit = 0, tp = 0.5, blink = 0, over = false;
  E.label('listen.');
  return { scene, camera: cam, resize: cam.fit, b, get bx() { return b.x / Rr; }, flash(v) { lit = v; },
    update(dt) {
      if (over) return; const imp = roll(b, E.tilt.x * A, E.tilt.y * A, dt, W); if (imp > 40) { E.tick(imp); lit = Math.max(lit, clamp(imp / 260, 0.25, 1)); flash.position.set(b.x, -b.y, 70); }
      E.roll(Math.hypot(b.vx, b.vy) * 0.6); ball.position.set(b.x, -b.y, BR); lit *= Math.exp(-dt * 1.5); flash.intensity = lit * 30000;
      for (const p of pegs) if (p.fl > 0) { p.fl = Math.max(0, p.fl - dt * 2); p.m.material.emissiveIntensity = p.fl; }
      const d = Math.hypot(ex.x - b.x, ex.y - b.y), c = clamp(1 - d / 170, 0, 1); tp -= dt; if (tp <= 0) { E.ping(300 + 700 * c * c, 0.1 + 0.2 * c); tp = lerp(1.15, 0.1, c * c); blink = 1; }
      blink *= Math.exp(-dt * 9); ball.material.emissiveIntensity = 0.12 + blink * 1.4;
      let near = 99; for (const h of holes) { const q = Math.hypot(h.x - b.x, h.y - b.y) - h.r; near = Math.min(near, q); if (q < -1) { E.fell(); lit = 1.2; flash.position.set(b.x, -b.y, 70); b.x = 34; b.y = 66; b.vx = b.vy = 0; } } E.hum(clamp(1 - near / 34, 0, 1) * 0.4);
      if (d < ex.r - 1) { over = true; E.hum(0); E.done(); }
    } };
}

// ---------- the user journey: you are the ball. lean to turn, tip away to roll. ----------
function firstPerson(E) {
  const M = maze(5, 5, 44, 77), hw = M.w / 2, hh = M.h / 2, scene = new THREE.Scene(); scene.background = new THREE.Color(0x0c0f13); scene.fog = new THREE.Fog(0x0c0f13, 60, 340); scene.environment = E.env; scene.environmentIntensity = 0.4;
  const cam = new THREE.PerspectiveCamera(90, 1, 0.5, 900); cam.up.set(0, 0, 1); scene.add(cam);
  scene.add(new THREE.HemisphereLight(0xe6ecff, 0x3a3832, 1.2)); const dl = new THREE.DirectionalLight(0xffffff, 0.9); dl.position.set(60, 90, 200); scene.add(dl);
  const traps = M.dead.slice(0, 2).map(d => ({ ...d, r: 9 })), pegs = M.dead.slice(2, 3).map(d => ({ ...d, r: 6, bell: 4 })), ex = { ...M.exit, r: 10 };
  const map = boardTex(hw, hh, c => { for (let j = 0; j < 10; j++) for (let i = 0; i < 10; i++) { c.fillStyle = (i + j) & 1 ? '#596270' : '#525a67'; c.fillRect(-hw + i * 22, -hh + j * 22, 22, 22); } grain(c, hw, hh, 12, 3000, 0.07); for (const h of traps) pit(c, h.x, h.y, h.r, '#111'); pit(c, ex.x, ex.y, ex.r, '#5dff9a'); });
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2 * hw, 2 * hh), new THREE.MeshStandardMaterial({ map, roughness: 1 })));
  const border = [[-hw, -hh, hw, -hh], [-hw, hh, hw, hh], [-hw, -hh, -hw, hh], [hw, -hh, hw, hh]], wm = wallMesh([...M.segs, ...border], 26, 3, new THREE.MeshStandardMaterial({ color: 0xd8d0bc, roughness: 0.9 })); wm.castShadow = wm.receiveShadow = false; scene.add(wm);
  const bg = new THREE.CylinderGeometry(2.4, 2.4, 600, 12); bg.rotateX(Math.PI / 2); const beam = new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ color: 0x5dff9a, transparent: true, opacity: 0.5, fog: false })); beam.position.set(ex.x, -ex.y, 300); scene.add(beam);
  for (const p of pegs) { const g = new THREE.SphereGeometry(p.r, 20, 10, 0, TAU, 0, Math.PI / 2); g.rotateX(Math.PI / 2); p.m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xd9a53a, metalness: 0.7, roughness: 0.3 })); p.m.position.set(p.x, -p.y, 0); scene.add(p.m); }
  const hood = steel(6); hood.castShadow = false; hood.position.set(0, -8.7, -10.5); cam.add(hood);
  const b = { ...M.start, vx: 0, vy: 0 }, W = { segs: M.segs, t: 3, pegs, hw, hh, damp: 1.9, onPeg(p) { E.bell(p.bell); E.toy(); } }; let th = M.firstRight ? Math.PI / 2 : Math.PI, over = false, bob = 0;
  E.fx('saturate(.35) contrast(1.12)'); E.badge('CAM 03 ● REC'); E.label('lean to turn. tip away to roll.');
  return { scene, camera: cam, b, get th() { return th; }, set th(v) { th = v; }, get bx() { return 0; },
    resize(w, h) { cam.aspect = w / h; cam.fov = clamp(2 * Math.atan(Math.tan(0.62) / cam.aspect) * 180 / Math.PI, 55, 104); cam.updateProjectionMatrix(); },
    update(dt) {
      if (over) return; th += E.tilt.x * 2.3 * dt; const f = -E.tilt.y * A * 0.85, imp = roll(b, Math.sin(th) * f, -Math.cos(th) * f, dt, W), sp = Math.hypot(b.vx, b.vy);
      if (imp > 30) E.tick(imp); E.roll(sp); bob += sp * dt * 0.12; cam.position.set(b.x, -b.y, 6.5 + Math.sin(bob) * 0.25); cam.lookAt(b.x + Math.sin(th) * 10, -b.y + Math.cos(th) * 10, 6.2); hood.rotation.x -= sp * dt * 0.1;
      for (const h of traps) if (Math.hypot(h.x - b.x, h.y - b.y) < h.r - 1) { E.fell(); b.x = M.start.x; b.y = M.start.y; b.vx = b.vy = 0; }
      if (Math.hypot(ex.x - b.x, ex.y - b.y) < ex.r - 1) { over = true; E.done(); }
    } };
}

// ---------- the platform: a cube. roll over an edge and down becomes a different direction. ----------
function cube(E) {
  const a = 60, scene = new THREE.Scene(); scene.background = new THREE.Color('#081a36'); scene.environment = E.env;
  const cam = new THREE.PerspectiveCamera(30, 1, 5, 4000); let dist = 460; scene.add(new THREE.AmbientLight(0xffffff, 1));
  const names = ['ELEVATION B', 'ELEVATION D', 'ROOF PLAN', 'FOUNDATION', 'ELEVATION A', 'ELEVATION C'];
  const mats = names.map((nm, i) => new THREE.MeshBasicMaterial({ map: tex(512, 512, c => { c.fillStyle = '#123f7c'; c.fillRect(0, 0, 512, 512); for (let v = 0; v <= 512; v += 32) { c.strokeStyle = `rgba(255,255,255,${v % 128 ? 0.1 : 0.26})`; c.lineWidth = 1; c.beginPath(); c.moveTo(v, 0); c.lineTo(v, 512); c.moveTo(0, v); c.lineTo(512, v); c.stroke(); }
    c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 5; c.strokeRect(8, 8, 496, 496); c.font = '500 20px "DM Mono", monospace'; c.fillStyle = 'rgba(255,255,255,.75)'; c.fillText(nm, 24, 486); c.fillText('1:' + (i + 1) * 25, 400, 486); }) }));
  scene.add(new THREE.Mesh(new THREE.BoxGeometry(2 * a, 2 * a, 2 * a), mats));
  const K = (n, s) => n * 2 + (s > 0 ? 0 : 1), eKey = (p, q) => p < q ? p + '|' + q : q + '|' + p, white = new THREE.MeshBasicMaterial({ color: 0xf2f7ff }), black = new THREE.MeshBasicMaterial({ color: 0x020812 }), gold = new THREE.MeshBasicMaterial({ color: 0xffd34d });
  const P3 = (n, s, u, v, h = 0) => { const p = [0, 0, 0]; p[n] = s * (a + h); p[(n + 1) % 3] = u; p[(n + 2) % 3] = v; return new THREE.Vector3(p[0], p[1], p[2]); };
  // walls and holes on each face, in that face's own two axes: (x,y) on z, (y,z) on x, (z,x) on y
  const FACES = {
    [K(2, 1)]: { walls: [[-12, -34, -12, 34], [18, -60, 18, -11], [18, 11, 18, 60]], holes: [] },
    [K(0, 1)]: { walls: [[10, -20, 10, 60]], holes: [[-35, -10, 8]] },
    [K(1, 1)]: { walls: [[-15, -25, -15, 60]], holes: [[25, -30, 8]] },
    [K(2, -1)]: { walls: [[-24, 24, 24, 24], [-24, -24, -24, 24], [24, -24, 24, 24]], holes: [], exit: [0, 0, 9] },
    [K(0, -1)]: { walls: [], holes: [[0, 0, 9], [-30, 30, 8], [30, -30, 8]] },
    [K(1, -1)]: { walls: [], holes: [[0, 0, 9], [28, 28, 8]] } };
  const BLOCK = new Set([[K(2, 1), K(0, -1)], [K(2, 1), K(1, 1)], [K(2, 1), K(1, -1)], [K(0, 1), K(2, -1)], [K(0, 1), K(1, -1)]].map(e => eKey(e[0], e[1])));
  const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), mtx = new THREE.Matrix4();
  for (const k in FACES) { const n = k >> 1, s = k & 1 ? -1 : 1, F = FACES[k]; Z.set(0, 0, 0).setComponent(n, s);
    for (const w of F.walls) { const p = P3(n, s, w[0], w[1], 3.5), q = P3(n, s, w[2], w[3], 3.5), m = new THREE.Mesh(new THREE.BoxGeometry(p.distanceTo(q) + 3, 3, 7), white); X.subVectors(q, p).normalize(); Y.crossVectors(Z, X); m.quaternion.setFromRotationMatrix(mtx.makeBasis(X, Y, Z)); m.position.addVectors(p, q).multiplyScalar(0.5); scene.add(m); }
    const disc = (h, mat, r0, r1) => { const m = new THREE.Mesh(r0 ? new THREE.RingGeometry(r0, r1, 32) : new THREE.CircleGeometry(r1, 32), mat); m.position.copy(P3(n, s, h[0], h[1], 0.3)); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), Z); scene.add(m); };
    for (const h of F.holes) disc(h, black, 0, h[2]); if (F.exit) { disc(F.exit, black, 0, F.exit[2]); disc(F.exit, gold, F.exit[2], F.exit[2] + 2.5); } }
  for (const e of BLOCK) { const [p, q] = e.split('|').map(Number), dims = [0, 0, 0], pos = [0, 0, 0]; dims[p >> 1] = dims[q >> 1] = 6; dims[3 - (p >> 1) - (q >> 1)] = 2 * a + 6; pos[p >> 1] = (p & 1 ? -1 : 1) * a; pos[q >> 1] = (q & 1 ? -1 : 1) * a; const m = new THREE.Mesh(new THREE.BoxGeometry(dims[0], dims[1], dims[2]), white); m.position.set(pos[0], pos[1], pos[2]); scene.add(m); }
  const ball = steel(); scene.add(ball);
  let p = [-38, 0, a], v = [0, 0, 0], n = 2, s = 1, over = false; const qT = new THREE.Quaternion(), qC = new THREE.Quaternion(), tq = new THREE.Quaternion(), right = new THREE.Vector3(), up = new THREE.Vector3(), from = new THREE.Vector3(), to = new THREE.Vector3();
  const home = () => { p = [-38, 0, a]; v = [0, 0, 0]; n = 2; s = 1; qT.identity(); };
  return { scene, camera: cam, get face() { return K(n, s); }, get p() { return p; }, get v() { return v; }, get bx() { return 0; },
    resize(w, h) { cam.aspect = w / h; dist = a * 1.95 / (Math.tan(15 * Math.PI / 180) * Math.min(1, cam.aspect)); cam.updateProjectionMatrix(); },
    update(dt) {
      qC.slerp(qT, 1 - Math.exp(-dt * 4.5)); cam.quaternion.copy(qC); cam.position.set(0, 0, dist).applyQuaternion(qC); if (over) return;
      right.set(1, 0, 0).applyQuaternion(qC); up.set(0, 1, 0).applyQuaternion(qC); const tx = E.tilt.x * A, ty = -E.tilt.y * A, acc = [right.x * tx + up.x * ty, right.y * tx + up.y * ty, right.z * tx + up.z * ty];
      const c1 = (n + 1) % 3, c2 = (n + 2) % 3, F = FACES[K(n, s)], b = { x: p[c1], y: p[c2], vx: v[c1], vy: v[c2] }, imp = roll(b, acc[c1], acc[c2], dt, { segs: F.walls, t: 3 });
      p[c1] = b.x; p[c2] = b.y; v[c1] = b.vx; v[c2] = b.vy; if (imp > 30) E.tick(imp); E.roll(Math.hypot(b.vx, b.vy));
      for (const c of [c1, c2]) { const sg = p[c] < 0 ? -1 : 1, m = Math.abs(p[c]);
        if (BLOCK.has(eKey(K(n, s), K(c, sg)))) { if (m > a - 8) { p[c] = sg * (a - 8); if (v[c] * sg > 0) { if (Math.abs(v[c]) > 30) E.tick(Math.abs(v[c])); v[c] *= -0.3; } } }
        else if (m > a) { from.set(0, 0, 0).setComponent(n, s); to.set(0, 0, 0).setComponent(c, sg); qT.premultiply(tq.setFromUnitVectors(from, to)); p[c] = sg * a; p[n] = s * (a - (m - a)); v[n] = -s * Math.abs(v[c]); v[c] = 0; n = c; s = sg; E.ping(220, 0.12); break; } }
      const d1 = (n + 1) % 3, d2 = (n + 2) % 3, G = FACES[K(n, s)]; for (const h of G.holes) if (Math.hypot(h[0] - p[d1], h[1] - p[d2]) < h[2] - 1) { E.fell(); home(); }
      if (G.exit && Math.hypot(G.exit[0] - p[d1], G.exit[1] - p[d2]) < G.exit[2] - 1) { over = true; ball.visible = false; E.done(); }
      ball.position.set(p[0], p[1], p[2]); ball.position.setComponent(n, s * (a + BR));
    } };
}

// ---------- the oubliette: a ball among balls. there is a bell at the bottom. it does nothing. ----------
const MURMURS = ['mine had AI too.', 'i was building a ball game.', 'mine was personalized.', 'we were pre-revenue.', 'it was going to be a platform.', 'i only wanted to make a toy.', 'did yours have a waitlist?', 'i used to play.', 'everyone made the same one.'];
function oubliette(E) {
  const Rr = 100, N = 44, scene = new THREE.Scene(); scene.background = new THREE.Color(0x000000); scene.environment = E.env; scene.environmentIntensity = 0.22;
  const cam = fitCam(Rr + 8, Rr + 8); scene.add(new THREE.AmbientLight(0xffffff, 0.05)); const lamp = new THREE.PointLight(0xffe2b0, 60000, 0, 2); lamp.position.set(-20, 30, 170); lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); scene.add(lamp);
  const board = new THREE.Group(), r = rng(99); scene.add(board);
  const map = boardTex(Rr, Rr, c => { c.fillStyle = '#4a463f'; c.fillRect(-Rr, -Rr, 2 * Rr, 2 * Rr); for (let y = -Rr; y < Rr; y += 26) for (let x = -Rr - ((y / 26) & 1) * 20; x < Rr; x += 40) { c.fillStyle = `rgba(${r() < 0.5 ? 0 : 255},${r() < 0.5 ? 0 : 255},${r() < 0.5 ? 0 : 255},${0.03 + r() * 0.06})`; c.fillRect(x + 1, y + 1, 38, 24); c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 1.2; c.strokeRect(x, y, 40, 26); }
    for (let i = 0; i < 26; i++) { const x = (r() * 2 - 1) * 80, y = (r() * 2 - 1) * 80; c.strokeStyle = 'rgba(230,225,210,.35)'; c.lineWidth = 0.7; for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(x + k * 2.6, y); c.lineTo(x + k * 2.6 + 0.6, y + 8); c.stroke(); } c.beginPath(); c.moveTo(x - 2, y + 6); c.lineTo(x + 10, y + 2); c.stroke(); }
    ['i used to play', 'what was it for', 'still shipping', 'who is winning'].forEach((s, i) => txt(c, s, (r() * 2 - 1) * 50, -60 + i * 38, 7, 'rgba(230,225,210,.4)', { font: 'Caveat, cursive', w: '500', rot: (r() - 0.5) * 0.5 })); grain(c, Rr, Rr, 13, 2500, 0.08); });
  const base = new THREE.Mesh(new THREE.CircleGeometry(Rr, 96), new THREE.MeshStandardMaterial({ map, roughness: 0.95 })); base.receiveShadow = true; board.add(base);
  const wg = new THREE.CylinderGeometry(Rr, Rr, 90, 64, 1, true); wg.rotateX(Math.PI / 2); const wall = new THREE.Mesh(wg, new THREE.MeshStandardMaterial({ color: 0x3a362f, roughness: 1, side: THREE.BackSide })); wall.position.z = 45; board.add(wall);
  const bg = new THREE.SphereGeometry(10, 28, 14, 0, TAU, 0, Math.PI / 2); bg.rotateX(Math.PI / 2); const bell = new THREE.Mesh(bg, new THREE.MeshStandardMaterial({ color: 0xd9a53a, metalness: 0.9, roughness: 0.25, emissive: 0xffd080, emissiveIntensity: 0 })); bell.castShadow = true; board.add(bell);
  const inst = new THREE.InstancedMesh(new THREE.SphereGeometry(BR, 24, 16), new THREE.MeshStandardMaterial({ color: 0xe2e6ea, metalness: 1, roughness: 0.16 }), N), o = new THREE.Object3D(); inst.castShadow = true; board.add(inst);
  const P = []; while (P.length < N) { const q = polar(20 + r() * 72, r() * TAU); if (P.every(e => Math.hypot(e.x - q.x, e.y - q.y) > 2 * BR + 1)) P.push({ ...q, vx: 0, vy: 0, k: 0.75 + r() * 0.5 }); }
  let cd = 0, rings = 0, glow = 0, next = 3, gone = false;
  return { scene, camera: cam, resize: cam.fit, P, get bx() { return P[0].x / Rr; },
    update(dt) {
      board.rotation.set(E.tilt.y * 0.1, E.tilt.x * 0.1, 0); cd -= dt; glow *= Math.exp(-dt * 2.5); bell.material.emissiveIntensity = glow;
      next -= dt; if (next <= 0 && !gone) { next = 4 + r() * 4; E.toast(MURMURS[(r() * MURMURS.length) | 0], 'ball'); }
      const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n, k = Math.exp(-0.9 * h); let imp = 0, sp = 0;
      for (let s = 0; s < n; s++) {
        for (const a of P) { a.vx = (a.vx + E.tilt.x * A * a.k * h) * k; a.vy = (a.vy + E.tilt.y * A * a.k * h) * k; a.x += a.vx * h; a.y += a.vy * h; }
        for (let i = 0; i < N; i++) { const a = P[i]; for (let j = i + 1; j < N; j++) { const q = P[j]; let dx = q.x - a.x, dy = q.y - a.y; const d = Math.hypot(dx, dy); if (d >= 2 * BR || d < 1e-6) continue; dx /= d; dy /= d; const ov = (2 * BR - d) / 2; a.x -= dx * ov; a.y -= dy * ov; q.x += dx * ov; q.y += dy * ov; const vn = (q.vx - a.vx) * dx + (q.vy - a.vy) * dy; if (vn < 0) { const jm = -0.75 * vn; a.vx -= jm * dx; a.vy -= jm * dy; q.vx += jm * dx; q.vy += jm * dy; if (-vn > imp) imp = -vn; } } }
        for (const a of P) { const q = hitCircle(a, 0, 0, 10 + BR); if (q > 45 && cd <= 0 && !gone) { cd = 0.7; glow = 1; E.bell(rings++); E.toy(); if (E.peel()) { gone = true; E.rise(); } } keepIn(a, { R: Rr }, BR); }
      }
      P.forEach((a, i) => { sp += Math.hypot(a.vx, a.vy); o.position.set(a.x, -a.y, BR); o.updateMatrix(); inst.setMatrixAt(i, o.matrix); }); inst.instanceMatrix.needsUpdate = true;
      if (imp > 70) E.tick(imp * 0.6); E.roll(sp / N);
    } };
}

// name: what the app calls it once the app has a name for things. s: how much product has grown over the toy by this floor.
export const FLOORS = [
  { name: 'Bullseye', s: 0, make: t0 }, { name: 'Maze', s: 0, make: t1 }, { name: 'Rings', s: 0, make: t2 }, { name: 'Pins', s: 0, make: t3, after: 'people would pay for this.' },
  { name: 'Maze II', s: 1, make: t4 }, { name: 'Insert Coin', s: 2, make: t5, after: 'what if it played itself?' }, { name: 'Now With AI', s: 3, make: t6, after: 'huh. this could be a platform.' },
  { name: 'The Pivot', s: 4, make: tWheel }, { name: 'Liquidity', s: 5, make: mercury }, { name: 'The A/B Test', s: 5, make: abTest }, { name: 'Feature Creep', s: 6, make: creep }, { name: 'The Roadmap', s: 6, make: ink }, { name: 'Scale', s: 6, make: scale },
  { name: 'Async', s: 7, make: lag, after: 'can everyone see my screen?' }, { name: 'Stealth Mode', s: 7, make: dark, quiet: true, surf: 'iron' }, { name: 'The Runway', s: 7, make: runway }, { name: 'The Hype Cycle', s: 8, make: hype, after: 'it’s different this time.' }, { name: 'The Spreadsheet', s: 8, make: sheet, surf: 'paper' }, { name: 'The User Journey', s: 8, make: firstPerson },
  { name: 'Vaporware', s: 9, make: shadow }, { name: 'Engagement', s: 9, make: engage, after: 'you stopped. why did you stop.' }, { name: 'The Bubble', s: 9, make: bubble }, { name: 'Personalization', s: 10, make: personal }, { name: 'The Platform', s: 10, make: cube, after: 'you did it. it’s the same app as everyone’s.' },
  { name: 'Ballz', s: 11, make: tApp, end: true, surf: 'plastic', after: 'one more thing.' }, { name: 'The Founder', s: 11, make: founder, end: true, noKpi: true }, { name: 'Oubliette', s: 12, make: oubliette, end: true, surf: 'stone' }
];
