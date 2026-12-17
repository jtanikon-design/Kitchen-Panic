import { useCallback, useEffect, useRef, useState } from 'react';
import {
  EMOTE_COOLDOWN_MS,
  LOBBY_CHAT_BUBBLE_MS,
  LOBBY_CHAT_COOLDOWN_MS,
} from '../../shared/catalog.ts';
import type {
  AccessibilityPreferences,
  AnnouncementBanner,
  ChallengeNotification,
  ChefEmoteId,
  ChefId,
  ClientMessage,
  CookingActionType,
  DisasterChallengeState,
  EquippedCosmetics,
  KitchenDisaster,
  LeaderboardEntry,
  LeaderboardMetric,
  LeaderboardPeriod,
  MatchRewardSummary,
  MissionScope,
  NotificationPreferences,
  PlayerProfilePublic,
  PrivacyPreferences,
  PublicRoomState,
  RoomGameConfig,
  SeasonalEventMeta,
  ServerMessage,
  SpectatorReactionId,
  SupportedLanguage,
} from '../../shared/types.ts';
import type { CommunityHubPayload } from '../components/CommunityHubModal.tsx';
import type { DisasterActionSubmitPayload } from '../components/DisasterMiniGames.tsx';
import { EventSoundDeduper } from '../utils/audioPreferences.ts';
import { soundEngine } from '../utils/soundEngine.ts';

interface StoredSession {
  roomCode: string;
  playerId: string;
  playerToken: string;
}

interface StoredSpectatorSession {
  roomCode: string;
  spectatorId: string;
  spectatorToken: string;
}

interface StoredProfileCredentials {
  profileId: string;
  profileToken: string;
}

export interface LeaderboardState {
  metric: LeaderboardMetric;
  period: LeaderboardPeriod;
  friendsOnly: boolean;
  page: number;
  totalPages: number;
  totalCount: number;
  entries: LeaderboardEntry[];
  myRank: number | null;
}

export interface SeasonalStatusState {
  activeEvent: SeasonalEventMeta | null;
  activeEndsAt: number | null;
  upcomingEvents: Array<{ event: SeasonalEventMeta; startsAt: number; endsAt: number }>;
  announcements: AnnouncementBanner[];
  serverNow: number;
}

const SESSION_KEY = 'kitchen_panic_session_v1';
const SPECTATOR_KEY = 'kitchen_panic_spectator_v1';
const PROFILE_KEY = 'kitchen_panic_profile_v1';

