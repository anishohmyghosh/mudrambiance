import { MUDRAS, BASE_DRONE, classifyHand, classifyPair, handsJoined, diagram, diagramInner } from './mudras.js';
import { Drone } from './audio.js';

const MP = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
const MODEL = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
const HOLD = 1.2;          // seconds a mudra must be held to add its layer (Build)
const LIVE_ON = 0.35, LIVE_OFF = 1.0;

const $ = id => document.getElementById(id);
const byId = Object.fromEntries(MUDRAS.map(m => [m.id, m]));
const drone = new Drone();
let mode = 'hold';
const hold = {}, latched = {}, lastSeen = {}, byHand = new Set();
MUDRAS.forEach(m => { hold[m.id] = 0; latched[m.id] = false; lastSeen[m.id] = -1e9; });

/* ---------- cards ---------- */
const card = m => `
  <button type="button" class="card" id="card-${m.id}" data-id="${m.id}" style="--c:${m.tint}" aria-pressed="false">
    ${diagram(m)}
    <div>
      <h3>${m.name} <small>${m.english}</small></h3>
      <p class="mean">${m.meaning}</p>
      <p class="how">${m.how}</p>
      <p class="snd">${m.sound}</p>
    </div>
    <span class="key">${m.key.toUpperCase()}</span>
    <span class="bar"><i></i></span>
  </button>`;
$('cards').innerHTML = `<h4 class="group">One hand</h4>${MUDRAS.filter(m => m.hands === 1).map(card).join('')}
  <h4 class="group">Two hands</h4>${MUDRAS.filter(m => m.hands === 2).map(card).join('')}`;

