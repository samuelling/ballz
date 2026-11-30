// A third batch of floors.
import * as THREE from 'three';
import { ASSET, BR, TAU, clamp, boardTex, pit, grain, steel, lights, fitCam, wallMesh, roll } from './kit.js';
import { txt, tableOf, frame, HAND } from './floors2.js';

const A = 640;

// ---------- feature creep: an empty board and a short roll to the exit. every few seconds he ships another feature onto it. ----------
export function creep(E) {
  const Rr = 100, scene = new THREE.Scene(); scene.background = new THREE.Color('#d9dde3'); scene.environment = E.env;
  const cam = fitCam(Rr + 13, Rr + 13); lights(scene, Rr, { amb: 0.8, key: 1.7, col: 0xffffff }); tableOf(scene, '#d9dde3');
  const board = new THREE.Group(); scene.add(board);
  const FEAT = [{ n: 'v1.1  onboarding', w: [-40, -100, -40, 30], c: 0x2f7df6 }, { n: 'v1.2  social', w: [0, -30, 0, 100], c: 0xff5fa2 }, { n: 'v1.3  dark mode', w: [40, -100, 40, 30], c: 0x22252b },
    { n: 'v1.4  notifications', h: { x: -20, y: 60, r: 8 } }, { n: 'v1.5  stories', h: { x: 20, y: -58, r: 8 } }, { n: 'v2.0  ✨ AI', p: [{ x: -62, y: -38, r: 4 }, { x: -62, y: 0, r: 6, bell: 9 }, { x: -62, y: 38, r: 4 }] },
    { n: 'v2.1  wallet', w: [-20, -100, -20, -20], c: 0xf2c230 }, { n: 'v2.2  marketplace', w: [20, 20, 20, 100], c: 0x1e9e4a }, { n: 'v3.0  enterprise', h: { x: 60, y: 52, r: 8 } }, { n: 'v3.1  ads', h: { x: -64, y: 64, r: 8 } }];
  const ex = { x: 80, y: 0, r: 10 }, map = boardTex(Rr, Rr, c => { c.fillStyle = '#fbfbfc'; c.fillRect(-Rr, -Rr, 2 * Rr, 2 * Rr); c.strokeStyle = '#e4e7eb'; c.lineWidth = 0.6; c.beginPath(); c.arc(0, 0, 92, 0, TAU); c.stroke();
    txt(c, 'MVP', 0, -6, 26, '#eceef1'); txt(c, 'minimum viable product', 0, 14, 5, '#c9ced6', { w: 'normal' }); pit(c, ex.x, ex.y, ex.r, '#1e9e4a'); });
  const base = new THREE.Mesh(new THREE.CircleGeometry(Rr, 96), new THREE.MeshStandardMaterial({ map, roughness: 0.4 })); base.receiveShadow = true; board.add(base);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(Rr + 3.5, 4.5, 16, 120), new THREE.MeshStandardMaterial({ color: 0xf4f5f7, roughness: 0.3 })); rim.position.z = 2.5; rim.castShadow = true; board.add(rim);
  const black = new THREE.MeshBasicMaterial({ color: 0x050505 }), ringM = new THREE.MeshBasicMaterial({ color: 0xd0202a });
  for (const f of FEAT) { f.g = new THREE.Group(); f.g.visible = false; f.s = 0; board.add(f.g);
    if (f.w) f.g.add(wallMesh([f.w], 8, 3.4, new THREE.MeshStandardMaterial({ color: f.c, roughness: 0.4, metalness: f.c === 0xf2c230 ? 0.9 : 0.1 })));
    if (f.h) { const d = new THREE.Mesh(new THREE.CircleGeometry(f.h.r, 28), black), r = new THREE.Mesh(new THREE.RingGeometry(f.h.r, f.h.r + 1.4, 28), ringM); d.position.set(f.h.x, -f.h.y, 0.15); r.position.copy(d.position); f.g.add(d, r); }
    if (f.p) for (const p of f.p) { const g = new THREE.CylinderGeometry(p.r, p.r, 9, 20); g.rotateX(Math.PI / 2); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: p.bell != null ? 0xd9a53a : 0x8b5cf6, metalness: p.bell != null ? 0.9 : 0.2, roughness: 0.3 })); m.position.set(p.x, -p.y, 4.5); m.castShadow = true; f.g.add(m); } }
  const ball = steel(); board.add(ball);
  const b = { x: -80, y: 0, vx: 0, vy: 0 }, W = { segs: [], t: 3.4, pegs: [], R: Rr, onPeg(p) { if (p.bell != null) { E.bell(p.bell); E.toy(); } } }; let k = 0, next = 1.7, over = false;
  E.label('ship it before he adds anything.'); E.badge('CHANGELOG  v1.0  it rolls');
  return { scene, camera: cam, resize: cam.fit, b, get shipped() { return k; }, shipAll() { next = -99; }, get bx() { return b.x / Rr; },
    update(dt) {
      board.rotation.set(E.tilt.y * 0.09, E.tilt.x * 0.09, 0); for (const f of FEAT) if (f.g.visible && f.s < 1) { f.s = Math.min(1, f.s + dt * 5); f.g.scale.setScalar(0.6 + 0.4 * f.s); }
      if (over) return; next -= dt;
      while (next <= 0 && k < FEAT.length) { const f = FEAT[k]; if (f.h && Math.hypot(f.h.x - b.x, f.h.y - b.y) < 24 && next > -50) { next = 0.4; break; } k++; next += next < -50 ? 0 : 2.3; f.g.visible = true; if (f.w) W.segs.push(f.w); if (f.p) W.pegs.push(...f.p); E.badge('CHANGELOG  ' + f.n); E.ping(988, 0.1); }
      const imp = roll(b, E.tilt.x * A, E.tilt.y * A, dt, W); if (imp > 30) E.tick(imp); E.roll(Math.hypot(b.vx, b.vy)); ball.position.set(b.x, -b.y, BR);
      for (let i = 0; i < k; i++) { const h = FEAT[i].h; if (h && Math.hypot(h.x - b.x, h.y - b.y) < h.r - 1) { E.fell(); b.x = -80; b.y = 0; b.vx = b.vy = 0; } }
      if (Math.hypot(ex.x - b.x, ex.y - b.y) < ex.r - 1) { over = true; ball.visible = false; E.done(); }
    } };
}

