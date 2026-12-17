import crypto from 'node:crypto';
import http from 'node:http';
import express from 'express';
import { WebSocket, WebSocketServer } from 'ws';
import {
  BUILTIN_CUSTOM_CHALLENGE_PRESETS,
  CHEF_CHARACTERS,
  CHEF_EMOTES,
  COSMETIC_ITEMS,
  DEFAULT_ROOM_CONFIG,
  KITCHEN_DISASTERS,
  LOBBY_CHAT_PRESETS,
  RECIPES,
  SEASONAL_EVENTS,
  SEASONAL_RECIPES,
  SPECIAL_GAME_MODES,
  SPECTATOR_REACTIONS,
  resolveActiveSeasonalEvent,
} from '../shared/catalog.ts';
import type {
  ClientMessage,
  ServerMessage,
} from '../shared/types.ts';
import { BackupManager } from './backupManager.ts';
import { CommunityStore } from './communityStore.ts';
import { RoomManager } from './gameEngine.ts';
import { ProfileStore } from './profileStore.ts';
import { runQaSuite } from './qaLab.ts';

interface SocketSession {
  ws: WebSocket;
  roomCode: string | null;
  playerId: string | null;
  spectatorId: string | null;
  profileId: string | null;
  isAlive: boolean;
  rateTimestamps: number[];
  heavyActionTimestamps: number[];
}

export interface KitchenPanicServer {
  app: express.Express;
  httpServer: http.Server;
  wss: WebSocketServer;
  roomManager: RoomManager;
  profileStore: ProfileStore;
  communityStore: CommunityStore;
  backupManager: BackupManager;
  close: () => Promise<void>;
}

