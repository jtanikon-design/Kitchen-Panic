import React, { useState } from 'react';
import {
  Check,
  Clock,
  Copy,
  Eye,
  Flame,
  LogOut,
  Radio,
  Sparkles,
  Trophy,
} from 'lucide-react';
import {
  INGREDIENT_MAP,
  SPECTATOR_REACTIONS,
} from '../../shared/catalog.ts';
import type { PublicRoomState, SpectatorReactionId } from '../../shared/types.ts';
import { ChefAvatar } from '../components/ChefAvatar.tsx';
import { SoundControl } from '../components/SoundControl.tsx';
import { useI18n } from '../i18n/index.tsx';
import { soundEngine } from '../utils/soundEngine.ts';

interface SpectatorPageProps {
  roomState: PublicRoomState;
  secondsLeft: number;
  spectatorId: string;
  onSendReaction: (reactionId: SpectatorReactionId) => void;
  onLeaveSpectator: () => void;
}

export const SpectatorPage: React.FC<SpectatorPageProps> = ({
  roomState,
  secondsLeft,
  onSendReaction,
  onLeaveSpectator,
}) => {
  const { t, translateIngredient, translateRecipe, translateDisaster } = useI18n();
  const [copiedSummary, setCopiedSummary] = useState(false);

  const recipe = roomState.currentRecipe;
  const recipeText = recipe ? translateRecipe(recipe) : null;
  const disaster = roomState.activeDisaster;
  const disasterText = disaster
    ? translateDisaster(disaster.id, disaster.title, disaster.subtitle, disaster.actionLabel)
    : null;

  const handleCopyHighlights = () => {
    const top = roomState.finalRankings[0];
    const lines = [
      `Kitchen Panic Match Highlights (Room ${roomState.roomCode})`,
      top ? `Winner: ${top.playerName} (${top.score} pts)` : '',
      ...roomState.matchHighlights.map((h) => `• R${h.roundNumber} [${h.badgeText}] ${h.title}: ${h.description}`),
    ].filter(Boolean);
    navigator.clipboard?.writeText(lines.join('\n'));
    setCopiedSummary(true);
    setTimeout(() => setCopiedSummary(false), 2000);
  };

  return (
    <div className="min-h-screen bg-kitchen-paper flex flex-col pt-safe pb-safe">
      {/* Broadcast Top Bar */}
      <header className="px-4 py-3 border-b-[2.5px] border-[#3B2322] bg-[#FFFDF9] flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="px-3 py-1.5 rounded-xl bg-[#FF4D7D] text-white font-display font-extrabold text-xs flex items-center gap-1.5 border-2 border-[#3B2322]">
            <Radio className="w-3.5 h-3.5 animate-pulse" />
            {t('spectator.badge')}
          </span>
          <span className="px-3 py-1.5 rounded-xl bg-[#FFF3B0] border-2 border-[#3B2322] font-mono-tabular font-extrabold text-xs">
            Room {roomState.roomCode}
          </span>
          <span className="px-3 py-1.5 rounded-xl bg-[#EAE0FF] border-2 border-[#3B2322] font-extrabold text-xs flex items-center gap-1">
            <Eye className="w-3.5 h-3.5 text-[#7C4DFF]" />
            {roomState.spectatorCount} {t('game.spectatorsWatching')}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <SoundControl compact />
          <button
            type="button"
            onClick={onLeaveSpectator}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-[#FFE3E6] text-[#3B2322] font-display font-extrabold text-xs game-btn flex items-center gap-1.5 cursor-pointer min-h-[40px]"
          >
            <LogOut className="w-3.5 h-3.5" /> {t('spectator.leave')}
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto w-full p-4 sm:p-6 space-y-5 flex-1">
        {/* Live Match Banner */}
        <div className="rounded-3xl bg-white game-card p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-extrabold text-[#7C4DFF]">
              {roomState.phase} · {t('game.round')} {roomState.roundNumber} {t('game.of')}{' '}
              {roomState.totalRounds}
            </p>
            <h1 className="font-display text-2xl font-extrabold text-[#3B2322] mt-0.5">
              {recipeText ? recipeText.name : 'Waiting in Party Kitchen Lobby'}
            </h1>
            {recipeText && (
              <p className="text-xs font-bold text-[#765855] mt-0.5">{recipeText.tagline}</p>
            )}
          </div>

          <div className="px-4 py-2.5 rounded-2xl bg-[#FFF3B0] border-2 border-[#3B2322] font-mono-tabular font-extrabold text-xl flex items-center gap-2">
            <Clock className="w-5 h-5 text-[#D97706]" />
            {secondsLeft}s
          </div>
        </div>

        {/* Active Disaster Broadcast Alert */}
        {disaster && !roomState.disasterEnded && disasterText && (
          <div className="rounded-2xl bg-[#FFE3E6] border-[2.5px] border-[#E11D48] p-4 flex items-center justify-between gap-3 animate-disaster-banner">
            <div className="flex items-center gap-3">
              <Flame className="w-6 h-6 text-[#E11D48]" />
              <div>
                <p className="font-display font-extrabold text-base text-[#9F1239]">
                  {disasterText.title}
                </p>
                <p className="text-xs font-bold text-[#9F1239]">{disasterText.subtitle}</p>
              </div>
            </div>
            <span className="px-3 py-1 rounded-xl bg-white border border-[#E11D48] text-xs font-extrabold text-[#E11D48]">
              LIVE CHAOS
            </span>
          </div>
        )}

        {/* Floating Crowd Reactions */}
        {roomState.spectatorReactions.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {roomState.spectatorReactions.slice(-6).map((rx) => (
              <span
                key={rx.id}
                className="px-3 py-1.5 rounded-full border-2 border-[#3B2322] text-xs font-extrabold animate-pop-bounce"
                style={{ backgroundColor: rx.bgHex, color: rx.accentHex }}
              >
                {rx.emoji} <strong>{rx.spectatorName}:</strong> {rx.text}
              </span>
            ))}
          </div>
        )}

        {/* 3 Chef Stations */}
        <div className="grid md:grid-cols-3 gap-4">
          {roomState.players.map((p) => (
            <div
              key={p.id}
              className="rounded-3xl bg-white game-card p-4 space-y-3 flex flex-col justify-between"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <ChefAvatar
                    chefId={p.chefId}
                    size="sm"
                    mood={p.chefMood}
                    cosmetics={p.cosmetics}
                    emote={p.activeEmote}
                  />
                  <div>
                    <h2 className="font-display font-extrabold text-base text-[#3B2322]">
                      {p.name}
                    </h2>
                    <p className="text-[11px] font-bold text-[#765855]">
                      {p.submitted ? '✓ Dish Served!' : `${p.cookingProgress}% Prepped`}
                    </p>
                  </div>
                </div>

                <span className="px-3 py-1 rounded-xl bg-[#FFF3B0] border-2 border-[#3B2322] font-mono-tabular font-extrabold text-sm">
                  {p.score} pts
                </span>
              </div>

              <div className="h-2.5 rounded-full bg-[#F1E6DC] overflow-hidden border border-[#3B2322]/20">
                <div
                  className="h-full bg-[#159A73] transition-all"
                  style={{ width: `${p.cookingProgress}%` }}
                />
              </div>

              {/* Bowl Display respecting private bowl guarantee */}
              <div className="rounded-2xl bg-[#FFF8EE] border border-[#E5CFC2] p-3 text-xs font-bold text-[#765855]">
                {p.bowlPrivate ? (
                  <span>🔒 {t('spectator.privateBowl')} ({p.bowlCount} items)</span>
                ) : p.bowl.length === 0 ? (
                  <span>Empty bowl</span>
                ) : (
                  <div className="flex flex-wrap gap-1">
                    {p.bowl.map((ingId, idx) => (
                      <span
                        key={`${ingId}_${idx}`}
                        className="px-2 py-0.5 rounded-md bg-white border border-[#3B2322]/20 text-[11px] font-extrabold text-[#3B2322]"
                      >
                        {translateIngredient(ingId, INGREDIENT_MAP[ingId]?.name ?? ingId)}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Crowd Reaction Bar */}
        <div className="rounded-3xl bg-white game-card p-4 space-y-2.5">
          <p className="text-xs font-extrabold text-[#765855]">{t('spectator.reactTitle')}</p>
          <div className="flex flex-wrap gap-2">
            {SPECTATOR_REACTIONS.map((rx) => (
              <button
                key={rx.id}
                type="button"
                onClick={() => {
                  soundEngine.playPop();
                  onSendReaction(rx.id);
                }}
                className="px-3.5 py-2 rounded-xl border-2 border-[#3B2322] font-display font-extrabold text-xs game-btn cursor-pointer min-h-[44px]"
                style={{ backgroundColor: rx.bgHex, color: rx.accentHex }}
              >
                {rx.emoji} {rx.text}
              </button>
            ))}
          </div>
        </div>

        {/* Highlights Feed & Podium Summary */}
        {roomState.matchHighlights.length > 0 && (
          <div className="rounded-3xl bg-white game-card p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-extrabold text-[#3B2322] flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[#FF4D7D]" /> {t('results.highlightsTitle')}
              </h2>
              <button
                type="button"
                onClick={handleCopyHighlights}
                className="px-3.5 py-2 rounded-xl bg-[#FFF3B0] text-xs font-extrabold game-btn flex items-center gap-1.5 cursor-pointer min-h-[40px]"
              >
                {copiedSummary ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedSummary ? 'Copied!' : t('results.shareHighlights')}
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-2.5">
              {roomState.matchHighlights.map((h) => (
                <div
                  key={h.id}
                  className="rounded-2xl border-2 border-[#3B2322]/30 p-3 flex items-start gap-2.5"
                  style={{ backgroundColor: h.bgHex }}
                >
                  <Trophy className="w-4 h-4 shrink-0 mt-0.5" style={{ color: h.accentHex }} />
                  <div>
                    <p className="text-[11px] font-extrabold" style={{ color: h.accentHex }}>
                      Round {h.roundNumber} · {h.badgeText}
                    </p>
                    <p className="font-display font-extrabold text-sm text-[#3B2322]">{h.title}</p>
                    <p className="text-xs font-bold text-[#5D3F3D]">{h.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
