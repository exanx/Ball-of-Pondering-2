import { useState } from 'react';
import { Check, Copy, Download, Share2, X } from 'lucide-react';
import { STARTER_ORB_ID } from '../data/orbCatalog';
import type { OrbCatalogItem, PonderingItem } from '../types/pondering';
import { getOrbThemeForItem } from '../utils/ponderEngine';
import {
  parsePonderingQuote,
  renderShareCardToCanvas,
} from '../utils/shareCardRenderer';

interface ShareModalProps {
  item: PonderingItem;
  equippedOrb?: OrbCatalogItem;
  liquidGlassEnabled: boolean;
  onClose: () => void;
}

export function ShareModal({
  item,
  equippedOrb,
  liquidGlassEnabled,
  onClose,
}: ShareModalProps) {
  const [copied, setCopied] = useState(false);
  const theme =
    equippedOrb && equippedOrb.id !== STARTER_ORB_ID
      ? equippedOrb.theme
      : getOrbThemeForItem(item.id);

  const parsedQuote = parsePonderingQuote(item);
  const shareText = parsedQuote.author
    ? `“${parsedQuote.body}” — ${parsedQuote.author}\n\n— Orb of Perpetual Pondering`
    : `“${item.text}”\n\n— Orb of Perpetual Pondering`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures.
    }
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Orb of Perpetual Pondering',
          text: shareText,
        });
        return;
      } catch {
        // User cancelled or unsupported; fallback to copy.
      }
    }
    await handleCopy();
  };

  const handleDownloadCard = async () => {
    if (document.fonts?.ready) {
      try {
        await document.fonts.ready;
      } catch {
        // Proceed with fallback fonts if FontFaceSet check fails.
      }
    }
    const canvas = document.createElement('canvas');
    renderShareCardToCanvas(canvas, item, theme);

    const link = document.createElement('a');
    link.download = `pondering-${item.category.toLowerCase()}-${String(item.id).padStart(3, '0')}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-sm p-0 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Share pondering card"
      onClick={onClose}
    >
      <div
        className={`w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-6 shadow-2xl animate-sheet-up max-h-[90dvh] overflow-y-auto ${
          liquidGlassEnabled ? 'glass-panel' : 'matte-panel'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-white/20 mx-auto mb-3 sm:hidden" />
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Share Pondering
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share dialog"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-900/5 dark:text-slate-400 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Aspect-locked 4:5 Share Card Preview mirroring the 1080x1350 PNG export */}
        <div
          className="relative mx-auto w-full max-w-[330px] aspect-[4/5] rounded-2xl p-4 sm:p-5 bg-[#080b14] text-[#f4f2ee] flex flex-col justify-between overflow-hidden shadow-xl"
          style={{
            backgroundImage: `radial-gradient(circle at 50% 18%, ${theme.glowRgba} 0%, transparent 62%), linear-gradient(155deg, #070a13 0%, #0c1222 55%, #121a31 100%)`,
          }}
        >
          {/* Inner translucent prism frame mirroring exported PNG */}
          <div className="relative flex-1 rounded-[18px] border border-white/15 bg-white/[0.04] px-4 py-5 flex flex-col items-center justify-between text-center overflow-hidden">
            <div
              className="pointer-events-none absolute inset-x-10 top-0 h-[1.5px] opacity-85"
              style={{
                background: `linear-gradient(90deg, transparent 0%, ${theme.accentHex} 50%, transparent 100%)`,
              }}
              aria-hidden="true"
            />

            {/* Zone 1 & 2: Orb + Generous Category Header */}
            <div className="flex flex-col items-center shrink-0 pt-1">
              <div
                className="w-10 h-10 rounded-full mb-3.5"
                style={{
                  background: `radial-gradient(circle at 36% 30%, ${theme.orbCore} 0%, ${theme.orbMid} 42%, ${theme.orbEdge} 100%)`,
                  boxShadow: `0 0 22px ${theme.glowRgba}`,
                }}
                aria-hidden="true"
              />
              <p
                className="text-xs font-semibold tracking-wide"
                style={{ color: theme.accentHex }}
              >
                {item.category} · #{String(item.id).padStart(3, '0')}
              </p>
              <div className="w-12 h-px bg-white/25 mt-2.5" aria-hidden="true" />
            </div>

            {/* Zone 3: Centered Body with safe clearance */}
            <div className="flex-1 min-h-0 flex flex-col items-center justify-center py-3 px-1">
              <p className="font-display text-[15px] sm:text-[17px] leading-[1.42] text-[#f4f2ee] text-balance">
                “{parsedQuote.body}”
              </p>
              {parsedQuote.author && (
                <p
                  className="mt-2.5 text-xs font-medium"
                  style={{ color: theme.accentHex }}
                >
                  — {parsedQuote.author}
                </p>
              )}
            </div>

            {/* Zone 4: Footer */}
            <div className="w-full shrink-0 pt-2.5 border-t border-white/10">
              <p className="text-[11px] text-white/55">
                Orb of Perpetual Pondering
              </p>
            </div>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex flex-col items-center justify-center gap-1.5 min-h-[54px] rounded-xl border border-slate-900/10 dark:border-white/12 bg-slate-50 dark:bg-white/[0.04] hover:bg-slate-100 dark:hover:bg-white/10 text-slate-800 dark:text-slate-100 text-xs font-medium transition-colors cursor-pointer"
          >
            {copied ? (
              <Check className="w-4 h-4 text-emerald-500" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
            <span>{copied ? 'Copied' : 'Copy Text'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadCard}
            className="inline-flex flex-col items-center justify-center gap-1.5 min-h-[54px] rounded-xl border border-slate-900/10 dark:border-white/12 bg-slate-50 dark:bg-white/[0.04] hover:bg-slate-100 dark:hover:bg-white/10 text-slate-800 dark:text-slate-100 text-xs font-medium transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Save Card</span>
          </button>

          <button
            type="button"
            onClick={handleNativeShare}
            className="inline-flex flex-col items-center justify-center gap-1.5 min-h-[54px] rounded-xl bg-slate-900 text-white hover:bg-slate-800 dark:bg-[#f4f2ee] dark:text-[#080b14] dark:hover:bg-white text-xs font-medium transition-colors cursor-pointer"
          >
            <Share2 className="w-4 h-4" />
            <span>Share</span>
          </button>
        </div>
      </div>
    </div>
  );
}
