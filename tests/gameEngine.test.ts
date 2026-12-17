import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { WebSocket } from 'ws';
import {
  ALL_RECIPES,
  CHEF_EMOTES,
  COSMETIC_ITEMS,
  DAILY_LOGIN_COINS,
  DEFAULT_EQUIPPED_COSMETICS,
  EMOTE_COOLDOWN_MS,
  INGREDIENT_MAP,
  KITCHEN_DISASTERS,
  LOBBY_CHAT_COOLDOWN_MS,
  LOBBY_CHAT_PRESETS,
  RECIPE_CATEGORIES,
  RECIPES,
  TOTAL_ROUNDS,
  resolveActiveSeasonalEvent,
} from '../shared/catalog.ts';
import type { CustomRulePreset, ServerMessage } from '../shared/types.ts';
import { BackupManager } from '../server/backupManager.ts';
import { CommunityStore } from '../server/communityStore.ts';
import { RoomManager } from '../server/gameEngine.ts';
import { ProfileStore } from '../server/profileStore.ts';
import { runQaSuite } from '../server/qaLab.ts';
import { createKitchenPanicServer } from '../server/wsServer.ts';
import {
  EventSoundDeduper,
  computeEffectiveGains,
  normalizeSoundSettings,
  resolveDesiredMusicTrack,
} from '../src/utils/audioPreferences.ts';

test('Catalog meets recipe, disaster, and ingredient integrity requirements', () => {
  assert.equal(RECIPES.length, 24, `Expected 24 recipes, got ${RECIPES.length}`);
  assert.equal(
    KITCHEN_DISASTERS.length,
    6,
    `Expected 6 disasters, got ${KITCHEN_DISASTERS.length}`
  );
  const expectedIds = [
    'STOVE_FIRE',
    'HUNGRY_PIGEON',
    'TOMATO_ATTACK',
    'BUTTER_SLIP',
    'BLENDER_EXPLOSION',
    'POWER_OUTAGE',
  ];
  assert.deepEqual(
    KITCHEN_DISASTERS.map((d) => d.id),
    expectedIds
  );

  for (const cat of RECIPE_CATEGORIES) {
    const count = RECIPES.filter((r) => r.category === cat).length;
    assert.equal(count, 4, `Expected 4 recipes in ${cat}, got ${count}`);
  }

  const cheesePizza = RECIPES.find((r) => r.id === 'cheese_pizza');
  assert.ok(cheesePizza);
  assert.deepEqual(cheesePizza.requiredIngredients, [
    'pizza_dough',
    'tomato_sauce',
    'mozzarella',
    'oregano',
  ]);

  const recipeIds = new Set<string>();
  for (const recipe of ALL_RECIPES) {
    assert.ok(!recipeIds.has(recipe.id), `Duplicate recipe id: ${recipe.id}`);
    recipeIds.add(recipe.id);
    assert.ok(recipe.requiredIngredients.length >= 4);
    for (const ingId of recipe.requiredIngredients) {
      assert.ok(INGREDIENT_MAP[ingId], `Missing required ingredient ${ingId} in ${recipe.id}`);
    }
    assert.ok(
      INGREDIENT_MAP[recipe.bonusIngredient],
      `Missing bonus ingredient ${recipe.bonusIngredient} in ${recipe.id}`
    );
    assert.ok(
      INGREDIENT_MAP[recipe.decoyTrap],
      `Missing decoy trap ${recipe.decoyTrap} in ${recipe.id}`
    );
  }
});

test('RoomManager enforces 3-player cap, chef uniqueness, and ready checks', () => {
  const manager = new RoomManager({}, { useTimers: false });
  const p1 = manager.createRoom('Alice', 'mochi', 1000);
  const p2 = manager.joinRoom(p1.roomCode, 'Bob', 'yuzu', 1001);
  const p3 = manager.joinRoom(p1.roomCode, 'Charlie', 'taro', 1002);

  // 4th player rejected
  assert.throws(
    () => manager.joinRoom(p1.roomCode, 'Daisy', 'peach', 1003),
    (err: { code?: string }) => err.code === 'ROOM_FULL'
  );

  // Chef uniqueness enforced on profile update
  assert.throws(
    () => manager.updateProfile(p1.roomCode, p2.playerId, { chefId: 'mochi' }),
    (err: { code?: string }) => err.code === 'CHEF_TAKEN'
  );

  // Cannot start until all 3 players are ready
  manager.toggleReady(p1.roomCode, p1.playerId, true);
  manager.toggleReady(p1.roomCode, p2.playerId, true);
  assert.throws(
    () => manager.startMatch(p1.roomCode, p1.playerId),
    (err: { code?: string }) => err.code === 'PLAYERS_NOT_READY'
  );

  // Non-host cannot start
  manager.toggleReady(p1.roomCode, p3.playerId, true);
  assert.throws(
    () => manager.startMatch(p1.roomCode, p2.playerId),
    (err: { code?: string }) => err.code === 'NOT_HOST'
  );

  const started = manager.startMatch(p1.roomCode, p1.playerId, 2000);
  assert.equal(started.phase, 'ROUND_REVEAL');
  assert.equal(started.roundNumber, 1);
  assert.equal(started.players.length, 3);
});

test('Full 5-round match computes accurate scores, disasters, awards, and rematch', () => {
  const manager = new RoomManager({}, { useTimers: false });
  const p1 = manager.createRoom('Chef One', 'mochi', 1000);
  const p2 = manager.joinRoom(p1.roomCode, 'Chef Two', 'yuzu', 1001);
  const p3 = manager.joinRoom(p1.roomCode, 'Chef Three', 'taro', 1002);

  manager.toggleReady(p1.roomCode, p1.playerId, true);
  manager.toggleReady(p1.roomCode, p2.playerId, true);
  manager.toggleReady(p1.roomCode, p3.playerId, true);
  manager.startMatch(p1.roomCode, p1.playerId, 2000);

  for (let round = 1; round <= TOTAL_ROUNDS; round++) {
    const t0 = 5000 + round * 60_000;
    manager.beginCookingPhase(p1.roomCode, t0);
    const state = manager.getRoomState(p1.roomCode, t0)!;
    assert.equal(state.phase, 'COOKING');
    assert.equal(state.roundNumber, round);

    const recipe = state.currentRecipe!;

    // P1 collects exact required + bonus
    for (const ingId of recipe.requiredIngredients) {
      manager.selectIngredient(p1.roomCode, p1.playerId, ingId, t0 + 1000);
    }
    manager.selectIngredient(p1.roomCode, p1.playerId, recipe.bonusIngredient, t0 + 1200);

    // P2 collects 1 required + decoy trap
    manager.selectIngredient(p1.roomCode, p2.playerId, recipe.requiredIngredients[0], t0 + 1500);
    manager.selectIngredient(p1.roomCode, p2.playerId, recipe.decoyTrap, t0 + 1700);

    // Trigger synchronized disaster mid-round
    const disaster = manager.triggerRoundDisaster(p1.roomCode, t0 + 10_000);
    assert.ok(disaster);

    // If Blender Explosion knocked something from P1, re-check P1's bowl and re-add if missing
    const afterDisaster = manager.getRoomState(p1.roomCode, t0 + 10_100)!;
    const p1State = afterDisaster.players.find((p) => p.id === p1.playerId)!;
    for (const ingId of recipe.requiredIngredients) {
      if (!p1State.bowl.includes(ingId)) {
        manager.selectIngredient(p1.roomCode, p1.playerId, ingId, t0 + 10_200);
      }
    }
    if (!p1State.bowl.includes(recipe.bonusIngredient)) {
      manager.selectIngredient(p1.roomCode, p1.playerId, recipe.bonusIngredient, t0 + 10_300);
    }

    // P1 clears disaster, P2 & P3 do not
    manager.clearDisaster(p1.roomCode, p1.playerId, t0 + 11_000);

    // P1 and P2 submit; P3 does not submit
    manager.submitDish(p1.roomCode, p1.playerId, t0 + 12_000);
    manager.submitDish(p1.roomCode, p2.playerId, t0 + 15_000);

    const summary = manager.finishCookingPhase(p1.roomCode, t0 + 30_000);
    const p1Round = summary.scores.find((s) => s.playerId === p1.playerId)!;
    const p2Round = summary.scores.find((s) => s.playerId === p2.playerId)!;
    const p3Round = summary.scores.find((s) => s.playerId === p3.playerId)!;

    assert.equal(p1Round.exactMatch, true);
    assert.equal(p1Round.bonusMatched, true);
    assert.equal(p1Round.disasterCleared, true);
    assert.equal(p1Round.dishVerdict, 'Michelin Miracle!');
    assert.ok(p1Round.roundPoints > p2Round.roundPoints);
    assert.equal(p3Round.roundPoints, 0);

    manager.advanceAfterRoundResults(p1.roomCode, t0 + 36_000);
  }

  const finalState = manager.getRoomState(p1.roomCode)!;
  assert.equal(finalState.phase, 'MATCH_RESULTS');
  assert.equal(finalState.roundHistory.length, 5);
  assert.equal(finalState.finalRankings.length, 3);
  assert.equal(finalState.finalRankings[0].playerId, p1.playerId);
  assert.equal(finalState.finalRankings[0].rank, 1);
  assert.equal(finalState.finalRankings[0].completedRecipes, 5);
  assert.equal(finalState.finalRankings[0].avgCookTimeSeconds, 12);
  assert.ok(finalState.awards.some((a) => a.id === 'master_chef' && a.winnerPlayerId === p1.playerId));
  assert.ok(finalState.awards.some((a) => a.id === 'speed_demon' && a.winnerPlayerId === p1.playerId));
  assert.ok(finalState.awards.some((a) => a.id === 'ingredient_collector' && a.winnerPlayerId === p1.playerId));
  assert.ok(finalState.awards.some((a) => a.id === 'disaster_magnet'));
  // No cooking station actions performed -> Food Artist must not be arbitrarily awarded
  assert.ok(!finalState.awards.some((a) => a.id === 'food_artist'));

  // Rematch requires all 3 votes
  manager.requestRematch(p1.roomCode, p1.playerId);
  manager.requestRematch(p1.roomCode, p2.playerId);
  assert.equal(manager.getRoomState(p1.roomCode)!.phase, 'MATCH_RESULTS');

  const rematched = manager.requestRematch(p1.roomCode, p3.playerId);
  assert.equal(rematched.phase, 'ROUND_REVEAL');
  assert.equal(rematched.roundNumber, 1);
  assert.equal(rematched.players.length, 3);
  assert.equal(rematched.roundHistory.length, 0);
  assert.equal(rematched.awards.length, 0);
  assert.equal(rematched.finalRankings.length, 0);
  assert.ok(rematched.players.every((p) => p.score === 0 && !p.submitted && !p.rematchReady));
});

test('Room isolation, reconnection tokens, and room cleanup work reliably', () => {
  const manager = new RoomManager({}, { useTimers: false });
  const roomA = manager.createRoom('HostA', 'mochi', 1000);
  const roomB = manager.createRoom('HostB', 'yuzu', 1000);

  assert.notEqual(roomA.roomCode, roomB.roomCode);
  assert.equal(manager.getRoomCount(), 2);

  // Disconnect and reconnect HostA
  manager.handleDisconnect(roomA.roomCode, roomA.playerId, 2000);
  assert.equal(manager.getRoomState(roomA.roomCode)!.players[0].connected, false);

  const reconnected = manager.reconnectPlayer(roomA.roomCode, roomA.playerToken, 5000);
  assert.equal(reconnected.playerId, roomA.playerId);
  assert.equal(reconnected.state.players[0].connected, true);

  // Cleanup removes rooms disconnected past 60s grace period
  manager.handleDisconnect(roomB.roomCode, roomB.playerId, 10_000);
  const removed = manager.cleanupExpiredRooms(75_000);
  assert.equal(removed, 1);
  assert.equal(manager.getRoomState(roomB.roomCode), null);
  assert.ok(manager.getRoomState(roomA.roomCode));
});

test('Server validates cooking actions, blocks duplicates, blocks invalid ingredients, and keeps unsubmitted bowls private', () => {
  const manager = new RoomManager({}, { useTimers: false });
  const p1 = manager.createRoom('Chef One', 'mochi', 1000);
  const p2 = manager.joinRoom(p1.roomCode, 'Chef Two', 'yuzu', 1001);
  const p3 = manager.joinRoom(p1.roomCode, 'Chef Three', 'taro', 1002);

  manager.toggleReady(p1.roomCode, p1.playerId, true);
  manager.toggleReady(p1.roomCode, p2.playerId, true);
  manager.toggleReady(p1.roomCode, p3.playerId, true);
  manager.startMatch(p1.roomCode, p1.playerId, 2000);
  manager.beginCookingPhase(p1.roomCode, 3000);

  const state = manager.getRoomState(p1.roomCode, 3000, p1.playerId)!;
  const req0 = state.currentRecipe!.requiredIngredients[0];

  // Reject invalid ingredient
  assert.throws(
    () => manager.selectIngredient(p1.roomCode, p1.playerId, 'unicorn_dust', 3100),
    (err: { code?: string }) => err.code === 'INVALID_INGREDIENT'
  );

  // Reject empty dish submit
  assert.throws(
    () => manager.submitDish(p1.roomCode, p1.playerId, 3150),
    (err: { code?: string }) => err.code === 'EMPTY_PLATE'
  );

  // Reject cooking action before collecting any ingredient
  assert.throws(
    () => manager.performCookingAction(p1.roomCode, p1.playerId, { action: 'chop', meterValue: 50 }, 3160),
    (err: { code?: string }) => err.code === 'NEED_INGREDIENTS'
  );

  // P1 selects a valid ingredient
  manager.selectIngredient(p1.roomCode, p1.playerId, req0, 3200);

  // P2 sees P1's bowlCount === 1, but P1's bowl ingredients remain private until P1 submits
  const p2ViewBeforeSubmit = manager.getRoomState(p1.roomCode, 3250, p2.playerId)!;
  const p1AsSeenByP2 = p2ViewBeforeSubmit.players.find((p) => p.id === p1.playerId)!;
  assert.equal(p1AsSeenByP2.bowlCount, 1);
  assert.equal(p1AsSeenByP2.bowlPrivate, true);
  assert.deepEqual(p1AsSeenByP2.bowl, []);

  // Perform valid cooking actions (chop, mix, fry, plate)
  manager.performCookingAction(p1.roomCode, p1.playerId, { action: 'chop', meterValue: 50 }, 3300);
  manager.performCookingAction(p1.roomCode, p1.playerId, { action: 'mix', fillLevel: 112 }, 3400); // Too much stirring!
  manager.performCookingAction(p1.roomCode, p1.playerId, { action: 'fry', meterValue: 70 }, 3500);
  manager.performCookingAction(p1.roomCode, p1.playerId, { action: 'plate', placedCount: 3 }, 3600);

  // Duplicate chop must be rejected and cannot earn extra points
  assert.throws(
    () => manager.performCookingAction(p1.roomCode, p1.playerId, { action: 'chop', meterValue: 50 }, 3650),
    (err: { code?: string }) => err.code === 'ACTION_ALREADY_DONE'
  );

  // P1 submits -> bowl becomes visible to P2
  manager.submitDish(p1.roomCode, p1.playerId, 3700);
  const p2ViewAfterSubmit = manager.getRoomState(p1.roomCode, 3750, p2.playerId)!;
  const p1AfterSubmit = p2ViewAfterSubmit.players.find((p) => p.id === p1.playerId)!;
  assert.equal(p1AfterSubmit.bowlPrivate, false);
  assert.deepEqual(p1AfterSubmit.bowl, [req0]);
  assert.equal(p1AfterSubmit.completedActions.length, 4);

  const summary = manager.finishCookingPhase(p1.roomCode, 33_000);
  const p1Score = summary.scores.find((s) => s.playerId === p1.playerId)!;
  // chop(15) + overmix(2) + fry(15) + plate(15) = 47
  assert.equal(p1Score.cookingBonus, 47);
});

