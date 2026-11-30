
// ---------- the sculpted head ----------
// A Blender sculpt of a real face (from the Scultera repo), its colour stripped, painted as a clown, and rendered
// into sprite sheets by tools/render/. heads_turn: 7x3 looking-at-you poses, then a 16-frame full turn.
// heads_jaw: six frames of the mouth opening. face_big: four big frames, used as a floor.
const HEADS = { turn: null, jaw: null, big: null, half: null, props: null }, PROPI = { gecko: [0, 1], trophy: [5, 2], dog: [6, 3], mug: [7, 4] };
function loadHeads() {
  let left = 5;
  for (const [k, src] of [['turn', 'heads_turn.webp'], ['jaw', 'heads_jaw.webp'], ['big', 'face_big.webp'], ['half', 'heads_half.webp'], ['props', 'props.webp']]) {
    const im = new Image(); im.onload = () => { HEADS[k] = im; if (!--left && F) layout(); }; im.onerror = () => { if (!--left && F) layout(); }; im.src = src;
  }
}
function headHalf(c, x, y, h, yaw) {
  const im = HEADS.half; if (!im) return false; const col = clamp(Math.round((yaw + 60) / 20), 0, 6), w = h * 5 / 6;
  c.drawImage(im, col * 200, 0, 200, 240, x - w / 2, y - h * 0.58, w, h); return true;
}
// a prop lying on the board (seen from above) or standing on it
function propDraw(c, p, standing) {
  const im = HEADS.props; if (!im) return; const s = p.s;
  c.save(); c.translate(p.x, p.y); const g = c.createRadialGradient(s * 0.06, s * 0.1, s * 0.1, s * 0.06, s * 0.1, s * 0.5); g.addColorStop(0, 'rgba(0,0,0,.45)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(-s, -s, 2 * s, 2 * s);
  c.rotate(p.rot || 0); c.drawImage(im, PROPI[p.k][standing ? 1 : 0] * 256, 0, 256, 256, -s / 2, -s / 2, s, s); c.restore();
}
// each draws the head centred on (x, y) in a frame h tall (the head itself is about 0.62 h), and says whether it could
function headTurn(c, x, y, h, yaw, pitch) {
  const im = HEADS.turn; if (!im) return false; const col = clamp(Math.round((yaw + 60) / 20), 0, 6), row = clamp(Math.round(pitch / 22) + 1, 0, 2), w = h * 5 / 6;
  c.drawImage(im, col * 200, row * 240, 200, 240, x - w / 2, y - h * 0.58, w, h); return true;
}
function headRing(c, x, y, h, deg) {
  const im = HEADS.turn; if (!im) return false; const i = ((Math.round(deg / 22.5) % 16) + 16) % 16, w = h * 5 / 6;
  c.drawImage(im, (i % 7) * 200, (3 + (i / 7 | 0)) * 240, 200, 240, x - w / 2, y - h * 0.58, w, h); return true;
}
function headJaw(c, x, y, h, open) {
  const im = HEADS.jaw; if (!im) return false; const i = clamp(Math.round(open * 5), 0, 5), w = h * 5 / 6;
  c.drawImage(im, i * 300, 0, 300, 360, x - w / 2, y - h * 0.58, w, h); return true;
}
const gnashAt = t => { const u = (t * 2.6) % 1; return u < 0.5 ? smooth(u / 0.5) : 1 - smooth((u - 0.5) / 0.5) * 1; };

// ---------- reality rot ----------
// How far the picture itself has gone. Nothing on the first sixteen floors; everything by the last of his.
function rotAt(i) {
  const t = tinOf(i), G = floorAt(i); if (!G || G.final || G.oub) return 0;
  if (G.abyss) return 0.75; if (t === 7) return 0.08 + 0.05 * (i - TINS[7][1]); if (t === 8) return 0.3 + 0.7 * (i - TINS[8][1]) / (TINS[8][2] - 1); return 0;
}
const FX = { echo: 1, refl: 1, giants: 1, wob: 1 };
let ROTL = 0, PK = 1, fb = null, fbx = null, glitchAt = 8, glitchT = 0, lungeAt = 20, lungeT = -9;
function rotBegin(k) {
  ROTL = state === 'play' || state === 'end' ? clamp(Math.max(rotAt(floorIdx), NET.weird, NET.depth * 0.5, clock - IH.tearT < 1.2 ? 0.6 : 0), 0, 1) : 0;
  PK = 1 + ROTL * (1.1 + 0.9 * Math.sin(clock * 0.7));          // the walls lean in and out
  if (ROTL > 0.05 && FX.wob) { const z = 1 + 0.014 * ROTL * Math.sin(clock * 0.9); ctx.scale(z, z); }   // breathing. (no turning: a turned canvas is slow to fill)
}
function rotEnd(k) {
  if (ROTL < 0.05 || !FX.echo) { if (fb) fb.live = false; return; }
  const hw = Math.ceil((F.shape === 'round' ? F.R : F.w / 2) * k), hh = Math.ceil((F.shape === 'round' ? F.R : F.h / 2) * k), q = 0.5, fw = Math.max(8, Math.round(hw * 2 * q)), fh = Math.max(8, Math.round(hh * 2 * q));
  if (!fb) { fb = document.createElement('canvas'); fbx = fb.getContext('2d'); }
  if (fb.width !== fw || fb.height !== fh) { fb.width = fw; fb.height = fh; fb.live = false; }
  // echo: the last frame, a little bigger and a little turned, laid back over this one
  if (fb.live && fb.idx === floorIdx) {
    ctx.save(); ctx.setTransform(1, 0, 0, 1, cx * DPR, cy * DPR); const dark = F.theme.paper < '#8' || F.abyss || F.cube;
    ctx.globalCompositeOperation = dark ? 'lighten' : 'source-over'; ctx.globalAlpha = (dark ? 0.55 : 0.2) * (0.35 + 0.65 * ROTL);
    ctx.rotate(0.012 * Math.sin(clock * 0.31)); const z = 1.02 + 0.03 * ROTL; ctx.scale(z, z); ctx.drawImage(fb, -hw, -hh, 2 * hw, 2 * hh); ctx.restore();
  }
  // tearing: now and then a few bands of the picture slip sideways
  if (clock > glitchAt) { glitchT = 0.16 + 0.2 * ROTL; glitchAt = clock + (15 - 10 * ROTL) * (0.6 + Math.random() * 0.8); }
  if (glitchT > 0) {
    glitchT -= 1 / 60; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); const ox = cx * DPR - hw, oy = cy * DPR - hh;
    if (fb.live) for (let i = 0; i < 4; i++) { const h = (6 + Math.random() * 30) * k * 0.4, y = Math.random() * (2 * hh - h), off = (Math.random() - 0.5) * 46 * k * ROTL; ctx.drawImage(fb, 0, y * q, fw, h * q, ox + off, oy + y, 2 * hw, h); }
    ctx.restore();
  }
  fbx.globalCompositeOperation = 'copy'; fbx.drawImage(cv, cx * DPR - hw, cy * DPR - hh, 2 * hw, 2 * hh, 0, 0, fw, fh); fb.live = true; fb.idx = floorIdx;
}
// now and then he comes right up to the glass
function lunge() {
  if (ROTL < 0.4 || !REFL[floorIdx] || F.chaser) { lungeAt = Math.max(lungeAt, clock + 8); return 0; }
  if (clock > lungeAt) { lungeT = clock; lungeAt = clock + 16 + Math.random() * 16; sfxChomp(0.9); setTimeout(() => sfxChomp(1), 240); }
  const u = (clock - lungeT) / 1.25; return u >= 0 && u < 1 ? Math.pow(Math.sin(Math.PI * u), 0.7) : 0;
}

