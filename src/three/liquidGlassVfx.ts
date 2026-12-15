import {
  VFX,
  type Effect,
  type EffectContext,
  type EffectTexture,
} from '@vfx-js/core';

export interface LiquidGlassVfxState {
  pointerX: number; // Normalized orb-local [-1, 1]
  pointerY: number; // Normalized orb-local [-1, 1] (bottom-up)
  pointerVelX: number;
  pointerVelY: number;
  hoverStrength: number; // [0, 1]
  rippleEnergy: number; // [0, 1.5]
  tapWave: number; // [0, 1] (1 = inactive)
  pulse: number; // [0, 1.5]
  lensScale: number; // Sphere lens radius ratio in source canvas (~0.855)
  shapeMode: number; // 0 = sphere SDF lens, 1 = 3D polyhedron silhouette liquid glass
  refractionStrength: number; // Relic refraction intensity (~0.9..1.25)
  frostAmount: number; // Relic frost softness (0..0.45)
  simTime: number;
  liquidGlassEnabled: boolean;
  isDark: boolean;
  accentRgb: [number, number, number];
  secondaryRgb: [number, number, number];
}

export interface LiquidGlassVfxHandle {
  isActive: () => boolean;
  isReady: () => boolean;
  render: () => void;
  dispose: () => void;
}

