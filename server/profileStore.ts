import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  ACHIEVEMENT_DEFINITIONS,
  ACHIEVEMENT_MAP,
  CHEF_CHARACTERS,
  COSMETIC_ITEMS,
  COSMETIC_MAP,
  DAILY_CHALLENGE_POOL,
  DAILY_LOGIN_COINS,
  DEFAULT_EQUIPPED_COSMETICS,
  STARTER_COSMETIC_IDS,
  STREAK_MILESTONES,
  WEEKLY_CHALLENGES,
  computeChefLevelFromXp,
} from '../shared/catalog.ts';
import type {
  AccessibilityPreferences,
  ChallengeNotification,
  ChefId,
  EquippedCosmetics,
  FriendSummary,
  IntegrityCheckReport,
  LeaderboardEntry,
  LeaderboardMetric,
  LeaderboardPeriod,
  MatchHistoryRecord,
  MatchRewardSummary,
  MissionHistoryEntry,
  MissionInstance,
  MissionScope,
  NotificationPreferences,
  PersistentNotification,
  PlayerCareerStats,
  PlayerProfilePublic,
  PrivacyPreferences,
  SpecialGameModeId,
  StreakSummary,
  SupportedLanguage,
  UnlockedAchievementRecord,
} from '../shared/types.ts';

export interface PeriodStatsBucket {
  score: number;
  wins: number;
  recipes: number;
  perfect: number;
  matches: number;
  cookTimeSeconds: number;
  dishesServed: number;
}

export interface StoredProfileRecord {
  profileId: string;
  profileToken: string;
  friendCode: string;
  displayName: string;
  avatarChefId: ChefId;
  xp: number;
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
  dailyStatsByKey: Record<string, PeriodStatsBucket>;
  weeklyStatsByKey: Record<string, PeriodStatsBucket>;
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
  friendProfileIds: string[];
  savedPresetIds: string[];
  lastDailyClaimDay: string | null;
  claimedMatchIds: string[];
  recoveryCodeHash: string | null;
  recoveryCodeExpiresAt: number | null;
  stats: PlayerCareerStats;
  createdAt: number;
  updatedAt: number;
}

export interface PersistedFileShape {
  version: 2;
  profiles: Record<string, StoredProfileRecord>;
}

const STARTER_COINS = 60;
const MAX_CLAIMED_MATCH_HISTORY = 160;
const MAX_RECENT_MATCHES = 30;
const MAX_NOTIFICATIONS = 60;
const MAX_MISSION_HISTORY = 50;

const SUPPORTED_LANGUAGES: SupportedLanguage[] = ['en', 'hi', 'te', 'es', 'ja', 'fr'];

export const DEFAULT_ACCESSIBILITY_PREFS: AccessibilityPreferences = {
  textScale: 'normal',
  highContrast: false,
  colorBlindMode: false,
  animationIntensity: 'full',
  audioSubtitles: false,
};

export const DEFAULT_PRIVACY_PREFS: PrivacyPreferences = {
  showDisplayName: true,
  profilePublic: true,
  showMatchHistory: true,
  allowFriendRequests: true,
  showOnlineStatus: true,
  allowRoomInvites: true,
};

export const DEFAULT_NOTIFICATION_PREFS: NotificationPreferences = {
  muteAll: false,
  friendActivity: true,
  roomInvites: true,
  challenges: true,
  achievements: true,
  events: true,
  competitions: true,
};

function makeStoreError(code: string, message: string): Error & { code: string } {
  return Object.assign(new Error(message), { code });
}

export function getUtcDayKey(now: number = Date.now()): string {
  return new Date(now).toISOString().slice(0, 10);
}

/**
 * Deterministic UTC Monday-start week key (YYYY-MM-DD of Monday) so
 * weekly missions & weekly leaderboards cannot be manipulated by local clocks.
 */
export function getUtcWeekKey(now: number = Date.now()): string {
  const d = new Date(now);
  const utcDay = d.getUTCDay(); // 0=Sun..6=Sat
  const diffToMonday = utcDay === 0 ? -6 : 1 - utcDay;
  const monday = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + diffToMonday));
  return monday.toISOString().slice(0, 10);
}

function diffUtcDays(fromDayKey: string, toDayKey: string): number {
  const fromMs = Date.parse(`${fromDayKey}T00:00:00.000Z`);
  const toMs = Date.parse(`${toDayKey}T00:00:00.000Z`);
  if (!Number.isFinite(fromMs) || !Number.isFinite(toMs)) return 999;
  return Math.round((toMs - fromMs) / 86_400_000);
}

function createEmptyStats(): PlayerCareerStats {
  return {
    matchesPlayed: 0,
    wins: 0,
    exactRecipesTotal: 0,
    disastersSurvivedTotal: 0,
    awardsEarnedTotal: 0,
    totalDishesServed: 0,
    totalScoreAccumulated: 0,
    bestMatchScore: 0,
    fastestCookSeconds: null,
    totalCookTimeSeconds: 0,
    perfectRecipesTotal: 0,
    bonusIngredientsTotal: 0,
    uniqueTeammateProfileIds: [],
    noMissMatches: 0,
    fastSubmitsUnder15s: 0,
    comebacksWon: 0,
    chefUsageCounts: {},
    recipePlayCounts: {},
    seasonalDishesServed: {},
  };
}

function createEmptyPeriodBucket(): PeriodStatsBucket {
  return {
    score: 0,
    wins: 0,
    recipes: 0,
    perfect: 0,
    matches: 0,
    cookTimeSeconds: 0,
    dishesServed: 0,
  };
}

function sanitizeDisplayName(raw: unknown, fallback = 'Sous Chef'): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw.replace(/[\u0000-\u001F\u007F<>]/g, '').trim().slice(0, 20);
  return cleaned.length > 0 ? cleaned : fallback;
}

function pickDailyMissionsForDay(dayKey: string): MissionInstance[] {
  // Deterministic daily rotation selecting 3 distinct daily challenges per UTC day
  let hash = 0;
  for (let i = 0; i < dayKey.length; i++) {
    hash = (hash * 31 + dayKey.charCodeAt(i)) >>> 0;
  }
  const pool = [...DAILY_CHALLENGE_POOL];
  const selected: MissionInstance[] = [];
  for (let i = 0; i < 3 && pool.length > 0; i++) {
    const idx = (hash + i * 7) % pool.length;
    const def = pool.splice(idx, 1)[0];
    selected.push({
      id: def.id,
      scope: 'daily',
      title: def.title,
      description: def.description,
      metric: def.metric,
      target: def.target,
      progress: 0,
      rewardCoins: def.rewardCoins,
      rewardCosmeticId: def.rewardCosmeticId,
      iconName: def.iconName,
      completed: false,
      claimed: false,
      resetKey: dayKey,
    });
  }
  return selected;
}

function buildWeeklyMissionsForWeek(weekKey: string): MissionInstance[] {
  return WEEKLY_CHALLENGES.map((def) => ({
    id: def.id,
    scope: 'weekly',
    title: def.title,
    description: def.description,
    metric: def.metric,
    target: def.target,
    progress: 0,
    rewardCoins: def.rewardCoins,
    rewardCosmeticId: def.rewardCosmeticId,
    iconName: def.iconName,
    completed: false,
    claimed: false,
    resetKey: weekKey,
  }));
}

export function sanitizeCosmeticsShape(raw: unknown): EquippedCosmetics {
  const input = (raw && typeof raw === 'object' ? raw : {}) as Partial<EquippedCosmetics>;
  return {
    hat: typeof input.hat === 'string' ? input.hat : null,
    outfit:
      typeof input.outfit === 'string' && input.outfit.length > 0
        ? input.outfit
        : DEFAULT_EQUIPPED_COSMETICS.outfit,
    apron: typeof input.apron === 'string' ? input.apron : null,
    accessory: typeof input.accessory === 'string' ? input.accessory : null,
    face:
      typeof input.face === 'string' && input.face.length > 0
        ? input.face
        : DEFAULT_EQUIPPED_COSMETICS.face,
  };
}

export function validateCosmeticsAgainstOwned(
  raw: EquippedCosmetics,
  ownedSet: Set<string>
): EquippedCosmetics {
  const clean = sanitizeCosmeticsShape(raw);

  if (clean.hat !== null) {
    const item = COSMETIC_MAP[clean.hat];
    if (!item || item.category !== 'hat') {
      throw makeStoreError('INVALID_COSMETIC', 'Unknown hat selected.');
    }
    if (!ownedSet.has(item.id)) {
      throw makeStoreError('COSMETIC_LOCKED', `Unlock ${item.name} before equipping it!`);
    }
  }

  const outfitItem = COSMETIC_MAP[clean.outfit];
  if (!outfitItem || outfitItem.category !== 'outfit') {
    throw makeStoreError('INVALID_COSMETIC', 'Unknown outfit selected.');
  }
  if (!ownedSet.has(outfitItem.id)) {
    throw makeStoreError('COSMETIC_LOCKED', `Unlock ${outfitItem.name} before equipping it!`);
  }

  if (clean.apron !== null) {
    const item = COSMETIC_MAP[clean.apron];
    if (!item || item.category !== 'apron') {
      throw makeStoreError('INVALID_COSMETIC', 'Unknown apron selected.');
    }
    if (!ownedSet.has(item.id)) {
      throw makeStoreError('COSMETIC_LOCKED', `Unlock ${item.name} before equipping it!`);
    }
  }

  if (clean.accessory !== null) {
    const item = COSMETIC_MAP[clean.accessory];
    if (!item || item.category !== 'accessory') {
      throw makeStoreError('INVALID_COSMETIC', 'Unknown accessory selected.');
    }
    if (!ownedSet.has(item.id)) {
      throw makeStoreError('COSMETIC_LOCKED', `Unlock ${item.name} before equipping it!`);
    }
  }

  const faceItem = COSMETIC_MAP[clean.face];
  if (!faceItem || faceItem.category !== 'face') {
    throw makeStoreError('INVALID_COSMETIC', 'Unknown face expression selected.');
  }
  if (!ownedSet.has(faceItem.id)) {
    throw makeStoreError('COSMETIC_LOCKED', `Unlock ${faceItem.name} before equipping it!`);
  }

  return clean;
}

export class ProfileStore {
  private profiles = new Map<string, StoredProfileRecord>();
  private friendCodeIndex = new Map<string, string>();
  private storageFilePath: string | null;
  private onlineResolver: ((profileId: string) => { online: boolean; roomCode: string | null }) | null = null;

  constructor(options: { storageFilePath?: string | null } = {}) {
    if (options.storageFilePath === undefined) {
      this.storageFilePath = path.join(process.cwd(), '.kitchen-panic-data', 'profiles.json');
    } else {
      this.storageFilePath = options.storageFilePath;
    }
    this.loadFromDisk();
  }

  public setOnlineResolver(
    resolver: (profileId: string) => { online: boolean; roomCode: string | null }
  ): void {
    this.onlineResolver = resolver;
  }

