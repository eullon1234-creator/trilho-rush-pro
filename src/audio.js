export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.comp = null;
    this.noiseBuf = null;
    this.muted = false;
    this.musicOn = true;
    this.beatTimer = null;
    this.beatPlaying = false;
    this.beatIntervalMs = 124;
    this.step = 0;
    this.combo = 0;
    this.lastCoinMs = 0;
  }

  ensure() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();

      // Master bus with gentle compression to prevent clipping when SFX stack
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.85;
      if (this.ctx.createDynamicsCompressor) {
        this.comp = this.ctx.createDynamicsCompressor();
        this.comp.threshold.value = -12;
        this.comp.knee.value = 18;
        this.comp.ratio.value = 4;
        this.comp.attack.value = 0.005;
        this.comp.release.value = 0.12;
        this.master.connect(this.comp);
        this.comp.connect(this.ctx.destination);
      } else {
        this.master.connect(this.ctx.destination);
      }

      // Single reusable noise buffer (zero allocations per snare/hi-hat/whoosh)
      const len = Math.floor(this.ctx.sampleRate * 0.35);
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      }
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  setSpeedRatio(ratio) {
    const r = Math.max(0, Math.min(1, ratio));
    this.beatIntervalMs = Math.round(124 - r * 24);
  }

  tone(f0, f1, dur, type = 'sine', vol = 0.08, delay = 0) {
    const ac = this.ensure();
    if (!ac) return;
    const t = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(35, f1), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(this.master || ac.destination);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }

  noise(dur, vol = 0.05, freq = 1800, filterType = 'highpass') {
    const ac = this.ensure();
    if (!ac || !this.noiseBuf) return;
    const src = ac.createBufferSource();
    src.buffer = this.noiseBuf;
    const flt = ac.createBiquadFilter();
    flt.type = filterType;
    flt.frequency.value = freq;
    const g = ac.createGain();
    const t = ac.currentTime;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(this.master || ac.destination);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  startBeat() {
    if (this.beatPlaying || !this.musicOn || this.muted) return;
    this.beatPlaying = true;
    const bassLine = [110, 0, 110, 130.8, 146.8, 0, 130.8, 98, 110, 0, 110, 164.8, 146.8, 130.8, 110, 98];
    const leadLine = [440, 0, 523.2, 587.3, 0, 659.2, 587.3, 523.2];

    const tick = () => {
      if (!this.beatPlaying) return;
      if (!this.muted && this.musicOn && this.ctx && this.ctx.state === 'running') {
        const i = this.step % 16;
        // Bumbo punchy nos tempos fortes
        if (i % 4 === 0) this.tone(128, 42, 0.14, 'sine', 0.11);
        // Caixa / clap
        if (i % 8 === 4) this.noise(0.085, 0.045, 1600);
        // Chimbal rápido
        if (i % 2 === 1) this.noise(0.032, 0.018, 5200);
        // Baixo funky
        const b = bassLine[i];
        if (b > 0) this.tone(b, b * 0.98, 0.11, 'sawtooth', 0.026);
        // Melodia leve a cada 2 passos
        if (i % 2 === 0) {
          const l = leadLine[(i >> 1) % leadLine.length];
          if (l > 0 && Math.random() > 0.18) this.tone(l, l, 0.09, 'triangle', 0.017);
        }
        this.step++;
      }
      this.beatTimer = setTimeout(tick, this.beatIntervalMs);
    };
    tick();
  }

  stopBeat() {
    this.beatPlaying = false;
    if (this.beatTimer) {
      clearTimeout(this.beatTimer);
      this.beatTimer = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) this.stopBeat();
    return this.muted;
  }

  toggleMusic() {
    this.musicOn = !this.musicOn;
    if (!this.musicOn) this.stopBeat();
    return this.musicOn;
  }

  coin() {
    const now = performance.now();
    this.combo = now - this.lastCoinMs < 520 ? Math.min(this.combo + 1, 14) : 0;
    this.lastCoinMs = now;
    const f = 760 * Math.pow(1.04, this.combo);
    this.tone(f, f * 1.45, 0.085, 'triangle', 0.082);
    this.tone(f * 2, f * 2.08, 0.05, 'sine', 0.028, 0.025);
  }
  lane() { this.tone(240, 410, 0.055, 'sine', 0.05); this.noise(0.045, 0.022, 2200, 'bandpass'); }
  jump() { this.tone(210, 620, 0.13, 'triangle', 0.082); this.noise(0.06, 0.02, 1800, 'bandpass'); }
  superJump() { this.tone(260, 880, 0.19, 'triangle', 0.095); this.tone(420, 1020, 0.16, 'sine', 0.048, 0.035); }
  land(heavy = false) {
    if (heavy) {
      this.tone(125, 42, 0.14, 'sine', 0.11);
      this.noise(0.11, 0.055, 650, 'lowpass');
    } else {
      this.tone(110, 52, 0.08, 'sine', 0.055);
      this.noise(0.05, 0.024, 900, 'lowpass');
    }
  }
  roll() { this.tone(310, 105, 0.12, 'sawtooth', 0.042); this.noise(0.095, 0.038, 1100, 'bandpass'); }
  closeCall() {
    this.tone(880, 1320, 0.095, 'triangle', 0.075, 0);
    this.tone(1174, 1568, 0.13, 'triangle', 0.065, 0.055);
  }
  powerup() {
    this.tone(523, 523, 0.08, 'triangle', 0.085, 0);
    this.tone(659, 659, 0.08, 'triangle', 0.085, 0.065);
    this.tone(784, 1046, 0.2, 'triangle', 0.1, 0.13);
  }
  board() {
    this.tone(190, 540, 0.11, 'sawtooth', 0.075);
    this.tone(580, 980, 0.17, 'triangle', 0.082, 0.045);
  }
  shieldBreak() {
    this.tone(920, 160, 0.25, 'sawtooth', 0.11);
    this.noise(0.22, 0.085, 900);
    try { navigator.vibrate?.(45); } catch (_) {}
  }
  stumble() {
    this.tone(155, 65, 0.2, 'square', 0.085);
    try { navigator.vibrate?.(50); } catch (_) {}
  }
  crash() {
    this.tone(135, 32, 0.36, 'sawtooth', 0.13);
    this.noise(0.26, 0.095, 600, 'lowpass');
    try { navigator.vibrate?.([55, 40, 95]); } catch (_) {}
  }
  horn() {
    this.tone(220, 214, 0.38, 'sawtooth', 0.036);
    this.tone(277, 270, 0.38, 'sawtooth', 0.028);
  }
  reset() {
    this.step = 0;
    this.combo = 0;
    this.lastCoinMs = 0;
  }
  record() {
    this.tone(523.25, 523.25, 0.09, 'triangle', 0.09, 0);
    this.tone(659.25, 659.25, 0.09, 'triangle', 0.09, 0.08);
    this.tone(783.99, 783.99, 0.1, 'triangle', 0.1, 0.16);
    this.tone(1046.5, 1174.7, 0.28, 'triangle', 0.11, 0.25);
  }
  buy() {
    this.tone(587, 880, 0.09, 'triangle', 0.085, 0);
    this.tone(880, 1175, 0.16, 'triangle', 0.095, 0.075);
  }
  footstep() {
    const f = 82 + Math.random() * 24;
    this.tone(f, 44, 0.04, 'sine', 0.022);
  }
  mission() {
    this.tone(587.3, 587.3, 0.08, 'triangle', 0.09, 0);
    this.tone(740, 740, 0.08, 'triangle', 0.09, 0.07);
    this.tone(880, 880, 0.09, 'triangle', 0.1, 0.14);
    this.tone(1174.7, 1318.5, 0.24, 'triangle', 0.11, 0.22);
  }
  revive() {
    this.tone(240, 620, 0.22, 'triangle', 0.1, 0);
    this.tone(480, 980, 0.26, 'sine', 0.08, 0.09);
  }
  warnTick() {
    this.tone(880, 660, 0.06, 'sine', 0.045);
  }
  mystery() {
    this.tone(523.25, 659.25, 0.09, 'triangle', 0.09, 0);
    this.tone(783.99, 1046.5, 0.11, 'triangle', 0.095, 0.07);
    this.tone(1318.5, 1567.9, 0.22, 'sine', 0.09, 0.15);
  }
  upgrade() {
    this.tone(440, 660, 0.08, 'triangle', 0.085, 0);
    this.tone(660, 990, 0.12, 'triangle', 0.095, 0.06);
    this.tone(990, 1320, 0.2, 'sine', 0.09, 0.12);
  }
  achievement() {
    this.tone(523.25, 523.25, 0.08, 'triangle', 0.09, 0);
    this.tone(659.25, 659.25, 0.08, 'triangle', 0.09, 0.07);
    this.tone(783.99, 783.99, 0.08, 'triangle', 0.095, 0.14);
    this.tone(1046.5, 1046.5, 0.12, 'triangle', 0.11, 0.21);
    this.tone(1318.5, 1567.9, 0.28, 'sine', 0.1, 0.3);
  }
  daily() {
    this.tone(659.25, 880, 0.1, 'triangle', 0.095, 0);
    this.tone(880, 1174.7, 0.14, 'triangle', 0.1, 0.08);
    this.tone(1174.7, 1567.9, 0.22, 'sine', 0.095, 0.17);
  }
  tunnelWhoosh() {
    this.noise(0.28, 0.04, 480, 'bandpass');
  }
}
