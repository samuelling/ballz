
// ---------- Invisible Hands, and the Meridian Chamber of Commerce ----------
// Ballz Hallz is the Chamber, made into a ball game. So it speaks the Chamber's network: the same ten controls
// every member site has (source, bleed, motif, rot, palette, depth, pulse, visitor, weird, glitch), the same five
// readings (depth, dwell, dive, flinch, count), the same same-browser channel, and the same Invisible Hands rooms.
// On top of that, things only a tin has: a hand that pushes it, him, a honk, a white sheet.
// Everything from other people is numbers 0..1, or text from the Chamber's own atoms.json, drawn as canvas text.
const CHAMBER = 'https://linglab.org/chamber/', ME = 'ballz', PUSH = 0.32;
const NET = { source: 0, bleed: 0, motif: 0, rot: 0, palette: 0, depth: 0, pulse: 0, visitor: 0, weird: 0, glitch: 0 };
const IH = { px: 0, py: 0, summonT: -9, tearT: -9, pulseT: -9, hit: 0, fall: 0, flinch: 0, since: 0, own: { x: 0, y: 0 }, ghosts: new Map(), lastRemote: 0 };
let hands = null, netAllow = true, DIR = [], ATOMS = {}, atomsLoading = {}, member = null, memberImg = {}, pulseLine = '', pulseImg = null;
try { netAllow = localStorage.getItem('chamber:net') !== 'off'; } catch (e) {}

// the directory, and whichever member is bleeding in
// fetched only once something on the network touches the tin
let dirAsked = false;
function ensureDir() { if (dirAsked) return; dirAsked = true; fetch(CHAMBER + 'directory.json').then(r => r.json()).then(d => { if (Array.isArray(d)) DIR = d; pickMember(); }).catch(() => {}); }
function sourceSlug(v) {
  if (!DIR.length) return null; const n = DIR.length, at = Math.min(n - 1, Math.floor(clamp(v, 0, 1) * n));
  for (let d = 0; d < n; d++) for (let s = -1; s <= 1; s += 2) { const e = DIR[((at + s * d) % n + n) % n]; if (e && e.live) return e.slug; }
  return null;
}
function loadAtoms(slug) {
  if (ATOMS[slug] || atomsLoading[slug]) return ATOMS[slug]; const e = DIR.find(q => q.slug === slug); if (!e) return null; atomsLoading[slug] = 1;
  const url = new URL(e.path.toLowerCase() + 'atoms.json', CHAMBER).href;   // linglab.org serves every repo at a lowercase path
  fetch(url).then(r => r.json()).then(a => {
    a.images = (a.images || []).slice(0, 8).map(p => new URL(p, url).href); a.name = String(a.name || e.name).slice(0, 48);
    const icon = typeof a.icon === 'string' && /^[MLCQZHVAmlcqzhva0-9 .,\-eE]+$/.test(a.icon) ? a.icon : null; a.path = icon ? new Path2D(icon) : null;
    ATOMS[slug] = a; pickMember();
  }).catch(() => {});
  return null;
}
function pickMember() { ensureDir(); const s = sourceSlug(NET.source); member = s ? loadAtoms(s) : null; }
function photo(src) {   // member photographs: loaded once each, used only if they arrive
  if (memberImg[src]) return memberImg[src].ok ? memberImg[src].im : null;
  const im = new Image(); im.crossOrigin = 'anonymous'; memberImg[src] = { im, ok: false }; im.onload = () => { memberImg[src].ok = true; }; im.src = src; return null;
}
const pickOf = a => a && a.length ? a[(Math.random() * a.length) | 0] : null;
// what he says, once the Chamber has got into him
function memberLine() { if (!member || !netAllow) return null; const b = NET.bleed, r = NET.rot; if (Math.random() > Math.min(0.85, b * 1.2 + r * 0.8)) return null; return b > 0.2 ? pickOf(member.lines) : null; }
function memberWord() { if (!member || !netAllow || Math.random() > Math.min(0.9, NET.bleed * 2 + NET.rot)) return null; const w = pickOf(member.words) || member.word; return w ? String(w).toUpperCase().slice(0, 24) : null; }
function memberSprite(k) {
  const a = member; if (!a || !a.path) return null; const key = 'm' + (k * 100 | 0) + a.slug; if (sprites[key]) return sprites[key];
  const rr = BALL_R * k, size = Math.ceil(rr * 2.6 + 4), m = size / 2, cn = document.createElement('canvas'); cn.width = cn.height = size; const c = cn.getContext('2d'), pal = a.palette || {};
  c.translate(m, m); c.scale(rr * 2.3, rr * 2.3); const g = c.createRadialGradient(-0.15, -0.2, 0.02, 0, 0, 0.6); g.addColorStop(0, '#ffffff'); g.addColorStop(0.25, pal.accent || '#c8642b'); g.addColorStop(1, pal.bg || '#1a140f');
  c.fillStyle = g; c.fill(a.path); c.lineWidth = 0.03; c.strokeStyle = 'rgba(0,0,0,.6)'; c.stroke(a.path);
  return (sprites[key] = cn);
}

