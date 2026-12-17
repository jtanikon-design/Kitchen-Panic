export type ChefId = 'mochi' | 'yuzu' | 'taro' | 'peach' | 'matcha';

export type IngredientCategory =
  | 'bases'
  | 'produce'
  | 'dairy'
  | 'spices'
  | 'sweets';

export type RecipeCategory =
  | 'Fast Food'
  | 'Desserts'
  | 'Drinks'
  | 'Main Dishes'
  | 'Indian Favorites'
  | 'Sweet Treats';

export interface Ingredient {
  id: string;
  name: string;
  category: IngredientCategory;
  accentHex: string;
  cardBgHex: string;
}

export interface Recipe {
  id: string;
  name: string;
  tagline: string;
  category: RecipeCategory;
  cuisineTag: string;
  difficulty: 1 | 2 | 3;
  steps: [string, string, string];
  requiredIngredients: string[];
  bonusIngredient: string;
  decoyTrap: string;
}

export type DisasterId =
  | 'STOVE_FIRE'
  | 'HUNGRY_PIGEON'
  | 'TOMATO_ATTACK'
  | 'BUTTER_SLIP'
  | 'BLENDER_EXPLOSION'
  | 'POWER_OUTAGE';

export type DisasterOutcome = 'pending' | 'survived' | 'failed';

export type DisasterActionType =
  | 'extinguish_tap'
  | 'catch_pigeon'
  | 'dodge_tomato'
  | 'balance_butter'
  | 'stop_blender'
  | 'identify_silhouette';

export interface KitchenDisaster {
  id: DisasterId;
  title: string;
  subtitle: string;
  actionLabel: string;
  clicksNeeded: number;
  durationMs: number;
  bonusPoints: number;
  penaltyPoints: number;
  majorShake: boolean;
  effectHint: string;
  accentHex: string;
}

export interface DisasterChallengeState {
  targetIngredientId: string | null;
  silhouetteOptions: string[];
}

export interface ChefCharacter {
  id: ChefId;
  name: string;
  role: string;
  motto: string;
  avatarPath: string;
  themeBg: string;
  themeBorder: string;
  accentHex: string;
}

export type MatchPhase =
  | 'LOBBY'
  | 'ROUND_REVEAL'
  | 'COOKING'
  | 'ROUND_RESULTS'
  | 'MATCH_RESULTS';

export type CookingActionType = 'chop' | 'mix' | 'fry' | 'plate';

export type CookingActionQuality = 'perfect' | 'good' | 'oops';

export type ChefMood = 'idle' | 'cooking' | 'happy' | 'oops' | 'panic';

export interface CompletedCookingAction {
  action: CookingActionType;
  quality: CookingActionQuality;
  points: number;
  feedback: string;
}

export interface CookingActionMeta {
  id: CookingActionType;
  label: string;
  stationName: string;
  shortHint: string;
  perfectFeedback: string;
  goodFeedback: string;
  oopsFeedback: string;
}

export type CosmeticCategory = 'hat' | 'outfit' | 'apron' | 'accessory' | 'face';

export type CosmeticRarity = 'common' | 'rare' | 'epic' | 'legendary';

export type CosmeticUnlockRule =
  | { type: 'starter' }
  | { type: 'coins'; cost: number }
  | { type: 'achievement'; achievementId: string; requirementLabel: string };

export interface CosmeticItem {
  id: string;
  name: string;
  category: CosmeticCategory;
  rarity: CosmeticRarity;
  description: string;
  previewHex: string;
  unlock: CosmeticUnlockRule;
}

export interface EquippedCosmetics {
  hat: string | null;
  outfit: string;
  apron: string | null;
  accessory: string | null;
  face: string;
}

export type ChefEmoteId =
  | 'wave'
  | 'laugh'
  | 'dance'
  | 'cry'
  | 'shocked'
  | 'facepalm'
  | 'heart';

export interface ChefEmoteMeta {
  id: ChefEmoteId;
  label: string;
  bubbleText: string;
  accentHex: string;
  bgHex: string;
}

export interface ActivePlayerEmote {
  emoteId: ChefEmoteId;
  triggeredAt: number;
  expiresAt: number;
}

