import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Flame,
  Lightbulb,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { INGREDIENT_MAP } from '../../shared/catalog.ts';
import type {
  ChefId,
  DisasterActionType,
  DisasterChallengeState,
  EquippedCosmetics,
  KitchenDisaster,
} from '../../shared/types.ts';
import { soundEngine } from '../utils/soundEngine.ts';
import { ChefAvatar } from './ChefAvatar.tsx';
import { DisasterIllustration, IngredientIllustration } from './FoodIllustrations.tsx';

export interface DisasterActionSubmitPayload {
  actionType: DisasterActionType;
  timingValue?: number;
  hits?: number;
  balanced?: boolean;
  ingredientId?: string;
}

interface DisasterMiniGameProps {
  disaster: KitchenDisaster;
  chefId: ChefId;
  cosmetics?: EquippedCosmetics | null;
  progress: number;
  stolenIngredientId: string | null;
  challenge: DisasterChallengeState | null;
  disabled: boolean;
  onSubmitAction: (payload: DisasterActionSubmitPayload) => void;
}

export const DisasterMiniGameStage: React.FC<DisasterMiniGameProps> = ({
  disaster,
  chefId,
  cosmetics = null,
  progress,
  stolenIngredientId,
  challenge,
  disabled,
  onSubmitAction,
}) => {
  switch (disaster.id) {
    case 'STOVE_FIRE':
      return (
        <StoveFireMiniGame
          disaster={disaster}
          progress={progress}
          disabled={disabled}
          onSubmitAction={onSubmitAction}
        />
      );
    case 'HUNGRY_PIGEON':
      return (
        <HungryPigeonMiniGame
          stolenIngredientId={stolenIngredientId}
          disabled={disabled}
          onSubmitAction={onSubmitAction}
        />
      );
    case 'TOMATO_ATTACK':
      return (
        <TomatoAttackMiniGame
          chefId={chefId}
          cosmetics={cosmetics}
          disabled={disabled}
          onSubmitAction={onSubmitAction}
        />
      );
    case 'BUTTER_SLIP':
      return (
        <ButterSlipMiniGame
          chefId={chefId}
          cosmetics={cosmetics}
          disabled={disabled}
          onSubmitAction={onSubmitAction}
        />
      );
    case 'BLENDER_EXPLOSION':
      return (
        <BlenderExplosionMiniGame
          disabled={disabled}
          onSubmitAction={onSubmitAction}
        />
      );
    case 'POWER_OUTAGE':
      return (
        <PowerOutageMiniGame
          challenge={challenge}
          disabled={disabled}
          onSubmitAction={onSubmitAction}
        />
      );
  }
};

/* 1. STOVE FIRE: Tap extinguisher 6 times to douse animated flames */
const StoveFireMiniGame: React.FC<{
  disaster: KitchenDisaster;
  progress: number;
  disabled: boolean;
  onSubmitAction: (payload: DisasterActionSubmitPayload) => void;
}> = ({ disaster, progress, disabled, onSubmitAction }) => {
  const [sprayBurst, setSprayBurst] = useState(false);
  const remaining = Math.max(0, disaster.clicksNeeded - progress);
  const pct = Math.min(100, Math.round((progress / Math.max(1, disaster.clicksNeeded)) * 100));
  const flameScale = Math.max(0.35, 1 - (progress / Math.max(1, disaster.clicksNeeded)) * 0.65);

  const handleSpray = () => {
    if (disabled) return;
    soundEngine.playExtinguishSpray();
    setSprayBurst(true);
    setTimeout(() => setSprayBurst(false), 180);
    onSubmitAction({ actionType: 'extinguish_tap' });
  };

  return (
    <div className="rounded-2xl bg-[#FFFDF9] border-2 border-[#3B2322] p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
      <div className="flex items-center gap-4">
        <div className="relative w-20 h-20 rounded-2xl bg-[#FFE3E6] border-2 border-[#3B2322] flex items-center justify-center overflow-hidden shrink-0">
          <div
            className="animate-flame-dance transition-transform duration-150"
            style={{ transform: `scale(${flameScale})` }}
          >
            <DisasterIllustration id="STOVE_FIRE" className="w-16 h-16" />
          </div>
          {sprayBurst && (
            <div className="absolute inset-0 bg-white/75 flex items-center justify-center animate-pop-bounce">
              <Sparkles className="w-8 h-8 text-[#0284C7]" />
            </div>
          )}
        </div>
        <div>
          <p className="font-display font-extrabold text-sm text-[#3B2322] mb-1">
            Extinguisher Progress: {progress} / {disaster.clicksNeeded}
          </p>
          <div className="w-48 sm:w-64 h-4 rounded-full bg-[#FFE3E6] border-2 border-[#3B2322] overflow-hidden mb-1">
            <div
              className="h-full bg-[#159A73] transition-all duration-150"
              style={{ width: `${pct}%` }}
            />
          </div>
          <p className="text-[11px] font-bold text-[#765855]">
            Tap fast to smother the flames for +{disaster.bonusPoints} pts!
          </p>
        </div>
      </div>

      <button
        type="button"
        disabled={disabled}
        onClick={handleSpray}
        className="w-full sm:w-auto min-h-[48px] px-6 py-3.5 rounded-2xl bg-[#FF4D7D] hover:bg-[#FF3369] text-white font-display font-extrabold text-sm game-btn flex items-center justify-center gap-2 shrink-0 cursor-pointer disabled:opacity-50 touch-none"
      >
        <Flame className="w-4 h-4" />
        Spray Foam ({remaining} left)
      </button>
    </div>
  );
};

