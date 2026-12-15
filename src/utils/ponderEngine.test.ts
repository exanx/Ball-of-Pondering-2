import test from 'node:test';
import assert from 'node:assert/strict';
import { PONDERINGS, VALID_PONDERING_IDS } from '../data/ponderings';
import { ORB_THEMES, PONDERING_CATEGORIES } from '../types/pondering';
import { STARTER_ORB_ID } from '../data/orbCatalog';
import {
  computeNextStreak,
  computePonderSparkReward,
  countDiscoveredByCategory,
  formatDailyNumber,
  getMilestoneReached,
  getThemeIndexForThemeId,
  pickNextOrbThemeIndex,
  pickNextPondering,
  sanitizePersistedState,
} from './ponderEngine';

test('dataset contains 1650+ unique ponderings, all 16 curated categories, and 170+ jokes', () => {
  assert.ok(PONDERINGS.length >= 1650, `Expected >= 1650 items, got ${PONDERINGS.length}`);
  assert.equal(PONDERING_CATEGORIES.length, 16);

  const uniqueIds = new Set(PONDERINGS.map((item) => item.id));
  assert.equal(uniqueIds.size, PONDERINGS.length, 'IDs must be unique');

  const uniqueTexts = new Set(
    PONDERINGS.map((item) => item.text.trim().toLowerCase())
  );
  assert.equal(uniqueTexts.size, PONDERINGS.length, 'Pondering texts must be unique');

  const counts = new Map<string, number>();
  for (const item of PONDERINGS) {
    counts.set(item.category, (counts.get(item.category) ?? 0) + 1);
  }
  for (const expected of PONDERING_CATEGORIES) {
    assert.ok((counts.get(expected) ?? 0) > 0, `Expected entries for category ${expected}`);
  }
  assert.ok((counts.get('Joke') ?? 0) >= 170, `Expected >= 170 jokes, got ${counts.get('Joke')}`);
  assert.ok((counts.get('Places') ?? 0) >= 40, `Expected >= 40 Places facts, got ${counts.get('Places')}`);
  assert.ok((counts.get('Famous People') ?? 0) >= 40, `Expected >= 40 Famous People facts, got ${counts.get('Famous People')}`);
  assert.ok((counts.get('World Faiths') ?? 0) >= 35, `Expected >= 35 World Faiths facts, got ${counts.get('World Faiths')}`);
  assert.ok((counts.get('Science & Tech') ?? 0) >= 40, `Expected >= 40 Science & Tech facts, got ${counts.get('Science & Tech')}`);
});

test('pickNextPondering prefers unseen entries, filters by category and exclusions, and avoids immediate repeat', () => {
  const sample = PONDERINGS.slice(0, 4); // ids 1, 2, 3, 4 (all Universe)
  const next = pickNextPondering(sample, [1, 2, 3], 1, 'All', () => 0);
  assert.equal(next?.id, 4);

  const repeated = pickNextPondering(sample, [1, 2, 3, 4], 1, 'All', () => 0);
  assert.equal(repeated?.id, 2);

  const jokePick = pickNextPondering(PONDERINGS, [], null, 'Joke', () => 0.35);
  assert.equal(jokePick?.category, 'Joke');

  const animalPick = pickNextPondering(PONDERINGS, [], null, 'Animals', () => 0.25);
  assert.equal(animalPick?.category, 'Animals');

  const placesPick = pickNextPondering(PONDERINGS, [], null, 'Places', () => 0.4);
  assert.equal(placesPick?.category, 'Places');

  const famousPick = pickNextPondering(PONDERINGS, [], null, 'Famous People', () => 0.4);
  assert.equal(famousPick?.category, 'Famous People');

  const twoCategorySample = [
    PONDERINGS.find((item) => item.category === 'Universe')!,
    PONDERINGS.find((item) => item.category === 'Places')!,
  ];
  const filteredPick = pickNextPondering(
    twoCategorySample,
    [],
    null,
    'All',
    () => 0,
    ['Universe']
  );
  assert.equal(filteredPick?.category, 'Places');
});

test('countDiscoveredByCategory tracks discovered entries per category cleanly', () => {
  const firstJoke = PONDERINGS.find((item) => item.category === 'Joke');
  const firstAnimal = PONDERINGS.find((item) => item.category === 'Animals');
  assert.ok(firstJoke && firstAnimal);

  const counts = countDiscoveredByCategory(PONDERINGS, [firstJoke.id, firstAnimal.id]);
  assert.equal(counts.Joke, 1);
  assert.equal(counts.Animals, 1);
  assert.equal(counts.Food, 0);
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
      selectedCategory: 'Joke',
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
        orbOnlyMode: true,
        hasSeenStarterGuide: true,
      },
    },
    VALID_PONDERING_IDS
  );

  assert.equal(clean.totalClicks, 0);
  assert.equal(clean.sparks, 42);
  assert.deepEqual(clean.ownedOrbIds, [STARTER_ORB_ID, 'tessera-cube']);
  assert.equal(clean.equippedOrbId, STARTER_ORB_ID);
  assert.equal(clean.selectedCategory, 'Joke');
  assert.deepEqual(clean.discoveredIds, [1]);
  assert.deepEqual(clean.savedIds, [2]);
  assert.equal(clean.preferences.theme, 'light');
  assert.equal(clean.preferences.soundStyle, 'harp');
  assert.equal(clean.preferences.liquidGlassEnabled, false);
  assert.equal(clean.preferences.animationsEnabled, false);
  assert.equal(clean.preferences.orbOnlyMode, true);
  assert.equal(clean.preferences.hasSeenStarterGuide, true);
  assert.equal(formatDailyNumber(7), '#007');
  assert.equal(formatDailyNumber(1042), '#1042');

  const invalidCategory = sanitizePersistedState(
    {
      selectedCategory: 'NonExistentTopic',
    },
    VALID_PONDERING_IDS
  );
  assert.equal(invalidCategory.selectedCategory, 'All');
  assert.equal(invalidCategory.preferences.orbOnlyMode, false);
  assert.equal(invalidCategory.preferences.hasSeenStarterGuide, false);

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
  assert.deepEqual(legacy.excludedCategories, []);

  const excludedValidation = sanitizePersistedState(
    {
      selectedCategory: 'Universe',
      excludedCategories: [...PONDERING_CATEGORIES, 'FakeCategory'],
    },
    VALID_PONDERING_IDS
  );
  assert.equal(excludedValidation.excludedCategories.length, PONDERING_CATEGORIES.length - 1);
  assert.equal(excludedValidation.selectedCategory, 'All');
});