  public getStorageFilePath(): string | null {
    return this.storageFilePath;
  }

  public getAllProfileRecordsSnapshot(): Record<string, StoredProfileRecord> {
    return Object.fromEntries(
      Array.from(this.profiles.entries()).map(([k, v]) => [k, structuredClone(v)])
    );
  }

  public replaceAllProfileRecords(records: Record<string, StoredProfileRecord>): number {
    this.profiles.clear();
    this.friendCodeIndex.clear();
    let count = 0;
    for (const [id, rec] of Object.entries(records)) {
      const normalized = this.normalizeStoredRecord(id, rec);
      if (normalized) {
        this.profiles.set(normalized.profileId, normalized);
        this.friendCodeIndex.set(normalized.friendCode, normalized.profileId);
        count += 1;
      }
    }
    this.saveToDisk();
    return count;
  }

  private allocateFriendCode(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    for (let attempt = 0; attempt < 60; attempt++) {
      let code = 'CHEF-';
      for (let i = 0; i < 4; i++) {
        code += chars[crypto.randomInt(0, chars.length)];
      }
      if (!this.friendCodeIndex.has(code)) return code;
    }
    return `CHEF-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  }

  private normalizeStoredRecord(id: string, raw: Partial<StoredProfileRecord>): StoredProfileRecord | null {
    if (!raw || typeof raw !== 'object' || !raw.profileId || !raw.profileToken) return null;
    const now = Date.now();
    const dayKey = getUtcDayKey(now);
    const weekKey = getUtcWeekKey(now);

    const unlocked = new Set<string>([
      ...STARTER_COSMETIC_IDS,
      ...(Array.isArray(raw.unlockedCosmeticIds) ? raw.unlockedCosmeticIds : []),
    ]);
    const equipped = (() => {
      try {
        return validateCosmeticsAgainstOwned(
          raw.equippedCosmetics ?? DEFAULT_EQUIPPED_COSMETICS,
          unlocked
        );
      } catch {
        return { ...DEFAULT_EQUIPPED_COSMETICS };
      }
    })();

    const existingAch = Array.isArray(raw.unlockedAchievements) ? raw.unlockedAchievements : [];
    const existingRecords: UnlockedAchievementRecord[] = Array.isArray(raw.achievementRecords)
      ? raw.achievementRecords
      : existingAch.map((achId) => ({ id: achId, unlockedAt: raw.createdAt ?? now }));

    const stats: PlayerCareerStats = {
      ...createEmptyStats(),
      ...(raw.stats ?? {}),
      uniqueTeammateProfileIds: Array.isArray(raw.stats?.uniqueTeammateProfileIds)
        ? raw.stats.uniqueTeammateProfileIds
        : [],
      chefUsageCounts:
        raw.stats?.chefUsageCounts && typeof raw.stats.chefUsageCounts === 'object'
          ? { ...raw.stats.chefUsageCounts }
          : {},
      recipePlayCounts:
        raw.stats?.recipePlayCounts && typeof raw.stats.recipePlayCounts === 'object'
          ? { ...raw.stats.recipePlayCounts }
          : {},
      seasonalDishesServed:
        raw.stats?.seasonalDishesServed && typeof raw.stats.seasonalDishesServed === 'object'
          ? { ...raw.stats.seasonalDishesServed }
          : {},
    };

    const friendCode =
      typeof raw.friendCode === 'string' && raw.friendCode.length >= 4
        ? raw.friendCode
        : this.allocateFriendCode();

    const record: StoredProfileRecord = {
      profileId: raw.profileId || id,
      profileToken: raw.profileToken,
      friendCode,
      displayName: sanitizeDisplayName(raw.displayName, 'Sous Chef'),
      avatarChefId: CHEF_CHARACTERS.some((c) => c.id === raw.avatarChefId)
        ? (raw.avatarChefId as ChefId)
        : 'mochi',
      xp: typeof raw.xp === 'number' && raw.xp >= 0 ? Math.floor(raw.xp) : 0,
      coins: typeof raw.coins === 'number' && raw.coins >= 0 ? Math.floor(raw.coins) : STARTER_COINS,
      totalCoinsEarned:
        typeof raw.totalCoinsEarned === 'number'
          ? raw.totalCoinsEarned
          : typeof raw.coins === 'number'
            ? raw.coins
            : STARTER_COINS,
      unlockedCosmeticIds: Array.from(unlocked),
      equippedCosmetics: equipped,
      unlockedAchievements: existingAch,
      achievementRecords: existingRecords,
      dailyMissions:
        Array.isArray(raw.dailyMissions) && raw.dailyMissions[0]?.resetKey === dayKey
          ? raw.dailyMissions
          : pickDailyMissionsForDay(dayKey),
      weeklyMissions:
        Array.isArray(raw.weeklyMissions) && raw.weeklyMissions[0]?.resetKey === weekKey
          ? raw.weeklyMissions
          : buildWeeklyMissionsForWeek(weekKey),
      streak: {
        loginStreak: raw.streak?.loginStreak ?? 0,
        longestLoginStreak: raw.streak?.longestLoginStreak ?? 0,
        lastLoginDay: raw.streak?.lastLoginDay ?? null,
        challengeStreak: raw.streak?.challengeStreak ?? 0,
        longestChallengeStreak: raw.streak?.longestChallengeStreak ?? 0,
        lastChallengeDay: raw.streak?.lastChallengeDay ?? null,
        gracePeriodDays: 1,
        streakPaused: Boolean(raw.streak?.streakPaused),
        claimedMilestones: Array.isArray(raw.streak?.claimedMilestones)
          ? raw.streak.claimedMilestones
          : [],
      },
      completedMissionHistory: Array.isArray(raw.completedMissionHistory)
        ? raw.completedMissionHistory
        : [],
      recentMatches: Array.isArray(raw.recentMatches) ? raw.recentMatches : [],
      dailyStatsByKey:
        raw.dailyStatsByKey && typeof raw.dailyStatsByKey === 'object' ? raw.dailyStatsByKey : {},
      weeklyStatsByKey:
        raw.weeklyStatsByKey && typeof raw.weeklyStatsByKey === 'object' ? raw.weeklyStatsByKey : {},
      tutorialCompleted: Boolean(raw.tutorialCompleted),
      tutorialRewardClaimed: Boolean(raw.tutorialRewardClaimed),
      hintsEnabled: raw.hintsEnabled !== undefined ? Boolean(raw.hintsEnabled) : true,
      language: SUPPORTED_LANGUAGES.includes(raw.language as SupportedLanguage)
        ? (raw.language as SupportedLanguage)
        : 'en',
      accessibilityPrefs: {
        ...DEFAULT_ACCESSIBILITY_PREFS,
        ...(raw.accessibilityPrefs ?? {}),
      },
      privacyPrefs: {
        ...DEFAULT_PRIVACY_PREFS,
        ...(raw.privacyPrefs ?? {}),
      },
      blockedProfileIds: Array.isArray(raw.blockedProfileIds) ? raw.blockedProfileIds : [],
      mutedProfileIds: Array.isArray(raw.mutedProfileIds) ? raw.mutedProfileIds : [],
      warningsCount: typeof raw.warningsCount === 'number' ? raw.warningsCount : 0,
      restrictedUntil: typeof raw.restrictedUntil === 'number' ? raw.restrictedUntil : null,
      suspended: Boolean(raw.suspended),
      appearOffline: Boolean(raw.appearOffline),
      showcasePublic: raw.showcasePublic !== undefined ? Boolean(raw.showcasePublic) : true,
      notificationPrefs: {
        ...DEFAULT_NOTIFICATION_PREFS,
        ...(raw.notificationPrefs ?? {}),
      },
      notifications: Array.isArray(raw.notifications) ? raw.notifications : [],
      friendProfileIds: Array.isArray(raw.friendProfileIds) ? raw.friendProfileIds : [],
      savedPresetIds: Array.isArray(raw.savedPresetIds) ? raw.savedPresetIds : [],
      lastDailyClaimDay: typeof raw.lastDailyClaimDay === 'string' ? raw.lastDailyClaimDay : null,
      claimedMatchIds: Array.isArray(raw.claimedMatchIds) ? raw.claimedMatchIds : [],
      recoveryCodeHash: typeof raw.recoveryCodeHash === 'string' ? raw.recoveryCodeHash : null,
      recoveryCodeExpiresAt:
        typeof raw.recoveryCodeExpiresAt === 'number' ? raw.recoveryCodeExpiresAt : null,
      stats,
      createdAt: raw.createdAt ?? now,
      updatedAt: raw.updatedAt ?? now,
    };

    return record;
  }

  private loadFromDisk(): void {
    if (!this.storageFilePath) return;
    try {
      if (!fs.existsSync(this.storageFilePath)) return;
      const raw = fs.readFileSync(this.storageFilePath, 'utf8');
      if (!raw.trim()) return;
      const parsed = JSON.parse(raw) as PersistedFileShape;
      if (parsed && parsed.profiles && typeof parsed.profiles === 'object') {
        for (const [id, rec] of Object.entries(parsed.profiles)) {
          const normalized = this.normalizeStoredRecord(id, rec);
          if (normalized) {
            this.profiles.set(normalized.profileId, normalized);
            this.friendCodeIndex.set(normalized.friendCode, normalized.profileId);
          }
        }
      }
    } catch {
      // Ignore corrupted startup read cleanly
    }
  }

  private saveToDisk(): void {
    if (!this.storageFilePath) return;
    try {
      const dir = path.dirname(this.storageFilePath);
      fs.mkdirSync(dir, { recursive: true });
      const payload: PersistedFileShape = {
        version: 2,
        profiles: Object.fromEntries(this.profiles.entries()),
      };
      const tmpPath = `${this.storageFilePath}.${process.pid}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(payload, null, 2), 'utf8');
      fs.renameSync(tmpPath, this.storageFilePath);
    } catch {
      // Ignore disk write failure cleanly
    }
  }

  /**
   * Ensures daily & weekly missions rotate cleanly on server UTC day/week boundaries,
   * and updates the daily login streak with a transparent 1-day grace window.
   */
  public syncMissionsAndLoginStreak(rec: StoredProfileRecord, now: number = Date.now()): void {
    const dayKey = getUtcDayKey(now);
    const weekKey = getUtcWeekKey(now);

    if (!rec.dailyMissions.length || rec.dailyMissions[0].resetKey !== dayKey) {
      rec.dailyMissions = pickDailyMissionsForDay(dayKey);
    }
    if (!rec.weeklyMissions.length || rec.weeklyMissions[0].resetKey !== weekKey) {
      rec.weeklyMissions = buildWeeklyMissionsForWeek(weekKey);
    }

    // Login streak update with 1-day grace period
    const lastDay = rec.streak.lastLoginDay;
    if (lastDay !== dayKey) {
      if (!lastDay) {
        rec.streak.loginStreak = 1;
        rec.streak.streakPaused = false;
      } else {
        const diff = diffUtcDays(lastDay, dayKey);
        if (diff === 1) {
          rec.streak.loginStreak += 1;
          rec.streak.streakPaused = false;
        } else if (diff === 2) {
          // 1-day grace window: streak holds steady rather than punishing!
          rec.streak.loginStreak = Math.max(1, rec.streak.loginStreak + 1);
          rec.streak.streakPaused = true;
        } else if (diff > 2) {
          rec.streak.loginStreak = 1;
          rec.streak.streakPaused = false;
        }
      }
      rec.streak.lastLoginDay = dayKey;
      rec.streak.longestLoginStreak = Math.max(
        rec.streak.longestLoginStreak,
        rec.streak.loginStreak
      );
    }

    // Challenge streak check (preserve if within 1-day grace)
    if (rec.streak.lastChallengeDay && rec.streak.challengeStreak > 0) {
      const challengeDiff = diffUtcDays(rec.streak.lastChallengeDay, dayKey);
      if (challengeDiff === 2) {
        rec.streak.streakPaused = true;
      } else if (challengeDiff > 2) {
        rec.streak.challengeStreak = 0;
      }
    }
  }

  private getFavoriteRecipeId(rec: StoredProfileRecord): string | null {
    const entries = Object.entries(rec.stats.recipePlayCounts);
    if (entries.length === 0) return null;
    entries.sort((a, b) => b[1] - a[1]);
    return entries[0][0];
  }

  private getMostUsedChefId(rec: StoredProfileRecord): ChefId | null {
    const entries = Object.entries(rec.stats.chefUsageCounts);
    if (entries.length === 0) return null;
    entries.sort((a, b) => b[1] - a[1]);
    return entries[0][0] as ChefId;
  }

  private buildFriendSummaries(rec: StoredProfileRecord): FriendSummary[] {
    const list: FriendSummary[] = [];
    for (const fId of rec.friendProfileIds) {
      if (rec.blockedProfileIds.includes(fId)) continue;
      const friend = this.profiles.get(fId);
      if (!friend || friend.suspended) continue;
      if (friend.blockedProfileIds.includes(rec.profileId)) continue;

      const status =
        this.onlineResolver && !friend.appearOffline && friend.privacyPrefs.showOnlineStatus
          ? this.onlineResolver(friend.profileId)
          : { online: false, roomCode: null };

      const lvl = computeChefLevelFromXp(friend.xp);
      const completedDaily = friend.dailyMissions.filter((m) => m.completed).length;
      const dailyPct = Math.round((completedDaily / Math.max(1, friend.dailyMissions.length)) * 100);

      list.push({
        profileId: friend.profileId,
        friendCode: friend.friendCode,
        displayName: friend.privacyPrefs.showDisplayName ? friend.displayName : `Chef ${friend.friendCode}`,
        avatarChefId: friend.avatarChefId,
        equippedCosmetics: { ...friend.equippedCosmetics },
        level: lvl.level,
        levelTitle: lvl.title,
        online: status.online,
        inRoomCode: status.roomCode,
        statusLabel: status.roomCode
          ? `Cooking in ${status.roomCode}`
          : status.online
            ? 'Online in Kitchen'
            : 'Offline',
        wins: friend.stats.wins,
        bestMatchScore: friend.stats.bestMatchScore,
        achievementsCount: friend.unlockedAchievements.length,
        challengeProgressPct: dailyPct,
      });
    }
    return list;
  }

  private toPublicProfile(rec: StoredProfileRecord, now: number = Date.now()): PlayerProfilePublic {
    this.syncMissionsAndLoginStreak(rec, now);
    const today = getUtcDayKey(now);
    const levelInfo = computeChefLevelFromXp(rec.xp);
    const unreadCount = rec.notifications.filter((n) => !n.read).length;

    return {
      profileId: rec.profileId,
      friendCode: rec.friendCode,
      displayName: rec.displayName,
      avatarChefId: rec.avatarChefId,
      xp: rec.xp,
      level: levelInfo.level,
      levelTitle: levelInfo.title,
      nextLevelXp: levelInfo.nextLevelXp,
      coins: rec.coins,
      totalCoinsEarned: rec.totalCoinsEarned,
      unlockedCosmeticIds: [...rec.unlockedCosmeticIds],
      equippedCosmetics: { ...rec.equippedCosmetics },
      unlockedAchievements: [...rec.unlockedAchievements],
      achievementRecords: rec.achievementRecords.map((a) => ({ ...a })),
      dailyMissions: rec.dailyMissions.map((m) => ({ ...m })),
      weeklyMissions: rec.weeklyMissions.map((m) => ({ ...m })),
      streak: { ...rec.streak, claimedMilestones: [...rec.streak.claimedMilestones] },
      completedMissionHistory: rec.completedMissionHistory.map((h) => ({ ...h })),
      recentMatches: rec.recentMatches.map((m) => ({ ...m })),
      favoriteRecipeId: this.getFavoriteRecipeId(rec),
      mostUsedChefId: this.getMostUsedChefId(rec),
      tutorialCompleted: rec.tutorialCompleted,
      tutorialRewardClaimed: rec.tutorialRewardClaimed,
      hintsEnabled: rec.hintsEnabled,
      language: rec.language,
      accessibilityPrefs: { ...rec.accessibilityPrefs },
      privacyPrefs: { ...rec.privacyPrefs },
      blockedProfileIds: [...rec.blockedProfileIds],
      mutedProfileIds: [...rec.mutedProfileIds],
      warningsCount: rec.warningsCount,
      restrictedUntil: rec.restrictedUntil,
      suspended: rec.suspended,
      appearOffline: rec.appearOffline,
      showcasePublic: rec.showcasePublic,
      notificationPrefs: { ...rec.notificationPrefs },
      notifications: rec.notifications.slice(0, 30),
      unreadNotificationCount: unreadCount,
      friends: this.buildFriendSummaries(rec),
      savedPresetIds: [...rec.savedPresetIds],
      lastDailyClaimDay: rec.lastDailyClaimDay,
      dailyRewardAvailable: rec.lastDailyClaimDay !== today,
      stats: {
        ...rec.stats,
        uniqueTeammateProfileIds: [...rec.stats.uniqueTeammateProfileIds],
        chefUsageCounts: { ...rec.stats.chefUsageCounts },
        recipePlayCounts: { ...rec.stats.recipePlayCounts },
        seasonalDishesServed: { ...rec.stats.seasonalDishesServed },
      },
    };
  }

  public authenticateProfile(
    profileId?: string,
    profileToken?: string,
    now: number = Date.now()
  ): { profile: PlayerProfilePublic; profileToken: string; created: boolean } {
    if (profileId && profileToken) {
      const existing = this.profiles.get(profileId);
      if (existing && existing.profileToken === profileToken) {
        if (existing.suspended) {
          throw makeStoreError(
            'ACCOUNT_SUSPENDED',
            'This chef account is currently suspended by kitchen moderation.'
          );
        }
        this.syncMissionsAndLoginStreak(existing, now);
        existing.updatedAt = now;
        this.saveToDisk();
        return {
          profile: this.toPublicProfile(existing, now),
          profileToken: existing.profileToken,
          created: false,
        };
      }
    }

    const dayKey = getUtcDayKey(now);
    const weekKey = getUtcWeekKey(now);
    const newId = `chef_${crypto.randomUUID()}`;
    const newToken = crypto.randomBytes(24).toString('hex');
    const friendCode = this.allocateFriendCode();

    const record: StoredProfileRecord = {
      profileId: newId,
      profileToken: newToken,
      friendCode,
      displayName: `Chef ${friendCode.slice(-4)}`,
      avatarChefId: 'mochi',
      xp: 0,
      coins: STARTER_COINS,
      totalCoinsEarned: STARTER_COINS,
      unlockedCosmeticIds: [...STARTER_COSMETIC_IDS],
      equippedCosmetics: { ...DEFAULT_EQUIPPED_COSMETICS },
      unlockedAchievements: [],
      achievementRecords: [],
      dailyMissions: pickDailyMissionsForDay(dayKey),
      weeklyMissions: buildWeeklyMissionsForWeek(weekKey),
      streak: {
        loginStreak: 1,
        longestLoginStreak: 1,
        lastLoginDay: dayKey,
        challengeStreak: 0,
        longestChallengeStreak: 0,
        lastChallengeDay: null,
        gracePeriodDays: 1,
        streakPaused: false,
        claimedMilestones: [],
      },
      completedMissionHistory: [],
      recentMatches: [],
      dailyStatsByKey: {},
      weeklyStatsByKey: {},
      tutorialCompleted: false,
      tutorialRewardClaimed: false,
      hintsEnabled: true,
      language: 'en',
      accessibilityPrefs: { ...DEFAULT_ACCESSIBILITY_PREFS },
      privacyPrefs: { ...DEFAULT_PRIVACY_PREFS },
      blockedProfileIds: [],
      mutedProfileIds: [],
      warningsCount: 0,
      restrictedUntil: null,
      suspended: false,
      appearOffline: false,
      showcasePublic: true,
      notificationPrefs: { ...DEFAULT_NOTIFICATION_PREFS },
      notifications: [
        {
          id: crypto.randomUUID(),
          category: 'challenge',
          title: 'Welcome to Kitchen Panic!',
          message: 'Check out today’s 3 Daily Challenges or try the Kitchen Buddy Tutorial for starter coins!',
          createdAt: now,
          read: false,
          actionType: 'open_challenges',
        },
      ],
      friendProfileIds: [],
      savedPresetIds: [],
      lastDailyClaimDay: null,
      claimedMatchIds: [],
      recoveryCodeHash: null,
      recoveryCodeExpiresAt: null,
      stats: createEmptyStats(),
      createdAt: now,
      updatedAt: now,
    };

    this.profiles.set(newId, record);
    this.friendCodeIndex.set(friendCode, newId);
    this.saveToDisk();
    return {
      profile: this.toPublicProfile(record, now),
      profileToken: newToken,
      created: true,
    };
  }

  public verifyProfileToken(profileId: string, profileToken: string): boolean {
    const rec = this.profiles.get(profileId);
    return Boolean(rec && rec.profileToken === profileToken);
  }

  public getPublicProfile(profileId: string, now: number = Date.now()): PlayerProfilePublic | null {
    const rec = this.profiles.get(profileId);
    return rec ? this.toPublicProfile(rec, now) : null;
  }

  public getEquippedCosmetics(profileId: string): EquippedCosmetics | null {
    const rec = this.profiles.get(profileId);
    return rec ? { ...rec.equippedCosmetics } : null;
  }

  public assertNotRestricted(profileId: string, now: number = Date.now()): void {
    const rec = this.profiles.get(profileId);
    if (!rec) return;
    if (rec.suspended) {
      throw makeStoreError('ACCOUNT_SUSPENDED', 'Account suspended by moderation.');
    }
    if (rec.restrictedUntil && now < rec.restrictedUntil) {
      const mins = Math.max(1, Math.ceil((rec.restrictedUntil - now) / 60_000));
      throw makeStoreError(
        'ACCOUNT_RESTRICTED',
        `Multiplayer actions temporarily restricted (${mins} min remaining).`
      );
    }
  }

  public updateAccountProfile(
    profileId: string,
    updates: {
      displayName?: string;
      avatarChefId?: ChefId;
      hintsEnabled?: boolean;
      appearOffline?: boolean;
      showcasePublic?: boolean;
      language?: SupportedLanguage;
    },
    now: number = Date.now()
  ): PlayerProfilePublic {
    const rec = this.requireRecord(profileId);
    if (updates.displayName !== undefined) {
      rec.displayName = sanitizeDisplayName(updates.displayName, rec.displayName);
    }
    if (updates.avatarChefId !== undefined) {
      if (!CHEF_CHARACTERS.some((c) => c.id === updates.avatarChefId)) {
        throw makeStoreError('INVALID_CHEF', 'Unknown avatar chef selected.');
      }
      rec.avatarChefId = updates.avatarChefId;
    }
    if (updates.hintsEnabled !== undefined) {
      rec.hintsEnabled = Boolean(updates.hintsEnabled);
    }
    if (updates.appearOffline !== undefined) {
      rec.appearOffline = Boolean(updates.appearOffline);
    }
    if (updates.showcasePublic !== undefined) {
      rec.showcasePublic = Boolean(updates.showcasePublic);
    }
    if (updates.language !== undefined) {
      if (SUPPORTED_LANGUAGES.includes(updates.language)) {
        rec.language = updates.language;
      }
    }
    rec.updatedAt = now;
    this.saveToDisk();
    return this.toPublicProfile(rec, now);
  }

  public updateAccessibilityPrefs(
    profileId: string,
    prefs: Partial<AccessibilityPreferences>,
    now: number = Date.now()
  ): PlayerProfilePublic {
    const rec = this.requireRecord(profileId);
    if (prefs.textScale && ['normal', 'large', 'xl'].includes(prefs.textScale)) {
      rec.accessibilityPrefs.textScale = prefs.textScale;
    }
    if (prefs.highContrast !== undefined) {
      rec.accessibilityPrefs.highContrast = Boolean(prefs.highContrast);
    }
    if (prefs.colorBlindMode !== undefined) {
      rec.accessibilityPrefs.colorBlindMode = Boolean(prefs.colorBlindMode);
    }
    if (
      prefs.animationIntensity &&
      ['full', 'reduced', 'off'].includes(prefs.animationIntensity)
    ) {
      rec.accessibilityPrefs.animationIntensity = prefs.animationIntensity;
    }
    if (prefs.audioSubtitles !== undefined) {
      rec.accessibilityPrefs.audioSubtitles = Boolean(prefs.audioSubtitles);
    }
    rec.updatedAt = now;
    this.saveToDisk();
    return this.toPublicProfile(rec, now);
  }

  public updatePrivacyPrefs(
    profileId: string,
    prefs: Partial<PrivacyPreferences>,
    now: number = Date.now()
  ): PlayerProfilePublic {
    const rec = this.requireRecord(profileId);
    if (prefs.showDisplayName !== undefined) {
      rec.privacyPrefs.showDisplayName = Boolean(prefs.showDisplayName);
    }
    if (prefs.profilePublic !== undefined) {
      rec.privacyPrefs.profilePublic = Boolean(prefs.profilePublic);
    }
    if (prefs.showMatchHistory !== undefined) {
      rec.privacyPrefs.showMatchHistory = Boolean(prefs.showMatchHistory);
    }
    if (prefs.allowFriendRequests !== undefined) {
      rec.privacyPrefs.allowFriendRequests = Boolean(prefs.allowFriendRequests);
    }
    if (prefs.showOnlineStatus !== undefined) {
      rec.privacyPrefs.showOnlineStatus = Boolean(prefs.showOnlineStatus);
    }
    if (prefs.allowRoomInvites !== undefined) {
      rec.privacyPrefs.allowRoomInvites = Boolean(prefs.allowRoomInvites);
    }
    rec.updatedAt = now;
    this.saveToDisk();
    return this.toPublicProfile(rec, now);
  }

  public updateNotificationPrefs(
    profileId: string,
    prefs: Partial<NotificationPreferences>,
    now: number = Date.now()
  ): PlayerProfilePublic {
    const rec = this.requireRecord(profileId);
    rec.notificationPrefs = {
      muteAll: prefs.muteAll !== undefined ? Boolean(prefs.muteAll) : rec.notificationPrefs.muteAll,
      friendActivity:
        prefs.friendActivity !== undefined
          ? Boolean(prefs.friendActivity)
          : rec.notificationPrefs.friendActivity,
      roomInvites:
        prefs.roomInvites !== undefined
          ? Boolean(prefs.roomInvites)
          : rec.notificationPrefs.roomInvites,
      challenges:
        prefs.challenges !== undefined
          ? Boolean(prefs.challenges)
          : rec.notificationPrefs.challenges,
      achievements:
        prefs.achievements !== undefined
          ? Boolean(prefs.achievements)
          : rec.notificationPrefs.achievements,
      events:
        prefs.events !== undefined ? Boolean(prefs.events) : rec.notificationPrefs.events,
      competitions:
        prefs.competitions !== undefined
          ? Boolean(prefs.competitions)
          : rec.notificationPrefs.competitions,
    };
    rec.updatedAt = now;
    this.saveToDisk();
    return this.toPublicProfile(rec, now);
  }

  public pushNotification(
    profileId: string,
    input: Omit<PersistentNotification, 'id' | 'createdAt' | 'read'>,
    now: number = Date.now()
  ): PersistentNotification | null {
    const rec = this.profiles.get(profileId);
    if (!rec) return null;

    if (rec.notificationPrefs.muteAll) return null;
    if (input.category === 'friend_activity' && !rec.notificationPrefs.friendActivity) return null;
    if (input.category === 'room_invite' && !rec.notificationPrefs.roomInvites) return null;
    if (input.category === 'challenge' && !rec.notificationPrefs.challenges) return null;
    if (input.category === 'achievement' && !rec.notificationPrefs.achievements) return null;
    if (input.category === 'event' && !rec.notificationPrefs.events) return null;
    if (input.category === 'competition' && !rec.notificationPrefs.competitions) return null;

    const note: PersistentNotification = {
      id: crypto.randomUUID(),
      ...input,
      createdAt: now,
      read: false,
    };
    rec.notifications.unshift(note);
    if (rec.notifications.length > MAX_NOTIFICATIONS) {
      rec.notifications.length = MAX_NOTIFICATIONS;
    }
    rec.updatedAt = now;
    this.saveToDisk();
    return note;
  }

  public markNotificationsRead(
    profileId: string,
    notificationId?: string,
    now: number = Date.now()
  ): PlayerProfilePublic {
    const rec = this.requireRecord(profileId);
    for (const n of rec.notifications) {
      if (!notificationId || n.id === notificationId) {
        n.read = true;
      }
    }
    rec.updatedAt = now;
    this.saveToDisk();
    return this.toPublicProfile(rec, now);
  }

  public clearNotifications(profileId: string, now: number = Date.now()): PlayerProfilePublic {
    const rec = this.requireRecord(profileId);
    rec.notifications = [];
    rec.updatedAt = now;
    this.saveToDisk();
    return this.toPublicProfile(rec, now);
  }

  public addFriendByCode(
    profileId: string,
    rawFriendCode: string,
    now: number = Date.now()
  ): { profile: PlayerProfilePublic; targetProfileId: string } {
    const rec = this.requireRecord(profileId);
    const normalized = String(rawFriendCode || '')
      .toUpperCase()
      .trim()
      .replace(/[^A-Z0-9-]/g, '');
    const targetId = this.friendCodeIndex.get(normalized);
    if (!targetId) {
      throw makeStoreError('FRIEND_NOT_FOUND', `No chef found with friend code "${normalized}".`);
    }
    if (targetId === profileId) {
      throw makeStoreError('INVALID_FRIEND', 'You are already your own favorite sous chef!');
    }
    const target = this.profiles.get(targetId);
    if (!target || target.suspended) {
      throw makeStoreError('FRIEND_NOT_FOUND', 'Chef profile is unavailable.');
    }
    if (
      rec.blockedProfileIds.includes(targetId) ||
      target.blockedProfileIds.includes(profileId)
    ) {
      throw makeStoreError('BLOCKED_USER', 'Cannot add a blocked chef as a friend.');
    }
    if (!target.privacyPrefs.allowFriendRequests) {
      throw makeStoreError(
        'FRIEND_REQUESTS_DISABLED',
        `${target.displayName} is not accepting friend requests right now.`
      );
    }

    if (!rec.friendProfileIds.includes(targetId)) {
      rec.friendProfileIds.push(targetId);
    }
    if (!target.friendProfileIds.includes(profileId)) {
      target.friendProfileIds.push(profileId);
    }

    this.pushNotification(
      targetId,
      {
        category: 'friend_activity',
        title: 'New Kitchen Friend!',
        message: `${rec.displayName} (${rec.friendCode}) added you as a friend!`,
        actionType: 'open_profile',
      },
      now
    );

    rec.updatedAt = now;
    target.updatedAt = now;
    this.saveToDisk();
    return { profile: this.toPublicProfile(rec, now), targetProfileId: targetId };
  }

  public removeFriend(
    profileId: string,
    targetProfileId: string,
    now: number = Date.now()
  ): PlayerProfilePublic {
    const rec = this.requireRecord(profileId);
    rec.friendProfileIds = rec.friendProfileIds.filter((id) => id !== targetProfileId);
    const target = this.profiles.get(targetProfileId);
    if (target) {
      target.friendProfileIds = target.friendProfileIds.filter((id) => id !== profileId);
      target.updatedAt = now;
    }
    rec.updatedAt = now;
    this.saveToDisk();
    return this.toPublicProfile(rec, now);
  }

  public blockPlayer(
    profileId: string,
    targetProfileId: string,
    now: number = Date.now()
  ): PlayerProfilePublic {
    const rec = this.requireRecord(profileId);
    if (targetProfileId === profileId) {
      throw makeStoreError('INVALID_TARGET', 'You cannot block yourself.');
    }
    if (!rec.blockedProfileIds.includes(targetProfileId)) {
      rec.blockedProfileIds.push(targetProfileId);
    }
    rec.friendProfileIds = rec.friendProfileIds.filter((id) => id !== targetProfileId);
    const target = this.profiles.get(targetProfileId);
    if (target) {
      target.friendProfileIds = target.friendProfileIds.filter((id) => id !== profileId);
      target.updatedAt = now;
    }
    rec.updatedAt = now;
    this.saveToDisk();
    return this.toPublicProfile(rec, now);
  }

  public unblockPlayer(
    profileId: string,
    targetProfileId: string,
    now: number = Date.now()
  ): PlayerProfilePublic {
    const rec = this.requireRecord(profileId);
    rec.blockedProfileIds = rec.blockedProfileIds.filter((id) => id !== targetProfileId);
    rec.updatedAt = now;
    this.saveToDisk();
    return this.toPublicProfile(rec, now);
  }

  public mutePlayer(
    profileId: string,
    targetProfileId: string,
    now: number = Date.now()
  ): PlayerProfilePublic {
    const rec = this.requireRecord(profileId);
    if (!rec.mutedProfileIds.includes(targetProfileId)) {
      rec.mutedProfileIds.push(targetProfileId);
    }
    rec.updatedAt = now;
    this.saveToDisk();
    return this.toPublicProfile(rec, now);
  }

  public unmutePlayer(
    profileId: string,
    targetProfileId: string,
    now: number = Date.now()
  ): PlayerProfilePublic {
    const rec = this.requireRecord(profileId);
    rec.mutedProfileIds = rec.mutedProfileIds.filter((id) => id !== targetProfileId);
    rec.updatedAt = now;
    this.saveToDisk();
    return this.toPublicProfile(rec, now);
  }

  public canInviteTarget(senderProfileId: string, targetProfileId: string): { ok: boolean; reason?: string } {
    const sender = this.profiles.get(senderProfileId);
    const target = this.profiles.get(targetProfileId);
    if (!sender || !target || target.suspended) {
      return { ok: false, reason: 'Chef account not found.' };
    }
    if (
      target.blockedProfileIds.includes(senderProfileId) ||
      sender.blockedProfileIds.includes(targetProfileId)
    ) {
      return { ok: false, reason: 'You cannot invite a blocked chef.' };
    }
    if (!target.privacyPrefs.allowRoomInvites) {
      return { ok: false, reason: `${target.displayName} has disabled room invitations.` };
    }
    return { ok: true };
  }

  public toggleSavedPreset(
    profileId: string,
    presetId: string,
    now: number = Date.now()
  ): PlayerProfilePublic {
    const rec = this.requireRecord(profileId);
    if (rec.savedPresetIds.includes(presetId)) {
      rec.savedPresetIds = rec.savedPresetIds.filter((id) => id !== presetId);
    } else {
      rec.savedPresetIds.push(presetId);
    }
    rec.updatedAt = now;
    this.saveToDisk();
    return this.toPublicProfile(rec, now);
  }

  public claimDailyReward(
    profileId: string,
    now: number = Date.now()
  ): { profile: PlayerProfilePublic; coinsGranted: number } {
    const rec = this.requireRecord(profileId);
    this.syncMissionsAndLoginStreak(rec, now);
    const today = getUtcDayKey(now);
    if (rec.lastDailyClaimDay === today) {
      throw makeStoreError(
        'DAILY_ALREADY_CLAIMED',
        'Daily Chef Gift already claimed today! Come back tomorrow.'
      );
    }
    rec.coins += DAILY_LOGIN_COINS;
    rec.totalCoinsEarned += DAILY_LOGIN_COINS;
    rec.lastDailyClaimDay = today;
    rec.updatedAt = now;
    this.saveToDisk();
    return {
      profile: this.toPublicProfile(rec, now),
      coinsGranted: DAILY_LOGIN_COINS,
    };
  }

  public claimMissionReward(
    profileId: string,
    scope: MissionScope,
    missionId: string,
    now: number = Date.now()
  ): { profile: PlayerProfilePublic; notifications: ChallengeNotification[] } {
    const rec = this.requireRecord(profileId);
    this.syncMissionsAndLoginStreak(rec, now);
    const pool = scope === 'daily' ? rec.dailyMissions : rec.weeklyMissions;
    const mission = pool.find((m) => m.id === missionId);
    if (!mission) {
      throw makeStoreError('MISSION_NOT_FOUND', 'Challenge not found for this period.');
    }
    if (!mission.completed) {
      throw makeStoreError('MISSION_NOT_COMPLETE', 'Finish the challenge objective first!');
    }
    if (mission.claimed) {
      throw makeStoreError('MISSION_ALREADY_CLAIMED', 'You already claimed this challenge reward.');
    }

    mission.claimed = true;
    rec.coins += mission.rewardCoins;
    rec.totalCoinsEarned += mission.rewardCoins;
    rec.xp += scope === 'daily' ? 35 : 90;

    if (
      mission.rewardCosmeticId &&
      COSMETIC_MAP[mission.rewardCosmeticId] &&
      !rec.unlockedCosmeticIds.includes(mission.rewardCosmeticId)
    ) {
      rec.unlockedCosmeticIds.push(mission.rewardCosmeticId);
    }

    rec.completedMissionHistory.unshift({
      id: mission.id,
      scope: mission.scope,
      title: mission.title,
      rewardCoins: mission.rewardCoins,
      rewardCosmeticId: mission.rewardCosmeticId,
      completedAt: now,
      resetKey: mission.resetKey,
    });
    if (rec.completedMissionHistory.length > MAX_MISSION_HISTORY) {
      rec.completedMissionHistory.length = MAX_MISSION_HISTORY;
    }

    const notifications: ChallengeNotification[] = [
      {
        id: crypto.randomUUID(),
        kind: 'reward_claimed',
        title: `${mission.title} Claimed!`,
        subtitle: `+${mission.rewardCoins} Coins & Kitchen XP added!`,
        rewardCoins: mission.rewardCoins,
        rewardCosmeticId: mission.rewardCosmeticId,
        createdAt: now,
      },
    ];

    rec.updatedAt = now;
    this.saveToDisk();
    return { profile: this.toPublicProfile(rec, now), notifications };
  }

  public claimStreakMilestone(
    profileId: string,
    milestoneDays: number,
    now: number = Date.now()
  ): { profile: PlayerProfilePublic; notifications: ChallengeNotification[] } {
    const rec = this.requireRecord(profileId);
    this.syncMissionsAndLoginStreak(rec, now);
    const milestone = STREAK_MILESTONES.find((m) => m.days === milestoneDays);
    if (!milestone) {
      throw makeStoreError('MILESTONE_NOT_FOUND', 'Unknown streak milestone.');
    }
    const maxStreak = Math.max(rec.streak.loginStreak, rec.streak.challengeStreak);
    if (maxStreak < milestone.days) {
      throw makeStoreError(
        'MILESTONE_NOT_REACHED',
        `Reach a ${milestone.days}-day streak first (${maxStreak}/${milestone.days}).`
      );
    }
    if (rec.streak.claimedMilestones.includes(milestone.days)) {
      throw makeStoreError(
        'MILESTONE_ALREADY_CLAIMED',
        'That streak milestone reward was already claimed!'
      );
    }

    rec.streak.claimedMilestones.push(milestone.days);
    rec.coins += milestone.rewardCoins;
    rec.totalCoinsEarned += milestone.rewardCoins;
    rec.xp += 60;

    if (
      milestone.rewardCosmeticId &&
      COSMETIC_MAP[milestone.rewardCosmeticId] &&
      !rec.unlockedCosmeticIds.includes(milestone.rewardCosmeticId)
    ) {
      rec.unlockedCosmeticIds.push(milestone.rewardCosmeticId);
    }

    const notifications: ChallengeNotification[] = [
      {
        id: crypto.randomUUID(),
        kind: 'streak_milestone',
        title: `${milestone.title} Unlocked!`,
        subtitle: `+${milestone.rewardCoins} Coins awarded!`,
        rewardCoins: milestone.rewardCoins,
        rewardCosmeticId: milestone.rewardCosmeticId,
        createdAt: now,
      },
    ];

    rec.updatedAt = now;
    this.saveToDisk();
    return { profile: this.toPublicProfile(rec, now), notifications };
  }

  public claimTutorialReward(
    profileId: string,
    now: number = Date.now()
  ): { profile: PlayerProfilePublic; notifications: ChallengeNotification[] } {
    const rec = this.requireRecord(profileId);
    rec.tutorialCompleted = true;
    if (rec.tutorialRewardClaimed) {
      throw makeStoreError(
        'TUTORIAL_ALREADY_CLAIMED',
        'Tutorial starter rewards were already claimed once for your chef account!'
      );
    }

    rec.tutorialRewardClaimed = true;
    const bonusCoins = 50;
    rec.coins += bonusCoins;
    rec.totalCoinsEarned += bonusCoins;
    rec.xp += 60;

    if (!rec.unlockedCosmeticIds.includes('beginner_apron')) {
      rec.unlockedCosmeticIds.push('beginner_apron');
    }
    if (!rec.unlockedAchievements.includes('tutorial_graduate')) {
      rec.unlockedAchievements.push('tutorial_graduate');
      rec.achievementRecords.push({ id: 'tutorial_graduate', unlockedAt: now });
    }

    const notifications: ChallengeNotification[] = [
      {
        id: crypto.randomUUID(),
        kind: 'achievement_unlocked',
        title: 'Kitchen Buddy Graduate!',
        subtitle: 'Unlocked +50 Coins, Kitchen Buddy Emote & Beginner Apron!',
        rewardCoins: bonusCoins,
        rewardCosmeticId: 'beginner_apron',
        createdAt: now,
      },
    ];

    this.pushNotification(
      profileId,
      {
        category: 'achievement',
        title: 'Tutorial Completed!',
        message: 'You earned +50 Coins, Kitchen Buddy Emote & Beginner Apron!',
        actionType: 'open_profile',
      },
      now
    );

    rec.updatedAt = now;
    this.saveToDisk();
    return { profile: this.toPublicProfile(rec, now), notifications };
  }

  public setTutorialState(
    profileId: string,
    input: { completed?: boolean; hintsEnabled?: boolean },
    now: number = Date.now()
  ): PlayerProfilePublic {
    const rec = this.requireRecord(profileId);
    if (input.completed !== undefined) {
      rec.tutorialCompleted = Boolean(input.completed);
    }
    if (input.hintsEnabled !== undefined) {
      rec.hintsEnabled = Boolean(input.hintsEnabled);
    }
    rec.updatedAt = now;
    this.saveToDisk();
    return this.toPublicProfile(rec, now);
  }

  public purchaseCosmetic(
    profileId: string,
    cosmeticId: string,
    now: number = Date.now()
  ): PlayerProfilePublic {
    const rec = this.requireRecord(profileId);
    const item = COSMETIC_MAP[cosmeticId];
    if (!item) {
      throw makeStoreError('INVALID_COSMETIC', 'That wardrobe item does not exist.');
    }
    if (rec.unlockedCosmeticIds.includes(cosmeticId)) {
      throw makeStoreError('ALREADY_OWNED', `${item.name} is already in your wardrobe!`);
    }
    if (item.unlock.type === 'starter') {
      rec.unlockedCosmeticIds.push(cosmeticId);
      this.saveToDisk();
      return this.toPublicProfile(rec, now);
    }
    if (item.unlock.type === 'achievement' || item.unlock.type === 'milestone') {
      throw makeStoreError(
        'ACHIEVEMENT_REQUIRED',
        `${item.name} unlocks by milestone: ${item.unlock.requirementLabel}`
      );
    }
    if (rec.coins < item.unlock.cost) {
      throw makeStoreError(
        'INSUFFICIENT_COINS',
        `Need ${item.unlock.cost} coins for ${item.name} (you have ${rec.coins}).`
      );
    }

    rec.coins -= item.unlock.cost;
    rec.unlockedCosmeticIds.push(cosmeticId);
    rec.updatedAt = now;
    this.saveToDisk();
    return this.toPublicProfile(rec, now);
  }

  public equipCosmetics(
    profileId: string,
    cosmetics: EquippedCosmetics,
    now: number = Date.now()
  ): PlayerProfilePublic {
    const rec = this.requireRecord(profileId);
    const validated = validateCosmeticsAgainstOwned(cosmetics, new Set(rec.unlockedCosmeticIds));
    rec.equippedCosmetics = validated;
    rec.updatedAt = now;
    this.saveToDisk();
    return this.toPublicProfile(rec, now);
  }

  /**
   * Idempotently grants match coins, XP, career stats, daily/weekly challenge progress,
   * achievements, and unlocks. Unranked/custom matches grant modest participation coins
   * without inflating competitive leaderboards or win counts!
   */
  public grantMatchRewards(
    profileId: string,
    input: {
      matchInstanceId: string;
      roomCode: string;
      playerId: string;
      chefId: ChefId;
      mode: SpecialGameModeId;
      isRanked: boolean;
      rank: number;
      score: number;
      completedRecipes: number;
      disastersSurvived: number;
      awardsEarnedCount: number;
      bonusIngredients?: number;
      fastSubmits?: number;
      noMissMatch?: boolean;
      comebackWin?: boolean;
      totalCookSeconds?: number;
      fastestDishSeconds?: number | null;
      dishesServed?: number;
      recipeIds?: string[];
      seasonalDishesCount?: number;
      teammateProfileIds?: string[];
      now?: number;
    }
  ): {
    reward: MatchRewardSummary;
    profile: PlayerProfilePublic;
    notifications: ChallengeNotification[];
  } | null {
    const rec = this.profiles.get(profileId);
    if (!rec) return null;
    if (rec.claimedMatchIds.includes(input.matchInstanceId)) {
      return null;
    }

    const now = input.now ?? Date.now();
    this.syncMissionsAndLoginStreak(rec, now);
    const dayKey = getUtcDayKey(now);
    const weekKey = getUtcWeekKey(now);

    const participation = 40;
    const placement = input.rank === 1 ? 35 : input.rank === 2 ? 20 : 10;
    const recipesBonus = Math.max(0, input.completedRecipes) * 5;
    const survivalBonus =
      input.disastersSurvived >= 3 ? 15 : Math.max(0, input.disastersSurvived) * 3;
    const rawCoins = participation + placement + recipesBonus + survivalBonus;
    const coinsEarned = input.isRanked ? rawCoins : Math.min(45, Math.round(rawCoins * 0.65));
    const xpEarned = input.isRanked
      ? 55 + (input.rank === 1 ? 35 : input.rank === 2 ? 20 : 10) + input.completedRecipes * 8
      : 25;

    rec.coins += coinsEarned;
    rec.totalCoinsEarned += coinsEarned;
    rec.xp += xpEarned;
    rec.claimedMatchIds.push(input.matchInstanceId);
    if (rec.claimedMatchIds.length > MAX_CLAIMED_MATCH_HISTORY) {
      rec.claimedMatchIds.splice(0, rec.claimedMatchIds.length - MAX_CLAIMED_MATCH_HISTORY);
    }

    const dishesServed = Math.max(0, input.dishesServed ?? input.completedRecipes);
    const bonusCount = Math.max(0, input.bonusIngredients ?? 0);
    const fastSubmits = Math.max(0, input.fastSubmits ?? 0);

    // Career tracking (strictly separate ranked leaderboard stats vs unranked)
    if (input.isRanked) {
      rec.stats.matchesPlayed += 1;
      if (input.rank === 1) rec.stats.wins += 1;
      rec.stats.exactRecipesTotal += Math.max(0, input.completedRecipes);
      rec.stats.perfectRecipesTotal += bonusCount;
      rec.stats.disastersSurvivedTotal += Math.max(0, input.disastersSurvived);
      rec.stats.awardsEarnedTotal += Math.max(0, input.awardsEarnedCount);
      rec.stats.totalDishesServed += dishesServed;
      rec.stats.totalScoreAccumulated += Math.max(0, input.score);
      if (input.score > rec.stats.bestMatchScore) {
        rec.stats.bestMatchScore = input.score;
      }
      if (input.totalCookSeconds && input.totalCookSeconds > 0) {
        rec.stats.totalCookTimeSeconds += input.totalCookSeconds;
      }
      if (
        input.fastestDishSeconds !== undefined &&
        input.fastestDishSeconds !== null &&
        (rec.stats.fastestCookSeconds === null ||
          input.fastestDishSeconds < rec.stats.fastestCookSeconds)
      ) {
        rec.stats.fastestCookSeconds = input.fastestDishSeconds;
      }

      const dayBucket = rec.dailyStatsByKey[dayKey] ?? createEmptyPeriodBucket();
      dayBucket.score += Math.max(0, input.score);
      if (input.rank === 1) dayBucket.wins += 1;
      dayBucket.recipes += Math.max(0, input.completedRecipes);
      dayBucket.perfect += bonusCount;
      dayBucket.matches += 1;
      dayBucket.cookTimeSeconds += input.totalCookSeconds ?? 0;
      dayBucket.dishesServed += dishesServed;
      rec.dailyStatsByKey[dayKey] = dayBucket;

      const weekBucket = rec.weeklyStatsByKey[weekKey] ?? createEmptyPeriodBucket();
      weekBucket.score += Math.max(0, input.score);
      if (input.rank === 1) weekBucket.wins += 1;
      weekBucket.recipes += Math.max(0, input.completedRecipes);
      weekBucket.perfect += bonusCount;
      weekBucket.matches += 1;
      weekBucket.cookTimeSeconds += input.totalCookSeconds ?? 0;
      weekBucket.dishesServed += dishesServed;
      rec.weeklyStatsByKey[weekKey] = weekBucket;
    }

    rec.stats.bonusIngredientsTotal += bonusCount;
    if (input.noMissMatch) rec.stats.noMissMatches += 1;
    rec.stats.fastSubmitsUnder15s += fastSubmits;
    if (input.comebackWin) rec.stats.comebacksWon += 1;
    rec.stats.chefUsageCounts[input.chefId] = (rec.stats.chefUsageCounts[input.chefId] ?? 0) + 1;
    for (const rId of input.recipeIds ?? []) {
      rec.stats.recipePlayCounts[rId] = (rec.stats.recipePlayCounts[rId] ?? 0) + 1;
    }
    if (input.seasonalDishesCount && input.seasonalDishesCount > 0) {
      rec.stats.seasonalDishesServed[dayKey] =
        (rec.stats.seasonalDishesServed[dayKey] ?? 0) + input.seasonalDishesCount;
    }
    for (const tm of input.teammateProfileIds ?? []) {
      if (tm && tm !== profileId && !rec.stats.uniqueTeammateProfileIds.includes(tm)) {
        rec.stats.uniqueTeammateProfileIds.push(tm);
      }
    }

    rec.recentMatches.unshift({
      matchInstanceId: input.matchInstanceId,
      roomCode: input.roomCode,
      playedAt: now,
      mode: input.mode,
      isRanked: input.isRanked,
      rank: input.rank,
      score: input.score,
      completedRecipes: input.completedRecipes,
      disastersSurvived: input.disastersSurvived,
      chefId: input.chefId,
      recipeIds: input.recipeIds ?? [],
      xpEarned,
      coinsEarned,
    });
    if (rec.recentMatches.length > MAX_RECENT_MATCHES) {
      rec.recentMatches.length = MAX_RECENT_MATCHES;
    }

    // Update daily & weekly challenge progress
    const notifications: ChallengeNotification[] = [];
    const applyMissionDelta = (missions: MissionInstance[]) => {
      for (const m of missions) {
        if (m.completed) continue;
        let delta = 0;
        switch (m.metric) {
          case 'matches_completed':
            delta = 1;
            break;
          case 'recipes_completed':
            delta = Math.max(0, input.completedRecipes);
            break;
          case 'disasters_survived':
            delta = Math.max(0, input.disastersSurvived);
            break;
          case 'no_miss_match':
            delta = input.noMissMatch ? 1 : 0;
            break;
          case 'fast_recipe_under_15s':
            delta = fastSubmits;
            break;
          case 'matches_won':
            delta = input.rank === 1 ? 1 : 0;
            break;
          case 'bonus_ingredients_total':
            delta = bonusCount;
            break;
          case 'exact_recipes_total':
            delta = Math.max(0, input.completedRecipes);
            break;
          default:
            delta = 0;
        }
        if (delta > 0) {
          m.progress = Math.min(m.target, m.progress + delta);
          if (m.progress >= m.target) {
            m.completed = true;
            notifications.push({
              id: crypto.randomUUID(),
              kind: 'mission_ready',
              title: `${m.title} Complete!`,
              subtitle: `Open Challenges to claim +${m.rewardCoins} Coins!`,
              rewardCoins: m.rewardCoins,
              rewardCosmeticId: m.rewardCosmeticId,
              createdAt: now,
            });
            this.pushNotification(
              profileId,
              {
                category: 'challenge',
                title: `Challenge Ready: ${m.title}`,
                message: `Claim your +${m.rewardCoins} Coin reward inside Challenges!`,
                actionType: 'open_challenges',
              },
              now
            );
          }
        }
      }
    };

    applyMissionDelta(rec.dailyMissions);
    applyMissionDelta(rec.weeklyMissions);

    if (rec.dailyMissions.some((m) => m.completed) && rec.streak.lastChallengeDay !== dayKey) {
      const diff = rec.streak.lastChallengeDay
        ? diffUtcDays(rec.streak.lastChallengeDay, dayKey)
        : 0;
      if (!rec.streak.lastChallengeDay || diff > 2) {
        rec.streak.challengeStreak = 1;
      } else {
        rec.streak.challengeStreak += 1;
      }
      rec.streak.lastChallengeDay = dayKey;
      rec.streak.longestChallengeStreak = Math.max(
        rec.streak.longestChallengeStreak,
        rec.streak.challengeStreak
      );
    }

    // Achievements
    const earnedAchievementsNow: string[] = [];
    const totalSeasonalDishes = Object.values(rec.stats.seasonalDishesServed).reduce(
      (sum, c) => sum + c,
      0
    );

    const checkAchievement = (achievementId: string, condition: boolean) => {
      if (condition && !rec.unlockedAchievements.includes(achievementId)) {
        rec.unlockedAchievements.push(achievementId);
        rec.achievementRecords.push({ id: achievementId, unlockedAt: now });
        earnedAchievementsNow.push(achievementId);
        const def = ACHIEVEMENT_MAP[achievementId];
        if (def) {
          rec.coins += def.rewardCoins;
          rec.totalCoinsEarned += def.rewardCoins;
          rec.xp += 45;
          notifications.push({
            id: crypto.randomUUID(),
            kind: 'achievement_unlocked',
            title: `Achievement: ${def.title}`,
            subtitle: `${def.description} (+${def.rewardCoins} Coins)`,
            rewardCoins: def.rewardCoins,
            rewardCosmeticId: def.rewardCosmeticId,
            createdAt: now,
          });
          this.pushNotification(
            profileId,
            {
              category: 'achievement',
              title: `Unlocked: ${def.title}`,
              message: `${def.description} (+${def.rewardCoins} Coins!)`,
              actionType: 'open_profile',
            },
            now
          );
        }
      }
    };

    checkAchievement('first_match', rec.recentMatches.length >= 1);
    checkAchievement('disaster_tamer', input.disastersSurvived >= 3);
    checkAchievement('award_winner', input.awardsEarnedCount >= 1);
    checkAchievement('supreme_champion', input.rank === 1 && input.isRanked);
    checkAchievement('perfection_chef', rec.stats.exactRecipesTotal >= 15);
    checkAchievement('speed_chef', rec.stats.fastSubmitsUnder15s >= 5);
    checkAchievement('party_host', rec.stats.uniqueTeammateProfileIds.length >= 4);
    checkAchievement('chaos_survivor_25', rec.stats.disastersSurvivedTotal >= 25);
    checkAchievement('seasonal_celebrator', totalSeasonalDishes >= 3);

    const newlyUnlockedCosmeticIds: string[] = [];
    const unlockedSet = new Set(rec.unlockedCosmeticIds);
    const achSet = new Set(rec.unlockedAchievements);

    for (const item of COSMETIC_ITEMS) {
      if (
        item.unlock.type === 'achievement' &&
        achSet.has(item.unlock.achievementId) &&
        !unlockedSet.has(item.id)
      ) {
        unlockedSet.add(item.id);
        rec.unlockedCosmeticIds.push(item.id);
        newlyUnlockedCosmeticIds.push(item.id);
      }
    }

    rec.updatedAt = now;
    this.saveToDisk();

    return {
      reward: {
        matchInstanceId: input.matchInstanceId,
        playerId: input.playerId,
        coinsEarned,
        breakdown: {
          participation,
          placement,
          recipesBonus,
          survivalBonus,
        },
        newlyUnlockedCosmeticIds,
        newlyUnlockedAchievements: earnedAchievementsNow,
        totalCoins: rec.coins,
      },
      profile: this.toPublicProfile(rec, now),
      notifications,
    };
  }

  /**
   * Computes paginated Global or Friends Leaderboards across Daily, Weekly, or All-Time windows
   * with standard competition tie handling (1, 1, 3).
   */
  public getLeaderboard(options: {
    metric: LeaderboardMetric;
    period: LeaderboardPeriod;
    viewerProfileId?: string | null;
    friendsOnly?: boolean;
    page?: number;
    pageSize?: number;
    now?: number;
  }): {
    entries: LeaderboardEntry[];
    page: number;
    totalPages: number;
    totalCount: number;
    myRank: number | null;
  } {
    const now = options.now ?? Date.now();
    const dayKey = getUtcDayKey(now);
    const weekKey = getUtcWeekKey(now);
    const viewer = options.viewerProfileId ? this.profiles.get(options.viewerProfileId) : null;
    const friendSet = new Set(viewer ? [...viewer.friendProfileIds, viewer.profileId] : []);

    const extractValue = (rec: StoredProfileRecord): { value: number; label: string } => {
      if (options.period === 'daily' || options.period === 'weekly') {
        const b =
          options.period === 'daily'
            ? rec.dailyStatsByKey[dayKey]
            : rec.weeklyStatsByKey[weekKey];
        if (!b || b.matches === 0) return { value: 0, label: '0' };
        switch (options.metric) {
          case 'score':
            return { value: b.score, label: `${b.score.toLocaleString()} pts` };
          case 'wins':
            return { value: b.wins, label: `${b.wins} wins` };
          case 'recipes':
            return { value: b.recipes, label: `${b.recipes} recipes` };
          case 'perfect':
            return { value: b.perfect, label: `${b.perfect} perfect` };
          case 'efficiency': {
            const avg =
              b.dishesServed > 0 ? Number((b.cookTimeSeconds / b.dishesServed).toFixed(1)) : 0;
            const eff = avg > 0 ? Math.max(0, Math.round(100 - avg * 1.5)) : 0;
            return { value: eff, label: `${eff}% speed` };
          }
        }
      }

      switch (options.metric) {
        case 'score':
          return {
            value: rec.stats.totalScoreAccumulated,
            label: `${rec.stats.totalScoreAccumulated.toLocaleString()} pts`,
          };
        case 'wins':
          return { value: rec.stats.wins, label: `${rec.stats.wins} wins` };
        case 'recipes':
          return {
            value: rec.stats.exactRecipesTotal,
            label: `${rec.stats.exactRecipesTotal} recipes`,
          };
        case 'perfect':
          return {
            value: rec.stats.perfectRecipesTotal,
            label: `${rec.stats.perfectRecipesTotal} perfect`,
          };
        case 'efficiency': {
          const avg =
            rec.stats.totalDishesServed > 0
              ? rec.stats.totalCookTimeSeconds / rec.stats.totalDishesServed
              : 0;
          const eff =
            avg > 0 && rec.stats.matchesPlayed > 0
              ? Math.max(0, Math.round(100 - avg * 1.5))
              : 0;
          return { value: eff, label: `${eff}% speed` };
        }
      }
    };

    const rawRows: Array<{
      rec: StoredProfileRecord;
      value: number;
      valueLabel: string;
    }> = [];

    for (const rec of this.profiles.values()) {
      if (rec.suspended) continue;
      if (options.friendsOnly && !friendSet.has(rec.profileId)) continue;
      if (!options.friendsOnly && !rec.privacyPrefs.profilePublic && rec.profileId !== options.viewerProfileId) {
        continue;
      }
      const val = extractValue(rec);
      if (val.value <= 0 && !options.friendsOnly && rec.stats.matchesPlayed === 0) continue;
      rawRows.push({ rec, value: val.value, valueLabel: val.label });
    }

    rawRows.sort((a, b) => {
      if (b.value !== a.value) return b.value - a.value;
      if (b.rec.stats.wins !== a.rec.stats.wins) return b.rec.stats.wins - a.rec.stats.wins;
      return a.rec.createdAt - b.rec.createdAt;
    });

    const valueCounts = new Map<number, number>();
    for (const r of rawRows) {
      valueCounts.set(r.value, (valueCounts.get(r.value) ?? 0) + 1);
    }

    let myRank: number | null = null;
    const rankedAll: LeaderboardEntry[] = rawRows.map((row, idx) => {
      let rank = idx + 1;
      if (idx > 0 && rawRows[idx - 1].value === row.value) {
        let firstIdx = idx - 1;
        while (firstIdx > 0 && rawRows[firstIdx - 1].value === row.value) {
          firstIdx -= 1;
        }
        rank = firstIdx + 1;
      }
      if (row.rec.profileId === options.viewerProfileId) {
        myRank = rank;
      }
      const lvl = computeChefLevelFromXp(row.rec.xp);
      return {
        rank,
        profileId: row.rec.profileId,
        displayName: row.rec.privacyPrefs.showDisplayName
          ? row.rec.displayName
          : `Chef ${row.rec.friendCode}`,
        avatarChefId: row.rec.avatarChefId,
        equippedCosmetics: { ...row.rec.equippedCosmetics },
        level: lvl.level,
        levelTitle: lvl.title,
        value: row.value,
        valueLabel: row.valueLabel,
        isFriend: friendSet.has(row.rec.profileId) && row.rec.profileId !== options.viewerProfileId,
        isSelf: row.rec.profileId === options.viewerProfileId,
        isTied: (valueCounts.get(row.value) ?? 0) > 1,
      };
    });

    const pageSize = Math.max(5, Math.min(50, options.pageSize ?? 10));
    const totalCount = rankedAll.length;
    const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
    const page = Math.max(1, Math.min(totalPages, options.page ?? 1));
    const start = (page - 1) * pageSize;

    return {
      entries: rankedAll.slice(start, start + pageSize),
      page,
      totalPages,
      totalCount,
      myRank,
    };
  }

  public getPublicShowcaseChefs(limit = 8): Array<{
    profileId: string;
    displayName: string;
    avatarChefId: ChefId;
    equippedCosmetics: EquippedCosmetics;
    level: number;
    levelTitle: PlayerProfilePublic['levelTitle'];
    favoriteRecipeId: string | null;
    bestMatchScore: number;
    achievementsCount: number;
    unlockedCosmeticsCount: number;
  }> {
    return Array.from(this.profiles.values())
      .filter((r) => !r.suspended && r.showcasePublic && r.privacyPrefs.profilePublic)
      .sort((a, b) => b.xp - a.xp)
      .slice(0, limit)
      .map((r) => {
        const lvl = computeChefLevelFromXp(r.xp);
        return {
          profileId: r.profileId,
          displayName: r.privacyPrefs.showDisplayName ? r.displayName : `Chef ${r.friendCode}`,
          avatarChefId: r.avatarChefId,
          equippedCosmetics: { ...r.equippedCosmetics },
          level: lvl.level,
          levelTitle: lvl.title,
          favoriteRecipeId: this.getFavoriteRecipeId(r),
          bestMatchScore: r.stats.bestMatchScore,
          achievementsCount: r.unlockedAchievements.length,
          unlockedCosmeticsCount: r.unlockedCosmeticIds.length,
        };
      });
  }

  // =========================================================================
  // ACCOUNT PORTABILITY, EXPORT & DELETION
  // =========================================================================
  public generateRecoveryCode(
    profileId: string,
    now: number = Date.now()
  ): { recoveryCode: string; expiresAt: number } {
    const rec = this.requireRecord(profileId);
    const raw = `KP-${crypto.randomBytes(4).toString('hex').toUpperCase()}-${crypto
      .randomBytes(4)
      .toString('hex')
      .toUpperCase()}`;
    const hash = crypto.createHash('sha256').update(raw).digest('hex');
    const expiresAt = now + 24 * 60 * 60 * 1000;
    rec.recoveryCodeHash = hash;
    rec.recoveryCodeExpiresAt = expiresAt;
    rec.updatedAt = now;
    this.saveToDisk();
    return { recoveryCode: raw, expiresAt };
  }

  public redeemRecoveryCode(
    rawCode: string,
    now: number = Date.now()
  ): { profile: PlayerProfilePublic; profileToken: string } {
    const normalized = String(rawCode || '').trim().toUpperCase();
    if (!normalized) {
      throw makeStoreError('INVALID_RECOVERY_CODE', 'Enter a valid KP-XXXX-XXXX recovery code.');
    }
    const hash = crypto.createHash('sha256').update(normalized).digest('hex');
    for (const rec of this.profiles.values()) {
      if (
        rec.recoveryCodeHash &&
        rec.recoveryCodeHash === hash &&
        rec.recoveryCodeExpiresAt &&
        now <= rec.recoveryCodeExpiresAt
      ) {
        if (rec.suspended) {
          throw makeStoreError('ACCOUNT_SUSPENDED', 'Account suspended by moderation.');
        }
        // Single-use recovery code consumed + rotate session token cleanly
        rec.recoveryCodeHash = null;
        rec.recoveryCodeExpiresAt = null;
        rec.profileToken = crypto.randomBytes(24).toString('hex');
        rec.updatedAt = now;
        this.saveToDisk();
        return {
          profile: this.toPublicProfile(rec, now),
          profileToken: rec.profileToken,
        };
      }
    }
    throw makeStoreError(
      'RECOVERY_CODE_INVALID',
      'Recovery code is invalid or expired. Generate a fresh code on your signed-in device.'
    );
  }

  public exportPlayerData(profileId: string, now: number = Date.now()): Record<string, unknown> {
    const rec = this.requireRecord(profileId);
    const pub = this.toPublicProfile(rec, now);
    // Explicitly omit profileToken, recoveryCodeHash, and private internal security fields
    return {
      exportedAt: new Date(now).toISOString(),
      service: 'Kitchen Panic',
      profileId: pub.profileId,
      friendCode: pub.friendCode,
      displayName: pub.displayName,
      avatarChefId: pub.avatarChefId,
      xp: pub.xp,
      level: pub.level,
      levelTitle: pub.levelTitle,
      coins: pub.coins,
      totalCoinsEarned: pub.totalCoinsEarned,
      unlockedCosmeticIds: pub.unlockedCosmeticIds,
      equippedCosmetics: pub.equippedCosmetics,
      achievementRecords: pub.achievementRecords,
      streak: pub.streak,
      completedMissionHistory: pub.completedMissionHistory,
      recentMatches: pub.recentMatches,
      stats: pub.stats,
      preferences: {
        language: pub.language,
        hintsEnabled: pub.hintsEnabled,
        accessibilityPrefs: pub.accessibilityPrefs,
        privacyPrefs: pub.privacyPrefs,
        notificationPrefs: pub.notificationPrefs,
      },
    };
  }

  public deleteAccount(
    profileId: string,
    confirmPhrase: string,
    now: number = Date.now()
  ): void {
    const rec = this.requireRecord(profileId);
    if (String(confirmPhrase || '').trim().toUpperCase() !== 'DELETE') {
      throw makeStoreError('CONFIRM_REQUIRED', 'Type DELETE to permanently remove your account.');
    }
    this.friendCodeIndex.delete(rec.friendCode);
    this.profiles.delete(profileId);
    for (const other of this.profiles.values()) {
      const beforeFriends = other.friendProfileIds.length;
      other.friendProfileIds = other.friendProfileIds.filter((id) => id !== profileId);
      other.blockedProfileIds = other.blockedProfileIds.filter((id) => id !== profileId);
      other.mutedProfileIds = other.mutedProfileIds.filter((id) => id !== profileId);
      if (other.friendProfileIds.length !== beforeFriends) {
        other.updatedAt = now;
      }
    }
    this.saveToDisk();
  }

  // =========================================================================
  // ADMIN & DATA INTEGRITY METHODS
  // =========================================================================
  public getTotalProfileCount(): number {
    return this.profiles.size;
  }

  public getAggregateTotals(): {
    totalRegisteredPlayers: number;
    totalMatchesRecorded: number;
    totalRecipesCompleted: number;
  } {
    let totalMatches = 0;
    let totalRecipes = 0;
    for (const rec of this.profiles.values()) {
      totalMatches += rec.stats.matchesPlayed;
      totalRecipes += rec.stats.exactRecipesTotal;
    }
    return {
      totalRegisteredPlayers: this.profiles.size,
      totalMatchesRecorded: totalMatches,
      totalRecipesCompleted: totalRecipes,
    };
  }

  public searchProfilesForAdmin(query: string, page = 1, pageSize = 20): {
    total: number;
    items: Array<{
      profileId: string;
      friendCode: string;
      displayName: string;
      level: number;
      coins: number;
      matchesPlayed: number;
      wins: number;
      warningsCount: number;
      restrictedUntil: number | null;
      suspended: boolean;
      createdAt: number;
    }>;
  } {
    const q = query.trim().toLowerCase();
    const matched = Array.from(this.profiles.values())
      .filter((r) => {
        if (!q) return true;
        return (
          r.profileId.toLowerCase().includes(q) ||
          r.friendCode.toLowerCase().includes(q) ||
          r.displayName.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.updatedAt - a.updatedAt);

    const start = (Math.max(1, page) - 1) * pageSize;
    return {
      total: matched.length,
      items: matched.slice(start, start + pageSize).map((r) => ({
        profileId: r.profileId,
        friendCode: r.friendCode,
        displayName: r.displayName,
        level: computeChefLevelFromXp(r.xp).level,
        coins: r.coins,
        matchesPlayed: r.stats.matchesPlayed,
        wins: r.stats.wins,
        warningsCount: r.warningsCount,
        restrictedUntil: r.restrictedUntil,
        suspended: r.suspended,
        createdAt: r.createdAt,
      })),
    };
  }

  public applyModerationAction(
    targetProfileId: string,
    action: 'warn' | 'restrict_1h' | 'restrict_24h' | 'unrestrict' | 'suspend' | 'unsuspend',
    reason: string,
    now: number = Date.now()
  ): StoredProfileRecord {
    const rec = this.requireRecord(targetProfileId);
    if (action === 'warn') {
      rec.warningsCount += 1;
      this.pushNotification(
        targetProfileId,
        {
          category: 'competition',
          title: 'Kitchen Conduct Notice',
          message: reason || 'Please keep Kitchen Panic fun and friendly for all chefs.',
        },
        now
      );
    } else if (action === 'restrict_1h') {
      rec.restrictedUntil = now + 60 * 60 * 1000;
    } else if (action === 'restrict_24h') {
      rec.restrictedUntil = now + 24 * 60 * 60 * 1000;
    } else if (action === 'unrestrict') {
      rec.restrictedUntil = null;
    } else if (action === 'suspend') {
      rec.suspended = true;
    } else if (action === 'unsuspend') {
      rec.suspended = false;
    }
    rec.updatedAt = now;
    this.saveToDisk();
    return rec;
  }

  /**
   * Read-only data integrity audit. Never mutates profiles silently.
   */
  public runIntegrityCheck(now: number = Date.now()): IntegrityCheckReport {
    const issues: IntegrityCheckReport['issues'] = [];
    let healthyProfiles = 0;

    for (const rec of this.profiles.values()) {
      let profileHasIssue = false;

      if (!Number.isFinite(rec.coins) || rec.coins < 0) {
        profileHasIssue = true;
        issues.push({
          profileId: rec.profileId,
          issueType: 'negative_coins',
          description: `Invalid coin balance (${rec.coins}).`,
        });
      }

      const owned = new Set(rec.unlockedCosmeticIds);
      const missingStarter = STARTER_COSMETIC_IDS.filter((id) => !owned.has(id));
      if (missingStarter.length > 0) {
        profileHasIssue = true;
        issues.push({
          profileId: rec.profileId,
          issueType: 'missing_starter_cosmetics',
          description: `Missing starter cosmetics: ${missingStarter.join(', ')}.`,
        });
      }

      try {
        validateCosmeticsAgainstOwned(rec.equippedCosmetics, owned);
      } catch {
        profileHasIssue = true;
        issues.push({
          profileId: rec.profileId,
          issueType: 'invalid_equipped_cosmetic',
          description: 'Equipped cosmetics reference unowned or invalid item IDs.',
        });
      }

      const brokenFriends = rec.friendProfileIds.filter((fid) => !this.profiles.has(fid));
      if (brokenFriends.length > 0) {
        profileHasIssue = true;
        issues.push({
          profileId: rec.profileId,
          issueType: 'broken_friend_ref',
          description: `${brokenFriends.length} broken friend reference(s).`,
        });
      }

      const recIds = new Set(rec.achievementRecords.map((a) => a.id));
      const missingRecs = rec.unlockedAchievements.filter((id) => !recIds.has(id));
      if (missingRecs.length > 0) {
        profileHasIssue = true;
        issues.push({
          profileId: rec.profileId,
          issueType: 'inconsistent_achievement_record',
          description: `Unlocked achievements missing timestamps: ${missingRecs.join(', ')}.`,
        });
      }

      if (new Set(rec.claimedMatchIds).size !== rec.claimedMatchIds.length) {
        profileHasIssue = true;
        issues.push({
          profileId: rec.profileId,
          issueType: 'duplicate_match_ids',
          description: 'Duplicate claimedMatchIds entries detected.',
        });
      }

      if (!profileHasIssue) healthyProfiles += 1;
    }

    return {
      checkedAt: now,
      totalProfiles: this.profiles.size,
      healthyProfiles,
      issues,
    };
  }

  public repairIntegrityIssues(now: number = Date.now()): { repairedCount: number; report: IntegrityCheckReport } {
    let repairedCount = 0;
    for (const rec of this.profiles.values()) {
      let changed = false;
      if (!Number.isFinite(rec.coins) || rec.coins < 0) {
        rec.coins = 0;
        changed = true;
      }
      const ownedSet = new Set(rec.unlockedCosmeticIds);
      for (const sid of STARTER_COSMETIC_IDS) {
        if (!ownedSet.has(sid)) {
          rec.unlockedCosmeticIds.push(sid);
          ownedSet.add(sid);
          changed = true;
        }
      }
      try {
        validateCosmeticsAgainstOwned(rec.equippedCosmetics, ownedSet);
      } catch {
        rec.equippedCosmetics = { ...DEFAULT_EQUIPPED_COSMETICS };
        changed = true;
      }
      const validFriends = rec.friendProfileIds.filter((fid) => this.profiles.has(fid));
      if (validFriends.length !== rec.friendProfileIds.length) {
        rec.friendProfileIds = validFriends;
        changed = true;
      }
      const recMap = new Set(rec.achievementRecords.map((a) => a.id));
      for (const aid of rec.unlockedAchievements) {
        if (!recMap.has(aid)) {
          rec.achievementRecords.push({ id: aid, unlockedAt: now });
          changed = true;
        }
      }
      const dedupedMatches = Array.from(new Set(rec.claimedMatchIds));
      if (dedupedMatches.length !== rec.claimedMatchIds.length) {
        rec.claimedMatchIds = dedupedMatches;
        changed = true;
      }
      if (changed) {
        rec.updatedAt = now;
        repairedCount += 1;
      }
    }
    if (repairedCount > 0) this.saveToDisk();
    return { repairedCount, report: this.runIntegrityCheck(now) };
  }

  public getAllAchievementDefinitions() {
    return ACHIEVEMENT_DEFINITIONS;
  }

  private requireRecord(profileId: string): StoredProfileRecord {
    const rec = this.profiles.get(profileId);
    if (!rec) {
      throw makeStoreError('PROFILE_NOT_FOUND', 'Chef profile session not initialized.');
    }
    return rec;
  }
}
