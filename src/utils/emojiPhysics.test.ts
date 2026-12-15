import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createEmojiBurst,
  createStaticSettledEmojis,
  recomputeEmojiBoxBounds,
  stepEmojiParticles,
} from './emojiPhysics';

test('createEmojiBurst emits 5+ varied-size emojis aimed at inner glass box edges', () => {
  let id = 1;
  const particles = createEmojiBurst(
    {
      emoji: '🪐',
      originX: 300,
      originY: 120,
      cardLeft: 40,
      cardWidth: 520,
      cardTopY: 280,
      cardHeight: 190,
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
    assert.equal(p.enteredBox, false);
    assert.ok(p.minX >= 40 && p.maxX <= 560, 'Inner X bounds stay inside glass box');
    assert.ok(p.minY >= 280 && p.maxY <= 470, 'Inner Y bounds stay inside glass box');
    assert.ok(p.anchorX >= p.minX && p.anchorX <= p.maxX);
    assert.ok(p.anchorY >= p.minY && p.anchorY <= p.maxY);
    assert.ok(p.scale >= 0.85 && p.scale <= 1.65, `Scale ${p.scale} out of 0.85-1.65 range`);
    if (p.scale < minScale) minScale = p.scale;
    if (p.scale > maxScale) maxScale = p.scale;
  }
  assert.ok(maxScale - minScale >= 0.4, 'Burst should contain both normal and larger emojis');
});

test('stepEmojiParticles drops emojis into glass box and floats continuously around edges', () => {
  let id = 1;
  const particles = createEmojiBurst(
    {
      emoji: '✨',
      originX: 250,
      originY: 130,
      cardLeft: 20,
      cardWidth: 460,
      cardTopY: 280,
      cardHeight: 190,
      count: 6,
      rng: () => 0.5,
    },
    () => id++
  );

  let minYSeen = Infinity;
  for (let step = 0; step < 180; step++) {
    stepEmojiParticles(particles, 0.016);
    for (const p of particles) {
      if (p.y < minYSeen) minYSeen = p.y;
    }
  }

  assert.ok(minYSeen < 110, `Expected upward arc above origin (130), got minY=${minYSeen}`);

  for (const p of particles) {
    assert.equal(p.enteredBox, true, 'All particles should have dropped inside the glass box');
    assert.ok(p.x >= p.minX && p.x <= p.maxX, 'Inside X stays within glass box');
    assert.ok(p.y >= p.minY && p.y <= p.maxY, 'Inside Y stays within glass box');
    assert.ok(p.floatAge > 0.5, 'Particles should be actively floating inside the box');
  }

  // Verify continuous weightless bobbing moves particles smoothly over subsequent frames
  const snapY = particles.map((p) => p.y);
  for (let step = 0; step < 30; step++) {
    stepEmojiParticles(particles, 0.016);
  }
  const movedCount = particles.filter((p, idx) => Math.abs(p.y - snapY[idx]) > 0.05).length;
  assert.ok(movedCount >= 3, 'Floating emojis should continue bobbing gently inside the glass box');
});

test('recomputeEmojiBoxBounds clamps floating emojis cleanly after resize', () => {
  let id = 1;
  const particles = createStaticSettledEmojis(
    {
      emoji: '🌊',
      originX: 200,
      originY: 100,
      cardLeft: 20,
      cardWidth: 500,
      cardTopY: 260,
      cardHeight: 200,
    },
    () => id++
  );

  assert.equal(particles.length, 5);
  assert.ok(particles.every((p) => p.enteredBox && p.settled));

  recomputeEmojiBoxBounds(particles, {
    cardLeft: 10,
    cardWidth: 320,
    cardTopY: 220,
    cardHeight: 150,
  });

  for (const p of particles) {
    assert.ok(p.x >= p.minX && p.x <= p.maxX);
    assert.ok(p.y >= p.minY && p.y <= p.maxY);
  }
});
