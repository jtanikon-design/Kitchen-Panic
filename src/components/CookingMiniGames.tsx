import React, { useEffect, useRef, useState } from 'react';
import { Check, Flame, RotateCw, Scissors, Sparkles, Utensils } from 'lucide-react';
import { INGREDIENT_MAP } from '../../shared/catalog.ts';
import type { CookingActionType } from '../../shared/types.ts';
import { soundEngine } from '../utils/soundEngine.ts';
import { IngredientIllustration } from './FoodIllustrations.tsx';

export interface CookingActionSubmitPayload {
  action: CookingActionType;
  meterValue?: number;
  fillLevel?: number;
  placedCount?: number;
}

interface MiniGameProps {
  bowl: string[];
  disabled: boolean;
  onSubmitAction: (payload: CookingActionSubmitPayload) => void;
}

/**
 * 1. CHOPPING — Tap CHOP when the moving blade reaches the green sweet spot!
 */
export const ChoppingMiniGame: React.FC<MiniGameProps> = ({
  bowl,
  disabled,
  onSubmitAction,
}) => {
  const [pos, setPos] = useState(15);
  const [chopped, setChopped] = useState(false);
  const posRef = useRef(15);
  const dirRef = useRef(1);

  useEffect(() => {
    if (disabled || chopped) return;
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      let next = posRef.current + dirRef.current * dt * 135;
      if (next >= 100) {
        next = 100;
        dirRef.current = -1;
      } else if (next <= 0) {
        next = 0;
        dirRef.current = 1;
      }
      posRef.current = next;
      setPos(next);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [disabled, chopped]);

  const handleChop = () => {
    if (disabled || chopped) return;
    setChopped(true);
    const val = Math.round(posRef.current);
    const diff = Math.abs(val - 50);
    if (diff <= 28) {
      soundEngine.playChop();
    } else {
      soundEngine.playOops();
    }
    onSubmitAction({ action: 'chop', meterValue: val });
  };

  const previewItems = bowl.slice(0, 3);

  return (
    <div className="rounded-2xl bg-[#E7B98A] border-2 border-[#3B2322] p-4 space-y-3 shadow-[inset_0_2px_0_rgba(255,255,255,0.35)]">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Scissors className="w-4 h-4 text-[#3B2322]" />
          <span className="font-display font-extrabold text-sm text-[#3B2322]">
            Cutting Board — Timing Chop
          </span>
        </div>
        <span className="text-[11px] font-extrabold text-[#5D3F3D]">
          Tap inside green zone!
        </span>
      </div>

      {/* Veggies on board */}
      <div className="h-14 rounded-xl bg-[#F5D3A8] border-2 border-[#3B2322]/30 flex items-center justify-center gap-4 relative overflow-hidden">
        {previewItems.map((id) => (
          <div
            key={id}
            className={`transition-transform duration-150 ${
              chopped ? 'scale-90 rotate-12' : 'animate-float-slow'
            }`}
          >
            <IngredientIllustration id={id} className="w-10 h-10" />
          </div>
        ))}
      </div>

      {/* Moving Blade Meter */}
      <div className="relative h-8 rounded-full bg-white border-2 border-[#3B2322] overflow-hidden">
        {/* Good outer zone */}
        <div
          className="absolute inset-y-0 bg-[#FFF3B0]"
          style={{ left: '22%', width: '56%' }}
        />
        {/* Perfect green center */}
        <div
          className="absolute inset-y-0 bg-[#7CE0BE] border-x-2 border-[#159A73]"
          style={{ left: '36%', width: '28%' }}
        />
        {/* Moving Knife Cursor */}
        <div
          className="absolute top-0 bottom-0 w-3 -ml-1.5 bg-[#FF4D7D] border-x-2 border-[#3B2322] rounded-sm"
          style={{ left: `${pos}%` }}
        />
      </div>

      <button
        type="button"
        disabled={disabled || chopped}
        onClick={handleChop}
        className="w-full min-h-[48px] py-3 rounded-xl bg-[#FF4D7D] hover:bg-[#FF3369] text-white font-display font-extrabold text-sm game-btn cursor-pointer touch-none"
      >
        {chopped ? 'Chopped!' : 'CHOP NOW!'}
      </button>
    </div>
  );
};

/**
 * 2. MIXING — Rapidly tap STIR or hold HOLD TO WHISK to hit the fluffy green zone!
 */
export const MixingMiniGame: React.FC<MiniGameProps> = ({
  bowl,
  disabled,
  onSubmitAction,
}) => {
  const [fill, setFill] = useState(0);
  const [holding, setHolding] = useState(false);
  const [locked, setLocked] = useState(false);
  const fillRef = useRef(0);

  useEffect(() => {
    if (!holding || disabled || locked) return;
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const next = Math.min(125, fillRef.current + dt * 78);
      fillRef.current = next;
      setFill(next);
      if (next >= 120) {
        setHolding(false);
        setLocked(true);
        soundEngine.playOops();
        onSubmitAction({ action: 'mix', fillLevel: Math.round(next) });
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [holding, disabled, locked, onSubmitAction]);

  const finishMix = (level: number) => {
    if (disabled || locked) return;
    setLocked(true);
    setHolding(false);
    const val = Math.round(level);
    if (val >= 75 && val <= 105) {
      soundEngine.playSizzle();
    } else if (val > 105 || val < 45) {
      soundEngine.playOops();
    } else {
      soundEngine.playMix();
    }
    onSubmitAction({ action: 'mix', fillLevel: val });
  };

  const handleTapStir = () => {
    if (disabled || locked) return;
    const next = Math.min(125, fillRef.current + 24);
    fillRef.current = next;
    setFill(next);
    soundEngine.playMix();
    if (next >= 85 && next <= 105) {
      finishMix(next);
    } else if (next > 105) {
      finishMix(next);
    }
  };

  return (
    <div className="rounded-2xl bg-[#FFF8EE] border-2 border-[#3B2322] p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <RotateCw
            className={`w-4 h-4 text-[#7C4DFF] ${
              holding ? 'animate-spin' : ''
            }`}
          />
          <span className="font-display font-extrabold text-sm text-[#3B2322]">
            Mixing Bowl — Stir & Whisk
          </span>
        </div>
        <span className="text-[11px] font-extrabold text-[#765855]">
          {fill > 105 ? 'Too much!' : 'Hit 75%–100%!'}
        </span>
      </div>

      {/* Bowl Preview */}
      <div className="h-14 rounded-2xl bg-[#EAE0FF] border-2 border-[#3B2322]/25 flex items-center justify-center gap-3 overflow-hidden">
        {bowl.slice(0, 3).map((id, idx) => (
          <div
            key={id}
            style={{
              transform: `rotate(${Math.round(fill * (idx % 2 === 0 ? 3 : -3))}deg)`,
            }}
            className="transition-transform duration-75"
          >
            <IngredientIllustration id={id} className="w-9 h-9" />
          </div>
        ))}
      </div>

      {/* Mix Meter */}
      <div className="relative h-7 rounded-full bg-white border-2 border-[#3B2322] overflow-hidden">
        {/* Sweet zone 75..105 out of 125 => 60%..84% */}
        <div
          className="absolute inset-y-0 bg-[#CFF5E7] border-x-2 border-[#159A73]"
          style={{ left: '60%', width: '24%' }}
        />
        {/* Overmix warning zone >105 */}
        <div
          className="absolute inset-y-0 right-0 bg-[#FFD6E0]"
          style={{ width: '16%' }}
        />
        <div
          className="h-full transition-all duration-75 opacity-85"
          style={{
            width: `${Math.min(100, (fill / 125) * 100)}%`,
            backgroundColor:
              fill > 105 ? '#FF4D7D' : fill >= 75 ? '#159A73' : '#7C4DFF',
          }}
        />
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          disabled={disabled || locked}
          onClick={handleTapStir}
          className="min-h-[48px] py-3 rounded-xl bg-[#EAE0FF] hover:bg-[#DDD0FF] text-[#3B2322] font-display font-extrabold text-xs sm:text-sm game-btn cursor-pointer touch-none"
        >
          Tap to Stir!
        </button>

        <button
          type="button"
          disabled={disabled || locked}
          onPointerDown={() => {
            if (!disabled && !locked) setHolding(true);
          }}
          onPointerUp={() => {
            if (holding) finishMix(fillRef.current);
          }}
          onPointerLeave={() => {
            if (holding) finishMix(fillRef.current);
          }}
          onPointerCancel={() => {
            if (holding) finishMix(fillRef.current);
          }}
          className="min-h-[48px] py-3 rounded-xl bg-[#7C4DFF] hover:bg-[#6A38F5] text-white font-display font-extrabold text-xs sm:text-sm game-btn cursor-pointer touch-none select-none"
        >
          {holding ? 'Release in Green!' : 'Hold to Whisk'}
        </button>
      </div>
    </div>
  );
};

/**
 * 3. FRYING — Stop the temperature meter inside the Golden Sizzle Zone!
 */
export const FryingMiniGame: React.FC<MiniGameProps> = ({
  bowl,
  disabled,
  onSubmitAction,
}) => {
  const [temp, setTemp] = useState(12);
  const [stopped, setStopped] = useState(false);
  const tempRef = useRef(12);
  const dirRef = useRef(1);

  useEffect(() => {
    if (disabled || stopped) return;
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      let next = tempRef.current + dirRef.current * dt * 115;
      if (next >= 100) {
        next = 100;
        dirRef.current = -1;
      } else if (next <= 5) {
        next = 5;
        dirRef.current = 1;
      }
      tempRef.current = next;
      setTemp(next);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [disabled, stopped]);

  const handleStopHeat = () => {
    if (disabled || stopped) return;
    setStopped(true);
    const val = Math.round(tempRef.current);
    if (val >= 55 && val <= 80) {
      soundEngine.playSizzle();
    } else {
      soundEngine.playOops();
    }
    onSubmitAction({ action: 'fry', meterValue: val });
  };

  return (
    <div className="rounded-2xl bg-[#FFE5D4] border-2 border-[#3B2322] p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Flame className="w-4 h-4 text-[#EA580C]" />
          <span className="font-display font-extrabold text-sm text-[#3B2322]">
            Cooking Pan — Heat Control
          </span>
        </div>
        <span className="text-[11px] font-extrabold text-[#9A3412]">
          Stop in Golden Zone!
        </span>
      </div>

      {/* Sizzling Pan Visual */}
      <div className="h-14 rounded-2xl bg-[#3B2322] border-2 border-[#3B2322] flex items-center justify-center gap-3 relative overflow-hidden">
        {bowl.slice(0, 3).map((id) => (
          <div key={id} className="animate-pop-bounce">
            <IngredientIllustration id={id} className="w-8 h-8" />
          </div>
        ))}
        <span className="absolute right-3 text-[11px] font-mono-tabular font-extrabold text-[#FFE169]">
          {Math.round(temp * 2.2 + 80)}°F
        </span>
      </div>

      {/* Temperature Gauge */}
      <div className="relative h-8 rounded-full bg-white border-2 border-[#3B2322] overflow-hidden">
        {/* Cold 0..35 */}
        <div
          className="absolute inset-y-0 left-0 bg-[#E0F2FE]"
          style={{ width: '35%' }}
        />
        {/* Golden Sizzle Zone 55..80 */}
        <div
          className="absolute inset-y-0 bg-[#FFE169] border-x-2 border-[#D97706]"
          style={{ left: '55%', width: '25%' }}
        />
        {/* Burn Zone 80..100 */}
        <div
          className="absolute inset-y-0 right-0 bg-[#FFD6E0]"
          style={{ width: '20%' }}
        />
        {/* Heat Needle */}
        <div
          className="absolute top-0 bottom-0 w-3 -ml-1.5 bg-[#EA580C] border-x-2 border-[#3B2322] rounded-sm"
          style={{ left: `${temp}%` }}
        />
      </div>

      <button
        type="button"
        disabled={disabled || stopped}
        onClick={handleStopHeat}
        className="w-full min-h-[48px] py-3 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white font-display font-extrabold text-sm game-btn cursor-pointer touch-none"
      >
        {stopped ? 'Heat Locked!' : 'STOP HEAT!'}
      </button>
    </div>
  );
};

/**
 * 4. PLATING — Drag (or tap) 3 dish pieces into the 3 spots on the Serving Plate!
 */
const PLATE_SLOTS = [
  { id: 0, label: 'Base' },
  { id: 1, label: 'Center' },
  { id: 2, label: 'Garnish' },
];

export const PlatingMiniGame: React.FC<MiniGameProps> = ({
  bowl,
  disabled,
  onSubmitAction,
}) => {
  const plateItems = bowl.slice(0, 3);
  const targetCount = Math.max(1, plateItems.length);
  const [placedSlots, setPlacedSlots] = useState<Array<string | null>>([
    null,
    null,
    null,
  ]);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);

  // Unified pointer drag state (mouse + mobile touch)
  const [dragState, setDragState] = useState<{
    itemIdx: number;
    ingId: string;
    x: number;
    y: number;
  } | null>(null);
  const slotRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const pointerStartRef = useRef<{ x: number; y: number; itemIdx: number; ingId: string } | null>(null);

  const usedIndices = new Set(
    placedSlots.map((val) => (val ? Number(val.split(':')[0]) : -1)).filter((i) => i >= 0)
  );

  const placeItemInSlot = (itemIdx: number, ingId: string, slotIdx: number) => {
    if (disabled || submitted) return;
    if (usedIndices.has(itemIdx) || placedSlots[slotIdx] !== null) return;

    const next = [...placedSlots];
    next[slotIdx] = `${itemIdx}:${ingId}`;
    setPlacedSlots(next);
    setSelectedIdx(null);
    soundEngine.playPop();

    const filledCount = next.filter(Boolean).length;
    if (filledCount >= targetCount) {
      setSubmitted(true);
      soundEngine.playSizzle();
      // Reward full 3 if player filled all available items on their plate cleanly
      onSubmitAction({ action: 'plate', placedCount: Math.max(filledCount, 3) });
    }
  };

  const dragStateRef = useRef(dragState);
  dragStateRef.current = dragState;
  const placeItemRef = useRef(placeItemInSlot);
  placeItemRef.current = placeItemInSlot;

  useEffect(() => {
    if (!dragState) return;

    const handleMove = (e: PointerEvent) => {
      setDragState((prev) => (prev ? { ...prev, x: e.clientX, y: e.clientY } : null));
    };

    const handleUp = (e: PointerEvent) => {
      const current = dragStateRef.current;
      setDragState(null);
      if (!current) return;
      for (let i = 0; i < PLATE_SLOTS.length; i++) {
        const el = slotRefs.current[i];
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (
          e.clientX >= rect.left - 12 &&
          e.clientX <= rect.right + 12 &&
          e.clientY >= rect.top - 12 &&
          e.clientY <= rect.bottom + 12
        ) {
          placeItemRef.current(current.itemIdx, current.ingId, i);
          break;
        }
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
  }, [Boolean(dragState)]);

  return (
    <div className="rounded-2xl bg-[#CFF5E7] border-2 border-[#3B2322] p-4 space-y-3 relative select-none">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Utensils className="w-4 h-4 text-[#0E6B4F]" />
          <span className="font-display font-extrabold text-sm text-[#3B2322]">
            Serving Plate — Drag to Plate
          </span>
        </div>
        <span className="text-[11px] font-extrabold text-[#0E6B4F]">
          {placedSlots.filter(Boolean).length}/{targetCount} placed
        </span>
      </div>

      {/* Ceramic Plate with 3 target spots */}
      <div className="rounded-full bg-white border-[3px] border-[#3B2322] shadow-[inset_0_3px_0_rgba(59,35,34,0.08)] py-3 px-4 grid grid-cols-3 gap-2">
        {PLATE_SLOTS.map((slot, slotIdx) => {
          const entry = placedSlots[slotIdx];
          const placedIngId = entry ? entry.split(':')[1] : null;
          const isTargetable = !placedIngId && (dragState !== null || selectedIdx !== null);

          return (
            <button
              key={slot.id}
              ref={(el) => {
                slotRefs.current[slotIdx] = el;
              }}
              type="button"
              disabled={disabled || submitted || Boolean(placedIngId)}
              onClick={() => {
                if (selectedIdx !== null && plateItems[selectedIdx]) {
                  placeItemInSlot(selectedIdx, plateItems[selectedIdx], slotIdx);
                } else {
                  const firstUnused = plateItems.findIndex((_, idx) => !usedIndices.has(idx));
                  if (firstUnused !== -1) {
                    placeItemInSlot(firstUnused, plateItems[firstUnused], slotIdx);
                  }
                }
              }}
              className={`h-16 rounded-2xl border-2 flex flex-col items-center justify-center transition-all cursor-pointer ${
                placedIngId
                  ? 'bg-[#FFF8EE] border-[#159A73]'
                  : isTargetable
                    ? 'bg-[#FFF3B0] border-dashed border-[#FF4D7D] scale-105'
                    : 'bg-[#FFFDF9] border-dashed border-[#3B2322]/30 hover:border-[#3B2322]'
              }`}
            >
              {placedIngId ? (
                <>
                  <IngredientIllustration id={placedIngId} className="w-8 h-8 animate-pop-bounce" />
                  <Check className="w-3 h-3 text-[#159A73]" />
                </>
              ) : (
                <span className="text-[10px] font-extrabold text-[#765855]">
                  {slot.label}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Draggable Food Tokens */}
      <div className="flex items-center justify-center gap-2.5 flex-wrap touch-none">
        {plateItems.map((ingId, idx) => {
          const isUsed = usedIndices.has(idx);
          const isSelected = selectedIdx === idx;
          return (
            <button
              key={`${ingId}-${idx}`}
              type="button"
              disabled={disabled || submitted || isUsed}
              onPointerDown={(e) => {
                if (disabled || submitted || isUsed) return;
                pointerStartRef.current = { x: e.clientX, y: e.clientY, itemIdx: idx, ingId };
                setDragState({ itemIdx: idx, ingId, x: e.clientX, y: e.clientY });
              }}
              onClick={() => {
                if (disabled || submitted || isUsed) return;
                setSelectedIdx(isSelected ? null : idx);
              }}
              className={`min-h-[48px] px-3 py-2.5 rounded-xl border-2 flex items-center gap-1.5 text-xs font-extrabold transition-all touch-none ${
                isUsed
                  ? 'opacity-35 bg-white border-[#D8C5B8] cursor-default'
                  : isSelected
                    ? 'bg-[#FFF3B0] border-[#FF4D7D] -translate-y-0.5 cursor-grab'
                    : 'bg-white border-[#3B2322] shadow-[0_2px_0_#3B2322] hover:bg-[#FFF8EE] cursor-grab active:cursor-grabbing'
              }`}
            >
              <IngredientIllustration id={ingId} className="w-6 h-6 pointer-events-none" />
              <span className="pointer-events-none">
                {INGREDIENT_MAP[ingId]?.name ?? ingId}
              </span>
            </button>
          );
        })}
      </div>

      {submitted && (
        <div className="flex items-center justify-center gap-1.5 text-xs font-extrabold text-[#0E6B4F]">
          <Sparkles className="w-4 h-4" />
          <span>Plated to perfection!</span>
        </div>
      )}

      {/* Floating Drag Ghost */}
      {dragState && (
        <div
          className="fixed z-50 pointer-events-none -translate-x-1/2 -translate-y-1/2 w-14 h-14 rounded-2xl bg-white border-2 border-[#FF4D7D] shadow-xl flex items-center justify-center scale-110"
          style={{ left: dragState.x, top: dragState.y }}
        >
          <IngredientIllustration id={dragState.ingId} className="w-10 h-10" />
        </div>
      )}
    </div>
  );
};
