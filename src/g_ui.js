
// ---------- UI ----------
// his sheets are too small to read on the board, so the one you roll onto is held up for you
let capT = 0, capLast = null, capAt = 0;
function showSheet(s, force) {
  const now = performance.now(); if (!force && s === capLast && now - capAt < 5000) return; capLast = s; capAt = now;
  const el = $('#sheetcap'); el.querySelector('b').textContent = s.title; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
  clearTimeout(capT); capT = setTimeout(() => el.classList.remove('show'), 1900);
}
let toastT = 0;
// when he speaks, you see who is speaking: the face matches how far down you are
let avatarOn = false;
function toast(msg, ms = 2600) {
  const t = $('#toast'), him = msg[0] === '“' && floorIdx >= 8 && !F.oub; $('#toastMsg').textContent = msg; t.classList.toggle('him', him); avatarOn = him; if (him) drawAvatar();
  t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => { t.classList.remove('show'); avatarOn = false; }, ms);
}
function drawAvatar() {
  const cvA = $('#toastFace'), d = Math.min(3, devicePixelRatio || 1), W0 = 54; if (cvA.width !== W0 * d) { cvA.width = cvA.height = W0 * d; }
  const c = cvA.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, W0, W0); c.fillStyle = '#2a2420'; c.fillRect(0, 0, W0, W0);
  founder(c, W0 / 2, W0 * 0.42, 19, morphAt(floorIdx), clock);
}
let wakeLock = null;
async function wake() { try { if (navigator.wakeLock) wakeLock = await navigator.wakeLock.request('screen'); } catch (e) {} }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { wake(); last = performance.now(); if (AC) AC.resume().catch(() => {}); } });
function noMotion() {
  if (motionOK) return;
  toast(matchMedia('(pointer:coarse)').matches ? 'Motion sensors aren’t available here. Drag anywhere to tilt the tin.' : 'No motion sensors on this device. Drag the board or use the arrow keys to tilt.', 4200);
}
$('#startBtn').addEventListener('click', () => {
  let p = null;
  try { if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === 'function') p = DeviceOrientationEvent.requestPermission(); } catch (e) { p = Promise.reject(e); }
  initAudio(); wake(); setTimeout(() => { sfxWin(0); sfxHonk(1.2); }, 60);
  const check = () => setTimeout(() => { if (!motionOK) noMotion(); }, 1300);
  if (p) p.then(r => { if (r === 'granted') { listenMotion(); check(); } else noMotion(); }).catch(() => noMotion());
  else if ('DeviceOrientationEvent' in window) { listenMotion(); check(); } else noMotion();
  $('#title').classList.remove('show'); state = 'play'; enterFloor(floorIdx);
});
$('#bRestart').addEventListener('click', () => { initAudio(); $('#end').classList.remove('show'); if (F.oub) { state = 'play'; loadTin(0); } else restartTin(); });
$('#bSound').addEventListener('click', () => { initAudio(); setMuted(!muted); });
$('#bLevel').addEventListener('click', () => {
  if (!motionOK || !rawG) { toast('“Level” works with motion controls: it treats the way you’re holding the phone as flat.'); return; }
  if (calib) { calib = null; $('#bLevel').classList.remove('on'); toast('Back to true level: lay the phone flat to stop the balls.'); }
  else { setCalib(rawG); $('#bLevel').classList.add('on'); toast('Level set to how you’re holding it. Tap again for true level.'); }
});
function openMenu() {
  if (state === 'menu') return; prevState = state; state = 'menu';
  const grid = $('#grid'), cur = tinOf(floorIdx), deep = cur >= 8; grid.innerHTML = '';
  $('#menuTitle').textContent = deep ? 'There is no up' : 'Puzzles';
  const n = Math.min(maxTin, TINS.length - 2);
  for (let i = 0; i <= n; i++) {
    const b = document.createElement('button'), bt = best[String(i)], fl = TINS[i][2]; b.className = 'cell' + (i === cur ? ' cur' : '');
    b.innerHTML = `<b>${i === 9 ? 1 : i === 10 ? '↓' : i + 1}</b>${TINS[i][0]}<div class="t">${i === 8 ? 'floors: yes' : i === 10 ? 'no floor' : fl + (fl > 1 ? ' floors' : ' floor')}${bt != null ? ' · ★ ' + fmt(bt) : ''}</div>`;
    b.addEventListener('click', () => { closeMenu(); state = 'play'; $('#end').classList.remove('show'); loadTin(i); });
    grid.appendChild(b);
  }
  if (n < TINS.length - 2) { const b = document.createElement('div'); b.className = 'cell lock'; b.innerHTML = '<b>?</b>&nbsp;<div class="t">drop in to find out</div>'; grid.appendChild(b); }
  [...document.querySelectorAll('#sens button')].forEach(b => b.classList.toggle('on', +b.dataset.s === sens));
  $('#menu').classList.add('show');
}
function closeMenu() { $('#menu').classList.remove('show'); if (state === 'menu') { state = prevState; last = performance.now(); } }
$('#bLevels').addEventListener('click', () => { initAudio(); openMenu(); });
$('#menuClose').addEventListener('click', closeMenu);
document.querySelectorAll('#sens button').forEach(b => b.addEventListener('click', () => { sens = +b.dataset.s; store.set('sens', sens); document.querySelectorAll('#sens button').forEach(x => x.classList.toggle('on', x === b)); }));
$('#endAgain').addEventListener('click', () => { $('#end').classList.remove('show'); state = 'play'; loadTin(0); setTimeout(() => toast('It’s just a toy. There’s nothing to win. Keep playing.', 4600), 900); });
$('#endStay').addEventListener('click', () => { $('#end').classList.remove('show'); });
let rT = 0;
addEventListener('resize', () => { clearTimeout(rT); rT = setTimeout(() => { if (F) layout(); }, 80); });

// ---------- boot ----------
setMuted(muted);
enterFloor(clamp(store.get('lastFloor', 0), 0, TINS[Math.min(maxTin, TINS.length - 2)][1] + TINS[Math.min(maxTin, TINS.length - 2)][2] - 1)); layout();
window.__steelie = { get F() { return F; }, get floor() { return floorIdx; }, get desc() { return desc; }, get balls() { return balls; }, get state() { return state; }, get oub() { return oub; }, get abyss() { return abyss; }, get cam3() { return cam3; }, get drawMs() { return drawMs; }, get audio() { return { AC, master, roll }; }, founder, morphAt, toast, get theta() { return theta; }, get stamp() { return stamp; }, set cam3T(v) { cam3T = v; }, set clockSkip(v) { if (oub) oub.t = v; },
  n: FLOORS.length, tilt, physics, floorAt, go(i) { runTimer = 0; enterFloor(i); layout(); }, play() { state = 'play'; } };
if (document.fonts && document.fonts.load) Promise.all(['20px Rye', '12px "DM Mono"', '12px "Permanent Marker"', '12px "Bungee Shade"'].map(f => document.fonts.load(f))).then(() => { for (const k in fcache) delete fcache[k]._wp; layout(); }).catch(() => {});
requestAnimationFrame(t => { last = t; frame(t); });
})();
