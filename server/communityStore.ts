import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  ALL_RECIPES,
  COSMETIC_MAP,
  DEFAULT_ROOM_CONFIG,
  DISASTER_MAP,
  RECIPE_MAP,
  SEASONAL_EVENT_MAP,
  SPECIAL_GAME_MODE_MAP,
} from '../shared/catalog.ts';
import type {
  AdminAuditEntry,
  AnnouncementBanner,
  ChaosLevel,
  CommunityChallengeSummary,
  CompetitionSummary,
  ContentOverrideConfig,
  CustomRulePreset,
  DifficultyTier,
  DisasterId,
  ModerationReport,
  RecipeFilterMode,
  RoomGameConfig,
  SeasonalEventId,
  SpecialGameModeId,
} from '../shared/types.ts';
import type { ProfileStore } from './profileStore.ts';
import { getUtcWeekKey } from './profileStore.ts';

interface PersistedCommunityShape {
  version: 1;
  presets: CustomRulePreset[];
  reports: ModerationReport[];
  announcements: AnnouncementBanner[];
  contentOverrides: ContentOverrideConfig;
  auditLogs: AdminAuditEntry[];
  communityProgress: {
    weekKey: string;
    dishesCount: number;
    disastersSurvived: number;
    participantProfileIds: string[];
  };
}

function makeErr(code: string, message: string): Error & { code: string } {
  return Object.assign(new Error(message), { code });
}

function sanitizeText(raw: unknown, maxLen: number, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw.replace(/[\u0000-\u001F\u007F<>]/g, '').trim().slice(0, maxLen);
  return cleaned.length > 0 ? cleaned : fallback;
}

export function sanitizeAndValidateRoomConfig(
  raw: Partial<RoomGameConfig> | undefined,
  overrides?: ContentOverrideConfig
): RoomGameConfig {
  const input = raw && typeof raw === 'object' ? raw : {};

  const mode: SpecialGameModeId =
    input.mode && SPECIAL_GAME_MODE_MAP[input.mode] ? input.mode : 'standard';
  const modeMeta = SPECIAL_GAME_MODE_MAP[mode];

  const rounds: 3 | 5 | 7 = input.rounds === 3 || input.rounds === 7 ? input.rounds : 5;
  const cookingSeconds: 15 | 30 | 45 | 60 =
    input.cookingSeconds === 15 ||
    input.cookingSeconds === 30 ||
    input.cookingSeconds === 45 ||
    input.cookingSeconds === 60
      ? input.cookingSeconds
      : (modeMeta.cookingSeconds as 15 | 30 | 45 | 60);

  const validDiff: DifficultyTier[] = ['easy', 'normal', 'hard', 'extreme'];
  const difficulty: DifficultyTier =
    input.difficulty && validDiff.includes(input.difficulty) ? input.difficulty : 'normal';

  const validChaos: ChaosLevel[] = ['off', 'normal', 'maximum'];
  let chaosLevel: ChaosLevel =
    input.chaosLevel && validChaos.includes(input.chaosLevel) ? input.chaosLevel : 'normal';
  if (mode === 'chaos' && input.chaosLevel === undefined) chaosLevel = 'maximum';

  const validFilters: RecipeFilterMode[] = [
    'all',
    'fast_food',
    'desserts',
    'indian',
    'drinks',
    'random',
    'selected',
  ];
  const recipeFilter: RecipeFilterMode =
    input.recipeFilter && validFilters.includes(input.recipeFilter) ? input.recipeFilter : 'all';

  const disabledRecipeSet = new Set(overrides?.disabledRecipeIds ?? []);
  const selectedRecipeIds = Array.isArray(input.selectedRecipeIds)
    ? Array.from(
        new Set(
          input.selectedRecipeIds.filter(
            (id) => typeof id === 'string' && Boolean(RECIPE_MAP[id]) && !disabledRecipeSet.has(id)
          )
        )
      ).slice(0, 12)
    : [];

  const speedBonusEnabled =
    input.speedBonusEnabled !== undefined ? Boolean(input.speedBonusEnabled) : true;
  const perfectBonusEnabled =
    input.perfectBonusEnabled !== undefined ? Boolean(input.perfectBonusEnabled) : true;
  const mistakePenaltyEnabled =
    input.mistakePenaltyEnabled !== undefined ? Boolean(input.mistakePenaltyEnabled) : true;
  const teamScoring =
    input.teamScoring !== undefined ? Boolean(input.teamScoring) : modeMeta.teamScoring;
  const mysteryIngredients =
    input.mysteryIngredients !== undefined
      ? Boolean(input.mysteryIngredients)
      : modeMeta.mysteryRecipe;

  const isCustom =
    Boolean(input.isCustom) ||
    rounds !== DEFAULT_ROOM_CONFIG.rounds ||
    cookingSeconds !== modeMeta.cookingSeconds ||
    difficulty !== 'normal' ||
    chaosLevel !== (mode === 'chaos' ? 'maximum' : 'normal') ||
    recipeFilter !== 'all' ||
    !speedBonusEnabled ||
    !perfectBonusEnabled ||
    !mistakePenaltyEnabled;

  // Custom rooms and alternative party rulesets are explicitly unranked so competitive leaderboards remain fair
  const isRanked = !isCustom && mode === 'standard';

  return {
    mode,
    rounds,
    cookingSeconds,
    difficulty,
    chaosLevel,
    recipeFilter,
    selectedRecipeIds,
    speedBonusEnabled,
    perfectBonusEnabled,
    mistakePenaltyEnabled,
    teamScoring,
    mysteryIngredients,
    isCustom,
    isRanked,
    presetName:
      typeof input.presetName === 'string'
        ? sanitizeText(input.presetName, 36, 'Custom Rules')
        : undefined,
    presetShareCode:
      typeof input.presetShareCode === 'string'
        ? sanitizeText(input.presetShareCode, 16, '')
        : undefined,
  };
}

