// HARVEST HOLLOW — sound. One job: small synthesized Web Audio effects.
// No audio files, no network; every effect is a few oscillators or noise.

export function createSound() {
  let ctx = null;
  const sound = {
    muted: false,
    resume() {
      try {
        if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
        if (ctx.state === 'suspended') ctx.resume();
      } catch { /* audio unavailable: the game stays silent */ }
    },
    tone(freq, dur, type = 'sine', vol = 0.12, when = 0) {
      if (this.muted || !ctx) return;
      try {
        const t0 = ctx.currentTime + when;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, t0);
        gain.gain.setValueAtTime(vol, t0);
        gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
        osc.connect(gain).connect(ctx.destination);
        osc.start(t0);
        osc.stop(t0 + dur + 0.02);
      } catch { /* ignore */ }
    },
    noise(dur, vol = 0.1, freq = 1200) {
      if (this.muted || !ctx) return;
      try {
        const t0 = ctx.currentTime;
        const len = Math.floor(ctx.sampleRate * dur);
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = freq;
        const gain = ctx.createGain();
        gain.gain.value = vol;
        src.connect(filter).connect(gain).connect(ctx.destination);
        src.start(t0);
      } catch { /* ignore */ }
    },
    click() { this.tone(660, 0.06, 'triangle', 0.08); },
    plant() { this.tone(420, 0.09, 'sine', 0.12); this.tone(640, 0.1, 'sine', 0.1, 0.07); },
    water() { this.noise(0.35, 0.12, 900); this.tone(300, 0.2, 'sine', 0.05); },
    harvest() { this.tone(523, 0.12, 'triangle', 0.12); this.tone(784, 0.18, 'triangle', 0.12, 0.09); },
    coin() { this.tone(988, 0.1, 'square', 0.05); this.tone(1319, 0.16, 'square', 0.05, 0.08); },
    shoo() { this.tone(220, 0.12, 'sawtooth', 0.06); this.tone(330, 0.1, 'sawtooth', 0.05, 0.08); },
    shovel() { this.noise(0.12, 0.1, 500); },
    error() { this.tone(160, 0.15, 'sine', 0.1); },
    day() { [392, 494, 587].forEach((f, i) => this.tone(f, 0.14, 'triangle', 0.09, i * 0.09)); },
  };
  return sound;
}
