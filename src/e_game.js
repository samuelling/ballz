
// ---------- game state ----------
let state = 'title', prevState = 'play', desc = null, stamp = null, stampGlow = 0, oub = null;
let drawMs = 0, tinTimer = 0, runTimer = 0, timerOn = false, drops = 0, runDrops = 0, cupHold = 0, acc = 0, last = performance.now();

function holeOpen(h, t) { const b = h.blink; if (!b) return 1; const ph = ((t / b.p + b.ph) % 1 + 1) % 1; return ph < b.open ? smooth(Math.min(ph, b.open - ph) / 0.07) : 0; }
function deckH(d, t) { return d.H * clamp(Math.min(t, d.len - t) / d.rl, 0, 1); }
function camFor(G, p) { return G.cube ? { x: p.x, y: 0 } : G.shape !== 'rect' ? { x: 0, y: 0 } : { x: clamp(p.x, -(G.ww - G.w) / 2, (G.ww - G.w) / 2), y: clamp(p.y, -(G.wh - G.h) / 2, (G.wh - G.h) / 2) }; }
function mkBall(x, y, o) { return Object.assign({ x, y, vx: 0, vy: 0, sx: x, sy: y, state: 'spawn', t: 0, lastHit: 0, z: 0, h: 0, deck: null, lock: null }, o); }

function updHUD() {
  const [a, b] = hudText(floorIdx); $('#lvlNo').textContent = a; $('#lvlName').textContent = b;
  $('#drops').textContent = drops ? (tinOf(floorIdx) >= 8 ? 'learnings: ' : '↓ ') + drops : '';
}
function enterFloor(i) {
  floorIdx = i; F = floorAt(i); resetFloor(F); F.cupState = 0; desc = null; stamp = null; cupHold = 0; theta = 0; oub = null; acc = 0; abyss = F.abyss ? { z: 0, v: 0, t: 0, phase: 'fall', flash: 0, chomp: 0 } : null;
  balls = [mkBall(F.start.x, F.start.y)]; F.sheets = F.sheets.filter(s => !s.rt); IH.since = clock;
  for (const j of F.jugs) balls.push(mkBall(j.x, j.y, { kind: 'jug', col: j.col, rust: j.rust }));
  cam3 = 0; cam3T = 0; const c = camFor(F, F.start); cam.x = c.x; cam.y = c.y;
  const t = tinOf(i);
  if (i === TINS[t][1]) { tinTimer = 0; drops = 0; timerOn = false; if (t < TINS.length - 1) { if (t > maxTin) { maxTin = t; store.set('maxTin', t); } store.set('lastTin', t); } }
  if (F.oub) startOubliette(); else store.set('lastFloor', i);
  clearTimeout(introT); if (F.intro) introT = setTimeout(() => { if (F.intro && state === 'play') toast('“' + F.intro + '”', 3400); }, 1300); chatterAt = clock + 16;
  updHUD(); setMusic();
}
function loadTin(t) { runTimer = 0; runDrops = 0; enterFloor(TINS[t][1]); layout(); }
function restartTin() { loadTin(Math.min(tinOf(floorIdx), TINS.length - 2)); if (state === 'end') state = 'play'; }

function startDescent(b) {
  if (!VN) VN = prep(floorAt(floorIdx + 1));
  desc = { u: 0, dur: F.final ? 1.5 : 0.9, x: F.exit.x, y: F.exit.y, ball: b }; sfxWhoosh(desc.dur);
}
let leaving = false;
function finishDescent() {
  if (PORTAL != null) {   // that was the one floor: climb back out to the new tin
    if (!leaving) { leaving = true; sfxWhoosh(1.6); document.body.style.transition = 'opacity .7s'; document.body.style.opacity = 0; setTimeout(() => location.replace(new URL('../?back=1', location.href).href), 760); }
    desc.u = desc.dur; return;
  }
  V = VN; VN = null; enterFloor(floorIdx + 1);
  const n = floorAt(floorIdx + 1); if (n) setTimeout(() => { if (!VN && floorAt(floorIdx + 1) === n) VN = prep(n); }, 80);
  setTimeout(() => { if (F.abyss) return; F.oub ? sfxThud(1.4) : tick(520, 0.55); haptic(0); }, 300);
}

