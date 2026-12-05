// MEGAballz, rebuilt. The engine: one renderer, the tilt, the sound, and the product that slowly grows over the toy.
import * as THREE from 'three';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js';
import { FLOORS } from './floors.js';
import { ASSET } from './kit.js';

const $ = s => document.querySelector(s), clamp = (v, a, b) => v < a ? a : v > b ? b : v, wait = ms => new Promise(r => setTimeout(r, ms)), pick = a => a[(Math.random() * a.length) | 0];
const cv = $('#gl'), card = $('#card');
const R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
const env = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), 0.04).texture;

// ---------- the picture goes wrong ----------
// from the moment the app arrives, every floor is drawn to a texture first and then put on the screen through this:
// it breathes, splits its colours, tears, echoes the frame before, folds into a kaleidoscope, and now and then his face presses through from behind.
const rtScene = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }), mkRT = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }); let rtA = mkRT(), rtB = mkRT();
const faceTex = new THREE.TextureLoader().load(ASSET + 'face_big.webp'); faceTex.colorSpace = THREE.SRGBColorSpace;
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qScene = new THREE.Scene(), qCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }'; quad.frustumCulled = false; qScene.add(quad);
const uni = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { value: v }]));
const warp = new THREE.ShaderMaterial({ depthTest: false, toneMapped: false, vertexShader: VS, uniforms: uni({ tScene: null, tPrev: null, tFace: faceTex, uT: 0, uW: 0, uFb: 0, uFace: 0, uGl: 0, uK: 0, uFrame: 0, uAsp: 1 }), fragmentShader: `
  uniform sampler2D tScene, tPrev, tFace; uniform float uT, uW, uFb, uFace, uGl, uK, uFrame, uAsp; varying vec2 vUv;
  float h1(float n){ return fract(sin(n * 91.345) * 47453.5453); }
  float lum(vec2 p){ vec4 c = texture2D(tFace, vec2((clamp(p.x, 0.0, 1.0) + uFrame) * 0.25, p.y)); return dot(c.rgb, vec3(0.3, 0.59, 0.11)) * c.a; }
  void main(){
    vec2 uv = vUv + uW * 0.010 * vec2(sin(vUv.y * 9.0 + uT * 1.3), cos(vUv.x * 7.0 + uT * 1.1)); float shade = 1.0;
    if (uK > 0.001) { vec2 p = uv - 0.5; p.x *= uAsp; float a = atan(p.y, p.x), r = length(p), seg = 1.0472; a = abs(mod(a, seg) - seg * 0.5) + uT * 0.2; p = r * vec2(cos(a), sin(a)); p.x /= uAsp; uv = mix(uv, p + 0.5, uK); }
    if (uFace > 0.001) { vec2 p = (vUv - 0.5) * vec2(1.0, 1.0 / uAsp) / 1.5 + vec2(0.5, 0.5);
      if (p.x > 0.0 && p.x < 1.0 && p.y > 0.0 && p.y < 1.0) { float e = 0.006, l = lum(p), gx = lum(p + vec2(e, 0.0)) - lum(p - vec2(e, 0.0)), gy = lum(p + vec2(0.0, e)) - lum(p - vec2(0.0, e)); uv += vec2(gx, gy) * uFace * 0.12; shade = mix(1.0, 0.45 + 1.1 * l, uFace * 0.7 * step(0.02, l)); } }
    float row = floor(vUv.y * 26.0), tear = step(0.72, h1(row + floor(uT * 14.0) * 7.0)) * uGl; uv.x += tear * (h1(row * 3.1 + floor(uT * 14.0)) - 0.5) * 0.3;
    float ca = uW * 0.005 + uGl * 0.012; vec3 col = vec3(texture2D(tScene, uv + vec2(ca, 0.0)).r, texture2D(tScene, uv).g, texture2D(tScene, uv - vec2(ca, 0.0)).b) * shade;
    vec2 q = vUv - 0.5; float an = 0.012 * sin(uT * 0.31); q = mat2(cos(an), -sin(an), sin(an), cos(an)) * q * 0.985 + 0.5; col = mix(col, texture2D(tPrev, q).rgb, uFb);
    gl_FragColor = vec4(col, 1.0); }` });
