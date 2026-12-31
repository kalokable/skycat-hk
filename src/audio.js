export const AudioFX = {
  ctx: null, muted: false, rainGain: null,
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      const len = this.ctx.sampleRate * 2;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      let l = 0;
      for (let i = 0; i < len; i++) { l = (l + 0.04 * (Math.random() * 2 - 1)) / 1.04; d[i] = l * 1.4; }
      const src = this.ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1100; f.Q.value = 0.55;
      const g = this.ctx.createGain(); g.gain.value = 0;
      src.connect(f); f.connect(g); g.connect(this.ctx.destination); src.start();
      this.rainGain = g;
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  },
  setRain(on) {
    if (!this.ctx || !this.rainGain) return;
    this.rainGain.gain.setTargetAtTime((this.muted || !on) ? 0 : 0.045, this.ctx.currentTime, 0.35);
  },
  playMeow() {
    if (this.muted) return; this.unlock(); if (!this.ctx) return;
    const t = this.ctx.currentTime, s = 0.94 + Math.random() * 0.14;
    const o1 = this.ctx.createOscillator(), o2 = this.ctx.createOscillator();
    const f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
    o1.type = 'sawtooth'; o2.type = 'triangle';
    o1.frequency.setValueAtTime(510 * s, t); o1.frequency.exponentialRampToValueAtTime(840 * s, t + 0.11); o1.frequency.exponentialRampToValueAtTime(450 * s, t + 0.46);
    o2.frequency.setValueAtTime(1020 * s, t); o2.frequency.exponentialRampToValueAtTime(1240 * s, t + 0.2); o2.frequency.exponentialRampToValueAtTime(720 * s, t + 0.46);
    f.type = 'bandpass'; f.frequency.setValueAtTime(1050, t); f.frequency.exponentialRampToValueAtTime(1850, t + 0.14); f.Q.value = 3.0;
    g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(0.13, t + 0.05); g.gain.exponentialRampToValueAtTime(0.001, t + 0.48);
    o1.connect(f); o2.connect(f); f.connect(g); g.connect(this.ctx.destination);
    o1.start(t); o2.start(t); o1.stop(t + 0.5); o2.stop(t + 0.5);
  }
};