export class CommunityStore {
  private storageFilePath: string | null;
  private presets: CustomRulePreset[] = [];
  private reports: ModerationReport[] = [];
  private announcements: AnnouncementBanner[] = [];
  private contentOverrides: ContentOverrideConfig = {
    disabledRecipeIds: [],
    disabledDisasterIds: [],
    disabledCosmeticIds: [],
    disabledMissionIds: [],
    forcedSeasonalEventId: null,
  };
  private auditLogs: AdminAuditEntry[] = [];
  private communityProgress = {
    weekKey: getUtcWeekKey(),
    dishesCount: 0,
    disastersSurvived: 0,
    participantProfileIds: [] as string[],
  };

  constructor(options: { storageFilePath?: string | null } = {}) {
    if (options.storageFilePath === undefined) {
      this.storageFilePath = path.join(process.cwd(), '.kitchen-panic-data', 'community.json');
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
      const parsed = JSON.parse(raw) as Partial<PersistedCommunityShape>;
      if (Array.isArray(parsed.presets)) this.presets = parsed.presets;
      if (Array.isArray(parsed.reports)) this.reports = parsed.reports;
      if (Array.isArray(parsed.announcements)) this.announcements = parsed.announcements;
      if (parsed.contentOverrides) {
        this.contentOverrides = {
          disabledRecipeIds: Array.isArray(parsed.contentOverrides.disabledRecipeIds)
            ? parsed.contentOverrides.disabledRecipeIds
            : [],
          disabledDisasterIds: Array.isArray(parsed.contentOverrides.disabledDisasterIds)
            ? parsed.contentOverrides.disabledDisasterIds
            : [],
          disabledCosmeticIds: Array.isArray(parsed.contentOverrides.disabledCosmeticIds)
            ? parsed.contentOverrides.disabledCosmeticIds
            : [],
          disabledMissionIds: Array.isArray(parsed.contentOverrides.disabledMissionIds)
            ? parsed.contentOverrides.disabledMissionIds
            : [],
          forcedSeasonalEventId: parsed.contentOverrides.forcedSeasonalEventId ?? null,
        };
      }
      if (Array.isArray(parsed.auditLogs)) this.auditLogs = parsed.auditLogs;
      if (parsed.communityProgress && parsed.communityProgress.weekKey === getUtcWeekKey()) {
        this.communityProgress = parsed.communityProgress;
      }
    } catch {
      // Ignore startup parse issue cleanly
    }
  }