function setNet(id, v, remote) {
  if (!(id in NET) || !netAllow) return; ensureDir(); const old = NET[id]; NET[id] = clamp(v, 0, 1); if (remote) IH.lastRemote = Date.now();
  if (id === 'source') pickMember();
  if (id === 'pulse' && NET.pulse > 0.5 && old <= 0.5) firePulse();
  if (id === 'glitch' && NET.glitch > 0.5 && old <= 0.5) { IH.tearT = clock; glitchAt = 0; }
  if (id === 'motif') sprites = {};
}
function firePulse() {
  const a = member; if (!a) return; IH.pulseT = clock; pulseLine = String(pickOf(a.lines) || a.name).slice(0, 90); const src = pickOf(a.images); pulseImg = src ? photo(src) : null; if (!pulseImg && src) setTimeout(() => { pulseImg = photo(src); }, 300); tick(900, 0.3);
}
// the visitor: the member's trapped character, whispering
let visitorAt = 0, visitorN = 0;
function visitorStep() {
  if (!(NET.visitor > 0.5) || !netAllow || state !== 'play' || desc || clock < visitorAt) return; const a = member, who = a && a.who; if (!who || !who.lines || !who.lines.length) return;
  visitorAt = clock + 6.5; toast(String(who.name || 'Someone').slice(0, 24) + ': ' + String(who.lines[visitorN++ % who.lines.length]).slice(0, 120), 4800);
}
// white sheets, dropped on the board from somewhere else. some are photographs.
function dropSheet() {
  if (!F || F.oub || F.abyss || F.cube || F.side || state !== 'play') return; const pb = player(); if (!pb) return;
  const a = (Math.random() * TAU), d = 30 + Math.random() * 40, x = clamp(pb.x + Math.cos(a) * d, -140, 140), y = clamp(pb.y + Math.sin(a) * d, -140, 140), src = member && NET.bleed >= 0.35 ? pickOf(member.images) : null;
  F.sheets.push({ x, y, w: 32, h: 42, rot: (Math.random() - 0.5) * 1.4, title: memberWord() || pickOf(SHEET_TITLES), cover: true, rt: true, img: src, cap: src ? String(pickOf(member.captions) || member.name).slice(0, 40) : null });
  if (src) photo(src); sfxRustle();
}
function drawLooseSheet(c, s) {
  if (!s.img) return drawSheet(c, s); const im = photo(s.img);
  c.save(); c.translate(s.x, s.y); c.rotate(s.rot); c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = 3; c.shadowOffsetY = 1.6; c.fillStyle = '#f6f3ea'; c.fillRect(-s.w / 2, -s.h / 2, s.w, s.h); c.shadowColor = 'transparent';
  if (im) { const iw = s.w - 5, ih = s.h - 13, q = Math.max(iw / im.width, ih / im.height), sw = iw / q, sh = ih / q; c.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, -iw / 2, -s.h / 2 + 2.5, iw, ih); } else { c.fillStyle = '#222'; c.fillRect(-s.w / 2 + 2.5, -s.h / 2 + 2.5, s.w - 5, s.h - 13); }
  c.fillStyle = '#2a201a'; c.font = `500 ${s.w * 0.1}px ${MONO}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s.cap || '', 0, s.h / 2 - 5, s.w - 4); c.restore();
}

// ---------- the room ----------
const trigs = {};
const edge = (id, v, fn) => { const was = trigs[id] || 0; trigs[id] = v; if (v > 0.5 && was <= 0.5) fn(); };
function setupHands() {
  if (!window.InvisibleHands) return;
  const W = () => F.shape === 'round' ? [F.R, F.R] : [F.ww / 2, F.wh / 2], pb = () => player(), LABEL = { source: 'Source (which Chamber member bleeds in)', bleed: 'Bleed (how much leaks in)', motif: 'Motif (the ball becomes theirs)', rot: 'Rot (his words turn)', palette: 'Palette', depth: 'Depth (the lights go)', pulse: 'Pulse', visitor: 'Visitor (whispers)', weird: 'Weird (the picture goes)', glitch: 'Glitch (tear it)' };
  const params = Object.keys(NET).map(k => ({ id: k, label: LABEL[k], kind: k === 'pulse' || k === 'glitch' ? 'trig' : k === 'visitor' ? 'toggle' : 'cont', get: () => NET[k], set: v => setNet(k, v, true) }));
  params.push(
    { id: 'pushX', label: 'Push the tin left · right', get: () => 0.5 + IH.px / (2 * PUSH), set: v => { IH.px = (clamp(v, 0, 1) - 0.5) * 2 * PUSH; } },
    { id: 'pushY', label: 'Push the tin up · down', get: () => 0.5 + IH.py / (2 * PUSH), set: v => { IH.py = (clamp(v, 0, 1) - 0.5) * 2 * PUSH; } },
    { id: 'summon', label: 'Summon him', kind: 'trig', get: () => 0, set: v => edge('summon', v, () => { IH.summonT = clock; sfxChomp(1); setTimeout(() => sfxChomp(1), 240); }) },
    { id: 'speak', label: 'He speaks', kind: 'trig', get: () => 0, set: v => edge('speak', v, () => { if (state === 'play' && !desc && floorIdx >= 8) say(floorIdx >= 20 ? DEEP_QUIPS : QUIPS); }) },
    { id: 'honk', label: 'Honk', kind: 'trig', get: () => 0, set: v => edge('honk', v, () => sfxHonk(0.75 + Math.random() * 0.5)) },
    { id: 'sheet', label: 'Drop a white sheet', kind: 'trig', get: () => 0, set: v => edge('sheet', v, dropSheet) });
  const outs = [
    { id: 'depth', label: 'Depth (how far down)', get: () => floorIdx / (FLOORS.length - 1) },
    { id: 'dwell', label: 'Dwell (time on this floor)', get: () => clamp((clock - IH.since) / 120, 0, 1) },
    { id: 'dive', label: 'Dive (ball speed)', get: () => { const b = pb(); return b && b.state === 'roll' ? clamp(Math.hypot(b.vx, b.vy) / 700, 0, 1) : 0; } },
    { id: 'flinch', label: 'Flinch (knocks)', get: () => IH.flinch },
    { id: 'count', label: 'Count (learnings)', get: () => clamp(runDrops / 100, 0, 1) },
    { id: 'fall', label: 'Fall (dropped in a hole)', get: () => IH.fall },
    { id: 'tiltX', label: 'Tilt left · right', get: () => clamp(0.5 + IH.own.x * 1.25, 0, 1) },
    { id: 'tiltY', label: 'Tilt toward · away', get: () => clamp(0.5 + IH.own.y * 1.25, 0, 1) },
    { id: 'x', label: 'Ball across', get: () => { const b = pb(); return b ? clamp(0.5 + b.x / (2 * W()[0]), 0, 1) : 0.5; } },
    { id: 'y', label: 'Ball down', get: () => { const b = pb(); return b ? clamp(0.5 + b.y / (2 * W()[1]), 0, 1) : 0.5; } }];
  try { hands = InvisibleHands.create({ app: 'ballz-hallz', name: 'Ballz Hallz', params, outs, stateHz: 10, allow: netAllow }); } catch (e) { hands = null; return; }
  hands.on('allow', v => { netAllow = !!v; try { localStorage.setItem('chamber:net', v ? 'on' : 'off'); } catch (e) {} if (!v) clearNet(); });
  hands.on('state', p => { if (p.app === 'ballz-hallz') IH.ghosts.set(p.id, Object.assign(IH.ghosts.get(p.id) || {}, { s: p.state, name: String(p.name || '').slice(0, 24) })); });
  hands.on('peers', ps => { const ids = new Set(ps.map(p => p.id)); for (const k of IH.ghosts.keys()) if (!ids.has(k)) IH.ghosts.delete(k); });
  // a room follows you from Chamber member to member in this tab; it follows you in here too
  hands.on('status', st => { try { if (st === 'on' && hands.room) sessionStorage.setItem('ih-room', hands.room); if (st === 'off' && !hands.room) sessionStorage.removeItem('ih-room'); } catch (e) {} $('#ihMark').classList.toggle('on', st === 'on'); });
  setTimeout(() => { try { const keep = sessionStorage.getItem('ih-room'); if (keep && !hands.room && hands.status !== 'on' && netAllow) hands.join(keep); } catch (e) {} }, 0);
  $('#ihBox').append(hands.panel()); $('#ihMark').append(hands.badge()); $('#ihWrap').hidden = false;
}
function clearNet() { for (const k in NET) NET[k] = 0; IH.px = IH.py = 0; member = null; sprites = {}; }

// ---------- alone: Chamber members open in other tabs of this browser ----------
let bc = null; const TABS = {};
try { bc = new BroadcastChannel('chamber'); } catch (e) {}
if (bc) {
  bc.onmessage = ev => { const m = ev.data || {}; if (m.t === 'st' && typeof m.slug === 'string' && m.slug !== ME) TABS[m.slug] = { outs: m.outs || {}, name: String(m.name || m.slug).slice(0, 40), at: Date.now() }; if (m.t === 'set' && (m.to === ME || m.to === '*') && typeof m.v === 'number') setNet(m.p, m.v, true); };
  // the Chamber's sites read this: the deeper you are down here, the more they rot up there
  setInterval(() => { if (!F) return; const o = {}; for (const q of ['depth', 'dwell', 'dive', 'flinch', 'count']) o[q] = Math.round(netOut(q) * 1000) / 1000; try { bc.postMessage({ t: 'st', slug: ME, name: 'Ballz Hallz', outs: o, p: Object.assign({}, NET), allow: netAllow }); } catch (e) {} }, 500);
}
function netOut(q) { const b = player(); return q === 'depth' ? floorIdx / (FLOORS.length - 1) : q === 'dwell' ? clamp((clock - IH.since) / 120, 0, 1) : q === 'dive' ? (b && b.state === 'roll' ? clamp(Math.hypot(b.vx, b.vy) / 700, 0, 1) : 0) : q === 'flinch' ? IH.flinch : clamp(runDrops / 100, 0, 1); }
// the tin's own slow LFOs, the same shape as a member's: only while a member is open nearby, and only until someone takes over
const net0 = Date.now();
setInterval(() => {
  const now = Date.now(), live = Object.keys(TABS).filter(s => now - TABS[s].at < 3000 && s !== 'chamber'); for (const s in TABS) if (now - TABS[s].at > 3000) delete TABS[s];
  visitorStep();
  if (!netAllow || now - IH.lastRemote < 20000 || (hands && hands.status === 'on' && hands.peers.length)) return;
  if (!live.length) { if (NET.bleed || NET.rot || NET.motif || NET.palette) { NET.bleed = NET.rot = NET.motif = NET.palette = 0; sprites = {}; } return; }
  ensureDir(); const other = live[Math.floor(now / 45000) % live.length], e = DIR.findIndex(q => q.slug === other), t = (now - net0) / 1000, deep = Math.max(floorIdx / (FLOORS.length - 1), TABS[other].outs.depth || 0);
  if (e >= 0 && Math.abs(NET.source - (e + 0.5) / DIR.length) > 1e-4) { NET.source = (e + 0.5) / DIR.length; pickMember(); }
  const lfo = 0.5 - 0.5 * Math.cos(t / 90 * TAU), lfo2 = 0.5 - 0.5 * Math.cos(t / 37 * TAU + 1.3);
  NET.bleed = clamp(lfo * (0.12 + 0.6 * deep), 0, 1); NET.rot = clamp(lfo2 * (0.15 + 0.5 * deep), 0, 1); NET.palette = clamp(lfo * deep * 0.6, 0, 1);
  const mo = deep >= 0.95 && lfo > 0.7 ? 1 : 0; if (mo !== NET.motif) { NET.motif = mo; sprites = {}; }
}, 700);

// ---------- drawing what comes in ----------
// over the tin, after everything else: their colours, the dark, a flash of them, him, the hand that is pushing
function drawNet(k) {
  const Rp = (F.shape === 'round' ? F.R : Math.max(F.w, F.h) / 2) * k, c = ctx;
  if (NET.palette > 0.01 && member && member.palette) { c.save(); c.globalCompositeOperation = 'color'; c.globalAlpha = 0.75 * NET.palette; c.fillStyle = member.palette.accent || '#c8642b'; c.fillRect(-Rp, -Rp, 2 * Rp, 2 * Rp); c.globalCompositeOperation = 'multiply'; c.globalAlpha = 0.35 * NET.palette; c.fillStyle = member.palette.bg || '#1a140f'; c.fillRect(-Rp, -Rp, 2 * Rp, 2 * Rp); c.restore(); }
  if (NET.depth > 0.01) {
    const b = player(), v = b && ballView(b), p = v && !F.cube && !(abyss && abyss.phase === 'fall') && cam3 < 0.01 ? [(v.x - cam.x) * k, (v.y - cam.y) * k] : [0, 0], r = lerp(520, 46, Math.pow(NET.depth, 0.7)) * k;
    const g = c.createRadialGradient(p[0], p[1], r * 0.35, p[0], p[1], r); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${0.97 * Math.min(1, NET.depth * 1.6)})`); c.fillStyle = g; c.fillRect(-Rp, -Rp, 2 * Rp, 2 * Rp);
  }
  const pu = (clock - IH.pulseT) / 0.45;
  if (pu >= 0 && pu < 1 && member) {
    const a = Math.sin(Math.PI * pu), pal = member.palette || {}; c.save(); c.globalAlpha = a; c.fillStyle = pal.bg || '#000'; c.fillRect(-Rp, -Rp, 2 * Rp, 2 * Rp);
    if (pulseImg) { const q = Math.max(2 * Rp / pulseImg.width, 2 * Rp / pulseImg.height); c.globalAlpha = a * 0.85; c.drawImage(pulseImg, -pulseImg.width * q / 2, -pulseImg.height * q / 2, pulseImg.width * q, pulseImg.height * q); c.globalAlpha = a; }
    const fs = Math.max(15 * DPR, Rp * 0.085); c.font = `${fs}px Rye, serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = fs * 0.18; c.strokeStyle = pal.bg || '#000'; c.fillStyle = pal.ink || '#fff';
    const words = pulseLine.split(' '), lines = []; let cur = ''; for (const w of words) { const t = (cur + ' ' + w).trim(); if (c.measureText(t).width > Rp * 1.6 && cur) { lines.push(cur); cur = w; } else cur = t; } lines.push(cur);
    lines.slice(0, 4).forEach((l, i, A) => { const y = (i - (A.length - 1) / 2) * fs * 1.25; c.strokeText(l, 0, y); c.fillText(l, 0, y); }); c.restore();
  }
  const su = (clock - IH.summonT) / 1.5;
  if (su >= 0 && su < 1) { const L = Math.pow(Math.sin(Math.PI * su), 0.6); c.save(); c.globalAlpha = 0.9 * L; if (!headJaw(c, 0, Rp * 0.1, Rp * 2.6 * (0.55 + 0.55 * L), Math.min(1, L * 1.3))) { c.scale(Rp / 150, Rp / 150); founder(c, 0, 0, 90, 1, clock, { body: false, gnash: L }); } c.restore(); }
  const pm = Math.hypot(IH.px, IH.py);
  if (pm > 0.02) {   // the hand itself: a white glove, at the edge, shoving
    const ux = IH.px / pm, uy = IH.py / pm, a = Math.min(0.6, pm / PUSH * 0.7), hw = (F.shape === 'round' ? F.R : F.w / 2) * k, hh = (F.shape === 'round' ? F.R : F.h / 2) * k, s = Math.min(hw, hh) * 0.24 * (0.85 + 0.3 * pm / PUSH), d = Math.min(F.shape === 'round' ? hw : Math.min(hw / (Math.abs(ux) || 1e-6), hh / (Math.abs(uy) || 1e-6)), 9e9) * (0.97 - 0.1 * pm / PUSH);
    c.save(); c.translate(-ux * d, -uy * d); c.rotate(Math.atan2(uy, ux)); c.globalAlpha = a; c.fillStyle = '#fbf8f1'; c.strokeStyle = 'rgba(40,30,30,.6)'; c.lineWidth = Math.max(1, s * 0.04);
    c.beginPath(); c.ellipse(-s * 0.2, 0, s * 0.42, s * 0.36, 0, 0, TAU); c.fill(); c.stroke();
    for (let i = 0; i < 4; i++) { const yy = (i - 1.5) * s * 0.17, l = s * (0.38 + (i === 1 || i === 2 ? 0.08 : 0)); rrPath(c, s * 0.12, yy - s * 0.07, l, s * 0.14, s * 0.07); c.fill(); c.stroke(); }
    rrPath(c, -s * 0.3, -s * 0.48, s * 0.36, s * 0.14, s * 0.07); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(-s * 0.62, -s * 0.2); c.lineTo(-s * 0.62, s * 0.2); c.lineWidth = s * 0.08; c.stroke(); c.restore();
  }
}
// other people playing Ballz Hallz in the same room, on the same floor: their balls, faint, in your tin
function drawGhosts(k, at) {
  if (!IH.ghosts.size || !F) return; const [hw, hh] = F.shape === 'round' ? [F.R, F.R] : [F.ww / 2, F.wh / 2], sp = sprite(k, 'steel'), r = BALL_R * k;
  for (const g of IH.ghosts.values()) {
    const s = g.s || {}; if (s.depth == null || s.x == null || Math.round(s.depth * (FLOORS.length - 1)) !== floorIdx) continue;
    const tx = (s.x - 0.5) * 2 * hw, ty = (s.y - 0.5) * 2 * hh; if (g.dx == null || Math.hypot(tx - g.dx, ty - g.dy) > 120) { g.dx = tx; g.dy = ty; } g.dx += (tx - g.dx) * 0.25; g.dy += (ty - g.dy) * 0.25;
    const p = at(g.dx, g.dy); if (!p) continue; const rr = r * p[2];
    ctx.save(); ctx.globalAlpha = 0.45; ctx.drawImage(sp, p[0] - rr - 2, p[1] - rr - 2, 2 * rr + 4, 2 * rr + 4); ctx.globalAlpha = 0.6; circlePath(ctx, p[0], p[1], rr + 2); ctx.strokeStyle = '#9fe0ff'; ctx.lineWidth = 1.2 * DPR; ctx.stroke(); ctx.restore();
  }
}
