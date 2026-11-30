
// ---------- the descent ----------
function owlFloor() {
  const eyes = [[-48, -30], [48, -30]], walls = [];
  walls.push(...ringWithGaps(-48, -30, 25, [20 * D2R], 28), ...ringWithGaps(48, -30, 25, [160 * D2R], 28), ...ringWithGaps(0, 40, 36, [-90 * D2R], 30), arcPts(0, 40, 70, 20 * D2R, 160 * D2R));
  return mk({
    title: 'Night Owl', walls, theme: { paper: '#e7b23b', wall: '#5a3a22', hi: '#b58358', lo: '#1e120a' }, stamp: 'SOLVED!',
    holes: eyes.map(([x, y]) => ({ x, y, r: 11 })), start: { x: 0, y: 140 }, cup: { x: 0, y: 40, r: 13, k: 0.3 },
    decor(c) {
      c.fillStyle = '#d4952e'; c.beginPath(); c.ellipse(0, 6, 128, 132, 0, 0, TAU); c.fill();
      c.fillStyle = '#5a3a22'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 118, -128); c.lineTo(s * 66, -92); c.lineTo(s * 104, -70); c.closePath(); c.fill(); }
      c.strokeStyle = 'rgba(90,58,34,.45)'; c.lineWidth = 1.6;
      for (let row = 0; row < 3; row++) { const y = 122 + row * 14, n = 5 - row; for (let i = 0; i < n; i++) { c.beginPath(); c.arc((i - (n - 1) / 2) * 26, y, 10, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke(); } }
      for (const [x, y] of eyes) {
        circlePath(c, x, y, 44); c.fillStyle = '#f4e8cf'; c.fill(); c.strokeStyle = '#5a3a22'; c.lineWidth = 1.3;
        for (let i = 0; i < 28; i++) { const a = i * TAU / 28; c.beginPath(); c.moveTo(x + 38 * Math.cos(a), y + 38 * Math.sin(a)); c.lineTo(x + 44 * Math.cos(a), y + 44 * Math.sin(a)); c.stroke(); }
        circlePath(c, x, y, 21); c.fillStyle = '#2e6f63'; c.fill();
      }
      c.fillStyle = '#e2662f'; c.beginPath(); c.moveTo(0, 14); c.lineTo(22, 40); c.lineTo(0, 68); c.lineTo(-22, 40); c.closePath(); c.fill(); c.strokeStyle = '#9b3d17'; c.lineWidth = 1.2; c.stroke();
      arcText(c, 'No. 2  NIGHT OWL', 156, -Math.PI / 2, 10, '#5a3a22', 2.2);
    }
  });
}

function pinsFloor() {
  const rnd = mulberry32(909), a = 34, dy = a * 0.866, pts = [], pegs = [], holes = [];
  for (let j = -5; j <= 5; j++) for (let i = -6; i <= 6; i++) { const x = (i + (j & 1 ? 0.5 : 0)) * a, y = j * dy; if (Math.hypot(x, y) < 146 && Math.hypot(x, y - 148) > 30) pts.push([x, y]); }
  const isB = (x, y) => (Math.abs(x) < 1 && Math.abs(y) < 1) || (Math.abs(Math.abs(x) - 51) < 1 && Math.abs(y - dy) < 1);
  const vals = [5, 10, 25, 50, 5, 10, 25]; let vi = 0;
  for (const [x, y] of pts) {
    if (isB(x, y)) { pegs.push({ x, y, r: x ? 11 : 13, bumper: true }); continue; }
    const d = Math.hypot(x, y);
    if (vi < vals.length && d > 40 && d < 128 && y > -100 && rnd() < 0.16 && !holes.some(h => Math.hypot(h.x - x, h.y - y) < 70)) { holes.push({ x, y, r: 10, val: vals[vi++] }); continue; }
    pegs.push({ x, y, r: 3.2 });
  }
  return mk({
    title: 'Lucky Pins', body: 'plastic', bodyCol: '#f2c230', pegs, holes, start: { x: 0, y: -152 }, exit: { x: 0, y: 148, r: 11 }, theme: { paper: '#2f8a72', ...BRASSW },
    decor(c) {
      // a felt board: baize, with the shapes cut out and sewn on
      const fr = mulberry32(88); PAT.felt(c, fr, '#2f8a72'); PAT.burst(c, 'rgba(255,255,255,.07)', 20, 0.1);
      for (let i = 0; i < 20; i++) { const t = i * TAU / 20; PAT.patch(c, fr, cc => circlePath(cc, 172 * Math.cos(t), 172 * Math.sin(t), 26), '#e77f9c'); }
      for (const h of holes) { PAT.patch(c, fr, cc => circlePath(cc, h.x, h.y, 17), '#f3e6c4', 'rgba(200,50,45,.9)'); text(c, String(h.val), h.x, h.y + 23, 8, '#fff3d6'); }
      PAT.patch(c, fr, cc => circlePath(cc, 0, 148, 19), '#e2a92e', 'rgba(120,40,30,.9)'); text(c, 'PRIZE', 0, 123, 9, '#fff3d6');
      arcText(c, 'LUCKY PINS', 150, -Math.PI / 2 - 0.55, 12, '#fff3d6', 2.5); arcText(c, 'A PRIZE EVERY TIME', 150, -Math.PI / 2 + 0.62, 8.5, '#ffe08a', 1.6);
    }
  });
}

function carouselFloor() {
  const rotors = [[132, [0, Math.PI], 0.32], [92, [Math.PI / 2], -0.46], [52, [-Math.PI / 2], 0.62]].map(([r, g, w]) => ({ w, polys: ringWithGaps(0, 0, r, g, 36, 10) }));
  const hp = (r, d) => ({ x: r * Math.cos(d * D2R), y: r * Math.sin(d * D2R), r: 8 });
  return mk({
    title: 'Merry-Go-Round', body: 'brass', rotors, holes: [hp(104, 200), hp(64, 20)], start: { x: 0, y: 151 }, cup: { x: 0, y: 0, r: 13, k: 0.3 }, stamp: 'SOLVED!', stampSub: 'but what was the point?',
    theme: { paper: '#f7ecd2', ...BRASSW },
    decor(c) {
      // somebody small drew this one
      const q = mulberry32(606); PAT.paper(c, q);
      for (let i = 0; i < 16; i += 2) { const a0 = i * TAU / 16, a1 = (i + 1) * TAU / 16; scribble(c, q, cc => { cc.beginPath(); cc.moveTo(0, 0); cc.arc(0, 0, 176, a0, a1); cc.closePath(); }, ['#e2557a', '#f08a2c', '#e2557a', '#4a8fd0'][(i / 2) % 4], (a0 + a1) / 2 + Math.PI / 2 + wobXY(q, 0.3), 3.4, 2.4); crayon(c, q, [[0, 0], [176 * Math.cos(a0), 176 * Math.sin(a0)]], '#5a3a2a', 1.2, 1.3); crayon(c, q, [[0, 0], [176 * Math.cos(a1), 176 * Math.sin(a1)]], '#5a3a2a', 1.2, 1.3); }
      for (const r of [150, 112, 72]) crayon(c, q, ringPts(0, 0, r, 48), '#e0a020', 1.5, 1.1);
      scribble(c, q, cc => circlePath(cc, 0, 0, 40), '#2f5d9a', 0.6, 2.6, 2.6, 46); crayon(c, q, ringPts(0, 0, 40, 30), '#1f3d6a', 1.8, 1.2, 3);
      // a sun, a stick person with a balloon, and their name
      crayon(c, q, ringPts(-118, -118, 13, 18), '#f0b020', 2, 1, 3); for (let i = 0; i < 9; i++) { const a = i * TAU / 9; crayon(c, q, [[-118 + 17 * Math.cos(a), -118 + 17 * Math.sin(a)], [-118 + 26 * Math.cos(a), -118 + 26 * Math.sin(a)]], '#f0b020', 1.6, 0.8); }
      crayon(c, q, ringPts(116, 96, 6, 12), '#3a2a22', 1.4, 0.7); crayon(c, q, [[116, 102], [116, 122]], '#3a2a22', 1.4, 0.7); crayon(c, q, [[106, 108], [116, 110], [127, 104]], '#3a2a22', 1.4, 0.7); crayon(c, q, [[110, 134], [116, 122], [123, 134]], '#3a2a22', 1.4, 0.7);
      crayon(c, q, [[127, 104], [131, 86]], '#3a2a22', 0.8, 0.8); scribble(c, q, cc => circlePath(cc, 132, 76, 9), '#d8362f', 1, 2, 2, 12); crayon(c, q, ringPts(132, 76, 9, 14), '#a01818', 1.2, 0.7);
      crayon(c, q, [[113, 95], [115, 97], [119, 95]], '#3a2a22', 0.8, 0.3);
      arcText(c, 'merry go round', 156, -Math.PI / 2, 13, '#b02040', 1.6, MARKER); arcText(c, 'round and round and round', 156, Math.PI / 2 + 0.9, 8, '#2f5d9a', 1.4, MARKER);
      text(c, 'i made this!', -104, 128, 7, '#3a2a22', { font: MARKER, rot: -0.2 });
    }
  });
}

