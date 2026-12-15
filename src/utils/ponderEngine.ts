import { STARTER_ORB_ID, VALID_ORB_IDS } from '../data/orbCatalog';
import {
  ORB_THEMES,
  PONDERING_CATEGORIES,
  type AppPreferences,
  type OrbTheme,
  type PersistedState,
  type PonderingCategory,
  type PonderingItem,
} from '../types/pondering';

export const MILESTONES = [10, 25, 50, 100, 250, 500, 750, 1000] as const;

export const SPARK_REWARD_PONDER = 2;
export const SPARK_BONUS_DISCOVERY = 5;
export const SPARK_BONUS_STREAK = 3;

export function computePonderSparkReward(
  isNewDiscovery: boolean,
  isNewStreakDay: boolean
): number {
  return (
    SPARK_REWARD_PONDER +
    (isNewDiscovery ? SPARK_BONUS_DISCOVERY : 0) +
    (isNewStreakDay ? SPARK_BONUS_STREAK : 0)
  );
}

export const DEFAULT_PREFERENCES: AppPreferences = {
  theme: 'dark',
  soundEnabled: true,
  soundStyle: 'random',
  typewriterEnabled: true,
  liquidGlassEnabled: true,
  animationsEnabled: true,
  orbOnlyMode: false,
  hasSeenStarterGuide: false,
};

export function createInitialState(): PersistedState {
  return {
    totalClicks: 0,
    sparks: 0,
    ownedOrbIds: [STARTER_ORB_ID],
    equippedOrbId: STARTER_ORB_ID,
    selectedCategory: 'All',
    excludedCategories: [],
    discoveredIds: [],
    savedIds: [],
    historyIds: [],
    currentStreak: 0,
    bestStreak: 0,
    lastActiveDate: null,
    preferences: { ...DEFAULT_PREFERENCES },
  };
}

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getDaysBetweenDateKeys(fromKey: string, toKey: string): number {
  const [fy, fm, fd] = fromKey.split('-').map(Number);
  const [ty, tm, td] = toKey.split('-').map(Number);
  const fromUtc = Date.UTC(fy, fm - 1, fd);
  const toUtc = Date.UTC(ty, tm - 1, td);
  return Math.round((toUtc - fromUtc) / 86_400_000);
}

export function computeNextStreak(
  lastActiveDate: string | null,
  currentStreak: number,
  bestStreak: number,
  todayKey: string = getLocalDateKey()
): { currentStreak: number; bestStreak: number; lastActiveDate: string } {
  if (!lastActiveDate) {
    return {
      currentStreak: 1,
      bestStreak: Math.max(bestStreak, 1),
      lastActiveDate: todayKey,
    };
  }

  const diffDays = getDaysBetweenDateKeys(lastActiveDate, todayKey);
  if (diffDays <= 0) {
    const safeCurrent = Math.max(currentStreak, 1);
    return {
      currentStreak: safeCurrent,
      bestStreak: Math.max(bestStreak, safeCurrent),
      lastActiveDate: diffDays < 0 ? lastActiveDate : todayKey,
    };
  }

  const nextCurrent = diffDays === 1 ? currentStreak + 1 : 1;
  return {
    currentStreak: nextCurrent,
    bestStreak: Math.max(bestStreak, nextCurrent),
    lastActiveDate: todayKey,
  };
}

export function pickNextPondering(
  items: readonly PonderingItem[],
  discoveredIds: readonly number[],
  excludeId: number | null,
  categoryFilter: PonderingCategory | 'All' = 'All',
  rng: () => number = Math.random,
  excludedCategories: readonly PonderingCategory[] = []
): PonderingItem | null {
  const excludedSet = new Set(excludedCategories);
  const scopedItems =
    categoryFilter === 'All'
      ? items.filter((item) => !excludedSet.has(item.category))
      : items.filter((item) => item.category === categoryFilter);
  const activeItems = scopedItems.length > 0 ? scopedItems : items;

  if (activeItems.length === 0) return null;
  if (activeItems.length === 1) return activeItems[0];

  const discoveredSet = new Set(discoveredIds);
  const unseenPool = activeItems.filter(
    (item) => !discoveredSet.has(item.id) && item.id !== excludeId
  );

  if (unseenPool.length > 0) {
    const index = Math.min(
      unseenPool.length - 1,
      Math.floor(rng() * unseenPool.length)
    );
    return unseenPool[index];
  }

  const nonRepeatPool = activeItems.filter((item) => item.id !== excludeId);
  const pool = nonRepeatPool.length > 0 ? nonRepeatPool : activeItems;
  const index = Math.min(pool.length - 1, Math.floor(rng() * pool.length));
  return pool[index];
}

