import React, { useState } from 'react';
import {
  Award,
  Calendar,
  CheckCircle2,
  Coins,
  Flame,
  Gift,
  History,
  Sparkles,
  Target,
  Trophy,
  X,
} from 'lucide-react';
import {
  ACHIEVEMENT_DEFINITIONS,
  COSMETIC_MAP,
  STREAK_MILESTONES,
} from '../../shared/catalog.ts';
import type {
  AchievementCategory,
  MissionScope,
  PlayerProfilePublic,
} from '../../shared/types.ts';
import { soundEngine } from '../utils/soundEngine.ts';

interface ChallengeCenterModalProps {
  open: boolean;
  onClose: () => void;
  profile: PlayerProfilePublic | null;
  onClaimDailyLogin: () => void;
  onClaimMissionReward: (scope: MissionScope, missionId: string) => void;
  onClaimStreakMilestone: (milestoneDays: number) => void;
}

type ChallengeTab = 'daily' | 'weekly' | 'achievements' | 'streaks' | 'history';

const ACH_CATS: Array<{ id: AchievementCategory | 'all'; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'cooking', label: 'Cooking' },
  { id: 'multiplayer', label: 'Multiplayer' },
  { id: 'chaos', label: 'Chaos' },
  { id: 'progress', label: 'Progress' },
];

