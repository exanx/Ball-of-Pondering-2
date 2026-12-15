import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SHARE_CARD_HEIGHT,
  SHARE_CARD_WIDTH,
  SHARE_ZONES,
  computeShareCardLayout,
  parsePonderingQuote,
} from './shareCardRenderer';

test('parsePonderingQuote splits Quote entries into body and author', () => {
  const quote = parsePonderingQuote({
    category: 'Quote',
    text: 'Somewhere, something incredible is waiting to be known. — Carl Sagan',
  });
  assert.deepEqual(quote, {
    body: 'Somewhere, something incredible is waiting to be known.',
    author: 'Carl Sagan',
  });

  const fact = parsePonderingQuote({
    category: 'Universe',
    text: 'Light from the Sun takes eight minutes to arrive—every glance is slightly in the past.',
  });
  assert.deepEqual(fact, {
    body: 'Light from the Sun takes eight minutes to arrive—every glance is slightly in the past.',
    author: null,
  });
});

test('computeShareCardLayout keeps category, body, and footer separated inside fixed 1080x1350 frame', () => {
  assert.equal(SHARE_CARD_WIDTH, 1080);
  assert.equal(SHARE_CARD_HEIGHT, 1350);

  const mockMeasure = (candidate: string, fontSpec: string) => {
    const match = fontSpec.match(/(\d+)px/);
    const px = match ? Number(match[1]) : 48;
    return candidate.length * px * 0.54;
  };

  const shortLayout = computeShareCardLayout(
    'Wonder is the beginning of wisdom.',
    'Socrates',
    mockMeasure
  );
  assert.ok(shortLayout.fontSize >= 52);
  assert.ok(shortLayout.firstLineY >= SHARE_ZONES.textZoneTop);
  assert.ok(shortLayout.authorY !== null);
  assert.ok(shortLayout.authorY! < SHARE_ZONES.footerRuleY);

  const longText =
    'In the 1830s and far beyond, ancient navigators charted vast ocean swells across thousands of miles using subtle reflections and starlight rhythms without a single magnetic compass.';
  const longLayout = computeShareCardLayout(longText, null, mockMeasure);

  assert.ok(longLayout.fontSize <= shortLayout.fontSize);
  assert.ok(
    longLayout.firstLineY - longLayout.fontSize * 0.88 >=
      SHARE_ZONES.textZoneTop - 1,
    'Wrapped body top must stay safely below category divider'
  );
  const lastLineY =
    longLayout.firstLineY + (longLayout.lines.length - 1) * longLayout.lineHeight;
  assert.ok(
    lastLineY <= SHARE_ZONES.textZoneBottom,
    'Wrapped body bottom must stay cleanly above footer rule'
  );
});
