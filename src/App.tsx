import { useEffect, useState } from 'react';
import type { ChefId } from '../shared/types.ts';
import { ChefWardrobeModal } from './components/ChefWardrobeModal.tsx';
import { useKitchenSocket } from './hooks/useKitchenSocket.ts';
import { GameplayPage } from './pages/GameplayPage.tsx';
import { LandingPage } from './pages/LandingPage.tsx';
import { LobbyPage } from './pages/LobbyPage.tsx';
import { ResultsPage } from './pages/ResultsPage.tsx';
import { soundEngine } from './utils/soundEngine.ts';

export default function App() {
  const {
    connected,
    roomState,
    playerId,
    profile,
    lastMatchReward,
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
    purchaseCosmetic,
    equipCosmetics,
    sendEmote,
    sendLobbyChat,
    createRoom,
    joinRoom,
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
  } = useKitchenSocket();

  const [view, setView] = useState<'landing' | 'lobby'>('landing');
  const [lobbyMode, setLobbyMode] = useState<'create' | 'join'>('create');
  const [inviteCode, setInviteCode] = useState<string>('');
  const [muted, setMuted] = useState<boolean>(() => soundEngine.isMuted());
  const [wardrobeOpen, setWardrobeOpen] = useState(false);
  const [wardrobeChefId, setWardrobeChefId] = useState<ChefId>('mochi');

  // Check URL ?room=CODE invite parameter on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('room');
    if (code && /^[A-Za-z0-9]{4,8}$/.test(code.trim())) {
      setInviteCode(code.trim().toUpperCase());
      setLobbyMode('join');
      setView('lobby');
    }
  }, []);

  const handleToggleMute = () => {
    const nextMuted = soundEngine.toggleMute();
    setMuted(nextMuted);
  };

  const handleGoToLobby = (mode: 'create' | 'join') => {
    setLobbyMode(mode);
    setView('lobby');
  };

  const handleReturnHome = () => {
    leaveRoom();
    setInviteCode('');
    if (window.location.search) {
      window.history.replaceState({}, '', window.location.pathname);
    }
    setView('landing');
  };

  const handleOpenWardrobe = (preferredChef?: ChefId) => {
    const me = roomState?.players.find((p) => p.id === playerId);
    setWardrobeChefId(preferredChef ?? me?.chefId ?? 'mochi');
    soundEngine.playPop();
    setWardrobeOpen(true);
  };

  // Determine active page cleanly from authoritative roomState.phase
  const renderPage = () => {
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
            errorMsg={errorMsg}
            onClearError={clearError}
            onBackHome={handleReturnHome}
            onCreateRoom={createRoom}
            onJoinRoom={joinRoom}
            onUpdateProfile={updateProfile}
            onToggleReady={toggleReady}
            onKickPlayer={kickPlayer}
            onStartMatch={startMatch}
            onLeaveRoom={handleReturnHome}
            muted={muted}
            onToggleMute={handleToggleMute}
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
            onRequestRematch={requestRematch}
            onReturnHome={handleReturnHome}
            muted={muted}
            onToggleMute={handleToggleMute}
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
          muted={muted}
          onToggleMute={handleToggleMute}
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
          errorMsg={errorMsg}
          onClearError={clearError}
          onBackHome={handleReturnHome}
          onCreateRoom={createRoom}
          onJoinRoom={joinRoom}
          onUpdateProfile={updateProfile}
          onToggleReady={toggleReady}
          onKickPlayer={kickPlayer}
          onStartMatch={startMatch}
          onLeaveRoom={handleReturnHome}
          muted={muted}
          onToggleMute={handleToggleMute}
        />
      );
    }

    return (
      <LandingPage
        profile={profile}
        onOpenWardrobe={handleOpenWardrobe}
        onGoToLobby={handleGoToLobby}
        muted={muted}
        onToggleMute={handleToggleMute}
      />
    );
  };

  return (
    <>
      {renderPage()}

      <ChefWardrobeModal
        open={wardrobeOpen}
        onClose={() => setWardrobeOpen(false)}
        profile={profile}
        initialChefId={wardrobeChefId}
        onClaimDailyReward={claimDailyReward}
        onPurchaseCosmetic={purchaseCosmetic}
        onEquipCosmetics={equipCosmetics}
      />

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