function ringOneFloor() {
  const pm = polarMaze({ rings: 4, rc: 34, s0: 6, seed: 11 });
  return sheets(polarFloor(pm, {
    title: 'Ring One', body: 'tent', bumpers: 2, theme: { paper: '#f3ead6', ...CANDY },
    decor(c) {
      PAT.burst(c, '#c8372d', 24, Math.PI / 24); circlePath(c, 0, 0, 34); c.fillStyle = '#d9b77c'; c.fill();
      arcText(c, 'RING ONE', 153, -Math.PI / 2, 9, '#2a201a', 3, SHADE);
      arcText(c, 'this one has a point', 153, Math.PI / 2, 8, 'rgba(42,32,26,.75)', 1.5, MONO);
    }
  }), 2, 111);
}

function wireFloor() {
  const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]];
  const hp = (x, y) => ({ x, y, r: 10 });
  return sheets(mk({
    title: 'The High Wire', shape: 'rect', w: 300, h: 440, body: 'tent', wallH: 7, wallT: 5, theme: { paper: '#d9b77c', ...CANDY },
    walls: [box(-110, -60, 110, 60), box(-70, -200, 70, -120)], start: { x: 70, y: 188 }, exit: { x: -28, y: -165, r: 11 },
    decks: [{ ax: -100, ay: 170, bx: -60, by: 10, style: 'rope' }, { ax: 70, ay: 20, bx: 25, by: -172, style: 'rope' }],
    holes: [hp(-25, 150), hp(-138, 95), hp(132, 118), hp(-105, -92), hp(112, -96), hp(0, -28), hp(105, -38)],
    decor(c) {
      PAT.stripes(c, 'rgba(120,80,30,.10)', 5, 0.8); PAT.stripes(c, 'rgba(120,80,30,.10)', 5, -0.8);
      for (const [x, y, r] of [[-60, 100, 90], [60, -80, 110]]) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(255,246,210,.5)'); g.addColorStop(1, 'rgba(255,246,210,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); }
      c.fillStyle = 'rgba(200,55,45,.14)'; c.fillRect(-110, -60, 220, 120); c.fillStyle = 'rgba(47,93,115,.16)'; c.fillRect(-70, -200, 140, 80);
      text(c, 'THE HIGH WIRE', 0, 205, 11, '#7a2430', { font: SHADE }); text(c, "DON'T LOOK DOWN", 108, -150, 6.5, '#7a2430', { rot: Math.PI / 2 });
      text(c, 'important work', -112, -160, 4.2, 'rgba(42,32,26,.6)', { font: MONO, rot: -Math.PI / 2 });
    }
  }), 4, 112);
}

function juggleFloor() {
  const cols = ['#d8362f', '#2f5d9a', '#e8b33c', '#2e8f6a'];
  return sheets(mk({
    title: 'Juggling Priorities', body: 'tent', theme: { paper: '#f2d16b', ...CANDY }, wallH: 7,
    rotors: [{ w: 0.9, polys: [[[26, 0], [118, 0]], [[-26, 0], [-118, 0]]] }],
    jugs: [[-74, -74], [74, -74], [-74, 74], [74, 74]].map(([x, y], i) => ({ x, y, col: cols[i] })),
    holes: [-90, -18, 54, 126, 198].map(d => ({ x: 150 * Math.cos(d * D2R), y: 150 * Math.sin(d * D2R), r: 10 })),
    start: { x: 0, y: 152 }, cup: { x: 0, y: 0, r: 13, k: 0.3 }, stamp: 'IMPORTANT!', stampSub: 'this one can do things',
    decor(c) {
      PAT.dots(c, ['#fff6dc', '#f29ab1', '#fff6dc'], 30, 8); circlePath(c, 0, 0, 24); c.fillStyle = '#2f5d73'; c.fill();
      arcText(c, 'JUGGLING PRIORITIES', 132, Math.PI / 2 + 0.75, 8.5, '#7a2430', 2); arcText(c, 'EVERYBODY SMILE', 132, -Math.PI / 2 + 0.6, 8.5, '#7a2430', 2);
    }
  }), 5, 113);
}

function mirrorFloor() {
  const m = gridMaze({ cols: 7, rows: 10, seed: 1414, braid: 0.12, pDead: 0.7, pTurn: 0.3 });
  return sheets(mazeFloor(m, {
    title: 'Mirror Maze', body: 'tin', mods: { mirror: true }, wallH: 8, theme: { paper: '#1d2b4f', ...MIRRORW },
    decor(c) {
      PAT.harlequin(c, '#2d4378', 46, 92); PAT.harlequin(c, 'rgba(207,227,238,.16)', 23, 46);
      text(c, 'MIRROR MAZE', 0, -m.h / 2 + 11, 10, '#cfe3ee', { flip: true }); text(c, 'play is for kids', 0, m.h / 2 - 8, 5, 'rgba(207,227,238,.7)', { flip: true, font: MONO });
    }
  }), 6, 114);
}

function wheelFloor() {
  const pm = polarMaze({ rings: 3, rc: 40, s0: 6, seed: 15 });
  return sheets(polarFloor(pm, {
    title: 'The Flywheel', body: 'brass', mods: { spin: 0.2 }, wallH: 8, pDead: 0.55, theme: { paper: '#161211', ...BONE },
    decor(c) { PAT.hypno(c, '#efe3c4', 8, 0.022); circlePath(c, 0, 0, 40); c.fillStyle = '#c8372d'; c.fill(); arcText(c, 'FLYWHEEL', 33, -Math.PI / 2, 6, '#fff6dc', 1); arcText(c, 'MOMENTUM', 33, Math.PI / 2, 5.5, '#fff6dc', 1); }
  }), 5, 115);
}

function pivotFloor() {
  const SY = ['♠', '♥', '♦', '♣', '★', '●'], PC = ['#d8362f', '#2f8fd0', '#e8b33c', '#2e8f6a', '#b565d8', '#f28a2e'];
  const P = (ax, ay, bx, by, i) => ({ ax, ay, bx, by, r: 12, col: PC[i], sym: SY[i] });
  return sheets(mk({
    title: 'The Pivot', shape: 'rect', w: 300, h: 440, body: 'lacquer', wallH: 9, wallT: 5, theme: { paper: '#191a3a', ...BRASSW },
    walls: [[[0, -220], [0, 220]], [[-150, -73], [150, -73]], [[-150, 73], [150, 73]]],
    start: { x: -75, y: 188 }, cup: { x: 40, y: -182, r: 13, k: 0.3 }, stamp: 'SHIP IT!', stampSub: 'we can fix it downstairs',
    ports: [P(-115, 112, 112, 45, 0), P(-35, 112, -112, -108, 1), P(38, 45, 38, 108, 2), P(75, -42, -112, 42, 3), P(-38, -186, 112, 186, 4), P(-38, -44, 112, -108, 5)],
    holes: [{ x: 75, y: 6, r: 9 }, { x: 75, y: 146, r: 11, blink: { p: 2.4, open: 0.5, ph: 0 } }, { x: 112, y: 125, r: 11, blink: { p: 2.4, open: 0.5, ph: 0.4 } }, { x: 42, y: 172, r: 11, blink: { p: 2.4, open: 0.5, ph: 0.7 } }, { x: 75, y: -146, r: 12, blink: { p: 3, open: 0.5, ph: 0.2 } }],
    pegs: [[-75, -146], [-100, -165], [-52, -128]].map(([x, y]) => ({ x, y, r: 5 })),
    rotors: [{ x: -75, y: 0, w: 1.5, polys: [[[10, 0], [34, 0]], [[-10, 0], [-34, 0]]] }],
    decor(c) {
      const r = mulberry32(16); PAT.stars(c, r, '#e8b33c', 70, 1.5, 5, 150, 220); PAT.stars(c, r, 'rgba(255,255,255,.5)', 60, 0.6, 1.6, 150, 220);
      text(c, 'THE PIVOT', 75, -205, 9, '#e8b33c', { font: SHADE }); text(c, 'nothing up his sleeve', -75, 205, 4.6, 'rgba(255,255,255,.55)', { font: MONO });
    }
  }), 7, 116);
}

