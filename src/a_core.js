(() => {
'use strict';
const TAU = Math.PI * 2, D2R = Math.PI / 180;
const BALL_R = 8, RIM = 16, FRAME = 18, PERSP = 0.006, VANISH = 200, B = 270;
const STEP = 1 / 240, ROLL = 30, DAMP = 0.25, REST = 0.32, VMAX = 1400;
const GSET = [3000, 4500, 7000];
const $ = s => document.querySelector(s);

// ---------- storage ----------
const store = {
  get(k, d) { try { const v = localStorage.getItem('steelie.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('steelie.' + k, JSON.stringify(v)); } catch (e) {} }
};
let best = store.get('tinBest', {});
let maxTin = store.get('maxTin', 0);
let sens = store.get('sens', 1);
let muted = store.get('muted', false);
let visits = store.get('visits', 0);

// ---------- helpers ----------
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
function arcPts(x, y, r, a0, a1, step = 6) {
  const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) * r / step)), out = [];
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; out.push([x + r * Math.cos(a), y + r * Math.sin(a)]); }
  return out;
}
function ringWithGaps(x, y, r, gapAngles, gapLen, step) {
  const gw = gapLen / r;
  const gaps = gapAngles.map(a => ((a % TAU) + TAU) % TAU).sort((a, b) => a - b);
  if (!gaps.length) return [arcPts(x, y, r, 0, TAU, step)];
  const polys = [];
  for (let i = 0; i < gaps.length; i++) {
    const a0 = gaps[i] + gw / 2, a1 = (i + 1 < gaps.length ? gaps[i + 1] : gaps[0] + TAU) - gw / 2;
    if (a1 > a0) polys.push(arcPts(x, y, r, a0, a1, step));
  }
  return polys;
}
function circlePath(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); }
function rrPath(c, x, y, w, h, r) {
  c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r);
  c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h);
  c.quadraticCurveTo(x, y + h, x, y + h - r); c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath();
}
// Board text is drawn in board units; txtMin keeps it from landing under TEXT_MIN screen pixels on a phone.
const TEXT_MIN = 10; let txtMin = 0;
function arcText(c, text, r, centerAng, size, color, spacing = 1.5, font = 'Rye, Georgia, serif') {
  c.save(); size = Math.max(size, txtMin);
  c.font = `${size}px ${font}`; c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle';
  const chars = [...text]; let ws = chars.map(ch => c.measureText(ch).width);
  let total = ws.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1);
  if (total / r > Math.PI * 0.95) { const q = Math.PI * 0.95 * r / total; size *= q; spacing *= q; c.font = `${size}px ${font}`; ws = chars.map(ch => c.measureText(ch).width); total = ws.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1); }
  const bottom = Math.sin(centerAng) > 0.2;
  let acc = 0;
  for (let i = 0; i < chars.length; i++) {
    const mid = acc + ws[i] / 2;
    const a = bottom ? centerAng + total / (2 * r) - mid / r : centerAng - total / (2 * r) + mid / r;
    c.save(); c.translate(r * Math.cos(a), r * Math.sin(a)); c.rotate(bottom ? a - Math.PI / 2 : a + Math.PI / 2);
    c.fillText(chars[i], 0, 0); c.restore();
    acc += ws[i] + spacing;
  }
  c.restore();
}
function text(c, s, x, y, size, color, o = {}) {
  c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); if (o.flip) c.scale(-1, 1);
  c.font = `${Math.max(size, txtMin)}px ${o.font || 'Rye, Georgia, serif'}`; c.fillStyle = color; c.textAlign = o.align || 'center'; c.textBaseline = 'middle';
  if (o.alpha != null) c.globalAlpha = o.alpha;
  c.fillText(s, 0, 0); c.restore();
}
const MARKER = '"Permanent Marker", "Comic Sans MS", cursive', MONO = '"DM Mono", monospace', SHADE = '"Bungee Shade", Rye, serif';
function fmt(t) { const m = Math.floor(t / 60), s = t - m * 60; return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1); }

