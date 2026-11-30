
// ---------- canvas / layout ----------
const cv = $('#c'), ctx = cv.getContext('2d');
let W = 0, H = 0, DPR = 1, cx = 0, cy = 0, availW = 300, availH = 500;
let F = null, floorIdx = 0, V = null, VN = null, balls = [];
let vpx = 0, vpy = 0, theta = 0, clock = 0;
const tilt = { x: 0, y: 0 };

function layout() {
  W = innerWidth; H = innerHeight; DPR = Math.min(3, devicePixelRatio || 1); DPR = Math.max(1, Math.min(DPR, Math.sqrt(4.2e6 / (W * H))));  // big tablets: keep the pixel count phone-sized so frames stay fast
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  const top = $('#top').getBoundingClientRect().bottom, bot = $('#bar').getBoundingClientRect().top;
  availH = Math.max(100, bot - top - 12); availW = W - 20; cx = W / 2; cy = top + 6 + availH / 2;
  sprites = {};
  if (F) { V = prep(F); const n = floorAt(floorIdx + 1); VN = n ? prep(n) : null; }
}
let noiseCv = null;
function noise() {
  if (noiseCv) return noiseCv;
  const n = document.createElement('canvas'); n.width = n.height = 128; const nc = n.getContext('2d'), id = nc.createImageData(128, 128);
  for (let i = 0; i < id.data.length; i += 4) { const v = Math.random(); if (v > 0.5) { id.data[i] = id.data[i + 1] = id.data[i + 2] = 40; id.data[i + 3] = (v - 0.5) * 34; } else { id.data[i] = id.data[i + 1] = id.data[i + 2] = 255; id.data[i + 3] = (0.5 - v) * 26; } }
  nc.putImageData(id, 0, 0); return (noiseCv = n);
}
function worldPath(c, G) { if (G.shape === 'round') circlePath(c, 0, 0, G.R); else { c.beginPath(); c.rect(-G.ww / 2, -G.wh / 2, G.ww, G.wh); } }
function facePath(c, G, k = 1) { if (G.shape === 'round') circlePath(c, 0, 0, G.R * k); else { c.beginPath(); c.rect(-G.w / 2 * k, -G.h / 2 * k, G.w * k, G.h * k); } }
function wallsPath(G) { if (!G._wp) { const p = new Path2D(); for (const poly of G.walls) poly.forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y)); G._wp = p; } return G._wp; }

