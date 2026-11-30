// More floors. Same rule as the first batch: each one takes the engine, returns a scene, and changes what tilting means.
import * as THREE from 'three';
import { BR, TAU, clamp, lerp, rng, tex, boardTex, pit, grain, steel, lights, fitCam, wallMesh, roll, ringSegs, polar } from './kit.js';

const A = 640;
export const txt = (c, s, x, y, size, col, o = {}) => { c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); c.font = `${o.w || 'bold'} ${size}px ${o.font || 'Arial, sans-serif'}`; c.textAlign = o.align || 'center'; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(s, 0, 0); c.restore(); };
export const tableOf = (scene, col, z = -17) => { const t = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.MeshStandardMaterial({ color: col, roughness: 1 })); t.position.z = z; t.receiveShadow = true; scene.add(t); };
export const frame = (hw, hh, h, mat) => wallMesh([[-hw - 3, -hh - 3, hw + 3, -hh - 3], [-hw - 3, hh + 3, hw + 3, hh + 3], [-hw - 3, -hh - 3, -hw - 3, hh + 3], [hw + 3, -hh - 3, hw + 3, hh + 3]], h, 6, mat);
export const HAND = { font: 'Caveat, "Bradley Hand", cursive', w: '500' };

// ---------- the A/B test: two balls. the right one does everything backwards, sideways. both have to get home. ----------
export function abTest(E) {
  const hw = 90, hh = 100, scene = new THREE.Scene(); scene.background = new THREE.Color('#dfe4ea'); scene.environment = E.env;
  const cam = fitCam(hw + 12, hh + 12); lights(scene, hh, { amb: 0.7, key: 1.3, col: 0xffffff }); tableOf(scene, '#dfe4ea');
  const board = new THREE.Group(); scene.add(board);
  const walls = [[0, -hh, 0, hh], [-90, -30, -30, -30], [-60, 30, 0, 30], [0, -30, 60, -30], [30, 30, 90, 30]];
  const T = [{ x: -45, y: -85, cup: { x: -45, y: 91, r: 9 }, trap: { x: -66, y: 62, r: 7 }, k: 1, col: 0x2f7df6 }, { x: 45, y: -85, cup: { x: 20, y: 91, r: 9 }, trap: { x: 45, y: -58, r: 7 }, k: -1, col: 0xff7a1a }];
  const map = boardTex(hw, hh, c => { c.fillStyle = '#bcd4ff'; c.fillRect(-hw, -hh, hw, 2 * hh); c.fillStyle = '#ffd2b0'; c.fillRect(0, -hh, hw, 2 * hh);
    txt(c, 'A', -45, 0, 120, 'rgba(47,125,246,.3)'); txt(c, 'B', 45, 0, 120, 'rgba(255,122,26,.32)'); txt(c, 'control', -45, -94, 5.5, '#2f5fb0', { w: 'normal' }); txt(c, 'variant (mirrored)', 45, -94, 5.5, '#b85a12', { w: 'normal' });
    txt(c, 'conv. 2.1%', -45, 60, 5, '#2f5fb0', { w: 'normal' }); txt(c, 'conv. 2.1%', 60, 60, 5, '#b85a12', { w: 'normal' });
    for (const t of T) { pit(c, t.trap.x, t.trap.y, t.trap.r); pit(c, t.cup.x, t.cup.y, t.cup.r, '#' + t.col.toString(16).padStart(6, '0')); } });
  const base = new THREE.Mesh(new THREE.PlaneGeometry(2 * hw, 2 * hh), new THREE.MeshStandardMaterial({ map, roughness: 0.6 })); base.receiveShadow = true; board.add(base);
  board.add(wallMesh(walls, 6, 3, new THREE.MeshStandardMaterial({ color: 0x3b4658, roughness: 0.5 })), frame(hw, hh, 8, new THREE.MeshStandardMaterial({ color: 0xb9c3cf, roughness: 0.5 })));
  for (const t of T) { t.b = { x: t.x, y: t.y, vx: 0, vy: 0 }; t.m = steel(BR, { color: t.col, roughness: 0.22 }); board.add(t.m); }
  const W = { segs: walls, t: 3, hw, hh }; let over = false;
  E.label('one of them is mirrored.');
  return { scene, camera: cam, resize: cam.fit, T, get bx() { return 0; },
    update(dt) {
      board.rotation.set(E.tilt.y * 0.09, E.tilt.x * 0.09, 0); if (over) return; let sp = 0;
      for (const t of T) { const b = t.b; if (t.got) { t.m.position.set(t.cup.x, -t.cup.y, BR - 4); continue; }
        const imp = roll(b, E.tilt.x * A * t.k, E.tilt.y * A, dt, W); if (imp > 30) E.tick(imp); sp = Math.max(sp, Math.hypot(b.vx, b.vy)); t.m.position.set(b.x, -b.y, BR);
        if (Math.hypot(t.trap.x - b.x, t.trap.y - b.y) < t.trap.r - 1) { E.fell(); b.x = t.x; b.y = t.y; b.vx = b.vy = 0; }
        if (Math.hypot(t.cup.x - b.x, t.cup.y - b.y) < t.cup.r - 1) { t.got = true; E.bell(t.k > 0 ? 2 : 5); } }
      E.roll(sp); if (T[0].got && T[1].got) { over = true; E.done(); }
    } };
}