const show = new THREE.ShaderMaterial({ depthTest: false, vertexShader: VS, uniforms: uni({ t: null }), fragmentShader: 'uniform sampler2D t; varying vec2 vUv; void main(){ gl_FragColor = texture2D(t, vUv);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
let glAt = 0, glTo = 0, kAt = 30, kFrom = -9; const FXOFF = { on: true };
const NET = { weird: 0, depth: 0, palette: 0 }, IH = { px: 0, py: 0, glT: -9, faceT: -9, flinch: 0, fall: 0, dive: 0, since: 0, portal: false }, PUSH = 0.45;
let hands = null, netAllow = true; try { netAllow = localStorage.getItem('chamber:net') !== 'off'; } catch (e) {}
function render(now) {
  const t = now / 1000, nw = netAllow ? NET.weird : 0, tear = t - IH.glT < 0.4, face = t - IH.faceT < 1.5, s0 = stage(), s = Math.max(s0, nw > 0.02 ? Math.round(5 + nw * 6) : 0);
  const wd = !FXOFF.on ? 0 : Math.max(S.free || s0 < 5 ? 0 : clamp((s0 - 4) / 7 + S.solves * 0.03, 0, 1), nw, tear || face ? 0.45 : 0); if (!wd) { R.setRenderTarget(null); R.render(cur.scene, cur.camera); return; }
  const u = warp.uniforms, pulse = Math.pow(0.5 + 0.5 * Math.sin(t * 0.23), 4);
  if (t > glAt) { glTo = t + 0.2 + 0.2 * wd; glAt = t + (15 - 10 * wd) * (0.6 + Math.random() * 0.8); } if (t > kAt) { kFrom = t; kAt = t + 16 + Math.random() * 16; }
  u.uT.value = t % 600; u.uW.value = wd * wd; u.uAsp.value = cv.width / cv.height; u.uGl.value = tear || (s >= 6 && t < glTo) ? 1 : 0; u.uFb.value = s >= 7 ? (0.1 + 0.36 * wd) * (0.5 + 0.5 * Math.sin(t * 0.37)) : 0;
  u.uFace.value = face ? Math.sin(Math.PI * (t - IH.faceT) / 1.5) : s >= 8 ? wd * pulse : 0; u.uFrame.value = face ? 3 : pulse > 0.5 ? Math.floor((0.5 + 0.5 * Math.sin(t * 3.1)) * 3.99) : 0; const ku = (t - kFrom) / 0.8; u.uK.value = s >= 9 && s0 < 12 && ku > 0 && ku < 1 ? Math.sin(Math.PI * ku) * 0.8 : 0;
  R.setRenderTarget(rtScene); R.render(cur.scene, cur.camera); u.tScene.value = rtScene.texture; u.tPrev.value = rtB.texture; quad.material = warp; R.setRenderTarget(rtA); R.render(qScene, qCam);
  quad.material = show; show.uniforms.t.value = rtA.texture; R.setRenderTarget(null); R.render(qScene, qCam); [rtA, rtB] = [rtB, rtA];
}

// ---------- what is remembered ----------
const KEY = 'ballz2', S = { i: 0, solves: 0, coins: 0, play: 0, falls: 0, streak: 0, free: false, muted: false };
try { Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const debug = location.hash === '#debug', PORTALS = location.hash === '#portal', BACK = /[?&]back=/.test(location.search);

// ---------- tilt ----------
// tilt: the board held flat, how far it leans, -1..1 each way. grav: where down really is on the screen, for boards stood on edge.
const tilt = { x: 0, y: 0 }, own = { x: 0, y: 0 }, grav = { x: 0, y: 1 }, raw = { x: 0, y: 0 }, zero = { x: 0, y: 0 }, keys = {}, D2R = Math.PI / 180;
let motion = false, spin = 0, drag = null, bot = false;
function onOri(e) {
  if (e.beta == null || e.gamma == null) return; if (!motion) { motion = true; zero.x = zero.y = 0; }
  const b = e.beta * D2R, g = e.gamma * D2R; let x = Math.sin(g) * Math.cos(b), y = Math.sin(b);
  const a = (typeof window.orientation === 'number' ? window.orientation : (screen.orientation && screen.orientation.angle) || 0) * D2R; if (a) { const c = Math.cos(a), s = Math.sin(a);[x, y] = [x * c + y * s, -x * s + y * c]; }
  raw.x = x; raw.y = y;
}
const pushed = () => { const on = netAllow ? 1 : 0; tilt.x = clamp(own.x + IH.px * on, -1, 1); tilt.y = clamp(own.y + IH.py * on, -1, 1); };   // an invisible hand on the tin
const level = () => { zero.x = raw.x; zero.y = clamp(raw.y, -0.6, 0.6); };
function input(dt) {
  if (bot) return;
  if (motion) { const f = 1 - Math.exp(-dt * 16); own.x += (clamp((raw.x - zero.x) * 2.9, -1, 1) - own.x) * f; own.y += (clamp((raw.y - zero.y) * 2.9, -1, 1) - own.y) * f; pushed(); grav.x = raw.x; grav.y = raw.y; spin = 0; return; }
  let tx = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0), ty = (keys.ArrowDown ? 1 : 0) - (keys.ArrowUp ? 1 : 0); if (drag) { tx = drag.x; ty = drag.y; }
  const f = 1 - Math.exp(-dt * 9); own.x += (tx - own.x) * f; own.y += (ty - own.y) * f; pushed(); spin += tilt.x * dt * 1.7; grav.x = Math.sin(spin); grav.y = Math.cos(spin);   // no sensors: the arrow keys turn the world instead
}
addEventListener('keydown', e => { keys[e.key] = true; }); addEventListener('keyup', e => { keys[e.key] = false; });
const dragAt = e => { const r = card.getBoundingClientRect(), m = Math.min(r.width, r.height) * 0.32; drag = { x: clamp((e.clientX - r.left - r.width / 2) / m, -1, 1), y: clamp((e.clientY - r.top - r.height / 2) / m, -1, 1) }; };
card.addEventListener('pointerdown', e => { if (!motion) dragAt(e); }); card.addEventListener('pointermove', e => { if (drag) dragAt(e); }); addEventListener('pointerup', () => { drag = null; }); addEventListener('pointercancel', () => { drag = null; });

// ---------- sound ----------
let AC = null, master, humG, musG, noiseBuf, white, steelRoll, wetSend, ballBus, spBus, musDry, musWet, musP;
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
function audioInit() {
  if (AC) { if (AC.state !== 'running') AC.resume().catch(() => {}); return; } iosAudio(); AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = S.muted ? 0 : 0.9; const lim = AC.createDynamicsCompressor(); master.connect(lim); lim.connect(AC.destination);
  const nb = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate), d = nb.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = l * 0.6 + (Math.random() * 2 - 1) * 0.4; d[i] = l * 2.2; }
  noiseBuf = nb; musG = AC.createGain(); musG.gain.value = 0;
  // headphones: the ball pans with where it is; the music and everything else can leave the middle of your head
  ballBus = AC.createStereoPanner ? AC.createStereoPanner() : AC.createGain(); ballBus.connect(master); spBus = AC.createGain(); spBus.connect(master);
  musDry = AC.createGain(); musWet = AC.createGain(); musWet.gain.value = 0; musP = pan3(master, 0, 0, 2); musG.connect(musDry); musDry.connect(master); musG.connect(musWet); musWet.connect(musP);
  // the original's sounds: white noise for the clacks, a room that gets longer on the way down, and the steel roll
  white = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); const wd = white.getChannelData(0); for (let i = 0; i < wd.length; i++) wd[i] = Math.random() * 2 - 1;
  const sr = AC.sampleRate, ir = AC.createBuffer(2, sr * 2.6, sr); for (let ch = 0; ch < 2; ch++) { const x = ir.getChannelData(ch); let lp = 0; for (let i = 0; i < x.length; i++) { lp += (Math.random() * 2 - 1 - lp) * 0.35; x[i] = lp * Math.exp(-i / (sr * 0.55)); } }
  const conv = AC.createConvolver(); conv.buffer = ir; wetSend = AC.createGain(); wetSend.gain.value = 0.03; master.connect(wetSend); wetSend.connect(conv); conv.connect(AC.destination);
  steelRoll = makeRoll();
  const ho = AC.createOscillator(); ho.type = 'sawtooth'; ho.frequency.value = 46; const hf = AC.createBiquadFilter(); hf.type = 'lowpass'; hf.frequency.value = 150; humG = AC.createGain(); humG.gain.value = 0; ho.connect(hf); hf.connect(humG); humG.connect(master); ho.start();
}
// ---------- the roll, carried over from the original ----------
// A ball bearing rolling is a dense stream of tiny impacts (grit, seams, scratches) coloured by what it rolls on.
// So: a crackle loop whose playback rate rises with speed, plus a thin hiss, through a few body resonances
// for the current surface, wobbling at the ball's rotation rate.
const SURF = {
  tin: { res: [[1900, 5, 1], [3300, 8, 0.8], [5200, 10, 0.55]], hiss: 4200, grit: 1 },
  iron: { res: [[750, 5, 1], [1600, 7, 0.8], [3100, 7, 0.5]], hiss: 2600, grit: 1.25 },
  plastic: { res: [[820, 3, 1], [1700, 4, 0.8], [3000, 3, 0.5]], hiss: 2900, grit: 0.85 },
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
  const hs = AC.createBufferSource(); hs.buffer = white; hs.loop = true; const hsLP = AC.createBiquadFilter(); hsLP.type = 'lowpass'; const hsHP = AC.createBiquadFilter(); hsHP.type = 'highpass'; hsHP.frequency.value = 350; const hsG = AC.createGain();
  const inp = AC.createGain(), out = AC.createGain(), wob = AC.createGain(), vol = AC.createGain(); vol.gain.value = 0; wob.gain.value = 1;
  crk.connect(crkG); crkG.connect(inp); hs.connect(hsHP); hsHP.connect(hsLP); hsLP.connect(hsG); hsG.connect(inp);
  const bands = [0, 1, 2].map(() => { const f = AC.createBiquadFilter(); f.type = 'bandpass'; const g = AC.createGain(); inp.connect(f); f.connect(g); g.connect(out); return { f, g }; });
  const dry = AC.createBiquadFilter(); dry.type = 'highpass'; dry.frequency.value = 600; const dryG = AC.createGain(); dryG.gain.value = 0.22; inp.connect(dry); dry.connect(dryG); dryG.connect(out);
  const lfo = AC.createOscillator(); lfo.frequency.value = 4; const lfoG = AC.createGain(); lfoG.gain.value = 0.22; lfo.connect(lfoG); lfoG.connect(wob.gain);
  out.connect(wob); wob.connect(vol); vol.connect(ballBus); crk.start(); hs.start(); lfo.start();
  const R = { crk, crkG, hsLP, hsG, bands, lfo, vol, surf: null };
  R.setSurf = (name, now) => {
    if (R.surf === name) return; R.surf = name; const S = SURF[name] || SURF.tin;
    S.res.forEach(([f, q, g], i) => { R.bands[i].f.frequency.setTargetAtTime(f, now, 0.02); R.bands[i].f.Q.setTargetAtTime(q, now, 0.02); R.bands[i].g.gain.setTargetAtTime(g * Math.sqrt(q) * 0.7, now, 0.02); });
    R.grit = S.grit; R.hiss = S.hiss;
  };
  R.setSurf('tin', AC.currentTime); return R;
}
// the original's wall clack: a click of noise and a short steel ring. vel and the roll speed below are in the original's units (its tin was 1.7 times the size).
function clack(vel, pitch = 1) {
  if (!AC) return; const t = AC.currentTime, a = Math.min(1, vel / 700), amp = 0.04 + 0.5 * a * a;
  const n = AC.createBufferSource(); n.buffer = white; const f = AC.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 2400 * pitch;
  const g = AC.createGain(); g.gain.setValueAtTime(amp * 0.7, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.022); n.connect(f); f.connect(g); g.connect(ballBus); n.start(t, Math.random() * 1.5, 0.04);
  const o = AC.createOscillator(); o.type = 'sine'; o.frequency.value = (2500 + Math.random() * 900) * pitch;
  const og = AC.createGain(); og.gain.setValueAtTime(amp * 0.22, t); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.05 + 0.07 * a); o.connect(og); og.connect(ballBus); o.start(t); o.stop(t + 0.16);
}
const UNIT = 1.7; let lastClack = 0;
function tone(f, dur, vol, type = 'sine', f2) { if (!AC) return; const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02); }
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
const snd = {
  roll(v0) {
    if (!AC) return; const R = steelRoll, t = AC.currentTime, v = v0 * UNIT, s = Math.min(2, v / 600); R.setSurf(FLOORS[idx].surf || 'tin', t);
    R.vol.gain.setTargetAtTime(v > 6 ? Math.min(1, 1.25 * Math.pow(s, 0.75)) : 0, t, 0.03); R.crk.playbackRate.setTargetAtTime(0.3 + 1.25 * Math.min(1.8, s), t, 0.03); R.crkG.gain.setTargetAtTime(0.9 * R.grit, t, 0.05);
    R.hsG.gain.setTargetAtTime(0.06 + 0.12 * Math.min(1, s), t, 0.05); R.hsLP.frequency.setTargetAtTime(R.hiss * (0.45 + 0.55 * Math.min(1, s)), t, 0.05); R.lfo.frequency.setTargetAtTime(Math.min(40, 1.5 + v0 / (Math.PI * 10)), t, 0.05);
  },
  tick(v) { const now = performance.now(); if (now - lastClack < 25) return; lastClack = now; clack(v * UNIT); },
  // down a hole: a thump, then the ball rattling away underneath
  fall() { if (!AC) return; tone(240, 0.2, 0.5, 'sine', 60); [0.13, 0.21, 0.27, 0.31].forEach((d, i) => setTimeout(() => clack(260 - i * 50, 0.45), d * 1000)); },
  land() { clack(520, 0.55); },
  whoosh(dur = 1.6) { if (!AC) return; const t = AC.currentTime, n = AC.createBufferSource(); n.buffer = white; n.loop = true; const f = AC.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 0.9; f.frequency.setValueAtTime(1600, t); f.frequency.exponentialRampToValueAtTime(90, t + dur); const g = AC.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3, t + 0.5); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); n.connect(f); f.connect(g); g.connect(master); n.start(t); n.stop(t + dur + 0.1); },
  room() { if (AC) { const s = stage(); wetSend.gain.setTargetAtTime(idx === FLOORS.length - 1 ? 0.55 : s >= 9 ? 0.32 : s >= 5 ? 0.12 : 0.03, AC.currentTime, 0.4); } },
  bell(n) { const f = 523.25 * Math.pow(2, SCALE[n % SCALE.length] / 12); tone(f, 1.7, 0.26); tone(f * 2.76, 0.9, 0.08); tone(f * 5.4, 0.35, 0.035); },
  drop() { clack(300, 0.6); tone(520, 0.55, 0.22, 'sine', 62); }, ding() { if (spatialK() > 0.2) return spDing(); tone(1318.5, 0.16, 0.1); setTimeout(() => tone(1760, 0.3, 0.1), 90); }, coin() { tone(1568, 0.08, 0.12, 'square'); setTimeout(() => tone(2093, 0.22, 0.12, 'square'), 70); },
  ping(f, v) { tone(f, 0.13, v); }, honk() { tone(233, 0.24, 0.22, 'sawtooth', 180); tone(311, 0.24, 0.1, 'square', 240); }, hum(v) { if (AC) humG.gain.setTargetAtTime(v, AC.currentTime, 0.12); }
};