// ---------- the cube ----------
// A side-on staircase wrapped around a four-sided tower. The tower turns as you roll round it; he is inside, turning to watch.
const CUBE_D = 560, CUBE_F = 0.92 * (560 - 100), CUBE = { H: 0, t: 0, spin: -9, next: 11 };
function cubeTex() {
  if (!V.cube) { const c = document.createElement('canvas'); c.width = V.fw; c.height = V.fh; const x = c.getContext('2d'); x.globalAlpha = 0.7; x.drawImage(V.base, 0, 0); x.globalAlpha = 1; x.drawImage(V.top, 0, 0); V.cube = c; }
  return V.cube;
}
function cubePt(x, y, A) {
  const j = Math.floor((x + 400) / 200), xc = -300 + j * 200, u = x - xc, rel = xc / 200 * (Math.PI / 2) - A, c = Math.cos(rel), s = Math.sin(rel), X = u * c + 100 * s, Z = -u * s + 100 * c, sc = CUBE_F / (CUBE_D - Z);
  return [X * sc, y * sc, sc, CUBE_D * c - 100, c];
}
function drawCube(k) {
  const c = ctx, A = cam.x / 200 * (Math.PI / 2), tex = cubeTex(), tk = V.tk, hh = F.wh / 2, dtc = Math.min(0.1, Math.max(0, clock - CUBE.t)); CUBE.t = clock;
  if (Math.abs(CUBE.H - A) > 7) CUBE.H = A; CUBE.H += (A - CUBE.H) * (1 - Math.exp(-dtc * 1.5));
  if (clock > CUBE.next) { CUBE.spin = clock; CUBE.next = clock + 13 + Math.random() * 9; }
  const su = (clock - CUBE.spin) / 2.4, turn = su >= 0 && su < 1 ? 360 * smooth(su) : 0;
  c.fillStyle = '#070608'; c.fillRect(-F.w / 2 * k - 2, -F.h / 2 * k - 2, F.w * k + 4, F.h * k + 4);
  const faces = [0, 1, 2, 3].map(j => { const rel = (-300 + j * 200) / 200 * (Math.PI / 2) - A, cs = Math.cos(rel), sn = Math.sin(rel); return { j, cs, sn, vis: CUBE_D * cs - 100 > 0 }; });
  const P = (f, u) => { const X = u * f.cs + 100 * f.sn, Z = -u * f.sn + 100 * f.cs, sc = CUBE_F / (CUBE_D - Z); return [X * sc * k, sc]; };
  const quad = f => { const [xa, sa] = P(f, -100), [xb, sb] = P(f, 100); c.beginPath(); c.moveTo(xa, -hh * sa * k); c.lineTo(xb, -hh * sb * k); c.lineTo(xb, hh * sb * k); c.lineTo(xa, hh * sa * k); c.closePath(); };
  // the far panes, seen from inside
  for (const f of faces) if (!f.vis) { quad(f); c.fillStyle = 'rgba(70,84,96,.16)'; c.fill(); c.strokeStyle = 'rgba(200,225,240,.22)'; c.lineWidth = 1.2 * k; c.stroke(); }
  // him
  const s0 = CUBE_F / CUBE_D, hs = 520 * s0 * k, bob = Math.sin(clock * 0.8) * 4 * k;
  c.save(); c.globalAlpha = 0.95; if (!headRing(c, 0, 10 * k + bob, hs, (CUBE.H - A) * 180 / Math.PI + turn)) { c.translate(0, bob); c.scale(k, k); founder(c, 0, 0, 62, 1, clock, { body: false }); } c.restore();
  // the near panes
  const N = 22;
  for (const f of faces) if (f.vis) {
    for (let i = 0; i < N; i++) {
      const u0 = -100 + i * 200 / N, [xa, sa] = P(f, u0), [xb, sb] = P(f, u0 + 200 / N), sm = (sa + sb) / 2; if (xb - xa < 0.25) continue;
      c.drawImage(tex, (-300 + f.j * 200 + u0) * tk + V.fw / 2, V.fh / 2 - hh * tk, 200 / N * tk, 2 * hh * tk, xa, -hh * sm * k, xb - xa + 0.7, 2 * hh * sm * k);
    }
    quad(f); c.fillStyle = `rgba(0,0,0,${clamp((1 - f.cs) * 0.75, 0, 0.6)})`; c.fill(); c.strokeStyle = 'rgba(214,236,250,.55)'; c.lineWidth = 1.4 * k; c.stroke();
  }
  const pt2 = (x, y) => { const p = cubePt(x, y, A); return [p[0] * k, p[1] * k, p[2], p[3], p[4]]; };
  c.lineCap = 'round';
  for (const g of F.gates) { const fo = 1 - g.o; if (fo < 0.04) continue; const a = pt2(g.ax, g.ay), b = pt2(g.ax + (g.bx - g.ax) * fo, g.ay + (g.by - g.ay) * fo); if (a[3] <= 0) continue; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.strokeStyle = '#55585c'; c.lineWidth = F.wallT * a[2] * k; c.stroke(); c.setLineDash([0.5 * k, 4 * k]); c.strokeStyle = '#e9ecf0'; c.lineWidth = 1.6 * k; c.stroke(); c.setLineDash([]); }
  if (F.exit) { const e = pt2(F.exit.x, F.exit.y); if (e[3] > 0) { const r = F.exit.r * e[2] * k; c.beginPath(); c.ellipse(e[0], e[1], Math.max(1, r * e[4]), r, 0, 0, TAU); c.fillStyle = '#000'; c.fill(); c.strokeStyle = '#e8b33c'; c.lineWidth = 1.6 * k; c.stroke(); } }
  for (const b of balls) {
    const v = ballView(b); if (!v) continue; const p = pt2(v.x, v.y); if (p[3] <= 0) continue;
    const sp = sprite(k, 'steel'), r = BALL_R * k * p[2] * v.s; c.save(); c.globalAlpha = v.a; c.drawImage(sp, p[0] - r, p[1] - r, 2 * r, 2 * r); if (v.dark) { c.globalAlpha = v.dark; circlePath(c, p[0], p[1], r); c.fillStyle = '#000'; c.fill(); } c.restore();
  }
}