// ---------- scale: the ball grows with every user it eats. small fits through the gate; only big can cross the moat. ----------
export function scale(E) {
  const hw = 85, hh = 110, scene = new THREE.Scene(); scene.background = new THREE.Color('#c9a492'); scene.environment = E.env; scene.environmentIntensity = 0.5;
  const cam = fitCam(hw + 12, hh + 12); lights(scene, hh, { amb: 1, key: 2.4, col: 0xfff2e0 }); tableOf(scene, '#c9a492');
  const board = new THREE.Group(), r0 = rng(31); scene.add(board);
  const walls = [[-85, -50, -8, -50], [8, -50, 85, -50]], pad = { x: -68, y: -72, r: 10 }, ex = { x: 0, y: 86, r: 14 }, moat = Array.from({ length: 10 }, (_, i) => ({ x: -76.5 + 17 * i, y: 42, r: 8.5 }));
  const dots = [[0, -88], [58, -82], [-60, -25], [-25, 5], [20, -20], [60, 10], [0, 22], [-55, 24]].map(([x, y]) => ({ x, y }));
  const map = boardTex(hw, hh, c => { c.fillStyle = '#e9b9a0'; c.fillRect(-hw, -hh, 2 * hw, 2 * hh);
    for (let i = 0; i < 60; i++) { const x = (r0() * 2 - 1) * hw, y = (r0() * 2 - 1) * hh, rr = 8 + r0() * 22, g = c.createRadialGradient(x, y, 0, x, y, rr), d = r0() < 0.5 ? '0,0,0' : '255,255,255'; g.addColorStop(0, `rgba(${d},.07)`); g.addColorStop(1, `rgba(${d},0)`); c.fillStyle = g; c.fillRect(x - rr, y - rr, 2 * rr, 2 * rr); }
    for (let i = 0; i < 14; i++) { const x = (r0() * 2 - 1) * hw, y = (r0() * 2 - 1) * hh; c.save(); c.translate(x, y); c.rotate(r0() * 6); c.scale(1, 1.4); c.strokeStyle = 'rgba(90,40,20,.12)'; c.lineWidth = 0.5; for (let q = 1.5; q < 8; q += 1.3) { c.beginPath(); c.arc(0, q * 0.3, q, 3.3, 6.1); c.stroke(); } c.restore(); }
    c.beginPath(); c.arc(pad.x, pad.y, pad.r, 0, TAU); c.fillStyle = '#b3202a'; c.fill(); txt(c, 'LAYOFFS', pad.x, pad.y, 3.6, '#fff'); txt(c, 'too big to fit?', pad.x + 4, pad.y + 15, 7, 'rgba(90,40,20,.7)', HAND);
    txt(c, 'users', 30, -8, 9, 'rgba(90,40,20,.55)', HAND); txt(c, 'the moat', 0, 58, 9, 'rgba(90,40,20,.6)', HAND); for (const h of moat) pit(c, h.x, h.y, h.r); pit(c, ex.x, ex.y, ex.r, '#4f8a3c'); });
  const base = new THREE.Mesh(new THREE.PlaneGeometry(2 * hw, 2 * hh), new THREE.MeshStandardMaterial({ map, roughness: 0.95 })); base.receiveShadow = true; board.add(base);
  board.add(wallMesh(walls, 10, 3, new THREE.MeshStandardMaterial({ color: 0x5b8fb0, roughness: 0.9 })), frame(hw, hh, 11, new THREE.MeshStandardMaterial({ color: 0x4f7896, roughness: 0.9 })));
  const cols = [0xf2c94c, 0x6fcf97, 0xbb6bd9, 0x56ccf2, 0xeb5757, 0xf2994a]; dots.forEach((d, i) => { d.m = new THREE.Mesh(new THREE.SphereGeometry(3, 16, 10), new THREE.MeshStandardMaterial({ color: cols[i % cols.length], roughness: 0.9 })); d.m.position.set(d.x, -d.y, 3); d.m.castShadow = true; board.add(d.m); });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(BR, 32, 20), new THREE.MeshStandardMaterial({ color: 0xe8632c, roughness: 0.85 })); ball.castShadow = true; board.add(ball);
  const b = { x: -30, y: -95, vx: 0, vy: 0 }, W = { segs: walls, t: 3, hw, hh, r: BR }; let n = 0, over = false, told = false;
  const reset = home => { n = 0; W.r = BR; for (const d of dots) { d.got = false; d.m.visible = true; } if (home) { b.x = -30; b.y = -95; b.vx = b.vy = 0; } };
  return { scene, camera: cam, resize: cam.fit, b, get r() { return W.r; }, get bx() { return b.x / hw; },
    update(dt) {
      board.rotation.set(E.tilt.y * 0.09, E.tilt.x * 0.09, 0); if (over) return;
      const imp = roll(b, E.tilt.x * A, E.tilt.y * A, dt, W); if (imp > 30) E.tick(imp); E.roll(Math.hypot(b.vx, b.vy)); ball.position.set(b.x, -b.y, W.r); ball.scale.setScalar(W.r / BR);
      for (const d of dots) if (!d.got && Math.hypot(d.x - b.x, d.y - b.y) < W.r + 3) { d.got = true; d.m.visible = false; n++; W.r = BR + 1.2 * n; E.ping(420 + n * 60, 0.14); if (b.y < -50 && W.r > 6.4 && !told) { told = true; E.label('premature scaling.'); } }
      if (n && Math.hypot(pad.x - b.x, pad.y - b.y) < pad.r) { reset(false); E.tick(200); }
      if (W.r < 9.8) for (const h of moat) if (Math.hypot(h.x - b.x, h.y - b.y) < h.r - 1) { E.fell(); reset(true); }
      if (Math.hypot(ex.x - b.x, ex.y - b.y) < ex.r - 1) { over = true; ball.visible = false; E.done(); }
    } };
}

