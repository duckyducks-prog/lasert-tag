// Procedural audio — no sound files. Synthesized laser range SFX.
let ctx = null, hum = null;
function ac() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function noiseBuffer(c, s = 1) {
  const b = c.createBuffer(1, c.sampleRate * s, c.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}

export function startHum() {
  const c = ac(); if (hum) return;
  const osc = c.createOscillator(); osc.type = 'sawtooth'; osc.frequency.value = 60;
  const g = c.createGain(); g.gain.value = 0.02;
  const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 120;
  osc.connect(f).connect(g).connect(c.destination); osc.start();
  hum = { osc };
}

// Laser pew — descending zap.
export function laser() {
  const c = ac(); const t = c.currentTime;
  const o = c.createOscillator(); o.type = 'square';
  o.frequency.setValueAtTime(1400, t);
  o.frequency.exponentialRampToValueAtTime(220, t + 0.12);
  const g = c.createGain();
  g.gain.setValueAtTime(0.18, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + 0.16);
  // little noise crackle
  const n = c.createBufferSource(); n.buffer = noiseBuffer(c, 0.05);
  const nf = c.createBiquadFilter(); nf.type = 'highpass'; nf.frequency.value = 2000;
  const ng = c.createGain(); ng.gain.setValueAtTime(0.08, t); ng.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
  n.connect(nf).connect(ng).connect(c.destination); n.start(t);
}

// Metallic PLINK when a can is hit — pitch rises with combo.
export function plink(combo = 0) {
  const c = ac(); const t = c.currentTime;
  const base = 700 + combo * 60;
  [1, 1.6, 2.4].forEach((mult, i) => {
    const o = c.createOscillator(); o.type = 'triangle';
    o.frequency.value = base * mult * (0.97 + Math.random() * 0.06);
    const g = c.createGain();
    g.gain.setValueAtTime(0.14 / (i + 1), t);
    g.gain.exponentialRampToValueAtTime(0.0004, t + 0.4);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + 0.45);
  });
  const n = c.createBufferSource(); n.buffer = noiseBuffer(c, 0.1);
  const nf = c.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 3000;
  const ng = c.createGain(); ng.gain.setValueAtTime(0.1, t); ng.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
  n.connect(nf).connect(ng).connect(c.destination); n.start(t);
}

export function clatter() {
  const c = ac(); const t = c.currentTime;
  for (let k = 0; k < 3; k++) {
    const tt = t + k * 0.09 + Math.random() * 0.04;
    const o = c.createOscillator(); o.type = 'triangle';
    o.frequency.value = 400 + Math.random() * 600;
    const g = c.createGain(); g.gain.setValueAtTime(0.06, tt);
    g.gain.exponentialRampToValueAtTime(0.0004, tt + 0.15);
    o.connect(g).connect(c.destination); o.start(tt); o.stop(tt + 0.2);
  }
}

export function miss() {
  const c = ac(); const t = c.currentTime;
  const n = c.createBufferSource(); n.buffer = noiseBuffer(c, 0.08);
  const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 400;
  const g = c.createGain(); g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
  n.connect(f).connect(g).connect(c.destination); n.start(t);
}

export function endBuzz() {
  const c = ac(); const t = c.currentTime;
  const o = c.createOscillator(); o.type = 'sawtooth';
  o.frequency.setValueAtTime(300, t); o.frequency.exponentialRampToValueAtTime(80, t + 0.8);
  const g = c.createGain(); g.gain.setValueAtTime(0.15, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + 1);
}
