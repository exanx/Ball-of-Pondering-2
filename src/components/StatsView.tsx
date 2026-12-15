import { ORB_CATALOG } from '../data/orbCatalog';
import {
  PONDERING_CATEGORIES,
  type OrbTheme,
  type PonderingCategory,
} from '../types/pondering';
import { MILESTONES } from '../utils/ponderEngine';

interface StatsViewProps {
  orbTheme: OrbTheme;
  totalClicks: number;
  sparks: number;
  ownedOrbCount: number;
  discoveredIds: readonly number[];
  categoryCounts: Record<PonderingCategory, number>;
  selectedCategory: PonderingCategory | 'All';
  excludedCategories: readonly PonderingCategory[];
  savedIds: readonly number[];
  currentStreak: number;
  bestStreak: number;
  liquidGlassEnabled: boolean;
  isDark: boolean;
  onSelectCategoryAndPonder: (category: PonderingCategory | 'All') => void;
  onGoToPonder: () => void;
}

export function StatsView({
  orbTheme,
  totalClicks,
  sparks,
  ownedOrbCount,
  discoveredIds,
  categoryCounts,
  selectedCategory,
  excludedCategories,
  savedIds,
  currentStreak,
  bestStreak,
  liquidGlassEnabled,
  isDark,
  onSelectCategoryAndPonder,
  onGoToPonder,
}: StatsViewProps) {
  const discoveredCount = discoveredIds.length;
  const maxCategoryCount = Math.max(1, ...Object.values(categoryCounts));
  const accent = isDark ? orbTheme.accentHex : orbTheme.lightAccentHex;
  const nextMilestone =
    MILESTONES.find((milestone) => discoveredCount < milestone) ?? null;
  const prevMilestone =
    [...MILESTONES].reverse().find((milestone) => discoveredCount >= milestone) ??
    0;
  const discoveryRatio = nextMilestone
    ? Math.max(
        0,
        Math.min(
          1,
          (discoveredCount - prevMilestone) / (nextMilestone - prevMilestone)
        )
      )
    : 1;

  const ringRadius = 64;
  const circumference = 2 * Math.PI * ringRadius;
  const strokeDashoffset = circumference * (1 - discoveryRatio);

  const cardSurface = liquidGlassEnabled ? 'glass-panel' : 'matte-panel';

  return (
    <div className="w-full max-w-4xl mx-auto px-3.5 sm:px-6 pt-3 sm:pt-7 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4 mb-5 sm:mb-7">
        <div>
          <h1 className="font-display text-2xl sm:text-4xl font-normal text-slate-900 dark:text-[#f4f2ee]">
            Discovery Progress
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Tap the orb to uncover hidden facts, thoughts, quotes, and cosmic absurdities.
          </p>
        </div>

        <button
          type="button"
          onClick={onGoToPonder}
          className="self-start sm:self-auto min-h-[44px] px-5 rounded-2xl bg-slate-900 text-white dark:bg-[#f4f2ee] dark:text-[#080b14] text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer"
        >
          Back to Orb
        </button>
      </div>

      {/* Main progress card */}
      <div
        className={`rounded-3xl p-5 sm:p-8 mb-6 sm:mb-8 flex flex-col md:flex-row items-center gap-6 md:gap-10 ${cardSurface}`}
      >
        <div className="relative w-36 h-36 sm:w-44 sm:h-44 shrink-0 flex items-center justify-center">
          <svg className="w-36 h-36 sm:w-44 sm:h-44 -rotate-90" viewBox="0 0 156 156" aria-hidden="true">
            <circle
              cx="78"
              cy="78"
              r={ringRadius}
              fill="none"
              stroke="currentColor"
              strokeWidth="9"
              className="text-slate-900/[0.08] dark:text-white/[0.09]"
            />
            <circle
              cx="78"
              cy="78"
              r={ringRadius}
              fill="none"
              stroke={orbTheme.accentHex}
              strokeWidth="9"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className="transition-all duration-700"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-mono tabular-nums text-2xl sm:text-3xl font-medium text-slate-900 dark:text-white">
              {discoveredCount}
            </span>
            <span className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              {nextMilestone ? `Next goal · ${nextMilestone}` : 'Discovered'}
            </span>
          </div>
        </div>

        <div className="flex-1 w-full grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4 text-center md:text-left">
          <div className="rounded-2xl p-4 bg-slate-900/[0.03] dark:bg-white/[0.04] border border-slate-900/[0.06] dark:border-white/[0.06]">
            <p className="font-mono tabular-nums text-2xl font-medium text-slate-900 dark:text-white">
              {totalClicks}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Total Orb Taps
            </p>
          </div>
          <div className="rounded-2xl p-4 bg-slate-900/[0.03] dark:bg-white/[0.04] border border-slate-900/[0.06] dark:border-white/[0.06]">
            <p className="font-mono tabular-nums text-2xl font-medium text-slate-900 dark:text-white">
              {savedIds.length}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Saved Bookmarks
            </p>
          </div>
          <div className="rounded-2xl p-4 bg-slate-900/[0.03] dark:bg-white/[0.04] border border-slate-900/[0.06] dark:border-white/[0.06]">
            <p className="font-mono tabular-nums text-2xl font-medium text-slate-900 dark:text-white">
              {currentStreak}d
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Current Streak
            </p>
          </div>
          <div className="rounded-2xl p-4 bg-slate-900/[0.03] dark:bg-white/[0.04] border border-slate-900/[0.06] dark:border-white/[0.06]">
            <p className="font-mono tabular-nums text-2xl font-medium text-slate-900 dark:text-white">
              {bestStreak}d
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Best Streak
            </p>
          </div>
          <div className="rounded-2xl p-4 bg-slate-900/[0.03] dark:bg-white/[0.04] border border-slate-900/[0.06] dark:border-white/[0.06]">
            <p className="font-mono tabular-nums text-2xl font-medium text-slate-900 dark:text-white">
              {sparks}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Starlight Sparks
            </p>
          </div>
          <div className="rounded-2xl p-4 bg-slate-900/[0.03] dark:bg-white/[0.04] border border-slate-900/[0.06] dark:border-white/[0.06]">
            <p className="font-mono tabular-nums text-2xl font-medium text-slate-900 dark:text-white">
              {ownedOrbCount}/{ORB_CATALOG.length}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Relics Unlocked
            </p>
          </div>
        </div>
      </div>

      {/* Categories Explored */}
      <section className="mb-7 sm:mb-8">
        <div className="flex items-baseline justify-between gap-3 mb-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Categories Explored
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Tap any category to focus the orb
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {PONDERING_CATEGORIES.map((category) => {
            const count = categoryCounts[category] ?? 0;
            const barWidth =
              count > 0 ? Math.max(10, Math.round((count / maxCategoryCount) * 100)) : 0;
            const isSelected = selectedCategory === category;
            const isExcluded = excludedCategories.includes(category);

            return (
              <button
                key={category}
                type="button"
                onClick={() => onSelectCategoryAndPonder(category)}
                className={`rounded-2xl px-4 py-3.5 text-left transition-all cursor-pointer ${cardSurface} ${
                  isSelected
                    ? 'ring-1'
                    : isExcluded
                    ? 'opacity-60 hover:opacity-85'
                    : 'hover:brightness-105'
                }`}
                style={{
                  borderColor: isSelected ? accent : undefined,
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-slate-900 dark:text-white truncate">
                    {category}
                  </span>
                  {isSelected && (
                    <span
                      className="text-[10px] font-medium shrink-0"
                      style={{ color: accent }}
                    >
                      Active
                    </span>
                  )}
                </div>
                <div className="font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {count} found{isExcluded ? ' · Hidden' : ''}
                </div>
                <div className="mt-2.5 h-1.5 w-full rounded-full bg-slate-900/[0.08] dark:bg-white/[0.08] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${barWidth}%`,
                      backgroundColor: accent,
                    }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Milestones */}
      <section>
        <h2 className="text-base font-semibold text-slate-900 dark:text-white mb-4">
          Milestones
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {MILESTONES.map((milestone) => {
            const reached = discoveredCount >= milestone;
            return (
              <div
                key={milestone}
                className={`rounded-2xl px-5 py-4 border transition-colors ${
                  reached
                    ? 'bg-[#e6c47b]/14 border-[#e6c47b]/45 text-slate-900 dark:text-[#f4f2ee]'
                    : `${cardSurface} text-slate-500 dark:text-slate-400`
                }`}
              >
                <div className="font-mono tabular-nums text-xl font-medium">
                  {milestone}
                </div>
                <div className="text-xs mt-1">
                  {reached ? 'Unlocked' : 'Undiscovered'}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
