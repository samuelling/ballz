
// ---------- surfaces ----------
// What the boards are made of changes on the way down: printed tin, then felt, then a child's crayon,
// then spray paint over everything, then office carpet, then whatever is left.
const wobXY = (rnd, j) => (rnd() - 0.5) * 2 * j;
// a line drawn by hand: a few passes that don't quite agree
function crayon(c, rnd, pts, col, lw = 1.6, j = 0.9, passes = 2) {
  c.save(); c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round';
  for (let p = 0; p < passes; p++) { c.globalAlpha = 0.5 + rnd() * 0.3; c.lineWidth = lw * (0.7 + rnd() * 0.6); c.beginPath(); pts.forEach(([x, y], i) => { const X = x + wobXY(rnd, j), Y = y + wobXY(rnd, j); i ? c.lineTo(X, Y) : c.moveTo(X, Y); }); c.stroke(); }
  c.restore();
}
const ringPts = (x, y, r, n = 40, a0 = 0, a1 = TAU) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [x + r * Math.cos(a), y + r * Math.sin(a)]; });
// colouring in: back and forth across whatever is clipped, not staying inside the lines
function scribble(c, rnd, clip, col, ang, gap = 3.2, lw = 2.2, R = 190) {
  c.save(); clip(c); c.clip(); c.rotate(ang); c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round'; c.globalAlpha = 0.55; c.lineWidth = lw; c.beginPath();
  let s = 1; for (let y = -R; y < R; y += gap * (0.7 + rnd() * 0.6)) { c.lineTo(-R * s + wobXY(rnd, 6), y + wobXY(rnd, 1.2)); c.lineTo(R * s + wobXY(rnd, 6), y + gap / 2 + wobXY(rnd, 1.2)); s = -s; }
  c.stroke(); c.restore();
}
Object.assign(PAT, {
  felt(c, rnd, col, hw = B, hh = B) {
    c.fillStyle = col; c.fillRect(-hw, -hh, 2 * hw, 2 * hh);
    for (let i = 0; i < 90; i++) { const x = (rnd() * 2 - 1) * hw, y = (rnd() * 2 - 1) * hh, r = 14 + rnd() * 40, g = c.createRadialGradient(x, y, 0, x, y, r), d = rnd() < 0.5 ? '0,0,0' : '255,255,255'; g.addColorStop(0, `rgba(${d},.06)`); g.addColorStop(1, `rgba(${d},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); }
    c.lineCap = 'round'; c.lineWidth = 0.32;
    for (const s of ['rgba(255,255,255,.13)', 'rgba(0,0,0,.14)']) { c.strokeStyle = s; c.beginPath(); for (let i = 0; i < 6500 * (hw * hh) / (B * B); i++) { const x = (rnd() * 2 - 1) * hw, y = (rnd() * 2 - 1) * hh, a = rnd() * TAU, l = 1.5 + rnd() * 3.5; c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + wobXY(rnd, 0.8), y + Math.sin(a) * l * 0.5 + wobXY(rnd, 0.8), x + Math.cos(a) * l, y + Math.sin(a) * l); } c.stroke(); }
  },
  // a felt shape sewn on: soft shadow, fuzzy fill, a running stitch round the edge
  patch(c, rnd, path, col, thread = 'rgba(255,250,235,.85)') {
    c.save(); c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = 3; c.shadowOffsetY = 1.2; path(c); c.fillStyle = col; c.fill(); c.restore();
    c.save(); path(c); c.clip(); c.lineWidth = 0.3; c.strokeStyle = 'rgba(255,255,255,.16)'; c.beginPath(); for (let i = 0; i < 2600; i++) { const x = (rnd() * 2 - 1) * B, y = (rnd() * 2 - 1) * B, a = rnd() * TAU; c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 3, y + Math.sin(a) * 3); } c.stroke();
    path(c); c.lineWidth = 5; c.strokeStyle = 'rgba(0,0,0,.10)'; c.stroke(); c.restore();
    c.save(); path(c); c.clip(); path(c); c.setLineDash([2.6, 2.2]); c.lineWidth = 3.4; c.strokeStyle = thread; c.lineCap = 'butt'; c.stroke(); path(c); c.setLineDash([]); c.lineWidth = 1.8; c.strokeStyle = col; c.stroke(); c.restore();
  },
  paper(c, rnd, col = '#f4ecd6', rule = 'rgba(70,120,190,.22)', hw = B, hh = B) {
    c.fillStyle = col; c.fillRect(-hw, -hh, 2 * hw, 2 * hh); c.strokeStyle = rule; c.lineWidth = 0.5; for (let y = -hh; y < hh; y += 11) { c.beginPath(); c.moveTo(-hw, y); c.lineTo(hw, y); c.stroke(); }
    c.strokeStyle = 'rgba(210,60,60,.3)'; c.beginPath(); c.moveTo(-hw * 0.62, -hh); c.lineTo(-hw * 0.62, hh); c.stroke();
    for (let i = 0; i < 40; i++) { const x = (rnd() * 2 - 1) * hw, y = (rnd() * 2 - 1) * hh, r = 10 + rnd() * 30, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(120,90,40,.05)'); g.addColorStop(1, 'rgba(120,90,40,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); }
  },
  // spray paint: a soft fat line, overspray, and it runs
  tag(c, rnd, str, x, y, size, col, rot = 0, drip = 1) {
    c.save(); c.translate(x, y); c.rotate(rot); c.font = `${size}px ${MARKER}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    c.shadowColor = col; c.shadowBlur = size * 0.5; c.globalAlpha = 0.5; c.fillStyle = col; c.fillText(str, 0, 0); c.shadowBlur = size * 0.12; c.globalAlpha = 0.92; c.fillText(str, 0, 0);
    c.strokeStyle = col; c.lineWidth = size * 0.06; c.strokeText(str, 0, 0); c.shadowBlur = 0;
    const w = c.measureText(str).width; c.lineCap = 'round';
    for (let i = 0; i < drip * (2 + str.length * 0.4); i++) { const dx = (rnd() - 0.5) * w * 0.9, l = size * (0.3 + rnd() * 1.1); c.globalAlpha = 0.75; c.lineWidth = size * (0.035 + rnd() * 0.04); c.beginPath(); c.moveTo(dx, size * 0.18); c.lineTo(dx + wobXY(rnd, 0.4), size * 0.18 + l); c.stroke(); circlePath(c, dx, size * 0.18 + l, c.lineWidth * 0.9); c.fill(); }
    c.globalAlpha = 0.5; for (let i = 0; i < 30; i++) { const a = rnd() * TAU, d = (0.4 + rnd() * 0.9) * w * 0.6; circlePath(c, Math.cos(a) * d, Math.sin(a) * d * 0.5, size * 0.012 + rnd() * size * 0.02); c.fill(); }
    c.restore();
  },
  graffiti(c, rnd, n, hw, hh, cols, words, smin = 12, smax = 26, drip = 1) {
    for (let i = 0; i < n; i++) PAT.tag(c, rnd, words[(rnd() * words.length) | 0], (rnd() * 2 - 1) * hw * 0.8, (rnd() * 2 - 1) * hh * 0.85, smin + rnd() * (smax - smin), cols[(rnd() * cols.length) | 0], (rnd() - 0.5) * 0.9, drip);
  },
  carpet(c, rnd, cols, s = 40, hw = B, hh = B) {
    for (let j = -Math.ceil(hh / s); j < hh / s; j++) for (let i = -Math.ceil(hw / s); i < hw / s; i++) {
      const x = i * s, y = j * s, v = (i + j) & 1; c.fillStyle = cols[(i * 7 + j * 13 + 99) % cols.length]; c.fillRect(x, y, s, s);
      c.save(); c.beginPath(); c.rect(x, y, s, s); c.clip(); c.lineWidth = 0.35;
      for (const st of ['rgba(255,255,255,.07)', 'rgba(0,0,0,.12)']) { c.strokeStyle = st; c.beginPath(); for (let q = 0; q < 46; q++) { const u = rnd() * s, w = rnd() * s, l = 2 + rnd() * 5; if (v) { c.moveTo(x + u, y + w); c.lineTo(x + u + wobXY(rnd, 0.5), y + w + l); } else { c.moveTo(x + u, y + w); c.lineTo(x + u + l, y + w + wobXY(rnd, 0.5)); } } c.stroke(); }
      c.restore(); c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 0.6; c.strokeRect(x, y, s, s);
    }
  },
  // thumbed clay: lumps, tool drags and prints. flat until relief() lights it.
  clay(c, rnd, hw = B, hh = B, a = 1) {
    for (let i = 0; i < 70; i++) { const x = (rnd() * 2 - 1) * hw, y = (rnd() * 2 - 1) * hh, r = 12 + rnd() * 34, g = c.createRadialGradient(x, y, 0, x, y, r), d = rnd() < 0.5 ? '0,0,0' : '255,255,255'; g.addColorStop(0, `rgba(${d},${0.09 * a})`); g.addColorStop(1, `rgba(${d},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); }
    c.lineCap = 'round';
    for (let i = 0; i < 26; i++) { const x = (rnd() * 2 - 1) * hw, y = (rnd() * 2 - 1) * hh, rot = rnd() * TAU; c.save(); c.translate(x, y); c.rotate(rot); c.scale(1, 1.35); c.strokeStyle = `rgba(0,0,0,${0.1 * a})`; c.lineWidth = 0.45; for (let r = 1.2; r < 7.5; r += 1.25) { c.beginPath(); c.arc(0, r * 0.25, r, Math.PI * 1.05, Math.PI * 1.95); c.stroke(); } c.restore(); }
    for (let i = 0; i < 22; i++) { const x = (rnd() * 2 - 1) * hw, y = (rnd() * 2 - 1) * hh, a2 = rnd() * TAU, l = 10 + rnd() * 30; c.strokeStyle = `rgba(0,0,0,${0.12 * a})`; c.lineWidth = 1 + rnd() * 2.4; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a2) * l * 0.5 + wobXY(rnd, 5), y + Math.sin(a2) * l * 0.5 + wobXY(rnd, 5), x + Math.cos(a2) * l, y + Math.sin(a2) * l); c.stroke(); }
  },
  // what is left: damp, mould, things scratched by whoever was here before
  despair(c, rnd, lv, hw, hh) {
    c.fillStyle = `rgba(22,22,26,${0.16 * lv})`; c.fillRect(-hw, -hh, 2 * hw, 2 * hh);
    for (let i = 0; i < 2 + 7 * lv; i++) { const x = (rnd() * 2 - 1) * hw, y = (rnd() * 2 - 1) * hh, r = 18 + rnd() * 50; c.save(); c.translate(x, y); c.scale(1, 0.6 + rnd() * 0.6); const g = c.createRadialGradient(0, 0, r * 0.55, 0, 0, r); g.addColorStop(0, 'rgba(70,50,20,.07)'); g.addColorStop(0.86, `rgba(60,40,15,${0.22 * lv})`); g.addColorStop(1, 'rgba(60,40,15,0)'); c.fillStyle = g; c.fillRect(-r, -r, 2 * r, 2 * r); c.restore(); }
    for (let i = 0; i < 3 + 8 * lv; i++) { const x = (rnd() * 2 - 1) * hw, y = (rnd() * 2 - 1) * hh; for (let q = 0; q < 40; q++) { const a = rnd() * TAU, d = Math.pow(rnd(), 1.6) * (10 + 22 * lv); circlePath(c, x + Math.cos(a) * d, y + Math.sin(a) * d, 0.4 + rnd() * 1.5); c.fillStyle = rnd() < 0.5 ? `rgba(18,28,16,${0.5 * lv})` : `rgba(6,8,6,${0.55 * lv})`; c.fill(); } }
    PAT.tallies(c, rnd, `rgba(20,16,14,${0.25 + 0.3 * lv})`, Math.round(4 + 14 * lv), hw * 0.9, hh * 0.9);
    const W = ['help', 'let me out', 'i used to play', 'what was it for', 'one more floor', 'please', 'it was just a toy', 'no', 'who is winning', 'still here'];
    for (let i = 0; i < 2 + 6 * lv; i++) { const x = (rnd() * 2 - 1) * hw * 0.75, y = (rnd() * 2 - 1) * hh * 0.85, w = W[(rnd() * W.length) | 0], s = Math.max(txtMin * 0.8, 5 + rnd() * 3), rot = (rnd() - 0.5) * 0.5; text(c, w, x + 0.5, y + 0.6, s, `rgba(255,255,255,${0.22 * lv})`, { font: MARKER, rot }); text(c, w, x, y, s, `rgba(14,10,10,${0.55 + 0.3 * lv})`, { font: MARKER, rot }); }
    PAT.smear(c, rnd, `rgba(30,10,10,${0.1 * lv})`, Math.round(3 * lv), hw * 0.8, hh * 0.8);
  }
});
// lights a finished texture from the top left as though its dark lines were cut into it
function relief(cn, r, k = 1.6) {
  try {
    const x = cn.getContext('2d'), w = cn.width, h = cn.height; if (w * h > 3.2e6) return; const id = x.getImageData(0, 0, w, h), d = id.data, L = new Float32Array(w * h);
    for (let i = 0, p = 0; i < L.length; i++, p += 4) L[i] = d[p] * 0.3 + d[p + 1] * 0.59 + d[p + 2] * 0.11;
    r = Math.max(1, Math.round(r));
    for (let y = r; y < h - r; y++) for (let xx = r; xx < w - r; xx++) { const i = y * w + xx, e = (L[i - r - r * w] - L[i + r + r * w]) * k, p = i * 4; if (e > 1 || e < -1) { const q = clamp(e, -70, 70); d[p] += q; d[p + 1] += q; d[p + 2] += q; } }
    x.putImageData(id, 0, 0);
  } catch (e) {}
}
// wrap a floor's artwork: fn runs over what the floor already drew
function over(G, fn) { const d = G.decor; G.decor = c => { d(c); fn(c, G); }; return G; }
const TAGS = ['10x', 'SHIP IT', 'PIVOT', 'SCALE', '$$$', 'SYNERGY', 'HUSTLE', 'DISRUPT', 'WINNING', 'GRIND', 'ME INC.', 'NO PLAY', 'KPI', 'ALPHA'];
const SPRAY = ['#ff2d95', '#22e0ff', '#f6ff3a', '#ff7a1a', '#b8ff3a', '#ffffff'];
const half = G => G.shape === 'round' ? [G.R * 0.8, G.R * 0.8] : [G.ww / 2, G.wh / 2];
const tagged = (G, seed, n, smin, smax) => over(G, (c, G2) => { const [hw, hh] = half(G2); PAT.graffiti(c, mulberry32(seed), n, hw, hh, SPRAY, TAGS, smin, smax); });
const ruined = (G, seed, lv) => over(G, (c, G2) => { const [hw, hh] = half(G2); PAT.despair(c, mulberry32(seed), lv, G2.shape === 'round' ? G2.R : hw, G2.shape === 'round' ? G2.R : hh); });
// small sculpted things left lying about: where they go is worked out from the floor
function scatter(G, seed, kinds, s0 = 30, s1 = 42) {
  const rnd = mulberry32(seed * 131 + 7), out = [], [hw, hh] = G.shape === 'round' ? [G.R - 24, G.R - 24] : [G.ww / 2 - 24, G.wh / 2 - 24];
  const ok = (x, y, r) => (G.shape !== 'round' || Math.hypot(x, y) < G.R - r - 8) && !G.holes.some(h => Math.hypot(h.x - x, h.y - y) < h.r + r + 3) && [G.exit, G.cup, G.start].every(e => !e || Math.hypot(e.x - x, e.y - y) > r + 20) && !out.some(p => Math.hypot(p.x - x, p.y - y) < r + p.s * 0.6) && !G.pegs.some(p => p.bumper && Math.hypot(p.x - x, p.y - y) < p.r + r);
  for (const k of kinds) for (let t = 0; t < 80; t++) { const x = (rnd() * 2 - 1) * hw, y = (rnd() * 2 - 1) * hh, s = (s0 + rnd() * (s1 - s0)) * (k === 'gecko' ? 1.45 : 1); if (ok(x, y, s * 0.42)) { out.push({ k, x, y, s, rot: (rnd() - 0.5) * (k === 'gecko' ? 6 : 0.7) }); break; } }
  G.props = out; return G;
}
const deep = (G, seed, lv, props) => { ruined(G, seed * 3 + 1, lv); G.relief = 1 + lv; return props && !G.side && !G.pit ? scatter(G, seed, props) : G; };
