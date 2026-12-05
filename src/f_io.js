
// ---------- input ----------
let rawG = null, motionOK = false, motionListening = false, calib = null;
let drag = null; const keys = {};
function gravFromOrient(beta, gamma) {
  const b = beta * D2R, g = gamma * D2R;
  return [Math.sin(g) * Math.cos(b), -Math.sin(b), -Math.cos(g) * Math.cos(b)];
}
function setCalib(g0) {
  const n = Math.hypot(g0[0], g0[1], g0[2]) || 1, v = [g0[0] / n, g0[1] / n, g0[2] / n];
  const ax = [v[1] * -1 - v[2] * 0, v[2] * 0 - v[0] * -1, v[0] * 0 - v[1] * 0]; // v x (0,0,-1)
  const sn = Math.hypot(ax[0], ax[1], ax[2]), cs = -v[2];
  calib = sn < 1e-4 ? null : { k: [ax[0] / sn, ax[1] / sn, ax[2] / sn], c: cs, s: sn };
}
function applyCalib(v) {
  if (!calib) return v;
  const { k, c, s } = calib, kv = k[0] * v[0] + k[1] * v[1] + k[2] * v[2];
  const cr = [k[1] * v[2] - k[2] * v[1], k[2] * v[0] - k[0] * v[2], k[0] * v[1] - k[1] * v[0]];
  return [0, 1, 2].map(i => v[i] * c + cr[i] * s + k[i] * kv * (1 - c));
}
function onOrient(e) { if (e.beta == null || e.gamma == null) return; motionOK = true; drag = null; rawG = gravFromOrient(e.beta, e.gamma); }
function listenMotion() { if (!motionListening) { addEventListener('deviceorientation', onOrient); motionListening = true; } }
function screenAngle() { const a = typeof window.orientation === 'number' ? window.orientation : (screen.orientation && typeof screen.orientation.angle === 'number') ? screen.orientation.angle : 0; return ((a % 360) + 360) % 360; }

function updateTilt(dt) {
  let tx = 0, ty = 0;
  if (motionOK && rawG) {
    const v = applyCalib(rawG), dx = v[0], dy = -v[1], a = screenAngle();
    if (a === 90) { tx = dy; ty = -dx; } else if (a === 270) { tx = -dy; ty = dx; } else if (a === 180) { tx = -dx; ty = -dy; } else { tx = dx; ty = dy; }
  } else if (drag) { tx = drag.tx; ty = drag.ty; }
  else {
    tx = ((keys.ArrowRight || keys.d) ? 1 : 0) - ((keys.ArrowLeft || keys.a) ? 1 : 0);
    ty = ((keys.ArrowDown || keys.s) ? 1 : 0) - ((keys.ArrowUp || keys.w) ? 1 : 0);
    tx *= 0.22; ty *= 0.22;
  }
  const m = Math.hypot(tx, ty); if (m > 1) { tx /= m; ty /= m; }
  const f = 1 - Math.exp(-dt * 30);
  IH.own.x += (tx - IH.own.x) * f; IH.own.y += (ty - IH.own.y) * f; tilt.x = IH.own.x + IH.px; tilt.y = IH.own.y + IH.py;   // plus whatever hand is pushing from elsewhere
}
cv.addEventListener('pointerdown', e => { if (motionOK) return; drag = { sx: e.clientX, sy: e.clientY, tx: 0, ty: 0, id: e.pointerId }; try { cv.setPointerCapture(e.pointerId); } catch (_) {} });
cv.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  let tx = (e.clientX - drag.sx) / 140, ty = (e.clientY - drag.sy) / 140; const m = Math.hypot(tx, ty);
  if (m > 0.6) { tx *= 0.6 / m; ty *= 0.6 / m; } drag.tx = tx; drag.ty = ty;
});
const endDrag = e => { if (drag && e.pointerId === drag.id) drag = null; };
cv.addEventListener('pointerup', endDrag); cv.addEventListener('pointercancel', endDrag);
addEventListener('keydown', e => { keys[e.key] = true; if (e.key === 'r' && state === 'play') restartTin(); });
addEventListener('keyup', e => { keys[e.key] = false; });

