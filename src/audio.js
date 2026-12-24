export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicOn = true;
    this.beatTimer = null;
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
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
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
    osc.connect(g); g.connect(ac.destination);
    osc.start(t); osc.stop(t + dur + 0.03);
  }

  noise(dur, vol = 0.05, freq = 1800) {
    const ac = this.ensure();
    if (!ac) return;
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const flt = ac.createBiquadFilter();
    flt.type = 'highpass';
    flt.frequency.value = freq;
    const g = ac.createGain();
    g.gain.value = vol;
    src.connect(flt); flt.connect(g); g.connect(ac.destination);
    src.start();
  }

  startBeat() {
    if (this.beatTimer || !this.musicOn || this.muted) return;
    const bassLine = [110, 0, 110, 130.8, 146.8, 0, 130.8, 98, 110, 0, 110, 164.8, 146.8, 130.8, 110, 98];
    const leadLine = [440, 0, 523.2, 587.3, 0, 659.2, 587.3, 523.2];
    this.beatTimer = setInterval(() => {
      if (this.muted || !this.musicOn || !this.ctx || this.ctx.state !== 'running') return;
      const i = this.step % 16;
      // Bumbo punchy nos tempos fortes
      if (i % 4 === 0) this.tone(128, 42, 0.14, 'sine', 0.11);
      // Caixa / clap
      if (i % 8 === 4) this.noise(0.08, 0.04, 1600);
      // Chimbal rápido
      if (i % 2 === 1) this.noise(0.03, 0.018, 5200);
      // Baixo funky
      const b = bassLine[i];
      if (b > 0) this.tone(b, b * 0.98, 0.12, 'sawtooth', 0.028);
      // Melodia leve a cada 2 passos
      if (i % 2 === 0) {
        const l = leadLine[(i >> 1) % leadLine.length];
        if (l > 0 && Math.random() > 0.2) this.tone(l, l, 0.09, 'triangle', 0.018);
      }
      this.step++;
    }, 122);
  }

  stopBeat() {
    if (this.beatTimer) { clearInterval(this.beatTimer); this.beatTimer = null; }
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
    this.combo = now - this.lastCoinMs < 460 ? Math.min(this.combo + 1, 12) : 0;
    this.lastCoinMs = now;
    const f = 760 * Math.pow(1.045, this.combo);
    this.tone(f, f * 1.45, 0.09, 'triangle', 0.085);
    this.tone(f * 2, f * 2.1, 0.05, 'sine', 0.03, 0.03);
  }
  lane() { this.tone(240, 390, 0.06, 'sine', 0.055); this.noise(0.04, 0.02, 2400); }
  jump() { this.tone(220, 620, 0.14, 'triangle', 0.085); }
  superJump() { this.tone(260, 880, 0.2, 'triangle', 0.1); this.tone(420, 980, 0.16, 'sine', 0.05, 0.04); }
  roll() { this.tone(320, 110, 0.13, 'sawtooth', 0.05); this.noise(0.09, 0.035, 1100); }
  closeCall() {
    this.tone(880, 1320, 0.1, 'triangle', 0.075, 0);
    this.tone(1174, 1568, 0.14, 'triangle', 0.065, 0.06);
  }
  powerup() {
    this.tone(523, 523, 0.08, 'triangle', 0.09, 0);
    this.tone(659, 659, 0.08, 'triangle', 0.09, 0.07);
    this.tone(784, 1046, 0.2, 'triangle', 0.11, 0.14);
  }
  board() {
    this.tone(190, 520, 0.12, 'sawtooth', 0.08);
    this.tone(580, 980, 0.18, 'triangle', 0.085, 0.05);
  }
  shieldBreak() {
    this.tone(920, 160, 0.26, 'sawtooth', 0.12);
    this.noise(0.22, 0.09, 900);
    try { navigator.vibrate?.(45); } catch (_) {}
  }
  stumble() {
    this.tone(155, 65, 0.2, 'square', 0.09);
    try { navigator.vibrate?.(50); } catch (_) {}
  }
  crash() {
    this.tone(135, 32, 0.36, 'sawtooth', 0.14);
    this.noise(0.28, 0.1, 600);
    try { navigator.vibrate?.([55, 40, 95]); } catch (_) {}
  }
  horn() {
    this.tone(220, 215, 0.38, 'sawtooth', 0.036);
    this.tone(277, 272, 0.38, 'sawtooth', 0.028);
  }
  buy() {
    this.tone(587, 880, 0.09, 'triangle', 0.09, 0);
    this.tone(880, 1175, 0.16, 'triangle', 0.1, 0.08);
  }
}
