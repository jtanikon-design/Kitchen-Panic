import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { BackupMetadata } from '../shared/types.ts';
import type { ProfileStore, StoredProfileRecord } from './profileStore.ts';

interface EncryptedEnvelope {
  encrypted: true;
  iv: string;
  tag: string;
  ciphertext: string;
}

interface BackupPayload {
  service: 'kitchen-panic';
  version: 2;
  createdAt: number;
  note: string;
  profileCount: number;
  profiles: Record<string, StoredProfileRecord>;
}

interface StoredBackupFile {
  meta: BackupMetadata;
  data: BackupPayload | EncryptedEnvelope;
}

function deriveAesKey(secret: string): Buffer {
  return crypto.createHash('sha256').update(secret).digest();
}

export class BackupManager {
  private backupDir: string;
  private encryptionKey: string | null;
  private retentionLimit: number;
  private timer: ReturnType<typeof setInterval> | null = null;
  private lastBackupAt: number | null = null;
  private nextScheduledBackupAt: number | null = null;
  private lastError: string | null = null;

  constructor(options: {
    backupDir?: string;
    encryptionKey?: string | null;
    retentionLimit?: number;
  } = {}) {
    this.backupDir =
      options.backupDir ?? path.join(process.cwd(), '.kitchen-panic-backups');
    this.encryptionKey =
      options.encryptionKey && options.encryptionKey.trim().length > 0
        ? options.encryptionKey.trim()
        : null;
    this.retentionLimit = Math.max(3, options.retentionLimit ?? 15);
  }

  public startScheduledBackups(
    profileStore: ProfileStore,
    intervalMs: number
  ): void {
    if (this.timer) clearInterval(this.timer);
    if (!Number.isFinite(intervalMs) || intervalMs <= 0) return;
    this.nextScheduledBackupAt = Date.now() + intervalMs;
    this.timer = setInterval(() => {
      try {
        this.createBackup(profileStore, 'scheduled');
        this.nextScheduledBackupAt = Date.now() + intervalMs;
      } catch (err) {
        this.lastError = (err as Error).message;
      }
    }, intervalMs);
  }

  public stopScheduledBackups(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    this.nextScheduledBackupAt = null;
  }

  public getStatus(): {
    backupDir: string;
    encryptedAtRest: boolean;
    lastBackupAt: number | null;
    nextScheduledBackupAt: number | null;
    lastError: string | null;
    backupCount: number;
  } {
    return {
      backupDir: this.backupDir,
      encryptedAtRest: Boolean(this.encryptionKey),
      lastBackupAt: this.lastBackupAt,
      nextScheduledBackupAt: this.nextScheduledBackupAt,
      lastError: this.lastError,
      backupCount: this.listBackups().length,
    };
  }

  public createBackup(
    profileStore: ProfileStore,
    note = 'manual',
    now: number = Date.now()
  ): BackupMetadata {
    fs.mkdirSync(this.backupDir, { recursive: true });
    const snapshot = profileStore.getAllProfileRecordsSnapshot();
    const profilesCount = Object.keys(snapshot).length;

    const payload: BackupPayload = {
      service: 'kitchen-panic',
      version: 2,
      createdAt: now,
      note,
      profileCount: profilesCount,
      profiles: snapshot,
    };

    const plaintext = JSON.stringify(payload);
    const sha256 = crypto.createHash('sha256').update(plaintext).digest('hex');

    let storedData: BackupPayload | EncryptedEnvelope = payload;
    let encrypted = false;

    if (this.encryptionKey) {
      const iv = crypto.randomBytes(12);
      const cipher = crypto.createCipheriv(
        'aes-256-gcm',
        deriveAesKey(this.encryptionKey),
        iv
      );
      const encryptedBuf = Buffer.concat([
        cipher.update(plaintext, 'utf8'),
        cipher.final(),
      ]);
      const tag = cipher.getAuthTag();
      storedData = {
        encrypted: true,
        iv: iv.toString('hex'),
        tag: tag.toString('hex'),
        ciphertext: encryptedBuf.toString('base64'),
      };
      encrypted = true;
    }

    const id = `bk_${now}_${crypto.randomBytes(3).toString('hex')}`;
    const filename = `${id}.kpbackup.json`;
    const fullPath = path.join(this.backupDir, filename);

    const partialMeta: BackupMetadata = {
      id,
      filename,
      createdAt: now,
      sizeBytes: 0,
      profileCount: profilesCount,
      encrypted,
      sha256,
      note,
    };

    const fileContent = JSON.stringify({ meta: partialMeta, data: storedData }, null, 2);
    partialMeta.sizeBytes = Buffer.byteLength(fileContent, 'utf8');

    const finalContent = JSON.stringify({ meta: partialMeta, data: storedData }, null, 2);
    const tmpPath = `${fullPath}.${process.pid}.tmp`;
    fs.writeFileSync(tmpPath, finalContent, 'utf8');
    fs.renameSync(tmpPath, fullPath);

    this.lastBackupAt = now;
    this.lastError = null;
    this.pruneOldBackups();
    return partialMeta;
  }

