export interface EmojiBurstConfig {
  emoji: string;
  originX: number;
  originY: number;
  cardLeft: number;
  cardWidth: number;
  cardTopY: number;
  cardHeight: number;
  count?: number;
  rng?: () => number;
}

export interface EmojiBoxBounds {
  cardLeft: number;
  cardWidth: number;
  cardTopY: number;
  cardHeight: number;
}

export interface EmojiParticle {
  id: number;
  emoji: string;
  x: number;
  y: number;
  baseX: number;
  baseY: number;
  vx: number;
  vy: number;
  rotation: number;
  baseRotation: number;
  vr: number;
  scale: number;
  cardLeft: number;
  cardTopY: number;
  cardWidth: number;
  cardHeight: number;
  anchorXRatio: number;
  anchorYRatio: number;
  anchorX: number;
  anchorY: number;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  delay: number;
  elapsed: number;
  enteredBox: boolean;
  floatAge: number;
  bobAmp: number;
  driftAmp: number;
  bobFreq: number;
  driftFreq: number;
  rotAmp: number;
  rotFreq: number;
  phaseX: number;
  phaseY: number;
  phaseRot: number;
  settled: boolean;
}

const GRAVITY_PX_PER_SEC2 = 1280;

// Edge pockets keep emojis framing the perimeter of the glass prism box so central text stays clear
const EDGE_POCKET_RATIOS: readonly { x: number; y: number }[] = [
  { x: 0.085, y: 0.16 }, // upper-left rim
  { x: 0.915, y: 0.16 }, // upper-right rim
  { x: 0.065, y: 0.5 }, // left flank
  { x: 0.935, y: 0.5 }, // right flank
  { x: 0.1, y: 0.84 }, // lower-left corner
  { x: 0.9, y: 0.84 }, // lower-right corner
  { x: 0.34, y: 0.88 }, // bottom-left edge
  { x: 0.66, y: 0.88 }, // bottom-right edge
];

function shuffleInPlace<T>(arr: T[], rng: () => number): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function buildVariedScales(count: number, rng: () => number): number[] {
  const baseTiers = [
    0.85 + rng() * 0.16, // default/compact
    0.94 + rng() * 0.14, // default
    1.18 + rng() * 0.18, // medium
    1.44 + rng() * 0.16, // large
    1.5 + rng() * 0.15, // standout large (up to 1.65)
  ];
  const scales: number[] = [];
  for (let i = 0; i < count; i++) {
    if (i < baseTiers.length) {
      scales.push(baseTiers[i]);
    } else {
      scales.push(0.85 + rng() * 0.8);
    }
  }
  return shuffleInPlace(scales, rng);
}

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

function computeInnerBoxMetrics(
  box: EmojiBoxBounds,
  scale: number,
  anchorXRatio: number,
  anchorYRatio: number
) {
  const padX = Math.min(box.cardWidth * 0.22, Math.max(18, scale * 13));
  const padY = Math.min(box.cardHeight * 0.22, Math.max(18, scale * 13));
  const minX = box.cardLeft + padX;
  const maxX = Math.max(minX + 12, box.cardLeft + box.cardWidth - padX);
  const minY = box.cardTopY + padY;
  const maxY = Math.max(minY + 12, box.cardTopY + box.cardHeight - padY);

  const anchorX = clamp(
    box.cardLeft + anchorXRatio * box.cardWidth,
    minX,
    maxX
  );
  const anchorY = clamp(
    box.cardTopY + anchorYRatio * box.cardHeight,
    minY,
    maxY
  );

  return { minX, maxX, minY, maxY, anchorX, anchorY };
}

export function recomputeEmojiBoxBounds(
  particles: EmojiParticle[],
  box: EmojiBoxBounds
): void {
  for (const p of particles) {
    p.cardLeft = box.cardLeft;
    p.cardTopY = box.cardTopY;
    p.cardWidth = box.cardWidth;
    p.cardHeight = box.cardHeight;

    const metrics = computeInnerBoxMetrics(
      box,
      p.scale,
      p.anchorXRatio,
      p.anchorYRatio
    );
    p.minX = metrics.minX;
    p.maxX = metrics.maxX;
    p.minY = metrics.minY;
    p.maxY = metrics.maxY;
    p.anchorX = metrics.anchorX;
    p.anchorY = metrics.anchorY;

    if (p.enteredBox) {
      p.baseX = clamp(p.baseX, p.minX, p.maxX);
      p.baseY = clamp(p.baseY, p.minY, p.maxY);
      if (p.settled) {
        p.baseX = p.anchorX;
        p.baseY = p.anchorY;
      }
      p.x = clamp(p.baseX, p.minX, p.maxX);
      p.y = clamp(p.baseY, p.minY, p.maxY);
    }
  }
}

