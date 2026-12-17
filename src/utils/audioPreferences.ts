import type { PublicRoomState } from '../../shared/types.ts';

export const SOUND_SETTINGS_STORAGE_KEY = 'kitchen_panic_audio_settings_v1';
export const LEGACY_MUTED_STORAGE_KEY = 'kitchen_panic_muted';

export type MusicTrackId =
  | 'landing'
  | 'lobby'
  | 'cooking'
  | 'chaos'
  | 'final_countdown'
  | 'celebration'
  | null;

export interface SoundSettings {
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  muted: boolean;
  musicEnabled: boolean;
  sfxEnabled: boolean;
}

export const DEFAULT_SOUND_SETTINGS: SoundSettings = {
  masterVolume: 0.85,
  musicVolume: 0.55,
  sfxVolume: 0.9,
  muted: false,
  musicEnabled: true,
  sfxEnabled: true,
};

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function clampVolume(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(0, Math.min(1, Math.round(value * 100) / 100));
}

export function normalizeSoundSettings(
  raw: Partial<SoundSettings> | null | undefined,
  legacyMuted?: boolean
): SoundSettings {
  const input = raw ?? {};
  return {
    masterVolume: clampVolume(input.masterVolume, DEFAULT_SOUND_SETTINGS.masterVolume),
    musicVolume: clampVolume(input.musicVolume, DEFAULT_SOUND_SETTINGS.musicVolume),
    sfxVolume: clampVolume(input.sfxVolume, DEFAULT_SOUND_SETTINGS.sfxVolume),
    muted:
      typeof input.muted === 'boolean'
        ? input.muted
        : legacyMuted ?? DEFAULT_SOUND_SETTINGS.muted,
    musicEnabled:
      typeof input.musicEnabled === 'boolean'
        ? input.musicEnabled
        : DEFAULT_SOUND_SETTINGS.musicEnabled,
    sfxEnabled:
      typeof input.sfxEnabled === 'boolean'
        ? input.sfxEnabled
        : DEFAULT_SOUND_SETTINGS.sfxEnabled,
  };
}

export function loadSoundSettings(storage?: StorageLike | null): SoundSettings {
  const target =
    storage ??
    (typeof window !== 'undefined' && window.localStorage ? window.localStorage : null);
  if (!target) return { ...DEFAULT_SOUND_SETTINGS };

  let legacyMuted = false;
  try {
    legacyMuted = target.getItem(LEGACY_MUTED_STORAGE_KEY) === '1';
  } catch {
    legacyMuted = false;
  }

  try {
    const raw = target.getItem(SOUND_SETTINGS_STORAGE_KEY);
    if (!raw) {
      return normalizeSoundSettings(undefined, legacyMuted);
    }
    const parsed = JSON.parse(raw) as Partial<SoundSettings>;
    return normalizeSoundSettings(parsed, legacyMuted);
  } catch {
    return normalizeSoundSettings(undefined, legacyMuted);
  }
}

export function saveSoundSettings(
  settings: SoundSettings,
  storage?: StorageLike | null
): SoundSettings {
  const normalized = normalizeSoundSettings(settings);
  const target =
    storage ??
    (typeof window !== 'undefined' && window.localStorage ? window.localStorage : null);
  if (!target) return normalized;

  try {
    target.setItem(SOUND_SETTINGS_STORAGE_KEY, JSON.stringify(normalized));
    target.setItem(LEGACY_MUTED_STORAGE_KEY, normalized.muted ? '1' : '0');
  } catch {
    // Ignore storage quota / private mode failures gracefully
  }
  return normalized;
}

export function computeEffectiveGains(settings: SoundSettings): {
  masterGain: number;
  musicGain: number;
  sfxGain: number;
} {
  if (settings.muted) {
    return { masterGain: 0, musicGain: 0, sfxGain: 0 };
  }
  const masterGain = clampVolume(settings.masterVolume, DEFAULT_SOUND_SETTINGS.masterVolume);
  const musicGain = settings.musicEnabled
    ? clampVolume(settings.musicVolume, DEFAULT_SOUND_SETTINGS.musicVolume)
    : 0;
  const sfxGain = settings.sfxEnabled
    ? clampVolume(settings.sfxVolume, DEFAULT_SOUND_SETTINGS.sfxVolume)
    : 0;
  return { masterGain, musicGain, sfxGain };
}