  private pruneOldBackups(): void {
    const all = this.listBackups();
    if (all.length <= this.retentionLimit) return;
    const toRemove = all.slice(this.retentionLimit);
    for (const meta of toRemove) {
      try {
        fs.unlinkSync(path.join(this.backupDir, meta.filename));
      } catch {
        // Ignore cleanup failure
      }
    }
  }

  public listBackups(): BackupMetadata[] {
    if (!fs.existsSync(this.backupDir)) return [];
    const files = fs
      .readdirSync(this.backupDir)
      .filter((f) => f.endsWith('.kpbackup.json'));

    const list: BackupMetadata[] = [];
    for (const file of files) {
      try {
        const raw = fs.readFileSync(path.join(this.backupDir, file), 'utf8');
        const parsed = JSON.parse(raw) as StoredBackupFile;
        if (parsed && parsed.meta && parsed.meta.id) {
          list.push(parsed.meta);
        }
      } catch {
        // Skip unreadable corrupt backup entry in listing
      }
    }
    return list.sort((a, b) => b.createdAt - a.createdAt);
  }

  public validateBackup(backupId: string): {
    valid: boolean;
    meta?: BackupMetadata;
    profileCount?: number;
    error?: string;
  } {
    const resolved = this.readAndVerifyBackup(backupId);
    if ('error' in resolved) {
      return { valid: false, error: resolved.error };
    }
    return {
      valid: true,
      meta: resolved.meta,
      profileCount: resolved.payload.profileCount,
    };
  }

  private readAndVerifyBackup(
    backupId: string
  ):
    | { meta: BackupMetadata; payload: BackupPayload }
    | { error: string } {
    const safeId = path.basename(backupId).replace(/[^A-Za-z0-9_-]/g, '');
    if (!safeId) return { error: 'Invalid backup ID.' };
    const fullPath = path.join(this.backupDir, `${safeId}.kpbackup.json`);
    if (!fs.existsSync(fullPath)) {
      return { error: 'Backup file not found.' };
    }

    try {
      const raw = fs.readFileSync(fullPath, 'utf8');
      const parsed = JSON.parse(raw) as StoredBackupFile;
      if (!parsed || !parsed.meta || !parsed.data) {
        return { error: 'Corrupt backup structure.' };
      }

      let payload: BackupPayload;
      if ('encrypted' in parsed.data && parsed.data.encrypted) {
        if (!this.encryptionKey) {
          return { error: 'Backup is encrypted; BACKUP_ENCRYPTION_KEY is required to decrypt.' };
        }
        const env = parsed.data;
        const decipher = crypto.createDecipheriv(
          'aes-256-gcm',
          deriveAesKey(this.encryptionKey),
          Buffer.from(env.iv, 'hex')
        );
        decipher.setAuthTag(Buffer.from(env.tag, 'hex'));
        const decrypted = Buffer.concat([
          decipher.update(Buffer.from(env.ciphertext, 'base64')),
          decipher.final(),
        ]).toString('utf8');
        payload = JSON.parse(decrypted) as BackupPayload;
      } else {
        payload = parsed.data as BackupPayload;
      }

      const computedHash = crypto
        .createHash('sha256')
        .update(JSON.stringify(payload))
        .digest('hex');

      if (computedHash !== parsed.meta.sha256) {
        return { error: 'Backup SHA-256 checksum mismatch! File may be tampered or corrupted.' };
      }
      if (payload.service !== 'kitchen-panic' || typeof payload.profiles !== 'object') {
        return { error: 'Invalid Kitchen Panic backup payload.' };
      }

      return { meta: parsed.meta, payload };
    } catch (err) {
      return { error: `Failed to validate backup: ${(err as Error).message}` };
    }
  }

  /**
   * Restores profiles after validating integrity AND taking an automatic
   * pre-restore safety backup so current data is never irreversibly lost.
   */
  public restoreBackup(
    backupId: string,
    profileStore: ProfileStore,
    now: number = Date.now()
  ): {
    restoredProfilesCount: number;
    safetyBackup: BackupMetadata;
    restoredFrom: BackupMetadata;
  } {
    const verified = this.readAndVerifyBackup(backupId);
    if ('error' in verified) {
      throw Object.assign(new Error(verified.error), { code: 'BACKUP_INVALID' });
    }

    const safetyBackup = this.createBackup(profileStore, `pre_restore_safety_${backupId}`, now);
    const restoredCount = profileStore.replaceAllProfileRecords(verified.payload.profiles);

    return {
      restoredProfilesCount: restoredCount,
      safetyBackup,
      restoredFrom: verified.meta,
    };
  }
}