// ---------- the runway: money running out, seen from behind the ball. steer. brake, or you overshoot the exit. ----------
export function runway(E) {
  const hw = 36, LEN = 1400, scene = new THREE.Scene(); scene.background = new THREE.Color(0x05070d); scene.fog = new THREE.Fog(0x05070d, 140, 560); scene.environment = E.env; scene.environmentIntensity = 0.35;
  const cam = new THREE.PerspectiveCamera(66, 1, 1, 1600); cam.up.set(0, 0, 1);
  scene.add(new THREE.HemisphereLight(0xaab8ff, 0x101018, 0.9)); const moon = new THREE.DirectionalLight(0xcfd8ff, 1.2); moon.position.set(-80, -60, 200); scene.add(moon);
  const r = rng(18), rows = [], pits = [], bars = [], ex = { x: 0, y: LEN - 40, r: 20 };
  for (let y = 170; y < LEN - 130; y += 105) { const k = (r() * 4) | 0;
    if (k === 0) { const x = (r() * 2 - 1) * 20; pits.push({ x, y, r: 10 }); rows.push({ y, lane: x > 0 ? x - 22 : x + 22 }); }
    else if (k === 1) { bars.push([-hw, y, 4, y]); rows.push({ y, lane: 21 }); } else if (k === 2) { bars.push([-4, y, hw, y]); rows.push({ y, lane: -21 }); }
    else { pits.push({ x: -19, y, r: 8.5 }, { x: 19, y, r: 8.5 }); rows.push({ y, lane: 0 }); } }
  const py = y => LEN / 2 - y, map = boardTex(hw, LEN / 2, c => { c.fillStyle = '#15171c'; c.fillRect(-hw, -LEN / 2, 2 * hw, LEN); grain(c, hw, LEN / 2, 19, 5000, 0.05);
    c.fillStyle = '#e8e8e8'; c.fillRect(-hw + 2, -LEN / 2, 1.5, LEN); c.fillRect(hw - 3.5, -LEN / 2, 1.5, LEN); for (let y = 40; y < LEN - 80; y += 40) c.fillRect(-0.9, py(y) - 9, 1.8, 18);
    for (let i = 0; i < 8; i++) c.fillRect(-hw + 6 + i * 8.2, py(30), 5, 22);
    [[18, 60], [12, 480], [6, 900], [1, 1240]].forEach(([m, y]) => { txt(c, m + ' MO', 0, py(y), 13, '#f2c230'); txt(c, m > 1 ? 'of runway' : 'default alive?', 0, py(y) + 11, 5, '#f2c230', { w: 'normal' }); });
    for (const p of pits) { pit(c, p.x, py(p.y), p.r, '#b3202a'); } pit(c, ex.x, py(ex.y), ex.r, '#5dff9a'); txt(c, 'EXIT', 0, py(ex.y) + 30, 10, '#5dff9a'); }, 4096);
  const strip = new THREE.Mesh(new THREE.PlaneGeometry(2 * hw, LEN), new THREE.MeshStandardMaterial({ map, roughness: 0.85 })); strip.position.y = LEN / 2; scene.add(strip);
  const nl = Math.floor(LEN / 35), lamps = new THREE.InstancedMesh(new THREE.SphereGeometry(1.1, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff3c4, fog: false }), nl * 2), o = new THREE.Object3D();
  for (let i = 0; i < nl * 2; i++) { o.position.set(i & 1 ? hw + 2 : -hw - 2, (i >> 1) * 35 + 10, 1.5); o.updateMatrix(); lamps.setMatrixAt(i, o.matrix); } scene.add(lamps);
  const bm = new THREE.MeshStandardMaterial({ color: 0xd8262c, emissive: 0x7a0a0c, roughness: 0.5 }); for (const s of bars) { const m = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(s[2] - s[0]), 3, 8), bm); m.position.set((s[0] + s[2]) / 2, s[1], 4); scene.add(m); }
  const ball = steel(); scene.add(ball);
  const b = { x: 0, y: 20, vx: 0, vy: 0 }, W = { segs: bars, t: 3, damp: 0.85 }; let over = false, hold = 0, mo = -1;
  const fall = () => { E.fell(); const j = Math.floor((Math.min(b.y, LEN - 60) - 12.5) / 315), cp = j < 1 ? 20 : 12.5 + 315 * j; b.x = 0; b.y = cp; b.vx = b.vy = 0; hold = 0.5; };
  E.label('tip away to burn faster. tip back to brake.');
  return { scene, camera: cam, b, rows, LEN, get bx() { return b.x / hw; },
    resize(w, h) { cam.aspect = w / h; cam.fov = cam.aspect < 1 ? 72 : 55; cam.updateProjectionMatrix(); },
    update(dt) {
      if (!over) { hold -= dt; if (hold <= 0) { const imp = roll(b, E.tilt.x * A * 0.9, 150 - E.tilt.y * 230, dt, W); if (imp > 30) E.tick(imp); }
        E.roll(Math.hypot(b.vx, b.vy)); const m = Math.max(0, Math.ceil(18 * (1 - b.y / (LEN - 40)))); if (m !== mo) { mo = m; E.badge(`RUNWAY: ${m} MONTHS`); }
        if (Math.abs(b.x) > hw + 2 || b.y > LEN + 6 || b.y < -6) fall(); else if (Math.hypot(ex.x - b.x, ex.y - b.y) < ex.r - 1) { over = true; ball.visible = false; E.done(); } else for (const p of pits) if (Math.hypot(p.x - b.x, p.y - b.y) < p.r - 1) { fall(); break; } }
      ball.position.set(b.x, b.y, BR); cam.position.set(b.x * 0.7, b.y - 64, 31); cam.lookAt(b.x * 0.85, b.y + 70, 0);
    } };
}