// ---------- audio & haptics ----------
let AC = null, master = null, musicBus = null, noiseBuf = null, roll = null, wetSend = null;
// iPhone: Safari treats web sound as "ambient", so the ring/silent switch mutes it. Ask for "playback" (iOS 17+);
// on older iOS, a silent looping <audio> started from the tap does the same. And the motion-permission prompt can
// interrupt the sound engine, so any later touch picks it back up.
function iosAudio() {
  try { if (navigator.audioSession) { navigator.audioSession.type = 'playback'; return; } } catch (e) {}
  try { if (iosAudio.el) return; const n = 4000, b = new ArrayBuffer(44 + n), v = new DataView(b), w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true); for (let i = 0; i < n; i++) v.setUint8(44 + i, 128);
    const a = iosAudio.el = new Audio(URL.createObjectURL(new Blob([b], { type: 'audio/wav' }))); a.loop = true; a.setAttribute('playsinline', ''); a.play().catch(() => {}); } catch (e) {}
}
['pointerdown', 'touchend', 'click'].forEach(t => addEventListener(t, () => { if (AC && AC.state !== 'running' && !document.hidden) AC.resume().catch(() => {}); }, { capture: true, passive: true }));
function initAudio() {
  if (AC) { if (AC.state !== 'running') AC.resume().catch(() => {}); return; }
  iosAudio(); try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  master = AC.createGain(); master.gain.value = muted ? 0 : 0.9;
  const lim = AC.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 6; lim.ratio.value = 6; lim.attack.value = 0.003; lim.release.value = 0.15; master.connect(lim); lim.connect(AC.destination);
  musicBus = AC.createGain(); musicBus.gain.value = 0.7; musicBus.connect(master);
  noiseBuf = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // the room: dry little tin up top, a long tail in the dungeon
  const sr = AC.sampleRate, ir = AC.createBuffer(2, sr * 2.6, sr);
  for (let ch = 0; ch < 2; ch++) { const x = ir.getChannelData(ch); let lp = 0; for (let i = 0; i < x.length; i++) { lp += (Math.random() * 2 - 1 - lp) * 0.35; x[i] = lp * Math.exp(-i / (sr * 0.55)); } }
  const conv = AC.createConvolver(); conv.buffer = ir; wetSend = AC.createGain(); wetSend.gain.value = 0;
  master.connect(wetSend); wetSend.connect(conv); conv.connect(AC.destination);
  roll = makeRoll(); setRoom();
}
// ---------- the roll ----------
// A ball bearing rolling is a dense stream of tiny impacts (grit, seams, scratches) coloured by what it rolls on.
// So: a crackle loop whose playback rate rises with speed, plus a thin hiss, through a few body resonances
// for the current surface, wobbling at the ball's rotation rate.
const SURF = {
  tin: { res: [[1900, 5, 1], [3300, 8, 0.8], [5200, 10, 0.55]], hiss: 4200, grit: 1 },
  brass: { res: [[1500, 6, 1], [2700, 9, 0.8], [4300, 10, 0.5]], hiss: 3600, grit: 0.9 },
  iron: { res: [[750, 5, 1], [1600, 7, 0.8], [3100, 7, 0.5]], hiss: 2600, grit: 1.25 },
  wood: { res: [[450, 2.5, 1], [980, 3, 0.85], [1900, 2.5, 0.55]], hiss: 1900, grit: 1.35 },
  lacquer: { res: [[620, 3, 1], [1350, 4, 0.8], [2700, 3, 0.5]], hiss: 2500, grit: 0.7 },
  plastic: { res: [[820, 3, 1], [1700, 4, 0.8], [3000, 3, 0.5]], hiss: 2900, grit: 0.85 },
  tent: { res: [[560, 2, 1], [1250, 2.5, 0.7], [2400, 2, 0.45]], hiss: 2100, grit: 1 },
  stone: { res: [[380, 1.5, 1], [920, 2, 0.85], [2100, 1.8, 0.6]], hiss: 1600, grit: 2.1 },
  paper: { res: [[700, 1.2, 1], [1800, 1.5, 0.6], [3600, 1.2, 0.5]], hiss: 1500, grit: 0.55 }
};
function makeRoll() {
  const sr = AC.sampleRate, buf = AC.createBuffer(1, sr * 2, sr), x = buf.getChannelData(0);
  for (let t = Math.random() * 0.01; t < 1.99; t += -Math.log(1 - Math.random()) / 110) {
    const i0 = (t * sr) | 0, a = Math.pow(Math.random(), 2.6) * (Math.random() < 0.5 ? -1 : 1), len = 18 + (Math.random() * 30 | 0);
    for (let j = 0; j < len; j++) x[i0 + j] += a * (Math.random() * 2 - 1) * Math.exp(-j / (len * 0.3));
  }
  let pk = 0; for (let i = 0; i < x.length; i++) pk = Math.max(pk, Math.abs(x[i])); for (let i = 0; i < x.length; i++) x[i] /= pk;
  const crk = AC.createBufferSource(); crk.buffer = buf; crk.loop = true; const crkG = AC.createGain();
  const hs = AC.createBufferSource(); hs.buffer = noiseBuf; hs.loop = true; const hsLP = AC.createBiquadFilter(); hsLP.type = 'lowpass'; const hsHP = AC.createBiquadFilter(); hsHP.type = 'highpass'; hsHP.frequency.value = 350; const hsG = AC.createGain();
  const inp = AC.createGain(), out = AC.createGain(), wob = AC.createGain(), vol = AC.createGain(); vol.gain.value = 0; wob.gain.value = 1;
  crk.connect(crkG); crkG.connect(inp); hs.connect(hsHP); hsHP.connect(hsLP); hsLP.connect(hsG); hsG.connect(inp);
  const bands = [0, 1, 2].map(() => { const f = AC.createBiquadFilter(); f.type = 'bandpass'; const g = AC.createGain(); inp.connect(f); f.connect(g); g.connect(out); return { f, g }; });
  const dry = AC.createBiquadFilter(); dry.type = 'highpass'; dry.frequency.value = 600; const dryG = AC.createGain(); dryG.gain.value = 0.22; inp.connect(dry); dry.connect(dryG); dryG.connect(out);
  const lfo = AC.createOscillator(); lfo.frequency.value = 4; const lfoG = AC.createGain(); lfoG.gain.value = 0.22; lfo.connect(lfoG); lfoG.connect(wob.gain);
  out.connect(wob); wob.connect(vol); vol.connect(master); crk.start(); hs.start(); lfo.start();
  const R = { crk, crkG, hsLP, hsG, bands, lfo, vol, surf: null };
  R.setSurf = (name, now) => {
    if (R.surf === name) return; R.surf = name; const S = SURF[name] || SURF.tin;
    S.res.forEach(([f, q, g], i) => { R.bands[i].f.frequency.setTargetAtTime(f, now, 0.02); R.bands[i].f.Q.setTargetAtTime(q, now, 0.02); R.bands[i].g.gain.setTargetAtTime(g * Math.sqrt(q) * 0.7, now, 0.02); });
    R.grit = S.grit; R.hiss = S.hiss;
  };
  R.setSurf('tin', AC.currentTime); return R;
}
function rollSurface(b) {
  if (b.z === 1 && b.deck) return b.deck.style === 'iron' ? 'iron' : 'wood';
  if (b.onSheet) return 'paper';
  return F.body === 'tin' ? (F.theme.wall === '#d8b25a' ? 'brass' : 'tin') : F.body;
}
function setRoom() {
  if (!wetSend || !F) return; const t = tinOf(floorIdx);
  wetSend.gain.setTargetAtTime(F.oub ? 0.55 : t >= 8 && !F.final ? 0.32 : t >= 5 ? 0.12 : 0.03, AC.currentTime, 0.4);
}
function tick(vel, pitch = 1) {
  if (!AC || muted) return;
  const t = AC.currentTime, a = Math.min(1, vel / 700), amp = 0.04 + 0.5 * a * a;
  const n = AC.createBufferSource(); n.buffer = noiseBuf;
  const f = AC.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 2400 * pitch;
  const g = AC.createGain(); g.gain.setValueAtTime(amp * 0.7, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.022);
  n.connect(f); f.connect(g); g.connect(master); n.start(t, Math.random() * 1.5, 0.04);
  const o = AC.createOscillator(); o.type = 'sine'; o.frequency.value = (2500 + Math.random() * 900) * pitch;
  const og = AC.createGain(); og.gain.setValueAtTime(amp * 0.22, t); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.05 + 0.07 * a);
  o.connect(og); og.connect(master); o.start(t); o.stop(t + 0.16);
}
function sfxDrop(exit) {
  if (!AC || muted) return;
  const t = AC.currentTime;
  if (exit) { tick(300, 0.6); return; }
  const o = AC.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(240, t); o.frequency.exponentialRampToValueAtTime(60, t + 0.18);
  const g = AC.createGain(); g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.25);
  [0.13, 0.21, 0.27, 0.31].forEach((d, i) => setTimeout(() => tick(260 - i * 50, 0.45), d * 1000));
}
function sfxWhoosh(dur = 0.9) {
  if (!AC || muted) return;
  if (dur > 1.2) { const t = AC.currentTime, n = AC.createBufferSource(); n.buffer = noiseBuf; n.loop = true; const f = AC.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 0.9; f.frequency.setValueAtTime(1600, t); f.frequency.exponentialRampToValueAtTime(90, t + dur); const g = AC.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3, t + 0.5); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); n.connect(f); f.connect(g); g.connect(master); n.start(t); n.stop(t + dur + 0.1); return; }
  const t = AC.currentTime, n = AC.createBufferSource(); n.buffer = noiseBuf;
  const f = AC.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2;
  f.frequency.setValueAtTime(1800, t); f.frequency.exponentialRampToValueAtTime(180, t + 0.8);
  const g = AC.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.85);
  n.connect(f); f.connect(g); g.connect(master); n.start(t, Math.random(), 0.9);
}
function sfxWin(rot = 0) {
  if (!AC || muted) return;
  const t0 = AC.currentTime;
  [1046.5, 1318.5, 1568, 2093].forEach((fq0, i) => {
    const fq = fq0 * Math.pow(2, (-6 * rot + (Math.random() - 0.5) * rot * 1.6) / 12);
    const t = t0 + i * 0.09;
    for (const [mul, amp] of [[1, 0.16], [2.76, 0.05], [5.4, 0.02]]) {
      const o = AC.createOscillator(); o.frequency.value = fq * mul; const g = AC.createGain();
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(amp, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.3 / mul);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + 1.4);
    }
  });
}
function setMuted(m) {
  muted = m; store.set('muted', m);
  $('#bSound').classList.toggle('on', !m); $('#wave').style.display = m ? 'none' : '';
  if (master) master.gain.value = m ? 0 : 0.9;
}
const haptic = (() => {
  const lab = document.createElement('label'); lab.style.cssText = 'position:fixed;left:-200px;top:0;opacity:0;pointer-events:none';
  const inp = document.createElement('input'); inp.type = 'checkbox'; inp.setAttribute('switch', ''); lab.appendChild(inp);
  document.body.appendChild(lab); let last = 0;
  return (gap = 70) => { const n = performance.now(); if (n - last < gap) return; last = n; try { if (navigator.vibrate) navigator.vibrate(10); else lab.click(); } catch (e) {} };
})();

