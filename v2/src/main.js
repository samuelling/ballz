// Ballz Hallz, rebuilt. The engine: one renderer, the tilt, the sound, and the product that slowly grows over the toy.
import * as THREE from 'three';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js';
import { FLOORS } from './floors.js';

const $ = s => document.querySelector(s), clamp = (v, a, b) => v < a ? a : v > b ? b : v, wait = ms => new Promise(r => setTimeout(r, ms)), pick = a => a[(Math.random() * a.length) | 0];
const cv = $('#gl'), card = $('#card');
const R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
const env = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), 0.04).texture;

// ---------- what is remembered ----------
const KEY = 'ballz2', S = { i: 0, solves: 0, coins: 0, play: 0, falls: 0, streak: 0, free: false, muted: false };
try { Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const debug = location.hash === '#debug';

// ---------- tilt ----------
// tilt: the board held flat, how far it leans, -1..1 each way. grav: where down really is on the screen, for boards stood on edge.
const tilt = { x: 0, y: 0 }, grav = { x: 0, y: 1 }, raw = { x: 0, y: 0 }, zero = { x: 0, y: 0 }, keys = {}, D2R = Math.PI / 180;
let motion = false, spin = 0, drag = null, bot = false;
function onOri(e) {
  if (e.beta == null || e.gamma == null) return; if (!motion) { motion = true; zero.x = zero.y = 0; }
  const b = e.beta * D2R, g = e.gamma * D2R; let x = Math.sin(g) * Math.cos(b), y = Math.sin(b);
  const a = (typeof window.orientation === 'number' ? window.orientation : (screen.orientation && screen.orientation.angle) || 0) * D2R; if (a) { const c = Math.cos(a), s = Math.sin(a);[x, y] = [x * c + y * s, -x * s + y * c]; }
  raw.x = x; raw.y = y;
}
const level = () => { zero.x = raw.x; zero.y = clamp(raw.y, -0.6, 0.6); };
function input(dt) {
  if (bot) return;
  if (motion) { const f = 1 - Math.exp(-dt * 16); tilt.x += (clamp((raw.x - zero.x) * 2.9, -1, 1) - tilt.x) * f; tilt.y += (clamp((raw.y - zero.y) * 2.9, -1, 1) - tilt.y) * f; grav.x = raw.x; grav.y = raw.y; spin = 0; return; }
  let tx = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0), ty = (keys.ArrowDown ? 1 : 0) - (keys.ArrowUp ? 1 : 0); if (drag) { tx = drag.x; ty = drag.y; }
  const f = 1 - Math.exp(-dt * 9); tilt.x += (tx - tilt.x) * f; tilt.y += (ty - tilt.y) * f; spin += tilt.x * dt * 1.7; grav.x = Math.sin(spin); grav.y = Math.cos(spin);   // no sensors: the arrow keys turn the world instead
}
addEventListener('keydown', e => { keys[e.key] = true; }); addEventListener('keyup', e => { keys[e.key] = false; });
const dragAt = e => { const r = card.getBoundingClientRect(), m = Math.min(r.width, r.height) * 0.32; drag = { x: clamp((e.clientX - r.left - r.width / 2) / m, -1, 1), y: clamp((e.clientY - r.top - r.height / 2) / m, -1, 1) }; };
card.addEventListener('pointerdown', e => { if (!motion) dragAt(e); }); card.addEventListener('pointermove', e => { if (drag) dragAt(e); }); addEventListener('pointerup', () => { drag = null; }); addEventListener('pointercancel', () => { drag = null; });

