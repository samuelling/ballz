
// ---------- floors: schema + generators ----------
const STEEL = { wall: '#d9d4ca', hi: '#ffffff', lo: '#5b5852' }, WOODW = { wall: '#c99a63', hi: '#f6dcb2', lo: '#6b4523' },
  BRASSW = { wall: '#d8b25a', hi: '#fff0bf', lo: '#6e5216' }, CANDY = { wall: '#d8362f', hi: '#ff9a8c', lo: '#6e120f' },
  IRONW = { wall: '#4a4744', hi: '#8a857e', lo: '#141210' }, STONEW = { wall: '#8d8778', hi: '#bcb6a6', lo: '#2b2823' },
  BONE = { wall: '#efe9d8', hi: '#ffffff', lo: '#8c8468' }, MIRRORW = { wall: '#cfe3ee', hi: '#ffffff', lo: '#4c6470' }, GREYW = { wall: '#b9bcc0', hi: '#e9ebee', lo: '#4d5258' };

function polySegs(p, out, hid, dim) {
  for (let i = 0; i < p.length - 1; i++) {
    const [ax, ay] = p[i], [bx, by] = p[i + 1], dx = bx - ax, dy = by - ay, len2 = dx * dx + dy * dy;
    if (len2 < 1e-6) continue;
    out.push({ ax, ay, dx, dy, len2, minx: Math.min(ax, bx), maxx: Math.max(ax, bx), miny: Math.min(ay, by), maxy: Math.max(ay, by), hid, dim });
  }
}
function mk(o) {
  const F = Object.assign({ shape: 'round', R: 170, body: 'tin', walls: [], pegs: [], holes: [], rotors: [], gates: [], plates: [], zones: [], ports: [], decks: [], jugs: [], sheets: [], mods: {}, wallT: 4, wallH: 5, exit: null, cup: null, chaser: null, pads: null }, o);
  F.segs = []; for (const p of F.walls) polySegs(p, F.segs);
  F.walls2 = F.walls2 || []; F.walls3 = F.walls3 || []; F.shifts = F.shifts || [];
  for (const p of F.walls2) { polySegs(p, F.segs, false, 2); F.walls.push(p); }
  for (const p of F.walls3) polySegs(p, F.segs, true, 3);
  if (F.shape === 'rect') { F.ww = F.ww || F.w; F.wh = F.wh || F.h; }
  for (const d of F.decks) {
    const dx = d.bx - d.ax, dy = d.by - d.ay; d.len = Math.hypot(dx, dy); d.ux = dx / d.len; d.uy = dy / d.len; d.nx = -d.uy; d.ny = d.ux;
    d.rl = d.rl || 34; d.hw = d.hw || 11; d.rw = d.hw + 7; d.H = d.H || 15;
    d.P = (t, l) => [d.ax + d.ux * t + d.nx * l, d.ay + d.uy * t + d.ny * l];
    for (const [t0, t1] of [[0, d.rl], [d.len, d.len - d.rl]]) {
      polySegs([d.P(t0, d.rw), d.P(t1, d.rw)], F.segs, true); polySegs([d.P(t0, -d.rw), d.P(t1, -d.rw)], F.segs, true); polySegs([d.P(t1, -d.rw), d.P(t1, d.rw)], F.segs, true);
    }
  }
  for (const r of F.rotors) {
    r.x = r.x || 0; r.y = r.y || 0; r.ang = r.ang0 || 0; r.segs = []; r.circs = r.circs || [];
    for (const p of (r.polys || [])) for (let i = 0; i < p.length - 1; i++) r.segs.push([p[i][0], p[i][1], p[i + 1][0], p[i + 1][1]]);
  }
  F.cup0 = F.cup; F.exit0 = F.exit;
  if (F.shape === 'round') { F.extW = F.extH = 2 * (F.R + RIM); } else { F.extW = F.w + 2 * FRAME; F.extH = F.h + 2 * FRAME; }
  return F;
}
function resetFloor(F) {
  F.exit = F.exit0; F.cupOpen = false; F.t = 0;
  for (const r of F.rotors) r.ang = r.ang0 || 0;
  for (const g of F.gates) g.o = 0;
  for (const p of F.plates) p.on = false;
  for (const s of F.sheets) s.gone = false;
  for (const p of F.pegs) p.hit = -9;
  if (F.chaser) { F.chaser.on = false; F.chaser.t = 0; }
  if (F.clowns) for (const c of F.clowns) c.fed = false;
  for (const s of F.shifts) s.in = false;
}
// scatter his white sheets about; `cover` holes get one laid neatly on top
function sheets(F, n, seed, o = {}) {
  const rnd = mulberry32(seed), hw = F.shape === 'round' ? F.R - 24 : F.ww / 2 - 16, hh = F.shape === 'round' ? F.R - 24 : F.wh / 2 - 20;
  const mkS = (x, y, cover) => ({ x, y, w: o.w || 24, h: (o.w || 24) * 1.3, rot: (rnd() - 0.5) * (cover ? 0.5 : 2.4), title: SHEET_TITLES[(rnd() * SHEET_TITLES.length) | 0], cover: cover || null });
  for (const h of (o.cover || [])) { const s = mkS(h.x + (rnd() - 0.5) * 3, h.y + (rnd() - 0.5) * 3, h); h.cover = s; F.sheets.push(s); }
  for (let i = 0, tries = 0; i < n && tries < n * 30; tries++) {
    const x = (rnd() * 2 - 1) * hw, y = (rnd() * 2 - 1) * hh;
    if (F.shape === 'round' && Math.hypot(x, y) > F.R - 22) continue;
    if ([F.start, F.exit, F.cup].some(p => p && Math.hypot(p.x - x, p.y - y) < 30)) continue;
    if (F.holes.some(h => Math.hypot(h.x - x, h.y - y) < h.r + 16)) continue;
    F.sheets.push(mkS(x, y)); i++;
  }
  return F;
}

