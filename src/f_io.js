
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
function onOrient(e) { if (e.beta == null || e.gamma == null) return; motionOK = true; rawG = gravFromOrient(e.beta, e.gamma); }
function listenMotion() { if (!motionListening) { addEventListener('deviceorientation', onOrient); motionListening = true; } }
function screenAngle() { const a = (screen.orientation && typeof screen.orientation.angle === 'number') ? screen.orientation.angle : (window.orientation || 0); return ((a % 360) + 360) % 360; }

function updateTilt(dt) {
  let tx = 0, ty = 0;
  if (drag) { tx = drag.tx; ty = drag.ty; }
  else if (motionOK && rawG) {
    const v = applyCalib(rawG), dx = v[0], dy = -v[1], a = screenAngle();
    if (a === 90) { tx = dy; ty = -dx; } else if (a === 270) { tx = -dy; ty = dx; } else if (a === 180) { tx = -dx; ty = -dy; } else { tx = dx; ty = dy; }
  } else {
    tx = ((keys.ArrowRight || keys.d) ? 1 : 0) - ((keys.ArrowLeft || keys.a) ? 1 : 0);
    ty = ((keys.ArrowDown || keys.s) ? 1 : 0) - ((keys.ArrowUp || keys.w) ? 1 : 0);
    tx *= 0.22; ty *= 0.22;
  }
  const m = Math.hypot(tx, ty); if (m > 1) { tx /= m; ty /= m; }
  const f = 1 - Math.exp(-dt * 30);
  tilt.x += (tx - tilt.x) * f; tilt.y += (ty - tilt.y) * f;
}
cv.addEventListener('pointerdown', e => { drag = { sx: e.clientX, sy: e.clientY, tx: 0, ty: 0, id: e.pointerId }; try { cv.setPointerCapture(e.pointerId); } catch (_) {} });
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
let AC = null, master = null, musicBus = null, rollGain = null, rollFilter = null, noiseBuf = null;
function initAudio() {
  if (AC) { if (AC.state !== 'running') AC.resume().catch(() => {}); return; }
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  master = AC.createGain(); master.gain.value = muted ? 0 : 0.9; master.connect(AC.destination);
  musicBus = AC.createGain(); musicBus.gain.value = 0.7; musicBus.connect(master);
  noiseBuf = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const src = AC.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
  rollFilter = AC.createBiquadFilter(); rollFilter.type = 'bandpass'; rollFilter.frequency.value = 600; rollFilter.Q.value = 0.7;
  rollGain = AC.createGain(); rollGain.gain.value = 0;
  src.connect(rollFilter); rollFilter.connect(rollGain); rollGain.connect(master); src.start();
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
function sfxRustle() { if (!AC || muted) return; burst(5200, 0.8, 0.12, 0.05, 'highpass'); }
function sfxDrip() { if (!AC || muted) return; const f = 900 + Math.random() * 900; blip('sine', f * 1.6, f, 0.07, 0.07); blip('sine', f * 1.6, f, 0.07, 0.02, 0.19); }
// a waltz that does not survive the trip down
const MEL = [4, 7, 12, 11, 7, 4, 2, 5, 11, 9, 5, 2, -1, 2, 7, 5, 2, -1, 0, 4, 7, 12, null, null, 9, 12, 9, 5, 9, 5, 7, 12, 7, 4, 7, 4, 2, 5, 9, 7, -1, 2, 0, 4, 7, 0, null, null], BASS = [0, 0, 7, 7, 7, 7, 0, 0, 5, 5, 0, 0, 7, 7, 0, 0];
const music = { rot: null, beat: 0, next: 0 }; let amb = null, nextDrip = 0, drone = null, wind = null;
function setMusic() { const r = ROT[floorIdx]; music.rot = r == null ? null : r; amb = F.amb || null; }
function note(t, f, dur, vol, type, rot) { const o = AC.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = (Math.random() - 0.5) * 130 * rot; const g = AC.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400 - 1750 * rot; o.connect(lp); lp.connect(g); g.connect(musicBus); o.start(t); o.stop(t + dur + 0.05); }
function audioFrame(playing) {
  if (!AC || !rollGain) return; const t = AC.currentTime;
  let tot = 0, cnt = 0; for (const b of balls) if (b.state === 'roll' && b.kind !== 'rust') { tot += Math.hypot(b.vx, b.vy); cnt++; }
  rollGain.gain.setTargetAtTime(playing ? Math.min(0.08, tot / 9000) : 0, t, 0.04); rollFilter.frequency.setTargetAtTime(350 + Math.min(1800, (cnt ? tot / cnt : 0) * 2.2), t, 0.05);
  if (!drone) { drone = AC.createGain(); drone.gain.value = 0; drone.connect(master); for (const f of [55, 57.6, 82.1]) { const o = AC.createOscillator(); o.type = 'sine'; o.frequency.value = f; o.connect(drone); o.start(); }
    wind = AC.createGain(); wind.gain.value = 0; const n = AC.createBufferSource(); n.buffer = noiseBuf; n.loop = true; const f = AC.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = 0.6; n.connect(f); f.connect(wind); wind.connect(master); n.start(); }
  const deep = playing && state !== 'title' && tinOf(floorIdx) >= 8 && floorIdx !== 26;
  drone.gain.setTargetAtTime(deep ? 0.05 : 0, t, 0.8); wind.gain.setTargetAtTime(playing && amb === 'wind' ? 0.05 + 0.03 * Math.sin(clock * 1.8) : 0, t, 0.3);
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