// ---------- headphones: sound around you ----------
// There is no way for a page to know headphones are in, so it's a switch (title screen, menu, and the founder asks once).
// With it on: the ball pans left and right with where it is. From the temptation on, things start arriving from around
// you: notifications from every side, then him. The clown comes and goes, circling, a little closer each floor; footsteps
// walk round behind you; the music leaves the middle of your head; an office murmurs; in the dark it drips. In the
// oubliette he is right there, and each ring of the bell sends him further off. When it's only a toy again, it all stops.
const TAU = Math.PI * 2;
const SP = { t: 0, next: 30, visit: 0, dur: 0, a: 0, dir: 1, d0: 12, d1: 4, step: 45, drip: 0, crowd: null, cIn: null, cP: null };
function pan3(dst, x = 0, y = 0, z = 0) { const p = AC.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = 1; p.maxDistance = 80; p.rolloffFactor = 1.1; setPos(p, x, y, z, true); p.connect(dst); return p; }
function setPos(p, x, y, z, now) { if (p.positionX) { if (now) { p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; } else { const t = AC.currentTime; p.positionX.setTargetAtTime(x, t, 0.06); p.positionY.setTargetAtTime(y, t, 0.06); p.positionZ.setTargetAtTime(z, t, 0.06); } } else p.setPosition(x, y, z); }
const around = (a, d, y = 0) => [Math.sin(a) * d, y, Math.cos(a) * d];   // a = 0 is straight behind you, d in metres
const spot = (x, y, z) => pan3(spBus, x, y, z);
const spatialK = () => (AC && S.phones && !S.muted && !S.free && started) ? clamp((stage() - 2) / 9, 0, 1) : 0;
function osc(dst, type, f0, f1, at, dur, vol, att = 0.008) { const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f0, at); o.frequency.exponentialRampToValueAtTime(f1, at + dur); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + att); g.gain.exponentialRampToValueAtTime(0.0001, at + dur); o.connect(g); g.connect(dst); o.start(at); o.stop(at + dur + 0.05); return o; }
function nz(dst, type, fc, q, at, dur, vol, att = 0.005) { const n = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); n.buffer = white; n.loop = true; f.type = type; f.frequency.value = fc; f.Q.value = q; g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + att); g.gain.exponentialRampToValueAtTime(0.0001, at + dur); n.connect(f); f.connect(g); g.connect(dst); n.start(at, Math.random()); n.stop(at + dur + 0.05); return g; }
// his voice: a giggle, a honk, a breath. lower the deeper you are.
function giggle(dst, at, k) { const n = 4 + ((Math.random() * 3) | 0), f = 560 * (1 - 0.32 * k); for (let i = 0; i < n; i++) { const t = at + i * (0.13 + 0.03 * k), o = AC.createOscillator(), g = AC.createGain(), f1 = AC.createBiquadFilter(), f2 = AC.createBiquadFilter(), fb = f * Math.pow(0.94, i);
  o.type = 'sawtooth'; o.frequency.setValueAtTime(fb * 1.12, t); o.frequency.exponentialRampToValueAtTime(fb, t + 0.09); f1.type = f2.type = 'bandpass'; f1.frequency.value = 300; f2.frequency.value = 2300; f1.Q.value = 4; f2.Q.value = 6;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.1); o.connect(f1); o.connect(f2); f1.connect(g); f2.connect(g); g.connect(dst); o.start(t); o.stop(t + 0.14); } }
