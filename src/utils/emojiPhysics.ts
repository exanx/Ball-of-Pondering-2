export interface EmojiBurstConfig {
  emoji: string;
  originX: number;
  originY: number;
  cardLeft: number;
  cardWidth: number;
  cardTopY: number;
  count?: number;
  rng?: () => number;
}

export interface EmojiParticle {
  id: number;
  emoji: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rotation: number;
  vr: number;
  scale: number;
  floorOffset: number;
  floorY: number;
  minX: number;
  maxX: number;
  delay: number;
  elapsed: number;
  bounces: number;
  restitution: number;
  settled: boolean;
}

const GRAVITY_PX_PER_SEC2 = 1280;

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

export function createEmojiBurst(
  config: EmojiBurstConfig,
  nextId: () => number
): EmojiParticle[] {
  const rng = config.rng ?? Math.random;
  const count = config.count ?? 5 + Math.floor(rng() * 3); // 5 to 7 emojis

  const paddingX = Math.min(38, Math.max(22, config.cardWidth * 0.08));
  const minX = config.cardLeft + paddingX;
  const maxX = Math.max(minX + 20, config.cardLeft + config.cardWidth - paddingX);
  const usableWidth = maxX - minX;

  // Build shuffled evenly-spaced landing X slots along the card top
  const slots = shuffleInPlace(
    Array.from({ length: count }, (_, idx) => {
      const t = count === 1 ? 0.5 : idx / (count - 1);
      const jitter = (rng() - 0.5) * (usableWidth / Math.max(count, 2)) * 0.45;
      return Math.min(maxX, Math.max(minX, minX + t * usableWidth + jitter));
    }),
    rng
  );

  const scales = buildVariedScales(count, rng);

  return Array.from({ length: count }, (_, i) => {
    const scale = scales[i];
    const startX = config.originX + (rng() - 0.5) * 28;
    const startY = config.originY + (rng() - 0.5) * 18;
    const floorOffset = 4 + scale * 5.5;
    const floorY = config.cardTopY - floorOffset;
    const vy = -(430 + rng() * 190); // Strong upward launch before falling

    // Solve 0.5*g*t^2 + vy*t - dy = 0 for positive fall time to card top
    const dy = Math.max(30, floorY - startY);
    const discriminant = vy * vy + 2 * GRAVITY_PX_PER_SEC2 * dy;
    const flightTime = (-vy + Math.sqrt(discriminant)) / GRAVITY_PX_PER_SEC2;
    const targetX = slots[i];
    const vx = (targetX - startX) / Math.max(flightTime * 1.12, 0.35);

    return {
      id: nextId(),
      emoji: config.emoji,
      x: startX,
      y: startY,
      vx,
      vy,
      rotation: (rng() - 0.5) * 26,
      vr: (rng() - 0.5) * 320,
      scale,
      floorOffset,
      floorY,
      minX,
      maxX,
      delay: i * 0.036,
      elapsed: 0,
      bounces: 0,
      restitution: 0.32 + rng() * 0.1,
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
  const paddingX = Math.min(38, Math.max(22, config.cardWidth * 0.09));
  const minX = config.cardLeft + paddingX;
  const maxX = Math.max(minX + 20, config.cardLeft + config.cardWidth - paddingX);
  const usableWidth = maxX - minX;
  const scales = buildVariedScales(count, rng);

  return Array.from({ length: count }, (_, i) => {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const scale = scales[i];
    const floorOffset = 4 + scale * 5.5;
    return {
      id: nextId(),
      emoji: config.emoji,
      x: minX + t * usableWidth,
      y: config.cardTopY - floorOffset,
      vx: 0,
      vy: 0,
      rotation: (rng() - 0.5) * 22,
      vr: 0,
      scale,
      floorOffset,
      floorY: config.cardTopY - floorOffset,
      minX,
      maxX,
      delay: 0,
      elapsed: 1,
      bounces: 2,
      restitution: 0.34,
      settled: true,
    };
  });
}

export function stepEmojiParticles(
  particles: EmojiParticle[],
  dtSeconds: number
): boolean {
  const dt = Math.min(Math.max(dtSeconds, 0), 0.04);
  let anyActive = false;

  for (const p of particles) {
    if (p.settled) continue;
    anyActive = true;

    p.elapsed += dt;
    if (p.elapsed < p.delay) {
      continue;
    }

    p.vy += GRAVITY_PX_PER_SEC2 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.rotation += p.vr * dt;

    if (p.x < p.minX) {
      p.x = p.minX;
      p.vx = Math.abs(p.vx) * 0.55;
    } else if (p.x > p.maxX) {
      p.x = p.maxX;
      p.vx = -Math.abs(p.vx) * 0.55;
    }

    if (p.y >= p.floorY && p.vy > 0) {
      p.y = p.floorY;
      if (p.bounces < 2 && Math.abs(p.vy) > 95) {
        p.vy = -p.vy * p.restitution;
        p.vx *= 0.58;
        p.vr *= 0.42;
        p.bounces += 1;
      } else {
        p.vy = 0;
        p.vx = 0;
        p.vr = 0;
        p.settled = true;
      }
    }
  }

  return anyActive;
}
