// Mudra definitions: meaning, how to form it, the sound layer it adds, its diagram, and a detector.
// Notes are semitones from A4 = 432 Hz, all inside A major / lydian so every layer sits together.

export const BASE_DRONE = { notes: [-24, -17, -12, -5], wave: 'triangle', cutoff: 1300, gain: 0.55 };

// dia: finger states (ext | touch | fold | under), thumb (ext | meet | over | in | across), plus flip/together.
export const MUDRAS = [
  /* ---------- one hand ---------- */
  { id: 'gyan', name: 'Gyan', english: 'Knowledge', key: '1', hands: 1,
    meaning: 'Clarity, calm focus, wisdom.',
    how: 'Touch your index fingertip to your thumb tip. Other fingers extended.',
    sound: 'Clear open fifths high above the drone, like a still bell.',
    tint: '#9fd4ff', dia: { i: 'touch' },
    layer: { notes: [0, 7, 12], wave: 'sine', cutoff: 3200, gain: 0.2, attack: 2, fx: 'shimmer' } },
  { id: 'prithvi', name: 'Prithvi', english: 'Earth', key: '2', hands: 1,
    meaning: 'Grounding, stability, strength.',
    how: 'Touch your ring fingertip to your thumb tip.',
    sound: 'A deep, warm root that slowly breathes under everything.',
    tint: '#d9a66b', dia: { r: 'touch' },
    layer: { notes: [-24, -17, -12], wave: 'triangle', cutoff: 650, gain: 0.3, attack: 2.5, fx: 'deepbreath' } },
  { id: 'varuna', name: 'Varuna', english: 'Water', key: '3', hands: 1,
    meaning: 'Flow, emotional balance, softness.',
    how: 'Touch your little fingertip to your thumb tip.',
    sound: 'A rippling add9 chord that drifts slowly between your ears.',
    tint: '#7fd8c8', dia: { p: 'touch' },
    layer: { notes: [-5, -3, 2, 4], wave: 'triangle', cutoff: 1600, gain: 0.2, attack: 2.5, fx: 'flow' } },
  { id: 'shuni', name: 'Shuni', english: 'Patience', key: '4', hands: 1,
    meaning: 'Patience, spaciousness, discipline.',
    how: 'Touch your middle fingertip to your thumb tip.',
    sound: 'Airy high harmonics and breath that open slowly.',
    tint: '#c9b8ff', dia: { m: 'touch' },
    layer: { notes: [12, 19, 26], wave: 'sine', cutoff: 5000, gain: 0.11, attack: 4, fx: 'air' } },
  { id: 'surya', name: 'Surya', english: 'Fire · sun', key: '5', hands: 1,
    meaning: 'Energy, warmth, inner fire.',
    how: 'Fold your ring finger down and press it with your thumb. Other fingers up.',
    sound: 'A warm major chord that flickers like a flame.',
    tint: '#ffb35c', dia: { r: 'under', thumb: 'over' },
    layer: { notes: [-12, -8, -5, 0], wave: 'sawtooth', cutoff: 1300, gain: 0.16, attack: 2, fx: 'flicker' } },
  { id: 'apana', name: 'Apana', english: 'Release', key: '6', hands: 1,
    meaning: 'Letting go, cleansing, release.',
    how: 'Touch your middle and ring fingertips to your thumb. Index and little finger up.',
    sound: 'A warm open chord, with soft notes slowly falling away.',
    tint: '#a8c7a0', dia: { m: 'touch', r: 'touch' },
    layer: { notes: [-17, -12, -5], wave: 'sine', cutoff: 1200, gain: 0.2, attack: 2.5, fx: 'sigh' } },
  { id: 'prana', name: 'Prana', english: 'Life force', key: '7', hands: 1,
    meaning: 'Vitality, life force, renewal.',
    how: 'Touch your ring and little fingertips to your thumb. Index and middle up.',
    sound: 'A glowing major-seventh with a slow heartbeat swell.',
    tint: '#ff9fb5', dia: { r: 'touch', p: 'touch' },
    layer: { notes: [-8, -1, 2, 7], wave: 'triangle', cutoff: 2200, gain: 0.16, attack: 2.5, fx: 'pulse' } },
  { id: 'vayu', name: 'Vayu', english: 'Air', key: 'q', hands: 1,
    meaning: 'Settling restlessness, easing anxious energy.',
    how: 'Curl your index finger down to the base of your thumb, then press your thumb over its middle knuckle. Other fingers up.',
    sound: 'A floating sus2 chord with wind moving through it.',
    tint: '#b9e3ef', dia: { i: 'under', thumb: 'over' },
    layer: { notes: [-10, -5, 2], wave: 'triangle', cutoff: 1400, gain: 0.17, attack: 2.5, fx: 'wind' } },
  { id: 'shunya', name: 'Shunya', english: 'Emptiness', key: 'w', hands: 1,
    meaning: 'Openness, listening, letting the mind go quiet.',
    how: 'Fold your middle finger down and press it with your thumb. Other fingers up.',
    sound: 'Mostly silence, with a rare high chime ringing out.',
    tint: '#e6e2ff', dia: { m: 'under', thumb: 'over' },
    layer: { notes: [], gain: 0.3, attack: 1, fx: 'sparse' } },
  { id: 'rudra', name: 'Rudra', english: 'Power', key: 'e', hands: 1,
    meaning: 'Empowerment, clarity, transformation.',
    how: 'Touch your index and ring fingertips to your thumb. Middle and little finger up.',
    sound: 'A strong suspended fourth whose filter slowly opens and closes.',
    tint: '#ff8a65', dia: { i: 'touch', r: 'touch' },
    layer: { notes: [-12, -7, -5], wave: 'sawtooth', cutoff: 1100, gain: 0.16, attack: 2, fx: 'sweep' } },
  { id: 'kubera', name: 'Kubera', english: 'Abundance', key: 'r', hands: 1,
    meaning: 'Manifesting intentions, confidence, abundance.',
    how: 'Touch your thumb, index and middle fingertips together. Fold ring and little fingers into your palm.',
    sound: 'Arpeggios that climb upward toward a goal.',
    tint: '#ffd36e', dia: { i: 'touch', m: 'touch', r: 'fold', p: 'fold' },
    layer: { notes: [], gain: 0.35, attack: 1, fx: 'arpUp' } },
  { id: 'hridaya', name: 'Hridaya', english: 'Heart', key: 't', hands: 1,
    meaning: 'Compassion, tenderness, healing the heart.',
    how: 'Tuck your index finger to the base of your thumb. Touch middle and ring tips to your thumb. Little finger out.',
    sound: 'A lush, tender chord over a soft heartbeat.',
    tint: '#ff7a9a', dia: { i: 'fold', m: 'touch', r: 'touch' },
    layer: { notes: [-21, -15, -10, -8], wave: 'triangle', cutoff: 1100, gain: 0.2, attack: 2.5, fx: 'heart' } },
  { id: 'abhaya', name: 'Abhaya', english: 'Fearlessness', key: 'y', hands: 1,
    meaning: 'Courage, protection, freedom from fear.',
    how: 'Raise your hand, open palm facing the camera, fingers together and pointing up.',
    sound: 'A steady, grounded power chord of open fifths.',
    tint: '#f5c27a', dia: { together: true },
    layer: { notes: [-24, -17, -12, -5], wave: 'sawtooth', cutoff: 850, gain: 0.15, attack: 1.8 } },
  { id: 'varada', name: 'Varada', english: 'Generosity', key: 'u', hands: 1,
    meaning: 'Giving, compassion, offering.',
    how: 'Lower your hand, open palm facing the camera, fingers together and pointing down. Keep it in view.',
    sound: 'Soft notes falling like petals.',
    tint: '#ffc6d9', dia: { together: true, flip: true },
    layer: { notes: [], gain: 0.35, attack: 1, fx: 'petals' } },
  { id: 'mushti', name: 'Mushti', english: 'Fist', key: 'i', hands: 1,
    meaning: 'Releasing tension and held anger.',
    how: 'Make a loose fist, thumb wrapped across the front of your fingers.',
    sound: 'Soft brown noise and a deep, warm tone, like distant surf.',
    tint: '#c98b7a', settle: 0.35, dia: { i: 'fold', m: 'fold', r: 'fold', p: 'fold', thumb: 'across', seq: 'fingersFirst' },
    layer: { notes: [-24, -17], wave: 'sine', cutoff: 420, gain: 0.26, attack: 3, fx: 'brown' } },
  { id: 'adi', name: 'Adi', english: 'Primordial', key: 'o', hands: 1,
    meaning: 'Quieting the nervous system, returning to the beginning.',
    how: 'Tuck your thumb in toward the base of your little finger, then fold your fingers over it so the thumb is hidden.',
    sound: 'The simplest tone: one low A, breathing in and out.',
    tint: '#b7a7d9', settle: 0.35, dia: { i: 'fold', m: 'fold', r: 'fold', p: 'fold', thumb: 'in', seq: 'thumbFirst' },
    layer: { notes: [-24, -12], wave: 'sine', cutoff: 600, gain: 0.34, attack: 3, fx: 'deepbreath' } },

  /* ---------- two hands ---------- */
  { id: 'anjali', name: 'Anjali', english: 'Gratitude', key: '8', hands: 2,
    meaning: 'Gratitude, devotion, unity.',
    how: 'Press both palms together in front of your chest.',
    sound: 'Octave voices in unison and a singing bowl every few breaths.',
    tint: '#f3d98b', two: { spec: { together: true }, ang: 0, gap: 0 },
    layer: { notes: [-24, -12, 0], wave: 'sine', cutoff: 2600, gain: 0.18, attack: 3, fx: 'bowl' } },
  { id: 'hakini', name: 'Hakini', english: 'Concentration', key: 'a', hands: 2,
    meaning: 'Focus, memory, connecting both sides of the mind.',
    how: 'Touch all ten fingertips together, palms apart, like a tent.',
    sound: 'A steady crystalline ostinato for focus.',
    tint: '#8fe0ff', two: { spec: {}, ang: -12, gap: 34 },
    layer: { notes: [], gain: 0.32, attack: 1, fx: 'pattern' } }
];