// ---------- pattern library ----------
const PAT = {
  fill(c, col) { c.fillStyle = col; c.fillRect(-B, -B, 2 * B, 2 * B); },
  bands(c, cols, radii) { radii.forEach((r, i) => { circlePath(c, 0, 0, r); c.fillStyle = cols[i % cols.length]; c.fill(); }); },
  burst(c, col, n, rot = 0, x = 0, y = 0) { c.fillStyle = col; for (let i = 0; i < n; i += 2) { c.beginPath(); c.moveTo(x, y); c.arc(x, y, 3 * B, rot + i * TAU / n, rot + (i + 1) * TAU / n); c.closePath(); c.fill(); } },
  stripes(c, col, w, ang = 0) { c.save(); c.rotate(ang); c.fillStyle = col; for (let x = -2 * B; x < 2 * B; x += 2 * w) c.fillRect(x, -2 * B, w, 4 * B); c.restore(); },
  harlequin(c, col, w, h) {
    c.fillStyle = col;
    for (let j = -Math.ceil(B / h); j <= B / h; j++) for (let i = -Math.ceil(B / w); i <= B / w; i++) {
      const x = i * w, y = j * h; c.beginPath(); c.moveTo(x, y - h / 2); c.lineTo(x + w / 2, y); c.lineTo(x, y + h / 2); c.lineTo(x - w / 2, y); c.closePath(); c.fill();
    }
  },
  dots(c, cols, sp, r) {
    let n = 0;
    for (let j = -Math.ceil(B / (sp * 0.866)); j <= B / (sp * 0.866); j++) for (let i = -Math.ceil(B / sp) - 1; i <= B / sp; i++) {
      circlePath(c, (i + (j & 1 ? 0.5 : 0)) * sp, j * sp * 0.866, r); c.fillStyle = cols[(n++ * 7 + j * 3 + 99) % cols.length]; c.fill();
    }
  },
  checker(c, col, s) { c.fillStyle = col; for (let j = -Math.ceil(B / s); j < B / s; j++) for (let i = -Math.ceil(B / s); i < B / s; i++) if ((i + j) & 1) c.fillRect(i * s, j * s, s, s); },
  chevron(c, col, s) {
    c.fillStyle = col;
    for (let y = -B - s; y < B + s; y += 2 * s) {
      c.beginPath();
      for (let x = -B, i = 0; x <= B + s; x += s, i++) c.lineTo(x, y + (i & 1 ? s : 0));
      for (let x = B + s, i = Math.ceil((2 * B + s) / s); x >= -B - 1e-6; x -= s, i--) c.lineTo(x, y + s + (i & 1 ? s : 0));
      c.closePath(); c.fill();
    }
  },
  stars(c, rnd, col, n, smin = 3, smax = 9, hw = B, hh = B) {
    c.fillStyle = col;
    for (let k = 0; k < n; k++) {
      const x = (rnd() * 2 - 1) * hw, y = (rnd() * 2 - 1) * hh, s = smin + rnd() * (smax - smin), a = rnd() * TAU;
      c.beginPath(); for (let i = 0; i < 10; i++) { const rr = i & 1 ? s * 0.42 : s, t = a + i * TAU / 10; c.lineTo(x + rr * Math.cos(t), y + rr * Math.sin(t)); } c.closePath(); c.fill();
    }
  },
  confetti(c, rnd, cols, n, hw = B, hh = B) {
    for (let k = 0; k < n; k++) { c.save(); c.translate((rnd() * 2 - 1) * hw, (rnd() * 2 - 1) * hh); c.rotate(rnd() * TAU); c.fillStyle = cols[(rnd() * cols.length) | 0]; c.fillRect(-3, -1.2, 6, 2.4); c.restore(); }
  },
  hypno(c, col, arms, twist) {
    c.fillStyle = col;
    for (let a = 0; a < arms; a++) {
      const p0 = a * TAU / arms, wdt = Math.PI / arms; c.beginPath();
      for (let r = 0; r <= 2 * B; r += 6) { const t = p0 + r * twist; c.lineTo(r * Math.cos(t), r * Math.sin(t)); }
      for (let r = 2 * B; r >= 0; r -= 6) { const t = p0 + wdt + r * twist; c.lineTo(r * Math.cos(t), r * Math.sin(t)); }
      c.closePath(); c.fill();
    }
  },
  bricks(c, rnd, cols, mortar, bw = 30, bh = 14) {
    PAT.fill(c, mortar);
    for (let j = -Math.ceil(B / bh), row = 0; j < B / bh; j++, row++) for (let x = -B - (row & 1 ? bw / 2 : 0); x < B; x += bw) {
      c.fillStyle = cols[(rnd() * cols.length) | 0]; c.fillRect(x + 0.8, j * bh + 0.8, bw - 1.6, bh - 1.6);
    }
  },
  flags(c, rnd, cols, mortar, s = 38) {
    PAT.fill(c, mortar);
    for (let j = -Math.ceil(B / s); j < B / s; j++) for (let i = -Math.ceil(B / s); i < B / s; i++) {
      const jx = rnd() * 5, jy = rnd() * 5; c.fillStyle = cols[(rnd() * cols.length) | 0];
      rrPath(c, i * s + 1 + jx * 0.3, j * s + 1 + jy * 0.3, s - 2.4 - jx * 0.4, s - 2.4 - jy * 0.4, 3); c.fill();
    }
  },
  curtain(c, a, b, w = 26) {
    for (let x = -B; x < B; x += w) { const g = c.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, a); g.addColorStop(0.5, b); g.addColorStop(1, a); c.fillStyle = g; c.fillRect(x, -B, w + 0.5, 2 * B); }
  },
  smiles(c, col, sp, r, lw = 1) {
    c.strokeStyle = col; c.fillStyle = col; c.lineWidth = lw; c.lineCap = 'round';
    for (let j = -Math.ceil(B / sp); j <= B / sp; j++) for (let i = -Math.ceil(B / sp); i <= B / sp; i++) {
      const x = (i + (j & 1 ? 0.5 : 0)) * sp, y = j * sp;
      circlePath(c, x - r * 0.38, y - r * 0.3, r * 0.1); c.fill(); circlePath(c, x + r * 0.38, y - r * 0.3, r * 0.1); c.fill();
      c.beginPath(); c.arc(x, y - r * 0.1, r * 0.62, 0.12 * Math.PI, 0.88 * Math.PI); c.stroke();
    }
  },
  tread(c, col, s = 9) {
    c.strokeStyle = col; c.lineWidth = 1.2; c.lineCap = 'round';
    for (let j = -Math.ceil(B / s); j <= B / s; j++) for (let i = -Math.ceil(B / s); i <= B / s; i++) {
      const x = i * s, y = j * s, d = (i + j) & 1 ? 1 : -1; c.beginPath(); c.moveTo(x - 2.4, y - 2.4 * d); c.lineTo(x + 2.4, y + 2.4 * d); c.stroke();
    }
  },
  stains(c, rnd, col, n, rmin = 20, rmax = 70, hw = B, hh = B) {
    for (let k = 0; k < n; k++) {
      const x = (rnd() * 2 - 1) * hw, y = (rnd() * 2 - 1) * hh, r = rmin + rnd() * (rmax - rmin), g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
  },
  cracks(c, rnd, col, n, hw = B, hh = B) {
    c.strokeStyle = col; c.lineWidth = 0.7;
    for (let k = 0; k < n; k++) { let x = (rnd() * 2 - 1) * hw, y = (rnd() * 2 - 1) * hh, a = rnd() * TAU; c.beginPath(); c.moveTo(x, y); for (let i = 0; i < 9; i++) { a += (rnd() - 0.5) * 1.3; x += Math.cos(a) * 9; y += Math.sin(a) * 9; c.lineTo(x, y); } c.stroke(); }
  },
  tallies(c, rnd, col, n, hw = B, hh = B) {
    c.strokeStyle = col; c.lineWidth = 0.9; c.lineCap = 'round';
    for (let k = 0; k < n; k++) {
      const x = (rnd() * 2 - 1) * hw, y = (rnd() * 2 - 1) * hh; c.save(); c.translate(x, y); c.rotate((rnd() - 0.5) * 0.5);
      for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(i * 3, -5 + rnd()); c.lineTo(i * 3 + rnd() - 0.5, 5); c.stroke(); }
      c.beginPath(); c.moveTo(-2, 4); c.lineTo(11, -4); c.stroke(); c.restore();
    }
  },
  grain(c, rnd, col, n, hw = B, hh = B) {
    for (let i = 0; i < n; i++) {
      const yy = (rnd() * 2 - 1) * hh, amp = rnd() * 6 + 2, fr = rnd() * 0.03 + 0.01, ph = rnd() * TAU, al = rnd() * 0.08 + 0.03;
      c.beginPath(); for (let x = -hw; x <= hw; x += 6) c.lineTo(x, yy + amp * Math.sin(x * fr + ph));
      c.strokeStyle = col.replace('A', al.toFixed(3)); c.lineWidth = 0.8 + amp * 0.15; c.stroke();
    }
  },
  smear(c, rnd, col, n, hw = 150, hh = 150) {
    c.strokeStyle = col; c.lineCap = 'round';
    for (let k = 0; k < n; k++) { const x = (rnd() * 2 - 1) * hw, y = (rnd() * 2 - 1) * hh, r = 14 + rnd() * 40, a = rnd() * TAU; c.lineWidth = 3 + rnd() * 6; c.beginPath(); c.arc(x, y, r, a, a + 0.5 + rnd() * 1.2); c.stroke(); }
  },
  // every style at once: each tile gets its own pattern
  patchwork(c, rnd, s = 64) {
    const P = [
      () => { PAT.fill(c, '#efe3c4'); PAT.burst(c, '#c8432f', 12); }, () => { PAT.fill(c, '#e7b23b'); PAT.dots(c, ['#5a3a22'], 14, 3); },
      () => { PAT.fill(c, '#1d2b4f'); PAT.harlequin(c, '#cfe3ee', 18, 28); }, () => { PAT.fill(c, '#f3ead6'); PAT.stripes(c, '#c8372d', 8); },
      () => { PAT.fill(c, '#111'); PAT.hypno(c, '#efe3c4', 6, 0.05); }, () => { PAT.fill(c, '#ead9b6'); PAT.checker(c, '#2a1f17', 10); },
      () => { PAT.fill(c, '#c8566a'); PAT.smiles(c, '#fff', 16, 6, 0.8); }, () => { PAT.bricks(c, rnd, ['#7b4a3a', '#6a3f33', '#8a5646'], '#2b201c', 20, 9); },
      () => { PAT.fill(c, '#2f5d73'); PAT.chevron(c, '#e8b33c', 8); }, () => { PAT.fill(c, '#f6f1e7'); PAT.dots(c, ['#d8362f', '#2f5d9a', '#e8b33c'], 16, 4.5); },
      () => { PAT.fill(c, '#3b2b52'); PAT.stars(c, rnd, '#e8b33c', 12, 3, 7, 30, 30); }, () => { PAT.curtain(c, '#4a0d14', '#a3202c', 12); }
    ];
    for (let j = -Math.ceil(B / s); j < B / s; j++) for (let i = -Math.ceil(B / s); i < B / s; i++) {
      c.save(); c.beginPath(); c.rect(i * s, j * s, s, s); c.clip(); c.translate(i * s + s / 2, j * s + s / 2); c.rotate(((rnd() * 4) | 0) * Math.PI / 2);
      P[(rnd() * P.length) | 0](); c.restore();
    }
  }
};

