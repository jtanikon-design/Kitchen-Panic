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
  seasonalEventId?: SeasonalEventId;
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
  | { type: 'achievement'; achievementId: string; requirementLabel: string }
  | { type: 'milestone'; requirementLabel: string };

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
  | 'heart'
  | 'kitchen_buddy'
  | 'boo_ghost'
  | 'snow_sparkles'
  | 'love_letter'
  | 'beach_vibes'
  | 'party_popper';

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

export type AchievementCategory = 'cooking' | 'multiplayer' | 'chaos' | 'progress';

export type ChallengeMetric =
  | 'matches_completed'
  | 'recipes_completed'
  | 'disasters_survived'
  | 'no_miss_match'
  | 'fast_recipe_under_15s'
  | 'matches_won'
  | 'disasters_cleared_total'
  | 'bonus_ingredients_total'
  | 'exact_recipes_total'
  | 'unique_teammates_total';

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  requirementLabel: string;
  category: AchievementCategory;
  iconName: string;
  accentHex: string;
  bgHex: string;
  rewardCoins: number;
  rewardCosmeticId?: string;
  metric?: ChallengeMetric;
  target?: number;
}

export interface UnlockedAchievementRecord {
  id: string;
  unlockedAt: number;
}

export type MissionScope = 'daily' | 'weekly';

export interface MissionDefinition {
  id: string;
  scope: MissionScope;
  title: string;
  description: string;
  metric: ChallengeMetric;
  target: number;
  rewardCoins: number;
  rewardCosmeticId?: string;
  iconName: string;
}

export interface MissionInstance {
  id: string;
  scope: MissionScope;
  title: string;
  description: string;
  metric: ChallengeMetric;
  target: number;
  progress: number;
  rewardCoins: number;
  rewardCosmeticId?: string;
  iconName: string;
  completed: boolean;
  claimed: boolean;
  resetKey: string;
}

export interface MissionHistoryEntry {
  id: string;
  scope: MissionScope;
  title: string;
  rewardCoins: number;
  rewardCosmeticId?: string;
  completedAt: number;
  resetKey: string;
}

export interface StreakMilestoneDefinition {
  days: number;
  title: string;
  rewardCoins: number;
  rewardCosmeticId?: string;
}

export interface StreakSummary {
  loginStreak: number;
  longestLoginStreak: number;
  lastLoginDay: string | null;
  challengeStreak: number;
  longestChallengeStreak: number;
  lastChallengeDay: string | null;
  gracePeriodDays: number;
  streakPaused: boolean;
  claimedMilestones: number[];
}

export interface ChallengeNotification {
  id: string;
  kind: 'mission_ready' | 'achievement_unlocked' | 'streak_milestone' | 'reward_claimed';
  title: string;
  subtitle: string;
  rewardCoins?: number;
  rewardCosmeticId?: string;
  createdAt: number;
}

export type ChefLevelTitle =
  | 'Beginner Chef'
  | 'Junior Chef'
  | 'Skilled Cook'
  | 'Kitchen Expert'
  | 'Master Chef'
  | 'Legendary Chef';

export interface ChefLevelMeta {
  level: number;
  title: ChefLevelTitle;
  minXp: number;
  accentHex: string;
  badgeBgHex: string;
}

export type SeasonalEventId =
  | 'halloween_kitchen'
  | 'winter_festival'
  | 'valentines_kitchen'
  | 'summer_party'
  | 'birthday_celebration';

export interface SeasonalEventMeta {
  id: SeasonalEventId;
  name: string;
  subtitle: string;
  badgeEmoji: string;
  accentHex: string;
  bgHex: string;
  bannerBgHex: string;
  patternClass: string;
  recipeIds: string[];
  cosmeticIds: string[];
  emoteId: ChefEmoteId;
  achievementId: string;
  startMonthDay: string; // e.g. '10-15'
  endMonthDay: string;   // e.g. '11-05'
  decorTagline: string;
}