function refresh() {
  MUDRAS.forEach(m => {
    const on = drone.has(m.id), c = $('card-' + m.id);
    c.classList.toggle('on', on); c.setAttribute('aria-pressed', on);
  });
  const box = $('playing');
  MUDRAS.forEach(m => {
    const chip = box.querySelector(`[data-id="${m.id}"]:not(.out)`), fading = box.querySelector(`[data-id="${m.id}"].out`);
    if (drone.has(m.id) && !chip && fading) fading.classList.remove('out');
    else if (drone.has(m.id) && !chip) {
      const el = document.createElement('span'); el.dataset.id = m.id; el.style.setProperty('--c', m.tint); el.textContent = m.name;
      box.appendChild(el);
    } else if (!drone.has(m.id) && chip) {
      chip.classList.add('out'); chip.addEventListener('animationend', () => chip.remove(), { once: true });
      setTimeout(() => chip.remove(), 600);
    }
  });
}
function toggle(id, on = !drone.has(id)) {
  if (!drone.ctx) return;
  if (on) drone.add(id, byId[id].layer); else drone.remove(id);
  refresh();
}
// hovering a card loops its hand: closed → open → close again, for as long as you hover.
// It always moves on from wherever it currently is, so nothing ever jumps.
const CYCLE = 3600;
const ss = x => x * x * (3 - 2 * x);
const invSS = y => { let lo = 0, hi = 1; for (let i = 0; i < 22; i++) { const mid = (lo + hi) / 2; if (ss(mid) < y) lo = mid; else hi = mid; } return (lo + hi) / 2; };
const OPEN_END = 0.28, OPEN_HOLD = 0.40, CLOSE_END = 0.74;
function loopT(p) {   // p: 0..1 through one cycle
  if (p < OPEN_END) return 1 - ss(p / OPEN_END);                         // open
  if (p < OPEN_HOLD) return 0;                                           // rest open
  if (p < CLOSE_END) return ss((p - OPEN_HOLD) / (CLOSE_END - OPEN_HOLD)); // close into the mudra
  return 1;                                                              // rest closed
}
const anims = new Map();   // svg -> { m, t, hover, t0 }
let animRaf = 0, animLast = 0;
function animTick(now) {
  const dt = Math.min(0.05, (now - animLast) / 1000); animLast = now;
  anims.forEach((a, svg) => {
    let t;
    if (a.hover) t = loopT(((now - a.t0) % CYCLE) / CYCLE);
    else { t = a.t + (1 - a.t) * (1 - Math.exp(-6 * dt)); if (1 - t < 0.002) t = 1; }   // settle back into the mudra
    if (t !== a.t) { a.t = t; svg.innerHTML = diagramInner(a.m, 'currentColor', t); }
    if (!a.hover && t === 1) anims.delete(svg);
  });
  animRaf = anims.size ? requestAnimationFrame(animTick) : 0;
}
function hoverCard(c, on) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const svg = c.querySelector('svg.dia'), a = anims.get(svg) || { m: byId[c.dataset.id], t: 1 };
  if (on && !a.hover) a.t0 = performance.now() - invSS(1 - a.t) * OPEN_END * CYCLE;   // start the loop at the current pose
  a.hover = on; anims.set(svg, a);
  if (!animRaf) { animLast = performance.now(); animRaf = requestAnimationFrame(animTick); }
}
const cardOf = (e, rel) => { const c = e.target.closest('.card'); return c && !c.contains(rel) ? c : null; };
$('cards').addEventListener('pointerover', e => { const c = cardOf(e, e.relatedTarget); if (c) hoverCard(c, true); });
$('cards').addEventListener('pointerout', e => { const c = cardOf(e, e.relatedTarget); if (c && c !== document.activeElement) hoverCard(c, false); });
$('cards').addEventListener('focusin', e => { const c = cardOf(e, e.relatedTarget); if (c) hoverCard(c, true); });
$('cards').addEventListener('focusout', e => { const c = cardOf(e, e.relatedTarget); if (c && !c.matches(':hover')) hoverCard(c, false); });
$('cards').addEventListener('click', e => { const c = e.target.closest('.card'); if (c) toggle(c.dataset.id); });
document.addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey) return; const m = MUDRAS.find(m => m.key === e.key.toLowerCase()); if (m) toggle(m.id); });
$('clear').addEventListener('click', () => { MUDRAS.forEach(m => drone.remove(m.id)); refresh(); });
document.querySelector('.seg').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  mode = b.dataset.mode;
  document.querySelectorAll('.seg button').forEach(x => x.setAttribute('aria-pressed', x === b));
  $('modeHint').textContent = mode === 'build'
    ? 'Build: hold a mudra for a breath to add its layer. It keeps playing after you let go.'
    : 'Live: layers play only while you hold the mudra, and fade when you release.';
});
$('droneVol').addEventListener('input', e => drone.setLevel('base', +e.target.value));
// pause the sound whenever the tab is left, pick it back up on return
let userPaused = false;
function setPaused(p) {
  if (!drone.ctx) return;
  userPaused = p;
  if (p) drone.pause(); else drone.resume();
  const b = $('pauseBtn');
  b.setAttribute('aria-pressed', p); b.querySelector('span').textContent = p ? 'Play' : 'Pause';
  b.querySelector('.ic-pause').hidden = p; b.querySelector('.ic-play').hidden = !p;
}
$('pauseBtn').addEventListener('click', () => setPaused(!userPaused));
document.addEventListener('keydown', e => { if (e.key === ' ' && !e.target.closest('button, input')) { e.preventDefault(); setPaused(!userPaused); } });
document.addEventListener('visibilitychange', () => {
  if (!drone.ctx) return;
  if (document.hidden) drone.pause(); else { if (!userPaused) drone.resume(); last = performance.now(); }
});
window.addEventListener('pagehide', () => drone.pause());
$('masterVol').addEventListener('input', e => drone.setMaster(+e.target.value));

/* ---------- start ---------- */
let landmarker = null;
let statusWant = '', statusTimer = 0;
function status(text, sub = '') {
  const s = $('status'), html = text + (sub ? `<small>${sub}</small>` : '');
  if (html === statusWant) return;
  statusWant = html; clearTimeout(statusTimer);
  if (s.hidden || !s.innerHTML) { s.hidden = false; s.innerHTML = html; return; }
  s.classList.add('fade');                       // fade out, swap, fade back in
  statusTimer = setTimeout(() => { s.innerHTML = statusWant; s.classList.remove('fade'); }, 220);
}

$('begin').addEventListener('click', async () => {
  drone.start();
  $('pauseBtn').disabled = false;
  drone.add('base', BASE_DRONE, +$('droneVol').value);
  drone.setMaster(+$('masterVol').value);
  $('intro').hidden = true;
  status('Opening camera…');
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' }, audio: false });
    $('video').srcObject = stream; await $('video').play();
  } catch {
    status('Camera unavailable', 'The drone is playing. Use the cards or their keys to add layers.'); return;
  }
  status('Waking the hand tracker…');
  try {
    const { FilesetResolver, HandLandmarker } = await import(`${MP}/vision_bundle.mjs`);
    const files = await FilesetResolver.forVisionTasks(`${MP}/wasm`);
    const opts = d => ({ baseOptions: { modelAssetPath: MODEL, delegate: d }, runningMode: 'VIDEO', numHands: 2, minHandDetectionConfidence: 0.65, minHandPresenceConfidence: 0.65, minTrackingConfidence: 0.55 });
    try { landmarker = await HandLandmarker.createFromOptions(files, opts('GPU')); }
    catch { landmarker = await HandLandmarker.createFromOptions(files, opts('CPU')); }
  } catch {
    status('Hand tracker failed to load', 'Check your connection. Cards and their keys still work.'); return;
  }
  status('Raise your hands into view');
  last = performance.now(); requestAnimationFrame(loop);
});

