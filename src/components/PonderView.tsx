import { useEffect, useRef, useState, type CSSProperties } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Check,
  ChevronDown,
  Copy,
  Layers,
  Share2,
} from 'lucide-react';
import type {
  OrbCatalogItem,
  OrbTheme,
  PonderingCategory,
  PonderingItem,
} from '../types/pondering';
import {
  createEmojiBurst,
  createStaticSettledEmojis,
  recomputeEmojiBoxBounds,
  stepEmojiParticles,
  type EmojiParticle,
} from '../utils/emojiPhysics';
import { formatDailyNumber } from '../utils/ponderEngine';
import { parsePonderingQuote } from '../utils/shareCardRenderer';
import { CelestialOrb } from './CelestialOrb';

interface PonderViewProps {
  currentItem: PonderingItem | null;
  orbTheme: OrbTheme;
  equippedOrb: OrbCatalogItem;
  selectedCategory: PonderingCategory | 'All';
  orbOnlyMode: boolean;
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
  onOpenCategoryPicker: () => void;
  onOpenShare: (item: PonderingItem) => void;
  onOpenStats: () => void;
}

export function PonderView({
  currentItem,
  orbTheme,
  equippedOrb,
  selectedCategory,
  orbOnlyMode,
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
  onOpenCategoryPicker,
  onOpenShare,
  onOpenStats,
}: PonderViewProps) {
  const parsedQuote = currentItem ? parsePonderingQuote(currentItem) : null;
  const targetText = parsedQuote
    ? parsedQuote.author
      ? `“${parsedQuote.body}” — ${parsedQuote.author}`
      : parsedQuote.body
    : selectedCategory === 'All'
      ? 'Tap the orb to uncover a random fact, thought, quote, or joke.'
      : `Tap the orb to explore ${selectedCategory}.`;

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
  const airborneSpanRefs = useRef<Map<number, HTMLSpanElement>>(new Map());
  const interiorSpanRefs = useRef<Map<number, HTMLSpanElement>>(new Map());
  const prevTapRef = useRef(tapCount);
  const nextParticleIdRef = useRef(1);
  const rafRef = useRef<number>(0);

  const syncEmojiDom = (particles: EmojiParticle[]) => {
    for (const p of particles) {
      const airborneEl = airborneSpanRefs.current.get(p.id);
      const interiorEl = interiorSpanRefs.current.get(p.id);
      const visibleProgress =
        p.elapsed < p.delay ? 0 : Math.min(1, (p.elapsed - p.delay) / 0.06);

      if (!p.enteredBox) {
        if (airborneEl) {
          airborneEl.style.opacity = String(visibleProgress);
          airborneEl.style.transform = `translate3d(${p.x.toFixed(
            1
          )}px, ${p.y.toFixed(
            1
          )}px, 0) translate(-50%, -50%) rotate(${p.rotation.toFixed(
            1
          )}deg) scale(${p.scale.toFixed(3)})`;
        }
        if (interiorEl) {
          interiorEl.style.opacity = '0';
        }
      } else {
        if (airborneEl) {
          airborneEl.style.opacity = '0';
        }
        if (interiorEl) {
          const localX = p.x - p.cardLeft;
          const localY = p.y - p.cardTopY;
          interiorEl.style.opacity = String(0.92 * visibleProgress);
          interiorEl.style.transform = `translate3d(${localX.toFixed(
            1
          )}px, ${localY.toFixed(
            1
          )}px, 0) translate(-50%, -50%) rotate(${p.rotation.toFixed(
            1
          )}deg) scale(${p.scale.toFixed(3)})`;
        }
      }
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

  // Eject 5-7 varied-size emojis from orb, drop into the glass box, and float weightlessly around its edges
  useEffect(() => {
    if (tapCount === prevTapRef.current) return;
    prevTapRef.current = tapCount;

    window.cancelAnimationFrame(rafRef.current);

    if (orbOnlyMode || !currentItem?.emoji) {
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
      cardHeight: cardRect.height,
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
  }, [tapCount, currentItem?.emoji, animationsEnabled, orbOnlyMode]);

  // Keep interior floating emojis bound cleanly inside the glass prism box when resizing or rotating tablet/phone
  useEffect(() => {
    const updateBounds = () => {
      const stageEl = stageRef.current;
      const cardEl = factCardRef.current;
      if (!stageEl || !cardEl || particlesRef.current.length === 0) return;

      const stageRect = stageEl.getBoundingClientRect();
      const cardRect = cardEl.getBoundingClientRect();

      recomputeEmojiBoxBounds(particlesRef.current, {
        cardLeft: cardRect.left - stageRect.left,
        cardWidth: cardRect.width,
        cardTopY: cardRect.top - stageRect.top,
        cardHeight: cardRect.height,
      });
      syncEmojiDom(particlesRef.current);
    };

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && factCardRef.current) {
      observer = new ResizeObserver(updateBounds);
      observer.observe(factCardRef.current);
    }

    window.addEventListener('resize', updateBounds);
    return () => {
      window.removeEventListener('resize', updateBounds);
      observer?.disconnect();
    };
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
      const parsed = parsePonderingQuote(currentItem);
      const copyString = parsed.author
        ? `“${parsed.body}” — ${parsed.author} (Orb of Perpetual Pondering)`
        : `“${currentItem.text}” — Orb of Perpetual Pondering`;
      await navigator.clipboard.writeText(copyString);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API may be unavailable in restricted contexts.
    }
  };

  const secondaryBtnClass = liquidGlassEnabled
    ? 'glass-pill-btn text-slate-700 dark:text-slate-100 hover:brightness-105'
    : 'matte-btn text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#1c243d]';

  const prismRimColor = isDark ? orbTheme.accentHex : orbTheme.lightAccentHex;
  const prismBoxStyle = {
    '--prism-rim': prismRimColor,
    '--prism-glow': orbTheme.glowRgba,
  } as CSSProperties;

  if (orbOnlyMode) {
    return (
      <div className="flex flex-col items-center justify-center w-full h-full max-w-4xl mx-auto px-4">
        <CelestialOrb
          orbTheme={orbTheme}
          orbShape={equippedOrb.shape}
          nebulaStyle={equippedOrb.nebulaStyle}
          glassProfile={equippedOrb.glassProfile}
          tapCount={tapCount}
          liquidGlassEnabled={liquidGlassEnabled}
          animationsEnabled={animationsEnabled}
          isDark={isDark}
          sizeClassName="w-[clamp(224px,40dvh,350px)] h-[clamp(224px,40dvh,350px)] sm:w-[clamp(264px,44dvh,400px)] sm:h-[clamp(264px,44dvh,400px)]"
          onPonder={onPonder}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col justify-between items-center w-full h-full max-w-4xl mx-auto px-3.5 sm:px-6 pt-1.5 sm:pt-4 pb-2 sm:pb-4">
      {/* Orb + Frosted 3D Glass Prism Stage (shared coordinate frame for drop-in emojis) */}
      <div
        ref={stageRef}
        className="relative w-full flex-1 min-h-0 flex flex-col items-center justify-center gap-2 sm:gap-4"
      >
        {/* Focal 3D Glass Orb Anchor */}
        <div
          ref={orbWrapperRef}
          className="shrink-0 flex flex-col items-center"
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

        {/* Frosted 3D Glass Prism Fact Chamber */}
        <div
          ref={factCardRef}
          style={prismBoxStyle}
          className={`relative z-10 w-full max-w-xl md:max-w-2xl flex-1 min-h-[144px] max-h-[250px] sm:max-h-[290px] md:max-h-[310px] rounded-[28px] px-7 py-5 sm:px-12 sm:py-7 text-center flex flex-col items-center justify-center overflow-hidden transition-all duration-500 ${
            liquidGlassEnabled ? 'glass-prism-box' : 'matte-prism-box'
          }`}
        >
          {/* Specular 3D prism facet highlights & inner edge sheen */}
          <div
            className="pointer-events-none absolute inset-0 rounded-[inherit] z-[1]"
            style={{
              background: isDark
                ? 'linear-gradient(132deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0.02) 32%, transparent 58%, rgba(255,255,255,0.06) 100%)'
                : 'linear-gradient(132deg, rgba(255,255,255,0.68) 0%, rgba(255,255,255,0.1) 34%, transparent 62%, rgba(255,255,255,0.34) 100%)',
            }}
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute inset-x-6 top-0 h-[1.5px] rounded-full z-[2] opacity-85"
            style={{
              background: `linear-gradient(90deg, transparent 0%, ${prismRimColor} 50%, transparent 100%)`,
            }}
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute inset-x-8 bottom-0 h-[1px] rounded-full z-[2] opacity-55"
            style={{
              background: `linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.75) 50%, transparent 100%)`,
            }}
            aria-hidden="true"
          />

          {/* Clipped interior layer: emojis float weightlessly around the edges inside the glass box */}
          {emojiParticles.length > 0 && (
            <div
              className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit] z-[4]"
              aria-hidden="true"
            >
              {emojiParticles.map((p) => {
                const localX = p.x - p.cardLeft;
                const localY = p.y - p.cardTopY;
                return (
                  <span
                    key={`in-${p.id}`}
                    ref={(el) => {
                      if (el) {
                        interiorSpanRefs.current.set(p.id, el);
                      } else {
                        interiorSpanRefs.current.delete(p.id);
                      }
                    }}
                    className="absolute left-0 top-0 text-[20px] sm:text-[25px] leading-none select-none will-change-transform drop-shadow-[0_4px_10px_rgba(0,0,0,0.22)]"
                    style={{
                      transform: `translate3d(${localX.toFixed(
                        1
                      )}px, ${localY.toFixed(
                        1
                      )}px, 0) translate(-50%, -50%) rotate(${p.rotation.toFixed(
                        1
                      )}deg) scale(${p.scale.toFixed(3)})`,
                      opacity: p.enteredBox ? 0.92 : 0,
                    }}
                  >
                    {p.emoji}
                  </span>
                );
              })}
            </div>
          )}

          {/* Protected center typography zone (crisp legibility over interior floats) */}
          <div className="relative z-10 w-full max-h-full overflow-y-auto px-2 sm:px-5 flex flex-col items-center justify-center">
            {/* Quiet unboxed metadata line */}
            <div className="flex items-center justify-center gap-2 text-[11px] sm:text-[13px] tracking-wide text-slate-500 dark:text-slate-400 mb-2 sm:mb-3 shrink-0">
              {currentItem ? (
                <>
                  <span
                    className="font-medium transition-colors duration-500"
                    style={{ color: prismRimColor }}
                  >
                    {currentItem.category}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {formatDailyNumber(currentItem.id)}
                  </span>
                </>
              ) : (
                <span>
                  Curated facts, thoughts, quotes &amp; cosmic absurdities inside
                </span>
              )}
            </div>

            {/* Display quote */}
            <p
              onClick={finishTyping}
              className="font-display text-[1.22rem] sm:text-[1.68rem] md:text-[1.92rem] leading-[1.33] font-normal text-slate-900 dark:text-[#f4f2ee] max-w-[28ch] sm:max-w-[33ch] mx-auto cursor-pointer drop-shadow-[0_1px_1px_rgba(255,255,255,0.2)] dark:drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]"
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
        </div>

        {/* Airborne emoji burst above the glass box before dropping inside */}
        {emojiParticles.length > 0 && (
          <div
            className="pointer-events-none absolute inset-0 z-20 overflow-visible"
            aria-hidden="true"
          >
            {emojiParticles.map((p) => (
              <span
                key={`air-${p.id}`}
                ref={(el) => {
                  if (el) {
                    airborneSpanRefs.current.set(p.id, el);
                  } else {
                    airborneSpanRefs.current.delete(p.id);
                  }
                }}
                className="absolute left-0 top-0 text-[20px] sm:text-[25px] leading-none select-none will-change-transform drop-shadow-[0_4px_8px_rgba(0,0,0,0.28)]"
                style={{
                  transform: `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(
                    1
                  )}px, 0) translate(-50%, -50%) rotate(${p.rotation.toFixed(
                    1
                  )}deg) scale(${p.scale.toFixed(3)})`,
                  opacity: !p.enteredBox && p.elapsed >= p.delay ? 1 : 0,
                }}
              >
                {p.emoji}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Bottom Thumb-Zone Controls & Compact Single-Row Progress Strip */}
      <div className="w-full shrink-0 flex flex-col items-center pt-2.5 sm:pt-4">
        {/* Primary & utility action controls */}
        <div className="flex items-center justify-center gap-1.5 sm:gap-3">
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
            onClick={onOpenCategoryPicker}
            aria-label={`Select category, current: ${
              selectedCategory === 'All' ? 'All Topics' : selectedCategory
            }`}
            className={`inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 sm:px-5 py-2 rounded-2xl font-medium text-[13px] sm:text-[15px] transition-all active:scale-[0.97] whitespace-nowrap shrink-0 cursor-pointer ${secondaryBtnClass}`}
          >
            <Layers className="w-4 h-4 shrink-0" style={{ color: prismRimColor }} />
            <span className="max-w-[104px] sm:max-w-[140px] truncate">
              {selectedCategory === 'All' ? 'All Topics' : selectedCategory}
            </span>
            <ChevronDown className="w-3.5 h-3.5 opacity-65 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => currentItem && onToggleSave(currentItem.id)}
            disabled={!currentItem}
            aria-label={isSaved ? 'Remove from saved' : 'Save this pondering'}
            aria-pressed={isSaved}
            className={`inline-flex items-center justify-center gap-1.5 min-w-[44px] min-h-[44px] sm:px-3.5 rounded-2xl transition-all whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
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
        <p className="hidden lg:block mt-3 text-xs text-slate-400 dark:text-slate-500">
          Tap or drag the crystal · Space to ponder · S to save · C to copy · ← for previous
        </p>

        {/* Single-row 5-column progress summary strip including active Category */}
        <div className="mt-3 sm:mt-5 w-full max-w-xl md:max-w-2xl grid grid-cols-5 border-t border-slate-900/[0.08] dark:border-white/[0.08] pt-2.5 sm:pt-4 pb-0.5 text-center">
          <button
            type="button"
            onClick={onOpenCategoryPicker}
            className="px-1 sm:px-2 flex flex-col items-center justify-center hover:opacity-85 transition-opacity cursor-pointer min-w-0"
            aria-label="Change active pondering category"
          >
            <div
              className="text-[12px] sm:text-[17px] font-medium truncate max-w-full leading-tight sm:leading-[28px]"
              style={{ color: prismRimColor }}
            >
              {selectedCategory === 'All' ? 'All' : selectedCategory}
            </div>
            <div className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5 whitespace-nowrap">
              Category
            </div>
          </button>

          <button
            type="button"
            onClick={onOpenStats}
            className="col-span-4 grid grid-cols-4 hover:opacity-85 transition-opacity cursor-pointer"
            aria-label="Open discovery progress and statistics"
          >
            <div className="px-1 sm:px-2 border-l border-slate-900/[0.08] dark:border-white/[0.08]">
              <div className="font-mono tabular-nums text-sm sm:text-xl font-medium text-slate-900 dark:text-white">
                {totalClicks}
              </div>
              <div className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5 whitespace-nowrap">
                Pondered
              </div>
            </div>
            <div className="px-1 sm:px-2 border-l border-slate-900/[0.08] dark:border-white/[0.08]">
              <div className="font-mono tabular-nums text-sm sm:text-xl font-medium text-slate-900 dark:text-white">
                {discoveredCount}
              </div>
              <div className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5 whitespace-nowrap">
                <span className="sm:hidden">Found</span>
                <span className="hidden sm:inline">Discovered</span>
              </div>
            </div>
            <div className="px-1 sm:px-2 border-l border-slate-900/[0.08] dark:border-white/[0.08]">
              <div className="font-mono tabular-nums text-sm sm:text-xl font-medium text-slate-900 dark:text-white">
                {currentStreak}
                <span className="text-[11px] sm:text-sm text-slate-400 dark:text-slate-500">
                  d
                </span>
              </div>
              <div className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5 whitespace-nowrap">
                Streak
              </div>
            </div>
            <div className="px-1 sm:px-2 border-l border-slate-900/[0.08] dark:border-white/[0.08]">
              <div className="font-mono tabular-nums text-sm sm:text-xl font-medium text-slate-900 dark:text-white">
                {sparks}
              </div>
              <div className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5 whitespace-nowrap">
                Sparks
              </div>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
