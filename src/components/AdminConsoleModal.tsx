import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Archive,
  CheckCircle2,
  FlaskConical,
  KeyRound,
  Megaphone,
  RefreshCw,
  ShieldAlert,
  Wrench,
  X,
} from 'lucide-react';
import type {
  AdminAuditEntry,
  AnnouncementBanner,
  BackupMetadata,
  ContentOverrideConfig,
  IntegrityCheckReport,
  ModerationReport,
  QaSuiteReport,
  SeasonalEventId,
} from '../../shared/types.ts';
import { SEASONAL_EVENTS } from '../../shared/catalog.ts';

interface AdminConsoleModalProps {
  open: boolean;
  onClose: () => void;
}

type AdminTab = 'overview' | 'rooms' | 'players' | 'reports' | 'content' | 'backups' | 'qa';

export const AdminConsoleModal: React.FC<AdminConsoleModalProps> = ({ open, onClose }) => {
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [secretInput, setSecretInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [tab, setTab] = useState<AdminTab>('overview');

  const [overview, setOverview] = useState<Record<string, unknown> | null>(null);
  const [rooms, setRooms] = useState<Array<Record<string, unknown>>>([]);
  const [playerQuery, setPlayerQuery] = useState('');
  const [players, setPlayers] = useState<Array<Record<string, unknown>>>([]);
  const [reports, setReports] = useState<ModerationReport[]>([]);
  const [overrides, setOverrides] = useState<ContentOverrideConfig | null>(null);
  const [announcements, setAnnouncements] = useState<AnnouncementBanner[]>([]);
  const [auditLogs, setAuditLogs] = useState<AdminAuditEntry[]>([]);
  const [backups, setBackups] = useState<BackupMetadata[]>([]);
  const [integrity, setIntegrity] = useState<IntegrityCheckReport | null>(null);
  const [qaReport, setQaReport] = useState<QaSuiteReport | null>(null);
  const [annTitle, setAnnTitle] = useState('');
  const [annMsg, setAnnMsg] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const authFetch = useCallback(
    async (url: string, init?: RequestInit) => {
      const res = await fetch(url, {
        ...init,
        headers: {
          'Content-Type': 'application/json',
          ...(adminToken ? { Authorization: `Bearer ${adminToken}` } : {}),
          ...(init?.headers ?? {}),
        },
      });
      if (res.status === 401) {
        setAdminToken(null);
        throw new Error('Admin session expired. Please authenticate again.');
      }
      return res;
    },
    [adminToken]
  );

  const loadTabData = useCallback(async () => {
    if (!adminToken || !open) return;
    try {
      if (tab === 'overview') {
        const [ovRes, auRes] = await Promise.all([
          authFetch('/api/admin/overview'),
          authFetch('/api/admin/audit'),
        ]);
        if (ovRes.ok) setOverview(await ovRes.json());
        if (auRes.ok) setAuditLogs((await auRes.json()).logs ?? []);
      } else if (tab === 'rooms') {
        const res = await authFetch('/api/admin/rooms');
        if (res.ok) setRooms((await res.json()).rooms ?? []);
      } else if (tab === 'players') {
        const res = await authFetch(`/api/admin/players?q=${encodeURIComponent(playerQuery)}`);
        if (res.ok) setPlayers((await res.json()).items ?? []);
      } else if (tab === 'reports') {
        const res = await authFetch('/api/admin/reports');
        if (res.ok) setReports((await res.json()).reports ?? []);
      } else if (tab === 'content') {
        const res = await authFetch('/api/admin/content');
        if (res.ok) {
          const data = await res.json();
          setOverrides(data.overrides);
          setAnnouncements(data.announcements ?? []);
        }
      } else if (tab === 'backups') {
        const [bRes, iRes] = await Promise.all([
          authFetch('/api/admin/backups'),
          authFetch('/api/admin/integrity'),
        ]);
        if (bRes.ok) setBackups((await bRes.json()).backups ?? []);
        if (iRes.ok) setIntegrity((await iRes.json()).report ?? null);
      }
    } catch (err) {
      setStatusMsg((err as Error).message);
    }
  }, [adminToken, open, tab, playerQuery, authFetch]);

  useEffect(() => {
    void loadTabData();
  }, [loadTabData]);

  if (!open) return null;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ secret: secretInput }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.message || 'Authentication failed.');
        return;
      }
      setAdminToken(data.token);
      setSecretInput('');
    } catch {
      setAuthError('Could not connect to admin server endpoint.');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Kitchen Panic Admin Console"
      className="fixed inset-0 z-50 bg-[#1A0F0E]/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
    >
      <div className="w-full max-w-5xl rounded-[2rem] bg-[#FFF8EE] border-[3px] border-[#3B2322] shadow-[0_10px_0_rgba(59,35,34,0.3)] overflow-hidden my-auto max-h-[94vh] flex flex-col">
        <div className="bg-[#3B2322] text-white px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="w-5 h-5 text-[#FFF3B0]" />
            <div>
              <h2 className="font-display text-lg font-extrabold">
                Kitchen Panic Admin &amp; Operations Console
              </h2>
              <p className="text-[11px] text-[#FFD6E0]">
                Backend-authenticated moderation, read-only room monitoring, backups &amp; QA Lab
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Admin Console"
            className="w-10 h-10 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!adminToken ? (
          <form onSubmit={handleLogin} className="p-8 max-w-md mx-auto w-full space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-[#FFF3B0] border-2 border-[#3B2322] flex items-center justify-center mx-auto">
              <KeyRound className="w-6 h-6 text-[#3B2322]" />
            </div>
            <h3 className="font-display text-xl font-extrabold text-center text-[#3B2322]">
              Administrator Authentication
            </h3>
            <p className="text-xs font-bold text-[#765855] text-center">
              Enter your server-configured <code>ADMIN_SECRET</code> (or dev console secret). Credentials are validated server-side only.
            </p>
            <input
              type="password"
              value={secretInput}
              onChange={(e) => setSecretInput(e.target.value)}
              placeholder="Enter ADMIN_SECRET"
              className="w-full rounded-xl border-2 border-[#3B2322] px-3.5 py-2.5 text-sm font-bold bg-white"
            />
            {authError && (
              <p className="text-xs font-extrabold text-[#E11D48] text-center">{authError}</p>
            )}
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#FF4D7D] text-white font-display font-extrabold text-sm game-btn cursor-pointer"
            >
              Sign In to Admin Console
            </button>
          </form>
        ) : (
          <>
            <div className="px-5 py-3 bg-white border-b border-[#3B2322]/15 flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'overview', label: 'Overview & Audit' },
                  { id: 'rooms', label: 'Live Rooms' },
                  { id: 'players', label: 'Players' },
                  { id: 'reports', label: 'Reports' },
                  { id: 'content', label: 'Seasons & Banners' },
                  { id: 'backups', label: 'Backups & Integrity' },
                  { id: 'qa', label: 'Automated QA Lab' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border-2 cursor-pointer ${
                    tab === t.id
                      ? 'bg-[#3B2322] text-white border-[#3B2322]'
                      : 'bg-[#FFF8EE] text-[#3B2322] border-[#E5CFC2]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => void loadTabData()}
                className="ml-auto px-3 py-1.5 rounded-xl bg-[#FFF3B0] border border-[#3B2322] text-xs font-extrabold flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Refresh
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {statusMsg && (
                <div className="rounded-xl bg-[#CFF5E7] border border-[#159A73] px-3 py-2 text-xs font-extrabold text-[#0E6B4F]">
                  {statusMsg}
                </div>
              )}

              {tab === 'overview' && overview && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {(
                      [
                        ['Active Rooms', overview.activeRooms],
                        ['Ongoing Matches', overview.ongoingMatches],
                        ['Connected Sockets', overview.connectedClients],
                        ['Spectators', overview.spectatorCount],
                        ['Registered Profiles', overview.totalRegisteredPlayers],
                        ['Open Reports', overview.openReportsCount],
                        ['Avg API Latency', `${overview.apiLatencyAvgMs} ms`],
                        ['Memory RSS', `${overview.memoryMb} MB`],
                      ] as Array<[string, unknown]>
                    ).map(([k, v]) => (
                      <div key={k} className="rounded-2xl bg-white border-2 border-[#E5CFC2] p-3">
                        <p className="text-[11px] font-bold text-[#765855]">{k}</p>
                        <p className="font-display font-extrabold text-lg text-[#3B2322]">
                          {String(v ?? 0)}
                        </p>
                      </div>
                    ))}
                  </div>
                  <div className="rounded-2xl bg-white game-card p-4 space-y-2">
                    <h3 className="font-display font-extrabold text-sm flex items-center gap-1.5">
                      <Activity className="w-4 h-4 text-[#7C4DFF]" /> Recent Audit Trail
                    </h3>
                    <div className="max-h-56 overflow-y-auto space-y-1.5 text-xs">
                      {auditLogs.map((l) => (
                        <div key={l.id} className="bg-[#FFF8EE] rounded-lg px-3 py-1.5 flex justify-between gap-2">
                          <span>
                            <strong>{l.action}</strong> ({l.targetResource}) — {l.details}
                          </span>
                          <span className="font-mono-tabular text-[11px] text-[#765855]">
                            {new Date(l.createdAt).toLocaleTimeString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {tab === 'rooms' && (
                <div className="space-y-2">
                  {rooms.length === 0 ? (
                    <p className="text-sm font-bold text-[#765855]">No active rooms right now.</p>
                  ) : (
                    rooms.map((r) => (
                      <div
                        key={String(r.roomCode)}
                        className="rounded-2xl bg-white border-2 border-[#E5CFC2] p-3.5 flex flex-wrap justify-between gap-2 text-xs font-bold"
                      >
                        <span>
                          Room <strong className="font-mono-tabular">{String(r.roomCode)}</strong> · Phase: {String(r.phase)} · Round {String(r.roundNumber)}/{String(r.totalRounds)}
                        </span>
                        <span>
                          Players: {String(r.connectedPlayers)}/{String(r.playerCount)} · Spectators: {String(r.spectatorCount)} · Mode: {String(r.mode)}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              )}

              {tab === 'players' && (
                <div className="space-y-3">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={playerQuery}
                      onChange={(e) => setPlayerQuery(e.target.value)}
                      placeholder="Search by display name, friend code, or profile ID..."
                      className="flex-1 rounded-xl border-2 border-[#3B2322] px-3 py-2 text-xs font-bold bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => void loadTabData()}
                      className="px-4 py-2 rounded-xl bg-[#3B2322] text-white text-xs font-extrabold cursor-pointer"
                    >
                      Search
                    </button>
                  </div>
                  <div className="space-y-2">
                    {players.map((p) => (
                      <div
                        key={String(p.profileId)}
                        className="rounded-2xl bg-white border-2 border-[#E5CFC2] p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                      >
                        <div>
                          <p className="font-extrabold">
                            {String(p.displayName)} ({String(p.friendCode)})
                          </p>
                          <p className="text-[#765855]">
                            Warnings: {String(p.warningsCount)} · Suspended: {p.suspended ? 'YES' : 'No'}
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {(['warn', 'restrict_1h', 'unrestrict', 'suspend', 'unsuspend'] as const).map(
                            (act) => (
                              <button
                                key={act}
                                type="button"
                                onClick={async () => {
                                  await authFetch(`/api/admin/players/${String(p.profileId)}/moderate`, {
                                    method: 'POST',
                                    body: JSON.stringify({ action: act, reason: `Admin action: ${act}` }),
                                  });
                                  setStatusMsg(`Applied ${act} to ${String(p.displayName)}`);
                                  void loadTabData();
                                }}
                                className="px-2.5 py-1 rounded-lg bg-[#FFF8EE] border border-[#3B2322]/40 font-extrabold cursor-pointer"
                              >
                                {act}
                              </button>
                            )
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {tab === 'reports' && (
                <div className="space-y-2">
                  {reports.length === 0 ? (
                    <p className="text-sm font-bold text-[#765855]">No moderation reports in queue.</p>
                  ) : (
                    reports.map((rep) => (
                      <div key={rep.id} className="rounded-2xl bg-white border-2 border-[#E5CFC2] p-3.5 space-y-2 text-xs">
                        <div className="flex justify-between font-extrabold">
                          <span>
                            [{rep.targetType.toUpperCase()}] {rep.targetLabel}
                          </span>
                          <span>{rep.status.toUpperCase()}</span>
                        </div>
                        <p className="font-bold text-[#5D3F3D]">{rep.reason} — {rep.context}</p>
                        {rep.status === 'open' && (
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={async () => {
                                await authFetch(`/api/admin/reports/${rep.id}/resolve`, {
                                  method: 'POST',
                                  body: JSON.stringify({
                                    resolution: 'resolved',
                                    hideTargetPreset: rep.targetType === 'preset',
                                    note: 'Resolved by administrator',
                                  }),
                                });
                                void loadTabData();
                              }}
                              className="px-3 py-1 rounded-lg bg-[#159A73] text-white font-extrabold cursor-pointer"
                            >
                              Resolve
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await authFetch(`/api/admin/reports/${rep.id}/resolve`, {
                                  method: 'POST',
                                  body: JSON.stringify({ resolution: 'dismissed', note: 'Dismissed' }),
                                });
                                void loadTabData();
                              }}
                              className="px-3 py-1 rounded-lg bg-[#F1F5F9] font-extrabold cursor-pointer"
                            >
                              Dismiss
                            </button>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}

              {tab === 'content' && (
                <div className="space-y-4">
                  <div className="rounded-2xl bg-white game-card p-4 space-y-2">
                    <h3 className="font-display font-extrabold text-sm">Seasonal Event Override</h3>
                    <select
                      value={overrides?.forcedSeasonalEventId ?? ''}
                      onChange={async (e) => {
                        const val = (e.target.value || null) as SeasonalEventId | null;
                        const res = await authFetch('/api/admin/content', {
                          method: 'POST',
                          body: JSON.stringify({ forcedSeasonalEventId: val }),
                        });
                        if (res.ok) setOverrides((await res.json()).overrides);
                        setStatusMsg('Updated seasonal event override.');
                      }}
                      className="rounded-xl border-2 border-[#3B2322] px-3 py-2 text-xs font-extrabold bg-[#FFF8EE]"
                    >
                      <option value="">Automatic UTC Schedule</option>
                      {SEASONAL_EVENTS.map((ev) => (
                        <option key={ev.id} value={ev.id}>
                          Force: {ev.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="rounded-2xl bg-white game-card p-4 space-y-2.5">
                    <h3 className="font-display font-extrabold text-sm flex items-center gap-1.5">
                      <Megaphone className="w-4 h-4 text-[#FF4D7D]" /> Publish Site Announcement
                    </h3>
                    <input
                      type="text"
                      value={annTitle}
                      onChange={(e) => setAnnTitle(e.target.value)}
                      placeholder="Banner Title"
                      className="w-full rounded-xl border-2 border-[#3B2322] px-3 py-2 text-xs font-bold bg-[#FFF8EE]"
                    />
                    <input
                      type="text"
                      value={annMsg}
                      onChange={(e) => setAnnMsg(e.target.value)}
                      placeholder="Announcement message"
                      className="w-full rounded-xl border-2 border-[#3B2322] px-3 py-2 text-xs font-bold bg-[#FFF8EE]"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        if (!annTitle.trim()) return;
                        await authFetch('/api/admin/announcements', {
                          method: 'POST',
                          body: JSON.stringify({ kind: 'general', title: annTitle, message: annMsg, ttlHours: 48 }),
                        });
                        setAnnTitle('');
                        setAnnMsg('');
                        void loadTabData();
                      }}
                      className="px-4 py-2 rounded-xl bg-[#FF4D7D] text-white text-xs font-extrabold game-btn cursor-pointer"
                    >
                      Publish Banner
                    </button>

                    <div className="space-y-1.5 pt-2">
                      {announcements.map((a) => (
                        <div key={a.id} className="rounded-xl bg-[#FFF8EE] px-3 py-2 flex justify-between items-center text-xs font-bold">
                          <span>
                            <strong>{a.title}</strong>: {a.message}
                          </span>
                          <button
                            type="button"
                            onClick={async () => {
                              await authFetch(`/api/admin/announcements/${a.id}`, { method: 'DELETE' });
                              void loadTabData();
                            }}
                            className="text-[#E11D48] font-extrabold cursor-pointer"
                          >
                            Delete
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {tab === 'backups' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await authFetch('/api/admin/backups', {
                          method: 'POST',
                          body: JSON.stringify({ note: 'admin_console' }),
                        });
                        if (res.ok) setStatusMsg('Created verified backup snapshot.');
                        void loadTabData();
                      }}
                      className="px-4 py-2 rounded-xl bg-[#159A73] text-white text-xs font-extrabold game-btn flex items-center gap-1.5 cursor-pointer"
                    >
                      <Archive className="w-4 h-4" /> Create Backup Now
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await authFetch('/api/admin/integrity/repair', { method: 'POST' });
                        if (res.ok) {
                          const data = await res.json();
                          setIntegrity(data.report);
                          setStatusMsg(`Integrity repair checked & fixed ${data.repairedCount} profile(s).`);
                        }
                      }}
                      className="px-4 py-2 rounded-xl bg-[#FFF3B0] text-[#3B2322] text-xs font-extrabold game-btn flex items-center gap-1.5 cursor-pointer"
                    >
                      <Wrench className="w-4 h-4" /> Run Repair Tool
                    </button>
                  </div>

                  {integrity && (
                    <div className="rounded-2xl bg-white game-card p-4 text-xs font-bold">
                      Integrity Status: <strong>{integrity.healthyProfiles}/{integrity.totalProfiles}</strong> healthy profiles ({integrity.issues.length} issue(s))
                    </div>
                  )}

                  <div className="space-y-2">
                    {backups.map((b) => (
                      <div
                        key={b.id}
                        className="rounded-2xl bg-white border-2 border-[#E5CFC2] p-3 flex flex-wrap items-center justify-between gap-2 text-xs font-bold"
                      >
                        <div>
                          <p className="font-extrabold">
                            {b.id} ({b.profileCount} profiles · {Math.round(b.sizeBytes / 1024)} KB)
                          </p>
                          <p className="text-[11px] font-mono-tabular text-[#765855]">
                            SHA256: {b.sha256.slice(0, 16)}... · Encrypted: {b.encrypted ? 'AES-256-GCM' : 'No'}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await authFetch(`/api/admin/backups/${b.id}/validate`, { method: 'POST' });
                              const d = await res.json();
                              setStatusMsg(d.valid ? `Backup ${b.id} checksum VALID` : `Invalid: ${d.error}`);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-[#EAE0FF] text-[#4C1D95] font-extrabold cursor-pointer"
                          >
                            Validate
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await authFetch(`/api/admin/backups/${b.id}/restore`, { method: 'POST' });
                              const d = await res.json();
                              setStatusMsg(
                                res.ok
                                  ? `Restored ${d.restoredProfilesCount} profiles (safety snapshot: ${d.safetyBackup.id})`
                                  : d.message
                              );
                            }}
                            className="px-3 py-1.5 rounded-lg bg-[#FFD6E0] text-[#9F1239] font-extrabold cursor-pointer"
                          >
                            Restore
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {tab === 'qa' && (
                <div className="space-y-4">
                  <div className="rounded-2xl bg-white game-card p-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-display font-extrabold text-sm flex items-center gap-1.5">
                        <FlaskConical className="w-4 h-4 text-[#7C4DFF]" /> Automated QA &amp; Multi-Room Load Lab
                      </h3>
                      <p className="text-xs font-bold text-[#765855]">
                        Runs strictly against isolated in-memory stores—never mutates live profiles.
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await authFetch('/api/admin/qa/run', {
                            method: 'POST',
                            body: JSON.stringify({ includeLoadTest: false }),
                          });
                          const d = await res.json();
                          if (res.ok) setQaReport(d.report);
                          else setStatusMsg(d.message);
                        }}
                        className="px-3.5 py-2 rounded-xl bg-[#7C4DFF] text-white text-xs font-extrabold game-btn cursor-pointer"
                      >
                        Run Functional QA
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await authFetch('/api/admin/qa/run', {
                            method: 'POST',
                            body: JSON.stringify({ includeLoadTest: true, scaleRooms: 20 }),
                          });
                          const d = await res.json();
                          if (res.ok) setQaReport(d.report);
                          else setStatusMsg(d.message);
                        }}
                        className="px-3.5 py-2 rounded-xl bg-[#FF4D7D] text-white text-xs font-extrabold game-btn cursor-pointer"
                      >
                        Run QA + 20-Room Load
                      </button>
                    </div>
                  </div>

                  {qaReport && (
                    <div className="space-y-2">
                      <p className="text-xs font-extrabold">
                        QA Run {qaReport.runId}: {qaReport.passedCount}/{qaReport.totalCount} Passed
                      </p>
                      {qaReport.cases.map((c) => (
                        <div
                          key={c.id}
                          className={`rounded-xl border-2 p-3 text-xs ${
                            c.passed ? 'bg-[#F3FCF8] border-[#159A73]' : 'bg-[#FFE3E6] border-[#E11D48]'
                          }`}
                        >
                          <div className="flex justify-between font-extrabold">
                            <span className="flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" /> {c.name}
                            </span>
                            <span className="font-mono-tabular">{c.durationMs}ms</span>
                          </div>
                          <p className="text-[#5D3F3D] mt-1">{c.actual}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
