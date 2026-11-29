/* A · WebAudio 合成音效（无外部资源），默认开启，可静音 */
'use strict';

const Sfx = {
  ctx: null, master: null, muted: false,

  unlock() {
    if (Sfx.ctx) { if (Sfx.ctx.state === 'suspended') Sfx.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    Sfx.ctx = new AC();
    Sfx.master = Sfx.ctx.createGain();
    Sfx.master.gain.value = Sfx.muted ? 0 : 0.5;
    Sfx.master.connect(Sfx.ctx.destination);
  },

  setMuted(m) {
    Sfx.muted = m;
    if (Sfx.master) Sfx.master.gain.value = m ? 0 : 0.5;
  },

  _tone(freq, dur, type, vol, delay = 0, slide = 0) {
    if (!Sfx.ctx || Sfx.muted) return;
    const t = Sfx.ctx.currentTime + delay;
    const o = Sfx.ctx.createOscillator(), g = Sfx.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(Sfx.master);
    o.start(t); o.stop(t + dur + 0.05);
  },

  _noise(dur, vol, freq, delay = 0) {
    if (!Sfx.ctx || Sfx.muted) return;
    const t = Sfx.ctx.currentTime + delay;
    const len = Math.floor(Sfx.ctx.sampleRate * dur);
    const buf = Sfx.ctx.createBuffer(1, len, Sfx.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = Sfx.ctx.createBufferSource(); src.buffer = buf;
    const f = Sfx.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.8;
    const g = Sfx.ctx.createGain(); g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(Sfx.master);
    src.start(t);
  },

  play(name) {
    if (!Sfx.ctx || Sfx.muted) return;
    switch (name) {
      case 'click': Sfx._tone(660, 0.07, 'triangle', 0.25); break;
      case 'whoosh': Sfx._noise(0.18, 0.5, 1400); break;
      case 'up': Sfx._tone(523, 0.1, 'sine', 0.3); Sfx._tone(784, 0.14, 'sine', 0.3, 0.07); break;
      case 'down': Sfx._tone(220, 0.16, 'square', 0.16, 0, -80); break;
      case 'semester': Sfx._tone(523, 0.16, 'triangle', 0.3); Sfx._tone(659, 0.16, 'triangle', 0.3, 0.12); Sfx._tone(880, 0.3, 'triangle', 0.32, 0.24); break;
      case 'win': [523, 659, 784, 1047, 1319].forEach((f, i) => Sfx._tone(f, 0.3, 'triangle', 0.3, i * 0.11)); break;
      case 'lose': [392, 330, 262, 196].forEach((f, i) => Sfx._tone(f, 0.34, 'sawtooth', 0.14, i * 0.16)); break;
      case 'unlock': Sfx._tone(880, 0.12, 'sine', 0.3); Sfx._tone(1175, 0.24, 'sine', 0.3, 0.1); break;
    }
  }
};