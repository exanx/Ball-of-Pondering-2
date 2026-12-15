import test from 'node:test';
import assert from 'node:assert/strict';
import { PONDERINGS, VALID_PONDERING_IDS } from '../data/ponderings';
import { ORB_THEMES } from '../types/pondering';
import { STARTER_ORB_ID } from '../data/orbCatalog';
import {
  computeNextStreak,
  computePonderSparkReward,
  formatDailyNumber,
  getMilestoneReached,
  getThemeIndexForThemeId,
  pickNextOrbThemeIndex,
  pickNextPondering,
  sanitizePersistedState,
} from './ponderEngine';

test('dataset contains 1000+ unique ponderings with valid fields', () => {
  assert.ok(PONDERINGS.length >= 1000, `Expected >= 1000 items, got ${PONDERINGS.length}`);

  const uniqueIds = new Set(PONDERINGS.map((item) => item.id));
  assert.equal(uniqueIds.size, PONDERINGS.length, 'IDs must be unique');

  const uniqueTexts = new Set(
    PONDERINGS.map((item) => item.text.trim().toLowerCase())
  );
  assert.equal(uniqueTexts.size, PONDERINGS.length, 'Pondering texts must be unique');
});

test('pickNextPondering prefers unseen entries and avoids immediate repeat', () => {
  const sample = PONDERINGS.slice(0, 4); // ids 1, 2, 3, 4
  const next = pickNextPondering(sample, [1, 2, 3], 1, () => 0);
  assert.equal(next?.id, 4);

  const repeated = pickNextPondering(sample, [1, 2, 3, 4], 1, () => 0);
  assert.equal(repeated?.id, 2);
});

test('pickNextOrbThemeIndex always advances to a different visual theme', () => {
  for (let i = 0; i < ORB_THEMES.length; i += 1) {
    const nextMin = pickNextOrbThemeIndex(i, () => 0);
    const nextMax = pickNextOrbThemeIndex(i, () => 0.99);
    assert.notEqual(nextMin, i);
    assert.notEqual(nextMax, i);
  }
  assert.equal(getThemeIndexForThemeId('aurora'), 1);
  assert.equal(getThemeIndexForThemeId('unknown-theme'), 0);
});

test('computeNextStreak handles first day, same day, consecutive day, and missed day', () => {
  const first = computeNextStreak(null, 0, 0, '2026-12-10');
  assert.deepEqual(first, {
    currentStreak: 1,
    bestStreak: 1,
    lastActiveDate: '2026-12-10',
  });

  const sameDay = computeNextStreak('2026-12-10', 1, 1, '2026-12-10');
  assert.equal(sameDay.currentStreak, 1);

  const nextDay = computeNextStreak('2026-12-10', 1, 1, '2026-12-11');
  assert.equal(nextDay.currentStreak, 2);
  assert.equal(nextDay.bestStreak, 2);

  const afterGap = computeNextStreak('2026-12-11', 5, 5, '2026-12-15');
  assert.equal(afterGap.currentStreak, 1);
  assert.equal(afterGap.bestStreak, 5);
});

test('milestones trigger accurately up to 1000', () => {
  assert.equal(getMilestoneReached(9, 10), 10);
  assert.equal(getMilestoneReached(10, 11), null);
  assert.equal(getMilestoneReached(499, 500), 500);
  assert.equal(getMilestoneReached(999, 1000), 1000);
});

test('computePonderSparkReward grants tap, discovery, and streak bonuses', () => {
  assert.equal(computePonderSparkReward(false, false), 2);
  assert.equal(computePonderSparkReward(true, false), 7);
  assert.equal(computePonderSparkReward(true, true), 10);
});

test('sanitizePersistedState validates liquidGlassEnabled, animationsEnabled, shop fields, and IDs', () => {
  const clean = sanitizePersistedState(
    {
      totalClicks: -5,
      sparks: 42.9,
      ownedOrbIds: ['tessera-cube', 'fake-orb'],
      equippedOrbId: 'unowned-or-invalid',
      discoveredIds: [1, 1, 9999, 'bad'],
      savedIds: [2, -1],
      historyIds: [3, 4],
      currentStreak: 2,
      bestStreak: 7,
      lastActiveDate: '2026-12-14',
      preferences: {
        theme: 'light',
        soundEnabled: false,
        soundStyle: 'harp',
        typewriterEnabled: true,
        liquidGlassEnabled: false,
        animationsEnabled: false,
      },
    },
    VALID_PONDERING_IDS
  );

  assert.equal(clean.totalClicks, 0);
  assert.equal(clean.sparks, 42);
  assert.deepEqual(clean.ownedOrbIds, [STARTER_ORB_ID, 'tessera-cube']);
  assert.equal(clean.equippedOrbId, STARTER_ORB_ID);
  assert.deepEqual(clean.discoveredIds, [1]);
  assert.deepEqual(clean.savedIds, [2]);
  assert.equal(clean.preferences.theme, 'light');
  assert.equal(clean.preferences.soundStyle, 'harp');
  assert.equal(clean.preferences.liquidGlassEnabled, false);
  assert.equal(clean.preferences.animationsEnabled, false);
  assert.equal(formatDailyNumber(7, 500), '#007 of 500');

  const amoled = sanitizePersistedState(
    {
      preferences: {
        theme: 'amoled',
      },
    },
    VALID_PONDERING_IDS
  );
  assert.equal(amoled.preferences.theme, 'amoled');

  const legacy = sanitizePersistedState(
    {
      totalClicks: 10,
      discoveredIds: [1, 2, 3],
    },
    VALID_PONDERING_IDS
  );
  assert.equal(legacy.sparks, 35);
  assert.deepEqual(legacy.ownedOrbIds, [STARTER_ORB_ID]);
});