/* ---------- detection ---------- */
const TIP = { i: 8, m: 12, r: 16, p: 20 }, PIP = { i: 6, m: 10, r: 14, p: 18 }, MCPI = { i: 5, m: 9, r: 13, p: 17 }, DIP = { i: 7, m: 11, r: 15, p: 19 };
const D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const F = 'imrp';

function features(h) {
  const palm = D(h[0], h[9]) || 1, n = (a, b) => D(a, b) / palm;
  const ext = {}, touch = {}, fold = {}, under = {}, tucked = {};
  for (const f of F) {
    const tipMcp = n(h[TIP[f]], h[MCPI[f]]);
    const dTip = n(h[4], h[TIP[f]]), dKnuckle = Math.min(n(h[4], h[PIP[f]]), n(h[4], h[DIP[f]]));
    ext[f] = D(h[0], h[TIP[f]]) > D(h[0], h[PIP[f]]) * 1.12;
    fold[f] = !ext[f] && tipMcp < 0.6;
    tucked[f] = !ext[f] && tipMcp < 0.45;
    // thumb on the fingertip (gyan family) vs thumb pressing the folded finger's knuckle (vayu family)
    touch[f] = dTip < 0.3 && dTip <= dKnuckle;
    under[f] = !ext[f] && tipMcp < 0.6 && dKnuckle < 0.4 && dKnuckle < dTip;
  }
  // curl: how far each fingertip sits above (+) or below (-) its own knuckle, along the wrist → knuckle axis
  const ux = (h[9].x - h[0].x) / palm, uy = (h[9].y - h[0].y) / palm, curl = {};
  for (const f of F) curl[f] = ((h[TIP[f]].x - h[MCPI[f]].x) * ux + (h[TIP[f]].y - h[MCPI[f]].y) * uy) / palm;
  const spread = (n(h[8], h[12]) + n(h[12], h[16]) + n(h[16], h[20])) / 3;
  const dir = (h[12].y - h[0].y) / palm;          // negative = pointing up
  return { palm, n, ext, touch, fold, under, tucked, curl, spread, dir };
}
const all = (fs, o) => [...fs].every(f => o[f]);