/* ---------- tracking loop ---------- */
const BONES = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12], [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [17, 18], [18, 19], [19, 20], [0, 17]];
const TIPS = [4, 8, 12, 16, 20];
let last = 0, lastVT = -1, lastDetect = 0, bright = 0.5, nextTrack = 1, dpr = 1;
const cv = $('canvas'), ctx = cv.getContext('2d');
const ease = (rate, dt) => 1 - Math.exp(-rate * dt);   // frame-rate independent smoothing

// One Euro filter: steady when the hand is still, responsive when it moves.
class OneEuro {
  constructor(minCut = 1.1, beta = 4, dCut = 1) { Object.assign(this, { minCut, beta, dCut }); this.x = null; this.dx = 0; }
  a(cut, dt) { const tau = 1 / (2 * Math.PI * cut); return 1 / (1 + tau / dt); }
  f(v, dt) {
    if (this.x === null) { this.x = v; return v; }
    const d = (v - this.x) / dt; this.dx += this.a(this.dCut, dt) * (d - this.dx);
    this.x += this.a(this.minCut + this.beta * Math.abs(this.dx), dt) * (v - this.x);
    return this.x;
  }
}

// Each tracked hand keeps its own filters, a debounced label, and eased drawing state.
let tracks = [];
function newTrack(lm) {
  return { id: nextTrack++, fx: lm.map(() => new OneEuro()), fy: lm.map(() => new OneEuro()), fz: lm.map(() => new OneEuro()), norm: null, disp: null,
    alive: true, lostAt: 0, vis: 0, cand: null, candT: 0, label: null, contacts: [], shown: null, sa: 0, shownContacts: [],
    tag: null, pct: 0 };
}
const near = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
// drop a second detection sitting on top of the first (the "ghost hand")
function dedupe(hands, sides) {
  const keep = hands.map((h, i) => !hands.slice(0, i).some((o, j) => {
    const palm = near(o[0], o[9]) || 1e-3;
    const avg = h.reduce((t, p, k) => t + near(p, o[k]), 0) / h.length / palm;
    return avg < 0.25 || (sides[i] && sides[i] === sides[j] && near(o[9], h[9]) < palm * 0.7);
  }));
  return hands.filter((_, i) => keep[i]);
}
function updateTracks(hands, sides, dt) {
  hands = dedupe(hands, sides || []);
  // pair detections with existing hands, closest first, so a moving hand keeps its own track
  const pairs = [];
  hands.forEach((lm, i) => tracks.forEach(t => pairs.push([near(t.norm[9], lm[9]), i, t])));
  pairs.sort((p, q) => p[0] - q[0]);
  const taken = new Set(), owner = [];
  pairs.forEach(([d, i, t]) => { if (d < 0.35 && owner[i] === undefined && !taken.has(t)) { owner[i] = t; taken.add(t); } });
  const free = new Set(tracks.filter(t => !taken.has(t)));
  const matched = hands.map((lm, i) => {
    let best = owner[i];
    if (!best) { best = newTrack(lm); tracks.push(best); }
    best.alive = true;
    best.norm = lm.map((p, k) => ({ x: best.fx[k].f(p.x, dt), y: best.fy[k].f(p.y, dt), z: best.fz[k].f(p.z || 0, dt) }));
    return best;
  });
  free.forEach(t => { if (t.alive) t.lostAt = performance.now(); t.alive = false; if (performance.now() - t.lostAt > 350) { t.cand = null; t.label = null; } });
  return matched;
}

// a label must persist briefly before it shows, and linger briefly before it drops
function settle(t, r, dt) {
  const id = r ? r.id : null;
  if (id === t.cand) t.candT += dt; else { t.cand = id; t.candT = 0; }
  if (t.cand !== t.label && t.candT >= (t.cand ? byId[t.cand]?.settle ?? 0.12 : 0.3)) t.label = t.cand;
  if (r && r.id === t.label) t.contacts = r.contacts || [];
}

