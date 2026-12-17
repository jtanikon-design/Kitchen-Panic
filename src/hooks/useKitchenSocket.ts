import { useCallback, useEffect, useRef, useState } from 'react';
import {
  EMOTE_COOLDOWN_MS,
  LOBBY_CHAT_BUBBLE_MS,
  LOBBY_CHAT_COOLDOWN_MS,
} from '../../shared/catalog.ts';
import type {
  ChefEmoteId,
  ChefId,
  ClientMessage,
  CookingActionType,
  DisasterChallengeState,
  EquippedCosmetics,
  KitchenDisaster,
  MatchRewardSummary,
  PlayerProfilePublic,
  PublicRoomState,
  ServerMessage,
} from '../../shared/types.ts';
import type { DisasterActionSubmitPayload } from '../components/DisasterMiniGames.tsx';
import { soundEngine } from '../utils/soundEngine.ts';

interface StoredSession {
  roomCode: string;
  playerId: string;
  playerToken: string;
}

interface StoredProfileCredentials {
  profileId: string;
  profileToken: string;
}

const SESSION_KEY = 'kitchen_panic_session_v1';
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
  const [profile, setProfile] = useState<PlayerProfilePublic | null>(null);
  const [lastMatchReward, setLastMatchReward] = useState<MatchRewardSummary | null>(null);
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
  const profileRef = useRef<PlayerProfilePublic | null>(null);
  profileRef.current = profile;
  const prevPhaseRef = useRef<string | null>(null);
  const prevMyReadyRef = useRef<boolean>(false);
  const prevTickRef = useRef<number>(0);
  const prevLobbyTickRef = useRef<number>(0);
  const manualLeaveRef = useRef<boolean>(false);

  const showToast = useCallback((message: string, tone: 'info' | 'success' | 'warning' = 'info') => {
    setToast({ id: Date.now(), message, tone });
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

      const existing = readStoredSession();
      if (existing && !manualLeaveRef.current) {
        ws.send(
          JSON.stringify({
            type: 'reconnect_room',
            roomCode: existing.roomCode,
            playerToken: existing.playerToken,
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
            saveStoredProfile({
              profileId: msg.profile.profileId,
              profileToken: msg.profileToken,
            });
          }
          if (msg.dailyCoinsGranted && msg.dailyCoinsGranted > 0) {
            soundEngine.playRewardCoins();
            showToast(`Daily Chef Gift: +${msg.dailyCoinsGranted} Coins!`, 'success');
          }
          break;
        }

        case 'match_rewards': {
          setProfile(msg.profile);
          setLastMatchReward(msg.reward);
          soundEngine.playRewardCoins();
          break;
        }

        case 'emote_triggered': {
          soundEngine.playEmote(msg.emote.emoteId);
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
          soundEngine.playChatPop();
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
          soundEngine.playJoinCelebrate();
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
          playerIdRef.current = msg.playerId;
          setPlayerId(msg.playerId);
          saveStoredSession({
            roomCode: msg.roomCode,
            playerId: msg.playerId,
            playerToken: msg.playerToken,
          });
          serverClockOffsetRef.current = msg.state.serverNow - Date.now();
          const myMe = msg.state.players.find((p) => p.id === msg.playerId);
          prevMyReadyRef.current = Boolean(myMe?.ready);
          prevPhaseRef.current = msg.state.phase;
          setRoomState(msg.state);
          setErrorMsg(null);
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

          if (prevPhase && prevPhase !== msg.state.phase) {
            if (msg.state.phase === 'COOKING') {
              soundEngine.playBell();
              setLastDisasterBanner(null);
            } else if (msg.state.phase === 'ROUND_RESULTS') {
              soundEngine.playFanfare();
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
          soundEngine.playDisasterAlert();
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
          playerIdRef.current = null;
          setPlayerId(null);
          setRoomState(null);
          setErrorMsg(msg.reason);
          soundEngine.playError();
          break;
        }

        case 'error': {
          if (msg.code === 'ROOM_NOT_FOUND' || msg.code === 'INVALID_SESSION') {
            saveStoredSession(null);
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
  }, [showToast]);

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

  const send = useCallback((msg: ClientMessage) => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      setErrorMsg('Reconnecting to kitchen server...');
      connect();
      return false;
    }
    ws.send(JSON.stringify(msg));
    return true;
  }, [connect]);

  const claimDailyReward = useCallback(() => {
    return send({ type: 'claim_daily_reward' });
  }, [send]);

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

  const createRoom = useCallback(
    (playerName: string, chefId?: ChefId) => {
      manualLeaveRef.current = false;
      setErrorMsg(null);
      return send({
        type: 'create_room',
        playerName,
        chefId,
        cosmetics: profileRef.current?.equippedCosmetics,
      });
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

  const selectIngredient = useCallback(
    (ingredientId: string) => {
      soundEngine.playPop();
      send({ type: 'select_ingredient', ingredientId });
    },
    [send]
  );

  const removeIngredient = useCallback(
    (ingredientId: string) => {
      soundEngine.playRemove();
      send({ type: 'remove_ingredient', ingredientId });
    },
    [send]
  );

  const clearBowl = useCallback(() => {
    soundEngine.playRemove();
    send({ type: 'clear_bowl' });
  }, [send]);

  const performCookingAction = useCallback(
    (input: {
      action: CookingActionType;
      meterValue?: number;
      fillLevel?: number;
      placedCount?: number;
    }) => {
      send({ type: 'perform_cooking_action', ...input });
    },
    [send]
  );

  const performDisasterAction = useCallback(
    (input: DisasterActionSubmitPayload) => {
      send({ type: 'disaster_action', ...input });
    },
    [send]
  );

  const clearDisaster = useCallback(() => {
    soundEngine.playDisasterFix();
    send({ type: 'clear_disaster' });
  }, [send]);

  const submitDish = useCallback(() => {
    soundEngine.playSubmit();
    send({ type: 'submit_dish' });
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
