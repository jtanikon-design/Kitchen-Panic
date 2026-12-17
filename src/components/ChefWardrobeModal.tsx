import React, { useMemo, useState } from 'react';
import {
  Check,
  Coins,
  Gift,
  Lock,
  RotateCcw,
  Shuffle,
  Sparkles,
  X,
} from 'lucide-react';
import {
  CHEF_CHARACTERS,
  CHEF_MAP,
  COSMETIC_CATEGORY_LABELS,
  COSMETIC_ITEMS,
  COSMETIC_MAP,
  DAILY_LOGIN_COINS,
  DEFAULT_EQUIPPED_COSMETICS,
  RARITY_META,
} from '../../shared/catalog.ts';
import type {
  ChefId,
  CosmeticCategory,
  CosmeticItem,
  EquippedCosmetics,
  PlayerProfilePublic,
} from '../../shared/types.ts';
import { soundEngine } from '../utils/soundEngine.ts';
import { ChefAvatar } from './ChefAvatar.tsx';
import { ChefHatOverlay, ChefInsideLayersOverlay } from './ChefCosmeticsOverlay.tsx';

interface ChefWardrobeModalProps {
  open: boolean;
  onClose: () => void;
  profile: PlayerProfilePublic | null;
  initialChefId?: ChefId;
  onClaimDailyReward: () => void;
  onPurchaseCosmetic: (cosmeticId: string) => void;
  onEquipCosmetics: (cosmetics: EquippedCosmetics) => void;
}

const MiniCosmeticPreview: React.FC<{ item: CosmeticItem }> = ({ item }) => {
  const miniCosmetics: EquippedCosmetics = {
    hat: item.category === 'hat' ? item.id : null,
    outfit: item.category === 'outfit' ? item.id : 'classic_uniform',
    apron: item.category === 'apron' ? item.id : null,
    accessory: item.category === 'accessory' ? item.id : null,
    face: item.category === 'face' ? item.id : 'happy',
  };

  if (item.category === 'hat') {
    return (
      <div
        className="w-16 h-16 rounded-2xl border-2 border-[#3B2322] flex items-center justify-center p-1.5 shrink-0"
        style={{ backgroundColor: item.previewHex }}
      >
        <ChefHatOverlay hatId={item.id} />
      </div>
    );
  }

  return (
    <div
      className="relative w-16 h-16 rounded-2xl border-2 border-[#3B2322] overflow-hidden shrink-0"
      style={{ backgroundColor: item.previewHex }}
    >
      <div className="absolute inset-x-3 top-2 bottom-2 rounded-full bg-[#FFEAD5] border border-[#3B2322]/25" />
      <ChefInsideLayersOverlay cosmetics={miniCosmetics} />
    </div>
  );
};