// ---------- sound ----------
let AC = null, master, rollG, rollF, humG, musG, noiseBuf;
function audioInit() {
  if (AC) return; AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = S.muted ? 0 : 0.9; const lim = AC.createDynamicsCompressor(); master.connect(lim); lim.connect(AC.destination);
  const nb = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate), d = nb.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = l * 0.6 + (Math.random() * 2 - 1) * 0.4; d[i] = l * 2.2; }
  const src = AC.createBufferSource(); src.buffer = nb; src.loop = true; rollF = AC.createBiquadFilter(); rollF.type = 'bandpass'; rollF.frequency.value = 300; rollF.Q.value = 0.9; rollG = AC.createGain(); rollG.gain.value = 0; src.connect(rollF); rollF.connect(rollG); rollG.connect(master); src.start(); noiseBuf = nb; musG = AC.createGain(); musG.gain.value = 0; musG.connect(master);
  const ho = AC.createOscillator(); ho.type = 'sawtooth'; ho.frequency.value = 46; const hf = AC.createBiquadFilter(); hf.type = 'lowpass'; hf.frequency.value = 150; humG = AC.createGain(); humG.gain.value = 0; ho.connect(hf); hf.connect(humG); humG.connect(master); ho.start();
}
function tone(f, dur, vol, type = 'sine', f2) { if (!AC) return; const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02); }
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
const snd = {
  roll(v) { if (!AC) return; const s = clamp(v / 420, 0, 1), t = AC.currentTime; rollG.gain.setTargetAtTime(s * s * 0.55 + (s > 0.02 ? 0.03 : 0), t, 0.05); rollF.frequency.setTargetAtTime(170 + s * 950, t, 0.05); },
  tick(v) { const a = clamp(v / 480, 0.04, 0.6); tone(1000 + Math.random() * 500, 0.05, a * 0.45, 'triangle'); tone(190, 0.08, a * 0.5, 'sine', 85); },
  bell(n) { const f = 523.25 * Math.pow(2, SCALE[n % SCALE.length] / 12); tone(f, 1.7, 0.26); tone(f * 2.76, 0.9, 0.08); tone(f * 5.4, 0.35, 0.035); },
  drop() { tone(520, 0.55, 0.3, 'sine', 62); }, ding() { tone(1318.5, 0.16, 0.1); setTimeout(() => tone(1760, 0.3, 0.1), 90); }, coin() { tone(1568, 0.08, 0.12, 'square'); setTimeout(() => tone(2093, 0.22, 0.12, 'square'), 70); },
  ping(f, v) { tone(f, 0.13, v); }, honk() { tone(233, 0.24, 0.22, 'sawtooth', 180); tone(311, 0.24, 0.1, 'square', 240); }, hum(v) { if (AC) humG.gain.setTargetAtTime(v, AC.currentTime, 0.12); }
};

// stock music. it arrives with the app: four chords and a clap, a little faster and louder every stage, and it never resolves.
const CH = [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]], mf = m => 440 * Math.pow(2, (m - 69) / 12); let musT = 0, musN = 0;
function note(f, at, v, dur, type = 'triangle') { const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(v, at + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, at + dur); o.connect(g); g.connect(musG); o.start(at); o.stop(at + dur + 0.02); }
function clap(at, v) { const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = 1900; g.gain.setValueAtTime(v, at); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.09); s.connect(f); f.connect(g); g.connect(musG); s.start(at, Math.random()); s.stop(at + 0.1); }
function music() {
  if (!AC) return; const s = stage(), on = started && s >= 5 && s < 12 && !FLOORS[idx].quiet, t = AC.currentTime; musG.gain.setTargetAtTime(on ? 0.5 + (s - 5) * 0.08 : 0, t, 0.4); if (!on || AC.state !== 'running') { musT = 0; return; }
  const step = 60 / (100 + s * 4) / 2; if (musT < t) musT = t + 0.05;
  while (musT < t + 0.2) { const i = musN % 8, ch = CH[(musN >> 3) % 4]; note(mf(ch[[0, 2, 1, 2, 0, 2, 1, 2][i]] + 12), musT, 0.05, 0.3); if (i === 0) note(mf(ch[0] - 12), musT, 0.09, 0.5, 'sine'); if (i === 2 || i === 6) clap(musT, 0.07); if (s >= 8 && (musN * 7) % 5 === 0) note(mf(72 + [0, 2, 4, 7, 9][(musN * 3) % 5]), musT, 0.035, 0.5, 'sine'); musT += step; musN++; }
}

