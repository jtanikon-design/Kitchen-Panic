import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Coins,
  Copy,
  Crown,
  Eye,
  Gift,
  Hand,
  LogIn,
  MessageCircle,
  Music,
  Play,
  Send,
  Share2,
  Shirt,
  Sliders,
  Sparkles,
  UserPlus,
  UserX,
  Wifi,
  WifiOff,
} from 'lucide-react';
import {
  CHEF_CHARACTERS,
  CHEF_MAP,
  LOBBY_CHAT_PRESETS,
  MAX_PLAYERS_PER_ROOM,
  SPECIAL_GAME_MODES,
} from '../../shared/catalog.ts';
import type {
  ChefEmoteId,
  ChefId,
  PlayerProfilePublic,
  PublicRoomState,
} from '../../shared/types.ts';
import { ChefAvatar, type ChefLobbyAnimState } from '../components/ChefAvatar.tsx';
import { ChefEmoteBar } from '../components/ChefEmoteBar.tsx';
import { SoundControl } from '../components/SoundControl.tsx';
import { LanguageSelector } from '../i18n/index.tsx';
import { soundEngine } from '../utils/soundEngine.ts';

interface LobbyPageProps {
  initialMode: 'create' | 'join' | 'spectate';
  initialRoomCode?: string;
  connected: boolean;
  roomState: PublicRoomState | null;
  playerId: string | null;
  profile: PlayerProfilePublic | null;
  secondsLeft: number;
  justJoinedPlayerIds: Record<string, number>;
  emoteCooldownUntil: number;
  lobbyChatCooldownUntil: number;
  onSendEmote: (emoteId: ChefEmoteId) => void;
  onSendLobbyChat: (presetId: string) => void;
  onOpenWardrobe: (preferredChef?: ChefId) => void;
  onOpenCustomGame: (mode: 'create_room' | 'update_room') => void;
  errorMsg: string | null;
  onClearError: () => void;
  onBackHome: () => void;
  onCreateRoom: (playerName: string, chefId: ChefId) => void;
  onJoinRoom: (roomCode: string, playerName: string, chefId: ChefId) => void;
  onJoinSpectator: (roomCode: string, spectatorName: string) => void;
  onToggleAllowSpectators: (allow: boolean) => void;
  onSendRoomInvite: (targetProfileId: string) => void;
  onUpdateProfile: (updates: { playerName?: string; chefId?: ChefId }) => void;
  onToggleReady: () => void;
  onKickPlayer: (targetId: string) => void;
  onStartMatch: () => void;
  onLeaveRoom: () => void;
}

async function copyTextReliable(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall back to hidden textarea copy
  }

  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', 'true');
    area.style.position = 'fixed';
    area.style.left = '-9999px';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

const EmptyStationPotIcon: React.FC = () => (
  <svg
    viewBox="0 0 80 76"
    className="w-16 h-16 animate-pot-steam"
    aria-hidden="true"
  >
    {/* Steam curls */}
    <path
      d="M28 18 C25 12, 32 8, 29 3"
      fill="none"
      stroke="#FF8FAB"
      strokeWidth="3"
      strokeLinecap="round"
    />
    <path
      d="M40 16 C37 10, 44 6, 41 1"
      fill="none"
      stroke="#F59E0B"
      strokeWidth="3"
      strokeLinecap="round"
    />
    <path
      d="M52 18 C49 12, 56 8, 53 3"
      fill="none"
      stroke="#159A73"
      strokeWidth="3"
      strokeLinecap="round"
    />
    {/* Pot handles */}
    <rect x="7" y="34" width="11" height="7" rx="3.5" fill="#765855" stroke="#3B2322" strokeWidth="2.5" />
    <rect x="62" y="34" width="11" height="7" rx="3.5" fill="#765855" stroke="#3B2322" strokeWidth="2.5" />
    {/* Pot body */}
    <path
      d="M15 30 H65 V52 C65 60 58 66 50 66 H30 C22 66 15 60 15 52 Z"
      fill="#FFF3B0"
      stroke="#3B2322"
      strokeWidth="3"
    />
    {/* Lid */}
    <rect x="12" y="25" width="56" height="7" rx="3.5" fill="#FFD6E0" stroke="#3B2322" strokeWidth="2.5" />
    <circle cx="40" cy="22" r="4" fill="#FF4D7D" stroke="#3B2322" strokeWidth="2.5" />
    {/* Cute kawaii eyes */}
    <circle cx="32" cy="46" r="2.6" fill="#3B2322" />
    <circle cx="48" cy="46" r="2.6" fill="#3B2322" />
    <path
      d="M36 51 Q40 55 44 51"
      fill="none"
      stroke="#3B2322"
      strokeWidth="2.5"
      strokeLinecap="round"
    />
  </svg>
);