test('All 6 interactive disasters validate outcomes, prevent duplicates, enforce fairness, and keep recipes completable', () => {
  const manager = new RoomManager({}, { useTimers: false });
  const p1 = manager.createRoom('Chef One', 'mochi', 1000);
  const p2 = manager.joinRoom(p1.roomCode, 'Chef Two', 'yuzu', 1001);
  const p3 = manager.joinRoom(p1.roomCode, 'Chef Three', 'taro', 1002);

  manager.toggleReady(p1.roomCode, p1.playerId, true);
  manager.toggleReady(p1.roomCode, p2.playerId, true);
  manager.toggleReady(p1.roomCode, p3.playerId, true);
  manager.startMatch(p1.roomCode, p1.playerId, 2000);

  const internalRooms = (manager as unknown as {
    rooms: Map<
      string,
      { roundDisasters: typeof KITCHEN_DISASTERS; lastItemTargetedPlayerId: string | null }
    >;
  }).rooms;
  const internalRoom = internalRooms.get(p1.roomCode)!;

  const setupRoundWithDisaster = (
    disasterId: (typeof KITCHEN_DISASTERS)[number]['id'],
    t0: number,
    itemsPerPlayer: number = 2,
    triggerOffsetMs: number = 5000
  ) => {
    const d = KITCHEN_DISASTERS.find((item) => item.id === disasterId)!;
    internalRoom.roundDisasters[0] = d;
    manager.beginCookingPhase(p1.roomCode, t0);
    const state = manager.getRoomState(p1.roomCode, t0, p1.playerId)!;
    const req = state.currentRecipe!.requiredIngredients;
    for (let i = 0; i < itemsPerPlayer; i++) {
      manager.selectIngredient(p1.roomCode, p1.playerId, req[i], t0 + 100 + i * 10);
      manager.selectIngredient(p1.roomCode, p2.playerId, req[i], t0 + 130 + i * 10);
      manager.selectIngredient(p1.roomCode, p3.playerId, req[i], t0 + 160 + i * 10);
    }
    manager.triggerRoundDisaster(p1.roomCode, t0 + triggerOffsetMs);
    return { req };
  };

  // All disasters must be short (<= 7s)
  for (const d of KITCHEN_DISASTERS) {
    assert.ok(d.durationMs <= 7_000, `${d.id} duration ${d.durationMs} exceeds 7000ms`);
  }

  // 1. STOVE_FIRE: 5 taps succeed (+25); 6th tap rejected; expiry penalizes -8
  setupRoundWithDisaster('STOVE_FIRE', 10_000);
  for (let i = 0; i < 5; i++) {
    manager.performDisasterAction(
      p1.roomCode,
      p1.playerId,
      { actionType: 'extinguish_tap' },
      15_100 + i * 50
    );
  }
  assert.throws(
    () =>
      manager.performDisasterAction(
        p1.roomCode,
        p1.playerId,
        { actionType: 'extinguish_tap' },
        15_500
      ),
    (err: { code?: string }) => err.code === 'DISASTER_ALREADY_RESOLVED'
  );
  manager.expireRoundDisaster(p1.roomCode, 22_500);
  const fireEnd = manager.getRoomState(p1.roomCode, 22_500)!;
  assert.equal(fireEnd.disasterEnded, true);
  assert.ok(fireEnd.disasterEndsAt! - fireEnd.disasterTriggeredAt! <= 7_000);
  assert.equal(fireEnd.players[0].disasterOutcome, 'survived');
  assert.equal(fireEnd.players[0].disasterDelta, 25);
  assert.equal(fireEnd.players[1].disasterOutcome, 'failed');
  assert.equal(fireEnd.players[1].disasterDelta, -8);
  assert.throws(
    () =>
      manager.performDisasterAction(
        p1.roomCode,
        p2.playerId,
        { actionType: 'extinguish_tap' },
        22_600
      ),
    (err: { code?: string }) => err.code === 'DISASTER_EXPIRED'
  );

  // 2. HUNGRY_PIGEON: targets at most 1 fair victim (bowl >= 2), avoids repeating same player, never steals sole item
  setupRoundWithDisaster('HUNGRY_PIGEON', 50_000, 1);
  const soleProtected = manager.getRoomState(p1.roomCode, 55_050)!;
  assert.ok(
    soleProtected.players.every((p) => p.bowlCount === 1 && p.disasterStolenIngredient === null),
    'Hungry Pigeon should not steal a player’s sole ingredient'
  );

  setupRoundWithDisaster('HUNGRY_PIGEON', 60_000, 2);
  const afterSteal = manager.getRoomState(p1.roomCode, 65_050)!;
  const victims = afterSteal.players.filter((p) => p.disasterStolenIngredient !== null);
  assert.equal(victims.length, 1, 'Hungry Pigeon should snatch from at most 1 player');
  const victim1 = victims[0];
  const nonVictim = afterSteal.players.find((p) => p.id !== victim1.id)!;
  assert.equal(victim1.bowlCount, 1);
  assert.equal(nonVictim.bowlCount, 2);

  // Victim catches pigeon -> ingredient rescued and bowl restored to 2 (+25)
  manager.performDisasterAction(
    p1.roomCode,
    victim1.id,
    { actionType: 'catch_pigeon', timingValue: 50 },
    65_500
  );
  // Non-victim misses -> reasonable -8 penalty
  manager.performDisasterAction(
    p1.roomCode,
    nonVictim.id,
    { actionType: 'catch_pigeon', timingValue: 5 },
    65_600
  );
  const pigeonRes = manager.getRoomState(p1.roomCode, 65_700)!;
  const victimAfter = pigeonRes.players.find((p) => p.id === victim1.id)!;
  const nonVictimAfter = pigeonRes.players.find((p) => p.id === nonVictim.id)!;
  assert.equal(victimAfter.bowl.length, 2);
  assert.equal(victimAfter.disasterOutcome, 'survived');
  assert.equal(victimAfter.disasterDelta, 25);
  assert.equal(nonVictimAfter.disasterOutcome, 'failed');
  assert.equal(nonVictimAfter.disasterDelta, -8);

  // Run HUNGRY_PIGEON again: fairness avoids targeting victim1 twice in a row
  setupRoundWithDisaster('HUNGRY_PIGEON', 75_000, 2);
  const afterSecondSteal = manager.getRoomState(p1.roomCode, 80_050)!;
  const victim2 = afterSecondSteal.players.find((p) => p.disasterStolenIngredient !== null)!;
  assert.ok(victim2);
  assert.notEqual(victim2.id, victim1.id, 'Fairness rotation must avoid repeatedly targeting one player');

  // 3. TOMATO_ATTACK: 0 hits = +25, 2 hits = -8, 5 hits capped at -12
  setupRoundWithDisaster('TOMATO_ATTACK', 100_000);
  manager.performDisasterAction(
    p1.roomCode,
    p1.playerId,
    { actionType: 'dodge_tomato', hits: 0 },
    106_000
  );
  manager.performDisasterAction(
    p1.roomCode,
    p2.playerId,
    { actionType: 'dodge_tomato', hits: 2 },
    106_100
  );
  manager.performDisasterAction(
    p1.roomCode,
    p3.playerId,
    { actionType: 'dodge_tomato', hits: 5 },
    106_200
  );
  const tomatoRes = manager.getRoomState(p1.roomCode, 106_300)!;
  assert.equal(tomatoRes.players[0].disasterDelta, 25);
  assert.equal(tomatoRes.players[1].disasterDelta, -8);
  assert.equal(tomatoRes.players[2].disasterDelta, -12);

  // 4. BUTTER_SLIP: failed balance stuns player briefly for 1.5s (-8) and skips stun in final 4s
  setupRoundWithDisaster('BUTTER_SLIP', 150_000);
  manager.performDisasterAction(
    p1.roomCode,
    p1.playerId,
    { actionType: 'balance_butter', balanced: true },
    156_000
  );
  manager.performDisasterAction(
    p1.roomCode,
    p2.playerId,
    { actionType: 'balance_butter', balanced: false },
    156_000
  );
  assert.equal(manager.getRoomState(p1.roomCode, 156_000)!.players[0].disasterDelta, 20);
  assert.equal(manager.getRoomState(p1.roomCode, 156_000)!.players[1].disasterDelta, -8);
  assert.throws(
    () => manager.submitDish(p1.roomCode, p2.playerId, 157_000),
    (err: { code?: string }) => err.code === 'SLIPPED_STUNNED'
  );
  // After 1.5s stun window passes, P2 can submit normally
  manager.submitDish(p1.roomCode, p2.playerId, 157_600);
  assert.equal(manager.getRoomState(p1.roomCode, 157_600)!.players[1].submitted, true);

  // In final 4s (t0=150_000 -> phaseEndsAt=180_000; triggered at +23s => ends at 179.5s; now=177_000 => 3s left)
  internalRoom.lastItemTargetedPlayerId = null;
  setupRoundWithDisaster('BUTTER_SLIP', 150_000, 2, 23_000);
  manager.performDisasterAction(
    p1.roomCode,
    p3.playerId,
    { actionType: 'balance_butter', balanced: false },
    177_000
  );
  manager.submitDish(p1.roomCode, p3.playerId, 177_050);
  assert.equal(manager.getRoomState(p1.roomCode, 177_050)!.players[2].submitted, true);

  // 5. BLENDER_EXPLOSION: good stop keeps ingredients (+25); miss is -8 and respects fairness + lets player finish recipe
  internalRoom.lastItemTargetedPlayerId = p2.playerId; // P2 already targeted previously -> skip P2 item loss
  const { req: blenderReq } = setupRoundWithDisaster('BLENDER_EXPLOSION', 200_000, 2);
  manager.performDisasterAction(
    p1.roomCode,
    p1.playerId,
    { actionType: 'stop_blender', timingValue: 50 },
    206_000
  );
  manager.performDisasterAction(
    p1.roomCode,
    p2.playerId,
    { actionType: 'stop_blender', timingValue: 95 },
    206_100
  );
  manager.performDisasterAction(
    p1.roomCode,
    p3.playerId,
    { actionType: 'stop_blender', timingValue: 95 },
    206_200
  );
  const blenderRes = manager.getRoomState(p1.roomCode, 206_300)!;
  assert.equal(blenderRes.players[0].bowlCount, 2);
  assert.equal(blenderRes.players[0].disasterDelta, 25);
  // P2 was last targeted -> kept both ingredients despite missing blender stop
  assert.equal(blenderRes.players[1].bowlCount, 2);
  assert.equal(blenderRes.players[1].disasterDelta, -8);
  // P3 lost 1 ingredient (-8) and can re-select all required ingredients to still complete exact recipe
  assert.equal(blenderRes.players[2].bowlCount, 1);
  assert.equal(blenderRes.players[2].disasterDelta, -8);
  for (const ingId of blenderReq) {
    if (!blenderRes.players[2].bowl.includes(ingId)) {
      manager.selectIngredient(p1.roomCode, p3.playerId, ingId, 207_000);
    }
  }
  manager.submitDish(p1.roomCode, p3.playerId, 208_000);
  const blenderFinal = manager.getRoomState(p1.roomCode, 208_000)!;
  assert.equal(blenderFinal.players[2].bowl.length, blenderReq.length);
  assert.equal(blenderFinal.players[2].submitted, true);

  // 6. POWER_OUTAGE: server creates 4-option silhouette challenge; right answer wins +25, wrong -8
  setupRoundWithDisaster('POWER_OUTAGE', 250_000);
  const outageState = manager.getRoomState(p1.roomCode, 255_100)!;
  assert.ok(outageState.disasterChallenge);
  assert.equal(outageState.disasterChallenge.silhouetteOptions.length, 4);
  const target = outageState.disasterChallenge.targetIngredientId!;
  const wrong = outageState.disasterChallenge.silhouetteOptions.find((id) => id !== target)!;

  manager.performDisasterAction(
    p1.roomCode,
    p1.playerId,
    { actionType: 'identify_silhouette', ingredientId: target },
    256_000
  );
  manager.performDisasterAction(
    p1.roomCode,
    p2.playerId,
    { actionType: 'identify_silhouette', ingredientId: wrong },
    256_100
  );
  const outageEnd = manager.getRoomState(p1.roomCode, 256_200)!;
  assert.equal(outageEnd.players[0].disasterDelta, 25);
  assert.equal(outageEnd.players[1].disasterDelta, -8);
});

