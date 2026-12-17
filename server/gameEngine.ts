import crypto from 'node:crypto';
import {
  ALL_RECIPES,
  CHEF_CHARACTERS,
  CHEF_EMOTE_MAP,
  COOKING_ROUND_SECONDS,
  DEFAULT_EQUIPPED_COSMETICS,
  EMOTE_COOLDOWN_MS,
  EMOTE_DISPLAY_MS,
  INGREDIENT_MAP,
  INGREDIENTS,
  KITCHEN_DISASTERS,
  LOBBY_CHAT_BUBBLE_MS,
  LOBBY_CHAT_COOLDOWN_MS,
  LOBBY_CHAT_PRESET_MAP,
  LOBBY_COUNTDOWN_SECONDS,
  MAX_BOWL_SIZE,
  MAX_PLAYERS_PER_ROOM,
  MAX_SPECTATORS_PER_ROOM,
  RECIPES,
  ROUND_RESULTS_SECONDS,
  ROUND_REVEAL_SECONDS,
  SPECTATOR_REACTION_COOLDOWN_MS,
  SPECTATOR_REACTION_DISPLAY_MS,
  SPECTATOR_REACTION_MAP,
  STARTER_COSMETIC_IDS,
  TOTAL_ROUNDS,
  resolveActiveSeasonalEvent,
} from '../shared/catalog.ts';
import type {
  ActiveLobbyBubble,
  ActivePlayerEmote,
  ChallengeNotification,
  ChefEmoteId,
  ChefId,
  ChefMood,
  CompletedCookingAction,
  CookingActionQuality,
  CookingActionType,
  DisasterActionType,
  DisasterChallengeState,
  DisasterId,
  DisasterOutcome,
  EquippedCosmetics,
  FinalPlayerStanding,
  FunnyAward,
  KitchenDisaster,
  LobbyChatMessage,
  MatchHighlight,
  MatchPhase,
  MatchRewardSummary,
  PlayerProfilePublic,
  PlayerRoundScore,
  PublicPlayer,
  PublicRoomState,
  Recipe,
  RoomGameConfig,
  RoundSummary,
  SeasonalEventId,
  SpectatorPublic,
  SpectatorReactionEvent,
  SpectatorReactionId,
} from '../shared/types.ts';
import {
  ProfileStore,
  validateCosmeticsAgainstOwned,
} from './profileStore.ts';
import {
  CommunityStore,
  sanitizeAndValidateRoomConfig,
} from './communityStore.ts';

const VALID_COOKING_ACTIONS: CookingActionType[] = ['chop', 'mix', 'fry', 'plate'];

const EXPECTED_DISASTER_ACTION: Record<DisasterId, DisasterActionType> = {
  STOVE_FIRE: 'extinguish_tap',
  HUNGRY_PIGEON: 'catch_pigeon',
  TOMATO_ATTACK: 'dodge_tomato',
  BUTTER_SLIP: 'balance_butter',
  BLENDER_EXPLOSION: 'stop_blender',
  POWER_OUTAGE: 'identify_silhouette',
};

const ROOM_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const RECONNECT_GRACE_MS = 60_000;
const IDLE_LOBBY_TTL_MS = 30 * 60_000;

export interface InternalPlayer {
  id: string;
  token: string;
  profileId: string | null;
  slotIndex: number;
  name: string;
  chefId: ChefId;
  cosmetics: EquippedCosmetics;
  activeEmote: ActivePlayerEmote | null;
  lastEmoteAt: number;
  activeLobbyBubble: ActiveLobbyBubble | null;
  lastLobbyChatAt: number;
  joinedAt: number;
  isHost: boolean;
  ready: boolean;
  connected: boolean;
  disconnectedAt: number | null;
  score: number;
  bowl: string[];
  completedActions: CompletedCookingAction[];
  chefMood: ChefMood;
  lastReaction: string | null;
  submitted: boolean;
  submitSecondsLeft: number;
  submittedAt: number | null;
  disasterCleared: boolean;
  disasterOutcome: DisasterOutcome;
  disasterProgress: number;
  disasterDelta: number;
  disasterFeedback: string | null;
  disasterStolenIngredient: string | null;
  stunnedUntil: number | null;
  rematchReady: boolean;
  stats: {
    totalMatchedRequired: number;
    totalPossibleRequired: number;
    totalWrongIngredients: number;
    decoysHit: number;
    bonusesMatched: number;
    disastersCleared: number;
    ingredientsLostToDisaster: number;
    fastSubmits: number;
    totalSubmitSecondsLeft: number;
    submissionsCount: number;
  };
}

export interface InternalSpectator {
  id: string;
  token: string;
  name: string;
  joinedAt: number;
  connected: boolean;
  disconnectedAt: number | null;
  lastReactionAt: number;
}

export interface InternalRoom {
  stateVersion: number;
  roomCode: string;
  matchInstanceId: string;
  matchRewardsGranted: boolean;
  matchRewardByPlayer: Record<string, MatchRewardSummary>;
  createdAt: number;
  lastActivityAt: number;
  phase: MatchPhase;
  roundNumber: number;
  phaseEndsAt: number;
  roundStartedAt: number;
  lobbyCountdownEndsAt: number | null;
  lobbyChat: LobbyChatMessage[];
  gameConfig: RoomGameConfig;
  activeSeasonEventId: SeasonalEventId | null;
  teamScore: number;
  roundRecipes: Recipe[];
  roundDisasters: KitchenDisaster[];
  currentRecipe: Recipe | null;
  activeDisaster: KitchenDisaster | null;
  disasterTriggeredAt: number | null;
  disasterEndsAt: number | null;
  disasterEnded: boolean;
  disasterChallenge: DisasterChallengeState | null;
  disasterTriggerTargetAt: number | null;
  lastItemTargetedPlayerId: string | null;
  players: InternalPlayer[];
  allowSpectators: boolean;
  maxSpectators: number;
  spectators: InternalSpectator[];
  spectatorReactions: SpectatorReactionEvent[];
  matchHighlights: MatchHighlight[];
  roundHistory: RoundSummary[];
  latestRoundSummary: RoundSummary | null;
  awards: FunnyAward[];
  finalRankings: FinalPlayerStanding[];
  phaseTimer: ReturnType<typeof setTimeout> | null;
  disasterTimer: ReturnType<typeof setTimeout> | null;
  disasterEndTimer: ReturnType<typeof setTimeout> | null;
  earlyFinishTimer: ReturnType<typeof setTimeout> | null;
}

export interface EngineCallbacks {
  onRoomUpdated?: (roomCode: string, state: PublicRoomState) => void;
  onDisasterTriggered?: (
    roomCode: string,
    disaster: KitchenDisaster,
    disasterEndsAt: number,
    disasterChallenge: DisasterChallengeState | null,
    knockedIngredientByPlayer?: Record<string, string | null>
  ) => void;
  onEmoteTriggered?: (
    roomCode: string,
    playerId: string,
    playerName: string,
    emote: ActivePlayerEmote
  ) => void;
  onLobbyChatMessage?: (roomCode: string, message: LobbyChatMessage) => void;
  onLobbyPlayerJoined?: (
    roomCode: string,
    playerId: string,
    playerName: string,
    chefId: ChefId
  ) => void;
  onSpectatorReactionTriggered?: (roomCode: string, reaction: SpectatorReactionEvent) => void;
  onMatchRewards?: (
    roomCode: string,
    rewards: Array<{
      playerId: string;
      profileId: string;
      reward: MatchRewardSummary;
      profile: PlayerProfilePublic;
      notifications: ChallengeNotification[];
    }>
  ) => void;
  onPlayerKicked?: (roomCode: string, playerId: string, reason: string) => void;
  onToast?: (
    roomCode: string,
    message: string,
    tone: 'info' | 'success' | 'warning'
  ) => void;
}

export interface EngineError extends Error {
  code: string;
}

function makeError(code: string, message: string): EngineError {
  const err = new Error(message) as EngineError;
  err.code = code;
  return err;
}

export function sanitizePlayerName(raw: unknown): string {
  if (typeof raw !== 'string') return 'Chef';
  const cleaned = raw.replace(/[\u0000-\u001F\u007F<>]/g, '').trim().slice(0, 18);
  return cleaned.length > 0 ? cleaned : 'Chef';
}

export function normalizeRoomCode(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
}