// ---------- the product ----------
// stage 0 is a toy on a table. every stage adds a piece of app on top of it. pressing Solve adds them faster.
let idx = 0, cur = null, busy = false, started = false, t0 = 0, peel = null, lastToast = 0, lastFell = 0;
const stage = () => S.free ? 0 : peel != null ? peel : Math.min(12, FLOORS[idx].s + (FLOORS[idx].s >= 3 ? Math.min(S.solves, 3) : 0));
const YOU = ['Great idea! You’re absolutely right!', 'This could be a platform.', 'What if it had AI?', 'Nobody else is doing balls. (Everybody is doing balls.)', 'It’s personalized. For everyone.', 'We’re not a game. We’re a rolling company.', 'Fun doesn’t scale.', 'Add a waitlist.', 'Ship it. Then ship it again.', 'Play is a pre-revenue activity.', 'Who is this for? Everyone. So: you.'];
const SOLVED = ['Shipped. You didn’t even have to play.', 'Solved it for you. You’re welcome, me.', '10× faster than fun.', 'Why roll when you can scale?'];
const TOY = ['That bell isn’t on the roadmap.', 'Why are you playing with that? It has no KPI.', 'Bells don’t convert.'];
// the longer you stay on a floor, the more of the app gets stuck onto it
const STK = ['✨ New', 'Rate this floor ★★★★★', 'Invite 3 friends', '🔥 Trending', 'Sponsored', 'Try Pro free', 'Share your run', 'Tap to learn more', 'Enable notifications'];
let stkT = 0; const stkMax = () => clamp(stage() - 5, 0, 5);
function stickers(dt) { stkT += dt; if (stkT < 8 || busy) return; stkT = 0; if (card.querySelectorAll('.stk').length >= stkMax()) return; const el = document.createElement('button'); el.className = 'stk'; el.textContent = pick(STK) + '  ×'; el.style.left = (5 + Math.random() * 50) + '%'; el.style.top = (8 + Math.random() * 74) + '%'; el.style.transform = `rotate(${((Math.random() - 0.5) * 8).toFixed(1)}deg)`; el.onclick = () => el.remove(); card.append(el); }
function hud() {
  const s = stage(), b = document.body; b.classList.toggle('p1', s >= 5); b.classList.toggle('p2', s >= 7); b.classList.toggle('p3', s >= 10);
  document.querySelectorAll('[data-s]').forEach(e => e.classList.toggle('on', s >= +e.dataset.s && !e.dataset.off)); card.querySelectorAll('.stk').forEach((e, i) => { if (i >= stkMax()) e.remove(); }); if (FLOORS[idx].noKpi) $('#hKpi').classList.remove('on');
  $('#hName').textContent = FLOORS[idx].name + (s >= 7 ? '™' : ''); $('#hLvl').textContent = FLOORS[idx].end && idx === FLOORS.length - 1 ? 'LEVEL ∞ OF ∞' : `LEVEL ${idx + 1} OF ∞`; $('#hBar i').style.width = Math.min(96, 8 + idx * 6) + '%';
  $('#hCoin').textContent = s >= 5 ? `$${(S.coins * 1.2).toFixed(1)}K ARR` : `● ${S.coins}`; $('#hStreak').textContent = `🔥 ${S.streak}`; $('#hRank').textContent = `#${(48201 - S.coins * 137 - idx * 911).toLocaleString('en-US')}`; $('#kMrr').innerHTML = `$${(S.coins * 100).toLocaleString('en-US')} <em>▲ ${S.solves * 40 + 12}%</em>`;
}
// he is you: a face in the glass, yours, and the further down the more it is painted
function you(dt) {
  const s = stage(), el = $('#you'), L = clamp((s - 2) / 9 + S.solves * 0.05, 0, 1); if (s < 2 || !cur) { el.style.opacity = 0; return; }
  const col = clamp(Math.round(((cur.bx || 0) * 0.5 + 0.5) * 6), 0, 6), half = L < 0.45;
  el.style.backgroundImage = `url(../heads_${half ? 'half' : 'turn'}.webp)`; el.style.backgroundSize = half ? '700% 100%' : '700% 600%'; el.style.backgroundPosition = `${col / 6 * 100}% ${half ? 0 : 20}%`; el.style.opacity = 0.04 + 0.13 * L;
  const av = $('#hAv'); av.style.backgroundImage = el.style.backgroundImage; av.style.backgroundSize = half ? '700% 100%' : '700% 600%'; av.style.backgroundPosition = half ? '50% 0' : '50% 20%';
}
function toast(text, kind) {
  const el = document.createElement('div'); el.className = 'toast ' + (kind || ''); if (kind === 'ball') el.textContent = text; else { const av = document.createElement('i'); av.className = 'av'; av.style.cssText = $('#hAv').style.cssText; const d = document.createElement('div'), b = document.createElement('b'); b.textContent = 'You · Founder & CEO'; d.append(b, text); el.append(av, d); snd.ding(); }
  const box = $('#toasts'); box.append(el); while (box.children.length > 2) box.firstChild.remove(); setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 400); }, 3600);
}
function label(text) { const l = $('#label'); l.textContent = text; l.classList.add('on'); clearTimeout(label.t); label.t = setTimeout(() => l.classList.remove('on'), 5200); }
async function fadeTo(v, ms, col) { const f = $('#fade'); if (col) f.style.background = col; f.style.transition = `opacity ${ms}ms`; f.style.opacity = v; await wait(ms); }
async function say(text, ms, col) { const l = $('#line'); l.textContent = text; l.style.color = col || '#efe9dc'; l.classList.add('on'); await wait(ms); l.classList.remove('on'); await wait(700); }

