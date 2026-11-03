// Drone engine in the ST8ofMIND style: A4 = 432 Hz, detuned oscillator pairs,
// slow per-voice breathing, a lowpass that drifts, and a long synthetic reverb.
const NT = n => 432 * Math.pow(2, n / 12);
const LAYER_BOOST = 2;   // layers sit clearly above the drone

export class Drone {
  constructor() { this.ctx = null; this.layers = {}; this.paused = false; this.masterLevel = 0.8; }

  start() {
    if (this.ctx) return this.ctx.resume();
    const ctx = this.ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'playback' });
    // keep the context alive if the OS or tab suspends it
    // (but not while we've deliberately paused it because the tab is hidden)
    const wake = () => { if (!this.paused && ctx.state === 'suspended') ctx.resume(); };
    ctx.onstatechange = wake; setInterval(wake, 2000);
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -22; comp.knee.value = 12; comp.ratio.value = 4; comp.attack.value = 0.02; comp.release.value = 0.4;
    const makeup = ctx.createGain(); makeup.gain.value = 2.2; comp.connect(makeup);
    const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -3; limit.knee.value = 3; limit.ratio.value = 12; limit.attack.value = 0.006; limit.release.value = 0.3;
    makeup.connect(limit); limit.connect(ctx.destination);
    this.master = ctx.createGain(); this.master.gain.value = 0.8; this.master.connect(comp);
    this.tone = ctx.createBiquadFilter(); this.tone.type = 'lowpass'; this.tone.frequency.value = 2600; this.tone.Q.value = 0.3; this.tone.connect(this.master);
    this.bus = ctx.createGain(); this.bus.connect(this.tone);
    // reverb
    const len = ctx.sampleRate * 3.5, ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    const conv = ctx.createConvolver(); conv.buffer = ir;
    const wet = ctx.createGain(); wet.gain.value = 0.6; this.bus.connect(conv); conv.connect(wet); wet.connect(this.tone);
    // looping noise beds, crossfaded at the seam so the loop never clicks
    const loopBuf = (secs, gen) => {
      const len = ctx.sampleRate * secs, x = ctx.sampleRate * 0.5, raw = new Float32Array(len + x);
      gen(raw); let peak = 0; raw.forEach(v => { peak = Math.max(peak, Math.abs(v)); });
      const b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (i < x ? raw[i] * (i / x) + raw[len + i] * (1 - i / x) : raw[i]) / peak * 0.8;
      return b;
    };
    this.noise = loopBuf(6, r => { let l = 0; for (let i = 0; i < r.length; i++) { const w = Math.random() * 2 - 1; l = 0.97 * l + 0.03 * w; r[i] = l * 3 + w * 0.15; } });
    this.brown = loopBuf(8, r => { let l = 0; for (let i = 0; i < r.length; i++) { l = (l + 0.02 * (Math.random() * 2 - 1)) / 1.02; r[i] = l; } });
  }

  // hold the current value, then glide; keeps the automation list short so it never piles up
  hold(param, t) { if (param.cancelAndHoldAtTime) param.cancelAndHoldAtTime(t); else { param.cancelScheduledValues(t); param.setValueAtTime(param.value, t); } }
  ramp(param, to, tc) { const t = this.ctx.currentTime; this.hold(param, t); param.setTargetAtTime(to, t, tc); }

  // fade out and suspend when the tab is hidden; fade back in when it returns
  pause() {
    if (!this.ctx || this.paused) return;
    this.paused = true;
    this.ramp(this.master.gain, 0, 0.08);
    clearTimeout(this._pt); this._pt = setTimeout(() => { if (this.paused) this.ctx.suspend(); }, 400);
  }
  async resume() {
    if (!this.ctx || !this.paused) return;
    this.paused = false; clearTimeout(this._pt);
    await this.ctx.resume();
    if (!this.paused) this.ramp(this.master.gain, this.masterLevel, 0.5);
  }
  // timer-driven notes only fire while the sound is actually running, so nothing bunches up after a pause
  live(fn) { return () => { if (!this.paused && this.ctx.state === 'running') fn(); }; }

  // brightness 0..1 from hand height
  setBrightness(b) {
    if (!this.ctx) return;
    const now = performance.now();
    if (Math.abs(b - (this._b ?? -1)) < 0.02 || now - (this._bt || 0) < 120) return;
    this._b = b; this._bt = now;
    this.ramp(this.tone.frequency, 700 + b * 4200, 0.6);
  }
  setMaster(v) { this.masterLevel = v; if (this.ctx && !this.paused) this.ramp(this.master.gain, v, 0.2); }
  setLevel(id, v) { const L = this.layers[id]; if (L) { L.level = v; this.ramp(L.out.gain, v * L.def.gain * (id === 'base' ? 1 : LAYER_BOOST), 0.4); } }

  has(id) { return !!this.layers[id]; }

  add(id, def, level = 1) {
    if (!this.ctx || this.layers[id]) return;
    const ctx = this.ctx, t = ctx.currentTime, nodes = [], timers = [];
    const out = ctx.createGain(); out.gain.value = 0; out.connect(this.bus);
    const filt = ctx.createBiquadFilter(); filt.type = 'lowpass'; def = { cutoff: 4000, ...def }; filt.frequency.value = def.cutoff; filt.Q.value = def.q || 0.4;
    const lfo = ctx.createOscillator(), lfoG = ctx.createGain(); lfo.frequency.value = 0.03 + Math.random() * 0.03; lfoG.gain.value = def.cutoff * 0.3;
    if (def.fx === 'sweep') { lfo.frequency.value = 0.09; lfoG.gain.value = def.cutoff * 0.8; }
    if (def.fx === 'bloom') { lfo.frequency.value = 0.055; lfoG.gain.value = 2200; filt.frequency.value = def.cutoff + 2200; }
    if (def.fx === 'om') { lfo.frequency.value = 0.06; lfoG.gain.value = def.cutoff * 0.45; }
    lfo.connect(lfoG); lfoG.connect(filt.frequency); lfo.start(); nodes.push(lfo);
    let post = filt;
    if (def.fx === 'flicker' || def.fx === 'pulse' || def.fx === 'deepbreath') {
      const trem = ctx.createGain(); trem.gain.value = 1; filt.connect(trem); post = trem;
      const rates = { flicker: [[0.37, 0.18], [1.7, 0.06]], pulse: [[1.0, 0.22]], deepbreath: [[0.07, 0.45]] }[def.fx];
      for (const [r, depth] of rates) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = r; g.gain.value = depth; o.connect(g); g.connect(trem.gain); o.start(); nodes.push(o); }
    }
    post.connect(out);

    const n = def.notes.length;
    def.notes.forEach((semi, vi) => {
      const f = NT(semi), vg = ctx.createGain(), base = 0.16 / Math.sqrt(n) * (f > 700 ? 0.4 : 1);
      vg.gain.value = base;
      const am = ctx.createOscillator(), amG = ctx.createGain();   // slow breathing per voice
      am.frequency.value = def.fx === 'shimmer' ? 0.12 + vi * 0.06 : 0.03 + Math.random() * 0.05;
      amG.gain.value = base * (def.fx === 'shimmer' ? 0.6 : 0.4);
      am.connect(amG); amG.connect(vg.gain); am.start(); nodes.push(am);
      const pan = ctx.createStereoPanner(); pan.pan.value = (vi % 2 ? 1 : -1) * (0.15 + 0.12 * vi);
      if (def.fx === 'flow') { const po = ctx.createOscillator(), pg = ctx.createGain(); po.frequency.value = 0.05 + vi * 0.02; pg.gain.value = 0.6; po.connect(pg); pg.connect(pan.pan); po.start(); nodes.push(po); }
      vg.connect(pan); pan.connect(filt);
      for (const cents of [-5, 5]) {
        const o = ctx.createOscillator(); o.type = def.wave; o.detune.value = cents;
        o.frequency.value = f;
        if (def.fx === 'soar') { const so = ctx.createOscillator(), sg = ctx.createGain(); so.frequency.value = 0.06; sg.gain.value = 260; so.connect(sg); sg.connect(o.detune); so.start(); nodes.push(so); }
        if (def.fx === 'flow') { const vo = ctx.createOscillator(), vgn = ctx.createGain(); vo.frequency.value = 0.17 + vi * 0.03; vgn.gain.value = 9; vo.connect(vgn); vgn.connect(o.detune); vo.start(); nodes.push(vo); }
        o.connect(vg); o.start(); nodes.push(o);
      }
    });

    if (def.fx === 'air') {
      const src = ctx.createBufferSource(); src.buffer = this.noise; src.loop = true;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2400; bp.Q.value = 0.8;
      const g = ctx.createGain(); g.gain.value = 0.35;
      const sw = ctx.createOscillator(), swg = ctx.createGain(); sw.frequency.value = 0.07; swg.gain.value = 0.25; sw.connect(swg); swg.connect(g.gain); sw.start();
      src.connect(bp); bp.connect(g); g.connect(out); src.start(); nodes.push(src, sw);
    }
    if (def.fx === 'bowl') {
      const strike = this.live(() => {
        const s = ctx.currentTime;
        [[1, 1], [2.76, 0.5], [5.4, 0.25], [8.9, 0.12]].forEach(([ratio, amp], k) => {
          for (const beat of [0, 1.3]) {
            const o = ctx.createOscillator(), g = ctx.createGain();
            o.frequency.value = 216 * ratio + beat; g.gain.setValueAtTime(0, s);
            g.gain.linearRampToValueAtTime(amp * 0.09, s + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, s + 9 / (k + 1));
            o.connect(g); g.connect(out); o.start(s); o.stop(s + 9.5);
          }
        });
      });
      timers.push(setTimeout(strike, 1500), setInterval(strike, 9000));
    }

    this.extras(def.fx, out, nodes, timers);
    this.ramp(out.gain, def.gain * level * (id === 'base' ? 1 : LAYER_BOOST), def.attack || 2);
    this.layers[id] = { out, nodes, timers, def, level };
  }

  // a soft plucked note (sine + quiet octave) into a layer
  pluck(semi, when, out, amp = 0.08, dur = 3.5) {
    const ctx = this.ctx, f = NT(semi);
    [[f, amp], [f * 2, amp * 0.25]].forEach(([hz, a]) => {
      const o = ctx.createOscillator(), g = ctx.createGain(), p = ctx.createStereoPanner();
      o.type = 'sine'; o.frequency.value = hz; p.pan.value = Math.random() * 1.2 - 0.6;
      g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(a, when + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
      o.connect(g); g.connect(p); p.connect(out); o.start(when); o.stop(when + dur + 0.1);
    });
  }
  noiseShot(out, { from, to, secs, amp, type = 'lowpass', q = 0.7 }) {
    const ctx = this.ctx, t = ctx.currentTime, src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = this.noise; f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + secs);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(amp, t + secs * 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + secs);
    src.connect(f); f.connect(g); g.connect(out); src.start(t, Math.random() * 3); src.stop(t + secs + 0.1);
  }
  extras(fx, out, nodes, timers) {
    const ctx = this.ctx, every = (ms, fn, first = 300) => { fn = this.live(fn); timers.push(setTimeout(fn, first), setInterval(fn, ms)); };
    const rnd = a => a[Math.floor(Math.random() * a.length)];
    if (fx === 'petals') every(2200, () => {   // falling notes, generosity
      const t = ctx.currentTime, seq = [7, 4, 0, -3, -5], start = Math.floor(Math.random() * 2);
      for (let k = 0; k < 3; k++) this.pluck(seq[start + k], t + k * 0.55 + Math.random() * 0.1, out, 0.07, 4);
    });
    if (fx === 'arpUp') every(5200, () => {   // climbing arpeggio, manifestation
      const t = ctx.currentTime;
      [-12, -8, -5, -1, 2, 7].forEach((s, k) => this.pluck(s, t + k * 0.42, out, 0.06 + k * 0.006, 3.5));
    });
    if (fx === 'pattern') every(2000, () => {   // steady ostinato, concentration
      const t = ctx.currentTime;
      [7, 2, 0, 2].forEach((s, k) => this.pluck(s, t + k * 0.5, out, 0.06, 2.4));
    });
    if (fx === 'sparse') {   // rare chimes in silence, emptiness
      const ping = () => { if (out.dead) return; if (!this.paused && ctx.state === 'running') this.pluck(rnd([19, 24, 26, 31]), ctx.currentTime, out, 0.05, 7); timers.push(setTimeout(ping, 4000 + Math.random() * 6000)); };
      timers.push(setTimeout(ping, 800));
    }
    if (fx === 'heart') every(1150, () => {   // lub-dub
      const t = ctx.currentTime;
      [[0, 0.22], [0.24, 0.14]].forEach(([d, a]) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.setValueAtTime(72, t + d); o.frequency.exponentialRampToValueAtTime(42, t + d + 0.18);
        g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(a, t + d + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.35);
        o.connect(g); g.connect(out); o.start(t + d); o.stop(t + d + 0.4);
      });
    });
    if (fx === 'sigh') every(6500, () => {   // a few soft notes drifting down and away
      const t = ctx.currentTime;
      [4, 2, -1, -5].forEach((s, k) => this.pluck(s, t + k * 0.9, out, 0.05 - k * 0.007, 5));
    }, 1800);
    if (fx === 'brown') {   // soft surf: brown noise, low-passed, swelling slowly
      const src = ctx.createBufferSource(); src.buffer = this.brown; src.loop = true;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 380; lp.Q.value = 0.3;
      const g = ctx.createGain(); g.gain.value = 0.55;
      const sw = ctx.createOscillator(), swg = ctx.createGain(); sw.frequency.value = 0.08; swg.gain.value = 0.25; sw.connect(swg); swg.connect(g.gain);
      src.connect(lp); lp.connect(g); g.connect(out); src.start(); sw.start(); nodes.push(src, sw);
    }
    if (fx === 'rumble') every(11000, () => this.noiseShot(out, { from: 420, to: 90, secs: 10, amp: 0.9 }), 200);
    if (fx === 'exhale') every(7500, () => this.noiseShot(out, { from: 3200, to: 160, secs: 4.5, amp: 0.7 }), 600);
    if (fx === 'wind') {
      const src = ctx.createBufferSource(); src.buffer = this.noise; src.loop = true;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1100; bp.Q.value = 1.4;
      const lf = ctx.createOscillator(), lg = ctx.createGain(); lf.frequency.value = 0.05; lg.gain.value = 700; lf.connect(lg); lg.connect(bp.frequency);
      const g = ctx.createGain(); g.gain.value = 0.5;
      src.connect(bp); bp.connect(g); g.connect(out); src.start(); lf.start(); nodes.push(src, lf);
    }
  }

  remove(id) {
    const L = this.layers[id]; if (!L) return;
    delete this.layers[id]; L.out.dead = true;
    this.ramp(L.out.gain, 0, 1.4);
    L.timers.forEach(t => { clearTimeout(t); clearInterval(t); });
    setTimeout(() => { L.nodes.forEach(n => { try { n.stop(); } catch {} }); L.out.disconnect(); }, 7000);
  }
}
