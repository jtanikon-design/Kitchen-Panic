import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Check,
  ChefHat,
  Clock,
  Eye,
  Flame,
  Lightbulb,
  Lock,
  LogOut,
  RotateCcw,
  RotateCw,
  Scissors,
  Search,
  Sparkles,
  Trash2,
  Utensils,
  X,
} from 'lucide-react';
import {
  CHEF_MAP,
  COOKING_ACTIONS,
  INGREDIENT_MAP,
  INGREDIENTS,
  MAX_BOWL_SIZE,
  SEASONAL_EVENT_MAP,
} from '../../shared/catalog.ts';
import type {
  ChefEmoteId,
  CookingActionType,
  DisasterChallengeState,
  IngredientCategory,
  KitchenDisaster,
  PublicRoomState,
} from '../../shared/types.ts';
import { ChefAvatar } from '../components/ChefAvatar.tsx';
import { ChefEmoteBar } from '../components/ChefEmoteBar.tsx';
import {
  ChoppingMiniGame,
  CookingActionSubmitPayload,
  FryingMiniGame,
  MixingMiniGame,
  PlatingMiniGame,
} from '../components/CookingMiniGames.tsx';
import {
  DisasterActionSubmitPayload,
  DisasterMiniGameStage,
} from '../components/DisasterMiniGames.tsx';
import {
  DisasterIllustration,
  DishIllustration,
  IngredientIllustration,
} from '../components/FoodIllustrations.tsx';
import { KitchenBuddyToast } from '../components/KitchenBuddyToast.tsx';
import { SoundControl } from '../components/SoundControl.tsx';
import { useI18n } from '../i18n/index.tsx';
import { soundEngine } from '../utils/soundEngine.ts';

interface GameplayPageProps {
  roomState: PublicRoomState;
  playerId: string | null;
  secondsLeft: number;
  disasterSecondsLeft: number;
  emoteCooldownUntil: number;
  hintsEnabled: boolean;
  colorBlindMode: boolean;
  onToggleHints: () => void;
  onSendEmote: (emoteId: ChefEmoteId) => void;
  errorMsg: string | null;
  onClearError: () => void;
  lastDisasterBanner: {
    disaster: KitchenDisaster;
    disasterEndsAt: number;
    disasterChallenge: DisasterChallengeState | null;
    knockedIngredientId: string | null;
    timestamp: number;
  } | null;
  onSelectIngredient: (ingredientId: string) => void;
  onRemoveIngredient: (ingredientId: string) => void;
  onClearBowl: () => void;
  onPerformCookingAction: (input: CookingActionSubmitPayload) => void;
  onPerformDisasterAction: (input: DisasterActionSubmitPayload) => void;
  onClearDisaster: () => void;
  onSubmitDish: () => void;
  onLeaveRoom: () => void;
}

const CATEGORY_TABS: Array<{ id: 'all' | IngredientCategory; label: string }> = [
  { id: 'all', label: 'All Basket' },
  { id: 'bases', label: 'Bases & Breads' },
  { id: 'produce', label: 'Produce & Fruit' },
  { id: 'dairy', label: 'Dairy & Cold' },
  { id: 'spices', label: 'Spices & Sauces' },
  { id: 'sweets', label: 'Sweets & Drinks' },
];

const STATION_THEMES = [
  { label: 'Station 1', bg: '#FFF0F4', border: '#FF9BB6', accent: '#FF4D7D' },
  { label: 'Station 2', bg: '#EEFCF6', border: '#7CE0BE', accent: '#159A73' },
  { label: 'Station 3', bg: '#F4EEFF', border: '#BCA3FF', accent: '#7C4DFF' },
];

const ACTION_ICONS: Record<CookingActionType, React.ReactNode> = {
  chop: <Scissors className="w-3.5 h-3.5" />,
  mix: <RotateCw className="w-3.5 h-3.5" />,
  fry: <Flame className="w-3.5 h-3.5" />,
  plate: <Utensils className="w-3.5 h-3.5" />,
};