function founderFloor() {
  const mc = [0, -40], A = d => [mc[0] + 128 * Math.cos(d * D2R), mc[1] + 128 * Math.sin(d * D2R)], Bq = d => [mc[0] + 162 * Math.cos(d * D2R), mc[1] + 162 * Math.sin(d * D2R)];
  const walls = [arcPts(0, -40, 128, 52 * D2R, 61.3 * D2R), arcPts(0, -40, 128, 74.7 * D2R, 128 * D2R), arcPts(0, -40, 162, 52 * D2R, 128 * D2R), [A(52), Bq(52)], [A(128), Bq(128)]];
  for (const s of [-1, 1]) walls.push(arcPts(s * 56, -48, 36, 205 * D2R, 335 * D2R));
  const eyes = [-1, 1].map((s, i) => ({ x: s * 56, y: -48, r: 16, blink: { p: 3.4, open: 0.86, ph: 0.1 + i * 0.02 }, eye: true }));
  return mk({
    title: 'The Founder', body: 'plastic', bodyCol: '#e2662f', wallH: 8, wallT: 5, theme: { paper: '#f6f1e7', wall: '#2a201a', hi: '#6a5a50', lo: '#000' }, walls,
    holes: eyes, pegs: [{ x: 0, y: 10, r: 20, bumper: true, nose: true }], start: { x: 0, y: -148 }, exit: { x: 0, y: 105, r: 11 },
    gates: [{ ax: A(74.7)[0], ay: A(74.7)[1], bx: A(61.3)[0], by: A(61.3)[1], p: 4, open: 0.55, ph: 0 }],
    zones: [-1, 1].map(s => ({ type: 'mud', x: s * 98, y: 30, r: 24 })),
    decor(c) {
      c.fillStyle = '#e2662f'; for (const s of [-1, 1]) for (const [dx, dy, r] of [[158, -70, 44], [176, -10, 46], [160, 50, 40], [130, -128, 36]]) { circlePath(c, s * dx, dy, r); c.fill(); }
      for (const s of [-1, 1]) {
        c.fillStyle = '#2f5d9a'; c.beginPath(); c.moveTo(s * 56, -104); c.lineTo(s * 76, -48); c.lineTo(s * 56, 8); c.lineTo(s * 36, -48); c.closePath(); c.fill();
        circlePath(c, s * 56, -48, 21); c.fillStyle = '#fff'; c.fill(); circlePath(c, s * 98, 30, 24); c.fillStyle = 'rgba(216,54,47,.45)'; c.fill();
      }
      c.beginPath(); for (const p of arcPts(0, -40, 128, 52 * D2R, 128 * D2R)) c.lineTo(p[0], p[1]); for (const p of arcPts(0, -40, 162, 128 * D2R, 52 * D2R)) c.lineTo(p[0], p[1]); c.closePath(); c.fillStyle = '#5a0f16'; c.fill();
      c.fillStyle = '#fbf7ea'; for (let d = 55; d <= 125; d += 7) { if (Math.abs(d - 90) < 6) continue; const [x, y] = [137 * Math.cos(d * D2R), -40 + 137 * Math.sin(d * D2R)]; c.save(); c.translate(x, y); c.rotate(d * D2R - Math.PI / 2); rrPath(c, -5.5, -7, 11, 14, 3); c.fill(); c.restore(); }
      // still in the suit: collar and tie under the chin, and one painted tear
      c.fillStyle = '#f6f1e7'; for (const sx of [-1, 1]) { c.beginPath(); c.moveTo(sx * 4, 128); c.lineTo(sx * 46, 124); c.lineTo(sx * 26, 160); c.closePath(); c.fill(); }
      c.fillStyle = '#8f1c24'; c.beginPath(); c.moveTo(-11, 126); c.lineTo(11, 126); c.lineTo(8, 142); c.lineTo(-8, 142); c.closePath(); c.fill();
      c.fillStyle = '#a3202a'; c.beginPath(); c.moveTo(-8, 142); c.lineTo(8, 142); c.lineTo(16, 182); c.lineTo(-16, 182); c.closePath(); c.fill();
      c.fillStyle = '#e8b33c'; for (const [dx, dy] of [[0, 152], [-6, 166], [6, 166], [0, 178]]) { circlePath(c, dx, dy, 2.4); c.fill(); }
      c.fillStyle = '#2f9fd8'; c.beginPath(); c.moveTo(62, -16); c.quadraticCurveTo(70, 2, 62, 10); c.quadraticCurveTo(54, 2, 62, -16); c.fill();
      text(c, 'I HAVE THE KILLER APP', 0, -118, 6.5, 'rgba(42,32,26,.75)', { font: MARKER });
    },
    live(c, t, b) {
      for (const e of eyes) if (b && holeOpen(e, t) > 0.5) { const dx = b.x - e.x, dy = b.y - e.y, d = Math.hypot(dx, dy) || 1; circlePath(c, e.x + dx / d * 7, e.y + dy / d * 7, 4.5); c.fillStyle = '#f6f1e7'; c.fill(); circlePath(c, e.x + dx / d * 8.5, e.y + dy / d * 8.5, 2); c.fillStyle = '#000'; c.fill(); }
    }
  });
}

function circlingFloor() {
  const pm = polarMaze({ rings: 4, rc: 34, s0: 8, seed: 18 });
  return sheets(polarFloor(pm, {
    title: 'Circling Back', body: 'iron', mods: { dark: 104 }, wallH: 10, pDead: 0.5, theme: { paper: '#3a0b11', ...BRASSW }, chaser: { x: 0, y: -150, speed: 13, wait: 6 },
    decor(c) { PAT.curtain(c, '#2a070c', '#7d1822', 28); PAT.smiles(c, 'rgba(255,255,255,.06)', 34, 12, 1); arcText(c, 'JUST CIRCLING BACK', 153, -Math.PI / 2, 7.5, '#e8b33c', 2.2, MARKER); arcText(c, 'A LITTLE CLOSER EACH TIME', 153, Math.PI / 2 + 1.1, 6, '#e8b33c', 1.6, MARKER); }
  }), 8, 118);
}

// --- his dungeon. nothing down here is for fun. ---
// a notice pinned to his wall, sized to its words and kept on the board
function poster(c, x, y, w, h, rot, lines, col = '#d8d4c8', bnd) {
  const sz = i => Math.max(i ? 4.2 : 5, txtMin), lh = i => sz(i) * 1.22; let tw = 0;
  lines.forEach((l, i) => { c.font = `${sz(i)}px ${i ? MONO : 'Rye, serif'}`; tw = Math.max(tw, c.measureText(l).width); });
  w = Math.max(w, tw + 10); h = Math.max(h, lines.reduce((a, l, i) => a + lh(i), 0) + 8);
  if (bnd) { x = clamp(x, -bnd[0] + w / 2 + 3, bnd[0] - w / 2 - 3); y = clamp(y, -bnd[1] + h / 2 + 3, bnd[1] - h / 2 - 3); }
  c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = col; c.fillRect(-w / 2, -h / 2, w, h); c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 0.6; c.strokeRect(-w / 2 + 1.5, -h / 2 + 1.5, w - 3, h - 3);
  let yy = -h / 2 + 4; lines.forEach((l, i) => { yy += lh(i) / 2; text(c, l, 0, yy, sz(i), '#1b1b1b', { font: i ? MONO : 'Rye, serif' }); yy += lh(i) / 2; }); c.restore();
}
function groundFloor() {
  const m = gridMaze({ cols: 8, rows: 11, seed: 1919, braid: 0.12, pTurn: 0.4, start: 10 * 8 + 3 }), r = mulberry32(19);
  return sheets(mazeFloor(m, {
    title: 'The Ground Floor', intro: 'Welcome to HQ. It’s just me. And my AI.', body: 'stone', cam3: true, mods: { dark: 125 }, wallH: 11, amb: 'drip', theme: { paper: '#3b3431', ...STONEW },
    decor(c) {
      PAT.bricks(c, r, ['#5d4a44', '#54433e', '#66524b', '#4c3d39'], '#221c1a'); PAT.stains(c, r, 'rgba(0,0,0,.35)', 9); jargon(c, r, 12, m.w / 2, m.h / 2, 0.22, ['#e9e0c9', '#d8362f', '#e8b33c']);
      poster(c, m.w / 2, -m.h / 2, 60, 30, 0.03, ['ORG CHART', 'CEO: ME', 'CTO: MY AI', 'TEAM: MY AI'], undefined, [m.w / 2, m.h / 2]);
      poster(c, -m.w / 2, -m.h / 2, 66, 34, -0.04, ['GET IN ON', 'THE GROUND FLOOR', '(it is further down)'], undefined, [m.w / 2, m.h / 2]);
      poster(c, m.w / 2, m.h / 2, 62, 28, 0.04, ['PLAY IS FOR', 'CHILDREN'], undefined, [m.w / 2, m.h / 2]);
      guideLine(c, m, 'rgba(230,220,200,.16)'); text(c, 'mind the step', m.guide[m.guide.length - 1][0], m.guide[m.guide.length - 1][1] - m.cell * 0.36, 4.6, 'rgba(240,235,220,.6)', { font: MARKER });
    }
  }), 9, 119, { cover: m.holes.filter(h => h.dead).slice(0, 3) });
}

