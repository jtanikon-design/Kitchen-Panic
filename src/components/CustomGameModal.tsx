import React, { useState } from 'react';
import { Sliders, Sparkles, X } from 'lucide-react';
import {
  ALL_RECIPES,
  BUILTIN_CUSTOM_CHALLENGE_PRESETS,
  DEFAULT_ROOM_CONFIG,
  SPECIAL_GAME_MODES,
} from '../../shared/catalog.ts';
import type {
  ChaosLevel,
  DifficultyTier,
  RecipeFilterMode,
  RoomGameConfig,
  SpecialGameModeId,
} from '../../shared/types.ts';
import { soundEngine } from '../utils/soundEngine.ts';

interface CustomGameModalProps {
  open: boolean;
  onClose: () => void;
  initialConfig?: RoomGameConfig;
  mode: 'create_room' | 'update_room';
  onApplyConfig: (config: RoomGameConfig) => void;
  onSavePreset?: (
    title: string,
    description: string,
    config: RoomGameConfig,
    isPublic: boolean
  ) => void;
}

export const CustomGameModal: React.FC<CustomGameModalProps> = ({
  open,
  onClose,
  initialConfig,
  mode,
  onApplyConfig,
  onSavePreset,
}) => {
  const [config, setConfig] = useState<RoomGameConfig>(
    () => initialConfig ?? { ...DEFAULT_ROOM_CONFIG }
  );
  const [presetTitle, setPresetTitle] = useState('');
  const [presetDesc, setPresetDesc] = useState('');
  const [isPublic, setIsPublic] = useState(true);

  if (!open) return null;

  const isCustomOrParty =
    config.mode !== 'standard' ||
    config.rounds !== 5 ||
    config.cookingSeconds !== 30 ||
    config.difficulty !== 'normal' ||
    config.chaosLevel !== 'normal' ||
    config.recipeFilter !== 'all' ||
    !config.speedBonusEnabled ||
    !config.perfectBonusEnabled ||
    !config.mistakePenaltyEnabled ||
    config.teamScoring ||
    config.mysteryIngredients;

  const finalizedConfig: RoomGameConfig = {
    ...config,
    isCustom: isCustomOrParty,
    isRanked: !isCustomOrParty,
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Custom Game Rules Creator"
      className="fixed inset-0 z-50 bg-[#3B2322]/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
    >
      <div className="w-full max-w-4xl rounded-[2rem] bg-[#FFF8EE] border-[3px] border-[#3B2322] shadow-[0_10px_0_rgba(59,35,34,0.25)] overflow-hidden my-auto max-h-[94vh] flex flex-col">
        <div className="bg-[#EAE0FF] border-b-[2.5px] border-[#3B2322] px-5 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white border-2 border-[#3B2322] flex items-center justify-center text-[#7C4DFF]">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-extrabold text-[#3B2322]">
                Custom Kitchen Rules Creator
              </h2>
              <p className="text-xs font-bold text-[#5B21B6]">
                {finalizedConfig.isRanked
                  ? 'Standard Ranked Ruleset'
                  : 'Custom Unranked Ruleset — excluded from Ranked Leaderboards'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Custom Rules"
            className="w-11 h-11 rounded-xl bg-white hover:bg-[#FFE3E6] game-btn flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Ready-made Presets */}
          <div className="space-y-2">
            <h3 className="font-display font-extrabold text-sm text-[#3B2322]">
              Quick Challenge Presets
            </h3>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {BUILTIN_CUSTOM_CHALLENGE_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playPop();
                    setConfig({ ...p.config, presetName: p.title });
                  }}
                  className="rounded-2xl bg-white hover:bg-[#FFF3B0] border-2 border-[#3B2322] p-3 text-left cursor-pointer"
                >
                  <p className="font-display font-extrabold text-xs text-[#3B2322]">{p.title}</p>
                  <p className="text-[11px] font-bold text-[#765855] mt-0.5">{p.description}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Core Sliders & Options */}
          <div className="grid sm:grid-cols-2 gap-4 rounded-3xl bg-white game-card p-5">
            <div className="space-y-1.5">
              <label className="text-xs font-extrabold text-[#765855]">Game Mode</label>
              <select
                value={config.mode}
                onChange={(e) => setConfig({ ...config, mode: e.target.value as SpecialGameModeId })}
                className="w-full rounded-xl border-2 border-[#3B2322] px-3 py-2.5 text-sm font-bold bg-[#FFF8EE]"
              >
                {SPECIAL_GAME_MODES.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.badgeEmoji} {m.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-extrabold text-[#765855]">Rounds per Match</label>
              <div className="flex gap-2">
                {([3, 5, 7] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setConfig({ ...config, rounds: r })}
                    className={`flex-1 py-2 rounded-xl border-2 text-xs font-extrabold cursor-pointer min-h-[42px] ${
                      config.rounds === r
                        ? 'bg-[#3B2322] text-white border-[#3B2322]'
                        : 'bg-[#FFF8EE] border-[#E5CFC2]'
                    }`}
                  >
                    {r} Rounds
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-extrabold text-[#765855]">Round Timer</label>
              <div className="flex gap-2">
                {([15, 30, 45, 60] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setConfig({ ...config, cookingSeconds: s })}
                    className={`flex-1 py-2 rounded-xl border-2 text-xs font-extrabold cursor-pointer min-h-[42px] ${
                      config.cookingSeconds === s
                        ? 'bg-[#FF4D7D] text-white border-[#3B2322]'
                        : 'bg-[#FFF8EE] border-[#E5CFC2]'
                    }`}
                  >
                    {s}s
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-extrabold text-[#765855]">Disaster Chaos Level</label>
              <div className="flex gap-2">
                {(['off', 'normal', 'maximum'] as ChaosLevel[]).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setConfig({ ...config, chaosLevel: c })}
                    className={`flex-1 py-2 rounded-xl border-2 text-xs font-extrabold uppercase cursor-pointer min-h-[42px] ${
                      config.chaosLevel === c
                        ? 'bg-[#7C4DFF] text-white border-[#3B2322]'
                        : 'bg-[#FFF8EE] border-[#E5CFC2]'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-extrabold text-[#765855]">Recipe Difficulty</label>
              <select
                value={config.difficulty}
                onChange={(e) => setConfig({ ...config, difficulty: e.target.value as DifficultyTier })}
                className="w-full rounded-xl border-2 border-[#3B2322] px-3 py-2.5 text-sm font-bold bg-[#FFF8EE]"
              >
                <option value="easy">Easy</option>
                <option value="normal">Normal</option>
                <option value="hard">Hard</option>
                <option value="extreme">Extreme</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-extrabold text-[#765855]">Recipe Pool Filter</label>
              <select
                value={config.recipeFilter}
                onChange={(e) => setConfig({ ...config, recipeFilter: e.target.value as RecipeFilterMode })}
                className="w-full rounded-xl border-2 border-[#3B2322] px-3 py-2.5 text-sm font-bold bg-[#FFF8EE]"
              >
                <option value="all">All Recipes</option>
                <option value="fast_food">Fast Food Only</option>
                <option value="desserts">Desserts &amp; Sweet Treats</option>
                <option value="indian">Indian Favorites</option>
                <option value="drinks">Drinks Bar</option>
                <option value="random">Wild Random Shuffle</option>
                <option value="selected">Hand-Picked Recipes</option>
              </select>
            </div>

            {config.recipeFilter === 'selected' && (
              <div className="sm:col-span-2 space-y-2">
                <label className="text-xs font-extrabold text-[#765855]">
                  Select Up to 12 Recipes ({config.selectedRecipeIds.length}/12)
                </label>
                <div className="max-h-32 overflow-y-auto flex flex-wrap gap-1.5 p-2 rounded-xl bg-[#FFF8EE] border border-[#E5CFC2]">
                  {ALL_RECIPES.map((r) => {
                    const checked = config.selectedRecipeIds.includes(r.id);
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => {
                          const next = checked
                            ? config.selectedRecipeIds.filter((x) => x !== r.id)
                            : [...config.selectedRecipeIds, r.id].slice(0, 12);
                          setConfig({ ...config, selectedRecipeIds: next });
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold border cursor-pointer ${
                          checked
                            ? 'bg-[#CFF5E7] border-[#159A73] text-[#0E6B4F]'
                            : 'bg-white border-[#E5CFC2]'
                        }`}
                      >
                        {r.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="sm:col-span-2 grid sm:grid-cols-3 gap-2.5 pt-2 border-t border-[#3B2322]/10">
              {(
                [
                  ['speedBonusEnabled', 'Speed Bonus'],
                  ['perfectBonusEnabled', 'Perfect Match Bonus'],
                  ['mistakePenaltyEnabled', 'Mistake Penalty'],
                  ['teamScoring', 'Shared Team Pot'],
                  ['mysteryIngredients', 'Mystery Ingredients'],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="flex items-center gap-2 text-xs font-extrabold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config[key]}
                    onChange={(e) => setConfig({ ...config, [key]: e.target.checked })}
                    className="w-4 h-4 accent-[#7C4DFF]"
                  />
                  {label}
                </label>
              ))}
            </div>
          </div>

          {/* Save Preset to Library / Community */}
          {onSavePreset && (
            <div className="rounded-2xl bg-white border-2 border-[#E5CFC2] p-4 space-y-2.5">
              <h3 className="font-display font-extrabold text-sm text-[#3B2322] flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#FF4D7D]" /> Save &amp; Share Custom Preset
              </h3>
              <div className="grid sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  maxLength={36}
                  value={presetTitle}
                  onChange={(e) => setPresetTitle(e.target.value)}
                  placeholder="Preset Title (e.g. Friday Dessert Sprint)"
                  className="rounded-xl border-2 border-[#3B2322] px-3 py-2 text-xs font-bold bg-[#FFF8EE]"
                />
                <input
                  type="text"
                  maxLength={140}
                  value={presetDesc}
                  onChange={(e) => setPresetDesc(e.target.value)}
                  placeholder="Short rules description"
                  className="rounded-xl border-2 border-[#3B2322] px-3 py-2 text-xs font-bold bg-[#FFF8EE]"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isPublic}
                    onChange={(e) => setIsPublic(e.target.checked)}
                    className="w-4 h-4 accent-[#159A73]"
                  />
                  Share publicly in Community Hub
                </label>
                <button
                  type="button"
                  onClick={() => {
                    if (!presetTitle.trim()) return;
                    onSavePreset(presetTitle.trim(), presetDesc.trim(), finalizedConfig, isPublic);
                    setPresetTitle('');
                    setPresetDesc('');
                  }}
                  className="px-4 py-2 rounded-xl bg-[#EAE0FF] text-[#4C1D95] text-xs font-extrabold game-btn cursor-pointer min-h-[40px]"
                >
                  Save Preset Code
                </button>
              </div>
            </div>
          )}

          {/* Apply / Launch */}
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl bg-white text-[#3B2322] font-display font-extrabold text-sm game-btn cursor-pointer min-h-[44px]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playPop();
                onApplyConfig(finalizedConfig);
                onClose();
              }}
              className="px-6 py-2.5 rounded-xl bg-[#FF4D7D] hover:bg-[#FF3369] text-white font-display font-extrabold text-sm game-btn cursor-pointer min-h-[44px]"
            >
              {mode === 'create_room' ? 'Create Kitchen with These Rules' : 'Update Kitchen Rules'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
