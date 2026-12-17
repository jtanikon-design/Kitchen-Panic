import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BarChart3,
  Check,
  ChefHat,
  Clock,
  Coins,
  Copy,
  Crown,
  Flame,
  Home,
  Medal,
  RotateCcw,
  Shirt,
  Sparkles,
  TrendingUp,
  Trophy,
  UtensilsCrossed,
  Zap,
} from 'lucide-react';
import { CHEF_MAP, COSMETIC_MAP, RARITY_META } from '../../shared/catalog.ts';
import type {
  ChefEmoteId,
  ChefId,
  FinalPlayerStanding,
  MatchRewardSummary,
  PlayerProfilePublic,
  PublicRoomState,
} from '../../shared/types.ts';
import { ChefAvatar } from '../components/ChefAvatar.tsx';
import { ChefEmoteBar } from '../components/ChefEmoteBar.tsx';
import { SoundControl } from '../components/SoundControl.tsx';
import { soundEngine } from '../utils/soundEngine.ts';

interface ResultsPageProps {
  roomState: PublicRoomState;
  playerId: string | null;
  profile: PlayerProfilePublic | null;
  lastMatchReward: MatchRewardSummary | null;
  emoteCooldownUntil: number;
  onSendEmote: (emoteId: ChefEmoteId) => void;
  onOpenWardrobe: (preferredChef?: ChefId) => void;
  onOpenLeaderboard: () => void;
  onRequestRematch: () => void;
  onReturnHome: () => void;
}

type RevealStage = 'countdown_3' | 'countdown_2' | 'countdown_1' | 'bronze' | 'silver' | 'gold' | 'done';

const CONFETTI_COLORS = ['#FF4D7D', '#F4D35E', '#159A73', '#7C4DFF', '#FB923C', '#38BDF8'];

const AWARD_META: Record<string, { icon: React.ReactNode; bg: string; accent: string }> = {
  master_chef: {
    icon: <Crown className="w-4 h-4 text-[#D97706]" />,
    bg: '#FFF8D6',
    accent: '#B45309',
  },
  speed_demon: {
    icon: <Zap className="w-4 h-4 text-[#0284C7]" />,
    bg: '#E0F2FE',
    accent: '#0369A1',
  },
  food_artist: {
    icon: <Sparkles className="w-4 h-4 text-[#D6336C]" />,
    bg: '#FFE4EC',
    accent: '#BE185D',
  },
  disaster_magnet: {
    icon: <Flame className="w-4 h-4 text-[#EA580C]" />,
    bg: '#FFEDD5',
    accent: '#C2410C',
  },
  ingredient_collector: {
    icon: <UtensilsCrossed className="w-4 h-4 text-[#159A73]" />,
    bg: '#DDF7EC',
    accent: '#0E6B4F',
  },
  comeback_chef: {
    icon: <TrendingUp className="w-4 h-4 text-[#7C4DFF]" />,
    bg: '#EAE0FF',
    accent: '#5B21B6',
  },
};

const AnimatedNumber: React.FC<{
  value: number;
  active: boolean;
  durationMs?: number;
  prefix?: string;
  suffix?: string;
}> = ({ value, active, durationMs = 750, prefix = '', suffix = '' }) => {
  const [display, setDisplay] = useState<number>(0);

  useEffect(() => {
    if (!active) {
      setDisplay(0);
      return;
    }
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced || value === 0) {
      setDisplay(value);
      return;
    }

    let rafId = 0;
    const start = performance.now();
    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(value * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        setDisplay(value);
      }
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [value, active, durationMs]);

  return (
    <span className="font-mono-tabular">
      {prefix}
      {display}
      {suffix}
    </span>
  );
};