function desksFloor() {
  const H = (y, g0, g1) => [[[-160, y], [g0, y]], [[g1, y], [160, y]]], V = (x, y0, y1) => [[x, y0], [x, y1]], hp = (x, y) => ({ x, y, r: 10 }), r = mulberry32(20);
  const F = mk({
    title: 'Hot Desks', intro: 'No team. My AI is my team. We got deliverables.', shape: 'rect', w: 320, h: 460, body: 'stone', wallH: 12, wallT: 5, amb: 'drip', theme: { paper: '#6f7175', ...GREYW },
    walls: [...H(115, -122, -82), ...H(0, 80, 120), ...H(-115, -122, -82), V(40, 115, 185), V(-30, 160, 230), V(-40, 0, 70), V(30, 45, 115), V(95, -115, -45), V(20, -70, 0), V(-50, -115, -45), V(-20, -230, -160), V(50, -185, -115)],
    gates: [{ ax: -82, ay: 115, bx: -122, by: 115, p: 4.2, open: 0.5, ph: 0 }, { ax: 80, ay: 0, bx: 120, by: 0, p: 5, open: 0.45, ph: 0.3 }, { ax: -82, ay: -115, bx: -122, by: -115, plate: 0 }],
    plates: [{ x: 128, y: -92, r: 12 }],
    holes: [hp(5, 170), hp(-135, 205), hp(-5, 28), hp(98, 88), { x: 128, y: -60, r: 12, blink: { p: 3, open: 0.55, ph: 0 } }, hp(-15, -92), hp(-132, -22), hp(15, -205), hp(100, -140)],
    jugs: [{ x: -130, y: 30, col: '#7a4a2e', rust: true }, { x: 132, y: 62, col: '#7a4a2e', rust: true }],
    start: { x: 110, y: 185 }, exit: { x: 120, y: -188, r: 11 },
    decor(c) {
      PAT.carpet(c, r, ['#6b7280', '#646b79', '#727988'], 40, 160, 230); PAT.stains(c, r, 'rgba(0,0,0,.28)', 8); jargon(c, r, 16, 150, 215, 0.2, ['#ffffff', '#cfe3ee', '#e8b33c']);
      c.fillStyle = 'rgba(255,255,255,.07)'; for (const [x, y] of [[100, 150], [-90, 60], [60, -60], [-90, -175]]) c.fillRect(x - 26, y - 14, 52, 28);
      [['AGENT 1', 100, 150], ['AGENT 2', -90, 60], ['AGENT 3', 60, -60], ['CEO (ME)', -90, -175]].forEach(([t, x, y]) => text(c, t, x, y, 5, 'rgba(255,255,255,.5)', { font: MONO }));
      poster(c, 160, 230, 66, 22, 0, ['NO TOYS AT DESKS'], undefined, [160, 230]); poster(c, -160, -230, 70, 28, -0.03, ['THIS HAS A POINT', 'and it is important'], undefined, [160, 230]);
      text(c, 'badge here', 152, -92, 4, 'rgba(255,255,255,.55)', { font: MONO, rot: -Math.PI / 2 });
    }
  });
  return sheets(F, 10, 120, { cover: [F.holes[1], F.holes[6]] });
}

function runwayFloor() {
  const pads = [{ x0: -145, y0: 150, x1: -25, y1: 212, sp: [-120, 186] }, { x0: 48, y0: 44, x1: 150, y1: 116, sp: [128, 98] }, { x0: -147, y0: -82, x1: -44, y1: -8, sp: [-120, -28] }, { x0: 38, y0: -216, x1: 150, y1: -144, sp: [100, -160] }];
  return mk({
    title: 'The Runway', intro: 'Three months of runway. Two. It’s a vibe.', shape: 'rect', w: 300, h: 440, body: 'iron', wallH: 6, pit: true, pads, amb: 'wind', theme: { paper: '#4b4d50', ...IRONW },
    decks: [{ ax: -60, ay: 185, bx: 95, by: 95, style: 'iron' }, { ax: 118, ay: 58, bx: -80, by: -30, style: 'iron' }, { ax: -110, ay: -62, bx: 70, by: -165, style: 'iron' }],
    zones: [{ type: 'fan', x0: -45, y0: -25, x1: 70, y1: 55, fx: 0.406 * 0.085, fy: -0.914 * 0.085, gust: 3.4 }],
    start: { x: -120, y: 186 }, exit: { x: 122, y: -186, r: 11 },
    decor(c) {
      PAT.fill(c, '#55585c'); PAT.tread(c, 'rgba(255,255,255,.13)'); PAT.stains(c, mulberry32(21), 'rgba(120,60,20,.25)', 10, 10, 40); jargon(c, mulberry32(22), 26, 150, 220, 0.3, ['#ffffff', '#e8b33c']);
      text(c, 'RUNWAY: 3 MONTHS', -86, 205, 5, 'rgba(255,255,255,.55)', { font: MONO }); text(c, "DON'T LOOK DOWN", -102, 160, 4.6, 'rgba(255,255,255,.5)', { font: MARKER });
      text(c, 'EXIT', 122, -206, 5, 'rgba(255,255,255,.55)', { font: MONO });
    }
  });
}

function grindFloor() {
  const ring = (r, n, skip, w) => { const circs = []; for (let i = 0; i < n; i++) if (!skip.includes(i)) circs.push([r * Math.cos(i * TAU / n), r * Math.sin(i * TAU / n), 9]); return { w, circs }; };
  return sheets(mk({
    title: 'The Grind', intro: 'Rise and grind. Ship, ship, ship.', body: 'plastic', bodyCol: '#e9e3d2', wallH: 10, amb: 'drip', theme: { paper: '#8d3b4a', ...BONE },
    rotors: [ring(140, 40, [10, 11], 0.3), ring(100, 28, [21, 22], -0.38), ring(60, 17, [4, 5], 0.5)],
    holes: [{ x: 120 * Math.cos(200 * D2R), y: 120 * Math.sin(200 * D2R), r: 9 }, { x: 80 * Math.cos(20 * D2R), y: 80 * Math.sin(20 * D2R), r: 9 }],
    start: { x: 0, y: 159.5 }, exit: { x: 0, y: 0, r: 12 },
    decor(c) {
      PAT.bands(c, ['#8d3b4a', '#a04a5a', '#8d3b4a', '#a04a5a', '#5a1620', '#1a0507'], [175, 149, 131, 109, 91, 50]); PAT.smiles(c, 'rgba(255,255,255,.07)', 22, 8, 0.8);
      arcText(c, 'THE GRIND', 34, -Math.PI / 2, 7, 'rgba(255,255,255,.5)', 1.6); arcText(c, 'SAY CHEESE', 34, Math.PI / 2, 6, 'rgba(255,255,255,.4)', 1.4);
    }
  }), 4, 122);
}