export type SpecialGameModeId =
  | 'standard'
  | 'rush_hour'
  | 'teamwork'
  | 'chaos'
  | 'mystery_recipe'
  | 'relaxed';

export interface SpecialGameModeMeta {
  id: SpecialGameModeId;
  name: string;
  shortDesc: string;
  badgeEmoji: string;
  accentHex: string;
  bgHex: string;
  cookingSeconds: number;
  disasterFrequencyMultiplier: number;
  teamScoring: boolean;
  mysteryRecipe: boolean;
}

export type DifficultyTier = 'easy' | 'normal' | 'hard' | 'extreme';
export type ChaosLevel = 'off' | 'normal' | 'maximum';
export type RecipeFilterMode =
  | 'all'
  | 'fast_food'
  | 'desserts'
  | 'indian'
  | 'drinks'
  | 'random'
  | 'selected';

export interface RoomGameConfig {
  mode: SpecialGameModeId;
  rounds: 3 | 5 | 7;
  cookingSeconds: 15 | 30 | 45 | 60;
  difficulty: DifficultyTier;
  chaosLevel: ChaosLevel;
  recipeFilter: RecipeFilterMode;
  selectedRecipeIds: string[];
  speedBonusEnabled: boolean;
  perfectBonusEnabled: boolean;
  mistakePenaltyEnabled: boolean;
  teamScoring: boolean;
  mysteryIngredients: boolean;
  isCustom: boolean;
  isRanked: boolean;
  presetName?: string;
  presetShareCode?: string;
}

export interface CustomRulePreset {
  id: string;
  shareCode: string;
  creatorProfileId: string;
  creatorName: string;
  title: string;
  description: string;
  config: RoomGameConfig;
  isPublic: boolean;
  likes: number;
  likedByProfileIds: string[];
  ratingSum: number;
  ratingCount: number;
  ratedByProfileIds: string[];
  plays: number;
  reportedByProfileIds: string[];
  hidden: boolean;
  createdAt: number;
}

export interface MatchHistoryRecord {
  matchInstanceId: string;
  roomCode: string;
  playedAt: number;
  mode: SpecialGameModeId;
  isRanked: boolean;
  rank: number;
  score: number;
  completedRecipes: number;
  disastersSurvived: number;
  chefId: ChefId;
  recipeIds: string[];
  xpEarned: number;
  coinsEarned: number;
}

export type LeaderboardMetric = 'score' | 'wins' | 'recipes' | 'perfect' | 'efficiency';
export type LeaderboardPeriod = 'daily' | 'weekly' | 'all_time';

export interface LeaderboardEntry {
  rank: number;
  profileId: string;
  displayName: string;
  avatarChefId: ChefId;
  equippedCosmetics: EquippedCosmetics;
  level: number;
  levelTitle: ChefLevelTitle;
  value: number;
  valueLabel: string;
  isFriend?: boolean;
  isSelf?: boolean;
  isTied?: boolean;
}

export type NotificationCategory =
  | 'friend_activity'
  | 'room_invite'
  | 'challenge'
  | 'achievement'
  | 'event'
  | 'competition'
  | 'leaderboard';

export interface PersistentNotification {
  id: string;
  category: NotificationCategory;
  title: string;
  message: string;
  createdAt: number;
  read: boolean;
  actionType?: 'join_room' | 'open_profile' | 'open_challenges' | 'open_events' | 'open_community';
  actionPayload?: string;
}

export interface NotificationPreferences {
  muteAll: boolean;
  friendActivity: boolean;
  roomInvites: boolean;
  challenges: boolean;
  achievements: boolean;
  events: boolean;
  competitions: boolean;
}