function honk3(dst, at, k) { const p = 1 - 0.3 * k; osc(dst, 'sawtooth', 233 * p, 160 * p, at, 0.36 + 0.3 * k, 0.32, 0.02); osc(dst, 'square', 311 * p, 220 * p, at, 0.36 + 0.3 * k, 0.12, 0.02); }
function breath(dst, at, dur, vol) { for (const [o, d] of [[0, dur * 0.45], [dur * 0.5, dur * 0.5]]) { const g = nz(dst, 'bandpass', o ? 520 : 760, 0.9, at + o, d, vol, d * 0.55); g.gain.cancelScheduledValues(at + o); g.gain.setValueAtTime(0.0001, at + o); g.gain.exponentialRampToValueAtTime(vol, at + o + d * 0.55); g.gain.exponentialRampToValueAtTime(0.0001, at + o + d); } }
function whisper(dst, at) { let t = at; const n = 6 + ((Math.random() * 5) | 0); for (let i = 0; i < n; i++) { const d = 0.05 + Math.random() * 0.12; nz(dst, 'bandpass', 2600 + Math.random() * 1800, 1.4, t, d, 0.16 + Math.random() * 0.1, 0.01); t += d + 0.02 + (Math.random() < 0.2 ? 0.16 : 0); } }
function spDing() { const t = AC.currentTime, k = spatialK(), [x, y, z] = around(Math.random() * TAU, 1.5 + Math.random() * 3 * (1 - k), Math.random() * 1.6 - 0.4), p = spot(x, y, z); osc(p, 'sine', 1318.5, 1318.5, t, 0.16, 0.12); osc(p, 'sine', 1760, 1760, t + 0.09, 0.3, 0.12);
  if (k > 0.5 && Math.random() < k) { const side = Math.random() < 0.5 ? -1 : 1; whisper(spot(0.32 * side, 0.08, 0.12), t + 0.5); } }
function steps(k) { const t = AC.currentTime, n = 8 + ((Math.random() * 6) | 0), a0 = -1.4 + Math.random() * 0.4, dir = Math.random() < 0.5 ? 1 : -1, r0 = 6 - 3 * k;
  for (let i = 0; i < n; i++) { const u = i / (n - 1), [x, y, z] = around(dir * (a0 + 2.8 * u), r0 - 1.5 * k * Math.sin(Math.PI * u), -1.6), p = spot(x, y, z), at = t + i * (0.58 - 0.08 * k); osc(p, 'sine', 120, 46, at, 0.16, 0.55); nz(p, 'lowpass', 380, 0.7, at, 0.07, 0.25); } }