async function connectTestClient(wsUrl: string) {
  return new Promise<{
    ws: WebSocket;
    nextMessage: (predicate: (m: ServerMessage) => boolean) => Promise<ServerMessage>;
  }>((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    const queue: ServerMessage[] = [];
    const waiters: Array<{
      predicate: (m: ServerMessage) => boolean;
      resolve: (m: ServerMessage) => void;
    }> = [];

    ws.on('message', (data) => {
      const parsed = JSON.parse(data.toString()) as ServerMessage;
      const idx = waiters.findIndex((w) => w.predicate(parsed));
      if (idx !== -1) {
        const [waiter] = waiters.splice(idx, 1);
        waiter.resolve(parsed);
      } else {
        queue.push(parsed);
      }
    });

    ws.on('open', () => {
      resolve({
        ws,
        nextMessage: (predicate) => {
          const existingIdx = queue.findIndex(predicate);
          if (existingIdx !== -1) {
            const [found] = queue.splice(existingIdx, 1);
            return Promise.resolve(found);
          }
          const timeoutErr = new Error('Timed out waiting for WebSocket message');
          return new Promise((res, rej) => {
            const timer = setTimeout(() => rej(timeoutErr), 5000);
            waiters.push({
              predicate,
              resolve: (msg) => {
                clearTimeout(timer);
                res(msg);
              },
            });
          });
        },
      });
    });

    ws.on('error', reject);
  });
}

test('3 real WebSocket clients synchronize room creation, lobby, cooking actions, disasters, timers, and round completion', async () => {
  const server = createKitchenPanicServer({ useEngineTimers: false, profileStorePath: null });
  await new Promise<void>((resolve) => server.httpServer.listen(0, '127.0.0.1', resolve));
  const address = server.httpServer.address();
  assert.ok(address && typeof address === 'object');
  const wsUrl = `ws://127.0.0.1:${address.port}/ws`;

  const c1 = await connectTestClient(wsUrl);
  const c2 = await connectTestClient(wsUrl);
  const c3 = await connectTestClient(wsUrl);

  try {
    // 1. Client 1 creates room
    c1.ws.send(JSON.stringify({ type: 'create_room', playerName: 'Maya', chefId: 'mochi' }));
    const s1 = (await c1.nextMessage(
      (m) => m.type === 'session_established'
    )) as Extract<ServerMessage, { type: 'session_established' }>;
    const roomCode = s1.roomCode;
    assert.equal(roomCode.length, 6);

    // 2. Clients 2 and 3 join the room
    c2.ws.send(JSON.stringify({ type: 'join_room', roomCode, playerName: 'Leo', chefId: 'yuzu' }));
    await c2.nextMessage((m) => m.type === 'session_established');

    c3.ws.send(JSON.stringify({ type: 'join_room', roomCode, playerName: 'Nora', chefId: 'taro' }));
    const s3 = (await c3.nextMessage(
      (m) => m.type === 'session_established'
    )) as Extract<ServerMessage, { type: 'session_established' }>;
    assert.equal(s3.state.players.length, 3);

    // 3. All 3 ready up and Client 1 starts the match
    c1.ws.send(JSON.stringify({ type: 'toggle_ready', ready: true }));
    c2.ws.send(JSON.stringify({ type: 'toggle_ready', ready: true }));
    c3.ws.send(JSON.stringify({ type: 'toggle_ready', ready: true }));
    await c1.nextMessage(
      (m) => m.type === 'room_state' && m.state.players.every((p) => p.ready)
    );

    c1.ws.send(JSON.stringify({ type: 'start_match' }));
    const revealMsg = (await c2.nextMessage(
      (m) => m.type === 'room_state' && m.state.phase === 'ROUND_REVEAL'
    )) as Extract<ServerMessage, { type: 'room_state' }>;
    assert.equal(revealMsg.state.roundNumber, 1);

    // 4. Advance to cooking and verify synchronized timer across all 3 clients
    server.roomManager.beginCookingPhase(roomCode);
    const [cook1, cook2, cook3] = (await Promise.all([
      c1.nextMessage((m) => m.type === 'room_state' && m.state.phase === 'COOKING'),
      c2.nextMessage((m) => m.type === 'room_state' && m.state.phase === 'COOKING'),
      c3.nextMessage((m) => m.type === 'room_state' && m.state.phase === 'COOKING'),
    ])) as Array<Extract<ServerMessage, { type: 'room_state' }>>;

    assert.equal(cook1.state.phaseEndsAt, cook2.state.phaseEndsAt);
    assert.equal(cook2.state.phaseEndsAt, cook3.state.phaseEndsAt);
    const reqIngredients = cook3.state.currentRecipe!.requiredIngredients;

    // C1, C2, C3 collect 2 ingredients each
    c1.ws.send(JSON.stringify({ type: 'select_ingredient', ingredientId: reqIngredients[0] }));
    c1.ws.send(JSON.stringify({ type: 'select_ingredient', ingredientId: reqIngredients[1] }));
    c2.ws.send(JSON.stringify({ type: 'select_ingredient', ingredientId: reqIngredients[0] }));
    c2.ws.send(JSON.stringify({ type: 'select_ingredient', ingredientId: reqIngredients[1] }));
    c3.ws.send(JSON.stringify({ type: 'select_ingredient', ingredientId: reqIngredients[0] }));
    c3.ws.send(JSON.stringify({ type: 'select_ingredient', ingredientId: reqIngredients[1] }));

    // C1 sees own bowl; C2 sees C1's bowlCount === 2 with bowlPrivate === true
    await c1.nextMessage(
      (m) => m.type === 'room_state' && m.state.players[0].bowl.includes(reqIngredients[1])
    );
    const c2State = (await c2.nextMessage(
      (m) => m.type === 'room_state' && m.state.players[0].bowlCount === 2
    )) as Extract<ServerMessage, { type: 'room_state' }>;
    assert.equal(c2State.state.players[0].bowlPrivate, true);
    assert.deepEqual(c2State.state.players[0].bowl, []);

    // C1 performs a cooking action & tries duplicate -> rejected
    c1.ws.send(JSON.stringify({ type: 'perform_cooking_action', action: 'chop', meterValue: 50 }));
    await c2.nextMessage(
      (m) =>
        m.type === 'room_state' &&
        m.state.players[0].completedActions.some((a) => a.action === 'chop' && a.points === 15)
    );

    c1.ws.send(JSON.stringify({ type: 'perform_cooking_action', action: 'chop', meterValue: 50 }));
    const dupErr = (await c1.nextMessage(
      (m) => m.type === 'error'
    )) as Extract<ServerMessage, { type: 'error' }>;
    assert.equal(dupErr.code, 'ACTION_ALREADY_DONE');

    // Invalid ingredient over WS rejected
    c2.ws.send(JSON.stringify({ type: 'select_ingredient', ingredientId: 'fake_plastic_apple' }));
    const badIngErr = (await c2.nextMessage(
      (m) => m.type === 'error'
    )) as Extract<ServerMessage, { type: 'error' }>;
    assert.equal(badIngErr.code, 'INVALID_INGREDIENT');

    // Trigger synchronized disaster across all 3 sockets & verify identical disaster + deadline
    server.roomManager.triggerRoundDisaster(roomCode);
    const [d1, d2, d3] = (await Promise.all([
      c1.nextMessage((m) => m.type === 'disaster_triggered'),
      c2.nextMessage((m) => m.type === 'disaster_triggered'),
      c3.nextMessage((m) => m.type === 'disaster_triggered'),
    ])) as Array<Extract<ServerMessage, { type: 'disaster_triggered' }>>;
    assert.equal(d1.disaster.id, d2.disaster.id);
    assert.equal(d2.disaster.id, d3.disaster.id);
    assert.equal(d1.disasterEndsAt, d2.disasterEndsAt);
    assert.equal(d2.disasterEndsAt, d3.disasterEndsAt);
    assert.ok(d1.disasterEndsAt - Date.now() <= 7_000);

    const activeDisaster = d3.disaster;
    if (activeDisaster.id === 'STOVE_FIRE') {
      for (let i = 0; i < 5; i++) {
        c1.ws.send(JSON.stringify({ type: 'disaster_action', actionType: 'extinguish_tap' }));
      }
      c1.ws.send(JSON.stringify({ type: 'disaster_action', actionType: 'extinguish_tap' }));
      const dupDisasterErr = (await c1.nextMessage(
        (m) => m.type === 'error'
      )) as Extract<ServerMessage, { type: 'error' }>;
      assert.equal(dupDisasterErr.code, 'DISASTER_ALREADY_RESOLVED');
    } else if (activeDisaster.id === 'HUNGRY_PIGEON') {
      c1.ws.send(JSON.stringify({ type: 'disaster_action', actionType: 'catch_pigeon', timingValue: 50 }));
    } else if (activeDisaster.id === 'TOMATO_ATTACK') {
      c1.ws.send(JSON.stringify({ type: 'disaster_action', actionType: 'dodge_tomato', hits: 0 }));
    } else if (activeDisaster.id === 'BUTTER_SLIP') {
      c1.ws.send(JSON.stringify({ type: 'disaster_action', actionType: 'balance_butter', balanced: true }));
    } else if (activeDisaster.id === 'BLENDER_EXPLOSION') {
      c1.ws.send(JSON.stringify({ type: 'disaster_action', actionType: 'stop_blender', timingValue: 50 }));
    } else if (activeDisaster.id === 'POWER_OUTAGE') {
      const targetId = d3.disasterChallenge?.targetIngredientId ?? '';
      c1.ws.send(
        JSON.stringify({ type: 'disaster_action', actionType: 'identify_silhouette', ingredientId: targetId })
      );
    }

    await c2.nextMessage(
      (m) => m.type === 'room_state' && m.state.players[0].disasterOutcome === 'survived'
    );

    // All 3 submit -> round completes cleanly to ROUND_RESULTS
    c1.ws.send(JSON.stringify({ type: 'submit_dish' }));
    c2.ws.send(JSON.stringify({ type: 'submit_dish' }));
    c3.ws.send(JSON.stringify({ type: 'submit_dish' }));

    const resultsMsg = (await c1.nextMessage(
      (m) => m.type === 'room_state' && m.state.phase === 'ROUND_RESULTS'
    )) as Extract<ServerMessage, { type: 'room_state' }>;
    assert.ok(resultsMsg.state.latestRoundSummary);
    assert.equal(resultsMsg.state.latestRoundSummary.scores[0].cookingBonus, 15);
    assert.equal(
      resultsMsg.state.latestRoundSummary.scores[0].disasterDelta,
      activeDisaster.bonusPoints
    );
  } finally {
    c1.ws.close();
    c2.ws.close();
    c3.ws.close();
    await server.close();
  }
});

test('Multiple independent WebSocket rooms and mid-round player reconnection preserve state and isolation', async () => {
  const server = createKitchenPanicServer({ useEngineTimers: false });
  await new Promise<void>((resolve) => server.httpServer.listen(0, '127.0.0.1', resolve));
  const address = server.httpServer.address();
  assert.ok(address && typeof address === 'object');
  const wsUrl = `ws://127.0.0.1:${address.port}/ws`;

  // Room A: 3 clients
  const a1 = await connectTestClient(wsUrl);
  const a2 = await connectTestClient(wsUrl);
  const a3 = await connectTestClient(wsUrl);
  // Room B: 3 clients
  const b1 = await connectTestClient(wsUrl);
  const b2 = await connectTestClient(wsUrl);
  const b3 = await connectTestClient(wsUrl);

  let a2ReconnectClient: Awaited<ReturnType<typeof connectTestClient>> | null = null;

  try {
    a1.ws.send(JSON.stringify({ type: 'create_room', playerName: 'Alpha1', chefId: 'mochi' }));
    const a1Sess = (await a1.nextMessage(
      (m) => m.type === 'session_established'
    )) as Extract<ServerMessage, { type: 'session_established' }>;

    b1.ws.send(JSON.stringify({ type: 'create_room', playerName: 'Beta1', chefId: 'mochi' }));
    const b1Sess = (await b1.nextMessage(
      (m) => m.type === 'session_established'
    )) as Extract<ServerMessage, { type: 'session_established' }>;

    assert.notEqual(a1Sess.roomCode, b1Sess.roomCode);

    a2.ws.send(
      JSON.stringify({ type: 'join_room', roomCode: a1Sess.roomCode, playerName: 'Alpha2', chefId: 'yuzu' })
    );
    const a2Sess = (await a2.nextMessage(
      (m) => m.type === 'session_established'
    )) as Extract<ServerMessage, { type: 'session_established' }>;
    a3.ws.send(
      JSON.stringify({ type: 'join_room', roomCode: a1Sess.roomCode, playerName: 'Alpha3', chefId: 'taro' })
    );
    await a3.nextMessage((m) => m.type === 'session_established');

    b2.ws.send(
      JSON.stringify({ type: 'join_room', roomCode: b1Sess.roomCode, playerName: 'Beta2', chefId: 'yuzu' })
    );
    await b2.nextMessage((m) => m.type === 'session_established');
    b3.ws.send(
      JSON.stringify({ type: 'join_room', roomCode: b1Sess.roomCode, playerName: 'Beta3', chefId: 'taro' })
    );
    await b3.nextMessage((m) => m.type === 'session_established');

    // Ready and start Room A only first — Room B must stay in LOBBY
    a1.ws.send(JSON.stringify({ type: 'toggle_ready', ready: true }));
    a2.ws.send(JSON.stringify({ type: 'toggle_ready', ready: true }));
    a3.ws.send(JSON.stringify({ type: 'toggle_ready', ready: true }));
    await a1.nextMessage((m) => m.type === 'room_state' && m.state.players.every((p) => p.ready));
    a1.ws.send(JSON.stringify({ type: 'start_match' }));
    await a1.nextMessage((m) => m.type === 'room_state' && m.state.phase === 'ROUND_REVEAL');

    assert.equal(server.roomManager.getRoomState(b1Sess.roomCode)!.phase, 'LOBBY');

    // Start Room A cooking
    server.roomManager.beginCookingPhase(a1Sess.roomCode);
    const cookA = (await a2.nextMessage(
      (m) => m.type === 'room_state' && m.state.phase === 'COOKING'
    )) as Extract<ServerMessage, { type: 'room_state' }>;
    const reqA = cookA.state.currentRecipe!.requiredIngredients;

    // Alpha2 grabs an ingredient, then disconnects mid-round
    a2.ws.send(JSON.stringify({ type: 'select_ingredient', ingredientId: reqA[0] }));
    await a2.nextMessage(
      (m) => m.type === 'room_state' && m.state.players[1].bowl.includes(reqA[0])
    );
    a2.ws.close();
    await a1.nextMessage(
      (m) => m.type === 'room_state' && m.state.players[1].connected === false
    );

    // Alpha2 reconnects on a fresh WebSocket with playerToken and regains exact state
    a2ReconnectClient = await connectTestClient(wsUrl);
    a2ReconnectClient.ws.send(
      JSON.stringify({
        type: 'reconnect_room',
        roomCode: a1Sess.roomCode,
        playerToken: a2Sess.playerToken,
      })
    );
    const restored = (await a2ReconnectClient.nextMessage(
      (m) => m.type === 'session_established'
    )) as Extract<ServerMessage, { type: 'session_established' }>;
    assert.equal(restored.roomCode, a1Sess.roomCode);
    assert.equal(restored.state.phase, 'COOKING');
    assert.equal(restored.state.players[1].connected, true);
    assert.deepEqual(restored.state.players[1].bowl, [reqA[0]]);

    // Room B starts independently and remains isolated from Room A
    b1.ws.send(JSON.stringify({ type: 'toggle_ready', ready: true }));
    b2.ws.send(JSON.stringify({ type: 'toggle_ready', ready: true }));
    b3.ws.send(JSON.stringify({ type: 'toggle_ready', ready: true }));
    await b1.nextMessage((m) => m.type === 'room_state' && m.state.players.every((p) => p.ready));
    b1.ws.send(JSON.stringify({ type: 'start_match' }));
    const revealB = (await b1.nextMessage(
      (m) => m.type === 'room_state' && m.state.phase === 'ROUND_REVEAL'
    )) as Extract<ServerMessage, { type: 'room_state' }>;
    assert.equal(revealB.state.roomCode, b1Sess.roomCode);
    assert.ok(revealB.state.players.every((p) => p.name.startsWith('Beta')));
  } finally {
    a1.ws.close();
    a2.ws.close();
    a3.ws.close();
    b1.ws.close();
    b2.ws.close();
    b3.ws.close();
    a2ReconnectClient?.ws.close();
    await server.close();
  }
});

