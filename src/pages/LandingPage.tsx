import React, { useState } from 'react';
import {
  ArrowRight,
  ChefHat,
  ChevronLeft,
  ChevronRight,
  Coins,
  Flame,
  Shirt,
  Sparkles,
  Timer,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import {
  CHEF_CHARACTERS,
  INGREDIENT_MAP,
  KITCHEN_DISASTERS,
  RECIPE_CATEGORIES,
  RECIPES,
} from '../../shared/catalog.ts';
import type { ChefId, PlayerProfilePublic, RecipeCategory } from '../../shared/types.ts';
import { ChefAvatar } from '../components/ChefAvatar.tsx';
import {
  DisasterIllustration,
  DishIllustration,
  IngredientIllustration,
} from '../components/FoodIllustrations.tsx';
import {
  KitchenPanicCrest,
  TapedPolaroid,
  TornPaperEdge,
} from '../components/GameDecor.tsx';
import { soundEngine } from '../utils/soundEngine.ts';

interface LandingPageProps {
  profile: PlayerProfilePublic | null;
  onOpenWardrobe: (preferredChef?: ChefId) => void;
  onGoToLobby: (mode: 'create' | 'join') => void;
  muted: boolean;
  onToggleMute: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  profile,
  onOpenWardrobe,
  onGoToLobby,
  muted,
  onToggleMute,
}) => {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [activeChefIdx, setActiveChefIdx] = useState(0);
  const [activeCategory, setActiveCategory] = useState<RecipeCategory>('Fast Food');
  const [activeRecipeId, setActiveRecipeId] = useState<string>('cheese_pizza');

  const activeChef = CHEF_CHARACTERS[activeChefIdx] ?? CHEF_CHARACTERS[0];
  const categoryRecipes = RECIPES.filter((r) => r.category === activeCategory);
  const selectedPreview =
    categoryRecipes.find((r) => r.id === activeRecipeId) ?? categoryRecipes[0];
  const difficultyLabel =
    selectedPreview?.difficulty === 1
      ? 'Easy'
      : selectedPreview?.difficulty === 2
        ? 'Medium'
        : 'Hard';

  const handlePrevChef = () => {
    soundEngine.playPop();
    setActiveChefIdx((prev) => (prev - 1 + CHEF_CHARACTERS.length) % CHEF_CHARACTERS.length);
  };

  const handleNextChef = () => {
    soundEngine.playPop();
    setActiveChefIdx((prev) => (prev + 1) % CHEF_CHARACTERS.length);
  };

  return (
    <div className="min-h-screen flex flex-col bg-kitchen-paper text-[#3B2322]">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 bg-[#FFF8EE]/95 backdrop-blur-sm border-b-2 border-[#3B2322]/15">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-[#3B2322] whitespace-nowrap shrink-0 flex items-center gap-2.5"
          >
            <span className="w-9 h-9 rounded-xl bg-[#FFD6E0] border-2 border-[#3B2322] shadow-[0_2px_0_#3B2322] flex items-center justify-center text-[#FF4D7D]">
              <ChefHat className="w-5 h-5" />
            </span>
            Kitchen Panic
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-bold text-[#765855]">
            <a
              href="#chefs"
              className="hover:text-[#FF4D7D] transition-colors whitespace-nowrap shrink-0"
            >
              Chefs
            </a>
            <a
              href="#how-to-play"
              className="hover:text-[#FF4D7D] transition-colors whitespace-nowrap shrink-0"
            >
              How to Play
            </a>
            <a
              href="#recipes"
              className="hover:text-[#FF4D7D] transition-colors whitespace-nowrap shrink-0"
            >
              Recipes
            </a>
            <a
              href="#features"
              className="hover:text-[#FF4D7D] transition-colors whitespace-nowrap shrink-0"
            >
              Features
            </a>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onOpenWardrobe(activeChef.id)}
              className="relative px-3.5 py-2 rounded-xl bg-[#FFF3B0] hover:bg-[#FFE97D] text-[#3B2322] font-display font-extrabold text-xs sm:text-sm game-btn flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Shirt className="w-4 h-4 text-[#D97706]" />
              <span>Wardrobe</span>
              {profile && (
                <span className="font-mono-tabular text-xs text-[#92400E] ml-0.5 flex items-center gap-0.5">
                  · {profile.coins}
                </span>
              )}
              {profile?.dailyRewardAvailable && (
                <span
                  aria-label="Daily reward ready"
                  className="w-2.5 h-2.5 rounded-full bg-[#FF4D7D] border border-[#3B2322]"
                />
              )}
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute kitchen sounds' : 'Mute kitchen sounds'}
              className="w-10 h-10 rounded-xl bg-white hover:bg-[#FFE5D4] text-[#3B2322] game-btn flex items-center justify-center shrink-0 cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playPop();
                onGoToLobby('create');
              }}
              className="px-5 py-2.5 rounded-xl bg-[#FF4D7D] hover:bg-[#FF3369] text-white font-display font-extrabold text-sm game-btn whitespace-nowrap shrink-0 cursor-pointer"
            >
              Play Now
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero Banner with Crest Plaque + Torn Paper Bottom Edge */}
        <section className="relative bg-gradient-to-b from-[#FFE5D4] via-[#FFD6E0]/75 to-[#FFD6E0] pt-10 lg:pt-14">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 pb-14 lg:pb-16">
            <div className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-center items-start">
                <div className="mb-5">
                  <KitchenPanicCrest />
                </div>

                <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-[#3B2322] leading-[1.08] text-balance mb-4">
                  Three chefs. Five chaotic rounds. Don&apos;t burn the toast!
                </h1>

                <p className="text-base sm:text-lg text-[#5D3F3D] leading-relaxed max-w-xl mb-7">
                  Team up with two friends in a live multiplayer kitchen! Grab ingredients off the
                  pantry counter, dodge butter spills and pigeon raids, and slam the service bell
                  before the 30-second timer pops.
                </p>

                <div className="flex flex-wrap items-center gap-4 mb-7">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playBell();
                      onGoToLobby('create');
                    }}
                    className="px-7 py-3.5 rounded-2xl bg-[#FFF8EE] hover:bg-white text-[#3B2322] font-display font-extrabold text-base game-btn flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Play Now!
                    <ArrowRight className="w-4 h-4 text-[#FF4D7D]" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playPop();
                      onGoToLobby('join');
                    }}
                    className="px-7 py-3.5 rounded-2xl bg-[#FFF3B0] hover:bg-[#FFE97D] text-[#3B2322] font-display font-extrabold text-base game-btn whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Join Room Code
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-bold text-[#5D3F3D]">
                  <span>3 Real Players per Room</span>
                  <span aria-hidden="true">·</span>
                  <span>24 Silly Recipes</span>
                  <span aria-hidden="true">·</span>
                  <span>6 Live Kitchen Disasters</span>
                </div>
              </div>

              {/* Hero Diorama in Crisp Tactile Game Frame */}
              <div className="lg:col-span-6 relative flex">
                <div className="relative w-full rounded-[2rem] overflow-hidden game-card bg-[#FFE5D4] min-h-[290px] sm:min-h-[370px]">
                  {!heroImgFailed ? (
                    <img
                      src="/src/assets/images/kitchen_counter_hero_v2_1797485664279.jpg"
                      alt="Hand-illustrated cartoon kitchen countertop with pink espresso maker, blue toasters, pancakes, pizza, and mango smoothie"
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImgFailed(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-[#FFD6E0] via-[#FFF3B0] to-[#CFF5E7] flex items-center justify-center p-8 text-center">
                      <p className="font-display text-2xl font-bold text-[#3B2322]">
                        Welcome to Kitchen Panic!
                      </p>
                    </div>
                  )}

                  {/* Floating animated ingredients */}
                  <div className="pointer-events-none absolute top-4 left-4 w-14 h-14 rounded-2xl bg-white border-2 border-[#3B2322] shadow-[0_3px_0_#3B2322] flex items-center justify-center animate-float-slow">
                    <IngredientIllustration id="strawberry" className="w-9 h-9" />
                  </div>
                  <div className="pointer-events-none absolute top-5 right-5 w-14 h-14 rounded-2xl bg-white border-2 border-[#3B2322] shadow-[0_3px_0_#3B2322] flex items-center justify-center animate-float-reverse">
                    <IngredientIllustration id="eggs" className="w-9 h-9" />
                  </div>
                  <div className="pointer-events-none absolute bottom-4 left-5 w-14 h-14 rounded-2xl bg-white border-2 border-[#3B2322] shadow-[0_3px_0_#3B2322] flex items-center justify-center animate-float-reverse">
                    <IngredientIllustration id="mango" className="w-9 h-9" />
                  </div>
                  <div className="pointer-events-none absolute bottom-4 right-4 w-14 h-14 rounded-2xl bg-white border-2 border-[#3B2322] shadow-[0_3px_0_#3B2322] flex items-center justify-center animate-float-slow">
                    <IngredientIllustration id="vanilla_ice_cream" className="w-9 h-9" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <TornPaperEdge fillColor="#FFF8EE" />
        </section>

        {/* Meet the Chefs — Interactive Carousel inspired by Screenshot 1 */}
        <section id="chefs" className="max-w-6xl mx-auto px-4 sm:px-6 py-14 lg:py-18">
          <div className="text-center max-w-xl mx-auto mb-10">
            <p className="text-sm font-bold text-[#FF4D7D] mb-1">Meet the Crew</p>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[#3B2322] text-balance">
              Pick Your Cartoon Chef
            </h2>
          </div>

          <div className="max-w-3xl mx-auto rounded-[2rem] bg-white game-card p-6 sm:p-10">
            {/* Spotlight Carousel Row */}
            <div className="flex items-center justify-between gap-4 sm:gap-8 mb-8">
              <button
                type="button"
                onClick={handlePrevChef}
                aria-label="Previous chef"
                className="w-12 h-12 rounded-full bg-[#FFF8EE] hover:bg-[#FFF3B0] game-btn flex items-center justify-center shrink-0 cursor-pointer"
              >
                <ChevronLeft className="w-6 h-6 text-[#3B2322]" />
              </button>

              <div className="flex flex-col sm:flex-row items-center gap-6 text-center sm:text-left flex-1 justify-center animate-pop-bounce" key={activeChef.id}>
                <div
                  className="p-2 rounded-[2rem] border-[3px] border-[#3B2322] shadow-[0_5px_0_#3B2322]"
                  style={{ backgroundColor: activeChef.themeBg }}
                >
                  <ChefAvatar
                    chefId={activeChef.id}
                    size="xl"
                    bounce
                    cosmetics={profile?.equippedCosmetics}
                  />
                </div>

                <div className="max-w-xs">
                  <p
                    className="text-xs font-extrabold uppercase tracking-wider mb-1"
                    style={{ color: activeChef.accentHex }}
                  >
                    {activeChef.role}
                  </p>
                  <h3 className="font-display text-2xl sm:text-3xl font-extrabold text-[#3B2322] mb-2">
                    {activeChef.name}
                  </h3>
                  <p className="text-sm sm:text-base text-[#5D3F3D] font-medium leading-relaxed mb-4">
                    “{activeChef.motto}”
                  </p>
                  <button
                    type="button"
                    onClick={() => onOpenWardrobe(activeChef.id)}
                    className="px-4 py-2 rounded-xl bg-[#EAE0FF] hover:bg-[#DDD0FF] text-[#4C1D95] font-display font-extrabold text-xs game-btn inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Coins className="w-3.5 h-3.5 text-[#D97706]" />
                    Customize in Wardrobe
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={handleNextChef}
                aria-label="Next chef"
                className="w-12 h-12 rounded-full bg-[#FFF8EE] hover:bg-[#FFF3B0] game-btn flex items-center justify-center shrink-0 cursor-pointer"
              >
                <ChevronRight className="w-6 h-6 text-[#3B2322]" />
              </button>
            </div>

            {/* Circular Thumbnail Picker Row */}
            <div className="flex items-center justify-center gap-3 sm:gap-5 pt-4 border-t-2 border-dashed border-[#EED8CA]">
              {CHEF_CHARACTERS.map((chef, idx) => {
                const isSelected = idx === activeChefIdx;
                return (
                  <button
                    key={chef.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playPop();
                      setActiveChefIdx(idx);
                    }}
                    aria-label={`Select ${chef.name}`}
                    className={`rounded-full p-1 transition-all duration-150 cursor-pointer ${
                      isSelected
                        ? 'scale-115 border-[3px] border-[#3B2322] shadow-[0_3px_0_#3B2322] opacity-100'
                        : 'opacity-55 hover:opacity-90 border-2 border-transparent'
                    }`}
                    style={{ backgroundColor: isSelected ? chef.themeBg : 'transparent' }}
                  >
                    <ChefAvatar
                      chefId={chef.id}
                      size="sm"
                      className="!rounded-full"
                      cosmetics={isSelected ? profile?.equippedCosmetics : undefined}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* The Game & Taped Polaroid Coral Section */}
        <section id="how-to-play" className="bg-gingham-pink border-y-[3px] border-[#3B2322]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
            <div className="grid lg:grid-cols-12 gap-10 items-center mb-12">
              <div className="lg:col-span-5">
                <TapedPolaroid caption="Station #1 — Breakfast Rush Hour!">
                  <img
                    src="/src/assets/images/kitchen_counter_hero_v2_1797485664279.jpg"
                    alt="Kitchen Panic cooking counter"
                    referrerPolicy="no-referrer"
                    className="w-full h-56 object-cover"
                  />
                </TapedPolaroid>
              </div>

              <div className="lg:col-span-7">
                <p className="text-sm font-bold text-[#D6336C] mb-1">The Game</p>
                <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[#3B2322] mb-4 text-balance">
                  A frantic 3-player kitchen showdown where every second counts.
                </h2>
                <p className="text-base text-[#5D3F3D] leading-relaxed mb-6">
                  Each round drops a fresh order ticket onto all three stations at once. Toss
                  matching ingredients onto your wooden board, avoid sneaky decoy traps, tame
                  mid-round kitchen disasters, and hit the bell before your rivals.
                </p>

                <div className="grid sm:grid-cols-3 gap-4">
                  <div className="rounded-2xl bg-white game-card p-4">
                    <Users className="w-6 h-6 text-[#FF4D7D] mb-2" />
                    <h3 className="font-display font-extrabold text-base mb-1">01. Trio Up</h3>
                    <p className="text-xs text-[#5D3F3D]">
                      Share a 6-letter code. Three real chefs cook side-by-side live.
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#FFF3B0] game-card p-4">
                    <Timer className="w-6 h-6 text-[#D97706] mb-2" />
                    <h3 className="font-display font-extrabold text-base mb-1">02. Plate Fast</h3>
                    <p className="text-xs text-[#5D3F3D]">
                      30 seconds per round to nail ingredients and secret garnishes.
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#CFF5E7] game-card p-4">
                    <Flame className="w-6 h-6 text-[#159A73] mb-2" />
                    <h3 className="font-display font-extrabold text-base mb-1">03. Beat Chaos</h3>
                    <p className="text-xs text-[#5D3F3D]">
                      Douse fires, wipe jam splats, and shoo pigeons for bonus points.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Recipe Menu & Disasters */}
        <section id="recipes" className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
          <div className="grid lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7">
              <p className="text-sm font-bold text-[#7C4DFF] mb-1">24 Familiar Dishes</p>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[#3B2322] mb-5 text-balance">
                Explore the Kitchen Menu
              </h2>

              {/* Category Tabs */}
              <div className="flex flex-wrap gap-2 mb-4">
                {RECIPE_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      soundEngine.playPop();
                      setActiveCategory(cat);
                      const firstInCat = RECIPES.find((r) => r.category === cat);
                      if (firstInCat) setActiveRecipeId(firstInCat.id);
                    }}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold border-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      cat === activeCategory
                        ? 'bg-[#3B2322] border-[#3B2322] text-white'
                        : 'bg-[#FFF8EE] border-[#E5CFC2] text-[#5D3F3D] hover:border-[#3B2322]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {/* Dish Buttons in Category */}
              <div className="flex flex-wrap gap-2.5 mb-6">
                {categoryRecipes.map((recipe) => (
                  <button
                    key={recipe.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playPop();
                      setActiveRecipeId(recipe.id);
                    }}
                    className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold game-btn whitespace-nowrap shrink-0 cursor-pointer ${
                      selectedPreview?.id === recipe.id
                        ? 'bg-[#7C4DFF] text-white'
                        : 'bg-white text-[#3B2322] hover:bg-[#EAE0FF]'
                    }`}
                  >
                    {recipe.name}
                  </button>
                ))}
              </div>

              {selectedPreview && (
                <div className="rounded-3xl bg-white game-card p-6 sm:p-7">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-5 mb-5">
                    <div className="w-24 h-24 rounded-3xl bg-[#FFF8EE] border-2 border-[#3B2322] shadow-[0_3px_0_#3B2322] flex items-center justify-center shrink-0">
                      <DishIllustration id={selectedPreview.id} className="w-20 h-20" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                        <h3 className="font-display text-2xl font-extrabold text-[#3B2322]">
                          {selectedPreview.name}
                        </h3>
                        <span className="text-xs font-extrabold text-[#7C4DFF]">
                          {selectedPreview.category} · Difficulty: {difficultyLabel}
                        </span>
                      </div>
                      <p className="text-sm text-[#765855]">{selectedPreview.tagline}</p>
                    </div>
                  </div>

                  <p className="text-xs font-extrabold text-[#3B2322] mb-2">
                    Required Ingredients
                  </p>
                  <div className="flex flex-wrap gap-2.5 mb-4">
                    {selectedPreview.requiredIngredients.map((ingId) => (
                      <div
                        key={ingId}
                        className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#FFF8EE] border-2 border-[#3B2322]/20"
                      >
                        <IngredientIllustration id={ingId} className="w-7 h-7" />
                        <span className="text-xs font-extrabold text-[#3B2322]">
                          {INGREDIENT_MAP[ingId]?.name ?? ingId}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="rounded-xl bg-[#EAE0FF] border-2 border-[#3B2322]/20 px-3.5 py-2 flex items-center gap-2.5 mb-4">
                    <IngredientIllustration
                      id={selectedPreview.bonusIngredient}
                      className="w-6 h-6 shrink-0"
                    />
                    <span className="text-xs font-extrabold text-[#4C1D95]">
                      Optional Bonus Ingredient (+45 pts):{' '}
                      {INGREDIENT_MAP[selectedPreview.bonusIngredient]?.name ??
                        selectedPreview.bonusIngredient}
                    </span>
                  </div>

                  <ol className="space-y-1.5 text-sm text-[#5D3F3D]">
                    {selectedPreview.steps.map((step, i) => (
                      <li key={i}>
                        <span className="font-extrabold text-[#7C4DFF] mr-1.5">{i + 1}.</span>
                        {step}
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </div>

            <div className="lg:col-span-5">
              <p className="text-sm font-bold text-[#D6336C] mb-1">6 Synchronized Hazards</p>
              <h3 className="font-display text-2xl font-extrabold text-[#3B2322] mb-5">
                Watch Out for Disasters!
              </h3>
              <div className="grid sm:grid-cols-2 lg:grid-cols-1 gap-3">
                {KITCHEN_DISASTERS.map((disaster) => (
                  <div
                    key={disaster.id}
                    className="rounded-2xl bg-white game-card p-3.5 flex items-center gap-3.5"
                  >
                    <div className="w-12 h-12 rounded-2xl bg-[#FFF8EE] border-2 border-[#3B2322]/25 flex items-center justify-center shrink-0">
                      <DisasterIllustration id={disaster.id} className="w-9 h-9" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-display font-extrabold text-sm text-[#3B2322]">
                        {disaster.title}
                      </h4>
                      <p className="text-xs text-[#765855] line-clamp-2">{disaster.subtitle}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Features + Final Play CTA */}
        <section id="features" className="max-w-6xl mx-auto px-4 sm:px-6 pb-16">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-12">
            <div className="rounded-3xl bg-white game-card p-6">
              <Zap className="w-6 h-6 text-[#FF4D7D] mb-3" />
              <h3 className="font-display font-extrabold text-lg mb-1.5">True 3-Player Sync</h3>
              <p className="text-sm text-[#765855]">
                Server-authoritative WebSockets keep timers, boards, and disasters synced live.
              </p>
            </div>
            <div className="rounded-3xl bg-white game-card p-6">
              <Sparkles className="w-6 h-6 text-[#D97706] mb-3" />
              <h3 className="font-display font-extrabold text-lg mb-1.5">Secret Garnishes</h3>
              <p className="text-sm text-[#765855]">
                Spot bonus garnishes for +45 pts, but dodge decoy traps hiding on the shelf.
              </p>
            </div>
            <div className="rounded-3xl bg-white game-card p-6">
              <Flame className="w-6 h-6 text-[#159A73] mb-3" />
              <h3 className="font-display font-extrabold text-lg mb-1.5">Auto Reconnect</h3>
              <p className="text-sm text-[#765855]">
                Refreshed mid-round? Kitchen Panic restores your exact chef station and score.
              </p>
            </div>
            <div className="rounded-3xl bg-white game-card p-6">
              <Trophy className="w-6 h-6 text-[#7C4DFF] mb-3" />
              <h3 className="font-display font-extrabold text-lg mb-1.5">Podium & Awards</h3>
              <p className="text-sm text-[#765855]">
                Celebrate with confetti, funny superlatives, and one-click rematches.
              </p>
            </div>
          </div>

          <div className="rounded-[2rem] bg-[#FFF3B0] game-card p-8 sm:p-10 flex flex-col md:flex-row items-center justify-between gap-6">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#3B2322] mb-2">
                Ready to fire up the toasters?
              </h2>
              <p className="text-sm sm:text-base text-[#5D3F3D]">
                Create a kitchen room, invite two fellow chefs, and survive five rounds of panic.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                soundEngine.playBell();
                onGoToLobby('create');
              }}
              className="px-8 py-4 rounded-2xl bg-[#FF4D7D] hover:bg-[#FF3369] text-white font-display font-extrabold text-base game-btn whitespace-nowrap shrink-0 cursor-pointer"
            >
              Enter the Kitchen!
            </button>
          </div>
        </section>
      </main>

      <footer className="border-t-2 border-[#3B2322]/15 py-6 px-4 sm:px-6 text-center text-xs font-semibold text-[#765855]">
        Kitchen Panic · Independent 3-Player Real-Time Multiplayer Party Game
      </footer>
    </div>
  );
};