function drip() { const t = AC.currentTime, [x, y, z] = around(Math.random() * TAU, 2 + Math.random() * 6, Math.random() * 3 - 1), p = spot(x, y, z), f = 900 + Math.random() * 900; osc(p, 'sine', f * 1.6, f, t, 0.07, 0.16); osc(p, 'sine', f * 1.6, f, t + 0.19, 0.07, 0.05); }
function crowd(level) {
  if (!SP.crowd) { if (!level) return; SP.crowd = [0, 1, 2, 3].map(i => { const n = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(), m = AC.createGain(), lfo = AC.createOscillator(), lg = AC.createGain(); n.buffer = white; n.loop = true; f.type = 'bandpass'; f.frequency.value = 380 + i * 160; f.Q.value = 1.4; g.gain.value = 0; m.gain.value = 0.5; lfo.frequency.value = 3.1 + i * 0.7; lg.gain.value = 0.5; lfo.connect(lg); lg.connect(m.gain);
    const p = pan3(spBus, ...around(i * TAU / 4 + 0.6, 5)); n.connect(f); f.connect(m); m.connect(g); g.connect(p); n.start(); lfo.start(); return { g, p, a: i * TAU / 4 + 0.6 }; }); }
  const t = AC.currentTime; for (const c of SP.crowd) { c.g.gain.setTargetAtTime(level, t, 1.2); if (level) setPos(c.p, ...around(c.a + SP.t * 0.04, 4.5 + Math.sin(SP.t * 0.2 + c.a) * 1.2, Math.sin(c.a) * 0.4)); }
}
function loom(k) {   // a visit: he arrives somewhere behind you, giggles, circles in closer, honks, breathes, and goes
  if (!SP.cIn) { SP.cIn = AC.createGain(); SP.cIn.gain.value = 1.7; SP.cP = pan3(spBus, 0, 0, 20); SP.cIn.connect(SP.cP); }
  const t = AC.currentTime, last = idx === FLOORS.length - 1; SP.dur = last ? 9 : 6 + 5 * k; SP.visit = SP.dur; SP.a = (Math.random() - 0.5) * 2.6; SP.dir = Math.random() < 0.5 ? 1 : -1; SP.d0 = lerp(16, 3, k); SP.d1 = lerp(8, 0.55, k);
  setPos(SP.cP, ...around(SP.a, SP.d0), true); giggle(SP.cIn, t + 0.25, k); honk3(SP.cIn, t + SP.dur * 0.45, k); if (k > 0.3) breath(SP.cIn, t + SP.dur * 0.62, 2.6, 0.25 + 0.3 * k); if (k > 0.75) giggle(SP.cIn, t + SP.dur * 0.88, k);
}
function spatial(dt) {
  if (!AC) return; const t = AC.currentTime, on = S.phones && !S.muted, s = stage(), k = spatialK(); SP.t += dt;
  if (ballBus.pan) ballBus.pan.setTargetAtTime(on && cur && typeof cur.bx === 'number' && isFinite(cur.bx) ? clamp(cur.bx, -1, 1) * 0.7 : 0, t, 0.05);
  const mw = k ? clamp((s - 8) / 3, 0, 1) : 0; musDry.gain.setTargetAtTime(1 - mw, t, 0.6); musWet.gain.setTargetAtTime(mw * 1.6, t, 0.6); if (mw) setPos(musP, ...around(SP.t * TAU / 26, 2.4, 0.4 * Math.sin(SP.t * 0.3)));
  crowd(k && s >= 9 && s < 12 && !busy ? 0.05 * clamp((s - 8) / 3, 0, 1) : 0);
  if (!k || busy) return;
  if (FLOORS[idx].quiet && (SP.drip -= dt) < 0) { SP.drip = 1 + Math.random() * 3; drip(); }
  if (s >= 3) {
    if (SP.visit > 0) { SP.visit -= dt; const u = 1 - SP.visit / SP.dur, d = u < 0.75 ? lerp(SP.d0, SP.d1, Math.sin(Math.PI / 2 * u / 0.75)) : lerp(SP.d1, SP.d0 * 1.4, (u - 0.75) / 0.25); SP.a += SP.dir * dt * (0.3 + 0.6 * k); setPos(SP.cP, ...around(SP.a, d, -0.1 + 0.25 * Math.sin(SP.t * 1.7))); }
    else if ((SP.next -= dt) < 0) { loom(k); SP.next = (idx === FLOORS.length - 1 ? 3 : lerp(50, 10, k)) * (0.7 + 0.6 * Math.random()); }
  }
  if (s >= 7 && (SP.step -= dt) < 0) { steps(k); SP.step = lerp(55, 22, k) * (0.7 + 0.6 * Math.random()); }
}
const lerp = (a, b, u) => a + (b - a) * u;
function phonesTest() { audioInit(); if (AC.state === 'suspended') AC.resume(); const t = AC.currentTime + 0.05; osc(pan3(master, -1.6, 0, 0), 'sine', 1046.5, 1046.5, t, 0.25, 0.2); osc(pan3(master, 1.6, 0, 0), 'sine', 1568, 1568, t + 0.32, 0.3, 0.2); giggle(pan3(master, 0, 0, 3), t + 0.8, 0); }
const phonesLabel = () => { const on = !!S.phones; $('#mPhones').textContent = 'Headphones (sound around you): ' + (on ? 'on' : 'off'); const b = $('#phonesBtn'); if (b) { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.innerHTML = on ? '🎧 headphones on <i>✓</i>' : '🎧 wearing headphones? <i>tap</i>'; } };
function setPhones(v) { S.phones = !!v; save(); phonesLabel(); if (S.phones) phonesTest(); }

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
const DEEP = ['I am so proud of us.', 'We are the product.', 'Don’t stop. If you stop it’s a toy again.', 'I had a hobby once. I monetized it.', 'Look at me when I’m shipping.', 'It was fun. Then it was a funnel.', 'I can’t remember what the ball was for.', 'Everyone is building this. That’s how you know.', 'Please keep rolling.', 'Who is holding the phone?'];
const ROLLY = { 9: 'Hi! I’m Rolly ✨ Want me to play for you?', 10: 'I can play for you. I can be you.', 11: 'You don’t need to hold it. Put it down. I’ve got us.', 12: '…' };
const TABS = [[8, ['🏠', '👁', '✨', '🦷', '👤'], ['Home', 'Explore', 'AI', 'Wallet', 'You']], [10, ['👁', '🦷', '🤡', '🦷', '👁'], ['You', 'You', 'You', 'You', 'You']], [12, ['🤡', '🤡', '🤡', '🤡', '🤡'], ['', '', '', '', '']]];
// the app does not hold together all the way down
function rot(s) {
  const b = document.body; b.classList.toggle('w1', s >= 8); b.classList.toggle('w2', s >= 10); if (s >= 9) $('#hChat').firstChild.nodeValue = ROLLY[Math.min(12, s)];
  for (const [at, ic, lb] of TABS) if (s >= at) document.querySelectorAll('#hTabs span').forEach((e, i) => { e.firstChild.nodeValue = ic[i]; e.lastChild.textContent = lb[i]; });
  if (s < 8) document.querySelectorAll('#hTabs span').forEach((e, i) => { e.firstChild.nodeValue = ['🏠', '🧭', '✨', '👛', '👤'][i]; e.lastChild.textContent = ['Home', 'Explore', 'AI', 'Wallet', 'You'][i]; });
  if (s >= 10) $('#hLvl').textContent = s >= 11 ? 'THERE IS NO LEVEL' : 'LEVEL ∞ OF ∞'; $('#hPro').firstElementChild.nextSibling.nodeValue = s >= 10 ? ' unlock 2× you ' : ' unlock 2× gravity ';
  $('#hCookie').firstChild.nodeValue = s >= 11 ? '🍪 We value your self. ' : '🍪 We value your privacy. ';
}
const SOLVED = ['Shipped. You didn’t even have to play.', 'Solved it for you. You’re welcome, me.', '10× faster than fun.', 'Why roll when you can scale?'];
const TOY = ['That bell isn’t on the roadmap.', 'Why are you playing with that? It has no KPI.', 'Bells don’t convert.'];
// the longer you stay on a floor, the more of the app gets stuck onto it
const STK = ['✨ New', 'Rate this floor ★★★★★', 'Invite 3 friends', '🔥 Trending', 'Sponsored', 'Try Pro free', 'Share your run', 'Tap to learn more', 'Enable notifications'];
let stkT = 0; const stkMax = () => clamp(stage() - 5, 0, 5);
function stickers(dt) { stkT += dt; if (stkT < 8 || busy || S.nopop) return; stkT = 0; if (card.querySelectorAll('.stk').length >= stkMax()) return; const el = document.createElement('button'); el.className = 'stk'; const sv = stage() >= 9 && Math.random() < 0.45; el.textContent = sv ? '✨ Solve' : pick(STK) + '  ×'; el.style.left = (5 + Math.random() * 50) + '%'; el.style.top = (8 + Math.random() * 74) + '%'; el.style.transform = `rotate(${((Math.random() - 0.5) * 8).toFixed(1)}deg)`; el.onclick = () => { el.remove(); if (sv) solve(); }; if (sv) xOut(el, () => el.remove()); card.append(el); }
function hud() {
  const s = stage(), b = document.body; b.classList.toggle('p1', s >= 5); b.classList.toggle('p2', s >= 7); b.classList.toggle('p3', s >= 10);
  document.querySelectorAll('[data-s]').forEach(e => e.classList.toggle('on', s >= +e.dataset.s && !e.dataset.off && !(S.nopop && e.classList.contains('pop')))); card.querySelectorAll('.stk').forEach((e, i) => { if (i >= stkMax()) e.remove(); }); if (FLOORS[idx].noKpi) $('#hKpi').classList.remove('on');
  $('#hName').textContent = FLOORS[idx].name + (s >= 7 ? '™' : ''); $('#hLvl').textContent = FLOORS[idx].end && idx === FLOORS.length - 1 ? 'LEVEL ∞ OF ∞' : `LEVEL ${idx + 1} OF ∞`; $('#hBar i').style.width = Math.min(96, 8 + idx * 6) + '%';
  $('#hCoin').textContent = s >= 5 ? `$${(S.coins * 1.2).toFixed(1)}K ARR` : `● ${S.coins}`; $('#hStreak').textContent = `🔥 ${S.streak}`; $('#hRank').textContent = `#${(48201 - S.coins * 137 - idx * 911).toLocaleString('en-US')}`; $('#kMrr').innerHTML = `$${(S.coins * 100).toLocaleString('en-US')} <em>▲ ${S.solves * 40 + 12}%</em>`; rot(s);
}
// he is you: a face in the glass, yours, and the further down the more it is painted
function you(dt) {
  const s = stage(), el = $('#you'), L = clamp((s - 2) / 9 + S.solves * 0.05, 0, 1); if (s < 2 || !cur) { el.style.opacity = 0; return; }
  const col = clamp(Math.round(((cur.bx || 0) * 0.5 + 0.5) * 6), 0, 6), half = L < 0.45;
  el.style.backgroundImage = `url(${ASSET}heads_${half ? 'half' : 'turn'}.webp)`; el.style.backgroundSize = half ? '700% 100%' : '700% 600%'; el.style.backgroundPosition = `${col / 6 * 100}% ${half ? 0 : 20}%`; el.style.opacity = 0.04 + 0.13 * L;
  const av = $('#hAv'); av.style.backgroundImage = el.style.backgroundImage; av.style.backgroundSize = half ? '700% 100%' : '700% 600%'; av.style.backgroundPosition = half ? '50% 0' : '50% 20%';
}
function toast(text, kind, ms = 3600, extra) {
  if (S.nopop && kind !== 'ball') return;
  const el = document.createElement('div'); el.className = 'toast ' + (kind || ''); if (kind === 'ball') el.textContent = text; else { const av = document.createElement('i'); av.className = 'av'; av.style.cssText = $('#hAv').style.cssText; const d = document.createElement('div'), b = document.createElement('b'); b.textContent = stage() >= 9 ? `You (${2 + ((Math.random() * 40) | 0)}) · Founder & CEO` : 'You · Founder & CEO'; d.append(b, text); el.append(av, d); snd.ding(); }
  const box = $('#toasts'); box.append(el); while (box.children.length > 2) { const old = [...box.children].find(e => !e.classList.contains('keep')) || box.firstChild; old.remove(); } if (extra) { el.querySelector('div') ? el.querySelector('div').append(extra) : el.append(extra); } if (kind !== 'ball') { el.style.pointerEvents = 'auto'; xOut(el, () => el.remove()); } setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 400); }, ms);
}
function label(text) { const l = $('#label'); l.textContent = text; l.classList.add('on'); clearTimeout(label.t); label.t = setTimeout(() => l.classList.remove('on'), 5200); }
async function fadeTo(v, ms, col) { const f = $('#fade'); if (col) f.style.background = col; f.style.transition = `opacity ${ms}ms`; f.style.opacity = v; await wait(ms); }
async function say(text, ms, col) { const l = $('#line'); l.textContent = text; l.style.color = col || '#efe9dc'; l.classList.add('on'); await wait(ms); l.classList.remove('on'); await wait(700); }