function readStoredSession(): StoredSession | null {
  try {
    const raw = window.sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredSession;
    if (parsed.roomCode && parsed.playerToken && parsed.playerId) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function saveStoredSession(session: StoredSession | null) {
  try {
    if (!session) {
      window.sessionStorage.removeItem(SESSION_KEY);
    } else {
      window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    }
  } catch {
    // Ignore storage errors
  }
}

function readStoredSpectatorSession(): StoredSpectatorSession | null {
  try {
    const raw = window.sessionStorage.getItem(SPECTATOR_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredSpectatorSession;
    if (parsed.roomCode && parsed.spectatorId && parsed.spectatorToken) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function saveStoredSpectatorSession(session: StoredSpectatorSession | null) {
  try {
    if (!session) {
      window.sessionStorage.removeItem(SPECTATOR_KEY);
    } else {
      window.sessionStorage.setItem(SPECTATOR_KEY, JSON.stringify(session));
    }
  } catch {
    // Ignore storage errors
  }
}

function readStoredProfile(): StoredProfileCredentials | null {
  try {
    const raw = window.localStorage.getItem(PROFILE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredProfileCredentials;
    if (parsed.profileId && parsed.profileToken) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function saveStoredProfile(creds: StoredProfileCredentials | null) {
  try {
    if (!creds) {
      window.localStorage.removeItem(PROFILE_KEY);
    } else {
      window.localStorage.setItem(PROFILE_KEY, JSON.stringify(creds));
    }
  } catch {
    // Ignore storage errors
  }
}

function buildWsUrl(): string {
  const override = import.meta.env.VITE_WS_URL as string | undefined;
  if (override && override.trim().length > 0) {
    return override.trim();
  }
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}/ws`;
}

export interface ToastNotice {
  id: number;
  message: string;
  tone: 'info' | 'success' | 'warning';
}

export function useKitchenSocket() {
  const [connected, setConnected] = useState(false);
  const [roomState, setRoomState] = useState<PublicRoomState | null>(null);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [spectatorId, setSpectatorId] = useState<string | null>(null);
  const [profile, setProfile] = useState<PlayerProfilePublic | null>(null);
  const [profileToken, setProfileToken] = useState<string | null>(
    () => readStoredProfile()?.profileToken ?? null
  );
  const [lastMatchReward, setLastMatchReward] = useState<MatchRewardSummary | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardState | null>(null);
  const [seasonalStatus, setSeasonalStatus] = useState<SeasonalStatusState | null>(null);
  const [communityHub, setCommunityHub] = useState<CommunityHubPayload | null>(null);
  const [recoveryPasskey, setRecoveryPasskey] = useState<{
    recoveryCode: string;
    expiresAt: number;
  } | null>(null);
  const [announcements, setAnnouncements] = useState<AnnouncementBanner[]>([]);
  const [challengeNotifs, setChallengeNotifs] = useState<ChallengeNotification[]>([]);
  const [emoteCooldownUntil, setEmoteCooldownUntil] = useState<number>(0);
  const [lobbyChatCooldownUntil, setLobbyChatCooldownUntil] = useState<number>(0);
  const [justJoinedPlayerIds, setJustJoinedPlayerIds] = useState<Record<string, number>>({});
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastNotice | null>(null);
  const [lastDisasterBanner, setLastDisasterBanner] = useState<{
    disaster: KitchenDisaster;
    disasterEndsAt: number;
    disasterChallenge: DisasterChallengeState | null;
    knockedIngredientId: string | null;
    timestamp: number;
  } | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [disasterSecondsLeft, setDisasterSecondsLeft] = useState<number>(0);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const joinBadgeTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const serverClockOffsetRef = useRef<number>(0);
  const playerIdRef = useRef<string | null>(null);
  const spectatorIdRef = useRef<string | null>(null);
  const profileRef = useRef<PlayerProfilePublic | null>(null);
  profileRef.current = profile;
  const roomStateRef = useRef<PublicRoomState | null>(null);
  roomStateRef.current = roomState;
  const prevPhaseRef = useRef<string | null>(null);
  const prevMyReadyRef = useRef<boolean>(false);
  const prevTickRef = useRef<number>(0);
  const prevLobbyTickRef = useRef<number>(0);
  const manualLeaveRef = useRef<boolean>(false);
  const soundDeduperRef = useRef<EventSoundDeduper>(new EventSoundDeduper());

  const showToast = useCallback((message: string, tone: 'info' | 'success' | 'warning' = 'info') => {
    setToast({ id: Date.now(), message, tone });
  }, []);

  const pushChallengeNotifs = useCallback((incoming?: ChallengeNotification[]) => {
    if (!incoming || incoming.length === 0) return;
    setChallengeNotifs((prev) => {
      const seen = new Set(prev.map((n) => n.id));
      const additions = incoming.filter((n) => !seen.has(n.id));
      if (additions.length === 0) return prev;
      return [...prev, ...additions].slice(-4);
    });
  }, []);

  const dismissChallengeNotif = useCallback((id: string) => {
    setChallengeNotifs((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const connect = useCallback(() => {
    if (
      wsRef.current &&
      (wsRef.current.readyState === WebSocket.OPEN ||
        wsRef.current.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }

    const ws = new WebSocket(buildWsUrl());
    wsRef.current = ws;

    ws.onopen = () => {
      setConnected(true);
      setErrorMsg(null);
      const storedProfile = readStoredProfile();
      ws.send(
        JSON.stringify({
          type: 'auth_profile',
          profileId: storedProfile?.profileId,
          profileToken: storedProfile?.profileToken,
        } satisfies ClientMessage)
      );
      ws.send(JSON.stringify({ type: 'get_seasonal_status' } satisfies ClientMessage));

      const existing = readStoredSession();
      const existingSpectator = readStoredSpectatorSession();
      if (existing && !manualLeaveRef.current) {
        ws.send(
          JSON.stringify({
            type: 'reconnect_room',
            roomCode: existing.roomCode,
            playerToken: existing.playerToken,
          } satisfies ClientMessage)
        );
      } else if (existingSpectator && !manualLeaveRef.current) {
        ws.send(
          JSON.stringify({
            type: 'reconnect_spectator',
            roomCode: existingSpectator.roomCode,
            spectatorToken: existingSpectator.spectatorToken,
          } satisfies ClientMessage)
        );
      }
    };

    ws.onmessage = (event) => {
      let msg: ServerMessage;
      try {
        msg = JSON.parse(event.data as string) as ServerMessage;
      } catch {
        return;
      }

      switch (msg.type) {
        case 'profile_state': {
          setProfile(msg.profile);
          if (msg.profileToken) {
            setProfileToken(msg.profileToken);
            saveStoredProfile({
              profileId: msg.profile.profileId,
              profileToken: msg.profileToken,
            });
          }
          if (msg.dailyCoinsGranted && msg.dailyCoinsGranted > 0) {
            soundEngine.playRewardCoins();
            showToast(`Daily Chef Gift: +${msg.dailyCoinsGranted} Coins!`, 'success');
          }
          pushChallengeNotifs(msg.notifications);
          break;
        }

        case 'match_rewards': {
          setProfile(msg.profile);
          setLastMatchReward(msg.reward);
          soundEngine.playRewardCoins();
          pushChallengeNotifs(msg.notifications);
          break;
        }

        case 'challenge_notifications': {
          soundEngine.playRewardCoins();
          pushChallengeNotifs(msg.notifications);
          break;
        }

        case 'notification_pushed': {
          soundEngine.playChatPop();
          showToast(msg.notification.title, 'info');
          setProfile((prev) => {
            if (!prev) return prev;
            const exists = prev.notifications.some((n) => n.id === msg.notification.id);
            const nextList = exists
              ? prev.notifications
              : [msg.notification, ...prev.notifications].slice(0, 40);
            return {
              ...prev,
              notifications: nextList,
              unreadNotificationCount: msg.unreadCount,
            };
          });
          break;
        }

        case 'leaderboard_data': {
          setLeaderboard({
            metric: msg.metric,
            period: msg.period,
            friendsOnly: msg.friendsOnly,
            page: msg.page,
            totalPages: msg.totalPages,
            totalCount: msg.totalCount,
            entries: msg.entries,
            myRank: msg.myRank,
          });
          break;
        }

        case 'seasonal_status_data': {
          setSeasonalStatus({
            activeEvent: msg.activeEvent,
            activeEndsAt: msg.activeEndsAt,
            upcomingEvents: msg.upcomingEvents,
            announcements: msg.announcements,
            serverNow: msg.serverNow,
          });
          setAnnouncements(msg.announcements);
          break;
        }

        case 'announcements_updated': {
          setAnnouncements(msg.announcements);
          setSeasonalStatus((prev) =>
            prev ? { ...prev, announcements: msg.announcements } : prev
          );
          break;
        }

        case 'community_hub_data': {
          setCommunityHub({
            featuredPresets: msg.featuredPresets,
            myPresets: msg.myPresets,
            savedPresets: msg.savedPresets,
            totalPresets: msg.totalPresets,
            page: msg.page,
            totalPages: msg.totalPages,
            challenges: msg.challenges,
            competitions: msg.competitions,
            showcaseChefs: msg.showcaseChefs,
          });
          break;
        }

        case 'preset_saved': {
          showToast(`Preset "${msg.preset.title}" saved (${msg.preset.shareCode})!`, 'success');
          break;
        }

        case 'recovery_code_generated': {
          setRecoveryPasskey({
            recoveryCode: msg.recoveryCode,
            expiresAt: msg.expiresAt,
          });
          soundEngine.playPop();
          showToast('Recovery passkey generated!', 'success');
          break;
        }

        case 'account_deleted': {
          saveStoredProfile(null);
          saveStoredSession(null);
          saveStoredSpectatorSession(null);
          setProfileToken(null);
          setRoomState(null);
          setPlayerId(null);
          setSpectatorId(null);
          playerIdRef.current = null;
          spectatorIdRef.current = null;
          showToast('Account removed cleanly. Fresh chef guest profile created.', 'info');
          break;
        }

        case 'emote_triggered': {
          const emoteKey = `emote:${msg.playerId}:${msg.emote.triggeredAt}`;
          if (soundDeduperRef.current.shouldPlay(emoteKey)) {
            soundEngine.playEmote(msg.emote.emoteId);
          }
          setRoomState((prev) => {
            if (!prev || prev.roomCode !== msg.roomCode) return prev;
            return {
              ...prev,
              players: prev.players.map((p) =>
                p.id === msg.playerId ? { ...p, activeEmote: msg.emote } : p
              ),
            };
          });
          break;
        }

        case 'lobby_chat_message': {
          const chatKey = `chat:${msg.message.id}`;
          if (soundDeduperRef.current.shouldPlay(chatKey)) {
            soundEngine.playChatPop();
          }
          setRoomState((prev) => {
            if (!prev || prev.roomCode !== msg.roomCode) return prev;
            const exists = prev.lobbyChat.some((entry) => entry.id === msg.message.id);
            const nextChat = exists
              ? prev.lobbyChat
              : [...prev.lobbyChat, msg.message].slice(-25);
            return {
              ...prev,
              lobbyChat: nextChat,
              players: prev.players.map((p) =>
                p.id === msg.message.playerId
                  ? {
                      ...p,
                      activeLobbyBubble: {
                        presetId: msg.message.presetId,
                        text: msg.message.text,
                        emoji: msg.message.emoji,
                        triggeredAt: msg.message.createdAt,
                        expiresAt: msg.message.createdAt + LOBBY_CHAT_BUBBLE_MS,
                      },
                    }
                  : p
              ),
            };
          });
          break;
        }

        case 'lobby_player_joined': {
          const joinKey = `join:${msg.roomCode}:${msg.playerId}`;
          if (soundDeduperRef.current.shouldPlay(joinKey)) {
            soundEngine.playJoinCelebrate();
          }
          const joinedAt = Date.now();
          setJustJoinedPlayerIds((prev) => ({ ...prev, [msg.playerId]: joinedAt }));
          if (joinBadgeTimersRef.current[msg.playerId]) {
            clearTimeout(joinBadgeTimersRef.current[msg.playerId]);
          }
          joinBadgeTimersRef.current[msg.playerId] = setTimeout(() => {
            setJustJoinedPlayerIds((prev) => {
              const next = { ...prev };
              delete next[msg.playerId];
              return next;
            });
            delete joinBadgeTimersRef.current[msg.playerId];
          }, 2800);
          break;
        }

        case 'session_established': {
          manualLeaveRef.current = false;
          saveStoredSpectatorSession(null);
          spectatorIdRef.current = null;
          setSpectatorId(null);

          playerIdRef.current = msg.playerId;
          setPlayerId(msg.playerId);
          saveStoredSession({
            roomCode: msg.roomCode,
            playerId: msg.playerId,
            playerToken: msg.playerToken,
          });
          soundDeduperRef.current.reset();
          soundDeduperRef.current.seedFromRoomState(msg.state);
          serverClockOffsetRef.current = msg.state.serverNow - Date.now();
          const myMe = msg.state.players.find((p) => p.id === msg.playerId);
          prevMyReadyRef.current = Boolean(myMe?.ready);
          prevPhaseRef.current = msg.state.phase;
          setRoomState(msg.state);
          setErrorMsg(null);
          break;
        }

        case 'spectator_session_established': {
          manualLeaveRef.current = false;
          saveStoredSession(null);
          playerIdRef.current = null;
          setPlayerId(null);

          spectatorIdRef.current = msg.spectatorId;
          setSpectatorId(msg.spectatorId);
          saveStoredSpectatorSession({
            roomCode: msg.roomCode,
            spectatorId: msg.spectatorId,
            spectatorToken: msg.spectatorToken,
          });
          soundDeduperRef.current.reset();
          soundDeduperRef.current.seedFromRoomState(msg.state);
          serverClockOffsetRef.current = msg.state.serverNow - Date.now();
          prevMyReadyRef.current = false;
          prevPhaseRef.current = msg.state.phase;
          setRoomState(msg.state);
          setErrorMsg(null);
          showToast(`Watching Room ${msg.roomCode} live`, 'info');
          break;
        }

        case 'spectator_reaction_triggered': {
          soundEngine.playPop();
          setRoomState((prev) => {
            if (!prev || prev.roomCode !== msg.roomCode) return prev;
            const exists = prev.spectatorReactions.some((r) => r.id === msg.reaction.id);
            if (exists) return prev;
            return {
              ...prev,
              spectatorReactions: [...prev.spectatorReactions, msg.reaction].slice(-12),
            };
          });
          break;
        }

        case 'room_state': {
          serverClockOffsetRef.current = msg.state.serverNow - Date.now();
          const prevPhase = prevPhaseRef.current;
          const myId = playerIdRef.current;
          const meInRoom = myId ? msg.state.players.find((p) => p.id === myId) : undefined;
          const nextReady = Boolean(meInRoom?.ready);
          if (msg.state.phase === 'LOBBY' && !prevMyReadyRef.current && nextReady) {
            soundEngine.playReadyConfirm();
          }
          prevMyReadyRef.current = nextReady;

          if (msg.state.lobbyCountdownActive) {
            const cKey = `lobby_countdown:${msg.state.lobbyCountdownEndsAt ?? 'active'}`;
            if (soundDeduperRef.current.shouldPlay(cKey)) {
              soundEngine.playCountdownStep(3);
            }
          }

          if (msg.state.phase === 'COOKING') {
            for (const p of msg.state.players) {
              if (p.submitted && p.id !== myId) {
                const subKey = `submit:${msg.state.roundNumber}:${p.id}`;
                if (soundDeduperRef.current.shouldPlay(subKey)) {
                  soundEngine.playPop();
                }
              }
            }
          }

          if (prevPhase && prevPhase !== msg.state.phase) {
            if (msg.state.phase === 'COOKING') {
              soundEngine.playBell();
              setLastDisasterBanner(null);
            } else if (msg.state.phase === 'ROUND_RESULTS') {
              const vKey = `verdict:${msg.state.roundNumber}`;
              if (soundDeduperRef.current.shouldPlay(vKey)) {
                soundEngine.playFanfare();
              }
            } else if (msg.state.phase === 'MATCH_RESULTS') {
              soundEngine.playPop();
            } else if (msg.state.phase === 'ROUND_REVEAL') {
              if (prevPhase === 'LOBBY') {
                soundEngine.playCountdownGo();
              } else {
                soundEngine.playPop();
              }
              setLastDisasterBanner(null);
              if (msg.state.roundNumber === 1) {
                setLastMatchReward(null);
              }
            }
          }
          prevPhaseRef.current = msg.state.phase;
          setRoomState(msg.state);
          break;
        }

        case 'disaster_triggered': {
          const round = roomStateRef.current?.roundNumber ?? 0;
          const dKey = `disaster:${round}:${msg.disaster.id}:${msg.disasterEndsAt}`;
          if (soundDeduperRef.current.shouldPlay(dKey)) {
            soundEngine.playDisasterAlert(msg.disaster.id);
          }
          const myId = playerIdRef.current;
          const knocked =
            myId && msg.knockedIngredientByPlayer
              ? msg.knockedIngredientByPlayer[myId] ?? null
              : null;
          setLastDisasterBanner({
            disaster: msg.disaster,
            disasterEndsAt: msg.disasterEndsAt,
            disasterChallenge: msg.disasterChallenge ?? null,
            knockedIngredientId: knocked,
            timestamp: Date.now(),
          });
          break;
        }

        case 'player_toast': {
          showToast(msg.message, msg.tone);
          break;
        }

        case 'kicked': {
          saveStoredSession(null);
          saveStoredSpectatorSession(null);
          playerIdRef.current = null;
          spectatorIdRef.current = null;
          setPlayerId(null);
          setSpectatorId(null);
          setRoomState(null);
          setErrorMsg(msg.reason);
          soundEngine.playError();
          break;
        }

        case 'error': {
          if (
            msg.code === 'ROOM_NOT_FOUND' ||
            msg.code === 'INVALID_SESSION' ||
            msg.code === 'SPECTATORS_DISABLED'
          ) {
            saveStoredSession(null);
            saveStoredSpectatorSession(null);
            if (spectatorIdRef.current && msg.code === 'SPECTATORS_DISABLED') {
              spectatorIdRef.current = null;
              setSpectatorId(null);
              setRoomState(null);
            }
          }
          setErrorMsg(msg.message);
          soundEngine.playError();
          break;
        }

        case 'pong': {
          serverClockOffsetRef.current = msg.serverNow - Date.now();
          break;
        }
      }
    };

    ws.onclose = () => {
      setConnected(false);
      wsRef.current = null;
      if (!manualLeaveRef.current) {
        reconnectTimerRef.current = setTimeout(() => {
          connect();
        }, 1500);
      }
    };

    ws.onerror = () => {
      setConnected(false);
    };
  }, [showToast, pushChallengeNotifs]);

  useEffect(() => {
    connect();
    return () => {
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      Object.values(joinBadgeTimersRef.current).forEach(clearTimeout);
      joinBadgeTimersRef.current = {};
      if (wsRef.current) {
        wsRef.current.onclose = null;
        wsRef.current.close();
      }
    };
  }, [connect]);

  // Smooth synced countdown timer for lobby countdown, phase, and active disaster
  useEffect(() => {
    const updateCountdown = () => {
      if (!roomState || !roomState.phaseEndsAt) {
        setSecondsLeft(0);
        setDisasterSecondsLeft(0);
        prevLobbyTickRef.current = 0;
        return;
      }
      const adjustedNow = Date.now() + serverClockOffsetRef.current;
      const secs = Math.max(0, Math.ceil((roomState.phaseEndsAt - adjustedNow) / 1000));
      setSecondsLeft(secs);

      if (roomState.activeDisaster && !roomState.disasterEnded && roomState.disasterEndsAt) {
        const dSecs = Math.max(0, Math.ceil((roomState.disasterEndsAt - adjustedNow) / 1000));
        setDisasterSecondsLeft(dSecs);
      } else {
        setDisasterSecondsLeft(0);
      }

      if (
        roomState.phase === 'LOBBY' &&
        roomState.lobbyCountdownActive &&
        secs > 0 &&
        secs <= 4 &&
        prevLobbyTickRef.current !== secs
      ) {
        prevLobbyTickRef.current = secs;
        soundEngine.playCountdownStep(Math.min(3, Math.max(1, secs)));
      } else if (!roomState.lobbyCountdownActive) {
        prevLobbyTickRef.current = 0;
      }

      if (
        roomState.phase === 'COOKING' &&
        secs > 0 &&
        secs <= 5 &&
        prevTickRef.current !== secs
      ) {
        prevTickRef.current = secs;
        soundEngine.playTick();
      } else if (secs > 5) {
        prevTickRef.current = 0;
      }
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 150);
    return () => clearInterval(interval);
  }, [roomState]);

  // Clear toast automatically
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const send = useCallback(
    (msg: ClientMessage) => {
      const ws = wsRef.current;
      if (!ws || ws.readyState !== WebSocket.OPEN) {
        setErrorMsg('Reconnecting to kitchen server...');
        connect();
        return false;
      }
      ws.send(JSON.stringify(msg));
      return true;
    },
    [connect]
  );

  // Account & Wardrobe Actions
  const claimDailyReward = useCallback(() => {
    return send({ type: 'claim_daily_reward' });
  }, [send]);

  const claimMissionReward = useCallback(
    (scope: MissionScope, missionId: string) => {
      return send({ type: 'claim_mission_reward', scope, missionId });
    },
    [send]
  );

  const claimStreakMilestone = useCallback(
    (milestoneDays: number) => {
      return send({ type: 'claim_streak_milestone', milestoneDays });
    },
    [send]
  );

  const claimTutorialReward = useCallback(() => {
    return send({ type: 'claim_tutorial_reward' });
  }, [send]);

  const setTutorialState = useCallback(
    (updates: { completed?: boolean; hintsEnabled?: boolean; resetPractice?: boolean }) => {
      return send({ type: 'set_tutorial_state', ...updates });
    },
    [send]
  );

  const purchaseCosmetic = useCallback(
    (cosmeticId: string) => {
      soundEngine.playPurchase();
      return send({ type: 'purchase_cosmetic', cosmeticId });
    },
    [send]
  );

  const equipCosmetics = useCallback(
    (cosmetics: EquippedCosmetics) => {
      soundEngine.playWardrobeTry();
      return send({ type: 'equip_cosmetics', cosmetics });
    },
    [send]
  );

  const updateAccountProfile = useCallback(
    (updates: {
      displayName?: string;
      avatarChefId?: ChefId;
      hintsEnabled?: boolean;
      appearOffline?: boolean;
      showcasePublic?: boolean;
      language?: SupportedLanguage;
    }) => {
      return send({ type: 'update_account_profile', ...updates });
    },
    [send]
  );

  const updateAccessibilityPrefs = useCallback(
    (prefs: Partial<AccessibilityPreferences>) => {
      return send({ type: 'update_accessibility_prefs', prefs });
    },
    [send]
  );

  const updatePrivacyPrefs = useCallback(
    (prefs: Partial<PrivacyPreferences>) => {
      return send({ type: 'update_privacy_prefs', prefs });
    },
    [send]
  );

  const blockPlayer = useCallback(
    (targetProfileId: string) => send({ type: 'block_player', targetProfileId }),
    [send]
  );

  const unblockPlayer = useCallback(
    (targetProfileId: string) => send({ type: 'unblock_player', targetProfileId }),
    [send]
  );

  const mutePlayer = useCallback(
    (targetProfileId: string) => send({ type: 'mute_player', targetProfileId }),
    [send]
  );

  const unmutePlayer = useCallback(
    (targetProfileId: string) => send({ type: 'unmute_player', targetProfileId }),
    [send]
  );

  const reportPlayer = useCallback(
    (targetProfileId: string, targetName: string, reason: string, context?: string) =>
      send({ type: 'report_player', targetProfileId, targetName, reason, context }),
    [send]
  );

  const generateRecoveryCode = useCallback(() => {
    return send({ type: 'generate_recovery_code' });
  }, [send]);

  const redeemRecoveryCode = useCallback(
    (recoveryCode: string) => send({ type: 'redeem_recovery_code', recoveryCode }),
    [send]
  );

  const deleteAccount = useCallback(
    (confirmPhrase: string) => send({ type: 'delete_account', confirmPhrase }),
    [send]
  );

  // Friends & Notifications
  const addFriend = useCallback(
    (friendCode: string) => send({ type: 'add_friend', friendCode }),
    [send]
  );

  const removeFriend = useCallback(
    (targetProfileId: string) => send({ type: 'remove_friend', targetProfileId }),
    [send]
  );

  const sendRoomInvite = useCallback(
    (targetProfileId: string) => send({ type: 'send_room_invite', targetProfileId }),
    [send]
  );

  const acceptRoomInvite = useCallback(
    (roomCode: string, playerName?: string, chefId?: ChefId) => {
      manualLeaveRef.current = false;
      setErrorMsg(null);
      return send({ type: 'accept_room_invite', roomCode, playerName, chefId });
    },
    [send]
  );

  const markNotificationsRead = useCallback(
    (notificationId?: string) => send({ type: 'mark_notifications_read', notificationId }),
    [send]
  );

  const clearNotifications = useCallback(() => send({ type: 'clear_notifications' }), [send]);

  const updateNotificationPrefs = useCallback(
    (prefs: Partial<NotificationPreferences>) =>
      send({ type: 'update_notification_prefs', prefs }),
    [send]
  );

  // Leaderboards, Seasonal, Community Presets
  const fetchLeaderboard = useCallback(
    (params: {
      metric: LeaderboardMetric;
      period: LeaderboardPeriod;
      friendsOnly?: boolean;
      page?: number;
      pageSize?: number;
    }) => send({ type: 'get_leaderboard', ...params }),
    [send]
  );

  const fetchSeasonalStatus = useCallback(() => send({ type: 'get_seasonal_status' }), [send]);

  const fetchCommunityHub = useCallback(
    (page?: number) => send({ type: 'get_community_hub', page }),
    [send]
  );

  const saveCustomPreset = useCallback(
    (title: string, description: string, config: RoomGameConfig, isPublic = true) =>
      send({ type: 'save_custom_preset', title, description, config, isPublic }),
    [send]
  );

  const toggleLikePreset = useCallback(
    (presetId: string) => send({ type: 'toggle_like_preset', presetId }),
    [send]
  );

  const rateCustomPreset = useCallback(
    (presetId: string, stars: number) => send({ type: 'rate_custom_preset', presetId, stars }),
    [send]
  );

  const reportCustomPreset = useCallback(
    (presetId: string, reason: string) => send({ type: 'report_custom_preset', presetId, reason }),
    [send]
  );

  const saveFavoritePreset = useCallback(
    (presetId: string) => send({ type: 'save_favorite_preset', presetId }),
    [send]
  );

  // Lobby & Match Social
  const sendEmote = useCallback(
    (emoteId: ChefEmoteId) => {
      const now = Date.now();
      if (now < emoteCooldownUntil) return false;
      const sent = send({ type: 'send_emote', emoteId });
      if (sent) {
        setEmoteCooldownUntil(now + EMOTE_COOLDOWN_MS);
      }
      return sent;
    },
    [send, emoteCooldownUntil]
  );

  const sendLobbyChat = useCallback(
    (presetId: string) => {
      const now = Date.now();
      if (now < lobbyChatCooldownUntil) return false;
      const sent = send({ type: 'send_lobby_chat', presetId });
      if (sent) {
        setLobbyChatCooldownUntil(now + LOBBY_CHAT_COOLDOWN_MS);
      }
      return sent;
    },
    [send, lobbyChatCooldownUntil]
  );

  // Room & Spectator Lifecycle
  const createRoom = useCallback(
    (playerName: string, chefId?: ChefId, gameConfig?: Partial<RoomGameConfig>) => {
      manualLeaveRef.current = false;
      setErrorMsg(null);
      return send({
        type: 'create_room',
        playerName,
        chefId,
        cosmetics: profileRef.current?.equippedCosmetics,
        gameConfig,
      });
    },
    [send]
  );

  const updateRoomConfig = useCallback(
    (gameConfig: Partial<RoomGameConfig>) => {
      return send({ type: 'update_room_config', gameConfig });
    },
    [send]
  );

  const joinRoom = useCallback(
    (roomCode: string, playerName: string, chefId?: ChefId) => {
      manualLeaveRef.current = false;
      setErrorMsg(null);
      return send({
        type: 'join_room',
        roomCode,
        playerName,
        chefId,
        cosmetics: profileRef.current?.equippedCosmetics,
      });
    },
    [send]
  );

  const joinSpectator = useCallback(
    (roomCode: string, spectatorName: string) => {
      manualLeaveRef.current = false;
      setErrorMsg(null);
      return send({ type: 'join_spectator', roomCode, spectatorName });
    },
    [send]
  );

  const leaveSpectator = useCallback(() => {
    manualLeaveRef.current = true;
    saveStoredSpectatorSession(null);
    send({ type: 'leave_spectator' });
    spectatorIdRef.current = null;
    setSpectatorId(null);
    setRoomState(null);
    setErrorMsg(null);
  }, [send]);

  const sendSpectatorReaction = useCallback(
    (reactionId: SpectatorReactionId) => {
      return send({ type: 'send_spectator_reaction', reactionId });
    },
    [send]
  );

  const toggleAllowSpectators = useCallback(
    (allow: boolean) => {
      return send({ type: 'toggle_allow_spectators', allow });
    },
    [send]
  );

  const leaveRoom = useCallback(() => {
    manualLeaveRef.current = true;
    saveStoredSession(null);
    send({ type: 'leave_room' });
    playerIdRef.current = null;
    setPlayerId(null);
    setRoomState(null);
    setLastDisasterBanner(null);
    setLastMatchReward(null);
    setErrorMsg(null);
  }, [send]);

  const updateProfile = useCallback(
    (updates: { playerName?: string; chefId?: ChefId }) => {
      send({ type: 'update_profile', ...updates });
    },
    [send]
  );

  const toggleReady = useCallback(() => {
    soundEngine.playPop();
    send({ type: 'toggle_ready' });
  }, [send]);

  const kickPlayer = useCallback(
    (targetPlayerId: string) => {
      send({ type: 'kick_player', targetPlayerId });
    },
    [send]
  );

  const startMatch = useCallback(() => {
    send({ type: 'start_match' });
  }, [send]);

  const startMatchCountdown = useCallback(() => {
    send({ type: 'start_match_countdown' });
  }, [send]);

  // Gameplay Actions (with stale-round guard via expectedRound)
  const selectIngredient = useCallback(
    (ingredientId: string) => {
      soundEngine.playPlaceIngredient();
      send({
        type: 'select_ingredient',
        ingredientId,
        expectedRound: roomStateRef.current?.roundNumber,
      });
    },
    [send]
  );

  const removeIngredient = useCallback(
    (ingredientId: string) => {
      soundEngine.playRemove();
      send({
        type: 'remove_ingredient',
        ingredientId,
        expectedRound: roomStateRef.current?.roundNumber,
      });
    },
    [send]
  );

  const clearBowl = useCallback(() => {
    soundEngine.playRemove();
    send({
      type: 'clear_bowl',
      expectedRound: roomStateRef.current?.roundNumber,
    });
  }, [send]);

  const performCookingAction = useCallback(
    (input: {
      action: CookingActionType;
      meterValue?: number;
      fillLevel?: number;
      placedCount?: number;
    }) => {
      send({
        type: 'perform_cooking_action',
        ...input,
        expectedRound: roomStateRef.current?.roundNumber,
      });
    },
    [send]
  );

  const performDisasterAction = useCallback(
    (input: DisasterActionSubmitPayload) => {
      send({
        type: 'disaster_action',
        ...input,
        expectedRound: roomStateRef.current?.roundNumber,
      });
    },
    [send]
  );

  const clearDisaster = useCallback(() => {
    soundEngine.playDisasterFix();
    send({
      type: 'clear_disaster',
      expectedRound: roomStateRef.current?.roundNumber,
    });
  }, [send]);

  const submitDish = useCallback(() => {
    soundEngine.playSubmit();
    send({
      type: 'submit_dish',
      expectedRound: roomStateRef.current?.roundNumber,
    });
  }, [send]);

  const requestRematch = useCallback(() => {
    soundEngine.playPop();
    send({ type: 'request_rematch' });
  }, [send]);

  const clearError = useCallback(() => setErrorMsg(null), []);

  return {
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
    reportPlayer,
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
    startMatchCountdown,
    selectIngredient,
    removeIngredient,
    clearBowl,
    performCookingAction,
    performDisasterAction,
    clearDisaster,
    submitDish,
    requestRematch,
  };
}