export function countDiscoveredByCategory(
  items: readonly PonderingItem[],
  discoveredIds: readonly number[]
): Record<PonderingCategory, number> {
  const counts = Object.fromEntries(
    PONDERING_CATEGORIES.map((category) => [category, 0])
  ) as Record<PonderingCategory, number>;

  const discoveredSet = new Set(discoveredIds);
  for (const item of items) {
    if (discoveredSet.has(item.id)) {
      counts[item.category] = (counts[item.category] ?? 0) + 1;
    }
  }
  return counts;
}

export function pickNextOrbThemeIndex(
  currentIndex: number,
  rng: () => number = Math.random
): number {
  if (ORB_THEMES.length <= 1) return 0;
  const offset = 1 + Math.floor(rng() * (ORB_THEMES.length - 1));
  return (currentIndex + offset) % ORB_THEMES.length;
}

export function getOrbThemeForItem(
  itemId: number | null,
  fallbackIndex = 0
): OrbTheme {
  if (itemId === null) {
    return ORB_THEMES[fallbackIndex % ORB_THEMES.length];
  }
  return ORB_THEMES[(itemId - 1) % ORB_THEMES.length];
}

export function getThemeIndexForThemeId(themeId: string): number {
  const index = ORB_THEMES.findIndex((theme) => theme.id === themeId);
  return index >= 0 ? index : 0;
}

export function getMilestoneReached(
  previousDiscoveredCount: number,
  nextDiscoveredCount: number
): number | null {
  for (const milestone of MILESTONES) {
    if (
      previousDiscoveredCount < milestone &&
      nextDiscoveredCount >= milestone
    ) {
      return milestone;
    }
  }
  return null;
}