// is the thumb hidden inside the fist (adi) or wrapped across the front (mushti)?
// returns 'adi' (thumb hidden inside), 'mushti' (thumb wrapped across the front), or null (unclear)
function fistKind(h, n) {
  const ax = h[17].x - h[5].x, ay = h[17].y - h[5].y, L = ax * ax + ay * ay || 1;
  const across = ((h[4].x - h[5].x) * ax + (h[4].y - h[5].y) * ay) / L;   // 0 = index side, 1 = little-finger side
  const depth = ((h[4].z ?? 0) - ((h[6].z ?? 0) + (h[10].z ?? 0)) / 2) / (D(h[0], h[9]) || 1);   // + = behind the fingers
  if ((across - 0.5) + depth * 1.5 > 0) return 'adi';
  // mushti: the thumb tip has to actually lie across the index/middle fingers, not just hang nearby
  const onFingers = Math.min(...[6, 7, 10, 11].map(k => n(h[4], h[k]))) < 0.32;
  return onFingers && across > 0.1 ? 'mushti' : null;
}

// h: 21 landmarks in pixel space (z in the same scale). Returns { id, contacts } or null.
export function classifyHand(h) {
  const x = features(h), { ext, touch, fold, under, tucked, curl, n } = x;
  const others = f => [...F].filter(g => g !== f);
  for (const [f, id] of [['i', 'vayu'], ['m', 'shunya'], ['r', 'surya']])
    if (under[f] && all(others(f), ext)) return { id, contacts: [4, PIP[f]] };

  // fist: nothing extended and the fingertips curled down to (or below) the knuckle line.
  // A thumb tucked inside (adi) stops the fingers curling tight, so don't demand tight tucks.
  // The palm must face the camera (a sideways hand collapses into a fake fist), every fingertip must be
  // curled to the knuckle line, and the whole hand must be compact.
  const facing = n(h[5], h[17]) > 0.42;
  const compact = [8, 12, 16, 20].every(k => n(h[k], h[9]) < 0.8);
  if (facing && compact && ![...F].some(f => ext[f]) && all(F, fold) && [...F].every(f => curl[f] < 0.15)) {
    const kind = fistKind(h, n);
    return kind ? { id: kind, contacts: [] } : null;
  }
  if (touch.i && touch.m && !tucked.i && !tucked.m && !ext.r && !ext.p) return { id: 'kubera', contacts: [4, 8, 12] };
  if (touch.m && touch.r && !ext.i && n(h[8], h[2]) < 0.55 && ext.p) return { id: 'hridaya', contacts: [4, 12, 16] };

  const set = [...F].filter(f => touch[f]);
  if (!set.length) {
    if ([...F].filter(f => ext[f]).length >= 3 && !fold.i && !fold.m && x.spread < 0.6 && n(h[5], h[17]) > 0.35) {
      if (x.dir < -0.6) return { id: 'abhaya', contacts: [] };
      if (x.dir > 0.55) return { id: 'varada', contacts: [] };
    }
    return null;
  }
  const rest = [...F].filter(f => !touch[f]);
  if (rest.filter(f => ext[f]).length < rest.length - 1) return null;   // a fist touches everything; ignore it
  const id = { i: 'gyan', m: 'shuni', r: 'prithvi', p: 'varuna', 'm,r': 'apana', 'r,p': 'prana', 'i,r': 'rudra' }[set.join(',')];
  return id ? { id, contacts: [4, ...set.map(f => TIP[f])] } : null;
}