// ---------- physics ----------
let MU = 0.12;
function resolve(b, nx, ny, wvx = 0, wvy = 0) {
  const rvx = b.vx - wvx, rvy = b.vy - wvy, vn = rvx * nx + rvy * ny;
  if (vn >= 0) return 0;
  const e = -vn > 30 ? REST : 0; b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny;
  const tx = -ny, ty = nx, vt = (b.vx - wvx) * tx + (b.vy - wvy) * ty, f = Math.min(Math.abs(vt), -vn * MU) * Math.sign(vt);
  b.vx -= f * tx; b.vy -= f * ty; return -vn;
}
function segHit(b, ax, ay, dx, dy, len2, minD) {
  let t = ((b.x - ax) * dx + (b.y - ay) * dy) / len2; t = t < 0 ? 0 : t > 1 ? 1 : t;
  const px = ax + dx * t, py = ay + dy * t; let nx = b.x - px, ny = b.y - py; const d2 = nx * nx + ny * ny;
  if (d2 >= minD * minD) return 0;
  const d = Math.sqrt(d2); if (d < 1e-6) { const l = Math.sqrt(len2); nx = -dy / l; ny = dx / l; } else { nx /= d; ny /= d; }
  b.x = px + nx * minD; b.y = py + ny * minD; return resolve(b, nx, ny) + 1e-9;
}
function collideStatic(b, mode3, now) {
  let mi = 0; const minD = BALL_R + F.wallT / 2;
  for (const s of F.segs) {
    if (s.dim && (s.dim === 3) !== mode3) continue;
    if (b.x < s.minx - minD || b.x > s.maxx + minD || b.y < s.miny - minD || b.y > s.maxy + minD) continue;
    mi = Math.max(mi, segHit(b, s.ax, s.ay, s.dx, s.dy, s.len2, minD));
  }
  for (const p of F.pegs) {
    const dx = b.x - p.x, dy = b.y - p.y, md = BALL_R + p.r, d2 = dx * dx + dy * dy; if (d2 >= md * md) continue;
    const d = Math.sqrt(d2) || 1e-6, nx = dx / d, ny = dy / d; b.x = p.x + nx * md; b.y = p.y + ny * md; const im = resolve(b, nx, ny);
    if (p.bumper && im > 25) { b.vx += nx * 230; b.vy += ny * 230; if (now - (p.hit || 0) > 140) { p.hit = now; sfxHonk(p.nose ? 0.7 : 1 + (p.x % 3) * 0.06); haptic(); } }
    mi = Math.max(mi, im);
  }
  for (const g of F.gates) { const f = 1 - g.o; if (f < 0.04) continue; const dx = (g.bx - g.ax) * f, dy = (g.by - g.ay) * f; mi = Math.max(mi, segHit(b, g.ax, g.ay, dx, dy, dx * dx + dy * dy, minD)); }
  return mi;
}
function collideRotors(b) {
  let mi = 0;
  for (const r of F.rotors) {
    const c = Math.cos(r.ang), s = Math.sin(r.ang), lx = b.x - r.x, ly = b.y - r.y, bx = lx * c + ly * s, by = -lx * s + ly * c, minD = BALL_R + (F.wallT + 0.5) / 2;
    let hit = false, px = 0, py = 0, nx = 0, ny = 0, md = 0, pen = 0;
    for (const q of r.segs) {
      const dx = q[2] - q[0], dy = q[3] - q[1]; let t = ((bx - q[0]) * dx + (by - q[1]) * dy) / (dx * dx + dy * dy); t = t < 0 ? 0 : t > 1 ? 1 : t;
      const qx = q[0] + dx * t, qy = q[1] + dy * t, ex = bx - qx, ey = by - qy, d = Math.sqrt(ex * ex + ey * ey) || 1e-6;
      if (minD - d > pen) { pen = minD - d; hit = true; px = qx; py = qy; nx = ex / d; ny = ey / d; md = minD; }
    }
    for (const q of r.circs) { const ex = bx - q[0], ey = by - q[1], m = BALL_R + q[2], d = Math.sqrt(ex * ex + ey * ey) || 1e-6; if (m - d > pen) { pen = m - d; hit = true; px = q[0]; py = q[1]; nx = ex / d; ny = ey / d; md = m; } }
    if (!hit) continue;
    const wx = px * c - py * s, wy = px * s + py * c, wnx = nx * c - ny * s, wny = nx * s + ny * c;
    b.x = r.x + wx + wnx * md; b.y = r.y + wy + wny * md; mi = Math.max(mi, resolve(b, wnx, wny, -r.w * wy, r.w * wx));
  }
  return mi;
}
function bounds(b) {
  if (F.shape === 'round') { const lim = F.R - BALL_R, d = Math.hypot(b.x, b.y); if (d > lim) { const nx = -b.x / d, ny = -b.y / d; b.x = -nx * lim; b.y = -ny * lim; return resolve(b, nx, ny); } return 0; }
  let imp = 0; const hx = F.ww / 2 - BALL_R, hy = F.wh / 2 - BALL_R;
  if (F.cube) { if (b.x > F.ww / 2) b.x -= F.ww; else if (b.x < -F.ww / 2) b.x += F.ww; }   // round the back and out the other side
  else if (b.x < -hx) { b.x = -hx; imp = Math.max(imp, resolve(b, 1, 0)); } else if (b.x > hx) { b.x = hx; imp = Math.max(imp, resolve(b, -1, 0)); }
  if (b.y < -hy) { b.y = -hy; imp = Math.max(imp, resolve(b, 0, 1)); } if (b.y > hy) { b.y = hy; imp = Math.max(imp, resolve(b, 0, -1)); }
  return imp;
}
function dropBall(b, h, isExit) {
  b.state = 'fall'; b.t = 0; b.fx = b.x; b.fy = b.y; b.hole = h; b.z = 0; b.deck = null;
  if (h.cover) h.cover.gone = true;
  if (!b.kind) {
    if (!isExit) { drops++; runDrops++; updHUD(); reflBoost = 1; if (floorIdx >= 10 && Math.random() < 0.5) say(floorIdx >= 20 && Math.random() < 0.7 ? DEEP_QUIPS : QUIPS); }
    sfxDrop(isExit); haptic(0); IH.fall = 1;
  }
}
function physics(dt) {
  if (abyss) return abyssPhysics(dt);
  const G = GSET[sens], now = performance.now(), ft = (F.t += dt), mode3 = cam3T > 0.5;
  for (const r of F.rotors) r.ang += r.w * dt;
  for (const p of F.plates) if (!p.on) for (const b of balls) if (b.state === 'roll' && !b.z && Math.hypot(b.x - p.x, b.y - p.y) < p.r) { p.on = true; sfxClank(); }
  for (const g of F.gates) { const tgt = g.plate != null ? (F.plates[g.plate].on ? 1 : 0) : ((((ft / g.p + g.ph) % 1) < g.open) ? 1 : 0), o0 = g.o; g.o = clamp(g.o + Math.sign(tgt - g.o) * dt * 2.2, 0, 1); if (o0 > 0 && g.o === 0) sfxClank(0.5); }
  if (F.mods.spin) theta += F.mods.spin * dt;
  let gx = tilt.x, gy = tilt.y; if (F.mods.mirror) gx = -gx;
  if (theta) { const c = Math.cos(-theta), s = Math.sin(-theta);[gx, gy] = [gx * c - gy * s, gx * s + gy * c]; }
  if (F.side) { gx *= 0.6; gy = 0.5; } MU = F.side ? 0.03 : 0.12;
  const pb = player();
  for (const b of balls) {
    if (b.state === 'spawn') { b.t += dt / 0.35; if (b.t >= 1) { b.state = 'roll'; b.t = 0; } continue; }
    if (b.state === 'fall') { b.t += dt / 0.4; if (b.t >= 1) { if (b.hole === F.exit && !b.kind) { b.state = 'hidden'; startDescent(b); } else { b.state = 'gone'; b.t = 0; } } continue; }
    if (b.state === 'hidden') continue;
    if (b.state === 'port') { b.t += dt / 0.22; if (b.t >= 1) { b.x = b.dest.x; b.y = b.dest.y; b.lock = b.dest; b.state = 'spawn'; b.t = 0.35; tick(200, 1.8); } continue; }
    if (b.state === 'gone') { b.t += dt; if (b.t > 0.45) { b.x = b.sx; b.y = b.sy; b.vx = b.vy = 0; b.z = 0; b.deck = null; for (const o of balls) if (o !== b && o.state === 'roll' && Math.hypot(o.x - b.x, o.y - b.y) < 2 * BALL_R) b.x += 2.2 * BALL_R; b.state = 'spawn'; b.t = 0; } continue; }
    let ax = G * gx, ay = G * gy, damp = DAMP, imp = 0;
    if (b.kind === 'rust') damp += 3; if (b.drag) damp += b.drag; if (F.side) damp += 1.5;
    if (b.kind === 'nose' && pb) { const dx = pb.x - b.x, dy = pb.y - b.y, d = Math.hypot(dx, dy) || 1; if (d > 20) { ax += dx / d * 900; ay += dy / d * 900; } damp += 2; }
    if (b.z === 0) for (const d of F.decks) { const rx = b.x - d.ax, ry = b.y - d.ay, t = rx * d.ux + ry * d.uy, l = rx * d.nx + ry * d.ny; if (Math.abs(l) < d.rw && ((t > 0 && t < d.rl) || (t < d.len && t > d.len - d.rl))) { b.z = 1; b.deck = d; break; } }
    for (const z of F.zones) {
      if (z.type === 'fan') { if (b.x > z.x0 && b.x < z.x1 && b.y > z.y0 && b.y < z.y1) { const g = 0.5 + 0.5 * Math.sin(ft * TAU / z.gust); ax += G * z.fx * g; ay += G * z.fy * g; } }
      else if (!b.z && Math.hypot(b.x - z.x, b.y - z.y) < z.r) damp += 5;
    }
    if (b.z === 0) {
      const c = F.cup0;
      if (c && F.cupState < 2 && !b.kind) { const dx = c.x - b.x, dy = c.y - b.y, dist = Math.hypot(dx, dy); if (dist < c.r) { if (dist > 1e-3) { const f = c.k * G * (dist / c.r); ax += dx / dist * f; ay += dy / dist * f; } damp += 4; const st = dist < c.r * 0.8; if (st && !b.seated) tick(110, 0.7); b.seated = st; } else b.seated = false; }
      for (const h of F.holes) { if (h.cover && !h.cover.gone) continue; const o = holeOpen(h, ft); if (o < 0.6) continue; const dx = h.x - b.x, dy = h.y - b.y, dist = Math.hypot(dx, dy), lip = h.r + 5; if (dist < lip && dist > 1e-3) { const f = 0.12 * G * (1 - dist / lip); ax += dx / dist * f; ay += dy / dist * f; } }
      if (F.mods.dome) { ax += G * F.mods.dome * b.x / F.R; ay += G * F.mods.dome * b.y / F.R; }
      if (F.exit && holeOpen(F.exit, ft) > 0.6) { const h = F.exit, dx = h.x - b.x, dy = h.y - b.y, dist = Math.hypot(dx, dy), lip = h.r + 5; if (dist < lip && dist > 1e-3) { const f = 0.12 * G * (1 - dist / lip); ax += dx / dist * f; ay += dy / dist * f; } }
      let on = null; for (const s of F.sheets) { if (s.gone) continue; const dx = b.x - s.x, dy = b.y - s.y, c2 = Math.cos(-s.rot), s2 = Math.sin(-s.rot); if (Math.abs(dx * c2 - dy * s2) < s.w / 2 && Math.abs(dx * s2 + dy * c2) < s.h / 2) { on = s; break; } }
      if (on && !b.onSheet && !b.kind) showSheet(on);
      if (on) damp += 1.1; if (on && !b.onSheet && !b.kind && Math.hypot(b.vx, b.vy) > 40) sfxRustle(); b.onSheet = on;
    } else { const d = b.deck, l = (b.x - d.ax) * d.nx + (b.y - d.ay) * d.ny; if (!d.rails) { const f = -G * 0.2 * (l / d.hw); ax += d.nx * f; ay += d.ny * f; } }
    b.vx += ax * dt; b.vy += ay * dt;
    let sp = Math.hypot(b.vx, b.vy);
    if (sp > 0) { const dec = (ROLL + damp * sp) * dt, f = dec >= sp ? 0 : 1 - dec / sp; b.vx *= f; b.vy *= f; sp *= f; }
    if (sp > VMAX) { b.vx *= VMAX / sp; b.vy *= VMAX / sp; }
    b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.z === 1) {
      const d = b.deck, rx = b.x - d.ax, ry = b.y - d.ay, t = rx * d.ux + ry * d.uy, l = rx * d.nx + ry * d.ny;
      if (t < 0 || t > d.len) { b.z = 0; b.deck = null; b.h = 0; }
      else {
        const ramp = t < d.rl || t > d.len - d.rl, lim = ramp ? d.rw - 10 : d.rails ? d.hw - 4 : null; b.h = deckH(d, t);
        if (lim != null) { if (Math.abs(l) > lim) { const s = Math.sign(l), push = (Math.abs(l) - lim) * s; b.x -= d.nx * push; b.y -= d.ny * push; const vl = b.vx * d.nx + b.vy * d.ny; if (vl * s > 0) { b.vx -= (1 + REST) * vl * d.nx; b.vy -= (1 + REST) * vl * d.ny; imp = Math.abs(vl); } } }
        else if (Math.abs(l) > d.hw) { b.z = 0; b.deck = null; b.h = 0; sfxThud(0.7); haptic(0); }
      }
      imp = Math.max(imp, bounds(b));
    } else {
      imp = collideStatic(b, mode3, now); imp = Math.max(imp, collideRotors(b), bounds(b), collideStatic(b, mode3, now));
    }
    if (imp > 35 && now - b.lastHit > 25) { b.lastHit = now; tick(imp); if (!b.kind) IH.flinch = Math.max(IH.flinch, clamp(imp / 700, 0, 1)); if (imp > 380) haptic(); }
    if (b.lock && Math.hypot(b.x - b.lock.x, b.y - b.lock.y) > 22) b.lock = null;
    if (b.z) continue;
    let gone = false;
    for (const h of F.holes) { const o = holeOpen(h, ft); if (o > 0.6 && Math.hypot(h.x - b.x, h.y - b.y) < h.r * o - 1.2) { dropBall(b, h, false); gone = true; break; } }
    if (gone) continue;
    if (F.exit && holeOpen(F.exit, ft) > 0.6 && Math.hypot(F.exit.x - b.x, F.exit.y - b.y) < F.exit.r * holeOpen(F.exit, ft) - 1.2) { dropBall(b, F.exit, !b.kind); continue; }
    if (F.pit) { const p = F.pads.find(q => b.x > q.x0 && b.x < q.x1 && b.y > q.y0 && b.y < q.y1); if (!p) { dropBall(b, { x: b.x, y: b.y, r: 11 }, false); continue; } if (!b.kind) { b.sx = p.sp[0]; b.sy = p.sp[1]; } }
    if (F.killY && b.y > F.killY) { b.state = 'gone'; b.t = 0; if (!b.kind) { drops++; runDrops++; updHUD(); sfxDrop(false); if (Math.random() < 0.5) toast('“The date slipped. That’s a learning.”', 2200); } continue; }
    if (b.kind) continue;
    if (F.checks) for (const c of F.checks) if (Math.hypot(c.x - b.x, c.y - b.y) < 26) { b.sx = c.x; b.sy = c.y; }
    for (const p of F.ports) if (!b.lock) for (const [ex, ey, ox, oy] of [[p.ax, p.ay, p.bx, p.by], [p.bx, p.by, p.ax, p.ay]]) if (b.state === 'roll' && Math.hypot(ex - b.x, ey - b.y) < p.r - 3) { b.state = 'port'; b.t = 0; b.vx = b.vy = 0; b.dest = { x: ox, y: oy }; tick(300, 0.5); }
    for (const s of F.shifts) { const inn = Math.hypot(s.x - b.x, s.y - b.y) < s.r; if (inn && !s.in) { cam3T = 1 - cam3T; sfxWhoosh(0.5); haptic(0); } s.in = inn; }
  }
  for (let i = 0; i < balls.length; i++) for (let j = i + 1; j < balls.length; j++) {
    const a = balls[i], b = balls[j]; if (a.state !== 'roll' || b.state !== 'roll' || a.z !== b.z) continue;
    let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy); if (d >= 2 * BALL_R || d < 1e-6) continue;
    dx /= d; dy /= d; const ov = (2 * BALL_R - d) / 2; a.x -= dx * ov; a.y -= dy * ov; b.x += dx * ov; b.y += dy * ov;
    const rv = (b.vx - a.vx) * dx + (b.vy - a.vy) * dy;
    if (rv < 0) { const jj = -(1 + 0.85) * rv / 2; a.vx -= jj * dx; a.vy -= jj * dy; b.vx += jj * dx; b.vy += jj * dy; if (-rv > 30 && now - a.lastHit > 25) { a.lastHit = now; tick(-rv * 1.2, 1.55); } }
    bounds(a); bounds(b);
  }
  const ch = F.chaser;
  if (ch && pb && pb.state === 'roll') {
    ch.t += dt;
    if (!ch.on) { if (ch.t > ch.wait) { const d = Math.hypot(pb.x, pb.y); ch.on = true; ch.t = 0; ch.x = d > 20 ? -pb.x / d * 150 : 0; ch.y = d > 20 ? -pb.y / d * 150 : -150; } }
    else {
      const dx = pb.x - ch.x, dy = pb.y - ch.y, d = Math.hypot(dx, dy) || 1; ch.x += dx / d * ch.speed * dt; ch.y += dy / d * ch.speed * dt;
      if (d < 13) { pb.state = 'gone'; pb.t = 0; drops++; runDrops++; updHUD(); sfxHonk(0.6); haptic(0); ch.on = false; ch.t = 0; toast('“Just circling back.”', 2200); }
    }
  }
  if (state === 'play' && pb) {
    if (!timerOn && pb.state === 'roll' && pb.vx * pb.vx + pb.vy * pb.vy > 400) timerOn = true;
    if (F.cup0 && F.cupState === 0) { if (pb.state === 'roll' && pb.seated && Math.hypot(pb.vx, pb.vy) < 90) { cupHold += dt; if (cupHold > 0.5) cupDone(); } else cupHold = 0; }
  }
}
function cupDone() {
  F.cupState = 1; timerOn = false; const t = tinOf(floorIdx), key = String(t), prev = best[key];
  if (prev == null || tinTimer < prev) { best[key] = tinTimer; store.set('tinBest', best); }
  stamp = { t: 0, dur: F.final ? 2.8 : 1.8, text: F.stamp || 'SOLVED!', sub: F.stampSub || fmt(tinTimer) + (drops ? '' : ' · clean run') }; stampGlow = 0.01;
  sfxWin(ROT[floorIdx] || 0); sfxStamp(); haptic(0);
}
function updStamp(dt) {
  if (stampGlow > 0) stampGlow += dt * 1.2; if (!stamp) return; stamp.t += dt;
  if (F.cupState === 1 && stamp.t > stamp.dur - 0.45) { F.cupState = 2; const c = F.cup0, pb = player(); F.exit = { x: c.x, y: c.y, r: c.r - 1 }; sfxClank(0.7); if (pb && pb.state === 'roll') dropBall(pb, F.exit, true); }
  if (stamp.t >= stamp.dur) { stamp = null; stampGlow = 0; }
}