const BODY = {
  tin: { metal: ['#ecebe7', '#8e9093', '#f8f8f5', '#6c6e72', '#d9dad6', '#85878a', '#f3f3f0', '#77797c', '#ecebe7'], inner: 'rgba(30,30,32,.55)' },
  brass: { metal: ['#f6e3a1', '#8f6a1e', '#fff3c4', '#7a5a17', '#e3c069', '#9a7526', '#f8e7ab', '#86641c', '#f6e3a1'], inner: 'rgba(40,28,6,.6)' },
  iron: { metal: ['#5c5a57', '#1f1e1d', '#6e6b66', '#161514', '#4a4744', '#242321', '#63605b', '#1b1a19', '#5c5a57'], inner: 'rgba(0,0,0,.65)' },
  wood: { lin: ['#b27a43', '#9a6433', '#7a4a22'], grain: 1, inner: '#3b2414' }, lacquer: { lin: ['#3a2a2a', '#1d1414', '#0e0909'], inner: '#000' },
  plastic: { flat: 1, inner: 'rgba(0,0,0,.4)' }, tent: { stripe: ['#c8372d', '#f3ead6'], inner: 'rgba(60,10,8,.55)' }, stone: { stone: 1, inner: 'rgba(0,0,0,.65)' }
};
function buildBody(G, k) {
  const cn = document.createElement('canvas'); cn.width = cv.width; cn.height = cv.height; const c = cn.getContext('2d'), ox = cx * DPR, oy = cy * DPR, st = BODY[G.body] || BODY.tin;
  const bg = c.createRadialGradient(ox, oy, 0, ox, oy, Math.max(cn.width, cn.height) * 0.75); bg.addColorStop(0, tinOf(G.idx) >= 8 ? '#1b1817' : '#2b241e'); bg.addColorStop(1, '#0c0a09');
  c.fillStyle = bg; c.fillRect(0, 0, cn.width, cn.height); c.setTransform(k, 0, 0, k, ox, oy);
  const round = G.shape === 'round', RO = round ? G.R + RIM : 0, x0 = round ? 0 : -G.w / 2 - FRAME, y0 = round ? 0 : -G.h / 2 - FRAME, bw = round ? 0 : G.w + 2 * FRAME, bh = round ? 0 : G.h + 2 * FRAME;
  const outer = () => { if (round) circlePath(c, 0, 0, RO); else rrPath(c, x0, y0, bw, bh, 16); };
  c.save(); c.shadowColor = 'rgba(0,0,0,.65)'; c.shadowBlur = 34 * k; c.shadowOffsetY = 12 * k; outer(); c.fillStyle = '#555'; c.fill(); c.restore();
  let fill;
  if (st.metal) {
    if (round && c.createConicGradient) fill = c.createConicGradient(-0.7, 0, 0); else fill = round ? c.createLinearGradient(-RO, -RO, RO, RO) : c.createLinearGradient(x0, y0, x0 + bw, y0 + bh);
    st.metal.forEach((s, i) => fill.addColorStop(i / (st.metal.length - 1), s));
  } else if (st.lin) { fill = c.createLinearGradient(0, round ? -RO : y0, 0, round ? RO : y0 + bh); st.lin.forEach((s, i) => fill.addColorStop(i / 2, s)); }
  else if (st.flat) fill = G.bodyCol || '#d8362f'; else if (st.stone) fill = '#57534d'; else fill = st.stripe[1];
  outer(); c.fillStyle = fill; c.fill();
  c.save(); outer(); c.clip();
  if (st.stripe) { if (round) PAT.burst(c, st.stripe[0], 36); else PAT.stripes(c, st.stripe[0], 12, 0.6); }
  if (st.grain) { const gr = mulberry32(99); for (let i = 0; i < 40; i++) { const y = y0 + gr() * bh; c.beginPath(); c.moveTo(x0, y); c.bezierCurveTo(-G.w / 4, y + gr() * 8 - 4, G.w / 4, y + gr() * 8 - 4, x0 + bw, y + gr() * 6 - 3); c.strokeStyle = `rgba(60,30,10,${gr() * 0.18 + 0.05})`; c.lineWidth = gr() * 1.5 + 0.4; c.stroke(); } }
  if (st.stone) { const r = mulberry32(5); PAT.bricks(c, r, ['#5f5a53', '#55514b', '#676159', '#4d4944'], '#1f1d1b', 34, 15); PAT.stains(c, r, 'rgba(0,0,0,.3)', 12); }
  if (st.flat) { const g = c.createLinearGradient(-200, -260, 200, 260); g.addColorStop(0, 'rgba(255,255,255,.45)'); g.addColorStop(0.4, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.3)'); c.fillStyle = g; c.fillRect(-B, -B, 2 * B, 2 * B); }
  c.restore();
  if (round) { circlePath(c, 0, 0, RO - 1); c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 1.2; c.stroke(); circlePath(c, 0, 0, G.R + 5); c.fillStyle = st.inner; c.fill(); circlePath(c, 0, 0, G.R + 5); c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = 0.8; c.stroke(); }
  else { rrPath(c, x0 + 1, y0 + 1, bw - 2, bh - 2, 15); c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 1.2; c.stroke(); rrPath(c, -G.w / 2 - 4, -G.h / 2 - 4, G.w + 8, G.h + 8, 4); c.fillStyle = st.inner; c.fill(); }
  // depth notches: one per floor of this tin, the current one lit. downstairs, there is always one more.
  const t = tinOf(G.idx), j = G.idx - TINS[t][1], n = t === 8 ? j + 2 : t === 9 ? 3 : t >= 10 ? 0 : TINS[t][2];
  if (n > 1) for (let i = 0; i < n; i++) {
    let x, y; if (round) { const a = -Math.PI / 4 - (i - (n - 1) / 2) * 0.075; x = (G.R + RIM / 2 + 1) * Math.cos(a); y = (G.R + RIM / 2 + 1) * Math.sin(a); } else { x = G.w / 2 + FRAME / 2; y = -G.h / 2 + 30 + i * 12; }
    circlePath(c, x, y, 3); c.fillStyle = i === j ? '#ffd77a' : 'rgba(20,16,12,.55)'; c.fill(); c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 0.6; c.stroke();
  }
  return cn;
}
function drawHole(c, h, r = h.r) {
  const g = c.createRadialGradient(h.x + r * 0.25, h.y + r * 0.3, 0, h.x, h.y, r); g.addColorStop(0, '#000'); g.addColorStop(0.72, '#0b0807'); g.addColorStop(1, '#3a2e26');
  circlePath(c, h.x, h.y, r); c.fillStyle = g; c.fill();
  c.beginPath(); c.arc(h.x, h.y, Math.max(0.1, r - 0.7), -0.1, Math.PI * 0.6); c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 0.9; c.stroke();
  c.beginPath(); c.arc(h.x, h.y, r + 0.6, Math.PI * 0.9, Math.PI * 1.6); c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1.2; c.stroke();
}
function drawDimple(c, d) {
  circlePath(c, d.x, d.y, d.r + 2.4); c.strokeStyle = 'rgba(0,0,0,.32)'; c.lineWidth = 0.9; c.stroke();
  const g = c.createRadialGradient(d.x + d.r * 0.3, d.y + d.r * 0.35, d.r * 0.1, d.x, d.y, d.r); g.addColorStop(0, 'rgba(255,255,255,.22)'); g.addColorStop(0.55, 'rgba(0,0,0,.05)'); g.addColorStop(1, 'rgba(0,0,0,.32)');
  circlePath(c, d.x, d.y, d.r); c.fillStyle = g; c.fill();
  const g2 = c.createLinearGradient(d.x - d.r, d.y - d.r, d.x + d.r, d.y + d.r); g2.addColorStop(0, 'rgba(0,0,0,.3)'); g2.addColorStop(0.5, 'rgba(0,0,0,0)'); g2.addColorStop(1, 'rgba(255,255,255,.25)'); c.fillStyle = g2; c.fill();
}
function drawPeg(c, p, top) {
  if (!top) { circlePath(c, p.x, p.y, p.r); c.fillStyle = p.bumper ? '#5a0f0c' : '#4a3a14'; c.fill(); return; }
  if (p.bumper) { const g = c.createRadialGradient(p.x - p.r * 0.35, p.y - p.r * 0.4, p.r * 0.05, p.x, p.y, p.r); g.addColorStop(0, '#ff9a8c'); g.addColorStop(0.35, '#e23a31'); g.addColorStop(1, '#8a1612'); circlePath(c, p.x, p.y, p.r); c.fillStyle = g; c.fill(); if (!p.nose) { circlePath(c, p.x, p.y, p.r * 0.45); c.fillStyle = '#fff6dc'; c.fill(); } }
  else { const g = c.createRadialGradient(p.x - 1, p.y - 1, 0.2, p.x, p.y, p.r); g.addColorStop(0, '#fff8d8'); g.addColorStop(0.5, '#d8b25a'); g.addColorStop(1, '#6e5216'); circlePath(c, p.x, p.y, p.r); c.fillStyle = g; c.fill(); }
}
function drawHat(c, x, y, r, col, sym) {
  circlePath(c, x, y, r + 1.5); c.fillStyle = '#0c0c0e'; c.fill(); c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 0.7; c.stroke();
  circlePath(c, x, y, r - 2); c.strokeStyle = col; c.lineWidth = 2.6; c.stroke(); circlePath(c, x, y, r - 5.5); c.fillStyle = '#000'; c.fill();
  text(c, sym, x, y + 0.5, 7, col, { font: 'Georgia, serif' });
}

function prep(G) {
  const sc = Math.min(availW / G.extW, availH / G.extH), k = sc * DPR, th = G.theme;
  const WW = G.shape === 'round' ? G.extW : G.ww + 2 * FRAME, WH = G.shape === 'round' ? G.extH : G.wh + 2 * FRAME, tk = Math.min(k, 3600 / WW, 3600 / WH), fw = Math.ceil(WW * tk), fh = Math.ceil(WH * tk);
  const mkc = () => { const cn = document.createElement('canvas'); cn.width = fw; cn.height = fh; const c = cn.getContext('2d'); c.setTransform(tk, 0, 0, tk, fw / 2, fh / 2); return [cn, c]; };
  const [base, c] = mkc(), wp = wallsPath(G);
  c.save(); worldPath(c, G); c.clip();
  c.save(); if (G.pit) { c.beginPath(); for (const p of G.pads) c.rect(p.x0, p.y0, p.x1 - p.x0, p.y1 - p.y0); c.clip(); }
  const tm0 = txtMin; txtMin = TEXT_MIN / sc; c.fillStyle = th.paper; c.fillRect(-WW, -WH, 2 * WW, 2 * WH); G.decor(c); txtMin = tm0; if (G.props && !G.cam3) for (const p of G.props) propDraw(c, p, false);
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = c.createPattern(noise(), 'repeat'); c.fillRect(0, 0, fw, fh); c.restore();
  c.restore();
  if (!G.pit) for (const d of G.decks) { c.save(); c.filter = 'blur(3px)'; c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = d.hw * 2; c.beginPath(); c.moveTo(d.ax + 4, d.ay + 6); c.lineTo(d.bx + 4, d.by + 6); c.stroke(); c.restore(); }
  for (const h of G.holes) if (!h.blink) drawHole(c, h);
  if (G.cup0) drawDimple(c, G.cup0);
  if (G.exit0) { const e = G.exit0, g = c.createLinearGradient(e.x - e.r, e.y - e.r, e.x + e.r, e.y + e.r); g.addColorStop(0, '#fff2c2'); g.addColorStop(0.45, '#c99a3c'); g.addColorStop(1, '#6e5216'); circlePath(c, e.x, e.y, e.r + 1.3); c.strokeStyle = g; c.lineWidth = 2.6; c.stroke(); circlePath(c, e.x, e.y, e.r + 6); c.setLineDash([1.5, 3]); c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 0.9; c.stroke(); c.setLineDash([]); }
  for (const p of G.plates) { circlePath(c, p.x, p.y, p.r); c.fillStyle = '#2b2d30'; c.fill(); c.strokeStyle = '#8a8d91'; c.lineWidth = 1.2; c.stroke(); }
  for (const p of G.ports) { drawHat(c, p.ax, p.ay, p.r, p.col, p.sym); drawHat(c, p.bx, p.by, p.r, p.col, p.sym); }
  for (const s of G.sheets) if (!s.cover || G.cam3) drawSheet(c, s);
  for (const s of G.shifts) { circlePath(c, s.x, s.y, s.r); c.fillStyle = '#fbfaf5'; c.fill(); c.strokeStyle = '#2a201a'; c.lineWidth = 1; c.stroke(); rrPath(c, s.x - 9, s.y - 3.5, 8, 7, 1.5); c.fillStyle = '#d8362f'; c.fill(); rrPath(c, s.x + 1, s.y - 3.5, 8, 7, 1.5); c.fillStyle = '#22a3c4'; c.fill(); c.strokeStyle = '#2a201a'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(s.x - 1, s.y - 1); c.lineTo(s.x + 1, s.y - 1); c.stroke(); }
  if (G.relief) relief(base, tk * 0.55, G.relief);
  // a second floor texture for the 3D camera: walls that are only real in 2D become paint
  let base3 = null;
  if (G.walls3.length) {
    base3 = document.createElement('canvas'); base3.width = fw; base3.height = fh; const c3 = base3.getContext('2d'); c3.drawImage(base, 0, 0); c3.setTransform(tk, 0, 0, tk, fw / 2, fh / 2); c3.lineCap = 'round';
    c3.strokeStyle = th.wall; c3.globalAlpha = 0.55; c3.lineWidth = G.wallT * 0.7; c3.setLineDash([5, 5]); for (const p of G.walls2) { c3.beginPath(); p.forEach(([x, y], i) => i ? c3.lineTo(x, y) : c3.moveTo(x, y)); c3.stroke(); }
    c.save(); c.lineCap = 'round'; c.strokeStyle = G.col3; c.globalAlpha = 0.6; c.lineWidth = G.wallT * 0.7; c.setLineDash([5, 5]); for (const p of G.walls3) { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); } c.restore();
  }
  if (G.idx > 0 && !G.oub && !G.abyss) { circlePath(c, G.start.x, G.start.y, 10.5); c.setLineDash([1.6, 2.6]); c.lineWidth = 1; c.strokeStyle = G.theme.paper < '#8' ? 'rgba(255,255,255,.3)' : 'rgba(0,0,0,.4)'; c.stroke(); c.setLineDash([]); }
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = (2 + G.wallH * 0.35) * tk; c.shadowOffsetX = (1 + G.wallH * 0.12) * tk; c.shadowOffsetY = (1.6 + G.wallH * 0.2) * tk;
  c.strokeStyle = th.lo; c.lineWidth = G.wallT; c.stroke(wp); for (const p of G.pegs) { circlePath(c, p.x, p.y, p.r); c.fillStyle = th.lo; c.fill(); } c.restore();
  if (!G.pit && !G.cube) { c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 12 * tk; c.shadowOffsetX = 2 * tk; c.shadowOffsetY = 4 * tk; c.strokeStyle = '#000'; c.lineWidth = 24; if (G.shape === 'round') { circlePath(c, 0, 0, G.R + 12); c.stroke(); } else c.strokeRect(-G.ww / 2 - 12, -G.wh / 2 - 12, G.ww + 24, G.wh + 24); c.restore(); }
  c.restore();
  const [side, cs] = mkc(); cs.lineCap = 'round'; cs.lineJoin = 'round'; cs.strokeStyle = th.lo; cs.lineWidth = G.wallT; cs.stroke(wp); for (const p of G.pegs) drawPeg(cs, p, false);
  const [top, ct] = mkc(); ct.lineCap = 'round'; ct.lineJoin = 'round'; ct.strokeStyle = th.wall; ct.lineWidth = G.wallT; ct.stroke(wp);
  ct.save(); ct.translate(-0.4, -0.55); ct.strokeStyle = th.hi; ct.globalAlpha = 0.8; ct.lineWidth = G.wallT * 0.32; ct.stroke(wp); ct.restore(); for (const p of G.pegs) drawPeg(ct, p, true);
  return { F: G, k, tk, sc, fw, fh, base, base3, side, top, body: buildBody(G, k) };
}
let sprites = {};
function sprite(k, kind, col) {
  if (kind === 'steel' && NET.motif > 0.5 && netAllow) { const m = memberSprite(k); if (m) return m; }
  const key = (k * 100 | 0) + kind + (col || ''); if (sprites[key]) return sprites[key];
  const rr = BALL_R * k, size = Math.ceil(rr * 2 + 4), m = size / 2, cn = document.createElement('canvas'); cn.width = cn.height = size; const c = cn.getContext('2d');
  const g = c.createRadialGradient(m - rr * 0.35, m - rr * 0.42, rr * 0.02, m, m, rr);
  if (kind === 'steel') { g.addColorStop(0, '#ffffff'); g.addColorStop(0.1, '#eef1f4'); g.addColorStop(0.34, '#aab1b8'); g.addColorStop(0.64, '#545b62'); g.addColorStop(0.88, '#24282c'); g.addColorStop(1, '#3f454a'); }
  else if (kind === 'rust') { g.addColorStop(0, '#b98a62'); g.addColorStop(0.4, '#7a4a2e'); g.addColorStop(1, '#2a160c'); }
  else { g.addColorStop(0, '#ffffff'); g.addColorStop(0.18, col); g.addColorStop(0.8, col); g.addColorStop(1, 'rgba(0,0,0,.75)'); }
  circlePath(c, m, m, rr); c.fillStyle = g; c.fill();
  if (kind !== 'steel') { const g2 = c.createRadialGradient(m + rr * 0.3, m + rr * 0.4, rr * 0.2, m, m, rr); g2.addColorStop(0, 'rgba(0,0,0,0)'); g2.addColorStop(1, 'rgba(0,0,0,.4)'); c.fillStyle = g2; c.fill(); }
  if (kind === 'rust') { const r = mulberry32(7); c.save(); circlePath(c, m, m, rr); c.clip(); for (let i = 0; i < 14; i++) { circlePath(c, m + (r() - 0.5) * 2 * rr, m + (r() - 0.5) * 2 * rr, rr * (0.08 + r() * 0.16)); c.fillStyle = `rgba(${40 + r() * 60 | 0},${20 + r() * 20 | 0},10,.5)`; c.fill(); } c.restore(); }
  else { c.fillStyle = 'rgba(255,255,255,.95)'; c.beginPath(); c.ellipse(m - rr * 0.36, m - rr * 0.4, rr * 0.18, rr * 0.12, -0.6, 0, TAU); c.fill(); }
  return (sprites[key] = cn);
}