// --- concentric rings (Bullseye) ---
const RINGS = [140, 112, 84, 56, 30];
const laneOff = (rg, rm) => (15 / rg + 26 / rm) / D2R;
function ringFloor(o) {
  const rot = (o.rot || 0) * D2R, Pp = (r, a) => [r * Math.cos(a * D2R + rot), r * Math.sin(a * D2R + rot)], pt = (r, a) => { const [x, y] = Pp(r, a); return { x, y }; };
  const walls = []; RINGS.forEach((r, i) => walls.push(...ringWithGaps(0, 0, r, [o.gaps[i] * D2R + rot], 30)));
  for (const [a, ri, ro] of o.spokes) walls.push([Pp(ri, a), Pp(ro, a)]);
  return mk({
    title: 'Bullseye', walls, theme: { paper: '#efe3c4', ...STEEL }, stamp: o.stamp, final: o.final,
    holes: (o.traps || []).map(([a, r]) => ({ ...pt(r, a), r: 9 })), start: pt(o.start[0], o.start[1]),
    exit: o.exit ? { ...pt(o.exit[0], o.exit[1]), r: 11 } : null, cup: o.exit ? null : { x: 0, y: 0, r: 12, k: 0.3 },
    decor(c) {
      const pal = o.palette; [170, 140, 112, 84, 56, 30].forEach((r, i) => { circlePath(c, 0, 0, r); c.fillStyle = pal[i]; c.fill(); });
      c.save(); c.strokeStyle = 'rgba(42,32,26,.22)'; c.lineWidth = 0.8; c.setLineDash([2, 4]);
      for (const r of [126, 98, 70, 43]) { circlePath(c, 0, 0, r); c.stroke(); } c.restore();
      c.save(); c.strokeStyle = pal[2]; c.lineWidth = 1.2;
      for (let i = 0; i < 16; i++) { const a = i * TAU / 16; c.beginPath(); c.moveTo(16 * Math.cos(a), 16 * Math.sin(a)); c.lineTo(26 * Math.cos(a), 26 * Math.sin(a)); c.stroke(); }
      c.restore();
      for (const [txt, ang, sz, sp] of o.labels) arcText(c, txt, 156, ang, sz, pal[1], sp);
    }
  });
}
const BULL1 = { gaps: [-90, 90, -90, 90, -90], start: [156, 90], palette: ['#2f5d73', '#efe3c4', '#c8432f', '#efe3c4', '#2f5d73', '#e8b33c'], labels: [['BALLZ HALLZ', -Math.PI / 2, 13, 2.4], ['No. 1  BULLSEYE', Math.PI / 2, 9, 1.8]] };
BULL1.spokes = [0, 1, 2, 3].map(i => { const ro = RINGS[i], ri = RINGS[i + 1]; return [BULL1.gaps[i] - laneOff(ro, (ro + ri) / 2), ri, ro]; });

