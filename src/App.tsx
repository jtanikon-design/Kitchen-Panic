import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { Bell, Megaphone, Sparkles, X } from 'lucide-react';
import { DEFAULT_ROOM_CONFIG, SPECIAL_GAME_MODES } from '../shared/catalog.ts';
import type {
  ChefId,
  PersistentNotification,
  RoomGameConfig,
  SpecialGameModeId,
} from '../shared/types.ts';
import type { PublicInfoSection } from './components/PublicInfoModal.tsx';
import { useKitchenSocket } from './hooks/useKitchenSocket.ts';
import { useSoundSettings } from './hooks/useSoundSettings.ts';
import { I18nProvider, LanguageOnboardingBanner } from './i18n/index.tsx';
import { GameplayPage } from './pages/GameplayPage.tsx';
import { LandingPage } from './pages/LandingPage.tsx';
import { LobbyPage } from './pages/LobbyPage.tsx';
import { ResultsPage } from './pages/ResultsPage.tsx';
import { resolveDesiredMusicTrack } from './utils/audioPreferences.ts';
import { soundEngine } from './utils/soundEngine.ts';

const ChefWardrobeModal = lazy(() =>
  import('./components/ChefWardrobeModal.tsx').then((m) => ({ default: m.ChefWardrobeModal }))
);
const ChallengeCenterModal = lazy(() =>
  import('./components/ChallengeCenterModal.tsx').then((m) => ({
    default: m.ChallengeCenterModal,
  }))
);
const ProfileLeaderboardModal = lazy(() =>
  import('./components/ProfileLeaderboardModal.tsx').then((m) => ({
    default: m.ProfileLeaderboardModal,
  }))
);
const EventCenterModal = lazy(() =>
  import('./components/EventCenterModal.tsx').then((m) => ({ default: m.EventCenterModal }))
);
const CustomGameModal = lazy(() =>
  import('./components/CustomGameModal.tsx').then((m) => ({ default: m.CustomGameModal }))
);
const CommunityHubModal = lazy(() =>
  import('./components/CommunityHubModal.tsx').then((m) => ({ default: m.CommunityHubModal }))
);
const PracticeTutorialModal = lazy(() =>
  import('./components/PracticeTutorialModal.tsx').then((m) => ({
    default: m.PracticeTutorialModal,
  }))
);
const NotificationDrawer = lazy(() =>
  import('./components/NotificationDrawer.tsx').then((m) => ({ default: m.NotificationDrawer }))
);
const PublicInfoModal = lazy(() =>
  import('./components/PublicInfoModal.tsx').then((m) => ({ default: m.PublicInfoModal }))
);
const AdminConsoleModal = lazy(() =>
  import('./components/AdminConsoleModal.tsx').then((m) => ({ default: m.AdminConsoleModal }))
);
const SpectatorPage = lazy(() =>
  import('./pages/SpectatorPage.tsx').then((m) => ({ default: m.SpectatorPage }))
);