// ---------- drawing a frame ----------
function img(v, c) { if (v.tk === v.k) ctx.drawImage(c, -v.fw / 2, -v.fh / 2); else { const q = v.k / v.tk; ctx.drawImage(c, -v.fw / 2 * q, -v.fh / 2 * q, v.fw * q, v.fh * q); } }
function lay(h, fn) { const s = 1 + h * PERSP * PK; ctx.save(); ctx.translate(vpx, vpy); ctx.scale(s, s); ctx.translate(-vpx, -vpy); fn(); ctx.restore(); }
function U(fn) { ctx.save(); ctx.scale(V.k, V.k); fn(ctx); ctx.restore(); }
function pt(x, y, h) { const s = 1 + h * PERSP * PK; return [(x * V.k - vpx) * s + vpx, (y * V.k - vpy) * s + vpy]; }
function flat(v, fx, fy, s) { ctx.save(); ctx.translate(fx, fy); ctx.scale(s, s); ctx.translate(-fx, -fy); img(v, v.base); img(v, v.top); ctx.restore(); }
function ballView(b) {
  if (b.state === 'roll') return { x: b.x, y: b.y, s: 1, a: 1 };
  if (b.state === 'gone' || b.state === 'hidden') return null;
  if (b.state === 'spawn') { const t = b.t, e = 1 - (1 - t) * (1 - t); return { x: b.x, y: b.y, s: 1.45 - 0.45 * e, a: Math.min(1, t * 2.5), lift: (1 - e) * 0.9 }; }
  if (b.state === 'port') { const e = smooth(b.t); return { x: b.x, y: b.y, s: 1 - 0.8 * e, a: 1 - e * 0.6 }; }
  const e = smooth(b.t), ex = b.hole === F.exit;
  return { x: lerp(b.fx, b.hole.x, e), y: lerp(b.fy, b.hole.y, e), s: 1 - (ex ? 0.5 : 0.38) * e, a: 1, dark: Math.min(0.9, e * (ex ? 0.7 : 1.1)) };
}
function drawBalls(z) {
  const k = V.k, rr = BALL_R * k;
  for (const b of balls) {
    if ((b.z || 0) !== z) continue; const v = ballView(b); if (!v) continue;
    const sp = sprite(k, b.kind === 'jug' ? (b.rust ? 'rust' : 'col') : b.kind === 'rust' ? 'rust' : b.kind === 'nose' ? 'col' : 'steel', b.col), half = sp.width / 2;
    lay((b.h || 0) + BALL_R, () => {
      ctx.save(); if (b.state === 'fall') { circlePath(ctx, b.hole.x * k, b.hole.y * k, b.hole.r * k + rr * (1 - b.t) * 0.9); ctx.clip(); }
      ctx.globalAlpha = v.a; ctx.translate(v.x * k, v.y * k); ctx.scale(v.s, v.s); ctx.drawImage(sp, -half, -half);
      if (v.dark) { ctx.globalAlpha = v.dark; circlePath(ctx, 0, 0, rr); ctx.fillStyle = '#000'; ctx.fill(); } ctx.restore();
    });
  }
}
function drawShadows(z) {
  const k = V.k, rr = BALL_R * k;
  for (const b of balls) {
    if ((b.z || 0) !== z) continue; const v = ballView(b); if (!v || b.state === 'fall') continue;
    lay(b.h || 0, () => { const x = v.x * k, y = v.y * k, r = rr * v.s, lift = v.lift || 0, sx = x + r * (0.3 + lift), sy = y + r * (0.45 + lift), g = ctx.createRadialGradient(sx, sy, 0, sx, sy, r * (1.25 + lift * 0.8)); g.addColorStop(0, `rgba(0,0,0,${0.5 * v.a * (1 - lift * 0.5)})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(x - r * 3, y - r * 3, r * 6, r * 6); });
  }
}
function drawDyn(c, top) {
  const th = F.theme; c.lineCap = 'round'; c.lineJoin = 'round';
  for (const r of F.rotors) {
    c.save(); c.translate(r.x, r.y); c.rotate(r.ang);
    if (r.polys) { c.beginPath(); for (const p of r.polys) p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.strokeStyle = top ? th.wall : th.lo; c.lineWidth = F.wallT + 0.5; c.stroke(); if (top) { c.strokeStyle = th.hi; c.globalAlpha = 0.7; c.lineWidth = 1.2; c.stroke(); c.globalAlpha = 1; } }
    for (const [x, y, rad] of r.circs) { circlePath(c, x, y, rad); if (top) { c.fillStyle = '#f4eedd'; c.fill(); circlePath(c, x - rad * 0.25, y - rad * 0.3, rad * 0.45); c.fillStyle = 'rgba(255,255,255,.8)'; c.fill(); } else { c.fillStyle = '#9d957c'; c.fill(); } }
    c.restore();
  }
  for (const g of F.gates) { const f = 1 - g.o; if (f < 0.04) continue; c.beginPath(); c.moveTo(g.ax, g.ay); c.lineTo(g.ax + (g.bx - g.ax) * f, g.ay + (g.by - g.ay) * f); c.strokeStyle = top ? '#55585c' : '#0e0e0f'; c.lineWidth = F.wallT; c.stroke(); if (top) { c.setLineDash([0.5, 4]); c.strokeStyle = '#c9ccd0'; c.lineWidth = 1.6; c.stroke(); c.setLineDash([]); } }
}
function drawDecks() {
  const k = V.k;
  for (const d of F.decks) {
    const iron = d.style === 'iron', fill = iron ? '#3a3d40' : '#c9a05a', edge = iron ? '#9da1a6' : '#6b4523', rung = iron ? 'rgba(255,255,255,.22)' : 'rgba(80,45,15,.55)';
    const P = (t, l) => { const [x, y] = d.P(t, l); return pt(x, y, deckH(d, t)); };
    ctx.lineCap = 'round'; ctx.strokeStyle = iron ? '#18191a' : '#4a2f1c'; ctx.lineWidth = 2.2 * k;
    for (const t of [d.rl, d.len - d.rl]) for (const l of [-d.hw, d.hw]) { const [x, y] = d.P(t, l), a = pt(x, y, 0), b = pt(x, y, d.H); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
    const quad = (t0, l0, t1, l1) => { const q = [P(t0, -l0), P(t0, l0), P(t1, l1), P(t1, -l1)]; ctx.beginPath(); q.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); };
    quad(0, d.rw, d.rl, d.rw); quad(d.len, d.rw, d.len - d.rl, d.rw); quad(d.rl - 0.5, d.hw, d.len - d.rl + 0.5, d.hw);
    ctx.strokeStyle = rung; ctx.lineWidth = 1.1 * k;
    for (let t = 5; t < d.len; t += 9) { const w = (t < d.rl || t > d.len - d.rl) ? d.rw : d.hw, a = P(t, -w), b = P(t, w); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
    ctx.strokeStyle = edge; ctx.lineWidth = 1.6 * k;
    for (const s of [-1, 1]) { ctx.beginPath(); [[0, d.rw], [d.rl, d.rw], [d.rl, d.hw], [d.len - d.rl, d.hw], [d.len - d.rl, d.rw], [d.len, d.rw]].forEach(([t, l], i) => { const p = P(t, s * l); i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }); ctx.stroke(); }
  }
}
function glass(k) {
  ctx.save(); ctx.rotate(-0.65); const off = (tilt.x * 0.6 - tilt.y * 0.5) * -70 * k, span = 200 * k, big = 600 * k, g = ctx.createLinearGradient(off - span, 0, off + span, 0);
  [[0, 0], [0.36, 0], [0.44, 0.07], [0.5, 0.12], [0.56, 0.05], [0.6, 0], [0.7, 0], [0.73, 0.06], [0.76, 0], [1, 0]].forEach(([p, a]) => g.addColorStop(p, `rgba(255,255,255,${a})`));
  ctx.fillStyle = g; ctx.fillRect(-big, -big, 2 * big, 2 * big); ctx.restore();
}
function player() { return balls.find(b => !b.kind); }
let reflBoost = 0;
function drawReflection(k) {
  const rf = REFL[floorIdx], Rp = (F.shape === 'round' ? F.R : F.w / 2) * k, mm = morphAt(floorIdx);
  ctx.save(); ctx.globalCompositeOperation = 'screen';
  if (F.chaser) { const ch = F.chaser, s = Rp * 0.5 / 173, pb = player(), dx = pb ? pb.x - ch.x : 0; ctx.globalAlpha = ch.on ? 0.55 * Math.min(1, ch.t / 1.5) : 0; ctx.translate(ch.x * k, ch.y * k); if (!headHalf(ctx, 0, 0, 400 * s, clamp(dx * 0.7, -60, 60))) { ctx.scale(s, s); founder(ctx, 0, -14.4, 180, mm, clock, { body: false }); } }
  else if (rf && floorIdx >= 20 && HEADS.turn && HEADS.jaw && FX.refl) {
    // far enough down, the face in the glass is the sculpted one. it watches the ball. sometimes it comes closer.
    const L = lunge(), s = Rp * Math.min(rf[1], 0.85) / 173 * (1 + 0.9 * L), hx = rf[2] * Rp * (1 - L) - tilt.x * 40 * k, hy = (rf[3] * Rp + 20 * k) * (1 - L) - tilt.y * 40 * k + Math.sin(clock * 0.4) * 3 * k, dark = F.theme.paper < '#8';
    const pb = player(), pv = (pb && ballView(pb)) || { x: cam.x, y: cam.y }, dx = (pv.x - cam.x) * k - hx, dy = (pv.y - cam.y) * k - hy;
    ctx.globalCompositeOperation = dark ? 'screen' : 'multiply'; ctx.globalAlpha = Math.min(0.75, (dark ? 0.2 : 0.2) + rf[0] + 0.3 * reflBoost + 0.45 * L);
    if (L > 0.03 || reflBoost > 0.35) headJaw(ctx, hx, hy, 600 * s, L > 0.03 ? L : gnashAt(clock) * 0.8); else headTurn(ctx, hx, hy, 600 * s, clamp(dx / Rp * 70, -60, 60), clamp(dy / Rp * 34, -22, 22));
  }
  else if (rf) { const s = Rp * rf[1] / 173; ctx.globalAlpha = Math.min(0.5, rf[0] * (1 + 4 * reflBoost)); ctx.translate(rf[2] * Rp - tilt.x * 40 * k, rf[3] * Rp - tilt.y * 40 * k + Math.sin(clock * 0.4) * 3 * k); ctx.scale(s, s); founder(ctx, 0, 0, 180, mm, clock); }
  ctx.restore();
}
function drawExitHole(k) {
  const e = F.exit; if (!e) return; const ex = e.x * k, ey = e.y * k, er = e.r * k;
  ctx.save(); circlePath(ctx, ex, ey, er); ctx.clip(); ctx.fillStyle = '#000'; ctx.fillRect(ex - er, ey - er, 2 * er, 2 * er);
  if (VN && !F.final) { const q = 0.86 * k / VN.k, s = VN.F.start; ctx.globalAlpha = 0.55; ctx.translate(ex - tilt.x * er * 0.6, ey - tilt.y * er * 0.6); ctx.scale(q, q); ctx.translate(-s.x * VN.k, -s.y * VN.k); img(VN, VN.base); img(VN, VN.top); }
  ctx.restore(); ctx.save(); circlePath(ctx, ex, ey, er); ctx.clip(); const g = ctx.createRadialGradient(ex, ey, er * 0.35, ex, ey, er); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.8)'); ctx.fillStyle = g; ctx.fillRect(ex - er, ey - er, 2 * er, 2 * er); ctx.restore();
}
function drawFloorLive(c) {
  const t = F.t || 0, pb = player();
  for (const h of F.holes) if (h.blink) { const o = holeOpen(h, t); if (o > 0.03) drawHole(c, h, h.r * o); else if (!h.eye) { circlePath(c, h.x, h.y, h.r); c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 0.8; c.setLineDash([2, 2]); c.stroke(); c.setLineDash([]); } if (h.eye && o < 0.97) { c.strokeStyle = '#2a201a'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(h.x - h.r, h.y); c.quadraticCurveTo(h.x, h.y + h.r * 0.5, h.x + h.r, h.y); c.stroke(); } }
  for (const p of F.plates) { circlePath(c, p.x, p.y, p.r - 3); c.fillStyle = p.on ? '#58d67a' : '#b33a30'; c.fill(); }
  for (const s of F.sheets) if (s.cover && !s.gone) drawLooseSheet(c, s);
  for (const z of F.zones) if (z.type === 'fan') { const g = 0.5 + 0.5 * Math.sin(t * TAU / z.gust), m = Math.hypot(z.fx, z.fy); c.strokeStyle = `rgba(255,255,255,${0.1 + 0.3 * g})`; c.lineWidth = 0.8; c.lineCap = 'round'; for (let i = 0; i < 9; i++) { const u = (i * 0.37 + t * (0.2 + 0.5 * g)) % 1, x = lerp(z.x0, z.x1, (i * 0.618) % 1) + z.fx / m * u * 40, y = lerp(z.y0, z.y1, (i * 0.381) % 1) + z.fy / m * u * 40; c.beginPath(); c.moveTo(x, y); c.lineTo(x + z.fx / m * 12, y + z.fy / m * 12); c.stroke(); } }
  if (F.live) F.live(c, t, pb);
  if (F.oub && oub) for (const s of oub.sheets) if (s.fall >= 1) drawSheet(c, s);
}
function darkness(k) {
  const pb = player(); if (!pb) return; let d = F.mods.dark, lx, ly, a = 0.95;
  if (F.oub) { if (!oub) return; d = 150 * oub.light + 16; lx = (-tilt.x * 26) * k; ly = (-tilt.y * 26) * k; a = 0.97; }
  else { if (!d) return; const v = ballView(pb) || pb, p = pt(v.x, v.y, BALL_R); lx = p[0]; ly = p[1]; d *= 1 + 0.03 * Math.sin(clock * 13) + 0.02 * Math.sin(clock * 7.3); }
  const big = 700 * k, g = ctx.createRadialGradient(lx, ly, d * k * 0.3, lx, ly, d * k); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${a})`); ctx.fillStyle = g; ctx.fillRect(-big, -big, 2 * big, 2 * big);
  if (F.oub) { const p = pt(pb.x, pb.y, BALL_R), g2 = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], 14 * k); g2.addColorStop(0, `rgba(200,210,220,${0.1 * oub.light})`); g2.addColorStop(1, 'rgba(200,210,220,0)'); ctx.fillStyle = g2; ctx.fillRect(p[0] - 20 * k, p[1] - 20 * k, 40 * k, 40 * k); }
}
function drawStamp() {
  const s = stamp; if (!s) return; const a = clamp(s.t / 0.1, 0, 1), sc = 1 + (1 - a) * 1.5, fade = clamp((s.dur - s.t) / 0.3, 0, 1);
  ctx.save(); ctx.translate(cx * DPR, cy * DPR); ctx.rotate(-0.16); ctx.scale(sc, sc); ctx.globalAlpha = a * fade;
  let fs = Math.min(W * 0.17, 84) * DPR; ctx.font = `${fs}px Rye, serif`; let w = ctx.measureText(s.text).width; const mw = W * DPR * 0.8; if (w > mw) { fs *= mw / w; ctx.font = `${fs}px Rye, serif`; w = mw; }
  const hh = fs * (s.sub ? 1.75 : 1.35); rrPath(ctx, -w / 2 - fs * 0.3, -fs * 0.72, w + fs * 0.6, hh, fs * 0.14); ctx.fillStyle = 'rgba(241,230,204,.9)'; ctx.fill(); ctx.strokeStyle = '#c8432f'; ctx.lineWidth = fs * 0.07; ctx.stroke();
  ctx.fillStyle = '#c8432f'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s.text, 0, 0);
  if (s.sub) { ctx.font = `500 ${fs * 0.2}px ${MONO}`; ctx.fillStyle = '#2a201a'; ctx.fillText(s.sub, 0, fs * 0.72); }
  ctx.restore();
}
function drawOubOverlay(k) {
  if (!oub) return;
  // light from the hatch, far above, and whoever is leaning over it
  const lx = -tilt.x * 26 * k, ly = -tilt.y * 26 * k, r = (10 + 26 * oub.light) * k;
  if (oub.light > 0.01) {
    const g = ctx.createRadialGradient(lx, ly, 0, lx, ly, r * 2.4); g.addColorStop(0, `rgba(255,236,190,${0.22 * oub.light})`); g.addColorStop(1, 'rgba(255,236,190,0)'); ctx.fillStyle = g; ctx.fillRect(lx - r * 3, ly - r * 3, r * 6, r * 6);
    if (oub.peek > 0) { ctx.save(); ctx.globalAlpha = 0.8 * oub.peek; ctx.translate(lx + r * (1.5 - oub.peek * 0.9), ly - r * 0.2); if (!headTurn(ctx, 0, 0, r * 2.7, clamp(-tilt.x * 160 - 20, -60, 60), 22)) { ctx.scale(r / 150, r / 150); founder(ctx, 0, 0, 100, 1, clock, { sil: true, body: false }); } ctx.restore(); }
  }
  ctx.save(); ctx.scale(k, k);
  for (const s of oub.sheets) if (s.fall < 1) { const e = s.fall; ctx.save(); ctx.globalAlpha = Math.min(1, e * 3); const q = 2.6 - 1.6 * e; ctx.translate(s.x * (1 - (1 - e) * 0.5), s.y * (1 - (1 - e) * 0.5)); ctx.scale(q, q); ctx.rotate(Math.sin(e * 9 + s.x) * 0.5); drawSheet(ctx, { ...s, x: 0, y: 0 }, true); ctx.restore(); }
  for (const m of oub.murmurs || []) { const a = Math.min(1, m.t / 0.4, (2.4 - m.t) / 0.8) * 0.75; if (a > 0) text(ctx, m.w, m.b.x, m.b.y - 13 - m.t * 6, 6, `rgba(226,216,196,${a})`, { font: MONO }); }
  oub.lines.forEach((l, i) => { const a = clamp((oub.t - l.at) / 2.5, 0, 1) * (0.25 + 0.5 * oub.light + 0.12); if (a > 0) text(ctx, l.s, l.x, l.y, l.z, `rgba(226,216,196,${a})`, { font: MARKER, rot: l.r }); });
  ctx.restore();
}
function clipFace(G, k) { facePath(ctx, G, k); ctx.clip(); }
function draw() {
  if (V) txtMin = TEXT_MIN / V.sc;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const ox = cx * DPR, oy = cy * DPR;
  if (desc) return drawDescent(ox, oy);
  const k = V.k, Hh = F.wallH, cs = Math.cos(-theta), sn = Math.sin(-theta), tbx = tilt.x * cs - tilt.y * sn, tby = tilt.x * sn + tilt.y * cs;
  vpx = -tbx * VANISH * k; vpy = -tby * VANISH * k;
  ctx.drawImage(V.body, 0, 0);
  ctx.save(); ctx.translate(ox, oy); clipFace(F, k); rotBegin(k);
  if (abyss && abyss.phase === 'fall') { drawAbyss(k); rotEnd(k); glass(k); drawNet(k); ctx.restore(); drawStamp(); return; }
  if (F.cube) { drawCube(k); rotEnd(k); glass(k); drawNet(k); ctx.restore(); drawStamp(); return; }
  if (cam3 > 0.002) { draw3D(k); rotEnd(k); glass(k); drawReflection(k); drawNet(k); ctx.restore(); drawStamp(); return; }
  ctx.save(); ctx.rotate(theta); ctx.translate(-cam.x * k, -cam.y * k);
  if (F.pit) { ctx.fillStyle = '#050505'; ctx.fillRect(-V.fw * 2, -V.fh * 2, 4 * V.fw, 4 * V.fh); if (VN) { ctx.save(); ctx.globalAlpha = 0.34; ctx.translate(-tilt.x * 70 * k, -tilt.y * 70 * k); const q = 0.5 * k / VN.k; ctx.scale(q, q); img(VN, VN.base); img(VN, VN.top); ctx.restore(); } U(c => { for (const p of F.pads) { c.fillStyle = '#16171a'; c.fillRect(p.x0 + 3, p.y0 + 5, p.x1 - p.x0, p.y1 - p.y0); } }); }
  img(V, V.base); drawExitHole(k); U(drawFloorLive); drawShadows(0);
  const K = Hh ? Math.max(2, Math.round(Hh / 2)) : 0; let done = false;
  for (let i = 1; i <= K; i++) { const h = Hh * i / K; if (h > BALL_R + 0.01 && !done) { drawBalls(0); done = true; } lay(h, () => { img(V, i < K ? V.side : V.top); U(c => drawDyn(c, i === K)); }); }
  if (!K && !F.oub) { img(V, V.top); U(c => drawDyn(c, true)); }
  if (!done) drawBalls(0);
  if (F.decks.length) { drawDecks(); drawShadows(1); drawBalls(1); }
  drawGhosts(k, (x, y) => { const p = pt(x, y, BALL_R); return [p[0], p[1], 1]; });
  if (stampGlow > 0 && F.cup0) U(c => { const p = Math.min(1, stampGlow), d = F.cup0; circlePath(c, d.x, d.y, d.r + 4 + p * 10); c.strokeStyle = `rgba(255,220,130,${0.6 * (1 - p)})`; c.lineWidth = 2; c.stroke(); });
  darkness(k);
  ctx.restore();
  if (F.oub) drawOubOverlay(k);
  rotEnd(k); glass(k); drawReflection(k); drawNet(k);
  ctx.restore();
  drawStamp();
}
function drawDescent(ox, oy) {
  const u = desc.u, D = desc.dur, a = clamp(u / 0.45, 0, 1), b = clamp((u - (D - 0.45)) / 0.45, 0, 1), xb = smooth((u - D / 2 + 0.12) / 0.24);
  ctx.drawImage(V.body, 0, 0); if (xb > 0) { ctx.globalAlpha = xb; ctx.drawImage(VN.body, 0, 0); ctx.globalAlpha = 1; }
  const A = xb < 0.5, v = A ? V : VN, k = v.k;
  ctx.save(); ctx.translate(ox, oy); clipFace(v.F, k); ctx.fillStyle = '#000'; ctx.fillRect(-v.fw, -v.fh, 2 * v.fw, 2 * v.fh);
  if (a < 1) { ctx.save(); ctx.translate(-cam.x * V.k, -cam.y * V.k); ctx.globalAlpha = 1 - smooth((a - 0.45) / 0.55); flat(V, desc.x * V.k, desc.y * V.k, 1 + 3 * a * a); ctx.restore(); }
  else if (b > 0 && !A && !VN.F.abyss) { const e = smooth(b), s = VN.F.start, cn = camFor(VN.F, s); ctx.save(); ctx.translate(-cn.x * k, -cn.y * k); ctx.globalAlpha = e; flat(VN, s.x * k, s.y * k, 0.8 + 0.2 * e); ctx.restore(); }
  if (D > 2 && a >= 1 && b <= 0) { ctx.strokeStyle = 'rgba(255,255,255,.07)'; ctx.lineWidth = 1.5 * k; for (let i = 0; i < 26; i++) { const t = i * 2.399, r0 = ((u * (1.2 + (i % 5) * 0.3) + i * 0.13) % 1), r = (20 + r0 * 240) * k; ctx.beginPath(); ctx.moveTo(Math.cos(t) * r, Math.sin(t) * r); ctx.lineTo(Math.cos(t) * r * 1.18, Math.sin(t) * r * 1.18); ctx.stroke(); } }
  glass(k); ctx.restore();
}