// ---------- what a floor is given ----------
const E = { THREE, env, tilt, grav, get motion() { return motion; }, get spin() { return motion ? 0 : -spin; }, get stage() { return stage(); },
  roll: v => { IH.dive = v; snd.roll(v); }, tick: v => { IH.flinch = Math.max(IH.flinch, clamp(v * UNIT / 700, 0, 1)); snd.tick(v); }, bell: n => snd.bell(n), honk: () => snd.honk(), ping: (f, v) => snd.ping(f, v), hum: v => snd.hum(v), toast, label,
  fx(css) { cv.style.filter = css; }, badge(t) { $('#badge').textContent = t; },
  done() { next(); },
  // sometimes a hole opens onto the old tin. a floor asks whether it gets one, shows it, and calls portal() if the ball goes in.
  portalRoll: () => PORTALS || (idx > 0 && Math.random() < 0.35), portalAsk() { const a = IH.portal; IH.portal = false; return a; }, portalCue() { snd.ping(392, 0.1); setTimeout(() => snd.ping(587, 0.1), 110); setTimeout(() => snd.ping(880, 0.08), 220); },
  async portal() {
    if (busy) return; busy = true; snd.whoosh(1.6); const at = idx / (FLOORS.length - 1); let n = idx + 1; if (n >= FLOORS.length || (S.free && FLOORS[n].end)) n = 0; S.i = n; S.streak++; save();
    await fadeTo(1, 800, '#f2c230'); location.href = ASSET + 'v1/?portal=' + at.toFixed(3);
  },
  fell() { snd.fall(); IH.fall = 1; S.falls++; S.streak = 0; hud(); const now = performance.now(); if (stage() >= 5 && now - lastFell > 9000) { lastFell = now; toast('That’s not a fall. That’s a learning.'); } },
  toy() { S.play++; const now = performance.now(); if (stage() >= 5 && now - lastToast > 14000) { lastToast = now; toast(pick(TOY)); } },
  coin() { S.coins++; snd.coin(); hud(); },
  // the oubliette's bell: each ring takes a piece of the product away. true when there is nothing left.
  peel() { if (peel == null) peel = 12; peel = Math.max(0, peel - 2); hud(); return peel === 0; },
  async rise() { busy = true; await wait(900); await fadeTo(1, 1800, '#f4efe4'); S.free = true; S.solves = 0; S.coins = 0; S.streak = 0; peel = null; load(0); await say('it was only ever a toy.', 2600, '#3a3028'); await fadeTo(0, 1400); busy = false; }
};

// ---------- floors ----------
function dispose(sc) { sc.traverse(o => { if (o.geometry) o.geometry.dispose(); const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms) { if (m.map) m.map.dispose(); m.dispose(); } }); }
function size() { const w = card.clientWidth, h = card.clientHeight; if (!w || !h) return; R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); R.setSize(w, h, false); for (const rt of [rtScene, rtA, rtB]) rt.setSize(cv.width, cv.height); if (cur) { cur.resize(w, h); render(performance.now()); } }   // resizing clears the canvas, so draw again at once
function load(i) {
  if (cur) { if (cur.dispose) cur.dispose(); dispose(cur.scene); } card.querySelectorAll('.stk').forEach(e => e.remove()); stkT = 0; cv.style.filter = ''; $('#badge').textContent = ''; $('#label').classList.remove('on'); snd.hum(0); snd.roll(0);
  idx = S.i = clamp(i, 0, FLOORS.length - 1); if (idx !== FLOORS.length - 1) peel = null; save(); document.querySelectorAll('[data-off]').forEach(e => delete e.dataset.off);
  IH.portal = false; IH.since = performance.now(); skinShut = false; cur = FLOORS[idx].make(E); t0 = performance.now(); hud(); size(); snd.room();
}
async function next() {
  if (busy) return; busy = true; snd.drop(); S.streak++; const from = idx; let n = from + 1; if (n >= FLOORS.length || (S.free && FLOORS[n].end)) n = 0;
  await fadeTo(1, 520, '#000'); snd.roll(0); snd.hum(0); const line = !S.free && FLOORS[from].after; load(n); if (line) await say(line, 2300); setTimeout(() => snd.land(), 300); await fadeTo(0, 520); busy = false;
}
async function solve() {
  if (busy || !cur) return; S.solves++; S.coins += 10; $('#shim').classList.add('on'); await wait(1100); $('#shim').classList.remove('on'); toast(pick(SOLVED)); next();
}