export interface FriendSummary {
  profileId: string;
  friendCode: string;
  displayName: string;
  avatarChefId: ChefId;
  equippedCosmetics: EquippedCosmetics;
  level: number;
  levelTitle: ChefLevelTitle;
  online: boolean;
  inRoomCode: string | null;
  statusLabel: string;
  wins: number;
  bestMatchScore: number;
  achievementsCount: number;
  challengeProgressPct: number;
}

export interface CommunityChallengeSummary {
  id: string;
  title: string;
  description: string;
  metric: ChallengeMetric;
  target: number;
  totalCommunityProgress: number;
  userProgress: number;
  participantCount: number;
  rewardCoins: number;
  startsAt: number;
  endsAt: number;
}

export interface CompetitionSummary {
  id: string;
  title: string;
  description: string;
  eligibleModes: SpecialGameModeId[];
  metric: LeaderboardMetric;
  startsAt: number;
  endsAt: number;
  rewardCoins: number;
  topEntries: LeaderboardEntry[];
}

export interface PlayerCareerStats {
  matchesPlayed: number;
  wins: number;
  exactRecipesTotal: number;
  disastersSurvivedTotal: number;
  awardsEarnedTotal: number;
  totalDishesServed: number;
  totalScoreAccumulated: number;
  bestMatchScore: number;
  fastestCookSeconds: number | null;
  totalCookTimeSeconds: number;
  perfectRecipesTotal: number;
  bonusIngredientsTotal: number;
  uniqueTeammateProfileIds: string[];
  noMissMatches: number;
  fastSubmitsUnder15s: number;
  comebacksWon: number;
  chefUsageCounts: Record<string, number>;
  recipePlayCounts: Record<string, number>;
  seasonalDishesServed: Record<string, number>;
}

export type SupportedLanguage = 'en' | 'hi' | 'te' | 'es' | 'ja' | 'fr';

export type TextScaleOption = 'normal' | 'large' | 'xl';
export type AnimationIntensity = 'full' | 'reduced' | 'off';

export interface AccessibilityPreferences {
  textScale: TextScaleOption;
  highContrast: boolean;
  colorBlindMode: boolean;
  animationIntensity: AnimationIntensity;
  audioSubtitles: boolean;
}

export interface PrivacyPreferences {
  showDisplayName: boolean;
  profilePublic: boolean;
  showMatchHistory: boolean;
  allowFriendRequests: boolean;
  showOnlineStatus: boolean;
  allowRoomInvites: boolean;
}

export interface ModerationReport {
  id: string;
  targetType: 'player' | 'preset';
  targetId: string;
  targetLabel: string;
  reason: string;
  context: string;
  status: 'open' | 'resolved' | 'dismissed';
  createdAt: number;
  resolvedAt?: number;
  resolutionNote?: string;
}

export interface AnnouncementBanner {
  id: string;
  kind: 'event' | 'maintenance' | 'competition' | 'general';
  title: string;
  message: string;
  active: boolean;
  createdAt: number;
  expiresAt: number | null;
}

export interface ContentOverrideConfig {
  disabledRecipeIds: string[];
  disabledDisasterIds: DisasterId[];
  disabledCosmeticIds: string[];
  disabledMissionIds: string[];
  forcedSeasonalEventId: SeasonalEventId | null;
}

export interface AdminAuditEntry {
  id: string;
  adminLabel: string;
  action: string;
  targetResource: string;
  success: boolean;
  details: string;
  createdAt: number;
}

export interface BackupMetadata {
  id: string;
  filename: string;
  createdAt: number;
  sizeBytes: number;
  profileCount: number;
  encrypted: boolean;
  sha256: string;
  note: string;
}

export interface IntegrityCheckReport {
  checkedAt: number;
  totalProfiles: number;
  healthyProfiles: number;
  issues: Array<{
    profileId: string;
    issueType:
      | 'negative_coins'
      | 'missing_starter_cosmetics'
      | 'invalid_equipped_cosmetic'
      | 'broken_friend_ref'
      | 'inconsistent_achievement_record'
      | 'duplicate_match_ids';
    description: string;
  }>;
}