test('Server enforces tied rankings, deterministic tie-breakers, merit-only awards, and repeated results idempotency', () => {
  const manager = new RoomManager({}, { useTimers: false });
  const p1 = manager.createRoom('Chef Tie A', 'mochi', 1000);
  const p2 = manager.joinRoom(p1.roomCode, 'Chef Tie B', 'yuzu', 1001);
  const p3 = manager.joinRoom(p1.roomCode, 'Chef Surge', 'taro', 1002);

  manager.toggleReady(p1.roomCode, p1.playerId, true);
  manager.toggleReady(p1.roomCode, p2.playerId, true);
  manager.toggleReady(p1.roomCode, p3.playerId, true);
  manager.startMatch(p1.roomCode, p1.playerId, 2000);

  for (let round = 1; round <= TOTAL_ROUNDS; round++) {
    const t0 = 10_000 + round * 60_000;
    manager.beginCookingPhase(p1.roomCode, t0);
    const state = manager.getRoomState(p1.roomCode, t0)!;
    const req = state.currentRecipe!.requiredIngredients;
    const bonus = state.currentRecipe!.bonusIngredient;

    // P1 and P2 play identically so they tie cleanly on total score, completed recipes, and speed
    for (const pid of [p1.playerId, p2.playerId]) {
      for (const ingId of req) {
        manager.selectIngredient(p1.roomCode, pid, ingId, t0 + 1000);
      }
      manager.selectIngredient(p1.roomCode, pid, bonus, t0 + 1200);
      manager.performCookingAction(p1.roomCode, pid, { action: 'chop', meterValue: 50 }, t0 + 1500);
      manager.submitDish(p1.roomCode, pid, t0 + 10_000);
    }

    // P3 submits nothing in rounds 1-4, then pulls off a huge Round 5 Comeback!
    if (round === TOTAL_ROUNDS) {
      for (const ingId of req) {
        manager.selectIngredient(p1.roomCode, p3.playerId, ingId, t0 + 1100);
      }
      manager.submitDish(p1.roomCode, p3.playerId, t0 + 18_000);
    }

    const firstFinish = manager.finishCookingPhase(p1.roomCode, t0 + 30_000);
    // Repeated finishCookingPhase call in the same round must be a strict no-op (no double scoring!)
    const duplicateFinish = manager.finishCookingPhase(p1.roomCode, t0 + 30_100);
    assert.equal(duplicateFinish.roundNumber, firstFinish.roundNumber);
    assert.equal(manager.getRoomState(p1.roomCode)!.roundHistory.length, round);

    manager.advanceAfterRoundResults(p1.roomCode, t0 + 36_000);
  }

  // Repeated advanceAfterRoundResults when already in MATCH_RESULTS must not crash or corrupt state
  const beforeRepeat = manager.getRoomState(p1.roomCode)!;
  manager.advanceAfterRoundResults(p1.roomCode, 500_000);
  const afterRepeat = manager.getRoomState(p1.roomCode)!;
  assert.deepEqual(afterRepeat.finalRankings, beforeRepeat.finalRankings);
  assert.deepEqual(afterRepeat.awards, beforeRepeat.awards);

  // Tied top 2 chefs share rank 1 and tie-break deterministically by join slotIndex (P1 slot 0 before P2 slot 1)
  assert.equal(afterRepeat.phase, 'MATCH_RESULTS');
  assert.equal(afterRepeat.finalRankings[0].playerId, p1.playerId);
  assert.equal(afterRepeat.finalRankings[0].rank, 1);
  assert.equal(afterRepeat.finalRankings[0].isTied, true);
  assert.equal(afterRepeat.finalRankings[1].playerId, p2.playerId);
  assert.equal(afterRepeat.finalRankings[1].rank, 1);
  assert.equal(afterRepeat.finalRankings[1].isTied, true);
  assert.equal(afterRepeat.finalRankings[2].playerId, p3.playerId);
  assert.equal(afterRepeat.finalRankings[2].rank, 3);
  assert.equal(afterRepeat.finalRankings[2].isTied, false);

  // Merit awards: P1 wins multiple awards legitimately; P3 wins Comeback Chef; Disaster Magnet NOT awarded since 0 penalties occurred
  assert.ok(afterRepeat.awards.some((a) => a.id === 'master_chef' && a.winnerPlayerId === p1.playerId));
  assert.ok(afterRepeat.awards.some((a) => a.id === 'speed_demon' && a.winnerPlayerId === p1.playerId));
  assert.ok(afterRepeat.awards.some((a) => a.id === 'food_artist' && a.winnerPlayerId === p1.playerId));
  assert.ok(afterRepeat.awards.some((a) => a.id === 'ingredient_collector' && a.winnerPlayerId === p1.playerId));
  assert.ok(afterRepeat.awards.some((a) => a.id === 'comeback_chef' && a.winnerPlayerId === p3.playerId));
  assert.ok(!afterRepeat.awards.some((a) => a.id === 'disaster_magnet'));
});

test('3 real WebSocket clients receive identical 5-round rankings, handle results disconnect/reconnect, and complete rematch cleanly', async () => {
  const server = createKitchenPanicServer({ useEngineTimers: false, profileStorePath: null });
  await new Promise<void>((resolve) => server.httpServer.listen(0, '127.0.0.1', resolve));
  const address = server.httpServer.address();
  assert.ok(address && typeof address === 'object');
  const wsUrl = `ws://127.0.0.1:${address.port}/ws`;

  const c1 = await connectTestClient(wsUrl);
  const c2 = await connectTestClient(wsUrl);
  const c3 = await connectTestClient(wsUrl);
  let c2Reconnected: Awaited<ReturnType<typeof connectTestClient>> | null = null;

  try {
    c1.ws.send(JSON.stringify({ type: 'create_room', playerName: 'GoldChef', chefId: 'mochi' }));
    const s1 = (await c1.nextMessage(
      (m) => m.type === 'session_established'
    )) as Extract<ServerMessage, { type: 'session_established' }>;
    const roomCode = s1.roomCode;

    c2.ws.send(JSON.stringify({ type: 'join_room', roomCode, playerName: 'SilverChef', chefId: 'yuzu' }));
    const s2 = (await c2.nextMessage(
      (m) => m.type === 'session_established'
    )) as Extract<ServerMessage, { type: 'session_established' }>;

    c3.ws.send(JSON.stringify({ type: 'join_room', roomCode, playerName: 'BronzeChef', chefId: 'taro' }));
    await c3.nextMessage((m) => m.type === 'session_established');

    c1.ws.send(JSON.stringify({ type: 'toggle_ready', ready: true }));
    c2.ws.send(JSON.stringify({ type: 'toggle_ready', ready: true }));
    c3.ws.send(JSON.stringify({ type: 'toggle_ready', ready: true }));
    await c1.nextMessage((m) => m.type === 'room_state' && m.state.players.every((p) => p.ready));

    c1.ws.send(JSON.stringify({ type: 'start_match' }));
    await c1.nextMessage((m) => m.type === 'room_state' && m.state.phase === 'ROUND_REVEAL');

    for (let round = 1; round <= TOTAL_ROUNDS; round++) {
      server.roomManager.beginCookingPhase(roomCode);
      const cookMsg = (await c1.nextMessage(
        (m) => m.type === 'room_state' && m.state.phase === 'COOKING' && m.state.roundNumber === round
      )) as Extract<ServerMessage, { type: 'room_state' }>;
      const req = cookMsg.state.currentRecipe!.requiredIngredients;
      const bonus = cookMsg.state.currentRecipe!.bonusIngredient;

      // C1 gets full recipe + bonus + perfect chop
      for (const ingId of req) {
        c1.ws.send(JSON.stringify({ type: 'select_ingredient', ingredientId: ingId }));
      }
      c1.ws.send(JSON.stringify({ type: 'select_ingredient', ingredientId: bonus }));
      c1.ws.send(JSON.stringify({ type: 'perform_cooking_action', action: 'chop', meterValue: 50 }));

      // C2 gets first 2 required ingredients
      c2.ws.send(JSON.stringify({ type: 'select_ingredient', ingredientId: req[0] }));
      c2.ws.send(JSON.stringify({ type: 'select_ingredient', ingredientId: req[1] }));

      // C3 gets 1 required ingredient
      c3.ws.send(JSON.stringify({ type: 'select_ingredient', ingredientId: req[0] }));

      c1.ws.send(JSON.stringify({ type: 'submit_dish' }));
      c2.ws.send(JSON.stringify({ type: 'submit_dish' }));
      c3.ws.send(JSON.stringify({ type: 'submit_dish' }));

      await c1.nextMessage(
        (m) =>
          m.type === 'room_state' &&
          m.state.phase === 'ROUND_RESULTS' &&
          m.state.roundNumber === round
      );
      server.roomManager.advanceAfterRoundResults(roomCode);
    }

    // All 3 clients receive identical MATCH_RESULTS standings and awards
    const [m1, m2, m3] = (await Promise.all([
      c1.nextMessage((m) => m.type === 'room_state' && m.state.phase === 'MATCH_RESULTS'),
      c2.nextMessage((m) => m.type === 'room_state' && m.state.phase === 'MATCH_RESULTS'),
      c3.nextMessage((m) => m.type === 'room_state' && m.state.phase === 'MATCH_RESULTS'),
    ])) as Array<Extract<ServerMessage, { type: 'room_state' }>>;

    assert.deepEqual(m1.state.finalRankings, m2.state.finalRankings);
    assert.deepEqual(m2.state.finalRankings, m3.state.finalRankings);
    assert.deepEqual(m1.state.awards, m2.state.awards);
    assert.equal(m1.state.finalRankings[0].playerName, 'GoldChef');
    assert.equal(m1.state.finalRankings[1].playerName, 'SilverChef');
    assert.equal(m1.state.finalRankings[2].playerName, 'BronzeChef');

    // Client 2 disconnects and reconnects during MATCH_RESULTS -> gets exact final results back
    c2.ws.close();
    await c1.nextMessage(
      (m) => m.type === 'room_state' && m.state.players[1].connected === false
    );
    c2Reconnected = await connectTestClient(wsUrl);
    c2Reconnected.ws.send(
      JSON.stringify({ type: 'reconnect_room', roomCode, playerToken: s2.playerToken })
    );
    const reconnectedMsg = (await c2Reconnected.nextMessage(
      (m) => m.type === 'session_established'
    )) as Extract<ServerMessage, { type: 'session_established' }>;
    assert.equal(reconnectedMsg.state.phase, 'MATCH_RESULTS');
    assert.deepEqual(reconnectedMsg.state.finalRankings, m1.state.finalRankings);

    // All 3 clients vote rematch -> clean reset without duplicate players or old round scores
    c1.ws.send(JSON.stringify({ type: 'request_rematch' }));
    c2Reconnected.ws.send(JSON.stringify({ type: 'request_rematch' }));
    c3.ws.send(JSON.stringify({ type: 'request_rematch' }));

    const isFreshRematchReveal = (m: ServerMessage) =>
      m.type === 'room_state' &&
      m.state.phase === 'ROUND_REVEAL' &&
      m.state.roundNumber === 1 &&
      m.state.roundHistory.length === 0 &&
      m.state.players.every((p) => p.score === 0);

    const [rematch1, rematch2, rematch3] = (await Promise.all([
      c1.nextMessage(isFreshRematchReveal),
      c2Reconnected.nextMessage(isFreshRematchReveal),
      c3.nextMessage(isFreshRematchReveal),
    ])) as Array<Extract<ServerMessage, { type: 'room_state' }>>;

    assert.equal(rematch1.state.roundNumber, 1);
    assert.equal(rematch1.state.players.length, 3);
    assert.equal(rematch2.state.roundHistory.length, 0);
    assert.equal(rematch3.state.finalRankings.length, 0);
    assert.ok(rematch1.state.players.every((p) => p.score === 0 && !p.rematchReady));
  } finally {
    c1.ws.close();
    c2.ws.close();
    c3.ws.close();
    c2Reconnected?.ws.close();
    await server.close();
  }
});

