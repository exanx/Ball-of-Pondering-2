import type { OrbTheme, PonderingItem } from '../types/pondering';

export const SHARE_CARD_WIDTH = 1080;
export const SHARE_CARD_HEIGHT = 1350;

export const SHARE_ZONES = {
  orbCenterY: 198,
  orbRadius: 64,
  categoryY: 336,
  dividerY: 374,
  textZoneTop: 434,
  textZoneBottom: 1170,
  maxTextWidth: 820,
  footerRuleY: 1218,
  footerY: 1266,
} as const;

export interface ParsedQuote {
  body: string;
  author: string | null;
}

export interface ShareCardTextLayout {
  fontSize: number;
  lineHeight: number;
  lines: string[];
  author: string | null;
  authorFontSize: number;
  authorY: number | null;
  firstLineY: number;
  totalHeight: number;
}

export function parsePonderingQuote(
  item: Pick<PonderingItem, 'text' | 'category'>
): ParsedQuote {
  if (item.category === 'Quote') {
    const separator = ' — ';
    const idx = item.text.lastIndexOf(separator);
    if (idx > 0 && idx < item.text.length - separator.length) {
      return {
        body: item.text.slice(0, idx).trim(),
        author: item.text.slice(idx + separator.length).trim(),
      };
    }
  }
  return { body: item.text, author: null };
}

export function wrapLinesWithMeasurer(
  text: string,
  maxWidth: number,
  measureWidth: (candidate: string) => number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];

  const lines: string[] = [];
  let line = '';

  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (measureWidth(candidate) > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }

  if (line) lines.push(line);
  return lines;
}

