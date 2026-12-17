import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChefHat,
  Flame,
  GraduationCap,
  Play,
  Sparkles,
  Utensils,
  X,
} from 'lucide-react';
import {
  ALL_RECIPES,
  COOKING_ACTIONS,
  INGREDIENT_MAP,
  KITCHEN_DISASTERS,
  RECIPES,
} from '../../shared/catalog.ts';
import type { PlayerProfilePublic, Recipe } from '../../shared/types.ts';
import { soundEngine } from '../utils/soundEngine.ts';

interface PracticeTutorialModalProps {
  open: boolean;
  onClose: () => void;
  profile: PlayerProfilePublic | null;
  onClaimTutorialReward: () => void;
  onToggleHints: (enabled: boolean) => void;
}

const TUTORIAL_STEPS = [
  {
    title: '1. Welcome to Kitchen Buddy Academy',
    body: 'Kitchen Panic is a 3-chef real-time party! Each round gives you a recipe ticket, a ticking clock, and surprise kitchen disasters.',
    tip: 'Practice here as long as you want — Solo Practice never affects your Ranked stats.',
  },
  {
    title: '2. Read Your Order Ticket',
    body: 'Every dish shows 4 Required Ingredients, 1 Secret Bonus Garnish (+30 pts), and 1 Decoy Trap (-20 pts) to avoid!',
    tip: 'Avoid the red Decoy Trap ingredient or you will lose bonus accuracy points.',
  },
  {
    title: '3. Gather Ingredients into Your Bowl',
    body: 'Tap ingredients on the Pantry Shelf to add them to your Prep Bowl. Tap a bowl pill anytime to remove a mistake.',
    tip: 'In live 3-player matches, your bowl stays secret from rivals and spectators until you serve!',
  },
  {
    title: '4. Master the Cooking Stations',
    body: 'Complete Chop, Mix, Fry, or Plate mini-games for gourmet bonus points! You can tap buttons or swipe on mobile.',
    tip: 'Even if you miss timing slightly, finishing prep earns extra station points.',
  },
  {
    title: '5. Survive Kitchen Disasters',
    body: 'When Stove Fires, Hungry Pigeons, Tomato Attacks, Butter Slips, Blenders, or Power Outages strike, beat the mini-challenge fast!',
    tip: 'Clearing disasters grants bonus points instead of losing points or dropping an ingredient.',
  },
  {
    title: '6. Serve Fast for Speed Bonuses',
    body: 'Hit Serve Dish as soon as your bowl matches! Faster exact submissions earn higher speed bonuses.',
    tip: 'Once all 3 chefs serve (or time hits zero), the tasting panel scores every plate.',
  },
  {
    title: '7. Climb the Podium & Claim Rewards',
    body: 'After the final round, 3rd → 2nd → 1st place chefs take the podium with funny awards, Coins, XP, and Challenge progress!',
    tip: 'Claim your one-time Kitchen Buddy Graduation Pack (+50 Coins, Emote & Apron) below!',
  },
];