// prev: the pair mudra currently showing, which gets looser thresholds so it doesn't flicker off
export function classifyPair(a, b, prev = null) {
  const A = features(a), B = features(b), palm = (A.palm + B.palm) / 2;
  const n = (p, q) => D(p, q) / palm;
  const k = id => (prev === id ? 1.35 : 1);
  const wrists = n(a[0], b[0]), tips = [8, 12, 16].map(t => n(a[t], b[t]));
  const up = A.dir < -0.35 / k('anjali') && B.dir < -0.35 / k('anjali');
  // palms pressed together: wrists and fingertips line up
  if (wrists < 1.4 * k('anjali') && Math.min(...tips) < 0.6 * k('anjali') && n(a[9], b[9]) < 1.0 * k('anjali') && up) return { id: 'anjali' };
  // fingertips together, palms apart like a tent
  const touching = [4, 8, 12, 16, 20].filter(t => n(a[t], b[t]) < 0.45 * k('hakini')).length;
  if (touching >= 4 && wrists > 0.8 / k('hakini') && n(a[9], b[9]) > 0.6 / k('hakini')) return { id: 'hakini' };
  return null;
}
// two hands held close together: don't read each one as a separate mudra while they're joining
export function handsJoined(a, b) {
  const palm = (D(a[0], a[9]) + D(b[0], b[9])) / 2 || 1;
  return Math.min(D(a[9], b[9]), D(a[12], b[12])) / palm < 1.3;
}

