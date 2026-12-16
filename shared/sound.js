// Lightweight Web Audio API synthesizer for instant, zero-asset game SFX.
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  _ensureCtx() {
    if (this.muted) return null;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  _tone({ freq = 440, endFreq = null, type = 'sine', duration = 0.1, gain = 0.12, delay = 0 } = {}) {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      }
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(gain, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // Ignore Web Audio autoplay/device restrictions
    }
  }

  setMuted(val) {
    this.muted = Boolean(val);
  }

  isMuted() {
    return this.muted;
  }

  playClick() {
    this._tone({ freq: 620, endFreq: 420, type: 'triangle', duration: 0.055, gain: 0.08 });
  }

  playPop() {
    this._tone({ freq: 340, endFreq: 680, type: 'sine', duration: 0.09, gain: 0.1 });
  }

  playMerge(tier = 1) {
    const base = 280 + tier * 55;
    this._tone({ freq: base, endFreq: base * 1.45, type: 'sine', duration: 0.14, gain: 0.14 });
    this._tone({ freq: base * 1.5, endFreq: base * 2, type: 'triangle', duration: 0.12, gain: 0.08, delay: 0.03 });
  }

  playHit() {
    this._tone({ freq: 180, endFreq: 55, type: 'sawtooth', duration: 0.14, gain: 0.14 });
  }

  playShield() {
    this._tone({ freq: 520, endFreq: 780, type: 'triangle', duration: 0.16, gain: 0.1 });
  }

  playCoin() {
    this._tone({ freq: 987.77, type: 'sine', duration: 0.07, gain: 0.09 });
    this._tone({ freq: 1318.5, type: 'sine', duration: 0.14, gain: 0.09, delay: 0.06 });
  }

  playTick() {
    this._tone({ freq: 880, endFreq: 660, type: 'square', duration: 0.03, gain: 0.04 });
  }

  playWin() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      this._tone({ freq: f, type: 'triangle', duration: 0.18, gain: 0.11, delay: idx * 0.08 });
    });
  }

  playFail() {
    const notes = [330, 277.18, 220];
    notes.forEach((f, idx) => {
      this._tone({ freq: f, type: 'sawtooth', duration: 0.18, gain: 0.08, delay: idx * 0.1 });
    });
  }
}

export const sound = new SoundEngine();