function loop(now) {
  requestAnimationFrame(loop);   // schedule first so one bad frame can't stop tracking
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  const v = $('video');
  if (v.readyState >= 2 && v.currentTime !== lastVT) {
    lastVT = v.currentTime;
    const ddt = Math.min(0.1, Math.max(0.008, (now - lastDetect) / 1000)); lastDetect = now;
    try { const r = landmarker.detectForVideo(v, now); detect(r.landmarks || [], (r.handedness || r.handednesses || []).map(h => h?.[0]?.categoryName), v, ddt, now); }
    catch (err) { console.error('frame error', err); }
  }
  try { if (v.videoWidth) render(v, dt); } catch (err) { console.error('render error', err); }
}

// map a normalized landmark to canvas (CSS px) space, accounting for mirroring and object-fit: cover
function mapper(v) {
  const W = cv.clientWidth, H = cv.clientHeight, s = Math.max(W / v.videoWidth, H / v.videoHeight);
  const ox = (W - v.videoWidth * s) / 2, oy = (H - v.videoHeight * s) / 2;
  return p => ({ x: W - (ox + p.x * v.videoWidth * s), y: oy + p.y * v.videoHeight * s });
}

function detect(hands, sides, v, dt, now) {
  const live = updateTracks(hands, sides, dt);
  const px = live.map(t => t.norm.map(p => ({ x: p.x * v.videoWidth, y: p.y * v.videoHeight, z: p.z * v.videoWidth })));

  // classify on the smoothed landmarks, then debounce per hand
  const res = live.map(() => null);
  let joined = false;
  if (px.length === 2) {
    const prev = live[0].label === live[1].label && byId[live[0].label]?.hands === 2 ? live[0].label : null;
    const pair = classifyPair(px[0], px[1], prev);
    if (pair) { res[0] = pair; res[1] = pair; }
    else joined = handsJoined(px[0], px[1]);
  }
  px.forEach((h, i) => { if (!res[i] && !joined) res[i] = classifyHand(h); });
  live.forEach((t, i) => settle(t, res[i], dt));
  // a hand that just slipped out of view keeps its label for a moment
  const seen = new Set(tracks.filter(t => t.alive || performance.now() - t.lostAt < 350).map(t => t.label).filter(Boolean));

  // hold timers → layers
  MUDRAS.forEach(m => {
    const id = m.id;
    if (seen.has(id)) { hold[id] = Math.min(HOLD + 0.5, hold[id] + dt); lastSeen[id] = now; }
    else hold[id] = Math.max(0, hold[id] - dt * 2);
    if (mode === 'build') {
      if (hold[id] >= HOLD && !latched[id]) { latched[id] = true; if (!drone.has(id)) toggle(id, true); }
      if (hold[id] === 0) latched[id] = false;
    } else {
      // only switch on while it's actually being held, and reset once it fades so it can't flap on and off
      if (seen.has(id) && hold[id] >= LIVE_ON && !drone.has(id)) { toggle(id, true); byHand.add(id); }
      if (byHand.has(id) && now - lastSeen[id] > LIVE_OFF * 1000) { toggle(id, false); byHand.delete(id); hold[id] = 0; }
    }
    const bar = $('card-' + id).querySelector('.bar i');
    if (!drone.has(id)) bar.style.width = Math.min(100, hold[id] / (mode === 'build' ? HOLD : LIVE_ON) * 100) + '%';
  });

  // hand height → brightness
  if (live.length) {
    const y = live.reduce((t, h) => t + h.norm[0].y, 0) / live.length;
    bright += (Math.max(0, Math.min(1, 1.15 - y)) - bright) * 0.05;
  } else bright += (0.5 - bright) * 0.01;
  if (Number.isFinite(bright)) drone.setBrightness(bright); else bright = 0.5;

  // status line
  const active = [...seen].map(id => byId[id]);
  if (!live.length) status('Raise your hands into view', 'Palms toward the camera, a little below your face.');
  else if (active.length) {
    const m = active[0];
    status(drone.has(m.id) ? `${m.name} · ${m.english}` : `Holding ${m.name}…`, m.meaning);
  } else status('Form a mudra', 'Touch a fingertip to your thumb, or press your palms together.');
}

