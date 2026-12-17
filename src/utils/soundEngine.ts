import type { DisasterId } from '../../shared/types.ts';
import {
  type MusicTrackId,
  type SoundSettings,
  computeEffectiveGains,
  loadSoundSettings,
  normalizeSoundSettings,
  saveSoundSettings,
} from './audioPreferences.ts';

export type ChefReactionSound =
  | 'happy'
  | 'confused'
  | 'shocked'
  | 'laugh'
  | 'disappointed'
  | 'victory';

export interface SoundReactionBadge {
  id: number;
  label: string;
  accentHex: string;
  at: number;
}

export interface AudioSnapshot {
  settings: SoundSettings;
  unlocked: boolean;
  musicPlaying: boolean;
  currentTrack: MusicTrackId;
  lastReaction: SoundReactionBadge | null;
}

interface MusicStep {
  melody?: number;
  bass?: number;
  harmony?: number;
  hat?: boolean;
  wave?: OscillatorType;
}

interface MusicArrangement {
  stepMs: number;
  wave: OscillatorType;
  bassWave: OscillatorType;
  melodyVol: number;
  bassVol: number;
  steps: MusicStep[];
}

// Note frequency helper
const N = {
  G2: 98.0,
  A2: 110.0,
  Bb2: 116.54,
  C3: 130.81,
  D3: 146.83,
  Eb3: 155.56,
  E3: 164.81,
  F3: 174.61,
  G3: 196.0,
  Ab3: 207.65,
  A3: 220.0,
  B3: 246.94,
  C4: 261.63,
  Cs4: 277.18,
  D4: 293.66,
  Eb4: 311.13,
  E4: 329.63,
  F4: 349.23,
  Fs4: 369.99,
  G4: 392.0,
  Ab4: 415.3,
  A4: 440.0,
  Bb4: 466.16,
  B4: 493.88,
  C5: 523.25,
  Cs5: 554.37,
  D5: 587.33,
  Eb5: 622.25,
  E5: 659.25,
  F5: 698.46,
  Fs5: 739.99,
  G5: 783.99,
  Ab5: 830.61,
  A5: 880.0,
  B5: 987.77,
  C6: 1046.5,
};

