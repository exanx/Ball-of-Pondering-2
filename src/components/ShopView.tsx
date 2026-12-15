import { useState } from 'react';
import { Check, Lock, Sparkles } from 'lucide-react';
import { ORB_CATALOG } from '../data/orbCatalog';
import {
  ORB_THEMES,
  type OrbCatalogItem,
  type OrbShape,
} from '../types/pondering';
import {
  getThemeIndexForThemeId,
  pickNextOrbThemeIndex,
} from '../utils/ponderEngine';
import { CelestialOrb } from './CelestialOrb';

interface ShopViewProps {
  sparks: number;
  ownedOrbIds: readonly string[];
  equippedOrbId: string;
  liquidGlassEnabled: boolean;
  animationsEnabled: boolean;
  isDark: boolean;
  onBuyOrb: (orbId: string) => void;
  onEquipOrb: (orbId: string) => void;
  onGoToPonder: () => void;
}

function RelicSvgThumbnail({
  orb,
  isDark,
}: {
  orb: OrbCatalogItem;
  isDark: boolean;
}) {
  const gradId = `relic-grad-${orb.id}`;
  const rimId = `relic-rim-${orb.id}`;
  const accent = isDark ? orb.theme.accentHex : orb.theme.lightAccentHex;

  const renderShape = (shape: OrbShape) => {
    switch (shape) {
      case 'cube':
        return (
          <g>
            <rect
              x="28"
              y="28"
              width="64"
              height="64"
              rx="14"
              fill={`url(#${gradId})`}
              stroke={`url(#${rimId})`}
              strokeWidth="2.2"
            />
            <path
              d="M36 44 L60 32 L84 44 L60 56 Z"
              fill="rgba(255,255,255,0.22)"
            />
            <path
              d="M60 56 L84 44 L84 74 L60 86 Z"
              fill="rgba(0,0,0,0.18)"
            />
          </g>
        );
      case 'octahedron':
        return (
          <g>
            <polygon
              points="60,16 98,60 60,104 22,60"
              fill={`url(#${gradId})`}
              stroke={`url(#${rimId})`}
              strokeWidth="2.2"
            />
            <polygon
              points="60,16 60,104 22,60"
              fill="rgba(255,255,255,0.16)"
            />
            <line
              x1="22"
              y1="60"
              x2="98"
              y2="60"
              stroke="rgba(255,255,255,0.42)"
              strokeWidth="1.2"
            />
          </g>
        );
      case 'dodecahedron':
        return (
          <g>
            <polygon
              points="60,18 93,37 100,74 74,100 46,100 20,74 27,37"
              fill={`url(#${gradId})`}
              stroke={`url(#${rimId})`}
              strokeWidth="2.2"
            />
            <polygon
              points="60,36 80,50 72,74 48,74 40,50"
              fill="rgba(255,255,255,0.18)"
              stroke="rgba(255,255,255,0.45)"
              strokeWidth="1.2"
            />
            <line
              x1="60"
              y1="18"
              x2="60"
              y2="36"
              stroke="rgba(255,255,255,0.38)"
              strokeWidth="1.1"
            />
            <line
              x1="93"
              y1="37"
              x2="80"
              y2="50"
              stroke="rgba(255,255,255,0.38)"
              strokeWidth="1.1"
            />
            <line
              x1="27"
              y1="37"
              x2="40"
              y2="50"
              stroke="rgba(255,255,255,0.38)"
              strokeWidth="1.1"
            />
          </g>
        );
      case 'icosahedron':
        return (
          <g>
            <polygon
              points="60,16 97,38 97,82 60,104 23,82 23,38"
              fill={`url(#${gradId})`}
              stroke={`url(#${rimId})`}
              strokeWidth="2.2"
            />
            <polygon
              points="60,32 84,74 36,74"
              fill="rgba(255,255,255,0.2)"
              stroke="rgba(255,255,255,0.45)"
              strokeWidth="1.2"
            />
            <line
              x1="60"
              y1="16"
              x2="60"
              y2="32"
              stroke="rgba(255,255,255,0.4)"
              strokeWidth="1.1"
            />
            <line
              x1="97"
              y1="38"
              x2="60"
              y2="32"
              stroke="rgba(255,255,255,0.35)"
              strokeWidth="1.1"
            />
            <line
              x1="23"
              y1="38"
              x2="60"
              y2="32"
              stroke="rgba(255,255,255,0.35)"
              strokeWidth="1.1"
            />
          </g>
        );
      case 'heart':
        return (
          <g>
            <path
              d="M60 94 C44 82, 20 65, 20 44 C20 29, 32 20, 45 20 C52 20, 57 24, 60 30 C63 24, 68 20, 75 20 C88 20, 100 29, 100 44 C100 65, 76 82, 60 94 Z"
              fill={`url(#${gradId})`}
              stroke={`url(#${rimId})`}
              strokeWidth="2.2"
            />
            <path
              d="M44 27 C34 27, 28 34, 28 43 C28 50, 32 56, 39 62"
              fill="none"
              stroke="rgba(255,255,255,0.48)"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
          </g>
        );
      case 'torus':
        return (
          <g>
            <circle
              cx="60"
              cy="60"
              r="30"
              fill="none"
              stroke={`url(#${gradId})`}
              strokeWidth="20"
            />
            <circle
              cx="60"
              cy="60"
              r="39.5"
              fill="none"
              stroke={`url(#${rimId})`}
              strokeWidth="1.8"
            />
            <circle
              cx="60"
              cy="60"
              r="20.5"
              fill="none"
              stroke="rgba(255,255,255,0.4)"
              strokeWidth="1.4"
            />
          </g>
        );
      case 'octagon':
        return (
          <g>
            <polygon
              points="44,20 76,20 100,44 100,76 76,100 44,100 20,76 20,44"
              fill={`url(#${gradId})`}
              stroke={`url(#${rimId})`}
              strokeWidth="2.2"
            />
            <polygon
              points="48,30 72,30 90,48 90,72 72,90 48,90 30,72 30,48"
              fill="none"
              stroke="rgba(255,255,255,0.42)"
              strokeWidth="1.2"
            />
          </g>
        );
      case 'stellated':
        return (
          <g>
            <path
              d="M60 22 C84 22, 98 44, 86 64 C76 82, 44 82, 34 64 C22 44, 36 22, 60 22 Z"
              fill="none"
              stroke={`url(#${gradId})`}
              strokeWidth="14"
              strokeLinecap="round"
            />
            <path
              d="M60 98 C36 98, 22 76, 34 56 C44 38, 76 38, 86 56 C98 76, 84 98, 60 98 Z"
              fill="none"
              stroke={`url(#${rimId})`}
              strokeWidth="6"
              strokeLinecap="round"
              opacity="0.88"
            />
            <circle cx="60" cy="60" r="8" fill={orb.theme.orbCore} opacity="0.85" />
          </g>
        );
      case 'sphere':
      default:
        return (
          <g>
            <circle
              cx="60"
              cy="60"
              r="38"
              fill={`url(#${gradId})`}
              stroke={`url(#${rimId})`}
              strokeWidth="2"
            />
            <ellipse
              cx="47"
              cy="44"
              rx="12"
              ry="7"
              transform="rotate(-28 47 44)"
              fill="rgba(255,255,255,0.34)"
            />
          </g>
        );
    }
  };

  return (
    <svg
      viewBox="0 0 120 120"
      className="w-24 h-24 drop-shadow-[0_10px_24px_rgba(0,0,0,0.22)]"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={gradId} cx="36%" cy="30%" r="72%">
          <stop offset="0%" stopColor={orb.theme.orbCore} />
          <stop offset="46%" stopColor={orb.theme.orbMid} />
          <stop offset="100%" stopColor={orb.theme.orbEdge} />
        </radialGradient>
        <linearGradient id={rimId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.9" />
          <stop offset="50%" stopColor={accent} stopOpacity="0.85" />
          <stop offset="100%" stopColor={orb.theme.nebulaSecondary} stopOpacity="0.9" />
        </linearGradient>
      </defs>
      {renderShape(orb.shape)}
    </svg>
  );
}

export function ShopView({
  sparks,
  ownedOrbIds,
  equippedOrbId,
  liquidGlassEnabled,
  animationsEnabled,
  isDark,
  onBuyOrb,
  onEquipOrb,
  onGoToPonder,
}: ShopViewProps) {
  const [inspectedOrbId, setInspectedOrbId] = useState<string>(equippedOrbId);
  const [previewTapCount, setPreviewTapCount] = useState(0);
  const [previewThemeIndex, setPreviewThemeIndex] = useState<number | null>(
    null
  );

  const inspectedOrb =
    ORB_CATALOG.find((o) => o.id === inspectedOrbId) ?? ORB_CATALOG[0];
  const previewTheme =
    previewThemeIndex === null
      ? inspectedOrb.theme
      : ORB_THEMES[previewThemeIndex] ?? inspectedOrb.theme;
  const ownedSet = new Set(ownedOrbIds);

  const isInspectedOwned = ownedSet.has(inspectedOrb.id);
  const isInspectedEquipped = equippedOrbId === inspectedOrb.id;
  const canAffordInspected = sparks >= inspectedOrb.price;

  const cardSurface = liquidGlassEnabled ? 'glass-panel' : 'matte-panel';
  const inspectedAccent = isDark
    ? previewTheme.accentHex
    : previewTheme.lightAccentHex;

  const selectInspectedOrb = (orb: OrbCatalogItem) => {
    setInspectedOrbId(orb.id);
    setPreviewThemeIndex(null);
    setPreviewTapCount((c) => c + 1);
  };

  const handlePreviewTap = () => {
    setPreviewTapCount((c) => c + 1);
    setPreviewThemeIndex((idx) =>
      pickNextOrbThemeIndex(idx ?? getThemeIndexForThemeId(inspectedOrb.theme.id))
    );
  };

  const handlePrimaryAction = () => {
    if (isInspectedEquipped) return;
    if (isInspectedOwned) {
      onEquipOrb(inspectedOrb.id);
      setPreviewTapCount((c) => c + 1);
    } else if (canAffordInspected) {
      onBuyOrb(inspectedOrb.id);
      setPreviewTapCount((c) => c + 1);
    }
  };

  return (
    <div className="w-full max-w-5xl mx-auto px-3.5 sm:px-6 pt-3 sm:pt-7 pb-10">
      {/* Header row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4 mb-5 sm:mb-7">
        <div>
          <h1 className="font-display text-2xl sm:text-4xl font-normal text-slate-900 dark:text-[#f4f2ee]">
            Orb Shop
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Collect distinct crystal geometries, prismatic glass finishes, and
            living nebulae.
          </p>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-4 w-full sm:w-auto">
          <div className="text-left sm:text-right">
            <div className="inline-flex items-center gap-1.5 font-mono tabular-nums text-lg sm:text-xl font-medium text-slate-900 dark:text-[#f4f2ee]">
              <Sparkles className="w-4 h-4 text-[#9d8df1]" />
              <span>{sparks}</span>
            </div>
            <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
              Starlight Sparks
            </p>
          </div>

          <button
            type="button"
            onClick={onGoToPonder}
            className="min-h-[44px] px-4 sm:px-5 rounded-2xl bg-slate-900 text-white hover:bg-slate-800 dark:bg-[#f4f2ee] dark:text-[#080b14] dark:hover:bg-white text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            Back to Orb
          </button>
        </div>
      </div>

      {/* Live 3D Showcase Panel (single WebGL instance for sharp performance) */}
      <section
        aria-label="Selected relic 3D preview"
        className={`rounded-3xl p-4 sm:p-7 mb-6 sm:mb-8 grid grid-cols-1 md:grid-cols-[248px_1fr] items-center gap-4 sm:gap-6 md:gap-9 ${cardSurface}`}
      >
        <div className="flex flex-col items-center justify-center">
          <CelestialOrb
            orbTheme={previewTheme}
            orbShape={inspectedOrb.shape}
            nebulaStyle={inspectedOrb.nebulaStyle}
            glassProfile={inspectedOrb.glassProfile}
            tapCount={previewTapCount}
            liquidGlassEnabled={liquidGlassEnabled}
            animationsEnabled={animationsEnabled}
            isDark={isDark}
            sizeClassName="w-[192px] h-[192px] sm:w-[238px] sm:h-[238px] md:w-[248px] md:h-[248px]"
            onPonder={handlePreviewTap}
          />
          <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1 text-center">
            Drag to rotate · Tap preview to cycle colors
          </p>
        </div>

        <div className="flex flex-col justify-center">
          <div
            className="text-xs font-medium tracking-wide mb-2"
            style={{ color: inspectedAccent }}
          >
            {inspectedOrb.shapeLabel} · {inspectedOrb.materialLabel} ·{' '}
            {inspectedOrb.nebulaLabel}
          </div>

          <h2 className="font-display text-2xl sm:text-3xl font-normal text-slate-900 dark:text-[#f4f2ee]">
            {inspectedOrb.name}
          </h2>

          <p className="text-sm sm:text-[15px] leading-relaxed text-slate-600 dark:text-slate-300 mt-2.5 max-w-xl">
            {inspectedOrb.description}
          </p>

          {/* Optical specifications */}
          <div className="mt-5 pt-4 border-t border-slate-900/[0.08] dark:border-white/[0.08] grid grid-cols-3 gap-4 max-w-md">
            <div>
              <div className="font-mono tabular-nums text-base font-medium text-slate-900 dark:text-white">
                {inspectedOrb.glassProfile.ior.toFixed(2)}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                Refractive IOR
              </div>
            </div>
            <div>
              <div className="font-mono tabular-nums text-base font-medium text-slate-900 dark:text-white">
                {inspectedOrb.glassProfile.dispersion.toFixed(1)}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                Dispersion
              </div>
            </div>
            <div>
              <div className="font-mono tabular-nums text-base font-medium text-slate-900 dark:text-white">
                {inspectedOrb.price === 0 ? 'Starter' : `${inspectedOrb.price}`}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {inspectedOrb.price === 0 ? 'Included' : 'Sparks'}
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={handlePrimaryAction}
              disabled={
                isInspectedEquipped ||
                (!isInspectedOwned && !canAffordInspected)
              }
              className={`inline-flex items-center justify-center gap-2 min-h-[46px] px-6 rounded-2xl text-sm font-medium transition-all cursor-pointer disabled:cursor-not-allowed ${
                isInspectedEquipped
                  ? 'bg-emerald-600/15 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300 border border-emerald-500/35'
                  : isInspectedOwned || canAffordInspected
                    ? 'bg-slate-900 text-white hover:bg-slate-800 dark:bg-[#f4f2ee] dark:text-[#080b14] dark:hover:bg-white shadow-md active:scale-[0.98]'
                    : 'bg-slate-900/10 text-slate-400 dark:bg-white/10 dark:text-slate-500'
              }`}
            >
              {isInspectedEquipped ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Equipped</span>
                </>
              ) : isInspectedOwned ? (
                <span>Equip Relic</span>
              ) : canAffordInspected ? (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span className="tabular-nums">
                    Unlock for {inspectedOrb.price} Sparks
                  </span>
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4" />
                  <span className="tabular-nums">
                    Need {inspectedOrb.price - sparks} more Sparks
                  </span>
                </>
              )}
            </button>

            {!isInspectedOwned && !canAffordInspected && (
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Earn +2 Sparks per ponder and +5 per new discovery.
              </span>
            )}
          </div>
        </div>
      </section>

      {/* Catalog Grid */}
      <section aria-label="Orb catalog">
        <div className="flex items-baseline justify-between mb-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Crystal Collection
          </h2>
          <span className="font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400">
            {ownedOrbIds.length} of {ORB_CATALOG.length} unlocked
          </span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {ORB_CATALOG.map((orb) => {
            const owned = ownedSet.has(orb.id);
            const equipped = equippedOrbId === orb.id;
            const selected = inspectedOrb.id === orb.id;
            const affordable = sparks >= orb.price;
            const accentColor = isDark
              ? orb.theme.accentHex
              : orb.theme.lightAccentHex;

            return (
              <div
                key={orb.id}
                role="button"
                tabIndex={0}
                onClick={() => selectInspectedOrb(orb)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    selectInspectedOrb(orb);
                  }
                }}
                aria-pressed={selected}
                className={`group flex flex-col justify-between rounded-2xl p-3 sm:p-4 text-left transition-all cursor-pointer ${cardSurface} ${
                  selected
                    ? 'ring-2 ring-slate-900/70 dark:ring-white/75'
                    : 'hover:ring-1 hover:ring-slate-900/20 dark:hover:ring-white/25'
                }`}
              >
                <div>
                  <div
                    className="relative aspect-[4/3] w-full rounded-xl mb-2.5 sm:mb-3.5 flex items-center justify-center overflow-hidden bg-[#0b1020] amoled:bg-black"
                    style={{
                      backgroundImage: `radial-gradient(circle at 50% 45%, ${orb.theme.glowRgba} 0%, rgba(11,16,32,0.92) 72%)`,
                    }}
                  >
                    <RelicSvgThumbnail orb={orb} isDark={isDark} />
                  </div>

                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-[15px] sm:text-lg font-normal text-slate-900 dark:text-[#f4f2ee] leading-snug">
                      {orb.name}
                    </h3>
                  </div>

                  <p
                    className="text-[11px] sm:text-xs mt-1 font-medium"
                    style={{ color: accentColor }}
                  >
                    {orb.shapeLabel} · {orb.materialLabel}
                  </p>
                </div>

                <div className="mt-3 sm:mt-4 pt-2.5 sm:pt-3 border-t border-slate-900/[0.08] dark:border-white/[0.08] flex items-center justify-between gap-1.5 sm:gap-2">
                  <span className="font-mono tabular-nums text-[11px] sm:text-xs font-medium text-slate-600 dark:text-slate-300 truncate">
                    {equipped
                      ? 'Equipped'
                      : owned
                        ? 'Owned'
                        : `${orb.price} Sparks`}
                  </span>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      selectInspectedOrb(orb);
                      if (equipped) return;
                      if (owned) {
                        onEquipOrb(orb.id);
                      } else if (affordable) {
                        onBuyOrb(orb.id);
                      }
                    }}
                    disabled={equipped || (!owned && !affordable)}
                    className={`min-h-[44px] px-3 sm:px-4 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:cursor-not-allowed ${
                      equipped
                        ? 'bg-emerald-600/15 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300'
                        : owned
                          ? 'bg-slate-900/10 text-slate-900 hover:bg-slate-900 hover:text-white dark:bg-white/12 dark:text-white dark:hover:bg-white dark:hover:text-[#080b14]'
                          : affordable
                            ? 'bg-slate-900 text-white hover:bg-slate-800 dark:bg-[#f4f2ee] dark:text-[#080b14] dark:hover:bg-white'
                            : 'bg-slate-900/5 text-slate-400 dark:bg-white/5 dark:text-slate-500'
                    }`}
                  >
                    {equipped ? 'Active' : owned ? 'Equip' : 'Buy'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