const LIQUID_GLASS_POST_FRAG = /* glsl */ `#version 300 es
precision highp float;

in vec2 uv;
out vec4 outColor;

uniform sampler2D src;
uniform vec4 uOrbRectUv;          // (centerU, centerV, halfW, halfH) of source canvas
uniform float uLensScale;         // Sphere lens radius ratio inside source canvas (~0.855)
uniform float uShapeMode;         // 0.0 = sphere SDF, 1.0 = 3D silhouette liquid glass
uniform float uRefractionStrength;
uniform float uFrostAmount;
uniform float uTime;
uniform vec2 uPointer;            // Orb-local [-1, 1]
uniform vec2 uPointerVel;
uniform float uHover;
uniform float uRipple;
uniform float uTapWave;           // 0..1 expanding shockwave (1 = idle)
uniform float uPulse;
uniform float uLiquidGlass;       // 1.0 = crystal liquid glass, 0.0 = soft frosted
uniform float uIsDark;
uniform vec3 uAccentColor;
uniform vec3 uSecondaryColor;

vec3 sampleClamped(vec2 sampleUv, vec2 minUv, vec2 maxUv) {
  vec2 clamped = clamp(sampleUv, minUv, maxUv);
  vec4 tex = texture(src, clamped);
  return tex.a > 0.002 ? tex.rgb / tex.a : vec3(0.0);
}

vec4 sampleClampedRgba(vec2 sampleUv, vec2 minUv, vec2 maxUv) {
  vec2 clamped = clamp(sampleUv, minUv, maxUv);
  return texture(src, clamped);
}

void main() {
  vec2 halfSize = max(uOrbRectUv.zw, vec2(0.0001));
  vec2 minUv = uOrbRectUv.xy - halfSize * 0.992;
  vec2 maxUv = uOrbRectUv.xy + halfSize * 0.992;

  vec2 lensHalf = halfSize * uLensScale;
  vec2 p = (uv - uOrbRectUv.xy) / lensHalf;
  float r2 = dot(p, p);

  // Quick discard outside orb bounding disk
  float cullR2 = uShapeMode > 0.5 ? 1.48 : 1.15;
  if (r2 > cullR2) {
    outColor = vec4(0.0);
    return;
  }

  float r = sqrt(r2);

  // Shared pointer hover liquid ripple + viscous wake perturbation
  vec2 toPtr = p - uPointer;
  float dPtr = length(toPtr);
  vec2 ptrDir = dPtr > 0.0001 ? toPtr / dPtr : vec2(0.0);

  float rippleField = sin(dPtr * 22.0 - uTime * 7.8) * exp(-dPtr * 3.1);
  float wake = dot(toPtr, uPointerVel) * exp(-dPtr * 3.6) * 2.2;
  float hoverAmp = (0.045 * uHover + 0.088 * uRipple) * mix(0.25, 1.0, uLiquidGlass);
  vec2 rippleGrad = ptrDir * (rippleField * hoverAmp) + uPointerVel * wake * 0.04;

  vec2 microWave = vec2(
    sin(p.y * 5.2 + uTime * 1.4),
    cos(p.x * 5.2 - uTime * 1.2)
  ) * 0.006 * mix(0.2, 1.0, uLiquidGlass);

  float shockMask = 0.0;
  if (uTapWave < 0.995) {
    float waveRadius = uTapWave * 1.16;
    float ringDist = r - waveRadius;
    shockMask = exp(-ringDist * ringDist * 70.0) * (1.0 - uTapWave);
    vec2 radialDir = r > 0.0001 ? p / r : vec2(0.0);
    rippleGrad += radialDir * (-ringDist * shockMask * 0.65);
  }

  // Mode 1: Non-spherical 3D faceted crystal / torus silhouette Liquid Glass pass
  if (uShapeMode > 0.5) {
    float outerBounds = smoothstep(1.18, 0.96, r);
    float energyRing = 0.0;
    if (uTapWave < 0.995) {
      float waveRadius = 0.62 + uTapWave * 0.52;
      float ringDist = r - waveRadius;
      float waveFade = 1.0 - smoothstep(0.45, 1.0, uTapWave);
      energyRing = exp(-ringDist * ringDist * 52.0) * waveFade * outerBounds;
    }

    float softAura = exp(-max(r - 0.80, 0.0) * 6.2) * uPulse * 0.14 * outerBounds * mix(0.65, 1.0, uIsDark);
    float ringAlpha = clamp(energyRing * 0.48 + softAura, 0.0, 0.68);
    vec3 ringCol = mix(mix(uAccentColor, uSecondaryColor, 0.45), vec3(1.0), 0.32);

    vec2 centerUv = uOrbRectUv.xy + p * lensHalf;
    vec2 waveOffset = (rippleGrad * 0.22 + microWave * 0.55) * halfSize * uRefractionStrength;
    vec2 warpedUv = centerUv + waveOffset;

    vec4 centerSample = sampleClampedRgba(warpedUv, minUv, maxUv);
    if (centerSample.a < 0.004) {
      if (ringAlpha < 0.002) {
        outColor = vec4(0.0);
        return;
      }
      outColor = vec4(ringCol * ringAlpha, ringAlpha);
      return;
    }

    vec2 radialAxis = r > 0.0001 ? p / r : vec2(1.0, 0.0);
    float dispScale = (0.004 + 0.012 * pow(min(r, 1.15), 1.6) + 0.012 * energyRing + 0.008 * uRipple)
      * uRefractionStrength * mix(0.25, 1.0, uLiquidGlass);
    vec2 dispOffset = (radialAxis * 0.5 + rippleGrad * 1.4) * halfSize * dispScale;

    float blurPx = mix(0.011, 0.002 + uFrostAmount * 0.012, uLiquidGlass);
    vec2 blurStep = halfSize * blurPx;

    vec4 cR = sampleClampedRgba(warpedUv + dispOffset, minUv, maxUv) * 0.52
      + sampleClampedRgba(warpedUv + dispOffset + blurStep, minUv, maxUv) * 0.24
      + sampleClampedRgba(warpedUv + dispOffset - blurStep, minUv, maxUv) * 0.24;
    vec4 cG = sampleClampedRgba(warpedUv, minUv, maxUv) * 0.52
      + sampleClampedRgba(warpedUv + vec2(blurStep.x, -blurStep.y), minUv, maxUv) * 0.24
      + sampleClampedRgba(warpedUv + vec2(-blurStep.x, blurStep.y), minUv, maxUv) * 0.24;
    vec4 cB = sampleClampedRgba(warpedUv - dispOffset, minUv, maxUv) * 0.52
      + sampleClampedRgba(warpedUv - dispOffset + blurStep, minUv, maxUv) * 0.24
      + sampleClampedRgba(warpedUv - dispOffset - blurStep, minUv, maxUv) * 0.24;

    float crystalA = clamp(max(centerSample.a, max(cR.a, max(cG.a, cB.a))), 0.0, 1.0);
    vec3 rgb = vec3(
      cR.a > 0.002 ? cR.r / cR.a : 0.0,
      cG.a > 0.002 ? cG.g / cG.a : 0.0,
      cB.a > 0.002 ? cB.b / cB.a : 0.0
    );

    float hoverShimmer = exp(-dPtr * 3.8) * (uHover * 0.09 + uRipple * 0.24) * uLiquidGlass;
    float edgeBloom = smoothstep(0.45, 0.96, r) * uPulse * 0.14;
    rgb += mix(uAccentColor, vec3(1.0), 0.65) * hoverShimmer;
    rgb += mix(uAccentColor, uSecondaryColor, 0.4) * (edgeBloom + energyRing * 0.16);

    float outA = clamp(crystalA + ringAlpha * (1.0 - crystalA), 0.0, 1.0);
    vec3 outPremul = rgb * crystalA + ringCol * ringAlpha * (1.0 - crystalA * 0.65);
    outColor = vec4(outPremul, outA);
    return;
  }

  // Mode 0: Classic Spherical SDF Liquid Glass + Background Starfield Refraction
  float edgeAngle = atan(p.y, p.x) * 2.0 + uTime * 0.35;
  vec3 prism = 0.5 + 0.5 * cos(edgeAngle + vec3(0.0, 2.094, 4.188));
  float aura = smoothstep(1.07, 0.985, r) * (0.20 + uPulse * 0.24) * mix(0.55, 1.0, uIsDark);
  vec3 auraCol = mix(mix(uAccentColor, uSecondaryColor, 0.5), prism, 0.38);

  if (r > 1.0) {
    outColor = vec4(auraCol * aura, aura);
    return;
  }

  float z = sqrt(max(0.0001, 1.0 - r2));
  vec3 N = normalize(vec3(p, z));
  N = normalize(N + vec3(rippleGrad + microWave, 0.0));

  vec3 V = vec3(0.0, 0.0, 1.0);
  float ior = mix(1.18, 1.54, uLiquidGlass);
  vec3 R = refract(-V, N, 1.0 / ior);

  float rimBend = 0.24 + 0.80 * pow(r, 1.45);
  vec2 refractShift = R.xy * halfSize * (mix(0.18, 0.44 * uRefractionStrength, uLiquidGlass) * rimBend);
  vec2 centerMagnify = p * lensHalf * (1.0 - mix(0.04, 0.14, uLiquidGlass) * (1.0 - r2));
  vec2 baseSampleUv = uOrbRectUv.xy + centerMagnify + refractShift;

  vec2 radialAxis = r > 0.0001 ? p / r : vec2(1.0, 0.0);
  float dispStrength = (0.004 + 0.017 * pow(r, 1.75) + 0.014 * shockMask + 0.008 * uRipple)
    * uRefractionStrength * mix(0.22, 1.0, uLiquidGlass);
  vec2 dispOffset = (R.xy * 0.65 + radialAxis * 0.35) * halfSize * dispStrength;

  float blurPx = mix(0.012, 0.003 + 0.0058 * pow(r, 2.2) + uFrostAmount * 0.012, uLiquidGlass);
  vec2 blurStep = halfSize * blurPx;

  vec3 colR = (
    sampleClamped(baseSampleUv + dispOffset, minUv, maxUv) * 0.44 +
    sampleClamped(baseSampleUv + dispOffset + vec2(blurStep.x, blurStep.y), minUv, maxUv) * 0.14 +
    sampleClamped(baseSampleUv + dispOffset + vec2(-blurStep.x, blurStep.y), minUv, maxUv) * 0.14 +
    sampleClamped(baseSampleUv + dispOffset + vec2(blurStep.x, -blurStep.y), minUv, maxUv) * 0.14 +
    sampleClamped(baseSampleUv + dispOffset + vec2(-blurStep.x, -blurStep.y), minUv, maxUv) * 0.14
  );

  vec3 colG = (
    sampleClamped(baseSampleUv, minUv, maxUv) * 0.44 +
    sampleClamped(baseSampleUv + vec2(blurStep.x, 0.0), minUv, maxUv) * 0.14 +
    sampleClamped(baseSampleUv - vec2(blurStep.x, 0.0), minUv, maxUv) * 0.14 +
    sampleClamped(baseSampleUv + vec2(0.0, blurStep.y), minUv, maxUv) * 0.14 +
    sampleClamped(baseSampleUv - vec2(0.0, blurStep.y), minUv, maxUv) * 0.14
  );

  vec3 colB = (
    sampleClamped(baseSampleUv - dispOffset, minUv, maxUv) * 0.44 +
    sampleClamped(baseSampleUv - dispOffset + vec2(blurStep.x, -blurStep.y), minUv, maxUv) * 0.14 +
    sampleClamped(baseSampleUv - dispOffset + vec2(-blurStep.x, blurStep.y), minUv, maxUv) * 0.14 +
    sampleClamped(baseSampleUv - dispOffset + vec2(blurStep.x, blurStep.y), minUv, maxUv) * 0.14 +
    sampleClamped(baseSampleUv - dispOffset + vec2(-blurStep.x, -blurStep.y), minUv, maxUv) * 0.14
  );

  vec3 refracted = vec3(colR.r, colG.g, colB.b);

  float fresnel = pow(1.0 - max(N.z, 0.0), 3.0);
  float crispRim = pow(1.0 - max(N.z, 0.0), 6.0);
  refracted = mix(refracted, refracted * (0.86 + 0.14 * uAccentColor), fresnel * 0.42);

  vec3 keySpecDir = normalize(vec3(-0.46, 0.58, 0.67));
  float meniscus = smoothstep(0.90, 0.994, dot(N, keySpecDir)) * mix(0.26, 0.88, uLiquidGlass);

  vec3 sideSpecDir = normalize(vec3(0.56, 0.40, 0.72));
  float sideSheen = smoothstep(0.88, 0.992, dot(N, sideSpecDir)) * mix(0.14, 0.44, uLiquidGlass);

  vec3 causticDir = normalize(vec3(0.42, -0.68, 0.58));
  float causticArc = smoothstep(0.64, 0.95, dot(N, causticDir)) * mix(0.15, 0.46, uLiquidGlass);

  vec3 hoverLightDir = normalize(vec3(uPointer * 0.65, 0.85));
  float rippleGlint = pow(max(dot(N, hoverLightDir), 0.0), 26.0) * (uHover * 0.12 + uRipple * 0.28) * uLiquidGlass;

  float anglePhase = atan(N.y, N.x) * 2.0 + N.z * 3.2 + uTime * 0.35;
  vec3 rainbow = 0.5 + 0.5 * cos(anglePhase + vec3(0.0, 2.094, 4.188));
  vec3 rimTint = mix(mix(uAccentColor, uSecondaryColor, 0.5), rainbow, 0.56 * uLiquidGlass);

  vec3 finalRgb = refracted;
  finalRgb += rimTint * (fresnel * 0.34 + crispRim * 0.64) * mix(0.74, 1.06, uIsDark);
  finalRgb += vec3(1.0, 0.99, 0.97) * (meniscus + sideSheen + rippleGlint);
  finalRgb += mix(uSecondaryColor, rainbow, 0.35) * causticArc * 0.72;
  finalRgb += mix(uAccentColor, vec3(1.0), 0.45) * shockMask * 0.48;

  float sphereAlpha = smoothstep(1.0, 0.985, r);
  float outA = sphereAlpha + aura * (1.0 - sphereAlpha);
  vec3 outRgb = finalRgb * sphereAlpha + auraCol * aura * (1.0 - sphereAlpha);
  outColor = vec4(outRgb, outA);
}
`;