// ---------- async: the ball does what you told it most of a second ago. ----------
export function lag(E) {
  const hw = 80, hh = 100, scene = new THREE.Scene(); scene.background = new THREE.Color('#121316'); scene.environment = E.env; scene.environmentIntensity = 0.6;
  const cam = fitCam(hw + 12, hh + 12); lights(scene, hh, { amb: 0.9, key: 1.6, col: 0xffffff }); tableOf(scene, '#121316');
  const board = new THREE.Group(); scene.add(board);
  const walls = [[-80, -35, 30, -35], [-30, 30, 80, 30]], holes = [{ x: 66, y: -3, r: 8 }, { x: -66, y: 62, r: 8 }], ex = { x: 62, y: 82, r: 10 }, names = ['You', 'You (2)', 'Rolly · AI notetaker', 'You · muted', 'You (phone)', 'You'];
  const map = boardTex(hw, hh, c => { c.fillStyle = '#1b1c20'; c.fillRect(-hw, -hh, 2 * hw, 2 * hh);
    names.forEach((n, i) => { const x = -76 + (i % 2) * 78, y = -96 + ((i / 2) | 0) * 60; c.fillStyle = '#2a2d34'; c.beginPath(); c.roundRect(x, y, 74, 56, 5); c.fill(); c.fillStyle = '#3d424c'; c.beginPath(); c.arc(x + 37, y + 22, 10, 0, TAU); c.fill(); c.beginPath(); c.ellipse(x + 37, y + 48, 18, 12, 0, Math.PI, TAU); c.fill(); txt(c, n, x + 4, y + 51, 4.5, '#cfd3da', { w: 'normal', align: 'left' }); });
    c.fillStyle = '#e02828'; c.beginPath(); c.arc(-70, 91, 2.2, 0, TAU); c.fill(); txt(c, 'REC', -60, 91.3, 4.5, '#e02828'); for (const h of holes) pit(c, h.x, h.y, h.r, '#e02828'); pit(c, ex.x, ex.y, ex.r, '#5dff9a'); });
  const base = new THREE.Mesh(new THREE.PlaneGeometry(2 * hw, 2 * hh), new THREE.MeshStandardMaterial({ map, roughness: 0.6 })); base.receiveShadow = true; board.add(base);
  board.add(wallMesh(walls, 7, 3, new THREE.MeshStandardMaterial({ color: 0x4b8bf5, roughness: 0.4 })), frame(hw, hh, 9, new THREE.MeshStandardMaterial({ color: 0x2c2f36, roughness: 0.5 })));
  const ball = steel(); board.add(ball); const now = new THREE.Mesh(new THREE.RingGeometry(2.2, 3.2, 20), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 })); board.add(now);
  const b = { x: -62, y: -80, vx: 0, vy: 0 }, W = { segs: walls, t: 3, hw, hh }, hist = [], st = { delay: 0.85 }; let t = 0, over = false, dx = 0, dy = 0;
  E.label('you’re on a delay. everyone is.'); E.badge('LATENCY  850 ms');
  return { scene, camera: cam, resize: cam.fit, b, st, get bx() { return b.x / hw; },
    update(dt) {
      t += dt; hist.push([t, E.tilt.x, E.tilt.y]); while (hist.length > 1 && hist[1][0] <= t - st.delay) hist.shift(); if (hist[0][0] <= t - st.delay || st.delay === 0) { dx = hist[0][1]; dy = hist[0][2]; }
      board.rotation.set(dy * 0.12, dx * 0.12, 0); now.position.set(b.x + E.tilt.x * 24, -b.y - E.tilt.y * 24, 1); if (over) return;
      const imp = roll(b, dx * A, dy * A, dt, W); if (imp > 30) E.tick(imp); E.roll(Math.hypot(b.vx, b.vy)); ball.position.set(b.x, -b.y, BR);
      for (const h of holes) if (Math.hypot(h.x - b.x, h.y - b.y) < h.r - 1) { E.fell(); b.x = -62; b.y = -80; b.vx = b.vy = 0; }
      if (Math.hypot(ex.x - b.x, ex.y - b.y) < ex.r - 1) { over = true; ball.visible = false; E.done(); }
    } };
}