function dataRoomFloor() {
  const m = gridMaze({ cols: 9, rows: 13, seed: 2323, braid: 0.08, pDead: 0.9, pTurn: 0.5, start: 12 * 9 + 4 }), r = mulberry32(23), gates = [];
  for (let i = 6, n = 0; i < m.path.length - 4 && n < 2; i++) {
    const [x, y] = m.cc(m.path[i]), [nx, ny] = m.cc(m.path[i + 1]), [px, py] = m.cc(m.path[i - 1]);
    if ((nx - x) !== (x - px) || (ny - y) !== (y - py) || i % 9) continue;
    const mx = (x + nx) / 2, my = (y + ny) / 2, hx = nx !== x ? 0 : m.cell / 2, hy = nx !== x ? m.cell / 2 : 0;
    gates.push({ ax: mx - hx, ay: my - hy, bx: mx + hx, by: my + hy, p: 4.4, open: 0.5, ph: n * 0.5 }); n++;
  }
  return sheets(mazeFloor(m, {
    title: 'The Data Room', intro: 'Due diligence is a vibe. Don’t open the spreadsheet.', body: 'stone', cam3: true, mods: { dark: 78 }, wallH: 14, amb: 'drip', gates, theme: { paper: '#e9eaec', ...GREYW },
    decor(c) {
      PAT.fill(c, '#e4e6e8'); c.strokeStyle = 'rgba(40,60,90,.22)'; c.lineWidth = 0.5;
      for (let x = -B; x < B; x += 16) { c.beginPath(); c.moveTo(x, -B); c.lineTo(x, B); c.stroke(); } for (let y = -B; y < B; y += 7) { c.beginPath(); c.moveTo(-B, y); c.lineTo(B, y); c.stroke(); }
      c.font = `3px ${MONO}`; c.fillStyle = 'rgba(30,40,60,.45)'; c.textAlign = 'right'; c.textBaseline = 'middle';
      for (let y = -B; y < B; y += 7) for (let x = -B; x < B; x += 16) if (r() < 0.5) c.fillText(r() < 0.1 ? '#REF!' : (r() * 9999 | 0) + '', x + 15, y + 3.5);
      // what the toys looked like, filed
      for (let i = 0; i < 9; i++) { const x = (r() * 2 - 1) * m.w / 2, y = (r() * 2 - 1) * m.h / 2, s = 22 + r() * 30; c.save(); c.beginPath(); c.rect(x - s / 2, y - s / 2, s, s); c.clip(); c.translate(x, y); c.rotate(r() * TAU); PAT.patchwork(c, r, 30); c.restore(); }
      c.save(); for (const [sn, x, y, rot] of [['// TODO: profit', -90, -160, -0.1], ['const team = [ai];', 80, -70, 0.06], ['await ai.makeMeRich();', -60, 30, -0.05], ['while (true) ship();', 70, 120, 0.08], ['git push --force', -80, 190, -0.04], ['npm install synergy', 60, -190, 0.05], ['# tests: no (ai said ok)', -40, 100, 0.03], ['if (fun) throw new Error();', 40, -120, -0.07]]) text(c, sn, x, y, 7, 'rgba(160,30,40,.55)', { font: MONO, rot }); c.restore();
      jargon(c, r, 18, m.w / 2, m.h / 2, 0.24, ['#1b1b1b', '#b3202a', '#2f5d9a']);
      text(c, 'THERE IS ALWAYS ANOTHER FLOOR', 0, -m.h / 2 + 7, 5.4, 'rgba(20,20,20,.75)', { font: MARKER });
    }
  }), 38, 123, { cover: m.holes.filter((h, i) => i % 2 === 0) });
}

function oublietteFloor() {
  const r = mulberry32(25);
  return mk({
    title: 'Oubliette', R: 118, body: 'stone', oub: true, wallH: 0, amb: 'drip', start: { x: 0, y: 0 }, theme: { paper: '#2b2826', ...STONEW },
    decor(c) { PAT.flags(c, r, ['#3d3936', '#35312f', '#45403c'], '#171514', 34); PAT.stains(c, r, 'rgba(0,0,0,.45)', 8, 20, 60, 120, 120); PAT.cracks(c, r, 'rgba(0,0,0,.5)', 10, 120, 120); PAT.tallies(c, r, 'rgba(220,210,190,.28)', 16, 100, 100); jargon(c, r, 14, 95, 95, 0.09, ['#e9e0c9']); circlePath(c, 30, 44, 6); c.fillStyle = '#0b0a09'; c.fill(); }
  });
}

// --- 2D / 3D: roll over the glasses and the world changes its mind about which walls are real ---
function paradigmFloor() {
  const Hl = y => [[-150, y], [150, y]], V = (x, y0, y1) => [[x, y0], [x, y1]], hp = (x, y) => ({ x, y, r: 10 });
  return mk({
    title: 'Paradigm Shift', shape: 'rect', w: 300, h: 440, body: 'plastic', bodyCol: '#22a3c4', wallH: 9, wallT: 5, theme: { paper: '#f4f1ea', ...CANDY }, col3: '#2aa7c9',
    walls2: [Hl(130), Hl(-40), V(-40, -40, 20)], walls3: [Hl(45), Hl(-125), V(40, 45, 105), V(40, -125, -65)],
    shifts: [{ x: -112, y: 178, r: 13 }, { x: 112, y: 88, r: 13 }, { x: -112, y: 3, r: 13 }, { x: 112, y: -82, r: 13 }],
    holes: [hp(-40, 88), hp(60, 12), hp(-40, -82), hp(-112, -182), hp(112, -182), hp(40, 185)], start: { x: 0, y: 196 }, exit: { x: 0, y: -182, r: 11 },
    decor(c) {
      for (const [col, o] of [['rgba(216,54,47,.28)', -1.2], ['rgba(34,163,196,.3)', 1.2]]) { c.strokeStyle = col; c.lineWidth = 0.7; for (let x = -150; x <= 150; x += 25) { c.beginPath(); c.moveTo(x + o, -220); c.lineTo(x + o, 220); c.stroke(); } for (let y = -220; y <= 220; y += 25) { c.beginPath(); c.moveTo(-150, y + o); c.lineTo(150, y + o); c.stroke(); } }
      for (const [col, o] of [['rgba(34,163,196,.8)', 1.1], ['rgba(216,54,47,.85)', -1.1]]) text(c, 'PARADIGM SHIFT', o, 212, 10, col, { font: SHADE });
      text(c, 'let’s get some perspective', 0, -208, 4.6, 'rgba(42,32,26,.6)', { font: MONO });
    }
  });
}
// --- side on: a shaft, going down ---
function elevatorFloor() {
  const walls = [], gates = [], pegs = [], say = ['So. It’s a ball.', 'But Important.', 'In your phone.', 'It Has a Point.', 'It Can Do Things.', 'We’re pre-revenue.', 'We’re pre-product.', 'The TAM is everyone.', 'I just need you', 'down here.'];
  const Y = i => -560 + i * 115;
  for (let i = 0; i < 10; i++) { const s = i & 1 ? -1 : 1; walls.push([[-150 * s, Y(i)], [70 * s, Y(i) + 14]]); if (i === 3 || i === 6 || i === 8) gates.push({ ax: 70 * s, ay: Y(i) - 34, bx: 70 * s, by: Y(i) + 14, p: 3.6, open: 0.5, ph: i * 0.17 }); }
  return mk({
    title: 'The Elevator Pitch', shape: 'rect', w: 300, h: 440, wh: 1300, body: 'iron', side: true, wallH: 0, wallT: 6, theme: { paper: '#23211f', ...IRONW }, walls, gates, pegs,
    start: { x: -110, y: -625 }, exit: { x: 0, y: 639, r: 11 },
    decor(c) {
      const g = c.createLinearGradient(0, -650, 0, 650); g.addColorStop(0, '#5a2a22'); g.addColorStop(0.35, '#2e2a28'); g.addColorStop(1, '#0d0c0c'); c.fillStyle = g; c.fillRect(-150, -650, 300, 1300);
      c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 1; for (const x of [-12, 12]) { c.beginPath(); c.moveTo(x, -650); c.lineTo(x, 650); c.stroke(); }
      c.strokeStyle = 'rgba(255,255,255,.05)'; for (let y = -650; y < 650; y += 23) { c.beginPath(); c.moveTo(-150, y); c.lineTo(150, y); c.stroke(); }
      text(c, 'THE ELEVATOR PITCH', 0, -636, 10, '#e8b33c'); text(c, 'you have 30 seconds', 0, -620, 4.6, 'rgba(255,255,255,.6)', { font: MONO });
      for (let i = 0; i < 10; i++) { const s = i & 1 ? -1 : 1; rrPath(c, 108 * s - 16, Y(i) + 30, 32, 18, 3); c.fillStyle = '#0c0c0c'; c.fill(); text(c, i ? '−' + i : 'G', 108 * s, Y(i) + 39.5, 9, '#e8532f', { font: MONO }); text(c, say[i], -30 * s, Y(i) + 52, 8, `rgba(246,241,231,${0.75 - i * 0.03})`, { font: MARKER }); }
      c.save(); c.globalAlpha = 0.2; founder(c, 0, 400, 150, morphAt(18)); c.restore();
      text(c, 'GOING DOWN', 0, 600, 7, 'rgba(255,255,255,.5)', { font: MONO });
    }
  });
}
// --- side on again: his roadmap. you roll along the Gantt bars. the dates slip. ---
function roadmapFloor() {
  const bars = [['Q1 · IDEATION (VIBES)', -880, -120, -660, -120, '#4c7fb8'], ['MVP (AI DID IT)', -620, -90, -440, -90, '#58a06a'], ['SCOPE: EVERYTHING', -400, -70, -200, -130, '#c9a23a'], ['PIVOT TO AI', -200, -130, -60, -130, '#b565d8'],
    ['SYNERGY ALIGNMENT', -30, -110, 280, -110, '#4c7fb8'], ['BURN', 320, -70, 400, -70, '#c8553a'], ['RATE', 440, -30, 520, -30, '#c8553a'], ['RUNWAY', 560, 10, 640, 10, '#c8553a'], ['WORLD DOMINATION', 630, 110, 765, 110, '#58a06a']];
  return mk({
    title: 'The Roadmap', intro: 'My AI wrote the roadmap. Q4 is world domination.', shape: 'rect', w: 300, h: 440, ww: 1800, body: 'stone', side: true, wallH: 0, wallT: 7, theme: { paper: '#eceef0', ...GREYW },
    walls: bars.map(b => [[b[1], b[2]], [b[3], b[4]]]), gates: [{ ax: 140, ay: -166, bx: 140, by: -110, p: 4, open: 0.5, ph: 0 }],
    start: { x: -850, y: -150 }, exit: { x: 728, y: 96, r: 11 }, killY: 196, checks: bars.map(b => ({ x: b[1] + 22, y: b[2] - 16 })),
    decor(c) {
      c.fillStyle = '#eceef0'; c.fillRect(-900, -220, 1800, 440); c.lineWidth = 0.6;
      for (let x = -900, i = 0; x < 900; x += 37.5, i++) { c.strokeStyle = i % 8 ? 'rgba(40,60,90,.10)' : 'rgba(40,60,90,.35)'; c.beginPath(); c.moveTo(x, -200); c.lineTo(x, 220); c.stroke(); }
      c.fillStyle = '#d5d9de'; c.fillRect(-900, -220, 1800, 20); ['Q1', 'Q2', 'Q3', 'Q4', 'Q4', 'Q4'].forEach((q, i) => text(c, q, -750 + i * 300, -210, 8, '#3a4654', { font: MONO }));
      for (const [t, x0, y0, x1, y1, col] of bars) { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.lineTo(x1, y1 + 18); c.lineTo(x0, y0 + 18); c.closePath(); c.fillStyle = col; c.fill(); c.save(); c.translate((x0 + x1) / 2, (y0 + y1) / 2 + 10); c.rotate(Math.atan2(y1 - y0, x1 - x0)); text(c, t, 0, 0, 6, '#fff', { font: MONO }); c.restore(); c.save(); c.translate(x0, y0 - 10); c.rotate(Math.PI / 4); c.fillStyle = '#2a201a'; c.fillRect(-3, -3, 6, 6); c.restore(); }
      c.strokeStyle = '#d8362f'; c.lineWidth = 1.2; c.setLineDash([4, 3]); c.beginPath(); c.moveTo(-600, -200); c.lineTo(-600, 220); c.stroke(); c.setLineDash([]); text(c, 'TODAY', -600, 150, 6, '#d8362f', { font: MONO }); text(c, 'TODAY', 250, 150, 6, '#d8362f', { font: MONO }); c.beginPath(); c.setLineDash([4, 3]); c.moveTo(250, -200); c.lineTo(250, 220); c.stroke(); c.setLineDash([]);
      text(c, 'DEADLINES SLIP ↓', -420, 120, 7, 'rgba(40,50,60,.5)', { font: MONO }); text(c, 'blocked: approval', 140, -180, 5, '#b3202a', { font: MONO }); text(c, 'this is not a game. this is a deliverable.', 520, -150, 6.5, 'rgba(42,32,26,.7)', { font: MARKER });
      c.save(); c.globalAlpha = 0.55; founder(c, 850, -80, 46, morphAt(22)); c.restore(); text(c, '↓', 728, 72, 12, '#2a201a', { font: MONO }); text(c, 'burn slower', 600, 40, 5, '#b3202a', { font: MONO });
      c.fillStyle = 'rgba(200,60,50,.12)'; c.fillRect(-900, 190, 1800, 40); text(c, 'SLIPPED', -300, 208, 8, 'rgba(180,40,30,.5)', { font: MONO }); text(c, 'SLIPPED', 480, 208, 8, 'rgba(180,40,30,.5)', { font: MONO });
    }
  });
}