// ---------- the spreadsheet: no rolling. tilt, and the ball slides until something stops it. ----------
const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];
function makeSheet() {
  const C = 7, Rw = 9, N = C * Rw, slide = (blk, ex, i, d) => { let x = i % C, y = (i / C) | 0, n = 0; for (;;) { const nx = x + DX[d], ny = y + DY[d]; if (nx < 0 || ny < 0 || nx >= C || ny >= Rw || blk[ny * C + nx]) break; x = nx; y = ny; n++; if (y * C + x === ex) break; } return n ? y * C + x : -1; };
  for (let seed = 1; seed < 600; seed++) {
    const r = rng(seed * 7 + 3), blk = new Uint8Array(N); for (let i = 0; i < N; i++) blk[i] = r() < 0.17 ? 1 : 0; const ex = N - 1 - ((r() * 20) | 0); blk[0] = blk[ex] = 0;
    const from = new Int16Array(N).fill(-2), by = new Int8Array(N), q = [0]; from[0] = -1; let found = false;
    while (q.length && !found) { const i = q.shift(); for (let d = 0; d < 4; d++) { const j = slide(blk, ex, i, d); if (j < 0 || from[j] !== -2) continue; from[j] = i; by[j] = d; if (j === ex) { found = true; break; } q.push(j); } }
    if (!found) continue; const sol = []; for (let i = ex; from[i] >= 0; i = from[i]) sol.unshift(by[i]); if (sol.length >= 7 && sol.length <= 11) return { C, Rw, blk, ex, sol, slide: (i, d) => slide(blk, ex, i, d) };
  }
}
const SHEET = makeSheet(), WORDS = ['$0', 'TBD', 'synergy', '10x', 'Q4', '#N/A', 'KPI', '=SUM()', 'pivot', '???', 'ARR', '#REF!'];
export function sheet(E) {
  const { C, Rw, blk, ex } = SHEET, cs = 22, hw = 85, hh = 108, gx = -71, gy = -92, cx = i => gx + (i % C + 0.5) * cs, cy = i => gy + (((i / C) | 0) + 0.5) * cs, r = rng(5);
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#217346'); scene.environment = E.env; const cam = fitCam(hw + 9, hh + 9); lights(scene, hh, { amb: 1.25, key: 1.6, col: 0xffffff }); tableOf(scene, '#217346');
  const board = new THREE.Group(); scene.add(board);
  const map = boardTex(hw, hh, c => { c.fillStyle = '#fff'; c.fillRect(-hw, -hh, 2 * hw, 2 * hh); c.fillStyle = '#f0f0f0'; c.fillRect(-hw, -hh, 2 * hw, 16); c.fillRect(-hw, -hh, 14, 2 * hh);
    for (let i = 0; i < C; i++) txt(c, 'ABCDEFG'[i], gx + (i + 0.5) * cs, gy - 8, 7, '#555', { w: 'normal' }); for (let j = 0; j < Rw; j++) txt(c, String(j + 1), gx - 7, gy + (j + 0.5) * cs, 7, '#555', { w: 'normal' });
    for (let i = 0; i < C * Rw; i++) { const x = cx(i), y = cy(i); if (i === ex) { c.fillStyle = '#c6efce'; c.fillRect(x - cs / 2, y - cs / 2, cs, cs); pit(c, x, y, 8); txt(c, 'EXIT', x, y - 8.2, 4, '#006100'); } else if (!blk[i] && i && r() < 0.45) { const w = WORDS[(r() * WORDS.length) | 0]; txt(c, w, x, y, 5, w[0] === '#' ? '#c00000' : '#888', { w: 'normal' }); } }
    c.strokeStyle = '#d4d4d4'; c.lineWidth = 0.5; for (let i = 0; i <= C; i++) { c.beginPath(); c.moveTo(gx + i * cs, -hh); c.lineTo(gx + i * cs, hh); c.stroke(); } for (let j = 0; j <= Rw; j++) { c.beginPath(); c.moveTo(-hw, gy + j * cs); c.lineTo(hw, gy + j * cs); c.stroke(); } });
  const base = new THREE.Mesh(new THREE.PlaneGeometry(2 * hw, 2 * hh), new THREE.MeshStandardMaterial({ map, roughness: 0.7 })); base.receiveShadow = true; board.add(base);
  const cells = []; for (let i = 0; i < C * Rw; i++) if (blk[i]) cells.push(i); const bx = new THREE.InstancedMesh(new THREE.BoxGeometry(cs - 1, cs - 1, 7), new THREE.MeshStandardMaterial({ color: 0x9aa7b5, roughness: 0.6 }), cells.length), o = new THREE.Object3D();
  cells.forEach((i, k) => { o.position.set(cx(i), -cy(i), 3.5); o.updateMatrix(); bx.setMatrixAt(k, o.matrix); }); bx.castShadow = bx.receiveShadow = true; board.add(bx);
  const sel = new THREE.Group(), gm = new THREE.MeshBasicMaterial({ color: 0x107c41 }); [[0, cs / 2, cs + 1.6, 1.6], [0, -cs / 2, cs + 1.6, 1.6], [cs / 2, 0, 1.6, cs + 1.6], [-cs / 2, 0, 1.6, cs + 1.6]].forEach(([x, y, w, h]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.6), gm); m.position.set(x, y, 0.4); sel.add(m); }); board.add(sel);
  const ball = steel(); board.add(ball); let at = 0, to = -1, u = 0, over = false; const pos = { x: cx(0), y: cy(0) }, name = i => 'ABCDEFG'[i % C] + (((i / C) | 0) + 1);
  E.badge('fx  =ROLL(A1)'); E.label('it slides until something stops it.');
  return { scene, camera: cam, resize: cam.fit, get at() { return at; }, get idle() { return to < 0; }, sol: SHEET.sol, get bx() { return pos.x / hw; },
    update(dt) {
      board.rotation.set(E.tilt.y * 0.06, E.tilt.x * 0.06, 0); if (over) return;
      if (to < 0) { const ax = Math.abs(E.tilt.x), ay = Math.abs(E.tilt.y), m = Math.max(ax, ay); if (m > 0.42 && m > 1.4 * Math.min(ax, ay)) { const d = ax > ay ? (E.tilt.x > 0 ? 0 : 2) : (E.tilt.y > 0 ? 1 : 3), j = SHEET.slide(at, d); if (j >= 0) { to = j; u = 0; } } E.roll(0); }
      else { const L = Math.hypot(cx(to) - cx(at), cy(to) - cy(at)); u = Math.min(1, u + dt * 520 / L); pos.x = lerp(cx(at), cx(to), u); pos.y = lerp(cy(at), cy(to), u); E.roll(u < 1 ? 380 : 0);
        if (u >= 1) { at = to; to = -1; E.tick(260); E.badge(`fx  =ROLL(${name(at)})`); if (at === ex) { over = true; ball.visible = false; E.done(); } } }
      ball.position.set(pos.x, -pos.y, BR); sel.position.set(cx(to < 0 ? at : to), -cy(to < 0 ? at : to), 0);
    } };
}