// ---------- what a floor is given ----------
const E = { THREE, env, tilt, grav, get motion() { return motion; }, get spin() { return motion ? 0 : -spin; }, get stage() { return stage(); },
  roll: v => snd.roll(v), tick: v => snd.tick(v), bell: n => snd.bell(n), honk: () => snd.honk(), ping: (f, v) => snd.ping(f, v), hum: v => snd.hum(v), toast, label,
  fx(css) { cv.style.filter = css; }, badge(t) { $('#badge').textContent = t; },
  done() { next(); },
  fell() { S.falls++; S.streak = 0; hud(); const now = performance.now(); if (stage() >= 5 && now - lastFell > 9000) { lastFell = now; toast('That’s not a fall. That’s a learning.'); } },
  toy() { S.play++; const now = performance.now(); if (stage() >= 5 && now - lastToast > 14000) { lastToast = now; toast(pick(TOY)); } },
  coin() { S.coins++; snd.coin(); hud(); },
  // the oubliette's bell: each ring takes a piece of the product away. true when there is nothing left.
  peel() { if (peel == null) peel = 12; peel = Math.max(0, peel - 2); hud(); return peel === 0; },
  async rise() { busy = true; await wait(900); await fadeTo(1, 1800, '#f4efe4'); S.free = true; S.solves = 0; S.coins = 0; S.streak = 0; peel = null; load(0); await say('it was only ever a toy.', 2600, '#3a3028'); await fadeTo(0, 1400); busy = false; }
};

// ---------- floors ----------
function dispose(sc) { sc.traverse(o => { if (o.geometry) o.geometry.dispose(); const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms) { if (m.map) m.map.dispose(); m.dispose(); } }); }
function size() { const w = card.clientWidth, h = card.clientHeight; if (!w || !h) return; R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); R.setSize(w, h, false); if (cur) { cur.resize(w, h); R.render(cur.scene, cur.camera); } }   // resizing clears the canvas, so draw again at once
function load(i) {
  if (cur) dispose(cur.scene); card.querySelectorAll('.stk').forEach(e => e.remove()); stkT = 0; cv.style.filter = ''; $('#badge').textContent = ''; $('#label').classList.remove('on'); snd.hum(0); snd.roll(0);
  idx = S.i = clamp(i, 0, FLOORS.length - 1); if (idx !== FLOORS.length - 1) peel = null; save(); document.querySelectorAll('[data-off]').forEach(e => delete e.dataset.off);
  cur = FLOORS[idx].make(E); t0 = performance.now(); hud(); size();
}
async function next() {
  if (busy) return; busy = true; snd.drop(); S.streak++; const from = idx; let n = from + 1; if (n >= FLOORS.length || (S.free && FLOORS[n].end)) n = 0;
  await fadeTo(1, 520, '#000'); snd.roll(0); snd.hum(0); const line = !S.free && FLOORS[from].after; load(n); if (line) await say(line, 2300); await fadeTo(0, 520); busy = false;
}
async function solve() {
  if (busy || !cur) return; S.solves++; S.coins += 10; $('#shim').classList.add('on'); await wait(1100); $('#shim').classList.remove('on'); toast(pick(SOLVED)); next();
}

