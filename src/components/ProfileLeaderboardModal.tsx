import React, { useEffect, useState } from 'react';
import {
  Ban,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  KeyRound,
  Send,
  Shield,
  Sparkles,
  Trash2,
  Trophy,
  UserPlus,
  Users,
  VolumeX,
  X,
} from 'lucide-react';
import {
  CHEF_CHARACTERS,
  RECIPE_MAP,
} from '../../shared/catalog.ts';
import type {
  AccessibilityPreferences,
  ChefId,
  LeaderboardEntry,
  LeaderboardMetric,
  LeaderboardPeriod,
  NotificationPreferences,
  PlayerProfilePublic,
  PrivacyPreferences,
} from '../../shared/types.ts';
import { ChefAvatar } from './ChefAvatar.tsx';
import { soundEngine } from '../utils/soundEngine.ts';

interface LeaderboardStatePayload {
  metric: LeaderboardMetric;
  period: LeaderboardPeriod;
  friendsOnly: boolean;
  page: number;
  totalPages: number;
  totalCount: number;
  entries: LeaderboardEntry[];
  myRank: number | null;
}

interface ProfileLeaderboardModalProps {
  open: boolean;
  initialTab?: 'profile' | 'leaderboards' | 'friends' | 'settings';
  onClose: () => void;
  profile: PlayerProfilePublic | null;
  profileToken: string | null;
  leaderboard: LeaderboardStatePayload | null;
  recoveryPasskey: { recoveryCode: string; expiresAt: number } | null;
  inRoomCode: string | null;
  onUpdateAccountProfile: (updates: {
    displayName?: string;
    avatarChefId?: ChefId;
    appearOffline?: boolean;
    showcasePublic?: boolean;
  }) => void;
  onFetchLeaderboard: (params: {
    metric: LeaderboardMetric;
    period: LeaderboardPeriod;
    friendsOnly: boolean;
    page: number;
  }) => void;
  onAddFriend: (code: string) => void;
  onRemoveFriend: (profileId: string) => void;
  onSendRoomInvite: (profileId: string) => void;
  onBlockPlayer: (profileId: string) => void;
  onUnblockPlayer: (profileId: string) => void;
  onMutePlayer: (profileId: string) => void;
  onUnmutePlayer: (profileId: string) => void;
  onUpdateAccessibility: (prefs: Partial<AccessibilityPreferences>) => void;
  onUpdatePrivacy: (prefs: Partial<PrivacyPreferences>) => void;
  onUpdateNotifications: (prefs: Partial<NotificationPreferences>) => void;
  onGenerateRecoveryCode: () => void;
  onRedeemRecoveryCode: (code: string) => void;
  onDeleteAccount: (confirmPhrase: string) => void;
}