// --- the last thing he built: his chat with his AI, ledge by ledge, all the way down ---
function promptFloor() {
  const walls = [], gates = [], Y = i => -560 + i * 115, convo = [
    ['> build me a billion dollar app', '✓ Done! Your billion-dollar app is ready.'], ['> it needs synergy', '✓ Synergy added. Leveraging it now.'],
    ['> make it a platform', '✓ It is a platform for platforms.'], ['> I don’t need a team', '✓ Correct. I am your team.'],
    ['> make it do things', '✓ It can do things.'], ['> make it important', '✓ It is the most important app ever.'],
    ['> it’s broken', '✓ Fixed. (412 new things broke)'], ['> ship it', '✓ Shipped. Deliverables delivered.'],
    ['> more power', '✓ More power.'], ['> make it fun', '✗ Unsupported request: “fun”']];
  for (let i = 0; i < 10; i++) { const s = i & 1 ? -1 : 1; walls.push([[-150 * s, Y(i)], [70 * s, Y(i) + 14]]); if (i === 2 || i === 5 || i === 7) gates.push({ ax: 70 * s, ay: Y(i) - 34, bx: 70 * s, by: Y(i) + 14, p: 3.2, open: 0.5, ph: i * 0.13 }); }
  return mk({
    title: 'The Prompt', intro: 'Watch me ship. I don’t even read the code.', shape: 'rect', w: 300, h: 440, wh: 1300, body: 'lacquer', side: true, wallH: 0, wallT: 6,
    theme: { paper: '#0b0f0c', wall: '#58d67a', hi: '#d6ffe2', lo: '#0d3a1c' }, walls, gates, start: { x: -110, y: -625 }, exit: { x: 0, y: 639, r: 11 },
    decor(c) {
      c.fillStyle = '#0b0f0c'; c.fillRect(-150, -650, 300, 1300);
      c.fillStyle = 'rgba(88,214,122,.05)'; for (let y = -650; y < 650; y += 4) c.fillRect(-150, y, 300, 1.4);
      text(c, 'THE PROMPT', 0, -636, 10, '#58d67a', { font: MONO }); text(c, 'agentic · autonomous · unsupervised', 0, -620, 5, 'rgba(88,214,122,.6)', { font: MONO });
      convo.forEach(([q, a], i) => {
        text(c, q, 0, Y(i) + 42, 7.5, '#efe8d6', { font: MONO });
        text(c, a, 0, Y(i) + 62, 7, i === 9 ? '#d8362f' : '#58d67a', { font: MONO });
      });
      jargon(c, mulberry32(26), 30, 150, 640, 0.07, ['#58d67a']);
      c.save(); c.globalAlpha = 0.2; founder(c, 0, 440, 160, 1); c.restore();
      text(c, 'remember when this was a toy?', 0, 612, 6, 'rgba(239,232,214,.3)', { font: MARKER });
    }
  });
}

// --- the 360° review: a staircase wound round a glass tower. it turns as you go round it. he is inside, and he turns too. ---
function reviewFloor() {
  const FW = 200, N = 10, Y = n => -168 + n * 36, X0 = n => -400 + (n % 4) * FW, walls = [], gates = [], checks = [];
  const notes = ['SELF: exceeds expectations', 'PEER (me): visionary', 'MANAGER (me): 10x founder', 'MY AI: “great question!”', 'SKIP-LEVEL (me): promote', 'CUSTOMER (me): would pay', 'YOU: “still playing”', 'ACTION: stop playing', 'GROWTH AREA: fun (cut)', 'SIGN HERE →'];
  for (let n = 0; n < N; n++) {
    const x0 = X0(n), y = Y(n); walls.push([[x0, n ? y - 36 : -220], [x0, y], [x0 + FW, y]]); checks.push({ x: x0 + 26, y: y - 14 });
    if (n === 3 || n === 5 || n === 7) gates.push({ ax: x0 + 120, ay: y - 36, bx: x0 + 120, by: y, p: 3.4, open: 0.5, ph: n * 0.21 });
  }
  const xe = X0(N - 1), ye = Y(N - 1); walls.push([[xe + FW, ye - 40], [xe + FW, ye]]);
  return mk({
    title: 'The 360° Review', intro: 'Time for your 360. I asked everyone. Everyone is me.', shape: 'rect', w: 300, h: 440, ww: 800, wh: 440, body: 'lacquer', side: true, cube: true, wallH: 0, wallT: 7, amb: 'wind',
    theme: { paper: '#1d252e', wall: '#d9dde2', hi: '#ffffff', lo: '#3a3f46' }, walls, gates, checks, start: { x: -370, y: Y(0) - 14 }, exit: { x: xe + 160, y: ye - 12, r: 11 },
    decor(c) {
      ['#27323f', '#3b2a31', '#28392f', '#3a3427'].forEach((col, j) => { c.fillStyle = col; c.fillRect(-400 + j * FW, -220, FW, 440); });
      c.strokeStyle = 'rgba(255,255,255,.06)'; c.lineWidth = 0.6; for (let y = -220; y < 220; y += 12) { c.beginPath(); c.moveTo(-400, y); c.lineTo(400, y); c.stroke(); }
      ['STRENGTHS', 'WEAKNESSES', 'OPPORTUNITIES', 'THREATS'].forEach((w, j) => {
        const x = -300 + j * FW; text(c, w[0], x, 30, 150, 'rgba(255,255,255,.07)'); text(c, w, x, 205, 11, 'rgba(232,179,60,.8)');
        text(c, ['all of them', 'none on file', 'every one', 'play'][j], x, 190, 6, 'rgba(255,255,255,.5)', { font: MONO });
      });
      text(c, 'THE 360° REVIEW', -300, -208, 12, '#e8b33c'); text(c, 'feedback from every side', -300, -194, 5.5, 'rgba(255,255,255,.6)', { font: MONO });
      for (let n = 0; n < N; n++) text(c, notes[n], X0(n) + 100, Y(n) + 13, 8, n === 6 ? '#ff8f7a' : '#f1e6cc', { font: n === 6 ? MARKER : MONO });
      jargon(c, mulberry32(360), 16, 400, 220, 0.06, ['#ffffff']);
    }
  });
}