// ---------- the loop ----------
let last = 0, tt = 0, prod = -1; const skin = $('#skin');
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; if (!cur) return;
  input(dt); if (started) cur.update(dt); R.render(cur.scene, cur.camera); you(dt);
  const s = stage(); if (s >= 1) { const e = (now - t0) / 1000; $('#hTimer').textContent = `${(e / 60) | 0}:${(e % 60).toFixed(1).padStart(4, '0')}`; }
  music(); const pr = s >= 6 ? clamp(((now - t0) / 1000 - 12) / 45 + S.solves * 0.12, 0, 1) : 0;   // the same app, settling over whatever this floor was
  if (pr !== prod && (Math.abs(pr - prod) > 0.02 || pr === 0 || pr === 1)) { prod = pr; skin.style.opacity = prod; skin.lastElementChild.style.pointerEvents = prod > 0.5 ? 'auto' : 'none'; }
  if (started) stickers(dt); tt += dt; if (s >= 5 && started && !busy && tt > 11 && idx !== FLOORS.length - 1) { tt = 0; toast(pick(YOU)); }
}

// ---------- buttons ----------
$('#hSolve').onclick = solve; skin.lastElementChild.onclick = solve; $('#hReset').onclick = () => { if (!busy) { S.streak = 0; load(idx); } };
document.querySelectorAll('#hCookie button').forEach(b => { b.onclick = () => { $('#hCookie').dataset.off = 1; hud(); }; });
$('#hPro').onclick = () => toast('Pro is on the roadmap. Everything is on the roadmap.'); $('#hChat').onclick = solve;
let taps = 0; $('#dot').onclick = () => { taps++; $('#menu').classList.add('on'); $('#jump').classList.toggle('on', debug || taps >= 5); $('#mSound').textContent = 'Sound: ' + (S.muted ? 'off' : 'on'); };
$('#mClose').onclick = () => $('#menu').classList.remove('on');
$('#mSound').onclick = () => { S.muted = !S.muted; if (AC) master.gain.value = S.muted ? 0 : 0.9; save(); $('#mSound').textContent = 'Sound: ' + (S.muted ? 'off' : 'on'); };
$('#mLevel').onclick = () => { level(); $('#menu').classList.remove('on'); };
$('#mOver').onclick = () => { Object.assign(S, { i: 0, solves: 0, coins: 0, play: 0, falls: 0, streak: 0, free: false }); peel = null; load(0); $('#menu').classList.remove('on'); };
FLOORS.forEach((f, i) => { const b = document.createElement('button'); b.textContent = `${i + 1} ${f.name}`; b.onclick = () => { S.free = false; load(i); $('#menu').classList.remove('on'); }; $('#jump').append(b); });
$('#start').onclick = async () => {
  $('#start').remove(); audioInit(); if (AC.state === 'suspended') AC.resume();
  try { if (typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission) { if (await DeviceOrientationEvent.requestPermission() === 'granted') addEventListener('deviceorientation', onOri); } else addEventListener('deviceorientation', onOri); } catch (e) {}
  try { navigator.wakeLock && navigator.wakeLock.request('screen').catch(() => {}); } catch (e) {}
  setTimeout(level, 350); started = true; t0 = performance.now();
};
document.addEventListener('visibilitychange', () => { if (AC) document.hidden ? AC.suspend() : AC.resume(); });
new ResizeObserver(size).observe(card);

load(S.i); requestAnimationFrame(frame);
// for tests: drive the tilt by hand and step the floor without waiting for frames
window.__bh = { S, E, FLOORS, tilt, grav, load, next, solve, hud, get cur() { return cur; }, get idx() { return idx; }, get busy() { return busy; }, get stage() { return stage(); }, set bot(v) { bot = v; started = true; }, step(dt, n = 1) { for (let i = 0; i < n; i++) cur.update(dt); } };