function sha256TimingSafeEqual(a: string, b: string): boolean {
  const ha = crypto.createHash('sha256').update(a).digest();
  const hb = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

export function createKitchenPanicServer(options: {
  useEngineTimers?: boolean;
  corsOrigin?: string;
  profileStorePath?: string | null;
  communityStorePath?: string | null;
  backupDir?: string;
  backupIntervalMs?: number;
  lobbyCountdownMs?: number;
  adminSecret?: string;
} = {}): KitchenPanicServer {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '32kb' }));

  const startedAt = Date.now();
  let wsErrorCount = 0;
  let apiLatencySumMs = 0;
  let apiLatencyCount = 0;

  // Latency instrumentation for /api/* routes
  app.use((req, res, next) => {
    if (!req.path.startsWith('/api')) {
      next();
      return;
    }
    const t0 = performance.now();
    res.on('finish', () => {
      const dt = Math.max(0.1, performance.now() - t0);
      apiLatencySumMs += dt;
      apiLatencyCount += 1;
      if (apiLatencyCount > 5000) {
        apiLatencySumMs = dt;
        apiLatencyCount = 1;
      }
    });
    next();
  });

  if (options.corsOrigin) {
    const allowedOrigins = options.corsOrigin
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    app.use((req, res, next) => {
      const origin = req.headers.origin;
      if (origin && allowedOrigins.includes(origin)) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-admin-token, x-profile-id, x-profile-token');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
        res.setHeader('Vary', 'Origin');
      }
      if (req.method === 'OPTIONS') {
        res.status(204).end();
        return;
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

  const broadcastAll = (payload: ServerMessage) => {
    const serialized = JSON.stringify(payload);
    for (const session of sessions.values()) {
      if (session.ws.readyState === WebSocket.OPEN) {
        session.ws.send(serialized);
      }
    }
  };

  const sendToProfile = (profileId: string, payload: ServerMessage) => {
    for (const session of sessions.values()) {
      if (session.profileId === profileId && session.ws.readyState === WebSocket.OPEN) {
        sendToSocket(session.ws, payload);
      }
    }
  };

  const resolvedProfilePath = options.profileStorePath;
  const resolvedCommunityPath =
    options.communityStorePath !== undefined
      ? options.communityStorePath
      : resolvedProfilePath === null
        ? null
        : undefined;

  const profileStore = new ProfileStore({ storageFilePath: resolvedProfilePath });
  const communityStore = new CommunityStore({ storageFilePath: resolvedCommunityPath });
  const backupManager = new BackupManager({
    backupDir: options.backupDir,
    encryptionKey: process.env.BACKUP_ENCRYPTION_KEY,
  });

  const configuredBackupMs =
    options.backupIntervalMs !== undefined
      ? options.backupIntervalMs
      : Number(process.env.BACKUP_INTERVAL_MS) || (resolvedProfilePath === null ? 0 : 6 * 60 * 60 * 1000);
  if (configuredBackupMs > 0 && resolvedProfilePath !== null) {
    backupManager.startScheduledBackups(profileStore, configuredBackupMs);
  }

  const roomManager = new RoomManager(
    {
      onRoomUpdated: (roomCode) => {
        const now = Date.now();
        for (const session of sessions.values()) {
          if (session.roomCode === roomCode && session.ws.readyState === WebSocket.OPEN) {
            // Strictly scope every update by viewerPlayerId so spectators never receive unsubmitted secret bowls
            const scopedState = roomManager.getRoomState(roomCode, now, session.playerId ?? null);
            if (scopedState) {
              sendToSocket(session.ws, { type: 'room_state', state: scopedState });
            }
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
      onSpectatorReactionTriggered: (roomCode, reaction) => {
        broadcastToRoom(roomCode, {
          type: 'spectator_reaction_triggered',
          roomCode,
          reaction,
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
                notifications: entry.notifications,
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
      communityStore,
      lobbyCountdownMs: options.lobbyCountdownMs,
    }
  );

  // Wire live presence resolver for Friends status
  profileStore.setOnlineResolver((profileId) => {
    const roomCode = roomManager.findOnlineRoomForProfile(profileId);
    if (roomCode) return { online: true, roomCode };
    for (const s of sessions.values()) {
      if (s.profileId === profileId && s.ws.readyState === WebSocket.OPEN) {
        return { online: true, roomCode: s.roomCode };
      }
    }
    return { online: false, roomCode: null };
  });

  // =========================================================================
  // ADMIN SECURITY CONFIG (NEVER EXPOSED IN CLIENT BUNDLE)
  // =========================================================================
  const isProduction = process.env.NODE_ENV === 'production';
  const envSecret = options.adminSecret ?? process.env.ADMIN_SECRET ?? '';
  let runtimeDevAdminSecret: string | null = null;
  if (!envSecret && !isProduction && options.useEngineTimers !== false) {
    runtimeDevAdminSecret = `kp-dev-${crypto.randomBytes(8).toString('hex')}`;
    console.log(
      `[Kitchen Panic Admin] No ADMIN_SECRET set. Dev-only admin console key for this session: ${runtimeDevAdminSecret}`
    );
  }
  const effectiveAdminSecret = envSecret || runtimeDevAdminSecret || '';
  const adminSigningKey = crypto.randomBytes(32);

  function signAdminToken(label: string): { token: string; expiresAt: number } {
    const expiresAt = Date.now() + 8 * 60 * 60 * 1000;
    const payload = Buffer.from(JSON.stringify({ label, exp: expiresAt })).toString('base64url');
    const sig = crypto.createHmac('sha256', adminSigningKey).update(payload).digest('base64url');
    return { token: `${payload}.${sig}`, expiresAt };
  }

  function verifyAdminToken(rawToken: string | undefined): { ok: boolean; label?: string } {
    if (!rawToken || !effectiveAdminSecret) return { ok: false };
    const parts = rawToken.split('.');
    if (parts.length !== 2) return { ok: false };
    const [payload, sig] = parts;
    const expectedSig = crypto
      .createHmac('sha256', adminSigningKey)
      .update(payload)
      .digest('base64url');
    if (sig.length !== expectedSig.length) return { ok: false };
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig))) {
      return { ok: false };
    }
    try {
      const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
        label: string;
        exp: number;
      };
      if (!parsed.exp || Date.now() > parsed.exp) return { ok: false };
      return { ok: true, label: parsed.label || 'admin' };
    } catch {
      return { ok: false };
    }
  }

  const requireAdmin: express.RequestHandler = (req, res, next) => {
    if (!effectiveAdminSecret) {
      res.status(503).json({
        error: 'ADMIN_DISABLED',
        message: 'Admin console is disabled until ADMIN_SECRET is configured on the server.',
      });
      return;
    }
    const authHeader = req.headers.authorization;
    const bearer = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;
    const headerToken = (req.headers['x-admin-token'] as string | undefined) || bearer;
    const verified = verifyAdminToken(headerToken);
    if (!verified.ok) {
      res.status(401).json({
        error: 'ADMIN_UNAUTHORIZED',
        message: 'Valid administrator authentication is required.',
      });
      return;
    }
    (req as express.Request & { adminLabel?: string }).adminLabel = verified.label;
    next();
  };

  // =========================================================================
  // PUBLIC REST ENDPOINTS
  // =========================================================================
  app.get('/api/health', (_req, res) => {
    const backupStatus = backupManager.getStatus();
    res.json({
      ok: true,
      service: 'kitchen-panic',
      activeRooms: roomManager.getRoomCount(),
      ongoingMatches: roomManager.getOngoingMatchCount(),
      connectedClients: sessions.size,
      spectatorCount: roomManager.getTotalSpectatorCount(),
      totalRegisteredPlayers: profileStore.getTotalProfileCount(),
      apiLatencyAvgMs:
        apiLatencyCount > 0 ? Number((apiLatencySumMs / apiLatencyCount).toFixed(2)) : 0,
      memoryMb: Math.round(process.memoryUsage().rss / (1024 * 1024)),
      uptimeSeconds: Math.round((Date.now() - startedAt) / 1000),
      wsErrorCount,
      backupStatus: {
        lastBackupAt: backupStatus.lastBackupAt,
        nextScheduledBackupAt: backupStatus.nextScheduledBackupAt,
        backupCount: backupStatus.backupCount,
        encryptedAtRest: backupStatus.encryptedAtRest,
        lastError: backupStatus.lastError,
      },
      timestamp: Date.now(),
    });
  });

  app.get('/api/catalog', (_req, res) => {
    const now = Date.now();
    const overrides = communityStore.getContentOverrides();
    const seasonal = resolveActiveSeasonalEvent(now);
    const activeEvent = overrides.forcedSeasonalEventId
      ? SEASONAL_EVENTS.find((e) => e.id === overrides.forcedSeasonalEventId) ?? seasonal.activeEvent
      : seasonal.activeEvent;

    res.json({
      chefs: CHEF_CHARACTERS,
      recipeCount: RECIPES.length,
      seasonalRecipeCount: SEASONAL_RECIPES.length,
      disasterCount: KITCHEN_DISASTERS.length,
      cosmeticCount: COSMETIC_ITEMS.length,
      recipes: RECIPES,
      seasonalRecipes: SEASONAL_RECIPES,
      disasters: KITCHEN_DISASTERS,
      cosmetics: COSMETIC_ITEMS,
      emotes: CHEF_EMOTES,
      lobbyChatPresets: LOBBY_CHAT_PRESETS,
      spectatorReactions: SPECTATOR_REACTIONS,
      seasonalEvents: SEASONAL_EVENTS,
      activeSeasonalEvent: activeEvent,
      specialGameModes: SPECIAL_GAME_MODES,
      defaultRoomConfig: DEFAULT_ROOM_CONFIG,
      builtinCustomPresets: BUILTIN_CUSTOM_CHALLENGE_PRESETS,
      announcements: communityStore.getActiveAnnouncements(now),
    });
  });

  app.get('/api/profile/export', (req, res) => {
    const profileId = String(req.headers['x-profile-id'] || '').trim();
    const profileToken = String(req.headers['x-profile-token'] || '').trim();
    if (!profileId || !profileToken || !profileStore.verifyProfileToken(profileId, profileToken)) {
      res.status(401).json({
        error: 'UNAUTHORIZED',
        message: 'Valid chef session credentials are required to export account data.',
      });
      return;
    }
    try {
      const exported = profileStore.exportPlayerData(profileId);
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="kitchen-panic-profile-${profileId.slice(0, 8)}.json"`
      );
      res.json(exported);
    } catch (err) {
      res.status(404).json({ error: 'EXPORT_FAILED', message: (err as Error).message });
    }
  });

  // =========================================================================
  // ADMIN REST ENDPOINTS
  // =========================================================================
  app.post('/api/admin/login', (req, res) => {
    if (!effectiveAdminSecret) {
      res.status(503).json({
        error: 'ADMIN_DISABLED',
        message: 'Admin console is disabled until ADMIN_SECRET is configured on the server.',
      });
      return;
    }
    const provided = typeof req.body?.secret === 'string' ? req.body.secret.trim() : '';
    if (!provided || !sha256TimingSafeEqual(provided, effectiveAdminSecret)) {
      communityStore.appendAudit(
        'anonymous',
        'admin_login',
        'admin_console',
        false,
        'Rejected invalid admin secret attempt'
      );
      res.status(401).json({ error: 'INVALID_SECRET', message: 'Invalid administrator secret.' });
      return;
    }
    const signed = signAdminToken('admin');
    communityStore.appendAudit(
      'admin',
      'admin_login',
      'admin_console',
      true,
      'Administrator authenticated'
    );
    res.json({ token: signed.token, expiresAt: signed.expiresAt });
  });

  app.get('/api/admin/overview', requireAdmin, (_req, res) => {
    const totals = profileStore.getAggregateTotals();
    const openReports = communityStore.listModerationReports('open').length;
    res.json({
      activeRooms: roomManager.getRoomCount(),
      ongoingMatches: roomManager.getOngoingMatchCount(),
      connectedClients: sessions.size,
      spectatorCount: roomManager.getTotalSpectatorCount(),
      totalRegisteredPlayers: totals.totalRegisteredPlayers,
      totalMatchesRecorded: totals.totalMatchesRecorded,
      totalRecipesCompleted: totals.totalRecipesCompleted,
      openReportsCount: openReports,
      memoryMb: Math.round(process.memoryUsage().rss / (1024 * 1024)),
      uptimeSeconds: Math.round((Date.now() - startedAt) / 1000),
      apiLatencyAvgMs:
        apiLatencyCount > 0 ? Number((apiLatencySumMs / apiLatencyCount).toFixed(2)) : 0,
      wsErrorCount,
      backupStatus: backupManager.getStatus(),
      qaAvailable: !isProduction || process.env.ALLOW_ADMIN_QA_IN_PROD === 'true',
    });
  });

  app.get('/api/admin/rooms', requireAdmin, (_req, res) => {
    res.json({ rooms: roomManager.getAdminRoomSnapshots() });
  });

  app.get('/api/admin/players', requireAdmin, (req, res) => {
    const q = String(req.query.q || '');
    const page = Math.max(1, Number(req.query.page) || 1);
    res.json(profileStore.searchProfilesForAdmin(q, page, 20));
  });

  app.post('/api/admin/players/:id/moderate', requireAdmin, (req, res) => {
    const adminLabel = (req as express.Request & { adminLabel?: string }).adminLabel || 'admin';
    const action = req.body?.action;
    const reason = typeof req.body?.reason === 'string' ? req.body.reason : '';
    const allowed = ['warn', 'restrict_1h', 'restrict_24h', 'unrestrict', 'suspend', 'unsuspend'];
    if (!allowed.includes(action)) {
      res.status(400).json({ error: 'INVALID_ACTION', message: 'Invalid moderation action.' });
      return;
    }
    try {
      const updated = profileStore.applyModerationAction(req.params.id, action, reason);
      communityStore.appendAudit(
        adminLabel,
        `player_${action}`,
        req.params.id,
        true,
        reason || action
      );
      res.json({
        profileId: updated.profileId,
        warningsCount: updated.warningsCount,
        restrictedUntil: updated.restrictedUntil,
        suspended: updated.suspended,
      });
    } catch (err) {
      res.status(404).json({ error: 'PLAYER_NOT_FOUND', message: (err as Error).message });
    }
  });

  app.get('/api/admin/reports', requireAdmin, (req, res) => {
    const status = req.query.status as 'open' | 'resolved' | 'dismissed' | undefined;
    res.json({
      reports: communityStore.listModerationReports(status),
      presets: communityStore.listAllPresetsForAdmin(),
    });
  });

  app.post('/api/admin/reports/:id/resolve', requireAdmin, (req, res) => {
    const adminLabel = (req as express.Request & { adminLabel?: string }).adminLabel || 'admin';
    const resolution = req.body?.resolution === 'dismissed' ? 'dismissed' : 'resolved';
    const note = typeof req.body?.note === 'string' ? req.body.note : '';
    const hideTargetPreset = Boolean(req.body?.hideTargetPreset);
    try {
      const report = communityStore.resolveModerationReport(
        req.params.id,
        resolution,
        note,
        hideTargetPreset,
        adminLabel
      );
      res.json({ report });
    } catch (err) {
      res.status(404).json({ error: 'REPORT_NOT_FOUND', message: (err as Error).message });
    }
  });

  app.post('/api/admin/presets/:id/hidden', requireAdmin, (req, res) => {
    const adminLabel = (req as express.Request & { adminLabel?: string }).adminLabel || 'admin';
    try {
      const preset = communityStore.setPresetHidden(
        req.params.id,
        Boolean(req.body?.hidden),
        adminLabel
      );
      res.json({ preset });
    } catch (err) {
      res.status(404).json({ error: 'PRESET_NOT_FOUND', message: (err as Error).message });
    }
  });

  app.get('/api/admin/content', requireAdmin, (_req, res) => {
    res.json({
      overrides: communityStore.getContentOverrides(),
      recipes: communityStore.getRecipesCatalogWithOverrides(),
      disasters: KITCHEN_DISASTERS,
      cosmetics: COSMETIC_ITEMS,
      seasonalEvents: SEASONAL_EVENTS,
      announcements: communityStore.getAllAnnouncements(),
    });
  });

  app.post('/api/admin/content', requireAdmin, (req, res) => {
    const adminLabel = (req as express.Request & { adminLabel?: string }).adminLabel || 'admin';
    const overrides = communityStore.updateContentOverrides(req.body || {}, adminLabel);
    res.json({ overrides });
  });

  app.post('/api/admin/announcements', requireAdmin, (req, res) => {
    const adminLabel = (req as express.Request & { adminLabel?: string }).adminLabel || 'admin';
    const kind = ['event', 'maintenance', 'competition', 'general'].includes(req.body?.kind)
      ? req.body.kind
      : 'general';
    const title = typeof req.body?.title === 'string' ? req.body.title : 'Announcement';
    const message = typeof req.body?.message === 'string' ? req.body.message : '';
    const ttlHours = Number(req.body?.ttlHours) || undefined;
    const entry = communityStore.createAnnouncement(
      { kind, title, message, ttlHours },
      adminLabel
    );
    broadcastAll({
      type: 'announcements_updated',
      announcements: communityStore.getActiveAnnouncements(),
    });
    res.json({ announcement: entry });
  });

  app.delete('/api/admin/announcements/:id', requireAdmin, (req, res) => {
    const adminLabel = (req as express.Request & { adminLabel?: string }).adminLabel || 'admin';
    communityStore.deleteAnnouncement(req.params.id, adminLabel);
    broadcastAll({
      type: 'announcements_updated',
      announcements: communityStore.getActiveAnnouncements(),
    });
    res.json({ ok: true });
  });

  app.get('/api/admin/audit', requireAdmin, (_req, res) => {
    res.json({ logs: communityStore.getAuditLogs(80) });
  });

  app.get('/api/admin/backups', requireAdmin, (_req, res) => {
    res.json({
      status: backupManager.getStatus(),
      backups: backupManager.listBackups(),
    });
  });

  app.post('/api/admin/backups', requireAdmin, (req, res) => {
    const adminLabel = (req as express.Request & { adminLabel?: string }).adminLabel || 'admin';
    const note = typeof req.body?.note === 'string' ? req.body.note.slice(0, 60) : 'manual_admin';
    const meta = backupManager.createBackup(profileStore, note);
    communityStore.appendAudit(adminLabel, 'create_backup', meta.id, true, `${meta.profileCount} profiles`);
    res.json({ backup: meta });
  });

  app.post('/api/admin/backups/:id/validate', requireAdmin, (req, res) => {
    res.json(backupManager.validateBackup(req.params.id));
  });

  app.post('/api/admin/backups/:id/restore', requireAdmin, (req, res) => {
    const adminLabel = (req as express.Request & { adminLabel?: string }).adminLabel || 'admin';
    try {
      const result = backupManager.restoreBackup(req.params.id, profileStore);
      communityStore.appendAudit(
        adminLabel,
        'restore_backup',
        req.params.id,
        true,
        `Restored ${result.restoredProfilesCount} profiles (safety=${result.safetyBackup.id})`
      );
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: 'RESTORE_FAILED', message: (err as Error).message });
    }
  });

  app.get('/api/admin/integrity', requireAdmin, (_req, res) => {
    res.json({ report: profileStore.runIntegrityCheck() });
  });

  app.post('/api/admin/integrity/repair', requireAdmin, (req, res) => {
    const adminLabel = (req as express.Request & { adminLabel?: string }).adminLabel || 'admin';
    const result = profileStore.repairIntegrityIssues();
    communityStore.appendAudit(
      adminLabel,
      'repair_integrity',
      'profiles',
      true,
      `Repaired ${result.repairedCount} profile(s)`
    );
    res.json(result);
  });

  app.post('/api/admin/qa/run', requireAdmin, (req, res) => {
    if (isProduction && process.env.ALLOW_ADMIN_QA_IN_PROD !== 'true') {
      res.status(403).json({
        error: 'QA_DISABLED_IN_PROD',
        message: 'QA load simulation is disabled in production by default.',
      });
      return;
    }
    const adminLabel = (req as express.Request & { adminLabel?: string }).adminLabel || 'admin';
    const includeLoadTest = Boolean(req.body?.includeLoadTest);
    const scaleRooms = Number(req.body?.scaleRooms) || 12;
    const report = runQaSuite({ includeLoadTest, scaleRooms });
    communityStore.appendAudit(
      adminLabel,
      'run_qa_suite',
      report.runId,
      report.failedCount === 0,
      `${report.passedCount}/${report.totalCount} cases passed`
    );
    res.json({ report });
  });

  // =========================================================================
  // WEBSOCKET CONNECTION & MESSAGE HANDLING
  // =========================================================================
  const checkSocketRateLimit = (session: SocketSession, msgType: string): boolean => {
    const now = Date.now();
    session.rateTimestamps = session.rateTimestamps.filter((t) => now - t < 2000);
    if (session.rateTimestamps.length >= 65) {
      return false;
    }
    session.rateTimestamps.push(now);

    const isHeavy =
      msgType === 'create_room' ||
      msgType === 'report_player' ||
      msgType === 'report_custom_preset' ||
      msgType === 'send_room_invite' ||
      msgType === 'save_custom_preset';
    if (isHeavy) {
      session.heavyActionTimestamps = session.heavyActionTimestamps.filter((t) => now - t < 10_000);
      if (session.heavyActionTimestamps.length >= 6) {
        return false;
      }
      session.heavyActionTimestamps.push(now);
    }
    return true;
  };

  const requirePlayerSession = (session: SocketSession) => {
    if (session.spectatorId) {
      throw Object.assign(
        new Error('Spectators can cheer with reactions, while chefs handle the kitchen!'),
        { code: 'SPECTATOR_FORBIDDEN' }
      );
    }
    if (!session.roomCode || !session.playerId) {
      throw Object.assign(new Error('Join a kitchen room first.'), { code: 'NOT_IN_ROOM' });
    }
  };

  const requireFreshRound = (roomCode: string, expectedRound?: number) => {
    if (typeof expectedRound !== 'number') return;
    const state = roomManager.getRoomState(roomCode, Date.now(), null);
    if (state && state.roundNumber !== expectedRound) {
      throw Object.assign(new Error('Round already moved forward!'), { code: 'STALE_ROUND' });
    }
  };

  const requireProfileId = (session: SocketSession): string => {
    if (!session.profileId) {
      throw Object.assign(new Error('Chef profile is still loading.'), {
        code: 'PROFILE_NOT_READY',
      });
    }
    return session.profileId;
  };

  wss.on('connection', (ws) => {
    const session: SocketSession = {
      ws,
      roomCode: null,
      playerId: null,
      spectatorId: null,
      profileId: null,
      isAlive: true,
      rateTimestamps: [],
      heavyActionTimestamps: [],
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
        wsErrorCount += 1;
        sendToSocket(ws, {
          type: 'error',
          code: 'BAD_JSON',
          message: 'Invalid message format.',
        });
        return;
      }

      if (!parsed || typeof parsed !== 'object' || typeof (parsed as ClientMessage).type !== 'string') {
        wsErrorCount += 1;
        sendToSocket(ws, {
          type: 'error',
          code: 'INVALID_PAYLOAD',
          message: 'Missing message type.',
        });
        return;
      }

      const msg = parsed as ClientMessage;

      if (!checkSocketRateLimit(session, msg.type)) {
        wsErrorCount += 1;
        sendToSocket(ws, {
          type: 'error',
          code: 'RATE_LIMITED',
          message: 'Whoa, slow down a moment, Chef!',
        });
        return;
      }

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

          case 'update_account_profile': {
            const profileId = requireProfileId(session);
            const profile = profileStore.updateAccountProfile(profileId, {
              displayName: msg.displayName,
              avatarChefId: msg.avatarChefId,
              hintsEnabled: msg.hintsEnabled,
              appearOffline: msg.appearOffline,
              showcasePublic: msg.showcasePublic,
              language: msg.language,
            });
            sendToSocket(ws, { type: 'profile_state', profile });
            break;
          }

          case 'update_accessibility_prefs': {
            const profileId = requireProfileId(session);
            const profile = profileStore.updateAccessibilityPrefs(profileId, msg.prefs || {});
            sendToSocket(ws, { type: 'profile_state', profile });
            break;
          }

          case 'update_privacy_prefs': {
            const profileId = requireProfileId(session);
            const profile = profileStore.updatePrivacyPrefs(profileId, msg.prefs || {});
            sendToSocket(ws, { type: 'profile_state', profile });
            break;
          }

          case 'block_player': {
            const profileId = requireProfileId(session);
            const profile = profileStore.blockPlayer(profileId, msg.targetProfileId);
            sendToSocket(ws, { type: 'profile_state', profile });
            break;
          }

          case 'unblock_player': {
            const profileId = requireProfileId(session);
            const profile = profileStore.unblockPlayer(profileId, msg.targetProfileId);
            sendToSocket(ws, { type: 'profile_state', profile });
            break;
          }

          case 'mute_player': {
            const profileId = requireProfileId(session);
            const profile = profileStore.mutePlayer(profileId, msg.targetProfileId);
            sendToSocket(ws, { type: 'profile_state', profile });
            break;
          }

          case 'unmute_player': {
            const profileId = requireProfileId(session);
            const profile = profileStore.unmutePlayer(profileId, msg.targetProfileId);
            sendToSocket(ws, { type: 'profile_state', profile });
            break;
          }

          case 'report_player': {
            requireProfileId(session);
            communityStore.reportPlayer(
              msg.targetProfileId,
              msg.targetName,
              msg.reason,
              msg.context || ''
            );
            sendToSocket(ws, {
              type: 'player_toast',
              message: 'Report submitted safely to kitchen moderators. Thank you!',
              tone: 'info',
            });
            break;
          }

          case 'generate_recovery_code': {
            const profileId = requireProfileId(session);
            const res = profileStore.generateRecoveryCode(profileId);
            sendToSocket(ws, {
              type: 'recovery_code_generated',
              recoveryCode: res.recoveryCode,
              expiresAt: res.expiresAt,
            });
            break;
          }

          case 'redeem_recovery_code': {
            const res = profileStore.redeemRecoveryCode(msg.recoveryCode);
            session.profileId = res.profile.profileId;
            sendToSocket(ws, {
              type: 'profile_state',
              profile: res.profile,
              profileToken: res.profileToken,
            });
            break;
          }

          case 'delete_account': {
            const profileId = requireProfileId(session);
            if (session.roomCode && session.playerId) {
              roomManager.leaveRoom(session.roomCode, session.playerId);
              session.roomCode = null;
              session.playerId = null;
            }
            profileStore.deleteAccount(profileId, msg.confirmPhrase);
            session.profileId = null;
            sendToSocket(ws, { type: 'account_deleted', profileId });
            break;
          }

          case 'claim_daily_reward': {
            const profileId = requireProfileId(session);
            const res = profileStore.claimDailyReward(profileId);
            sendToSocket(ws, {
              type: 'profile_state',
              profile: res.profile,
              dailyCoinsGranted: res.coinsGranted,
            });
            break;
          }

          case 'claim_mission_reward': {
            const profileId = requireProfileId(session);
            const res = profileStore.claimMissionReward(profileId, msg.scope, msg.missionId);
            sendToSocket(ws, {
              type: 'profile_state',
              profile: res.profile,
              notifications: res.notifications,
            });
            break;
          }

          case 'claim_streak_milestone': {
            const profileId = requireProfileId(session);
            const res = profileStore.claimStreakMilestone(profileId, msg.milestoneDays);
            sendToSocket(ws, {
              type: 'profile_state',
              profile: res.profile,
              notifications: res.notifications,
            });
            break;
          }

          case 'claim_tutorial_reward': {
            const profileId = requireProfileId(session);
            const res = profileStore.claimTutorialReward(profileId);
            sendToSocket(ws, {
              type: 'profile_state',
              profile: res.profile,
              notifications: res.notifications,
            });
            break;
          }

          case 'set_tutorial_state': {
            const profileId = requireProfileId(session);
            const profile = profileStore.setTutorialState(profileId, {
              completed: msg.completed,
              hintsEnabled: msg.hintsEnabled,
            });
            sendToSocket(ws, { type: 'profile_state', profile });
            break;
          }

          case 'purchase_cosmetic': {
            const profileId = requireProfileId(session);
            if (typeof msg.cosmeticId !== 'string') {
              throw Object.assign(new Error('Invalid wardrobe item.'), {
                code: 'INVALID_COSMETIC',
              });
            }
            const profile = profileStore.purchaseCosmetic(profileId, msg.cosmeticId);
            sendToSocket(ws, { type: 'profile_state', profile });
            break;
          }

          case 'equip_cosmetics': {
            const profileId = requireProfileId(session);
            const profile = profileStore.equipCosmetics(profileId, msg.cosmetics);
            sendToSocket(ws, { type: 'profile_state', profile });
            roomManager.syncPlayerCosmeticsByProfileId(profileId, profile.equippedCosmetics);
            break;
          }

          case 'add_friend': {
            const profileId = requireProfileId(session);
            const res = profileStore.addFriendByCode(profileId, msg.friendCode);
            sendToSocket(ws, { type: 'profile_state', profile: res.profile });
            const targetPub = profileStore.getPublicProfile(res.targetProfileId);
            if (targetPub) {
              sendToProfile(res.targetProfileId, { type: 'profile_state', profile: targetPub });
            }
            break;
          }

          case 'remove_friend': {
            const profileId = requireProfileId(session);
            const profile = profileStore.removeFriend(profileId, msg.targetProfileId);
            sendToSocket(ws, { type: 'profile_state', profile });
            break;
          }

          case 'send_room_invite': {
            const profileId = requireProfileId(session);
            requirePlayerSession(session);
            const check = profileStore.canInviteTarget(profileId, msg.targetProfileId);
            if (!check.ok) {
              throw Object.assign(new Error(check.reason || 'Unable to invite chef.'), {
                code: 'INVITE_BLOCKED',
              });
            }
            const sender = profileStore.getPublicProfile(profileId);
            const note = profileStore.pushNotification(msg.targetProfileId, {
              category: 'room_invite',
              title: 'Kitchen Party Invite!',
              message: `${sender?.displayName ?? 'A friend'} invited you to join Kitchen ${session.roomCode}!`,
              actionType: 'join_room',
              actionPayload: session.roomCode!,
            });
            if (note) {
              const targetPub = profileStore.getPublicProfile(msg.targetProfileId);
              sendToProfile(msg.targetProfileId, {
                type: 'notification_pushed',
                notification: note,
                unreadCount: targetPub?.unreadNotificationCount ?? 1,
              });
              if (targetPub) {
                sendToProfile(msg.targetProfileId, { type: 'profile_state', profile: targetPub });
              }
            }
            sendToSocket(ws, {
              type: 'player_toast',
              message: 'Kitchen invitation sent!',
              tone: 'success',
            });
            break;
          }

          case 'accept_room_invite': {
            if (session.spectatorId && session.roomCode) {
              roomManager.leaveSpectator(session.roomCode, session.spectatorId);
              session.spectatorId = null;
              session.roomCode = null;
            }
            if (session.roomCode && session.playerId) {
              roomManager.leaveRoom(session.roomCode, session.playerId);
              session.roomCode = null;
              session.playerId = null;
            }
            const prof = session.profileId
              ? profileStore.getPublicProfile(session.profileId)
              : null;
            const res = roomManager.joinRoom(
              msg.roomCode,
              msg.playerName || prof?.displayName || 'Chef',
              msg.chefId || prof?.avatarChefId,
              Date.now(),
              {
                profileId: session.profileId,
                cosmetics: prof?.equippedCosmetics,
              }
            );
            session.roomCode = res.roomCode;
            session.playerId = res.playerId;
            session.spectatorId = null;
            sendToSocket(ws, {
              type: 'session_established',
              roomCode: res.roomCode,
              playerId: res.playerId,
              playerToken: res.playerToken,
              state: res.state,
            });
            break;
          }

          case 'mark_notifications_read': {
            const profileId = requireProfileId(session);
            const profile = profileStore.markNotificationsRead(profileId, msg.notificationId);
            sendToSocket(ws, { type: 'profile_state', profile });
            break;
          }

          case 'clear_notifications': {
            const profileId = requireProfileId(session);
            const profile = profileStore.clearNotifications(profileId);
            sendToSocket(ws, { type: 'profile_state', profile });
            break;
          }

          case 'update_notification_prefs': {
            const profileId = requireProfileId(session);
            const profile = profileStore.updateNotificationPrefs(profileId, msg.prefs || {});
            sendToSocket(ws, { type: 'profile_state', profile });
            break;
          }

          case 'get_leaderboard': {
            const res = profileStore.getLeaderboard({
              metric: msg.metric,
              period: msg.period,
              friendsOnly: Boolean(msg.friendsOnly),
              viewerProfileId: session.profileId,
              page: msg.page ?? 1,
              pageSize: msg.pageSize ?? 10,
            });
            sendToSocket(ws, {
              type: 'leaderboard_data',
              metric: msg.metric,
              period: msg.period,
              friendsOnly: Boolean(msg.friendsOnly),
              ...res,
            });
            break;
          }

          case 'get_seasonal_status': {
            const now = Date.now();
            const overrides = communityStore.getContentOverrides();
            const resolved = resolveActiveSeasonalEvent(now);
            const forced = overrides.forcedSeasonalEventId
              ? SEASONAL_EVENTS.find((e) => e.id === overrides.forcedSeasonalEventId) ??
                resolved.activeEvent
              : resolved.activeEvent;
            sendToSocket(ws, {
              type: 'seasonal_status_data',
              activeEvent: forced,
              activeEndsAt: resolved.activeEndsAt,
              upcomingEvents: resolved.upcomingEvents,
              announcements: communityStore.getActiveAnnouncements(now),
              serverNow: now,
            });
            break;
          }

          case 'get_community_hub': {
            const pub = session.profileId ? profileStore.getPublicProfile(session.profileId) : null;
            const hub = communityStore.getCommunityHubData(
              profileStore,
              session.profileId,
              pub?.savedPresetIds ?? [],
              msg.page ?? 1,
              6
            );
            sendToSocket(ws, {
              type: 'community_hub_data',
              ...hub,
            });
            break;
          }

          case 'save_custom_preset': {
            const profileId = requireProfileId(session);
            const pub = profileStore.getPublicProfile(profileId);
            const preset = communityStore.saveCustomPreset(
              profileId,
              pub?.displayName ?? 'Chef',
              msg.title,
              msg.description,
              msg.config,
              Boolean(msg.isPublic)
            );
            sendToSocket(ws, { type: 'preset_saved', preset });
            break;
          }

          case 'rename_custom_preset': {
            const profileId = requireProfileId(session);
            const preset = communityStore.renameCustomPreset(profileId, msg.presetId, msg.title);
            sendToSocket(ws, { type: 'preset_saved', preset });
            break;
          }

          case 'toggle_like_preset': {
            const profileId = requireProfileId(session);
            const preset = communityStore.toggleLikePreset(profileId, msg.presetId);
            sendToSocket(ws, { type: 'preset_saved', preset });
            break;
          }

          case 'rate_custom_preset': {
            const profileId = requireProfileId(session);
            const preset = communityStore.ratePreset(profileId, msg.presetId, msg.stars);
            sendToSocket(ws, { type: 'preset_saved', preset });
            break;
          }

          case 'report_custom_preset': {
            const profileId = requireProfileId(session);
            communityStore.reportPreset(profileId, msg.presetId, msg.reason);
            sendToSocket(ws, {
              type: 'player_toast',
              message: 'Custom rule preset reported for review. Thank you!',
              tone: 'info',
            });
            break;
          }

          case 'save_favorite_preset': {
            const profileId = requireProfileId(session);
            const profile = profileStore.toggleSavedPreset(profileId, msg.presetId);
            sendToSocket(ws, { type: 'profile_state', profile });
            break;
          }

          case 'create_room': {
            if (session.spectatorId && session.roomCode) {
              roomManager.leaveSpectator(session.roomCode, session.spectatorId);
              session.spectatorId = null;
            }
            if (session.roomCode && session.playerId) {
              roomManager.leaveRoom(session.roomCode, session.playerId);
            }
            const res = roomManager.createRoom(msg.playerName, msg.chefId, Date.now(), {
              profileId: session.profileId,
              cosmetics: msg.cosmetics,
              gameConfig: msg.gameConfig,
            });
            if (res.state.gameConfig.presetShareCode) {
              communityStore.recordPresetPlay(res.state.gameConfig.presetShareCode);
            }
            session.roomCode = res.roomCode;
            session.playerId = res.playerId;
            session.spectatorId = null;
            sendToSocket(ws, {
              type: 'session_established',
              roomCode: res.roomCode,
              playerId: res.playerId,
              playerToken: res.playerToken,
              state: res.state,
            });
            break;
          }

          case 'update_room_config': {
            requirePlayerSession(session);
            const state = roomManager.updateRoomConfig(
              session.roomCode!,
              session.playerId!,
              msg.gameConfig
            );
            sendToSocket(ws, { type: 'room_state', state });
            break;
          }

          case 'join_room': {
            if (session.spectatorId && session.roomCode) {
              roomManager.leaveSpectator(session.roomCode, session.spectatorId);
              session.spectatorId = null;
            }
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
            session.spectatorId = null;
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
            session.spectatorId = null;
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
            if (session.roomCode && session.spectatorId) {
              roomManager.leaveSpectator(session.roomCode, session.spectatorId);
            }
            session.roomCode = null;
            session.playerId = null;
            session.spectatorId = null;
            break;
          }

          case 'join_spectator': {
            if (session.roomCode && session.playerId) {
              roomManager.leaveRoom(session.roomCode, session.playerId);
              session.playerId = null;
            }
            if (session.roomCode && session.spectatorId) {
              roomManager.leaveSpectator(session.roomCode, session.spectatorId);
              session.spectatorId = null;
            }
            const res = roomManager.joinSpectator(msg.roomCode, msg.spectatorName);
            session.roomCode = res.roomCode;
            session.spectatorId = res.spectatorId;
            session.playerId = null;
            sendToSocket(ws, {
              type: 'spectator_session_established',
              roomCode: res.roomCode,
              spectatorId: res.spectatorId,
              spectatorToken: res.spectatorToken,
              state: res.state,
            });
            break;
          }

          case 'reconnect_spectator': {
            const res = roomManager.reconnectSpectator(msg.roomCode, msg.spectatorToken);
            for (const other of sessions.values()) {
              if (
                other.ws !== ws &&
                other.roomCode === res.roomCode &&
                other.spectatorId === res.spectatorId
              ) {
                other.roomCode = null;
                other.spectatorId = null;
              }
            }
            session.roomCode = res.roomCode;
            session.spectatorId = res.spectatorId;
            session.playerId = null;
            sendToSocket(ws, {
              type: 'spectator_session_established',
              roomCode: res.roomCode,
              spectatorId: res.spectatorId,
              spectatorToken: res.spectatorToken,
              state: res.state,
            });
            break;
          }

          case 'leave_spectator': {
            if (session.roomCode && session.spectatorId) {
              roomManager.leaveSpectator(session.roomCode, session.spectatorId);
            }
            session.roomCode = null;
            session.spectatorId = null;
            break;
          }

          case 'send_spectator_reaction': {
            if (!session.roomCode || !session.spectatorId) {
              throw Object.assign(new Error('Join a room as a spectator to send reactions.'), {
                code: 'NOT_SPECTATOR',
              });
            }
            roomManager.triggerSpectatorReaction(
              session.roomCode,
              session.spectatorId,
              msg.reactionId
            );
            break;
          }

          case 'toggle_allow_spectators': {
            requirePlayerSession(session);
            roomManager.toggleAllowSpectators(session.roomCode!, session.playerId!, msg.allow);
            break;
          }

          case 'send_emote': {
            requirePlayerSession(session);
            roomManager.triggerEmote(session.roomCode!, session.playerId!, msg.emoteId);
            break;
          }

          case 'send_lobby_chat': {
            requirePlayerSession(session);
            if (typeof msg.presetId !== 'string') {
              throw Object.assign(new Error('Invalid lobby phrase.'), {
                code: 'INVALID_CHAT_PRESET',
              });
            }
            roomManager.sendLobbyChat(session.roomCode!, session.playerId!, msg.presetId);
            break;
          }

          case 'start_match_countdown': {
            requirePlayerSession(session);
            roomManager.startMatchCountdown(session.roomCode!, session.playerId!);
            break;
          }

          case 'update_profile': {
            requirePlayerSession(session);
            roomManager.updateProfile(session.roomCode!, session.playerId!, {
              playerName: msg.playerName,
              chefId: msg.chefId,
            });
            break;
          }

          case 'toggle_ready': {
            requirePlayerSession(session);
            roomManager.toggleReady(session.roomCode!, session.playerId!, msg.ready);
            break;
          }

          case 'kick_player': {
            requirePlayerSession(session);
            if (typeof msg.targetPlayerId !== 'string') {
              throw Object.assign(new Error('Invalid target player.'), { code: 'INVALID_TARGET' });
            }
            roomManager.kickPlayer(session.roomCode!, session.playerId!, msg.targetPlayerId);
            break;
          }

          case 'start_match': {
            requirePlayerSession(session);
            roomManager.startMatch(session.roomCode!, session.playerId!);
            break;
          }

          case 'select_ingredient': {
            requirePlayerSession(session);
            requireFreshRound(session.roomCode!, msg.expectedRound);
            if (typeof msg.ingredientId !== 'string') {
              throw Object.assign(new Error('Invalid ingredient.'), { code: 'INVALID_INGREDIENT' });
            }
            roomManager.selectIngredient(session.roomCode!, session.playerId!, msg.ingredientId);
            break;
          }

          case 'remove_ingredient': {
            requirePlayerSession(session);
            requireFreshRound(session.roomCode!, msg.expectedRound);
            if (typeof msg.ingredientId !== 'string') {
              throw Object.assign(new Error('Invalid ingredient.'), { code: 'INVALID_INGREDIENT' });
            }
            roomManager.removeIngredient(session.roomCode!, session.playerId!, msg.ingredientId);
            break;
          }

          case 'clear_bowl': {
            requirePlayerSession(session);
            requireFreshRound(session.roomCode!, msg.expectedRound);
            roomManager.clearBowl(session.roomCode!, session.playerId!);
            break;
          }

          case 'perform_cooking_action': {
            requirePlayerSession(session);
            requireFreshRound(session.roomCode!, msg.expectedRound);
            roomManager.performCookingAction(session.roomCode!, session.playerId!, {
              action: msg.action,
              meterValue: msg.meterValue,
              fillLevel: msg.fillLevel,
              placedCount: msg.placedCount,
            });
            break;
          }

          case 'disaster_action': {
            requirePlayerSession(session);
            requireFreshRound(session.roomCode!, msg.expectedRound);
            if (typeof msg.actionType !== 'string') {
              throw Object.assign(new Error('Invalid disaster action.'), {
                code: 'INVALID_DISASTER_ACTION',
              });
            }
            roomManager.performDisasterAction(session.roomCode!, session.playerId!, {
              actionType: msg.actionType,
              timingValue: msg.timingValue,
              hits: msg.hits,
              balanced: msg.balanced,
              ingredientId: msg.ingredientId,
            });
            break;
          }

          case 'clear_disaster': {
            requirePlayerSession(session);
            requireFreshRound(session.roomCode!, msg.expectedRound);
            roomManager.clearDisaster(session.roomCode!, session.playerId!);
            break;
          }

          case 'submit_dish': {
            requirePlayerSession(session);
            requireFreshRound(session.roomCode!, msg.expectedRound);
            roomManager.submitDish(session.roomCode!, session.playerId!);
            break;
          }

          case 'request_rematch': {
            requirePlayerSession(session);
            roomManager.requestRematch(session.roomCode!, session.playerId!);
            break;
          }

          default: {
            wsErrorCount += 1;
            sendToSocket(ws, {
              type: 'error',
              code: 'UNKNOWN_EVENT',
              message: 'Unrecognized game command.',
            });
          }
        }
      } catch (err: unknown) {
        const e = err as { code?: string; message?: string };
        wsErrorCount += 1;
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
      if (session.roomCode && session.spectatorId) {
        roomManager.handleSpectatorDisconnect(session.roomCode, session.spectatorId);
      }
      sessions.delete(ws);
    });

    ws.on('error', () => {
      wsErrorCount += 1;
      if (session.roomCode && session.playerId) {
        roomManager.handleDisconnect(session.roomCode, session.playerId);
      }
      if (session.roomCode && session.spectatorId) {
        roomManager.handleSpectatorDisconnect(session.roomCode, session.spectatorId);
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
    backupManager.stopScheduledBackups();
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

  return {
    app,
    httpServer,
    wss,
    roomManager,
    profileStore,
    communityStore,
    backupManager,
    close,
  };
}