export const ChefWardrobeModal: React.FC<ChefWardrobeModalProps> = ({
  open,
  onClose,
  profile,
  initialChefId = 'mochi',
  onClaimDailyReward,
  onPurchaseCosmetic,
  onEquipCosmetics,
}) => {
  const [category, setCategory] = useState<CosmeticCategory>('hat');
  const [previewChefId, setPreviewChefId] = useState<ChefId>(initialChefId);
  const [draftCosmetics, setDraftCosmetics] = useState<EquippedCosmetics>(
    () => profile?.equippedCosmetics ?? DEFAULT_EQUIPPED_COSMETICS
  );
  const [reactKey, setReactKey] = useState(0);

  const equipped = profile?.equippedCosmetics ?? DEFAULT_EQUIPPED_COSMETICS;
  const ownedSet = useMemo(
    () => new Set(profile?.unlockedCosmeticIds ?? ['chef_hat', 'classic_uniform', 'happy']),
    [profile?.unlockedCosmeticIds]
  );

  // Sync draft when modal opens or equipped changes from server
  React.useEffect(() => {
    if (open) {
      setPreviewChefId(initialChefId);
      setDraftCosmetics(profile?.equippedCosmetics ?? DEFAULT_EQUIPPED_COSMETICS);
    }
  }, [open, initialChefId, profile?.equippedCosmetics]);

  if (!open) return null;

  const coins = profile?.coins ?? 0;
  const categoryItems = COSMETIC_ITEMS.filter((item) => item.category === category);
  const chef = CHEF_MAP[previewChefId] ?? CHEF_MAP.mochi;

  const isOwned = (id: string | null) => (id === null ? true : ownedSet.has(id));
  const previewHasLocked =
    !isOwned(draftCosmetics.hat) ||
    !isOwned(draftCosmetics.outfit) ||
    !isOwned(draftCosmetics.apron) ||
    !isOwned(draftCosmetics.accessory) ||
    !isOwned(draftCosmetics.face);

  const matchesEquipped =
    draftCosmetics.hat === equipped.hat &&
    draftCosmetics.outfit === equipped.outfit &&
    draftCosmetics.apron === equipped.apron &&
    draftCosmetics.accessory === equipped.accessory &&
    draftCosmetics.face === equipped.face;

  const triggerPreview = (next: EquippedCosmetics) => {
    setDraftCosmetics(next);
    setReactKey((k) => k + 1);
    soundEngine.playWardrobeTry();
  };

  const handleSelectItem = (item: CosmeticItem) => {
    const next: EquippedCosmetics = { ...draftCosmetics };
    if (item.category === 'hat') next.hat = item.id;
    if (item.category === 'outfit') next.outfit = item.id;
    if (item.category === 'apron') next.apron = item.id;
    if (item.category === 'accessory') next.accessory = item.id;
    if (item.category === 'face') next.face = item.id;

    setDraftCosmetics(next);
    setReactKey((k) => k + 1);

    const nextAllOwned =
      isOwned(next.hat) &&
      isOwned(next.outfit) &&
      isOwned(next.apron) &&
      isOwned(next.accessory) &&
      isOwned(next.face);

    if (ownedSet.has(item.id) && nextAllOwned) {
      onEquipCosmetics(next);
    } else {
      soundEngine.playWardrobeTry();
    }
  };

  const handleClearSlot = (slot: 'hat' | 'apron' | 'accessory') => {
    const next: EquippedCosmetics = { ...draftCosmetics, [slot]: null };
    setDraftCosmetics(next);
    setReactKey((k) => k + 1);
    if (
      isOwned(next.hat) &&
      isOwned(next.outfit) &&
      isOwned(next.apron) &&
      isOwned(next.accessory) &&
      isOwned(next.face)
    ) {
      onEquipCosmetics(next);
    } else {
      soundEngine.playWardrobeTry();
    }
  };

  const handleRandomize = () => {
    const pickOwnedOrNull = (cat: CosmeticCategory, allowNull: boolean): string | null => {
      const owned = COSMETIC_ITEMS.filter((i) => i.category === cat && ownedSet.has(i.id));
      const pool: Array<string | null> = owned.map((i) => i.id);
      if (allowNull) pool.push(null);
      if (pool.length === 0) return null;
      return pool[Math.floor(Math.random() * pool.length)];
    };

    const randomized: EquippedCosmetics = {
      hat: pickOwnedOrNull('hat', true),
      outfit: pickOwnedOrNull('outfit', false) ?? 'classic_uniform',
      apron: pickOwnedOrNull('apron', true),
      accessory: pickOwnedOrNull('accessory', true),
      face: pickOwnedOrNull('face', false) ?? 'happy',
    };
    setDraftCosmetics(randomized);
    setReactKey((k) => k + 1);
    onEquipCosmetics(randomized);
  };

  const handleEquipDraft = () => {
    if (previewHasLocked) return;
    onEquipCosmetics(draftCosmetics);
    setReactKey((k) => k + 1);
  };

  const wornLabels = [
    { label: 'Hat', value: draftCosmetics.hat ? COSMETIC_MAP[draftCosmetics.hat]?.name : 'None' },
    { label: 'Outfit', value: COSMETIC_MAP[draftCosmetics.outfit]?.name ?? 'Chef Uniform' },
    { label: 'Apron', value: draftCosmetics.apron ? COSMETIC_MAP[draftCosmetics.apron]?.name : 'None' },
    {
      label: 'Accessory',
      value: draftCosmetics.accessory ? COSMETIC_MAP[draftCosmetics.accessory]?.name : 'None',
    },
    { label: 'Face', value: COSMETIC_MAP[draftCosmetics.face]?.name ?? 'Happy' },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Chef Wardrobe"
      className="fixed inset-0 z-50 bg-[#3B2322]/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
    >
      <div className="w-full max-w-5xl rounded-[2rem] bg-[#FFF8EE] border-[3px] border-[#3B2322] shadow-[0_10px_0_rgba(59,35,34,0.25)] overflow-hidden my-auto max-h-[94vh] flex flex-col">
        {/* Top Wardrobe Bar */}
        <div className="bg-[#FFD6E0] border-b-[2.5px] border-[#3B2322] px-5 sm:px-7 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white border-2 border-[#3B2322] shadow-[0_2px_0_#3B2322] flex items-center justify-center text-[#FF4D7D]">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#3B2322] leading-tight">
                Chef Wardrobe &amp; Toy Shop
              </h2>
              <p className="text-xs font-bold text-[#765855]">
                Mix hats, outfits, aprons, accessories &amp; silly expressions — try any item live!
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {profile?.dailyRewardAvailable && (
              <button
                type="button"
                onClick={onClaimDailyReward}
                className="px-3.5 py-2 rounded-xl bg-[#CFF5E7] hover:bg-[#B2EED8] text-[#0E6B4F] font-display font-extrabold text-xs game-btn flex items-center gap-1.5 cursor-pointer animate-pop-bounce"
              >
                <Gift className="w-4 h-4" />
                Claim Daily Gift (+{DAILY_LOGIN_COINS})
              </button>
            )}

            <div className="px-3.5 py-2 rounded-xl bg-[#FFF3B0] border-2 border-[#3B2322] shadow-[0_2px_0_#3B2322] flex items-center gap-1.5 font-mono-tabular font-extrabold text-sm text-[#3B2322]">
              <Coins className="w-4 h-4 text-[#D97706]" />
              <span>{coins} Coins</span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Chef Wardrobe"
              className="w-10 h-10 rounded-xl bg-white hover:bg-[#FFE3E6] text-[#3B2322] game-btn flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Main Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 grid lg:grid-cols-12 gap-6 items-start">
          {/* LEFT: Live Character Preview Stage */}
          <div className="lg:col-span-5 rounded-3xl bg-white game-card p-5 sm:p-6 flex flex-col items-center text-center space-y-4">
            <div className="w-full flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-[#D6336C]">
                Live Fitting Room
              </span>
              {previewHasLocked ? (
                <span className="px-2.5 py-0.5 rounded-lg bg-[#FFF3B0] border border-[#3B2322] text-[11px] font-extrabold text-[#92400E]">
                  Previewing Locked Item
                </span>
              ) : !matchesEquipped ? (
                <span className="px-2.5 py-0.5 rounded-lg bg-[#EAE0FF] border border-[#7C4DFF] text-[11px] font-extrabold text-[#5B21B6]">
                  Ready to Equip
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-lg bg-[#CFF5E7] border border-[#159A73] text-[11px] font-extrabold text-[#0E6B4F]">
                  Equipped Look
                </span>
              )}
            </div>

            {/* Spotlight Avatar */}
            <div
              className="pt-8 pb-5 px-8 rounded-[2rem] border-2 border-[#3B2322]/25 w-full flex flex-col items-center justify-center relative bg-gingham-mint"
            >
              <ChefAvatar
                chefId={previewChefId}
                size="2xl"
                cosmetics={draftCosmetics}
                reactKey={reactKey}
              />
              <p className="font-display font-extrabold text-lg text-[#3B2322] mt-3">
                {chef.name}
              </p>
              <p className="text-xs font-bold text-[#765855]">
                {ownedSet.size}/{COSMETIC_ITEMS.length} Wardrobe Items Unlocked
              </p>
            </div>

            {/* Switch Base Chef to Preview On */}
            <div className="w-full">
              <p className="text-[11px] font-extrabold text-[#765855] mb-2">
                Test Outfit on Any Chef
              </p>
              <div className="flex items-center justify-center gap-2">
                {CHEF_CHARACTERS.map((c) => {
                  const active = c.id === previewChefId;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playPop();
                        setPreviewChefId(c.id);
                        setReactKey((k) => k + 1);
                      }}
                      title={c.name}
                      className={`px-2.5 py-1 rounded-xl border-2 text-xs font-extrabold cursor-pointer transition-all ${
                        active
                          ? 'border-[#3B2322] bg-[#FFF3B0] shadow-[0_2px_0_#3B2322]'
                          : 'border-[#E5CFC2] bg-[#FFF8EE] hover:border-[#3B2322]'
                      }`}
                    >
                      {c.name.replace('Chef ', '')}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Equipped Breakdown */}
            <div className="w-full rounded-2xl bg-[#FFF8EE] border-2 border-[#E5CFC2] p-3 grid grid-cols-2 gap-1.5 text-left text-[11px]">
              {wornLabels.map((row) => (
                <div key={row.label} className="truncate">
                  <span className="font-bold text-[#765855]">{row.label}: </span>
                  <span className="font-extrabold text-[#3B2322]">{row.value}</span>
                </div>
              ))}
            </div>

            {/* Randomize & Save/Reset Actions */}
            <div className="w-full flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleRandomize}
                className="flex-1 py-2.5 px-4 rounded-xl bg-[#EAE0FF] hover:bg-[#DDD0FF] text-[#4C1D95] font-display font-extrabold text-xs game-btn flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Shuffle className="w-3.5 h-3.5" />
                Randomize Outfit
              </button>

              {!matchesEquipped && (
                <button
                  type="button"
                  onClick={() => triggerPreview(equipped)}
                  className="py-2.5 px-3.5 rounded-xl bg-white hover:bg-[#FFE3E6] text-[#3B2322] font-display font-extrabold text-xs game-btn flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset
                </button>
              )}

              {!previewHasLocked && !matchesEquipped && (
                <button
                  type="button"
                  onClick={handleEquipDraft}
                  className="w-full py-2.5 rounded-xl bg-[#FF4D7D] hover:bg-[#FF3369] text-white font-display font-extrabold text-sm game-btn cursor-pointer"
                >
                  Equip Combined Look
                </button>
              )}
            </div>
          </div>

          {/* RIGHT: Category Tabs & Shop Grid */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {COSMETIC_CATEGORY_LABELS.map((tab) => {
                  const active = tab.id === category;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playPop();
                        setCategory(tab.id);
                      }}
                      className={`px-3.5 py-2 rounded-xl text-xs font-extrabold border-2 transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[#3B2322] border-[#3B2322] text-white'
                          : 'bg-white border-[#E5CFC2] text-[#5D3F3D] hover:border-[#3B2322]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {(category === 'hat' || category === 'apron' || category === 'accessory') && (
                <button
                  type="button"
                  onClick={() => handleClearSlot(category)}
                  className="px-3 py-1.5 rounded-xl bg-white hover:bg-[#FFE5D4] border-2 border-[#3B2322]/40 text-xs font-extrabold text-[#3B2322] cursor-pointer"
                >
                  Wear None
                </button>
              )}
            </div>

            <div className="grid sm:grid-cols-2 gap-3.5">
              {categoryItems.map((item) => {
                const owned = ownedSet.has(item.id);
                const isPreviewing =
                  draftCosmetics[item.category] === item.id;
                const isEquipped = equipped[item.category] === item.id;
                const rarity = RARITY_META[item.rarity];
                const canAfford =
                  item.unlock.type === 'coins' && coins >= item.unlock.cost;

                return (
                  <div
                    key={item.id}
                    className={`rounded-2xl p-3.5 border-2 flex flex-col justify-between gap-3 transition-all ${
                      isEquipped
                        ? 'bg-[#F3FCF8] border-[#159A73] shadow-[0_3px_0_#159A73]'
                        : isPreviewing
                          ? 'bg-[#FFFDF2] border-[#3B2322] shadow-[0_3px_0_#3B2322]'
                          : 'bg-white border-[#E5CFC2] hover:border-[#3B2322]'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <MiniCosmeticPreview item={item} />

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1.5 mb-1">
                          <span
                            className="px-2 py-0.5 rounded-md border text-[10px] font-extrabold uppercase tracking-wider"
                            style={{
                              backgroundColor: rarity.bgHex,
                              color: rarity.textHex,
                              borderColor: rarity.borderHex,
                            }}
                          >
                            {rarity.label}
                          </span>

                          {isEquipped ? (
                            <span className="text-[11px] font-extrabold text-[#159A73] flex items-center gap-0.5">
                              <Check className="w-3.5 h-3.5" /> Equipped
                            </span>
                          ) : owned ? (
                            <span className="text-[11px] font-extrabold text-[#765855]">
                              Owned
                            </span>
                          ) : (
                            <span className="text-[11px] font-extrabold text-[#D97706] flex items-center gap-0.5">
                              <Lock className="w-3 h-3" /> Locked
                            </span>
                          )}
                        </div>

                        <h3 className="font-display font-extrabold text-sm text-[#3B2322] leading-tight">
                          {item.name}
                        </h3>
                        <p className="text-[11px] text-[#765855] mt-0.5 leading-snug">
                          {item.description}
                        </p>
                      </div>
                    </div>

                    {/* Action Row */}
                    <div className="flex items-center gap-2 pt-1 border-t border-[#3B2322]/10">
                      {owned ? (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              const next: EquippedCosmetics = {
                                ...draftCosmetics,
                                [item.category]: item.id,
                              };
                              triggerPreview(next);
                            }}
                            className="px-3 py-1.5 rounded-xl bg-[#FFF8EE] hover:bg-[#FFF3B0] border border-[#3B2322]/30 text-xs font-extrabold text-[#3B2322] cursor-pointer"
                          >
                            Preview
                          </button>
                          <button
                            type="button"
                            disabled={isEquipped && !previewHasLocked}
                            onClick={() => handleSelectItem(item)}
                            className={`flex-1 py-1.5 px-3 rounded-xl font-display font-extrabold text-xs game-btn cursor-pointer disabled:opacity-55 disabled:cursor-default ${
                              isEquipped
                                ? 'bg-[#CFF5E7] text-[#0E6B4F]'
                                : 'bg-[#FF4D7D] hover:bg-[#FF3369] text-white'
                            }`}
                          >
                            {isEquipped ? 'Equipped' : 'Equip'}
                          </button>
                        </>
                      ) : item.unlock.type === 'coins' ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleSelectItem(item)}
                            className="px-3 py-1.5 rounded-xl bg-[#FFF8EE] hover:bg-[#FFF3B0] border border-[#3B2322]/30 text-xs font-extrabold text-[#3B2322] cursor-pointer"
                          >
                            {isPreviewing ? 'Trying On' : 'Try On'}
                          </button>
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => onPurchaseCosmetic(item.id)}
                            className={`flex-1 py-1.5 px-3 rounded-xl font-display font-extrabold text-xs game-btn flex items-center justify-center gap-1 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                              canAfford
                                ? 'bg-[#FFF3B0] hover:bg-[#FFE97D] text-[#3B2322]'
                                : 'bg-[#F1F5F9] text-[#64748B]'
                            }`}
                          >
                            <Coins className="w-3.5 h-3.5 text-[#D97706]" />
                            Unlock ({item.unlock.cost})
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => handleSelectItem(item)}
                            className="px-3 py-1.5 rounded-xl bg-[#FFF8EE] hover:bg-[#FFF3B0] border border-[#3B2322]/30 text-xs font-extrabold text-[#3B2322] cursor-pointer shrink-0"
                          >
                            {isPreviewing ? 'Trying On' : 'Try On'}
                          </button>
                          <div className="flex-1 rounded-xl bg-[#EAE0FF]/65 border border-[#7C4DFF]/40 px-2.5 py-2 text-[10px] font-extrabold text-[#5B21B6] leading-tight">
                            {item.unlock.type === 'achievement' || item.unlock.type === 'milestone'
                              ? item.unlock.requirementLabel
                              : 'Starter Item'}
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
