import React, { useState } from 'react';
import {
  ArrowRight,
  Award,
  Bell,
  BookOpen,
  Calendar,
  ChefHat,
  ChevronLeft,
  ChevronRight,
  Coins,
  Compass,
  Eye,
  Flame,
  Shirt,
  Sliders,
  Sparkles,
  Timer,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import {
  CHEF_CHARACTERS,
  INGREDIENT_MAP,
  KITCHEN_DISASTERS,
  RECIPE_CATEGORIES,
  RECIPES,
} from '../../shared/catalog.ts';
import type {
  ChefId,
  PlayerProfilePublic,
  RecipeCategory,
  SeasonalEventMeta,
} from '../../shared/types.ts';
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
import type { PublicInfoSection } from '../components/PublicInfoModal.tsx';
import { SoundControl } from '../components/SoundControl.tsx';
import { LanguageSelector, useI18n } from '../i18n/index.tsx';
import { soundEngine } from '../utils/soundEngine.ts';

interface LandingPageProps {
  profile: PlayerProfilePublic | null;
  activeSeasonalEvent: SeasonalEventMeta | null;
  onOpenWardrobe: (preferredChef?: ChefId) => void;
  onGoToLobby: (mode: 'create' | 'join' | 'spectate') => void;
  onOpenChallenges: () => void;
  onOpenProfile: (tab?: 'profile' | 'leaderboards' | 'friends' | 'settings') => void;
  onOpenEvents: () => void;
  onOpenCustomGame: () => void;
  onOpenCommunity: () => void;
  onOpenPractice: () => void;
  onOpenNotifications: () => void;
  onOpenPublicInfo: (section: PublicInfoSection) => void;
  onOpenAdmin: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  profile,
  activeSeasonalEvent,
  onOpenWardrobe,
  onGoToLobby,
  onOpenChallenges,
  onOpenProfile,
  onOpenEvents,
  onOpenCustomGame,
  onOpenCommunity,
  onOpenPractice,
  onOpenNotifications,
  onOpenPublicInfo,
  onOpenAdmin,
}) => {
  const { t, translateRecipe, translateCategory, translateIngredient, translateDisaster } =
    useI18n();
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [activeChefIdx, setActiveChefIdx] = useState(0);
  const [activeCategory, setActiveCategory] = useState<RecipeCategory>('Fast Food');
  const [activeRecipeId, setActiveRecipeId] = useState<string>('cheese_pizza');

  const activeChef = CHEF_CHARACTERS[activeChefIdx] ?? CHEF_CHARACTERS[0];
  const categoryRecipes = RECIPES.filter((r) => r.category === activeCategory);
  const selectedPreview =
    categoryRecipes.find((r) => r.id === activeRecipeId) ?? categoryRecipes[0];
  const translatedPreview = selectedPreview ? translateRecipe(selectedPreview) : null;
  const difficultyLabel =
    selectedPreview?.difficulty === 1
      ? 'Easy'
      : selectedPreview?.difficulty === 2
        ? 'Medium'
        : 'Hard';

  const claimableChallenges = profile
    ? profile.dailyMissions.filter((m) => m.completed && !m.claimed).length +
      profile.weeklyMissions.filter((m) => m.completed && !m.claimed).length
    : 0;

  const handlePrevChef = () => {
    soundEngine.playPop();
    setActiveChefIdx((prev) => (prev - 1 + CHEF_CHARACTERS.length) % CHEF_CHARACTERS.length);
  };

  const handleNextChef = () => {
    soundEngine.playPop();
    setActiveChefIdx((prev) => (prev + 1) % CHEF_CHARACTERS.length);
  };

  return (
    <div
      className={`min-h-screen flex flex-col bg-kitchen-paper text-[#3B2322] pt-safe pb-safe ${
        activeSeasonalEvent?.patternClass ?? ''
      }`}
    >
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-[#FFF8EE]/95 backdrop-blur-sm border-b-2 border-[#3B2322]/15">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 py-2.5 flex items-center justify-between gap-2 sm:gap-5">
          <a
            href="#top"
            className="font-display text-lg sm:text-2xl font-extrabold tracking-tight text-[#3B2322] whitespace-nowrap shrink-0 flex items-center gap-2"
          >
            <span className="w-9 h-9 rounded-xl bg-[#FFD6E0] border-2 border-[#3B2322] shadow-[0_2px_0_#3B2322] flex items-center justify-center text-[#FF4D7D]">
              <ChefHat className="w-5 h-5" />
            </span>
            <span>{t('app.title', 'Kitchen Panic')}</span>
          </a>

          <nav className="hidden lg:flex items-center gap-5 text-sm font-bold text-[#765855]">
            <a href="#chefs" className="hover:text-[#FF4D7D] transition-colors whitespace-nowrap">
              {t('nav.chefs', 'Chefs')}
            </a>
            <a
              href="#how-to-play"
              className="hover:text-[#FF4D7D] transition-colors whitespace-nowrap"
            >
              {t('nav.howToPlay', 'How to Play')}
            </a>
            <a href="#recipes" className="hover:text-[#FF4D7D] transition-colors whitespace-nowrap">
              {t('nav.recipes', 'Recipes')}
            </a>
            <a
              href="#features"
              className="hover:text-[#FF4D7D] transition-colors whitespace-nowrap"
            >
              {t('nav.features', 'Features')}
            </a>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <LanguageSelector compact />

            <button
              type="button"
              onClick={onOpenNotifications}
              aria-label="Open notifications"
              className="relative w-10 h-10 rounded-xl bg-white hover:bg-[#FFF3B0] text-[#3B2322] game-btn flex items-center justify-center cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {profile && profile.unreadNotificationCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#FF4D7D] border border-[#3B2322] text-[10px] font-extrabold text-white flex items-center justify-center">
                  {profile.unreadNotificationCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => onOpenWardrobe(activeChef.id)}
              className="relative px-3 py-2 min-h-[40px] rounded-xl bg-[#FFF3B0] hover:bg-[#FFE97D] text-[#3B2322] font-display font-extrabold text-xs sm:text-sm game-btn flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Shirt className="w-4 h-4 text-[#D97706]" />
              <span className="hidden sm:inline">{t('nav.wardrobe', 'Wardrobe')}</span>
              {profile && (
                <span className="font-mono-tabular text-xs text-[#92400E] flex items-center gap-0.5">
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

            <SoundControl compact />

            <button
              type="button"
              onClick={() => {
                soundEngine.playPop();
                onGoToLobby('create');
              }}
              className="px-3.5 sm:px-5 py-2 min-h-[40px] rounded-xl bg-[#FF4D7D] hover:bg-[#FF3369] text-white font-display font-extrabold text-xs sm:text-sm game-btn whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t('nav.play', 'Play Now')}
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero Banner */}
        <section className="relative bg-gradient-to-b from-[#FFE5D4] via-[#FFD6E0]/75 to-[#FFD6E0] pt-8 lg:pt-12">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 pb-12 lg:pb-16">
            {activeSeasonalEvent && (
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white/95 border-2 border-[#3B2322] shadow-[0_3px_0_#3B2322] px-4 py-2.5">
                <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold">
                  <span className="text-lg">{activeSeasonalEvent.badgeEmoji}</span>
                  <span style={{ color: activeSeasonalEvent.accentHex }}>
                    {activeSeasonalEvent.name}
                  </span>
                  <span className="text-[#5D3F3D] font-semibold hidden sm:inline">
                    — {activeSeasonalEvent.decorTagline}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onOpenEvents}
                  className="px-3 py-1.5 rounded-xl bg-[#FFF3B0] border border-[#3B2322] text-xs font-extrabold cursor-pointer"
                >
                  Explore Event
                </button>
              </div>
            )}

            <div className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-center items-start">
                <div className="mb-4">
                  <KitchenPanicCrest />
                </div>

                <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-[#3B2322] leading-[1.08] text-balance mb-4">
                  {t(
                    'hero.headline',
                    "Three chefs. Five chaotic rounds. Don't burn the toast!"
                  )}
                </h1>

                <p className="text-base sm:text-lg text-[#5D3F3D] leading-relaxed max-w-xl mb-6">
                  {t(
                    'hero.subtitle',
                    'Team up with two friends in a live multiplayer kitchen! Grab ingredients off the pantry counter, dodge butter spills and pigeon raids, and slam the service bell before the timer pops.'
                  )}
                </p>

                <div className="flex flex-wrap items-center gap-3 mb-4 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playBell();
                      onGoToLobby('create');
                    }}
                    className="flex-1 sm:flex-initial min-h-[48px] px-6 py-3 rounded-2xl bg-[#FF4D7D] hover:bg-[#FF3369] text-white font-display font-extrabold text-base game-btn flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                  >
                    {t('hero.create', 'Create Kitchen')}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playPop();
                      onGoToLobby('join');
                    }}
                    className="flex-1 sm:flex-initial min-h-[48px] px-6 py-3 rounded-2xl bg-[#FFF3B0] hover:bg-[#FFE97D] text-[#3B2322] font-display font-extrabold text-base game-btn whitespace-nowrap cursor-pointer"
                  >
                    {t('hero.join', 'Join with Code')}
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 mb-6">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playPop();
                      onGoToLobby('spectate');
                    }}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-white hover:bg-[#E0F2FE] text-xs font-extrabold text-[#3B2322] game-btn flex items-center gap-1.5 cursor-pointer"
                  >
                    <Eye className="w-4 h-4 text-[#0284C7]" />
                    <span>{t('hero.spectate', 'Watch Live Match')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playPop();
                      onOpenPractice();
                    }}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-[#CFF5E7] hover:bg-[#B2EED8] text-xs font-extrabold text-[#0E6B4F] game-btn flex items-center gap-1.5 cursor-pointer"
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>{t('hero.practice', 'Practice & Tutorial')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playPop();
                      onOpenCustomGame();
                    }}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-[#EAE0FF] hover:bg-[#DDD0FF] text-xs font-extrabold text-[#5B21B6] game-btn flex items-center gap-1.5 cursor-pointer"
                  >
                    <Sliders className="w-4 h-4" />
                    <span>{t('hero.custom', 'Custom Rules')}</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-bold text-[#5D3F3D]">
                  <span>3 Real Players per Room</span>
                  <span aria-hidden="true">·</span>
                  <span>24+ Seasonal Recipes</span>
                  <span aria-hidden="true">·</span>
                  <span>6 Live Kitchen Disasters</span>
                </div>
              </div>

              {/* Hero Diorama */}
              <div className="lg:col-span-6 relative flex">
                <div className="relative w-full rounded-[2rem] overflow-hidden game-card bg-[#FFE5D4] min-h-[270px] sm:min-h-[370px]">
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

        {/* Quick Kitchen Hub Bar */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-8">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <button
              type="button"
              onClick={onOpenChallenges}
              className="relative rounded-2xl bg-[#FFFDF2] hover:bg-[#FFF3B0] game-btn p-3.5 text-left flex items-center gap-3 min-h-[68px] cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-[#FFE5D4] border-2 border-[#3B2322] flex items-center justify-center shrink-0">
                <Award className="w-5 h-5 text-[#EA580C]" />
              </div>
              <div className="min-w-0">
                <p className="font-display font-extrabold text-sm text-[#3B2322] truncate">
                  {t('hub.challenges', 'Challenges')}
                </p>
                <p className="text-[11px] font-bold text-[#765855] truncate">
                  {profile ? `${profile.streak.loginStreak}d Streak` : 'Daily & Weekly'}
                </p>
              </div>
              {claimableChallenges > 0 && (
                <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded-full bg-[#FF4D7D] border border-[#3B2322] text-[10px] font-extrabold text-white">
                  {claimableChallenges}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => onOpenProfile('leaderboards')}
              className="rounded-2xl bg-[#FFFDF2] hover:bg-[#EAE0FF] game-btn p-3.5 text-left flex items-center gap-3 min-h-[68px] cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-[#EAE0FF] border-2 border-[#3B2322] flex items-center justify-center shrink-0">
                <Trophy className="w-5 h-5 text-[#7C4DFF]" />
              </div>
              <div className="min-w-0">
                <p className="font-display font-extrabold text-sm text-[#3B2322] truncate">
                  {t('hub.leaderboards', 'Profiles & Ranks')}
                </p>
                <p className="text-[11px] font-bold text-[#765855] truncate">
                  {profile ? `Lv.${profile.level} · ${profile.levelTitle}` : 'Global & Friends'}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={onOpenEvents}
              className="rounded-2xl bg-[#FFFDF2] hover:bg-[#FFD6E0] game-btn p-3.5 text-left flex items-center gap-3 min-h-[68px] cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-[#FFD6E0] border-2 border-[#3B2322] flex items-center justify-center shrink-0">
                <Calendar className="w-5 h-5 text-[#D6336C]" />
              </div>
              <div className="min-w-0">
                <p className="font-display font-extrabold text-sm text-[#3B2322] truncate">
                  {t('hub.events', 'Events & Modes')}
                </p>
                <p className="text-[11px] font-bold text-[#765855] truncate">
                  {activeSeasonalEvent ? activeSeasonalEvent.name : '6 Special Modes'}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={onOpenCommunity}
              className="rounded-2xl bg-[#FFFDF2] hover:bg-[#CFF5E7] game-btn p-3.5 text-left flex items-center gap-3 min-h-[68px] cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-[#CFF5E7] border-2 border-[#3B2322] flex items-center justify-center shrink-0">
                <Compass className="w-5 h-5 text-[#159A73]" />
              </div>
              <div className="min-w-0">
                <p className="font-display font-extrabold text-sm text-[#3B2322] truncate">
                  {t('hub.community', 'Community Hub')}
                </p>
                <p className="text-[11px] font-bold text-[#765855] truncate">
                  Presets & Showcase
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onOpenProfile('settings')}
              className="col-span-2 sm:col-span-1 rounded-2xl bg-[#FFFDF2] hover:bg-[#E0F2FE] game-btn p-3.5 text-left flex items-center gap-3 min-h-[68px] cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-[#E0F2FE] border-2 border-[#3B2322] flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5 text-[#0284C7]" />
              </div>
              <div className="min-w-0">
                <p className="font-display font-extrabold text-sm text-[#3B2322] truncate">
                  {t('hub.settings', 'Account & Safety')}
                </p>
                <p className="text-[11px] font-bold text-[#765855] truncate">
                  Accessibility & Backup
                </p>
              </div>
            </button>
          </div>
        </section>

        {/* Meet the Chefs Carousel */}
        <section id="chefs" className="max-w-6xl mx-auto px-4 sm:px-6 py-14 lg:py-16">
          <div className="text-center max-w-xl mx-auto mb-10">
            <p className="text-sm font-bold text-[#FF4D7D] mb-1">Meet the Crew</p>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[#3B2322] text-balance">
              Pick Your Cartoon Chef
            </h2>
          </div>

          <div className="max-w-3xl mx-auto rounded-[2rem] bg-white game-card p-6 sm:p-10">
            <div className="flex items-center justify-between gap-4 sm:gap-8 mb-8">
              <button
                type="button"
                onClick={handlePrevChef}
                aria-label="Previous chef"
                className="w-12 h-12 rounded-full bg-[#FFF8EE] hover:bg-[#FFF3B0] game-btn flex items-center justify-center shrink-0 cursor-pointer"
              >
                <ChevronLeft className="w-6 h-6 text-[#3B2322]" />
              </button>

              <div
                className="flex flex-col sm:flex-row items-center gap-6 text-center sm:text-left flex-1 justify-center animate-pop-bounce"
                key={activeChef.id}
              >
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
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-[#EAE0FF] hover:bg-[#DDD0FF] text-[#4C1D95] font-display font-extrabold text-xs game-btn inline-flex items-center gap-1.5 cursor-pointer"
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

        {/* How To Play Section */}
        <section id="how-to-play" className="bg-gingham-pink border-y-[3px] border-[#3B2322]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
            <div className="grid lg:grid-cols-12 gap-10 items-center mb-8">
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
                      Beat the clock to nail ingredients, stations, and secret garnishes.
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#CFF5E7] game-card p-4">
                    <Flame className="w-6 h-6 text-[#159A73] mb-2" />
                    <h3 className="font-display font-extrabold text-base mb-1">03. Beat Chaos</h3>
                    <p className="text-xs text-[#5D3F3D]">
                      Douse fires, dodge tomatoes, and shoo pigeons for bonus points.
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
                    className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-extrabold border-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      cat === activeCategory
                        ? 'bg-[#3B2322] border-[#3B2322] text-white'
                        : 'bg-[#FFF8EE] border-[#E5CFC2] text-[#5D3F3D] hover:border-[#3B2322]'
                    }`}
                  >
                    {translateCategory(cat)}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap gap-2.5 mb-6">
                {categoryRecipes.map((recipe) => {
                  const recText = translateRecipe(recipe);
                  return (
                    <button
                      key={recipe.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playPop();
                        setActiveRecipeId(recipe.id);
                      }}
                      className={`min-h-[40px] px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold game-btn whitespace-nowrap shrink-0 cursor-pointer ${
                        selectedPreview?.id === recipe.id
                          ? 'bg-[#7C4DFF] text-white'
                          : 'bg-white text-[#3B2322] hover:bg-[#EAE0FF]'
                      }`}
                    >
                      {recText.name}
                    </button>
                  );
                })}
              </div>

              {selectedPreview && translatedPreview && (
                <div className="rounded-3xl bg-white game-card p-6 sm:p-7">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-5 mb-5">
                    <div className="w-24 h-24 rounded-3xl bg-[#FFF8EE] border-2 border-[#3B2322] shadow-[0_3px_0_#3B2322] flex items-center justify-center shrink-0">
                      <DishIllustration id={selectedPreview.id} className="w-20 h-20" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                        <h3 className="font-display text-2xl font-extrabold text-[#3B2322]">
                          {translatedPreview.name}
                        </h3>
                        <span className="text-xs font-extrabold text-[#7C4DFF]">
                          {translatedPreview.category} · {difficultyLabel}
                        </span>
                      </div>
                      <p className="text-sm text-[#765855]">{translatedPreview.tagline}</p>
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
                          {translateIngredient(ingId, INGREDIENT_MAP[ingId]?.name ?? ingId)}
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
                      {translateIngredient(
                        selectedPreview.bonusIngredient,
                        INGREDIENT_MAP[selectedPreview.bonusIngredient]?.name ??
                          selectedPreview.bonusIngredient
                      )}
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
                {KITCHEN_DISASTERS.map((disaster) => {
                  const dText = translateDisaster(
                    disaster.id,
                    disaster.title,
                    disaster.subtitle,
                    disaster.actionLabel
                  );
                  return (
                    <div
                      key={disaster.id}
                      className="rounded-2xl bg-white game-card p-3.5 flex items-center gap-3.5"
                    >
                      <div className="w-12 h-12 rounded-2xl bg-[#FFF8EE] border-2 border-[#3B2322]/25 flex items-center justify-center shrink-0">
                        <DisasterIllustration id={disaster.id} className="w-9 h-9" />
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-display font-extrabold text-sm text-[#3B2322]">
                          {dText.title}
                        </h4>
                        <p className="text-xs text-[#765855] line-clamp-2">{dText.subtitle}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Features + Final CTA */}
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
              <h3 className="font-display font-extrabold text-lg mb-1.5">Spectate & Reconnect</h3>
              <p className="text-sm text-[#765855]">
                Watch live 3-chef battles with spectator reactions or rejoin mid-round cleanly.
              </p>
            </div>
            <div className="rounded-3xl bg-white game-card p-6">
              <Trophy className="w-6 h-6 text-[#7C4DFF] mb-3" />
              <h3 className="font-display font-extrabold text-lg mb-1.5">Podium & Highlights</h3>
              <p className="text-sm text-[#765855]">
                Celebrate with confetti, funny superlatives, match highlights, and global ranks.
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
              className="min-h-[52px] px-8 py-4 rounded-2xl bg-[#FF4D7D] hover:bg-[#FF3369] text-white font-display font-extrabold text-base game-btn whitespace-nowrap shrink-0 cursor-pointer"
            >
              Enter the Kitchen!
            </button>
          </div>
        </section>
      </main>

      <footer className="border-t-2 border-[#3B2322]/15 py-6 px-4 sm:px-6 text-center text-xs font-semibold text-[#765855] space-y-3">
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
          {(
            [
              ['how-to-play', 'How to Play'],
              ['features', 'Features'],
              ['recipes', 'Recipes'],
              ['chefs', 'Chefs'],
              ['faq', 'FAQ'],
              ['privacy', 'Privacy Policy'],
              ['terms', 'Terms'],
              ['support', 'Support'],
            ] as Array<[PublicInfoSection, string]>
          ).map(([sec, label]) => (
            <button
              key={sec}
              type="button"
              onClick={() => onOpenPublicInfo(sec)}
              className="hover:text-[#FF4D7D] underline cursor-pointer"
            >
              {label}
            </button>
          ))}
          <button
            type="button"
            onClick={onOpenAdmin}
            className="hover:text-[#3B2322] text-[#9C7D78] cursor-pointer"
          >
            Admin Ops
          </button>
        </div>
        <p>Kitchen Panic · Independent 3-Player Real-Time Multiplayer Party Game</p>
      </footer>
    </div>
  );
};