// ---------- the giants ----------
// On the floors you walk through in three dimensions, he stands outside the walls, and turns his head.
function giants(G) {
  if (G._gi) return G._gi; const x = G.ww / 2, y = G.wh / 2, far = [], side = [];
  for (let i = -2; i <= 2; i++) far.push({ x: i * x * 0.46, y: -y - 46 - (i & 1) * 26, H: 118 - (i & 1) * 14 });
  for (const s of [-1, 1]) for (const v of [0.55, 0.05, -0.5]) side.push({ x: s * (x + 52), y: v * y + s * 30, H: 128 });
  return (G._gi = { far, side });
}
function drawGiant(it) {
  const g = it.giant, h = g.H * C3.fl / it.z / 0.62, u = ((clock + g.x * 0.013 + g.y * 0.007 + 40) % 21) / 2.6, turn = u < 1 ? 360 * smooth(u) : 0;
  const pb = player() || { x: 0, y: 0 }, yaw = Math.atan2(pb.x - g.x, (pb.y + 120) - g.y) * 180 / Math.PI + 7 * Math.sin(clock * 0.5 + g.x) + turn;
  ctx.save(); ctx.globalAlpha = smooth(cam3) * 0.96; headRing(ctx, it.p[0], it.p[1] - 0.34 * h + Math.sin(clock * 0.9 + g.x) * h * 0.02, h, yaw); ctx.restore();
}
