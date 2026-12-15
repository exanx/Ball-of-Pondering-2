import { Layers, Sparkles, SlidersHorizontal, X } from 'lucide-react';
import type { OrbTheme } from '../types/pondering';

interface StarterGuideModalProps {
  orbTheme: OrbTheme;
  liquidGlassEnabled: boolean;
  isDark: boolean;
  onClose: () => void;
}

export function StarterGuideModal({
  orbTheme,
  liquidGlassEnabled,
  isDark,
  onClose,
}: StarterGuideModalProps) {
  const accent = isDark ? orbTheme.accentHex : orbTheme.lightAccentHex;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-sm p-0 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Starter guide"
      onClick={onClose}
    >
      <div
        className={`w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:pb-6 shadow-2xl animate-sheet-up max-h-[88dvh] overflow-y-auto ${
          liquidGlassEnabled ? 'glass-panel' : 'matte-panel'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-white/20 mx-auto mb-3 sm:hidden" />

        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <h2 className="font-display text-2xl font-normal text-slate-900 dark:text-white">
              Feeling bored? Tap the orb.
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
              Whenever you want a quick spark of curiosity or a calm breather, give the crystal a tap or spin it around.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close starter guide"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-900/5 dark:text-slate-400 dark:hover:bg-white/10 shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="divide-y divide-slate-900/[0.08] dark:divide-white/[0.08] my-4">
          <div className="py-3 flex items-start gap-3">
            <Sparkles className="w-4 h-4 mt-0.5 shrink-0" style={{ color: accent }} />
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-white">
                Tap for surprises &amp; Sparks
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                Each tap shifts the orb’s color, drops playful icons into the glass box, and earns Starlight Sparks to unlock new crystal shapes in the Shop.
              </p>
            </div>
          </div>

          <div className="py-3 flex items-start gap-3">
            <Layers className="w-4 h-4 mt-0.5 shrink-0" style={{ color: accent }} />
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-white">
                Filter by your mood
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                Tap the Category button below the box to focus on Jokes, Animals, Food, Universe, Quotes, Life &amp; Love, and more.
              </p>
            </div>
          </div>

          <div className="py-3 flex items-start gap-3">
            <SlidersHorizontal className="w-4 h-4 mt-0.5 shrink-0" style={{ color: accent }} />
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-white">
                Try Orb-Only relaxation mode
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                Want zero text on screen? Enable Orb-Only Mode inside Settings to keep just the crystal floating in the center for pure tapping and spinning.
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[46px] rounded-2xl bg-slate-900 text-white hover:bg-slate-800 dark:bg-[#f4f2ee] dark:text-[#080b14] dark:hover:bg-white text-sm font-medium transition-colors cursor-pointer"
        >
          Start Pondering
        </button>
      </div>
    </div>
  );
}