export const LobbyPage: React.FC<LobbyPageProps> = ({
  initialMode,
  initialRoomCode = '',
  connected,
  roomState,
  playerId,
  profile,
  secondsLeft,
  justJoinedPlayerIds,
  emoteCooldownUntil,
  lobbyChatCooldownUntil,
  onSendEmote,
  onSendLobbyChat,
  onOpenWardrobe,
  onOpenCustomGame,
  errorMsg,
  onClearError,
  onBackHome,
  onCreateRoom,
  onJoinRoom,
  onJoinSpectator,
  onToggleAllowSpectators,
  onSendRoomInvite,
  onUpdateProfile,
  onToggleReady,
  onKickPlayer,
  onStartMatch,
  onLeaveRoom,
}) => {
  const [tab, setTab] = useState<'create' | 'join' | 'spectate'>(
    initialRoomCode ? initialMode : initialMode
  );
  const [nickname, setNickname] = useState(() => profile?.displayName || 'Chef Pepper');
  const [joinCode, setJoinCode] = useState(initialRoomCode.toUpperCase());
  const [selectedChef, setSelectedChef] = useState<ChefId>(() => profile?.avatarChefId ?? 'mochi');
  const [copiedState, setCopiedState] = useState<'code' | 'link' | 'message' | 'spectate' | null>(null);
  const [showSwitchRoom, setShowSwitchRoom] = useState(false);
  const [switchRoomCode, setSwitchRoomCode] = useState('');
  const [chatCooldownNow, setChatCooldownNow] = useState(() => Date.now());
  const [emoteCooldownNow, setEmoteCooldownNow] = useState(() => Date.now());

  const me = roomState?.players.find((p) => p.id === playerId) ?? null;
  const [lobbyNameDraft, setLobbyNameDraft] = useState(me?.name ?? '');

  useEffect(() => {
    if (me?.name) {
      setLobbyNameDraft(me.name);
    }
  }, [me?.name]);

  useEffect(() => {
    if (initialRoomCode) {
      setTab(initialMode === 'spectate' ? 'spectate' : 'join');
      setJoinCode(initialRoomCode.toUpperCase());
    } else {
      setTab(initialMode);
    }
  }, [initialRoomCode, initialMode]);

  useEffect(() => {
    if (lobbyChatCooldownUntil <= Date.now()) return;
    setChatCooldownNow(Date.now());
    const id = setInterval(() => {
      const now = Date.now();
      setChatCooldownNow(now);
      if (now >= lobbyChatCooldownUntil) {
        clearInterval(id);
      }
    }, 80);
    return () => clearInterval(id);
  }, [lobbyChatCooldownUntil]);

  useEffect(() => {
    if (emoteCooldownUntil <= Date.now()) return;
    setEmoteCooldownNow(Date.now());
    const id = setInterval(() => {
      const now = Date.now();
      setEmoteCooldownNow(now);
      if (now >= emoteCooldownUntil) {
        clearInterval(id);
      }
    }, 100);
    return () => clearInterval(id);
  }, [emoteCooldownUntil]);

  const inviteUrl = roomState
    ? `${window.location.origin}/?room=${roomState.roomCode}`
    : '';
  const spectatorUrl = roomState
    ? `${window.location.origin}/?spectate=${roomState.roomCode}`
    : '';
  const inviteMessage = roomState
    ? `Come cook with me in Kitchen Panic! Join Room ${roomState.roomCode}: ${inviteUrl}`
    : '';

  const markCopied = (kind: 'code' | 'link' | 'message' | 'spectate') => {
    setCopiedState(kind);
    soundEngine.playPop();
    setTimeout(() => {
      setCopiedState((prev) => (prev === kind ? null : prev));
    }, 2000);
  };

  const handleCopyCode = async () => {
    if (!roomState) return;
    if (await copyTextReliable(roomState.roomCode)) {
      markCopied('code');
    }
  };

  const handleCopySpectateLink = async () => {
    if (!spectatorUrl) return;
    if (await copyTextReliable(spectatorUrl)) {
      markCopied('spectate');
    }
  };

  const handleShareInviteLink = async () => {
    if (!roomState) return;
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'Join my Kitchen Panic party!',
          text: `Come cook with me in Kitchen Panic! Room Code: ${roomState.roomCode}`,
          url: inviteUrl,
        });
        markCopied('link');
        return;
      } catch {
        // Fallback cleanly to clipboard copy when share sheet is canceled/unsupported
      }
    }
    if (await copyTextReliable(inviteUrl)) {
      markCopied('link');
    }
  };

  const handleCopyInviteMessage = async () => {
    if (!inviteMessage) return;
    if (await copyTextReliable(inviteMessage)) {
      markCopied('message');
    }
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onCreateRoom(nickname.trim() || 'Chef', selectedChef);
  };

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCode.trim()) return;
    const code = joinCode.trim().toUpperCase();
    if (tab === 'spectate') {
      onJoinSpectator(code, nickname.trim() || 'Spectator');
      return;
    }
    onJoinRoom(code, nickname.trim() || 'Chef', selectedChef);
  };

  const handleQuickSwitchJoin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!switchRoomCode.trim() || !me) return;
    onJoinRoom(switchRoomCode.trim().toUpperCase(), me.name, me.chefId);
    setSwitchRoomCode('');
    setShowSwitchRoom(false);
  };

  const allSlots = [0, 1, 2];
  const playersCount = roomState?.players.length ?? 0;
  const connectedPlayersCount = roomState?.players.filter((p) => p.connected).length ?? 0;
  const readyPlayersCount = roomState?.players.filter((p) => p.ready).length ?? 0;
  const hasDisconnectedPlayer = Boolean(roomState?.players.some((p) => !p.connected));
  const everyoneConnectedAndReady =
    playersCount === MAX_PLAYERS_PER_ROOM &&
    Boolean(roomState?.players.every((p) => p.ready && p.connected));

  const chatCooldownRemainingMs = Math.max(0, lobbyChatCooldownUntil - chatCooldownNow);
  const emoteCooldownRemainingMs = Math.max(0, emoteCooldownUntil - emoteCooldownNow);
  const countdownActive = Boolean(roomState?.lobbyCountdownActive && everyoneConnectedAndReady);
  const displayCountdownNum = Math.max(1, secondsLeft || 1);

  const modeMeta = roomState
    ? SPECIAL_GAME_MODES.find((m) => m.id === roomState.gameConfig.mode)
    : null;

  return (
    <div className="min-h-screen bg-kitchen-paper text-[#3B2322] flex flex-col pt-safe pb-safe">
      {/* Top Bar */}
      <header className="bg-[#FFF8EE]/95 border-b-2 border-[#3B2322]/15">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 py-3 flex items-center justify-between gap-2 sm:gap-4">
          <button
            type="button"
            onClick={() => {
              if (roomState) {
                onLeaveRoom();
              } else {
                onBackHome();
              }
            }}
            className="px-3 py-2 min-h-[44px] rounded-xl bg-white hover:bg-[#FFE5D4] text-xs sm:text-sm font-bold text-[#3B2322] game-btn flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">{roomState ? 'Leave Kitchen' : 'Back Home'}</span>
          </button>

          <span className="font-display text-lg sm:text-2xl font-extrabold text-[#3B2322] whitespace-nowrap shrink-0">
            Kitchen Panic
          </span>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <span className="text-xs font-extrabold text-[#765855] hidden md:inline-flex items-center gap-1.5">
              {connected ? (
                <>
                  <Wifi className="w-3.5 h-3.5 text-[#159A73]" />
                  <span>Connected</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-3.5 h-3.5 text-[#D97706]" />
                  <span>Reconnecting...</span>
                </>
              )}
            </span>
            <LanguageSelector compact />
            <button
              type="button"
              onClick={() => onOpenWardrobe(me?.chefId ?? selectedChef)}
              className="px-3 py-2 min-h-[40px] rounded-xl bg-[#FFF3B0] hover:bg-[#FFE97D] text-[#3B2322] font-display font-extrabold text-xs game-btn flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Shirt className="w-3.5 h-3.5 text-[#D97706]" />
              <span className="hidden sm:inline">Wardrobe</span>
              {profile && (
                <span className="font-mono-tabular text-[#92400E]">· {profile.coins}</span>
              )}
              {profile?.dailyRewardAvailable && (
                <Gift className="w-3.5 h-3.5 text-[#FF4D7D]" aria-label="Daily reward available" />
              )}
            </button>
            <SoundControl compact />
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {errorMsg && (
          <div
            role="alert"
            className="mb-6 rounded-2xl bg-[#FFE3E6] border-2 border-[#3B2322] shadow-[0_3px_0_#3B2322] px-5 py-3.5 flex items-center justify-between gap-4 text-sm font-bold text-[#9B1C2E]"
          >
            <span>{errorMsg}</span>
            <button
              type="button"
              onClick={onClearError}
              className="px-3 py-1.5 rounded-lg bg-white border border-[#3B2322] text-xs font-extrabold cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {!roomState ? (
          /* Entry Mode: Create Room or Join with Room Code */
          <div className="max-w-3xl mx-auto">
            <div className="text-center mb-8">
              <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#3B2322] mb-2">
                Step Into the Party Kitchen
              </h1>
              <p className="text-sm sm:text-base text-[#765855]">
                Host a cozy 3-chef party room or join friends with their room code.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 sm:gap-3 mb-7 max-w-xl mx-auto">
              <button
                type="button"
                onClick={() => {
                  onClearError();
                  setTab('create');
                }}
                className={`py-3 min-h-[48px] rounded-2xl font-display font-extrabold text-xs sm:text-sm game-btn cursor-pointer whitespace-nowrap px-2 ${
                  tab === 'create'
                    ? 'bg-[#FFF3B0] text-[#3B2322]'
                    : 'bg-white text-[#765855] hover:bg-[#FFF8EE]'
                }`}
              >
                Create Room
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearError();
                  setTab('join');
                }}
                className={`py-3 min-h-[48px] rounded-2xl font-display font-extrabold text-xs sm:text-sm game-btn cursor-pointer whitespace-nowrap px-2 ${
                  tab === 'join'
                    ? 'bg-[#CFF5E7] text-[#3B2322]'
                    : 'bg-white text-[#765855] hover:bg-[#FFF8EE]'
                }`}
              >
                Join as Chef
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearError();
                  setTab('spectate');
                }}
                className={`py-3 min-h-[48px] rounded-2xl font-display font-extrabold text-xs sm:text-sm game-btn cursor-pointer whitespace-nowrap px-2 flex items-center justify-center gap-1 ${
                  tab === 'spectate'
                    ? 'bg-[#E0F2FE] text-[#0369A1]'
                    : 'bg-white text-[#765855] hover:bg-[#FFF8EE]'
                }`}
              >
                <Eye className="w-4 h-4 shrink-0" />
                <span>Spectate</span>
              </button>
            </div>

            <form
              onSubmit={tab === 'create' ? handleCreateSubmit : handleJoinSubmit}
              className="rounded-3xl bg-white game-card p-6 sm:p-8 space-y-6"
            >
              <div className="grid sm:grid-cols-2 gap-5">
                <div>
                  <label
                    htmlFor="chef-nickname"
                    className="block text-sm font-extrabold text-[#3B2322] mb-2"
                  >
                    {tab === 'spectate' ? 'Spectator Display Name' : 'Your Chef Name'}
                  </label>
                  <input
                    id="chef-nickname"
                    type="text"
                    maxLength={18}
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    placeholder="Chef Pepper"
                    className="w-full px-4 py-3 rounded-xl bg-[#FFF8EE] border-2 border-[#3B2322] focus:border-[#FF4D7D] focus:outline-none text-base font-bold"
                    required
                  />
                </div>

                {tab === 'join' || tab === 'spectate' ? (
                  <div>
                    <label
                      htmlFor="room-code-input"
                      className="block text-sm font-extrabold text-[#3B2322] mb-2"
                    >
                      6-Character Room Code
                    </label>
                    <input
                      id="room-code-input"
                      type="text"
                      maxLength={6}
                      value={joinCode}
                      onChange={(e) =>
                        setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))
                      }
                      placeholder="e.g. K7P4M2"
                      className="w-full px-4 py-3 rounded-xl bg-[#FFF8EE] border-2 border-[#3B2322] focus:border-[#FF4D7D] focus:outline-none font-mono-tabular text-lg font-extrabold tracking-widest uppercase"
                      required
                    />
                  </div>
                ) : (
                  <div className="rounded-2xl bg-[#FFF3B0] border-2 border-[#3B2322] p-4 flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-extrabold text-[#9A5B00] mb-0.5">
                        Game Mode &amp; Rules
                      </p>
                      <p className="text-sm font-bold text-[#3B2322]">
                        3 Chefs · 5 Rounds · 30s Default
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenCustomGame('create_room')}
                      className="px-3 py-2 rounded-xl bg-white hover:bg-[#EAE0FF] border-2 border-[#3B2322] text-xs font-extrabold flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <Sliders className="w-3.5 h-3.5 text-[#7C4DFF]" />
                      Custom
                    </button>
                  </div>
                )}
              </div>

              {tab !== 'spectate' && (
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <p className="text-sm font-extrabold text-[#3B2322]">Choose Your Chef</p>
                    <button
                      type="button"
                      onClick={() => onOpenWardrobe(selectedChef)}
                      className="px-3 py-1.5 rounded-xl bg-[#EAE0FF] hover:bg-[#DDD0FF] border border-[#3B2322]/40 text-xs font-extrabold text-[#4C1D95] flex items-center gap-1 cursor-pointer"
                    >
                      <Coins className="w-3.5 h-3.5 text-[#D97706]" />
                      Edit Outfit in Wardrobe
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                    {CHEF_CHARACTERS.map((chef) => {
                      const active = selectedChef === chef.id;
                      return (
                        <button
                          key={chef.id}
                          type="button"
                          onClick={() => {
                            soundEngine.playPop();
                            setSelectedChef(chef.id);
                          }}
                          className={`rounded-2xl p-3 border-2 flex flex-col items-center text-center transition-all cursor-pointer ${
                            active
                              ? 'border-[#3B2322] shadow-[0_3px_0_#3B2322] -translate-y-0.5'
                              : 'bg-white border-[#E5CFC2] hover:border-[#3B2322]'
                          }`}
                          style={active ? { backgroundColor: `${chef.themeBg}88` } : undefined}
                        >
                          <ChefAvatar
                            chefId={chef.id}
                            size="md"
                            className="mb-2 mt-2"
                            cosmetics={active ? profile?.equippedCosmetics : undefined}
                          />
                          <span className="font-display font-extrabold text-xs text-[#3B2322]">
                            {chef.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={!connected}
                className="w-full min-h-[52px] py-4 rounded-2xl bg-[#FF4D7D] hover:bg-[#FF3369] disabled:opacity-50 text-white font-display font-extrabold text-base game-btn cursor-pointer"
              >
                {tab === 'create'
                  ? 'Create 3-Player Party Kitchen'
                  : tab === 'spectate'
                    ? 'Watch Live Match as Spectator'
                    : 'Join Kitchen Room'}
              </button>
            </form>
          </div>
        ) : (
          /* Active Party Kitchen Lobby */
          <div className="space-y-6">
            {/* Synchronized Pre-Match Countdown Banner OR Party Ready Status Bar */}
            {countdownActive ? (
              <section
                aria-live="polite"
                className="rounded-3xl bg-gingham-mint border-[2.5px] border-[#3B2322] shadow-[0_6px_0_rgba(59,35,34,0.16)] p-5 sm:p-6 flex flex-col md:flex-row items-center justify-between gap-5 animate-pop-bounce"
              >
                <div className="flex items-center gap-4 text-center md:text-left">
                  <div
                    key={displayCountdownNum}
                    className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-[#FF4D7D] border-[2.5px] border-[#3B2322] shadow-[0_4px_0_#3B2322] flex items-center justify-center font-display font-black text-3xl sm:text-4xl text-white font-mono-tabular animate-countdown-pop shrink-0"
                  >
                    {displayCountdownNum}
                  </div>
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-wider text-[#0E6B4F] mb-0.5">
                      All 3 Chefs Connected &amp; Ready · Group Pose!
                    </p>
                    <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#3B2322]">
                      Kitchen Opens in {displayCountdownNum}s!
                    </h1>
                    <p className="text-xs sm:text-sm font-bold text-[#3B2322]/80 mt-0.5">
                      Grab your aprons — unready now if anyone needs another second!
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={onToggleReady}
                    className="px-5 py-3.5 min-h-[48px] rounded-2xl bg-white hover:bg-[#FFE5D4] text-[#3B2322] font-display font-extrabold text-sm game-btn cursor-pointer whitespace-nowrap"
                  >
                    Cancel Ready
                  </button>
                  {me?.isHost && (
                    <button
                      type="button"
                      onClick={onStartMatch}
                      className="px-6 py-3.5 min-h-[48px] rounded-2xl bg-[#FF4D7D] hover:bg-[#FF3369] text-white font-display font-extrabold text-sm game-btn flex items-center gap-2 cursor-pointer whitespace-nowrap"
                    >
                      <Play className="w-4 h-4" />
                      Start Now!
                    </button>
                  )}
                </div>
              </section>
            ) : (
              <section className="rounded-3xl bg-white game-card p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="px-2.5 py-0.5 rounded-lg bg-[#FFE5D4] border border-[#3B2322]/30 text-[11px] font-extrabold text-[#9A3412]">
                      Party Kitchen · {playersCount}/3 Seated
                    </span>
                    <span className="px-2.5 py-0.5 rounded-lg bg-[#CFF5E7] border border-[#3B2322]/30 text-[11px] font-extrabold text-[#0E6B4F]">
                      {readyPlayersCount}/3 Ready
                    </span>
                    <span
                      className="px-2.5 py-0.5 rounded-lg border border-[#3B2322]/30 text-[11px] font-extrabold"
                      style={{
                        backgroundColor: modeMeta?.bgHex ?? '#FFF3B0',
                        color: modeMeta?.accentHex ?? '#3B2322',
                      }}
                    >
                      {modeMeta?.badgeEmoji} {modeMeta?.name ?? roomState.gameConfig.mode} ·{' '}
                      {roomState.gameConfig.rounds}R · {roomState.gameConfig.cookingSeconds}s ·{' '}
                      {roomState.gameConfig.isRanked ? 'Ranked' : 'Unranked'}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-lg bg-[#E0F2FE] border border-[#3B2322]/25 text-[11px] font-extrabold text-[#0369A1] inline-flex items-center gap-1">
                      <Eye className="w-3 h-3" />
                      {roomState.allowSpectators
                        ? `${roomState.spectatorCount} Watching`
                        : 'Spectators Off'}
                    </span>
                    {me?.isHost && (
                      <button
                        type="button"
                        onClick={() => onOpenCustomGame('update_room')}
                        className="px-2.5 py-0.5 rounded-lg bg-[#EAE0FF] hover:bg-[#DDD0FF] border border-[#3B2322] text-[11px] font-extrabold text-[#5B21B6] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Sliders className="w-3 h-3" />
                        Edit Rules
                      </button>
                    )}
                    {playersCount < 3 && (
                      <span className="text-xs font-bold text-[#D97706]">
                        Waiting for {3 - playersCount} invited{' '}
                        {3 - playersCount === 1 ? 'chef' : 'chefs'} to connect...
                      </span>
                    )}
                    {playersCount === 3 && hasDisconnectedPlayer && (
                      <span className="text-xs font-bold text-[#D97706]">
                        Waiting for reconnecting chef before starting...
                      </span>
                    )}
                  </div>
                  <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#3B2322]">
                    Room{' '}
                    <span className="font-mono-tabular tracking-wider text-[#FF4D7D]">
                      {roomState.roomCode}
                    </span>
                  </h1>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={onToggleReady}
                    className={`px-7 py-3.5 min-h-[52px] rounded-2xl font-display font-extrabold text-base game-btn cursor-pointer whitespace-nowrap flex items-center gap-2 ${
                      me?.ready
                        ? 'bg-[#CFF5E7] hover:bg-[#B4EEDB] text-[#0E6B4F]'
                        : 'bg-[#FFF3B0] hover:bg-[#FFE97D] text-[#3B2322]'
                    }`}
                  >
                    {me?.ready ? (
                      <>
                        <Check className="w-5 h-5" />
                        Ready! (Cancel Ready)
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-5 h-5 text-[#FF4D7D]" />
                        READY TO COOK!
                      </>
                    )}
                  </button>

                  {me?.isHost && (
                    <button
                      type="button"
                      onClick={onStartMatch}
                      disabled={!everyoneConnectedAndReady}
                      className="px-6 py-3.5 min-h-[52px] rounded-2xl bg-[#FF4D7D] hover:bg-[#FF3369] disabled:bg-[#E8D5CB] disabled:text-[#765855] text-white font-display font-extrabold text-sm game-btn flex items-center gap-2 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                    >
                      <Play className="w-4 h-4" />
                      Start Match
                    </button>
                  )}
                </div>
              </section>
            )}

            {/* Three Interactive Kitchen Stations */}
            <section className="rounded-3xl bg-wood-counter border-[2.5px] border-[#3B2322] shadow-[0_6px_0_rgba(59,35,34,0.16)] p-4 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4 px-1">
                <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#3B2322]">
                  Three Party Kitchen Stations
                </h2>
                <span className="text-xs font-extrabold text-[#3B2322]/85 bg-white/85 px-3 py-1 rounded-lg border border-[#3B2322]/25">
                  {everyoneConnectedAndReady
                    ? 'Synchronized Group Pose Active!'
                    : `${connectedPlayersCount}/3 Connected · ${readyPlayersCount}/3 Ready`}
                </span>
              </div>

              <div className="grid md:grid-cols-3 gap-4 sm:gap-5">
                {allSlots.map((slot) => {
                  const player = roomState.players[slot];
                  if (!player) {
                    return (
                      <div
                        key={`empty-${slot}`}
                        className="rounded-3xl border-[2.5px] border-dashed border-[#3B2322]/40 bg-[#FFF9F5]/92 p-5 flex flex-col items-center justify-center text-center min-h-[268px]"
                      >
                        <EmptyStationPotIcon />
                        <p className="font-display font-extrabold text-base text-[#3B2322] mt-2">
                          Station {slot + 1} Open
                        </p>
                        <p className="text-xs font-bold text-[#765855] mt-1 max-w-[210px]">
                          Waiting for an invited chef to join code{' '}
                          <span className="font-mono-tabular font-extrabold text-[#3B2322]">
                            {roomState.roomCode}
                          </span>
                        </p>
                        <button
                          type="button"
                          onClick={handleShareInviteLink}
                          className="mt-4 px-4 py-2 min-h-[40px] rounded-xl bg-[#CFF5E7] hover:bg-[#B2EED8] text-xs font-extrabold text-[#0E6B4F] game-btn flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                          Invite Friend
                        </button>
                      </div>
                    );
                  }

                  const chef = CHEF_MAP[player.chefId] ?? CHEF_MAP.mochi;
                  const isMe = player.id === playerId;
                  const isJustJoined = Boolean(justJoinedPlayerIds[player.id]);

                  const lobbyAnimState: ChefLobbyAnimState | null = !player.connected
                    ? null
                    : isJustJoined
                      ? 'joined'
                      : everyoneConnectedAndReady
                        ? 'group_pose'
                        : player.ready
                          ? 'ready'
                          : 'idle';

                  return (
                    <div
                      key={player.id}
                      className={`rounded-3xl border-[2.5px] border-[#3B2322] shadow-[0_5px_0_rgba(59,35,34,0.18)] p-5 flex flex-col items-center text-center relative min-h-[268px] transition-colors ${
                        !player.connected
                          ? 'bg-[#FFF5EB]'
                          : everyoneConnectedAndReady
                            ? 'bg-[#EAFBF3]'
                            : player.ready
                              ? 'bg-[#F3FCF8]'
                              : 'bg-white'
                      }`}
                    >
                      {/* Top Left: Host & Connection Indicator */}
                      <div className="w-full flex items-center justify-between gap-2 min-h-[28px]">
                        <div className="flex items-center gap-1.5">
                          {player.isHost && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#FFF3B0] border border-[#3B2322]/40 text-[11px] font-extrabold text-[#92400E]">
                              <Crown className="w-3 h-3 text-[#D97706]" />
                              Host
                            </span>
                          )}
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[11px] font-extrabold ${
                              player.connected
                                ? 'bg-[#E6FAF2] border-[#159A73]/40 text-[#0E6B4F]'
                                : 'bg-[#FEF3C7] border-[#D97706]/50 text-[#92400E]'
                            }`}
                          >
                            {player.connected ? (
                              <>
                                <Wifi className="w-3 h-3" />
                                Connected
                              </>
                            ) : (
                              <>
                                <WifiOff className="w-3 h-3" />
                                Reconnecting...
                              </>
                            )}
                          </span>
                        </div>

                        {me?.isHost && !isMe && (
                          <button
                            type="button"
                            onClick={() => onKickPlayer(player.id)}
                            title={`Remove ${player.name}`}
                            aria-label={`Remove ${player.name}`}
                            className="w-8 h-8 rounded-xl bg-[#FFE3E6] hover:bg-[#FFCCD2] border border-[#3B2322] text-[#D62828] flex items-center justify-center cursor-pointer shrink-0"
                          >
                            <UserX className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      {/* Celebratory Join Badge */}
                      {isJustJoined && (
                        <div className="mt-1 px-2.5 py-0.5 rounded-lg bg-[#FFD6E0] border border-[#3B2322] text-[11px] font-extrabold text-[#9D174D] animate-pop-bounce">
                          Welcome to the Kitchen!
                        </div>
                      )}

                      {/* Custom Animated Chef */}
                      <div
                        className="p-1.5 rounded-3xl border-2 border-[#3B2322] shadow-[0_3px_0_#3B2322] mt-4 mb-3"
                        style={{ backgroundColor: chef.themeBg }}
                      >
                        <ChefAvatar
                          chefId={player.chefId}
                          size="lg"
                          cosmetics={player.cosmetics}
                          emote={player.activeEmote}
                          lobbyBubble={player.activeLobbyBubble}
                          lobbyState={lobbyAnimState}
                        />
                      </div>

                      <h3 className="font-display text-lg font-extrabold text-[#3B2322] leading-snug">
                        {player.name}
                        {isMe && <span className="text-[#FF4D7D] ml-1.5">(You)</span>}
                      </h3>
                      <p className="text-xs font-bold text-[#765855] mb-3">
                        {chef.name} · {chef.role}
                      </p>

                      {/* Ready / Connection Status Footer */}
                      <div className="mt-auto w-full pt-2">
                        {!player.connected ? (
                          <div className="px-3 py-1.5 rounded-xl bg-[#FEF3C7] border border-[#D97706]/50 text-xs font-extrabold text-[#92400E]">
                            Holding Station · Waiting to Reconnect
                          </div>
                        ) : player.ready ? (
                          <div className="px-3 py-1.5 rounded-xl bg-[#CFF5E7] border border-[#159A73]/50 text-xs font-extrabold text-[#0E6B4F] inline-flex items-center justify-center gap-1.5 w-full animate-pop-bounce">
                            <Check className="w-4 h-4" />
                            {everyoneConnectedAndReady ? 'Ready & Posing!' : 'Ready to Cook!'}
                          </div>
                        ) : (
                          <div className="px-3 py-1.5 rounded-xl bg-[#FFF8EE] border border-[#3B2322]/20 text-xs font-extrabold text-[#765855]">
                            Not Ready Yet
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Two-column Social Lounge + Invite Friends Grid */}
            <div className="grid lg:grid-cols-12 gap-5">
              {/* Left: Party Interactions + 6 Preset Chat Phrases + Chat Feed */}
              <section className="lg:col-span-7 rounded-3xl bg-white game-card p-5 sm:p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-lg font-extrabold text-[#3B2322] flex items-center gap-2">
                      <MessageCircle className="w-4 h-4 text-[#FF4D7D]" />
                      Party Kitchen Chat &amp; Moves
                    </h2>
                    <p className="text-xs font-semibold text-[#765855]">
                      Wave, dance, react with emotes, or pop a quick kitchen phrase!
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={emoteCooldownRemainingMs > 0}
                      onClick={() => onSendEmote('wave')}
                      className="px-3.5 py-2 min-h-[40px] rounded-xl bg-[#E0F2FE] hover:bg-[#BAE6FD] disabled:opacity-55 text-xs font-extrabold text-[#075985] game-btn flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <Hand className="w-3.5 h-3.5" />
                      Wave at Everyone
                    </button>
                    <button
                      type="button"
                      disabled={emoteCooldownRemainingMs > 0}
                      onClick={() => onSendEmote('dance')}
                      className="px-3.5 py-2 min-h-[40px] rounded-xl bg-[#EAE0FF] hover:bg-[#DDD0FF] disabled:opacity-55 text-xs font-extrabold text-[#5B21B6] game-btn flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <Music className="w-3.5 h-3.5" />
                      Dance Party
                    </button>
                  </div>
                </div>

                {/* Preset Chat Buttons */}
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-extrabold text-[#765855]">
                      Quick Kitchen Phrases
                    </span>
                    {chatCooldownRemainingMs > 0 && (
                      <span className="text-[11px] font-bold text-[#D97706] font-mono-tabular">
                        Cooldown {(chatCooldownRemainingMs / 1000).toFixed(1)}s
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {LOBBY_CHAT_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        disabled={chatCooldownRemainingMs > 0}
                        onClick={() => onSendLobbyChat(preset.id)}
                        className="px-3.5 py-2.5 min-h-[44px] rounded-xl border-2 border-[#3B2322] shadow-[0_2px_0_#3B2322] hover:-translate-y-0.5 active:translate-y-0.5 disabled:opacity-55 disabled:cursor-not-allowed text-left font-display font-extrabold text-xs text-[#3B2322] flex items-center gap-2 transition-transform cursor-pointer"
                        style={{ backgroundColor: preset.bgHex }}
                      >
                        <span className="text-base leading-none">{preset.emoji}</span>
                        <span className="truncate">{preset.text}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Emote Bar */}
                <ChefEmoteBar
                  cooldownUntil={emoteCooldownUntil}
                  onSendEmote={onSendEmote}
                  compact
                />

                {/* Live Lobby Chat Feed */}
                <div className="rounded-2xl bg-[#FFF8EE] border-2 border-[#3B2322]/20 p-3.5">
                  <p className="text-[11px] font-extrabold uppercase tracking-wide text-[#765855] mb-2">
                    Kitchen Feed
                  </p>
                  {roomState.lobbyChat.length === 0 ? (
                    <p className="text-xs font-semibold text-[#9C7D78] italic">
                      No messages yet — tap a phrase above to say hi!
                    </p>
                  ) : (
                    <ul className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                      {roomState.lobbyChat.slice(-6).map((entry) => {
                        const chefColor = CHEF_MAP[entry.chefId]?.accentHex ?? '#FF4D7D';
                        return (
                          <li
                            key={entry.id}
                            className="text-xs font-semibold text-[#3B2322] flex items-baseline gap-1.5 animate-pop-bounce"
                          >
                            <span
                              className="font-display font-extrabold shrink-0"
                              style={{ color: chefColor }}
                            >
                              {entry.playerName}:
                            </span>
                            <span>
                              {entry.emoji} {entry.text}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </section>

              {/* Right: Invite Friends & Share */}
              <section className="lg:col-span-5 rounded-3xl bg-white game-card p-5 sm:p-6 flex flex-col justify-between space-y-4">
                <div className="space-y-4">
                  <div>
                    <h2 className="font-display text-lg font-extrabold text-[#3B2322] flex items-center gap-2">
                      <UserPlus className="w-4 h-4 text-[#159A73]" />
                      Invite Friends to Cook
                    </h2>
                    <p className="text-xs font-semibold text-[#765855]">
                      Share your room code or invite link so two more chefs can join.
                    </p>
                  </div>

                  {/* Big Room Code + Copy/Share Actions */}
                  <div className="rounded-2xl bg-[#FFF8EE] border-2 border-[#3B2322] p-4 space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#765855]">
                          Room Code
                        </p>
                        <p className="font-mono-tabular text-2xl sm:text-3xl font-black tracking-widest text-[#3B2322]">
                          {roomState.roomCode}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyCode}
                        className="px-3.5 py-2.5 min-h-[44px] rounded-xl bg-[#FFF3B0] hover:bg-[#FFE97D] text-xs font-extrabold game-btn flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        {copiedState === 'code' ? (
                          <Check className="w-3.5 h-3.5 text-[#159A73]" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        {copiedState === 'code' ? 'Copied Code!' : 'Copy Code'}
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={handleShareInviteLink}
                        className="px-3 py-2.5 min-h-[44px] rounded-xl bg-[#CFF5E7] hover:bg-[#B2EED8] text-xs font-extrabold text-[#0E6B4F] game-btn flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        {copiedState === 'link' ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Share2 className="w-3.5 h-3.5" />
                        )}
                        {copiedState === 'link' ? 'Link Copied!' : 'Share Invite Link'}
                      </button>
                      <button
                        type="button"
                        onClick={handleCopyInviteMessage}
                        className="px-3 py-2.5 min-h-[44px] rounded-xl bg-[#FFE5D4] hover:bg-[#FFD4B8] text-xs font-extrabold text-[#3B2322] game-btn flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        {copiedState === 'message' ? (
                          <Check className="w-3.5 h-3.5 text-[#159A73]" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        {copiedState === 'message' ? 'Copied Invite!' : 'Copy Invite Note'}
                      </button>
                    </div>
                  </div>

                  {/* Shareable Invitation Message + Spectator Link + Friend Quick Invites */}
                  <div className="rounded-2xl bg-[#FFFDF9] border border-[#3B2322]/25 p-3 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[11px] font-extrabold text-[#765855]">
                        Spectator Mode ({roomState.spectatorCount} live)
                      </p>
                      <div className="flex items-center gap-2">
                        {me?.isHost && (
                          <button
                            type="button"
                            onClick={() => onToggleAllowSpectators(!roomState.allowSpectators)}
                            className={`px-2.5 py-1 rounded-lg border text-[11px] font-extrabold cursor-pointer ${
                              roomState.allowSpectators
                                ? 'bg-[#CFF5E7] border-[#159A73] text-[#0E6B4F]'
                                : 'bg-[#FFE3E6] border-[#E11D48] text-[#9F1239]'
                            }`}
                          >
                            {roomState.allowSpectators ? 'Spectators Allowed' : 'Spectators Off'}
                          </button>
                        )}
                        {roomState.allowSpectators && (
                          <button
                            type="button"
                            onClick={handleCopySpectateLink}
                            className="px-2.5 py-1 rounded-lg bg-[#E0F2FE] hover:bg-[#BAE6FD] border border-[#3B2322] text-[11px] font-extrabold text-[#0369A1] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Eye className="w-3 h-3" />
                            {copiedState === 'spectate' ? 'Copied!' : 'Spectate Link'}
                          </button>
                        )}
                      </div>
                    </div>

                    <p className="text-[11px] font-extrabold text-[#765855] pt-1">
                      Shareable Invitation Message
                    </p>
                    <p className="text-xs font-semibold text-[#3B2322] break-all select-all">
                      {inviteMessage}
                    </p>

                    {profile && profile.friends.length > 0 && (
                      <div className="pt-2 border-t border-[#3B2322]/10 space-y-1.5">
                        <p className="text-[11px] font-extrabold text-[#765855]">
                          Quick-Invite Friends
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {profile.friends.slice(0, 5).map((f) => (
                            <button
                              key={f.profileId}
                              type="button"
                              onClick={() => onSendRoomInvite(f.profileId)}
                              className="px-2.5 py-1 rounded-lg bg-[#FFF3B0] hover:bg-[#FFE97D] border border-[#3B2322] text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Send className="w-3 h-3 text-[#FF4D7D]" />
                              {f.displayName}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Join Another Room Code Toggle */}
                <div className="pt-2 border-t border-[#3B2322]/15">
                  {!showSwitchRoom ? (
                    <button
                      type="button"
                      onClick={() => setShowSwitchRoom(true)}
                      className="text-xs font-extrabold text-[#765855] hover:text-[#FF4D7D] flex items-center gap-1.5 cursor-pointer"
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      Have a friend&apos;s room code? Join another room
                    </button>
                  ) : (
                    <form onSubmit={handleQuickSwitchJoin} className="flex items-center gap-2">
                      <input
                        type="text"
                        maxLength={6}
                        value={switchRoomCode}
                        onChange={(e) =>
                          setSwitchRoomCode(
                            e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '')
                          )
                        }
                        placeholder="CODE"
                        aria-label="Friend room code"
                        className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-[#FFF8EE] border-2 border-[#3B2322] font-mono-tabular text-sm font-extrabold uppercase tracking-widest focus:border-[#FF4D7D] focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="px-3.5 py-2 min-h-[40px] rounded-xl bg-[#CFF5E7] text-xs font-extrabold game-btn cursor-pointer whitespace-nowrap"
                      >
                        Join
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowSwitchRoom(false)}
                        className="px-2.5 py-2 min-h-[40px] rounded-xl bg-white text-xs font-bold border border-[#3B2322]/30 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </form>
                  )}
                </div>
              </section>
            </div>

            {/* Customize Name & Character */}
            {me && (
              <section className="rounded-3xl bg-white game-card p-5 sm:p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
                  <div>
                    <h2 className="font-display text-lg font-extrabold text-[#3B2322] flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-[#FF4D7D]" />
                      Customize Your Chef
                    </h2>
                    <p className="text-xs font-semibold text-[#765855]">
                      Each player picks a distinct 3D cartoon chef character and wardrobe outfit.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenWardrobe(me.chefId)}
                      className="px-3.5 py-2 min-h-[42px] rounded-xl bg-[#FFF3B0] hover:bg-[#FFE97D] text-xs font-extrabold text-[#3B2322] game-btn flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <Shirt className="w-3.5 h-3.5 text-[#D97706]" />
                      Chef Wardrobe
                    </button>
                    <input
                      type="text"
                      maxLength={18}
                      value={lobbyNameDraft}
                      onChange={(e) => setLobbyNameDraft(e.target.value)}
                      onBlur={() => {
                        if (lobbyNameDraft.trim() && lobbyNameDraft.trim() !== me.name) {
                          onUpdateProfile({ playerName: lobbyNameDraft.trim() });
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && lobbyNameDraft.trim()) {
                          onUpdateProfile({ playerName: lobbyNameDraft.trim() });
                        }
                      }}
                      aria-label="Edit your chef nickname"
                      className="px-3.5 py-2 min-h-[42px] rounded-xl bg-[#FFF8EE] border-2 border-[#3B2322] focus:border-[#FF4D7D] focus:outline-none text-sm font-bold w-40 sm:w-44"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (lobbyNameDraft.trim()) {
                          onUpdateProfile({ playerName: lobbyNameDraft.trim() });
                        }
                      }}
                      className="px-4 py-2 min-h-[42px] rounded-xl bg-[#FFE5D4] hover:bg-[#FFD4B8] text-xs font-extrabold game-btn cursor-pointer whitespace-nowrap"
                    >
                      Save Name
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  {CHEF_CHARACTERS.map((chef) => {
                    const owner = roomState.players.find((p) => p.chefId === chef.id);
                    const isMine = owner?.id === playerId;
                    const takenByOther = Boolean(owner && !isMine);

                    return (
                      <button
                        key={chef.id}
                        type="button"
                        disabled={takenByOther}
                        onClick={() => {
                          if (!isMine && !takenByOther) {
                            soundEngine.playPop();
                            onUpdateProfile({ chefId: chef.id });
                          }
                        }}
                        className={`rounded-2xl p-3.5 border-2 flex flex-col items-center text-center transition-all ${
                          isMine
                            ? 'border-[#3B2322] shadow-[0_3px_0_#3B2322] -translate-y-0.5 cursor-default'
                            : takenByOther
                              ? 'opacity-45 bg-[#F9F4F0] border-[#D8C5B8] cursor-not-allowed'
                              : 'bg-white border-[#E5CFC2] hover:border-[#3B2322] cursor-pointer'
                        }`}
                        style={isMine ? { backgroundColor: `${chef.themeBg}88` } : undefined}
                      >
                        <ChefAvatar
                          chefId={chef.id}
                          size="md"
                          className="mb-2 mt-2"
                          cosmetics={owner?.cosmetics}
                        />
                        <span className="font-display font-extrabold text-xs text-[#3B2322]">
                          {chef.name}
                        </span>
                        <span className="text-[11px] font-bold text-[#765855] mt-0.5 truncate max-w-full">
                          {isMine
                            ? 'Your Chef'
                            : takenByOther
                              ? `Taken: ${owner?.name}`
                              : chef.role}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}
          </div>
        )}
      </main>
    </div>
  );
};