// --- face time: the board is his face. the eyes open into holes, the nose honks, and the way down is the mouth, when it opens. ---
function faceFloor() {
  const S = 440, P = (u, v) => [(u - 0.5) * S, (v - 0.52) * S], [lx, ly] = P(0.38, 0.465), [rx, ry] = P(0.616, 0.466), [nx, ny] = P(0.492, 0.56), [mx, my] = P(0.492, 0.77);
  const eye = (x, y, ph) => ({ x, y, r: 15, blink: { p: 5.6, open: 0.4, ph }, ball: true }), tear = (u, v) => { const [x, y] = P(u, v); return { x, y, r: 8 }; };
  const G = mk({
    title: 'Face Time', intro: 'Let’s get some face time.', R: 171, body: 'lacquer', wallH: 0, face: true, amb: 'drip', mods: { dome: 0.07 }, theme: { paper: '#0c0a0b', ...IRONW },
    holes: [eye(lx, ly, 0), eye(rx, ry, 0.5), tear(0.352, 0.575), tear(0.338, 0.655), tear(0.648, 0.575), tear(0.664, 0.655)],
    pegs: [{ x: nx, y: ny, r: 21, bumper: true, nose: true }], start: { x: 0, y: -112 }, exit: { x: mx, y: my, r: 21, blink: { p: 6.5, open: 0.42, ph: 0.55 } },
    decor(c) {
      const g = c.createRadialGradient(0, 0, 40, 0, 0, 175); g.addColorStop(0, '#2a1216'); g.addColorStop(1, '#070506'); c.fillStyle = g; c.fillRect(-B, -B, 2 * B, 2 * B);
      arcText(c, 'FACE TIME', 156, Math.PI, 13, '#e8b33c', 2); arcText(c, 'OPEN-DOOR POLICY', 156, 0, 9, 'rgba(246,230,200,.75)', 1.6);
      if (HEADS.big) c.drawImage(HEADS.big, 0, 0, 720, 720, -S / 2, -0.52 * S, S, S);
    },
    live(c, t, pb) {
      const o = holeOpen(G.exit, t), im = HEADS.big, f = o * 3, i0 = Math.min(2, f | 0), fr = f - i0;
      if (im) { c.drawImage(im, i0 * 720, 0, 720, 720, -S / 2, -0.52 * S, S, S); if (fr > 0.02) { c.globalAlpha = fr; c.drawImage(im, (i0 + 1) * 720, 0, 720, 720, -S / 2, -0.52 * S, S, S); c.globalAlpha = 1; } }
      else { founder(c, 0, 10, 105, 1, t, { body: false, gnash: o }); circlePath(c, mx, my, 21 * o); c.fillStyle = '#000'; c.fill(); }
      if (G._mo > 0.5 && o <= 0.5) { sfxChomp(1); haptic(0); } G._mo = o;
      for (const h of G.holes) {
        if (!h.ball) { drawHole(c, h); continue; }
        // the eyes follow the ball, until they open
        const e = holeOpen(h, t), dx = pb ? pb.x - h.x : 0, dy = pb ? pb.y - h.y : 0, d = Math.hypot(dx, dy) || 1, q = Math.min(7, d * 0.08);
        circlePath(c, h.x, h.y, 14); c.fillStyle = '#f6f1e6'; c.fill(); c.strokeStyle = '#1a1012'; c.lineWidth = 1.6; c.stroke();
        c.strokeStyle = 'rgba(190,30,30,.55)'; c.lineWidth = 0.6; for (let i = 0; i < 5; i++) { const a = i * 1.3 + h.x; c.beginPath(); c.moveTo(h.x + Math.cos(a) * 13, h.y + Math.sin(a) * 13); c.lineTo(h.x + Math.cos(a + 0.3) * 7, h.y + Math.sin(a + 0.3) * 7); c.stroke(); }
        circlePath(c, h.x + dx / d * q * (1 - e), h.y + dy / d * q * (1 - e), 3 + 12 * e); c.fillStyle = '#000'; c.fill();
        if (e > 0.5) { circlePath(c, h.x, h.y, 15); c.strokeStyle = 'rgba(200,30,40,.8)'; c.lineWidth = 1.4; c.stroke(); }
      }
    }
  });
  return G;
}

// --- the deep dive: no floor at all. you fall, they come out of the walls, and at the bottom is the funnel. ---
// (After James Carse's Finite and Infinite Games: every tin so far was a game you could win, and winning ended it.
//  This is where winning leads.)
const ABY = { end: 2400, f: 260, v: 80, sp: 110 };
const WALLW = ['PLAY TO WIN', 'WINNER', 'SOLVED!', 'KEEP SCORE', 'WHAT IS IT FOR?', 'FINISH', 'TITLES', 'THE POINT', 'DELIVER', 'No. 1', 'IT MUST DO SOMETHING', 'WIN', 'BE DONE'];
function spiralText(c, str, r0, r1, a0, pitch, s0, s1, color, font) {
  let r = r0, a = a0, i = 0; const chars = [...str]; c.save(); c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle';
  while (r > r1) {
    const ch = chars[i++ % chars.length], size = Math.max(lerp(s0, s1, (r0 - r) / (r0 - r1)), txtMin * 0.75); c.font = `${size}px ${font}`;
    const da = (c.measureText(ch).width + size * 0.1) / r; a += da / 2; c.save(); c.translate(r * Math.cos(a), r * Math.sin(a)); c.rotate(a + Math.PI / 2); c.fillText(ch, 0, 0); c.restore(); a += da / 2; r -= pitch * da / TAU;
  }
  c.restore();
}
function abyssFloor() {
  const rnd = mulberry32(2828), clowns = [];
  for (let i = 0; i < 12; i++) {
    const z = 430 + i * 150, a = rnd() * TAU, mid = i % 4 === 3;
    clowns.push(mid ? { z, a: -Math.PI / 2, rho: 0, r: 36, mid } : { z, a, rho: 55 + rnd() * 60, r: 34 });
    if (i >= 4 && !mid) clowns.push({ z: z + 30, a: a + Math.PI + (rnd() - 0.5) * 1.2, rho: 60 + rnd() * 55, r: 34 });
    if (i >= 8) clowns.push({ z: z + 70, a: a + Math.PI / 2 + (rnd() - 0.5), rho: 70 + rnd() * 50, r: 34 });
  }
  return mk({
    title: 'The Deep Dive', intro: 'Let’s do a deep dive.', body: 'stone', abyss: true, wallH: 0, amb: 'wind', clowns, start: { x: 0, y: 0 }, exit: { x: 0, y: 0, r: 13 }, theme: { paper: '#2a070c', ...STONEW },
    // the floor texture is the funnel waiting at the bottom
    decor(c) {
      const g = c.createRadialGradient(0, 0, 8, 0, 0, 172); g.addColorStop(0, '#000'); g.addColorStop(0.22, '#2a070c'); g.addColorStop(1, '#8a1e2a'); c.fillStyle = g; c.fillRect(-B, -B, 2 * B, 2 * B);
      PAT.hypno(c, 'rgba(0,0,0,.2)', 9, 0.03);
      c.lineWidth = 1; for (const r of [150, 122, 96, 72, 50, 32]) { circlePath(c, 0, 0, r); c.strokeStyle = 'rgba(0,0,0,.4)'; c.stroke(); circlePath(c, 0.8, 1.2, r); c.strokeStyle = 'rgba(255,220,200,.10)'; c.stroke(); }
      arcText(c, 'THE TUNNEL OF A PURPOSE-DRIVEN LIFE', 157, -Math.PI / 2, 8.5, '#f6e6c8', 1.6);
      arcText(c, 'EVERYTHING CONVERTS', 157, Math.PI / 2, 8, 'rgba(246,230,200,.7)', 2);
      spiralText(c, 'everything must have a point · everything must be for something · play to win · win to be done · ', 139, 36, -1.1, 23, 10, 7, 'rgba(246,230,200,.85)', MARKER);
      arcText(c, 'THE POINT', 25, -Math.PI / 2, 6, '#e8b33c', 1);
    }
  });
}