class LiveCanvasSourceEffect implements Effect {
  private sourceCanvas: HTMLCanvasElement;
  private liveTex: EffectTexture | null = null;

  constructor(sourceCanvas: HTMLCanvasElement) {
    this.sourceCanvas = sourceCanvas;
  }

  init(ctx: EffectContext): void {
    this.liveTex = ctx.wrapTexture(this.sourceCanvas, {
      autoUpdate: true,
      wrap: 'clamp',
      filter: 'linear',
    });
  }

  render(ctx: EffectContext): void {
    if (!this.liveTex) return;
    this.liveTex.update?.();
    ctx.blit(this.liveTex, ctx.target);
  }

  dispose(): void {
    this.liveTex?.dispose();
    this.liveTex = null;
  }
}

class LiquidGlassPostEffect implements Effect {
  private sourceCanvas: HTMLCanvasElement;
  private getState: () => LiquidGlassVfxState;
  private orbRectUv: [number, number, number, number] = [0.5, 0.5, 0.2, 0.2];
  private pointerArr: [number, number] = [0, 0];
  private pointerVelArr: [number, number] = [0, 0];

  constructor(
    sourceCanvas: HTMLCanvasElement,
    getState: () => LiquidGlassVfxState
  ) {
    this.sourceCanvas = sourceCanvas;
    this.getState = getState;
  }