function shuffleArray<T>(items: T[], rng: () => number = Math.random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function createEmptyPlayerStats(): InternalPlayer['stats'] {
  return {
    totalMatchedRequired: 0,
    totalPossibleRequired: 0,
    totalWrongIngredients: 0,
    decoysHit: 0,
    bonusesMatched: 0,
    disastersCleared: 0,
    ingredientsLostToDisaster: 0,
    fastSubmits: 0,
    totalSubmitSecondsLeft: 0,
    submissionsCount: 0,
  };
}

export class RoomManager {
  private rooms = new Map<string, InternalRoom>();
  private callbacks: EngineCallbacks;
  private useTimers: boolean;
  private profileStore: ProfileStore | null;
  private communityStore: CommunityStore | null;
  private lobbyCountdownMs: number;

  constructor(
    callbacks: EngineCallbacks = {},
    options: {
      useTimers?: boolean;
      profileStore?: ProfileStore | null;
      communityStore?: CommunityStore | null;
      lobbyCountdownMs?: number;
    } = {}
  ) {
    this.callbacks = callbacks;
    this.useTimers = options.useTimers ?? true;
    this.profileStore = options.profileStore ?? null;
    this.communityStore = options.communityStore ?? null;
    this.lobbyCountdownMs = options.lobbyCountdownMs ?? LOBBY_COUNTDOWN_SECONDS * 1000;
  }

  public getRoomCount(): number {
    return this.rooms.size;
  }

  public getOngoingMatchCount(): number {
    let count = 0;
    for (const r of this.rooms.values()) {
      if (r.phase !== 'LOBBY' && r.phase !== 'MATCH_RESULTS') count += 1;
    }
    return count;
  }

  public getTotalSpectatorCount(): number {
    let count = 0;
    for (const r of this.rooms.values()) {
      count += r.spectators.filter((s) => s.connected).length;
    }
    return count;
  }

  /**
   * Read-only monitoring snapshot for administrators. Never leaks secret bowls or tokens.
   */
  public getAdminRoomSnapshots() {
    return Array.from(this.rooms.values()).map((r) => ({
      roomCode: r.roomCode,
      phase: r.phase,
      roundNumber: r.roundNumber,
      totalRounds: r.gameConfig.rounds,
      mode: r.gameConfig.mode,
      isRanked: r.gameConfig.isRanked,
      playerCount: r.players.length,
      connectedPlayers: r.players.filter((p) => p.connected).length,
      spectatorCount: r.spectators.filter((s) => s.connected).length,
      createdAt: r.createdAt,
      lastActivityAt: r.lastActivityAt,
    }));
  }

  public findOnlineRoomForProfile(profileId: string): string | null {
    for (const r of this.rooms.values()) {
      if (r.players.some((p) => p.profileId === profileId && p.connected)) {
        return r.roomCode;
      }
    }
    return null;
  }

  public getRoomState(
    roomCode: string,
    now: number = Date.now(),
    viewerPlayerId?: string | null
  ): PublicRoomState | null {
    const room = this.rooms.get(normalizeRoomCode(roomCode));
    if (!room) return null;
    return this.toPublicState(room, now, viewerPlayerId);
  }

  public getPlayerInRoom(roomCode: string, playerId: string, now: number = Date.now()): PublicPlayer | null {
    const room = this.rooms.get(normalizeRoomCode(roomCode));
    if (!room) return null;
    const p = room.players.find((pl) => pl.id === playerId);
    return p ? this.toPublicPlayer(p, room, now, playerId) : null;
  }

  private resolveInitialCosmetics(
    profileId: string | null | undefined,
    preferredCosmetics?: EquippedCosmetics
  ): EquippedCosmetics {
    if (profileId && this.profileStore) {
      const fromStore = this.profileStore.getEquippedCosmetics(profileId);
      if (fromStore) return fromStore;
    }
    if (preferredCosmetics) {
      try {
        return validateCosmeticsAgainstOwned(preferredCosmetics, new Set(STARTER_COSMETIC_IDS));
      } catch {
        return { ...DEFAULT_EQUIPPED_COSMETICS };
      }
    }
    return { ...DEFAULT_EQUIPPED_COSMETICS };
  }

  private generateUniqueRoomCode(): string {
    for (let attempt = 0; attempt < 50; attempt++) {
      let code = '';
      for (let i = 0; i < 6; i++) {
        code += ROOM_CODE_CHARS[crypto.randomInt(0, ROOM_CODE_CHARS.length)];
      }
      if (!this.rooms.has(code)) {
        return code;
      }
    }
    throw makeError('ROOM_GEN_FAILED', 'Unable to allocate a unique room code.');
  }

  private pickAvailableChef(room: InternalRoom, preferred?: ChefId): ChefId {
    const taken = new Set(room.players.map((p) => p.chefId));
    if (preferred && CHEF_CHARACTERS.some((c) => c.id === preferred) && !taken.has(preferred)) {
      return preferred;
    }
    const available = CHEF_CHARACTERS.find((c) => !taken.has(c.id));
    return available ? available.id : CHEF_CHARACTERS[0].id;
  }

  private resolveSeasonId(now: number): SeasonalEventId | null {
    const forced = this.communityStore?.getContentOverrides().forcedSeasonalEventId;
    if (forced) return forced;
    return resolveActiveSeasonalEvent(now).activeEvent?.id ?? null;
  }

  public createRoom(
    rawName: string,
    preferredChef?: ChefId,
    now: number = Date.now(),
    extras: {
      profileId?: string | null;
      cosmetics?: EquippedCosmetics;
      allowSpectators?: boolean;
      maxSpectators?: number;
      gameConfig?: Partial<RoomGameConfig>;
    } = {}
  ): { roomCode: string; playerId: string; playerToken: string; state: PublicRoomState } {
    if (extras.profileId && this.profileStore) {
      this.profileStore.assertNotRestricted(extras.profileId, now);
    }

    const roomCode = this.generateUniqueRoomCode();
    const playerId = crypto.randomUUID();
    const playerToken = crypto.randomBytes(24).toString('hex');
    const validChef =
      preferredChef && CHEF_CHARACTERS.some((c) => c.id === preferredChef)
        ? preferredChef
        : CHEF_CHARACTERS[0].id;
    const profileId = extras.profileId ?? null;
    const cosmetics = this.resolveInitialCosmetics(profileId, extras.cosmetics);

    const overrides = this.communityStore?.getContentOverrides();
    const gameConfig = sanitizeAndValidateRoomConfig(extras.gameConfig, overrides);
    const activeSeasonEventId = this.resolveSeasonId(now);

    const host: InternalPlayer = {
      id: playerId,
      token: playerToken,
      profileId,
      slotIndex: 0,
      name: sanitizePlayerName(rawName),
      chefId: validChef,
      cosmetics,
      activeEmote: null,
      lastEmoteAt: 0,
      activeLobbyBubble: null,
      lastLobbyChatAt: 0,
      joinedAt: now,
      isHost: true,
      ready: false,
      connected: true,
      disconnectedAt: null,
      score: 0,
      bowl: [],
      completedActions: [],
      chefMood: 'idle',
      lastReaction: null,
      submitted: false,
      submitSecondsLeft: 0,
      submittedAt: null,
      disasterCleared: false,
      disasterOutcome: 'pending',
      disasterProgress: 0,
      disasterDelta: 0,
      disasterFeedback: null,
      disasterStolenIngredient: null,
      stunnedUntil: null,
      rematchReady: false,
      stats: createEmptyPlayerStats(),
    };

    const room: InternalRoom = {
      stateVersion: 1,
      roomCode,
      matchInstanceId: crypto.randomUUID(),
      matchRewardsGranted: false,
      matchRewardByPlayer: {},
      createdAt: now,
      lastActivityAt: now,
      phase: 'LOBBY',
      roundNumber: 0,
      phaseEndsAt: 0,
      roundStartedAt: 0,
      lobbyCountdownEndsAt: null,
      lobbyChat: [],
      gameConfig,
      activeSeasonEventId,
      teamScore: 0,
      roundRecipes: [],
      roundDisasters: [],
      currentRecipe: null,
      activeDisaster: null,
      disasterTriggeredAt: null,
      disasterEndsAt: null,
      disasterEnded: false,
      disasterChallenge: null,
      disasterTriggerTargetAt: null,
      lastItemTargetedPlayerId: null,
      players: [host],
      allowSpectators: extras.allowSpectators ?? true,
      maxSpectators: Math.max(1, Math.min(20, extras.maxSpectators ?? MAX_SPECTATORS_PER_ROOM)),
      spectators: [],
      spectatorReactions: [],
      matchHighlights: [],
      roundHistory: [],
      latestRoundSummary: null,
      awards: [],
      finalRankings: [],
      phaseTimer: null,
      disasterTimer: null,
      disasterEndTimer: null,
      earlyFinishTimer: null,
    };

    this.rooms.set(roomCode, room);
    const state = this.toPublicState(room, now, playerId);
    return { roomCode, playerId, playerToken, state };
  }

  public updateRoomConfig(
    roomCode: string,
    hostPlayerId: string,
    partialConfig: Partial<RoomGameConfig>,
    now: number = Date.now()
  ): PublicRoomState {
    const room = this.requireRoom(roomCode);
    if (room.phase !== 'LOBBY') {
      throw makeError('INVALID_PHASE', 'Game rules lock once the match begins.');
    }
    const host = this.requirePlayer(room, hostPlayerId);
    if (!host.isHost) {
      throw makeError('NOT_HOST', 'Only the Head Chef can edit match rules.');
    }

    const overrides = this.communityStore?.getContentOverrides();
    room.gameConfig = sanitizeAndValidateRoomConfig(partialConfig, overrides);
    room.lastActivityAt = now;

    if (room.lobbyCountdownEndsAt !== null) {
      this.cancelLobbyCountdown(
        room,
        now,
        'Match rules updated — chefs can review settings!'
      );
      return this.toPublicState(room, now, hostPlayerId);
    }

    const state = this.toPublicState(room, now, hostPlayerId);
    this.callbacks.onRoomUpdated?.(room.roomCode, this.toPublicState(room, now));
    return state;
  }

  public joinRoom(
    rawCode: string,
    rawName: string,
    preferredChef?: ChefId,
    now: number = Date.now(),
    extras: { profileId?: string | null; cosmetics?: EquippedCosmetics } = {}
  ): { roomCode: string; playerId: string; playerToken: string; state: PublicRoomState } {
    if (extras.profileId && this.profileStore) {
      this.profileStore.assertNotRestricted(extras.profileId, now);
    }
    const roomCode = normalizeRoomCode(rawCode);
    const room = this.rooms.get(roomCode);
    if (!room) {
      throw makeError('ROOM_NOT_FOUND', `No kitchen found with code "${roomCode || '???'}".`);
    }
    if (room.phase !== 'LOBBY') {
      throw makeError('MATCH_IN_PROGRESS', 'This match has already started!');
    }
    if (room.players.length >= MAX_PLAYERS_PER_ROOM) {
      throw makeError('ROOM_FULL', 'This kitchen already has all 3 chefs!');
    }

    const playerId = crypto.randomUUID();
    const playerToken = crypto.randomBytes(24).toString('hex');
    const chefId = this.pickAvailableChef(room, preferredChef);
    const profileId = extras.profileId ?? null;
    const cosmetics = this.resolveInitialCosmetics(profileId, extras.cosmetics);

    const player: InternalPlayer = {
      id: playerId,
      token: playerToken,
      profileId,
      slotIndex: room.players.length,
      name: sanitizePlayerName(rawName),
      chefId,
      cosmetics,
      activeEmote: null,
      lastEmoteAt: 0,
      activeLobbyBubble: null,
      lastLobbyChatAt: 0,
      joinedAt: now,
      isHost: false,
      ready: false,
      connected: true,
      disconnectedAt: null,
      score: 0,
      bowl: [],
      completedActions: [],
      chefMood: 'idle',
      lastReaction: null,
      submitted: false,
      submitSecondsLeft: 0,
      submittedAt: null,
      disasterCleared: false,
      disasterOutcome: 'pending',
      disasterProgress: 0,
      disasterDelta: 0,
      disasterFeedback: null,
      disasterStolenIngredient: null,
      stunnedUntil: null,
      rematchReady: false,
      stats: createEmptyPlayerStats(),
    };

    room.players.push(player);
    room.lastActivityAt = now;

    this.callbacks.onLobbyPlayerJoined?.(roomCode, player.id, player.name, player.chefId);
    this.callbacks.onRoomUpdated?.(roomCode, this.toPublicState(room, now));
    this.callbacks.onToast?.(roomCode, `${player.name} entered the kitchen!`, 'info');
    return { roomCode, playerId, playerToken, state: this.toPublicState(room, now, playerId) };
  }

  public reconnectPlayer(
    rawCode: string,
    playerToken: string,
    now: number = Date.now()
  ): { roomCode: string; playerId: string; playerToken: string; state: PublicRoomState } {
    const roomCode = normalizeRoomCode(rawCode);
    const room = this.rooms.get(roomCode);
    if (!room) {
      throw makeError('ROOM_NOT_FOUND', 'Your previous kitchen room has closed.');
    }
    const player = room.players.find((p) => p.token === playerToken);
    if (!player) {
      throw makeError('INVALID_SESSION', 'Session expired. Join or create a new kitchen!');
    }

    player.connected = true;
    player.disconnectedAt = null;
    room.lastActivityAt = now;

    if (room.phase === 'LOBBY' && this.isAllConnectedAndReady(room) && !room.lobbyCountdownEndsAt) {
      this.beginLobbyCountdown(room, now);
    } else {
      this.callbacks.onRoomUpdated?.(roomCode, this.toPublicState(room, now));
    }
    this.callbacks.onToast?.(roomCode, `${player.name} reconnected!`, 'success');
    return {
      roomCode,
      playerId: player.id,
      playerToken: player.token,
      state: this.toPublicState(room, now, player.id),
    };
  }

  public handleDisconnect(roomCode: string, playerId: string, now: number = Date.now()): void {
    const room = this.rooms.get(normalizeRoomCode(roomCode));
    if (!room) return;
    const player = room.players.find((p) => p.id === playerId);
    if (!player) return;

    player.connected = false;
    player.disconnectedAt = now;
    room.lastActivityAt = now;

    if (room.phase === 'LOBBY' && room.lobbyCountdownEndsAt !== null) {
      this.cancelLobbyCountdown(
        room,
        now,
        `${player.name} disconnected — countdown paused while holding station.`
      );
      return;
    }

    if (room.phase === 'LOBBY') {
      this.callbacks.onToast?.(
        room.roomCode,
        `${player.name} disconnected — holding their kitchen slot!`,
        'warning'
      );
    }
    this.callbacks.onRoomUpdated?.(room.roomCode, this.toPublicState(room, now));
  }

  public leaveRoom(roomCode: string, playerId: string, now: number = Date.now()): void {
    const room = this.rooms.get(normalizeRoomCode(roomCode));
    if (!room) return;

    const idx = room.players.findIndex((p) => p.id === playerId);
    if (idx === -1) return;

    const leaving = room.players[idx];
    room.players.splice(idx, 1);
    room.lastActivityAt = now;

    if (room.players.length === 0) {
      this.destroyRoom(room.roomCode);
      return;
    }

    // Reassign slot indices & host if host left
    room.players.forEach((p, i) => {
      p.slotIndex = i;
    });
    if (leaving.isHost && room.players.length > 0) {
      room.players[0].isHost = true;
      this.callbacks.onToast?.(
        room.roomCode,
        `${room.players[0].name} is now the Head Chef!`,
        'info'
      );
    }

    // If a match was running and someone permanently left, return remaining players to LOBBY cleanly
    if (room.phase !== 'LOBBY' && room.phase !== 'MATCH_RESULTS') {
      this.clearTimers(room);
      room.phase = 'LOBBY';
      room.lobbyCountdownEndsAt = null;
      room.phaseEndsAt = 0;
      room.roundNumber = 0;
      room.currentRecipe = null;
      room.activeDisaster = null;
      room.disasterTriggeredAt = null;
      room.disasterEndsAt = null;
      room.disasterEnded = false;
      room.disasterChallenge = null;
      room.players.forEach((p) => {
        p.ready = false;
        p.bowl = [];
        p.completedActions = [];
        p.chefMood = 'idle';
        p.lastReaction = null;
        p.submitted = false;
        this.resetPlayerDisasterState(p);
      });
      this.callbacks.onToast?.(
        room.roomCode,
        `${leaving.name} left the kitchen. Returned to lobby!`,
        'warning'
      );
    } else if (room.phase === 'LOBBY') {
      if (room.lobbyCountdownEndsAt !== null) {
        this.cancelLobbyCountdown(
          room,
          now,
          `${leaving.name} left the lobby — waiting for a 3rd chef!`
        );
        return;
      }
      this.callbacks.onToast?.(room.roomCode, `${leaving.name} left the lobby.`, 'info');
    }

    this.callbacks.onRoomUpdated?.(room.roomCode, this.toPublicState(room, now));
  }

  public updateProfile(
    roomCode: string,
    playerId: string,
    updates: { playerName?: string; chefId?: ChefId },
    now: number = Date.now()
  ): PublicRoomState {
    const room = this.requireRoom(roomCode);
    if (room.phase !== 'LOBBY') {
      throw makeError('INVALID_PHASE', 'Cannot change chef or name after the match starts.');
    }
    const player = this.requirePlayer(room, playerId);

    if (updates.playerName !== undefined) {
      player.name = sanitizePlayerName(updates.playerName);
    }

    if (updates.chefId !== undefined) {
      const valid = CHEF_CHARACTERS.some((c) => c.id === updates.chefId);
      if (!valid) {
        throw makeError('INVALID_CHEF', 'Unknown chef character selected.');
      }
      const takenByOther = room.players.some(
        (p) => p.id !== playerId && p.chefId === updates.chefId
      );
      if (takenByOther) {
        throw makeError('CHEF_TAKEN', 'Another chef already claimed this character!');
      }
      player.chefId = updates.chefId;
    }

    room.lastActivityAt = now;
    const state = this.toPublicState(room, now);
    this.callbacks.onRoomUpdated?.(room.roomCode, state);
    return state;
  }

  public syncPlayerCosmeticsByProfileId(
    profileId: string,
    cosmetics: EquippedCosmetics,
    now: number = Date.now()
  ): void {
    for (const room of this.rooms.values()) {
      let changed = false;
      for (const player of room.players) {
        if (player.profileId === profileId) {
          player.cosmetics = { ...cosmetics };
          changed = true;
        }
      }
      if (changed) {
        room.lastActivityAt = now;
        this.callbacks.onRoomUpdated?.(room.roomCode, this.toPublicState(room, now));
      }
    }
  }

  public updatePlayerCosmetics(
    roomCode: string,
    playerId: string,
    cosmetics: EquippedCosmetics,
    now: number = Date.now()
  ): PublicRoomState {
    const room = this.requireRoom(roomCode);
    const player = this.requirePlayer(room, playerId);

    if (player.profileId && this.profileStore) {
      const updated = this.profileStore.equipCosmetics(player.profileId, cosmetics, now);
      player.cosmetics = { ...updated.equippedCosmetics };
    } else {
      player.cosmetics = validateCosmeticsAgainstOwned(cosmetics, new Set(STARTER_COSMETIC_IDS));
    }

    room.lastActivityAt = now;
    const state = this.toPublicState(room, now, playerId);
    this.callbacks.onRoomUpdated?.(room.roomCode, this.toPublicState(room, now));
    return state;
  }

  public triggerEmote(
    roomCode: string,
    playerId: string,
    emoteId: ChefEmoteId,
    now: number = Date.now()
  ): ActivePlayerEmote {
    const room = this.requireRoom(roomCode);
    const player = this.requirePlayer(room, playerId);
    const meta = CHEF_EMOTE_MAP[emoteId];
    if (!meta) {
      throw makeError('INVALID_EMOTE', 'Unknown chef emote.');
    }

    if (player.lastEmoteAt > 0 && now - player.lastEmoteAt < EMOTE_COOLDOWN_MS) {
      const waitSec = Math.ceil((EMOTE_COOLDOWN_MS - (now - player.lastEmoteAt)) / 1000);
      throw makeError('EMOTE_COOLDOWN', `Hold on, Chef! Next emote ready in ${waitSec}s.`);
    }

    const emote: ActivePlayerEmote = {
      emoteId,
      triggeredAt: now,
      expiresAt: now + EMOTE_DISPLAY_MS,
    };
    player.lastEmoteAt = now;
    player.activeEmote = emote;
    room.lastActivityAt = now;

    this.callbacks.onEmoteTriggered?.(room.roomCode, player.id, player.name, emote);
    this.callbacks.onRoomUpdated?.(room.roomCode, this.toPublicState(room, now));
    return emote;
  }

  public sendLobbyChat(
    roomCode: string,
    playerId: string,
    presetId: string,
    now: number = Date.now()
  ): LobbyChatMessage {
    const room = this.requireRoom(roomCode);
    if (room.phase !== 'LOBBY') {
      throw makeError('INVALID_PHASE', 'Lobby chat is only available while waiting in the lobby.');
    }
    const player = this.requirePlayer(room, playerId);
    const preset = LOBBY_CHAT_PRESET_MAP[presetId];
    if (!preset) {
      throw makeError('INVALID_CHAT_PRESET', 'Unknown lobby phrase selected.');
    }
    if (player.lastLobbyChatAt > 0 && now - player.lastLobbyChatAt < LOBBY_CHAT_COOLDOWN_MS) {
      throw makeError('CHAT_COOLDOWN', 'Slow down, Chef! Wait a moment before sending another phrase.');
    }

    player.lastLobbyChatAt = now;
    player.activeLobbyBubble = {
      presetId: preset.id,
      text: preset.text,
      emoji: preset.emoji,
      triggeredAt: now,
      expiresAt: now + LOBBY_CHAT_BUBBLE_MS,
    };

    const entry: LobbyChatMessage = {
      id: crypto.randomUUID(),
      playerId: player.id,
      playerName: player.name,
      chefId: player.chefId,
      presetId: preset.id,
      text: preset.text,
      emoji: preset.emoji,
      createdAt: now,
    };

    room.lobbyChat.push(entry);
    if (room.lobbyChat.length > 25) {
      room.lobbyChat.splice(0, room.lobbyChat.length - 25);
    }
    room.lastActivityAt = now;

    this.callbacks.onLobbyChatMessage?.(room.roomCode, entry);
    this.callbacks.onRoomUpdated?.(room.roomCode, this.toPublicState(room, now));
    return entry;
  }

  private isAllConnectedAndReady(room: InternalRoom): boolean {
    return (
      room.players.length === MAX_PLAYERS_PER_ROOM &&
      room.players.every((p) => p.ready && p.connected)
    );
  }

  private beginLobbyCountdown(room: InternalRoom, now: number): void {
    this.clearTimers(room);
    const endsAt = now + this.lobbyCountdownMs;
    room.lobbyCountdownEndsAt = endsAt;
    room.phaseEndsAt = endsAt;
    room.lastActivityAt = now;

    this.callbacks.onRoomUpdated?.(room.roomCode, this.toPublicState(room, now));

    if (this.useTimers) {
      room.phaseTimer = setTimeout(() => {
        this.completeLobbyCountdown(room.roomCode, Date.now());
      }, this.lobbyCountdownMs);
    }
  }

  private cancelLobbyCountdown(
    room: InternalRoom,
    now: number,
    toastMessage?: string
  ): void {
    if (room.phaseTimer) {
      clearTimeout(room.phaseTimer);
      room.phaseTimer = null;
    }
    room.lobbyCountdownEndsAt = null;
    if (room.phase === 'LOBBY') {
      room.phaseEndsAt = 0;
    }
    room.lastActivityAt = now;
    if (toastMessage) {
      this.callbacks.onToast?.(room.roomCode, toastMessage, 'info');
    }
    this.callbacks.onRoomUpdated?.(room.roomCode, this.toPublicState(room, now));
  }

  public completeLobbyCountdown(roomCode: string, now: number = Date.now()): PublicRoomState {
    const room = this.requireRoom(roomCode);
    if (room.phase !== 'LOBBY') {
      return this.toPublicState(room, now);
    }
    if (!this.isAllConnectedAndReady(room)) {
      this.cancelLobbyCountdown(room, now, 'Countdown canceled — waiting for all 3 chefs!');
      return this.toPublicState(room, now);
    }
    this.initializeNewMatch(room, now);
    return this.toPublicState(room, now);
  }

  public toggleReady(
    roomCode: string,
    playerId: string,
    explicitReady?: boolean,
    now: number = Date.now()
  ): PublicRoomState {
    const room = this.requireRoom(roomCode);
    if (room.phase !== 'LOBBY') {
      throw makeError('INVALID_PHASE', 'Match is already underway.');
    }
    const player = this.requirePlayer(room, playerId);
    const nextReady = explicitReady !== undefined ? Boolean(explicitReady) : !player.ready;
    player.ready = nextReady;
    room.lastActivityAt = now;

    if (!nextReady && room.lobbyCountdownEndsAt !== null) {
      this.cancelLobbyCountdown(
        room,
        now,
        `${player.name} canceled readiness — countdown stopped.`
      );
      return this.toPublicState(room, now);
    }

    if (nextReady && this.isAllConnectedAndReady(room)) {
      this.beginLobbyCountdown(room, now);
      this.callbacks.onToast?.(
        room.roomCode,
        'All 3 chefs ready! Kitchen opens in seconds!',
        'success'
      );
      return this.toPublicState(room, now);
    }

    const state = this.toPublicState(room, now);
    this.callbacks.onRoomUpdated?.(room.roomCode, state);
    return state;
  }

  public kickPlayer(
    roomCode: string,
    hostPlayerId: string,
    targetPlayerId: string,
    now: number = Date.now()
  ): PublicRoomState {
    const room = this.requireRoom(roomCode);
    if (room.phase !== 'LOBBY') {
      throw makeError('INVALID_PHASE', 'Cannot kick players during a match.');
    }
    const host = this.requirePlayer(room, hostPlayerId);
    if (!host.isHost) {
      throw makeError('NOT_HOST', 'Only the Host Chef can remove players.');
    }
    if (hostPlayerId === targetPlayerId) {
      throw makeError('INVALID_TARGET', 'You cannot kick yourself.');
    }
    const targetIdx = room.players.findIndex((p) => p.id === targetPlayerId);
    if (targetIdx === -1) {
      throw makeError('PLAYER_NOT_FOUND', 'Player not found in this room.');
    }

    const [removed] = room.players.splice(targetIdx, 1);
    room.players.forEach((p, i) => {
      p.slotIndex = i;
    });
    if (room.lobbyCountdownEndsAt !== null) {
      if (room.phaseTimer) {
        clearTimeout(room.phaseTimer);
        room.phaseTimer = null;
      }
      room.lobbyCountdownEndsAt = null;
      room.phaseEndsAt = 0;
    }
    room.lastActivityAt = now;

    this.callbacks.onPlayerKicked?.(
      room.roomCode,
      removed.id,
      'You were removed from the kitchen by the Head Chef.'
    );
    const state = this.toPublicState(room, now);
    this.callbacks.onRoomUpdated?.(room.roomCode, state);
    return state;
  }

  private assertCanStartMatch(room: InternalRoom, hostPlayerId: string): void {
    if (room.phase !== 'LOBBY') {
      throw makeError('INVALID_PHASE', 'Match already started.');
    }
    const host = this.requirePlayer(room, hostPlayerId);
    if (!host.isHost) {
      throw makeError('NOT_HOST', 'Only the Head Chef can start the match.');
    }
    if (room.players.length !== MAX_PLAYERS_PER_ROOM) {
      throw makeError(
        'NEED_THREE_PLAYERS',
        `Kitchen Panic requires exactly ${MAX_PLAYERS_PER_ROOM} chefs (${room.players.length}/3 joined).`
      );
    }
    if (!room.players.every((p) => p.connected)) {
      throw makeError(
        'PLAYERS_NOT_CONNECTED',
        'All 3 chefs must be connected before starting!'
      );
    }
    if (!room.players.every((p) => p.ready)) {
      throw makeError('PLAYERS_NOT_READY', 'All 3 chefs must click Ready before starting!');
    }
  }

  public startMatchCountdown(
    roomCode: string,
    hostPlayerId: string,
    now: number = Date.now()
  ): PublicRoomState {
    const room = this.requireRoom(roomCode);
    this.assertCanStartMatch(room, hostPlayerId);
    if (!room.lobbyCountdownEndsAt) {
      this.beginLobbyCountdown(room, now);
    }
    return this.toPublicState(room, now);
  }

  public startMatch(
    roomCode: string,
    hostPlayerId: string,
    now: number = Date.now()
  ): PublicRoomState {
    const room = this.requireRoom(roomCode);
    this.assertCanStartMatch(room, hostPlayerId);

    this.initializeNewMatch(room, now);
    return this.toPublicState(room, now);
  }

  // =========================================================================
  // SPECTATOR MODE (STRICTLY SEPARATE FROM THE 3 PLAYER SLOTS)
  // =========================================================================
  public joinSpectator(
    rawCode: string,
    rawName: string,
    now: number = Date.now()
  ): { roomCode: string; spectatorId: string; spectatorToken: string; state: PublicRoomState } {
    const roomCode = normalizeRoomCode(rawCode);
    const room = this.rooms.get(roomCode);
    if (!room) {
      throw makeError('ROOM_NOT_FOUND', `No kitchen found with code "${roomCode || '???'}".`);
    }
    if (!room.allowSpectators) {
      throw makeError('SPECTATORS_DISABLED', 'Spectator seats are closed for this private kitchen.');
    }
    const activeCount = room.spectators.filter((s) => s.connected).length;
    if (activeCount >= room.maxSpectators) {
      throw makeError('SPECTATORS_FULL', 'Spectator gallery is currently full!');
    }

    const spectatorId = `spec_${crypto.randomUUID()}`;
    const spectatorToken = crypto.randomBytes(24).toString('hex');
    const spectator: InternalSpectator = {
      id: spectatorId,
      token: spectatorToken,
      name: sanitizePlayerName(rawName || 'Viewer'),
      joinedAt: now,
      connected: true,
      disconnectedAt: null,
      lastReactionAt: 0,
    };

    room.spectators.push(spectator);
    room.lastActivityAt = now;

    this.callbacks.onToast?.(roomCode, `${spectator.name} tuned in to watch live!`, 'info');
    this.callbacks.onRoomUpdated?.(roomCode, this.toPublicState(room, now, null));
    return {
      roomCode,
      spectatorId,
      spectatorToken,
      state: this.toPublicState(room, now, null),
    };
  }

  public reconnectSpectator(
    rawCode: string,
    spectatorToken: string,
    now: number = Date.now()
  ): { roomCode: string; spectatorId: string; spectatorToken: string; state: PublicRoomState } {
    const roomCode = normalizeRoomCode(rawCode);
    const room = this.rooms.get(roomCode);
    if (!room) {
      throw makeError('ROOM_NOT_FOUND', 'That kitchen broadcast has ended.');
    }
    const spec = room.spectators.find((s) => s.token === spectatorToken);
    if (!spec) {
      throw makeError('INVALID_SPECTATOR_SESSION', 'Spectator pass expired.');
    }
    spec.connected = true;
    spec.disconnectedAt = null;
    room.lastActivityAt = now;
    this.callbacks.onRoomUpdated?.(roomCode, this.toPublicState(room, now, null));
    return {
      roomCode,
      spectatorId: spec.id,
      spectatorToken: spec.token,
      state: this.toPublicState(room, now, null),
    };
  }

  public handleSpectatorDisconnect(
    roomCode: string,
    spectatorId: string,
    now: number = Date.now()
  ): void {
    const room = this.rooms.get(normalizeRoomCode(roomCode));
    if (!room) return;
    const spec = room.spectators.find((s) => s.id === spectatorId);
    if (!spec) return;
    spec.connected = false;
    spec.disconnectedAt = now;
    this.callbacks.onRoomUpdated?.(room.roomCode, this.toPublicState(room, now, null));
  }

  public leaveSpectator(
    roomCode: string,
    spectatorId: string,
    now: number = Date.now()
  ): void {
    const room = this.rooms.get(normalizeRoomCode(roomCode));
    if (!room) return;
    const before = room.spectators.length;
    room.spectators = room.spectators.filter((s) => s.id !== spectatorId);
    if (room.spectators.length !== before) {
      this.callbacks.onRoomUpdated?.(room.roomCode, this.toPublicState(room, now, null));
    }
  }

  public toggleAllowSpectators(
    roomCode: string,
    hostPlayerId: string,
    allow: boolean,
    now: number = Date.now()
  ): PublicRoomState {
    const room = this.requireRoom(roomCode);
    const host = this.requirePlayer(room, hostPlayerId);
    if (!host.isHost) {
      throw makeError('NOT_HOST', 'Only the Head Chef can change spectator permissions.');
    }
    room.allowSpectators = Boolean(allow);
    if (!room.allowSpectators) {
      room.spectators = [];
    }
    room.lastActivityAt = now;
    const state = this.toPublicState(room, now, hostPlayerId);
    this.callbacks.onRoomUpdated?.(room.roomCode, this.toPublicState(room, now));
    return state;
  }

  public triggerSpectatorReaction(
    roomCode: string,
    spectatorId: string,
    reactionId: SpectatorReactionId,
    now: number = Date.now()
  ): SpectatorReactionEvent {
    const room = this.requireRoom(roomCode);
    const spec = room.spectators.find((s) => s.id === spectatorId && s.connected);
    if (!spec) {
      throw makeError('SPECTATOR_NOT_FOUND', 'Spectator session not found in this room.');
    }
    const meta = SPECTATOR_REACTION_MAP[reactionId];
    if (!meta) {
      throw makeError('INVALID_REACTION', 'Unknown spectator reaction.');
    }
    if (spec.lastReactionAt > 0 && now - spec.lastReactionAt < SPECTATOR_REACTION_COOLDOWN_MS) {
      throw makeError('REACTION_COOLDOWN', 'Hold on! Next reaction ready in a moment.');
    }

    spec.lastReactionAt = now;
    const ev: SpectatorReactionEvent = {
      id: crypto.randomUUID(),
      spectatorId: spec.id,
      spectatorName: spec.name,
      reactionId,
      text: meta.text,
      emoji: meta.emoji,
      accentHex: meta.accentHex,
      bgHex: meta.bgHex,
      createdAt: now,
      expiresAt: now + SPECTATOR_REACTION_DISPLAY_MS,
    };

    room.spectatorReactions.push(ev);
    if (room.spectatorReactions.length > 20) {
      room.spectatorReactions.splice(0, room.spectatorReactions.length - 20);
    }

    this.callbacks.onSpectatorReactionTriggered?.(room.roomCode, ev);
    this.callbacks.onRoomUpdated?.(room.roomCode, this.toPublicState(room, now));
    return ev;
  }

  private pushHighlight(room: InternalRoom, highlight: Omit<MatchHighlight, 'id'>): void {
    room.matchHighlights.push({
      id: crypto.randomUUID(),
      ...highlight,
    });
    if (room.matchHighlights.length > 16) {
      room.matchHighlights.shift();
    }
  }

  private selectMatchRecipes(room: InternalRoom): Recipe[] {
    const overrides = this.communityStore?.getContentOverrides();
    const disabledSet = new Set(overrides?.disabledRecipeIds ?? []);
    const roundsCount = room.gameConfig.rounds;
    const filter = room.gameConfig.recipeFilter;

    // Base pool uses core recipes + active seasonal recipes when appropriate
    let pool: Recipe[] = ALL_RECIPES.filter((r) => {
      if (disabledSet.has(r.id)) return false;
      if (!r.seasonalEventId) return true;
      return r.seasonalEventId === room.activeSeasonEventId || filter === 'selected';
    });

    if (filter === 'selected' && room.gameConfig.selectedRecipeIds.length > 0) {
      const selected = room.gameConfig.selectedRecipeIds
        .map((id) => ALL_RECIPES.find((r) => r.id === id))
        .filter((r): r is Recipe => Boolean(r && !disabledSet.has(r.id)));
      if (selected.length > 0) {
        const out: Recipe[] = [];
        for (let i = 0; i < roundsCount; i++) {
          out.push(selected[i % selected.length]);
        }
        return out;
      }
    }

    if (filter === 'fast_food') {
      pool = pool.filter((r) => r.category === 'Fast Food');
    } else if (filter === 'desserts') {
      pool = pool.filter((r) => r.category === 'Desserts' || r.category === 'Sweet Treats');
    } else if (filter === 'indian') {
      pool = pool.filter((r) => r.category === 'Indian Favorites');
    } else if (filter === 'drinks') {
      pool = pool.filter((r) => r.category === 'Drinks');
    }

    if (room.gameConfig.difficulty === 'easy') {
      const easy = pool.filter((r) => r.difficulty <= 2);
      if (easy.length >= roundsCount) pool = easy;
    } else if (room.gameConfig.difficulty === 'hard' || room.gameConfig.difficulty === 'extreme') {
      const hard = pool.filter((r) => r.difficulty >= 2);
      if (hard.length >= roundsCount) pool = hard;
    }

    if (pool.length === 0) {
      pool = [...RECIPES];
    }

    const picked: Recipe[] = [];
    // Ensure active seasonal event includes at least one seasonal showcase recipe if standard/all
    if (
      room.activeSeasonEventId &&
      (filter === 'all' || filter === 'random')
    ) {
      const seasonal = pool.filter((r) => r.seasonalEventId === room.activeSeasonEventId);
      if (seasonal.length > 0) {
        picked.push(shuffleArray(seasonal)[0]);
      }
    }

    const remaining = shuffleArray(pool.filter((r) => !picked.some((p) => p.id === r.id)));
    while (picked.length < roundsCount) {
      if (remaining.length > 0) {
        picked.push(remaining.shift()!);
      } else {
        picked.push(pool[picked.length % pool.length]);
      }
    }
    return shuffleArray(picked);
  }

  private selectMatchDisasters(room: InternalRoom): KitchenDisaster[] {
    const overrides = this.communityStore?.getContentOverrides();
    const disabled = new Set(overrides?.disabledDisasterIds ?? []);
    const active = KITCHEN_DISASTERS.filter((d) => !disabled.has(d.id));
    const pool = active.length > 0 ? active : KITCHEN_DISASTERS;
    const out: KitchenDisaster[] = [];
    while (out.length < room.gameConfig.rounds) {
      out.push(...shuffleArray(pool));
    }
    return out.slice(0, room.gameConfig.rounds);
  }

  private initializeNewMatch(room: InternalRoom, now: number): void {
    this.clearTimers(room);
    room.lobbyCountdownEndsAt = null;
    room.matchInstanceId = crypto.randomUUID();
    room.matchRewardsGranted = false;
    room.matchRewardByPlayer = {};
    room.activeSeasonEventId = this.resolveSeasonId(now);
    room.teamScore = 0;
    room.roundRecipes = this.selectMatchRecipes(room);
    room.roundDisasters = this.selectMatchDisasters(room);
    room.roundNumber = 0;
    room.lastItemTargetedPlayerId = null;
    room.matchHighlights = [];
    room.roundHistory = [];
    room.latestRoundSummary = null;
    room.awards = [];
    room.finalRankings = [];

    if (room.gameConfig.presetShareCode) {
      this.communityStore?.recordPresetPlay(room.gameConfig.presetShareCode);
    }

    room.players.forEach((p) => {
      p.score = 0;
      p.bowl = [];
      p.completedActions = [];
      p.chefMood = 'idle';
      p.lastReaction = null;
      p.activeLobbyBubble = null;
      p.submitted = false;
      p.submitSecondsLeft = 0;
      p.submittedAt = null;
      this.resetPlayerDisasterState(p);
      p.rematchReady = false;
      p.stats = createEmptyPlayerStats();
    });

    this.beginRoundReveal(room, 1, now);
  }

  private resetPlayerDisasterState(p: InternalPlayer): void {
    p.disasterCleared = false;
    p.disasterOutcome = 'pending';
    p.disasterProgress = 0;
    p.disasterDelta = 0;
    p.disasterFeedback = null;
    p.disasterStolenIngredient = null;
    p.stunnedUntil = null;
  }

  private beginRoundReveal(room: InternalRoom, roundNumber: number, now: number): void {
    this.clearTimers(room);
    room.phase = 'ROUND_REVEAL';
    room.roundNumber = roundNumber;
    room.currentRecipe = room.roundRecipes[roundNumber - 1];
    room.activeDisaster = null;
    room.disasterTriggeredAt = null;
    room.disasterEndsAt = null;
    room.disasterEnded = false;
    room.disasterChallenge = null;
    room.disasterTriggerTargetAt = null;
    room.phaseEndsAt = now + ROUND_REVEAL_SECONDS * 1000;
    room.lastActivityAt = now;

    room.players.forEach((p) => {
      p.bowl = [];
      p.completedActions = [];
      p.chefMood = 'idle';
      p.lastReaction = null;
      p.submitted = false;
      p.submitSecondsLeft = 0;
      p.submittedAt = null;
      this.resetPlayerDisasterState(p);
    });

    this.callbacks.onRoomUpdated?.(room.roomCode, this.toPublicState(room, now));

    if (this.useTimers) {
      room.phaseTimer = setTimeout(() => {
        this.beginCookingPhase(room, Date.now());
      }, ROUND_REVEAL_SECONDS * 1000);
    }
  }

  public beginCookingPhase(roomOrCode: InternalRoom | string, now: number = Date.now()): void {
    const room = typeof roomOrCode === 'string' ? this.requireRoom(roomOrCode) : roomOrCode;
    this.clearTimers(room);
    const roundMs = room.gameConfig.cookingSeconds * 1000;
    room.phase = 'COOKING';
    room.roundStartedAt = now;
    room.phaseEndsAt = now + roundMs;
    room.activeDisaster = null;
    room.disasterTriggeredAt = null;
    room.disasterEndsAt = null;
    room.disasterEnded = false;
    room.disasterChallenge = null;
    room.lastActivityAt = now;

    room.players.forEach((p) => {
      p.bowl = [];
      p.completedActions = [];
      p.chefMood = 'idle';
      p.lastReaction = null;
      p.submitted = false;
      p.submitSecondsLeft = 0;
      p.submittedAt = null;
      this.resetPlayerDisasterState(p);
    });

    // Respect chaosLevel & relaxed mode cleanly
    let disasterDelayMs: number | null = null;
    const chaosEnabled = room.gameConfig.chaosLevel !== 'off';
    const shouldRunThisRound =
      chaosEnabled &&
      (room.gameConfig.mode !== 'relaxed' || room.roundNumber % 2 === 1);

    if (shouldRunThisRound) {
      if (roundMs <= 16_000) {
        disasterDelayMs = 4000 + crypto.randomInt(0, 2500);
      } else if (room.gameConfig.chaosLevel === 'maximum' || room.gameConfig.mode === 'chaos') {
        disasterDelayMs = 4500 + crypto.randomInt(0, 3000);
      } else {
        disasterDelayMs = 7000 + crypto.randomInt(0, 6000);
      }
      room.disasterTriggerTargetAt = now + disasterDelayMs;
    } else {
      room.disasterTriggerTargetAt = null;
    }

    this.callbacks.onRoomUpdated?.(room.roomCode, this.toPublicState(room, now));

    if (this.useTimers) {
      if (disasterDelayMs !== null) {
        room.disasterTimer = setTimeout(() => {
          this.triggerRoundDisaster(room, Date.now());
        }, disasterDelayMs);
      }

      room.phaseTimer = setTimeout(() => {
        this.finishCookingPhase(room, Date.now());
      }, roundMs);
    }
  }

  public triggerRoundDisaster(
    roomOrCode: InternalRoom | string,
    now: number = Date.now()
  ): KitchenDisaster | null {
    const room = typeof roomOrCode === 'string' ? this.requireRoom(roomOrCode) : roomOrCode;
    if (room.phase !== 'COOKING' || room.activeDisaster) return null;

    const disaster = room.roundDisasters[room.roundNumber - 1] ?? KITCHEN_DISASTERS[0];
    const endsAt =
      room.phaseEndsAt > now
        ? Math.min(room.phaseEndsAt, now + disaster.durationMs)
        : now + disaster.durationMs;

    room.activeDisaster = disaster;
    room.disasterTriggeredAt = now;
    room.disasterEndsAt = endsAt;
    room.disasterEnded = false;
    room.disasterChallenge = null;
    room.lastActivityAt = now;

    const knockedIngredientByPlayer: Record<string, string | null> = {};

    if (disaster.id === 'POWER_OUTAGE') {
      const reqPool = room.currentRecipe?.requiredIngredients ?? [];
      const targetIngredientId =
        reqPool.length > 0
          ? reqPool[crypto.randomInt(0, reqPool.length)]
          : INGREDIENTS[0].id;
      const distractorPool = INGREDIENTS.filter((item) => item.id !== targetIngredientId);
      const pickedDistractors = shuffleArray(
        distractorPool,
        () => crypto.randomInt(0, 1_000_000) / 1_000_000
      )
        .slice(0, 3)
        .map((item) => item.id);
      const silhouetteOptions = shuffleArray(
        [targetIngredientId, ...pickedDistractors],
        () => crypto.randomInt(0, 1_000_000) / 1_000_000
      );
      room.disasterChallenge = {
        targetIngredientId,
        silhouetteOptions,
      };
    }

    // Fairly choose at most 1 pigeon snatch target who wasn't targeted consecutively
    let pigeonVictimId: string | null = null;
    if (disaster.id === 'HUNGRY_PIGEON') {
      const unsubmittedWithExtras = room.players.filter(
        (p) => !p.submitted && p.bowl.length >= 2
      );
      const nonConsecutive = unsubmittedWithExtras.filter(
        (p) => p.id !== room.lastItemTargetedPlayerId
      );
      const pool = nonConsecutive.length > 0 ? nonConsecutive : unsubmittedWithExtras;
      if (pool.length > 0) {
        const minLost = Math.min(...pool.map((p) => p.stats.ingredientsLostToDisaster));
        const fairest = pool.filter((p) => p.stats.ingredientsLostToDisaster === minLost);
        const picked = fairest[crypto.randomInt(0, fairest.length)];
        // Do not repeatedly hit the exact same player if everyone else had fewer losses or no extras
        if (
          picked &&
          (picked.id !== room.lastItemTargetedPlayerId || room.players.filter((p) => !p.submitted).length === 1)
        ) {
          pigeonVictimId = picked.id;
        }
      }
    }

    for (const player of room.players) {
      this.resetPlayerDisasterState(player);

      if (player.submitted) {
        player.disasterOutcome = 'survived';
        player.disasterCleared = true;
        player.disasterDelta = 0;
        player.disasterFeedback = 'Plated safely before chaos!';
        knockedIngredientByPlayer[player.id] = null;
        continue;
      }

      if (disaster.id === 'HUNGRY_PIGEON') {
        if (player.id === pigeonVictimId && player.bowl.length >= 2) {
          const removeIdx = crypto.randomInt(0, player.bowl.length);
          const [stolenId] = player.bowl.splice(removeIdx, 1);
          player.disasterStolenIngredient = stolenId;
          player.stats.ingredientsLostToDisaster += 1;
          room.lastItemTargetedPlayerId = player.id;
          knockedIngredientByPlayer[player.id] = stolenId;
          player.chefMood = 'panic';
          player.lastReaction = 'A pigeon snatched an ingredient!';
        } else {
          knockedIngredientByPlayer[player.id] = null;
          player.chefMood = 'panic';
          player.lastReaction = 'Watch out, hungry pigeon!';
        }
      } else {
        knockedIngredientByPlayer[player.id] = null;
        player.chefMood = 'panic';
        if (disaster.id === 'STOVE_FIRE') {
          player.lastReaction = 'Fire on the stove!';
        } else if (disaster.id === 'TOMATO_ATTACK') {
          player.lastReaction = 'Duck! Flying tomatoes!';
        } else if (disaster.id === 'BUTTER_SLIP') {
          player.lastReaction = 'Whoa, butter on the floor!';
        } else if (disaster.id === 'BLENDER_EXPLOSION') {
          player.lastReaction = 'Hold the blender lid!';
        } else {
          player.lastReaction = 'Lights out in the kitchen!';
        }
      }
    }

    if (this.useTimers) {
      if (room.disasterEndTimer) {
        clearTimeout(room.disasterEndTimer);
      }
      const durationMs = Math.max(250, endsAt - now);
      room.disasterEndTimer = setTimeout(() => {
        this.expireRoundDisaster(room, Date.now());
      }, durationMs);
    }

    this.callbacks.onDisasterTriggered?.(
      room.roomCode,
      disaster,
      endsAt,
      room.disasterChallenge,
      knockedIngredientByPlayer
    );
    this.callbacks.onRoomUpdated?.(room.roomCode, this.toPublicState(room, now));
    return disaster;
  }

  private ensureNotStunned(player: InternalPlayer, now: number): void {
    if (player.stunnedUntil && now < player.stunnedUntil) {
      throw makeError(
        'SLIPPED_STUNNED',
        'You slipped on melted butter! Recover your balance first.'
      );
    }
  }

  public selectIngredient(
    roomCode: string,
    playerId: string,
    ingredientId: string,
    now: number = Date.now()
  ): PublicRoomState {
    const room = this.requireRoom(roomCode);
    if (room.phase !== 'COOKING') {
      throw makeError('NOT_COOKING', 'Wait for the cooking bell before grabbing ingredients!');
    }
    if (!INGREDIENT_MAP[ingredientId]) {
      throw makeError('INVALID_INGREDIENT', 'That ingredient does not exist in this pantry.');
    }
    const player = this.requirePlayer(room, playerId);
    this.ensureNotStunned(player, now);
    if (player.submitted) {
      throw makeError('ALREADY_SUBMITTED', 'Your dish is already plated!');
    }
    if (player.bowl.includes(ingredientId)) {
      throw makeError('ALREADY_IN_BOWL', 'That ingredient is already on your counter!');
    }
    if (player.bowl.length >= MAX_BOWL_SIZE) {
      throw makeError('BOWL_FULL', `Prep counter holds at most ${MAX_BOWL_SIZE} ingredients!`);
    }

    player.bowl.push(ingredientId);
    const recipe = room.currentRecipe;
    if (recipe) {
      if (ingredientId === recipe.decoyTrap) {
        player.chefMood = 'oops';
        player.lastReaction = 'Chef, what are you doing?!';
      } else if (
        !recipe.requiredIngredients.includes(ingredientId) &&
        ingredientId !== recipe.bonusIngredient
      ) {
        player.chefMood = 'oops';
        player.lastReaction =
          ingredientId === 'mozzarella' ? 'Oops, the cheese escaped!' : 'Wait, wrong ingredient!';
      } else if (ingredientId === recipe.bonusIngredient) {
        player.chefMood = 'happy';
        player.lastReaction = 'Ooh, bonus garnish!';
      } else if (recipe.requiredIngredients.every((req) => player.bowl.includes(req))) {
        player.chefMood = 'happy';
        player.lastReaction = 'All ingredients prepped!';
      } else {
        player.chefMood = 'cooking';
        player.lastReaction =
          ingredientId === 'mozzarella' ? 'Melty cheese ready!' : 'Fresh onto the counter!';
      }
    }
    room.lastActivityAt = now;

    const state = this.toPublicState(room, now, playerId);
    this.callbacks.onRoomUpdated?.(room.roomCode, this.toPublicState(room, now));
    return state;
  }

  public removeIngredient(
    roomCode: string,
    playerId: string,
    ingredientId: string,
    now: number = Date.now()
  ): PublicRoomState {
    const room = this.requireRoom(roomCode);
    if (room.phase !== 'COOKING') {
      throw makeError('NOT_COOKING', 'Cannot change counter right now.');
    }
    const player = this.requirePlayer(room, playerId);
    this.ensureNotStunned(player, now);
    if (player.submitted) {
      throw makeError('ALREADY_SUBMITTED', 'Your dish is already plated!');
    }

    player.bowl = player.bowl.filter((id) => id !== ingredientId);
    player.chefMood = 'idle';
    player.lastReaction =
      ingredientId === 'mozzarella' ? 'Oops, the cheese escaped!' : 'Swapped out!';
    room.lastActivityAt = now;

    const state = this.toPublicState(room, now, playerId);
    this.callbacks.onRoomUpdated?.(room.roomCode, this.toPublicState(room, now));
    return state;
  }

  public clearBowl(
    roomCode: string,
    playerId: string,
    now: number = Date.now()
  ): PublicRoomState {
    const room = this.requireRoom(roomCode);
    if (room.phase !== 'COOKING') {
      throw makeError('NOT_COOKING', 'Cannot empty counter right now.');
    }
    const player = this.requirePlayer(room, playerId);
    this.ensureNotStunned(player, now);
    if (player.submitted) {
      throw makeError('ALREADY_SUBMITTED', 'Your dish is already plated!');
    }

    player.bowl = [];
    player.chefMood = 'idle';
    player.lastReaction = 'Fresh counter ready!';
    room.lastActivityAt = now;

    const state = this.toPublicState(room, now, playerId);
    this.callbacks.onRoomUpdated?.(room.roomCode, this.toPublicState(room, now));
    return state;
  }

  public performCookingAction(
    roomCode: string,
    playerId: string,
    input: {
      action: CookingActionType;
      meterValue?: number;
      fillLevel?: number;
      placedCount?: number;
    },
    now: number = Date.now()
  ): PublicRoomState {
    const room = this.requireRoom(roomCode);
    if (room.phase !== 'COOKING') {
      throw makeError('NOT_COOKING', 'Wait for the cooking bell before prepping!');
    }
    if (!VALID_COOKING_ACTIONS.includes(input.action)) {
      throw makeError('INVALID_COOKING_ACTION', 'Unknown cooking station action.');
    }

    const player = this.requirePlayer(room, playerId);
    this.ensureNotStunned(player, now);
    if (player.submitted) {
      throw makeError('ALREADY_SUBMITTED', 'Your dish is already plated!');
    }
    if (player.bowl.length === 0) {
      throw makeError(
        'NEED_INGREDIENTS',
        'Put at least 1 ingredient on your counter before cooking!'
      );
    }
    if (player.completedActions.some((a) => a.action === input.action)) {
      throw makeError(
        'ACTION_ALREADY_DONE',
        'You already completed this cooking action in this round!'
      );
    }

    let quality: CookingActionQuality = 'good';
    let points = 0;
    let feedback = '';

    if (input.action === 'chop') {
      if (typeof input.meterValue !== 'number' || !Number.isFinite(input.meterValue)) {
        throw makeError('INVALID_ACTION_DATA', 'Missing chop timing value.');
      }
      const val = Math.max(0, Math.min(100, input.meterValue));
      const diff = Math.abs(val - 50);
      if (diff <= 14) {
        quality = 'perfect';
        points = 15;
        feedback = 'Perfect chop!';
      } else if (diff <= 28) {
        quality = 'good';
        points = 8;
        feedback = 'Nice even slices!';
      } else {
        quality = 'oops';
        points = 0;
        feedback = 'Chef, what are you doing?!';
      }
    } else if (input.action === 'mix') {
      if (typeof input.fillLevel !== 'number' || !Number.isFinite(input.fillLevel)) {
        throw makeError('INVALID_ACTION_DATA', 'Missing mixing gauge value.');
      }
      const val = Math.max(0, Math.min(130, input.fillLevel));
      if (val >= 75 && val <= 105) {
        quality = 'perfect';
        points = 15;
        feedback = 'Silky smooth mix!';
      } else if (val > 105) {
        quality = 'oops';
        points = 2;
        feedback = 'Too much stirring!';
      } else if (val >= 45) {
        quality = 'good';
        points = 8;
        feedback = 'Nicely stirred!';
      } else {
        quality = 'oops';
        points = 0;
        feedback = 'Needs more whisking!';
      }
    } else if (input.action === 'fry') {
      if (typeof input.meterValue !== 'number' || !Number.isFinite(input.meterValue)) {
        throw makeError('INVALID_ACTION_DATA', 'Missing pan temperature value.');
      }
      const val = Math.max(0, Math.min(100, input.meterValue));
      if (val >= 55 && val <= 80) {
        quality = 'perfect';
        points = 15;
        feedback = 'Golden sizzle!';
      } else if (val > 80 && val <= 92) {
        quality = 'good';
        points = 8;
        feedback = 'Almost burned it!';
      } else if (val > 92) {
        quality = 'oops';
        points = 0;
        feedback = 'Almost burned it!';
      } else if (val >= 35) {
        quality = 'good';
        points = 8;
        feedback = 'Warm & toasty!';
      } else {
        quality = 'oops';
        points = 0;
        feedback = 'Pan was still chilly!';
      }
    } else {
      if (typeof input.placedCount !== 'number' || !Number.isFinite(input.placedCount)) {
        throw makeError('INVALID_ACTION_DATA', 'Missing plating count.');
      }
      const count = Math.max(0, Math.min(3, Math.floor(input.placedCount)));
      if (count >= 3) {
        quality = 'perfect';
        points = 15;
        feedback = 'That looks delicious!';
      } else if (count === 2) {
        quality = 'good';
        points = 8;
        feedback = 'Cute plating!';
      } else {
        quality = 'oops';
        points = 0;
        feedback = 'Chef, what are you doing?!';
      }
    }

    player.completedActions.push({
      action: input.action,
      quality,
      points,
      feedback,
    });
    player.chefMood = quality === 'oops' ? 'oops' : 'happy';
    player.lastReaction = feedback;
    room.lastActivityAt = now;

    const state = this.toPublicState(room, now, playerId);
    this.callbacks.onRoomUpdated?.(room.roomCode, this.toPublicState(room, now));
    return state;
  }

  public performDisasterAction(
    roomCode: string,
    playerId: string,
    input: {
      actionType: DisasterActionType;
      timingValue?: number;
      hits?: number;
      balanced?: boolean;
      ingredientId?: string;
    },
    now: number = Date.now()
  ): PublicRoomState {
    const room = this.requireRoom(roomCode);
    if (room.phase !== 'COOKING') {
      throw makeError('NOT_COOKING', 'No active kitchen disaster right now.');
    }
    const disaster = room.activeDisaster;
    if (!disaster) {
      throw makeError('NO_DISASTER', 'The kitchen is calm at the moment!');
    }
    if (room.disasterEnded) {
      throw makeError('DISASTER_EXPIRED', 'That kitchen disaster has already ended!');
    }
    if (room.disasterEndsAt !== null && now > room.disasterEndsAt) {
      this.expireRoundDisaster(room, now);
      throw makeError('DISASTER_EXPIRED', 'Time ran out on the kitchen disaster!');
    }

    const player = this.requirePlayer(room, playerId);
    if (player.submitted) {
      throw makeError('ALREADY_SUBMITTED', 'Your dish is already plated!');
    }
    if (player.disasterOutcome !== 'pending') {
      throw makeError(
        'DISASTER_ALREADY_RESOLVED',
        'You already resolved this kitchen disaster!'
      );
    }

    const expectedAction = EXPECTED_DISASTER_ACTION[disaster.id];
    if (input.actionType !== expectedAction) {
      throw makeError(
        'INVALID_DISASTER_ACTION',
        'That action does not match the current kitchen disaster.'
      );
    }

    switch (disaster.id) {
      case 'STOVE_FIRE': {
        player.disasterProgress = Math.min(disaster.clicksNeeded, player.disasterProgress + 1);
        if (player.disasterProgress >= disaster.clicksNeeded) {
          player.disasterOutcome = 'survived';
          player.disasterCleared = true;
          player.disasterDelta = disaster.bonusPoints;
          player.disasterFeedback = `Flames extinguished! +${disaster.bonusPoints} pts!`;
          player.stats.disastersCleared += 1;
          player.chefMood = 'happy';
          player.lastReaction = 'Fire out! Phew!';
        } else {
          player.chefMood = 'cooking';
          player.lastReaction = `Extinguishing (${player.disasterProgress}/${disaster.clicksNeeded})!`;
        }
        break;
      }

      case 'HUNGRY_PIGEON': {
        if (typeof input.timingValue !== 'number' || !Number.isFinite(input.timingValue)) {
          throw makeError('INVALID_ACTION_DATA', 'Missing pigeon net timing value.');
        }
        const val = Math.max(0, Math.min(100, input.timingValue));
        if (val >= 35 && val <= 65) {
          player.disasterOutcome = 'survived';
          player.disasterCleared = true;
          player.disasterDelta = disaster.bonusPoints;
          const rescued = player.disasterStolenIngredient;
          if (
            rescued &&
            INGREDIENT_MAP[rescued] &&
            !player.bowl.includes(rescued) &&
            player.bowl.length < MAX_BOWL_SIZE
          ) {
            player.bowl.push(rescued);
          }
          player.disasterStolenIngredient = null;
          player.disasterFeedback = rescued
            ? `Caught pigeon & rescued ${INGREDIENT_MAP[rescued]?.name ?? 'ingredient'}! +${disaster.bonusPoints} pts!`
            : `Pigeon caught! +${disaster.bonusPoints} pts!`;
          player.stats.disastersCleared += 1;
          player.chefMood = 'happy';
          player.lastReaction = 'Nice catch! Shoo, pigeon!';
        } else {
          player.disasterOutcome = 'failed';
          player.disasterCleared = false;
          player.disasterDelta = -disaster.penaltyPoints;
          player.disasterFeedback = `Pigeon escaped! -${disaster.penaltyPoints} pts!`;
          player.chefMood = 'oops';
          player.lastReaction = 'Hey, bring my ingredient back!';
        }
        break;
      }

      case 'TOMATO_ATTACK': {
        if (typeof input.hits !== 'number' || !Number.isFinite(input.hits)) {
          throw makeError('INVALID_ACTION_DATA', 'Missing tomato dodge result.');
        }
        const hits = Math.max(0, Math.min(5, Math.floor(input.hits)));
        if (hits === 0) {
          player.disasterOutcome = 'survived';
          player.disasterCleared = true;
          player.disasterDelta = disaster.bonusPoints;
          player.disasterFeedback = `Dodged every tomato! +${disaster.bonusPoints} pts!`;
          player.stats.disastersCleared += 1;
          player.chefMood = 'happy';
          player.lastReaction = 'Matrix chef dodges!';
        } else {
          const penalty = Math.min(12, hits * 4);
          player.disasterOutcome = 'failed';
          player.disasterCleared = false;
          player.disasterDelta = -penalty;
          player.disasterFeedback = `Splat! Hit by ${hits} tomato${hits > 1 ? 'es' : ''}! -${penalty} pts!`;
          player.chefMood = 'oops';
          player.lastReaction = 'Splat! Tomatoes everywhere!';
        }
        break;
      }

      case 'BUTTER_SLIP': {
        if (typeof input.balanced !== 'boolean') {
          throw makeError('INVALID_ACTION_DATA', 'Missing balance challenge result.');
        }
        if (input.balanced) {
          player.disasterOutcome = 'survived';
          player.disasterCleared = true;
          player.disasterDelta = disaster.bonusPoints;
          player.disasterFeedback = `Kept your balance! +${disaster.bonusPoints} pts!`;
          player.stats.disastersCleared += 1;
          player.chefMood = 'happy';
          player.lastReaction = 'Fancy footwork, chef!';
        } else {
          player.disasterOutcome = 'failed';
          player.disasterCleared = false;
          player.disasterDelta = -disaster.penaltyPoints;
          // Keep stun brief (1.5s) and never stun near the end of a round so recipes can be plated
          const canStillCompleteSafely = room.phaseEndsAt - now > 4000;
          player.stunnedUntil = canStillCompleteSafely ? now + 1500 : null;
          player.disasterFeedback = canStillCompleteSafely
            ? `Slipped on butter! 1.5s pause (-${disaster.penaltyPoints} pts)!`
            : `Slipped on butter! (-${disaster.penaltyPoints} pts)`;
          player.chefMood = 'oops';
          player.lastReaction = 'Whoa! Butter wipeout!';
        }
        break;
      }

      case 'BLENDER_EXPLOSION': {
        if (typeof input.timingValue !== 'number' || !Number.isFinite(input.timingValue)) {
          throw makeError('INVALID_ACTION_DATA', 'Missing blender stop timing.');
        }
        const val = Math.max(0, Math.min(100, input.timingValue));
        if (val >= 36 && val <= 64) {
          player.disasterOutcome = 'survived';
          player.disasterCleared = true;
          player.disasterDelta = disaster.bonusPoints;
          player.disasterFeedback = `Lid locked in time! +${disaster.bonusPoints} pts!`;
          player.stats.disastersCleared += 1;
          player.chefMood = 'happy';
          player.lastReaction = 'Blender tamed!';
        } else {
          player.disasterOutcome = 'failed';
          player.disasterCleared = false;
          player.disasterDelta = -disaster.penaltyPoints;
          let lostName: string | null = null;
          const notRepeatedTarget = player.id !== room.lastItemTargetedPlayerId;
          if (player.bowl.length >= 2 && notRepeatedTarget) {
            const removeIdx = crypto.randomInt(0, player.bowl.length);
            const [removedId] = player.bowl.splice(removeIdx, 1);
            player.disasterStolenIngredient = removedId;
            player.stats.ingredientsLostToDisaster += 1;
            room.lastItemTargetedPlayerId = player.id;
            lostName = INGREDIENT_MAP[removedId]?.name ?? removedId;
            player.lastReaction =
              removedId === 'mozzarella'
                ? 'Oops, the cheese escaped!'
                : `Kaboom! ${lostName} flew out!`;
          } else {
            player.lastReaction = 'Kaboom! Smoothies on the ceiling!';
          }
          player.disasterFeedback = lostName
            ? `Blender blast! Lost ${lostName} & -${disaster.penaltyPoints} pts!`
            : `Blender exploded! -${disaster.penaltyPoints} pts!`;
          player.chefMood = 'oops';
        }
        break;
      }

      case 'POWER_OUTAGE': {
        if (typeof input.ingredientId !== 'string' || !room.disasterChallenge) {
          throw makeError('INVALID_ACTION_DATA', 'Missing ingredient silhouette guess.');
        }
        if (!room.disasterChallenge.silhouetteOptions.includes(input.ingredientId)) {
          throw makeError('INVALID_INGREDIENT', 'Pick one of the silhouette cards!');
        }
        if (input.ingredientId === room.disasterChallenge.targetIngredientId) {
          player.disasterOutcome = 'survived';
          player.disasterCleared = true;
          player.disasterDelta = disaster.bonusPoints;
          player.disasterFeedback = `Spot on! Lights back on +${disaster.bonusPoints} pts!`;
          player.stats.disastersCleared += 1;
          player.chefMood = 'happy';
          player.lastReaction = 'Found it in the dark!';
        } else {
          player.disasterOutcome = 'failed';
          player.disasterCleared = false;
          player.disasterDelta = -disaster.penaltyPoints;
          player.disasterFeedback = `Wrong silhouette! -${disaster.penaltyPoints} pts!`;
          player.chefMood = 'oops';
          player.lastReaction = 'Wait, what did I just grab?!';
        }
        break;
      }
    }

    room.lastActivityAt = now;

    // If every unsubmitted player has now resolved, conclude the disaster early cleanly
    const anyPending = room.players.some(
      (p) => !p.submitted && p.disasterOutcome === 'pending'
    );
    if (!anyPending) {
      room.disasterEnded = true;
      if (room.disasterEndTimer) {
        clearTimeout(room.disasterEndTimer);
        room.disasterEndTimer = null;
      }
    }

    const state = this.toPublicState(room, now, playerId);
    this.callbacks.onRoomUpdated?.(room.roomCode, this.toPublicState(room, now));
    return state;
  }

  public expireRoundDisaster(
    roomOrCode: InternalRoom | string,
    now: number = Date.now()
  ): void {
    const room = typeof roomOrCode === 'string' ? this.requireRoom(roomOrCode) : roomOrCode;
    if (!room.activeDisaster || room.disasterEnded) return;

    if (room.disasterEndTimer) {
      clearTimeout(room.disasterEndTimer);
      room.disasterEndTimer = null;
    }

    const disaster = room.activeDisaster;
    room.disasterEnded = true;
    room.lastActivityAt = now;

    for (const player of room.players) {
      if (!player.submitted && player.disasterOutcome === 'pending') {
        player.disasterOutcome = 'failed';
        player.disasterCleared = false;
        player.disasterDelta = -disaster.penaltyPoints;
        const canLoseExtra =
          player.bowl.length >= 2 && player.id !== room.lastItemTargetedPlayerId;
        if (disaster.id === 'BLENDER_EXPLOSION' && canLoseExtra) {
          const removeIdx = crypto.randomInt(0, player.bowl.length);
          const [removedId] = player.bowl.splice(removeIdx, 1);
          player.disasterStolenIngredient = removedId;
          player.stats.ingredientsLostToDisaster += 1;
          room.lastItemTargetedPlayerId = player.id;
          const lostName = INGREDIENT_MAP[removedId]?.name ?? removedId;
          player.disasterFeedback = `Time up! Lost ${lostName} & -${disaster.penaltyPoints} pts!`;
        } else {
          player.disasterFeedback = `Time up! -${disaster.penaltyPoints} pts!`;
        }
        player.chefMood = 'oops';
        player.lastReaction = 'Too slow on the crisis!';
      }
    }

    this.callbacks.onRoomUpdated?.(room.roomCode, this.toPublicState(room, now));
  }

  public clearDisaster(
    roomCode: string,
    playerId: string,
    now: number = Date.now()
  ): PublicRoomState {
    const room = this.requireRoom(roomCode);
    if (room.phase !== 'COOKING') {
      throw makeError('NOT_COOKING', 'No active kitchen disaster right now.');
    }
    const disaster = room.activeDisaster;
    if (!disaster) {
      throw makeError('NO_DISASTER', 'The kitchen is calm at the moment!');
    }
    if (room.disasterEnded) {
      throw makeError('DISASTER_EXPIRED', 'That kitchen disaster has already ended!');
    }
    const player = this.requirePlayer(room, playerId);
    if (player.disasterOutcome !== 'pending') {
      throw makeError('DISASTER_ALREADY_RESOLVED', 'Disaster already resolved for you!');
    }

    player.disasterProgress = disaster.clicksNeeded;
    player.disasterOutcome = 'survived';
    player.disasterCleared = true;
    player.disasterDelta = disaster.bonusPoints;
    player.disasterFeedback = `Crisis tamed! +${disaster.bonusPoints} pts!`;
    player.stats.disastersCleared += 1;
    player.chefMood = 'happy';
    player.lastReaction = 'Crisis tamed, Chef!';
    room.lastActivityAt = now;

    const state = this.toPublicState(room, now, playerId);
    this.callbacks.onRoomUpdated?.(room.roomCode, this.toPublicState(room, now));
    return state;
  }

  public submitDish(
    roomCode: string,
    playerId: string,
    now: number = Date.now()
  ): PublicRoomState {
    const room = this.requireRoom(roomCode);
    if (room.phase !== 'COOKING') {
      throw makeError('NOT_COOKING', 'Plating window has closed!');
    }
    const player = this.requirePlayer(room, playerId);
    this.ensureNotStunned(player, now);
    if (player.submitted) {
      return this.toPublicState(room, now, playerId);
    }
    if (player.bowl.length === 0) {
      throw makeError(
        'EMPTY_PLATE',
        'Add at least 1 ingredient to your serving counter before ringing the bell!'
      );
    }
    if (player.bowl.some((id) => !INGREDIENT_MAP[id])) {
      throw makeError('INVALID_INGREDIENT', 'Invalid ingredient detected on serving plate.');
    }

    const roundSecondsTotal = room.gameConfig.cookingSeconds;
    const secondsLeft = Math.max(
      0,
      Math.min(roundSecondsTotal, Math.ceil((room.phaseEndsAt - now) / 1000))
    );
    player.submitted = true;
    player.submitSecondsLeft = secondsLeft;
    player.submittedAt = now;
    player.chefMood = 'happy';
    player.lastReaction = 'That looks delicious!';
    room.lastActivityAt = now;

    // Capture last-second clutch submit highlight
    if (secondsLeft <= 3) {
      this.pushHighlight(room, {
        type: 'last_second',
        roundNumber: room.roundNumber,
        title: 'Buzzer-Beater Serve!',
        description: `${player.name} rang the service bell with ${secondsLeft}s on the clock!`,
        playerId: player.id,
        playerName: player.name,
        chefId: player.chefId,
        badgeText: `${secondsLeft}s LEFT!`,
        accentHex: '#EA580C',
        bgHex: '#FFE5D4',
        createdAt: now,
      });
    }

    const allSubmitted = room.players.every((p) => p.submitted);
    const state = this.toPublicState(room, now, playerId);
    this.callbacks.onRoomUpdated?.(room.roomCode, this.toPublicState(room, now));

    if (allSubmitted) {
      if (this.useTimers) {
        if (!room.earlyFinishTimer) {
          room.earlyFinishTimer = setTimeout(() => {
            this.finishCookingPhase(room, Date.now());
          }, 900);
        }
      } else {
        this.finishCookingPhase(room, now);
      }
    }

    return state;
  }

  public finishCookingPhase(
    roomOrCode: InternalRoom | string,
    now: number = Date.now()
  ): RoundSummary {
    const room = typeof roomOrCode === 'string' ? this.requireRoom(roomOrCode) : roomOrCode;
    // Idempotency guard: prevent duplicate scoring/roundHistory if timer & early submit race or repeat
    if (
      room.phase !== 'COOKING' &&
      room.latestRoundSummary &&
      room.latestRoundSummary.roundNumber === room.roundNumber
    ) {
      return room.latestRoundSummary;
    }
    this.clearTimers(room);

    const recipe = room.currentRecipe ?? RECIPES[0];
    const disaster = room.activeDisaster;
    const requiredSet = new Set(recipe.requiredIngredients);

    const roundScores: PlayerRoundScore[] = room.players.map((player) => {
      const uniqueBowl = Array.from(new Set(player.bowl));
      const matchedRequired = uniqueBowl.filter((id) => requiredSet.has(id)).length;
      const bonusMatched = uniqueBowl.includes(recipe.bonusIngredient);
      const wrongIngredients = uniqueBowl.filter(
        (id) => !requiredSet.has(id) && id !== recipe.bonusIngredient
      );
      const decoyHit = wrongIngredients.includes(recipe.decoyTrap);
      const exactMatch =
        matchedRequired === recipe.requiredIngredients.length &&
        wrongIngredients.length === 0;

      let points = 0;

      // Required ingredients: +40 each
      points += matchedRequired * 40;

      // Exact completion bonus: +100 (or disabled via custom rule)
      if (exactMatch && room.gameConfig.perfectBonusEnabled) {
        points += 100;
      }

      // Bonus garnish: +45
      if (bonusMatched) {
        points += 45;
      }

      // Wrong ingredients & decoy traps (respecting custom rule toggle + difficulty tier)
      if (room.gameConfig.mistakePenaltyEnabled) {
        const wrongPen = room.gameConfig.difficulty === 'extreme' ? 30 : room.gameConfig.difficulty === 'hard' ? 25 : 20;
        points -= wrongIngredients.length * wrongPen;
        if (decoyHit) {
          points -= 15;
        }
      }

      // Speed bonus if enabled & submitted with >= half of required ingredients
      const speedBonus =
        room.gameConfig.speedBonusEnabled &&
        player.submitted &&
        matchedRequired >= Math.ceil(recipe.requiredIngredients.length / 2)
          ? player.submitSecondsLeft * 2
          : 0;
      points += speedBonus;

      // Cooking station mastery bonus
      const cookingBonus = player.completedActions.reduce((sum, item) => sum + item.points, 0);
      points += cookingBonus;

      // Disaster delta
      let disasterDelta = 0;
      if (disaster) {
        const submittedSafelyBeforeDisaster =
          player.submitted &&
          player.submittedAt !== null &&
          room.disasterTriggeredAt !== null &&
          player.submittedAt < room.disasterTriggeredAt;

        if (submittedSafelyBeforeDisaster) {
          disasterDelta = 0;
        } else if (
          player.disasterOutcome === 'survived' ||
          player.disasterOutcome === 'failed'
        ) {
          disasterDelta = player.disasterDelta;
        } else {
          disasterDelta = -disaster.penaltyPoints;
        }
        points += disasterDelta;
      }

      // Unsubmitted penalty
      if (!player.submitted && uniqueBowl.length > 0) {
        points = Math.floor(points * 0.5);
      }

      const roundPoints = Math.max(0, points);
      player.score += roundPoints;
      if (room.gameConfig.teamScoring) {
        room.teamScore += roundPoints;
      }

      // Update player telemetry
      player.stats.totalMatchedRequired += matchedRequired;
      player.stats.totalPossibleRequired += recipe.requiredIngredients.length;
      player.stats.totalWrongIngredients += wrongIngredients.length;
      if (decoyHit) player.stats.decoysHit += 1;
      if (bonusMatched) player.stats.bonusesMatched += 1;
      if (player.submitted) {
        player.stats.submissionsCount += 1;
        player.stats.totalSubmitSecondsLeft += player.submitSecondsLeft;
        if (player.submitSecondsLeft >= 15) player.stats.fastSubmits += 1;
      }

      let dishVerdict = 'Kitchen Hazard';
      if (!player.submitted) {
        dishVerdict = uniqueBowl.length > 0 ? 'Forgot to Serve!' : 'Empty Plate!';
      } else if (decoyHit) {
        dishVerdict = 'Suspicious Garnish!';
      } else if (exactMatch && bonusMatched) {
        dishVerdict = 'Michelin Miracle!';
      } else if (exactMatch) {
        dishVerdict = "Chef's Kiss!";
      } else if (matchedRequired >= recipe.requiredIngredients.length - 1 && wrongIngredients.length <= 1) {
        dishVerdict = 'Tastily Chaotic';
      } else if (matchedRequired >= 1) {
        dishVerdict = 'Mystery Stew';
      }

      return {
        playerId: player.id,
        playerName: player.name,
        chefId: player.chefId,
        cosmetics: { ...player.cosmetics },
        submitted: player.submitted,
        bowl: uniqueBowl,
        matchedRequired,
        totalRequired: recipe.requiredIngredients.length,
        exactMatch,
        bonusMatched,
        wrongCount: wrongIngredients.length,
        decoyHit,
        completedActions: [...player.completedActions],
        cookingBonus,
        disasterCleared: player.disasterCleared,
        disasterDelta,
        speedBonus,
        roundPoints,
        totalPoints: player.score,
        dishVerdict,
        submitSecondsLeft: player.submitSecondsLeft,
      };
    });

    // Capture automated round Match Highlights
    const michelinChef = roundScores.find((s) => s.exactMatch && s.bonusMatched && s.submitted);
    if (michelinChef) {
      this.pushHighlight(room, {
        type: 'perfect_recipe',
        roundNumber: room.roundNumber,
        title: `Michelin Miracle: ${recipe.name}`,
        description: `${michelinChef.playerName} nailed every ingredient + the secret garnish for ${michelinChef.roundPoints} pts!`,
        playerId: michelinChef.playerId,
        playerName: michelinChef.playerName,
        chefId: michelinChef.chefId,
        badgeText: 'PERFECT DISH!',
        accentHex: '#159A73',
        bgHex: '#CFF5E7',
        createdAt: now,
      });
    }

    const fastestSubmitted = [...roundScores]
      .filter((s) => s.submitted && s.exactMatch)
      .sort((a, b) => b.submitSecondsLeft - a.submitSecondsLeft)[0];
    if (fastestSubmitted && fastestSubmitted.submitSecondsLeft >= Math.max(8, room.gameConfig.cookingSeconds - 15)) {
      const cookSecs = Math.max(1, room.gameConfig.cookingSeconds - fastestSubmitted.submitSecondsLeft);
      this.pushHighlight(room, {
        type: 'fastest_recipe',
        roundNumber: room.roundNumber,
        title: 'Lightning Service!',
        description: `${fastestSubmitted.playerName} plated ${recipe.name} in ${cookSecs}s!`,
        playerId: fastestSubmitted.playerId,
        playerName: fastestSubmitted.playerName,
        chefId: fastestSubmitted.chefId,
        badgeText: `${cookSecs}s COOK`,
        accentHex: '#0284C7',
        bgHex: '#E0F2FE',
        createdAt: now,
      });
    }

    const funniestOops = roundScores.find((s) => s.decoyHit || s.wrongCount >= 2);
    if (funniestOops) {
      this.pushHighlight(room, {
        type: 'cooking_mistake',
        roundNumber: room.roundNumber,
        title: 'Suspicious Ingredient Alert!',
        description: funniestOops.decoyHit
          ? `${funniestOops.playerName} snuck the decoy trap into ${recipe.name}!`
          : `${funniestOops.playerName} tossed ${funniestOops.wrongCount} mystery extras onto the plate!`,
        playerId: funniestOops.playerId,
        playerName: funniestOops.playerName,
        chefId: funniestOops.chefId,
        badgeText: 'KITCHEN OOPS',
        accentHex: '#D97706',
        bgHex: '#FFF3B0',
        createdAt: now,
      });
    }

    if (disaster && disaster.majorShake) {
      const survivors = roundScores.filter((s) => s.disasterCleared).map((s) => s.playerName);
      this.pushHighlight(room, {
        type: 'major_disaster',
        roundNumber: room.roundNumber,
        title: disaster.title,
        description:
          survivors.length > 0
            ? `${survivors.join(' & ')} braved the ${disaster.title}!`
            : `The ${disaster.title} rattled every station!`,
        playerId: null,
        playerName: null,
        chefId: null,
        badgeText: 'KITCHEN CHAOS',
        accentHex: '#E11D48',
        bgHex: '#FFE4E6',
        createdAt: now,
      });
    }

    const summary: RoundSummary = {
      roundNumber: room.roundNumber,
      recipeId: recipe.id,
      recipeName: recipe.name,
      disasterId: disaster?.id ?? null,
      disasterTitle: disaster?.title ?? null,
      scores: roundScores,
    };

    room.latestRoundSummary = summary;
    room.roundHistory.push(summary);
    room.phase = 'ROUND_RESULTS';
    room.phaseEndsAt = now + ROUND_RESULTS_SECONDS * 1000;
    room.lastActivityAt = now;

    this.callbacks.onRoomUpdated?.(room.roomCode, this.toPublicState(room, now));

    if (this.useTimers) {
      room.phaseTimer = setTimeout(() => {
        this.advanceAfterRoundResults(room, Date.now());
      }, ROUND_RESULTS_SECONDS * 1000);
    }

    return summary;
  }

  public advanceAfterRoundResults(
    roomOrCode: InternalRoom | string,
    now: number = Date.now()
  ): void {
    const room = typeof roomOrCode === 'string' ? this.requireRoom(roomOrCode) : roomOrCode;
    // Idempotency guard
    if (room.phase !== 'ROUND_RESULTS') {
      return;
    }
    this.clearTimers(room);

    if (room.roundNumber >= room.gameConfig.rounds) {
      room.phase = 'MATCH_RESULTS';
      room.phaseEndsAt = 0;
      room.currentRecipe = null;
      room.activeDisaster = null;
      room.disasterTriggeredAt = null;
      room.disasterEndsAt = null;
      room.disasterEnded = false;
      room.disasterChallenge = null;
      room.finalRankings = this.computeFinalRankings(room);
      room.awards = this.computeFunnyAwards(room.players, room.roundHistory, room.finalRankings);
      room.lastActivityAt = now;

      // Capture comeback & winner highlights
      const comebackAward = room.awards.find((a) => a.id === 'comeback_chef');
      if (comebackAward) {
        this.pushHighlight(room, {
          type: 'score_comeback',
          roundNumber: room.roundNumber,
          title: 'Comeback Surge!',
          description: `${comebackAward.winnerName} pulled off a ${comebackAward.metricLabel}!`,
          playerId: comebackAward.winnerPlayerId,
          playerName: comebackAward.winnerName,
          chefId: comebackAward.winnerChefId,
          badgeText: comebackAward.metricLabel,
          accentHex: '#7C4DFF',
          bgHex: '#EAE0FF',
          createdAt: now,
        });
      }

      const champion = room.finalRankings[0];
      if (champion) {
        this.pushHighlight(room, {
          type: 'winner_reveal',
          roundNumber: room.roundNumber,
          title: room.gameConfig.teamScoring ? 'Team Kitchen Victory!' : `${champion.playerName} Crowned Head Chef!`,
          description: room.gameConfig.teamScoring
            ? `The 3 chefs combined for ${room.teamScore} team pts!`
            : `Won the 5-round kitchen showdown with ${champion.score} total pts!`,
          playerId: champion.playerId,
          playerName: champion.playerName,
          chefId: champion.chefId,
          badgeText: `${champion.score} PTS`,
          accentHex: '#D97706',
          bgHex: '#FFF3B0',
          createdAt: now,
        });
      }

      const recipeIdsPlayed = room.roundRecipes.map((r) => r.id);
      const seasonalDishesCount = room.roundRecipes.filter((r) => Boolean(r.seasonalEventId)).length;
      const allProfileIds = room.players.map((p) => p.profileId).filter((id): id is string => Boolean(id));

      if (!room.matchRewardsGranted) {
        room.matchRewardsGranted = true;
        const awardedList: Array<{
          playerId: string;
          profileId: string;
          reward: MatchRewardSummary;
          profile: PlayerProfilePublic;
          notifications: ChallengeNotification[];
        }> = [];

        const totalExactInMatch = room.finalRankings.reduce((s, r) => s + r.completedRecipes, 0);
        const totalDisastersInMatch = room.players.reduce((s, p) => s + p.stats.disastersCleared, 0);

        for (const player of room.players) {
          const standing = room.finalRankings.find((r) => r.playerId === player.id);
          const rank = room.gameConfig.teamScoring ? 1 : (standing?.rank ?? 3);
          const completedRecipes = standing?.completedRecipes ?? 0;
          const disastersSurvived = player.stats.disastersCleared;
          const awardsEarnedCount = room.awards.filter((a) => a.winnerPlayerId === player.id).length;

          const noMissMatch =
            player.stats.totalWrongIngredients === 0 &&
            player.stats.decoysHit === 0 &&
            completedRecipes > 0;
          const roundSecs = room.gameConfig.cookingSeconds;
          const totalCookSeconds =
            player.stats.submissionsCount > 0
              ? Math.max(1, player.stats.submissionsCount * roundSecs - player.stats.totalSubmitSecondsLeft)
              : 0;
          const fastestDishSeconds =
            player.stats.submissionsCount > 0 && standing?.avgCookTimeSeconds != null
              ? Math.max(1, standing.avgCookTimeSeconds)
              : null;

          if (player.profileId && this.profileStore) {
            const granted = this.profileStore.grantMatchRewards(player.profileId, {
              matchInstanceId: room.matchInstanceId,
              roomCode: room.roomCode,
              playerId: player.id,
              chefId: player.chefId,
              mode: room.gameConfig.mode,
              isRanked: room.gameConfig.isRanked,
              rank,
              score: player.score,
              completedRecipes,
              disastersSurvived,
              awardsEarnedCount,
              bonusIngredients: player.stats.bonusesMatched,
              fastSubmits: player.stats.fastSubmits,
              noMissMatch,
              comebackWin: comebackAward?.winnerPlayerId === player.id,
              totalCookSeconds,
              fastestDishSeconds,
              dishesServed: player.stats.submissionsCount,
              recipeIds: recipeIdsPlayed,
              seasonalDishesCount: completedRecipes > 0 ? Math.min(completedRecipes, seasonalDishesCount) : 0,
              teammateProfileIds: allProfileIds.filter((pid) => pid !== player.profileId),
              now,
            });
            if (granted) {
              room.matchRewardByPlayer[player.id] = granted.reward;
              awardedList.push({
                playerId: player.id,
                profileId: player.profileId,
                reward: granted.reward,
                profile: granted.profile,
                notifications: granted.notifications,
              });
            }
          } else {
            const participation = 40;
            const placement = rank === 1 ? 35 : rank === 2 ? 20 : 10;
            const recipesBonus = completedRecipes * 5;
            const survivalBonus =
              disastersSurvived >= 3 ? 15 : disastersSurvived * 3;
            room.matchRewardByPlayer[player.id] = {
              matchInstanceId: room.matchInstanceId,
              playerId: player.id,
              coinsEarned: participation + placement + recipesBonus + survivalBonus,
              breakdown: {
                participation,
                placement,
                recipesBonus,
                survivalBonus,
              },
              newlyUnlockedCosmeticIds: [],
              newlyUnlockedAchievements: [],
              totalCoins: participation + placement + recipesBonus + survivalBonus,
            };
          }
        }

        if (room.gameConfig.isRanked) {
          this.communityStore?.recordCommunityMatchTelemetry(
            allProfileIds,
            totalExactInMatch,
            totalDisastersInMatch,
            now
          );
        }

        if (awardedList.length > 0) {
          this.callbacks.onMatchRewards?.(room.roomCode, awardedList);
        }
      }

      this.callbacks.onRoomUpdated?.(room.roomCode, this.toPublicState(room, now));
      return;
    }

    this.beginRoundReveal(room, room.roundNumber + 1, now);
  }

  private computeFinalRankings(room: InternalRoom): FinalPlayerStanding[] {
    if (room.players.length === 0) return [];

    const enriched = room.players.map((player) => {
      let completedRecipes = 0;
      let totalCookingBonus = 0;
      let totalSpeedBonus = 0;
      let totalDisasterDelta = 0;
      let disasterPenaltyPoints = 0;
      let disasterPenaltiesCount = 0;
      let bestRoundJump = 0;
      let prevRoundPoints: number | null = null;

      for (const round of room.roundHistory) {
        const entry = round.scores.find((s) => s.playerId === player.id);
        if (!entry) continue;
        if (entry.exactMatch) completedRecipes += 1;
        totalCookingBonus += entry.cookingBonus;
        totalSpeedBonus += entry.speedBonus;
        totalDisasterDelta += entry.disasterDelta;
        if (entry.disasterDelta < 0) {
          disasterPenaltyPoints += Math.abs(entry.disasterDelta);
          disasterPenaltiesCount += 1;
        }
        if (prevRoundPoints !== null) {
          const jump = entry.roundPoints - prevRoundPoints;
          if (jump > bestRoundJump) bestRoundJump = jump;
        }
        prevRoundPoints = entry.roundPoints;
      }

      const validSubmissions = player.stats.submissionsCount;
      const avgCookTimeSeconds =
        validSubmissions > 0
          ? Number(
              (
                COOKING_ROUND_SECONDS -
                player.stats.totalSubmitSecondsLeft / validSubmissions
              ).toFixed(1)
            )
          : null;

      const accuracyPct = Math.max(
        0,
        Math.min(
          100,
          Math.round(
            (player.stats.totalMatchedRequired /
              Math.max(1, player.stats.totalPossibleRequired)) *
              100
          )
        )
      );

      return {
        player,
        completedRecipes,
        validSubmissions,
        avgCookTimeSeconds,
        accuracyPct,
        totalCookingBonus,
        totalSpeedBonus,
        totalDisasterDelta,
        disasterPenaltyPoints,
        disasterPenaltiesCount,
        bonusIngredientsCount: player.stats.bonusesMatched,
        bestRoundJump,
      };
    });

    // Deterministic ranking: total score desc -> exact recipes desc -> accuracy desc -> fastest avg cook time asc -> join slotIndex asc
    enriched.sort((a, b) => {
      if (b.player.score !== a.player.score) return b.player.score - a.player.score;
      if (b.completedRecipes !== a.completedRecipes) {
        return b.completedRecipes - a.completedRecipes;
      }
      if (b.accuracyPct !== a.accuracyPct) return b.accuracyPct - a.accuracyPct;
      const aSpeed = a.avgCookTimeSeconds ?? Number.POSITIVE_INFINITY;
      const bSpeed = b.avgCookTimeSeconds ?? Number.POSITIVE_INFINITY;
      if (aSpeed !== bSpeed) return aSpeed - bSpeed;
      return a.player.slotIndex - b.player.slotIndex;
    });

    const scoreCounts = new Map<number, number>();
    for (const item of enriched) {
      scoreCounts.set(item.player.score, (scoreCounts.get(item.player.score) ?? 0) + 1);
    }

    return enriched.map((item, idx) => {
      // Standard competition ranking (1, 1, 3 on exact score ties) with stable 1|2|3 podiumSlot
      let rank = idx + 1;
      if (idx > 0 && enriched[idx - 1].player.score === item.player.score) {
        let firstIdx = idx - 1;
        while (firstIdx > 0 && enriched[firstIdx - 1].player.score === item.player.score) {
          firstIdx -= 1;
        }
        rank = firstIdx + 1;
      }
      const podiumSlot = (Math.min(3, idx + 1) as 1 | 2 | 3);

      return {
        playerId: item.player.id,
        playerName: item.player.name,
        chefId: item.player.chefId,
        cosmetics: { ...item.player.cosmetics },
        rank,
        podiumSlot,
        isTied: (scoreCounts.get(item.player.score) ?? 0) > 1,
        score: item.player.score,
        completedRecipes: item.completedRecipes,
        validSubmissions: item.validSubmissions,
        avgCookTimeSeconds: item.avgCookTimeSeconds,
        accuracyPct: item.accuracyPct,
        totalCookingBonus: item.totalCookingBonus,
        totalSpeedBonus: item.totalSpeedBonus,
        totalDisasterDelta: item.totalDisasterDelta,
        disasterPenaltyPoints: item.disasterPenaltyPoints,
        disasterPenaltiesCount: item.disasterPenaltiesCount,
        bonusIngredientsCount: item.bonusIngredientsCount,
        bestRoundJump: item.bestRoundJump,
      };
    });
  }

  private computeFunnyAwards(
    players: InternalPlayer[],
    roundHistory: RoundSummary[],
    rankings: FinalPlayerStanding[]
  ): FunnyAward[] {
    if (players.length === 0 || rankings.length === 0) return [];

    const slotById = new Map(players.map((p) => [p.id, p.slotIndex]));
    const cosmeticsById = new Map(players.map((p) => [p.id, { ...p.cosmetics }]));
    const awards: FunnyAward[] = [];

    // 1. Master Chef — highest total score (only if points scored)
    const masterTop = rankings[0];
    if (masterTop && masterTop.score > 0) {
      awards.push({
        id: 'master_chef',
        title: 'Master Chef',
        description: 'Dominated the scoreboard across five chaotic kitchen rounds.',
        winnerPlayerId: masterTop.playerId,
        winnerName: masterTop.playerName,
        winnerChefId: masterTop.chefId,
        winnerCosmetics: cosmeticsById.get(masterTop.playerId),
        metricLabel: `${masterTop.score} pts`,
      });
    }

    // 2. Speed Demon — fastest average valid submission
    const withSubmits = rankings.filter((r) => r.validSubmissions > 0 && r.avgCookTimeSeconds !== null);
    if (withSubmits.length > 0) {
      const speedSorted = [...withSubmits].sort((a, b) => {
        const speedDiff =
          (a.avgCookTimeSeconds ?? Number.POSITIVE_INFINITY) -
          (b.avgCookTimeSeconds ?? Number.POSITIVE_INFINITY);
        if (speedDiff !== 0) return speedDiff;
        if (b.validSubmissions !== a.validSubmissions) {
          return b.validSubmissions - a.validSubmissions;
        }
        if (b.score !== a.score) return b.score - a.score;
        return (slotById.get(a.playerId) ?? 0) - (slotById.get(b.playerId) ?? 0);
      });
      const speedWinner = speedSorted[0];
      awards.push({
        id: 'speed_demon',
        title: 'Speed Demon',
        description: 'Served hot plates faster than the timer could blink.',
        winnerPlayerId: speedWinner.playerId,
        winnerName: speedWinner.playerName,
        winnerChefId: speedWinner.chefId,
        winnerCosmetics: cosmeticsById.get(speedWinner.playerId),
        metricLabel: `${speedWinner.avgCookTimeSeconds!.toFixed(1)}s avg speed`,
      });
    }

    // 3. Food Artist — highest creative station bonus (chop/mix/fry/plate mastery)
    const creativeCandidates = rankings.filter((r) => r.totalCookingBonus > 0);
    if (creativeCandidates.length > 0) {
      const artistSorted = [...creativeCandidates].sort((a, b) => {
        if (b.totalCookingBonus !== a.totalCookingBonus) {
          return b.totalCookingBonus - a.totalCookingBonus;
        }
        if (b.bonusIngredientsCount !== a.bonusIngredientsCount) {
          return b.bonusIngredientsCount - a.bonusIngredientsCount;
        }
        if (b.score !== a.score) return b.score - a.score;
        return (slotById.get(a.playerId) ?? 0) - (slotById.get(b.playerId) ?? 0);
      });
      const artistWinner = artistSorted[0];
      awards.push({
        id: 'food_artist',
        title: 'Food Artist',
        description: 'Pulled off gourmet chops, golden sizzles, and picture-perfect plating.',
        winnerPlayerId: artistWinner.playerId,
        winnerName: artistWinner.playerName,
        winnerChefId: artistWinner.chefId,
        winnerCosmetics: cosmeticsById.get(artistWinner.playerId),
        metricLabel: `+${artistWinner.totalCookingBonus} creative pts`,
      });
    }

    // 4. Disaster Magnet — most disaster penalties (only if penalties occurred)
    const disasterCandidates = rankings.filter((r) => r.disasterPenaltyPoints > 0);
    if (disasterCandidates.length > 0) {
      const magnetSorted = [...disasterCandidates].sort((a, b) => {
        if (b.disasterPenaltyPoints !== a.disasterPenaltyPoints) {
          return b.disasterPenaltyPoints - a.disasterPenaltyPoints;
        }
        if (b.disasterPenaltiesCount !== a.disasterPenaltiesCount) {
          return b.disasterPenaltiesCount - a.disasterPenaltiesCount;
        }
        if (a.totalDisasterDelta !== b.totalDisasterDelta) {
          return a.totalDisasterDelta - b.totalDisasterDelta;
        }
        return (slotById.get(a.playerId) ?? 0) - (slotById.get(b.playerId) ?? 0);
      });
      const magnetWinner = magnetSorted[0];
      awards.push({
        id: 'disaster_magnet',
        title: 'Disaster Magnet',
        description: 'Attracted every rogue tomato, slippery butter pat, and hungry pigeon.',
        winnerPlayerId: magnetWinner.playerId,
        winnerName: magnetWinner.playerName,
        winnerChefId: magnetWinner.chefId,
        winnerCosmetics: cosmeticsById.get(magnetWinner.playerId),
        metricLabel: `-${magnetWinner.disasterPenaltyPoints} chaos pts`,
      });
    }

    // 5. Ingredient Collector — most valid bonus ingredients
    const collectorCandidates = rankings.filter((r) => r.bonusIngredientsCount > 0);
    if (collectorCandidates.length > 0) {
      const collectorSorted = [...collectorCandidates].sort((a, b) => {
        if (b.bonusIngredientsCount !== a.bonusIngredientsCount) {
          return b.bonusIngredientsCount - a.bonusIngredientsCount;
        }
        if (b.accuracyPct !== a.accuracyPct) return b.accuracyPct - a.accuracyPct;
        if (b.score !== a.score) return b.score - a.score;
        return (slotById.get(a.playerId) ?? 0) - (slotById.get(b.playerId) ?? 0);
      });
      const collectorWinner = collectorSorted[0];
      awards.push({
        id: 'ingredient_collector',
        title: 'Ingredient Collector',
        description: 'Never missed adding the secret chef garnish to the pantry basket.',
        winnerPlayerId: collectorWinner.playerId,
        winnerName: collectorWinner.playerName,
        winnerChefId: collectorWinner.chefId,
        winnerCosmetics: cosmeticsById.get(collectorWinner.playerId),
        metricLabel: `${collectorWinner.bonusIngredientsCount} bonus garnish${
          collectorWinner.bonusIngredientsCount === 1 ? '' : 'es'
        }`,
      });
    }

    // 6. Comeback Chef — biggest positive score jump between rounds
    const comebackCandidates = rankings.filter((r) => r.bestRoundJump > 0);
    if (comebackCandidates.length > 0 && roundHistory.length >= 2) {
      const comebackSorted = [...comebackCandidates].sort((a, b) => {
        if (b.bestRoundJump !== a.bestRoundJump) return b.bestRoundJump - a.bestRoundJump;
        if (b.score !== a.score) return b.score - a.score;
        return (slotById.get(a.playerId) ?? 0) - (slotById.get(b.playerId) ?? 0);
      });
      const comebackWinner = comebackSorted[0];
      awards.push({
        id: 'comeback_chef',
        title: 'Comeback Chef',
        description: 'Turned a shaky kitchen shift into an unforgettable mid-match surge.',
        winnerPlayerId: comebackWinner.playerId,
        winnerName: comebackWinner.playerName,
        winnerChefId: comebackWinner.chefId,
        winnerCosmetics: cosmeticsById.get(comebackWinner.playerId),
        metricLabel: `+${comebackWinner.bestRoundJump} pt surge`,
      });
    }

    return awards;
  }

  public requestRematch(
    roomCode: string,
    playerId: string,
    now: number = Date.now()
  ): PublicRoomState {
    const room = this.requireRoom(roomCode);
    if (room.phase !== 'MATCH_RESULTS') {
      throw makeError('INVALID_PHASE', 'Rematch is only available after match results.');
    }
    const player = this.requirePlayer(room, playerId);
    player.rematchReady = !player.rematchReady;
    room.lastActivityAt = now;

    if (
      room.players.length === MAX_PLAYERS_PER_ROOM &&
      room.players.every((p) => p.rematchReady)
    ) {
      this.initializeNewMatch(room, now);
    } else {
      this.callbacks.onRoomUpdated?.(room.roomCode, this.toPublicState(room, now));
    }

    return this.toPublicState(room, now);
  }

  public cleanupExpiredRooms(now: number = Date.now()): number {
    let removedCount = 0;
    for (const [code, room] of this.rooms.entries()) {
      // Remove players disconnected longer than grace period
      const activePlayers = room.players.filter(
        (p) =>
          p.connected ||
          p.disconnectedAt === null ||
          now - p.disconnectedAt < RECONNECT_GRACE_MS
      );

      if (activePlayers.length !== room.players.length) {
        const hadHost = activePlayers.some((p) => p.isHost);
        room.players = activePlayers;
        room.players.forEach((p, idx) => {
          p.slotIndex = idx;
        });
        if (!hadHost && room.players.length > 0) {
          room.players[0].isHost = true;
        }
        if (room.players.length > 0) {
          this.callbacks.onRoomUpdated?.(code, this.toPublicState(room, now));
        }
      }

      const allDisconnected =
        room.players.length === 0 ||
        room.players.every(
          (p) =>
            !p.connected &&
            p.disconnectedAt !== null &&
            now - p.disconnectedAt >= RECONNECT_GRACE_MS
        );
      const idleExpired = now - room.lastActivityAt > IDLE_LOBBY_TTL_MS;

      if (allDisconnected || idleExpired) {
        this.destroyRoom(code);
        removedCount += 1;
      }
    }
    return removedCount;
  }

  public destroyRoom(roomCode: string): void {
    const code = normalizeRoomCode(roomCode);
    const room = this.rooms.get(code);
    if (!room) return;
    this.clearTimers(room);
    this.rooms.delete(code);
  }

  public destroyAll(): void {
    for (const code of Array.from(this.rooms.keys())) {
      this.destroyRoom(code);
    }
  }

  private clearTimers(room: InternalRoom): void {
    if (room.phaseTimer) {
      clearTimeout(room.phaseTimer);
      room.phaseTimer = null;
    }
    if (room.disasterTimer) {
      clearTimeout(room.disasterTimer);
      room.disasterTimer = null;
    }
    if (room.disasterEndTimer) {
      clearTimeout(room.disasterEndTimer);
      room.disasterEndTimer = null;
    }
    if (room.earlyFinishTimer) {
      clearTimeout(room.earlyFinishTimer);
      room.earlyFinishTimer = null;
    }
  }

  private requireRoom(roomCode: string): InternalRoom {
    const code = normalizeRoomCode(roomCode);
    const room = this.rooms.get(code);
    if (!room) {
      throw makeError('ROOM_NOT_FOUND', `Kitchen room "${code}" was not found.`);
    }
    return room;
  }

  private requirePlayer(room: InternalRoom, playerId: string): InternalPlayer {
    const player = room.players.find((p) => p.id === playerId);
    if (!player) {
      throw makeError('PLAYER_NOT_IN_ROOM', 'You are not seated in this kitchen.');
    }
    return player;
  }

  private toPublicPlayer(
    p: InternalPlayer,
    room: InternalRoom,
    now: number,
    viewerPlayerId?: string | null
  ): PublicPlayer {
    const revealBowl =
      viewerPlayerId === undefined ||
      p.id === viewerPlayerId ||
      p.submitted ||
      room.phase === 'ROUND_RESULTS' ||
      room.phase === 'MATCH_RESULTS';

    const reqCount = Math.max(1, room.currentRecipe?.requiredIngredients.length ?? 4);
    const cookingProgress = p.submitted
      ? 100
      : Math.min(
          100,
          Math.round(
            Math.min(1, p.bowl.length / reqCount) * 60 +
              (p.completedActions.length / 4) * 40
          )
        );

    const activeEmote =
      p.activeEmote && now <= p.activeEmote.expiresAt ? p.activeEmote : null;
    const activeLobbyBubble =
      p.activeLobbyBubble && now <= p.activeLobbyBubble.expiresAt ? p.activeLobbyBubble : null;

    return {
      id: p.id,
      slotIndex: p.slotIndex,
      name: p.name,
      chefId: p.chefId,
      cosmetics: { ...p.cosmetics },
      activeEmote,
      activeLobbyBubble,
      joinedAt: p.joinedAt,
      isHost: p.isHost,
      ready: p.ready,
      connected: p.connected,
      score: p.score,
      bowl: revealBowl ? [...p.bowl] : [],
      bowlCount: p.bowl.length,
      bowlPrivate: !revealBowl,
      completedActions: [...p.completedActions],
      cookingProgress: p.submitted
        ? 100
        : Math.min(
            100,
            Math.round(
              Math.min(1, p.bowl.length / reqCount) * 60 +
                (p.completedActions.length / 4) * 40
            )
          ),
      chefMood: p.chefMood,
      lastReaction: p.lastReaction,
      submitted: p.submitted,
      submitSecondsLeft: p.submitSecondsLeft,
      disasterCleared: p.disasterCleared,
      disasterOutcome: p.disasterOutcome,
      disasterProgress: p.disasterProgress,
      disasterDelta: p.disasterDelta,
      disasterFeedback: p.disasterFeedback,
      disasterStolenIngredient:
        viewerPlayerId === undefined || p.id === viewerPlayerId
          ? p.disasterStolenIngredient
          : null,
      stunnedUntil: p.stunnedUntil,
      rematchReady: p.rematchReady,
    };
  }

  private toPublicState(
    room: InternalRoom,
    now: number,
    viewerPlayerId?: string | null
  ): PublicRoomState {
    room.stateVersion += 1;
    const secondsRemaining =
      room.phaseEndsAt > now
        ? Math.max(0, Math.ceil((room.phaseEndsAt - now) / 1000))
        : 0;

    const spectatorsPublic: SpectatorPublic[] = room.spectators
      .filter((s) => s.connected)
      .map((s) => ({
        id: s.id,
        name: s.name,
        connected: s.connected,
        joinedAt: s.joinedAt,
      }));

    const activeReactions = room.spectatorReactions.filter((r) => now <= r.expiresAt);

    return {
      stateVersion: room.stateVersion,
      roomCode: room.roomCode,
      phase: room.phase,
      roundNumber: room.roundNumber,
      totalRounds: room.gameConfig.rounds,
      phaseEndsAt: room.phaseEndsAt,
      secondsRemaining,
      lobbyCountdownActive:
        room.phase === 'LOBBY' &&
        room.lobbyCountdownEndsAt !== null &&
        room.lobbyCountdownEndsAt > now,
      lobbyCountdownEndsAt: room.lobbyCountdownEndsAt,
      lobbyChat: [...room.lobbyChat],
      serverNow: now,
      gameConfig: { ...room.gameConfig, selectedRecipeIds: [...room.gameConfig.selectedRecipeIds] },
      activeSeasonEventId: room.activeSeasonEventId,
      teamScore: room.teamScore,
      currentRecipe: room.currentRecipe,
      activeDisaster: room.activeDisaster,
      disasterTriggeredAt: room.disasterTriggeredAt,
      disasterEndsAt: room.disasterEndsAt,
      disasterEnded: room.disasterEnded,
      disasterChallenge: room.disasterChallenge,
      players: room.players.map((p) => this.toPublicPlayer(p, room, now, viewerPlayerId)),
      allowSpectators: room.allowSpectators,
      spectators: spectatorsPublic,
      spectatorCount: spectatorsPublic.length,
      spectatorReactions: activeReactions,
      matchHighlights: [...room.matchHighlights],
      roundHistory: room.roundHistory,
      latestRoundSummary: room.latestRoundSummary,
      awards: room.awards,
      finalRankings: room.finalRankings,
      matchRewardByPlayer:
        Object.keys(room.matchRewardByPlayer).length > 0
          ? room.matchRewardByPlayer
          : undefined,
    };
  }
}
