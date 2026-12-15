import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Check,
  Copy,
  Share2,
  Shuffle,
} from 'lucide-react';
import type {
  OrbCatalogItem,
  OrbTheme,
  PonderingItem,
} from '../types/pondering';
import {
  createEmojiBurst,
  createStaticSettledEmojis,
  stepEmojiParticles,
  type EmojiParticle,
} from '../utils/emojiPhysics';
import { formatDailyNumber } from '../utils/ponderEngine';
import { CelestialOrb } from './CelestialOrb';

interface PonderViewProps {
  currentItem: PonderingItem | null;
  orbTheme: OrbTheme;
  equippedOrb: OrbCatalogItem;
  totalItems: number;
  tapCount: number;
  totalClicks: number;
  sparks: number;
  discoveredCount: number;
  currentStreak: number;
  isSaved: boolean;
  canGoBack: boolean;
  typewriterEnabled: boolean;
  liquidGlassEnabled: boolean;
  animationsEnabled: boolean;
  isDark: boolean;
  onPonder: () => void;
  onGoBack: () => void;
  onToggleSave: (id: number) => void;
  onOpenShare: (item: PonderingItem) => void;
  onOpenStats: () => void;
}

export function PonderView({
  currentItem,
  orbTheme,
  equippedOrb,
  totalItems,
  tapCount,
  totalClicks,
  sparks,
  discoveredCount,
  currentStreak,
  isSaved,
  canGoBack,
  typewriterEnabled,
  liquidGlassEnabled,
  animationsEnabled,
  isDark,
  onPonder,
  onGoBack,
  onToggleSave,
  onOpenShare,
  onOpenStats,
}: PonderViewProps) {
  const targetText =
    currentItem?.text ??
    'Tap the orb to uncover a random fact, thought, or cosmic absurdity.';

  const [displayedText, setDisplayedText] = useState(
    typewriterEnabled ? '' : targetText
  );
  const [isTyping, setIsTyping] = useState(false);
  const [copied, setCopied] = useState(false);
  const [emojiParticles, setEmojiParticles] = useState<EmojiParticle[]>([]);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const orbWrapperRef = useRef<HTMLDivElement | null>(null);
  const factCardRef = useRef<HTMLDivElement | null>(null);
  const particlesRef = useRef<EmojiParticle[]>([]);
  const emojiSpanRefs = useRef<Map<number, HTMLSpanElement>>(new Map());
  const prevTapRef = useRef(tapCount);
  const nextParticleIdRef = useRef(1);
  const rafRef = useRef<number>(0);

  const syncEmojiDom = (particles: EmojiParticle[]) => {
    for (const p of particles) {
      const el = emojiSpanRefs.current.get(p.id);
      if (!el) continue;
      const visibleProgress =
        p.elapsed < p.delay ? 0 : Math.min(1, (p.elapsed - p.delay) / 0.06);
      el.style.opacity = String(visibleProgress);
      el.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(
        1
      )}px, 0) translate(-50%, -50%) rotate(${p.rotation.toFixed(
        1
      )}deg) scale(${p.scale.toFixed(3)})`;
    }
  };

  // Clear resting emojis if discovery progress was reset
  useEffect(() => {
    if (!currentItem) {
      window.cancelAnimationFrame(rafRef.current);
      particlesRef.current = [];
      setEmojiParticles([]);
    }
  }, [currentItem]);

  // Eject 5-7 emojis upward from the orb onto the fact card on each click
  useEffect(() => {
    if (tapCount === prevTapRef.current) return;
    prevTapRef.current = tapCount;

    window.cancelAnimationFrame(rafRef.current);

    if (!currentItem?.emoji) {
      particlesRef.current = [];
      setEmojiParticles([]);
      return;
    }

    const stageEl = stageRef.current;
    const orbEl = orbWrapperRef.current;
    const cardEl = factCardRef.current;
    if (!stageEl || !orbEl || !cardEl) return;

    const stageRect = stageEl.getBoundingClientRect();
    const orbRect = orbEl.getBoundingClientRect();
    const cardRect = cardEl.getBoundingClientRect();

    const config = {
      emoji: currentItem.emoji,
      originX: orbRect.left - stageRect.left + orbRect.width / 2,
      originY: orbRect.top - stageRect.top + orbRect.height * 0.44,
      cardLeft: cardRect.left - stageRect.left,
      cardWidth: cardRect.width,
      cardTopY: cardRect.top - stageRect.top,
    };

    const nextParticles = animationsEnabled
      ? createEmojiBurst(config, () => nextParticleIdRef.current++)
      : createStaticSettledEmojis(config, () => nextParticleIdRef.current++);

    particlesRef.current = nextParticles;
    setEmojiParticles(nextParticles);

    if (!animationsEnabled) {
      return;
    }

    let lastTs = performance.now();
    const tick = (now: number) => {
      const dt = (now - lastTs) / 1000;
      lastTs = now;
      const active = stepEmojiParticles(particlesRef.current, dt);
      syncEmojiDom(particlesRef.current);
      if (active) {
        rafRef.current = window.requestAnimationFrame(tick);
      }
    };
    rafRef.current = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafRef.current);
    };
  }, [tapCount, currentItem?.emoji, animationsEnabled]);

  // Keep resting emojis aligned to card top if viewport resizes
  useEffect(() => {
    const handleResize = () => {
      const stageEl = stageRef.current;
      const cardEl = factCardRef.current;
      if (!stageEl || !cardEl || particlesRef.current.length === 0) return;

      const stageRect = stageEl.getBoundingClientRect();
      const cardRect = cardEl.getBoundingClientRect();
      const cardLeft = cardRect.left - stageRect.left;
      const cardTopY = cardRect.top - stageRect.top;
      const paddingX = Math.min(36, Math.max(20, cardRect.width * 0.08));
      const minX = cardLeft + paddingX;
      const maxX = Math.max(minX + 20, cardLeft + cardRect.width - paddingX);

      for (const p of particlesRef.current) {
        p.minX = minX;
        p.maxX = maxX;
        p.floorY = cardTopY - p.floorOffset;
        if (p.settled) {
          p.x = Math.min(maxX, Math.max(minX, p.x));
          p.y = p.floorY;
        }
      }
      syncEmojiDom(particlesRef.current);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (!typewriterEnabled) {
      setDisplayedText(targetText);
      setIsTyping(false);
      return;
    }

    setDisplayedText('');
    setIsTyping(true);
    let idx = 0;
    const stepMs = Math.max(
      11,
      Math.min(25, Math.round(1200 / Math.max(targetText.length, 20)))
    );

    const timer = window.setInterval(() => {
      idx += 1;
      if (idx >= targetText.length) {
        setDisplayedText(targetText);
        setIsTyping(false);
        window.clearInterval(timer);
      } else {
        setDisplayedText(targetText.slice(0, idx));
      }
    }, stepMs);

    return () => window.clearInterval(timer);
  }, [targetText, typewriterEnabled]);

  const finishTyping = () => {
    if (isTyping) {
      setDisplayedText(targetText);
      setIsTyping(false);
    }
  };

  const handleCopy = async () => {
    if (!currentItem) return;
    try {
      await navigator.clipboard.writeText(
        `“${currentItem.text}” — Orb of Perpetual Pondering`
      );
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API may be unavailable in restricted contexts.
    }
  };

  const discoveryPct =
    totalItems > 0 ? Math.round((discoveredCount / totalItems) * 100) : 0;

  const secondaryBtnClass = liquidGlassEnabled
    ? 'glass-pill-btn text-slate-700 dark:text-slate-100 hover:brightness-105'
    : 'matte-btn text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#1c243d]';

  return (
    <div className="flex flex-col items-center w-full max-w-4xl mx-auto px-4 sm:px-6 pt-2 sm:pt-5 pb-6">
      {/* Orb + Fact Card Stage (shared coordinate frame for ejected emojis) */}
      <div
        ref={stageRef}
        className="relative w-full flex flex-col items-center"
      >
        {/* Focal 3D Glass Orb Anchor */}
        <div
          ref={orbWrapperRef}
          className="mt-1 sm:mt-2 mb-3 sm:mb-5 flex flex-col items-center"
        >
          <CelestialOrb
            orbTheme={orbTheme}
            orbShape={equippedOrb.shape}
            nebulaStyle={equippedOrb.nebulaStyle}
            glassProfile={equippedOrb.glassProfile}
            tapCount={tapCount}
            liquidGlassEnabled={liquidGlassEnabled}
            animationsEnabled={animationsEnabled}
            isDark={isDark}
            onPonder={onPonder}
          />
        </div>

        {/* Pondering display stage */}
        <div
          ref={factCardRef}
          className={`relative z-10 w-full max-w-2xl rounded-3xl px-6 py-7 sm:px-10 sm:py-9 text-center min-h-[168px] sm:min-h-[186px] flex flex-col items-center justify-center transition-all duration-300 ${
            liquidGlassEnabled ? 'glass-panel' : 'matte-panel'
          }`}
        >
          {/* Quiet unboxed metadata line */}
          <div className="flex items-center justify-center gap-2 text-xs sm:text-[13px] tracking-wide text-slate-500 dark:text-slate-400 mb-3">
            {currentItem ? (
              <>
                <span
                  className="font-medium transition-colors duration-500"
                  style={{
                    color: isDark ? orbTheme.accentHex : orbTheme.lightAccentHex,
                  }}
                >
                  {currentItem.kind}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {formatDailyNumber(currentItem.id, totalItems)}
                </span>
              </>
            ) : (
              <span className="font-mono tabular-nums">
                {totalItems} curated facts &amp; thoughts inside
              </span>
            )}
          </div>

          {/* Display quote */}
          <p
            onClick={finishTyping}
            className="font-display text-[1.42rem] sm:text-[1.92rem] md:text-[2.1rem] leading-[1.34] font-normal text-slate-900 dark:text-[#f4f2ee] max-w-[34ch] mx-auto cursor-pointer"
            style={{ textWrap: 'balance' }}
            aria-live="polite"
          >
            {displayedText}
            {isTyping && (
              <span
                className="inline-block w-[2px] h-[0.95em] ml-1 align-[-0.1em] opacity-75 animate-pulse"
                style={{ backgroundColor: orbTheme.accentHex }}
                aria-hidden="true"
              />
            )}
          </p>
        </div>

        {/* Ejected emojis bursting from orb, bouncing softly, and resting along card top */}
        {emojiParticles.length > 0 && (
          <div
            className="pointer-events-none absolute inset-0 z-20 overflow-visible"
            aria-hidden="true"
          >
            {emojiParticles.map((p) => (
              <span
                key={p.id}
                ref={(el) => {
                  if (el) {
                    emojiSpanRefs.current.set(p.id, el);
                  } else {
                    emojiSpanRefs.current.delete(p.id);
                  }
                }}
                className="absolute left-0 top-0 text-[24px] sm:text-[28px] leading-none select-none will-change-transform drop-shadow-[0_4px_8px_rgba(0,0,0,0.28)]"
                style={{
                  transform: `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(
                    1
                  )}px, 0) translate(-50%, -50%) rotate(${p.rotation.toFixed(
                    1
                  )}deg) scale(${p.scale.toFixed(3)})`,
                  opacity: p.elapsed < p.delay ? 0 : 1,
                }}
              >
                {p.emoji}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Primary & utility action controls */}
      <div className="mt-6 sm:mt-8 flex items-center justify-center gap-2 sm:gap-3">
        <button
          type="button"
          onClick={onGoBack}
          disabled={!canGoBack}
          aria-label="Previous pondering"
          className={`inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-2xl disabled:opacity-35 disabled:cursor-not-allowed transition-all cursor-pointer ${secondaryBtnClass}`}
        >
          <ArrowLeft className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onPonder}
          className="inline-flex items-center justify-center gap-2.5 min-h-[48px] px-6 sm:px-7 py-3 rounded-2xl bg-slate-900 text-white hover:bg-slate-800 dark:bg-[#f4f2ee] dark:text-[#080b14] dark:hover:bg-white font-medium text-sm sm:text-[15px] transition-all active:scale-[0.97] shadow-lg whitespace-nowrap shrink-0 cursor-pointer"
          style={{
            boxShadow: liquidGlassEnabled
              ? `0 10px 28px ${orbTheme.glowRgba}`
              : undefined,
          }}
        >
          <Shuffle className="w-4 h-4" />
          <span>{currentItem ? 'Ponder Again' : 'Ponder Now'}</span>
        </button>

        <button
          type="button"
          onClick={() => currentItem && onToggleSave(currentItem.id)}
          disabled={!currentItem}
          aria-label={isSaved ? 'Remove from saved' : 'Save this pondering'}
          aria-pressed={isSaved}
          className={`inline-flex items-center justify-center gap-1.5 min-w-[44px] min-h-[44px] px-3 sm:px-3.5 rounded-2xl transition-all whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
            isSaved
              ? 'border border-[#e6c47b]/60 bg-[#e6c47b]/18 text-[#7a5a1d] dark:text-[#e6c47b]'
              : secondaryBtnClass
          }`}
        >
          <Bookmark className="w-4 h-4" fill={isSaved ? 'currentColor' : 'none'} />
          <span className="hidden sm:inline text-sm font-medium">
            {isSaved ? 'Saved' : 'Save'}
          </span>
        </button>

        <button
          type="button"
          onClick={handleCopy}
          disabled={!currentItem}
          aria-label={copied ? 'Copied to clipboard' : 'Copy pondering text'}
          className={`inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-2xl disabled:opacity-35 disabled:cursor-not-allowed transition-all cursor-pointer ${secondaryBtnClass}`}
        >
          {copied ? (
            <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          ) : (
            <Copy className="w-4 h-4" />
          )}
        </button>

        <button
          type="button"
          onClick={() => currentItem && onOpenShare(currentItem)}
          disabled={!currentItem}
          aria-label="Share pondering card"
          className={`inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-2xl disabled:opacity-35 disabled:cursor-not-allowed transition-all cursor-pointer ${secondaryBtnClass}`}
        >
          <Share2 className="w-4 h-4" />
        </button>
      </div>

      {/* Quiet interaction & keyboard hint on desktop */}
      <p className="hidden md:block mt-4 text-xs text-slate-400 dark:text-slate-500">
        Hover, drag to rotate, or tap the liquid glass relic · Space to ponder · S to save · C to copy · ← for previous
      </p>

      {/* Progress summary strip */}
      <button
        type="button"
        onClick={onOpenStats}
        className="mt-7 sm:mt-10 w-full max-w-2xl grid grid-cols-2 sm:grid-cols-4 gap-y-4 border-t border-slate-900/[0.08] dark:border-white/[0.08] pt-5 pb-2 text-center hover:opacity-85 transition-opacity cursor-pointer"
        aria-label="Open discovery progress and statistics"
      >
        <div className="px-2">
          <div className="font-mono tabular-nums text-lg sm:text-xl font-medium text-slate-900 dark:text-white">
            {totalClicks}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Pondered
          </div>
        </div>
        <div className="px-2 sm:border-l border-slate-900/[0.08] dark:border-white/[0.08]">
          <div className="font-mono tabular-nums text-lg sm:text-xl font-medium text-slate-900 dark:text-white">
            {discoveredCount}
            <span className="text-xs sm:text-sm text-slate-400 dark:text-slate-500">
              /{totalItems}
            </span>
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Discovered · {discoveryPct}%
          </div>
        </div>
        <div className="px-2 sm:border-l border-slate-900/[0.08] dark:border-white/[0.08]">
          <div className="font-mono tabular-nums text-lg sm:text-xl font-medium text-slate-900 dark:text-white">
            {currentStreak}
            <span className="text-xs sm:text-sm text-slate-400 dark:text-slate-500">
              d
            </span>
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Daily Streak
          </div>
        </div>
        <div className="px-2 sm:border-l border-slate-900/[0.08] dark:border-white/[0.08]">
          <div className="font-mono tabular-nums text-lg sm:text-xl font-medium text-slate-900 dark:text-white">
            {sparks}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Starlight Sparks
          </div>
        </div>
      </button>
    </div>
  );
}