// ---------- the founder ----------
// An original clown: pale oval face, diamond eye marks, red nose, a smile slightly too wide.
function clownFace(c, x, y, s, o = {}) {
  c.save(); c.translate(x, y); c.scale(s / 100, s / 100);
  c.fillStyle = o.hair || '#e2662f';
  for (const sx of [-1, 1]) for (const [dx, dy, r] of [[76, -40, 30], [90, -8, 27], [68, -68, 24], [84, 22, 20]]) { circlePath(c, sx * dx, dy, r); c.fill(); }
  c.beginPath(); c.ellipse(0, 0, 72, 96, 0, 0, TAU); c.fillStyle = o.skin || '#f6f1e7'; c.fill();
  if (!o.bare) {
    for (const sx of [-1, 1]) {
      c.fillStyle = o.mark || '#2f5d9a'; c.beginPath(); c.moveTo(sx * 30, -66); c.lineTo(sx * 41, -30); c.lineTo(sx * 30, 6); c.lineTo(sx * 19, -30); c.closePath(); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.ellipse(sx * 30, -30, 11, 8, 0, 0, TAU); c.fill();
      c.fillStyle = '#111'; circlePath(c, sx * 30 + (o.lx || 0) * 5, -30 + (o.ly || 0) * 3, 4.2); c.fill();
      c.strokeStyle = '#2a201a'; c.lineWidth = 2.6; c.lineCap = 'round'; c.beginPath(); c.arc(sx * 30, -52, 22, Math.PI * (sx > 0 ? 1.18 : 1.42), Math.PI * (sx > 0 ? 1.58 : 1.82)); c.stroke();
      c.fillStyle = 'rgba(216,54,47,.5)'; circlePath(c, sx * 46, 22, 13); c.fill();
    }
    const g = o.grin == null ? 1 : o.grin;
    c.beginPath(); c.moveTo(-52, 34); c.quadraticCurveTo(0, 34 + 52 * g, 52, 34); c.quadraticCurveTo(0, 34 + 22 * g, -52, 34); c.closePath();
    c.fillStyle = '#b3202a'; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1.6; c.stroke();
    c.beginPath(); c.moveTo(-44, 38); c.quadraticCurveTo(0, 38 + 36 * g, 44, 38); c.strokeStyle = '#2a0a0c'; c.lineWidth = 2; c.stroke();
    circlePath(c, 0, 8, 15); c.fillStyle = '#d8362f'; c.fill(); circlePath(c, -5, 3, 4); c.fillStyle = 'rgba(255,255,255,.7)'; c.fill();
  }
  c.restore();
}
// One of his white sheets. He has so many.
const SHEET_TITLES = ['WHITE PAPER', 'KILLER APP', 'TERM SHEET', 'PITCH v9', 'ROADMAP', 'THE VISION', 'Q4: ONE MORE FLOOR', 'UBER FOR BALLS', 'BALL-AS-A-SERVICE', 'MONETIZE THE HOLE', 'SERIES A (SOON)', 'TAM: EVERYONE', 'PIVOT', '10x', 'SMILE.AI', 'IT WORKS ON MY MACHINE', 'GROUND FLOOR', 'WHY NOW', 'THE ASK', 'EXIT STRATEGY: NONE',
  'SYNERGY', 'PLATFORM PLAY', 'LEVERAGE THE BALL', 'DISRUPT GRAVITY', 'AI-FIRST', 'MY AI IS MY TEAM', 'DELIVERABLES', 'NORTH STAR METRIC', 'MOONSHOT', 'GO-TO-MARKET', 'BEST-IN-CLASS', 'BOIL THE OCEAN', 'SHIP IT', 'v0.0.1 (FINAL)', 'AGI (ALMOST)', 'PROMPT = PRODUCT', 'TEAM OF ONE', 'HOLE-AS-A-SERVICE', 'ECOSYSTEM', 'VERTICALS', 'POWER', 'MORE POWER', 'THOUGHT LEADERSHIP', 'SCALE EVERYTHING', 'FUN DOES NOT SCALE'];