/**
 * Pure screen/state -> music track resolver.
 * Never depends on DOM globals so both client and tests evaluate identically.
 */
export function resolveDesiredMusicTrack(input: {
  roomState: Pick<
    PublicRoomState,
    'phase' | 'activeDisaster' | 'disasterEnded'
  > | null;
  secondsLeft: number;
}): MusicTrackId {
  const { roomState, secondsLeft } = input;
  if (!roomState) {
    return 'landing';
  }
  if (roomState.phase === 'LOBBY') {
    return 'lobby';
  }
  if (roomState.phase === 'MATCH_RESULTS') {
    return 'celebration';
  }
  if (roomState.phase === 'COOKING') {
    if (roomState.activeDisaster && !roomState.disasterEnded) {
      return 'chaos';
    }
    if (secondsLeft > 0 && secondsLeft <= 8) {
      return 'final_countdown';
    }
    return 'cooking';
  }
  // ROUND_REVEAL and ROUND_RESULTS keep the upbeat kitchen energy going
  return 'cooking';
}

export const POUR_INGREDIENT_IDS = new Set<string>([
  'milk',
  'fresh_cream',
  'whipped_cream',
  'yogurt',
  'tomato_sauce',
  'cooking_oil',
  'ketchup',
  'soy_sauce',
  'chutney',
  'sambar',
  'maple_syrup',
  'honey',
  'chocolate_syrup',
  'dosa_batter',
  'idli_batter',
  'waffle_batter',
]);

export const BOIL_RECIPE_IDS = new Set<string>([
  'creamy_pasta',
  'hakka_noodles',
  'vegetable_biryani',
  'pav_bhaji',
  'idli',
]);

export const DRINK_RECIPE_IDS = new Set<string>([
  'strawberry_milkshake',
  'mango_smoothie',
  'fresh_lemonade',
  'cold_coffee',
]);

/**
 * Bounded event-sound deduplicator so WebSocket reconnects or repeated
 * room_state snapshots never replay past disasters, emotes, chats, or verdicts.
 */
export class EventSoundDeduper {
  private seenKeys: Set<string> = new Set();
  private order: string[] = [];
  private readonly maxEntries: number;

  constructor(maxEntries: number = 250) {
    this.maxEntries = maxEntries;
  }

  public has(key: string): boolean {
    return this.seenKeys.has(key);
  }

  public markSeen(key: string): void {
    if (this.seenKeys.has(key)) return;
    this.seenKeys.add(key);
    this.order.push(key);
    while (this.order.length > this.maxEntries) {
      const oldest = this.order.shift();
      if (oldest) this.seenKeys.delete(oldest);
    }
  }

  public shouldPlay(key: string): boolean {
    if (this.seenKeys.has(key)) return false;
    this.markSeen(key);
    return true;
  }

  /**
   * Hydrate deduper with all events already present in a reconnect snapshot
   * so returning mid-match/lobby never triggers a burst of old audio.
   */
  public seedFromRoomState(state: PublicRoomState): void {
    if (state.activeDisaster && state.disasterTriggeredAt) {
      this.markSeen(
        `disaster:${state.roundNumber}:${state.activeDisaster.id}:${state.disasterTriggeredAt}`
      );
    }
    for (const msg of state.lobbyChat) {
      this.markSeen(`chat:${msg.id}`);
    }
    for (const player of state.players) {
      if (player.activeEmote) {
        this.markSeen(`emote:${player.id}:${player.activeEmote.triggeredAt}`);
      }
      if (player.submitted) {
        this.markSeen(`submit:${state.roundNumber}:${player.id}`);
      }
      if (state.lobbyCountdownActive) {
        this.markSeen(`lobby_countdown:${state.lobbyCountdownEndsAt ?? 'active'}`);
      }
    }
    if (state.latestRoundSummary) {
      this.markSeen(`verdict:${state.latestRoundSummary.roundNumber}`);
    }
  }

  public reset(): void {
    this.seenKeys.clear();
    this.order = [];
  }
}