  update(ctx: EffectContext): void {
    const rect = this.sourceCanvas.getBoundingClientRect();
    const cw = Math.max(ctx.dims.canvas[0], 1);
    const ch = Math.max(ctx.dims.canvas[1], 1);

    const centerU = (rect.left + rect.width * 0.5) / cw;
    const centerV = 1.0 - (rect.top + rect.height * 0.5) / ch;
    const halfW = (rect.width * 0.5) / cw;
    const halfH = (rect.height * 0.5) / ch;

    this.orbRectUv[0] = centerU;
    this.orbRectUv[1] = centerV;
    this.orbRectUv[2] = halfW;
    this.orbRectUv[3] = halfH;
  }

  render(ctx: EffectContext): void {
    const state = this.getState();
    this.pointerArr[0] = state.pointerX;
    this.pointerArr[1] = state.pointerY;
    this.pointerVelArr[0] = state.pointerVelX;
    this.pointerVelArr[1] = state.pointerVelY;

    ctx.draw({
      frag: LIQUID_GLASS_POST_FRAG,
      uniforms: {
        src: ctx.src,
        uOrbRectUv: this.orbRectUv,
        uLensScale: state.lensScale,
        uShapeMode: state.shapeMode,
        uRefractionStrength: state.refractionStrength,
        uFrostAmount: state.frostAmount,
        uTime: state.simTime,
        uPointer: this.pointerArr,
        uPointerVel: this.pointerVelArr,
        uHover: state.hoverStrength,
        uRipple: state.rippleEnergy,
        uTapWave: state.tapWave,
        uPulse: state.pulse,
        uLiquidGlass: state.liquidGlassEnabled ? 1.0 : 0.0,
        uIsDark: state.isDark ? 1.0 : 0.0,
        uAccentColor: state.accentRgb,
        uSecondaryColor: state.secondaryRgb,
      },
      blend: 'premultiplied',
    });
  }
}