export function createEmojiBurst(
  config: EmojiBurstConfig,
  nextId: () => number
): EmojiParticle[] {
  const rng = config.rng ?? Math.random;
  const count = config.count ?? 5 + Math.floor(rng() * 3); // 5 to 7 emojis

  const pockets = shuffleInPlace([...EDGE_POCKET_RATIOS], rng);
  const scales = buildVariedScales(count, rng);
  const boxHeight = Math.max(110, config.cardHeight);

  return Array.from({ length: count }, (_, i) => {
    const scale = scales[i];
    const pocket = pockets[i % pockets.length];
    const anchorXRatio = clamp(pocket.x + (rng() - 0.5) * 0.04, 0.055, 0.945);
    const anchorYRatio = clamp(pocket.y + (rng() - 0.5) * 0.04, 0.13, 0.9);

    const box: EmojiBoxBounds = {
      cardLeft: config.cardLeft,
      cardTopY: config.cardTopY,
      cardWidth: config.cardWidth,
      cardHeight: boxHeight,
    };
    const metrics = computeInnerBoxMetrics(
      box,
      scale,
      anchorXRatio,
      anchorYRatio
    );

    const startX = config.originX + (rng() - 0.5) * 28;
    const startY = config.originY + (rng() - 0.5) * 16;
    const vy = -(350 + rng() * 145); // Upward burst from the orb before dropping into the glass box

    // Aim entry horizontally toward the assigned inner edge pocket by the time it reaches the top glass rim
    const entryY = Math.max(startY + 24, config.cardTopY + 8);
    const dy = Math.max(24, entryY - startY);
    const discriminant = vy * vy + 2 * GRAVITY_PX_PER_SEC2 * dy;
    const flightTime = (-vy + Math.sqrt(discriminant)) / GRAVITY_PX_PER_SEC2;
    const vx = (metrics.anchorX - startX) / Math.max(flightTime, 0.34);

    const baseRot = (rng() - 0.5) * 22;

    return {
      id: nextId(),
      emoji: config.emoji,
      x: startX,
      y: startY,
      baseX: startX,
      baseY: startY,
      vx,
      vy,
      rotation: baseRot,
      baseRotation: baseRot,
      vr: (rng() - 0.5) * 260,
      scale,
      cardLeft: box.cardLeft,
      cardTopY: box.cardTopY,
      cardWidth: box.cardWidth,
      cardHeight: box.cardHeight,
      anchorXRatio,
      anchorYRatio,
      anchorX: metrics.anchorX,
      anchorY: metrics.anchorY,
      minX: metrics.minX,
      maxX: metrics.maxX,
      minY: metrics.minY,
      maxY: metrics.maxY,
      delay: i * 0.04,
      elapsed: 0,
      enteredBox: false,
      floatAge: 0,
      bobAmp: 4.5 + rng() * 3.5,
      driftAmp: 2.5 + rng() * 3.0,
      bobFreq: 1.45 + rng() * 0.75,
      driftFreq: 1.05 + rng() * 0.65,
      rotAmp: 6 + rng() * 7,
      rotFreq: 1.15 + rng() * 0.65,
      phaseX: rng() * Math.PI * 2,
      phaseY: rng() * Math.PI * 2,
      phaseRot: rng() * Math.PI * 2,
      settled: false,
    };
  });
}

export function createStaticSettledEmojis(
  config: EmojiBurstConfig,
  nextId: () => number
): EmojiParticle[] {
  const rng = config.rng ?? Math.random;
  const count = config.count ?? 5;
  const scales = buildVariedScales(count, rng);
  const boxHeight = Math.max(110, config.cardHeight);
  const box: EmojiBoxBounds = {
    cardLeft: config.cardLeft,
    cardTopY: config.cardTopY,
    cardWidth: config.cardWidth,
    cardHeight: boxHeight,
  };

  return Array.from({ length: count }, (_, i) => {
    const scale = scales[i];
    const pocket = EDGE_POCKET_RATIOS[i % EDGE_POCKET_RATIOS.length];
    const metrics = computeInnerBoxMetrics(box, scale, pocket.x, pocket.y);
    const baseRot = (rng() - 0.5) * 18;

    return {
      id: nextId(),
      emoji: config.emoji,
      x: metrics.anchorX,
      y: metrics.anchorY,
      baseX: metrics.anchorX,
      baseY: metrics.anchorY,
      vx: 0,
      vy: 0,
      rotation: baseRot,
      baseRotation: baseRot,
      vr: 0,
      scale,
      cardLeft: box.cardLeft,
      cardTopY: box.cardTopY,
      cardWidth: box.cardWidth,
      cardHeight: box.cardHeight,
      anchorXRatio: pocket.x,
      anchorYRatio: pocket.y,
      anchorX: metrics.anchorX,
      anchorY: metrics.anchorY,
      minX: metrics.minX,
      maxX: metrics.maxX,
      minY: metrics.minY,
      maxY: metrics.maxY,
      delay: 0,
      elapsed: 1,
      enteredBox: true,
      floatAge: 1,
      bobAmp: 0,
      driftAmp: 0,
      bobFreq: 0,
      driftFreq: 0,
      rotAmp: 0,
      rotFreq: 0,
      phaseX: 0,
      phaseY: 0,
      phaseRot: 0,
      settled: true,
    };
  });
}