export const GameplayPage: React.FC<GameplayPageProps> = ({
  roomState,
  playerId,
  secondsLeft,
  disasterSecondsLeft,
  emoteCooldownUntil,
  hintsEnabled,
  colorBlindMode,
  onToggleHints,
  onSendEmote,
  errorMsg,
  onClearError,
  lastDisasterBanner,
  onSelectIngredient,
  onRemoveIngredient,
  onClearBowl,
  onPerformCookingAction,
  onPerformDisasterAction,
  onSubmitDish,
  onLeaveRoom,
}) => {
  const { translateIngredient, translateRecipe, translateDisaster, translateCookingAction } =
    useI18n();
  const [category, setCategory] = useState<'all' | IngredientCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [pointerPos, setPointerPos] = useState({ x: 50, y: 50 });
  const [activeStation, setActiveStation] = useState<CookingActionType>('chop');
  const [isShaking, setIsShaking] = useState(false);
  const [floatingScore, setFloatingScore] = useState<{
    key: number;
    text: string;
    positive: boolean;
  } | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  // Drag-and-drop state from Ingredient Basket -> Preparation Counter
  const dropZoneRef = useRef<HTMLDivElement | null>(null);
  const [dragItem, setDragItem] = useState<{
    id: string;
    x: number;
    y: number;
    overCounter: boolean;
  } | null>(null);
  const pendingDragRef = useRef<{
    id: string;
    startX: number;
    startY: number;
    pointerType: string;
    holdTimer: ReturnType<typeof setTimeout> | null;
  } | null>(null);
  const suppressNextClickRef = useRef(false);

  const me = roomState.players.find((p) => p.id === playerId) ?? null;
  const recipe = roomState.currentRecipe;
  const disaster = roomState.activeDisaster;

  const dragItemRef = useRef(dragItem);
  dragItemRef.current = dragItem;
  const meRef = useRef(me);
  meRef.current = me;
  const onSelectIngredientRef = useRef(onSelectIngredient);
  onSelectIngredientRef.current = onSelectIngredient;
  const prevOutcomeRef = useRef<string | null>(null);

  // Trigger screen shake when a major disaster hits
  useEffect(() => {
    if (!disaster || !disaster.majorShake || roomState.disasterEnded) return;
    setIsShaking(true);
    const t = setTimeout(() => setIsShaking(false), 1000);
    return () => clearTimeout(t);
  }, [roomState.roundNumber, disaster?.id, roomState.disasterTriggeredAt, roomState.disasterEnded]);

  // Show floating score popup & sound when player's disaster outcome resolves
  useEffect(() => {
    const outcome = me?.disasterOutcome ?? null;
    const prev = prevOutcomeRef.current;
    prevOutcomeRef.current = outcome;

    if (
      prev === 'pending' &&
      (outcome === 'survived' || outcome === 'failed') &&
      me &&
      me.disasterDelta !== 0
    ) {
      const positive = me.disasterDelta > 0;
      if (positive) {
        soundEngine.playDisasterFix();
      } else {
        soundEngine.playError();
      }
      setFloatingScore({
        key: Date.now(),
        text: positive ? `+${me.disasterDelta} pts!` : `${me.disasterDelta} pts!`,
        positive,
      });
      const t = setTimeout(() => setFloatingScore(null), 2200);
      return () => clearTimeout(t);
    }
  }, [me?.disasterOutcome, me?.disasterDelta, me]);

  // Track stun timer during Butter Slip freeze
  useEffect(() => {
    if (!me?.stunnedUntil || Date.now() >= me.stunnedUntil) return;
    setNowMs(Date.now());
    const id = setInterval(() => {
      const now = Date.now();
      setNowMs(now);
      if (me.stunnedUntil && now >= me.stunnedUntil) {
        clearInterval(id);
      }
    }, 150);
    return () => clearInterval(id);
  }, [me?.stunnedUntil]);

  useEffect(() => {
    setCategory('all');
    setSearchQuery('');
    setActiveStation('chop');
    setFloatingScore(null);
    prevOutcomeRef.current = 'pending';
  }, [roomState.roundNumber]);

  // Auto-advance active station tab when current action finishes
  useEffect(() => {
    if (!me) return;
    const completedSet = new Set(me.completedActions.map((a) => a.action));
    if (completedSet.has(activeStation)) {
      const next = COOKING_ACTIONS.find((a) => !completedSet.has(a.id));
      if (next) {
        const t = setTimeout(() => setActiveStation(next.id), 750);
        return () => clearTimeout(t);
      }
    }
  }, [me?.completedActions, activeStation, me]);

  // Unified pointer drag-and-drop listeners for Ingredient Basket
  useEffect(() => {
    const isOverCounter = (clientX: number, clientY: number) => {
      const el = dropZoneRef.current;
      if (!el) return false;
      const rect = el.getBoundingClientRect();
      return (
        clientX >= rect.left - 12 &&
        clientX <= rect.right + 12 &&
        clientY >= rect.top - 12 &&
        clientY <= rect.bottom + 12
      );
    };

    const handleMove = (e: PointerEvent) => {
      const pending = pendingDragRef.current;
      const activeDrag = dragItemRef.current;
      if (pending && !activeDrag) {
        const dist = Math.hypot(e.clientX - pending.startX, e.clientY - pending.startY);
        if (pending.pointerType === 'mouse' && dist > 7) {
          if (pending.holdTimer) clearTimeout(pending.holdTimer);
          suppressNextClickRef.current = true;
          setDragItem({
            id: pending.id,
            x: e.clientX,
            y: e.clientY,
            overCounter: isOverCounter(e.clientX, e.clientY),
          });
        } else if (pending.pointerType !== 'mouse' && dist > 10) {
          // User is scrolling the basket on touch -> cancel touch-hold drag
          if (pending.holdTimer) clearTimeout(pending.holdTimer);
          pendingDragRef.current = null;
        }
        return;
      }

      if (activeDrag) {
        setDragItem((prev) =>
          prev
            ? {
                ...prev,
                x: e.clientX,
                y: e.clientY,
                overCounter: isOverCounter(e.clientX, e.clientY),
              }
            : null
        );
      }
    };

    const handleUp = (e: PointerEvent) => {
      if (pendingDragRef.current?.holdTimer) {
        clearTimeout(pendingDragRef.current.holdTimer);
      }
      pendingDragRef.current = null;

      const activeDrag = dragItemRef.current;
      if (activeDrag) {
        const droppedOnCounter = isOverCounter(e.clientX, e.clientY);
        const itemId = activeDrag.id;
        const currentMe = meRef.current;
        setDragItem(null);
        if (
          droppedOnCounter &&
          currentMe &&
          !currentMe.submitted &&
          !currentMe.bowl.includes(itemId)
        ) {
          onSelectIngredientRef.current(itemId);
        }
        setTimeout(() => {
          suppressNextClickRef.current = false;
        }, 60);
      }
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, []);

  const filteredIngredients = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return INGREDIENTS.filter((item) => {
      const matchesCat = category === 'all' || item.category === category;
      const matchesSearch = !query || item.name.toLowerCase().includes(query);
      return matchesCat && matchesSearch;
    });
  }, [category, searchQuery]);

  const isStunned = Boolean(me?.stunnedUntil && nowMs < me.stunnedUntil);
  const isDisasterActiveForMe = Boolean(
    disaster && !roomState.disasterEnded && me && me.disasterOutcome === 'pending' && !me.submitted
  );

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDisasterActiveForMe || disaster?.id !== 'POWER_OUTAGE') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
    const y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100;
    setPointerPos({ x, y });
  };

  const myBowlSet = useMemo(() => new Set(me?.bowl ?? []), [me?.bowl]);
  const myCompletedMap = useMemo(() => {
    const map: Partial<Record<CookingActionType, { quality: string; points: number; feedback: string }>> = {};
    for (const act of me?.completedActions ?? []) {
      map[act.action] = act;
    }
    return map;
  }, [me?.completedActions]);

  const requiredCollectedCount = recipe
    ? recipe.requiredIngredients.filter((id) => myBowlSet.has(id)).length
    : 0;
  const requiredRemainingCount = recipe
    ? Math.max(0, recipe.requiredIngredients.length - requiredCollectedCount)
    : 0;

  const difficultyLabel =
    recipe?.difficulty === 1 ? 'Easy' : recipe?.difficulty === 2 ? 'Medium' : 'Hard';

  const currentStationActionDone = myCompletedMap[activeStation];

  const seasonalPatternClass = roomState.activeSeasonEventId
    ? SEASONAL_EVENT_MAP[roomState.activeSeasonEventId]?.patternClass ?? ''
    : '';
  const translatedRecipe = recipe ? translateRecipe(recipe) : null;
  const translatedDisaster = disaster
    ? translateDisaster(
        disaster.id,
        disaster.title,
        disaster.subtitle,
        disaster.actionLabel
      )
    : null;

  return (
    <div
      onMouseMove={handleMouseMove}
      className={`min-h-screen bg-kitchen-paper text-[#3B2322] flex flex-col relative overflow-x-hidden pt-safe pb-safe ${seasonalPatternClass} ${
        isShaking ? 'animate-screen-shake' : ''
      }`}
    >
      {/* Power Outage Dim Kitchen Overlay */}
      {roomState.phase === 'COOKING' &&
        isDisasterActiveForMe &&
        disaster?.id === 'POWER_OUTAGE' && (
          <div
            className="pointer-events-none fixed inset-0 z-20 transition-opacity duration-300"
            style={{
              background: `radial-gradient(circle 250px at ${pointerPos.x}% ${pointerPos.y}%, rgba(255,249,245,0.06) 0%, rgba(15,23,42,0.82) 100%)`,
            }}
          />
        )}

      {/* Floating Score Notification Popup */}
      {floatingScore && (
        <div
          key={floatingScore.key}
          className="pointer-events-none fixed top-20 left-1/2 -translate-x-1/2 z-50 animate-float-score"
        >
          <div
            className={`px-6 py-2.5 rounded-2xl border-[2.5px] border-[#3B2322] shadow-[0_5px_0_#3B2322] font-display font-extrabold text-xl ${
              floatingScore.positive
                ? 'bg-[#CFF5E7] text-[#0E6B4F]'
                : 'bg-[#FFE3E6] text-[#9B1C2E]'
            }`}
          >
            {floatingScore.text}
          </div>
        </div>
      )}

      {/* Top Match HUD */}
      <header className="sticky top-0 z-30 bg-[#FFF8EE]/95 backdrop-blur-sm border-b-2 border-[#3B2322]/15">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2.5 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-[#FFD6E0] border-2 border-[#3B2322] shadow-[0_2px_0_#3B2322] flex items-center justify-center text-[#FF4D7D] shrink-0">
              <ChefHat className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <p className="font-display font-extrabold text-sm sm:text-base leading-tight truncate">
                Kitchen {roomState.roomCode}
                {roomState.gameConfig.teamScoring && (
                  <span className="ml-2 text-xs text-[#159A73]">
                    Team: {roomState.teamScore}
                  </span>
                )}
              </p>
              <p className="text-xs font-bold text-[#765855] whitespace-nowrap">
                Round {roomState.roundNumber} of {roomState.totalRounds}
                {roomState.spectatorCount > 0 && (
                  <span className="ml-2 inline-flex items-center gap-0.5 text-[#0284C7]">
                    · <Eye className="w-3 h-3 inline" /> {roomState.spectatorCount}
                  </span>
                )}
              </p>
            </div>
          </div>

          {/* Server-Authoritative Oven Timer */}
          <div
            className={`px-3 sm:px-4 py-1.5 rounded-2xl border-2 border-[#3B2322] shadow-[0_3px_0_#3B2322] flex items-center gap-1.5 font-mono-tabular font-extrabold text-base sm:text-xl transition-colors ${
              roomState.phase === 'COOKING' && secondsLeft <= 8
                ? 'bg-[#FFE3E6] text-[#D62828] animate-wiggle-panic'
                : 'bg-[#FFF3B0] text-[#3B2322]'
            }`}
          >
            <Clock className="w-4 h-4 sm:w-5 sm:h-5" />
            <span>00:{String(secondsLeft).padStart(2, '0')}</span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleHints}
              aria-label={hintsEnabled ? 'Hide Kitchen Buddy hints' : 'Show Kitchen Buddy hints'}
              title={hintsEnabled ? 'Kitchen Buddy Hints On' : 'Kitchen Buddy Hints Off'}
              className={`w-10 h-10 rounded-xl game-btn flex items-center justify-center cursor-pointer ${
                hintsEnabled ? 'bg-[#FFF3B0] text-[#D97706]' : 'bg-white text-[#765855]'
              }`}
            >
              <Lightbulb className="w-4 h-4" />
            </button>

            <SoundControl compact />

            {confirmLeave ? (
              <div className="flex items-center gap-1.5 bg-[#FFE3E6] border-2 border-[#3B2322] rounded-xl px-2.5 py-1">
                <button
                  type="button"
                  onClick={onLeaveRoom}
                  className="text-xs font-extrabold text-[#D62828] hover:underline cursor-pointer px-1.5 py-1"
                >
                  Confirm Leave
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmLeave(false)}
                  aria-label="Cancel leave"
                  className="p-1 text-[#3B2322] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmLeave(true)}
                className="min-h-[40px] px-3 py-2 rounded-xl bg-white hover:bg-[#FFE3E6] text-xs font-extrabold text-[#3B2322] game-btn flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Leave</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-5 space-y-5 relative z-10">
        {errorMsg && (
          <div
            role="alert"
            className="rounded-2xl bg-[#FFE3E6] border-2 border-[#3B2322] px-4 py-2.5 flex items-center justify-between gap-4 text-xs sm:text-sm font-bold text-[#9B1C2E]"
          >
            <span>{errorMsg}</span>
            <button
              type="button"
              onClick={onClearError}
              className="font-extrabold underline cursor-pointer"
            >
              OK
            </button>
          </div>
        )}

        {/* PHASE 1: ROUND REVEAL */}
        {roomState.phase === 'ROUND_REVEAL' && recipe && (
          <section className="max-w-2xl mx-auto py-6 animate-pop-bounce">
            <div className="rounded-[2rem] bg-[#FFF8EE] game-card p-7 sm:p-10 text-center">
              <p className="text-sm font-extrabold text-[#FF4D7D] mb-2">
                Round {roomState.roundNumber} of {roomState.totalRounds} · {recipe.category} ·{' '}
                {difficultyLabel}
              </p>

              <div className="w-28 h-28 mx-auto mb-4 rounded-3xl bg-white border-2 border-[#3B2322] shadow-[0_4px_0_#3B2322] flex items-center justify-center">
                <DishIllustration id={recipe.id} className="w-24 h-24" />
              </div>

              <h1 className="font-display text-3xl sm:text-5xl font-extrabold text-[#3B2322] mb-2 text-balance">
                {translatedRecipe?.name ?? recipe.name}
              </h1>
              <p className="text-base text-[#5D3F3D] mb-6">
                {translatedRecipe?.tagline ?? recipe.tagline}
              </p>

              <div className="flex flex-wrap justify-center gap-3 mb-7">
                {recipe.requiredIngredients.map((id) => {
                  const ing = INGREDIENT_MAP[id];
                  return (
                    <div
                      key={id}
                      className="flex items-center gap-2 px-3.5 py-2 rounded-2xl border-2 border-[#3B2322]/25 bg-white"
                    >
                      <IngredientIllustration id={id} className="w-8 h-8" />
                      <span className="text-sm font-extrabold text-[#3B2322]">
                        {translateIngredient(id, ing?.name ?? id)}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#FFF3B0] border-2 border-[#3B2322] shadow-[0_3px_0_#3B2322] font-display font-extrabold text-base text-[#3B2322]">
                Cooking begins in {secondsLeft}s...
              </div>
            </div>
          </section>
        )}

        {/* PHASE 2: ACTIVE COOKING COUNTERTOP */}
        {roomState.phase === 'COOKING' && recipe && (
          <>
            <KitchenBuddyToast
              enabled={hintsEnabled}
              recipe={recipe}
              me={me}
              activeDisaster={disaster}
              disasterEnded={roomState.disasterEnded}
              secondsLeft={secondsLeft}
            />

            {/* Synchronized Kitchen Disaster Announcement + Interactive Challenge */}
            {disaster && (
              <div
                className={`rounded-3xl border-[2.5px] border-[#3B2322] shadow-[0_5px_0_#3B2322] p-4 sm:p-5 space-y-4 transition-all relative z-30 animate-disaster-banner ${
                  me?.disasterOutcome === 'survived'
                    ? 'bg-[#CFF5E7]'
                    : me?.disasterOutcome === 'failed'
                      ? 'bg-[#FFE3E6]'
                      : 'bg-[#FFD6E0]'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div
                      className={`w-16 h-16 rounded-2xl bg-white border-2 border-[#3B2322] flex items-center justify-center shrink-0 ${
                        isDisasterActiveForMe ? 'animate-wiggle-panic' : ''
                      }`}
                    >
                      <DisasterIllustration id={disaster.id} className="w-12 h-12" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <AlertTriangle
                          className={`w-4 h-4 ${
                            me?.disasterOutcome === 'survived'
                              ? 'text-[#159A73]'
                              : 'text-[#D62828]'
                          }`}
                        />
                        <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#3B2322]">
                          {translatedDisaster?.title ?? disaster.title}
                        </h2>
                        {!roomState.disasterEnded && disasterSecondsLeft > 0 && (
                          <span className="px-2.5 py-0.5 rounded-lg bg-[#FFF3B0] border border-[#3B2322] font-mono-tabular font-extrabold text-xs text-[#3B2322]">
                            {disasterSecondsLeft}s left
                          </span>
                        )}
                      </div>
                      <p className="text-xs sm:text-sm font-semibold text-[#5D3F3D] mt-0.5">
                        {me?.disasterFeedback
                          ? me.disasterFeedback
                          : translatedDisaster?.subtitle ?? disaster.subtitle}
                      </p>
                      {me?.disasterOutcome === 'pending' &&
                        lastDisasterBanner?.knockedIngredientId &&
                        disaster.id === 'HUNGRY_PIGEON' && (
                          <p className="text-xs font-extrabold text-[#9B1C2E] mt-1">
                            Whoa! The pigeon grabbed your{' '}
                            {INGREDIENT_MAP[lastDisasterBanner.knockedIngredientId]?.name ??
                              'ingredient'}
                            —catch it to get it back!
                          </p>
                        )}
                    </div>
                  </div>

                  {me && me.disasterOutcome !== 'pending' && (
                    <div
                      className={`px-4 py-2 rounded-2xl border-2 border-[#3B2322] font-display font-extrabold text-sm shrink-0 ${
                        me.disasterOutcome === 'survived'
                          ? 'bg-white text-[#0E6B4F]'
                          : 'bg-white text-[#9B1C2E]'
                      }`}
                    >
                      {me.disasterOutcome === 'survived'
                        ? `Survived! +${me.disasterDelta} pts`
                        : `Disaster Hit! ${me.disasterDelta} pts`}
                    </div>
                  )}
                </div>

                {isDisasterActiveForMe && me && (
                  <DisasterMiniGameStage
                    key={`disaster-${roomState.roundNumber}-${disaster.id}`}
                    disaster={disaster}
                    chefId={me.chefId}
                    cosmetics={me.cosmetics}
                    progress={me.disasterProgress}
                    stolenIngredientId={me.disasterStolenIngredient}
                    challenge={
                      roomState.disasterChallenge ??
                      lastDisasterBanner?.disasterChallenge ??
                      null
                    }
                    disabled={roomState.disasterEnded || me.submitted}
                    onSubmitAction={onPerformDisasterAction}
                  />
                )}
              </div>
            )}

            {/* THREE-PLAYER LIVE COMPETITION STATIONS */}
            <section aria-label="Three Live Cooking Stations" className="space-y-3">
              <div className="grid md:grid-cols-3 gap-4">
                {roomState.players.map((player, slotIdx) => {
                  const chef = CHEF_MAP[player.chefId] ?? CHEF_MAP.mochi;
                  const stationTheme = STATION_THEMES[slotIdx % STATION_THEMES.length];
                  const isMe = player.id === playerId;
                  const doneSet = new Set(player.completedActions.map((a) => a.action));

                  return (
                    <div
                      key={player.id}
                      className={`rounded-3xl game-card p-4 flex flex-col gap-2.5 relative transition-all ${
                        isMe ? 'ring-4 ring-[#FFF3B0]' : ''
                      }`}
                      style={{ backgroundColor: stationTheme.bg }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className="p-0.5 rounded-2xl border-2 border-[#3B2322] mt-1"
                            style={{ backgroundColor: chef.themeBg }}
                          >
                            <ChefAvatar
                              chefId={player.chefId}
                              size="sm"
                              mood={player.submitted ? 'happy' : player.chefMood}
                              cosmetics={player.cosmetics}
                              emote={player.activeEmote}
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="font-display font-extrabold text-sm text-[#3B2322] truncate">
                              {player.name}
                              {isMe && <span className="text-[#FF4D7D] ml-1">(You)</span>}
                            </p>
                            <p className="text-[11px] font-bold text-[#765855] font-mono-tabular">
                              {stationTheme.label} · {player.score} pts
                            </p>
                          </div>
                        </div>

                        {player.submitted ? (
                          <span className="px-2.5 py-1 rounded-xl bg-[#CFF5E7] border border-[#3B2322] text-[#0E6B4F] font-display font-extrabold text-xs whitespace-nowrap shrink-0">
                            Plated! ({player.submitSecondsLeft}s)
                          </span>
                        ) : (
                          <span className="text-xs font-extrabold text-[#5D3F3D] whitespace-nowrap shrink-0">
                            {player.cookingProgress}%
                          </span>
                        )}
                      </div>

                      {/* Funny Reaction + Disaster Status Row */}
                      <div className="flex items-center justify-between gap-2">
                        {player.lastReaction ? (
                          <div className="rounded-xl bg-white border border-[#3B2322]/25 px-2.5 py-1 text-[11px] font-extrabold text-[#3B2322] truncate flex-1">
                            &ldquo;{player.lastReaction}&rdquo;
                          </div>
                        ) : (
                          <div className="flex-1" />
                        )}
                        {disaster && (
                          <span
                            className={`px-2 py-0.5 rounded-lg border text-[10px] font-extrabold whitespace-nowrap shrink-0 ${
                              player.disasterOutcome === 'survived'
                                ? 'bg-[#CFF5E7] border-[#159A73] text-[#0E6B4F]'
                                : player.disasterOutcome === 'failed'
                                  ? 'bg-[#FFE3E6] border-[#E11D48] text-[#9B1C2E]'
                                  : 'bg-[#FFF3B0] border-[#D97706] text-[#78350F]'
                            }`}
                          >
                            {player.disasterOutcome === 'survived'
                              ? `+${player.disasterDelta} pts`
                              : player.disasterOutcome === 'failed'
                                ? `${player.disasterDelta} pts`
                                : 'Facing Chaos'}
                          </span>
                        )}
                      </div>

                      {/* Cooking Progress Bar */}
                      <div className="w-full h-3 rounded-full bg-white border border-[#3B2322]/30 overflow-hidden">
                        <div
                          className="h-full transition-all duration-200"
                          style={{
                            width: `${player.cookingProgress}%`,
                            backgroundColor: player.submitted ? '#159A73' : stationTheme.accent,
                          }}
                        />
                      </div>

                      {/* Completed Cooking Actions Row */}
                      <div className="grid grid-cols-4 gap-1">
                        {COOKING_ACTIONS.map((act) => {
                          const done = doneSet.has(act.id);
                          return (
                            <div
                              key={act.id}
                              className={`px-1.5 py-1 rounded-lg border text-[10px] font-extrabold flex items-center justify-center gap-1 ${
                                done
                                  ? 'bg-[#CFF5E7] border-[#159A73] text-[#0E6B4F]'
                                  : 'bg-white/75 border-[#3B2322]/15 text-[#765855]'
                              }`}
                            >
                              {done ? <Check className="w-2.5 h-2.5" /> : ACTION_ICONS[act.id]}
                              <span>{act.label}</span>
                            </div>
                          );
                        })}
                      </div>

                      {/* Private Counter vs Revealed Serving Plate */}
                      <div className="flex items-center gap-1.5 min-h-[30px] pt-0.5">
                        {player.bowlPrivate ? (
                          <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#765855]">
                            <Lock className="w-3 h-3 shrink-0" />
                            <span>
                              {player.bowlCount === 0
                                ? 'Basket empty'
                                : `${player.bowlCount} secret ${
                                    player.bowlCount === 1 ? 'item' : 'items'
                                  } until served`}
                            </span>
                          </div>
                        ) : player.bowl.length === 0 ? (
                          <span className="text-[11px] font-semibold text-[#9C7D78]">
                            Counter empty...
                          </span>
                        ) : (
                          player.bowl.map((ingId) => (
                            <div
                              key={ingId}
                              title={INGREDIENT_MAP[ingId]?.name ?? ingId}
                              className="w-7 h-7 rounded-lg bg-white border border-[#3B2322]/25 flex items-center justify-center animate-pop-bounce"
                            >
                              <IngredientIllustration id={ingId} className="w-5 h-5" />
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <ChefEmoteBar
                cooldownUntil={emoteCooldownUntil}
                onSendEmote={onSendEmote}
                compact
              />
            </section>

            {/* MAIN INTERACTIVE KITCHEN WORKSPACE */}
            <div className="grid lg:grid-cols-12 gap-5 items-start">
              {/* LEFT WING: Recipe Ticket + Interactive Tiny Kitchen Station */}
              <div className="lg:col-span-5 space-y-5">
                {/* Framed Recipe Order Card */}
                <div className="rounded-3xl bg-[#B8C7D9] p-2.5 border-[2.5px] border-[#3B2322] shadow-[0_6px_0_rgba(59,35,34,0.16)] relative overflow-hidden">
                  <div className="rounded-2xl bg-[#FFF8EE] border-2 border-[#3B2322]/25 p-4 sm:p-5 relative">

                    <div className="flex items-center gap-3.5 mb-3">
                      <div className="w-16 h-16 rounded-2xl bg-white border-2 border-[#3B2322] shadow-[0_3px_0_#3B2322] flex items-center justify-center shrink-0">
                        <DishIllustration id={recipe.id} className="w-14 h-14" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#D97706]">
                          {translatedRecipe?.category ?? recipe.category} · {difficultyLabel}
                        </p>
                        <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#3B2322] leading-tight">
                          {translatedRecipe?.name ?? recipe.name}
                        </h2>
                        <p className="text-xs text-[#765855] line-clamp-2">
                          {translatedRecipe?.tagline ?? recipe.tagline}
                        </p>
                      </div>
                    </div>

                    {/* Required Ingredients Checklist + Remaining Count */}
                    <div className="mb-3">
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-xs font-extrabold text-[#3B2322]">
                          Required Ingredients ({requiredCollectedCount}/
                          {recipe.requiredIngredients.length})
                        </p>
                        <span className="text-xs font-extrabold text-[#FF4D7D]">
                          {requiredRemainingCount === 0
                            ? 'All collected!'
                            : `${requiredRemainingCount} remaining`}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {recipe.requiredIngredients.map((id) => {
                          const ing = INGREDIENT_MAP[id];
                          const collected = myBowlSet.has(id);
                          return (
                            <div
                              key={id}
                              className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl border-2 text-xs font-extrabold transition-all ${
                                collected
                                  ? 'bg-[#CFF5E7] border-[#159A73] text-[#0E6B4F] scale-[1.01]'
                                  : 'bg-white border-[#E5CFC2] text-[#3B2322]'
                              }`}
                            >
                              <IngredientIllustration id={id} className="w-6 h-6 shrink-0" />
                              <span className="truncate flex-1">{ing?.name ?? id}</span>
                              {collected && <Check className="w-3.5 h-3.5 shrink-0" />}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Optional Bonus Ingredient */}
                    <div className="rounded-xl bg-[#EAE0FF] border-2 border-[#3B2322]/20 px-3 py-1.5 flex items-center justify-between gap-2 mb-3">
                      <div className="flex items-center gap-2 min-w-0">
                        <Sparkles className="w-4 h-4 text-[#7C4DFF] shrink-0" />
                        <IngredientIllustration
                          id={recipe.bonusIngredient}
                          className="w-5 h-5 shrink-0"
                        />
                        <span className="text-xs font-extrabold text-[#4C1D95] truncate">
                          Bonus (+45 pts):{' '}
                          {INGREDIENT_MAP[recipe.bonusIngredient]?.name ?? recipe.bonusIngredient}
                        </span>
                      </div>
                      {myBowlSet.has(recipe.bonusIngredient) && (
                        <Check className="w-4 h-4 text-[#159A73] shrink-0" />
                      )}
                    </div>

                    {/* Quick Steps */}
                    <ol className="rounded-xl bg-white border border-[#E5CFC2] p-2.5 space-y-1 text-[11px] text-[#5D3F3D]">
                      {recipe.steps.map((step, i) => (
                        <li key={i}>
                          <span className="font-extrabold text-[#3B2322] mr-1">{i + 1}.</span>
                          {step}
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>

                {/* YOUR TINY INTERACTIVE COOKING STATION */}
                <div className="rounded-3xl bg-wood-counter p-3 border-[2.5px] border-[#3B2322] shadow-[0_6px_0_rgba(59,35,34,0.18)]">
                  <div className="rounded-2xl bg-gingham-mint border-2 border-[#3B2322]/30 p-4 space-y-4">
                    {/* Animated Chef + Speech Bubble Header */}
                    {me && (
                      <div className="flex items-center gap-3 bg-white/95 rounded-2xl border-2 border-[#3B2322] p-2.5">
                        <ChefAvatar
                          chefId={me.chefId}
                          size="sm"
                          mood={me.submitted ? 'happy' : me.chefMood}
                          cosmetics={me.cosmetics}
                          emote={me.activeEmote}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-[11px] font-extrabold text-[#765855]">
                            Your Tiny Kitchen · {me.bowl.length}/{MAX_BOWL_SIZE} ingredients
                          </p>
                          <p className="font-display text-sm font-extrabold text-[#3B2322] truncate">
                            {isStunned
                              ? 'Whoa! Slipped on butter — catching balance!'
                              : me.lastReaction ?? 'Drag or tap ingredients onto your counter!'}
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Butter Slip Temporary Interruption Notice */}
                    {isStunned && (
                      <div className="rounded-2xl bg-[#FFF3B0] border-2 border-[#D97706] px-3.5 py-2 text-xs font-extrabold text-[#78350F] flex items-center justify-between animate-wiggle-panic">
                        <span>Butter Wipeout! Hands slippery for 1.5s...</span>
                        <span className="font-mono-tabular">
                          {Math.max(1, Math.ceil(((me?.stunnedUntil ?? nowMs) - nowMs) / 1000))}s
                        </span>
                      </div>
                    )}

                    {/* Drop Zone: Preparation Counter */}
                    <div
                      ref={dropZoneRef}
                      className={`rounded-2xl p-3 border-2 transition-all ${
                        dragItem?.overCounter
                          ? 'bg-[#FFE169] border-dashed border-[#FF4D7D] scale-[1.02]'
                          : 'bg-[#D69E66] border-[#3B2322]'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-extrabold text-[#3B2322] bg-white/90 px-2.5 py-0.5 rounded-lg border border-[#3B2322]/25">
                          Preparation Counter ({me?.bowl.length ?? 0}/{MAX_BOWL_SIZE})
                        </span>
                        {me && me.bowl.length > 0 && !me.submitted && (
                          <button
                            type="button"
                            onClick={onClearBowl}
                            className="px-2.5 py-0.5 rounded-lg bg-white hover:bg-[#FFE3E6] border border-[#3B2322] text-[11px] font-extrabold text-[#3B2322] flex items-center gap-1 cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" />
                            Clear
                          </button>
                        )}
                      </div>

                      <div className="min-h-[82px] rounded-xl bg-[#FFFDF9] border-2 border-[#E2D4C8] p-2.5 flex flex-wrap gap-1.5 items-center justify-center">
                        {!me || me.bowl.length === 0 ? (
                          <p className="text-xs font-bold text-[#9C7D78] text-center">
                            {dragItem
                              ? 'Drop ingredient right here!'
                              : 'Drag or tap ingredients from the basket onto your counter!'}
                          </p>
                        ) : (
                          me.bowl.map((ingId) => {
                            const ing = INGREDIENT_MAP[ingId];
                            const isReq = recipe.requiredIngredients.includes(ingId);
                            const isBonus = recipe.bonusIngredient === ingId;
                            return (
                              <button
                                key={ingId}
                                type="button"
                                disabled={me.submitted}
                                onClick={() => onRemoveIngredient(ingId)}
                                title={me.submitted ? ing?.name : `Remove ${ing?.name}`}
                                className={`group flex items-center gap-1.5 px-2.5 py-1 rounded-xl border-2 text-xs font-extrabold transition-transform active:scale-95 cursor-pointer disabled:cursor-default animate-pop-bounce ${
                                  isReq || isBonus
                                    ? 'bg-[#FFF8EE] border-[#159A73]/60 hover:border-[#FF4D7D]'
                                    : 'bg-[#FFE3E6] border-[#E11D48]/60 hover:border-[#D62828]'
                                }`}
                              >
                                <IngredientIllustration id={ingId} className="w-5 h-5" />
                                <span>{ing?.name ?? ingId}</span>
                                {!me.submitted && (
                                  <Trash2 className="w-3 h-3 text-[#765855] group-hover:text-[#D62828]" />
                                )}
                              </button>
                            );
                          })
                        )}
                      </div>
                    </div>

                    {/* Interactive Station Tabs: Cutting Board, Mixing Bowl, Cooking Pan, Serving Plate */}
                    <div>
                      <div className="grid grid-cols-4 gap-1.5 mb-2.5">
                        {COOKING_ACTIONS.map((act) => {
                          const completed = myCompletedMap[act.id];
                          const selected = activeStation === act.id;
                          return (
                            <button
                              key={act.id}
                              type="button"
                              onClick={() => {
                                soundEngine.playPop();
                                setActiveStation(act.id);
                              }}
                              className={`py-2 px-1 rounded-xl border-2 flex flex-col items-center justify-center gap-0.5 text-[11px] font-extrabold transition-all cursor-pointer ${
                                selected
                                  ? 'bg-[#3B2322] border-[#3B2322] text-white shadow-[0_2px_0_#FF4D7D]'
                                  : completed
                                    ? 'bg-[#CFF5E7] border-[#159A73] text-[#0E6B4F]'
                                    : 'bg-white border-[#3B2322]/30 text-[#3B2322] hover:border-[#3B2322]'
                              }`}
                            >
                                <div className="flex items-center gap-1">
                                  {completed ? (
                                    <Check className="w-3 h-3" />
                                  ) : (
                                    ACTION_ICONS[act.id]
                                  )}
                                  <span>
                                    {translateCookingAction(act.id, act.label, act.shortHint).label}
                                  </span>
                                </div>
                                <span className="text-[9px] opacity-85">
                                  {completed ? `+${completed.points} pts` : 'Ready'}
                                </span>
                              </button>
                            );
                          })}
                        </div>

                      {/* Active Cooking Challenge Stage */}
                      {!me || me.bowl.length === 0 ? (
                        <div className="rounded-2xl bg-white/90 border-2 border-dashed border-[#3B2322]/30 p-5 text-center">
                          <p className="font-display font-extrabold text-sm text-[#3B2322] mb-1">
                            Prep Stations Locked
                          </p>
                          <p className="text-xs text-[#765855]">
                            Grab at least 1 ingredient onto your counter to unlock Chopping, Mixing,
                            Frying & Plating!
                          </p>
                        </div>
                      ) : currentStationActionDone ? (
                        <div className="rounded-2xl bg-white border-2 border-[#159A73] p-5 text-center space-y-1.5 animate-pop-bounce">
                          <p className="font-display font-extrabold text-lg text-[#0E6B4F]">
                            {currentStationActionDone.feedback}
                          </p>
                          <p className="text-xs font-extrabold text-[#3B2322]">
                            +{currentStationActionDone.points} Cooking Bonus Locked In
                          </p>
                        </div>
                      ) : activeStation === 'chop' ? (
                        <ChoppingMiniGame
                          key={`chop-${roomState.roundNumber}`}
                          bowl={me.bowl}
                          disabled={me.submitted || isStunned}
                          onSubmitAction={onPerformCookingAction}
                        />
                      ) : activeStation === 'mix' ? (
                        <MixingMiniGame
                          key={`mix-${roomState.roundNumber}`}
                          bowl={me.bowl}
                          disabled={me.submitted || isStunned}
                          onSubmitAction={onPerformCookingAction}
                        />
                      ) : activeStation === 'fry' ? (
                        <FryingMiniGame
                          key={`fry-${roomState.roundNumber}`}
                          bowl={me.bowl}
                          disabled={me.submitted || isStunned}
                          onSubmitAction={onPerformCookingAction}
                        />
                      ) : (
                        <PlatingMiniGame
                          key={`plate-${roomState.roundNumber}`}
                          bowl={me.bowl}
                          disabled={me.submitted || isStunned}
                          onSubmitAction={onPerformCookingAction}
                        />
                      )}
                    </div>

                    {/* Ring Bell & Serve Dish CTA */}
                    <button
                      type="button"
                      disabled={!me || me.submitted || me.bowl.length === 0 || isStunned}
                      onClick={onSubmitDish}
                      className={`w-full py-3.5 rounded-2xl font-display font-extrabold text-base game-btn flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed ${
                        me?.submitted
                          ? 'bg-white text-[#159A73]'
                          : isStunned || (me && me.bowl.length === 0)
                            ? 'bg-[#E5CFC2] text-[#765855]'
                            : 'bg-[#FF4D7D] hover:bg-[#FF3369] text-white'
                      }`}
                    >
                      <Bell className="w-5 h-5" />
                      {me?.submitted
                        ? 'Dish Plated! Waiting for Rivals...'
                        : isStunned
                          ? 'Recovering from Butter Slip...'
                          : me && me.bowl.length === 0
                            ? 'Add Ingredients First'
                            : 'Ring Bell & Serve Dish!'}
                    </button>
                  </div>
                </div>
              </div>

              {/* RIGHT WING: Draggable Illustrated Ingredient Basket */}
              <div className="lg:col-span-7 rounded-3xl bg-[#E9EEF4] p-2.5 border-[2.5px] border-[#3B2322] shadow-[0_6px_0_rgba(59,35,34,0.16)]">
                <div className="rounded-2xl bg-white border-2 border-[#3B2322]/15 p-4 sm:p-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                    <div>
                      <h2 className="font-display text-lg font-extrabold text-[#3B2322]">
                        Ingredient Basket
                      </h2>
                      <p className="text-[11px] font-bold text-[#765855]">
                        Tap or drag ingredients onto your Preparation Counter!
                      </p>
                    </div>
                    <div className="relative">
                      <Search className="w-4 h-4 text-[#765855] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Quick find ingredient..."
                        aria-label="Filter ingredients"
                        className="pl-9 pr-3 py-1.5 rounded-xl bg-[#FFF8EE] border-2 border-[#E5CFC2] focus:border-[#3B2322] focus:outline-none text-xs font-bold w-full sm:w-52"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5 mb-4">
                    {CATEGORY_TABS.map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          soundEngine.playPop();
                          setCategory(tab.id);
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border-2 transition-colors whitespace-nowrap cursor-pointer ${
                          category === tab.id
                            ? 'bg-[#3B2322] border-[#3B2322] text-white'
                            : 'bg-[#FFF8EE] border-[#E5CFC2] text-[#5D3F3D] hover:border-[#3B2322]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  {filteredIngredients.length === 0 ? (
                    <div className="py-10 text-center text-sm font-bold text-[#765855]">
                      No ingredients match &ldquo;{searchQuery}&rdquo;.
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 max-h-[600px] overflow-y-auto pr-1">
                      {filteredIngredients.map((item) => {
                        const inBowl = myBowlSet.has(item.id);
                        const disabled = Boolean(
                          !me ||
                            me.submitted ||
                            isStunned ||
                            (!inBowl && me.bowl.length >= MAX_BOWL_SIZE)
                        );

                        const wobbleClass =
                          isDisasterActiveForMe && disaster?.id === 'BUTTER_SLIP'
                            ? 'animate-wiggle-panic'
                            : '';

                        return (
                          <button
                            key={item.id}
                            type="button"
                            disabled={disabled && !inBowl}
                            onDragStart={(e) => e.preventDefault()}
                            onPointerDown={(e) => {
                              if (disabled || inBowl) return;
                              const startX = e.clientX;
                              const startY = e.clientY;
                              const holdTimer =
                                e.pointerType !== 'mouse'
                                  ? setTimeout(() => {
                                      suppressNextClickRef.current = true;
                                      setDragItem({
                                        id: item.id,
                                        x: startX,
                                        y: startY,
                                        overCounter: false,
                                      });
                                    }, 170)
                                  : null;
                              pendingDragRef.current = {
                                id: item.id,
                                startX,
                                startY,
                                pointerType: e.pointerType,
                                holdTimer,
                              };
                            }}
                            onClick={() => {
                              if (suppressNextClickRef.current) {
                                suppressNextClickRef.current = false;
                                return;
                              }
                              if (!me || me.submitted || isStunned) return;
                              if (inBowl) {
                                onRemoveIngredient(item.id);
                              } else {
                                onSelectIngredient(item.id);
                              }
                            }}
                            className={`relative min-h-[76px] rounded-2xl p-2.5 border-2 flex flex-col items-center text-center transition-all duration-150 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed active:scale-95 select-none ${wobbleClass} ${
                              inBowl
                                ? 'border-[#159A73] bg-[#CFF5E7] shadow-[0_3px_0_#159A73]'
                                : 'border-[#3B2322]/25 hover:border-[#3B2322] bg-[#FFFDF9] shadow-[0_2px_0_rgba(59,35,34,0.12)]'
                            }`}
                          >
                            {colorBlindMode &&
                              !roomState.gameConfig.mysteryIngredients &&
                              (recipe.requiredIngredients.includes(item.id) ? (
                                <span
                                  aria-label="Required ingredient"
                                  className="absolute top-1 right-1 px-1 rounded bg-[#CFF5E7] border border-[#159A73] text-[9px] font-black text-[#0E6B4F]"
                                >
                                  ✓
                                </span>
                              ) : recipe.bonusIngredient === item.id ? (
                                <span
                                  aria-label="Bonus garnish"
                                  className="absolute top-1 right-1 px-1 rounded bg-[#EAE0FF] border border-[#7C4DFF] text-[9px] font-black text-[#5B21B6]"
                                >
                                  ★
                                </span>
                              ) : null)}
                            <div
                              className="w-11 h-11 rounded-2xl border border-[#3B2322]/15 flex items-center justify-center mb-1.5 transition-transform duration-300 pointer-events-none"
                              style={{ backgroundColor: item.cardBgHex }}
                            >
                              <IngredientIllustration id={item.id} className="w-8 h-8" />
                            </div>
                            <span className="font-display font-extrabold text-xs text-[#3B2322] leading-tight pointer-events-none">
                              {translateIngredient(item.id, item.name)}
                            </span>
                            <span className="text-[10px] font-bold text-[#765855] mt-0.5 pointer-events-none">
                              {inBowl ? 'On Counter' : 'Tap / Drag'}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </>
        )}

        {/* PHASE 3: ROUND RESULTS */}
        {roomState.phase === 'ROUND_RESULTS' && roomState.latestRoundSummary && (
          <section className="max-w-5xl mx-auto py-4 animate-pop-bounce space-y-6">
            <div className="rounded-3xl bg-white game-card p-6 sm:p-8 text-center">
              <p className="text-xs font-extrabold text-[#FF4D7D] mb-1">
                Round {roomState.latestRoundSummary.roundNumber} Complete · Next Round in{' '}
                {secondsLeft}s
              </p>
              <div className="flex items-center justify-center gap-4 mt-2">
                <DishIllustration
                  id={roomState.latestRoundSummary.recipeId}
                  className="w-16 h-16 shrink-0"
                />
                <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#3B2322]">
                  {roomState.latestRoundSummary.recipeName} — Tasting Verdict!
                </h1>
              </div>
              {roomState.latestRoundSummary.disasterTitle && (
                <p className="text-sm font-bold text-[#765855] mt-2">
                  Kitchen Crisis: {roomState.latestRoundSummary.disasterTitle}
                </p>
              )}
            </div>

            <div className="grid md:grid-cols-3 gap-5">
              {[...roomState.latestRoundSummary.scores]
                .sort((a, b) => b.roundPoints - a.roundPoints)
                .map((entry, idx) => {
                  const chef = CHEF_MAP[entry.chefId] ?? CHEF_MAP.mochi;
                  const livePlayer = roomState.players.find((p) => p.id === entry.playerId);
                  return (
                    <div
                      key={entry.playerId}
                      className="rounded-3xl bg-white game-card p-6 flex flex-col gap-4"
                      style={{
                        backgroundColor: idx === 0 ? '#FFFDF2' : '#FFFFFF',
                      }}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className="p-1 rounded-2xl border-2 border-[#3B2322] mt-2"
                          style={{ backgroundColor: chef.themeBg }}
                        >
                          <ChefAvatar
                            chefId={entry.chefId}
                            size="md"
                            mood={idx === 0 ? 'happy' : 'idle'}
                            cosmetics={entry.cosmetics ?? livePlayer?.cosmetics}
                            emote={livePlayer?.activeEmote}
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="font-display font-extrabold text-lg text-[#3B2322] truncate">
                            {entry.playerName}
                          </p>
                          <p className="text-xs font-extrabold text-[#FF4D7D]">
                            {entry.dishVerdict}
                          </p>
                        </div>
                      </div>

                      <div className="rounded-2xl bg-[#FFF8EE] border-2 border-[#E5CFC2] p-4 space-y-2 text-xs font-bold">
                        <div className="flex justify-between">
                          <span className="text-[#765855]">Required Matched</span>
                          <span className="font-mono-tabular font-extrabold">
                            {entry.matchedRequired} / {entry.totalRequired}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#765855]">Cooking Skills</span>
                          <span className="font-mono-tabular font-extrabold text-[#7C4DFF]">
                            +{entry.cookingBonus} pts ({entry.completedActions.length}/4)
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#765855]">Bonus Garnish</span>
                          <span className="font-mono-tabular font-extrabold">
                            {entry.bonusMatched ? '+45 pts' : '0 pts'}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#765855]">Speed Bonus</span>
                          <span className="font-mono-tabular font-extrabold">
                            +{entry.speedBonus} pts
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#765855]">Disaster Result</span>
                          <span
                            className={`font-mono-tabular font-extrabold ${
                              entry.disasterDelta >= 0 ? 'text-[#159A73]' : 'text-[#D62828]'
                            }`}
                          >
                            {entry.disasterDelta >= 0
                              ? `+${entry.disasterDelta} pts`
                              : `${entry.disasterDelta} pts`}
                          </span>
                        </div>
                        <div className="pt-2 border-t-2 border-[#E5CFC2] flex justify-between text-sm font-extrabold text-[#3B2322]">
                          <span>Round Total</span>
                          <span className="font-mono-tabular text-[#FF4D7D]">
                            +{entry.roundPoints} pts
                          </span>
                        </div>
                      </div>

                      <p className="text-xs font-extrabold text-[#765855] text-center font-mono-tabular">
                        Match Score: {entry.totalPoints} pts
                      </p>
                    </div>
                  );
                })}
            </div>

            <ChefEmoteBar
              cooldownUntil={emoteCooldownUntil}
              onSendEmote={onSendEmote}
              compact
            />
          </section>
        )}
      </main>

      {/* Floating Drag Ghost when dragging an ingredient from the Basket */}
      {dragItem && (
        <div
          className={`fixed z-50 pointer-events-none -translate-x-1/2 -translate-y-1/2 w-16 h-16 rounded-2xl border-2 shadow-xl flex flex-col items-center justify-center transition-transform ${
            dragItem.overCounter
              ? 'bg-[#CFF5E7] border-[#159A73] scale-115'
              : 'bg-white border-[#FF4D7D] scale-105'
          }`}
          style={{ left: dragItem.x, top: dragItem.y }}
        >
          <IngredientIllustration id={dragItem.id} className="w-10 h-10" />
        </div>
      )}
    </div>
  );
};