// ---------- the deep dive ----------
let abyss = null;
const BITES = ['Play to win!', 'Winners only.', 'What’s the point of you?', 'Mine.', 'That’s a KPI.', 'Are you even trying to win?', 'Stop playing. Start winning.'];
function clownAt(c, dz) { const rho = c.mid ? 0 : lerp(c.rho, F.R * 0.97, smooth(dz / 650)); return [rho * Math.cos(c.a), rho * Math.sin(c.a)]; }
function abyssPhysics(dt) {
  const A = abyss, b = player(), G = GSET[sens], now = performance.now(); F.t += dt; A.t += dt; A.flash = Math.max(0, A.flash - dt * 2.5);
  if (!b) return; if (!timerOn && state === 'play') timerOn = true;
  if (b.state === 'spawn') { b.t += dt / 0.35; if (b.t >= 1) { b.state = 'roll'; b.t = 0; } }
  else if (b.state === 'fall') { b.t += dt / 0.4; if (b.t >= 1) { b.state = 'hidden'; startDescent(b); } return; }
  else if (b.state !== 'roll') return;
  if (A.phase === 'fall') {
    // adrift in the air: tilt pushes, drag holds
    let ax = G * tilt.x * 0.5, ay = G * tilt.y * 0.5; const left = ABY.end - A.z, r = Math.hypot(b.x, b.y);
    if (left < 320 && r < 105) { const f = 600 * (1 - left / 320); if (r > 1) { ax += b.x / r * f; ay += b.y / r * f; } else ax += f; }   // the funnel's mouth draws you to its rim
    b.vx += ax * dt; b.vy += ay * dt; const d = Math.exp(-2.2 * dt); b.vx *= d; b.vy *= d; b.x += b.vx * dt; b.y += b.vy * dt;
    const imp = bounds(b); if (imp > 60 && now - b.lastHit > 60) { b.lastHit = now; tick(imp, 0.7); }
    const z0 = A.z; A.v = Math.min(ABY.v, A.v + 60 * dt); A.z += A.v * dt; let near = 1e9;
    for (const c of F.clowns) {
      if (c.fed) continue; const dz = c.z - A.z; if (dz > 0 && dz < near) near = dz;
      if (c.z > z0 && c.z <= A.z) {
        const [x, y] = clownAt(c, 0), dx = b.x - x, dy = b.y - y, dd = Math.hypot(dx, dy) || 1;
        if (dd < c.r + 4) {   // bitten: spat back up the shaft. he has had his fill of you.
          c.fed = true; A.z -= 170; A.v = -40; b.vx += dx / dd * 320; b.vy += dy / dd * 320; A.flash = 1; drops++; runDrops++; updHUD();
          sfxHonk(0.5); sfxThud(0.8); haptic(0); toast('“' + BITES[(Math.random() * BITES.length) | 0] + '”', 2000); break;
        }
      }
    }
    if (near < 300 && A.t > A.chomp) { A.chomp = A.t + 0.2; sfxChomp(1 - near / 300); }
    if (A.z >= ABY.end) {
      A.phase = 'funnel'; A.r = clamp(Math.hypot(b.x, b.y), 70, 158); A.th = Math.atan2(b.y, b.x); sfxThud(1.2); sfxClank(0.5); haptic(0);
      $('#lvlNo').textContent = 'Top of funnel'; $('#lvlName').textContent = 'The Funnel'; toast('“Welcome to the funnel. Everything converts.”', 3400);
    }
  } else {
    // the funnel: around and around, always inward. you can lean against it. it does not matter.
    theta += 0.3 * dt; const cs = Math.cos(-theta), sn = Math.sin(-theta), gx = tilt.x * cs - tilt.y * sn, gy = tilt.x * sn + tilt.y * cs;
    const rad = clamp(gx * Math.cos(A.th) + gy * Math.sin(A.th), -0.4, 0.4), u = 1 - A.r / 160, vt = 150 + 190 * u;
    A.r = Math.min(160, A.r + (-(9 + 22 * u) + rad * 20) * dt); A.th += vt / Math.max(A.r, 14) * dt;
    b.x = A.r * Math.cos(A.th); b.y = A.r * Math.sin(A.th); b.vx = -Math.sin(A.th) * vt; b.vy = Math.cos(A.th) * vt;
    if (!A.said && A.r < 70) { A.said = 1; toast('“This is the point. This is the whole point.”', 3200); }
    if (A.r < F.exit.r - 2) dropBall(b, F.exit, true);
  }
}

