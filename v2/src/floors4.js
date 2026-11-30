// The strange ones, for near the bottom.
import * as THREE from 'three';
import { ASSET, BR, TAU, clamp, tex, pit, boardTex, steel, lights, fitCam, wallMesh, roll, ringSegs, polar } from './kit.js';
import { txt, tableOf } from './floors2.js';

const A = 640, sm = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };

// ---------- engagement: a feed with no bottom. tilting scrolls it. the only way out is to stop. ----------
export function engage(E) {
  const hw = 78, PER = 640, y0 = 20, scene = new THREE.Scene(); scene.background = new THREE.Color('#0d0e12'); scene.environment = E.env;
  const cam = fitCam(hw + 8, 10); lights(scene, 150, { amb: 0.95, key: 1.5, col: 0xffffff });
  const LINES = ['shipped 🚀', '10 lessons from rolling a ball', 'we’re hiring (it’s me)', 'thread 🧵 1/94', 'humbled to announce', 'play is dead. long live engagement', 'my morning routine: roll', 'unpopular opinion: balls'];
  const feed = tex(512, 2048, c => { c.fillStyle = '#0d0e12'; c.fillRect(0, 0, 512, 2048); const k = 512 / 156;
    LINES.forEach((s, i) => { const y = i * 256; c.fillStyle = '#1b1d25'; c.beginPath(); c.roundRect(14, y + 10, 484, 236, 22); c.fill(); c.fillStyle = `hsl(${260 + i * 14},70%,60%)`; c.beginPath(); c.arc(56, y + 52, 24, 0, TAU); c.fill();
      c.font = 'bold 24px Arial'; c.fillStyle = '#fff'; c.textBaseline = 'middle'; c.fillText('You', 92, y + 42); c.font = '18px Arial'; c.fillStyle = '#8a8f9c'; c.fillText('@you_' + (i + 2) + ' · now', 92, y + 66); c.font = '26px Arial'; c.fillStyle = '#e8eaf0'; c.fillText(s, 32, y + 110);
      const g = c.createLinearGradient(32, 0, 480, 0); g.addColorStop(0, `hsl(${280 + i * 20},70%,45%)`); g.addColorStop(1, `hsl(${330 + i * 20},80%,55%)`); c.fillStyle = g; c.beginPath(); c.roundRect(32, y + 134, 448, 66, 12); c.fill(); c.font = '18px Arial'; c.fillStyle = '#8a8f9c'; c.fillText('♥ ' + (i * 317 % 900 + 100) + '   ↻ ' + (i * 53 % 90) + '   ✨ Sponsored', 32, y + 224); }); });
  feed.wrapT = THREE.RepeatWrapping; feed.repeat.set(1, 400 / PER);
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(2 * hw, 400), new THREE.MeshStandardMaterial({ map: feed, roughness: 0.6 })); plane.receiveShadow = true; scene.add(plane);
  const hm = new THREE.MeshStandardMaterial({ color: 0xff3b6b, emissive: 0x7a0020, roughness: 0.3 }), hearts = Array.from({ length: 8 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(4, 16, 10), hm); m.castShadow = true; scene.add(m); return m; }), got = new Set(), lane = i => (Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1 - 0.5) * 110;
  const hole = new THREE.Mesh(new THREE.CircleGeometry(11, 32), new THREE.MeshBasicMaterial({ color: 0x000000 })); hole.position.set(0, -y0, 0.3); hole.scale.setScalar(0.001); scene.add(hole);
  const ball = steel(); scene.add(ball); const b = { x: 0, vx: 0 }; let scroll = 0, sv = 0, st = 0, lx = 0, ly = 0, t = 0, said = 0, sink = 0, over = false, seen = 0;
  E.badge('ENGAGEMENT  0');
  return { scene, camera: cam, resize: cam.fit, get still() { return st; }, get bx() { return b.x / hw; },
    update(dt) {
      t += dt; const rate = Math.hypot(E.tilt.x - lx, E.tilt.y - ly) / Math.max(dt, 1e-3); lx = E.tilt.x; ly = E.tilt.y; st = rate < 0.3 ? st + dt : Math.max(0, st - dt * 3); if (st < 1) said = 0;
      const g = 1 - sm((st - 0.6) / 1.0), k = Math.exp(-1.6 * dt); sv = (sv + E.tilt.y * A * g * dt) * k; b.vx = (b.vx + E.tilt.x * A * g * dt) * k; scroll += sv * dt; b.x += b.vx * dt; if (Math.abs(b.x) > hw - BR) { b.x = Math.sign(b.x) * (hw - BR); b.vx *= -0.3; }
      feed.offset.y = -scroll / PER; E.roll(Math.hypot(sv, b.vx)); const n = Math.floor(Math.abs(scroll) / 80); if (n !== seen) { seen = n; E.badge('ENGAGEMENT  ' + n); }
      const i0 = Math.floor(scroll / 95) - 2; hearts.forEach((m, j) => { const i = i0 + j, y = i * 95 - scroll + y0, x = lane(i); m.visible = !got.has(i); m.position.set(x, -y, 4); if (m.visible && Math.hypot(x - b.x, y - y0) < 10) { got.add(i); E.coin(); } });
      if (st > 2 && said < 1) { said = 1; E.toast('Still there? 👀'); } if (st > 3.6 && said < 2) { said = 2; E.toast('3 new posts ✨ just for you'); } if (st > 5.2 && said < 3) { said = 3; E.toast('Don’t go.'); }
      if (t > 30 && t - dt <= 30) E.label('put it down.');
      hole.position.x = b.x; hole.scale.setScalar(Math.max(0.001, sm((st - 4) / 2.5))); if (st >= 6.5 && !over) { sink += dt / 0.4; if (sink >= 1) { over = true; ball.visible = false; E.done(); } }
      ball.position.set(b.x, -y0, BR - 9 * Math.min(1, sink)); ball.scale.setScalar(1 - 0.5 * Math.min(1, sink));
    } };
}