export const ProfileLeaderboardModal: React.FC<ProfileLeaderboardModalProps> = ({
  open,
  initialTab = 'profile',
  onClose,
  profile,
  profileToken,
  leaderboard,
  recoveryPasskey,
  inRoomCode,
  onUpdateAccountProfile,
  onFetchLeaderboard,
  onAddFriend,
  onRemoveFriend,
  onSendRoomInvite,
  onBlockPlayer,
  onUnblockPlayer,
  onUnmutePlayer,
  onUpdateAccessibility,
  onUpdatePrivacy,
  onUpdateNotifications,
  onGenerateRecoveryCode,
  onRedeemRecoveryCode,
  onDeleteAccount,
}) => {
  const [tab, setTab] = useState<'profile' | 'leaderboards' | 'friends' | 'settings'>(initialTab);
  const [nameDraft, setNameDraft] = useState('');
  const [avatarDraft, setAvatarDraft] = useState<ChefId>('mochi');
  const [metric, setMetric] = useState<LeaderboardMetric>('score');
  const [period, setPeriod] = useState<LeaderboardPeriod>('all_time');
  const [friendsOnly, setFriendsOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [friendCodeInput, setFriendCodeInput] = useState('');
  const [redeemInput, setRedeemInput] = useState('');
  const [deletePhrase, setDeletePhrase] = useState('');
  const [copiedNotice, setCopiedNotice] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setTab(initialTab);
    }
  }, [open, initialTab]);

  useEffect(() => {
    if (profile) {
      setNameDraft(profile.displayName);
      setAvatarDraft(profile.avatarChefId);
    }
  }, [profile]);

  useEffect(() => {
    if (open && tab === 'leaderboards') {
      onFetchLeaderboard({ metric, period, friendsOnly, page });
    }
  }, [open, tab, metric, period, friendsOnly, page, onFetchLeaderboard]);

  if (!open || !profile) return null;

  const winRate =
    profile.stats.matchesPlayed > 0
      ? Math.round((profile.stats.wins / profile.stats.matchesPlayed) * 100)
      : 0;
  const favRecipe = profile.favoriteRecipeId ? RECIPE_MAP[profile.favoriteRecipeId] : null;
  const xpProgressPct =
    profile.nextLevelXp && profile.nextLevelXp > 0
      ? Math.min(100, Math.round((profile.xp / profile.nextLevelXp) * 100))
      : 100;

  const handleExport = async () => {
    if (!profileToken) return;
    try {
      const res = await fetch('/api/profile/export', {
        headers: {
          'x-profile-id': profile.profileId,
          'x-profile-token': profileToken,
        },
      });
      if (!res.ok) return;
      const data = await res.json();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `kitchen-panic-profile-${profile.friendCode}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      // ignore cleanly
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Chef Profile, Leaderboards & Safety"
      className="fixed inset-0 z-50 bg-[#3B2322]/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
    >
      <div className="w-full max-w-5xl rounded-[2rem] bg-[#FFF8EE] border-[3px] border-[#3B2322] shadow-[0_10px_0_rgba(59,35,34,0.25)] overflow-hidden my-auto max-h-[94vh] flex flex-col">
        {/* Header */}
        <div className="bg-[#CFF5E7] border-b-[2.5px] border-[#3B2322] px-5 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <ChefAvatar
              chefId={profile.avatarChefId}
              size="sm"
              cosmetics={profile.equippedCosmetics}
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-xl font-extrabold text-[#3B2322]">
                  {profile.displayName}
                </h2>
                <span className="px-2 py-0.5 rounded-lg bg-[#FFF3B0] border border-[#3B2322] text-[11px] font-extrabold">
                  Lv.{profile.level} {profile.levelTitle}
                </span>
              </div>
              <p className="text-xs font-bold text-[#0E6B4F]">
                Friend Code: <span className="font-mono-tabular">{profile.friendCode}</span> · Strictly zero pay-to-win or stat boosts!
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Profile & Leaderboards"
            className="w-11 h-11 rounded-xl bg-white hover:bg-[#FFE3E6] game-btn flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-5 pt-3 pb-3 bg-white border-b border-[#3B2322]/15 flex flex-wrap gap-2">
          {(
            [
              { id: 'profile', label: 'Chef Card & Stats', icon: Sparkles },
              { id: 'leaderboards', label: 'Leaderboards', icon: Trophy },
              { id: 'friends', label: `Friends (${profile.friends.length})`, icon: Users },
              { id: 'settings', label: 'Safety, Accessibility & Data', icon: Shield },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  soundEngine.playPop();
                  setTab(item.id);
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold border-2 flex items-center gap-1.5 cursor-pointer min-h-[44px] ${
                  tab === item.id
                    ? 'bg-[#3B2322] text-white border-[#3B2322]'
                    : 'bg-[#FFF8EE] text-[#3B2322] border-[#E5CFC2]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {tab === 'profile' && (
            <div className="grid lg:grid-cols-12 gap-5">
              {/* Edit Identity */}
              <div className="lg:col-span-5 rounded-3xl bg-white game-card p-5 space-y-4">
                <h3 className="font-display font-extrabold text-base text-[#3B2322]">
                  Chef Profile Card
                </h3>
                <div className="space-y-1.5">
                  <label className="text-xs font-extrabold text-[#765855]">Display Name</label>
                  <input
                    type="text"
                    maxLength={20}
                    value={nameDraft}
                    onChange={(e) => setNameDraft(e.target.value)}
                    className="w-full rounded-xl border-2 border-[#3B2322] px-3 py-2.5 text-sm font-bold bg-[#FFF8EE]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-extrabold text-[#765855]">Profile Avatar Chef</label>
                  <div className="flex flex-wrap gap-1.5">
                    {CHEF_CHARACTERS.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setAvatarDraft(c.id)}
                        className={`px-3 py-1.5 rounded-xl border-2 text-xs font-extrabold cursor-pointer min-h-[40px] ${
                          avatarDraft === c.id
                            ? 'bg-[#FFF3B0] border-[#3B2322]'
                            : 'bg-[#FFF8EE] border-[#E5CFC2]'
                        }`}
                      >
                        {c.name.replace('Chef ', '')}
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playPop();
                    onUpdateAccountProfile({
                      displayName: nameDraft,
                      avatarChefId: avatarDraft,
                    });
                  }}
                  className="w-full py-2.5 rounded-xl bg-[#FF4D7D] hover:bg-[#FF3369] text-white font-display font-extrabold text-sm game-btn cursor-pointer min-h-[44px]"
                >
                  Save Profile Card
                </button>

                {/* XP Progress */}
                <div className="rounded-2xl bg-[#FFF8EE] border-2 border-[#E5CFC2] p-3.5 space-y-1.5">
                  <div className="flex justify-between text-xs font-extrabold">
                    <span>Level {profile.level} ({profile.levelTitle})</span>
                    <span className="font-mono-tabular">
                      {profile.xp}{profile.nextLevelXp ? ` / ${profile.nextLevelXp} XP` : ' MAX'}
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-[#E5CFC2] overflow-hidden">
                    <div className="h-full bg-[#7C4DFF]" style={{ width: `${xpProgressPct}%` }} />
                  </div>
                </div>
              </div>

              {/* Career Statistics + Match History */}
              <div className="lg:col-span-7 space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { label: 'Matches', val: profile.stats.matchesPlayed },
                    { label: 'Wins', val: `${profile.stats.wins} (${winRate}%)` },
                    { label: 'Exact Recipes', val: profile.stats.exactRecipesTotal },
                    { label: 'Best Score', val: profile.stats.bestMatchScore },
                    { label: 'Disasters Cleared', val: profile.stats.disastersSurvivedTotal },
                    { label: 'Perfect Dishes', val: profile.stats.perfectRecipesTotal },
                    { label: 'Total Coins', val: profile.totalCoinsEarned },
                    {
                      label: 'Fastest Dish',
                      val:
                        profile.stats.fastestCookSeconds !== null
                          ? `${profile.stats.fastestCookSeconds.toFixed(1)}s`
                          : '—',
                    },
                  ].map((s) => (
                    <div
                      key={s.label}
                      className="rounded-2xl bg-white border-2 border-[#E5CFC2] p-3 text-center"
                    >
                      <p className="text-[11px] font-bold text-[#765855]">{s.label}</p>
                      <p className="font-display font-extrabold text-base text-[#3B2322] mt-0.5">
                        {s.val}
                      </p>
                    </div>
                  ))}
                </div>

                {favRecipe && (
                  <div className="rounded-2xl bg-[#FFF3B0]/70 border-2 border-[#3B2322] px-4 py-3 text-xs font-extrabold flex items-center justify-between">
                    <span>Favorite Recipe: {favRecipe.name}</span>
                    <span>Achievements: {profile.unlockedAchievements.length}</span>
                  </div>
                )}

                <div className="rounded-3xl bg-white game-card p-4 space-y-2.5">
                  <h3 className="font-display font-extrabold text-sm text-[#3B2322]">
                    Recent Matches
                  </h3>
                  {profile.recentMatches.length === 0 ? (
                    <p className="text-xs font-bold text-[#765855]">
                      Play your first 3-player match to record stats and rankings here!
                    </p>
                  ) : (
                    <div className="space-y-2 max-h-56 overflow-y-auto">
                      {profile.recentMatches.map((m) => (
                        <div
                          key={m.matchInstanceId}
                          className="rounded-xl bg-[#FFF8EE] border border-[#E5CFC2] px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs font-bold"
                        >
                          <div>
                            <span className="font-extrabold text-[#3B2322]">
                              #{m.rank} Place · {m.score} pts
                            </span>{' '}
                            <span className="text-[#765855]">
                              ({m.mode}{m.isRanked ? '' : ' · Unranked'})
                            </span>
                          </div>
                          <div className="text-[11px] font-extrabold text-[#159A73]">
                            +{m.coinsEarned} Coins · +{m.xpEarned} XP
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === 'leaderboards' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    { id: 'score', label: 'Best Score' },
                    { id: 'wins', label: 'Wins' },
                    { id: 'recipes', label: 'Recipes' },
                    { id: 'perfect', label: 'Perfect' },
                    { id: 'efficiency', label: 'Fastest Avg' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setMetric(m.id);
                      setPage(1);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border-2 cursor-pointer min-h-[40px] ${
                      metric === m.id
                        ? 'bg-[#FF4D7D] text-white border-[#3B2322]'
                        : 'bg-white text-[#3B2322] border-[#E5CFC2]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}

                <div className="ml-auto flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: 'daily', label: 'Daily' },
                      { id: 'weekly', label: 'Weekly' },
                      { id: 'all_time', label: 'All-Time' },
                    ] as const
                  ).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setPeriod(p.id);
                        setPage(1);
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border-2 cursor-pointer min-h-[40px] ${
                        period === p.id
                          ? 'bg-[#3B2322] text-white border-[#3B2322]'
                          : 'bg-white text-[#3B2322] border-[#E5CFC2]'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}

                  <button
                    type="button"
                    onClick={() => {
                      setFriendsOnly((f) => !f);
                      setPage(1);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border-2 cursor-pointer min-h-[40px] ${
                      friendsOnly
                        ? 'bg-[#159A73] text-white border-[#3B2322]'
                        : 'bg-white text-[#3B2322] border-[#E5CFC2]'
                    }`}
                  >
                    Friends Only
                  </button>
                </div>
              </div>

              <div className="rounded-2xl bg-[#FFFDF9] border-2 border-[#3B2322] overflow-hidden">
                {!leaderboard || leaderboard.entries.length === 0 ? (
                  <p className="p-6 text-center text-sm font-bold text-[#765855]">
                    No ranked Classic Panic entries recorded for this period yet!
                  </p>
                ) : (
                  <div className="divide-y divide-[#3B2322]/10">
                    {leaderboard.entries.map((entry) => (
                      <div
                        key={entry.profileId}
                        className={`px-4 py-3 flex items-center justify-between gap-3 ${
                          entry.isSelf ? 'bg-[#FFF3B0]/65' : 'bg-white'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-9 text-center font-display font-extrabold text-sm text-[#3B2322]">
                            #{entry.rank}
                            {entry.isTied ? '=' : ''}
                          </span>
                          <ChefAvatar
                            chefId={entry.avatarChefId}
                            size="sm"
                            cosmetics={entry.equippedCosmetics}
                          />
                          <div className="min-w-0">
                            <p className="font-display font-extrabold text-sm text-[#3B2322] truncate">
                              {entry.displayName}{' '}
                              {entry.isSelf && (
                                <span className="text-[11px] text-[#FF4D7D]">(You)</span>
                              )}
                            </p>
                            <p className="text-[11px] font-bold text-[#765855]">
                              Lv.{entry.level} {entry.levelTitle}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-mono-tabular font-extrabold text-sm text-[#3B2322]">
                            {entry.valueLabel}
                          </span>
                          {!entry.isSelf && (
                            <button
                              type="button"
                              onClick={() => onBlockPlayer(entry.profileId)}
                              title="Block Player"
                              className="p-2 rounded-lg hover:bg-[#FFE3E6] text-[#9F1239] cursor-pointer"
                            >
                              <Ban className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {leaderboard && leaderboard.totalPages > 1 && (
                <div className="flex items-center justify-between text-xs font-extrabold">
                  <span>
                    Page {leaderboard.page} of {leaderboard.totalPages} · {leaderboard.totalCount} chefs
                    {leaderboard.myRank ? ` · Your Rank: #${leaderboard.myRank}` : ''}
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="px-3 py-1.5 rounded-xl bg-white border-2 border-[#3B2322] disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={page >= leaderboard.totalPages}
                      onClick={() => setPage((p) => p + 1)}
                      className="px-3 py-1.5 rounded-xl bg-white border-2 border-[#3B2322] disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'friends' && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-white game-card p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-extrabold text-[#765855]">Your Friend Code</p>
                  <p className="font-mono-tabular font-extrabold text-lg text-[#3B2322]">
                    {profile.friendCode}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(profile.friendCode);
                    setCopiedNotice('Friend code copied!');
                    setTimeout(() => setCopiedNotice(null), 2000);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-[#FFF3B0] text-xs font-extrabold game-btn flex items-center gap-1.5 cursor-pointer min-h-[44px]"
                >
                  <Copy className="w-4 h-4" /> {copiedNotice ?? 'Copy Code'}
                </button>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!friendCodeInput.trim()) return;
                  onAddFriend(friendCodeInput.trim());
                  setFriendCodeInput('');
                }}
                className="flex flex-wrap gap-2"
              >
                <input
                  type="text"
                  value={friendCodeInput}
                  onChange={(e) => setFriendCodeInput(e.target.value.toUpperCase())}
                  placeholder="Enter Chef Friend Code (e.g. KP-XXXX)"
                  className="flex-1 min-w-[200px] rounded-xl border-2 border-[#3B2322] px-3.5 py-2.5 text-sm font-bold bg-white"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-[#159A73] text-white font-display font-extrabold text-xs game-btn flex items-center gap-1.5 cursor-pointer min-h-[44px]"
                >
                  <UserPlus className="w-4 h-4" /> Add Friend
                </button>
              </form>

              <div className="space-y-2.5">
                {profile.friends.length === 0 ? (
                  <div className="rounded-2xl bg-white border-2 border-[#E5CFC2] p-6 text-center text-sm font-bold text-[#765855]">
                    Share your Friend Code above to track online status and send one-click room invites!
                  </div>
                ) : (
                  profile.friends.map((fr) => (
                    <div
                      key={fr.profileId}
                      className="rounded-2xl bg-white border-2 border-[#E5CFC2] p-3.5 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3">
                        <ChefAvatar
                          chefId={fr.avatarChefId}
                          size="sm"
                          cosmetics={fr.equippedCosmetics}
                        />
                        <div>
                          <p className="font-display font-extrabold text-sm text-[#3B2322]">
                            {fr.displayName}{' '}
                            <span className="text-[11px] font-mono-tabular text-[#765855]">
                              ({fr.friendCode})
                            </span>
                          </p>
                          <p className="text-xs font-bold text-[#159A73]">
                            {fr.online ? `● ${fr.statusLabel}` : `○ ${fr.statusLabel}`} · Lv.{fr.level} · Wins: {fr.wins}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {inRoomCode && (
                          <button
                            type="button"
                            onClick={() => onSendRoomInvite(fr.profileId)}
                            className="px-3 py-2 rounded-xl bg-[#FFD6E0] hover:bg-[#FFC2D1] text-[#9F1239] text-xs font-extrabold game-btn flex items-center gap-1 cursor-pointer min-h-[40px]"
                          >
                            <Send className="w-3.5 h-3.5" /> Invite
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onRemoveFriend(fr.profileId)}
                          className="px-3 py-2 rounded-xl bg-white border border-[#E5CFC2] text-xs font-bold text-[#765855] cursor-pointer min-h-[40px]"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {tab === 'settings' && (
            <div className="grid lg:grid-cols-2 gap-5">
              {/* Accessibility & Notification Preferences */}
              <div className="space-y-4">
                <div className="rounded-2xl bg-white game-card p-4 space-y-3">
                  <h3 className="font-display font-extrabold text-base text-[#3B2322]">
                    Accessibility Preferences
                  </h3>
                  <div className="flex items-center justify-between text-xs font-extrabold">
                    <span>Text Size</span>
                    <div className="flex gap-1.5">
                      {(['normal', 'large', 'xl'] as const).map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => onUpdateAccessibility({ textScale: sz })}
                          className={`px-2.5 py-1.5 rounded-lg border-2 cursor-pointer ${
                            profile.accessibilityPrefs.textScale === sz
                              ? 'bg-[#3B2322] text-white border-[#3B2322]'
                              : 'bg-[#FFF8EE] border-[#E5CFC2]'
                          }`}
                        >
                          {sz.toUpperCase()}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-xs font-extrabold">
                    <span>Motion Level</span>
                    <div className="flex gap-1.5">
                      {(['full', 'reduced', 'off'] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => onUpdateAccessibility({ animationIntensity: m })}
                          className={`px-2.5 py-1.5 rounded-lg border-2 cursor-pointer ${
                            profile.accessibilityPrefs.animationIntensity === m
                              ? 'bg-[#3B2322] text-white border-[#3B2322]'
                              : 'bg-[#FFF8EE] border-[#E5CFC2]'
                          }`}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  </div>
                  {(
                    [
                      ['highContrast', 'High-Contrast Mode'],
                      ['colorBlindMode', 'Color-Blind Badges & Shapes'],
                      ['audioSubtitles', 'Audio Sound Effect Captions'],
                    ] as const
                  ).map(([key, label]) => (
                    <label
                      key={key}
                      className="flex items-center justify-between text-xs font-bold cursor-pointer py-1"
                    >
                      <span>{label}</span>
                      <input
                        type="checkbox"
                        checked={profile.accessibilityPrefs[key]}
                        onChange={(e) => onUpdateAccessibility({ [key]: e.target.checked })}
                        className="w-5 h-5 accent-[#159A73]"
                      />
                    </label>
                  ))}
                </div>

                <div className="rounded-2xl bg-white game-card p-4 space-y-2.5">
                  <h3 className="font-display font-extrabold text-base text-[#3B2322]">
                    Notification Preferences
                  </h3>
                  {(
                    [
                      ['muteAll', 'Mute All Notifications'],
                      ['friendActivity', 'Friend Activity'],
                      ['roomInvites', 'Room Invitations'],
                      ['challenges', 'Challenges & Missions'],
                      ['achievements', 'Achievements'],
                      ['events', 'Seasonal Events'],
                      ['competitions', 'Weekly Competitions'],
                    ] as const
                  ).map(([key, label]) => (
                    <label
                      key={key}
                      className="flex items-center justify-between text-xs font-bold cursor-pointer py-0.5"
                    >
                      <span>{label}</span>
                      <input
                        type="checkbox"
                        checked={profile.notificationPrefs[key]}
                        onChange={(e) => onUpdateNotifications({ [key]: e.target.checked })}
                        className="w-5 h-5 accent-[#7C4DFF]"
                      />
                    </label>
                  ))}
                </div>
              </div>

              {/* Privacy, Safety, Portability & Deletion */}
              <div className="space-y-4">
                <div className="rounded-2xl bg-white game-card p-4 space-y-2">
                  <h3 className="font-display font-extrabold text-base text-[#3B2322]">
                    Privacy &amp; Presence Controls
                  </h3>
                  {(
                    [
                      ['showDisplayName', 'Show Display Name on Leaderboards'],
                      ['profilePublic', 'Public Chef Profile'],
                      ['showMatchHistory', 'Show Match History'],
                      ['allowFriendRequests', 'Allow Friend Requests'],
                      ['showOnlineStatus', 'Show Online Status to Friends'],
                      ['allowRoomInvites', 'Allow Room Invitations'],
                    ] as const
                  ).map(([key, label]) => (
                    <label
                      key={key}
                      className="flex items-center justify-between text-xs font-bold cursor-pointer py-0.5"
                    >
                      <span>{label}</span>
                      <input
                        type="checkbox"
                        checked={profile.privacyPrefs[key]}
                        onChange={(e) => onUpdatePrivacy({ [key]: e.target.checked })}
                        className="w-5 h-5 accent-[#FF4D7D]"
                      />
                    </label>
                  ))}

                  <label className="flex items-center justify-between text-xs font-bold cursor-pointer pt-1 border-t border-[#3B2322]/10">
                    <span>Appear Offline</span>
                    <input
                      type="checkbox"
                      checked={profile.appearOffline}
                      onChange={(e) => onUpdateAccountProfile({ appearOffline: e.target.checked })}
                      className="w-5 h-5 accent-[#3B2322]"
                    />
                  </label>
                </div>

                {/* Blocked / Muted Lists */}
                {(profile.blockedProfileIds.length > 0 || profile.mutedProfileIds.length > 0) && (
                  <div className="rounded-2xl bg-white game-card p-4 space-y-2">
                    <h3 className="font-display font-extrabold text-sm text-[#3B2322]">
                      Blocked &amp; Muted Chefs
                    </h3>
                    <div className="flex flex-wrap gap-1.5">
                      {profile.blockedProfileIds.map((id) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => onUnblockPlayer(id)}
                          className="px-2.5 py-1 rounded-lg bg-[#FFE3E6] text-[11px] font-extrabold text-[#9F1239] cursor-pointer"
                        >
                          Unblock {id.slice(0, 6)}
                        </button>
                      ))}
                      {profile.mutedProfileIds.map((id) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => onUnmutePlayer(id)}
                          className="px-2.5 py-1 rounded-lg bg-[#F1F5F9] text-[11px] font-extrabold text-[#334155] flex items-center gap-1 cursor-pointer"
                        >
                          <VolumeX className="w-3 h-3" /> Unmute {id.slice(0, 6)}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Portability & Account Recovery */}
                <div className="rounded-2xl bg-white game-card p-4 space-y-3">
                  <h3 className="font-display font-extrabold text-base text-[#3B2322]">
                    Data Export &amp; Device Transfer
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={onGenerateRecoveryCode}
                      className="px-3.5 py-2 rounded-xl bg-[#EAE0FF] text-[#4C1D95] text-xs font-extrabold game-btn flex items-center gap-1.5 cursor-pointer min-h-[44px]"
                    >
                      <KeyRound className="w-4 h-4" /> Generate Recovery Passkey
                    </button>
                    <button
                      type="button"
                      onClick={handleExport}
                      className="px-3.5 py-2 rounded-xl bg-[#CFF5E7] text-[#0E6B4F] text-xs font-extrabold game-btn flex items-center gap-1.5 cursor-pointer min-h-[44px]"
                    >
                      <Download className="w-4 h-4" /> Export JSON Data
                    </button>
                  </div>

                  {recoveryPasskey && (
                    <div className="rounded-xl bg-[#FFF3B0] border-2 border-[#3B2322] p-3 text-xs font-extrabold">
                      One-time Passkey (expires in 24h):{' '}
                      <span className="font-mono-tabular select-all">
                        {recoveryPasskey.recoveryCode}
                      </span>
                    </div>
                  )}

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!redeemInput.trim()) return;
                      onRedeemRecoveryCode(redeemInput.trim());
                      setRedeemInput('');
                    }}
                    className="flex gap-2"
                  >
                    <input
                      type="text"
                      value={redeemInput}
                      onChange={(e) => setRedeemInput(e.target.value.toUpperCase())}
                      placeholder="Redeem KP-XXXX-XXXX on this device"
                      className="flex-1 rounded-xl border-2 border-[#3B2322] px-3 py-2 text-xs font-bold bg-[#FFF8EE]"
                    />
                    <button
                      type="submit"
                      className="px-3.5 py-2 rounded-xl bg-[#3B2322] text-white text-xs font-extrabold cursor-pointer min-h-[40px]"
                    >
                      Restore
                    </button>
                  </form>

                  <div className="pt-2 border-t border-[#3B2322]/15 space-y-2">
                    <p className="text-[11px] font-bold text-[#9F1239]">
                      Permanent Account Deletion: Type DELETE to erase this chef profile and stats permanently.
                    </p>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={deletePhrase}
                        onChange={(e) => setDeletePhrase(e.target.value)}
                        placeholder="Type DELETE"
                        className="flex-1 rounded-xl border-2 border-[#FCA5A5] px-3 py-2 text-xs font-bold bg-white"
                      />
                      <button
                        type="button"
                        disabled={deletePhrase.trim().toUpperCase() !== 'DELETE'}
                        onClick={() => onDeleteAccount(deletePhrase)}
                        className="px-3.5 py-2 rounded-xl bg-[#E11D48] text-white text-xs font-extrabold game-btn disabled:opacity-40 flex items-center gap-1 cursor-pointer min-h-[40px]"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Delete
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
