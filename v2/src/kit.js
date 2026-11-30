// Shared pieces: the ball, a small 2D physics, textures, and maze makers. Every floor is built from these and nothing else.
import * as THREE from 'three';

export const BR = 5, TAU = Math.PI * 2;
// where the pictures live: the top of the repo, wherever the page that loaded this happens to be
export const ASSET = new URL('../../', import.meta.url).href;
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
export function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---------- textures ----------
export function tex(w, h, draw) { const cn = document.createElement('canvas'); cn.width = w; cn.height = h; draw(cn.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cn); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
// a board's artwork, drawn in physics units: origin at the centre, y down
export function boardTex(hw, hh, draw, S = 1024) { const m = Math.max(hw, hh), w = Math.round(S * hw / m), h = Math.round(S * hh / m); return tex(w, h, c => { c.scale(w / (2 * hw), h / (2 * hh)); c.translate(hw, hh); draw(c); }); }
export function pit(c, x, y, r, ring) {
  const g = c.createRadialGradient(x - r * 0.15, y - r * 0.2, r * 0.1, x, y, r); g.addColorStop(0, '#000'); g.addColorStop(0.8, '#070605'); g.addColorStop(1, '#2a241c');
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = g; c.fill();
  if (ring) { c.lineWidth = 2.4; c.strokeStyle = ring; c.beginPath(); c.arc(x, y, r + 1.6, 0, TAU); c.stroke(); }
}
export function grain(c, hw, hh, seed = 1, n = 900, a = 0.06) { const r = rng(seed); for (let i = 0; i < n; i++) { c.fillStyle = r() < 0.5 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a})`; c.fillRect((r() * 2 - 1) * hw, (r() * 2 - 1) * hh, 0.4 + r() * 1.4, 0.4 + r() * 1.4); } }

// ---------- three ----------
export function steel(r = BR, o = {}) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 40, 28), new THREE.MeshStandardMaterial(Object.assign({ color: 0xe2e6ea, metalness: 1, roughness: 0.13, envMapIntensity: 1.35 }, o))); m.castShadow = true; return m; }
export function lights(scene, span, o = {}) {
  scene.add(new THREE.HemisphereLight(o.sky ?? 0xffffff, o.ground ?? 0x4a4034, o.amb ?? 0.85));
  const d = new THREE.DirectionalLight(o.col ?? 0xfff0da, o.key ?? 2.3); d.position.set(-span * 0.7, span * 0.9, span * 1.9); d.castShadow = o.shadow !== false;
  const s = d.shadow, c = s.camera; s.mapSize.set(1024, 1024); c.left = c.bottom = -span * 1.35; c.right = c.top = span * 1.35; c.near = 1; c.far = span * 6; s.bias = -0.002; s.normalBias = 0.5;
  scene.add(d); return d;
}
// a camera straight above the board that keeps the whole board in view whatever the screen's shape
export function fitCam(hw, hh, fov = 28) { const cam = new THREE.PerspectiveCamera(fov, 1, 5, 6000); cam.fit = (w, h) => { cam.aspect = w / h; const t = Math.tan(fov * Math.PI / 360); cam.position.set(0, 0, Math.max(hh / t, hw / (t * cam.aspect))); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix(); }; return cam; }
// many walls as one mesh. a wall is [x1, y1, x2, y2] in physics units
export function wallMesh(segs, h, t, mat) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, segs.length), o = new THREE.Object3D();
  segs.forEach((s, i) => { const dx = s[2] - s[0], dy = s[3] - s[1]; o.position.set((s[0] + s[2]) / 2, -(s[1] + s[3]) / 2, h / 2); o.rotation.set(0, 0, -Math.atan2(dy, dx)); o.scale.set(Math.hypot(dx, dy) + t, t, h); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
  m.castShadow = m.receiveShadow = true; return m;
}

// ---------- physics: one ball, in a plane ----------
const REST = 0.3;
export function hitSeg(b, s, R) {
  const dx = s[2] - s[0], dy = s[3] - s[1], l2 = dx * dx + dy * dy; let t = l2 ? ((b.x - s[0]) * dx + (b.y - s[1]) * dy) / l2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
  const px = s[0] + dx * t, py = s[1] + dy * t; let nx = b.x - px, ny = b.y - py; const d = Math.hypot(nx, ny); if (d >= R || d < 1e-6) return 0;
  nx /= d; ny /= d; b.x = px + nx * R; b.y = py + ny * R; const vn = b.vx * nx + b.vy * ny; if (vn < 0) { b.vx -= (1 + REST) * vn * nx; b.vy -= (1 + REST) * vn * ny; return -vn; } return 0;
}
export function hitCircle(b, x, y, R) {
  let nx = b.x - x, ny = b.y - y; const d = Math.hypot(nx, ny); if (d >= R || d < 1e-6) return 0;
  nx /= d; ny /= d; b.x = x + nx * R; b.y = y + ny * R; const vn = b.vx * nx + b.vy * ny; if (vn < 0) { b.vx -= (1 + REST) * vn * nx; b.vy -= (1 + REST) * vn * ny; return -vn; } return 0;
}
export function keepIn(b, w, r) {
  if (w.R) { const d = Math.hypot(b.x, b.y), R = w.R - r; if (d > R) { const nx = b.x / d, ny = b.y / d; b.x = nx * R; b.y = ny * R; const vn = b.vx * nx + b.vy * ny; if (vn > 0) { b.vx -= (1 + REST) * vn * nx; b.vy -= (1 + REST) * vn * ny; return vn; } } return 0; }
  if (!w.hw) return 0; let imp = 0; const hx = w.hw - r, hy = w.hh - r;
  if (b.x < -hx) { b.x = -hx; if (b.vx < 0) { imp = -b.vx; b.vx *= -REST; } } else if (b.x > hx) { b.x = hx; if (b.vx > 0) { imp = b.vx; b.vx *= -REST; } }
  if (b.y < -hy) { b.y = -hy; if (b.vy < 0) { imp = Math.max(imp, -b.vy); b.vy *= -REST; } } else if (b.y > hy) { b.y = hy; if (b.vy > 0) { imp = Math.max(imp, b.vy); b.vy *= -REST; } }
  return imp;
}
// roll a ball for dt under an acceleration, against a world {segs, t, pegs, R | hw, hh, damp, onPeg}. returns the hardest knock.
export function roll(b, ax, ay, dt, w) {
  let imp = 0; const n = Math.max(1, Math.ceil(dt * 240)), h = dt / n, r = w.r || BR, R = r + (w.t ?? 3) / 2, k = Math.exp(-(w.damp ?? 0.75) * h);
  for (let i = 0; i < n; i++) {
    b.vx = (b.vx + ax * h) * k; b.vy = (b.vy + ay * h) * k; b.x += b.vx * h; b.y += b.vy * h;
    for (const s of w.segs) { const q = hitSeg(b, s, R); if (q > imp) imp = q; }
    if (w.pegs) for (const p of w.pegs) { const q = hitCircle(b, p.x, p.y, p.r + r); if (q > 0) { if (q > imp) imp = q; if (q > 28 && w.onPeg) w.onPeg(p, q); } }
    const q = keepIn(b, w, r); if (q > imp) imp = q;
  }
  return imp;
}

// ---------- makers ----------
// a ring of wall with one gap in it
export function ringSegs(r, gap, gw = 27, step = 0.13) { const out = [], half = gw / (2 * r), a0 = gap + half, a1 = gap + TAU - half, n = Math.ceil((a1 - a0) / step); for (let i = 0; i < n; i++) { const p = a0 + (a1 - a0) * i / n, q = a0 + (a1 - a0) * (i + 1) / n; out.push([r * Math.cos(p), r * Math.sin(p), r * Math.cos(q), r * Math.sin(q)]); } return out; }
export const polar = (r, a) => ({ x: r * Math.cos(a), y: r * Math.sin(a) });
// a perfect maze: one route between any two cells, so it can always be finished
export function maze(cols, rows, cell, seed) {
  const r = rng(seed), n = cols * rows, W = cols * cell, H = rows * cell, vis = new Uint8Array(n), right = new Uint8Array(n).fill(1), down = new Uint8Array(n).fill(1), open = new Uint8Array(n), stack = [0]; vis[0] = 1;
  while (stack.length) {
    const c = stack[stack.length - 1], x = c % cols, y = (c / cols) | 0, nb = [];
    if (x > 0 && !vis[c - 1]) nb.push(c - 1); if (x < cols - 1 && !vis[c + 1]) nb.push(c + 1); if (y > 0 && !vis[c - cols]) nb.push(c - cols); if (y < rows - 1 && !vis[c + cols]) nb.push(c + cols);
    if (!nb.length) { stack.pop(); continue; }
    const m = nb[(r() * nb.length) | 0]; if (m === c + 1) right[c] = 0; else if (m === c - 1) right[m] = 0; else if (m === c + cols) down[c] = 0; else down[m] = 0;
    open[c]++; open[m]++; vis[m] = 1; stack.push(m);
  }
  const segs = [], cx = i => (i % cols + 0.5) * cell - W / 2, cy = i => (((i / cols) | 0) + 0.5) * cell - H / 2;
  for (let i = 0; i < n; i++) { const x = i % cols, y = (i / cols) | 0, x1 = (x + 1) * cell - W / 2, y1 = (y + 1) * cell - H / 2; if (x < cols - 1 && right[i]) segs.push([x1, y1 - cell, x1, y1]); if (y < rows - 1 && down[i]) segs.push([x1 - cell, y1, x1, y1]); }
  const dead = []; for (let i = 1; i < n - 1; i++) if (open[i] === 1) dead.push({ x: cx(i), y: cy(i) });
  return { segs, w: W, h: H, start: { x: cx(0), y: cy(0) }, exit: { x: cx(n - 1), y: cy(n - 1) }, dead, firstRight: !right[0] };
}
