import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Flag,
  Heart,
  Play,
  Star,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { RECIPE_MAP } from '../../shared/catalog.ts';
import type {
  ChefId,
  CommunityChallengeSummary,
  CompetitionSummary,
  CustomRulePreset,
  EquippedCosmetics,
  PlayerProfilePublic,
  RoomGameConfig,
} from '../../shared/types.ts';
import { ChefAvatar } from './ChefAvatar.tsx';
import { soundEngine } from '../utils/soundEngine.ts';

export interface CommunityHubPayload {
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
    levelTitle: string;
    favoriteRecipeId: string | null;
    bestMatchScore: number;
    achievementsCount: number;
    unlockedCosmeticsCount: number;
  }>;
}

interface CommunityHubModalProps {
  open: boolean;
  onClose: () => void;
  hubData: CommunityHubPayload | null;
  profile: PlayerProfilePublic | null;
  canLaunchPreset: boolean;
  onFetchHub: (page: number) => void;
  onLaunchPreset: (config: RoomGameConfig) => void;
  onToggleLikePreset: (presetId: string) => void;
  onRatePreset: (presetId: string, stars: number) => void;
  onSaveFavoritePreset: (presetId: string) => void;
  onReportPreset: (presetId: string, reason: string) => void;
}

export const CommunityHubModal: React.FC<CommunityHubModalProps> = ({
  open,
  onClose,
  hubData,
  profile,
  canLaunchPreset,
  onFetchHub,
  onLaunchPreset,
  onToggleLikePreset,
  onRatePreset,
  onSaveFavoritePreset,
  onReportPreset,
}) => {
  const [page, setPage] = useState(1);
  const [tab, setTab] = useState<'presets' | 'challenges' | 'competitions' | 'showcase'>('presets');

  useEffect(() => {
    if (open) {
      onFetchHub(page);
    }
  }, [open, page, onFetchHub]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Kitchen Panic Community Hub"
      className="fixed inset-0 z-50 bg-[#3B2322]/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
    >
      <div className="w-full max-w-5xl rounded-[2rem] bg-[#FFF8EE] border-[3px] border-[#3B2322] shadow-[0_10px_0_rgba(59,35,34,0.25)] overflow-hidden my-auto max-h-[94vh] flex flex-col">
        <div className="bg-[#CFF5E7] border-b-[2.5px] border-[#3B2322] px-5 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white border-2 border-[#3B2322] flex items-center justify-center text-[#159A73]">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#3B2322]">
                Kitchen Community Hub
              </h2>
              <p className="text-xs font-bold text-[#0E6B4F]">
                Shareable challenge rules, server-verified weekly goals, competitions &amp; showcase chefs
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Community Hub"
            className="w-11 h-11 rounded-xl bg-white hover:bg-[#FFE3E6] game-btn flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 pt-3 pb-3 bg-white border-b border-[#3B2322]/15 flex flex-wrap gap-2">
          {(
            [
              { id: 'presets', label: 'Community Rulesets' },
              { id: 'challenges', label: 'Weekly Community Goals' },
              { id: 'competitions', label: 'Competitions' },
              { id: 'showcase', label: 'Chef Showcase' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                soundEngine.playPop();
                setTab(t.id);
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold border-2 cursor-pointer min-h-[42px] ${
                tab === t.id
                  ? 'bg-[#3B2322] text-white border-[#3B2322]'
                  : 'bg-[#FFF8EE] text-[#3B2322] border-[#E5CFC2]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {!hubData ? (
            <p className="text-sm font-bold text-[#765855] text-center py-8">Loading Community Hub...</p>
          ) : (
            <>
              {tab === 'presets' && (
                <div className="space-y-4">
                  {hubData.featuredPresets.length === 0 ? (
                    <div className="rounded-2xl bg-white border-2 border-[#E5CFC2] p-6 text-center text-sm font-bold text-[#765855]">
                      No public custom presets published yet — create one from Custom Game Rules!
                    </div>
                  ) : (
                    <div className="grid sm:grid-cols-2 gap-3.5">
                      {hubData.featuredPresets.map((p) => {
                        const avgRating =
                          p.ratingCount > 0 ? (p.ratingSum / p.ratingCount).toFixed(1) : 'New';
                        const isSaved = profile?.savedPresetIds.includes(p.id);
                        return (
                          <div
                            key={p.id}
                            className="rounded-2xl bg-white border-2 border-[#3B2322] p-4 space-y-2.5 flex flex-col justify-between"
                          >
                            <div>
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-mono-tabular text-[11px] font-extrabold px-2 py-0.5 rounded-md bg-[#EAE0FF] text-[#5B21B6]">
                                  {p.shareCode}
                                </span>
                                <span className="text-xs font-extrabold text-[#D97706] flex items-center gap-1">
                                  <Star className="w-3.5 h-3.5 fill-current" /> {avgRating} ({p.ratingCount})
                                </span>
                              </div>
                              <h3 className="font-display font-extrabold text-base text-[#3B2322] mt-1.5">
                                {p.title}
                              </h3>
                              <p className="text-xs text-[#765855]">{p.description}</p>
                              <p className="text-[11px] font-bold text-[#5D3F3D] mt-1">
                                By {p.creatorName} · {p.config.rounds}R · {p.config.cookingSeconds}s · {p.plays} plays
                              </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#3B2322]/10">
                              <button
                                type="button"
                                onClick={() => onToggleLikePreset(p.id)}
                                className="px-2.5 py-1.5 rounded-lg bg-[#FFF8EE] border border-[#E5CFC2] text-xs font-extrabold flex items-center gap-1 cursor-pointer min-h-[36px]"
                              >
                                <Heart className="w-3.5 h-3.5 text-[#FF4D7D]" /> {p.likes}
                              </button>
                              <button
                                type="button"
                                onClick={() => onRatePreset(p.id, 5)}
                                className="px-2.5 py-1.5 rounded-lg bg-[#FFF8EE] border border-[#E5CFC2] text-xs font-extrabold cursor-pointer min-h-[36px]"
                              >
                                ★ 5
                              </button>
                              <button
                                type="button"
                                onClick={() => onSaveFavoritePreset(p.id)}
                                className={`px-2.5 py-1.5 rounded-lg border text-xs font-extrabold cursor-pointer min-h-[36px] flex items-center gap-1 ${
                                  isSaved
                                    ? 'bg-[#FFF3B0] border-[#3B2322]'
                                    : 'bg-[#FFF8EE] border-[#E5CFC2]'
                                }`}
                              >
                                <Bookmark className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  onReportPreset(p.id, 'Reported from Community Hub browser')
                                }
                                title="Report Preset"
                                className="px-2 py-1.5 rounded-lg hover:bg-[#FFE3E6] text-[#9F1239] cursor-pointer min-h-[36px]"
                              >
                                <Flag className="w-3.5 h-3.5" />
                              </button>
                              {canLaunchPreset && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    onLaunchPreset(p.config);
                                    onClose();
                                  }}
                                  className="ml-auto px-3 py-1.5 rounded-lg bg-[#FF4D7D] text-white text-xs font-extrabold game-btn flex items-center gap-1 cursor-pointer min-h-[36px]"
                                >
                                  <Play className="w-3.5 h-3.5" /> Play
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {hubData.totalPages > 1 && (
                    <div className="flex items-center justify-between text-xs font-extrabold">
                      <span>
                        Page {hubData.page} of {hubData.totalPages}
                      </span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={page <= 1}
                          onClick={() => setPage((p) => Math.max(1, p - 1))}
                          className="p-2 rounded-xl bg-white border-2 border-[#3B2322] disabled:opacity-40 cursor-pointer"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          disabled={page >= hubData.totalPages}
                          onClick={() => setPage((p) => p + 1)}
                          className="p-2 rounded-xl bg-white border-2 border-[#3B2322] disabled:opacity-40 cursor-pointer"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {tab === 'challenges' && (
                <div className="space-y-3">
                  {hubData.challenges.map((ch) => {
                    const pct = Math.min(
                      100,
                      Math.round((ch.totalCommunityProgress / Math.max(1, ch.target)) * 100)
                    );
                    return (
                      <div key={ch.id} className="rounded-2xl bg-white game-card p-4 space-y-2">
                        <div className="flex justify-between gap-2">
                          <h3 className="font-display font-extrabold text-base text-[#3B2322]">
                            {ch.title}
                          </h3>
                          <span className="font-mono-tabular text-xs font-extrabold text-[#159A73]">
                            {ch.totalCommunityProgress} / {ch.target}
                          </span>
                        </div>
                        <p className="text-xs font-bold text-[#765855]">{ch.description}</p>
                        <div className="h-3 rounded-full bg-[#F1E6DC] overflow-hidden border border-[#3B2322]/20">
                          <div className="h-full bg-[#FF4D7D]" style={{ width: `${pct}%` }} />
                        </div>
                        <p className="text-[11px] font-extrabold text-[#5D3F3D]">
                          Participants: {ch.participantCount} · Your contribution: {ch.userProgress}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}

              {tab === 'competitions' && (
                <div className="grid sm:grid-cols-2 gap-4">
                  {hubData.competitions.map((comp) => (
                    <div key={comp.id} className="rounded-2xl bg-white game-card p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="font-display font-extrabold text-base text-[#3B2322]">
                          {comp.title}
                        </h3>
                        <Trophy className="w-5 h-5 text-[#D97706]" />
                      </div>
                      <p className="text-xs font-bold text-[#765855]">{comp.description}</p>
                      <div className="space-y-1.5">
                        {comp.topEntries.length === 0 ? (
                          <p className="text-xs text-[#765855] font-bold">
                            Play Classic Ranked matches to claim the first podium spots!
                          </p>
                        ) : (
                          comp.topEntries.map((e) => (
                            <div
                              key={e.profileId}
                              className="flex justify-between text-xs font-extrabold bg-[#FFF8EE] rounded-lg px-2.5 py-1.5"
                            >
                              <span>
                                #{e.rank} {e.displayName}
                              </span>
                              <span className="font-mono-tabular">{e.valueLabel}</span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {tab === 'showcase' && (
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                  {hubData.showcaseChefs.map((c) => (
                    <div
                      key={c.profileId}
                      className="rounded-2xl bg-white game-card p-4 flex flex-col items-center text-center space-y-2"
                    >
                      <ChefAvatar
                        chefId={c.avatarChefId}
                        size="md"
                        cosmetics={c.equippedCosmetics}
                      />
                      <h3 className="font-display font-extrabold text-sm text-[#3B2322]">
                        {c.displayName}
                      </h3>
                      <p className="text-[11px] font-bold text-[#7C4DFF]">
                        Lv.{c.level} {c.levelTitle}
                      </p>
                      <p className="text-[11px] font-bold text-[#765855]">
                        Best: {c.bestMatchScore} pts · {c.unlockedCosmeticsCount} Cosmetics
                      </p>
                      {c.favoriteRecipeId && RECIPE_MAP[c.favoriteRecipeId] && (
                        <span className="px-2 py-0.5 rounded-md bg-[#FFF3B0] text-[10px] font-extrabold">
                          ★ {RECIPE_MAP[c.favoriteRecipeId].name}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