export const ResultsPage: React.FC<ResultsPageProps> = ({
  roomState,
  playerId,
  profile,
  lastMatchReward,
  emoteCooldownUntil,
  onSendEmote,
  onOpenWardrobe,
  onOpenLeaderboard,
  onRequestRematch,
  onReturnHome,
}) => {
  // Always prefer server-authoritative finalRankings; fallback mirrors deterministic engine structure
  const rankings: FinalPlayerStanding[] = useMemo(() => {
    if (roomState.finalRankings && roomState.finalRankings.length > 0) {
      return roomState.finalRankings;
    }
    const sorted = [...roomState.players].sort(
      (a, b) => b.score - a.score || a.slotIndex - b.slotIndex
    );
    return sorted.map((p, idx) => ({
      playerId: p.id,
      playerName: p.name,
      chefId: p.chefId,
      rank: idx + 1,
      podiumSlot: Math.min(3, idx + 1) as 1 | 2 | 3,
      isTied: false,
      score: p.score,
      completedRecipes: 0,
      validSubmissions: 0,
      avgCookTimeSeconds: null,
      accuracyPct: 0,
      totalCookingBonus: 0,
      totalSpeedBonus: 0,
      totalDisasterDelta: 0,
      disasterPenaltyPoints: 0,
      disasterPenaltiesCount: 0,
      bonusIngredientsCount: 0,
      bestRoundJump: 0,
    }));
  }, [roomState.finalRankings, roomState.players]);

  const first = rankings[0] ?? null;
  const second = rankings[1] ?? null;
  const third = rankings[2] ?? null;
  const me = roomState.players.find((p) => p.id === playerId) ?? null;
  const rematchCount = roomState.players.filter((p) => p.rematchReady).length;
  const playerStatusById = useMemo(
    () => new Map(roomState.players.map((p) => [p.id, p])),
    [roomState.players]
  );

  // Key reveal sequence strictly to the finished match identity so rematch votes / repeated updates never replay countdown
  const matchSignature = `${roomState.roomCode}-${roomState.roundHistory
    .map((r) => `${r.roundNumber}:${r.recipeId}`)
    .join('|')}`;
  const playedSignatureRef = useRef<string | null>(null);
  const timersRef = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const statsSectionRef = useRef<HTMLElement | null>(null);

  const [stage, setStage] = useState<RevealStage>('countdown_3');
  const [replayNonce, setReplayNonce] = useState(0);
  const [statsTab, setStatsTab] = useState<'rounds' | 'players'>('rounds');
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedHighlights, setCopiedHighlights] = useState(false);

  const clearRevealTimers = useCallback(() => {
    timersRef.current.forEach((t) => clearTimeout(t));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    const isReplay = replayNonce > 0;
    if (!isReplay && playedSignatureRef.current === matchSignature) {
      return;
    }
    playedSignatureRef.current = matchSignature;
    clearRevealTimers();

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      setStage('done');
      return;
    }

    setStage('countdown_3');
    soundEngine.playCountdownStep(3);

    timersRef.current.push(
      setTimeout(() => {
        setStage('countdown_2');
        soundEngine.playCountdownStep(2);
      }, 580),
      setTimeout(() => {
        setStage('countdown_1');
        soundEngine.playCountdownStep(1);
      }, 1160),
      setTimeout(() => {
        setStage('bronze');
        soundEngine.playBronzeReveal();
      }, 1740),
      setTimeout(() => {
        setStage('silver');
        soundEngine.playSilverReveal();
      }, 2480),
      setTimeout(() => {
        setStage('gold');
        soundEngine.playVictoryFanfare();
      }, 3300),
      setTimeout(() => {
        setStage('done');
      }, 4200)
    );

    return clearRevealTimers;
  }, [matchSignature, replayNonce, clearRevealTimers]);

  const handleSkipReveal = () => {
    clearRevealTimers();
    setStage('done');
    soundEngine.playVictoryFanfare();
  };

  const handleReplayReveal = () => {
    setReplayNonce((n) => n + 1);
  };

  const handleCopyRoomCode = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(roomState.roomCode);
      } else {
        const area = document.createElement('textarea');
        area.value = roomState.roomCode;
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        document.execCommand('copy');
        document.body.removeChild(area);
      }
      soundEngine.playPop();
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2200);
    } catch {
      soundEngine.playError();
    }
  };

  const handleViewStatistics = () => {
    setStatsTab((prev) => (prev === 'rounds' ? 'players' : 'rounds'));
    statsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleCopyHighlights = async () => {
    const lines = [
      `Kitchen Panic Match Summary (Room ${roomState.roomCode})`,
      ...rankings.map((r) => `#${r.rank} ${r.playerName} — ${r.score} pts`),
      ...roomState.matchHighlights.map(
        (h) => `• R${h.roundNumber} [${h.badgeText}] ${h.title}: ${h.description}`
      ),
    ];
    try {
      await navigator.clipboard?.writeText(lines.join('\n'));
      soundEngine.playPop();
      setCopiedHighlights(true);
      setTimeout(() => setCopiedHighlights(false), 2200);
    } catch {
      // ignore
    }
  };

  const inCountdown =
    stage === 'countdown_3' || stage === 'countdown_2' || stage === 'countdown_1';
  const showBronze =
    stage === 'bronze' || stage === 'silver' || stage === 'gold' || stage === 'done';
  const showSilver = stage === 'silver' || stage === 'gold' || stage === 'done';
  const showGold = stage === 'gold' || stage === 'done';

  const coChampions = rankings.filter((r) => r.rank === 1);
  const hasTieAtTop = coChampions.length > 1;
  const countdownNum = stage === 'countdown_3' ? 3 : stage === 'countdown_2' ? 2 : 1;
  const myReward =
    lastMatchReward ??
    (playerId ? roomState.matchRewardByPlayer?.[playerId] ?? null : null);

  return (
    <div className="min-h-screen bg-kitchen-paper text-[#3B2322] flex flex-col relative overflow-hidden pt-safe pb-safe">
      {/* Winner Confetti Celebration */}
      {showGold && (
        <div className="pointer-events-none fixed inset-x-0 top-0 h-[440px] overflow-hidden z-20">
          {Array.from({ length: 30 }).map((_, i) => (
            <div
              key={i}
              className={`absolute opacity-90 ${i % 3 === 0 ? 'w-3.5 h-3.5 rounded-full' : i % 3 === 1 ? 'w-3 h-4 rounded-sm' : 'w-2.5 h-2.5 rotate-45'}`}
              style={{
                left: `${(i * 3.4) % 98}%`,
                top: '-20px',
                backgroundColor: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
                animation: `confettiDrop ${2.9 + (i % 5) * 0.55}s linear ${(i % 7) * 0.28}s infinite`,
              }}
            />
          ))}
        </div>
      )}

      {/* Top Navigation */}
      <header className="border-b-2 border-[#3B2322]/15 bg-[#FFF8EE]/95 relative z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <span className="font-display text-xl font-extrabold text-[#3B2322] whitespace-nowrap shrink-0">
            Kitchen Panic
          </span>
          <span className="text-xs sm:text-sm font-bold text-[#765855] truncate">
            Room {roomState.roomCode} ·{' '}
            {roomState.gameConfig.isRanked ? 'Ranked Match' : 'Custom / Unranked'}
          </span>
          <div className="flex items-center gap-2 shrink-0">
            {stage === 'done' ? (
              <button
                type="button"
                onClick={handleReplayReveal}
                className="px-3.5 py-2 min-h-[40px] rounded-xl bg-white hover:bg-[#FFF3B0] text-[#3B2322] font-display font-extrabold text-xs game-btn cursor-pointer whitespace-nowrap"
              >
                Replay Reveal
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSkipReveal}
                className="px-3.5 py-2 min-h-[40px] rounded-xl bg-[#FFF3B0] hover:bg-[#FFE58F] text-[#3B2322] font-display font-extrabold text-xs game-btn cursor-pointer whitespace-nowrap"
              >
                Skip Reveal
              </button>
            )}
            <SoundControl compact />
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-9 space-y-9 relative z-10">
        {/* Dramatic 3-2-1 Countdown Stage */}
        {inCountdown && (
          <section className="rounded-[2rem] bg-[#FFFDF8] game-card p-8 sm:p-12 text-center max-w-3xl mx-auto">
            <p className="text-sm font-extrabold text-[#FF4D7D] mb-3">
              Five Rounds Complete · Tallying Culinary Chaos
            </p>
            <div
              key={countdownNum}
              className="w-28 h-28 sm:w-32 sm:h-32 mx-auto rounded-full bg-[#FFF3B0] border-[3px] border-[#3B2322] shadow-[0_6px_0_#3B2322] flex items-center justify-center font-display text-6xl sm:text-7xl font-extrabold text-[#3B2322] animate-countdown-pop mb-6"
            >
              {countdownNum}
            </div>
            <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-[#3B2322] mb-5">
              Drumroll for Our Three Chefs!
            </h1>
            <div className="flex items-center justify-center gap-4 sm:gap-6 flex-wrap pt-3">
              {roomState.players.map((p) => (
                <div key={p.id} className="flex flex-col items-center gap-1.5">
                  <ChefAvatar
                    chefId={p.chefId}
                    size="md"
                    mood="panic"
                    cosmetics={p.cosmetics}
                    emote={p.activeEmote}
                  />
                  <span className="text-xs font-extrabold text-[#5D3F3D]">{p.name}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Headline + Podium Reveal */}
        {!inCountdown && (
          <>
            <section className="text-center">
              <p className="text-sm font-extrabold text-[#FF4D7D] mb-1.5">
                {showGold
                  ? hasTieAtTop
                    ? 'Photo Finish Tie at the Top!'
                    : 'And the Kitchen Crown Goes To...'
                  : stage === 'bronze'
                    ? 'Revealing 3rd Place on the Podium...'
                    : 'Revealing 2nd Place Sous Star...'}
              </p>
              <h1 className="font-display text-3xl sm:text-5xl font-extrabold text-[#3B2322] mb-2 text-balance">
                {showGold && first
                  ? hasTieAtTop
                    ? `${coChampions.map((c) => c.playerName).join(' & ')} Share the Crown!`
                    : `${first.playerName} Rules the Kitchen!`
                  : 'Podium Ceremony'}
              </h1>
              <p className="text-sm sm:text-base text-[#5D3F3D]">
                Final standings certified from five rounds of recipes, speed, and survival.
              </p>
            </section>

            {/* Staged 3-Player Podium: 3rd -> 2nd -> 1st */}
            <section
              aria-label="Winners Podium"
              className="grid grid-cols-1 md:grid-cols-3 gap-5 items-end max-w-5xl mx-auto pt-2"
            >
              {/* 2nd Place — Silver */}
              {second && (
                <div
                  className={`order-2 md:order-1 transition-all duration-300 ${
                    showSilver ? 'animate-podium-rise opacity-100' : 'opacity-0 translate-y-6 pointer-events-none'
                  }`}
                >
                  <div className="rounded-3xl bg-white game-card p-6 text-center flex flex-col items-center relative">
                    <div className="mb-2 px-3 py-1 rounded-xl bg-[#EEF2FF] border border-[#C7D2FE] text-xs font-extrabold text-[#4338CA] animate-float-slow">
                      👏 So close, Chef!
                    </div>
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#4338CA] mb-2">
                      <Medal className="w-4 h-4 text-[#6366F1]" />
                      <span>
                        {second.rank === 1 ? 'Co-1st · Silver Slot' : '2nd Place · Silver'}
                      </span>
                    </div>
                    <div
                      className="p-1.5 rounded-3xl border-2 border-[#3B2322] mt-4 mb-3"
                      style={{ backgroundColor: CHEF_MAP[second.chefId]?.themeBg }}
                    >
                      <ChefAvatar
                        chefId={second.chefId}
                        size="lg"
                        celebration={second.rank === 1 ? 'winner' : 'clap'}
                        cosmetics={
                          second.cosmetics ??
                          playerStatusById.get(second.playerId)?.cosmetics
                        }
                        emote={playerStatusById.get(second.playerId)?.activeEmote}
                      />
                    </div>
                    <h2 className="font-display text-xl font-extrabold text-[#3B2322]">
                      {second.playerName}
                      {second.playerId === playerId && (
                        <span className="text-[#FF4D7D] ml-1">(You)</span>
                      )}
                    </h2>
                    <p className="text-xs font-bold text-[#765855] mb-3">
                      {CHEF_MAP[second.chefId]?.name}
                      {playerStatusById.get(second.playerId)?.connected === false && ' · Offline'}
                    </p>
                    <div className="w-full rounded-2xl bg-[#EAE0FF] border-2 border-[#3B2322] py-3 font-extrabold text-2xl text-[#4C1D95] mb-3">
                      <AnimatedNumber value={second.score} active={showSilver} suffix=" pts" />
                    </div>
                    <div className="w-full grid grid-cols-2 gap-2 text-xs font-bold text-[#5D3F3D] pt-1 border-t border-[#3B2322]/10">
                      <div>
                        <span className="block text-[11px] text-[#765855]">Recipes</span>
                        <span className="font-mono-tabular font-extrabold text-[#3B2322]">
                          {second.completedRecipes}/{roomState.totalRounds}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[11px] text-[#765855]">Avg Speed</span>
                        <span className="font-mono-tabular font-extrabold text-[#3B2322]">
                          {second.avgCookTimeSeconds !== null
                            ? `${second.avgCookTimeSeconds.toFixed(1)}s`
                            : '—'}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="hidden md:flex h-12 mx-4 -mt-1 rounded-b-2xl bg-[#DDD6FE] border-x-2 border-b-2 border-[#3B2322] items-center justify-center font-display font-extrabold text-sm text-[#4C1D95]">
                    #2 SILVER
                  </div>
                </div>
              )}

              {/* 1st Place — Gold Winner */}
              {first && (
                <div
                  className={`order-1 md:order-2 transition-all duration-300 ${
                    showGold ? 'animate-podium-rise opacity-100' : 'opacity-0 translate-y-6 pointer-events-none'
                  }`}
                >
                  <div className="rounded-[2rem] bg-[#FFFDF2] game-card p-6 sm:p-7 text-center flex flex-col items-center relative md:-translate-y-4">
                    {/* Corner sparkles */}
                    <Sparkles className="w-5 h-5 text-[#F59E0B] absolute top-5 left-5 animate-sparkle-twinkle" />
                    <Sparkles className="w-5 h-5 text-[#FF4D7D] absolute top-5 right-5 animate-sparkle-twinkle" />

                    <div className="w-12 h-12 rounded-full bg-[#FFF3B0] border-2 border-[#3B2322] shadow-[0_3px_0_#3B2322] flex items-center justify-center text-[#D97706] mb-2 animate-trophy-glow">
                      <Crown className="w-7 h-7 fill-[#FFB703]" />
                    </div>
                    <div className="mb-2 px-3 py-1 rounded-xl bg-[#FFF3B0] border border-[#F59E0B]/40 text-xs font-extrabold text-[#92400E]">
                      🎉 {hasTieAtTop ? 'Co-Champion!' : 'Kitchen Legend!'}
                    </div>
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#D97706] mb-2">
                      <Trophy className="w-4 h-4" />
                      <span>1st Place · Gold Champion</span>
                    </div>
                    <div
                      className="p-2 rounded-[2rem] border-[3px] border-[#3B2322] shadow-[0_4px_0_#3B2322] mt-4 mb-3.5"
                      style={{ backgroundColor: CHEF_MAP[first.chefId]?.themeBg }}
                    >
                      <ChefAvatar
                        chefId={first.chefId}
                        size="xl"
                        celebration="winner"
                        cosmetics={
                          first.cosmetics ??
                          playerStatusById.get(first.playerId)?.cosmetics
                        }
                        emote={playerStatusById.get(first.playerId)?.activeEmote}
                      />
                    </div>
                    <h2 className="font-display text-2xl font-extrabold text-[#3B2322]">
                      {first.playerName}
                      {first.playerId === playerId && (
                        <span className="text-[#FF4D7D] ml-1">(You)</span>
                      )}
                    </h2>
                    <p className="text-xs font-bold text-[#765855] mb-3.5">
                      {CHEF_MAP[first.chefId]?.name}
                      {playerStatusById.get(first.playerId)?.connected === false && ' · Offline'}
                    </p>
                    <div className="w-full rounded-2xl bg-[#FFF3B0] border-2 border-[#3B2322] shadow-[0_3px_0_#3B2322] py-3.5 font-extrabold text-3xl text-[#3B2322] mb-3.5">
                      <AnimatedNumber value={first.score} active={showGold} suffix=" pts" />
                    </div>
                    <div className="w-full grid grid-cols-2 gap-2 text-xs font-bold text-[#5D3F3D] pt-1 border-t border-[#3B2322]/10">
                      <div>
                        <span className="block text-[11px] text-[#765855]">Completed Recipes</span>
                        <span className="font-mono-tabular font-extrabold text-[#3B2322]">
                          {first.completedRecipes}/{roomState.totalRounds}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[11px] text-[#765855]">Avg Speed</span>
                        <span className="font-mono-tabular font-extrabold text-[#3B2322]">
                          {first.avgCookTimeSeconds !== null
                            ? `${first.avgCookTimeSeconds.toFixed(1)}s`
                            : '—'}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="hidden md:flex h-16 mx-4 -mt-5 rounded-b-2xl bg-[#FDE68A] border-x-2 border-b-2 border-[#3B2322] items-center justify-center font-display font-extrabold text-sm text-[#92400E]">
                    #1 GOLD CROWN
                  </div>
                </div>
              )}

              {/* 3rd Place — Bronze */}
              {third && (
                <div
                  className={`order-3 transition-all duration-300 ${
                    showBronze ? 'animate-podium-rise opacity-100' : 'opacity-0 translate-y-6 pointer-events-none'
                  }`}
                >
                  <div className="rounded-3xl bg-white game-card p-6 text-center flex flex-col items-center relative">
                    <div className="mb-2 px-3 py-1 rounded-xl bg-[#FFEDD5] border border-[#FDBA74] text-xs font-extrabold text-[#9A3412]">
                      😅 Did someone hide the spatula?!
                    </div>
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#C2410C] mb-2">
                      <ChefHat className="w-4 h-4" />
                      <span>
                        {third.rank === 1
                          ? '3-Way Tie!'
                          : third.rank === 2
                            ? 'Tied 2nd · Bronze Slot'
                            : '3rd Place · Bronze'}
                      </span>
                    </div>
                    <div
                      className="p-1.5 rounded-3xl border-2 border-[#3B2322] mt-4 mb-3"
                      style={{ backgroundColor: CHEF_MAP[third.chefId]?.themeBg }}
                    >
                      <ChefAvatar
                        chefId={third.chefId}
                        size="lg"
                        celebration={third.rank === 1 ? 'winner' : 'consolation'}
                        cosmetics={
                          third.cosmetics ??
                          playerStatusById.get(third.playerId)?.cosmetics
                        }
                        emote={playerStatusById.get(third.playerId)?.activeEmote}
                      />
                    </div>
                    <h2 className="font-display text-xl font-extrabold text-[#3B2322]">
                      {third.playerName}
                      {third.playerId === playerId && (
                        <span className="text-[#FF4D7D] ml-1">(You)</span>
                      )}
                    </h2>
                    <p className="text-xs font-bold text-[#765855] mb-3">
                      {CHEF_MAP[third.chefId]?.name}
                      {playerStatusById.get(third.playerId)?.connected === false && ' · Offline'}
                    </p>
                    <div className="w-full rounded-2xl bg-[#FFE5D4] border-2 border-[#3B2322] py-3 font-extrabold text-2xl text-[#9A3412] mb-3">
                      <AnimatedNumber value={third.score} active={showBronze} suffix=" pts" />
                    </div>
                    <div className="w-full grid grid-cols-2 gap-2 text-xs font-bold text-[#5D3F3D] pt-1 border-t border-[#3B2322]/10">
                      <div>
                        <span className="block text-[11px] text-[#765855]">Recipes</span>
                        <span className="font-mono-tabular font-extrabold text-[#3B2322]">
                          {third.completedRecipes}/{roomState.totalRounds}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[11px] text-[#765855]">Avg Speed</span>
                        <span className="font-mono-tabular font-extrabold text-[#3B2322]">
                          {third.avgCookTimeSeconds !== null
                            ? `${third.avgCookTimeSeconds.toFixed(1)}s`
                            : '—'}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="hidden md:flex h-9 mx-4 -mt-1 rounded-b-2xl bg-[#FED7AA] border-x-2 border-b-2 border-[#3B2322] items-center justify-center font-display font-extrabold text-sm text-[#9A3412]">
                    #3 BRONZE
                  </div>
                </div>
              )}
            </section>

            {/* Celebration Emotes & Match Rewards Summary */}
            <div className="max-w-5xl mx-auto space-y-4">
              <ChefEmoteBar
                cooldownUntil={emoteCooldownUntil}
                onSendEmote={onSendEmote}
                compact
              />

              {showGold && myReward && (
                <section className="rounded-3xl bg-[#FFFDF2] game-card p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 animate-pop-bounce">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#FFF3B0] border-2 border-[#3B2322] font-display font-extrabold text-sm text-[#3B2322]">
                        <Coins className="w-4 h-4 text-[#D97706]" />
                        +{myReward.coinsEarned} Chef Coins Earned!
                      </span>
                      {profile && (
                        <span className="text-xs font-extrabold text-[#765855] font-mono-tabular">
                          Wallet Balance: {profile.coins} Coins
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2 text-xs font-bold text-[#5D3F3D]">
                      <span className="px-2.5 py-1 rounded-xl bg-white border border-[#3B2322]/20">
                        +{myReward.breakdown.participation} · Match Participation
                      </span>
                      <span className="px-2.5 py-1 rounded-xl bg-white border border-[#3B2322]/20">
                        +{myReward.breakdown.placement} · Podium Finish
                      </span>
                      {myReward.breakdown.recipesBonus > 0 && (
                        <span className="px-2.5 py-1 rounded-xl bg-white border border-[#3B2322]/20">
                          +{myReward.breakdown.recipesBonus} · Exact Recipes
                        </span>
                      )}
                      {myReward.breakdown.survivalBonus > 0 && (
                        <span className="px-2.5 py-1 rounded-xl bg-white border border-[#3B2322]/20">
                          +{myReward.breakdown.survivalBonus} · Disaster Survival
                        </span>
                      )}
                    </div>

                    {myReward.newlyUnlockedCosmeticIds.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <span className="text-xs font-extrabold text-[#159A73] flex items-center gap-1">
                          <Sparkles className="w-3.5 h-3.5" />
                          New Wardrobe Unlocks:
                        </span>
                        {myReward.newlyUnlockedCosmeticIds.map((itemId) => {
                          const item = COSMETIC_MAP[itemId];
                          if (!item) return null;
                          const rarity = RARITY_META[item.rarity];
                          return (
                            <span
                              key={itemId}
                              className="px-2.5 py-1 rounded-xl border border-[#3B2322] text-xs font-extrabold"
                              style={{ backgroundColor: rarity.bgHex, color: rarity.textHex }}
                            >
                              {item.name} ({rarity.label})
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenWardrobe(me?.chefId)}
                    className="px-5 py-3 rounded-2xl bg-[#FFF3B0] hover:bg-[#FFE97D] text-[#3B2322] font-display font-extrabold text-sm game-btn flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Shirt className="w-4 h-4 text-[#D97706]" />
                    Open Chef Wardrobe
                  </button>
                </section>
              )}
            </div>
          </>
        )}

        {/* Earned Funny Achievement Awards */}
        {roomState.awards.length > 0 && showGold && (
          <section className="animate-pop-bounce">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <Award className="w-5 h-5 text-[#FF4D7D]" />
                <h2 className="font-display text-2xl font-extrabold text-[#3B2322]">
                  Kitchen Achievement Awards
                </h2>
              </div>
              <span className="text-xs font-bold text-[#765855]">
                Earned strictly from match telemetry · {roomState.awards.length} unlocked
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {roomState.awards.map((award) => {
                const meta = AWARD_META[award.id] ?? {
                  icon: <Sparkles className="w-4 h-4 text-[#D6336C]" />,
                  bg: '#FFF8EE',
                  accent: '#D6336C',
                };
                return (
                  <div
                    key={award.id}
                    className="rounded-3xl bg-white game-card p-5 flex items-start gap-4"
                  >
                    <ChefAvatar
                      chefId={award.winnerChefId}
                      size="md"
                      cosmetics={
                        award.winnerCosmetics ??
                        playerStatusById.get(award.winnerPlayerId)?.cosmetics
                      }
                    />
                    <div className="min-w-0 flex-1">
                      <div
                        className="flex items-center gap-1.5 text-xs font-extrabold mb-0.5"
                        style={{ color: meta.accent }}
                      >
                        {meta.icon}
                        <span>{award.metricLabel}</span>
                      </div>
                      <h3 className="font-display text-lg font-extrabold text-[#3B2322]">
                        {award.title}
                      </h3>
                      <p className="text-xs font-extrabold text-[#3B2322] mb-1">
                        {award.winnerName}
                        {award.winnerPlayerId === playerId && (
                          <span className="text-[#FF4D7D] ml-1">(You)</span>
                        )}
                      </p>
                      <p className="text-xs text-[#765855] leading-relaxed">
                        {award.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Server-Generated Match Highlights */}
        {roomState.matchHighlights.length > 0 && showGold && (
          <section className="rounded-3xl bg-white game-card p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[#7C4DFF]" />
                <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#3B2322]">
                  Match Highlights
                </h2>
              </div>
              <button
                type="button"
                onClick={handleCopyHighlights}
                className="px-3.5 py-2 rounded-xl bg-[#FFF3B0] hover:bg-[#FFE97D] text-xs font-extrabold game-btn inline-flex items-center gap-1.5 cursor-pointer"
              >
                {copiedHighlights ? <Check className="w-3.5 h-3.5 text-[#159A73]" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedHighlights ? 'Highlights Copied!' : 'Copy Highlights'}
              </button>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {roomState.matchHighlights.map((h) => (
                <div
                  key={h.id}
                  className="rounded-2xl border-2 border-[#3B2322]/20 p-3.5 space-y-1"
                  style={{ backgroundColor: h.bgHex }}
                >
                  <div className="flex items-center justify-between text-[11px] font-extrabold">
                    <span style={{ color: h.accentHex }}>{h.badgeText}</span>
                    <span className="text-[#765855]">R{h.roundNumber}</span>
                  </div>
                  <p className="font-display font-extrabold text-sm text-[#3B2322]">{h.title}</p>
                  <p className="text-xs font-semibold text-[#5D3F3D]">{h.description}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Round-by-Round Scoreboard & Match Statistics */}
        {showGold && (
          <section
            ref={statsSectionRef}
            className="rounded-3xl bg-white game-card p-5 sm:p-6 space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Trophy className="w-5 h-5 text-[#D97706]" />
                <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#3B2322]">
                  {statsTab === 'rounds' ? 'Round-by-Round Scoreboard' : 'Full Match Statistics'}
                </h2>
              </div>

              <div className="flex items-center gap-1 p-1 bg-[#FFF3EB] rounded-xl border border-[#3B2322]/15">
                <button
                  type="button"
                  onClick={() => setStatsTab('rounds')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                    statsTab === 'rounds'
                      ? 'bg-[#3B2322] text-white'
                      : 'text-[#5D3F3D] hover:text-[#3B2322]'
                  }`}
                >
                  5-Round Breakdown
                </button>
                <button
                  type="button"
                  onClick={() => setStatsTab('players')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                    statsTab === 'players'
                      ? 'bg-[#3B2322] text-white'
                      : 'text-[#5D3F3D] hover:text-[#3B2322]'
                  }`}
                >
                  Chef Metrics
                </button>
              </div>
            </div>

            {statsTab === 'rounds' ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm min-w-[640px]">
                  <thead>
                    <tr className="border-b-2 border-[#3B2322]/15 text-xs font-extrabold text-[#765855]">
                      <th className="py-2.5 pr-4">Round & Recipe</th>
                      <th className="py-2.5 pr-4">Kitchen Disaster</th>
                      {rankings.map((r) => (
                        <th key={r.playerId} className="py-2.5 px-3 text-right">
                          {r.playerName}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F2DFD3]">
                    {roomState.roundHistory.map((round) => (
                      <tr key={round.roundNumber}>
                        <td className="py-3 pr-4 font-bold text-[#3B2322]">
                          {round.roundNumber}. {round.recipeName}
                        </td>
                        <td className="py-3 pr-4 text-xs font-semibold text-[#765855]">
                          {round.disasterTitle ?? 'Calm Kitchen'}
                        </td>
                        {rankings.map((r) => {
                          const entry = round.scores.find((s) => s.playerId === r.playerId);
                          return (
                            <td key={r.playerId} className="py-3 px-3 text-right align-top">
                              <span className="font-mono-tabular font-extrabold text-[#3B2322]">
                                +<AnimatedNumber value={entry?.roundPoints ?? 0} active={showGold} />
                              </span>
                              <span className="block text-[11px] font-semibold text-[#765855]">
                                {entry
                                  ? `${entry.matchedRequired}/${entry.totalRequired} ing · +${entry.speedBonus} spd · ${
                                      entry.disasterDelta >= 0 ? `+${entry.disasterDelta}` : entry.disasterDelta
                                    } chaos${entry.bonusMatched ? ' · ★ Bonus' : ''}`
                                  : '—'}
                              </span>
                            </td>
                          );
                        })}
                      </tr>
                    ))}

                    {/* Totals Summary Row */}
                    <tr className="bg-[#FFF8EE] font-extrabold border-t-2 border-[#3B2322]/20">
                      <td className="py-3.5 pr-4 font-display text-[#3B2322]" colSpan={2}>
                        Final Match Totals (Accuracy / Speed / Bonus / Disaster / Creative)
                      </td>
                      {rankings.map((r) => (
                        <td key={r.playerId} className="py-3.5 px-3 text-right">
                          <span className="text-lg font-mono-tabular text-[#D6336C]">
                            <AnimatedNumber value={r.score} active={showGold} suffix=" pts" />
                          </span>
                          <span className="block text-[11px] font-semibold text-[#5D3F3D] font-mono-tabular">
                            {r.accuracyPct}% acc · +{r.totalSpeedBonus} spd · {r.bonusIngredientsCount}★ ·{' '}
                            {r.totalDisasterDelta >= 0
                              ? `+${r.totalDisasterDelta}`
                              : r.totalDisasterDelta}{' '}
                            chaos · +{r.totalCookingBonus} prep
                          </span>
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {rankings.map((r) => (
                  <div
                    key={r.playerId}
                    className="rounded-2xl bg-[#FFFDF9] border-2 border-[#3B2322]/20 p-4 space-y-3"
                  >
                    <div className="flex items-center gap-3">
                      <ChefAvatar
                        chefId={r.chefId}
                        size="sm"
                        cosmetics={
                          r.cosmetics ?? playerStatusById.get(r.playerId)?.cosmetics
                        }
                        emote={playerStatusById.get(r.playerId)?.activeEmote}
                      />
                      <div className="min-w-0">
                        <p className="font-display font-extrabold text-base text-[#3B2322] truncate">
                          #{r.rank} {r.playerName}
                        </p>
                        <p className="text-xs font-mono-tabular font-bold text-[#D6336C]">
                          <AnimatedNumber value={r.score} active={showGold} suffix=" total pts" />
                        </p>
                      </div>
                    </div>

                    <div className="space-y-1.5 text-xs border-t border-[#3B2322]/10 pt-2.5">
                      <div className="flex justify-between">
                        <span className="text-[#765855] font-semibold">Completed Recipes</span>
                        <span className="font-mono-tabular font-extrabold text-[#3B2322]">
                          {r.completedRecipes} / {roomState.totalRounds}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#765855] font-semibold">Ingredient Accuracy</span>
                        <span className="font-mono-tabular font-extrabold text-[#3B2322]">
                          {r.accuracyPct}%
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#765855] font-semibold">Avg Cooking Speed</span>
                        <span className="font-mono-tabular font-extrabold text-[#3B2322]">
                          {r.avgCookTimeSeconds !== null
                            ? `${r.avgCookTimeSeconds.toFixed(1)}s`
                            : 'No submits'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#765855] font-semibold">Speed Bonus Total</span>
                        <span className="font-mono-tabular font-extrabold text-[#0284C7]">
                          +{r.totalSpeedBonus} pts
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#765855] font-semibold">Creative Prep Bonus</span>
                        <span className="font-mono-tabular font-extrabold text-[#D6336C]">
                          +{r.totalCookingBonus} pts
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#765855] font-semibold">Bonus Ingredients</span>
                        <span className="font-mono-tabular font-extrabold text-[#159A73]">
                          {r.bonusIngredientsCount} matched
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#765855] font-semibold">Disaster Performance</span>
                        <span
                          className={`font-mono-tabular font-extrabold ${
                            r.totalDisasterDelta >= 0 ? 'text-[#159A73]' : 'text-[#EA580C]'
                          }`}
                        >
                          {r.totalDisasterDelta >= 0
                            ? `+${r.totalDisasterDelta}`
                            : r.totalDisasterDelta}{' '}
                          pts
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Post-Game Actions Bar */}
        <section className="rounded-3xl bg-[#FFD6E0] game-card p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div>
            <h2 className="font-display text-2xl font-extrabold text-[#3B2322] mb-1">
              Ready for Round Two?
            </h2>
            <p className="text-sm font-semibold text-[#5D3F3D] flex items-center gap-2">
              <Clock className="w-4 h-4 shrink-0" />
              <span>
                {rematchCount} / {roomState.players.length} chefs voted to play again.
                {roomState.players.some((p) => !p.connected) &&
                  ' Waiting on disconnected chef or rejoin.'}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleCopyRoomCode}
              className="px-4 py-3.5 rounded-2xl bg-white hover:bg-[#FFF3B0] text-[#3B2322] font-display font-extrabold text-sm game-btn flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
            >
              {copiedCode ? <Check className="w-4 h-4 text-[#159A73]" /> : <Copy className="w-4 h-4" />}
              {copiedCode ? `Copied ${roomState.roomCode}!` : `Copy Room Code (${roomState.roomCode})`}
            </button>

            <button
              type="button"
              onClick={handleViewStatistics}
              className="px-4 py-3.5 rounded-2xl bg-white hover:bg-[#EAE0FF] text-[#3B2322] font-display font-extrabold text-sm game-btn flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
            >
              <BarChart3 className="w-4 h-4" />
              View Match Statistics
            </button>

            <button
              type="button"
              onClick={onOpenLeaderboard}
              className="px-4 py-3.5 rounded-2xl bg-[#EAE0FF] hover:bg-[#DDD0FF] text-[#4C1D95] font-display font-extrabold text-sm game-btn flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Trophy className="w-4 h-4" />
              Global Leaderboards
            </button>

            <button
              type="button"
              onClick={onReturnHome}
              className="px-5 py-3.5 rounded-2xl bg-white hover:bg-[#FFF8EE] text-[#3B2322] font-display font-extrabold text-sm game-btn flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Home className="w-4 h-4" />
              Return to Homepage
            </button>

            <button
              type="button"
              onClick={onRequestRematch}
              className={`px-6 py-3.5 rounded-2xl font-display font-extrabold text-sm game-btn flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
                me?.rematchReady
                  ? 'bg-[#CFF5E7] text-[#0E6B4F]'
                  : 'bg-[#FF4D7D] hover:bg-[#FF3369] text-white'
              }`}
            >
              {me?.rematchReady ? (
                <>
                  <Check className="w-4 h-4" />
                  Rematch Ready ({rematchCount}/{roomState.players.length})
                </>
              ) : (
                <>
                  <RotateCcw className="w-4 h-4" />
                  Play Again ({rematchCount}/{roomState.players.length})
                </>
              )}
            </button>
          </div>
        </section>
      </main>
    </div>
  );
};