const MUSIC_ARRANGEMENTS: Record<Exclude<MusicTrackId, null>, MusicArrangement> = {
  // 1. Cozy bouncy cafe marimba loop
  landing: {
    stepMs: 250,
    wave: 'sine',
    bassWave: 'triangle',
    melodyVol: 0.11,
    bassVol: 0.08,
    steps: [
      { melody: N.E5, bass: N.C3, harmony: N.G4 },
      { melody: N.G5 },
      { melody: N.E5, bass: N.G3, hat: true },
      { melody: N.C5, harmony: N.E4 },
      { melody: N.D5, bass: N.F3, harmony: N.A4 },
      { melody: N.F5 },
      { melody: N.E5, bass: N.C3, hat: true },
      { melody: N.D5 },
      { melody: N.E5, bass: N.A3, harmony: N.C5 },
      { melody: N.G5 },
      { melody: N.A5, bass: N.E3, hat: true },
      { melody: N.G5 },
      { melody: N.F5, bass: N.D3, harmony: N.A4 },
      { melody: N.E5 },
      { melody: N.D5, bass: N.G3, hat: true },
      { melody: N.C5 },
    ],
  },
  // 2. Cheerful party waiting room groove
  lobby: {
    stepMs: 230,
    wave: 'triangle',
    bassWave: 'sine',
    melodyVol: 0.095,
    bassVol: 0.085,
    steps: [
      { melody: N.G4, bass: N.G3, harmony: N.D4 },
      { melody: N.B4 },
      { melody: N.D5, bass: N.D3, hat: true },
      { melody: N.B4 },
      { melody: N.C5, bass: N.C3, harmony: N.E4 },
      { melody: N.E5 },
      { melody: N.D5, bass: N.G3, hat: true },
      {},
      { melody: N.A4, bass: N.D3, harmony: N.Fs4 },
      { melody: N.C5 },
      { melody: N.B4, bass: N.G3, hat: true },
      { melody: N.A4 },
      { melody: N.G4, bass: N.D3, harmony: N.B3 },
      { melody: N.A4 },
      { melody: N.B4, bass: N.G3, hat: true },
      { melody: N.D5 },
    ],
  },
  // 3. Energetic upbeat kitchen cooking round
  cooking: {
    stepMs: 185,
    wave: 'triangle',
    bassWave: 'triangle',
    melodyVol: 0.1,
    bassVol: 0.09,
    steps: [
      { melody: N.F4, bass: N.F3, harmony: N.C5 },
      { melody: N.A4, hat: true },
      { melody: N.C5, bass: N.C3 },
      { melody: N.D5, hat: true },
      { melody: N.C5, bass: N.F3, harmony: N.A4 },
      { melody: N.A4, hat: true },
      { melody: N.G4, bass: N.C3 },
      { melody: N.A4, hat: true },
      { melody: N.Bb4, bass: N.Bb2, harmony: N.D5 },
      { melody: N.D5, hat: true },
      { melody: N.C5, bass: N.F3 },
      { melody: N.Bb4, hat: true },
      { melody: N.A4, bass: N.C3, harmony: N.E5 },
      { melody: N.G4, hat: true },
      { melody: N.F4, bass: N.C3 },
      { melody: N.C5, hat: true },
    ],
  },
  // 4. Cartoon kitchen chaos mischief motif
  chaos: {
    stepMs: 155,
    wave: 'sawtooth',
    bassWave: 'triangle',
    melodyVol: 0.07,
    bassVol: 0.095,
    steps: [
      { melody: N.D5, bass: N.D3, hat: true },
      { melody: N.Eb5 },
      { melody: N.D5, bass: N.A2, hat: true },
      { melody: N.B4 },
      { melody: N.C5, bass: N.D3, hat: true },
      { melody: N.A4 },
      { melody: N.Bb4, bass: N.A2, hat: true },
      { melody: N.Fs4 },
      { melody: N.G4, bass: N.G2, hat: true },
      { melody: N.Bb4 },
      { melody: N.D5, bass: N.D3, hat: true },
      { melody: N.F5 },
      { melody: N.E5, bass: N.A2, hat: true },
      { melody: N.Eb5 },
      { melody: N.D5, bass: N.A2, hat: true },
      { melody: N.A4 },
    ],
  },
  // 5. Fast final countdown scramble
  final_countdown: {
    stepMs: 145,
    wave: 'square',
    bassWave: 'triangle',
    melodyVol: 0.065,
    bassVol: 0.095,
    steps: [
      { melody: N.A4, bass: N.A2, hat: true },
      { melody: N.C5, hat: true },
      { melody: N.E5, bass: N.E3, hat: true },
      { melody: N.A5, hat: true },
      { melody: N.G5, bass: N.G2, hat: true },
      { melody: N.E5, hat: true },
      { melody: N.D5, bass: N.D3, hat: true },
      { melody: N.E5, hat: true },
      { melody: N.F5, bass: N.F3, hat: true },
      { melody: N.E5, hat: true },
      { melody: N.D5, bass: N.G2, hat: true },
      { melody: N.C5, hat: true },
      { melody: N.E5, bass: N.E3, hat: true },
      { melody: N.Fs5, hat: true },
      { melody: N.Ab5, bass: N.E3, hat: true },
      { melody: N.A5, hat: true },
    ],
  },
  // 6. Celebration podium fanfare groove
  celebration: {
    stepMs: 210,
    wave: 'triangle',
    bassWave: 'sine',
    melodyVol: 0.11,
    bassVol: 0.09,
    steps: [
      { melody: N.C5, bass: N.C3, harmony: N.E4, hat: true },
      { melody: N.E5 },
      { melody: N.G5, bass: N.G3, harmony: N.C5, hat: true },
      { melody: N.C6 },
      { melody: N.A5, bass: N.F3, harmony: N.C5, hat: true },
      { melody: N.G5 },
      { melody: N.E5, bass: N.G3, hat: true },
      { melody: N.C5 },
      { melody: N.F5, bass: N.F3, harmony: N.A4, hat: true },
      { melody: N.G5 },
      { melody: N.A5, bass: N.D3, hat: true },
      { melody: N.B5 },
      { melody: N.C6, bass: N.G3, harmony: N.G4, hat: true },
      { melody: N.G5 },
      { melody: N.E5, bass: N.C3, hat: true },
      { melody: N.C5 },
    ],
  },
};