export const PracticeTutorialModal: React.FC<PracticeTutorialModalProps> = ({
  open,
  onClose,
  profile,
  onClaimTutorialReward,
  onToggleHints,
}) => {
  const [tab, setTab] = useState<'tutorial' | 'practice' | 'guide'>('tutorial');
  const [stepIdx, setStepIdx] = useState(0);
  const [practiceRecipe, setPracticeRecipe] = useState<Recipe>(RECIPES[0]);
  const [practiceBowl, setPracticeBowl] = useState<string[]>([]);
  const [practiceActionDone, setPracticeActionDone] = useState<string[]>([]);
  const [practiceFeedback, setPracticeFeedback] = useState<string | null>(null);
  const [practiceFireLeft, setPracticeFireLeft] = useState(0);
  const [search, setSearch] = useState('');

  const filteredGuide = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ALL_RECIPES.filter(
      (r) =>
        !q ||
        r.name.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q)
    );
  }, [search]);

  if (!open) return null;

  const currentStep = TUTORIAL_STEPS[stepIdx];
  const practiceOptions = Array.from(
    new Set([
      ...practiceRecipe.requiredIngredients,
      practiceRecipe.bonusIngredient,
      practiceRecipe.decoyTrap,
    ])
  );

  const handlePracticeSubmit = () => {
    const hasAllReq = practiceRecipe.requiredIngredients.every((id) =>
      practiceBowl.includes(id)
    );
    const hitDecoy = practiceBowl.includes(practiceRecipe.decoyTrap);
    const hasBonus = practiceBowl.includes(practiceRecipe.bonusIngredient);
    if (hitDecoy) {
      soundEngine.playMistake();
      setPracticeFeedback('Oops! That plate has the Decoy Trap inside. Remove it and retry!');
    } else if (hasAllReq && hasBonus) {
      soundEngine.playRecipeComplete();
      setPracticeFeedback('Michelin Miracle! Exact ingredients + Secret Bonus Garnish!');
    } else if (hasAllReq) {
      soundEngine.playRecipeComplete();
      setPracticeFeedback('Delicious Exact Dish! Try adding the Bonus Garnish too next time.');
    } else {
      soundEngine.playMistake();
      setPracticeFeedback('Still missing one or more Required Ingredients — check the ticket!');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Kitchen Buddy Tutorial & Solo Practice"
      className="fixed inset-0 z-50 bg-[#3B2322]/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
    >
      <div className="w-full max-w-4xl rounded-[2rem] bg-[#FFF8EE] border-[3px] border-[#3B2322] shadow-[0_10px_0_rgba(59,35,34,0.25)] overflow-hidden my-auto max-h-[94vh] flex flex-col">
        {/* Header */}
        <div className="bg-[#CFF5E7] border-b-[2.5px] border-[#3B2322] px-5 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white border-2 border-[#3B2322] flex items-center justify-center text-[#159A73]">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-extrabold text-[#3B2322]">
                Kitchen Buddy Academy &amp; Solo Practice
              </h2>
              <p className="text-xs font-bold text-[#0E6B4F]">
                Zero pressure training! Solo practice never affects ranked stats or leaderboards.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {profile && (
              <label className="px-3 py-2 rounded-xl bg-white border-2 border-[#3B2322] text-xs font-extrabold flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={profile.hintsEnabled}
                  onChange={(e) => onToggleHints(e.target.checked)}
                  className="w-4 h-4 accent-[#159A73]"
                />
                In-Match Hints
              </label>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Practice & Tutorial"
              className="w-11 h-11 rounded-xl bg-white hover:bg-[#FFE3E6] game-btn flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="px-5 pt-3 pb-3 bg-white border-b border-[#3B2322]/15 flex flex-wrap gap-2">
          {(
            [
              { id: 'tutorial', label: '7-Step Interactive Tutorial', icon: Sparkles },
              { id: 'practice', label: 'Solo Practice Kitchen', icon: Utensils },
              { id: 'guide', label: 'Recipe Learning Guide', icon: BookOpen },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  soundEngine.playPop();
                  setTab(t.id);
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold border-2 flex items-center gap-1.5 cursor-pointer min-h-[42px] ${
                  tab === t.id
                    ? 'bg-[#3B2322] text-white border-[#3B2322]'
                    : 'bg-[#FFF8EE] text-[#3B2322] border-[#E5CFC2]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {tab === 'tutorial' && (
            <div className="space-y-4">
              <div className="flex gap-1.5">
                {TUTORIAL_STEPS.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setStepIdx(idx)}
                    aria-label={`Step ${idx + 1}`}
                    className={`flex-1 h-2.5 rounded-full cursor-pointer transition-colors ${
                      idx <= stepIdx ? 'bg-[#159A73]' : 'bg-[#E5CFC2]'
                    }`}
                  />
                ))}
              </div>

              <div className="rounded-3xl bg-white game-card p-6 space-y-3">
                <div className="flex items-center gap-2 text-xs font-extrabold text-[#159A73]">
                  <ChefHat className="w-4 h-4" /> Kitchen Buddy Step {stepIdx + 1} of{' '}
                  {TUTORIAL_STEPS.length}
                </div>
                <h3 className="font-display text-xl font-extrabold text-[#3B2322]">
                  {currentStep.title}
                </h3>
                <p className="text-sm font-semibold text-[#5D3F3D]">{currentStep.body}</p>
                <div className="rounded-2xl bg-[#FFF3B0]/70 border border-[#3B2322]/30 p-3 text-xs font-extrabold text-[#92400E]">
                  Buddy Tip: {currentStep.tip}
                </div>

                <div className="pt-2 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={stepIdx === 0}
                    onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
                    className="px-4 py-2 rounded-xl bg-white border-2 border-[#3B2322] text-xs font-extrabold disabled:opacity-40 cursor-pointer min-h-[44px]"
                  >
                    Previous Step
                  </button>

                  {stepIdx < TUTORIAL_STEPS.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playPop();
                        setStepIdx((i) => i + 1);
                      }}
                      className="px-5 py-2 rounded-xl bg-[#159A73] text-white font-display font-extrabold text-xs game-btn cursor-pointer min-h-[44px]"
                    >
                      Next Step →
                    </button>
                  ) : profile?.tutorialRewardClaimed ? (
                    <span className="px-4 py-2 rounded-xl bg-[#CFF5E7] text-[#0E6B4F] text-xs font-extrabold flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" /> Graduation Pack Claimed!
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playRecipeComplete();
                        onClaimTutorialReward();
                      }}
                      className="px-5 py-2.5 rounded-xl bg-[#FF4D7D] text-white font-display font-extrabold text-xs game-btn cursor-pointer min-h-[44px]"
                    >
                      Claim +50 Coins, Buddy Emote &amp; Apron!
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === 'practice' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <select
                  value={practiceRecipe.id}
                  onChange={(e) => {
                    const next = RECIPES.find((r) => r.id === e.target.value) ?? RECIPES[0];
                    setPracticeRecipe(next);
                    setPracticeBowl([]);
                    setPracticeActionDone([]);
                    setPracticeFeedback(null);
                  }}
                  className="rounded-xl border-2 border-[#3B2322] px-3 py-2 text-xs font-extrabold bg-white min-h-[44px]"
                >
                  {RECIPES.map((r) => (
                    <option key={r.id} value={r.id}>
                      Practice: {r.name}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playDisasterAlert('STOVE_FIRE');
                    setPracticeFireLeft(5);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-[#FFD6E0] text-[#9F1239] text-xs font-extrabold game-btn flex items-center gap-1.5 cursor-pointer min-h-[44px]"
                >
                  <Flame className="w-4 h-4" /> Simulate Stove Fire Drill
                </button>
              </div>

              {practiceFireLeft > 0 && (
                <div className="rounded-2xl bg-[#FFE3E6] border-2 border-[#E11D48] p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-display font-extrabold text-sm text-[#9F1239]">
                      Practice Disaster: Tap Extinguisher ({practiceFireLeft} left)!
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playExtinguishSpray();
                      const next = practiceFireLeft - 1;
                      setPracticeFireLeft(next);
                      if (next === 0) {
                        soundEngine.playDisasterFix();
                        setPracticeFeedback('Fire Extinguished! Great emergency reflexes!');
                      }
                    }}
                    className="px-4 py-2 rounded-xl bg-[#E11D48] text-white text-xs font-extrabold game-btn cursor-pointer min-h-[44px]"
                  >
                    Spray!
                  </button>
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="rounded-2xl bg-white game-card p-4 space-y-2">
                  <h3 className="font-display font-extrabold text-sm text-[#3B2322]">
                    Order Ticket: {practiceRecipe.name}
                  </h3>
                  <p className="text-xs font-bold text-[#765855]">
                    Required:{' '}
                    {practiceRecipe.requiredIngredients
                      .map((id) => INGREDIENT_MAP[id]?.name ?? id)
                      .join(', ')}
                  </p>
                  <p className="text-xs font-bold text-[#159A73]">
                    Bonus Garnish: {INGREDIENT_MAP[practiceRecipe.bonusIngredient]?.name}
                  </p>
                  <p className="text-xs font-bold text-[#E11D48]">
                    Avoid Trap: {INGREDIENT_MAP[practiceRecipe.decoyTrap]?.name}
                  </p>
                </div>

                <div className="rounded-2xl bg-white game-card p-4 space-y-2">
                  <h3 className="font-display font-extrabold text-sm text-[#3B2322]">
                    Tap Pantry Items ({practiceBowl.length}/6)
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {practiceOptions.map((id) => {
                      const inBowl = practiceBowl.includes(id);
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => {
                            soundEngine.playPlaceIngredient();
                            setPracticeBowl((b) =>
                              inBowl ? b.filter((x) => x !== id) : [...b, id].slice(0, 6)
                            );
                          }}
                          className={`px-3 py-2 rounded-xl border-2 text-xs font-extrabold cursor-pointer min-h-[40px] ${
                            inBowl
                              ? 'bg-[#CFF5E7] border-[#159A73]'
                              : 'bg-[#FFF8EE] border-[#E5CFC2]'
                          }`}
                        >
                          {inBowl ? '✓ ' : '+ '}
                          {INGREDIENT_MAP[id]?.name ?? id}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-white game-card p-4 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-2">
                  {COOKING_ACTIONS.map((a) => {
                    const done = practiceActionDone.includes(a.id);
                    return (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => {
                          if (a.id === 'chop') soundEngine.playChop();
                          else if (a.id === 'mix') soundEngine.playMix();
                          else if (a.id === 'fry') soundEngine.playSizzle();
                          else soundEngine.playBell();
                          if (!done) setPracticeActionDone((d) => [...d, a.id]);
                        }}
                        className={`px-3 py-2 rounded-xl border-2 text-xs font-extrabold cursor-pointer min-h-[40px] ${
                          done ? 'bg-[#FFF3B0] border-[#3B2322]' : 'bg-[#FFF8EE] border-[#E5CFC2]'
                        }`}
                      >
                        {done ? '★ ' : ''}
                        {a.label}
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={handlePracticeSubmit}
                  className="px-5 py-2.5 rounded-xl bg-[#FF4D7D] text-white font-display font-extrabold text-xs game-btn flex items-center gap-1.5 cursor-pointer min-h-[44px]"
                >
                  <Play className="w-3.5 h-3.5" /> Test Serve Dish
                </button>
              </div>

              {practiceFeedback && (
                <div className="rounded-2xl bg-[#FFF3B0] border-2 border-[#3B2322] p-3 text-xs font-extrabold text-[#3B2322]">
                  {practiceFeedback}
                </div>
              )}
            </div>
          )}

          {tab === 'guide' && (
            <div className="space-y-3">
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search recipes by name or category..."
                className="w-full rounded-xl border-2 border-[#3B2322] px-3.5 py-2.5 text-sm font-bold bg-white"
              />
              <div className="grid sm:grid-cols-2 gap-3">
                {filteredGuide.map((r) => (
                  <div key={r.id} className="rounded-2xl bg-white border-2 border-[#E5CFC2] p-3.5 space-y-1.5">
                    <div className="flex justify-between items-center">
                      <h3 className="font-display font-extrabold text-sm text-[#3B2322]">{r.name}</h3>
                      <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-[#FFF8EE] border border-[#E5CFC2]">
                        {r.category}
                      </span>
                    </div>
                    <p className="text-[11px] font-bold text-[#765855]">{r.tagline}</p>
                    <p className="text-[11px] font-extrabold text-[#159A73]">
                      Needs: {r.requiredIngredients.map((id) => INGREDIENT_MAP[id]?.name ?? id).join(', ')}
                    </p>
                    <p className="text-[11px] font-bold text-[#D97706]">
                      Bonus: {INGREDIENT_MAP[r.bonusIngredient]?.name ?? r.bonusIngredient} · Avoid: {INGREDIENT_MAP[r.decoyTrap]?.name ?? r.decoyTrap}
                    </p>
                  </div>
                ))}
              </div>
              <div className="rounded-2xl bg-[#FFFDF9] border-2 border-[#E5CFC2] p-4 space-y-1.5">
                <h4 className="font-display font-extrabold text-sm text-[#3B2322]">
                  Disaster Survival Quick Reference ({KITCHEN_DISASTERS.length})
                </h4>
                {KITCHEN_DISASTERS.map((d) => (
                  <p key={d.id} className="text-xs font-bold text-[#5D3F3D]">
                    • <strong>{d.title}</strong>: {d.effectHint}
                  </p>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
