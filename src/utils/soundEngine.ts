class KitchenSoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;

  constructor() {
    if (typeof window !== 'undefined') {
      this.muted = window.localStorage.getItem('kitchen_panic_muted') === '1';
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('kitchen_panic_muted', this.muted ? '1' : '0');
    }
    return this.muted;
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume: number = 0.12,
    delay: number = 0,
    endFreq?: number
  ) {
    const ctx = this.getContext();
    if (!ctx) return;

    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), start + duration);
    }

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  public playPop() {
    this.tone(420, 0.09, 'sine', 0.14, 0, 760);
  }

  public playRemove() {
    this.tone(480, 0.09, 'triangle', 0.1, 0, 240);
  }

  public playBell() {
    this.tone(1046.5, 0.32, 'sine', 0.14, 0);
    this.tone(1567.98, 0.28, 'sine', 0.09, 0.05);
  }

  public playSubmit() {
    this.tone(523.25, 0.12, 'triangle', 0.13, 0);
    this.tone(659.25, 0.12, 'triangle', 0.13, 0.07);
    this.tone(783.99, 0.18, 'triangle', 0.15, 0.14);
    this.tone(1046.5, 0.25, 'sine', 0.12, 0.21);
  }

  public playDisasterAlert() {
    this.tone(540, 0.14, 'sawtooth', 0.08, 0, 320);
    this.tone(580, 0.14, 'sawtooth', 0.08, 0.16, 300);
    this.tone(660, 0.18, 'square', 0.06, 0.32, 260);
  }

  public playDisasterFix() {
    this.tone(587.33, 0.1, 'sine', 0.13, 0);
    this.tone(880, 0.18, 'sine', 0.14, 0.08);
  }

  public playTick() {
    this.tone(880, 0.045, 'triangle', 0.08, 0, 620);
  }

  public playFanfare() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.tone(n, 0.24, 'triangle', 0.13, i * 0.09);
    });
  }

  public playError() {
    this.tone(240, 0.14, 'sawtooth', 0.07, 0, 170);
  }

  public playChop() {
    this.tone(320, 0.06, 'square', 0.09, 0, 110);
    this.tone(720, 0.07, 'triangle', 0.08, 0.03, 520);
  }

  public playMix() {
    this.tone(360, 0.08, 'sine', 0.1, 0, 560);
  }

  public playSizzle() {
    this.tone(620, 0.1, 'triangle', 0.11, 0, 920);
    this.tone(940, 0.12, 'sine', 0.09, 0.06, 1180);
  }

  public playOops() {
    this.tone(380, 0.12, 'triangle', 0.1, 0, 190);
    this.tone(260, 0.15, 'triangle', 0.09, 0.09, 150);
  }

  public playCountdownStep(step: number) {
    const freq = step === 3 ? 440 : step === 2 ? 554.37 : 659.25;
    this.tone(freq, 0.14, 'triangle', 0.12, 0, freq * 1.05);
  }

  public playBronzeReveal() {
    this.tone(392, 0.13, 'triangle', 0.11, 0);
    this.tone(349.23, 0.18, 'triangle', 0.1, 0.1, 293.66);
  }

  public playSilverReveal() {
    this.tone(523.25, 0.11, 'triangle', 0.12, 0);
    this.tone(659.25, 0.16, 'triangle', 0.13, 0.09);
  }

  public playVictoryFanfare() {
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    chord.forEach((n, i) => {
      this.tone(n, i === chord.length - 1 ? 0.42 : 0.18, 'triangle', 0.14, i * 0.08);
    });
    this.tone(1046.5, 0.45, 'sine', 0.1, 0.34);
  }

  public playWardrobeTry() {
    this.tone(660, 0.07, 'sine', 0.1, 0, 880);
  }

  public playPurchase() {
    this.tone(659.25, 0.09, 'triangle', 0.12, 0);
    this.tone(880, 0.11, 'triangle', 0.12, 0.07);
    this.tone(1318.51, 0.2, 'sine', 0.12, 0.14);
  }

  public playRewardCoins() {
    this.tone(783.99, 0.09, 'sine', 0.12, 0);
    this.tone(1046.5, 0.16, 'sine', 0.12, 0.07);
  }

  public playEmote(emoteId: string) {
    if (emoteId === 'cry' || emoteId === 'facepalm') {
      this.tone(360, 0.12, 'triangle', 0.09, 0, 220);
    } else if (emoteId === 'shocked') {
      this.tone(480, 0.14, 'sine', 0.1, 0, 920);
    } else if (emoteId === 'dance' || emoteId === 'laugh') {
      this.tone(587.33, 0.08, 'triangle', 0.1, 0);
      this.tone(880, 0.1, 'triangle', 0.1, 0.07);
    } else {
      this.tone(523.25, 0.08, 'sine', 0.1, 0, 783.99);
    }
  }

  public playReadyConfirm() {
    this.tone(587.33, 0.09, 'triangle', 0.12, 0);
    this.tone(880, 0.14, 'sine', 0.13, 0.06);
  }

  public playJoinCelebrate() {
    this.tone(523.25, 0.09, 'triangle', 0.11, 0);
    this.tone(659.25, 0.09, 'triangle', 0.11, 0.07);
    this.tone(783.99, 0.15, 'sine', 0.12, 0.14);
  }

  public playChatPop() {
    this.tone(620, 0.07, 'sine', 0.1, 0, 920);
  }

  public playCountdownGo() {
    this.tone(523.25, 0.1, 'triangle', 0.12, 0);
    this.tone(783.99, 0.12, 'triangle', 0.13, 0.07);
    this.tone(1046.5, 0.24, 'sine', 0.14, 0.14);
  }
}

export const soundEngine = new KitchenSoundEngine();