export function stepEmojiParticles(
  particles: EmojiParticle[],
  dtSeconds: number
): boolean {
  const dt = Math.min(Math.max(dtSeconds, 0), 0.04);
  if (particles.length === 0) return false;

  for (const p of particles) {
    if (p.settled) continue;

    p.elapsed += dt;
    if (p.elapsed < p.delay) {
      continue;
    }

    if (!p.enteredBox) {
      // Stage 1: Airborne arc from orb toward top glass prism opening
      p.vy += GRAVITY_PX_PER_SEC2 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rotation += p.vr * dt;

      // Gently funnel horizontally inside the box rim before entry
      const entryBufferLeft = p.cardLeft + 16;
      const entryBufferRight = p.cardLeft + p.cardWidth - 16;
      if (p.y > p.cardTopY - 36) {
        if (p.x < entryBufferLeft) {
          p.x = entryBufferLeft;
          p.vx = Math.abs(p.vx) * 0.45;
        } else if (p.x > entryBufferRight) {
          p.x = entryBufferRight;
          p.vx = -Math.abs(p.vx) * 0.45;
        }
      }

      if (p.y >= p.cardTopY && p.vy > 0) {
        p.enteredBox = true;
        p.baseX = clamp(p.x, p.minX, p.maxX);
        p.baseY = clamp(p.y, p.minY, p.maxY);
        p.vx *= 0.55;
        p.vy *= 0.58;
        p.baseRotation = ((p.rotation % 360) + 540) % 360 - 180;
        p.vr *= 0.25;
      }
      continue;
    }

    // Stage 2: Inside glass prism box — cushioned glide to edge pocket + continuous weightless float
    p.floatAge += dt;

    const springX = (p.anchorX - p.baseX) * 14;
    const springY = (p.anchorY - p.baseY) * 12;
    p.vx += springX * dt;
    p.vy += springY * dt;

    const dampX = Math.exp(-4.6 * dt);
    const dampY = Math.exp(-4.0 * dt);
    p.vx *= dampX;
    p.vy *= dampY;

    p.baseX += p.vx * dt;
    p.baseY += p.vy * dt;

    // Soft glass wall cushions
    if (p.baseX < p.minX) {
      p.baseX = p.minX;
      p.vx = Math.abs(p.vx) * 0.42;
    } else if (p.baseX > p.maxX) {
      p.baseX = p.maxX;
      p.vx = -Math.abs(p.vx) * 0.42;
    }

    if (p.baseY < p.minY) {
      p.baseY = p.minY;
      p.vy = Math.abs(p.vy) * 0.38;
    } else if (p.baseY > p.maxY) {
      p.baseY = p.maxY;
      p.vy = -Math.abs(p.vy) * 0.42;
    }

    p.baseRotation += p.vr * dt;
    p.vr *= Math.exp(-3.8 * dt);

    const floatBlend = Math.min(1, p.floatAge / 0.75);
    const driftX = Math.cos(p.floatAge * p.driftFreq + p.phaseX) * p.driftAmp * floatBlend;
    const bobY = Math.sin(p.floatAge * p.bobFreq + p.phaseY) * p.bobAmp * floatBlend;
    const rotWobble = Math.sin(p.floatAge * p.rotFreq + p.phaseRot) * p.rotAmp * floatBlend;

    p.x = clamp(p.baseX + driftX, p.minX, p.maxX);
    p.y = clamp(p.baseY + bobY, p.minY, p.maxY);
    p.rotation = p.baseRotation + rotWobble;
  }

  return particles.some((p) => !p.settled);
}
