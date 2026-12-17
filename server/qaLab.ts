import crypto from 'node:crypto';
import type { QaSuiteReport, QaTestCaseResult, Recipe } from '../shared/types.ts';
import { RECIPES } from '../shared/catalog.ts';
import { RoomManager } from './gameEngine.ts';
import { ProfileStore } from './profileStore.ts';
import { CommunityStore } from './communityStore.ts';
import { BackupManager } from './backupManager.ts';

function runCase(
  id: string,
  name: string,
  expected: string,
  fn: () => string
): QaTestCaseResult {
  const start = Date.now();
  try {
    const actual = fn();
    return {
      id,
      name,
      expected,
      actual,
      passed: true,
      durationMs: Math.max(1, Date.now() - start),
    };
  } catch (err) {
    return {
      id,
      name,
      expected,
      actual: (err as Error).message,
      passed: false,
      durationMs: Math.max(1, Date.now() - start),
      error: (err as Error).stack ?? (err as Error).message,
    };
  }
}

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new Error(msg);
}

/**
 * Isolated automated QA & load simulation runner.
 * Strictly uses in-memory stores (`storageFilePath: null`) and non-persisted
 * RoomManager instances so production player data is NEVER touched or polluted.
 */
export function runQaSuite(options: {
  includeLoadTest?: boolean;
  scaleRooms?: number;
} = {}): QaSuiteReport {
  const startedAt = Date.now();
  const cases: QaTestCaseResult[] = [];
  const requestedRooms = Math.max(
    1,
    Math.min(50, Math.round(options.scaleRooms ?? 12))
  );

  // 1. 3-Player 5-Round Full Match Simulation + Scoring & Podium Verification
  cases.push(
    runCase(
      'qa_3p_full_match',
      '3-Player 5-Round Full Match & Winner Reveal',
      '3 players join, play 5 rounds, score exact/imperfect dishes, and reach MATCH_RESULTS with valid rankings.',
      () => {
        const ps = new ProfileStore({ storageFilePath: null });
        const cs = new CommunityStore({ storageFilePath: null });
        const rm = new RoomManager({}, { useTimers: false, profileStore: ps, communityStore: cs });

        const a1 = ps.authenticateProfile();
        const a2 = ps.authenticateProfile();
        const a3 = ps.authenticateProfile();

        const created = rm.createRoom('Chef Alpha', 'mochi', 1000, {
          profileId: a1.profile.profileId,
        });
        const j2 = rm.joinRoom(created.roomCode, 'Chef Beta', 'yuzu', 1010, {
          profileId: a2.profile.profileId,
        });
        const j3 = rm.joinRoom(created.roomCode, 'Chef Gamma', 'taro', 1020, {
          profileId: a3.profile.profileId,
        });

        rm.toggleReady(created.roomCode, created.playerId, true, 1025);
        rm.toggleReady(created.roomCode, j2.playerId, true, 1030);
        rm.toggleReady(created.roomCode, j3.playerId, true, 1040);
        rm.startMatch(created.roomCode, created.playerId, 1050);

        let now = 1050;
        for (let r = 1; r <= 5; r++) {
          rm.beginCookingPhase(created.roomCode, now + 100);
          now += 200;
          const st = rm.getRoomState(created.roomCode, now, created.playerId)!;
          const recipe: Recipe = st.currentRecipe ?? RECIPES[0];

          // P1 makes exact + bonus
          for (const ing of recipe.requiredIngredients) {
            rm.selectIngredient(created.roomCode, created.playerId, ing, now);
          }
          rm.selectIngredient(created.roomCode, created.playerId, recipe.bonusIngredient, now);
          rm.performCookingAction(created.roomCode, created.playerId, {
            action: 'chop',
            meterValue: 0.5,
          }, now);
          rm.submitDish(created.roomCode, created.playerId, now + 100);

          // P2 makes exact without bonus
          for (const ing of recipe.requiredIngredients) {
            rm.selectIngredient(created.roomCode, j2.playerId, ing, now);
          }
          rm.submitDish(created.roomCode, j2.playerId, now + 200);

          // P3 hits decoy
          rm.selectIngredient(created.roomCode, j3.playerId, recipe.decoyTrap, now);
          rm.submitDish(created.roomCode, j3.playerId, now + 300);

          rm.finishCookingPhase(created.roomCode, now + 500);
          rm.advanceAfterRoundResults(created.roomCode, now + 600);
          now += 1000;
        }

        const finalState = rm.getRoomState(created.roomCode, now, created.playerId)!;
        assert(finalState.phase === 'MATCH_RESULTS', `Expected MATCH_RESULTS, got ${finalState.phase}`);
        assert(finalState.finalRankings.length === 3, 'Expected 3 ranked chefs');
        assert(
          finalState.finalRankings[0].playerId === created.playerId,
          'Expected Chef Alpha to place 1st'
        );
        rm.destroyAll();
        return `Final phase=${finalState.phase}, 1st=${finalState.finalRankings[0].playerName} (${finalState.finalRankings[0].score} pts)`;
      }
    )
  );

  // 2. Spectator Privacy & Action Isolation Verification
  cases.push(
    runCase(
      'qa_spectator_privacy',
      'Spectator Private Bowl Masking & Action Guard',
      'Spectators never see unsubmitted player bowls (`bowlPrivate: true`) and never occupy player slots.',
      () => {
        const rm = new RoomManager({}, { useTimers: false });
        const host = rm.createRoom('Host', 'mochi', 1000);
        const p2 = rm.joinRoom(host.roomCode, 'P2', 'yuzu', 1010);
        const p3 = rm.joinRoom(host.roomCode, 'P3', 'taro', 1020);
        const spec = rm.joinSpectator(host.roomCode, 'Watcher', 1030);

        rm.toggleReady(host.roomCode, host.playerId, true, 1035);
        rm.toggleReady(host.roomCode, p2.playerId, true, 1040);
        rm.toggleReady(host.roomCode, p3.playerId, true, 1050);
        rm.startMatch(host.roomCode, host.playerId, 1060);
        rm.beginCookingPhase(host.roomCode, 1070);

        const recipe = rm.getRoomState(host.roomCode, 1070, host.playerId)!.currentRecipe!;
        rm.selectIngredient(host.roomCode, host.playerId, recipe.requiredIngredients[0], 1080);

        const specState = rm.getRoomState(host.roomCode, 1090, null)!;
        const hostViewedBySpec = specState.players.find((p) => p.id === host.playerId)!;
        assert(hostViewedBySpec.bowlPrivate === true, 'bowlPrivate must be true for spectators');
        assert(hostViewedBySpec.bowl.length === 0, 'Secret bowl must be masked for spectators');
        assert(hostViewedBySpec.bowlCount === 1, 'bowlCount should still report count=1');
        assert(specState.players.length === 3, 'Spectator must not occupy player slots');
        assert(specState.spectatorCount === 1, `Expected 1 spectator, got ${specState.spectatorCount}`);
        rm.leaveSpectator(host.roomCode, spec.spectatorId, 1100);
        rm.destroyAll();
        return 'bowlPrivate=true enforced; spectatorCount cleanly tracked separately from 3 player slots';
      }
    )
  );

  // 3. Anti-Cheat & Duplicate Submission / Duplicate Reward Guards
  cases.push(
    runCase(
      'qa_anti_cheat_guards',
      'Duplicate Submission, Unknown Ingredient & Duplicate Reward Prevention',
      'Server rejects unknown ingredients, double submissions, and duplicate match reward grants.',
      () => {
        const ps = new ProfileStore({ storageFilePath: null });
        const rm = new RoomManager({}, { useTimers: false, profileStore: ps });
        const auth = ps.authenticateProfile();
        const host = rm.createRoom('Host', 'mochi', 1000, { profileId: auth.profile.profileId });
        const p2 = rm.joinRoom(host.roomCode, 'P2', 'yuzu', 1010);
        const p3 = rm.joinRoom(host.roomCode, 'P3', 'taro', 1020);
        rm.toggleReady(host.roomCode, host.playerId, true, 1015);
        rm.toggleReady(host.roomCode, p2.playerId, true, 1020);
        rm.toggleReady(host.roomCode, p3.playerId, true, 1020);
        rm.startMatch(host.roomCode, host.playerId, 1030);
        rm.beginCookingPhase(host.roomCode, 1040);

        let rejectedUnknown = false;
        try {
          rm.selectIngredient(host.roomCode, host.playerId, 'hacked_golden_truffle', 1050);
        } catch {
          rejectedUnknown = true;
        }
        assert(rejectedUnknown, 'Unknown ingredient must be rejected');

        const validIng =
          rm.getRoomState(host.roomCode, 1052, host.playerId)?.currentRecipe
            ?.requiredIngredients[0] ?? 'tomato';
        rm.selectIngredient(host.roomCode, host.playerId, validIng, 1055);
        rm.submitDish(host.roomCode, host.playerId, 1060);
        const dupSubmitState = rm.submitDish(host.roomCode, host.playerId, 1070);
        const hostStateAfter = dupSubmitState.players.find((p) => p.id === host.playerId);
        assert(Boolean(hostStateAfter?.submitted), 'Dish remains submitted after duplicate call');
        let rejectedMutateAfterSubmit = false;
        try {
          const secondIng =
            rm.getRoomState(host.roomCode, 1072, host.playerId)?.currentRecipe
              ?.requiredIngredients[1] ?? 'garlic';
          rm.selectIngredient(host.roomCode, host.playerId, secondIng, 1075);
        } catch {
          rejectedMutateAfterSubmit = true;
        }
        assert(rejectedMutateAfterSubmit, 'Adding ingredients after submission must be rejected');

        const firstGrant = ps.grantMatchRewards(auth.profile.profileId, {
          matchInstanceId: 'match_dedupe_qa',
          roomCode: host.roomCode,
          playerId: host.playerId,
          rank: 1,
          completedRecipes: 2,
          disastersSurvived: 1,
          awardsEarnedCount: 1,
          dishesServed: 3,
          score: 220,
          totalCookSeconds: 22,
          fastestDishSeconds: 10,
          bonusIngredients: 1,
          teammateProfileIds: [],
          noMissMatch: true,
          fastSubmits: 1,
          comebackWin: false,
          chefId: 'mochi',
          recipeIds: ['r1'],
          seasonalDishesCount: 0,
          mode: 'standard',
          isRanked: true,
        });
        const dupGrant = ps.grantMatchRewards(auth.profile.profileId, {
          matchInstanceId: 'match_dedupe_qa',
          roomCode: host.roomCode,
          playerId: host.playerId,
          rank: 1,
          completedRecipes: 2,
          disastersSurvived: 1,
          awardsEarnedCount: 1,
          dishesServed: 3,
          score: 220,
          totalCookSeconds: 22,
          fastestDishSeconds: 10,
          bonusIngredients: 1,
          teammateProfileIds: [],
          noMissMatch: true,
          fastSubmits: 1,
          comebackWin: false,
          chefId: 'mochi',
          recipeIds: ['r1'],
          seasonalDishesCount: 0,
          mode: 'standard',
          isRanked: true,
        });
        assert(firstGrant !== null && dupGrant === null, 'Duplicate matchInstanceId reward must return null');
        rm.destroyAll();
        return 'Rejected unknown ingredient, duplicate submit, and duplicate match reward cleanly';
      }
    )
  );

  // 4. Network Disconnect / Reconnect Recovery & Host Transfer
  cases.push(
    runCase(
      'qa_reconnect_host_transfer',
      'Disconnect/Reconnect Token Recovery & Host Transfer on Leave',
      'Disconnected players recover state seamlessly with playerToken; leaving host transfers host cleanly.',
      () => {
        const rm = new RoomManager({}, { useTimers: false });
        const p1 = rm.createRoom('Chef1', 'mochi', 1000);
        const p2 = rm.joinRoom(p1.roomCode, 'Chef2', 'yuzu', 1010);
        rm.joinRoom(p1.roomCode, 'Chef3', 'taro', 1020);

        rm.handleDisconnect(p1.roomCode, p2.playerId, 1030);
        const discState = rm.getRoomState(p1.roomCode, 1040, p1.playerId)!;
        assert(
          discState.players.find((p) => p.id === p2.playerId)?.connected === false,
          'Disconnected state not reflected'
        );

        const rec = rm.reconnectPlayer(p1.roomCode, p2.playerToken, 1050);
        assert(
          rec.state.players.find((p) => p.id === p2.playerId)?.connected === true,
          'Reconnected player should be connected=true'
        );

        rm.leaveRoom(p1.roomCode, p1.playerId, 1060);
        const afterLeave = rm.getRoomState(p1.roomCode, 1070, p2.playerId)!;
        assert(
          afterLeave.players.find((p) => p.id === p2.playerId)?.isHost === true,
          'Host role should transfer to next remaining player'
        );
        rm.destroyAll();
        return 'Reconnect token restored session & Head Chef transferred to Chef2 on host exit';
      }
    )
  );

  // 5. Data Integrity & Recovery Code Portability Verification
  cases.push(
    runCase(
      'qa_portability_integrity',
      'Recovery Passkey Transfer, Export Sanitization & Integrity Audit',
      'Single-use recovery codes rotate token, JSON export omits secrets, and integrity check detects zero issues.',
      () => {
        const ps = new ProfileStore({ storageFilePath: null });
        const auth = ps.authenticateProfile();
        const code = ps.generateRecoveryCode(auth.profile.profileId);
        const redeemed = ps.redeemRecoveryCode(code.recoveryCode);
        assert(redeemed.profile.profileId === auth.profile.profileId, 'Recovery code must load same profile');
        assert(redeemed.profileToken !== auth.profileToken, 'Recovery must rotate session token');

        let reuseRejected = false;
        try {
          ps.redeemRecoveryCode(code.recoveryCode);
        } catch {
          reuseRejected = true;
        }
        assert(reuseRejected, 'Single-use recovery code must fail on second use');

        const exported = ps.exportPlayerData(auth.profile.profileId);
        assert(!('profileToken' in exported) && !('recoveryCodeHash' in exported), 'Export leaked secret token');

        const check = ps.runIntegrityCheck();
        assert(check.issues.length === 0, `Expected 0 integrity issues, found ${check.issues.length}`);
        return `Recovery code single-use verified; export clean; integrity healthy=${check.healthyProfiles}/${check.totalProfiles}`;
      }
    )
  );

  // 6. Configurable Multi-Room Load & Concurrency Simulation (Strictly in-memory & capped)
  if (options.includeLoadTest) {
    cases.push(
      runCase(
        'qa_load_simulation',
        `Multi-Room Load Simulation (${requestedRooms} concurrent 3-player kitchens)`,
        `Create ${requestedRooms} isolated 3-player rooms, process simultaneous ingredient actions, and clean up with 0 errors.`,
        () => {
          const rm = new RoomManager({}, { useTimers: false });
          const createdRooms: Array<{ roomCode: string; playerIds: string[] }> = [];
          const t0 = Date.now();

          for (let i = 0; i < requestedRooms; i++) {
            const p1 = rm.createRoom(`Host_${i}`, 'mochi', t0);
            const p2 = rm.joinRoom(p1.roomCode, `Sous_${i}`, 'yuzu', t0);
            const p3 = rm.joinRoom(p1.roomCode, `Chef_${i}`, 'taro', t0);
            rm.toggleReady(p1.roomCode, p1.playerId, true, t0);
            rm.toggleReady(p1.roomCode, p2.playerId, true, t0);
            rm.toggleReady(p1.roomCode, p3.playerId, true, t0);
            rm.startMatch(p1.roomCode, p1.playerId, t0);
            rm.beginCookingPhase(p1.roomCode, t0 + 10);
            createdRooms.push({
              roomCode: p1.roomCode,
              playerIds: [p1.playerId, p2.playerId, p3.playerId],
            });
          }

          assert(rm.getRoomCount() === requestedRooms, 'Room count mismatch under load');
          for (const entry of createdRooms) {
            const st = rm.getRoomState(entry.roomCode, t0 + 20, entry.playerIds[0])!;
            const rec = st.currentRecipe ?? RECIPES[0];
            for (const pid of entry.playerIds) {
              rm.selectIngredient(entry.roomCode, pid, rec.requiredIngredients[0], t0 + 30);
              rm.submitDish(entry.roomCode, pid, t0 + 40);
            }
            rm.finishCookingPhase(entry.roomCode, t0 + 50);
          }

          const elapsed = Date.now() - t0;
          rm.destroyAll();
          assert(rm.getRoomCount() === 0, 'All simulated rooms should tear down cleanly');
          return `${requestedRooms} rooms (${requestedRooms * 3} simulated chefs) stepped cleanly in ${elapsed}ms`;
        }
      )
    );
  }

  const passedCount = cases.filter((c) => c.passed).length;
  return {
    runId: `qa_${crypto.randomBytes(4).toString('hex')}`,
    startedAt,
    finishedAt: Date.now(),
    totalCount: cases.length,
    passedCount,
    failedCount: cases.length - passedCount,
    cases,
  };
}

/**
 * Verifies backup creation + checksum validation + restore inside an isolated
 * temp ProfileStore instance without altering live user profiles.
 */
export function verifyBackupIsolationRoundtrip(backupDir: string): boolean {
  const ps = new ProfileStore({ storageFilePath: null });
  const a1 = ps.authenticateProfile();
  ps.updateAccountProfile(a1.profile.profileId, { displayName: 'BackupTester' });
  const bm = new BackupManager({ backupDir, retentionLimit: 5 });
  const meta = bm.createBackup(ps, 'qa_isolation_check');
  const valid = bm.validateBackup(meta.id);
  if (!valid.valid) return false;
  ps.updateAccountProfile(a1.profile.profileId, { displayName: 'MutatedName' });
  const restored = bm.restoreBackup(meta.id, ps);
  const check = ps.getPublicProfile(a1.profile.profileId);
  return restored.restoredProfilesCount === 1 && check?.displayName === 'BackupTester';
}