// ---------- Invisible Hands ----------
// The same rooms as the original and the Chamber of Commerce: anyone in your room can push the tin, turn the picture,
// put the lights out, ring things, make him speak, or open a portal under you. Everything that arrives is a number 0..1.
function netFx() { const on = netAllow ? 1 : 0; $('#ihDark').style.opacity = NET.depth * on; card.style.filter = NET.palette * on > 0.01 ? `hue-rotate(${Math.round(NET.palette * 330)}deg) saturate(${(1 + NET.palette * 0.6).toFixed(2)})` : ''; }
const trigs = {}, TRIG = {
  glitch: () => { IH.glT = performance.now() / 1000; }, pulse: () => { $('#ihFlash').animate([{ opacity: 0.85 }, { opacity: 0 }], { duration: 480, easing: 'ease-out' }); snd.bell(7); },
  summon: () => { IH.faceT = performance.now() / 1000; if (spatialK()) { SP.visit = 0; SP.next = 0; } else snd.honk(); }, speak: () => toast(pick(stage() >= 9 ? DEEP : YOU)), honk: () => snd.honk(), bell: () => snd.bell((Math.random() * 11) | 0), portal: () => { IH.portal = true; }
};
function setNet(id, v) {
  if (!netAllow) return; v = clamp(+v || 0, 0, 1);
  if (id in NET) { NET[id] = v; netFx(); } else if (id === 'pushX') IH.px = (v - 0.5) * 2 * PUSH; else if (id === 'pushY') IH.py = (v - 0.5) * 2 * PUSH;
  else if (TRIG[id]) { const was = trigs[id] || 0; trigs[id] = v; if (v > 0.5 && was <= 0.5 && started && !busy) TRIG[id](); }
}
const OUT = {
  depth: () => idx / (FLOORS.length - 1), dwell: () => clamp((performance.now() - IH.since) / 120000, 0, 1), dive: () => clamp(IH.dive * UNIT / 700, 0, 1), flinch: () => IH.flinch, count: () => clamp(S.falls / 100, 0, 1), fall: () => IH.fall,
  tiltX: () => clamp(0.5 + own.x * 0.5, 0, 1), tiltY: () => clamp(0.5 + own.y * 0.5, 0, 1), x: () => { const b = cur && cur.b; return b ? clamp(0.5 + b.x / 200, 0, 1) : 0.5; }, y: () => { const b = cur && cur.b; return b ? clamp(0.5 + b.y / 200, 0, 1) : 0.5; }
};
function setupHands() {
  if (!window.InvisibleHands) return;
  const P = (id, label, kind) => ({ id, label, kind, get: () => id in NET ? NET[id] : id === 'pushX' ? 0.5 + IH.px / (2 * PUSH) : id === 'pushY' ? 0.5 + IH.py / (2 * PUSH) : 0, set: v => setNet(id, v) });
  const params = [P('pushX', 'Push the tin left · right'), P('pushY', 'Push the tin up · down'), P('weird', 'Weird (the picture goes)', 'cont'), P('depth', 'Depth (the lights go)', 'cont'), P('palette', 'Palette (the colours turn)', 'cont'),
    P('glitch', 'Glitch (tear it)', 'trig'), P('pulse', 'Pulse (a flash)', 'trig'), P('summon', 'Summon him', 'trig'), P('speak', 'He speaks', 'trig'), P('honk', 'Honk', 'trig'), P('bell', 'Ring a bell', 'trig'), P('portal', 'Open a portal to the old tin', 'trig')];
  const LAB = { depth: 'Depth (how far down)', dwell: 'Dwell (time on this floor)', dive: 'Dive (ball speed)', flinch: 'Flinch (knocks)', count: 'Count (learnings)', fall: 'Fall (dropped in a hole)', tiltX: 'Tilt left · right', tiltY: 'Tilt toward · away', x: 'Ball across', y: 'Ball down' };
  const outs = Object.keys(OUT).map(id => ({ id, label: LAB[id], get: OUT[id] }));
  try { hands = window.InvisibleHands.create({ app: 'ballz-hallz', name: 'MEGAballz', params, outs, stateHz: 10, allow: netAllow }); } catch (e) { hands = null; return; }
  hands.on('allow', v => { netAllow = !!v; try { localStorage.setItem('chamber:net', v ? 'on' : 'off'); } catch (e) {} if (!v) { for (const k in NET) NET[k] = 0; IH.px = IH.py = 0; } netFx(); });
  // a room follows you around in this tab: in from a Chamber member's site, and down through a portal to the old tin and back
  hands.on('status', st => { try { if (st === 'on' && hands.room) sessionStorage.setItem('ih-room', hands.room); if (st === 'off' && !hands.room) sessionStorage.removeItem('ih-room'); } catch (e) {} $('#ihMark').classList.toggle('on', st === 'on'); });
  setTimeout(() => { try { const keep = sessionStorage.getItem('ih-room'); if (keep && !hands.room && hands.status !== 'on' && netAllow) hands.join(keep); } catch (e) {} }, 0);
  $('#ihBox').append(hands.panel()); $('#ihMark').append(hands.badge()); $('#ihWrap').hidden = false;
}
// alone: Chamber members open in other tabs of this browser read how deep you are, and can reach in
let bc = null; try { bc = new BroadcastChannel('chamber'); } catch (e) {}
if (bc) {
  bc.onmessage = ev => { const m = ev.data || {}; if (m.t === 'set' && (m.to === 'ballz' || m.to === '*') && typeof m.v === 'number' && typeof m.p === 'string') setNet(m.p, m.v); };
  setInterval(() => { if (!cur || !started) return; const o = {}; for (const q of ['depth', 'dwell', 'dive', 'flinch', 'count']) o[q] = Math.round(OUT[q]() * 1000) / 1000; try { bc.postMessage({ t: 'st', slug: 'ballz', name: 'MEGAballz', outs: o, p: Object.assign({}, NET), allow: netAllow }); } catch (e) {} }, 500);
}