// ---------- the hype cycle: seen from the side, on a consultant's chart. gravity is down the page. you will need a run-up. ----------
export function hype(E) {
  // the ground is a smooth curve cut into short pieces, so the ball keeps its speed over it: a ramp on the left to swing back up, the peak, the trough (with a gap in it), the slope, the plateau
  const G2 = 420, PUSH = 400, sm = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }, gy = x => x > 344 ? 44 - 64 * sm((x - 344) / 200) : 40 - 110 * sm((-20 - x) / 110) - 150 * Math.exp(-(((x - 185) / 52) ** 2)) + 4 * sm((x - 280) / 38);
  const line = (x0, x1) => { const o = []; for (let x = x0; x <= x1 + 0.01; x += 5) o.push([x, gy(x)]); return o; }, a = [[-136, -150], ...line(-130, 315)], z = [...line(345, 640), [648, -90]];
  const segs = []; for (const p of [a, z]) for (let i = 0; i < p.length - 1; i++) segs.push([p[i][0], p[i][1], p[i + 1][0], p[i + 1][1]]);
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#e9e6df'); scene.environment = E.env; const cam = fitCam(108, 170); lights(scene, 260, { amb: 0.95, key: 1.7, col: 0xffffff });
  const world = new THREE.Group(); world.position.set(-320, -20, 0); scene.add(world); const ex = { x: 600, y: -27, r: 10 }, navy = '#1f2a44';
  const map = boardTex(450, 190, c => { c.translate(-270, 20); c.fillStyle = '#f6f3ec'; c.fillRect(-190, -230, 920, 440);
    c.fillStyle = 'rgba(31,158,140,.12)'; c.beginPath(); c.moveTo(-130, 120); for (const p of [...a.slice(1), ...z.slice(0, -1)]) c.lineTo(p[0], p[1]); c.lineTo(640, 120); c.fill();
    c.strokeStyle = navy; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-150, -160); c.lineTo(-150, 120); c.lineTo(690, 120); c.stroke(); txt(c, 'VISIBILITY', -160, -40, 8, navy, { rot: -Math.PI / 2 }); txt(c, 'run-up', -88, 6, 11, '#c0281c', HAND); txt(c, 'TIME', 330, 132, 8, navy); txt(c, 'The Hype Cycle', 60, -160, 18, navy, { font: 'Georgia, serif' });
    txt(c, 'PEAK OF INFLATED', 185, -140, 7.5, navy); txt(c, 'EXPECTATIONS', 185, -130, 7.5, navy); txt(c, 'TROUGH OF', 331, 66, 7.5, navy); txt(c, 'DISILLUSIONMENT', 331, 76, 7.5, navy); txt(c, 'SLOPE OF ENLIGHTENMENT', 440, -22, 7.5, navy, { rot: -0.4 }); txt(c, 'PLATEAU OF', 590, -62, 7.5, navy); txt(c, 'PRODUCTIVITY', 590, -52, 7.5, navy);
    txt(c, 'you are here', 46, 14, 11, '#c0281c', HAND); txt(c, 'IPO', 600, -4, 7, '#1e9e4a'); c.fillStyle = '#0c0c0c'; c.beginPath(); c.arc(600, -18, 9, 0, Math.PI); c.fill(); }, 2048);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(900, 380), new THREE.MeshStandardMaterial({ map, roughness: 0.9 })); back.position.set(270, 20, -1); back.receiveShadow = true; world.add(back);
  world.add(wallMesh(segs, 14, 3.4, new THREE.MeshStandardMaterial({ color: 0x1f9e8c, roughness: 0.5 })));
  const ball = steel(); world.add(ball); const b = { x: 40, y: 32, vx: 0, vy: 0 }, W = { segs, t: 3.4, damp: 0.22 }; let over = false, peak = false, cx = 40;
  E.label('you’ll need a run-up.');
  return { scene, camera: cam, b, get peak() { return peak; }, get bx() { return 0; }, resize(w, h) { cam.fit(w, h); },
    update(dt) {
      if (!over) { const imp = roll(b, E.tilt.x * PUSH, G2, dt, W); if (imp > 40) E.tick(imp); E.roll(Math.hypot(b.vx, b.vy)); if (b.x > 186 && !peak) { peak = true; E.ping(660, 0.15); }
        if (b.y > 150) { E.fell(); if (peak) { b.x = 192; b.y = -122; } else { b.x = 40; b.y = 33; } b.vx = b.vy = 0; }
        if (Math.hypot(ex.x - b.x, ex.y - b.y) < ex.r - 1) { over = true; ball.visible = false; E.done(); } }
      ball.position.set(b.x, -b.y, BR + 1); cx += (clamp(b.x, -40, 546) - cx) * Math.min(1, dt * 6); cam.position.x = cx - 320; cam.position.y = -(clamp(b.y, -90, 30) + 20) * 0.6;
    } };
}