/* 2. HUNGRY PIGEON: Catch the swooping pigeon in the net ring */
const HungryPigeonMiniGame: React.FC<{
  stolenIngredientId: string | null;
  disabled: boolean;
  onSubmitAction: (payload: DisasterActionSubmitPayload) => void;
}> = ({ stolenIngredientId, disabled, onSubmitAction }) => {
  const [pos, setPos] = useState(15);
  const [submitted, setSubmitted] = useState(false);
  const posRef = useRef(15);
  const dirRef = useRef(1);

  useEffect(() => {
    if (disabled || submitted) return;
    let rafId = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      let next = posRef.current + dirRef.current * dt * 115;
      if (next >= 96) {
        next = 96;
        dirRef.current = -1;
      } else if (next <= 4) {
        next = 4;
        dirRef.current = 1;
      }
      posRef.current = next;
      setPos(next);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [disabled, submitted]);

  const handleCatch = () => {
    if (disabled || submitted) return;
    setSubmitted(true);
    soundEngine.playPigeonFlap();
    onSubmitAction({ actionType: 'catch_pigeon', timingValue: Math.round(posRef.current) });
  };

  const stolenName = stolenIngredientId
    ? INGREDIENT_MAP[stolenIngredientId]?.name ?? stolenIngredientId
    : null;

  return (
    <div className="rounded-2xl bg-[#FFFDF9] border-2 border-[#3B2322] p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {stolenIngredientId && (
            <div className="w-8 h-8 rounded-xl bg-[#FFE3E6] border border-[#3B2322] flex items-center justify-center">
              <IngredientIllustration id={stolenIngredientId} className="w-6 h-6" />
            </div>
          )}
          <p className="font-display font-extrabold text-sm text-[#3B2322]">
            {stolenName
              ? `Pigeon snatched your ${stolenName}! Catch it in the green ring!`
              : 'Catch the swooping pigeon in the green net ring!'}
          </p>
        </div>
        <span className="text-xs font-extrabold text-[#159A73]">Sweet Spot: Center Net</span>
      </div>

      <div className="relative h-14 rounded-2xl bg-[#E0F2FE] border-2 border-[#3B2322] overflow-hidden">
        {/* Capture net ring */}
        <div
          className="absolute top-0 bottom-0 bg-[#CFF5E7]/90 border-x-2 border-dashed border-[#159A73] flex items-center justify-center"
          style={{ left: '35%', width: '30%' }}
        >
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#0E6B4F]">
            Net Zone
          </span>
        </div>

        {/* Swooping pigeon */}
        <div
          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 pointer-events-none"
          style={{ left: `${pos}%` }}
        >
          <DisasterIllustration id="HUNGRY_PIGEON" className="w-12 h-12" />
        </div>
      </div>

      <button
        type="button"
        disabled={disabled || submitted}
        onClick={handleCatch}
        className="w-full min-h-[48px] py-3 rounded-2xl bg-[#159A73] hover:bg-[#108260] text-white font-display font-extrabold text-sm game-btn cursor-pointer disabled:opacity-50 touch-none"
      >
        {submitted ? 'Net Thrown!' : 'Throw Catch Net!'}
      </button>
    </div>
  );
};