export interface LobbyChatPreset {
  id: string;
  text: string;
  emoji: string;
  accentHex: string;
  bgHex: string;
}

export interface LobbyChatMessage {
  id: string;
  playerId: string;
  playerName: string;
  chefId: ChefId;
  presetId: string;
  text: string;
  emoji: string;
  createdAt: number;
}

export interface ActiveLobbyBubble {
  presetId: string;
  text: string;
  emoji: string;
  triggeredAt: number;
  expiresAt: number;
}

export interface PlayerCareerStats {
  matchesPlayed: number;
  wins: number;
  exactRecipesTotal: number;
  disastersSurvivedTotal: number;
  awardsEarnedTotal: number;
}

export interface PlayerProfilePublic {
  profileId: string;
  coins: number;
  unlockedCosmeticIds: string[];
  equippedCosmetics: EquippedCosmetics;
  unlockedAchievements: string[];
  lastDailyClaimDay: string | null;
  dailyRewardAvailable: boolean;
  stats: PlayerCareerStats;
}

export interface MatchRewardSummary {
  matchInstanceId: string;
  playerId: string;
  coinsEarned: number;
  breakdown: {
    participation: number;
    placement: number;
    recipesBonus: number;
    survivalBonus: number;
  };
  newlyUnlockedCosmeticIds: string[];
  newlyUnlockedAchievements: string[];
  totalCoins: number;
}

export interface PlayerRoundScore {
  playerId: string;
  playerName: string;
  chefId: ChefId;
  cosmetics?: EquippedCosmetics;
  submitted: boolean;
  bowl: string[];
  matchedRequired: number;
  totalRequired: number;
  exactMatch: boolean;
  bonusMatched: boolean;
  wrongCount: number;
  decoyHit: boolean;
  completedActions: CompletedCookingAction[];
  cookingBonus: number;
  disasterCleared: boolean;
  disasterDelta: number;
  speedBonus: number;
  roundPoints: number;
  totalPoints: number;
  dishVerdict: string;
  submitSecondsLeft: number;
}

export interface RoundSummary {
  roundNumber: number;
  recipeId: string;
  recipeName: string;
  disasterId: DisasterId | null;
  disasterTitle: string | null;
  scores: PlayerRoundScore[];
}

export interface FunnyAward {
  id: string;
  title: string;
  description: string;
  winnerPlayerId: string;
  winnerName: string;
  winnerChefId: ChefId;
  winnerCosmetics?: EquippedCosmetics;
  metricLabel: string;
}

export interface FinalPlayerStanding {
  playerId: string;
  playerName: string;
  chefId: ChefId;
  cosmetics?: EquippedCosmetics;
  rank: number;
  podiumSlot: 1 | 2 | 3;
  isTied: boolean;
  score: number;
  completedRecipes: number;
  validSubmissions: number;
  avgCookTimeSeconds: number | null;
  accuracyPct: number;
  totalCookingBonus: number;
  totalSpeedBonus: number;
  totalDisasterDelta: number;
  disasterPenaltyPoints: number;
  disasterPenaltiesCount: number;
  bonusIngredientsCount: number;
  bestRoundJump: number;
}

export interface PublicPlayer {
  id: string;
  slotIndex: number;
  name: string;
  chefId: ChefId;
  cosmetics: EquippedCosmetics;
  activeEmote: ActivePlayerEmote | null;
  activeLobbyBubble: ActiveLobbyBubble | null;
  joinedAt: number;
  isHost: boolean;
  ready: boolean;
  connected: boolean;
  score: number;
  bowl: string[];
  bowlCount: number;
  bowlPrivate: boolean;
  completedActions: CompletedCookingAction[];
  cookingProgress: number;
  chefMood: ChefMood;
  lastReaction: string | null;
  submitted: boolean;
  submitSecondsLeft: number;
  disasterCleared: boolean;
  disasterOutcome: DisasterOutcome;
  disasterProgress: number;
  disasterDelta: number;
  disasterFeedback: string | null;
  disasterStolenIngredient: string | null;
  stunnedUntil: number | null;
  rematchReady: boolean;
}