test('Wardrobe cosmetics and emote catalogs cover all categories, rarities, and live emotes', () => {
  assert.equal(COSMETIC_ITEMS.length, 29);
  const categories = new Set(COSMETIC_ITEMS.map((c) => c.category));
  assert.deepEqual(
    ['hat', 'outfit', 'apron', 'accessory', 'face'].every((c) => categories.has(c as never)),
    true
  );
  const rarities = new Set(COSMETIC_ITEMS.map((c) => c.rarity));
  assert.deepEqual(
    ['common', 'rare', 'epic', 'legendary'].every((r) => rarities.has(r as never)),
    true
  );
  assert.ok(CHEF_EMOTES.length >= 7);
  for (const id of ['wave', 'laugh', 'dance', 'cry', 'shocked', 'facepalm', 'heart']) {
    assert.ok(CHEF_EMOTES.some((e) => e.id === id), `Missing base emote ${id}`);
  }
  assert.ok(COSMETIC_ITEMS.some((c) => c.id === DEFAULT_EQUIPPED_COSMETICS.hat));
  assert.ok(COSMETIC_ITEMS.some((c) => c.id === DEFAULT_EQUIPPED_COSMETICS.outfit));
  assert.ok(COSMETIC_ITEMS.some((c) => c.id === DEFAULT_EQUIPPED_COSMETICS.face));
});