export const ChallengeCenterModal: React.FC<ChallengeCenterModalProps> = ({
  open,
  onClose,
  profile,
  onClaimDailyLogin,
  onClaimMissionReward,
  onClaimStreakMilestone,
}) => {
  const [tab, setTab] = useState<ChallengeTab>('daily');
  const [achCat, setAchCat] = useState<AchievementCategory | 'all'>('all');

  if (!open || !profile) return null;

  const claimableCount =
    profile.dailyMissions.filter((m) => m.completed && !m.claimed).length +
    profile.weeklyMissions.filter((m) => m.completed && !m.claimed).length +
    (profile.dailyRewardAvailable ? 1 : 0);

  const maxStreak = Math.max(profile.streak.loginStreak, profile.streak.challengeStreak);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Challenges, Achievements & Streaks"
      className="fixed inset-0 z-50 bg-[#3B2322]/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
    >
      <div className="w-full max-w-4xl rounded-[2rem] bg-[#FFF8EE] border-[3px] border-[#3B2322] shadow-[0_10px_0_rgba(59,35,34,0.25)] overflow-hidden my-auto max-h-[94vh] flex flex-col">
        {/* Header */}
        <div className="bg-[#FFF3B0] border-b-[2.5px] border-[#3B2322] px-5 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white border-2 border-[#3B2322] flex items-center justify-center text-[#D97706]">
              <Target className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#3B2322]">
                Kitchen Challenges &amp; Milestones
              </h2>
              <p className="text-xs font-bold text-[#765855]">
                Resets cleanly on server UTC midnight / Monday UTC — strictly cosmetic &amp; coin rewards!
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {profile.dailyRewardAvailable && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playPop();
                  onClaimDailyLogin();
                }}
                className="px-3.5 py-2 rounded-xl bg-[#CFF5E7] hover:bg-[#B4EED9] text-[#0E6B4F] font-display font-extrabold text-xs game-btn flex items-center gap-1.5 cursor-pointer min-h-[44px]"
              >
                <Gift className="w-4 h-4" /> Daily Gift (+50)
              </button>
            )}
            <div className="px-3 py-2 rounded-xl bg-white border-2 border-[#3B2322] font-mono-tabular font-extrabold text-xs flex items-center gap-1.5">
              <Coins className="w-4 h-4 text-[#D97706]" />
              {profile.coins}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Challenges"
              className="w-11 h-11 rounded-xl bg-white hover:bg-[#FFE3E6] game-btn flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="px-5 pt-4 flex flex-wrap gap-2 border-b border-[#3B2322]/15 pb-3 bg-white">
          {(
            [
              { id: 'daily', label: 'Daily (3)', icon: Calendar },
              { id: 'weekly', label: 'Weekly', icon: Sparkles },
              { id: 'achievements', label: `Achievements (${profile.unlockedAchievements.length}/${ACHIEVEMENT_DEFINITIONS.length})`, icon: Trophy },
              { id: 'streaks', label: `Streaks (${maxStreak}d)`, icon: Flame },
              { id: 'history', label: 'History', icon: History },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  soundEngine.playPop();
                  setTab(item.id);
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold border-2 flex items-center gap-1.5 cursor-pointer min-h-[44px] ${
                  active
                    ? 'bg-[#3B2322] text-white border-[#3B2322]'
                    : 'bg-[#FFF8EE] text-[#3B2322] border-[#E5CFC2] hover:border-[#3B2322]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
          {claimableCount > 0 && (
            <span className="ml-auto px-3 py-1.5 rounded-xl bg-[#FFD6E0] border border-[#FF4D7D] text-[#9F1239] text-xs font-extrabold self-center">
              {claimableCount} Ready to Claim!
            </span>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {(tab === 'daily' || tab === 'weekly') && (
            <div className="space-y-3">
              {(tab === 'daily' ? profile.dailyMissions : profile.weeklyMissions).map((m) => {
                const pct = Math.min(100, Math.round((m.progress / Math.max(1, m.target)) * 100));
                const rewardCosmetic = m.rewardCosmeticId ? COSMETIC_MAP[m.rewardCosmeticId] : null;
                return (
                  <div
                    key={m.id}
                    className={`rounded-2xl p-4 border-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      m.claimed
                        ? 'bg-[#F3FCF8] border-[#159A73]/50'
                        : m.completed
                          ? 'bg-[#FFFDF2] border-[#3B2322] shadow-[0_3px_0_#3B2322]'
                          : 'bg-white border-[#E5CFC2]'
                    }`}
                  >
                    <div className="space-y-1.5 flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="font-display font-extrabold text-base text-[#3B2322]">
                          {m.title}
                        </h3>
                        <span className="text-[11px] font-mono-tabular font-extrabold px-2 py-0.5 rounded-md bg-[#FFF8EE] border border-[#3B2322]/20">
                          {m.progress}/{m.target}
                        </span>
                      </div>
                      <p className="text-xs font-bold text-[#765855]">{m.description}</p>
                      <div className="w-full max-w-md h-2.5 rounded-full bg-[#F1E6DC] overflow-hidden border border-[#3B2322]/20">
                        <div
                          className="h-full bg-[#159A73] transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <div className="text-right text-xs font-extrabold text-[#B45309]">
                        <div>+{m.rewardCoins} Coins</div>
                        {rewardCosmetic && (
                          <div className="text-[11px] text-[#7C4DFF]">+ {rewardCosmetic.name}</div>
                        )}
                      </div>

                      {m.claimed ? (
                        <span className="px-3.5 py-2 rounded-xl bg-[#CFF5E7] text-[#0E6B4F] text-xs font-extrabold flex items-center gap-1 min-h-[44px]">
                          <CheckCircle2 className="w-4 h-4" /> Claimed
                        </span>
                      ) : m.completed ? (
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playRewardCoins();
                            onClaimMissionReward(m.scope, m.id);
                          }}
                          className="px-4 py-2 rounded-xl bg-[#FF4D7D] hover:bg-[#FF3369] text-white font-display font-extrabold text-xs game-btn cursor-pointer min-h-[44px]"
                        >
                          Claim Reward
                        </button>
                      ) : (
                        <span className="px-3.5 py-2 rounded-xl bg-[#F8FAFC] border border-[#CBD5E1] text-[#64748B] text-xs font-extrabold min-h-[44px] flex items-center">
                          In Progress
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'achievements' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-1.5">
                {ACH_CATS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setAchCat(c.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border-2 cursor-pointer min-h-[40px] ${
                      achCat === c.id
                        ? 'bg-[#7C4DFF] text-white border-[#3B2322]'
                        : 'bg-white text-[#3B2322] border-[#E5CFC2]'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                {ACHIEVEMENT_DEFINITIONS.filter(
                  (a) => achCat === 'all' || a.category === achCat
                ).map((ach) => {
                  const unlocked = profile.unlockedAchievements.includes(ach.id);
                  const cos = ach.rewardCosmeticId ? COSMETIC_MAP[ach.rewardCosmeticId] : null;
                  return (
                    <div
                      key={ach.id}
                      className={`rounded-2xl p-4 border-2 flex items-start gap-3 ${
                        unlocked
                          ? 'bg-white border-[#159A73] shadow-[0_3px_0_#159A73]'
                          : 'bg-[#FFFDF9]/80 border-[#E5CFC2] opacity-85'
                      }`}
                    >
                      <div
                        className="w-10 h-10 rounded-xl border-2 border-[#3B2322] flex items-center justify-center shrink-0"
                        style={{ backgroundColor: ach.bgHex, color: ach.accentHex }}
                      >
                        <Award className="w-5 h-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-display font-extrabold text-sm text-[#3B2322]">
                            {ach.title}
                          </h3>
                          {unlocked && (
                            <span className="text-[11px] font-extrabold text-[#159A73]">
                              Unlocked
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#765855] mt-0.5">{ach.description}</p>
                        <div className="mt-2 flex flex-wrap gap-2 text-[11px] font-extrabold">
                          <span className="px-2 py-0.5 rounded-md bg-[#FFF3B0] border border-[#3B2322]/20 text-[#92400E]">
                            +{ach.rewardCoins} Coins
                          </span>
                          {cos && (
                            <span className="px-2 py-0.5 rounded-md bg-[#EAE0FF] border border-[#7C4DFF]/30 text-[#5B21B6]">
                              Cosmetic: {cos.name}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'streaks' && (
            <div className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="rounded-2xl bg-white game-card p-4">
                  <p className="text-xs font-extrabold text-[#765855]">Daily Kitchen Streak</p>
                  <p className="font-display text-3xl font-extrabold text-[#FF4D7D] mt-1">
                    {profile.streak.loginStreak} Days
                  </p>
                  <p className="text-xs text-[#765855] mt-1">
                    Best: {profile.streak.longestLoginStreak} days · Includes 1-day friendly grace protection
                  </p>
                </div>
                <div className="rounded-2xl bg-white game-card p-4">
                  <p className="text-xs font-extrabold text-[#765855]">Challenge Completion Streak</p>
                  <p className="font-display text-3xl font-extrabold text-[#7C4DFF] mt-1">
                    {profile.streak.challengeStreak} Days
                  </p>
                  <p className="text-xs text-[#765855] mt-1">
                    Best: {profile.streak.longestChallengeStreak} days · Progress never punishes taking a day off
                  </p>
                </div>
              </div>

              <div className="space-y-2.5">
                {STREAK_MILESTONES.map((ms) => {
                  const claimed = profile.streak.claimedMilestones.includes(ms.days);
                  const reached = maxStreak >= ms.days;
                  const cos = ms.rewardCosmeticId ? COSMETIC_MAP[ms.rewardCosmeticId] : null;
                  return (
                    <div
                      key={ms.days}
                      className="rounded-2xl bg-white border-2 border-[#E5CFC2] p-4 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div>
                        <h3 className="font-display font-extrabold text-sm text-[#3B2322]">
                          {ms.title} ({ms.days}-Day Milestone)
                        </h3>
                        <p className="text-xs font-bold text-[#765855]">
                          +{ms.rewardCoins} Coins{cos ? ` + ${cos.name}` : ''}
                        </p>
                      </div>
                      {claimed ? (
                        <span className="px-3 py-2 rounded-xl bg-[#CFF5E7] text-[#0E6B4F] text-xs font-extrabold">
                          Claimed
                        </span>
                      ) : reached ? (
                        <button
                          type="button"
                          onClick={() => onClaimStreakMilestone(ms.days)}
                          className="px-4 py-2 rounded-xl bg-[#FF4D7D] text-white text-xs font-display font-extrabold game-btn cursor-pointer min-h-[44px]"
                        >
                          Claim Milestone
                        </button>
                      ) : (
                        <span className="text-xs font-mono-tabular font-extrabold text-[#765855]">
                          {maxStreak}/{ms.days} days
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'history' && (
            <div className="space-y-2.5">
              {profile.completedMissionHistory.length === 0 ? (
                <div className="rounded-2xl bg-white border-2 border-[#E5CFC2] p-6 text-center text-sm font-bold text-[#765855]">
                  Complete and claim Daily or Weekly Challenges to build your Chef Mission Log!
                </div>
              ) : (
                profile.completedMissionHistory.map((h, i) => (
                  <div
                    key={`${h.id}_${h.completedAt}_${i}`}
                    className="rounded-2xl bg-white border-2 border-[#E5CFC2] px-4 py-3 flex items-center justify-between gap-2"
                  >
                    <div>
                      <p className="font-display font-extrabold text-sm text-[#3B2322]">
                        {h.title}
                      </p>
                      <p className="text-[11px] font-bold text-[#765855]">
                        {h.scope.toUpperCase()} · {h.resetKey}
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-[#FFF3B0] text-xs font-extrabold text-[#92400E]">
                      +{h.rewardCoins} Coins
                    </span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
