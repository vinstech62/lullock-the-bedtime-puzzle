// Sound for Lullock, generated in code with WebAudio: a low two-note hum
// that starts only after the player's first gesture, and a soft chime when
// a ring settles. No audio files, no network. As the night deepens the hum
// fades toward silence; it never gets louder.

export class SoftHum {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.started = false;
  }

  // Call from a user gesture (pointer or key). Safe to call repeatedly.
  ensure() {
    if (this.started) {
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      this.ctx = new AudioContext();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.05;
      this.master.connect(this.ctx.destination);
      const mk = (freq, gain) => {
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = freq;
        const g = this.ctx.createGain();
        g.gain.value = gain;
        osc.connect(g);
        g.connect(this.master);
        osc.start();
        return osc;
      };
      mk(110, 0.5);
      mk(164.81, 0.35);
      mk(220, 0.12);
      this.started = true;
    } catch {
      // Silence is acceptable: the game is fully playable without sound.
      this.ctx = null;
    }
  }

  // level 0 (dusk) to 1 (deep night): the hum fades toward silence.
  setCalm(level) {
    if (!this.ctx || !this.master) return;
    const target = 0.05 * (1 - level * 0.85);
    this.master.gain.setTargetAtTime(target, this.ctx.currentTime, 1.5);
  }

  // Two quiet notes, an octave apart, when a ring settles.
  chime() {
    if (!this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    for (const [freq, at] of [[659.25, 0], [1318.5, 0.25]]) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0, now + at);
      g.gain.linearRampToValueAtTime(0.12, now + at + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, now + at + 1.4);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now + at);
      osc.stop(now + at + 1.5);
    }
  }
}