// what he says, what is written on his walls
const JARGON = ['SYNERGY', 'PLATFORM', 'LEVERAGE', 'DELIVERABLES', 'AI-FIRST', '10x', 'SCALE', 'DISRUPT', 'PIVOT', 'MOONSHOT', 'NORTH STAR', 'BANDWIDTH', 'ALIGNMENT', 'PARADIGM', 'ECOSYSTEM', 'CIRCLE BACK', 'MOVE FAST', 'GROWTH HACK', 'THOUGHT LEADER', 'VALUE ADD', 'BEST-IN-CLASS', 'END-TO-END', 'GAME CHANGER', 'DEEP DIVE', 'LOW-HANGING FRUIT', 'BOIL THE OCEAN', 'MY AI IS MY TEAM', 'WE GOT DELIVERABLES', 'I DON’T NEED A TEAM', 'PROMPT IT', 'SHIP IT', 'VIBES', 'AGENTIC', 'UNICORN', 'POWER', 'KPI', 'OKR', 'ROI', 'B2B2C', 'SaaS', 'HOCKEY STICK', 'VERTICAL', 'TECHNOLOGIES', 'WIN-WIN', 'MINDSHARE', 'FRICTIONLESS', 'TAKE IT OFFLINE', 'IMPORTANT', 'IT CAN DO THINGS'];
function jargon(c, rnd, n, hw, hh, alpha, cols) {
  const fonts = [MARKER, MONO, 'Rye, Georgia, serif', SHADE];
  for (let k = 0; k < n; k++) text(c, JARGON[(rnd() * JARGON.length) | 0], (rnd() * 2 - 1) * hw, (rnd() * 2 - 1) * hh, Math.max(txtMin, 7) * (1 + rnd() * 1.4), cols[(rnd() * cols.length) | 0], { font: fonts[(rnd() * fonts.length) | 0], rot: (rnd() - 0.5) * 0.8, alpha });
}
function drawSheet(c, s, flat) {
  c.save(); c.translate(s.x, s.y); c.rotate(s.rot);
  if (!flat) { c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = 3; c.shadowOffsetX = 1; c.shadowOffsetY = 1.6; }
  c.fillStyle = s.tint || '#fbfaf5'; c.fillRect(-s.w / 2, -s.h / 2, s.w, s.h); c.shadowColor = 'transparent';
  c.fillStyle = '#1b1b1b'; c.font = `500 ${s.w * 0.13}px ${MONO}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  const words = s.title.split(' '), lines = []; let cur = '';
  for (const w of words) { if ((cur + ' ' + w).trim().length > 9 && cur) { lines.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); } lines.push(cur);
  lines.slice(0, 3).forEach((l, i) => c.fillText(l, 0, -s.h * 0.34 + i * s.w * 0.13));
  c.fillStyle = 'rgba(0,0,0,.28)';
  for (let i = 0; i < 6; i++) c.fillRect(-s.w * 0.36, -s.h * 0.02 + i * s.h * 0.065, s.w * (0.72 - (i % 3) * 0.12), s.h * 0.018);
  c.strokeStyle = '#d8362f'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(-s.w * 0.36, s.h * 0.44); c.lineTo(-s.w * 0.1, s.h * 0.41); c.lineTo(s.w * 0.1, s.h * 0.43); c.lineTo(s.w * 0.36, s.h * 0.33); c.stroke();
  c.restore();
}