// ---------- the loop ----------
let last = 0, tt = 0, prod = -1, skinShut = false; const skin = $('#skin');
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; if (!cur) return;
  input(dt); if (started) cur.update(dt); render(now); you(dt); const dk = Math.exp(-dt * 3); IH.flinch *= dk; IH.fall *= dk;
  const s = stage(); if (s >= 1) { const e = (now - t0) / 1000; $('#hTimer').textContent = `${(e / 60) | 0}:${(e % 60).toFixed(1).padStart(4, '0')}`; }
  music(); spatial(dt); let pr = s >= 6 ? clamp(((now - t0) / 1000 - 12) / 45 + S.solves * 0.12, 0, 1) : 0;   // the same app, settling over whatever this floor was
  if (S.nopop || skinShut) pr = 0;
  if (pr !== prod && (Math.abs(pr - prod) > 0.02 || pr === 0 || pr === 1)) { prod = pr; skin.style.opacity = prod; skin.querySelector('.sk3').style.pointerEvents = prod > 0.5 ? 'auto' : 'none'; skin.querySelector('.xx').style.pointerEvents = prod > 0.08 ? 'auto' : 'none'; }
  if (started) stickers(dt); tt += dt;
  if (s >= 5 && started && !busy && tt > 6 && !S.phones && !S.askedPhones && !S.free) { S.askedPhones = true; save(); tt = 0; const b = document.createElement('button'); b.className = 'tbtn'; b.textContent = '🎧 They’re on'; b.onclick = () => { setPhones(true); b.textContent = '🎧 Good.'; b.disabled = true; }; toast('This is better with headphones. Trust me.', 'keep', 9000, b); }
  if (s >= 5 && started && !busy && tt > 11 && idx !== FLOORS.length - 1) { tt = 0; toast(pick(s >= 9 ? DEEP : YOU)); }
}

// ---------- buttons ----------
$('#hSolve').onclick = solve; skin.lastElementChild.onclick = solve; $('#hReset').onclick = () => { if (!busy) { S.streak = 0; load(idx); } };
document.querySelectorAll('#hCookie button').forEach(b => { b.onclick = () => { $('#hCookie').dataset.off = 1; hud(); }; });
$('#hPro').onclick = () => toast('Pro is on the roadmap. Everything is on the roadmap.'); $('#hChat').onclick = solve;
// ---------- the ×es ----------
// Every pop-up can be closed, so you can play. It stays closed for this floor, then the product tries again on the next.
// "Pop-ups: keep them out" in the menu keeps them all away for good.
function xOut(el, close) { const x = document.createElement('x-close'); x.className = 'xx'; x.setAttribute('role', 'button'); x.setAttribute('aria-label', 'Close'); x.textContent = '×'; x.onclick = x.ontouchend = e => { e.preventDefault(); e.stopPropagation(); close(); snd.ping && snd.ping(660, 0.04); }; el.append(x); }
for (const id of ['hPro', 'hChat', 'hTabs', 'hCookie', 'hKpi']) { const e = $('#' + id); e.classList.add('pop'); xOut(e, () => { e.dataset.off = 1; hud(); }); }
xOut(skin, () => { skinShut = true; });
const popLabel = () => { $('#mPop').textContent = 'Pop-ups: ' + (S.nopop ? 'kept out' : 'let in'); };
$('#mPop').onclick = () => { S.nopop = !S.nopop; save(); popLabel(); if (S.nopop) { card.querySelectorAll('.stk').forEach(e => e.remove()); $('#toasts').replaceChildren(); } hud(); }; popLabel();
let taps = 0; $('#dot').onclick = () => { taps++; $('#menu').classList.add('on'); $('#jump').classList.toggle('on', debug || taps >= 5); $('#mSound').textContent = 'Sound: ' + (S.muted ? 'off' : 'on'); };
$('#mClose').onclick = () => $('#menu').classList.remove('on');
$('#mPhones').onclick = () => setPhones(!S.phones); if ($('#phonesBtn')) $('#phonesBtn').onclick = () => setPhones(!S.phones); phonesLabel();
$('#mSound').onclick = () => { S.muted = !S.muted; if (AC) master.gain.value = S.muted ? 0 : 0.9; save(); $('#mSound').textContent = 'Sound: ' + (S.muted ? 'off' : 'on'); };
const fxLabel = () => { FXOFF.on = !S.calm; $('#mFx').textContent = 'Picture effects: ' + (S.calm ? 'off' : 'on'); }; $('#mFx').onclick = () => { S.calm = !S.calm; save(); fxLabel(); }; fxLabel();
$('#mLevel').onclick = () => { level(); $('#menu').classList.remove('on'); };
$('#mOver').onclick = () => { Object.assign(S, { i: 0, solves: 0, coins: 0, play: 0, falls: 0, streak: 0, free: false }); peel = null; load(0); $('#menu').classList.remove('on'); };
FLOORS.forEach((f, i) => { const b = document.createElement('button'); b.textContent = `${i + 1} ${f.name}`; b.onclick = () => { S.free = false; load(i); $('#menu').classList.remove('on'); }; $('#jump').append(b); });
$('#startBtn').onclick = async () => {
  const ti = $('#title'); ti.style.opacity = 0; ti.style.pointerEvents = 'none'; setTimeout(() => ti.remove(), 520); audioInit(); if (AC.state === 'suspended') AC.resume(); snd.bell(0); setTimeout(() => snd.bell(4), 130); setTimeout(() => snd.honk(), 60);
  try { if (typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission) { if (await DeviceOrientationEvent.requestPermission() === 'granted') addEventListener('deviceorientation', onOri); if (AC && AC.state !== 'running') AC.resume().catch(() => {}); } else addEventListener('deviceorientation', onOri); } catch (e) {}
  try { navigator.wakeLock && navigator.wakeLock.request('screen').catch(() => {}); } catch (e) {}
  setTimeout(level, 350); started = true; t0 = performance.now();
};
document.addEventListener('visibilitychange', () => { if (AC) document.hidden ? AC.suspend() : AC.resume().catch(() => {}); if (iosAudio.el) document.hidden ? iosAudio.el.pause() : iosAudio.el.play().catch(() => {}); });
new ResizeObserver(size).observe(card);

if (BACK) { const q = s => $('#title ' + s); q('.kicker').textContent = '★  YOU CLIMBED BACK OUT  ★'; $('#startBtn').textContent = 'CARRY ON'; q('.intro').innerHTML = '*that was the old tin. it’s still down there.<br>where were we.'; document.querySelectorAll('#title .burst').forEach(e => e.remove()); try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) {} }
addEventListener('pageshow', e => { if (e.persisted) location.reload(); });   // back out of the old tin with the browser's own button
setupHands(); load(S.i); requestAnimationFrame(frame);
// for tests: drive the tilt by hand and step the floor without waiting for frames
window.__bh = { SP, spatialK, setPhones, NET, IH, setNet, get hands() { return hands; }, get audio() { return { AC, master, roll: steelRoll, wet: wetSend, spBus }; }, S, E, FLOORS, FXOFF, tilt, grav, load, next, solve, hud, get cur() { return cur; }, get idx() { return idx; }, get busy() { return busy; }, get stage() { return stage(); }, set bot(v) { bot = v; started = true; }, step(dt, n = 1) { for (let i = 0; i < n; i++) cur.update(dt); } };