/* ---------- little hand diagrams ---------- */
const MCP = { i: [36, 62], m: [47, 58], r: [58, 60], p: [68, 66] };
const DIR = { i: -8, m: -2, r: 4, p: 11 }, LEN = { i: 38, m: 42, r: 38, p: 30 };
const MEET = { i: [27, 55], m: [31, 52], r: [35, 54], p: [39, 57] };
const FOLD = { i: [37, 76], m: [47, 74], r: [57, 75], p: [65, 78] };
const rad = d => d * Math.PI / 180;
const P = p => p.map(v => v.toFixed(1)).join(',');

const lerp = (a, b, t) => a + (b - a) * t, L2 = (p, q, t) => [lerp(p[0], q[0], t), lerp(p[1], q[1], t)];
const clamp01 = v => Math.max(0, Math.min(1, v));

// numeric pose for a hand spec, so any two poses can be blended
function pose(s) {
  const fingers = {}, touching = [...F].filter(f => s[f] === 'touch');
  let thumbTip = [13, 63];
  for (const f of F) {
    const mcp = MCP[f], st = s[f] || 'ext', dir = s.together ? DIR[f] * 0.25 : DIR[f];
    let ctrl, tip;
    if (st === 'ext') { tip = [mcp[0] + LEN[f] * Math.sin(rad(dir)), mcp[1] - LEN[f] * Math.cos(rad(dir))]; ctrl = L2(mcp, tip, 0.5); }
    else if (st === 'touch') { ctrl = [mcp[0] + LEN[f] * 0.75 * Math.sin(rad(dir)) - 4, mcp[1] - LEN[f] * 0.75]; tip = MEET[f]; }
    else { ctrl = [mcp[0] + 8, mcp[1] - 14]; tip = FOLD[f]; if (st === 'under') thumbTip = [FOLD[f][0] - 3, FOLD[f][1] - 4]; }
    fingers[f] = { ctrl, tip };
  }
  if (touching.length) { const pts = touching.map(f => MEET[f]); thumbTip = [pts.reduce((t, p) => t + p[0], 0) / pts.length, pts.reduce((t, p) => t + p[1], 0) / pts.length]; }
  if (s.thumb === 'in') thumbTip = [50, 82];
  if (s.thumb === 'across') thumbTip = [60, 72];
  return { fingers, thumbTip, thumbCtrl: s.thumb === 'across' || s.thumb === 'in' ? [30, 70] : [14, 72], dot: touching.length > 0 || s.thumb === 'over' };
}
const OPEN = pose({});

// t = 0: relaxed open hand, t = 1: the mudra
function handSVG(s, color, t = 1) {
  const B = pose(s), seg = [], sm = x => { x = clamp01(x); return x * x * (3 - 2 * x); };
  // some mudras move in two stages so they read differently (adi: thumb tucks first; mushti: fingers curl first)
  let tf = t, tth = t;
  if (s.seq === 'thumbFirst') { tth = sm(t / 0.55); tf = sm((t - 0.4) / 0.6); }
  if (s.seq === 'fingersFirst') { tf = sm(t / 0.55); tth = sm((t - 0.45) / 0.55); }
  const stroke = d => `<path d="${d}" fill="none" stroke="${color}" stroke-width="9" stroke-linecap="round"/>`;
  for (const f of F) {
    const c = L2(OPEN.fingers[f].ctrl, B.fingers[f].ctrl, tf), e = L2(OPEN.fingers[f].tip, B.fingers[f].tip, tf);
    seg.push(stroke(`M${P(MCP[f])} Q${P(c)} ${P(e)}`));
  }
  const tc = L2(OPEN.thumbCtrl, B.thumbCtrl, tth), tt = L2(OPEN.thumbTip, B.thumbTip, tth);
  const thumbEl = stroke(`M${P([33, 94])} L${P([24, 81])} Q${P(tc)} ${P(tt)}`);
  const palm = `<path d="M40 114 L33 94 L34 64 L48 57 L70 66 L66 114 Z" fill="${color}" opacity=".35"/>`;
  const dot = B.dot ? `<circle cx="${tt[0].toFixed(1)}" cy="${tt[1].toFixed(1)}" r="4.5" class="glow" opacity="${clamp01((t - 0.75) / 0.25).toFixed(2)}"/>` : '';
  const fingers = seg.join('');
  return `${palm}${s.thumb === 'in' ? thumbEl + fingers : fingers + thumbEl}${dot}`;
}