// ---------- the founder: the board is his face, and his face is yours. the way down is his mouth, when it opens. ----------
export function founder(E) {
  const Rr = 100, S = 257, P = (u, v) => ({ x: (u - 0.5) * S, y: (v - 0.52) * S }), scene = new THREE.Scene(); scene.background = new THREE.Color('#0a0607'); scene.environment = E.env; scene.environmentIntensity = 0.5;
  const cam = fitCam(Rr + 13, Rr + 13); lights(scene, Rr, { amb: 0.85, key: 2, col: 0xffe6d8 }); tableOf(scene, '#0a0607');
  const board = new THREE.Group(); scene.add(board);
  const base = new THREE.Mesh(new THREE.CircleGeometry(Rr, 96), new THREE.MeshStandardMaterial({ color: 0x2a1014, roughness: 0.8 })); base.receiveShadow = true; board.add(base);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(Rr + 3.5, 4.5, 16, 120), new THREE.MeshStandardMaterial({ color: 0xb3202a, metalness: 0.6, roughness: 0.3 })); rim.position.z = 2.5; rim.castShadow = true; board.add(rim);
  const T = new THREE.TextureLoader().load(ASSET + 'face_big.webp'); T.colorSpace = THREE.SRGBColorSpace; T.repeat.set(0.25, 1);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(S, S), new THREE.MeshStandardMaterial({ map: T, transparent: true, roughness: 0.85 })); face.position.set(0, 0.02 * S, 0.2); face.receiveShadow = true; board.add(face);
  const openOf = (h, t) => { const u = (t / h.p + h.ph) % 1; return u < h.open ? clamp(Math.min(u, h.open - u) / 0.05, 0, 1) : 0; }, black = new THREE.MeshBasicMaterial({ color: 0x000000 }), red = new THREE.MeshBasicMaterial({ color: 0xc8202c });
  const eyes = [{ ...P(0.38, 0.465), ph: 0 }, { ...P(0.616, 0.466), ph: 0.5 }].map(e => { Object.assign(e, { r: 8.8, p: 5.6, open: 0.4 });
    const g = new THREE.SphereGeometry(e.r, 24, 12, 0, TAU, 0, Math.PI / 2); g.rotateX(Math.PI / 2); g.scale(1, 1, 0.5); e.ball = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xf6f1e6, roughness: 0.25 })); e.ball.position.set(e.x, -e.y, 0.2);
    e.pupil = new THREE.Mesh(new THREE.CircleGeometry(3.2, 20), black); e.hole = new THREE.Mesh(new THREE.CircleGeometry(e.r, 28), black); e.hole.position.set(e.x, -e.y, 0.5); e.ring = new THREE.Mesh(new THREE.RingGeometry(e.r, e.r + 1.3, 28), red); e.ring.position.copy(e.hole.position); board.add(e.ball, e.pupil, e.hole, e.ring); return e; });
  const tears = [P(0.352, 0.575), P(0.338, 0.655), P(0.648, 0.575), P(0.664, 0.655)].map(q => { const m = new THREE.Mesh(new THREE.CircleGeometry(5, 20), black); m.position.set(q.x, -q.y, 0.45); board.add(m); return { ...q, r: 5 }; });
  const nose = { ...P(0.492, 0.56), r: 11.5 }, ng = new THREE.SphereGeometry(nose.r, 28, 16, 0, TAU, 0, Math.PI / 2); ng.rotateX(Math.PI / 2); const nm = new THREE.Mesh(ng, new THREE.MeshStandardMaterial({ color: 0xd3202c, roughness: 0.2, emissive: 0xff2030, emissiveIntensity: 0 })); nm.position.set(nose.x, -nose.y, 0.2); nm.castShadow = true; board.add(nm);
  const ex = { ...P(0.492, 0.77), r: 12.3, p: 6.5, open: 0.42, ph: 0.55 }, maw = new THREE.Mesh(new THREE.CircleGeometry(ex.r, 28), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0 })); maw.position.set(ex.x, -ex.y, 0.5); board.add(maw);
  const ball = steel(); board.add(ball); const b = { x: 0, y: -68, vx: 0, vy: 0 }, W = { segs: [], pegs: [nose], R: Rr, onPeg() { E.honk(); E.toy(); glow = 1; } }; let t = 0, over = false, glow = 0, was = 0;
  E.label('let’s get some face time.');
  return { scene, camera: cam, resize: cam.fit, b, ex, mouth: () => openOf(ex, t), get bx() { return b.x / Rr; },
    update(dt) {
      t += dt; board.rotation.set(E.tilt.y * 0.09, E.tilt.x * 0.09, 0); glow *= Math.exp(-dt * 4); nm.material.emissiveIntensity = glow; nm.scale.setScalar(1 + glow * 0.15);
      const o = openOf(ex, t); T.offset.x = Math.round(o * 3) * 0.25; maw.material.opacity = clamp((o - 0.5) * 4, 0, 1); if (was > 0.5 && o <= 0.5) E.tick(420); was = o;
      for (const e of eyes) { const q = openOf(e, t), dx = b.x - e.x, dy = b.y - e.y, d = Math.hypot(dx, dy) || 1, k = Math.min(4.2, d * 0.1); e.o = q; e.ball.visible = e.pupil.visible = q < 0.5; e.hole.visible = e.ring.visible = q >= 0.5; e.pupil.position.set(e.x + dx / d * k, -(e.y + dy / d * k), 4.6); }
      if (over) return; const imp = roll(b, E.tilt.x * A + b.x / Rr * A * 0.1, E.tilt.y * A + b.y / Rr * A * 0.1, dt, W); if (imp > 30) E.tick(imp); E.roll(Math.hypot(b.vx, b.vy)); ball.position.set(b.x, -b.y, BR);
      let fell = tears.some(q => Math.hypot(q.x - b.x, q.y - b.y) < q.r - 1) || eyes.some(e => e.o > 0.6 && Math.hypot(e.x - b.x, e.y - b.y) < e.r - 1); if (fell) { E.fell(); b.x = 0; b.y = -68; b.vx = b.vy = 0; }
      if (o > 0.6 && Math.hypot(ex.x - b.x, ex.y - b.y) < ex.r - 1) { over = true; ball.visible = false; E.done(); }
    } };
}