export interface QaTestCaseResult {
  id: string;
  name: string;
  expected: string;
  actual: string;
  passed: boolean;
  durationMs: number;
  error?: string;
}

export interface QaSuiteReport {
  runId: string;
  startedAt: number;
  finishedAt: number;
  totalCount: number;
  passedCount: number;
  failedCount: number;
  cases: QaTestCaseResult[];
}

export interface PlayerProfilePublic {
  profileId: string;
  friendCode: string;
  displayName: string;
  avatarChefId: ChefId;
  xp: number;
  level: number;
  levelTitle: ChefLevelTitle;
  nextLevelXp: number | null;
  coins: number;
  totalCoinsEarned: number;
  unlockedCosmeticIds: string[];
  equippedCosmetics: EquippedCosmetics;
  unlockedAchievements: string[];
  achievementRecords: UnlockedAchievementRecord[];
  dailyMissions: MissionInstance[];
  weeklyMissions: MissionInstance[];
  streak: StreakSummary;
  completedMissionHistory: MissionHistoryEntry[];
  recentMatches: MatchHistoryRecord[];
  favoriteRecipeId: string | null;
  mostUsedChefId: ChefId | null;
  tutorialCompleted: boolean;
  tutorialRewardClaimed: boolean;
  hintsEnabled: boolean;
  language: SupportedLanguage;
  accessibilityPrefs: AccessibilityPreferences;
  privacyPrefs: PrivacyPreferences;
  blockedProfileIds: string[];
  mutedProfileIds: string[];
  warningsCount: number;
  restrictedUntil: number | null;
  suspended: boolean;
  appearOffline: boolean;
  showcasePublic: boolean;
  notificationPrefs: NotificationPreferences;
  notifications: PersistentNotification[];
  unreadNotificationCount: number;
  friends: FriendSummary[];
  savedPresetIds: string[];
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

export type SpectatorReactionId =
  | 'lets_go'
  | 'amazing'
  | 'oh_no'
  | 'that_was_close'
  | 'chef_of_the_day';

export interface SpectatorReactionMeta {
  id: SpectatorReactionId;
  text: string;
  emoji: string;
  accentHex: string;
  bgHex: string;
}

export interface SpectatorReactionEvent {
  id: string;
  spectatorId: string;
  spectatorName: string;
  reactionId: SpectatorReactionId;
  text: string;
  emoji: string;
  accentHex: string;
  bgHex: string;
  createdAt: number;
  expiresAt: number;
}

export interface SpectatorPublic {
  id: string;
  name: string;
  connected: boolean;
  joinedAt: number;
}

export type MatchHighlightType =
  | 'fastest_recipe'
  | 'perfect_recipe'
  | 'cooking_mistake'
  | 'major_disaster'
  | 'last_second'
  | 'score_comeback'
  | 'winner_reveal';

export interface MatchHighlight {
  id: string;
  type: MatchHighlightType;
  roundNumber: number;
  title: string;
  description: string;
  playerId: string | null;
  playerName: string | null;
  chefId: ChefId | null;
  badgeText: string;
  accentHex: string;
  bgHex: string;
  createdAt: number;
}

export interface PublicRoomState {
  stateVersion: number;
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
  gameConfig: RoomGameConfig;
  activeSeasonEventId: SeasonalEventId | null;
  teamScore: number;
  currentRecipe: Recipe | null;
  activeDisaster: KitchenDisaster | null;
  disasterTriggeredAt: number | null;
  disasterEndsAt: number | null;
  disasterEnded: boolean;
  disasterChallenge: DisasterChallengeState | null;
  players: PublicPlayer[];
  allowSpectators: boolean;
  spectators: SpectatorPublic[];
  spectatorCount: number;
  spectatorReactions: SpectatorReactionEvent[];
  matchHighlights: MatchHighlight[];
  roundHistory: RoundSummary[];
  latestRoundSummary: RoundSummary | null;
  awards: FunnyAward[];
  finalRankings: FinalPlayerStanding[];
  matchRewardByPlayer?: Record<string, MatchRewardSummary>;
}

export type ClientMessage =
  | { type: 'auth_profile'; profileId?: string; profileToken?: string }
  | {
      type: 'update_account_profile';
      displayName?: string;
      avatarChefId?: ChefId;
      hintsEnabled?: boolean;
      appearOffline?: boolean;
      showcasePublic?: boolean;
      language?: SupportedLanguage;
    }
  | { type: 'update_accessibility_prefs'; prefs: Partial<AccessibilityPreferences> }
  | { type: 'update_privacy_prefs'; prefs: Partial<PrivacyPreferences> }
  | { type: 'block_player'; targetProfileId: string }
  | { type: 'unblock_player'; targetProfileId: string }
  | { type: 'mute_player'; targetProfileId: string }
  | { type: 'unmute_player'; targetProfileId: string }
  | { type: 'report_player'; targetProfileId: string; targetName: string; reason: string; context?: string }
  | { type: 'generate_recovery_code' }
  | { type: 'redeem_recovery_code'; recoveryCode: string }
  | { type: 'delete_account'; confirmPhrase: string }
  | { type: 'claim_daily_reward' }
  | { type: 'claim_mission_reward'; scope: MissionScope; missionId: string }
  | { type: 'claim_streak_milestone'; milestoneDays: number }
  | { type: 'claim_tutorial_reward' }
  | { type: 'set_tutorial_state'; completed?: boolean; hintsEnabled?: boolean; resetPractice?: boolean }
  | { type: 'purchase_cosmetic'; cosmeticId: string }
  | { type: 'equip_cosmetics'; cosmetics: EquippedCosmetics }
  | { type: 'add_friend'; friendCode: string }
  | { type: 'remove_friend'; targetProfileId: string }
  | { type: 'send_room_invite'; targetProfileId: string }
  | { type: 'accept_room_invite'; roomCode: string; playerName?: string; chefId?: ChefId }
  | { type: 'mark_notifications_read'; notificationId?: string }
  | { type: 'clear_notifications' }
  | { type: 'update_notification_prefs'; prefs: Partial<NotificationPreferences> }
  | { type: 'get_leaderboard'; metric: LeaderboardMetric; period: LeaderboardPeriod; friendsOnly?: boolean; page?: number; pageSize?: number }
  | { type: 'get_seasonal_status' }
  | { type: 'get_community_hub'; page?: number }
  | { type: 'save_custom_preset'; title: string; description: string; config: RoomGameConfig; isPublic?: boolean }
  | { type: 'rename_custom_preset'; presetId: string; title: string }
  | { type: 'toggle_like_preset'; presetId: string }
  | { type: 'rate_custom_preset'; presetId: string; stars: number }
  | { type: 'report_custom_preset'; presetId: string; reason: string }
  | { type: 'save_favorite_preset'; presetId: string }
  | { type: 'send_emote'; emoteId: ChefEmoteId }
  | { type: 'send_lobby_chat'; presetId: string }
  | { type: 'start_match_countdown' }
  | {
      type: 'create_room';
      playerName: string;
      chefId?: ChefId;
      cosmetics?: EquippedCosmetics;
      gameConfig?: Partial<RoomGameConfig>;
    }
  | {
      type: 'update_room_config';
      gameConfig: Partial<RoomGameConfig>;
    }
  | {
      type: 'join_room';
      roomCode: string;
      playerName: string;
      chefId?: ChefId;
      cosmetics?: EquippedCosmetics;
    }
  | {
      type: 'join_spectator';
      roomCode: string;
      spectatorName: string;
    }
  | {
      type: 'reconnect_spectator';
      roomCode: string;
      spectatorToken: string;
    }
  | { type: 'leave_spectator' }
  | { type: 'send_spectator_reaction'; reactionId: SpectatorReactionId }
  | { type: 'toggle_allow_spectators'; allow: boolean }
  | { type: 'reconnect_room'; roomCode: string; playerToken: string }
  | { type: 'leave_room' }
  | { type: 'update_profile'; playerName?: string; chefId?: ChefId }
  | { type: 'toggle_ready'; ready?: boolean }
  | { type: 'kick_player'; targetPlayerId: string }
  | { type: 'start_match' }
  | { type: 'select_ingredient'; ingredientId: string; expectedRound?: number }
  | { type: 'remove_ingredient'; ingredientId: string; expectedRound?: number }
  | { type: 'clear_bowl'; expectedRound?: number }
  | {
      type: 'perform_cooking_action';
      action: CookingActionType;
      meterValue?: number;
      fillLevel?: number;
      placedCount?: number;
      expectedRound?: number;
    }
  | {
      type: 'disaster_action';
      actionType: DisasterActionType;
      timingValue?: number;
      hits?: number;
      balanced?: boolean;
      ingredientId?: string;
      expectedRound?: number;
    }
  | { type: 'clear_disaster'; expectedRound?: number }
  | { type: 'submit_dish'; expectedRound?: number }
  | { type: 'request_rematch' }
  | { type: 'ping' };

export type ServerMessage =
  | {
      type: 'profile_state';
      profile: PlayerProfilePublic;
      profileToken?: string;
      dailyCoinsGranted?: number;
      notifications?: ChallengeNotification[];
    }
  | {
      type: 'match_rewards';
      reward: MatchRewardSummary;
      profile: PlayerProfilePublic;
      notifications?: ChallengeNotification[];
    }
  | {
      type: 'challenge_notifications';
      notifications: ChallengeNotification[];
    }
  | {
      type: 'notification_pushed';
      notification: PersistentNotification;
      unreadCount: number;
    }
  | {
      type: 'leaderboard_data';
      metric: LeaderboardMetric;
      period: LeaderboardPeriod;
      friendsOnly: boolean;
      page: number;
      totalPages: number;
      totalCount: number;
      entries: LeaderboardEntry[];
      myRank: number | null;
    }
  | {
      type: 'seasonal_status_data';
      activeEvent: SeasonalEventMeta | null;
      activeEndsAt: number | null;
      upcomingEvents: Array<{ event: SeasonalEventMeta; startsAt: number; endsAt: number }>;
      announcements: AnnouncementBanner[];
      serverNow: number;
    }
  | {
      type: 'recovery_code_generated';
      recoveryCode: string;
      expiresAt: number;
    }
  | {
      type: 'account_deleted';
      profileId: string;
    }
  | {
      type: 'announcements_updated';
      announcements: AnnouncementBanner[];
    }
  | {
      type: 'community_hub_data';
      featuredPresets: CustomRulePreset[];
      myPresets: CustomRulePreset[];
      savedPresets: CustomRulePreset[];
      totalPresets: number;
      page: number;
      totalPages: number;
      challenges: CommunityChallengeSummary[];
      competitions: CompetitionSummary[];
      showcaseChefs: Array<{
        profileId: string;
        displayName: string;
        avatarChefId: ChefId;
        equippedCosmetics: EquippedCosmetics;
        level: number;
        levelTitle: ChefLevelTitle;
        favoriteRecipeId: string | null;
        bestMatchScore: number;
        achievementsCount: number;
        unlockedCosmeticsCount: number;
      }>;
    }
  | {
      type: 'preset_saved';
      preset: CustomRulePreset;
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
      type: 'spectator_session_established';
      roomCode: string;
      spectatorId: string;
      spectatorToken: string;
      state: PublicRoomState;
    }
  | {
      type: 'spectator_reaction_triggered';
      roomCode: string;
      reaction: SpectatorReactionEvent;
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
