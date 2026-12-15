import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Bookmark,
  Gem,
  SlidersHorizontal,
  Sparkles,
  WifiOff,
} from 'lucide-react';
import { usePWA } from './hooks/usePWA';
import {
  ORB_CATALOG_MAP,
  STARTER_ORB_ID,
  getOrbById,
} from './data/orbCatalog';
import {
  PONDERINGS,
  PONDERING_MAP,
  VALID_PONDERING_IDS,
} from './data/ponderings';
import {
  ORB_THEMES,
  PONDERING_CATEGORIES,
  type AppPreferences,
  type AppView,
  type PersistedState,
  type PonderingCategory,
  type PonderingItem,
} from './types/pondering';
import {
  SPARK_REWARD_PONDER,
  computeNextStreak,
  computePonderSparkReward,
  countDiscoveredByCategory,
  createInitialState,
  getMilestoneReached,
  getThemeIndexForThemeId,
  pickNextOrbThemeIndex,
  pickNextPondering,
  sanitizePersistedState,
} from './utils/ponderEngine';
import { playPonderSound, playSaveSound } from './utils/soundEngine';
import { parsePonderingQuote } from './utils/shareCardRenderer';
import { Starfield } from './components/Starfield';
import { PonderView } from './components/PonderView';
import { ShopView } from './components/ShopView';
import { SavedView } from './components/SavedView';
import { StatsView } from './components/StatsView';
import { ShareModal } from './components/ShareModal';
import { PreferencesModal } from './components/PreferencesModal';
import { CategoryPickerModal } from './components/CategoryPickerModal';
import { StarterGuideModal } from './components/StarterGuideModal';

const STORAGE_KEY = 'orb_of_perpetual_pondering_v3';

function loadInitialState(): PersistedState {
  if (typeof window === 'undefined') return createInitialState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    return sanitizePersistedState(JSON.parse(raw), VALID_PONDERING_IDS);
  } catch {
    return createInitialState();
  }
}

const NAV_ITEMS: readonly {
  id: AppView;
  label: string;
  icon: typeof Sparkles;
}[] = [
  { id: 'ponder', label: 'Ponder', icon: Sparkles },
  { id: 'shop', label: 'Shop', icon: Gem },
  { id: 'saved', label: 'Saved', icon: Bookmark },
  { id: 'stats', label: 'Progress', icon: BarChart3 },
];