/* 3. TOMATO ATTACK: 3-lane left/right dodge over 3 waves of flying tomatoes */
interface TomatoWave {
  id: number;
  lane: 0 | 1 | 2;
  y: number; // 0 (top) -> 100 (bottom)
  resolved: boolean;
}

const TomatoAttackMiniGame: React.FC<{
  chefId: ChefId;
  cosmetics?: EquippedCosmetics | null;
  disabled: boolean;
  onSubmitAction: (payload: DisasterActionSubmitPayload) => void;
}> = ({ chefId, cosmetics = null, disabled, onSubmitAction }) => {
  const [chefLane, setChefLane] = useState<0 | 1 | 2>(1);
  const [waves, setWaves] = useState<TomatoWave[]>(() => {
    const lane0 = Math.floor(Math.random() * 3) as 0 | 1 | 2;
    const lane1 = ((lane0 + 1) % 3) as 0 | 1 | 2;
    const lane2 = Math.floor(Math.random() * 3) as 0 | 1 | 2;
    return [
      { id: 1, lane: lane0, y: -10, resolved: false },
      { id: 2, lane: lane1, y: -60, resolved: false },
      { id: 3, lane: lane2, y: -110, resolved: false },
    ];
  });
  const [hits, setHits] = useState(0);
  const [submitted, setSubmitted] = useState(false);

  const laneRef = useRef<0 | 1 | 2>(1);
  laneRef.current = chefLane;
  const hitsRef = useRef(0);
  const submittedRef = useRef(false);
  const onSubmitRef = useRef(onSubmitAction);
  onSubmitRef.current = onSubmitAction;

  const swipeStartXRef = useRef<number | null>(null);

  const moveLeft = () => {
    if (disabled || submittedRef.current) return;
    soundEngine.playPop();
    setChefLane((prev) => (prev > 0 ? ((prev - 1) as 0 | 1 | 2) : 0));
  };

  const moveRight = () => {
    if (disabled || submittedRef.current) return;
    soundEngine.playPop();
    setChefLane((prev) => (prev < 2 ? ((prev + 1) as 0 | 1 | 2) : 2));
  };

  const jumpToLane = (lane: 0 | 1 | 2) => {
    if (disabled || submittedRef.current) return;
    soundEngine.playPop();
    setChefLane(lane);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        moveLeft();
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        moveRight();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (disabled || submittedRef.current) return;
    let rafId = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      setWaves((prev) => {
        let allResolved = true;
        const next = prev.map((w) => {
          if (w.resolved) return w;
          allResolved = false;
          const nextY = w.y + dt * 68;
          if (nextY >= 82) {
            if (w.lane === laneRef.current) {
              hitsRef.current += 1;
              setHits(hitsRef.current);
              soundEngine.playTomatoSplat();
            }
            return { ...w, y: 85, resolved: true };
          }
          return { ...w, y: nextY };
        });

        if (allResolved && !submittedRef.current) {
          submittedRef.current = true;
          setSubmitted(true);
          onSubmitRef.current({ actionType: 'dodge_tomato', hits: hitsRef.current });
        }
        return next;
      });

      if (!submittedRef.current) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [disabled]);

  return (
    <div className="rounded-2xl bg-[#FFFDF9] border-2 border-[#3B2322] p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="font-display font-extrabold text-sm text-[#3B2322]">
          Dodge the 3 flying tomatoes! (Tap lane, swipe, or A / D keys)
        </p>
        <span
          className={`text-xs font-extrabold px-2.5 py-0.5 rounded-lg border ${
            hits === 0
              ? 'bg-[#CFF5E7] border-[#159A73] text-[#0E6B4F]'
              : 'bg-[#FFE3E6] border-[#E11D48] text-[#9B1C2E]'
          }`}
        >
          Hits: {hits}
        </span>
      </div>

      {/* 3 Kitchen Lanes (supports horizontal swipe & direct lane tap on mobile) */}
      <div
        className="relative h-32 rounded-2xl bg-[#FFF8EE] border-2 border-[#3B2322] overflow-hidden grid grid-cols-3 touch-none select-none"
        onPointerDown={(e) => {
          swipeStartXRef.current = e.clientX;
        }}
        onPointerUp={(e) => {
          if (swipeStartXRef.current === null) return;
          const dx = e.clientX - swipeStartXRef.current;
          swipeStartXRef.current = null;
          if (dx <= -28) {
            moveLeft();
          } else if (dx >= 28) {
            moveRight();
          }
        }}
      >
        {([0, 1, 2] as const).map((lane) => (
          <button
            key={lane}
            type="button"
            disabled={disabled || submitted}
            onClick={() => jumpToLane(lane)}
            aria-label={`Move to lane ${lane + 1}`}
            className="relative border-r last:border-r-0 border-dashed border-[#3B2322]/20 cursor-pointer focus:outline-none"
          >
            {waves
              .filter((w) => w.lane === lane && !w.resolved && w.y >= -15)
              .map((w) => (
                <div
                  key={w.id}
                  className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none"
                  style={{ top: `${w.y}%` }}
                >
                  <DisasterIllustration id="TOMATO_ATTACK" className="w-10 h-10" />
                </div>
              ))}

            {chefLane === lane && (
              <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 pointer-events-none">
                <ChefAvatar
                  chefId={chefId}
                  size="sm"
                  mood={hits > 0 ? 'oops' : 'cooking'}
                  cosmetics={cosmetics}
                  className="!w-11 !h-11"
                />
              </div>
            )}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          disabled={disabled || submitted || chefLane === 0}
          onClick={moveLeft}
          className="min-h-[48px] py-3 rounded-xl bg-[#FFF3B0] hover:bg-[#FFE97D] text-[#3B2322] font-display font-extrabold text-sm game-btn flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45 touch-none"
        >
          <ArrowLeft className="w-4 h-4" />
          Dodge Left
        </button>
        <button
          type="button"
          disabled={disabled || submitted || chefLane === 2}
          onClick={moveRight}
          className="min-h-[48px] py-3 rounded-xl bg-[#FFF3B0] hover:bg-[#FFE97D] text-[#3B2322] font-display font-extrabold text-sm game-btn flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45 touch-none"
        >
          Dodge Right
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

/* 4. BUTTER SLIP: Keep your chef balanced in the green center for 2.4s */
const ButterSlipMiniGame: React.FC<{
  chefId: ChefId;
  cosmetics?: EquippedCosmetics | null;
  disabled: boolean;
  onSubmitAction: (payload: DisasterActionSubmitPayload) => void;
}> = ({ chefId, cosmetics = null, disabled, onSubmitAction }) => {
  const [tilt, setTilt] = useState(14); // -100 .. +100
  const [progressPct, setProgressPct] = useState(0);
  const [submitted, setSubmitted] = useState(false);

  const tiltRef = useRef(14);
  const driftDirRef = useRef(Math.random() < 0.5 ? -1 : 1);
  const safeMsRef = useRef(0);
  const submittedRef = useRef(false);
  const onSubmitRef = useRef(onSubmitAction);
  onSubmitRef.current = onSubmitAction;

  const swipeLastXRef = useRef<number | null>(null);

  const nudge = (delta: number) => {
    if (disabled || submittedRef.current) return;
    soundEngine.playButterWobble();
    tiltRef.current = Math.max(-100, Math.min(100, tiltRef.current + delta));
    setTilt(tiltRef.current);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        nudge(-22);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        nudge(22);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (disabled || submittedRef.current) return;
    let rafId = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      if (Math.random() < dt * 1.4) {
        driftDirRef.current = tiltRef.current >= 0 ? 1 : -1;
      }

      const driftSpeed = 48;
      tiltRef.current += driftDirRef.current * driftSpeed * dt;
      setTilt(tiltRef.current);

      if (Math.abs(tiltRef.current) >= 95) {
        submittedRef.current = true;
        setSubmitted(true);
        soundEngine.playError();
        onSubmitRef.current({ actionType: 'balance_butter', balanced: false });
        return;
      }

      if (Math.abs(tiltRef.current) <= 45) {
        safeMsRef.current = Math.min(1600, safeMsRef.current + dt * 1000);
        const pct = Math.round((safeMsRef.current / 1600) * 100);
        setProgressPct(pct);
        if (safeMsRef.current >= 1600) {
          submittedRef.current = true;
          setSubmitted(true);
          onSubmitRef.current({ actionType: 'balance_butter', balanced: true });
          return;
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [disabled]);

  const indicatorLeftPct = Math.max(4, Math.min(96, 50 + tilt * 0.45));

  return (
    <div
      className="rounded-2xl bg-[#FFFDF9] border-2 border-[#3B2322] p-4 space-y-3 touch-none select-none"
      onPointerDown={(e) => {
        swipeLastXRef.current = e.clientX;
      }}
      onPointerMove={(e) => {
        if (swipeLastXRef.current === null) return;
        const dx = e.clientX - swipeLastXRef.current;
        if (Math.abs(dx) >= 14) {
          nudge(dx > 0 ? 14 : -14);
          swipeLastXRef.current = e.clientX;
        }
      }}
      onPointerUp={() => {
        swipeLastXRef.current = null;
      }}
      onPointerCancel={() => {
        swipeLastXRef.current = null;
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="font-display font-extrabold text-sm text-[#3B2322]">
          Stay upright on the melted butter! Drag or tap to balance ({progressPct}%)
        </p>
        <span className="text-xs font-extrabold text-[#D97706]">Slip = 1.5s Pause!</span>
      </div>

      <div className="flex items-center gap-4">
        <div
          className="transition-transform duration-75 shrink-0"
          style={{ transform: `rotate(${tilt * 0.32}deg)` }}
        >
          <ChefAvatar chefId={chefId} size="sm" mood="panic" cosmetics={cosmetics} />
        </div>

        <div className="flex-1 space-y-2">
          <div className="relative h-8 rounded-full bg-[#FFE3E6] border-2 border-[#3B2322] overflow-hidden">
            <div
              className="absolute top-0 bottom-0 bg-[#CFF5E7] border-x-2 border-[#159A73]"
              style={{ left: '29%', width: '42%' }}
            />
            <div
              className="absolute top-1 bottom-1 w-4 -translate-x-1/2 rounded-full bg-[#FACC15] border-2 border-[#3B2322]"
              style={{ left: `${indicatorLeftPct}%` }}
            />
          </div>
          <div className="w-full h-2.5 rounded-full bg-[#FFF3B0] border border-[#3B2322]/40 overflow-hidden">
            <div
              className="h-full bg-[#159A73] transition-all duration-75"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          disabled={disabled || submitted}
          onClick={() => nudge(-24)}
          className="min-h-[48px] py-3 rounded-xl bg-[#FFF3B0] hover:bg-[#FFE97D] text-[#3B2322] font-display font-extrabold text-sm game-btn flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45 touch-none"
        >
          <ArrowLeft className="w-4 h-4" />
          Lean Left
        </button>
        <button
          type="button"
          disabled={disabled || submitted}
          onClick={() => nudge(24)}
          className="min-h-[48px] py-3 rounded-xl bg-[#FFF3B0] hover:bg-[#FFE97D] text-[#3B2322] font-display font-extrabold text-sm game-btn flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45 touch-none"
        >
          Lean Right
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

/* 5. BLENDER EXPLOSION: Stop the shaking blender inside the green lock zone */
const BlenderExplosionMiniGame: React.FC<{
  disabled: boolean;
  onSubmitAction: (payload: DisasterActionSubmitPayload) => void;
}> = ({ disabled, onSubmitAction }) => {
  const [needle, setNeedle] = useState(12);
  const [submitted, setSubmitted] = useState(false);
  const needleRef = useRef(12);
  const dirRef = useRef(1);

  useEffect(() => {
    if (disabled || submitted) return;
    let rafId = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      let next = needleRef.current + dirRef.current * dt * 135;
      if (next >= 98) {
        next = 98;
        dirRef.current = -1;
      } else if (next <= 2) {
        next = 2;
        dirRef.current = 1;
      }
      needleRef.current = next;
      setNeedle(next);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [disabled, submitted]);

  const handleStop = () => {
    if (disabled || submitted) return;
    setSubmitted(true);
    soundEngine.playBlenderWhir();
    onSubmitAction({ actionType: 'stop_blender', timingValue: Math.round(needleRef.current) });
  };

  return (
    <div className="rounded-2xl bg-[#FFFDF9] border-2 border-[#3B2322] p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="animate-wiggle-panic">
            <DisasterIllustration id="BLENDER_EXPLOSION" className="w-10 h-10" />
          </div>
          <p className="font-display font-extrabold text-sm text-[#3B2322]">
            Stop the blender inside the green Lock Zone before it erupts!
          </p>
        </div>
      </div>

      <div className="relative h-10 rounded-full bg-[#FFE3E6] border-2 border-[#3B2322] overflow-hidden">
        <div
          className="absolute top-0 bottom-0 bg-[#CFF5E7] border-x-2 border-[#159A73] flex items-center justify-center"
          style={{ left: '36%', width: '28%' }}
        >
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#0E6B4F]">
            Lock Lid
          </span>
        </div>
        <div
          className="absolute top-0.5 bottom-0.5 w-3.5 -translate-x-1/2 rounded-full bg-[#7C4DFF] border-2 border-[#3B2322]"
          style={{ left: `${needle}%` }}
        />
      </div>

      <button
        type="button"
        disabled={disabled || submitted}
        onClick={handleStop}
        className="w-full min-h-[48px] py-3 rounded-2xl bg-[#7C4DFF] hover:bg-[#6A38F5] text-white font-display font-extrabold text-sm game-btn flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 touch-none"
      >
        <ShieldAlert className="w-4 h-4" />
        {submitted ? 'Lid Pressed!' : 'STOP BLENDER NOW!'}
      </button>
    </div>
  );
};

/* 6. POWER OUTAGE: Spot the matching dark ingredient silhouette */
const PowerOutageMiniGame: React.FC<{
  challenge: DisasterChallengeState | null;
  disabled: boolean;
  onSubmitAction: (payload: DisasterActionSubmitPayload) => void;
}> = ({ challenge, disabled, onSubmitAction }) => {
  const [picked, setPicked] = useState<string | null>(null);
  const targetId = challenge?.targetIngredientId ?? null;
  const targetName = targetId ? INGREDIENT_MAP[targetId]?.name ?? targetId : 'Ingredient';
  const options = challenge?.silhouetteOptions ?? [];

  const handlePick = (id: string) => {
    if (disabled || picked) return;
    setPicked(id);
    soundEngine.playPowerZap();
    onSubmitAction({ actionType: 'identify_silhouette', ingredientId: id });
  };

  return (
    <div className="rounded-2xl bg-[#1E293B] border-2 border-[#3B2322] p-4 text-white space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Lightbulb className="w-5 h-5 text-[#FDE047] shrink-0" />
          <p className="font-display font-extrabold text-sm sm:text-base">
            Lights Out! Tap the silhouette for:{' '}
            <span className="text-[#FDE047] underline decoration-2">{targetName}</span>
          </p>
        </div>
        <span className="text-[11px] font-bold text-[#CBD5E1]">1 Try Only!</span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {options.map((ingId) => (
          <button
            key={ingId}
            type="button"
            disabled={disabled || Boolean(picked)}
            onClick={() => handlePick(ingId)}
            aria-label={`Mystery silhouette option`}
            className={`rounded-2xl p-3 border-2 flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer disabled:cursor-not-allowed ${
              picked === ingId
                ? 'bg-[#FFF3B0] border-[#FDE047]'
                : 'bg-[#334155] hover:bg-[#475569] border-[#94A3B8]/50 hover:border-[#FDE047]'
            }`}
          >
            <div className="w-14 h-14 rounded-2xl bg-[#E2E8F0] border-2 border-[#0F172A] flex items-center justify-center">
              <IngredientIllustration
                id={ingId}
                className="w-11 h-11 brightness-0 contrast-200"
              />
            </div>
            <span className="text-[10px] font-extrabold text-[#CBD5E1]">???</span>
          </button>
        ))}
      </div>
    </div>
  );
};