function blip(type, f0, f1, dur, vol, when = 0) { const t = AC.currentTime + when, o = AC.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); const g = AC.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05); }
function burst(freq, q, dur, vol, type = 'bandpass') { const t = AC.currentTime, n = AC.createBufferSource(); n.buffer = noiseBuf; const f = AC.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; const g = AC.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); n.connect(f); f.connect(g); g.connect(master); n.start(t, Math.random() * 1.5, dur + 0.05); }
function sfxHonk(p = 1) { if (!AC || muted) return; const t = AC.currentTime; for (const f of [392 * p, 466 * p]) { const o = AC.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 1.08, t); o.frequency.exponentialRampToValueAtTime(f * 0.92, t + 0.16); const bp = AC.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900 * p; bp.Q.value = 1.5; const g = AC.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.21); o.connect(bp); bp.connect(g); g.connect(master); o.start(t); o.stop(t + 0.24); } }
function sfxThud(p = 1) { if (!AC || muted) return; blip('sine', 130 / p, 45 / p, 0.22 * p, 0.5); burst(300, 0.7, 0.08, 0.2, 'lowpass'); }
function sfxClank(v = 1) { if (!AC || muted) return; for (const f of [523, 811, 1307]) blip('square', f, f * 0.98, 0.09, 0.035 * v); burst(2600, 2, 0.05, 0.12 * v); }
function sfxStamp() { if (!AC || muted) return; blip('sine', 180, 60, 0.12, 0.6); burst(900, 0.8, 0.07, 0.3, 'lowpass'); }
function sfxChomp(v = 1) { if (!AC || muted) return; burst(1500, 3, 0.03, 0.05 + 0.14 * v); blip('square', 210, 150, 0.035, 0.012 + 0.03 * v); }
function sfxRustle() { if (!AC || muted) return; burst(5200, 0.8, 0.12, 0.05, 'highpass'); }
function sfxDrip() { if (!AC || muted) return; const f = 900 + Math.random() * 900; blip('sine', f * 1.6, f, 0.07, 0.07); blip('sine', f * 1.6, f, 0.07, 0.02, 0.19); }
// a waltz that does not survive the trip down
const MEL = [4, 7, 12, 11, 7, 4, 2, 5, 11, 9, 5, 2, -1, 2, 7, 5, 2, -1, 0, 4, 7, 12, null, null, 9, 12, 9, 5, 9, 5, 7, 12, 7, 4, 7, 4, 2, 5, 9, 7, -1, 2, 0, 4, 7, 0, null, null], BASS = [0, 0, 7, 7, 7, 7, 0, 0, 5, 5, 0, 0, 7, 7, 0, 0];
const music = { rot: null, beat: 0, next: 0 }; let amb = null, nextDrip = 0, drone = null, wind = null;
function setMusic() { const r = ROT[floorIdx]; music.rot = r == null ? null : r; amb = F.amb || null; setRoom(); }
function note(t, f, dur, vol, type, rot) { const o = AC.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = (Math.random() - 0.5) * 130 * rot; const g = AC.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400 - 1750 * rot; o.connect(lp); lp.connect(g); g.connect(musicBus); o.start(t); o.stop(t + dur + 0.05); }
function audioFrame(playing) {
  if (!AC || !roll) return; const t = AC.currentTime;
  // loudest ball sets the surface; all of them set the energy
  let e2 = 0, top = null, topV = 0; for (const b of balls) if (b.state === 'roll') { const v = Math.hypot(b.vx, b.vy); e2 += v * v * (b.kind === 'rust' ? 0.5 : 1); if (v > topV) { topV = v; top = b; } }
  const v = Math.sqrt(e2), s = Math.min(2, v / 600);
  if (top) roll.setSurf(rollSurface(top), t);
  const on = playing && v > 6 && !(abyss && abyss.phase === 'fall') ? 1 : 0;
  roll.vol.gain.setTargetAtTime(on * Math.min(1, 1.25 * Math.pow(s, 0.75)), t, 0.03);
  roll.crk.playbackRate.setTargetAtTime(0.3 + 1.25 * Math.min(1.8, s), t, 0.03);
  roll.crkG.gain.setTargetAtTime(0.9 * roll.grit, t, 0.05);
  roll.hsG.gain.setTargetAtTime(0.06 + 0.12 * Math.min(1, s), t, 0.05);
  roll.hsLP.frequency.setTargetAtTime(roll.hiss * (0.45 + 0.55 * Math.min(1, s)), t, 0.05);
  roll.lfo.frequency.setTargetAtTime(Math.min(40, 1.5 + topV / (TAU * BALL_R)), t, 0.05);
  if (!drone) { drone = AC.createGain(); drone.gain.value = 0; drone.connect(master); for (const f of [55, 57.6, 82.1]) { const o = AC.createOscillator(); o.type = 'sine'; o.frequency.value = f; o.connect(drone); o.start(); }
    wind = AC.createGain(); wind.gain.value = 0; const n = AC.createBufferSource(); n.buffer = noiseBuf; n.loop = true; const f = AC.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = 0.6; n.connect(f); f.connect(wind); wind.connect(master); n.start(); }
  const deep = playing && state !== 'title' && tinOf(floorIdx) >= 8 && !F.final;
  drone.gain.setTargetAtTime(deep ? 0.05 : 0, t, 0.8); wind.gain.setTargetAtTime(playing && amb === 'wind' ? (abyss && abyss.phase === 'fall' ? 0.16 : 0.05) + 0.03 * Math.sin(clock * 1.8) : 0, t, 0.3);
  if (playing && amb === 'drip' && t > nextDrip) { nextDrip = t + 1.8 + Math.random() * 4.5; sfxDrip(); }
  if (muted || music.rot == null || state === 'title' || !playing) return;
  const rot = music.rot, spb = 60 / (150 * (1 - 0.55 * rot)), shift = -7 * rot; if (music.next < t) music.next = t + 0.05;
  while (music.next < t + 0.25) {
    const i = music.beat % MEL.length, bar = (i / 3) | 0, bb = i % 3, n = MEL[i];
    if (n != null && Math.random() > rot * 0.28) note(music.next, 523.25 * Math.pow(2, (n + shift + (Math.random() < rot * 0.14 ? (Math.random() < 0.5 ? -1 : 1) : 0)) / 12), spb * 0.9, 0.028, 'square', rot);
    if (bb === 0) note(music.next, 130.81 * Math.pow(2, (BASS[bar] + shift) / 12), spb * 1.1, 0.05, 'triangle', rot); else note(music.next, 261.63 * Math.pow(2, (BASS[bar] + shift + (bb === 1 ? 4 : 7)) / 12), spb * 0.4, 0.016, 'triangle', rot);
    music.next += spb; music.beat++;
  }
}