export default function App() {
  const [state, setState] = useState<PersistedState>(loadInitialState);
  const [activeView, setActiveView] = useState<AppView>('ponder');
  const [currentItem, setCurrentItem] = useState<PonderingItem | null>(() => {
    const initial = loadInitialState();
    if (initial.historyIds.length > 0) {
      return PONDERING_MAP.get(initial.historyIds[0]) ?? null;
    }
    return null;
  });
  const [orbThemeIndex, setOrbThemeIndex] = useState<number | null>(null);
  const [backStack, setBackStack] = useState<number[]>([]);
  const [tapCount, setTapCount] = useState(0);
  const [shareItem, setShareItem] = useState<PonderingItem | null>(null);
  const [showPrefs, setShowPrefs] = useState(false);
  const [showCategoryPicker, setShowCategoryPicker] = useState(false);
  const [showStarterGuide, setShowStarterGuide] = useState(
    () => !loadInitialState().preferences.hasSeenStarterGuide
  );
  const [milestoneBanner, setMilestoneBanner] = useState<number | null>(null);
  const [dismissedOfflineBanner, setDismissedOfflineBanner] = useState(false);
  const pwa = usePWA();

  useEffect(() => {
    if (pwa.isOnline) {
      setDismissedOfflineBanner(false);
    }
  }, [pwa.isOnline]);

  const categoryCounts = useMemo(
    () => countDiscoveredByCategory(PONDERINGS, state.discoveredIds),
    [state.discoveredIds]
  );

  const equippedOrb = getOrbById(state.equippedOrbId);
  const effectiveOrbTheme =
    orbThemeIndex === null
      ? equippedOrb.theme
      : ORB_THEMES[orbThemeIndex] ?? equippedOrb.theme;

  // Sync theme classes on <html>
  useEffect(() => {
    const root = document.documentElement;
    const isAmoledMode = state.preferences.theme === 'amoled';
    const isDarkMode = state.preferences.theme === 'dark' || isAmoledMode;
    root.classList.toggle('dark', isDarkMode);
    root.classList.toggle('amoled', isAmoledMode);
  }, [state.preferences.theme]);

  // Persist to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues.
    }
  }, [state]);

  // Auto-dismiss milestone toast
  useEffect(() => {
    if (milestoneBanner === null) return;
    const timer = window.setTimeout(() => setMilestoneBanner(null), 4200);
    return () => window.clearTimeout(timer);
  }, [milestoneBanner]);

  const handlePonder = useCallback(() => {
    setOrbThemeIndex((idx) =>
      pickNextOrbThemeIndex(idx ?? getThemeIndexForThemeId(equippedOrb.theme.id))
    );
    setTapCount((c) => c + 1);

    if (state.preferences.soundEnabled) {
      playPonderSound(state.preferences.soundStyle);
    }

    // In Orb-Only relaxation mode, reward taps & sparks without revealing or marking facts read
    if (state.preferences.orbOnlyMode) {
      setState((prev) => {
        const streak = computeNextStreak(
          prev.lastActiveDate,
          prev.currentStreak,
          prev.bestStreak
        );
        return {
          ...prev,
          totalClicks: prev.totalClicks + 1,
          sparks: prev.sparks + SPARK_REWARD_PONDER,
          currentStreak: streak.currentStreak,
          bestStreak: streak.bestStreak,
          lastActiveDate: streak.lastActiveDate,
        };
      });
      return;
    }

    const next = pickNextPondering(
      PONDERINGS,
      state.discoveredIds,
      currentItem?.id ?? null,
      state.selectedCategory,
      Math.random,
      state.excludedCategories
    );
    if (!next) return;

    if (currentItem) {
      setBackStack((prev) => [currentItem.id, ...prev.slice(0, 29)]);
    }

    setCurrentItem(next);

    setState((prev) => {
      const hadId = prev.discoveredIds.includes(next.id);
      const nextDiscovered = hadId
        ? prev.discoveredIds
        : [...prev.discoveredIds, next.id];
      const milestone = getMilestoneReached(
        prev.discoveredIds.length,
        nextDiscovered.length
      );
      if (milestone !== null) {
        setMilestoneBanner(milestone);
      }

      const nextHistory = [
        next.id,
        ...prev.historyIds.filter((id) => id !== next.id),
      ].slice(0, 50);

      const streak = computeNextStreak(
        prev.lastActiveDate,
        prev.currentStreak,
        prev.bestStreak
      );
      const isNewStreakDay = prev.lastActiveDate !== streak.lastActiveDate;
      const earnedSparks = computePonderSparkReward(!hadId, isNewStreakDay);

      return {
        ...prev,
        totalClicks: prev.totalClicks + 1,
        sparks: prev.sparks + earnedSparks,
        discoveredIds: nextDiscovered,
        historyIds: nextHistory,
        currentStreak: streak.currentStreak,
        bestStreak: streak.bestStreak,
        lastActiveDate: streak.lastActiveDate,
      };
    });
  }, [
    currentItem,
    equippedOrb.theme.id,
    state.discoveredIds,
    state.selectedCategory,
    state.excludedCategories,
    state.preferences.orbOnlyMode,
    state.preferences.soundEnabled,
    state.preferences.soundStyle,
  ]);

  const handleGoBack = useCallback(() => {
    setBackStack((prev) => {
      if (prev.length === 0) return prev;
      const [prevId, ...rest] = prev;
      const prevItem = PONDERING_MAP.get(prevId);
      if (prevItem) {
        setCurrentItem(prevItem);
        setOrbThemeIndex((idx) =>
          pickNextOrbThemeIndex(
            idx ?? getThemeIndexForThemeId(equippedOrb.theme.id)
          )
        );
      }
      return rest;
    });
  }, [equippedOrb.theme.id]);

  const handleToggleSave = useCallback((id: number) => {
    setState((prev) => {
      const exists = prev.savedIds.includes(id);
      const nextSaved = exists
        ? prev.savedIds.filter((savedId) => savedId !== id)
        : [id, ...prev.savedIds];
      if (!exists && prev.preferences.soundEnabled) {
        playSaveSound();
      }
      return { ...prev, savedIds: nextSaved };
    });
  }, []);

  const handleUpdatePreferences = useCallback(
    (patch: Partial<AppPreferences>) => {
      setState((prev) => ({
        ...prev,
        preferences: { ...prev.preferences, ...patch },
      }));
    },
    []
  );

  const handleBuyOrb = useCallback((orbId: string) => {
    const orb = ORB_CATALOG_MAP.get(orbId);
    if (!orb) return;

    setState((prev) => {
      if (prev.ownedOrbIds.includes(orbId) || prev.sparks < orb.price) {
        return prev;
      }
      if (prev.preferences.soundEnabled) {
        playSaveSound();
      }
      return {
        ...prev,
        sparks: prev.sparks - orb.price,
        ownedOrbIds: [...prev.ownedOrbIds, orbId],
        equippedOrbId: orbId,
      };
    });
    setOrbThemeIndex(null);
  }, []);

  const handleEquipOrb = useCallback((orbId: string) => {
    const orb = ORB_CATALOG_MAP.get(orbId);
    if (!orb) return;

    setState((prev) => {
      if (!prev.ownedOrbIds.includes(orbId) || prev.equippedOrbId === orbId) {
        return prev;
      }
      if (prev.preferences.soundEnabled) {
        playSaveSound();
      }
      return {
        ...prev,
        equippedOrbId: orbId,
      };
    });
    setOrbThemeIndex(null);
  }, []);

  const handleResetProgress = useCallback(() => {
    setState((prev) => ({
      ...createInitialState(),
      sparks: prev.sparks,
      ownedOrbIds: prev.ownedOrbIds,
      equippedOrbId: prev.equippedOrbId,
      excludedCategories: prev.excludedCategories,
      preferences: prev.preferences,
    }));
    setCurrentItem(null);
    setBackStack([]);
    setMilestoneBanner(null);
  }, []);

  const handleSelectCategory = useCallback(
    (category: PonderingCategory | 'All') => {
      setState((prev) => ({
        ...prev,
        selectedCategory: category,
        excludedCategories:
          category !== 'All'
            ? prev.excludedCategories.filter((c) => c !== category)
            : prev.excludedCategories,
      }));
    },
    []
  );

  const handleToggleExcludeCategory = useCallback(
    (category: PonderingCategory) => {
      setState((prev) => {
        const isExcluded = prev.excludedCategories.includes(category);
        if (!isExcluded) {
          if (
            prev.excludedCategories.length >=
            PONDERING_CATEGORIES.length - 1
          ) {
            return prev;
          }
          const nextExcluded = [...prev.excludedCategories, category];
          return {
            ...prev,
            excludedCategories: nextExcluded,
            selectedCategory:
              prev.selectedCategory === category
                ? 'All'
                : prev.selectedCategory,
          };
        }
        return {
          ...prev,
          excludedCategories: prev.excludedCategories.filter(
            (c) => c !== category
          ),
        };
      });
    },
    []
  );

  const handleRestoreAllCategories = useCallback(() => {
    setState((prev) =>
      prev.excludedCategories.length === 0
        ? prev
        : { ...prev, excludedCategories: [] }
    );
  }, []);

  const handleCloseStarterGuide = useCallback(() => {
    setShowStarterGuide(false);
    setState((prev) =>
      prev.preferences.hasSeenStarterGuide
        ? prev
        : {
            ...prev,
            preferences: { ...prev.preferences, hasSeenStarterGuide: true },
          }
    );
  }, []);

  // Keyboard shortcuts while on Ponder view
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        showPrefs ||
        showCategoryPicker ||
        showStarterGuide ||
        shareItem ||
        activeView !== 'ponder'
      ) {
        return;
      }
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        handlePonder();
      } else if (e.key === 'ArrowLeft') {
        handleGoBack();
      } else if (e.key.toLowerCase() === 's' && currentItem) {
        handleToggleSave(currentItem.id);
      } else if (e.key.toLowerCase() === 'c' && currentItem) {
        const parsed = parsePonderingQuote(currentItem);
        const text = parsed.author
          ? `“${parsed.body}” — ${parsed.author} (Orb of Perpetual Pondering)`
          : `“${currentItem.text}” — Orb of Perpetual Pondering`;
        navigator.clipboard?.writeText(text).catch(() => {});
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeView,
    currentItem,
    handleGoBack,
    handlePonder,
    handleToggleSave,
    shareItem,
    showCategoryPicker,
    showPrefs,
    showStarterGuide,
  ]);

  const isCurrentSaved = currentItem
    ? state.savedIds.includes(currentItem.id)
    : false;

  const isAmoled = state.preferences.theme === 'amoled';
  const isDark = state.preferences.theme === 'dark' || isAmoled;
  const liquidGlassEnabled = state.preferences.liquidGlassEnabled;
  const animationsEnabled = state.preferences.animationsEnabled;

  return (
    <div
      className={`relative flex flex-col bg-[#f7f5f0] dark:bg-[#080b14] amoled:bg-black text-slate-900 dark:text-[#f4f2ee] transition-colors duration-300 ${
        activeView === 'ponder'
          ? 'min-h-dvh sm:h-dvh [@media(min-height:580px)]:h-dvh [@media(min-height:580px)]:overflow-hidden'
          : 'min-h-dvh'
      } ${animationsEnabled ? '' : 'animations-off'}`}
    >
      <Starfield accentRgba={effectiveOrbTheme.glowRgba} isAmoled={isAmoled} />

      {/* Top Navigation Bar (strict 3-zone contract, compact <= 15% mobile sticky cap) */}
      <header
        className={`sticky top-0 z-30 h-[48px] md:h-[58px] shrink-0 border-b border-slate-900/[0.06] dark:border-white/[0.08] ${
          liquidGlassEnabled ? 'glass-bar' : 'matte-bar'
        }`}
      >
        <div className="h-full max-w-6xl mx-auto px-3.5 sm:px-6 flex items-center justify-between gap-4 md:gap-8">
          {/* Zone 1: Single wordmark */}
          <button
            type="button"
            onClick={() => setActiveView('ponder')}
            className="font-display text-[17px] sm:text-xl font-medium tracking-tight text-slate-900 dark:text-[#f4f2ee] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Pondering Orb
          </button>

          {/* Zone 2: Tablet & Desktop nav links */}
          <nav
            className="hidden md:flex items-center gap-7 lg:gap-8"
            aria-label="Primary navigation"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveView(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-slate-900 dark:text-white'
                      : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                  {item.id === 'saved' && state.savedIds.length > 0 && (
                    <span className="ml-1.5 font-mono tabular-nums text-[11px] opacity-70">
                      {state.savedIds.length}
                    </span>
                  )}
                  {active && (
                    <span
                      className="absolute left-0 right-0 -bottom-[17px] h-[2px] rounded-full transition-colors duration-500"
                      style={{ backgroundColor: effectiveOrbTheme.accentHex }}
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single contextual settings button */}
          <button
            type="button"
            onClick={() => setShowPrefs(true)}
            aria-label={
              pwa.needRefresh
                ? 'Open settings (app update ready)'
                : 'Open settings'
            }
            className={`relative inline-flex items-center justify-center gap-2 min-w-[44px] min-h-[44px] md:min-h-[40px] px-2.5 sm:px-3.5 rounded-xl text-slate-700 dark:text-slate-200 text-xs font-medium whitespace-nowrap shrink-0 transition-all cursor-pointer ${
              liquidGlassEnabled ? 'glass-pill-btn' : 'matte-btn'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span className="hidden sm:inline">Settings</span>
            {pwa.needRefresh && (
              <span
                className="absolute top-2 right-2 w-2 h-2 rounded-full"
                style={{ backgroundColor: effectiveOrbTheme.accentHex }}
                aria-hidden="true"
              />
            )}
          </button>
        </div>
      </header>

      {/* Main content */}
      <main
        className={`relative z-10 flex-1 min-h-0 flex flex-col ${
          activeView === 'ponder'
            ? 'justify-center pb-[calc(52px+env(safe-area-inset-bottom))] md:pb-4'
            : 'justify-start pb-[calc(68px+env(safe-area-inset-bottom))] md:pb-8'
        }`}
      >
        {activeView === 'ponder' && (
          <PonderView
            currentItem={currentItem}
            orbTheme={effectiveOrbTheme}
            equippedOrb={equippedOrb}
            selectedCategory={state.selectedCategory}
            orbOnlyMode={state.preferences.orbOnlyMode}
            tapCount={tapCount}
            totalClicks={state.totalClicks}
            sparks={state.sparks}
            discoveredCount={state.discoveredIds.length}
            currentStreak={state.currentStreak}
            isSaved={isCurrentSaved}
            canGoBack={backStack.length > 0}
            typewriterEnabled={state.preferences.typewriterEnabled}
            liquidGlassEnabled={liquidGlassEnabled}
            animationsEnabled={animationsEnabled}
            isDark={isDark}
            onPonder={handlePonder}
            onGoBack={handleGoBack}
            onToggleSave={handleToggleSave}
            onOpenCategoryPicker={() => setShowCategoryPicker(true)}
            onOpenShare={(item) => setShareItem(item)}
            onOpenStats={() => setActiveView('stats')}
          />
        )}

        {activeView === 'shop' && (
          <ShopView
            sparks={state.sparks}
            ownedOrbIds={state.ownedOrbIds}
            equippedOrbId={state.equippedOrbId}
            liquidGlassEnabled={liquidGlassEnabled}
            animationsEnabled={animationsEnabled}
            isDark={isDark}
            onBuyOrb={handleBuyOrb}
            onEquipOrb={handleEquipOrb}
            onGoToPonder={() => setActiveView('ponder')}
          />
        )}

        {activeView === 'saved' && (
          <SavedView
            items={PONDERINGS}
            savedIds={state.savedIds}
            liquidGlassEnabled={liquidGlassEnabled}
            isDark={isDark}
            onToggleSave={handleToggleSave}
            onOpenShare={(item) => setShareItem(item)}
            onGoToPonder={() => setActiveView('ponder')}
          />
        )}

        {activeView === 'stats' && (
          <StatsView
            orbTheme={effectiveOrbTheme}
            totalClicks={state.totalClicks}
            sparks={state.sparks}
            ownedOrbCount={state.ownedOrbIds.length}
            discoveredIds={state.discoveredIds}
            categoryCounts={categoryCounts}
            selectedCategory={state.selectedCategory}
            excludedCategories={state.excludedCategories}
            savedIds={state.savedIds}
            currentStreak={state.currentStreak}
            bestStreak={state.bestStreak}
            liquidGlassEnabled={liquidGlassEnabled}
            isDark={isDark}
            onSelectCategoryAndPonder={(category) => {
              handleSelectCategory(category);
              setActiveView('ponder');
            }}
            onGoToPonder={() => setActiveView('ponder')}
          />
        )}
      </main>

      {/* Mobile Bottom Tab Bar (compact 52px + safe area to stay <= 15% cap with 44px+ hitboxes) */}
      <nav
        className={`md:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-slate-900/[0.08] dark:border-white/[0.08] pb-safe ${
          liquidGlassEnabled ? 'glass-bar' : 'matte-bar'
        }`}
        aria-label="Mobile navigation"
      >
        <div className="grid grid-cols-4 h-[52px]">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveView(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center min-h-[44px] transition-colors cursor-pointer ${
                  active
                    ? 'text-[#5b4bc4] dark:text-[#b5a8f6]'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="w-[19px] h-[19px]" />
                <span className="text-[10px] font-medium mt-0.5 leading-none">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Offline mode indicator (non-intrusive, dismissible, shown only offline) */}
      {!pwa.isOnline && !dismissedOfflineBanner && (
        <div
          className="fixed bottom-16 md:bottom-5 left-3.5 sm:left-5 z-40 inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900/90 dark:bg-[#141928]/95 border border-white/10 text-white text-xs shadow-lg backdrop-blur-md"
          role="status"
        >
          <WifiOff className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span>Offline mode</span>
          <button
            type="button"
            onClick={() => setDismissedOfflineBanner(true)}
            aria-label="Dismiss offline notice"
            className="ml-1 text-slate-400 hover:text-white cursor-pointer"
          >
            ×
          </button>
        </div>
      )}

      {/* Milestone celebration toast */}
      {milestoneBanner !== null && (
        <div
          className="fixed bottom-16 md:bottom-6 left-1/2 -translate-x-1/2 z-40 px-4 sm:px-5 py-2.5 sm:py-3 rounded-2xl bg-slate-900 text-white dark:bg-[#f4f2ee] dark:text-[#080b14] shadow-xl text-xs sm:text-sm font-medium animate-fade-up whitespace-nowrap"
          role="status"
        >
          Milestone unlocked · {milestoneBanner} unique ponderings discovered
        </div>
      )}

      {/* Share modal */}
      {shareItem && (
        <ShareModal
          item={shareItem}
          equippedOrb={equippedOrb}
          liquidGlassEnabled={liquidGlassEnabled}
          onClose={() => setShareItem(null)}
        />
      )}

      {/* Settings modal */}
      {showPrefs && (
        <PreferencesModal
          preferences={state.preferences}
          pwa={pwa}
          onUpdate={handleUpdatePreferences}
          onOpenStarterGuide={() => setShowStarterGuide(true)}
          onResetProgress={handleResetProgress}
          onClose={() => setShowPrefs(false)}
        />
      )}

      {/* Category Picker sheet / modal */}
      {showCategoryPicker && (
        <CategoryPickerModal
          selectedCategory={state.selectedCategory}
          excludedCategories={state.excludedCategories}
          discoveredCount={state.discoveredIds.length}
          categoryCounts={categoryCounts}
          orbTheme={effectiveOrbTheme}
          liquidGlassEnabled={liquidGlassEnabled}
          isDark={isDark}
          onSelectCategory={handleSelectCategory}
          onToggleExcludeCategory={handleToggleExcludeCategory}
          onRestoreAllCategories={handleRestoreAllCategories}
          onClose={() => setShowCategoryPicker(false)}
        />
      )}

      {/* First-time Starter Guide modal */}
      {showStarterGuide && (
        <StarterGuideModal
          orbTheme={effectiveOrbTheme}
          liquidGlassEnabled={liquidGlassEnabled}
          isDark={isDark}
          onClose={handleCloseStarterGuide}
        />
      )}
    </div>
  );
}