// ---------- personalization: the board is your face. if you would rather not, it has one for you already. ----------
export function personal(E) {
  const Rr = 100, S = 257, card = document.querySelector('#card'), scene = new THREE.Scene(); scene.background = new THREE.Color('#12091d'); scene.environment = E.env; scene.environmentIntensity = 0.5;
  const cam = fitCam(Rr + 13, Rr + 13); lights(scene, Rr, { amb: 0.9, key: 1.7, col: 0xffffff }); tableOf(scene, '#12091d');
  const board = new THREE.Group(); scene.add(board);
  const base = new THREE.Mesh(new THREE.CircleGeometry(Rr, 96), new THREE.MeshStandardMaterial({ color: 0x2a2140, roughness: 0.6 })); base.receiveShadow = true; board.add(base);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(Rr + 3.5, 4.5, 16, 120), new THREE.MeshStandardMaterial({ color: 0xa78bfa, metalness: 0.4, roughness: 0.3 })); rim.position.z = 2.5; rim.castShadow = true; board.add(rim);
  const FT = new THREE.TextureLoader().load(ASSET + 'face_big.webp'); FT.colorSpace = THREE.SRGBColorSpace; FT.repeat.set(0.25, 1);
  const paint = new THREE.Mesh(new THREE.PlaneGeometry(S, S), new THREE.MeshBasicMaterial({ map: FT, transparent: true, opacity: 0, depthWrite: false })); paint.position.set(0, 0.02 * S, 0.3); board.add(paint);
  const walls = [...ringSegs(76, 0.5), ...ringSegs(52, 3.6), ...ringSegs(28, 1.6)], holes = [{ ...polar(64, 1.2), r: 7.5 }, { ...polar(88, -2.2), r: 7.5 }], ex = { x: 0, y: 0, r: 9 };
  board.add(wallMesh(walls, 7, 3, new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, roughness: 0.2 })));
  const dm = new THREE.MeshBasicMaterial({ color: 0x000000 }), gm = new THREE.MeshBasicMaterial({ color: 0xfde047 }); for (const h of [...holes, ex]) { const d = new THREE.Mesh(new THREE.CircleGeometry(h.r, 28), dm); d.position.set(h.x, -h.y, 0.45); board.add(d); } const ring = new THREE.Mesh(new THREE.RingGeometry(ex.r, ex.r + 2, 28), gm); ring.position.z = 0.45; board.add(ring);
  const ball = steel(); board.add(ball); const b = { x: 0, y: 88, vx: 0, vy: 0 }, W = { segs: walls, t: 3, R: Rr }; let on = false, live = false, over = false, t = 0, stream = null, video = null;
  const stop = () => { if (stream) for (const tr of stream.getTracks()) tr.stop(); stream = null; };
  const own = () => { live = false; stop(); base.material.map = null; base.material.color.set(0x2a1014); base.material.needsUpdate = true; };
  const hidden = () => { if (document.hidden && live) own(); }; document.addEventListener('visibilitychange', hidden);
  const ask = document.createElement('div'); ask.className = 'ask'; ask.innerHTML = '<b>Ballz™ would like to personalize your experience.</b><button data-a="1">Use my camera</button><button data-a="0">No thanks</button><small>The picture stays on this device. Nothing is sent or saved, and the camera goes off when you leave this floor.</small>'; card.append(ask);
  ask.onclick = async e => { const a = e.target.dataset && e.target.dataset.a; if (a == null) return; ask.remove();
    if (a === '1') try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 } }, audio: false }); video = document.createElement('video'); video.playsInline = true; video.muted = true; video.srcObject = stream; await video.play();
      const vt = new THREE.VideoTexture(video), ar = video.videoWidth / video.videoHeight || 1; vt.colorSpace = THREE.SRGBColorSpace; vt.wrapS = THREE.RepeatWrapping; if (ar > 1) { vt.repeat.set(-1 / ar, 1); vt.offset.set(0.5 + 0.5 / ar, 0); } else { vt.repeat.set(-1, ar); vt.offset.set(1, (1 - ar) / 2); }
      base.material.map = vt; base.material.color.set(0xffffff); base.material.needsUpdate = true; live = true; } catch (err) { own(); E.toast('That’s okay. We’ll use the one we have.'); }
    else { own(); E.toast('That’s okay. We’ll use the one we have.'); } on = true; };
  return { scene, camera: cam, resize: cam.fit, b, get on() { return on; }, get bx() { return b.x / Rr; }, dispose() { stop(); ask.remove(); document.removeEventListener('visibilitychange', hidden); },
    update(dt) {
      t += dt; board.rotation.set(E.tilt.y * 0.09, E.tilt.x * 0.09, 0); paint.material.opacity = !on ? 0 : live ? 0.1 + 0.45 * Math.pow(0.5 + 0.5 * Math.sin(t * 0.7), 2) : 1; FT.offset.x = (on && Math.sin(t * 0.9) > 0.6 ? Math.round((0.5 + 0.5 * Math.sin(t * 5)) * 3) : 0) * 0.25;
      if (!on || over) return; const imp = roll(b, E.tilt.x * A, E.tilt.y * A, dt, W); if (imp > 30) E.tick(imp); E.roll(Math.hypot(b.vx, b.vy)); ball.position.set(b.x, -b.y, BR);
      for (const h of holes) if (Math.hypot(h.x - b.x, h.y - b.y) < h.r - 1) { E.fell(); b.x = 0; b.y = 88; b.vx = b.vy = 0; }
      if (Math.hypot(b.x, b.y) < ex.r - 1) { over = true; ball.visible = false; E.done(); }
    } };
}