// ---------- vaporware: the product does not exist yet. tilt moves the lamp, and you steer the shadow of the idea. ----------
export function shadow(E) {
  const Rr = 95, hb = 55, scene = new THREE.Scene(); scene.background = new THREE.Color('#c9ccd1'); scene.environment = E.env; scene.environmentIntensity = 0.1;
  const cam = fitCam(Rr + 12, Rr + 12); scene.add(new THREE.HemisphereLight(0xffffff, 0xd0d0d0, 0.4)); tableOf(scene, '#c9ccd1');
  const sun = new THREE.DirectionalLight(0xffffff, 3.2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = sc.bottom = -210; sc.right = sc.top = 210; sc.near = 1; sc.far = 900; sun.shadow.bias = -0.001; scene.add(sun, sun.target);
  const walls = [...ringSegs(30, 0.6, 22), ...ringSegs(54, 3.4, 22), ...ringSegs(78, 1.9, 22)], traps = [polar(42, 2.4), polar(66, 2.6), polar(86, 3.6)].map(p => ({ ...p, r: 8 })), ex = { ...polar(86, 5.2), r: 8.5 }, r = rng(44);
  const map = boardTex(Rr, Rr, c => { c.fillStyle = '#fbfbf8'; c.fillRect(-Rr, -Rr, 2 * Rr, 2 * Rr); for (let i = 0; i < 12; i++) { const x = (r() * 2 - 1) * 70, y = (r() * 2 - 1) * 70, g = c.createRadialGradient(x, y, 0, x, y, 30); g.addColorStop(0, 'rgba(60,80,140,.05)'); g.addColorStop(1, 'rgba(60,80,140,0)'); c.fillStyle = g; c.fillRect(x - 30, y - 30, 60, 60); }
    const ink = 'rgba(29,59,143,.55)'; txt(c, 'vision', -40, -66, 12, ink, { ...HAND, rot: -0.15 }); txt(c, 'TAM = everyone', 44, 66, 8, ink, { ...HAND, rot: 0.1 }); txt(c, 'ships Q3 (Q4?)', -44, 70, 8, ink, { ...HAND, rot: -0.08 });
    c.strokeStyle = ink; c.lineWidth = 1; c.lineCap = 'round'; c.beginPath(); c.moveTo(30, -58); c.lineTo(46, -60); c.lineTo(56, -64); c.lineTo(64, -84); c.stroke(); c.beginPath(); c.moveTo(28, -56); c.lineTo(28, -86); c.moveTo(28, -56); c.lineTo(68, -56); c.stroke();
    for (const t of traps) { c.strokeStyle = '#d0202a'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(t.x - 6, t.y - 6); c.lineTo(t.x + 6, t.y + 6); c.moveTo(t.x + 6, t.y - 6); c.lineTo(t.x - 6, t.y + 6); c.stroke(); }
    c.strokeStyle = '#1e9e4a'; c.lineWidth = 2; c.beginPath(); c.arc(ex.x, ex.y, ex.r, 0.2, TAU + 0.5); c.stroke(); txt(c, 'launch', ex.x - 3, ex.y - 13, 8, '#1e9e4a', HAND); });
  const base = new THREE.Mesh(new THREE.CircleGeometry(Rr, 96), new THREE.MeshStandardMaterial({ map, roughness: 0.35 })); base.receiveShadow = true; scene.add(base);
  const wm = wallMesh(walls, 0.6, 2.4, new THREE.MeshBasicMaterial({ color: 0x1d3b8f })); wm.castShadow = false; scene.add(wm);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(Rr + 3, 3.5, 12, 96), new THREE.MeshStandardMaterial({ color: 0xb8bcc2, metalness: 0.9, roughness: 0.3 })); rim.position.z = 2; scene.add(rim);
  const ghost = new THREE.Mesh(new THREE.SphereGeometry(9, 32, 20), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.3, roughness: 0.05, metalness: 0.4 })); ghost.position.z = hb; ghost.castShadow = true; scene.add(ghost);
  const dot = new THREE.Mesh(new THREE.CircleGeometry(2, 16), new THREE.MeshBasicMaterial({ color: 0x000000 })); dot.position.z = 0.25; scene.add(dot);
  const s = { x: 0, y: 0, vx: 0, vy: 0 }, W = { segs: walls, t: 2.4, r: 4, R: Rr - 2, damp: 0 }; let over = false, t = 0;
  E.label('it doesn’t exist yet. steer its shadow.');
  return { scene, camera: cam, resize: cam.fit, b: s, get bx() { return s.x / Rr; },
    update(dt) {
      t += dt; ghost.position.z = hb + Math.sin(t * 1.3) * 1.5; if (!over) { let tx = E.tilt.x * 105, ty = E.tilt.y * 105; const m = Math.hypot(tx, ty); if (m > 90) { tx *= 90 / m; ty *= 90 / m; }
        const px = s.x, py = s.y; s.vx = (tx - s.x) * 8; s.vy = (ty - s.y) * 8; roll(s, 0, 0, dt, W); E.roll(Math.hypot(s.x - px, s.y - py) / Math.max(dt, 1e-3) * 0.5); s.vx = s.vy = 0;
        for (const q of traps) if (Math.hypot(q.x - s.x, q.y - s.y) < q.r - 1) { E.fell(); s.x = s.y = 0; }
        if (Math.hypot(ex.x - s.x, ex.y - s.y) < ex.r - 1) { over = true; E.done(); } }
      dot.position.set(s.x, -s.y, 0.25); sun.target.position.set(s.x, -s.y, 0); const k = 320 / Math.hypot(s.x, s.y, hb); sun.position.set(s.x - s.x * k, -s.y + s.y * k, hb * k);
    } };
}