export function createLiquidGlassVfx(
  sourceCanvas: HTMLCanvasElement,
  pixelRatio: number,
  getState: () => LiquidGlassVfxState,
  onReady?: () => void
): LiquidGlassVfxHandle {
  const postEffect = new LiquidGlassPostEffect(sourceCanvas, getState);
  const sourceEffect = new LiveCanvasSourceEffect(sourceCanvas);

  const vfx = VFX.init({
    autoplay: false,
    pixelRatio,
    scrollPadding: false,
    zIndex: 15,
    postEffect: {
      effect: postEffect,
    },
  });

  if (!vfx || vfx.reducedMotion) {
    vfx?.destroy();
    return {
      isActive: () => false,
      isReady: () => false,
      render: () => {},
      dispose: () => {},
    };
  }

  let active = true;
  let ready = false;
  let disposed = false;

  vfx
    .add(sourceCanvas, {
      effect: sourceEffect,
      zIndex: 1,
    })
    .then(() => {
      if (disposed) return;
      ready = true;
      queueMicrotask(() => {
        if (!disposed) {
          onReady?.();
        }
      });
    })
    .catch(() => {
      active = false;
      ready = false;
    });

  return {
    isActive: () => active && !disposed,
    isReady: () => active && ready && !disposed,
    render: () => {
      if (!active || disposed) return;
      vfx.render();
    },
    dispose: () => {
      if (disposed) return;
      disposed = true;
      active = false;
      ready = false;
      try {
        vfx.remove(sourceCanvas);
        vfx.destroy();
      } catch {
        // Ignore cleanup errors if WebGL context already lost.
      }
    },
  };
}