test('ProfileStore persists guest progression, daily login gifts, coin purchases, equip validation, and one-time match unlocks', () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kp-profiles-'));
  const storePath = path.join(tempDir, 'profiles.json');
  const day1 = Date.UTC(2026, 11, 17, 10, 0, 0);
  const day2 = Date.UTC(2026, 11, 18, 10, 0, 0);

  try {
    const store1 = new ProfileStore({ storageFilePath: storePath });
    const created = store1.authenticateProfile(undefined, undefined, day1);
    assert.equal(created.created, true);
    assert.equal(created.profile.coins, 60);
    assert.equal(created.profile.dailyRewardAvailable, true);

    // Claim daily login gift -> +50 coins (110 total); second same-day claim fails
    const daily = store1.claimDailyReward(created.profile.profileId, day1);
    assert.equal(daily.coinsGranted, DAILY_LOGIN_COINS);
    assert.equal(daily.profile.coins, 110);
    assert.equal(daily.profile.dailyRewardAvailable, false);
    assert.throws(
      () => store1.claimDailyReward(created.profile.profileId, day1 + 60_000),
      (err: { code?: string }) => err.code === 'DAILY_ALREADY_CLAIMED'
    );

    // Reject equipping locked item, reject purchasing achievement item directly, reject unaffordable item
    assert.throws(
      () =>
        store1.equipCosmetics(created.profile.profileId, {
          ...DEFAULT_EQUIPPED_COSMETICS,
          accessory: 'glasses',
        }),
      (err: { code?: string }) => err.code === 'COSMETIC_LOCKED'
    );
    assert.throws(
      () => store1.purchaseCosmetic(created.profile.profileId, 'bear_hood'),
      (err: { code?: string }) => err.code === 'ACHIEVEMENT_REQUIRED'
    );
    assert.throws(
      () => store1.purchaseCosmetic(created.profile.profileId, 'dinosaur_suit'),
      (err: { code?: string }) => err.code === 'INSUFFICIENT_COINS'
    );

    // Purchase coin item and equip it
    const afterBuy = store1.purchaseCosmetic(created.profile.profileId, 'pizza_apron', day1);
    assert.equal(afterBuy.coins, 40);
    assert.ok(afterBuy.unlockedCosmeticIds.includes('pizza_apron'));

    const afterEquip = store1.equipCosmetics(created.profile.profileId, {
      ...DEFAULT_EQUIPPED_COSMETICS,
      apron: 'pizza_apron',
    });
    assert.equal(afterEquip.equippedCosmetics.apron, 'pizza_apron');

    // Grant match rewards -> participation + 1st place + recipes + disaster tamer unlocks silly, flower_crown, rainbow_apron, bear_hood
    const rewardRes = store1.grantMatchRewards(created.profile.profileId, {
      matchInstanceId: 'match-test-1',
      roomCode: 'TEST01',
      playerId: 'p1',
      chefId: 'mochi',
      mode: 'standard',
      isRanked: true,
      rank: 1,
      score: 420,
      completedRecipes: 4,
      disastersSurvived: 3,
      awardsEarnedCount: 1,
      now: day1,
    });
    assert.ok(rewardRes);
    assert.equal(rewardRes.reward.coinsEarned, 40 + 35 + 20 + 15);
    assert.ok(rewardRes.reward.newlyUnlockedCosmeticIds.includes('silly'));
    assert.ok(rewardRes.reward.newlyUnlockedCosmeticIds.includes('flower_crown'));
    assert.ok(rewardRes.reward.newlyUnlockedCosmeticIds.includes('rainbow_apron'));
    assert.ok(rewardRes.reward.newlyUnlockedCosmeticIds.includes('bear_hood'));

    // Duplicate matchInstanceId reward claim must be ignored (strictly idempotent)
    const duplicateReward = store1.grantMatchRewards(created.profile.profileId, {
      matchInstanceId: 'match-test-1',
      roomCode: 'TEST01',
      playerId: 'p1',
      chefId: 'mochi',
      mode: 'standard',
      isRanked: true,
      rank: 1,
      score: 420,
      completedRecipes: 4,
      disastersSurvived: 3,
      awardsEarnedCount: 1,
      now: day1 + 5000,
    });
    assert.equal(duplicateReward, null);

    // Reload fresh ProfileStore from disk -> all coins, outfits, and achievements persist, and UTC Day 2 unlocks next daily gift
    const store2 = new ProfileStore({ storageFilePath: storePath });
    const reloaded = store2.authenticateProfile(
      created.profile.profileId,
      created.profileToken,
      day2
    );
    assert.equal(reloaded.created, false);
    assert.equal(reloaded.profile.coins, 40 + 110 + 25 + 40 + 35 + 60);
    assert.equal(reloaded.profile.equippedCosmetics.apron, 'pizza_apron');
    assert.ok(reloaded.profile.unlockedCosmeticIds.includes('bear_hood'));
    assert.equal(reloaded.profile.dailyRewardAvailable, true);
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test('3 real WebSocket clients sync custom chef outfits live, enforce emote cooldowns, and earn round-5 cosmetics & coins', async () => {
  const server = createKitchenPanicServer({ useEngineTimers: false, profileStorePath: null });
  await new Promise<void>((resolve) => server.httpServer.listen(0, '127.0.0.1', resolve));
  const address = server.httpServer.address();
  assert.ok(address && typeof address === 'object');
  const wsUrl = `ws://127.0.0.1:${address.port}/ws`;

  const c1 = await connectTestClient(wsUrl);
  const c2 = await connectTestClient(wsUrl);
  const c3 = await connectTestClient(wsUrl);
  let c1Reconnected: Awaited<ReturnType<typeof connectTestClient>> | null = null;

  try {
    // Authenticate all 3 guest profiles
    c1.ws.send(JSON.stringify({ type: 'auth_profile' }));
    c2.ws.send(JSON.stringify({ type: 'auth_profile' }));
    c3.ws.send(JSON.stringify({ type: 'auth_profile' }));

    const [p1Auth, p2Auth, p3Auth] = (await Promise.all([
      c1.nextMessage((m) => m.type === 'profile_state'),
      c2.nextMessage((m) => m.type === 'profile_state'),
      c3.nextMessage((m) => m.type === 'profile_state'),
    ])) as Array<Extract<ServerMessage, { type: 'profile_state' }>>;

    assert.equal(p1Auth.profile.coins, 60);
    assert.ok(p1Auth.profileToken);
    assert.ok(p2Auth.profile.profileId);
    assert.ok(p3Auth.profile.profileId);

    // Client 1 claims daily login (+50 => 110 coins), purchases pizza_apron (70 => 40 left), and equips it before creating room
    c1.ws.send(JSON.stringify({ type: 'claim_daily_reward' }));
    const p1Daily = (await c1.nextMessage(
      (m) => m.type === 'profile_state' && m.dailyCoinsGranted === DAILY_LOGIN_COINS
    )) as Extract<ServerMessage, { type: 'profile_state' }>;
    assert.equal(p1Daily.profile.coins, 110);

    c1.ws.send(JSON.stringify({ type: 'purchase_cosmetic', cosmeticId: 'pizza_apron' }));
    const p1Bought = (await c1.nextMessage(
      (m) => m.type === 'profile_state' && m.profile.unlockedCosmeticIds.includes('pizza_apron')
    )) as Extract<ServerMessage, { type: 'profile_state' }>;
    assert.equal(p1Bought.profile.coins, 40);

    c1.ws.send(
      JSON.stringify({
        type: 'equip_cosmetics',
        cosmetics: { ...DEFAULT_EQUIPPED_COSMETICS, apron: 'pizza_apron' },
      })
    );
    await c1.nextMessage(
      (m) => m.type === 'profile_state' && m.profile.equippedCosmetics.apron === 'pizza_apron'
    );

    // Create 3-player room; Client 2 & 3 see Client 1's Pizza Apron
    c1.ws.send(
      JSON.stringify({
        type: 'create_room',
        playerName: 'FashionChef',
        chefId: 'mochi',
        cosmetics: { ...DEFAULT_EQUIPPED_COSMETICS, apron: 'pizza_apron' },
      })
    );
    const s1 = (await c1.nextMessage(
      (m) => m.type === 'session_established'
    )) as Extract<ServerMessage, { type: 'session_established' }>;
    const roomCode = s1.roomCode;

    c2.ws.send(JSON.stringify({ type: 'join_room', roomCode, playerName: 'SousChef', chefId: 'yuzu' }));
    await c2.nextMessage((m) => m.type === 'session_established');
    c3.ws.send(JSON.stringify({ type: 'join_room', roomCode, playerName: 'PastryChef', chefId: 'taro' }));
    const s3 = (await c3.nextMessage(
      (m) => m.type === 'session_established'
    )) as Extract<ServerMessage, { type: 'session_established' }>;

    assert.equal(s3.state.players[0].cosmetics.apron, 'pizza_apron');

    // Live cosmetic change in lobby syncs across all 3 clients immediately
    c1.ws.send(JSON.stringify({ type: 'purchase_cosmetic', cosmeticId: 'sleepy' }));
    await c1.nextMessage(
      (m) => m.type === 'profile_state' && m.profile.unlockedCosmeticIds.includes('sleepy')
    );
    c1.ws.send(
      JSON.stringify({
        type: 'equip_cosmetics',
        cosmetics: { ...DEFAULT_EQUIPPED_COSMETICS, apron: 'pizza_apron', face: 'sleepy' },
      })
    );
    const c2Synced = (await c2.nextMessage(
      (m) => m.type === 'room_state' && m.state.players[0]?.cosmetics.face === 'sleepy'
    )) as Extract<ServerMessage, { type: 'room_state' }>;
    assert.equal(c2Synced.state.players[0].cosmetics.apron, 'pizza_apron');

    // Live Emote broadcast to all 3 clients + server cooldown enforcement
    c2.ws.send(JSON.stringify({ type: 'send_emote', emoteId: 'wave' }));
    const [e1, e2, e3] = (await Promise.all([
      c1.nextMessage((m) => m.type === 'emote_triggered' && m.emote.emoteId === 'wave'),
      c2.nextMessage((m) => m.type === 'emote_triggered' && m.emote.emoteId === 'wave'),
      c3.nextMessage((m) => m.type === 'emote_triggered' && m.emote.emoteId === 'wave'),
    ])) as Array<Extract<ServerMessage, { type: 'emote_triggered' }>>;
    assert.ok(e1.emote.expiresAt > e1.emote.triggeredAt);
    assert.equal(e2.playerId, e3.playerId);
    assert.ok(EMOTE_COOLDOWN_MS >= 2000);

    c2.ws.send(JSON.stringify({ type: 'send_emote', emoteId: 'laugh' }));
    const cooldownErr = (await c2.nextMessage(
      (m) => m.type === 'error' && m.code === 'EMOTE_COOLDOWN'
    )) as Extract<ServerMessage, { type: 'error' }>;
    assert.equal(cooldownErr.code, 'EMOTE_COOLDOWN');

    // Ready up and finish 5 rounds cleanly -> rewards and unlockables granted once
    c1.ws.send(JSON.stringify({ type: 'toggle_ready', ready: true }));
    c2.ws.send(JSON.stringify({ type: 'toggle_ready', ready: true }));
    c3.ws.send(JSON.stringify({ type: 'toggle_ready', ready: true }));
    await c1.nextMessage((m) => m.type === 'room_state' && m.state.players.every((p) => p.ready));

    c1.ws.send(JSON.stringify({ type: 'start_match' }));
    await c1.nextMessage((m) => m.type === 'room_state' && m.state.phase === 'ROUND_REVEAL');

    for (let round = 1; round <= TOTAL_ROUNDS; round++) {
      server.roomManager.beginCookingPhase(roomCode);
      const cookMsg = (await c1.nextMessage(
        (m) => m.type === 'room_state' && m.state.phase === 'COOKING' && m.state.roundNumber === round
      )) as Extract<ServerMessage, { type: 'room_state' }>;
      const req = cookMsg.state.currentRecipe!.requiredIngredients;

      for (const ingId of req) {
        c1.ws.send(JSON.stringify({ type: 'select_ingredient', ingredientId: ingId }));
      }
      c2.ws.send(JSON.stringify({ type: 'select_ingredient', ingredientId: req[0] }));
      c2.ws.send(JSON.stringify({ type: 'select_ingredient', ingredientId: req[1] }));
      c3.ws.send(JSON.stringify({ type: 'select_ingredient', ingredientId: req[0] }));
      c1.ws.send(JSON.stringify({ type: 'submit_dish' }));
      c2.ws.send(JSON.stringify({ type: 'submit_dish' }));
      c3.ws.send(JSON.stringify({ type: 'submit_dish' }));

      await c1.nextMessage(
        (m) =>
          m.type === 'room_state' &&
          m.state.phase === 'ROUND_RESULTS' &&
          m.state.roundNumber === round
      );
      server.roomManager.advanceAfterRoundResults(roomCode);
    }

    const [reward1, reward3, final1] = (await Promise.all([
      c1.nextMessage((m) => m.type === 'match_rewards'),
      c3.nextMessage((m) => m.type === 'match_rewards'),
      c1.nextMessage((m) => m.type === 'room_state' && m.state.phase === 'MATCH_RESULTS'),
    ])) as [
      Extract<ServerMessage, { type: 'match_rewards' }>,
      Extract<ServerMessage, { type: 'match_rewards' }>,
      Extract<ServerMessage, { type: 'room_state' }>,
    ];

    assert.ok(reward1.reward.coinsEarned >= 75);
    assert.ok(reward1.reward.newlyUnlockedCosmeticIds.includes('bear_hood'));
    assert.ok(reward1.reward.newlyUnlockedCosmeticIds.includes('silly'));
    // Participation coins & First Match cosmetic rewarded even to 3rd place!
    assert.ok(reward3.reward.coinsEarned >= 50);
    assert.ok(reward3.reward.newlyUnlockedCosmeticIds.includes('silly'));
    assert.equal(final1.state.finalRankings[0].cosmetics?.apron, 'pizza_apron');
    assert.equal(final1.state.finalRankings[0].cosmetics?.face, 'sleepy');

    // Disconnect & reconnect client 1 with profile + room token -> keeps custom outfit intact
    c1.ws.close();
    await c2.nextMessage((m) => m.type === 'room_state' && m.state.players[0].connected === false);
    c1Reconnected = await connectTestClient(wsUrl);
    c1Reconnected.ws.send(
      JSON.stringify({
        type: 'auth_profile',
        profileId: p1Auth.profile.profileId,
        profileToken: p1Auth.profileToken,
      })
    );
    const reAuth = (await c1Reconnected.nextMessage(
      (m) => m.type === 'profile_state'
    )) as Extract<ServerMessage, { type: 'profile_state' }>;
    assert.ok(reAuth.profile.unlockedCosmeticIds.includes('bear_hood'));

    c1Reconnected.ws.send(
      JSON.stringify({ type: 'reconnect_room', roomCode, playerToken: s1.playerToken })
    );
    const reconSession = (await c1Reconnected.nextMessage(
      (m) => m.type === 'session_established'
    )) as Extract<ServerMessage, { type: 'session_established' }>;
    assert.equal(reconSession.state.players[0].cosmetics.apron, 'pizza_apron');
    assert.equal(reconSession.state.players[0].cosmetics.face, 'sleepy');
  } finally {
    c1.ws.close();
    c2.ws.close();
    c3.ws.close();
    c1Reconnected?.ws.close();
    await server.close();
  }
});

test('RoomManager enforces Party Lobby countdowns, connected+ready match start, preset chat, and history cap', () => {
  const profileStore = new ProfileStore({ storageFilePath: null });
  const prof1 = profileStore.authenticateProfile(undefined, undefined, 1000);
  const prof2 = profileStore.authenticateProfile(undefined, undefined, 1000);
  profileStore.claimDailyReward(prof2.profile.profileId, 1000);
  profileStore.purchaseCosmetic(prof2.profile.profileId, 'pizza_apron', 1000);
  profileStore.equipCosmetics(prof2.profile.profileId, {
    ...DEFAULT_EQUIPPED_COSMETICS,
    apron: 'pizza_apron',
  });

  const manager = new RoomManager({}, { useTimers: false, lobbyCountdownMs: 4000, profileStore });
  const p1 = manager.createRoom('HostChef', 'mochi', 1000, {
    profileId: prof1.profile.profileId,
    cosmetics: { ...DEFAULT_EQUIPPED_COSMETICS },
  });
  const p2 = manager.joinRoom(p1.roomCode, 'SousChef', 'yuzu', 1001, {
    profileId: prof2.profile.profileId,
    cosmetics: { ...DEFAULT_EQUIPPED_COSMETICS, apron: 'pizza_apron' },
  });
  const p3 = manager.joinRoom(p1.roomCode, 'BakerChef', 'taro', 1002);

  assert.equal(LOBBY_CHAT_PRESETS.length, 6);

  // Preset chat validation, active bubble, cooldown, and 25-entry cap
  assert.throws(
    () => manager.sendLobbyChat(p1.roomCode, p1.playerId, 'nonexistent_phrase', 2000),
    (err: { code?: string }) => err.code === 'INVALID_CHAT_PRESET'
  );

  const chat1 = manager.sendLobbyChat(p1.roomCode, p1.playerId, 'lets_cook', 2000);
  assert.equal(chat1.text, "Let's cook!");
  assert.throws(
    () => manager.sendLobbyChat(p1.roomCode, p1.playerId, 'im_hungry', 2200),
    (err: { code?: string }) => err.code === 'CHAT_COOLDOWN'
  );

  // Fill > 25 messages cleanly across cooldown steps
  for (let i = 0; i < 28; i++) {
    manager.sendLobbyChat(
      p1.roomCode,
      p2.playerId,
      LOBBY_CHAT_PRESETS[i % LOBBY_CHAT_PRESETS.length].id,
      5000 + i * (LOBBY_CHAT_COOLDOWN_MS + 10)
    );
  }
  const lastChatAt = 5000 + 27 * (LOBBY_CHAT_COOLDOWN_MS + 10);
  const chatRoom = manager.getRoomState(p1.roomCode, lastChatAt + 100)!;
  assert.equal(chatRoom.lobbyChat.length, 25);
  assert.ok(chatRoom.players[1].activeLobbyBubble);
  // And after LOBBY_CHAT_BUBBLE_MS expires, activeLobbyBubble clears cleanly
  const chatRoomExpired = manager.getRoomState(p1.roomCode, lastChatAt + 5000)!;
  assert.equal(chatRoomExpired.players[1].activeLobbyBubble, null);

  // Countdown starts only when all 3 players are connected & ready
  manager.toggleReady(p1.roomCode, p1.playerId, true, 60_000);
  manager.toggleReady(p1.roomCode, p2.playerId, true, 60_100);
  assert.equal(manager.getRoomState(p1.roomCode, 60_150)!.lobbyCountdownActive, false);

  const allReadyState = manager.toggleReady(p1.roomCode, p3.playerId, true, 60_200);
  assert.equal(allReadyState.lobbyCountdownActive, true);
  assert.equal(allReadyState.lobbyCountdownEndsAt, 64_200);

  // Unready cancels countdown immediately
  const unreadiedState = manager.toggleReady(p1.roomCode, p2.playerId, false, 60_500);
  assert.equal(unreadiedState.lobbyCountdownActive, false);
  assert.equal(unreadiedState.lobbyCountdownEndsAt, null);

  // Re-ready starts countdown; disconnecting cancels countdown & blocks startMatch until reconnected
  manager.toggleReady(p1.roomCode, p2.playerId, true, 61_000);
  assert.equal(manager.getRoomState(p1.roomCode, 61_100)!.lobbyCountdownActive, true);

  manager.handleDisconnect(p1.roomCode, p2.playerId, 61_500);
  const disconnectedState = manager.getRoomState(p1.roomCode, 61_500)!;
  assert.equal(disconnectedState.lobbyCountdownActive, false);
  assert.equal(disconnectedState.players[1].connected, false);
  assert.equal(disconnectedState.players[1].ready, true);
  assert.throws(
    () => manager.startMatch(p1.roomCode, p1.playerId, 61_600),
    (err: { code?: string }) => err.code === 'PLAYERS_NOT_CONNECTED'
  );

  // Reconnect preserves station, cosmetics, and ready status, and resumes countdown
  const reconnected = manager.reconnectPlayer(p1.roomCode, p2.playerToken, 62_000);
  assert.equal(reconnected.state.players.length, 3);
  assert.equal(reconnected.state.players[1].cosmetics.apron, 'pizza_apron');
  assert.equal(reconnected.state.players[1].ready, true);
  assert.equal(reconnected.state.lobbyCountdownActive, true);

  // Completing countdown launches ROUND_REVEAL cleanly
  manager.completeLobbyCountdown(p1.roomCode, 66_000);
  const revealed = manager.getRoomState(p1.roomCode, 66_000)!;
  assert.equal(revealed.phase, 'ROUND_REVEAL');
  assert.equal(revealed.lobbyCountdownActive, false);
});

test('3 real WebSocket clients test Party Lobby joins, preset chat, emotes, countdown cancel/reconnect, auto-start, and room isolation', async () => {
  const server = createKitchenPanicServer({
    useEngineTimers: true,
    lobbyCountdownMs: 180,
    profileStorePath: null,
  });
  await new Promise<void>((resolve) => server.httpServer.listen(0, '127.0.0.1', resolve));
  const address = server.httpServer.address();
  assert.ok(address && typeof address === 'object');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  const wsUrl = `ws://127.0.0.1:${address.port}/ws`;

  // Verify catalog exposes the 6 preset chat phrases
  const catalogRes = await fetch(`${baseUrl}/api/catalog`);
  assert.equal(catalogRes.status, 200);
  const catalogJson = (await catalogRes.json()) as { lobbyChatPresets: Array<{ id: string }> };
  assert.equal(catalogJson.lobbyChatPresets.length, 6);

  const c1 = await connectTestClient(wsUrl);
  const c2 = await connectTestClient(wsUrl);
  const c3 = await connectTestClient(wsUrl);
  const roomBHost = await connectTestClient(wsUrl);
  let c2Reconnected: Awaited<ReturnType<typeof connectTestClient>> | null = null;

  try {
    // Authenticate C1 and C2 and unlock cosmetics cleanly on the server
    c1.ws.send(JSON.stringify({ type: 'auth_profile' }));
    c2.ws.send(JSON.stringify({ type: 'auth_profile' }));
    await Promise.all([
      c1.nextMessage((m) => m.type === 'profile_state'),
      c2.nextMessage((m) => m.type === 'profile_state'),
    ]);

    c1.ws.send(JSON.stringify({ type: 'claim_daily_reward' }));
    c2.ws.send(JSON.stringify({ type: 'claim_daily_reward' }));
    await Promise.all([
      c1.nextMessage((m) => m.type === 'profile_state' && m.dailyCoinsGranted === DAILY_LOGIN_COINS),
      c2.nextMessage((m) => m.type === 'profile_state' && m.dailyCoinsGranted === DAILY_LOGIN_COINS),
    ]);

    // C1 unlocks bunny_ears (120? 60+50=110 -> let's buy scarfs/glasses/sleepy or pizza_apron=70, sleepy=40); C2 unlocks pizza_apron (70)
    c1.ws.send(JSON.stringify({ type: 'purchase_cosmetic', cosmeticId: 'bows' }));
    c2.ws.send(JSON.stringify({ type: 'purchase_cosmetic', cosmeticId: 'pizza_apron' }));
    await Promise.all([
      c1.nextMessage((m) => m.type === 'profile_state' && m.profile.unlockedCosmeticIds.includes('bows')),
      c2.nextMessage(
        (m) => m.type === 'profile_state' && m.profile.unlockedCosmeticIds.includes('pizza_apron')
      ),
    ]);

    c1.ws.send(
      JSON.stringify({
        type: 'equip_cosmetics',
        cosmetics: { ...DEFAULT_EQUIPPED_COSMETICS, accessory: 'bows' },
      })
    );
    c2.ws.send(
      JSON.stringify({
        type: 'equip_cosmetics',
        cosmetics: { ...DEFAULT_EQUIPPED_COSMETICS, apron: 'pizza_apron' },
      })
    );
    await Promise.all([
      c1.nextMessage((m) => m.type === 'profile_state' && m.profile.equippedCosmetics.accessory === 'bows'),
      c2.nextMessage((m) => m.type === 'profile_state' && m.profile.equippedCosmetics.apron === 'pizza_apron'),
    ]);

    // Room B created independently to assert zero cross-room bleedover
    roomBHost.ws.send(JSON.stringify({ type: 'create_room', playerName: 'IsolatedHost', chefId: 'olive' }));
    const roomBSess = (await roomBHost.nextMessage(
      (m) => m.type === 'session_established'
    )) as Extract<ServerMessage, { type: 'session_established' }>;

    // Client 1 creates Room A
    c1.ws.send(
      JSON.stringify({
        type: 'create_room',
        playerName: 'ChefHost',
        chefId: 'mochi',
        cosmetics: { ...DEFAULT_EQUIPPED_COSMETICS, accessory: 'bows' },
      })
    );
    const s1 = (await c1.nextMessage(
      (m) => m.type === 'session_established'
    )) as Extract<ServerMessage, { type: 'session_established' }>;
    const roomCode = s1.roomCode;
    assert.notEqual(roomCode, roomBSess.roomCode);

    // Client 2 & 3 join -> verify celebratory lobby_player_joined event
    c2.ws.send(
      JSON.stringify({
        type: 'join_room',
        roomCode,
        playerName: 'ChefTwo',
        chefId: 'yuzu',
        cosmetics: { ...DEFAULT_EQUIPPED_COSMETICS, apron: 'pizza_apron' },
      })
    );
    const [s2, joined2] = (await Promise.all([
      c2.nextMessage((m) => m.type === 'session_established'),
      c1.nextMessage((m) => m.type === 'lobby_player_joined' && m.playerName === 'ChefTwo'),
    ])) as [
      Extract<ServerMessage, { type: 'session_established' }>,
      Extract<ServerMessage, { type: 'lobby_player_joined' }>,
    ];
    assert.equal(joined2.chefId, 'yuzu');

    c3.ws.send(JSON.stringify({ type: 'join_room', roomCode, playerName: 'ChefThree', chefId: 'taro' }));
    await Promise.all([
      c3.nextMessage((m) => m.type === 'session_established'),
      c1.nextMessage((m) => m.type === 'lobby_player_joined' && m.playerName === 'ChefThree'),
    ]);

    // Preset chat broadcasts to Room A sockets + enforces cooldown
    c2.ws.send(JSON.stringify({ type: 'send_lobby_chat', presetId: 'where_pizza' }));
    const [chat1, chat3] = (await Promise.all([
      c1.nextMessage((m) => m.type === 'lobby_chat_message' && m.message.presetId === 'where_pizza'),
      c3.nextMessage((m) => m.type === 'lobby_chat_message' && m.message.presetId === 'where_pizza'),
    ])) as Array<Extract<ServerMessage, { type: 'lobby_chat_message' }>>;
    assert.equal(chat1.message.text, 'Where is my pizza?');
    assert.equal(chat3.message.playerName, 'ChefTwo');

    c2.ws.send(JSON.stringify({ type: 'send_lobby_chat', presetId: 'lets_cook' }));
    const chatCooldownErr = (await c2.nextMessage(
      (m) => m.type === 'error' && m.code === 'CHAT_COOLDOWN'
    )) as Extract<ServerMessage, { type: 'error' }>;
    assert.equal(chatCooldownErr.code, 'CHAT_COOLDOWN');

    // Wave & dance emotes broadcast cleanly in lobby
    c1.ws.send(JSON.stringify({ type: 'send_emote', emoteId: 'wave' }));
    await Promise.all([
      c2.nextMessage((m) => m.type === 'emote_triggered' && m.emote.emoteId === 'wave'),
      c3.nextMessage((m) => m.type === 'emote_triggered' && m.emote.emoteId === 'wave'),
    ]);

    // Ready up all 3 -> countdown starts; unready immediately cancels countdown
    c1.ws.send(JSON.stringify({ type: 'toggle_ready', ready: true }));
    c2.ws.send(JSON.stringify({ type: 'toggle_ready', ready: true }));
    c3.ws.send(JSON.stringify({ type: 'toggle_ready', ready: true }));
    const countdownStarted = (await c1.nextMessage(
      (m) => m.type === 'room_state' && m.state.lobbyCountdownActive
    )) as Extract<ServerMessage, { type: 'room_state' }>;
    assert.equal(countdownStarted.state.phase, 'LOBBY');

    c3.ws.send(JSON.stringify({ type: 'toggle_ready', ready: false }));
    await c1.nextMessage(
      (m) =>
        m.type === 'room_state' &&
        m.state.players.length === 3 &&
        !m.state.lobbyCountdownActive &&
        m.state.players[2].ready === false
    );

    // Re-ready triggers countdown, then C2 disconnects -> pauses countdown & holds station
    c3.ws.send(JSON.stringify({ type: 'toggle_ready', ready: true }));
    await c1.nextMessage(
      (m) => m.type === 'room_state' && m.state.players.length === 3 && m.state.lobbyCountdownActive
    );

    c2.ws.close();
    const afterDisconnect = (await c1.nextMessage(
      (m) =>
        m.type === 'room_state' &&
        m.state.players.length === 3 &&
        !m.state.lobbyCountdownActive &&
        m.state.players[1].connected === false
    )) as Extract<ServerMessage, { type: 'room_state' }>;
    assert.equal(afterDisconnect.state.players[1].ready, true);
    assert.equal(afterDisconnect.state.players[1].cosmetics.apron, 'pizza_apron');

    // C2 reconnects -> no duplicate player slot, cosmetics & ready preserved, countdown completes into ROUND_REVEAL!
    c2Reconnected = await connectTestClient(wsUrl);
    c2Reconnected.ws.send(
      JSON.stringify({ type: 'reconnect_room', roomCode, playerToken: s2.playerToken })
    );
    const s2Recon = (await c2Reconnected.nextMessage(
      (m) => m.type === 'session_established'
    )) as Extract<ServerMessage, { type: 'session_established' }>;
    assert.equal(s2Recon.state.players.length, 3);
    assert.equal(s2Recon.state.players[1].cosmetics.apron, 'pizza_apron');

    const [reveal1, reveal2, reveal3] = (await Promise.all([
      c1.nextMessage((m) => m.type === 'room_state' && m.state.phase === 'ROUND_REVEAL'),
      c2Reconnected.nextMessage((m) => m.type === 'room_state' && m.state.phase === 'ROUND_REVEAL'),
      c3.nextMessage((m) => m.type === 'room_state' && m.state.phase === 'ROUND_REVEAL'),
    ])) as Array<Extract<ServerMessage, { type: 'room_state' }>>;

    assert.equal(reveal1.state.roundNumber, 1);
    assert.equal(reveal2.state.players.length, 3);
    assert.equal(reveal3.state.players[0].cosmetics.accessory, 'bows');

    // Room B remained isolated in LOBBY with 1 chef and 0 chat messages from Room A
    const roomBState = server.roomManager.getRoomState(roomBSess.roomCode)!;
    assert.equal(roomBState.phase, 'LOBBY');
    assert.equal(roomBState.players.length, 1);
    assert.equal(roomBState.lobbyChat.length, 0);
  } finally {
    c1.ws.close();
    c2.ws.close();
    c3.ws.close();
    roomBHost.ws.close();
    c2Reconnected?.ws.close();
    await server.close();
  }
});

test('Audio preferences normalize cleanly, compute gains, select tracks, and suppress reconnect replay', () => {
  const normalized = normalizeSoundSettings({
    masterVolume: 1.8,
    musicVolume: -0.4,
    sfxVolume: 0.723,
    muted: false,
    musicEnabled: true,
    sfxEnabled: false,
  });
  assert.equal(normalized.masterVolume, 1);
  assert.equal(normalized.musicVolume, 0);
  assert.equal(normalized.sfxVolume, 0.72);
  assert.equal(normalized.sfxEnabled, false);

  const gains = computeEffectiveGains({
    ...normalized,
    musicVolume: 0.6,
    sfxVolume: 0.8,
    sfxEnabled: false,
  });
  assert.equal(gains.masterGain, 1);
  assert.equal(gains.musicGain, 0.6);
  assert.equal(gains.sfxGain, 0);

  const mutedGains = computeEffectiveGains({ ...normalized, muted: true });
  assert.deepEqual(mutedGains, { masterGain: 0, musicGain: 0, sfxGain: 0 });

  assert.equal(resolveDesiredMusicTrack({ roomState: null, secondsLeft: 0 }), 'landing');
  assert.equal(
    resolveDesiredMusicTrack({
      roomState: { phase: 'LOBBY', activeDisaster: null, disasterEnded: false },
      secondsLeft: 0,
    }),
    'lobby'
  );
  assert.equal(
    resolveDesiredMusicTrack({
      roomState: { phase: 'COOKING', activeDisaster: null, disasterEnded: false },
      secondsLeft: 20,
    }),
    'cooking'
  );
  assert.equal(
    resolveDesiredMusicTrack({
      roomState: {
        phase: 'COOKING',
        activeDisaster: KITCHEN_DISASTERS[0],
        disasterEnded: false,
      },
      secondsLeft: 20,
    }),
    'chaos'
  );
  assert.equal(
    resolveDesiredMusicTrack({
      roomState: { phase: 'COOKING', activeDisaster: null, disasterEnded: false },
      secondsLeft: 5,
    }),
    'final_countdown'
  );
  assert.equal(
    resolveDesiredMusicTrack({
      roomState: { phase: 'MATCH_RESULTS', activeDisaster: null, disasterEnded: false },
      secondsLeft: 0,
    }),
    'celebration'
  );

  const deduper = new EventSoundDeduper();
  assert.equal(deduper.shouldPlay('disaster:ROOM1:1:STOVE_FIRE'), true);
  assert.equal(deduper.shouldPlay('disaster:ROOM1:1:STOVE_FIRE'), false);
  for (let i = 0; i < 300; i++) {
    deduper.shouldPlay(`evt_${i}`);
  }
  assert.equal(deduper.shouldPlay('evt_299'), false);
});

test('UTC daily/weekly mission resets, 1-day streak grace, duplicate claim guard, and achievement unlocks', () => {
  const store = new ProfileStore({ storageFilePath: null });
  const day1 = Date.UTC(2026, 2, 10, 12, 0, 0);
  const auth = store.authenticateProfile(undefined, undefined, day1);
  const profileId = auth.profile.profileId;

  const firstMission = auth.profile.dailyMissions[0];
  assert.ok(firstMission);
  assert.equal(auth.profile.dailyMissions.length, 3);
  assert.ok(auth.profile.weeklyMissions.length >= 3);

  // Day 1 -> Day 3 (diff = 2 days): 1-day grace window keeps streak advancing without hard reset
  const day3 = Date.UTC(2026, 2, 12, 12, 0, 0);
  const graceLogin = store.authenticateProfile(profileId, auth.profileToken, day3);
  assert.equal(graceLogin.profile.streak.streakPaused, true);
  assert.equal(graceLogin.profile.streak.loginStreak, 2);
  // Daily missions reset for new UTC day
  assert.notEqual(graceLogin.profile.dailyMissions[0].resetKey, firstMission.resetKey);

  // Day 3 -> Day 6 (>2 days): resets streak cleanly to 1
  const day6 = Date.UTC(2026, 2, 15, 12, 0, 0);
  const brokenLogin = store.authenticateProfile(profileId, auth.profileToken, day6);
  assert.equal(brokenLogin.profile.streak.loginStreak, 1);

  // Record a winning match and test mission & achievement unlocks + duplicate claim guard
  const matchAt = Date.UTC(2026, 2, 15, 13, 0, 0);
  const summary = store.grantMatchRewards(profileId, {
    matchInstanceId: 'match-utc-1',
    roomCode: 'UTC001',
    playerId: 'p1',
    mode: 'standard',
    isRanked: true,
    rank: 1,
    score: 680,
    completedRecipes: 5,
    disastersSurvived: 3,
    chefId: 'mochi',
    recipeIds: ['cheese_pizza', 'burger', 'ramen', 'tacos', 'waffles'],
    bonusIngredients: 3,
    noMissMatch: true,
    fastestDishSeconds: 9,
    totalCookSeconds: 60,
    fastSubmits: 2,
    awardsEarnedCount: 1,
    teammateProfileIds: ['friend-a', 'friend-b'],
    comebackWin: true,
    seasonalDishesCount: 0,
    now: matchAt,
  });
  assert.ok(summary);
  assert.ok(summary.profile.xp > 0);
  assert.ok(summary.reward.newlyUnlockedAchievements.length > 0);

  // Duplicate matchInstanceId never double-grants rewards or stats
  const dupSummary = store.grantMatchRewards(profileId, {
    matchInstanceId: 'match-utc-1',
    roomCode: 'UTC001',
    playerId: 'p1',
    mode: 'standard',
    isRanked: true,
    rank: 1,
    score: 680,
    completedRecipes: 5,
    disastersSurvived: 3,
    chefId: 'mochi',
    recipeIds: ['cheese_pizza'],
    bonusIngredients: 1,
    noMissMatch: true,
    fastestDishSeconds: 9,
    totalCookSeconds: 20,
    awardsEarnedCount: 1,
    teammateProfileIds: [],
    comebackWin: false,
    seasonalDishesCount: 0,
    now: matchAt + 1000,
  });
  assert.equal(dupSummary, null);

  const reloaded = store.authenticateProfile(profileId, auth.profileToken, matchAt + 2000).profile;
  const completedDaily = reloaded.dailyMissions.find((m) => m.completed && !m.claimed);
  if (completedDaily) {
    const claimed = store.claimMissionReward(profileId, 'daily', completedDaily.id, matchAt + 3000);
    assert.ok(claimed.profile.coins > reloaded.coins);
    assert.throws(
      () => store.claimMissionReward(profileId, 'daily', completedDaily.id, matchAt + 3100),
      (err: { code?: string }) => err.code === 'MISSION_ALREADY_CLAIMED'
    );
  }
});

test('Spectator mode preserves bowl privacy, blocks gameplay mutations, toggles allowSpectators, and emits match highlights', async () => {
  const server = createKitchenPanicServer({
    useEngineTimers: false,
    profileStorePath: null,
    communityStorePath: null,
  });
  await new Promise<void>((resolve) => server.httpServer.listen(0, '127.0.0.1', resolve));
  const address = server.httpServer.address();
  assert.ok(address && typeof address === 'object');
  const wsUrl = `ws://127.0.0.1:${address.port}/ws`;

  const p1 = await connectTestClient(wsUrl);
  const p2 = await connectTestClient(wsUrl);
  const p3 = await connectTestClient(wsUrl);
  const spec = await connectTestClient(wsUrl);

  try {
    p1.ws.send(JSON.stringify({ type: 'create_room', playerName: 'HostOne', chefId: 'mochi' }));
    const s1 = (await p1.nextMessage((m) => m.type === 'session_established')) as Extract<
      ServerMessage,
      { type: 'session_established' }
    >;
    const roomCode = s1.roomCode;

    p2.ws.send(JSON.stringify({ type: 'join_room', roomCode, playerName: 'ChefTwo', chefId: 'yuzu' }));
    p3.ws.send(JSON.stringify({ type: 'join_room', roomCode, playerName: 'ChefThree', chefId: 'taro' }));
    await Promise.all([
      p2.nextMessage((m) => m.type === 'session_established'),
      p3.nextMessage((m) => m.type === 'session_established'),
    ]);

    // Host disables spectators -> join_spectator rejected, then re-enables -> allowed
    p1.ws.send(JSON.stringify({ type: 'toggle_allow_spectators', allow: false }));
    await p1.nextMessage((m) => m.type === 'room_state' && m.state.allowSpectators === false);

    spec.ws.send(JSON.stringify({ type: 'join_spectator', roomCode, spectatorName: 'Watcher' }));
    const denied = (await spec.nextMessage((m) => m.type === 'error')) as Extract<
      ServerMessage,
      { type: 'error' }
    >;
    assert.equal(denied.code, 'SPECTATORS_DISABLED');

    p1.ws.send(JSON.stringify({ type: 'toggle_allow_spectators', allow: true }));
    await p1.nextMessage((m) => m.type === 'room_state' && m.state.allowSpectators === true);

    spec.ws.send(JSON.stringify({ type: 'join_spectator', roomCode, spectatorName: 'Watcher' }));
    const specSess = (await spec.nextMessage(
      (m) => m.type === 'spectator_session_established'
    )) as Extract<ServerMessage, { type: 'spectator_session_established' }>;
    assert.equal(specSess.state.players.length, 3);
    assert.equal(specSess.state.spectatorCount, 1);

    // Spectator cannot mutate gameplay
    spec.ws.send(JSON.stringify({ type: 'select_ingredient', ingredientId: 'mozzarella' }));
    const forbidden = (await spec.nextMessage((m) => m.type === 'error')) as Extract<
      ServerMessage,
      { type: 'error' }
    >;
    assert.equal(forbidden.code, 'SPECTATOR_FORBIDDEN');

    // Ready all 3 chefs & start match
    p1.ws.send(JSON.stringify({ type: 'toggle_ready', ready: true }));
    p2.ws.send(JSON.stringify({ type: 'toggle_ready', ready: true }));
    p3.ws.send(JSON.stringify({ type: 'toggle_ready', ready: true }));
    await p1.nextMessage((m) => m.type === 'room_state' && m.state.players.every((p) => p.ready));
    server.roomManager.startMatch(roomCode, s1.playerId, 50_000);
    server.roomManager.beginCookingPhase(roomCode, 51_000);

    const hostState = server.roomManager.getRoomState(roomCode, 51_100, s1.playerId)!;
    const ing = hostState.currentRecipe!.requiredIngredients[0];

    // P1 picks ingredient -> spectator sees bowlPrivate: true & empty unsubmitted bowl!
    p1.ws.send(JSON.stringify({ type: 'select_ingredient', ingredientId: ing }));
    const specSaw = (await spec.nextMessage(
      (m) => m.type === 'room_state' && m.state.players[0].bowlCount === 1
    )) as Extract<ServerMessage, { type: 'room_state' }>;
    assert.equal(specSaw.state.players[0].bowlPrivate, true);
    assert.deepEqual(specSaw.state.players[0].bowl, []);

    // Spectator reaction broadcasts cleanly
    spec.ws.send(JSON.stringify({ type: 'send_spectator_reaction', reactionId: 'lets_go' }));
    const reactionEvt = (await p1.nextMessage(
      (m) => m.type === 'spectator_reaction_triggered'
    )) as Extract<ServerMessage, { type: 'spectator_reaction_triggered' }>;
    assert.equal(reactionEvt.reaction.reactionId, 'lets_go');

    // Play through remaining rounds quickly and verify Match Highlights are populated
    for (let r = 1; r <= TOTAL_ROUNDS; r++) {
      if (r > 1) {
        server.roomManager.beginCookingPhase(roomCode, 52_000 + r * 5000);
      }
      const st = server.roomManager.getRoomState(roomCode, 52_500 + r * 5000, s1.playerId)!;
      const rec = st.currentRecipe!;
      for (const req of rec.requiredIngredients) {
        try {
          server.roomManager.selectIngredient(roomCode, s1.playerId, req, 52_600 + r * 5000);
        } catch {
          // already selected first item on round 1
        }
      }
      server.roomManager.submitDish(roomCode, s1.playerId, 52_700 + r * 5000);
      server.roomManager.finishCookingPhase(roomCode, 53_000 + r * 5000);
      server.roomManager.advanceAfterRoundResults(roomCode, 53_500 + r * 5000);
    }

    const finalSpecState = server.roomManager.getRoomState(roomCode, 90_000, null)!;
    assert.equal(finalSpecState.phase, 'MATCH_RESULTS');
    assert.ok(finalSpecState.matchHighlights.length >= 1);
  } finally {
    p1.ws.close();
    p2.ws.close();
    p3.ws.close();
    spec.ws.close();
    await server.close();
  }
});

test('Leaderboards exclude custom unranked matches, handle ties, support friends filter, recovery passkeys, export & delete', () => {
  const store = new ProfileStore({ storageFilePath: null });
  const now = Date.UTC(2026, 4, 1, 10, 0, 0);
  const a1 = store.authenticateProfile(undefined, undefined, now);
  const a2 = store.authenticateProfile(undefined, undefined, now);
  const a3 = store.authenticateProfile(undefined, undefined, now);

  store.updateAccountProfile(a1.profile.profileId, { displayName: 'TieAlpha' }, now);
  store.updateAccountProfile(a2.profile.profileId, { displayName: 'TieBeta' }, now);
  store.updateAccountProfile(a3.profile.profileId, { displayName: 'CustomOnlyChef' }, now);

  store.addFriendByCode(a1.profile.profileId, a2.profile.friendCode, now);

  // Ranked matches for a1 & a2 (exact tie at 500)
  store.grantMatchRewards(a1.profile.profileId, {
    matchInstanceId: 'lb-1',
    roomCode: 'LB0001',
    playerId: 'p1',
    mode: 'standard',
    isRanked: true,
    rank: 1,
    score: 500,
    completedRecipes: 4,
    disastersSurvived: 2,
    chefId: 'mochi',
    recipeIds: ['cheese_pizza'],
    bonusIngredients: 2,
    noMissMatch: true,
    fastestDishSeconds: 10,
    totalCookSeconds: 40,
    awardsEarnedCount: 1,
    teammateProfileIds: [],
    comebackWin: false,
    seasonalDishesCount: 0,
    now: now + 1000,
  });
  store.grantMatchRewards(a2.profile.profileId, {
    matchInstanceId: 'lb-2',
    roomCode: 'LB0002',
    playerId: 'p2',
    mode: 'standard',
    isRanked: true,
    rank: 1,
    score: 500,
    completedRecipes: 4,
    disastersSurvived: 2,
    chefId: 'yuzu',
    recipeIds: ['burger'],
    bonusIngredients: 1,
    noMissMatch: true,
    fastestDishSeconds: 11,
    totalCookSeconds: 44,
    awardsEarnedCount: 0,
    teammateProfileIds: [],
    comebackWin: false,
    seasonalDishesCount: 0,
    now: now + 2000,
  });

  // Custom unranked match with higher score MUST NOT enter Ranked Leaderboards
  store.grantMatchRewards(a3.profile.profileId, {
    matchInstanceId: 'lb-3-custom',
    roomCode: 'LB0003',
    playerId: 'p3',
    mode: 'chaos',
    isRanked: false,
    rank: 1,
    score: 9999,
    completedRecipes: 10,
    disastersSurvived: 8,
    chefId: 'taro',
    recipeIds: ['ramen'],
    bonusIngredients: 5,
    noMissMatch: true,
    fastestDishSeconds: 5,
    totalCookSeconds: 20,
    awardsEarnedCount: 2,
    teammateProfileIds: [],
    comebackWin: false,
    seasonalDishesCount: 0,
    now: now + 3000,
  });

  const lb = store.getLeaderboard({
    metric: 'score',
    period: 'daily',
    viewerProfileId: a1.profile.profileId,
    friendsOnly: false,
    page: 1,
    pageSize: 10,
    now: now + 4000,
  });
  assert.equal(lb.entries.length, 2);
  assert.equal(lb.entries[0].rank, 1);
  assert.equal(lb.entries[1].rank, 1);
  assert.equal(lb.entries[0].isTied, true);
  assert.ok(lb.entries.every((e) => e.profileId !== a3.profile.profileId));

  // Friends-only leaderboard works cleanly
  const friendsLb = store.getLeaderboard({
    metric: 'score',
    period: 'all_time',
    viewerProfileId: a1.profile.profileId,
    friendsOnly: true,
    page: 1,
    pageSize: 10,
    now: now + 4000,
  });
  assert.equal(friendsLb.entries.length, 2);

  // Single-use recovery passkey rotates token and invalidates old token
  const passkey = store.generateRecoveryCode(a1.profile.profileId, now + 5000);
  assert.match(passkey.recoveryCode, /^KP-[A-Z0-9]{8}-[A-Z0-9]{8}$/);
  const redeemed = store.redeemRecoveryCode(passkey.recoveryCode, now + 6000);
  assert.equal(redeemed.profile.profileId, a1.profile.profileId);
  assert.notEqual(redeemed.profileToken, a1.profileToken);

  assert.throws(
    () => store.redeemRecoveryCode(passkey.recoveryCode, now + 7000),
    (err: { code?: string }) => err.code === 'RECOVERY_CODE_INVALID'
  );

  // Sanitized JSON export omits profileToken / private credentials
  const exported = store.exportPlayerData(a1.profile.profileId, now + 8000);
  assert.equal(exported.profileId, a1.profile.profileId);
  assert.equal('profileToken' in exported, false);
  assert.equal('recoveryCodeHash' in exported, false);

  // Account deletion requires exact 'DELETE' confirmation and permanently removes account
  assert.throws(
    () => store.deleteAccount(a1.profile.profileId, 'NOPE'),
    (err: { code?: string }) => err.code === 'CONFIRM_REQUIRED'
  );
  store.deleteAccount(a1.profile.profileId, 'DELETE');
  assert.equal(store.getPublicProfile(a1.profile.profileId), null);
});

test('Special modes, seasonal UTC schedule, host transfer, community ratings/auto-hide, and blocked invites work accurately', () => {
  const ps = new ProfileStore({ storageFilePath: null });
  const cs = new CommunityStore({ storageFilePath: null });
  const rm = new RoomManager({}, { useTimers: false, profileStore: ps, communityStore: cs });

  // Seasonal UTC check (Summer Kitchen Party = July 1..15)
  const summerDay = Date.UTC(2026, 6, 5, 12, 0, 0);
  const season = resolveActiveSeasonalEvent(summerDay);
  assert.equal(season.activeEvent?.id, 'summer_party');

  // Special mode teamwork tracks shared teamScore across players
  const p1 = ps.authenticateProfile();
  const p2 = ps.authenticateProfile();
  const p3 = ps.authenticateProfile();

  const host = rm.createRoom('CoopHost', 'mochi', 1000, {
    profileId: p1.profile.profileId,
    gameConfig: { mode: 'teamwork', rounds: 3, cookingSeconds: 15 },
  });
  const j2 = rm.joinRoom(host.roomCode, 'CoopTwo', 'yuzu', 1010, {
    profileId: p2.profile.profileId,
  });
  const j3 = rm.joinRoom(host.roomCode, 'CoopThree', 'taro', 1020, {
    profileId: p3.profile.profileId,
  });

  // Host leaves in lobby -> host automatically transfers cleanly
  rm.leaveRoom(host.roomCode, host.playerId, 1030);
  const afterLeave = rm.getRoomState(host.roomCode, 1035);
  assert.ok(afterLeave);
  assert.equal(afterLeave.players.length, 2);
  assert.equal(afterLeave.players[0].isHost, true);

  // Blocked user cannot send friend/room invite
  ps.blockPlayer(p1.profile.profileId, p2.profile.profileId);
  const canInvite = ps.canInviteTarget(p2.profile.profileId, p1.profile.profileId);
  assert.equal(canInvite.ok, false);

  // Start teamwork match with j2 as new host
  rm.joinRoom(host.roomCode, 'CoopFour', 'peach', 1040);
  rm.toggleReady(host.roomCode, j2.playerId, true, 1050);
  rm.toggleReady(host.roomCode, j3.playerId, true, 1060);
  const allSt = rm.getRoomState(host.roomCode, 1070)!;
  rm.toggleReady(host.roomCode, allSt.players[2].id, true, 1070);
  rm.startMatch(host.roomCode, j2.playerId, 1080);
  rm.beginCookingPhase(host.roomCode, 1100);
  const roundSt = rm.getRoomState(host.roomCode, 1150, j2.playerId)!;
  for (const ing of roundSt.currentRecipe!.requiredIngredients) {
    rm.selectIngredient(host.roomCode, j2.playerId, ing, 1200);
  }
  rm.submitDish(host.roomCode, j2.playerId, 1300);
  rm.finishCookingPhase(host.roomCode, 1400);
  const postRoundState = rm.getRoomState(host.roomCode, 1450)!;
  assert.ok(postRoundState.teamScore > 0);

  // Community custom preset creation, rating, and report auto-hide threshold (3 reports -> hidden)
  const preset = cs.saveCustomPreset(
    p1.profile.profileId,
    'PresetHost',
    'Spicy 45s Chaos',
    'Balanced party chaos rules',
    { mode: 'chaos', rounds: 5, cookingSeconds: 45 },
    true
  );
  const rated = cs.ratePreset(p2.profile.profileId, preset.id, 5);
  assert.equal(rated.ratingSum / rated.ratingCount, 5);
  assert.equal(rated.ratingCount, 1);

  cs.reportPreset('reporter_1', preset.id, 'test 1');
  cs.reportPreset('reporter_2', preset.id, 'test 2');
  cs.reportPreset('reporter_3', preset.id, 'test 3');
  const hubAfterReports = cs.getCommunityHubData(ps, p1.profile.profileId, [], 1);
  assert.ok(!hubAfterReports.featuredPresets.some((p: CustomRulePreset) => p.id === preset.id));
});

test('Admin auth enforces 401, encrypted BackupManager roundtrips with safety snapshot, and QA Lab passes', async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kp-backup-test-'));
  const backupDir = path.join(tempDir, 'backups');
  const adminSecret = 'test-kitchen-admin-secret-999';

  const server = createKitchenPanicServer({
    useEngineTimers: false,
    profileStorePath: null,
    communityStorePath: null,
    backupDir,
    adminSecret,
  });
  await new Promise<void>((resolve) => server.httpServer.listen(0, '127.0.0.1', resolve));
  const address = server.httpServer.address();
  assert.ok(address && typeof address === 'object');
  const baseUrl = `http://127.0.0.1:${address.port}`;

  try {
    // Unauthenticated admin endpoint MUST return 401
    const unauthRes = await fetch(`${baseUrl}/api/admin/overview`);
    assert.equal(unauthRes.status, 401);

    // Wrong secret rejected
    const badLogin = await fetch(`${baseUrl}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret: 'wrong-secret' }),
    });
    assert.equal(badLogin.status, 401);

    // Valid secret yields signed bearer token
    const goodLogin = await fetch(`${baseUrl}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret: adminSecret }),
    });
    assert.equal(goodLogin.status, 200);
    const { token } = (await goodLogin.json()) as { token: string };
    assert.ok(token);

    // Seed profile & test encrypted BackupManager roundtrip + safety snapshot on restore
    const ps = new ProfileStore({ storageFilePath: null });
    const a1 = ps.authenticateProfile();
    ps.updateAccountProfile(a1.profile.profileId, { displayName: 'BackupChef' });

    const bm = new BackupManager({
      backupDir,
      encryptionKey: 'backup-aes-test-key',
    });
    const meta = bm.createBackup(ps, 'unit_test_snapshot');
    assert.equal(meta.encrypted, true);
    assert.equal(meta.profileCount, 1);

    const validation = bm.validateBackup(meta.id);
    assert.equal(validation.valid, true);

    ps.updateAccountProfile(a1.profile.profileId, { displayName: 'ModifiedBeforeRestore' });
    const restored = bm.restoreBackup(meta.id, ps);
    assert.equal(restored.restoredProfilesCount, 1);
    assert.ok(restored.safetyBackup.id);
    const restoredProfile = ps.authenticateProfile(a1.profile.profileId, a1.profileToken).profile;
    assert.equal(restoredProfile.displayName, 'BackupChef');

    // Run isolated QA & multi-room load suite cleanly via QA module
    const report = runQaSuite({ includeLoadTest: true, scaleRooms: 10 });
    assert.equal(report.failedCount, 0, `QA failures: ${JSON.stringify(report.cases.filter((c) => !c.passed))}`);
    assert.ok(report.passedCount >= 6);
  } finally {
    await server.close();
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

