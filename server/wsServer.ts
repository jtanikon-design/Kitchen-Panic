import http from 'node:http';
import express from 'express';
import { WebSocket, WebSocketServer } from 'ws';
import {
  CHEF_CHARACTERS,
  CHEF_EMOTES,
  COSMETIC_ITEMS,
  KITCHEN_DISASTERS,
  LOBBY_CHAT_PRESETS,
  RECIPES,
} from '../shared/catalog.ts';
import type { ClientMessage, ServerMessage } from '../shared/types.ts';
import { RoomManager } from './gameEngine.ts';
import { ProfileStore } from './profileStore.ts';

interface SocketSession {
  ws: WebSocket;
  roomCode: string | null;
  playerId: string | null;
  profileId: string | null;
  isAlive: boolean;
}

export interface KitchenPanicServer {
  app: express.Express;
  httpServer: http.Server;
  wss: WebSocketServer;
  roomManager: RoomManager;
  profileStore: ProfileStore;
  close: () => Promise<void>;
}

export function createKitchenPanicServer(options: {
  useEngineTimers?: boolean;
  corsOrigin?: string;
  profileStorePath?: string | null;
  lobbyCountdownMs?: number;
} = {}): KitchenPanicServer {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '16kb' }));

  if (options.corsOrigin) {
    const allowedOrigins = options.corsOrigin
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    app.use((req, res, next) => {
      const origin = req.headers.origin;
      if (origin && allowedOrigins.includes(origin)) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Vary', 'Origin');
      }
      next();
    });
  }

  const httpServer = http.createServer(app);
  const wss = new WebSocketServer({
    server: httpServer,
    path: '/ws',
    maxPayload: 16 * 1024,
  });

  const sessions = new Map<WebSocket, SocketSession>();

  const sendToSocket = (ws: WebSocket, payload: ServerMessage) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  };

  const broadcastToRoom = (roomCode: string, payload: ServerMessage) => {
    const serialized = JSON.stringify(payload);
    for (const session of sessions.values()) {
      if (session.roomCode === roomCode && session.ws.readyState === WebSocket.OPEN) {
        session.ws.send(serialized);
      }
    }
  };

  const profileStore = new ProfileStore({ storageFilePath: options.profileStorePath });

  const roomManager = new RoomManager(
    {
      onRoomUpdated: (roomCode, fallbackState) => {
        const now = Date.now();
        for (const session of sessions.values()) {
          if (session.roomCode === roomCode && session.ws.readyState === WebSocket.OPEN) {
            const scopedState = session.playerId
              ? roomManager.getRoomState(roomCode, now, session.playerId) ?? fallbackState
              : fallbackState;
            sendToSocket(session.ws, { type: 'room_state', state: scopedState });
          }
        }
      },
      onDisasterTriggered: (
        roomCode,
        disaster,
        disasterEndsAt,
        disasterChallenge,
        knockedIngredientByPlayer
      ) => {
        for (const session of sessions.values()) {
          if (session.roomCode === roomCode && session.ws.readyState === WebSocket.OPEN) {
            const scopedKnocked =
              session.playerId && knockedIngredientByPlayer
                ? { [session.playerId]: knockedIngredientByPlayer[session.playerId] ?? null }
                : undefined;
            sendToSocket(session.ws, {
              type: 'disaster_triggered',
              disaster,
              disasterEndsAt,
              disasterChallenge,
              knockedIngredientByPlayer: scopedKnocked,
            });
          }
        }
      },
      onEmoteTriggered: (roomCode, playerId, playerName, emote) => {
        broadcastToRoom(roomCode, {
          type: 'emote_triggered',
          roomCode,
          playerId,
          playerName,
          emote,
        });
      },
      onLobbyChatMessage: (roomCode, message) => {
        broadcastToRoom(roomCode, {
          type: 'lobby_chat_message',
          roomCode,
          message,
        });
      },
      onLobbyPlayerJoined: (roomCode, playerId, playerName, chefId) => {
        broadcastToRoom(roomCode, {
          type: 'lobby_player_joined',
          roomCode,
          playerId,
          playerName,
          chefId,
        });
      },
      onMatchRewards: (roomCode, rewards) => {
        for (const entry of rewards) {
          for (const session of sessions.values()) {
            if (
              session.ws.readyState === WebSocket.OPEN &&
              ((session.roomCode === roomCode && session.playerId === entry.playerId) ||
                session.profileId === entry.profileId)
            ) {
              sendToSocket(session.ws, {
                type: 'match_rewards',
                reward: entry.reward,
                profile: entry.profile,
              });
            }
          }
        }
      },
      onPlayerKicked: (roomCode, targetPlayerId, reason) => {
        for (const session of sessions.values()) {
          if (session.roomCode === roomCode && session.playerId === targetPlayerId) {
            sendToSocket(session.ws, { type: 'kicked', reason });
            session.roomCode = null;
            session.playerId = null;
          }
        }
      },
      onToast: (roomCode, message, tone) => {
        broadcastToRoom(roomCode, { type: 'player_toast', message, tone });
      },
    },
    {
      useTimers: options.useEngineTimers ?? true,
      profileStore,
      lobbyCountdownMs: options.lobbyCountdownMs,
    }
  );

  // REST Health & Catalog endpoints
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'kitchen-panic',
      activeRooms: roomManager.getRoomCount(),
      connectedClients: sessions.size,
      timestamp: Date.now(),
    });
  });

  app.get('/api/catalog', (_req, res) => {
    res.json({
      chefs: CHEF_CHARACTERS,
      recipeCount: RECIPES.length,
      disasterCount: KITCHEN_DISASTERS.length,
      cosmeticCount: COSMETIC_ITEMS.length,
      recipes: RECIPES,
      disasters: KITCHEN_DISASTERS,
      cosmetics: COSMETIC_ITEMS,
      emotes: CHEF_EMOTES,
      lobbyChatPresets: LOBBY_CHAT_PRESETS,
    });
  });

  wss.on('connection', (ws) => {
    const session: SocketSession = {
      ws,
      roomCode: null,
      playerId: null,
      profileId: null,
      isAlive: true,
    };
    sessions.set(ws, session);

    ws.on('pong', () => {
      session.isAlive = true;
    });

    ws.on('message', (rawData) => {
      let parsed: unknown;
      try {
        const text = typeof rawData === 'string' ? rawData : rawData.toString('utf8');
        parsed = JSON.parse(text);
      } catch {
        sendToSocket(ws, {
          type: 'error',
          code: 'BAD_JSON',
          message: 'Invalid message format.',
        });
        return;
      }

      if (!parsed || typeof parsed !== 'object' || typeof (parsed as ClientMessage).type !== 'string') {
        sendToSocket(ws, {
          type: 'error',
          code: 'INVALID_PAYLOAD',
          message: 'Missing message type.',
        });
        return;
      }

      const msg = parsed as ClientMessage;

      try {
        switch (msg.type) {
          case 'ping': {
            sendToSocket(ws, { type: 'pong', serverNow: Date.now() });
            break;
          }

          case 'auth_profile': {
            const auth = profileStore.authenticateProfile(msg.profileId, msg.profileToken);
            session.profileId = auth.profile.profileId;
            sendToSocket(ws, {
              type: 'profile_state',
              profile: auth.profile,
              profileToken: auth.profileToken,
            });
            roomManager.syncPlayerCosmeticsByProfileId(
              auth.profile.profileId,
              auth.profile.equippedCosmetics
            );
            break;
          }

          case 'claim_daily_reward': {
            if (!session.profileId) {
              throw Object.assign(new Error('Chef profile is still loading.'), {
                code: 'PROFILE_NOT_READY',
              });
            }
            const res = profileStore.claimDailyReward(session.profileId);
            sendToSocket(ws, {
              type: 'profile_state',
              profile: res.profile,
              dailyCoinsGranted: res.coinsGranted,
            });
            break;
          }

          case 'purchase_cosmetic': {
            if (!session.profileId) {
              throw Object.assign(new Error('Chef profile is still loading.'), {
                code: 'PROFILE_NOT_READY',
              });
            }
            if (typeof msg.cosmeticId !== 'string') {
              throw Object.assign(new Error('Invalid wardrobe item.'), {
                code: 'INVALID_COSMETIC',
              });
            }
            const profile = profileStore.purchaseCosmetic(session.profileId, msg.cosmeticId);
            sendToSocket(ws, { type: 'profile_state', profile });
            break;
          }

          case 'equip_cosmetics': {
            if (!session.profileId) {
              throw Object.assign(new Error('Chef profile is still loading.'), {
                code: 'PROFILE_NOT_READY',
              });
            }
            const profile = profileStore.equipCosmetics(session.profileId, msg.cosmetics);
            sendToSocket(ws, { type: 'profile_state', profile });
            roomManager.syncPlayerCosmeticsByProfileId(
              session.profileId,
              profile.equippedCosmetics
            );
            break;
          }

          case 'send_emote': {
            if (!session.roomCode || !session.playerId) {
              throw Object.assign(new Error('Join a kitchen room to send emotes.'), {
                code: 'NOT_IN_ROOM',
              });
            }
            roomManager.triggerEmote(session.roomCode, session.playerId, msg.emoteId);
            break;
          }

          case 'send_lobby_chat': {
            if (!session.roomCode || !session.playerId) {
              throw Object.assign(new Error('Join a kitchen room to send chat phrases.'), {
                code: 'NOT_IN_ROOM',
              });
            }
            if (typeof msg.presetId !== 'string') {
              throw Object.assign(new Error('Invalid lobby phrase.'), {
                code: 'INVALID_CHAT_PRESET',
              });
            }
            roomManager.sendLobbyChat(session.roomCode, session.playerId, msg.presetId);
            break;
          }

          case 'start_match_countdown': {
            if (!session.roomCode || !session.playerId) {
              throw Object.assign(new Error('Join a room first.'), { code: 'NOT_IN_ROOM' });
            }
            roomManager.startMatchCountdown(session.roomCode, session.playerId);
            break;
          }

          case 'create_room': {
            if (session.roomCode && session.playerId) {
              roomManager.leaveRoom(session.roomCode, session.playerId);
            }
            const res = roomManager.createRoom(msg.playerName, msg.chefId, Date.now(), {
              profileId: session.profileId,
              cosmetics: msg.cosmetics,
            });
            session.roomCode = res.roomCode;
            session.playerId = res.playerId;
            sendToSocket(ws, {
              type: 'session_established',
              roomCode: res.roomCode,
              playerId: res.playerId,
              playerToken: res.playerToken,
              state: res.state,
            });
            break;
          }

          case 'join_room': {
            if (session.roomCode && session.playerId) {
              roomManager.leaveRoom(session.roomCode, session.playerId);
            }
            const res = roomManager.joinRoom(
              msg.roomCode,
              msg.playerName,
              msg.chefId,
              Date.now(),
              {
                profileId: session.profileId,
                cosmetics: msg.cosmetics,
              }
            );
            session.roomCode = res.roomCode;
            session.playerId = res.playerId;
            sendToSocket(ws, {
              type: 'session_established',
              roomCode: res.roomCode,
              playerId: res.playerId,
              playerToken: res.playerToken,
              state: res.state,
            });
            break;
          }

          case 'reconnect_room': {
            const res = roomManager.reconnectPlayer(msg.roomCode, msg.playerToken);
            // Detach any stale half-open socket bound to this same player slot
            for (const other of sessions.values()) {
              if (
                other.ws !== ws &&
                other.roomCode === res.roomCode &&
                other.playerId === res.playerId
              ) {
                other.roomCode = null;
                other.playerId = null;
              }
            }
            session.roomCode = res.roomCode;
            session.playerId = res.playerId;
            sendToSocket(ws, {
              type: 'session_established',
              roomCode: res.roomCode,
              playerId: res.playerId,
              playerToken: res.playerToken,
              state: res.state,
            });
            break;
          }

          case 'leave_room': {
            if (session.roomCode && session.playerId) {
              roomManager.leaveRoom(session.roomCode, session.playerId);
            }
            session.roomCode = null;
            session.playerId = null;
            break;
          }

          case 'update_profile': {
            if (!session.roomCode || !session.playerId) {
              throw Object.assign(new Error('Join a room first.'), { code: 'NOT_IN_ROOM' });
            }
            roomManager.updateProfile(session.roomCode, session.playerId, {
              playerName: msg.playerName,
              chefId: msg.chefId,
            });
            break;
          }

          case 'toggle_ready': {
            if (!session.roomCode || !session.playerId) {
              throw Object.assign(new Error('Join a room first.'), { code: 'NOT_IN_ROOM' });
            }
            roomManager.toggleReady(session.roomCode, session.playerId, msg.ready);
            break;
          }

          case 'kick_player': {
            if (!session.roomCode || !session.playerId) {
              throw Object.assign(new Error('Join a room first.'), { code: 'NOT_IN_ROOM' });
            }
            if (typeof msg.targetPlayerId !== 'string') {
              throw Object.assign(new Error('Invalid target player.'), { code: 'INVALID_TARGET' });
            }
            roomManager.kickPlayer(session.roomCode, session.playerId, msg.targetPlayerId);
            break;
          }

          case 'start_match': {
            if (!session.roomCode || !session.playerId) {
              throw Object.assign(new Error('Join a room first.'), { code: 'NOT_IN_ROOM' });
            }
            roomManager.startMatch(session.roomCode, session.playerId);
            break;
          }

          case 'select_ingredient': {
            if (!session.roomCode || !session.playerId) {
              throw Object.assign(new Error('Join a room first.'), { code: 'NOT_IN_ROOM' });
            }
            if (typeof msg.ingredientId !== 'string') {
              throw Object.assign(new Error('Invalid ingredient.'), { code: 'INVALID_INGREDIENT' });
            }
            roomManager.selectIngredient(session.roomCode, session.playerId, msg.ingredientId);
            break;
          }

          case 'remove_ingredient': {
            if (!session.roomCode || !session.playerId) {
              throw Object.assign(new Error('Join a room first.'), { code: 'NOT_IN_ROOM' });
            }
            if (typeof msg.ingredientId !== 'string') {
              throw Object.assign(new Error('Invalid ingredient.'), { code: 'INVALID_INGREDIENT' });
            }
            roomManager.removeIngredient(session.roomCode, session.playerId, msg.ingredientId);
            break;
          }

          case 'clear_bowl': {
            if (!session.roomCode || !session.playerId) {
              throw Object.assign(new Error('Join a room first.'), { code: 'NOT_IN_ROOM' });
            }
            roomManager.clearBowl(session.roomCode, session.playerId);
            break;
          }

          case 'perform_cooking_action': {
            if (!session.roomCode || !session.playerId) {
              throw Object.assign(new Error('Join a room first.'), { code: 'NOT_IN_ROOM' });
            }
            roomManager.performCookingAction(session.roomCode, session.playerId, {
              action: msg.action,
              meterValue: msg.meterValue,
              fillLevel: msg.fillLevel,
              placedCount: msg.placedCount,
            });
            break;
          }

          case 'disaster_action': {
            if (!session.roomCode || !session.playerId) {
              throw Object.assign(new Error('Join a room first.'), { code: 'NOT_IN_ROOM' });
            }
            if (typeof msg.actionType !== 'string') {
              throw Object.assign(new Error('Invalid disaster action.'), {
                code: 'INVALID_DISASTER_ACTION',
              });
            }
            roomManager.performDisasterAction(session.roomCode, session.playerId, {
              actionType: msg.actionType,
              timingValue: msg.timingValue,
              hits: msg.hits,
              balanced: msg.balanced,
              ingredientId: msg.ingredientId,
            });
            break;
          }

          case 'clear_disaster': {
            if (!session.roomCode || !session.playerId) {
              throw Object.assign(new Error('Join a room first.'), { code: 'NOT_IN_ROOM' });
            }
            roomManager.clearDisaster(session.roomCode, session.playerId);
            break;
          }

          case 'submit_dish': {
            if (!session.roomCode || !session.playerId) {
              throw Object.assign(new Error('Join a room first.'), { code: 'NOT_IN_ROOM' });
            }
            roomManager.submitDish(session.roomCode, session.playerId);
            break;
          }

          case 'request_rematch': {
            if (!session.roomCode || !session.playerId) {
              throw Object.assign(new Error('Join a room first.'), { code: 'NOT_IN_ROOM' });
            }
            roomManager.requestRematch(session.roomCode, session.playerId);
            break;
          }

          default: {
            sendToSocket(ws, {
              type: 'error',
              code: 'UNKNOWN_EVENT',
              message: 'Unrecognized game command.',
            });
          }
        }
      } catch (err: unknown) {
        const e = err as { code?: string; message?: string };
        sendToSocket(ws, {
          type: 'error',
          code: e.code || 'ACTION_FAILED',
          message: e.message || 'Could not process action.',
        });
      }
    });

    ws.on('close', () => {
      if (session.roomCode && session.playerId) {
        roomManager.handleDisconnect(session.roomCode, session.playerId);
      }
      sessions.delete(ws);
    });

    ws.on('error', () => {
      if (session.roomCode && session.playerId) {
        roomManager.handleDisconnect(session.roomCode, session.playerId);
      }
      sessions.delete(ws);
    });
  });

  const heartbeatInterval = setInterval(() => {
    for (const [ws, session] of sessions.entries()) {
      if (!session.isAlive) {
        ws.terminate();
        continue;
      }
      session.isAlive = false;
      if (ws.readyState === WebSocket.OPEN) {
        ws.ping();
      }
    }
  }, 25_000);

  const cleanupInterval = setInterval(() => {
    roomManager.cleanupExpiredRooms(Date.now());
  }, 30_000);

  const close = async () => {
    clearInterval(heartbeatInterval);
    clearInterval(cleanupInterval);
    roomManager.destroyAll();
    for (const ws of sessions.keys()) {
      ws.terminate();
    }
    sessions.clear();
    await new Promise<void>((resolve) => {
      wss.close(() => {
        httpServer.close(() => resolve());
      });
    });
  };

  return { app, httpServer, wss, roomManager, profileStore, close };
}