export function diagramBox(m) {
  if (m.id === 'anjali') return { box: '0 0 100 120', cls: 'dia' };
  if (m.id === 'hakini') return { box: '0 0 120 130', cls: 'dia' };
  if (m.two) return { box: '14 -4 172 140', cls: 'dia two' };
  return { box: '0 0 100 130', cls: 'dia' };
}
export function diagramInner(m, color = 'currentColor', t = 1) {
  if (m.id === 'anjali') {   // two palms slide in and meet
    const o = (1 - t) * 14, r = (1 - t) * 14;
    return `<g transform="translate(${-o} 0) rotate(${-r} 50 112)"><path d="M50 14 C40 24 34 52 36 82 L38 112 L50 112 Z" fill="${color}" opacity=".85"/></g>
      <g transform="translate(${o} 0) rotate(${r} 50 112)"><path d="M50 14 C60 24 66 52 64 82 L62 112 L50 112 Z" fill="${color}" opacity=".6"/></g>
      <path d="M50 16 L50 110" stroke="var(--bg)" stroke-width="1.5" opacity="${t.toFixed(2)}"/>
      <circle cx="50" cy="16" r="4" class="glow" opacity="${clamp01((t - 0.75) / 0.25).toFixed(2)}"/>`;
  }
  if (m.id === 'hakini') {   // palms apart, every fingertip arches in to meet its partner at the centre
    const sw = 5.5;
    const stroke = (d, op = 1) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" opacity="${op}"/>`;
    // left hand: base on the palm, open tip straight up, closed tip on the centre line (x = 60)
    const F5 = [
      { b: [27, 68], len: 34, ty: 25 },   // index: outermost, highest arch
      { b: [33, 65], len: 38, ty: 36 },
      { b: [39, 66], len: 34, ty: 47 },
      { b: [44, 70], len: 27, ty: 58 },   // little: innermost, lowest arch
    ];
    const hand = (op) => {
      const shift = (1 - t) * -9;
      let g = `<g transform="translate(${shift.toFixed(1)} 0)" opacity="${op}">`;
      g += `<path d="M24 120 L19 94 L23 71 L44 66 L50 76 L48 120 Z" fill="${color}" opacity=".35"/>`;
      F5.forEach(({ b, len, ty }) => {
        const oTip = [b[0] - 2, b[1] - len], oCtl = [b[0] - 1, b[1] - len / 2];
        const cTip = [60 - shift, ty], cCtl = [b[0] + (60 - b[0]) * 0.15, ty - 10];
        g += stroke(`M${P(b)} Q${P(L2(oCtl, cCtl, t))} ${P(L2(oTip, cTip, t))}`);
      });
      const tb = [46, 98], tO = [53, 84], tC = [60 - shift, 86];
      g += stroke(`M${P(tb)} Q${P(L2([50, 90], [54, 88], t))} ${P(L2(tO, tC, t))}`);
      return g + '</g>';
    };
    const dots = [25, 36, 47, 58, 86].map(y => `<circle cx="60" cy="${y}" r="3.6" class="glow" opacity="${clamp01((t - 0.8) / 0.2).toFixed(2)}"/>`).join('');
    return `${hand(1)}<g transform="translate(120 0) scale(-1 1)">${hand(0.8)}</g>${dots}`;
  }
  if (m.two) {   // two hands drift together
    const { spec, ang, gap } = m.two, flip = spec.flip ? ' rotate(180 52 70)' : '';
    const a = lerp(ang + 14, ang, t), g = lerp(gap + 40, gap, t), one = handSVG(spec, color, t);
    return `<g transform="translate(${48 + g / 2} 0) rotate(${a} 52 114)${flip}">${one}</g>
      <g transform="translate(${152 - g / 2} 0) scale(-1 1) rotate(${a} 52 114)${flip}" opacity=".8">${one}</g>`;
  }
  const rot = m.dia.flip ? ` transform="rotate(${(180 * t).toFixed(1)} 52 70)"` : '';
  return `<g${rot}>${handSVG(m.dia, color, t)}</g>`;
}
export function diagram(m, color = 'currentColor') {
  const { box, cls } = diagramBox(m);
  return `<svg viewBox="${box}" class="${cls}" aria-hidden="true">${diagramInner(m, color, 1)}</svg>`;
}