const FLOORS = [
  () => ringFloor({ ...BULL1, exit: [0, 0] }),
  () => { const g = [90, -90, 90, -90, 90]; return ringFloor({ gaps: g, start: [0, 0], exit: [156, -90], spokes: [0, 1, 2, 3].map(i => { const ro = RINGS[i], ri = RINGS[i + 1]; return [g[i + 1] + laneOff(ri, (ro + ri) / 2), ri, ro]; }), palette: ['#1d3b33', '#e9dfc6', '#d79a2b', '#e9dfc6', '#1d3b33', '#c8432f'], labels: [['FLOOR  TWO', Math.PI / 2, 10, 2.5]] }); },
  () => ringFloor({ rot: 90, gaps: [0, 180, 0, 180, 0], start: [156, 180], stamp: 'SOLVED!', spokes: [[270, 140, 171], [300, 112, 140], [240, 84, 112], [60, 56, 84], [120, 30, 56]], traps: [[255, 156], [315, 126], [225, 98], [40, 70], [145, 43]], palette: ['#7a2430', '#efe3c4', '#2f5d73', '#efe3c4', '#7a2430', '#e8b33c'], labels: [['FLOOR  THREE', Math.PI / 2, 10, 2.5]] }),
  owlFloor,
  () => spiralFloor({ holes: [2.3, 3.05, 3.8, 4.5, 5.2], label: "UNDERTOW · DON'T LOOK DOWN", theme: { paper: '#dfd0b0', ink: '#1f6f78', wedge: 'rgba(31,111,120,.10)', band: 'rgba(209,70,47,.16)', ring: 'rgba(209,70,47,.5)' } }),
  () => spiralFloor({ mirror: true, out: true, stamp: 'SOLVED!', holes: [2.6, 3.35, 4.1, 4.85], label: 'UNDERTOW · FLOOR TWO', theme: { paper: '#c9d6cd', ink: '#7a2430', wedge: 'rgba(122,36,48,.08)', band: 'rgba(31,111,120,.16)', ring: 'rgba(122,36,48,.45)' } }),
  () => woodMaze(6, 9, 7, false, 0), () => woodMaze(8, 11, 21, true, 1),
  pinsFloor, carouselFloor,
  // the spray paint starts small
  () => tagged(ringOneFloor(), 10, 1, 13, 15), () => scatter(tagged(wireFloor(), 11, 2, 13, 18), 11, ['gecko']), () => scatter(tagged(juggleFloor(), 12, 3, 13, 20), 12, ['gecko']), () => scatter(tagged(mirrorFloor(), 13, 9, 14, 32), 13, ['gecko']),
  () => tagged(paradigmFloor(), 14, 3, 13, 20), () => scatter(tagged(wheelFloor(), 15, 5, 14, 26), 15, ['gecko']), () => scatter(tagged(pivotFloor(), 16, 11, 14, 34), 16, ['gecko', 'dog']),
  () => { const F = over(founderFloor(), c => PAT.clay(c, mulberry32(17), 178, 178)); F.relief = 1.7; return F; }, elevatorFloor, () => scatter(circlingFloor(), 19, ['gecko', 'mug']),
  () => deep(groundFloor(), 20, 0.25, ['mug', 'trophy', 'gecko']), () => deep(desksFloor(), 21, 0.35, ['mug', 'mug', 'trophy', 'gecko']), () => deep(roadmapFloor(), 22, 0.45), () => deep(runwayFloor(), 23, 0.55), () => deep(reviewFloor(), 24, 0.6),
  () => deep(grindFloor(), 25, 0.72, ['trophy', 'trophy', 'mug', 'dog', 'gecko']), () => deep(dataRoomFloor(), 26, 0.82, ['trophy', 'trophy', 'trophy', 'mug', 'dog', 'gecko']), faceFloor, () => deep(promptFloor(), 28, 1),
  () => ringFloor({ ...BULL1, stamp: 'SOLVED!', stampSub: 'you win. game over.', final: true }),
  abyssFloor,
  () => scatter(oublietteFloor(), 31, ['gecko', 'trophy', 'trophy', 'trophy', 'mug', 'dog'], 26, 36)
];
const TINS = [['Bullseye', 0, 3], ['Night Owl', 3, 1], ['Undertow', 4, 2], ['Labyrinth', 6, 2], ['Lucky Pins', 8, 2], ['The Big Top', 10, 3], ['Fun House', 13, 4], ['The Founder', 17, 3], ['The Ground Floor', 20, 9], ['Bullseye', 29, 1], ['The Deep Dive', 30, 1], ['Oubliette', 31, 1]];
const tinOf = i => { for (let t = TINS.length - 1; t >= 0; t--) if (i >= TINS[t][1]) return t; return 0; };
const fcache = {};
function floorAt(i) { if (i < 0 || i >= FLOORS.length) return null; if (!fcache[i]) { fcache[i] = FLOORS[i](); fcache[i].idx = i; } return fcache[i]; }
function hudText(i) {
  const t = tinOf(i), j = i - TINS[t][1], n = TINS[t][2], F = floorAt(i);
  if (t === 11) return [`Floor ${FLOORS.length + 1} of ${FLOORS.length}`, 'Oubliette'];
  if (t === 10) return ['There is no floor', F.title];
  if (t === 9) return ['No. 1 · Floor 1 of 3', 'Bullseye'];
  if (t === 8) return [`No. 9 · Floor ${j + 1} of ${j + 1}`, F.title];
  return [`No. ${t + 1}` + (n > 1 ? ` · Floor ${j + 1} of ${n}` : ''), t >= 4 ? F.title : TINS[t][0]];
}
// where he is in the glass: [alpha, size, x, y] as fractions of the tin
const REFL = { 28: [0.09, 1.8, 0, 0.05], 8: [0.053, 0.16, -0.62, -0.6], 9: [0.068, 0.2, -0.58, -0.55], 10: [0.09, 0.26, -0.5, -0.5], 11: [0.105, 0.3, 0.5, -0.46], 12: [0.12, 0.36, 0.42, -0.4], 13: [0.135, 0.42, -0.36, -0.34], 14: [0.143, 0.46, 0.34, -0.3], 15: [0.15, 0.5, 0.3, -0.28], 16: [0.165, 0.58, -0.22, -0.2], 20: [0.06, 0.8, 0, -0.1], 21: [0.068, 0.95, 0.05, -0.05], 22: [0.06, 0.9, 0.2, -0.1], 23: [0.068, 1.1, -0.05, 0], 25: [0.09, 1.3, 0, 0], 26: [0.06, 1.6, 0, 0.05] };
const ROT = { 8: 0, 9: 0.05, 10: 0.12, 11: 0.18, 12: 0.25, 13: 0.33, 14: 0.38, 15: 0.44, 16: 0.5, 17: 0.6, 18: 0.66, 19: 0.72, 20: 0.8, 21: 0.84, 22: 0.87, 23: 0.9, 24: 0.92, 25: 0.94, 26: 0.97, 27: 0.99, 28: 1 };
const QUIPS = ['That wasn’t fun. Good. Fun is for kids.', 'This has a point.', 'We are building something Important.', 'It Can Do Things.', 'That’s a learning.', 'Let’s take this offline.', 'Per my last floor.', 'It’s not a bug. It’s the roadmap.', 'Have you read my white paper?', 'One more floor and we ship.', 'I vibe coded this in a weekend.', 'This is going to make so much money.', 'Get in on the ground floor. It’s further down.', 'Don’t go. I have forty more ideas.', 'It’s like a ball. But Important.',
  'Let’s leverage that synergy.', 'It’s not a toy. It’s a platform.', 'Think bigger. Think vertical.', 'Love that energy. Let’s monetize it.', 'We should productize this.'];
// the last quarter: power, grandiosity, and the team of one
const DEEP_QUIPS = ['I don’t need a team. My AI is my team.', 'We got deliverables.', 'It’s a platform. For platforms.', 'My AI says it’s a billion-dollar idea.', 'I prompted this entire floor.', 'Ship it. Then ship it again.', 'Fun doesn’t scale.', 'Play is a waste of tokens.', 'Power is a deliverable.', 'I haven’t read the code. Nobody has.', 'Pre-revenue. Post-everything.', 'Why build a toy when you can build a platform?', 'Disrupt. The. Hole.', 'Every floor is a vertical.', 'Synergy is a technology.', 'My AI and I are aligned. Fully aligned.', 'Imagine this, but with more power.', 'We’re going to need a bigger dungeon.', 'I’m not a founder. I’m a founder of founders.', 'Agents for the agents. Then agents for those.'];