export function sanitizePersistedState(
  raw: unknown,
  validIds: ReadonlySet<number>
): PersistedState {
  const fallback = createInitialState();
  if (!raw || typeof raw !== 'object') return fallback;

  const obj = raw as Record<string, unknown>;
  const sanitizeIdList = (value: unknown): number[] => {
    if (!Array.isArray(value)) return [];
    const unique = new Set<number>();
    for (const entry of value) {
      if (typeof entry === 'number' && validIds.has(entry)) {
        unique.add(entry);
      }
    }
    return Array.from(unique);
  };

  const sanitizeOrbIdList = (value: unknown): string[] => {
    const owned = new Set<string>([STARTER_ORB_ID]);
    if (Array.isArray(value)) {
      for (const entry of value) {
        if (typeof entry === 'string' && VALID_ORB_IDS.has(entry)) {
          owned.add(entry);
        }
      }
    }
    return Array.from(owned);
  };

  const totalClicks =
    typeof obj.totalClicks === 'number' && Number.isFinite(obj.totalClicks)
      ? Math.max(0, Math.floor(obj.totalClicks))
      : 0;
  const discoveredIds = sanitizeIdList(obj.discoveredIds);
  const ownedOrbIds = sanitizeOrbIdList(obj.ownedOrbIds);
  const ownedSet = new Set(ownedOrbIds);
  const equippedOrbId =
    typeof obj.equippedOrbId === 'string' && ownedSet.has(obj.equippedOrbId)
      ? obj.equippedOrbId
      : STARTER_ORB_ID;
  const sparks =
    typeof obj.sparks === 'number' && Number.isFinite(obj.sparks)
      ? Math.max(0, Math.floor(obj.sparks))
      : totalClicks * SPARK_REWARD_PONDER +
        discoveredIds.length * SPARK_BONUS_DISCOVERY;

  const prefsObj =
    obj.preferences && typeof obj.preferences === 'object'
      ? (obj.preferences as Record<string, unknown>)
      : {};

  const soundStyle = prefsObj.soundStyle;
  const validSoundStyles = new Set(['chime', 'harp', 'bell', 'random']);

  const validCategorySet = new Set<string>(PONDERING_CATEGORIES);
  const excludedSet = new Set<PonderingCategory>();
  if (Array.isArray(obj.excludedCategories)) {
    for (const entry of obj.excludedCategories) {
      if (typeof entry === 'string' && validCategorySet.has(entry)) {
        excludedSet.add(entry as PonderingCategory);
      }
    }
  }
  const maxExcluded = Math.max(0, PONDERING_CATEGORIES.length - 1);
  const excludedCategories = Array.from(excludedSet).slice(0, maxExcluded);
  const activeExcludedSet = new Set(excludedCategories);

  const selectedCategory: PonderingCategory | 'All' =
    typeof obj.selectedCategory === 'string' &&
    validCategorySet.has(obj.selectedCategory) &&
    !activeExcludedSet.has(obj.selectedCategory as PonderingCategory)
      ? (obj.selectedCategory as PonderingCategory)
      : 'All';

  return {
    totalClicks,
    sparks,
    ownedOrbIds,
    equippedOrbId,
    selectedCategory,
    excludedCategories,
    discoveredIds,
    savedIds: sanitizeIdList(obj.savedIds),
    historyIds: sanitizeIdList(obj.historyIds).slice(0, 60),
    currentStreak:
      typeof obj.currentStreak === 'number' && Number.isFinite(obj.currentStreak)
        ? Math.max(0, Math.floor(obj.currentStreak))
        : 0,
    bestStreak:
      typeof obj.bestStreak === 'number' && Number.isFinite(obj.bestStreak)
        ? Math.max(0, Math.floor(obj.bestStreak))
        : 0,
    lastActiveDate:
      typeof obj.lastActiveDate === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(obj.lastActiveDate)
        ? obj.lastActiveDate
        : null,
    preferences: {
      theme:
        prefsObj.theme === 'light' || prefsObj.theme === 'amoled'
          ? prefsObj.theme
          : 'dark',
      soundEnabled:
        typeof prefsObj.soundEnabled === 'boolean'
          ? prefsObj.soundEnabled
          : DEFAULT_PREFERENCES.soundEnabled,
      soundStyle:
        typeof soundStyle === 'string' && validSoundStyles.has(soundStyle)
          ? (soundStyle as AppPreferences['soundStyle'])
          : DEFAULT_PREFERENCES.soundStyle,
      typewriterEnabled:
        typeof prefsObj.typewriterEnabled === 'boolean'
          ? prefsObj.typewriterEnabled
          : DEFAULT_PREFERENCES.typewriterEnabled,
      liquidGlassEnabled:
        typeof prefsObj.liquidGlassEnabled === 'boolean'
          ? prefsObj.liquidGlassEnabled
          : DEFAULT_PREFERENCES.liquidGlassEnabled,
      animationsEnabled:
        typeof prefsObj.animationsEnabled === 'boolean'
          ? prefsObj.animationsEnabled
          : DEFAULT_PREFERENCES.animationsEnabled,
      orbOnlyMode:
        typeof prefsObj.orbOnlyMode === 'boolean'
          ? prefsObj.orbOnlyMode
          : DEFAULT_PREFERENCES.orbOnlyMode,
      hasSeenStarterGuide:
        typeof prefsObj.hasSeenStarterGuide === 'boolean'
          ? prefsObj.hasSeenStarterGuide
          : DEFAULT_PREFERENCES.hasSeenStarterGuide,
    },
  };
}

export function formatDailyNumber(id: number): string {
  return `#${String(id).padStart(3, '0')}`;
}
