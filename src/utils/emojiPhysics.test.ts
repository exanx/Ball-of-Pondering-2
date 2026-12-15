import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createEmojiBurst,
  createStaticSettledEmojis,
  stepEmojiParticles,
} from './emojiPhysics';

test('createEmojiBurst emits at least 5 emojis that launch upward and span card top', () => {
  let id = 1;
  const particles = createEmojiBurst(
    {
      emoji: '🪐',
      originX: 300,
      originY: 140,
      cardLeft: 40,
      cardWidth: 520,
      cardTopY: 320,
      rng: () => 0.25,
    },
    () => id++
  );

  assert.ok(particles.length >= 5, `Expected at least 5 emojis, got ${particles.length}`);
  let minScale = Infinity;
  let maxScale = 0;
  for (const p of particles) {
    assert.equal(p.emoji, '🪐');
    assert.ok(p.vy < 0, 'Emoji should launch upward initially (negative vy)');
    assert.ok(p.floorY < 320 && p.floorY >= 300, 'Emoji floor should align with card top');
    assert.ok(p.minX >= 40 && p.maxX <= 560, 'Landing bounds stay within card width');
    assert.ok(p.scale >= 0.85 && p.scale <= 1.65, `Scale ${p.scale} out of 0.85-1.65 range`);
    if (p.scale < minScale) minScale = p.scale;
    if (p.scale > maxScale) maxScale = p.scale;
  }
  assert.ok(maxScale - minScale >= 0.4, 'Burst should contain both normal and larger emojis');
});

test('stepEmojiParticles arcs upward, falls onto card top, bounces, and settles', () => {
  let id = 1;
  const particles = createEmojiBurst(
    {
      emoji: '✨',
      originX: 250,
      originY: 150,
      cardLeft: 20,
      cardWidth: 460,
      cardTopY: 330,
      count: 6,
      rng: () => 0.5,
    },
    () => id++
  );

  let minYSeen = Infinity;
  let steps = 0;
  let active = true;

  while (active && steps < 400) {
    active = stepEmojiParticles(particles, 0.016);
    for (const p of particles) {
      if (p.y < minYSeen) minYSeen = p.y;
    }
    steps += 1;
  }

  assert.ok(minYSeen < 120, `Expected upward arc above origin (150), got minY=${minYSeen}`);
  assert.equal(active, false, 'All particles should settle cleanly onto the card');

  for (const p of particles) {
    assert.equal(p.settled, true);
    assert.equal(p.y, p.floorY);
    assert.ok(p.bounces >= 1, 'Particles should bounce softly before resting');
    assert.ok(p.x >= p.minX && p.x <= p.maxX, 'Settled X stays on card top');
  }
});

test('createStaticSettledEmojis returns 5 resting emojis for reduced motion', () => {
  let id = 1;
  const particles = createStaticSettledEmojis(
    {
      emoji: '🌊',
      originX: 200,
      originY: 120,
      cardLeft: 20,
      cardWidth: 400,
      cardTopY: 300,
    },
    () => id++
  );

  assert.equal(particles.length, 5);
  assert.ok(particles.every((p) => p.settled && p.y < 300));
});