// ---------- the bubble: you are inside it. the floor curves up and over, and the way out is on the far side, overhead. ----------
export function bubble(E) {
  const Rs = 85, Rb = Rs - BR, D = Math.PI / 180, V = THREE.Vector3, scene = new THREE.Scene(); scene.environment = E.env;
  const cam = new THREE.PerspectiveCamera(66, 1, 1, 600); scene.add(new THREE.HemisphereLight(0xffffff, 0xe6d8ff, 1.7));
  const at = (th, ph, r = Rb) => new V(Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph), -Math.cos(th)).multiplyScalar(r), rr = rng(71);
  const skin = tex(1024, 512, c => { const g = c.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#ffd1ec'); g.addColorStop(0.35, '#c9f0ff'); g.addColorStop(0.7, '#e3d4ff'); g.addColorStop(1, '#fff2c9'); c.fillStyle = g; c.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 9; i++) { c.strokeStyle = `hsla(${(i * 47) % 360},90%,70%,.22)`; c.lineWidth = 14 + rr() * 30; c.beginPath(); for (let x = 0; x <= 1024; x += 16) c.lineTo(x, 60 + i * 48 + Math.sin(x * 0.012 + i) * 34 + Math.sin(x * 0.031 + i * 2) * 12); c.stroke(); }
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1; for (let x = 0; x < 1024; x += 64) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 512); c.stroke(); } for (let y = 64; y < 512; y += 64) { c.beginPath(); c.moveTo(0, y); c.lineTo(1024, y); c.stroke(); }
    for (let i = 0; i < 26; i++) txt(c, ['$1B', '$10B', '$40B', '∞', '100×', 'pre-revenue'][(rr() * 6) | 0], rr() * 1024, 70 + rr() * 370, 14 + rr() * 16, 'rgba(255,255,255,.6)'); });
  skin.wrapS = THREE.RepeatWrapping; skin.repeat.x = -1;
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(Rs, 64, 40), new THREE.MeshBasicMaterial({ map: skin, side: THREE.BackSide })));
  const pegs = []; for (const [th, gap] of [[50, 0], [95, 2.4], [135, 4.6]]) { const rad = Rb * Math.sin(th * D), n = Math.floor(TAU * rad / 11); for (let i = 0; i < n; i++) { const ph = i * TAU / n, da = Math.abs(((ph - gap + Math.PI * 3) % TAU) - Math.PI); if (da * rad >= 15) pegs.push({ c: at(th * D, ph), r: 4 }); } }
  const bell = { c: at(72 * D, 2.6), r: 6, bell: 2, cd: 0 }; pegs.push(bell);
  const holes = [[70, 1.2], [72, 4.0], [115, 0.6], [115, 3.7], [157, 1.5]].map(([th, ph]) => ({ c: at(th * D, ph), r: 8 })), ex = { c: at(Math.PI, 0), r: 10 };
  const pm = new THREE.InstancedMesh(new THREE.SphereGeometry(4, 14, 10), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.15, metalness: 0.2 }), pegs.length - 1), o = new THREE.Object3D(); pegs.forEach((p, i) => { if (p === bell) return; o.position.copy(p.c).setLength(Rs - 1); o.updateMatrix(); pm.setMatrixAt(i, o.matrix); }); scene.add(pm);
  const bm = new THREE.Mesh(new THREE.SphereGeometry(6, 20, 14), new THREE.MeshStandardMaterial({ color: 0xd9a53a, metalness: 0.9, roughness: 0.25, emissive: 0xffe0a0, emissiveIntensity: 0 })); bm.position.copy(bell.c).setLength(Rs - 1); scene.add(bm);
  const Z = new V(0, 0, 1), disc = (h, mat, r0, r1, lift) => { const m = new THREE.Mesh(r0 ? new THREE.RingGeometry(r0, r1, 32) : new THREE.CircleGeometry(r1, 32), mat); m.position.copy(h.c).setLength(Rs - lift); m.quaternion.setFromUnitVectors(Z, h.c.clone().normalize().negate()); scene.add(m); };
  const black = new THREE.MeshBasicMaterial({ color: 0x0a0612 }); for (const h of holes) { disc(h, black, 0, h.r, 0.5); disc(h, new THREE.MeshBasicMaterial({ color: 0xff5fa2 }), h.r, h.r + 1.5, 0.45); } disc(ex, black, 0, ex.r, 0.5); disc(ex, new THREE.MeshBasicMaterial({ color: 0xffd34d }), ex.r, ex.r + 2.5, 0.45);
  const ball = steel(); scene.add(ball);
  const p = at(0, 0), v = new V(), qC = new THREE.Quaternion(), tq = new THREE.Quaternion(), right = new V(), up = new V(), n = new V(), d = new V(), prev = new V(); let over = false;
  const home = () => { p.copy(at(0, 0)); v.set(0, 0, 0); qC.identity(); };
  E.label('the way out is overhead.');
  return { scene, camera: cam, p, v, at, get bx() { return 0; },
    resize(w, h) { cam.aspect = w / h; cam.fov = cam.aspect < 1 ? 74 : 58; cam.updateProjectionMatrix(); },
    update(dt) {
      bell.cd -= dt; bm.material.emissiveIntensity = Math.max(0, bell.cd * 2);
      if (!over) { const steps = Math.max(1, Math.ceil(dt * 240)), h = dt / steps, k = Math.exp(-0.75 * h); let imp = 0; prev.copy(p).normalize();
        right.set(1, 0, 0).applyQuaternion(qC); up.set(0, 1, 0).applyQuaternion(qC); const ax = E.tilt.x * A * h, ay = -E.tilt.y * A * h;
        for (let i = 0; i < steps; i++) { v.addScaledVector(right, ax).addScaledVector(up, ay).multiplyScalar(k); p.addScaledVector(v, h).setLength(Rb); n.copy(p).normalize(); v.addScaledVector(n, -v.dot(n));
          for (const q of pegs) { d.subVectors(p, q.c); const R = q.r + BR, l2 = d.lengthSq(); if (l2 >= R * R) continue; d.addScaledVector(n, -d.dot(n)); const l = d.length(); if (l < 1e-6) continue; d.multiplyScalar(1 / l); p.addScaledVector(d, R - l).setLength(Rb); const vn = v.dot(d); if (vn < 0) { v.addScaledVector(d, -1.3 * vn); if (-vn > imp) imp = -vn; if (q.bell != null && -vn > 40 && q.cd <= 0) { q.cd = 0.5; E.bell(q.bell); E.toy(); } } } }
        if (imp > 30) E.tick(imp); E.roll(v.length()); n.copy(p).normalize(); qC.premultiply(tq.setFromUnitVectors(prev, n)).normalize();
        for (const q of holes) if (p.distanceTo(q.c) < q.r - 1) { E.fell(); home(); }
        if (p.distanceTo(ex.c) < ex.r - 1) { over = true; ball.visible = false; E.done(); } }
      ball.position.copy(p); cam.quaternion.copy(qC); cam.position.set(0, 0, Rs * 0.55).applyQuaternion(qC);
    } };
}