// ---------- the third dimension ----------
// Same floor, same physics; the camera comes down off the ceiling and sits behind the ball.
let cam3 = 0, cam3T = 0; const cam = { x: 0, y: 0 }, C3 = { x: 0, y: 0, z: 1, cp: 0, sp: 1, fl: 1, oy: 0 };
function proj(x, y, z) { const dx = x - C3.x, dy = y - C3.y, dz = z - C3.z, zc = -C3.cp * dy - C3.sp * dz, yc = -C3.sp * dy + C3.cp * dz; return [C3.fl * dx / zc, C3.oy - C3.fl * yc / zc, zc]; }
const shadeCache = {};
function shade(a, b, f) { const key = a + b + (f * 8 | 0); if (shadeCache[key]) return shadeCache[key]; const h = s => [1, 3, 5].map(i => parseInt(s.substr(i, 2), 16)), A = h(a), Bq = h(b), q = (f * 8 | 0) / 8; return (shadeCache[key] = `rgb(${A.map((v, i) => Math.round(lerp(v, Bq[i], q))).join(',')})`); }
function walls3(G) {
  if (G._w3) return G._w3; const out = [], push = (ax, ay, bx, by, dim, edge) => { const len = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.ceil(len / 46)); for (let i = 0; i < n; i++) out.push({ ax: lerp(ax, bx, i / n), ay: lerp(ay, by, i / n), bx: lerp(ax, bx, (i + 1) / n), by: lerp(ay, by, (i + 1) / n), dim, edge }); };
  for (const s of G.segs) if (!s.hid || s.dim === 3) push(s.ax, s.ay, s.ax + s.dx, s.ay + s.dy, s.dim);
  if (G.shape === 'rect') { const x = G.ww / 2, y = G.wh / 2; push(-x, -y, x, -y, 0, 1); push(-x, -y, -x, y, 0, 1); push(x, -y, x, y, 0, 1); }
  return (G._w3 = out);
}
function draw3D(k) {
  const m = smooth(cam3), pb = player() || { x: 0, y: 0 }, pv = ballView(pb) || pb, th = F.theme, Hh = F.wallH + 5 * m, mode3 = cam3T > 0.5;
  const phi = lerp(Math.PI / 2, 0.6, m), dist = lerp(640, 205, m);
  C3.cp = Math.cos(phi); C3.sp = Math.sin(phi); C3.x = lerp(0, pv.x, m); C3.y = lerp(0, pv.y, m) + C3.cp * dist; C3.z = C3.sp * dist; C3.fl = k * 640; C3.oy = m * 0.27 * F.h * k;
  const hw = F.w / 2 * k, hh = F.h / 2 * k, tex = (mode3 && V.base3) || V.base, tk = V.tk, fl = C3.fl, cp = C3.cp, sp = C3.sp, hc = C3.z, step = Math.max(2, Math.round(DPR * 0.9));
  ctx.fillStyle = '#050505'; ctx.fillRect(-hw, -hh, 2 * hw, 2 * hh);
  const yOf = sy => { const s = sy - C3.oy, den = s * cp + fl * sp; return den <= 1 ? null : C3.y + hc * (s * sp - fl * cp) / den; };
  for (let sy = -hh; sy < hh; sy += step) {
    const y1 = yOf(sy), y2 = yOf(sy + step); if (y1 == null || y2 == null) continue;
    const zc = -cp * ((y1 + y2) / 2 - C3.y) + sp * hc; if (zc < 6) continue;
    const s = fl / zc, src = y1 * tk + V.fh / 2, sh = (y2 - y1) * tk; if (src < 0 || src + sh > V.fh || sh <= 0) continue;
    ctx.drawImage(tex, 0, src, V.fw, sh, (-V.fw / 2 / tk - C3.x) * s, sy, V.fw / tk * s, step + 0.7);
  }
  const ell = (h, r, fill) => { const a = proj(h.x, h.y - r, 0), b = proj(h.x, h.y + r, 0), c0 = proj(h.x, h.y, 0); if (c0[2] < 8) return; ctx.beginPath(); ctx.ellipse(c0[0], (a[1] + b[1]) / 2, r * fl / c0[2], Math.abs(b[1] - a[1]) / 2, 0, 0, TAU); ctx.fillStyle = fill; ctx.fill(); };
  if (F.exit) ell(F.exit, F.exit.r, '#000');
  for (const h of F.holes) if (h.blink) { const o = holeOpen(h, F.t || 0); if (o > 0.03) ell(h, h.r * o, '#000'); }
  // everything that stands up, far to near
  const items = [];
  const quad = (w, Hq, cA, cB, hi) => { const p0 = proj(w.ax, w.ay, 0), p1 = proj(w.bx, w.by, 0); if (p0[2] < 10 || p1[2] < 10) return; items.push({ z: (p0[2] + p1[2]) / 2, q: [p0, p1, proj(w.bx, w.by, Hq), proj(w.ax, w.ay, Hq)], col: shade(cA, cB, Math.abs(w.bx - w.ax) / (Math.hypot(w.bx - w.ax, w.by - w.ay) || 1)), hi }); };
  for (const w of walls3(F)) { if (w.dim && (w.dim === 3) !== mode3) continue; if (w.edge) quad(w, Hh + 7, '#141211', '#2a2623', null); else if (w.dim === 3) quad(w, Hh, '#12647c', F.col3, '#bdefff'); else quad(w, Hh, th.lo, th.wall, th.hi); }
  for (const g of F.gates) { const f = 1 - g.o; if (f > 0.04) quad({ ax: g.ax, ay: g.ay, bx: g.ax + (g.bx - g.ax) * f, by: g.ay + (g.by - g.ay) * f }, Hh, '#0e0e0f', '#55585c', '#c9ccd0'); }
  for (const p of F.pegs) { const a = proj(p.x, p.y, 0); if (a[2] > 10) items.push({ z: a[2], peg: p, a, b: proj(p.x, p.y, Hh) }); }
  for (const b of balls) { const v = ballView(b); if (!v) continue; const c0 = proj(v.x, v.y, BALL_R); if (c0[2] > 10) items.push({ z: c0[2] - 0.5, ball: b, v, c0 }); }
  if (F.cam3 && floorIdx >= 20 && HEADS.turn && FX.giants) for (const g of giants(F).side) { const p = proj(g.x, g.y, 0); if (p[2] > 40) items.push({ z: p[2], giant: g, p }); }
  if (F.props && HEADS.props) for (const q of F.props) { const p = proj(q.x, q.y, 0); if (p[2] > 14) items.push({ z: p[2], prop: q, p }); }
  for (const g of IH.ghosts.values()) if (g.dx != null) { const c0 = proj(g.dx, g.dy, BALL_R); if (c0[2] > 10) items.push({ z: c0[2], ghost: c0 }); }
  items.sort((a, b) => b.z - a.z);
  for (const it of items) {
    if (it.giant) drawGiant(it);
    else if (it.ghost) { const r = BALL_R * fl / it.z; ctx.save(); ctx.globalAlpha = 0.45; ctx.drawImage(sprite(k, 'steel'), it.ghost[0] - r, it.ghost[1] - r, 2 * r, 2 * r); ctx.restore(); }
    else if (it.prop) { const h = it.prop.s * 1.5 * fl / it.z; ctx.beginPath(); ctx.ellipse(it.p[0], it.p[1], h * 0.34, h * 0.1, 0, 0, TAU); ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fill(); ctx.drawImage(HEADS.props, PROPI[it.prop.k][1] * 256, 0, 256, 256, it.p[0] - h / 2, it.p[1] - h * 0.86, h, h); }
    else if (it.q) { const q = it.q; ctx.beginPath(); ctx.moveTo(q[0][0], q[0][1]); for (let i = 1; i < 4; i++) ctx.lineTo(q[i][0], q[i][1]); ctx.closePath(); ctx.fillStyle = it.col; ctx.fill(); ctx.strokeStyle = it.col; ctx.lineWidth = 1; ctx.stroke(); if (it.hi) { ctx.strokeStyle = it.hi; ctx.lineWidth = Math.max(1, F.wallT * fl / it.z * 0.6); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(q[3][0], q[3][1]); ctx.lineTo(q[2][0], q[2][1]); ctx.stroke(); } }
    else if (it.peg) { const r = it.peg.r * fl / it.z; ctx.fillStyle = it.peg.bumper ? '#8a1612' : '#6e5216'; ctx.fillRect(it.a[0] - r, it.b[1], 2 * r, it.a[1] - it.b[1]); ctx.beginPath(); ctx.ellipse(it.b[0], it.b[1], r, r * 0.45, 0, 0, TAU); ctx.fillStyle = it.peg.bumper ? '#e23a31' : '#d8b25a'; ctx.fill(); }
    else {
      const b = it.ball, v = it.v, r = BALL_R * fl / it.z * v.s, g0 = proj(v.x, v.y, 0), sp2 = sprite(k, b.kind === 'jug' ? (b.rust ? 'rust' : 'col') : 'steel', b.col);
      if (b.state !== 'fall') { ctx.beginPath(); ctx.ellipse(g0[0] + r * 0.2, g0[1], r * 1.1, r * 0.42, 0, 0, TAU); ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fill(); }
      ctx.save(); ctx.globalAlpha = v.a; ctx.drawImage(sp2, it.c0[0] - r, it.c0[1] - r + (b.state === 'fall' ? r * smooth(b.t) * 1.2 : 0), 2 * r, 2 * r); if (v.dark) { ctx.globalAlpha = v.dark; circlePath(ctx, it.c0[0], it.c0[1] + r * smooth(b.t) * 1.2, r); ctx.fillStyle = '#000'; ctx.fill(); } ctx.restore();
    }
  }
  if (m > 0.05) { const g = ctx.createLinearGradient(0, -hh, 0, hh * 0.2); g.addColorStop(0, `rgba(0,0,0,${0.85 * m})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(-hw, -hh, 2 * hw, hh * 1.2); }
  if (F.mods.dark) { const p = proj(pv.x, pv.y, BALL_R), d = F.mods.dark * k * lerp(1, 2.4, m) * (1 + 0.03 * Math.sin(clock * 13)), g = ctx.createRadialGradient(p[0], p[1], d * 0.3, p[0], p[1], d); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.95)'); ctx.fillStyle = g; ctx.fillRect(-hw, -hh, 2 * hw, 2 * hh); }
  // out past the far wall, in the dark over the top of the maze: him, several times, turning to look
  if (F.cam3 && floorIdx >= 20 && HEADS.turn && m > 0.3 && FX.giants) {
    const hz = proj(C3.x, -F.wh / 2, Hh + 7); if (hz[2] > 20) { ctx.save(); ctx.beginPath(); ctx.rect(-hw, -hh, 2 * hw, hz[1] + hh + 1); ctx.clip();
      const gs = giants(F).far.map(g => ({ giant: g, p: proj(g.x, g.y, 0) })).filter(it => it.p[2] > 60).sort((a, b) => b.p[2] - a.p[2]); for (const it of gs) { it.z = it.p[2]; drawGiant(it); }
      const fg = ctx.createLinearGradient(0, hz[1] - 60 * k, 0, hz[1]); fg.addColorStop(0, 'rgba(0,0,0,0)'); fg.addColorStop(1, 'rgba(0,0,0,.85)'); ctx.fillStyle = fg; ctx.fillRect(-hw, hz[1] - 60 * k, 2 * hw, 60 * k + 1); ctx.restore(); }
  }
}

// ---------- looking down the shaft ----------
// Everything below the ball is drawn at scale f/(f+dz) about a vanishing point that leans with the tilt.
function drawAbyss(k) {
  const A = abyss, c = ctx, R = F.R, S = dz => ABY.f / (ABY.f + dz), px = -tilt.x * 30, py = -tilt.y * 30, tm = txtMin; txtMin = 0;
  const P = (x, y, s) => [x * s + px * (1 - s), y * s + py * (1 - s)], sp = ABY.sp, n0 = Math.ceil(A.z / sp), nEnd = Math.floor((ABY.end - 1) / sp), n1 = Math.min(n0 + 13, nEnd);
  const band = (n, s) => { const v = (n & 1 ? 96 : 76) * Math.pow(Math.min(1, s), 1.1); return `rgb(${v * 1.06 | 0},${v * 0.95 | 0},${v * 0.9 | 0})`; };
  c.save(); c.scale(k, k); c.lineCap = 'round';
  for (let n = n0 - 1; n <= n1; n++) {
    const s = S(n * sp - A.z), s2 = S(Math.min((n + 1) * sp, ABY.end) - A.z), [x, y] = P(0, 0, s);
    circlePath(c, x, y, R * s + 1); c.fillStyle = band(n, s); c.fill(); c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = 1.8 * Math.min(1.2, s); c.stroke();
    c.strokeStyle = 'rgba(0,0,0,.38)'; c.lineWidth = 1.2 * Math.min(1.2, s); c.beginPath();
    for (let j = 0; j < 12; j++) { const t = j * TAU / 12 + (n & 1) * TAU / 24, [x1, y1] = P(R * Math.cos(t), R * Math.sin(t), s), [x2, y2] = P(R * Math.cos(t), R * Math.sin(t), s2); c.moveTo(x1, y1); c.lineTo(x2, y2); }
    c.stroke();
    const th = R * (Math.min(s, 1.25) - s2);
    if (!(n & 1) && th > 9 && s < 1.25) { const sm = (Math.min(s, 1.25) + s2) / 2, [mx, my] = P(0, 0, sm); c.save(); c.translate(mx, my); arcText(c, n * sp > ABY.end - 760 ? 'PURPOSE' : WALLW[(n >> 1) % WALLW.length], R * sm, n * 2.4, th * 0.46, `rgba(232,179,60,${0.55 * Math.min(1, s)})`, th * 0.06); c.restore(); }
  }
  c.restore();
  // the bottom: fog, until the funnel comes into view
  const se = S(ABY.end - A.z);
  if (n1 === nEnd) { const [fx, fy] = P(0, 0, se); c.save(); c.translate(fx * k, fy * k); c.scale(se, se); img(V, V.base); c.restore(); }
  else { const sf = S((n1 + 1) * sp - A.z), [fx, fy] = P(0, 0, sf); circlePath(c, fx * k, fy * k, R * sf * k); c.fillStyle = '#040303'; c.fill(); }
  c.save(); c.scale(k, k); c.lineCap = 'round';
  const list = F.clowns.filter(q => !q.fed).map(q => [q, q.z - A.z]).filter(e => e[1] > -70 && e[1] < 1000).sort((a, b2) => b2[1] - a[1]);
  for (const [q, dz] of list) {
    const s = S(dz), [hx, hy] = clownAt(q, Math.max(0, dz)), [x, y] = P(hx, hy, s);
    c.globalAlpha = dz < 0 ? Math.max(0, 1 + dz / 70) : Math.min(1, 0.3 + s * 1.1);
    if (!q.mid) { const [wx, wy] = P(R * Math.cos(q.a), R * Math.sin(q.a), s); c.strokeStyle = '#241a2b'; c.lineWidth = 22 * s; c.beginPath(); c.moveTo(wx, wy); c.lineTo(x, y); c.stroke(); c.strokeStyle = '#a3202a'; c.lineWidth = 5 * s; c.stroke(); }
    c.save(); c.translate(x, y); c.rotate(q.mid ? 0 : q.a - Math.PI / 2); { const gn = 0.1 + 0.9 * Math.abs(Math.sin(clock * 9 + q.z)); if (!headJaw(c, 0, 0, 185 * s, gn)) founder(c, 0, 0, 46 * s, 1, clock + q.z, { body: false, gnash: gn }); } c.restore();
  }
  c.globalAlpha = 1; c.setLineDash([4, 5]); c.lineWidth = 1.6;
  for (const [q, dz] of list) if (dz > 0 && dz < 330) { const [x, y] = clownAt(q, 0); c.strokeStyle = `rgba(255,80,70,${0.75 * (1 - dz / 330)})`; circlePath(c, x, y, q.r); c.stroke(); }
  c.setLineDash([]); c.restore();
  const b = player(), v = b && ballView(b);
  if (v) { const sp2 = sprite(k, 'steel'), h = sp2.width / 2; c.save(); c.globalAlpha = v.a; c.translate(v.x * k, v.y * k); c.rotate(clock * 5); c.scale(1.15 * v.s, 1.15 * v.s); c.drawImage(sp2, -h, -h); c.restore(); }
  c.save(); c.scale(k, k); c.strokeStyle = 'rgba(255,255,255,.10)'; c.lineWidth = 1.2; c.beginPath();
  for (let i = 0; i < 22; i++) { const t = i * 2.399, u = (clock * (0.9 + (i % 5) * 0.22) + i * 0.137) % 1, r = (0.15 + u * u) * R; c.moveTo(Math.cos(t) * r, Math.sin(t) * r); c.lineTo(Math.cos(t) * r * 1.14, Math.sin(t) * r * 1.14); }
  c.stroke();
  if (A.flash > 0) { c.fillStyle = `rgba(200,20,30,${0.45 * A.flash})`; c.fillRect(-R - 20, -R - 20, 2 * R + 40, 2 * R + 40); }
  c.restore(); txtMin = tm;
}