// --- spirals (Undertow) ---
const SP_TH0 = 0.95 * Math.PI, spWall = th => 168 - 40 * th / TAU, spLane = th => th < TAU + SP_TH0 ? (170 + spWall(th)) / 2 : spWall(th) + 20;
function spiralFloor(o) {
  const a0 = -Math.PI / 2, mx = o.mirror ? -1 : 1, P = (r, th) => [mx * r * Math.cos(th + a0), r * Math.sin(th + a0)];
  const pts = [P(172, SP_TH0)];
  for (let th = SP_TH0; ;) { pts.push(P(spWall(th), th)); if (th >= 6 * Math.PI) break; th = Math.min(6 * Math.PI, th + 6 / spWall(th)); }
  const holes = o.holes.map((m, i) => { const th = m * Math.PI, [x, y] = P(spLane(th) + (i % 2 ? -9 : 9), th); return { x, y, r: 9, n: i + 1 }; });
  const th = o.theme, [ox, oy] = P(spLane(SP_TH0 + 0.5), SP_TH0 + 0.5);
  return mk({
    title: 'Undertow', walls: [pts], holes, start: o.out ? { x: 0, y: 0 } : { x: -155, y: 0 }, stamp: o.stamp,
    exit: o.out ? null : { x: 0, y: 0, r: 11 }, cup: o.out ? { x: ox, y: oy, r: 10, k: 0.34 } : null,
    theme: { paper: th.paper, wall: '#f8f4ea', hi: '#ffffff', lo: '#6f675a' },
    decor(c) {
      PAT.burst(c, th.wedge, 24);
      c.beginPath(); for (let t = SP_TH0 + 0.4; t <= 6 * Math.PI; t += 0.05) { const [x, y] = P(spLane(t), t); c.lineTo(x, y); }
      c.strokeStyle = th.band; c.lineWidth = 30; c.lineCap = 'round'; c.stroke();
      c.setLineDash([1.5, 5]); c.strokeStyle = th.ink; c.globalAlpha = 0.55; c.lineWidth = 1.4; c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
      for (const r of [40, 32, 24]) { circlePath(c, 0, 0, r); c.strokeStyle = th.ring; c.lineWidth = 1; c.stroke(); }
      for (const h of holes) { const d = Math.hypot(h.x, h.y), s = (h.n % 2) ? -1 : 1; text(c, String(h.n), h.x + h.x / d * 15 * s, h.y + h.y / d * 15 * s, 8, th.ink, { font: MONO }); }
      arcText(c, o.label, 157, -Math.PI / 2, 9.5, th.ink, 2);
    }
  });
}

