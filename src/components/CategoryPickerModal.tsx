import { Check, Eye, EyeOff, Layers, RotateCcw, X } from 'lucide-react';
import {
  PONDERING_CATEGORIES,
  type OrbTheme,
  type PonderingCategory,
} from '../types/pondering';

interface CategoryPickerModalProps {
  selectedCategory: PonderingCategory | 'All';
  excludedCategories: readonly PonderingCategory[];
  discoveredCount: number;
  categoryCounts: Record<PonderingCategory, number>;
  orbTheme: OrbTheme;
  liquidGlassEnabled: boolean;
  isDark: boolean;
  onSelectCategory: (category: PonderingCategory | 'All') => void;
  onToggleExcludeCategory: (category: PonderingCategory) => void;
  onRestoreAllCategories: () => void;
  onClose: () => void;
}

export function CategoryPickerModal({
  selectedCategory,
  excludedCategories,
  discoveredCount,
  categoryCounts,
  orbTheme,
  liquidGlassEnabled,
  isDark,
  onSelectCategory,
  onToggleExcludeCategory,
  onRestoreAllCategories,
  onClose,
}: CategoryPickerModalProps) {
  const accent = isDark ? orbTheme.accentHex : orbTheme.lightAccentHex;
  const excludedSet = new Set(excludedCategories);
  const activeCategoryCount =
    PONDERING_CATEGORIES.length - excludedCategories.length;

  const choose = (category: PonderingCategory | 'All') => {
    onSelectCategory(category);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-sm p-0 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Choose category"
      onClick={onClose}
    >
      <div
        className={`w-full sm:max-w-xl rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-6 shadow-2xl animate-sheet-up max-h-[88dvh] overflow-y-auto ${
          liquidGlassEnabled ? 'glass-panel' : 'matte-panel'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-white/20 mx-auto mb-3 sm:hidden" />

        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Choose Category
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Tap a topic to focus on it, or tap the eye icon to hide it from the orb.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close category picker"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-900/5 dark:text-slate-400 dark:hover:bg-white/10 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* All Topics option + optional Restore All action */}
        <div className="flex items-stretch gap-2 mb-3">
          <button
            type="button"
            onClick={() => choose('All')}
            aria-pressed={selectedCategory === 'All'}
            className={`flex-1 flex items-center justify-between min-h-[52px] px-4 py-3 rounded-2xl border text-left transition-all cursor-pointer ${
              selectedCategory === 'All'
                ? 'bg-slate-900/[0.06] dark:bg-white/[0.1]'
                : 'border-slate-900/[0.08] dark:border-white/[0.09] hover:bg-slate-900/[0.04] dark:hover:bg-white/[0.06]'
            }`}
            style={{
              borderColor: selectedCategory === 'All' ? accent : undefined,
            }}
          >
            <div className="flex items-center gap-3 min-w-0">
              <Layers className="w-4 h-4 shrink-0" style={{ color: accent }} />
              <div className="min-w-0">
                <div className="text-sm font-medium text-slate-900 dark:text-white">
                  All Topics
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums truncate">
                  {excludedCategories.length > 0
                    ? `${discoveredCount} discovered · ${excludedCategories.length} hidden`
                    : `${discoveredCount} discovered overall`}
                </div>
              </div>
            </div>
            {selectedCategory === 'All' && (
              <Check className="w-4 h-4 shrink-0" style={{ color: accent }} />
            )}
          </button>

          {excludedCategories.length > 0 && (
            <button
              type="button"
              onClick={onRestoreAllCategories}
              className="min-h-[52px] px-3.5 rounded-2xl border border-slate-900/[0.08] dark:border-white/[0.09] hover:bg-slate-900/[0.04] dark:hover:bg-white/[0.06] flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restore All</span>
            </button>
          )}
        </div>

        {/* Individual categories with sibling Hide/Show toggles */}
        <div className="grid grid-cols-2 gap-2.5">
          {PONDERING_CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            const isExcluded = excludedSet.has(category);
            const foundCount = categoryCounts[category] ?? 0;
            const isLastActive = !isExcluded && activeCategoryCount <= 1;

            return (
              <div
                key={category}
                className={`flex items-stretch rounded-2xl border transition-all ${
                  active
                    ? 'bg-slate-900/[0.06] dark:bg-white/[0.1]'
                    : isExcluded
                    ? 'border-dashed border-slate-900/[0.12] dark:border-white/[0.12] opacity-60'
                    : 'border-slate-900/[0.08] dark:border-white/[0.09] hover:bg-slate-900/[0.04] dark:hover:bg-white/[0.06]'
                }`}
                style={{
                  borderColor: active ? accent : undefined,
                }}
              >
                <button
                  type="button"
                  onClick={() => choose(category)}
                  aria-pressed={active}
                  className="flex-1 min-w-0 flex flex-col justify-between min-h-[56px] pl-3.5 pr-1.5 py-2.5 text-left rounded-l-2xl cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-1.5 w-full">
                    <span className="text-xs sm:text-sm font-medium text-slate-900 dark:text-white truncate">
                      {category}
                    </span>
                    {active && (
                      <Check
                        className="w-3.5 h-3.5 shrink-0"
                        style={{ color: accent }}
                      />
                    )}
                  </div>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums mt-1 truncate">
                    {foundCount} found{isExcluded ? ' · Hidden' : ''}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onToggleExcludeCategory(category)}
                  disabled={isLastActive}
                  aria-pressed={isExcluded}
                  aria-label={
                    isExcluded
                      ? `Show ${category} in orb`
                      : `Hide ${category} from orb`
                  }
                  title={
                    isLastActive
                      ? 'Keep at least one category active'
                      : isExcluded
                      ? `Show ${category} in orb`
                      : `Hide ${category} from orb`
                  }
                  className={`min-w-[44px] min-h-[44px] flex items-center justify-center rounded-r-2xl transition-colors shrink-0 ${
                    isLastActive
                      ? 'text-slate-300 dark:text-slate-600 cursor-not-allowed'
                      : isExcluded
                      ? 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-900/[0.05] dark:hover:bg-white/[0.08] cursor-pointer'
                      : 'text-slate-400 hover:text-slate-800 dark:text-slate-500 dark:hover:text-slate-200 hover:bg-slate-900/[0.05] dark:hover:bg-white/[0.08] cursor-pointer'
                  }`}
                >
                  {isExcluded ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