export function computeShareCardLayout(
  text: string,
  author: string | null,
  measureWidth: (candidate: string, fontSpec: string) => number
): ShareCardTextLayout {
  const fontSizes = [60, 56, 52, 48, 44, 40, 36, 32, 28];
  const zoneHeight = SHARE_ZONES.textZoneBottom - SHARE_ZONES.textZoneTop;
  const maxContentHeight = zoneHeight - 72;
  const authorFontSize = 30;
  const authorGap = 46;
  const quotedText = `“${text}”`;

  let chosenFontSize = fontSizes[fontSizes.length - 1];
  let chosenLineHeight = Math.round(chosenFontSize * 1.44);
  let chosenLines: string[] = [];

  for (const size of fontSizes) {
    const fontSpec = `400 ${size}px "Fraunces", Georgia, serif`;
    const lines = wrapLinesWithMeasurer(
      quotedText,
      SHARE_ZONES.maxTextWidth,
      (candidate) => measureWidth(candidate, fontSpec)
    );
    const lineHeight = Math.round(size * 1.44);
    const linesHeight = lines.length * lineHeight;
    const extraAuthor = author ? authorGap + authorFontSize : 0;
    const totalHeight = linesHeight + extraAuthor;

    chosenFontSize = size;
    chosenLineHeight = lineHeight;
    chosenLines = lines;

    if (totalHeight <= maxContentHeight) {
      break;
    }
  }

  const linesHeight = chosenLines.length * chosenLineHeight;
  const extraAuthor = author ? authorGap + authorFontSize : 0;
  const totalHeight = linesHeight + extraAuthor;

  const blockTop =
    SHARE_ZONES.textZoneTop + Math.max(0, (zoneHeight - totalHeight) / 2);
  const firstLineY = blockTop + chosenFontSize * 0.88;
  const authorY = author
    ? firstLineY + (chosenLines.length - 1) * chosenLineHeight + authorGap + authorFontSize * 0.5
    : null;

  return {
    fontSize: chosenFontSize,
    lineHeight: chosenLineHeight,
    lines: chosenLines,
    author,
    authorFontSize,
    authorY,
    firstLineY,
    totalHeight,
  };
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

export function renderShareCardToCanvas(
  canvas: HTMLCanvasElement,
  item: PonderingItem,
  theme: OrbTheme
) {
  canvas.width = SHARE_CARD_WIDTH;
  canvas.height = SHARE_CARD_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Deep cosmic canvas background
  const bg = ctx.createLinearGradient(0, 0, SHARE_CARD_WIDTH, SHARE_CARD_HEIGHT);
  bg.addColorStop(0, '#070a13');
  bg.addColorStop(0.55, '#0c1222');
  bg.addColorStop(1, '#121a31');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, SHARE_CARD_WIDTH, SHARE_CARD_HEIGHT);

  // Ambient nebula wash behind the orb and glass prism card
  const topGlow = ctx.createRadialGradient(
    540,
    240,
    20,
    540,
    300,
    620
  );
  topGlow.addColorStop(0, theme.glowRgba);
  topGlow.addColorStop(1, 'transparent');
  ctx.fillStyle = topGlow;
  ctx.fillRect(0, 0, SHARE_CARD_WIDTH, SHARE_CARD_HEIGHT);

  const bottomGlow = ctx.createRadialGradient(
    540,
    1120,
    30,
    540,
    1120,
    520
  );
  bottomGlow.addColorStop(0, 'rgba(120, 140, 220, 0.14)');
  bottomGlow.addColorStop(1, 'transparent');
  ctx.fillStyle = bottomGlow;
  ctx.fillRect(0, 0, SHARE_CARD_WIDTH, SHARE_CARD_HEIGHT);

  // Subtle frosted glass outer prism frame (fixed 1080x1350 margins)
  const frameX = 68;
  const frameY = 68;
  const frameW = SHARE_CARD_WIDTH - frameX * 2;
  const frameH = SHARE_CARD_HEIGHT - frameY * 2;

  drawRoundedRectPath(ctx, frameX, frameY, frameW, frameH, 44);
  const cardFill = ctx.createLinearGradient(frameX, frameY, frameX, frameY + frameH);
  cardFill.addColorStop(0, 'rgba(255, 255, 255, 0.085)');
  cardFill.addColorStop(0.45, 'rgba(255, 255, 255, 0.032)');
  cardFill.addColorStop(1, 'rgba(255, 255, 255, 0.055)');
  ctx.fillStyle = cardFill;
  ctx.fill();

  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.stroke();

  // Top rim highlight inside frame
  const rimGrad = ctx.createLinearGradient(220, frameY, 860, frameY);
  rimGrad.addColorStop(0, 'transparent');
  rimGrad.addColorStop(0.5, theme.accentHex);
  rimGrad.addColorStop(1, 'transparent');
  ctx.strokeStyle = rimGrad;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(220, frameY + 1);
  ctx.lineTo(860, frameY + 1);
  ctx.stroke();

  // Zone 1: Orb emblem
  const orbY = SHARE_ZONES.orbCenterY;
  const orbR = SHARE_ZONES.orbRadius;

  const halo = ctx.createRadialGradient(540, orbY, orbR * 0.5, 540, orbY, orbR * 2.1);
  halo.addColorStop(0, theme.glowRgba);
  halo.addColorStop(1, 'transparent');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(540, orbY, orbR * 2.1, 0, Math.PI * 2);
  ctx.fill();

  const orbGrad = ctx.createRadialGradient(
    540 - orbR * 0.3,
    orbY - orbR * 0.34,
    orbR * 0.14,
    540,
    orbY,
    orbR
  );
  orbGrad.addColorStop(0, theme.orbCore);
  orbGrad.addColorStop(0.45, theme.orbMid);
  orbGrad.addColorStop(1, theme.orbEdge);
  ctx.beginPath();
  ctx.arc(540, orbY, orbR, 0, Math.PI * 2);
  ctx.fillStyle = orbGrad;
  ctx.fill();

  // Crisp specular glint on orb
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(540 - orbR * 0.28, orbY - orbR * 0.34, orbR * 0.28, orbR * 0.14, -0.5, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.fill();
  ctx.restore();

  // Zone 2: Category header & divider with ample vertical breathing room
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = theme.accentHex;
  ctx.font = '600 30px "DM Sans", -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText(
    `${item.category}  ·  #${String(item.id).padStart(3, '0')}`,
    540,
    SHARE_ZONES.categoryY
  );

  const divGrad = ctx.createLinearGradient(440, SHARE_ZONES.dividerY, 640, SHARE_ZONES.dividerY);
  divGrad.addColorStop(0, 'transparent');
  divGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.28)');
  divGrad.addColorStop(1, 'transparent');
  ctx.strokeStyle = divGrad;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(440, SHARE_ZONES.dividerY);
  ctx.lineTo(640, SHARE_ZONES.dividerY);
  ctx.stroke();

  // Zone 3: Auto-fitted body copy (completely immune to user screen dimensions)
  const { body, author } = parsePonderingQuote(item);
  const layout = computeShareCardLayout(body, author, (candidate, fontSpec) => {
    ctx.font = fontSpec;
    return ctx.measureText(candidate).width;
  });

  ctx.fillStyle = '#f4f2ee';
  ctx.font = `400 ${layout.fontSize}px "Fraunces", Georgia, serif`;
  layout.lines.forEach((line, idx) => {
    ctx.fillText(line, 540, layout.firstLineY + idx * layout.lineHeight);
  });

  if (layout.author && layout.authorY !== null) {
    ctx.fillStyle = theme.accentHex;
    ctx.font = `500 ${layout.authorFontSize}px "DM Sans", -apple-system, BlinkMacSystemFont, sans-serif`;
    ctx.fillText(`— ${layout.author}`, 540, layout.authorY);
  }

  // Zone 4: Pinned footer signature
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(210, SHARE_ZONES.footerRuleY);
  ctx.lineTo(870, SHARE_ZONES.footerRuleY);
  ctx.stroke();

  ctx.fillStyle = 'rgba(244, 242, 238, 0.56)';
  ctx.font = '500 26px "DM Sans", -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText('Orb of Perpetual Pondering', 540, SHARE_ZONES.footerY);
}
