import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  COSMETIC_ITEMS,
  COSMETIC_MAP,
  DAILY_LOGIN_COINS,
  DEFAULT_EQUIPPED_COSMETICS,
  STARTER_COSMETIC_IDS,
} from '../shared/catalog.ts';
import type {
  EquippedCosmetics,
  MatchRewardSummary,
  PlayerCareerStats,
  PlayerProfilePublic,
} from '../shared/types.ts';

interface StoredProfileRecord {
  profileId: string;
  profileToken: string;
  coins: number;
  unlockedCosmeticIds: string[];
  equippedCosmetics: EquippedCosmetics;
  unlockedAchievements: string[];
  lastDailyClaimDay: string | null;
  claimedMatchIds: string[];
  stats: PlayerCareerStats;
  createdAt: number;
  updatedAt: number;
}

interface PersistedFileShape {
  version: 1;
  profiles: Record<string, StoredProfileRecord>;
}

const STARTER_COINS = 60;
const MAX_CLAIMED_MATCH_HISTORY = 120;

function makeStoreError(code: string, message: string): Error & { code: string } {
  return Object.assign(new Error(message), { code });
}

export function getUtcDayKey(now: number = Date.now()): string {
  return new Date(now).toISOString().slice(0, 10);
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
  private storageFilePath: string | null;

  constructor(options: { storageFilePath?: string | null } = {}) {
    if (options.storageFilePath === undefined) {
      this.storageFilePath = path.join(process.cwd(), '.kitchen-panic-data', 'profiles.json');
    } else {
      this.storageFilePath = options.storageFilePath;
    }
    this.loadFromDisk();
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
          if (!rec || typeof rec !== 'object' || !rec.profileId || !rec.profileToken) continue;
          const unlocked = new Set([
            ...STARTER_COSMETIC_IDS,
            ...(Array.isArray(rec.unlockedCosmeticIds) ? rec.unlockedCosmeticIds : []),
          ]);
          const normalizedEquipped = (() => {
            try {
              return validateCosmeticsAgainstOwned(rec.equippedCosmetics, unlocked);
            } catch {
              return { ...DEFAULT_EQUIPPED_COSMETICS };
            }
          })();
          this.profiles.set(id, {
            profileId: rec.profileId,
            profileToken: rec.profileToken,
            coins: typeof rec.coins === 'number' && rec.coins >= 0 ? Math.floor(rec.coins) : STARTER_COINS,
            unlockedCosmeticIds: Array.from(unlocked),
            equippedCosmetics: normalizedEquipped,
            unlockedAchievements: Array.isArray(rec.unlockedAchievements)
              ? rec.unlockedAchievements
              : [],
            lastDailyClaimDay:
              typeof rec.lastDailyClaimDay === 'string' ? rec.lastDailyClaimDay : null,
            claimedMatchIds: Array.isArray(rec.claimedMatchIds) ? rec.claimedMatchIds : [],
            stats: {
              matchesPlayed: rec.stats?.matchesPlayed ?? 0,
              wins: rec.stats?.wins ?? 0,
              exactRecipesTotal: rec.stats?.exactRecipesTotal ?? 0,
              disastersSurvivedTotal: rec.stats?.disastersSurvivedTotal ?? 0,
              awardsEarnedTotal: rec.stats?.awardsEarnedTotal ?? 0,
            },
            createdAt: rec.createdAt ?? Date.now(),
            updatedAt: rec.updatedAt ?? Date.now(),
          });
        }
      }
    } catch {
      // Fall back cleanly if file unreadable or corrupted
    }
  }

  private saveToDisk(): void {
    if (!this.storageFilePath) return;
    try {
      const dir = path.dirname(this.storageFilePath);
      fs.mkdirSync(dir, { recursive: true });
      const payload: PersistedFileShape = {
        version: 1,
        profiles: Object.fromEntries(this.profiles.entries()),
      };
      const tmpPath = `${this.storageFilePath}.${process.pid}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(payload, null, 2), 'utf8');
      fs.renameSync(tmpPath, this.storageFilePath);
    } catch {
      // Ignore write failures cleanly
    }
  }

  private toPublicProfile(rec: StoredProfileRecord, now: number = Date.now()): PlayerProfilePublic {
    const today = getUtcDayKey(now);
    return {
      profileId: rec.profileId,
      coins: rec.coins,
      unlockedCosmeticIds: [...rec.unlockedCosmeticIds],
      equippedCosmetics: { ...rec.equippedCosmetics },
      unlockedAchievements: [...rec.unlockedAchievements],
      lastDailyClaimDay: rec.lastDailyClaimDay,
      dailyRewardAvailable: rec.lastDailyClaimDay !== today,
      stats: { ...rec.stats },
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
        return {
          profile: this.toPublicProfile(existing, now),
          profileToken: existing.profileToken,
          created: false,
        };
      }
    }

    const newId = `chef_${crypto.randomUUID()}`;
    const newToken = crypto.randomBytes(24).toString('hex');
    const record: StoredProfileRecord = {
      profileId: newId,
      profileToken: newToken,
      coins: STARTER_COINS,
      unlockedCosmeticIds: [...STARTER_COSMETIC_IDS],
      equippedCosmetics: { ...DEFAULT_EQUIPPED_COSMETICS },
      unlockedAchievements: [],
      lastDailyClaimDay: null,
      claimedMatchIds: [],
      stats: {
        matchesPlayed: 0,
        wins: 0,
        exactRecipesTotal: 0,
        disastersSurvivedTotal: 0,
        awardsEarnedTotal: 0,
      },
      createdAt: now,
      updatedAt: now,
    };
    this.profiles.set(newId, record);
    this.saveToDisk();
    return {
      profile: this.toPublicProfile(record, now),
      profileToken: newToken,
      created: true,
    };
  }

  public getPublicProfile(profileId: string, now: number = Date.now()): PlayerProfilePublic | null {
    const rec = this.profiles.get(profileId);
    return rec ? this.toPublicProfile(rec, now) : null;
  }

  public getEquippedCosmetics(profileId: string): EquippedCosmetics | null {
    const rec = this.profiles.get(profileId);
    return rec ? { ...rec.equippedCosmetics } : null;
  }

  public claimDailyReward(
    profileId: string,
    now: number = Date.now()
  ): { profile: PlayerProfilePublic; coinsGranted: number } {
    const rec = this.requireRecord(profileId);
    const today = getUtcDayKey(now);
    if (rec.lastDailyClaimDay === today) {
      throw makeStoreError(
        'DAILY_ALREADY_CLAIMED',
        'Daily Chef Gift already claimed today! Come back tomorrow.'
      );
    }
    rec.coins += DAILY_LOGIN_COINS;
    rec.lastDailyClaimDay = today;
    rec.updatedAt = now;
    this.saveToDisk();
    return {
      profile: this.toPublicProfile(rec, now),
      coinsGranted: DAILY_LOGIN_COINS,
    };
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
    if (item.unlock.type === 'achievement') {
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

  public grantMatchRewards(
    profileId: string,
    input: {
      matchInstanceId: string;
      playerId: string;
      rank: number;
      completedRecipes: number;
      disastersSurvived: number;
      awardsEarnedCount: number;
      now?: number;
    }
  ): { reward: MatchRewardSummary; profile: PlayerProfilePublic } | null {
    const rec = this.profiles.get(profileId);
    if (!rec) return null;
    if (rec.claimedMatchIds.includes(input.matchInstanceId)) {
      return null;
    }

    const now = input.now ?? Date.now();
    const participation = 40;
    const placement = input.rank === 1 ? 35 : input.rank === 2 ? 20 : 10;
    const recipesBonus = Math.max(0, input.completedRecipes) * 5;
    const survivalBonus =
      input.disastersSurvived >= 3 ? 15 : Math.max(0, input.disastersSurvived) * 3;
    const coinsEarned = participation + placement + recipesBonus + survivalBonus;

    rec.coins += coinsEarned;
    rec.claimedMatchIds.push(input.matchInstanceId);
    if (rec.claimedMatchIds.length > MAX_CLAIMED_MATCH_HISTORY) {
      rec.claimedMatchIds.splice(0, rec.claimedMatchIds.length - MAX_CLAIMED_MATCH_HISTORY);
    }

    rec.stats.matchesPlayed += 1;
    if (input.rank === 1) rec.stats.wins += 1;
    rec.stats.exactRecipesTotal += Math.max(0, input.completedRecipes);
    rec.stats.disastersSurvivedTotal += Math.max(0, input.disastersSurvived);
    rec.stats.awardsEarnedTotal += Math.max(0, input.awardsEarnedCount);

    const earnedAchievementsNow: string[] = [];
    const checkAchievement = (achievementId: string, condition: boolean) => {
      if (condition && !rec.unlockedAchievements.includes(achievementId)) {
        rec.unlockedAchievements.push(achievementId);
        earnedAchievementsNow.push(achievementId);
      }
    };

    checkAchievement('first_match', rec.stats.matchesPlayed >= 1);
    checkAchievement('disaster_tamer', input.disastersSurvived >= 3);
    checkAchievement('award_winner', input.awardsEarnedCount >= 1);
    checkAchievement('supreme_champion', input.rank === 1);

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
    };
  }

  private requireRecord(profileId: string): StoredProfileRecord {
    const rec = this.profiles.get(profileId);
    if (!rec) {
      throw makeStoreError('PROFILE_NOT_FOUND', 'Chef profile session not initialized.');
    }
    return rec;
  }
}
