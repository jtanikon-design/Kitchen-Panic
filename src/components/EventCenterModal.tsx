import React, { useEffect } from 'react';
import { Calendar, Flame, Play, Sparkles, X } from 'lucide-react';
import {
  COSMETIC_MAP,
  SEASONAL_EVENTS,
  SEASONAL_RECIPES,
  SPECIAL_GAME_MODES,
} from '../../shared/catalog.ts';
import type {
  AnnouncementBanner,
  RoomGameConfig,
  SeasonalEventMeta,
  SpecialGameModeId,
} from '../../shared/types.ts';
import { soundEngine } from '../utils/soundEngine.ts';

interface SeasonalStatusPayload {
  activeEvent: SeasonalEventMeta | null;
  activeEndsAt: number | null;
  upcomingEvents: Array<{ event: SeasonalEventMeta; startsAt: number; endsAt: number }>;
  announcements: AnnouncementBanner[];
  serverNow: number;
}

interface EventCenterModalProps {
  open: boolean;
  onClose: () => void;
  seasonalStatus: SeasonalStatusPayload | null;
  onFetchSeasonalStatus: () => void;
  onQuickStartMode: (mode: SpecialGameModeId, partialConfig?: Partial<RoomGameConfig>) => void;
  canQuickStart: boolean;
}

export const EventCenterModal: React.FC<EventCenterModalProps> = ({
  open,
  onClose,
  seasonalStatus,
  onFetchSeasonalStatus,
  onQuickStartMode,
  canQuickStart,
}) => {
  useEffect(() => {
    if (open) {
      onFetchSeasonalStatus();
    }
  }, [open, onFetchSeasonalStatus]);

  if (!open) return null;

  const active = seasonalStatus?.activeEvent ?? null;
  const eventRecipes = active
    ? SEASONAL_RECIPES.filter((r) => r.seasonalEventId === active.id)
    : [];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Seasonal Events & Special Game Modes"
      className="fixed inset-0 z-50 bg-[#3B2322]/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
    >
      <div className="w-full max-w-5xl rounded-[2rem] bg-[#FFF8EE] border-[3px] border-[#3B2322] shadow-[0_10px_0_rgba(59,35,34,0.25)] overflow-hidden my-auto max-h-[94vh] flex flex-col">
        <div className="bg-[#FFD6E0] border-b-[2.5px] border-[#3B2322] px-5 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white border-2 border-[#3B2322] flex items-center justify-center text-[#FF4D7D]">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#3B2322]">
                Seasonal Kitchens &amp; Special Modes
              </h2>
              <p className="text-xs font-bold text-[#765855]">
                Server-scheduled seasonal celebrations + 6 chaotic ways to play!
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Events & Modes"
            className="w-11 h-11 rounded-xl bg-white hover:bg-[#FFE3E6] game-btn flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Active Seasonal Spotlight */}
          {active ? (
            <div
              className="rounded-3xl border-[2.5px] border-[#3B2322] p-5 space-y-3"
              style={{ backgroundColor: active.bannerBgHex }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="px-2.5 py-1 rounded-lg bg-white border border-[#3B2322] text-[11px] font-extrabold">
                    {active.badgeEmoji} LIVE SEASONAL EVENT
                  </span>
                  <h3 className="font-display text-2xl font-extrabold text-[#3B2322] mt-2">
                    {active.name}
                  </h3>
                  <p className="text-xs font-bold text-[#5D3F3D]">{active.subtitle}</p>
                </div>
                {seasonalStatus?.activeEndsAt && (
                  <div className="px-3 py-2 rounded-xl bg-white border-2 border-[#3B2322] text-xs font-extrabold">
                    Ends {new Date(seasonalStatus.activeEndsAt).toLocaleDateString()} UTC
                  </div>
                )}
              </div>

              <div className="grid sm:grid-cols-2 gap-3 pt-1">
                <div className="rounded-2xl bg-white/90 border border-[#3B2322]/25 p-3">
                  <p className="text-[11px] font-extrabold text-[#765855] mb-1">
                    Limited Seasonal Dishes
                  </p>
                  <ul className="text-xs font-extrabold space-y-1">
                    {eventRecipes.map((r) => (
                      <li key={r.id}>• {r.name}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-2xl bg-white/90 border border-[#3B2322]/25 p-3">
                  <p className="text-[11px] font-extrabold text-[#765855] mb-1">
                    Event Wardrobe Exclusives
                  </p>
                  <ul className="text-xs font-extrabold space-y-1">
                    {active.cosmeticIds.map((cid) => (
                      <li key={cid}>• {COSMETIC_MAP[cid]?.name ?? cid}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-3xl bg-white game-card p-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display font-extrabold text-base text-[#3B2322]">
                  Year-Round Kitchen Calendar
                </h3>
                <p className="text-xs font-bold text-[#765855]">
                  No seasonal festival active today — check upcoming UTC dates below!
                </p>
              </div>
              <Calendar className="w-6 h-6 text-[#7C4DFF]" />
            </div>
          )}

          {/* Special Game Modes */}
          <div className="space-y-3">
            <h3 className="font-display font-extrabold text-lg text-[#3B2322] flex items-center gap-2">
              <Flame className="w-5 h-5 text-[#FF4D7D]" /> Special Game Modes
            </h3>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {SPECIAL_GAME_MODES.map((m) => (
                <div
                  key={m.id}
                  className="rounded-2xl border-2 border-[#3B2322] p-4 flex flex-col justify-between gap-3"
                  style={{ backgroundColor: m.bgHex }}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xl">{m.badgeEmoji}</span>
                      <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-white border border-[#3B2322]/25">
                        {m.cookingSeconds}s · {m.id === 'standard' ? 'Ranked' : 'Unranked'}
                      </span>
                    </div>
                    <h4 className="font-display font-extrabold text-base text-[#3B2322] mt-2">
                      {m.name}
                    </h4>
                    <p className="text-xs font-bold text-[#5D3F3D] mt-1">{m.shortDesc}</p>
                  </div>
                  {canQuickStart && (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playPop();
                        onQuickStartMode(m.id, {
                          mode: m.id,
                          cookingSeconds: m.cookingSeconds as 15 | 30 | 45 | 60,
                          teamScoring: m.teamScoring,
                          mysteryIngredients: m.mysteryRecipe,
                          chaosLevel: m.id === 'chaos' ? 'maximum' : m.id === 'relaxed' ? 'off' : 'normal',
                        });
                        onClose();
                      }}
                      className="w-full py-2 rounded-xl bg-white hover:bg-[#FFF3B0] text-[#3B2322] font-display font-extrabold text-xs game-btn flex items-center justify-center gap-1.5 cursor-pointer min-h-[44px]"
                    >
                      <Play className="w-3.5 h-3.5" /> Play {m.name}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Annual Seasonal Calendar */}
          <div className="space-y-2.5">
            <h3 className="font-display font-extrabold text-base text-[#3B2322]">
              Annual Seasonal Schedule (UTC)
            </h3>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {SEASONAL_EVENTS.map((ev) => (
                <div
                  key={ev.id}
                  className="rounded-2xl bg-white border-2 border-[#E5CFC2] px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs font-bold"
                >
                  <span>
                    {ev.badgeEmoji} <strong className="text-[#3B2322]">{ev.name}</strong>
                  </span>
                  <span className="font-mono-tabular text-[11px] text-[#765855]">
                    {ev.startMonthDay} → {ev.endMonthDay}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