type Listener = (snapshot: AudioSnapshot) => void;

class KitchenSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private settings: SoundSettings = loadSoundSettings();
  private desiredTrack: MusicTrackId = 'landing';
  private activeTrack: MusicTrackId = null;
  private stepIdx: number = 0;
  private nextStepAt: number = 0;
  private schedulerTimer: ReturnType<typeof setInterval> | null = null;
  private unlockInstalled: boolean = false;
  private unlockCleanup: (() => void) | null = null;
  private unlocked: boolean = false;
  private lastReaction: SoundReactionBadge | null = null;
  private reactionCounter: number = 0;
  private reactionTimer: ReturnType<typeof setTimeout> | null = null;
  private listeners: Set<Listener> = new Set();

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getSnapshot(): AudioSnapshot {
    const gains = computeEffectiveGains(this.settings);
    const musicPlaying = Boolean(
      this.unlocked &&
        this.desiredTrack !== null &&
        gains.masterGain > 0 &&
        gains.musicGain > 0
    );
    return {
      settings: { ...this.settings },
      unlocked: this.unlocked,
      musicPlaying,
      currentTrack: this.desiredTrack,
      lastReaction: this.lastReaction,
    };
  }

  private emit() {
    const snap = this.getSnapshot();
    this.listeners.forEach((fn) => fn(snap));
  }

  private emitReaction(label: string, accentHex: string) {
    if (this.settings.muted || !this.settings.sfxEnabled) return;
    this.reactionCounter += 1;
    this.lastReaction = {
      id: this.reactionCounter,
      label,
      accentHex,
      at: Date.now(),
    };
    if (this.reactionTimer) clearTimeout(this.reactionTimer);
    this.reactionTimer = setTimeout(() => {
      this.lastReaction = null;
      this.emit();
    }, 1500);
    this.emit();
  }

  public getSettings(): SoundSettings {
    return { ...this.settings };
  }

  public isMuted(): boolean {
    return this.settings.muted;
  }

  public updateSettings(partial: Partial<SoundSettings>): SoundSettings {
    this.settings = saveSoundSettings(
      normalizeSoundSettings({ ...this.settings, ...partial })
    );
    this.applyGainValues(0.08);
    this.syncSchedulerState();
    this.emit();
    return this.getSettings();
  }

  public toggleMute(): boolean {
    const next = this.updateSettings({ muted: !this.settings.muted });
    return next.muted;
  }

  public setMuted(muted: boolean): boolean {
    return this.updateSettings({ muted }).muted;
  }

  public setMusicEnabled(musicEnabled: boolean): void {
    this.updateSettings({ musicEnabled });
  }

  public setSfxEnabled(sfxEnabled: boolean): void {
    this.updateSettings({ sfxEnabled });
  }

  public setMasterVolume(masterVolume: number): void {
    this.updateSettings({ masterVolume });
  }

  public setMusicVolume(musicVolume: number): void {
    this.updateSettings({ musicVolume });
  }

  public setSfxVolume(sfxVolume: number): void {
    this.updateSettings({ sfxVolume });
  }

  private ensureContext(allowCreate: boolean): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx && allowCreate) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.applyGainValues(0);
    }

    if (!this.ctx) return null;

    if (this.ctx.state === 'running') {
      if (!this.unlocked) {
        this.unlocked = true;
      }
    } else if (allowCreate && this.ctx.state === 'suspended') {
      this.ctx
        .resume()
        .then(() => {
          this.unlocked = true;
          this.syncSchedulerState();
          this.emit();
        })
        .catch(() => {});
    }

    return this.ctx;
  }

  private applyGainValues(fadeSeconds: number = 0.1) {
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.sfxGain) return;
    const { masterGain, musicGain, sfxGain } = computeEffectiveGains(this.settings);
    const now = this.ctx.currentTime;
    const targetTime = fadeSeconds > 0 ? now + fadeSeconds : now;

    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
    this.masterGain.gain.linearRampToValueAtTime(masterGain, targetTime);

    this.musicGain.gain.cancelScheduledValues(now);
    this.musicGain.gain.setValueAtTime(this.musicGain.gain.value, now);
    this.musicGain.gain.linearRampToValueAtTime(musicGain, targetTime);

    this.sfxGain.gain.cancelScheduledValues(now);
    this.sfxGain.gain.setValueAtTime(this.sfxGain.gain.value, now);
    this.sfxGain.gain.linearRampToValueAtTime(sfxGain, targetTime);
  }

  public installAutoplayUnlock(): () => void {
    if (typeof window === 'undefined') return () => {};
    if (this.unlockInstalled && this.unlockCleanup) {
      return this.unlockCleanup;
    }
    this.unlockInstalled = true;

    const handleGesture = () => {
      this.unlockAudio();
    };

    window.addEventListener('pointerdown', handleGesture, { capture: true, passive: true });
    window.addEventListener('keydown', handleGesture, { capture: true, passive: true });
    window.addEventListener('touchstart', handleGesture, { capture: true, passive: true });

    this.unlockCleanup = () => {
      window.removeEventListener('pointerdown', handleGesture, true);
      window.removeEventListener('keydown', handleGesture, true);
      window.removeEventListener('touchstart', handleGesture, true);
      this.unlockInstalled = false;
      this.unlockCleanup = null;
    };
    return this.unlockCleanup;
  }

  public unlockAudio(): boolean {
    const ctx = this.ensureContext(true);
    if (!ctx) return false;
    if (ctx.state === 'suspended') {
      ctx
        .resume()
        .then(() => {
          this.unlocked = true;
          this.applyGainValues(0.15);
          this.syncSchedulerState();
          this.emit();
        })
        .catch(() => {});
    } else if (ctx.state === 'running') {
      const wasUnlocked = this.unlocked;
      this.unlocked = true;
      this.applyGainValues(0.12);
      this.syncSchedulerState();
      if (!wasUnlocked) this.emit();
    }
    return this.unlocked;
  }

  public setMusicTrack(track: MusicTrackId): void {
    if (this.desiredTrack === track) return;
    this.desiredTrack = track;
    if (this.ctx && this.musicGain) {
      const now = this.ctx.currentTime;
      const { musicGain } = computeEffectiveGains(this.settings);
      // Gentle crossfade dip when switching tracks
      this.musicGain.gain.cancelScheduledValues(now);
      this.musicGain.gain.setValueAtTime(this.musicGain.gain.value, now);
      this.musicGain.gain.linearRampToValueAtTime(musicGain * 0.25, now + 0.08);
      this.musicGain.gain.linearRampToValueAtTime(musicGain, now + 0.26);
    }
    this.stepIdx = 0;
    this.syncSchedulerState();
    this.emit();
  }

  public stopMusic(): void {
    this.desiredTrack = null;
    this.activeTrack = null;
    if (this.schedulerTimer) {
      clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
    if (this.ctx && this.musicGain) {
      const now = this.ctx.currentTime;
      this.musicGain.gain.cancelScheduledValues(now);
      this.musicGain.gain.setValueAtTime(this.musicGain.gain.value, now);
      this.musicGain.gain.linearRampToValueAtTime(0, now + 0.14);
    }
    this.emit();
  }

  public dispose(): void {
    this.stopMusic();
    if (this.reactionTimer) {
      clearTimeout(this.reactionTimer);
      this.reactionTimer = null;
    }
    if (this.unlockCleanup) {
      this.unlockCleanup();
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
      this.masterGain = null;
      this.musicGain = null;
      this.sfxGain = null;
      this.noiseBuffer = null;
    }
    this.unlocked = false;
    this.emit();
  }

  private syncSchedulerState(): void {
    const gains = computeEffectiveGains(this.settings);
    const shouldPlay =
      this.unlocked &&
      this.desiredTrack !== null &&
      gains.masterGain > 0 &&
      gains.musicGain > 0 &&
      this.ctx !== null &&
      this.ctx.state === 'running';

    if (!shouldPlay) {
      if (this.schedulerTimer) {
        clearInterval(this.schedulerTimer);
        this.schedulerTimer = null;
      }
      this.activeTrack = null;
      return;
    }

    if (this.activeTrack !== this.desiredTrack || !this.schedulerTimer) {
      this.activeTrack = this.desiredTrack;
      if (this.ctx) {
        this.nextStepAt = Math.max(this.nextStepAt, this.ctx.currentTime + 0.04);
      }
      if (!this.schedulerTimer) {
        this.schedulerTimer = setInterval(() => this.pumpMusicScheduler(), 70);
      }
      this.pumpMusicScheduler();
    }
  }

  private pumpMusicScheduler(): void {
    if (!this.ctx || !this.musicGain || !this.activeTrack) return;
    if (this.ctx.state !== 'running') return;
    const arrangement = MUSIC_ARRANGEMENTS[this.activeTrack];
    if (!arrangement) return;

    const stepSec = arrangement.stepMs / 1000;
    const lookahead = this.ctx.currentTime + 0.2;

    if (this.nextStepAt < this.ctx.currentTime - 0.5) {
      this.nextStepAt = this.ctx.currentTime + 0.02;
    }

    while (this.nextStepAt < lookahead) {
      const step = arrangement.steps[this.stepIdx % arrangement.steps.length];
      this.scheduleMusicStep(step, arrangement, this.nextStepAt, stepSec);
      this.nextStepAt += stepSec;
      this.stepIdx = (this.stepIdx + 1) % arrangement.steps.length;
    }
  }

  private scheduleMusicStep(
    step: MusicStep,
    arrangement: MusicArrangement,
    when: number,
    stepSec: number
  ): void {
    if (!this.ctx || !this.musicGain) return;

    if (step.melody) {
      this.scheduleBusTone(
        this.musicGain,
        step.melody,
        stepSec * 0.85,
        step.wave ?? arrangement.wave,
        arrangement.melodyVol,
        when
      );
    }
    if (step.harmony) {
      this.scheduleBusTone(
        this.musicGain,
        step.harmony,
        stepSec * 0.72,
        'sine',
        arrangement.melodyVol * 0.5,
        when
      );
    }
    if (step.bass) {
      this.scheduleBusTone(
        this.musicGain,
        step.bass,
        stepSec * 0.92,
        arrangement.bassWave,
        arrangement.bassVol,
        when
      );
    }
    if (step.hat) {
      this.scheduleNoiseBurst(this.musicGain, 0.032, 0.028, when, 3400);
    }
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const len = Math.floor(ctx.sampleRate * 0.6);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  private scheduleBusTone(
    bus: GainNode,
    freq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    when: number,
    endFreq?: number
  ) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, when);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), when + duration);
    }

    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), when + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);

    osc.connect(gain);
    gain.connect(bus);
    osc.start(when);
    osc.stop(when + duration + 0.025);
  }

  private scheduleNoiseBurst(
    bus: GainNode,
    duration: number,
    volume: number,
    when: number,
    highpassFreq: number = 1800
  ) {
    if (!this.ctx) return;
    const source = this.ctx.createBufferSource();
    source.buffer = this.getNoiseBuffer(this.ctx);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(highpassFreq, when);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), when + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(bus);
    source.start(when);
    source.stop(when + duration + 0.02);
  }

  private canPlaySfx(): boolean {
    if (this.settings.muted || !this.settings.sfxEnabled) return false;
    return this.settings.masterVolume > 0 && this.settings.sfxVolume > 0;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume: number = 0.14,
    delay: number = 0,
    endFreq?: number
  ) {
    if (!this.canPlaySfx()) return;
    const ctx = this.ensureContext(true);
    if (!ctx || !this.sfxGain) return;
    const start = ctx.currentTime + delay;
    this.scheduleBusTone(this.sfxGain, freq, duration, type, volume, start, endFreq);
  }

  private noise(duration: number, volume: number = 0.09, delay: number = 0, highpass = 1800) {
    if (!this.canPlaySfx()) return;
    const ctx = this.ensureContext(true);
    if (!ctx || !this.sfxGain) return;
    const start = ctx.currentTime + delay;
    this.scheduleNoiseBurst(this.sfxGain, duration, volume, start, highpass);
  }

  /* ===================== BASIC & COOKING SFX ===================== */

  public playPreviewChime() {
    this.tone(523.25, 0.09, 'triangle', 0.14, 0);
    this.tone(659.25, 0.11, 'triangle', 0.14, 0.07);
    this.tone(1046.5, 0.22, 'sine', 0.14, 0.14);
    this.emitReaction('Sound Check!', '#FF4D7D');
  }

  public playPop() {
    this.tone(420, 0.085, 'sine', 0.14, 0, 760);
  }

  public playPlaceIngredient() {
    // Crisp wooden board thud + bubbly pop
    this.tone(190, 0.055, 'triangle', 0.15, 0, 120);
    this.tone(520, 0.08, 'sine', 0.12, 0.025, 820);
  }

  public playRemove() {
    this.tone(480, 0.09, 'triangle', 0.11, 0, 220);
  }

  public playPour() {
    // Liquid pour + 3 descending/ascending bubbles
    this.noise(0.22, 0.07, 0, 1200);
    this.tone(360, 0.06, 'sine', 0.1, 0.02, 540);
    this.tone(440, 0.06, 'sine', 0.1, 0.09, 680);
    this.tone(520, 0.07, 'sine', 0.11, 0.16, 780);
  }

  public playBoil() {
    // Simmering pot bubbles
    this.noise(0.18, 0.05, 0, 900);
    this.tone(290, 0.05, 'sine', 0.1, 0.01, 520);
    this.tone(380, 0.055, 'sine', 0.11, 0.07, 660);
    this.tone(460, 0.06, 'sine', 0.1, 0.14, 740);
  }

  public playChop() {
    // Crisp wooden knife chop
    this.tone(260, 0.045, 'square', 0.1, 0, 95);
    this.noise(0.04, 0.08, 0.01, 2400);
    this.tone(720, 0.06, 'triangle', 0.08, 0.03, 520);
  }

  public playMix() {
    this.tone(340, 0.075, 'sine', 0.11, 0, 580);
    this.noise(0.05, 0.04, 0.01, 1400);
  }

  public playSizzle() {
    // Hot pan sizzle + golden sear chime
    this.noise(0.26, 0.11, 0, 2600);
    this.tone(620, 0.1, 'triangle', 0.11, 0.02, 920);
    this.tone(940, 0.12, 'sine', 0.09, 0.08, 1180);
  }

  public playBell() {
    this.tone(1046.5, 0.3, 'sine', 0.15, 0);
    this.tone(1567.98, 0.28, 'sine', 0.1, 0.05);
  }

  public playRecipeComplete() {
    this.playBell();
    this.tone(523.25, 0.11, 'triangle', 0.14, 0.04);
    this.tone(659.25, 0.11, 'triangle', 0.14, 0.11);
    this.tone(783.99, 0.15, 'triangle', 0.15, 0.18);
    this.tone(1046.5, 0.28, 'sine', 0.14, 0.25);
    this.emitReaction('Dish Ready!', '#159A73');
  }

  public playSubmit() {
    this.tone(523.25, 0.11, 'triangle', 0.13, 0);
    this.tone(659.25, 0.11, 'triangle', 0.13, 0.07);
    this.tone(783.99, 0.16, 'triangle', 0.15, 0.14);
    this.tone(1046.5, 0.24, 'sine', 0.12, 0.21);
  }

  public playMistake() {
    this.tone(360, 0.12, 'sawtooth', 0.075, 0, 190);
    this.tone(250, 0.16, 'triangle', 0.1, 0.09, 130);
    this.emitReaction('Oops!', '#D97706');
  }

  public playOops() {
    this.playMistake();
  }

  public playError() {
    this.tone(240, 0.14, 'sawtooth', 0.08, 0, 165);
  }

  /* ===================== DISASTER / CHAOS SFX ===================== */

  public playDisasterAlert(disasterId?: DisasterId) {
    if (disasterId) {
      this.playDisasterTheme(disasterId);
      return;
    }
    this.tone(540, 0.13, 'sawtooth', 0.08, 0, 320);
    this.tone(580, 0.13, 'sawtooth', 0.08, 0.15, 300);
    this.tone(660, 0.18, 'square', 0.06, 0.3, 260);
    this.emitReaction('Kitchen Chaos!', '#E11D48');
  }

  public playDisasterTheme(disasterId: DisasterId) {
    switch (disasterId) {
      case 'STOVE_FIRE':
        // Cartoon fire alarm + crackling whoosh
        this.noise(0.28, 0.12, 0, 1400);
        this.tone(680, 0.12, 'square', 0.07, 0, 520);
        this.tone(680, 0.12, 'square', 0.07, 0.15, 520);
        this.emitReaction('Stove Fire!', '#FF4D7D');
        break;
      case 'HUNGRY_PIGEON':
        // Wing flaps + comical coo-whistle
        this.noise(0.06, 0.09, 0, 1600);
        this.noise(0.06, 0.09, 0.08, 1600);
        this.tone(920, 0.09, 'sine', 0.13, 0.14, 1180);
        this.tone(780, 0.12, 'sine', 0.12, 0.24, 620);
        this.emitReaction('Sneaky Pigeon!', '#159A73');
        break;
      case 'TOMATO_ATTACK':
        // Incoming whistle + bouncy splat
        this.tone(860, 0.16, 'sine', 0.11, 0, 320);
        this.noise(0.11, 0.11, 0.15, 900);
        this.tone(190, 0.09, 'triangle', 0.14, 0.15, 110);
        this.emitReaction('Tomato Barrage!', '#E11D48');
        break;
      case 'BUTTER_SLIP':
        // Cartoon slide whistle slip!
        this.tone(940, 0.22, 'sine', 0.13, 0, 220);
        this.tone(240, 0.12, 'triangle', 0.12, 0.21, 410);
        this.emitReaction('Slippery Butter!', '#D97706');
        break;
      case 'BLENDER_EXPLOSION':
        // Accelerating blender whirr + pop
        this.tone(180, 0.24, 'sawtooth', 0.075, 0, 640);
        this.tone(760, 0.08, 'triangle', 0.12, 0.23, 320);
        this.emitReaction('Turbo Blender!', '#7C4DFF');
        break;
      case 'POWER_OUTAGE':
        // Heavy breaker clack + descending power-down hum
        this.tone(140, 0.06, 'square', 0.1, 0, 75);
        this.tone(540, 0.34, 'triangle', 0.12, 0.05, 85);
        this.emitReaction('Lights Out!', '#475569');
        break;
    }
  }

  public playExtinguishSpray() {
    this.noise(0.14, 0.11, 0, 2200);
    this.tone(420, 0.07, 'sine', 0.09, 0.02, 620);
  }

  public playPigeonFlap() {
    this.noise(0.065, 0.09, 0, 1500);
    this.tone(680, 0.07, 'sine', 0.1, 0.03, 940);
  }

  public playTomatoSplat() {
    this.noise(0.12, 0.12, 0, 800);
    this.tone(210, 0.1, 'triangle', 0.13, 0, 95);
  }

  public playButterWobble() {
    this.tone(360, 0.08, 'sine', 0.1, 0, 520);
  }

  public playBlenderWhir() {
    this.tone(280, 0.12, 'sawtooth', 0.06, 0, 460);
  }

  public playPowerZap() {
    this.tone(620, 0.06, 'triangle', 0.11, 0, 960);
    this.tone(980, 0.09, 'sine', 0.1, 0.05, 1280);
  }

  public playDisasterFix() {
    this.tone(587.33, 0.1, 'sine', 0.14, 0);
    this.tone(880, 0.18, 'sine', 0.14, 0.08);
    this.emitReaction('Crisis Saved!', '#159A73');
  }

  /* ===================== CHEF REACTION VOICES ===================== */

  public playChefReaction(reaction: ChefReactionSound) {
    switch (reaction) {
      case 'happy':
        // Bright bouncy "Whee!" chime
        this.tone(587.33, 0.08, 'sine', 0.12, 0, 740);
        this.tone(880, 0.14, 'triangle', 0.12, 0.07, 1046.5);
        break;
      case 'laugh':
        // Playful 3-syllable giggle bounce
        this.tone(620, 0.065, 'sine', 0.11, 0, 780);
        this.tone(680, 0.065, 'sine', 0.11, 0.085, 840);
        this.tone(740, 0.08, 'sine', 0.11, 0.17, 940);
        break;
      case 'confused':
        // Questioning upward-then-wobble "Huh?"
        this.tone(360, 0.09, 'triangle', 0.11, 0, 520);
        this.tone(480, 0.11, 'sine', 0.1, 0.09, 410);
        break;
      case 'shocked':
        // Cartoon gasp jump!
        this.tone(420, 0.07, 'sine', 0.11, 0, 980);
        this.tone(980, 0.08, 'triangle', 0.09, 0.065, 1180);
        break;
      case 'disappointed':
        // Gentle comedic "Aww..."
        this.tone(420, 0.13, 'triangle', 0.11, 0, 290);
        this.tone(290, 0.19, 'sine', 0.1, 0.11, 210);
        break;
      case 'victory':
        // Triumphant chef cheer chord!
        this.tone(523.25, 0.09, 'triangle', 0.13, 0);
        this.tone(783.99, 0.11, 'triangle', 0.13, 0.06);
        this.tone(1046.5, 0.2, 'sine', 0.14, 0.12);
        this.tone(1318.51, 0.26, 'sine', 0.11, 0.18);
        break;
    }
  }

  /* ===================== TIMERS, PODIUM & SOCIAL SFX ===================== */

  public playTick() {
    this.tone(880, 0.045, 'triangle', 0.085, 0, 620);
  }

  public playFanfare() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.tone(n, 0.24, 'triangle', 0.13, i * 0.09);
    });
  }

  public playCountdownStep(step: number) {
    const freq = step === 3 ? 440 : step === 2 ? 554.37 : 659.25;
    this.tone(freq, 0.14, 'triangle', 0.12, 0, freq * 1.05);
  }

  public playBronzeReveal() {
    this.tone(392, 0.13, 'triangle', 0.11, 0);
    this.tone(349.23, 0.18, 'triangle', 0.1, 0.1, 293.66);
    this.playChefReaction('disappointed');
  }

  public playSilverReveal() {
    this.tone(523.25, 0.11, 'triangle', 0.12, 0);
    this.tone(659.25, 0.16, 'triangle', 0.13, 0.09);
    this.playChefReaction('happy');
  }

  public playVictoryFanfare() {
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    chord.forEach((n, i) => {
      this.tone(n, i === chord.length - 1 ? 0.42 : 0.18, 'triangle', 0.14, i * 0.08);
    });
    this.tone(1046.5, 0.45, 'sine', 0.1, 0.34);
    this.emitReaction('Winner!', '#D97706');
  }

  public playWardrobeTry() {
    this.tone(660, 0.07, 'sine', 0.1, 0, 880);
  }

  public playPurchase() {
    this.tone(659.25, 0.09, 'triangle', 0.12, 0);
    this.tone(880, 0.11, 'triangle', 0.12, 0.07);
    this.tone(1318.51, 0.2, 'sine', 0.12, 0.14);
    this.emitReaction('Unlocked!', '#7C4DFF');
  }

  public playRewardCoins() {
    this.tone(783.99, 0.09, 'sine', 0.12, 0);
    this.tone(1046.5, 0.16, 'sine', 0.12, 0.07);
  }

  public playEmote(emoteId: string) {
    if (emoteId === 'cry') {
      this.playChefReaction('disappointed');
    } else if (emoteId === 'facepalm') {
      this.playChefReaction('confused');
    } else if (emoteId === 'shocked') {
      this.playChefReaction('shocked');
    } else if (emoteId === 'laugh') {
      this.playChefReaction('laugh');
    } else if (emoteId === 'dance') {
      this.playChefReaction('victory');
    } else {
      this.playChefReaction('happy');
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
    this.playChefReaction('victory');
  }
}

export const soundEngine = new KitchenSoundEngine();
