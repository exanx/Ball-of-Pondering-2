import { useEffect, useRef, useState } from 'react';
import type {
  NebulaStyle,
  OrbGlassProfile,
  OrbShape,
  OrbTheme,
} from '../types/pondering';
import {
  createGlassOrbScene,
  type GlassOrbController,
} from '../three/glassOrbScene';

interface CelestialOrbProps {
  orbTheme: OrbTheme;
  orbShape?: OrbShape;
  nebulaStyle?: NebulaStyle;
  glassProfile?: OrbGlassProfile;
  tapCount: number;
  liquidGlassEnabled: boolean;
  animationsEnabled: boolean;
  isDark: boolean;
  sizeClassName?: string;
  onPonder: () => void;
}

function getFallbackShapeClasses(shape: OrbShape): string {
  switch (shape) {
    case 'cube':
      return 'rounded-[2rem]';
    case 'octahedron':
      return 'rounded-2xl rotate-45 scale-90';
    case 'octagon':
      return 'rounded-[2.4rem]';
    case 'heart':
      return 'rounded-t-[3.4rem] rounded-b-[4.6rem]';
    case 'torus':
      return 'rounded-full ring-[28px] ring-inset ring-white/25';
    default:
      return 'rounded-full';
  }
}

export function CelestialOrb({
  orbTheme,
  orbShape = 'sphere',
  nebulaStyle = 'cosmic-swirl',
  glassProfile,
  tapCount,
  liquidGlassEnabled,
  animationsEnabled,
  isDark,
  sizeClassName = 'w-[clamp(176px,27dvh,272px)] h-[clamp(176px,27dvh,272px)] md:w-[clamp(236px,30dvh,312px)] md:h-[clamp(236px,30dvh,312px)]',
  onPonder,
}: CelestialOrbProps) {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<GlassOrbController | null>(null);

  const onPonderRef = useRef(onPonder);
  onPonderRef.current = onPonder;

  const latestOptionsRef = useRef({
    orbTheme,
    orbShape,
    nebulaStyle,
    glassProfile,
    tapCount,
    liquidGlassEnabled,
    animationsEnabled,
    isDark,
  });
  latestOptionsRef.current = {
    orbTheme,
    orbShape,
    nebulaStyle,
    glassProfile,
    tapCount,
    liquidGlassEnabled,
    animationsEnabled,
    isDark,
  };

  const [webglFallback, setWebglFallback] = useState(false);

  // Mount Three.js 3D glass relic once on an isolated container
  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    const controller = createGlassOrbScene(mountEl, latestOptionsRef.current, {
      onTapOrb: () => onPonderRef.current(),
      onContextLost: () => setWebglFallback(true),
      onContextRestored: () => setWebglFallback(false),
      onFatalError: () => setWebglFallback(true),
    });

    controllerRef.current = controller;

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => {
        controller.resize();
      });
      observer.observe(mountEl);
    }

    const onWindowResize = () => controller.resize();
    window.addEventListener('resize', onWindowResize);

    return () => {
      window.removeEventListener('resize', onWindowResize);
      observer?.disconnect();
      controller.dispose();
      controllerRef.current = null;
    };
  }, []);

  // Push reactive props into the Three.js scene
  useEffect(() => {
    controllerRef.current?.updateOptions({
      orbTheme,
      orbShape,
      nebulaStyle,
      glassProfile,
      tapCount,
      liquidGlassEnabled,
      animationsEnabled,
      isDark,
    });
  }, [
    orbTheme,
    orbShape,
    nebulaStyle,
    glassProfile,
    tapCount,
    liquidGlassEnabled,
    animationsEnabled,
    isDark,
  ]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onPonder();
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      aria-label="Liquid Glass 3D relic — drag to rotate, hover to ripple, and tap to ponder"
      data-orb-theme={orbTheme.id}
      data-orb-shape={orbShape}
      data-tap-count={tapCount}
      data-liquid-glass={String(liquidGlassEnabled)}
      data-webgl-ready={String(!webglFallback)}
      className={`relative flex items-center justify-center ${sizeClassName} rounded-full select-none cursor-grab active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#9d8df1]`}
    >
      {/* Ambient chromatic glow behind the 3D stage (hidden in pitch-black AMOLED mode) */}
      <div
        className="pointer-events-none absolute inset-4 rounded-full opacity-40 amoled:opacity-0 transition-all duration-700"
        style={{
          background: `radial-gradient(circle, ${orbTheme.glowRgba} 0%, transparent 66%)`,
          filter: 'blur(22px)',
        }}
        aria-hidden="true"
      />

      {/* Dedicated WebGL canvas mount */}
      <div
        ref={canvasMountRef}
        className="relative z-10 w-full h-full"
        aria-hidden={webglFallback}
      />

      {/* Fallback styled optical crystal shape if WebGL context is unavailable */}
      {webglFallback && (
        <button
          type="button"
          onClick={onPonder}
          aria-label="Tap the crystal relic to ponder"
          className={`absolute z-20 w-[200px] h-[200px] sm:w-[232px] sm:h-[232px] ${getFallbackShapeClasses(orbShape)} cursor-pointer transition-transform active:scale-95`}
          style={{
            background: `radial-gradient(circle at 34% 26%, rgba(255,255,255,0.72) 0%, ${orbTheme.orbCore} 14%, ${orbTheme.orbMid} 48%, ${orbTheme.orbEdge} 86%, #070a14 100%)`,
            boxShadow: `0 0 0 1.5px rgba(255,255,255,0.45) inset, 0 -14px 28px rgba(255,255,255,0.16) inset, 0 0 54px ${orbTheme.glowRgba}`,
          }}
        />
      )}

    </div>
  );
}
