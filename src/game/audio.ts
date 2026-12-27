class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private noiseBuffer: AudioBuffer | null = null;
  private lastPlayed: Record<string, number> = {};

  setMuted(muted: boolean): void {
    this.muted = muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  unlock(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
    // Create shared white noise buffer for explosions, flames, hits
    const length = Math.floor(this.ctx.sampleRate * 0.5);
    const buf = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
  }

  private canPlay(key: string, minGapMs: number): boolean {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return false;
    const now = performance.now();
    if (this.lastPlayed[key] && now - this.lastPlayed[key] < minGapMs) return false;
    this.lastPlayed[key] = now;
    return true;
  }

  private tone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0
  ): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), t + duration);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(volume, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  private noise(duration: number, filterFreq: number, volume: number, type: BiquadFilterType = 'bandpass', delay = 0): void {
    if (!this.ctx || !this.noiseBuffer) return;
    const t = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(filterFreq, t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(80, filterFreq * 0.35), t + duration);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(volume, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(t);
    src.stop(t + duration + 0.02);
  }

  playDeploy(): void {
    if (!this.canPlay('deploy', 60)) return;
    this.tone(360, 620, 0.09, 'triangle', 0.14);
    this.tone(520, 760, 0.08, 'sine', 0.08, 0.04);
  }

  playHit(heavy = false): void {
    if (!this.canPlay(heavy ? 'hit_heavy' : 'hit', heavy ? 80 : 65)) return;
    if (heavy) {
      this.tone(140, 48, 0.2, 'sawtooth', 0.18);
      this.noise(0.18, 650, 0.22, 'lowpass');
    } else {
      this.tone(240 + Math.random() * 60, 95, 0.08, 'triangle', 0.11);
      this.noise(0.055, 1600, 0.08, 'bandpass');
    }
  }

  playShoot(): void {
    if (!this.canPlay('shoot', 75)) return;
    this.tone(680, 140, 0.08, 'square', 0.07);
    this.noise(0.06, 2200, 0.09, 'highpass');
  }

  playFlame(): void {
    if (!this.canPlay('flame', 140)) return;
    this.noise(0.18, 900, 0.11, 'bandpass');
  }

  playExplosion(): void {
    if (!this.canPlay('explosion', 90)) return;
    this.tone(110, 32, 0.34, 'sine', 0.24);
    this.noise(0.32, 420, 0.26, 'lowpass');
  }

  playAcid(): void {
    if (!this.canPlay('acid', 120)) return;
    this.tone(420, 190, 0.13, 'sine', 0.09);
  }

  playKnockback(): void {
    if (!this.canPlay('kb', 90)) return;
    this.tone(280, 560, 0.11, 'triangle', 0.12);
    this.tone(420, 210, 0.14, 'sine', 0.08, 0.05);
  }

  playZombieDie(): void {
    if (!this.canPlay('zdie', 90)) return;
    this.tone(190, 90, 0.14, 'sawtooth', 0.07);
    this.tone(720, 960, 0.08, 'sine', 0.06, 0.05);
  }

  playZombieTurn(): void {
    if (!this.canPlay('zturn', 110)) return;
    this.tone(140, 260, 0.22, 'sawtooth', 0.09, 0);
    this.tone(210, 120, 0.26, 'triangle', 0.1, 0.08);
    this.noise(0.18, 520, 0.1, 'bandpass', 0.02);
  }

  playMeatEat(): void {
    if (!this.canPlay('meateat', 100)) return;
    this.tone(160, 340, 0.16, 'sawtooth', 0.11, 0);
    this.tone(280, 480, 0.18, 'triangle', 0.1, 0.06);
  }

  playPoison(): void {
    if (!this.canPlay('poison', 110)) return;
    this.tone(520, 180, 0.16, 'sine', 0.09, 0);
    this.noise(0.14, 1400, 0.08, 'highpass');
  }

  playKnightCharge(): void {
    if (!this.canPlay('knightcharge', 180)) return;
    this.tone(180, 68, 0.3, 'sawtooth', 0.18, 0);
    this.tone(420, 160, 0.22, 'square', 0.08, 0.02);
    this.noise(0.24, 980, 0.2, 'bandpass');
  }

  playBatCrack(): void {
    if (!this.canPlay('batcrack', 70)) return;
    this.tone(620, 210, 0.09, 'triangle', 0.16, 0);
    this.noise(0.06, 2600, 0.18, 'bandpass');
  }

  playCannonFire(): void {
    if (!this.canPlay('cannon', 250)) return;
    this.tone(860, 90, 0.52, 'sawtooth', 0.2);
    this.tone(160, 42, 0.65, 'sine', 0.28);
    this.noise(0.45, 1100, 0.24, 'bandpass');
  }

  playUpgrade(): void {
    if (!this.canPlay('upgrade', 80)) return;
    this.tone(440, 554, 0.1, 'triangle', 0.13, 0);
    this.tone(554, 659, 0.1, 'triangle', 0.13, 0.07);
    this.tone(659, 880, 0.16, 'triangle', 0.14, 0.14);
  }

  playBossHorn(): void {
    if (!this.canPlay('boss', 500)) return;
    this.tone(110, 102, 0.75, 'sawtooth', 0.16, 0);
    this.tone(165, 150, 0.75, 'sawtooth', 0.11, 0.04);
    this.noise(0.55, 320, 0.18, 'lowpass');
  }

  playBossRevive(): void {
    if (!this.canPlay('bossrevive', 300)) return;
    this.tone(95, 220, 0.55, 'sawtooth', 0.18, 0);
    this.tone(142, 330, 0.62, 'triangle', 0.14, 0.12);
    this.noise(0.45, 580, 0.2, 'bandpass', 0.05);
  }

  playAxeCleave(): void {
    if (!this.canPlay('axecleave', 220)) return;
    this.tone(240, 52, 0.38, 'sawtooth', 0.24, 0);
    this.tone(120, 36, 0.48, 'sine', 0.28, 0.02);
    this.noise(0.32, 860, 0.26, 'lowpass');
  }

  playBaseHit(): void {
    if (!this.canPlay('basehit', 140)) return;
    this.tone(130, 52, 0.16, 'square', 0.11);
    this.noise(0.12, 500, 0.12, 'lowpass');
  }

  playVictory(): void {
    if (!this.canPlay('victory', 500)) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      this.tone(f, f * 1.01, 0.24, 'triangle', 0.15, idx * 0.1);
    });
  }

  playDefeat(): void {
    if (!this.canPlay('defeat', 500)) return;
    const notes = [392, 349.23, 311.13, 261.63];
    notes.forEach((f, idx) => {
      this.tone(f, f * 0.96, 0.28, 'sawtooth', 0.1, idx * 0.13);
    });
  }
}

export const soundEngine = new SoundEngine();