// --- grid mazes ---
function gridMaze(o) {
  const { cols, rows } = o, rnd = mulberry32(o.seed), start = o.start || 0;
  const cell = Math.floor(Math.min((o.maxW || 320) / cols, (o.maxH || 460) / rows, 46));
  const w = cols * cell, h = rows * cell, x0 = -w / 2, y0 = -h / 2, N = cols * rows;
  const E = new Uint8Array(N).fill(1), S = new Uint8Array(N).fill(1), seen = new Uint8Array(N), stack = [start]; seen[start] = 1;
  while (stack.length) {
    const cur = stack[stack.length - 1], c = cur % cols, r = (cur / cols) | 0, nb = [];
    if (c > 0 && !seen[cur - 1]) nb.push([cur - 1, 'W']);
    if (c < cols - 1 && !seen[cur + 1]) nb.push([cur + 1, 'E']);
    if (r > 0 && !seen[cur - cols]) nb.push([cur - cols, 'N']);
    if (r < rows - 1 && !seen[cur + cols]) nb.push([cur + cols, 'S']);
    if (!nb.length) { stack.pop(); continue; }
    const [n, d] = nb[(rnd() * nb.length) | 0];
    if (d === 'E') E[cur] = 0; else if (d === 'W') E[n] = 0; else if (d === 'S') S[cur] = 0; else S[n] = 0;
    seen[n] = 1; stack.push(n);
  }
  const open = a => { const c = a % cols, r = (a / cols) | 0, q = []; if (c < cols - 1 && !E[a]) q.push(a + 1); if (c > 0 && !E[a - 1]) q.push(a - 1); if (r < rows - 1 && !S[a]) q.push(a + cols); if (r > 0 && !S[a - cols]) q.push(a - cols); return q; };
  if (o.braid) for (let a = 0; a < N; a++) if (a !== start && open(a).length === 1 && rnd() < o.braid) {
    const c = a % cols, r = (a / cols) | 0, opt = [];
    if (c < cols - 1 && E[a]) opt.push(() => E[a] = 0); if (c > 0 && E[a - 1]) opt.push(() => E[a - 1] = 0);
    if (r < rows - 1 && S[a]) opt.push(() => S[a] = 0); if (r > 0 && S[a - cols]) opt.push(() => S[a - cols] = 0);
    if (opt.length) opt[(rnd() * opt.length) | 0]();
  }
  const dist = new Int32Array(N).fill(-1), par = new Int32Array(N).fill(-1), q = [start]; dist[start] = 0;
  for (let qi = 0; qi < q.length; qi++) for (const n of open(q[qi])) if (dist[n] < 0) { dist[n] = dist[q[qi]] + 1; par[n] = q[qi]; q.push(n); }
  let goal = start; for (let i = 0; i < N; i++) if (dist[i] > dist[goal]) goal = i;
  const path = []; for (let a = goal; a >= 0; a = par[a]) path.push(a); path.reverse();
  const cc = a => [x0 + (a % cols + 0.5) * cell, y0 + (((a / cols) | 0) + 0.5) * cell];
  const walls = [];
  for (let i = 1; i < cols; i++) { let run = null; const x = x0 + i * cell;
    for (let r = 0; r <= rows; r++) { const on = r < rows && E[r * cols + i - 1]; if (on) { if (!run) run = [r, r + 1]; else run[1] = r + 1; } else if (run) { walls.push([[x, y0 + run[0] * cell], [x, y0 + run[1] * cell]]); run = null; } } }
  for (let j = 1; j < rows; j++) { let run = null; const y = y0 + j * cell;
    for (let c = 0; c <= cols; c++) { const on = c < cols && S[(j - 1) * cols + c]; if (on) { if (!run) run = [c, c + 1]; else run[1] = c + 1; } else if (run) { walls.push([[x0 + run[0] * cell, y], [x0 + run[1] * cell, y]]); run = null; } } }
  // traps: at dead ends, and on the outside of turns along the true path
  const onPath = new Set(path), holes = [], pathHoles = [];
  for (let a = 0; a < N; a++) if (a !== start && a !== goal && !onPath.has(a) && open(a).length === 1 && rnd() < (o.pDead == null ? 0.8 : o.pDead)) { const [x, y] = cc(a); holes.push({ x, y, r: Math.min(10, cell * 0.28), dead: true }); }
  for (let i = 2; i < path.length - 3; i++) {
    const [px, py] = cc(path[i - 1]), [x, y] = cc(path[i]), [nx, ny] = cc(path[i + 1]);
    const din = [Math.sign(x - px), Math.sign(y - py)], dout = [Math.sign(nx - x), Math.sign(ny - y)];
    if (din[0] === dout[0] && din[1] === dout[1]) continue;
    if (rnd() < (o.pTurn == null ? 0.45 : o.pTurn)) { const k = cell * 0.24, hh = { x: x + (din[0] - dout[0]) * k, y: y + (din[1] - dout[1]) * k, r: Math.min(9, cell * 0.25), cx: x, cy: y }; holes.push(hh); pathHoles.push(hh); i++; }
  }
  return { cols, rows, cell, w, h, x0, y0, N, open, path, goal, start, cc, walls, holes, pathHoles, rnd, guide: path.map(cc) };
}
function mazeFloor(m, o) {
  const [sx, sy] = m.cc(m.start), [gx, gy] = m.cc(m.goal);
  return mk(Object.assign({
    shape: 'rect', w: m.w, h: m.h, walls: m.walls, holes: m.holes, wallT: 5, start: { x: sx, y: sy }, maze: m,
    exit: o.cupEnd ? null : { x: gx, y: gy, r: Math.min(11, m.cell * 0.32) }, cup: o.cupEnd ? { x: gx, y: gy, r: Math.min(13, m.cell * 0.36), k: 0.34 } : null
  }, o));
}
function guideLine(c, m, col, labels) {
  c.beginPath(); m.guide.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
  c.strokeStyle = col; c.lineWidth = 1.6; c.lineJoin = 'round'; c.lineCap = 'round'; c.setLineDash([5, 3.5]); c.stroke(); c.setLineDash([]);
  if (labels) m.pathHoles.forEach((hh, i) => text(c, String(i + 1), hh.cx - (hh.x - hh.cx) * 0.95, hh.cy - (hh.y - hh.cy) * 0.95, Math.max(6, m.cell * 0.2), 'rgba(42,31,23,.85)', { font: MONO }));
}
function woodMaze(cols, rows, seed, last, fi) {
  const m = gridMaze({ cols, rows, seed }), [sx, sy] = m.cc(m.start), [gx, gy] = m.cc(m.goal), gr = mulberry32(seed * 7 + 3);
  return mazeFloor(m, {
    title: 'Labyrinth', body: 'wood', cupEnd: last, stamp: last ? 'SOLVED!' : null, theme: { paper: fi ? '#e2cda4' : '#ead9b6', ...WOODW },
    decor(c) {
      PAT.grain(c, gr, 'rgba(140,92,48,A)', 70, m.w / 2, m.h / 2);
      guideLine(c, m, 'rgba(184,67,47,.75)', true);
      const f = Math.max(6, m.cell * 0.19), lab = (t, x, y) => text(c, t, x, y - m.cell * 0.4 < m.y0 + 6 ? y + m.cell * 0.4 : y - m.cell * 0.4, f, 'rgba(42,31,23,.85)');
      if (!fi) lab('START', sx, sy); lab(last ? 'FINISH' : 'DOWN', gx, gy);
      // the first thing that is not quite right: a very small smile, burned into the corner
      if (last) { c.strokeStyle = 'rgba(90,50,20,.5)'; c.fillStyle = 'rgba(90,50,20,.5)'; c.lineWidth = 0.6; const x = m.w / 2 - 9, y = m.h / 2 - 8; circlePath(c, x - 1.6, y - 1.2, 0.5); c.fill(); circlePath(c, x + 1.6, y - 1.2, 0.5); c.fill(); c.beginPath(); c.arc(x, y - 0.4, 2.6, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke(); }
    }
  });
}

// --- polar (theta) mazes ---
function polarMaze(o) {
  const rnd = mulberry32(o.seed), R = o.R || 170, rc = o.rc || 34, n = o.rings, rw = (R - rc) / n;
  const S = [o.s0 || 6]; for (let i = 1; i < n; i++) { const rm = rc + rw * (i + 0.5); S.push(TAU * rm / S[i - 1] > rw * 2.1 ? S[i - 1] * 2 : S[i - 1]); }
  const rot = Math.PI / 2 - Math.PI / S[n - 1];
  const off = [0]; for (let i = 0; i < n; i++) off.push(off[i] + S[i]); const N = off[n] + 1, C = N - 1;
  const id = (i, j) => off[i] + ((j % S[i]) + S[i]) % S[i];
  const ring = a => { let i = 0; while (a >= off[i + 1]) i++; return i; };
  const nb = a => {
    if (a === C) return Array.from({ length: S[0] }, (_, j) => id(0, j));
    const i = ring(a), j = a - off[i], out = [id(i, j - 1), id(i, j + 1)];
    out.push(i === 0 ? C : id(i - 1, Math.floor(j * S[i - 1] / S[i])));
    if (i < n - 1) { const r = S[i + 1] / S[i]; for (let q = 0; q < r; q++) out.push(id(i + 1, j * r + q)); }
    return out;
  };
  const key = (a, b) => a < b ? a * 4096 + b : b * 4096 + a, pass = new Set(), seen = new Uint8Array(N), start = id(n - 1, 0), stack = [start]; seen[start] = 1;
  while (stack.length) {
    const cur = stack[stack.length - 1], opt = nb(cur).filter(x => !seen[x]);
    if (!opt.length) { stack.pop(); continue; }
    const nx = opt[(rnd() * opt.length) | 0]; pass.add(key(cur, nx)); seen[nx] = 1; stack.push(nx);
  }
  const walls = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < S[i]; j++) {
    const a0 = rot + j * TAU / S[i], a1 = rot + (j + 1) * TAU / S[i], rin = rc + i * rw, a = id(i, j);
    if (!pass.has(key(a, id(i, j + 1)))) walls.push([[rin * Math.cos(a1), rin * Math.sin(a1)], [(rin + rw) * Math.cos(a1), (rin + rw) * Math.sin(a1)]]);
    if (!pass.has(key(a, i === 0 ? C : id(i - 1, Math.floor(j * S[i - 1] / S[i]))))) walls.push(arcPts(0, 0, rin, a0, a1));
  }
  const cc = a => { if (a === C) return [0, 0]; const i = ring(a), j = a - off[i], r = rc + (i + 0.5) * rw, t = rot + (j + 0.5) * TAU / S[i]; return [r * Math.cos(t), r * Math.sin(t)]; };
  const links = a => nb(a).filter(x => pass.has(key(a, x)));
  const dist = new Int32Array(N).fill(-1), par = new Int32Array(N).fill(-1), q = [start]; dist[start] = 0;
  for (let qi = 0; qi < q.length; qi++) for (const x of links(q[qi])) if (dist[x] < 0) { dist[x] = dist[q[qi]] + 1; par[x] = q[qi]; q.push(x); }
  const path = []; for (let a = C; a >= 0; a = par[a]) path.push(a); path.reverse();
  const onPath = new Set(path), dead = [];
  for (let a = 0; a < C; a++) if (a !== start && !onPath.has(a) && new Set(links(a)).size === 1) dead.push(cc(a));
  return { walls, cc, start: cc(start), path, dead, rnd, rw, rc, S, guide: path.map(cc) };
}
function polarFloor(pm, o) {
  const holes = [], pegs = []; let nb = o.bumpers || 0;
  for (const [x, y] of pm.dead) { if (nb > 0 && pm.rnd() < 0.4) { pegs.push({ x, y, r: 9, bumper: true }); nb--; } else if (pm.rnd() < (o.pDead == null ? 0.6 : o.pDead)) holes.push({ x, y, r: 9 }); }
  return mk(Object.assign({ walls: pm.walls, holes, pegs, start: { x: pm.start[0], y: pm.start[1] }, exit: { x: 0, y: 0, r: 11 }, pm }, o));
}