export interface PublicRoomState {
  roomCode: string;
  phase: MatchPhase;
  roundNumber: number;
  totalRounds: number;
  phaseEndsAt: number;
  secondsRemaining: number;
  lobbyCountdownActive: boolean;
  lobbyCountdownEndsAt: number | null;
  lobbyChat: LobbyChatMessage[];
  serverNow: number;
  currentRecipe: Recipe | null;
  activeDisaster: KitchenDisaster | null;
  disasterTriggeredAt: number | null;
  disasterEndsAt: number | null;
  disasterEnded: boolean;
  disasterChallenge: DisasterChallengeState | null;
  players: PublicPlayer[];
  roundHistory: RoundSummary[];
  latestRoundSummary: RoundSummary | null;
  awards: FunnyAward[];
  finalRankings: FinalPlayerStanding[];
  matchRewardByPlayer?: Record<string, MatchRewardSummary>;
}

export type ClientMessage =
  | { type: 'auth_profile'; profileId?: string; profileToken?: string }
  | { type: 'claim_daily_reward' }
  | { type: 'purchase_cosmetic'; cosmeticId: string }
  | { type: 'equip_cosmetics'; cosmetics: EquippedCosmetics }
  | { type: 'send_emote'; emoteId: ChefEmoteId }
  | { type: 'send_lobby_chat'; presetId: string }
  | { type: 'start_match_countdown' }
  | {
      type: 'create_room';
      playerName: string;
      chefId?: ChefId;
      cosmetics?: EquippedCosmetics;
    }
  | {
      type: 'join_room';
      roomCode: string;
      playerName: string;
      chefId?: ChefId;
      cosmetics?: EquippedCosmetics;
    }
  | { type: 'reconnect_room'; roomCode: string; playerToken: string }
  | { type: 'leave_room' }
  | { type: 'update_profile'; playerName?: string; chefId?: ChefId }
  | { type: 'toggle_ready'; ready?: boolean }
  | { type: 'kick_player'; targetPlayerId: string }
  | { type: 'start_match' }
  | { type: 'select_ingredient'; ingredientId: string }
  | { type: 'remove_ingredient'; ingredientId: string }
  | { type: 'clear_bowl' }
  | {
      type: 'perform_cooking_action';
      action: CookingActionType;
      meterValue?: number;
      fillLevel?: number;
      placedCount?: number;
    }
  | {
      type: 'disaster_action';
      actionType: DisasterActionType;
      timingValue?: number;
      hits?: number;
      balanced?: boolean;
      ingredientId?: string;
    }
  | { type: 'clear_disaster' }
  | { type: 'submit_dish' }
  | { type: 'request_rematch' }
  | { type: 'ping' };

export type ServerMessage =
  | {
      type: 'profile_state';
      profile: PlayerProfilePublic;
      profileToken?: string;
      dailyCoinsGranted?: number;
    }
  | {
      type: 'match_rewards';
      reward: MatchRewardSummary;
      profile: PlayerProfilePublic;
    }
  | {
      type: 'emote_triggered';
      roomCode: string;
      playerId: string;
      playerName: string;
      emote: ActivePlayerEmote;
    }
  | {
      type: 'lobby_chat_message';
      roomCode: string;
      message: LobbyChatMessage;
    }
  | {
      type: 'lobby_player_joined';
      roomCode: string;
      playerId: string;
      playerName: string;
      chefId: ChefId;
    }
  | {
      type: 'session_established';
      roomCode: string;
      playerId: string;
      playerToken: string;
      state: PublicRoomState;
    }
  | { type: 'room_state'; state: PublicRoomState }
  | {
      type: 'disaster_triggered';
      disaster: KitchenDisaster;
      disasterEndsAt: number;
      disasterChallenge: DisasterChallengeState | null;
      knockedIngredientByPlayer?: Record<string, string | null>;
    }
  | { type: 'player_toast'; message: string; tone: 'info' | 'success' | 'warning' }
  | { type: 'kicked'; reason: string }
  | { type: 'error'; code: string; message: string }
  | { type: 'pong'; serverNow: number };
