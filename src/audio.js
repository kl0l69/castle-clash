// كل الأصوات مُصنّعة داخل المتصفح: لا ملفات صوتية تُحمَّل.

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.enabled = true;
    this.noise = null;
    this.pad = null;
    this.budget = 0;
  }

  init() {
    if (this.ctx) return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    this.ctx = new Ctx();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.85;
    this.master.connect(this.ctx.destination);

    const len = Math.floor(this.ctx.sampleRate * 1.2);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.noise = buf;
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  setEnabled(on) {
    this.enabled = on;
    if (!this.master) return;
    this.master.gain.setTargetAtTime(on ? 0.85 : 0, this.ctx.currentTime, 0.08);
  }

  tick() {
    this.budget = 14;
  }

  spend() {
    if (this.budget <= 0) return false;
    this.budget -= 1;
    return true;
  }

  tone({ type = 'sine', from = 440, to = 440, dur = 0.2, gain = 0.2, attack = 0.005, delay = 0 }) {
    if (!this.ctx || !this.enabled) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    if (to !== from) osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  burst({ dur = 0.2, gain = 0.2, type = 'bandpass', freq = 1200, q = 1, sweep = 0, delay = 0 }) {
    if (!this.ctx || !this.enabled || !this.noise) return;
    const t = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(freq, t);
    if (sweep) filter.frequency.exponentialRampToValueAtTime(Math.max(40, sweep), t + dur);
    filter.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(g).connect(this.master);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  play(name, opts = {}) {
    if (!this.ctx || !this.enabled) return;
    if (!this.spend()) return;
    const v = opts.volume == null ? 1 : opts.volume;
    switch (name) {
      case 'sword':
        this.burst({ dur: 0.12, gain: 0.16 * v, freq: 2400, q: 0.9 });
        this.tone({ type: 'triangle', from: 320, to: 140, dur: 0.1, gain: 0.07 * v });
        break;
      case 'bow':
        this.tone({ type: 'sine', from: 900, to: 320, dur: 0.12, gain: 0.08 * v });
        this.burst({ dur: 0.07, gain: 0.06 * v, type: 'highpass', freq: 2600 });
        break;
      case 'arrowHit':
        this.burst({ dur: 0.09, gain: 0.1 * v, freq: 900, q: 0.6 });
        break;
      case 'stone':
        this.burst({ dur: 0.28, gain: 0.2 * v, type: 'lowpass', freq: 700, sweep: 120 });
        this.tone({ type: 'sine', from: 120, to: 60, dur: 0.24, gain: 0.16 * v });
        break;
      case 'boom':
        this.burst({ dur: 0.7, gain: 0.34 * v, type: 'lowpass', freq: 1400, sweep: 70 });
        this.tone({ type: 'sine', from: 90, to: 34, dur: 0.6, gain: 0.22 * v });
        break;
      case 'castle':
        this.burst({ dur: 0.45, gain: 0.26 * v, type: 'lowpass', freq: 500, sweep: 90 });
        this.tone({ type: 'square', from: 74, to: 46, dur: 0.35, gain: 0.1 * v });
        break;
      case 'coin':
        this.tone({ type: 'triangle', from: 1180, to: 1180, dur: 0.07, gain: 0.05 * v });
        this.tone({ type: 'triangle', from: 1560, to: 1560, dur: 0.09, gain: 0.045 * v, delay: 0.05 });
        break;
      case 'spawn':
        this.tone({ type: 'sawtooth', from: 180, to: 420, dur: 0.16, gain: 0.05 * v });
        break;
      case 'freeze':
        this.tone({ type: 'sine', from: 1500, to: 900, dur: 0.5, gain: 0.08 * v });
        this.burst({ dur: 0.4, gain: 0.09 * v, type: 'highpass', freq: 3200 });
        break;
      case 'meteor':
        this.burst({ dur: 0.9, gain: 0.16 * v, type: 'bandpass', freq: 500, q: 0.7, sweep: 1800 });
        break;
      case 'victory':
        [523, 659, 784, 1046].forEach((f, i) =>
          this.tone({ type: 'triangle', from: f, to: f, dur: 0.32, gain: 0.12, delay: i * 0.13 }),
        );
        break;
      case 'defeat':
        [392, 330, 262, 196].forEach((f, i) =>
          this.tone({ type: 'sawtooth', from: f, to: f * 0.98, dur: 0.4, gain: 0.09, delay: i * 0.16 }),
        );
        break;
      default:
        break;
    }
  }

  startPad() {
    if (!this.ctx || this.pad) return;
    const t = this.ctx.currentTime;
    const gain = this.ctx.createGain();
    gain.gain.value = 0.0;
    gain.gain.setTargetAtTime(0.035, t, 2.5);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 520;
    const oscs = [55, 82.5, 110].map((f, i) => {
      const o = this.ctx.createOscillator();
      o.type = i === 2 ? 'triangle' : 'sawtooth';
      o.frequency.value = f;
      o.detune.value = i * 6 - 6;
      o.connect(filter);
      o.start(t);
      return o;
    });
    filter.connect(gain).connect(this.master);
    this.pad = { gain, oscs };
  }

  stopPad() {
    if (!this.pad) return;
    const t = this.ctx.currentTime;
    this.pad.gain.gain.setTargetAtTime(0.0001, t, 0.4);
    const p = this.pad;
    this.pad = null;
    setTimeout(() => p.oscs.forEach((o) => o.stop()), 1200);
  }
}