function KitchenAppContent({ socket }: { socket: ReturnType<typeof useKitchenSocket> }) {
  const {
    connected,
    roomState,
    playerId,
    spectatorId,
    profile,
    profileToken,
    lastMatchReward,
    leaderboard,
    seasonalStatus,
    communityHub,
    recoveryPasskey,
    announcements,
    challengeNotifs,
    dismissChallengeNotif,
    emoteCooldownUntil,
    lobbyChatCooldownUntil,
    justJoinedPlayerIds,
    secondsLeft,
    disasterSecondsLeft,
    errorMsg,
    clearError,
    toast,
    lastDisasterBanner,
    claimDailyReward,
    claimMissionReward,
    claimStreakMilestone,
    claimTutorialReward,
    setTutorialState,
    purchaseCosmetic,
    equipCosmetics,
    updateAccountProfile,
    updateAccessibilityPrefs,
    updatePrivacyPrefs,
    blockPlayer,
    unblockPlayer,
    mutePlayer,
    unmutePlayer,
    generateRecoveryCode,
    redeemRecoveryCode,
    deleteAccount,
    addFriend,
    removeFriend,
    sendRoomInvite,
    acceptRoomInvite,
    markNotificationsRead,
    clearNotifications,
    updateNotificationPrefs,
    fetchLeaderboard,
    fetchSeasonalStatus,
    fetchCommunityHub,
    saveCustomPreset,
    toggleLikePreset,
    rateCustomPreset,
    reportCustomPreset,
    saveFavoritePreset,
    sendEmote,
    sendLobbyChat,
    createRoom,
    updateRoomConfig,
    joinRoom,
    joinSpectator,
    leaveSpectator,
    sendSpectatorReaction,
    toggleAllowSpectators,
    leaveRoom,
    updateProfile,
    toggleReady,
    kickPlayer,
    startMatch,
    selectIngredient,
    removeIngredient,
    clearBowl,
    performCookingAction,
    performDisasterAction,
    clearDisaster,
    submitDish,
    requestRematch,
  } = socket;

  const { lastReaction } = useSoundSettings();

  const [view, setView] = useState<'landing' | 'lobby'>('landing');
  const [lobbyMode, setLobbyMode] = useState<'create' | 'join' | 'spectate'>('create');
  const [inviteCode, setInviteCode] = useState<string>('');
  const [pendingRoomConfig, setPendingRoomConfig] = useState<RoomGameConfig | undefined>(undefined);
  const [dismissedAnnouncementIds, setDismissedAnnouncementIds] = useState<Record<string, boolean>>({});

  // Modal & drawer states
  const [wardrobeOpen, setWardrobeOpen] = useState(false);
  const [wardrobeChefId, setWardrobeChefId] = useState<ChefId>('mochi');
  const [challengesOpen, setChallengesOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileTab, setProfileTab] = useState<'profile' | 'leaderboards' | 'friends' | 'settings'>('profile');
  const [eventsOpen, setEventsOpen] = useState(false);
  const [customGameOpen, setCustomGameOpen] = useState(false);
  const [customGameMode, setCustomGameMode] = useState<'create_room' | 'update_room'>('create_room');
  const [communityOpen, setCommunityOpen] = useState(false);
  const [practiceOpen, setPracticeOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [publicInfoOpen, setPublicInfoOpen] = useState(false);
  const [publicInfoSection, setPublicInfoSection] = useState<PublicInfoSection>('how-to-play');
  const [adminOpen, setAdminOpen] = useState(false);

  // Audio autoplay unlock & continuous phase-reactive music routing
  useEffect(() => {
    soundEngine.installAutoplayUnlock();
  }, []);

  useEffect(() => {
    const desired = resolveDesiredMusicTrack({ roomState, secondsLeft });
    soundEngine.setMusicTrack(desired);
  }, [roomState, secondsLeft]);

  // Sync player accessibility preferences to root document classes
  useEffect(() => {
    const prefs = profile?.accessibilityPrefs;
    const root = document.documentElement;
    root.classList.toggle('kp-text-large', prefs?.textScale === 'large');
    root.classList.toggle('kp-text-xl', prefs?.textScale === 'xl');
    root.classList.toggle('kp-high-contrast', Boolean(prefs?.highContrast));
    root.dataset.motion = prefs?.animationIntensity ?? 'full';
  }, [profile?.accessibilityPrefs]);

  // Parse URL query/path invite & info routes on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const roomParam = params.get('room');
    const spectateParam = params.get('spectate');
    const infoParam = params.get('info') as PublicInfoSection | null;
    const adminParam = params.get('admin');

    if (spectateParam && /^[A-Za-z0-9]{4,8}$/.test(spectateParam.trim())) {
      setInviteCode(spectateParam.trim().toUpperCase());
      setLobbyMode('spectate');
      setView('lobby');
    } else if (roomParam && /^[A-Za-z0-9]{4,8}$/.test(roomParam.trim())) {
      setInviteCode(roomParam.trim().toUpperCase());
      setLobbyMode('join');
      setView('lobby');
    }

    if (infoParam) {
      setPublicInfoSection(infoParam);
      setPublicInfoOpen(true);
    }

    if (adminParam === '1' || window.location.pathname === '/admin') {
      setAdminOpen(true);
    }
  }, []);

  const handleGoToLobby = useCallback((mode: 'create' | 'join' | 'spectate') => {
    setLobbyMode(mode);
    setView('lobby');
  }, []);

  const handleReturnHome = useCallback(() => {
    if (spectatorId) {
      leaveSpectator();
    } else {
      leaveRoom();
    }
    setInviteCode('');
    setPendingRoomConfig(undefined);
    if (window.location.search) {
      window.history.replaceState({}, '', window.location.pathname);
    }
    setView('landing');
  }, [spectatorId, leaveSpectator, leaveRoom]);

  const handleOpenWardrobe = useCallback(
    (preferredChef?: ChefId) => {
      const me = roomState?.players.find((p) => p.id === playerId);
      setWardrobeChefId(preferredChef ?? me?.chefId ?? profile?.avatarChefId ?? 'mochi');
      soundEngine.playPop();
      setWardrobeOpen(true);
    },
    [roomState, playerId, profile?.avatarChefId]
  );

  const handleOpenProfile = useCallback(
    (tab: 'profile' | 'leaderboards' | 'friends' | 'settings' = 'profile') => {
      setProfileTab(tab);
      setProfileOpen(true);
    },
    []
  );

  const handleOpenCustomGame = useCallback((mode: 'create_room' | 'update_room' = 'create_room') => {
    setCustomGameMode(mode);
    setCustomGameOpen(true);
  }, []);

  const handleCreateRoomWithPending = useCallback(
    (playerName: string, chefId: ChefId) => {
      createRoom(playerName, chefId, pendingRoomConfig);
      setPendingRoomConfig(undefined);
    },
    [createRoom, pendingRoomConfig]
  );

  const handleApplyRoomConfig = useCallback(
    (config: RoomGameConfig) => {
      if (roomState && roomState.phase === 'LOBBY' && customGameMode === 'update_room') {
        updateRoomConfig(config);
      } else {
        setPendingRoomConfig(config);
        const meName = profile?.displayName ?? 'Chef';
        const meChef = profile?.avatarChefId ?? 'mochi';
        if (!roomState) {
          createRoom(meName, meChef, config);
          setLobbyMode('create');
          setView('lobby');
        }
      }
    },
    [roomState, customGameMode, updateRoomConfig, profile?.displayName, profile?.avatarChefId, createRoom]
  );

  const handleQuickStartMode = useCallback(
    (modeId: SpecialGameModeId, partialConfig?: Partial<RoomGameConfig>) => {
      const modeMeta = SPECIAL_GAME_MODES.find((m) => m.id === modeId);
      const validSeconds: RoomGameConfig['cookingSeconds'] =
        modeMeta?.cookingSeconds === 15 ||
        modeMeta?.cookingSeconds === 30 ||
        modeMeta?.cookingSeconds === 45 ||
        modeMeta?.cookingSeconds === 60
          ? modeMeta.cookingSeconds
          : 30;
      const nextConfig: RoomGameConfig = {
        ...DEFAULT_ROOM_CONFIG,
        ...(modeMeta
          ? {
              cookingSeconds: validSeconds,
              chaosLevel:
                modeMeta.disasterFrequencyMultiplier >= 1.5
                  ? 'maximum'
                  : modeMeta.disasterFrequencyMultiplier <= 0
                    ? 'off'
                    : 'normal',
              teamScoring: modeMeta.teamScoring,
              mysteryIngredients: modeMeta.mysteryRecipe,
            }
          : {}),
        ...partialConfig,
        mode: modeId,
        isCustom: modeId !== 'standard',
        isRanked: modeId === 'standard' && !partialConfig,
      };
      setPendingRoomConfig(nextConfig);
      setEventsOpen(false);
      if (roomState && roomState.phase === 'LOBBY') {
        updateRoomConfig(nextConfig);
      } else {
        createRoom(profile?.displayName ?? 'Chef', profile?.avatarChefId ?? 'mochi', nextConfig);
        setLobbyMode('create');
        setView('lobby');
      }
    },
    [roomState, updateRoomConfig, createRoom, profile?.displayName, profile?.avatarChefId]
  );

  const handleLaunchPreset = useCallback(
    (config: RoomGameConfig) => {
      setCommunityOpen(false);
      setPendingRoomConfig(config);
      if (roomState && roomState.phase === 'LOBBY') {
        updateRoomConfig(config);
      } else {
        createRoom(profile?.displayName ?? 'Chef', profile?.avatarChefId ?? 'mochi', config);
        setLobbyMode('create');
        setView('lobby');
      }
    },
    [roomState, updateRoomConfig, createRoom, profile?.displayName, profile?.avatarChefId]
  );

  const handleNotificationAction = useCallback(
    (notif: PersistentNotification) => {
      if (notif.actionType === 'join_room' && notif.actionPayload) {
        acceptRoomInvite(
          notif.actionPayload,
          profile?.displayName ?? 'Chef',
          profile?.avatarChefId ?? 'mochi'
        );
      } else if (notif.actionType === 'open_profile') {
        handleOpenProfile('friends');
      } else if (notif.actionType === 'open_challenges') {
        setChallengesOpen(true);
      } else if (notif.actionType === 'open_events') {
        setEventsOpen(true);
      } else if (notif.actionType === 'open_community') {
        setCommunityOpen(true);
      }
    },
    [acceptRoomInvite, profile?.displayName, profile?.avatarChefId, handleOpenProfile]
  );

  const activeAnnouncements = announcements.filter(
    (a) =>
      a.active &&
      (!a.expiresAt || a.expiresAt > Date.now()) &&
      !dismissedAnnouncementIds[a.id]
  );

  const isInMatchOrSpectate = Boolean(
    spectatorId || (roomState && roomState.phase !== 'LOBBY')
  );

  const renderPage = () => {
    if (spectatorId && roomState) {
      return (
        <Suspense fallback={null}>
          <SpectatorPage
            roomState={roomState}
            secondsLeft={secondsLeft}
            spectatorId={spectatorId}
            onSendReaction={sendSpectatorReaction}
            onLeaveSpectator={handleReturnHome}
          />
        </Suspense>
      );
    }

    if (roomState) {
      if (roomState.phase === 'LOBBY') {
        return (
          <LobbyPage
            initialMode={lobbyMode}
            initialRoomCode={inviteCode}
            connected={connected}
            roomState={roomState}
            playerId={playerId}
            profile={profile}
            secondsLeft={secondsLeft}
            justJoinedPlayerIds={justJoinedPlayerIds}
            emoteCooldownUntil={emoteCooldownUntil}
            lobbyChatCooldownUntil={lobbyChatCooldownUntil}
            onSendEmote={sendEmote}
            onSendLobbyChat={sendLobbyChat}
            onOpenWardrobe={handleOpenWardrobe}
            onOpenCustomGame={handleOpenCustomGame}
            errorMsg={errorMsg}
            onClearError={clearError}
            onBackHome={handleReturnHome}
            onCreateRoom={handleCreateRoomWithPending}
            onJoinRoom={joinRoom}
            onJoinSpectator={joinSpectator}
            onToggleAllowSpectators={toggleAllowSpectators}
            onSendRoomInvite={sendRoomInvite}
            onUpdateProfile={updateProfile}
            onToggleReady={toggleReady}
            onKickPlayer={kickPlayer}
            onStartMatch={startMatch}
            onLeaveRoom={handleReturnHome}
          />
        );
      }

      if (roomState.phase === 'MATCH_RESULTS') {
        return (
          <ResultsPage
            roomState={roomState}
            playerId={playerId}
            profile={profile}
            lastMatchReward={lastMatchReward}
            emoteCooldownUntil={emoteCooldownUntil}
            onSendEmote={sendEmote}
            onOpenWardrobe={handleOpenWardrobe}
            onOpenLeaderboard={() => handleOpenProfile('leaderboards')}
            onRequestRematch={requestRematch}
            onReturnHome={handleReturnHome}
          />
        );
      }

      return (
        <GameplayPage
          roomState={roomState}
          playerId={playerId}
          secondsLeft={secondsLeft}
          disasterSecondsLeft={disasterSecondsLeft}
          emoteCooldownUntil={emoteCooldownUntil}
          hintsEnabled={profile?.hintsEnabled ?? true}
          colorBlindMode={profile?.accessibilityPrefs.colorBlindMode ?? false}
          onToggleHints={() => setTutorialState({ hintsEnabled: !(profile?.hintsEnabled ?? true) })}
          onSendEmote={sendEmote}
          errorMsg={errorMsg}
          onClearError={clearError}
          lastDisasterBanner={lastDisasterBanner}
          onSelectIngredient={selectIngredient}
          onRemoveIngredient={removeIngredient}
          onClearBowl={clearBowl}
          onPerformCookingAction={performCookingAction}
          onPerformDisasterAction={performDisasterAction}
          onClearDisaster={clearDisaster}
          onSubmitDish={submitDish}
          onLeaveRoom={handleReturnHome}
        />
      );
    }

    if (view === 'lobby') {
      return (
        <LobbyPage
          initialMode={lobbyMode}
          initialRoomCode={inviteCode}
          connected={connected}
          roomState={null}
          playerId={null}
          profile={profile}
          secondsLeft={0}
          justJoinedPlayerIds={justJoinedPlayerIds}
          emoteCooldownUntil={emoteCooldownUntil}
          lobbyChatCooldownUntil={lobbyChatCooldownUntil}
          onSendEmote={sendEmote}
          onSendLobbyChat={sendLobbyChat}
          onOpenWardrobe={handleOpenWardrobe}
          onOpenCustomGame={handleOpenCustomGame}
          errorMsg={errorMsg}
          onClearError={clearError}
          onBackHome={handleReturnHome}
          onCreateRoom={handleCreateRoomWithPending}
          onJoinRoom={joinRoom}
          onJoinSpectator={joinSpectator}
          onToggleAllowSpectators={toggleAllowSpectators}
          onSendRoomInvite={sendRoomInvite}
          onUpdateProfile={updateProfile}
          onToggleReady={toggleReady}
          onKickPlayer={kickPlayer}
          onStartMatch={startMatch}
          onLeaveRoom={handleReturnHome}
        />
      );
    }

    return (
      <LandingPage
        profile={profile}
        activeSeasonalEvent={seasonalStatus?.activeEvent ?? null}
        onOpenWardrobe={handleOpenWardrobe}
        onGoToLobby={handleGoToLobby}
        onOpenChallenges={() => setChallengesOpen(true)}
        onOpenProfile={handleOpenProfile}
        onOpenEvents={() => setEventsOpen(true)}
        onOpenCustomGame={() => handleOpenCustomGame('create_room')}
        onOpenCommunity={() => setCommunityOpen(true)}
        onOpenPractice={() => setPracticeOpen(true)}
        onOpenNotifications={() => setNotificationsOpen(true)}
        onOpenPublicInfo={(section) => {
          setPublicInfoSection(section);
          setPublicInfoOpen(true);
        }}
        onOpenAdmin={() => setAdminOpen(true)}
      />
    );
  };

  return (
    <>
      {!isInMatchOrSpectate && <LanguageOnboardingBanner />}

      {/* Live Announcement Banner Strip */}
      {!isInMatchOrSpectate && activeAnnouncements.length > 0 && (
        <div
          role="region"
          aria-label="Kitchen Announcements"
          className="bg-[#CFF5E7] border-b-2 border-[#3B2322] px-4 py-2 flex flex-wrap items-center justify-center gap-3 text-xs font-extrabold text-[#3B2322]"
        >
          <span className="inline-flex items-center gap-1.5 text-[#0E6B4F]">
            <Megaphone className="w-4 h-4 shrink-0" />
            {activeAnnouncements[0].title}:
          </span>
          <span>{activeAnnouncements[0].message}</span>
          <button
            type="button"
            aria-label="Dismiss announcement"
            onClick={() =>
              setDismissedAnnouncementIds((prev) => ({
                ...prev,
                [activeAnnouncements[0].id]: true,
              }))
            }
            className="p-1 rounded-lg bg-white/80 border border-[#3B2322]/30 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {renderPage()}

      {/* Lazy-Loaded Feature Modals */}
      <Suspense fallback={null}>
        {wardrobeOpen && (
          <ChefWardrobeModal
            open={wardrobeOpen}
            onClose={() => setWardrobeOpen(false)}
            profile={profile}
            initialChefId={wardrobeChefId}
            onClaimDailyReward={claimDailyReward}
            onPurchaseCosmetic={purchaseCosmetic}
            onEquipCosmetics={equipCosmetics}
          />
        )}

        {challengesOpen && (
          <ChallengeCenterModal
            open={challengesOpen}
            onClose={() => setChallengesOpen(false)}
            profile={profile}
            onClaimDailyLogin={claimDailyReward}
            onClaimMissionReward={claimMissionReward}
            onClaimStreakMilestone={claimStreakMilestone}
          />
        )}

        {profileOpen && (
          <ProfileLeaderboardModal
            open={profileOpen}
            initialTab={profileTab}
            onClose={() => setProfileOpen(false)}
            profile={profile}
            profileToken={profileToken}
            leaderboard={leaderboard}
            recoveryPasskey={recoveryPasskey}
            inRoomCode={roomState?.phase === 'LOBBY' ? roomState.roomCode : null}
            onUpdateAccountProfile={updateAccountProfile}
            onFetchLeaderboard={fetchLeaderboard}
            onAddFriend={addFriend}
            onRemoveFriend={removeFriend}
            onSendRoomInvite={sendRoomInvite}
            onBlockPlayer={blockPlayer}
            onUnblockPlayer={unblockPlayer}
            onMutePlayer={mutePlayer}
            onUnmutePlayer={unmutePlayer}
            onUpdateAccessibility={updateAccessibilityPrefs}
            onUpdatePrivacy={updatePrivacyPrefs}
            onUpdateNotifications={updateNotificationPrefs}
            onGenerateRecoveryCode={generateRecoveryCode}
            onRedeemRecoveryCode={redeemRecoveryCode}
            onDeleteAccount={deleteAccount}
          />
        )}

        {eventsOpen && (
          <EventCenterModal
            open={eventsOpen}
            onClose={() => setEventsOpen(false)}
            seasonalStatus={seasonalStatus}
            onFetchSeasonalStatus={fetchSeasonalStatus}
            onQuickStartMode={handleQuickStartMode}
            canQuickStart={!roomState || roomState.phase === 'LOBBY'}
          />
        )}

        {customGameOpen && (
          <CustomGameModal
            open={customGameOpen}
            onClose={() => setCustomGameOpen(false)}
            initialConfig={roomState?.gameConfig ?? pendingRoomConfig}
            mode={customGameMode}
            onApplyConfig={handleApplyRoomConfig}
            onSavePreset={saveCustomPreset}
          />
        )}

        {communityOpen && (
          <CommunityHubModal
            open={communityOpen}
            onClose={() => setCommunityOpen(false)}
            hubData={communityHub}
            profile={profile}
            canLaunchPreset={!roomState || roomState.phase === 'LOBBY'}
            onFetchHub={fetchCommunityHub}
            onLaunchPreset={handleLaunchPreset}
            onToggleLikePreset={toggleLikePreset}
            onRatePreset={rateCustomPreset}
            onSaveFavoritePreset={saveFavoritePreset}
            onReportPreset={reportCustomPreset}
          />
        )}

        {practiceOpen && (
          <PracticeTutorialModal
            open={practiceOpen}
            onClose={() => setPracticeOpen(false)}
            profile={profile}
            onClaimTutorialReward={claimTutorialReward}
            onToggleHints={(enabled) => setTutorialState({ hintsEnabled: enabled })}
          />
        )}

        {notificationsOpen && (
          <NotificationDrawer
            open={notificationsOpen}
            onClose={() => setNotificationsOpen(false)}
            profile={profile}
            onMarkRead={markNotificationsRead}
            onClearAll={clearNotifications}
            onAction={handleNotificationAction}
          />
        )}

        {publicInfoOpen && (
          <PublicInfoModal
            open={publicInfoOpen}
            initialSection={publicInfoSection}
            onClose={() => setPublicInfoOpen(false)}
          />
        )}

        {adminOpen && <AdminConsoleModal open={adminOpen} onClose={() => setAdminOpen(false)} />}
      </Suspense>

      {/* Challenge & Achievement Unlock Toasts */}
      {challengeNotifs.length > 0 && (
        <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 max-w-xs w-full pointer-events-none">
          {challengeNotifs.map((cn) => (
            <div
              key={cn.id}
              role="status"
              className="pointer-events-auto rounded-2xl bg-[#FFFDF0] border-[2.5px] border-[#3B2322] shadow-[0_6px_0_rgba(59,35,34,0.2)] px-4 py-3 flex items-start justify-between gap-2.5 animate-pop-bounce"
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-[#FFF3B0] border border-[#3B2322] flex items-center justify-center text-[#D97706] shrink-0">
                  {cn.kind === 'achievement_unlocked' ? (
                    <Sparkles className="w-4 h-4" />
                  ) : (
                    <Bell className="w-4 h-4" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="font-display font-extrabold text-xs text-[#3B2322] truncate">
                    {cn.title}
                  </p>
                  <p className="text-[11px] font-bold text-[#6E504E]">{cn.subtitle}</p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => dismissChallengeNotif(cn.id)}
                className="p-1 rounded-lg hover:bg-[#FFE3E6] cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5 text-[#3B2322]" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Audio Subtitles Accessibility Caption */}
      {profile?.accessibilityPrefs.audioSubtitles && lastReaction && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-5 z-50 px-3.5 py-2 rounded-xl bg-[#3B2322] text-white border-2 border-white shadow-lg font-display font-extrabold text-xs flex items-center gap-2"
        >
          <span
            className="w-2.5 h-2.5 rounded-full shrink-0"
            style={{ backgroundColor: lastReaction.accentHex }}
          />
          <span>Sound: {lastReaction.label}</span>
        </div>
      )}

      {/* Live Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 px-5 py-3 rounded-2xl border-2 shadow-lg font-display font-bold text-sm animate-pop-bounce ${
            toast.tone === 'success'
              ? 'bg-[#CFF5E7] border-[#159A73] text-[#0E6B4F]'
              : toast.tone === 'warning'
                ? 'bg-[#FFF3B0] border-[#D97706] text-[#78350F]'
                : 'bg-white border-[#FF9BB6] text-[#3B2322]'
          }`}
        >
          {toast.message}
        </div>
      )}
    </>
  );
}

export default function App() {
  const socket = useKitchenSocket();

  return (
    <I18nProvider
      serverLanguage={socket.profile?.language}
      onPersistLanguage={(lang) => socket.updateAccountProfile({ language: lang })}
    >
      <KitchenAppContent socket={socket} />
    </I18nProvider>
  );
}