function render(v, dt) {
  dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = cv.clientWidth, H = cv.clientHeight;
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);
  const map = mapper(v);

  // ease every track's drawn state toward its latest filtered state
  tracks.forEach(t => {
    const target = t.norm.map(map);
    if (!t.disp) t.disp = target;
    else { const k = ease(22, dt); t.disp.forEach((p, i) => { p.x += (target[i].x - p.x) * k; p.y += (target[i].y - p.y) * k; }); }
    t.vis += ((t.alive ? 1 : 0) - t.vis) * ease(t.alive ? 7 : 10, dt);
    // crossfade labels: fade the old one out fully before the new one fades in
    if (t.label !== t.shown) { t.sa -= dt * 5; if (t.sa <= 0) { t.sa = 0; t.shown = t.label; t.tag = null; } }
    else if (t.shown) t.sa = Math.min(1, t.sa + dt * 3.5);
    if (t.shown && t.label === t.shown) t.shownContacts = t.contacts;
  });
  tracks = tracks.filter(t => t.alive || t.vis > 0.01);

  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  tracks.forEach(t => {
    const P = t.disp, m = t.shown && byId[t.shown], a = t.vis * (m ? t.sa : 0);
    const bones = new Path2D(); BONES.forEach(([i, j]) => { bones.moveTo(P[i].x, P[i].y); bones.lineTo(P[j].x, P[j].y); });
    ctx.globalAlpha = t.vis * 0.55 * (1 - a * 0.6); ctx.strokeStyle = '#ece6f6'; ctx.lineWidth = 2.5; ctx.stroke(bones);
    if (m) {
      ctx.globalAlpha = a * 0.2; ctx.strokeStyle = m.tint; ctx.lineWidth = 14; ctx.stroke(bones);
      ctx.globalAlpha = a; ctx.lineWidth = 3; ctx.stroke(bones);
    }
    ctx.globalAlpha = t.vis * 0.9; ctx.fillStyle = '#fff';
    TIPS.forEach(k => { ctx.beginPath(); ctx.arc(P[k].x, P[k].y, 3.5, 0, 7); ctx.fill(); });
    if (m && t.shownContacts.length) {
      const c = t.shownContacts.map(k => P[k]), cx = c.reduce((s, p) => s + p.x, 0) / c.length, cy = c.reduce((s, p) => s + p.y, 0) / c.length;
      const r = 28 + Math.sin(performance.now() / 900) * 3;
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, '#fff'); g.addColorStop(0.3, m.tint); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = a * 0.9; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
    }
  });

  // tags: one per one-hand mudra, one shared above both hands for a two-hand mudra
  const drawn = new Set();
  tracks.forEach(t => {
    const m = t.shown && byId[t.shown]; if (!m) return;
    const group = m.hands === 2 ? tracks.filter(o => o.shown === m.id) : [t];
    if (m.hands === 2 && drawn.has(m.id)) return; drawn.add(m.id);
    const pts = group.flatMap(o => o.disp);
    const minX = Math.min(...pts.map(p => p.x)), maxX = Math.max(...pts.map(p => p.x)), minY = Math.min(...pts.map(p => p.y));
    const tx = (minX + maxX) / 2, ty = Math.max(70, minY - 44);
    if (!t.tag) t.tag = { x: tx, y: ty }; else { const k = ease(9, dt); t.tag.x += (tx - t.tag.x) * k; t.tag.y += (ty - t.tag.y) * k; }
    const target = drone.has(m.id) ? 1 : Math.min(1, hold[m.id] / (mode === 'build' ? HOLD : LIVE_ON));
    t.pct += (target - t.pct) * ease(10, dt);
    const a = Math.min(...group.map(o => o.vis * o.sa)), lift = (1 - a) * 8, { x: cx } = t.tag, cy = t.tag.y + lift;
    ctx.globalAlpha = a;
    ctx.strokeStyle = 'rgba(255,255,255,.14)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(cx, cy, 15, 0, 7); ctx.stroke();
    ctx.strokeStyle = m.tint;
    if (t.pct > 0.005) { ctx.beginPath(); ctx.arc(cx, cy, 15, -Math.PI / 2, -Math.PI / 2 + t.pct * Math.PI * 2); ctx.stroke(); }
    if (t.pct > 0.995) { ctx.globalAlpha = a * (0.25 + 0.15 * Math.sin(performance.now() / 1000)); ctx.fillStyle = m.tint; ctx.beginPath(); ctx.arc(cx, cy, 6, 0, 7); ctx.fill(); ctx.globalAlpha = a; }
    ctx.shadowColor = 'rgba(0,0,0,.7)'; ctx.shadowBlur = 12;
    ctx.fillStyle = '#ece6f6'; ctx.font = '15px Marcellus, Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(m.name, cx, cy - 25);
    ctx.shadowBlur = 0;
  });
  ctx.globalAlpha = 1;
}

refresh();