  private saveToDisk(): void {
    if (!this.storageFilePath) return;
    try {
      const dir = path.dirname(this.storageFilePath);
      fs.mkdirSync(dir, { recursive: true });
      const payload: PersistedCommunityShape = {
        version: 1,
        presets: this.presets,
        reports: this.reports,
        announcements: this.announcements,
        contentOverrides: this.contentOverrides,
        auditLogs: this.auditLogs.slice(0, 300),
        communityProgress: this.communityProgress,
      };
      const tmp = `${this.storageFilePath}.${process.pid}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(payload, null, 2), 'utf8');
      fs.renameSync(tmp, this.storageFilePath);
    } catch {
      // Ignore write failures cleanly
    }
  }

  public getContentOverrides(): ContentOverrideConfig {
    return {
      disabledRecipeIds: [...this.contentOverrides.disabledRecipeIds],
      disabledDisasterIds: [...this.contentOverrides.disabledDisasterIds],
      disabledCosmeticIds: [...this.contentOverrides.disabledCosmeticIds],
      disabledMissionIds: [...this.contentOverrides.disabledMissionIds],
      forcedSeasonalEventId: this.contentOverrides.forcedSeasonalEventId,
    };
  }

  public updateContentOverrides(
    updates: Partial<ContentOverrideConfig>,
    adminLabel: string,
    now: number = Date.now()
  ): ContentOverrideConfig {
    if (Array.isArray(updates.disabledRecipeIds)) {
      this.contentOverrides.disabledRecipeIds = updates.disabledRecipeIds.filter(
        (id) => Boolean(RECIPE_MAP[id])
      );
    }
    if (Array.isArray(updates.disabledDisasterIds)) {
      this.contentOverrides.disabledDisasterIds = updates.disabledDisasterIds.filter(
        (id) => Boolean(DISASTER_MAP[id])
      ) as DisasterId[];
    }
    if (Array.isArray(updates.disabledCosmeticIds)) {
      this.contentOverrides.disabledCosmeticIds = updates.disabledCosmeticIds.filter(
        (id) => Boolean(COSMETIC_MAP[id])
      );
    }
    if (Array.isArray(updates.disabledMissionIds)) {
      this.contentOverrides.disabledMissionIds = updates.disabledMissionIds.filter(
        (id) => typeof id === 'string' && id.length <= 64
      );
    }
    if (updates.forcedSeasonalEventId !== undefined) {
      if (
        updates.forcedSeasonalEventId === null ||
        SEASONAL_EVENT_MAP[updates.forcedSeasonalEventId]
      ) {
        this.contentOverrides.forcedSeasonalEventId = updates.forcedSeasonalEventId;
      }
    }
    this.appendAudit(
      adminLabel,
      'update_content_overrides',
      'game_content',
      true,
      `Updated recipe/disaster/cosmetic toggles (forcedSeason=${this.contentOverrides.forcedSeasonalEventId ?? 'auto'})`,
      now
    );
    this.saveToDisk();
    return this.getContentOverrides();
  }

  private allocateShareCode(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    for (let i = 0; i < 40; i++) {
      let code = 'RULE-';
      for (let j = 0; j < 4; j++) code += chars[crypto.randomInt(0, chars.length)];
      if (!this.presets.some((p) => p.shareCode === code)) return code;
    }
    return `RULE-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
  }

  public saveCustomPreset(
    creatorProfileId: string,
    creatorName: string,
    rawTitle: string,
    rawDescription: string,
    rawConfig: Partial<RoomGameConfig>,
    isPublic = false,
    now: number = Date.now()
  ): CustomRulePreset {
    const title = sanitizeText(rawTitle, 36, 'My Kitchen Rules');
    const description = sanitizeText(
      rawDescription,
      140,
      'Custom Kitchen Panic rule preset.'
    );
    const config = sanitizeAndValidateRoomConfig(
      { ...rawConfig, isCustom: true, presetName: title },
      this.contentOverrides
    );
    const shareCode = this.allocateShareCode();
    config.presetShareCode = shareCode;

    const preset: CustomRulePreset = {
      id: crypto.randomUUID(),
      shareCode,
      creatorProfileId,
      creatorName: sanitizeText(creatorName, 20, 'Chef'),
      title,
      description,
      config,
      isPublic: Boolean(isPublic),
      likes: 0,
      likedByProfileIds: [],
      ratingSum: 0,
      ratingCount: 0,
      ratedByProfileIds: [],
      plays: 0,
      reportedByProfileIds: [],
      hidden: false,
      createdAt: now,
    };

    this.presets.unshift(preset);
    if (this.presets.length > 250) {
      this.presets.length = 250;
    }
    this.saveToDisk();
    return preset;
  }

  public renameCustomPreset(
    profileId: string,
    presetId: string,
    rawTitle: string
  ): CustomRulePreset {
    const preset = this.presets.find((p) => p.id === presetId);
    if (!preset) {
      throw makeErr('PRESET_NOT_FOUND', 'Custom preset not found.');
    }
    if (preset.creatorProfileId !== profileId) {
      throw makeErr('FORBIDDEN', 'Only the preset creator can rename this preset.');
    }
    const clean = sanitizeText(rawTitle, 36, preset.title);
    preset.title = clean;
    preset.config.presetName = clean;
    this.saveToDisk();
    return preset;
  }

  public findPresetByIdOrCode(idOrCode: string): CustomRulePreset | null {
    const clean = idOrCode.trim().toUpperCase();
    return (
      this.presets.find(
        (p) => !p.hidden && (p.id === idOrCode || p.shareCode === clean)
      ) ?? null
    );
  }

  public toggleLikePreset(profileId: string, presetId: string): CustomRulePreset {
    const preset = this.presets.find((p) => p.id === presetId && !p.hidden);
    if (!preset) throw makeErr('PRESET_NOT_FOUND', 'Preset not found.');
    const idx = preset.likedByProfileIds.indexOf(profileId);
    if (idx >= 0) {
      preset.likedByProfileIds.splice(idx, 1);
    } else {
      preset.likedByProfileIds.push(profileId);
    }
    preset.likes = preset.likedByProfileIds.length;
    this.saveToDisk();
    return preset;
  }

  public ratePreset(profileId: string, presetId: string, stars: number): CustomRulePreset {
    const preset = this.presets.find((p) => p.id === presetId && !p.hidden);
    if (!preset) throw makeErr('PRESET_NOT_FOUND', 'Preset not found.');
    if (preset.ratedByProfileIds.includes(profileId)) {
      throw makeErr('ALREADY_RATED', 'You already rated this custom challenge.');
    }
    const clamped = Math.max(1, Math.min(5, Math.round(Number(stars) || 5)));
    preset.ratedByProfileIds.push(profileId);
    preset.ratingSum += clamped;
    preset.ratingCount += 1;
    this.saveToDisk();
    return preset;
  }

  public recordPresetPlay(shareCode?: string): void {
    if (!shareCode) return;
    const p = this.presets.find((x) => x.shareCode === shareCode);
    if (p) {
      p.plays += 1;
      this.saveToDisk();
    }
  }

  public reportPreset(
    reporterProfileId: string,
    presetId: string,
    rawReason: string,
    now: number = Date.now()
  ): ModerationReport {
    const preset = this.presets.find((p) => p.id === presetId);
    if (!preset) throw makeErr('PRESET_NOT_FOUND', 'Preset not found.');
    if (preset.reportedByProfileIds.includes(reporterProfileId)) {
      throw makeErr('ALREADY_REPORTED', 'You already submitted a report for this item.');
    }
    preset.reportedByProfileIds.push(reporterProfileId);
    if (preset.reportedByProfileIds.length >= 3) {
      preset.hidden = true;
    }

    const report: ModerationReport = {
      id: crypto.randomUUID(),
      targetType: 'preset',
      targetId: preset.id,
      targetLabel: `${preset.title} (${preset.shareCode})`,
      reason: sanitizeText(rawReason, 160, 'Inappropriate challenge content'),
      context: `Creator: ${preset.creatorName}; Reports: ${preset.reportedByProfileIds.length}`,
      status: 'open',
      createdAt: now,
    };
    this.reports.unshift(report);
    this.saveToDisk();
    return report;
  }

  public reportPlayer(
    targetProfileId: string,
    targetLabel: string,
    rawReason: string,
    rawContext: string,
    now: number = Date.now()
  ): ModerationReport {
    const report: ModerationReport = {
      id: crypto.randomUUID(),
      targetType: 'player',
      targetId: targetProfileId,
      targetLabel: sanitizeText(targetLabel, 24, 'Chef'),
      reason: sanitizeText(rawReason, 160, 'Unsportsmanlike conduct'),
      context: sanitizeText(rawContext, 200, 'Reported from room/profile'),
      status: 'open',
      createdAt: now,
    };
    this.reports.unshift(report);
    this.saveToDisk();
    return report;
  }

  public recordCommunityMatchTelemetry(
    profileIds: Array<string | null>,
    dishesCount: number,
    disastersSurvived: number,
    now: number = Date.now()
  ): void {
    const weekKey = getUtcWeekKey(now);
    if (this.communityProgress.weekKey !== weekKey) {
      this.communityProgress = {
        weekKey,
        dishesCount: 0,
        disastersSurvived: 0,
        participantProfileIds: [],
      };
    }
    this.communityProgress.dishesCount += Math.max(0, dishesCount);
    this.communityProgress.disastersSurvived += Math.max(0, disastersSurvived);
    for (const pid of profileIds) {
      if (pid && !this.communityProgress.participantProfileIds.includes(pid)) {
        this.communityProgress.participantProfileIds.push(pid);
      }
    }
    this.saveToDisk();
  }

  public getCommunityHubData(
    profileStore: ProfileStore,
    viewerProfileId: string | null,
    savedPresetIds: string[],
    page = 1,
    pageSize = 6,
    now: number = Date.now()
  ): {
    featuredPresets: CustomRulePreset[];
    myPresets: CustomRulePreset[];
    savedPresets: CustomRulePreset[];
    totalPresets: number;
    page: number;
    totalPages: number;
    challenges: CommunityChallengeSummary[];
    competitions: CompetitionSummary[];
    showcaseChefs: ReturnType<ProfileStore['getPublicShowcaseChefs']>;
  } {
    const publicPresets = this.presets
      .filter((p) => p.isPublic && !p.hidden)
      .sort((a, b) => b.likes + b.plays - (a.likes + a.plays));

    const totalPresets = publicPresets.length;
    const totalPages = Math.max(1, Math.ceil(totalPresets / pageSize));
    const safePage = Math.max(1, Math.min(totalPages, page));
    const start = (safePage - 1) * pageSize;

    const myPresets = viewerProfileId
      ? this.presets.filter((p) => p.creatorProfileId === viewerProfileId)
      : [];

    const savedSet = new Set(savedPresetIds);
    const savedPresets = this.presets.filter(
      (p) => !p.hidden && (savedSet.has(p.id) || savedSet.has(p.shareCode))
    );

    const weekKey = getUtcWeekKey(now);
    const weekStart = Date.parse(`${weekKey}T00:00:00.000Z`);
    const weekEnd = weekStart + 7 * 86_400_000 - 1;

    const viewer = viewerProfileId ? profileStore.getPublicProfile(viewerProfileId, now) : null;
    const weeklyRecipes =
      viewer?.weeklyMissions.find((m) => m.metric === 'recipes_completed')?.progress ?? 0;
    const weeklyDisasters =
      viewer?.weeklyMissions.find((m) => m.metric === 'disasters_survived')?.progress ?? 0;

    const challenges: CommunityChallengeSummary[] = [
      {
        id: `comm_recipes_${weekKey}`,
        title: 'Global Bistro Prep Bake-Off',
        description: 'Every server-verified exact dish served this week builds the community pot!',
        metric: 'recipes_completed',
        target: 250,
        totalCommunityProgress: this.communityProgress.dishesCount,
        userProgress: weeklyRecipes,
        participantCount: this.communityProgress.participantProfileIds.length,
        rewardCoins: 100,
        startsAt: weekStart,
        endsAt: weekEnd,
      },
      {
        id: `comm_chaos_${weekKey}`,
        title: 'Kitchen Firefighters Unite',
        description: 'Survive kitchen disasters across ranked multiplayer matches this week.',
        metric: 'disasters_survived',
        target: 120,
        totalCommunityProgress: this.communityProgress.disastersSurvived,
        userProgress: weeklyDisasters,
        participantCount: this.communityProgress.participantProfileIds.length,
        rewardCoins: 120,
        startsAt: weekStart,
        endsAt: weekEnd,
      },
    ];

    const weeklyScoreTop = profileStore.getLeaderboard({
      metric: 'score',
      period: 'weekly',
      viewerProfileId,
      page: 1,
      pageSize: 5,
      now,
    });
    const weeklyRecipeTop = profileStore.getLeaderboard({
      metric: 'recipes',
      period: 'weekly',
      viewerProfileId,
      page: 1,
      pageSize: 5,
      now,
    });

    const competitions: CompetitionSummary[] = [
      {
        id: `comp_weekly_grand_prix_${weekKey}`,
        title: 'Weekly Classic Bistro Prix',
        description: 'Score the highest verified points in ranked Classic Panic matches.',
        eligibleModes: ['standard'],
        metric: 'score',
        startsAt: weekStart,
        endsAt: weekEnd,
        rewardCoins: 250,
        topEntries: weeklyScoreTop.entries,
      },
      {
        id: `comp_weekly_exact_chefs_${weekKey}`,
        title: 'Michelin Precision Championship',
        description: 'Complete the most exact recipes cleanly before Sunday UTC midnight.',
        eligibleModes: ['standard'],
        metric: 'recipes',
        startsAt: weekStart,
        endsAt: weekEnd,
        rewardCoins: 200,
        topEntries: weeklyRecipeTop.entries,
      },
    ];

    return {
      featuredPresets: publicPresets.slice(start, start + pageSize),
      myPresets,
      savedPresets,
      totalPresets,
      page: safePage,
      totalPages,
      challenges,
      competitions,
      showcaseChefs: profileStore.getPublicShowcaseChefs(8),
    };
  }

  // =========================================================================
  // ADMIN MODERATION, ANNOUNCEMENTS & AUDIT LOGGING
  // =========================================================================
  public getActiveAnnouncements(now: number = Date.now()): AnnouncementBanner[] {
    return this.announcements.filter(
      (a) => a.active && (a.expiresAt === null || now <= a.expiresAt)
    );
  }

  public getAllAnnouncements(): AnnouncementBanner[] {
    return [...this.announcements];
  }

  public createAnnouncement(
    input: { kind: AnnouncementBanner['kind']; title: string; message: string; ttlHours?: number },
    adminLabel: string,
    now: number = Date.now()
  ): AnnouncementBanner {
    const entry: AnnouncementBanner = {
      id: crypto.randomUUID(),
      kind: input.kind,
      title: sanitizeText(input.title, 64, 'Kitchen Announcement'),
      message: sanitizeText(input.message, 240, ''),
      active: true,
      createdAt: now,
      expiresAt:
        typeof input.ttlHours === 'number' && input.ttlHours > 0
          ? now + input.ttlHours * 3600_000
          : null,
    };
    this.announcements.unshift(entry);
    this.appendAudit(
      adminLabel,
      'publish_announcement',
      entry.id,
      true,
      `${entry.kind}: ${entry.title}`,
      now
    );
    this.saveToDisk();
    return entry;
  }

  public deleteAnnouncement(id: string, adminLabel: string, now: number = Date.now()): void {
    this.announcements = this.announcements.filter((a) => a.id !== id);
    this.appendAudit(adminLabel, 'delete_announcement', id, true, 'Removed announcement', now);
    this.saveToDisk();
  }

  public listModerationReports(status?: ModerationReport['status']): ModerationReport[] {
    return status ? this.reports.filter((r) => r.status === status) : [...this.reports];
  }

  public resolveModerationReport(
    reportId: string,
    resolution: 'resolved' | 'dismissed',
    note: string,
    hideTargetPreset: boolean,
    adminLabel: string,
    now: number = Date.now()
  ): ModerationReport {
    const report = this.reports.find((r) => r.id === reportId);
    if (!report) throw makeErr('REPORT_NOT_FOUND', 'Moderation report not found.');
    report.status = resolution;
    report.resolvedAt = now;
    report.resolutionNote = sanitizeText(note, 180, resolution);

    if (hideTargetPreset && report.targetType === 'preset') {
      const preset = this.presets.find((p) => p.id === report.targetId);
      if (preset) preset.hidden = true;
    }

    this.appendAudit(
      adminLabel,
      `moderation_${resolution}`,
      `${report.targetType}:${report.targetId}`,
      true,
      report.resolutionNote,
      now
    );
    this.saveToDisk();
    return report;
  }

  public setPresetHidden(
    presetId: string,
    hidden: boolean,
    adminLabel: string,
    now: number = Date.now()
  ): CustomRulePreset {
    const preset = this.presets.find((p) => p.id === presetId);
    if (!preset) throw makeErr('PRESET_NOT_FOUND', 'Custom preset not found.');
    preset.hidden = Boolean(hidden);
    this.appendAudit(
      adminLabel,
      hidden ? 'hide_preset' : 'restore_preset',
      presetId,
      true,
      preset.title,
      now
    );
    this.saveToDisk();
    return preset;
  }

  public listAllPresetsForAdmin(): CustomRulePreset[] {
    return [...this.presets];
  }

  public appendAudit(
    adminLabel: string,
    action: string,
    targetResource: string,
    success: boolean,
    details: string,
    now: number = Date.now()
  ): void {
    this.auditLogs.unshift({
      id: crypto.randomUUID(),
      adminLabel,
      action,
      targetResource,
      success,
      details: details.slice(0, 220),
      createdAt: now,
    });
    if (this.auditLogs.length > 300) {
      this.auditLogs.length = 300;
    }
    this.saveToDisk();
  }

  public getAuditLogs(limit = 50): AdminAuditEntry[] {
    return this.auditLogs.slice(0, Math.min(200, limit));
  }

  public getRecipesCatalogWithOverrides() {
    const disabled = new Set(this.contentOverrides.disabledRecipeIds);
    return ALL_RECIPES.map((r) => ({ ...r, enabled: !disabled.has(r.id) }));
  }
}