// ---------- the oubliette ----------
let introT = 0, chatterAt = 0;
function say(list) { toast('“' + (memberLine() || list[(Math.random() * list.length) | 0]) + '”', 2600); }   // the Chamber gets into what he says
// in his last quarter he won't stop talking
function chatter() { if (tinOf(floorIdx) === 8 && state === 'play' && !desc && clock > chatterAt) { chatterAt = clock + 13 + Math.random() * 8; say(DEEP_QUIPS); } }
const MURMUR = JARGON.concat(['my AI is my team', 'we got deliverables', 'one more floor', 'more power', 'ship it', 'it has a point', 'it is important', 'it can do things', 'synergy', 'scale', 'my platform', 'my vision', 'leverage', 'circle back', 'unicorn']);
function crowdBall(x, y, st) { const rust = Math.random() < 0.3; return mkBall(x, y, { kind: rust ? 'rust' : 'crowd', state: st || 'roll', drag: Math.random() * 0.6 }); }
function startOubliette() {
  visits++; store.set('visits', visits); const r = mulberry32(visits * 31 + 5);
  oub = { t: 0, light: 1, peek: 0, sheets: [], next: 38, nose: false, said: 0, ended: false, lines: [
    { s: 'this is not a game.', at: 5, x: -18, y: -66, z: 8, r: -0.08 }, { s: 'it has a point.', at: 11, x: 30, y: -34, z: 7.5, r: 0.06 }, { s: 'it is important.', at: 17, x: -30, y: 50, z: 7.5, r: -0.04 },
    { s: 'it can do things.', at: 23, x: 22, y: 78, z: 7.5, r: 0.07 }, { s: 'play is for kids.', at: 30, x: 0, y: -94, z: 6.5, r: 0.02 }, { s: 'i won. i won. i won.', at: 36, x: 8, y: 12, z: 6.5, r: -0.03 }] };
  // everyone who came down before you. you are about to be one of them.
  const n = 34 + Math.min(visits - 1, 10) * 3;
  for (let i = 0, tries = 0; i < n && tries < 4000; tries++) { const a = r() * TAU, d = 24 + Math.sqrt(r()) * 84, x = d * Math.cos(a), y = d * Math.sin(a); if (balls.some(b => Math.hypot(b.x - x, b.y - y) < 17)) continue; balls.push(crowdBall(x, y)); i++; }
  oub.murmurs = []; oub.nextMurmur = 3; oub.nextFall = 12; oub.lost = false;
}
function updOubliette(dt) {
  const o = oub; o.t += dt; const t = o.t, r = Math.random;
  o.peek = t < 8 ? 0 : t < 52 ? Math.min(1, (t - 8) / 5) * (0.75 + 0.25 * Math.sin(t * 0.7)) : Math.max(0, 1 - (t - 52) / 1.5);
  if (!o.said && t > 35) { o.said = 1; toast('“There you are. I have so many sheets to show you.”', 4200); }
  if (t > o.next && o.sheets.length < 30 && t < 74) { o.next = t + 0.5 + r() * 1.2; const a = r() * TAU, d = r() * 92; o.sheets.push({ x: d * Math.cos(a), y: d * Math.sin(a), w: 32, h: 42, rot: (r() - 0.5) * 3, title: SHEET_TITLES[(r() * SHEET_TITLES.length) | 0], fall: 0 }); }
  for (const s of o.sheets) if (s.fall < 1) { s.fall += dt / 1.7; if (s.fall >= 1) { sfxRustle(); showSheet(s, true); } }
  if (!o.nose && t > 53) { o.nose = true; balls.push(mkBall(-tilt.x * 26, -tilt.y * 26, { kind: 'nose', col: '#d8362f' })); sfxHonk(0.55); toast('“Room for one more. Let me walk you through the deck.”', 4600); }
  const l0 = o.light; o.light = t < 60 ? 1 : Math.max(0, 1 - (t - 60) / 14); if (l0 > 0 && o.light === 0) sfxClank(0.35);
  // the others murmur; more keep falling in
  if (t > o.nextMurmur) { o.nextMurmur = t + 0.25 + r() * (t > 40 ? 0.35 : 0.8); const c = balls.filter(b => b.kind && b.kind !== 'nose' && b.state === 'roll'); if (c.length) o.murmurs.push({ b: c[(r() * c.length) | 0], w: MURMUR[(r() * MURMUR.length) | 0], t: 0 }); }
  for (const m of o.murmurs) m.t += dt; o.murmurs = o.murmurs.filter(m => m.t < 2.4);
  if (t > o.nextFall && t < 76 && balls.length < 110) { o.nextFall = t + 2.5 + r() * 4; const a = r() * TAU, d = r() * 40; balls.push(crowdBall(d * Math.cos(a), d * Math.sin(a), 'spawn')); setTimeout(() => sfxThud(1.2), 300); }
  if (!o.lost && t > 73) { o.lost = true; toast('“Which one were you?”', 3600); }
  if (!o.ended && t > 80) {
    o.ended = true; state = 'end';
    $('#endMeta').textContent = `You are one of ${balls.filter(b => b.kind !== 'nose').length} down here. ${FLOORS.length} floors · ${fmt(runTimer)} · ${runDrops} learning${runDrops === 1 ? '' : 's'}.`;
    $('#end').classList.add('show');
  }
}

// ---------- loop ----------
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now; clock += dt;
  updateTilt(dt);
  const playing = state === 'play' || state === 'end';
  if (desc) { desc.u += dt; if (desc.u >= desc.dur) finishDescent(); }
  else if (playing) {
    acc += dt; let n = 0; while (acc >= STEP && n < 24 && !desc) { physics(STEP); acc -= STEP; n++; } if (n === 24) acc = 0;
    updStamp(dt); if (oub) updOubliette(dt);
    const pb = player();
    if (F.cam3 && pb) cam3T = ((pb.state === 'fall' && pb.hole === F.exit) || pb.state === 'hidden') ? 0 : F.t > 0.9 ? 1 : 0;
    if (pb && F.shifts.length && (pb.state === 'fall' && pb.hole === F.exit)) cam3T = 0;
    const rate = pb && pb.state === 'fall' && pb.hole === F.exit ? 3.2 : 0.8; cam3 = clamp(cam3 + clamp(cam3T - cam3, -dt * rate, dt * rate), 0, 1);
    if (pb) { const v = ballView(pb) || pb, c = camFor(F, v), f = 1 - Math.exp(-dt * 7); let dx = c.x - cam.x; if (F.cube) dx -= F.ww * Math.round(dx / F.ww); cam.x += dx * f; cam.y += (c.y - cam.y) * f; }
    if (timerOn && state === 'play') { tinTimer += dt; runTimer += dt; }
  }
  reflBoost = Math.max(0, reflBoost - dt * 0.8); IH.flinch *= Math.exp(-dt * 5); IH.fall *= Math.exp(-dt * 2.5);
  $('#clock').textContent = fmt(tinTimer);
  audioFrame(playing && !desc); chatter(); if (avatarOn) drawAvatar();
  const t0 = performance.now(); draw(); drawMs = drawMs * 0.9 + (performance.now() - t0) * 0.1;
  requestAnimationFrame(frame);
}
