import { getIncomeBubbleBottom, type IncomeBubbleTheme } from './incomeBubble.js';

export const INCOME_BUBBLE_CANVAS_WIDTH = 138;
export const INCOME_BUBBLE_CANVAS_LABEL_WIDTH = 38;
export const INCOME_BUBBLE_CANVAS_GAP = 4;

export interface IncomeBubbleCanvasLayout {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface IncomeBubbleCanvasContent {
  earnedLabel: string;
  earned: string;
  purchaseLabel: string;
  purchase: string | null;
}

export function getIncomeBubbleCanvasHeight(hasPurchase: boolean): number {
  return hasPurchase ? 51 : 35;
}

export function getIncomeBubbleCanvasLayout(
  windowWidth: number,
  windowHeight: number,
  hasPurchase: boolean,
  catHeadAnchor?: { x: number; y: number },
): IncomeBubbleCanvasLayout {
  const gap = 4;
  const safeWidth = Math.max(1, windowWidth);
  const safeHeight = Math.max(1, windowHeight);
  const width = Math.max(1, Math.min(INCOME_BUBBLE_CANVAS_WIDTH, safeWidth - gap * 2));
  const naturalHeight = getIncomeBubbleCanvasHeight(hasPurchase);
  const height = Math.max(1, Math.min(naturalHeight, safeHeight - gap * 2));
  const maxLeft = Math.max(gap, safeWidth - width - gap);
  const maxTop = Math.max(gap, safeHeight - height - gap);
  const left = catHeadAnchor
    ? Math.max(gap, Math.min(catHeadAnchor.x - width / 2, maxLeft))
    : Math.max(gap, (safeWidth - width) / 2);
  // The arrow extends 5px below the bubble; leave a few pixels of air above
  // the cat's ears instead of pinning the bubble to the window's top edge.
  const top = catHeadAnchor
    ? Math.max(gap, Math.min(catHeadAnchor.y - height - 8, maxTop))
    : Math.max(gap, safeHeight - getIncomeBubbleBottom(safeHeight, height) - height);
  return {
    left,
    top,
    width,
    height,
  };
}

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  const r = Math.max(0, Math.min(radius, width / 2, height / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function fitText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  preferredSize: number,
  weight: number,
): number {
  let size = preferredSize;
  ctx.font = `${weight} ${size}px "Segoe UI", "Microsoft YaHei", sans-serif`;
  while (size > 7 && ctx.measureText(text).width > maxWidth) {
    size -= 0.5;
    ctx.font = `${weight} ${size}px "Segoe UI", "Microsoft YaHei", sans-serif`;
  }
  return size;
}

function ellipsize(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let out = text;
  while (out.length > 1 && ctx.measureText(`${out}…`).width > maxWidth) {
    out = out.slice(0, -1);
  }
  return `${out}…`;
}

/** Draw in CSS pixels; callers scale the context once for the canvas device-pixel ratio. */
export function drawIncomeBubbleCanvas(
  ctx: CanvasRenderingContext2D,
  layout: IncomeBubbleCanvasLayout,
  content: IncomeBubbleCanvasContent,
  theme: IncomeBubbleTheme,
): void {
  const { left, top, width, height } = layout;
  const hasPurchase = Boolean(content.purchase);
  const radius = Math.min(9, height / 4);
  const center = left + width / 2;

  ctx.save();
  ctx.shadowColor = theme.shadow.includes('rgba(0, 0, 0') ? 'rgba(0, 0, 0, 0.32)' : 'rgba(30, 35, 45, 0.20)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 4;
  roundedRect(ctx, left, top, width, height, radius);
  ctx.fillStyle = theme.surface;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.strokeStyle = theme.border;
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(center - 5, height > 35 ? top + height - 1 : top + height - 1);
  ctx.lineTo(center, top + height + 5);
  ctx.lineTo(center + 5, top + height - 1);
  ctx.closePath();
  ctx.fillStyle = theme.surface;
  ctx.fill();
  ctx.strokeStyle = theme.border;
  ctx.stroke();

  const padding = 7;
  const labelX = left + padding;
  const valueRight = left + width - padding;
  const valueLeft = labelX + INCOME_BUBBLE_CANVAS_LABEL_WIDTH + INCOME_BUBBLE_CANVAS_GAP;
  const valueWidth = Math.max(1, valueRight - valueLeft);
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';

  ctx.fillStyle = theme.muted;
  const earnedLabelSize = fitText(ctx, content.earnedLabel, INCOME_BUBBLE_CANVAS_LABEL_WIDTH, 9.5, 500);
  ctx.font = `500 ${earnedLabelSize}px "Segoe UI", "Microsoft YaHei", sans-serif`;
  ctx.fillText(ellipsize(ctx, content.earnedLabel, INCOME_BUBBLE_CANVAS_LABEL_WIDTH), labelX, top + 18);

  ctx.fillStyle = theme.text;
  ctx.textAlign = 'right';
  const earnedSize = fitText(ctx, content.earned, valueWidth, 12, 750);
  ctx.font = `750 ${earnedSize}px "Segoe UI", "Microsoft YaHei", sans-serif`;
  ctx.fillText(content.earned, valueRight, top + 18);

  if (hasPurchase && content.purchase) {
    const dividerY = top + 25;
    ctx.beginPath();
    ctx.moveTo(left + padding, dividerY);
    ctx.lineTo(left + width - padding, dividerY);
    ctx.strokeStyle = theme.muted;
    ctx.globalAlpha = 0.24;
    ctx.stroke();
    ctx.globalAlpha = 1;

    ctx.textAlign = 'left';
    ctx.fillStyle = theme.muted;
    const purchaseLabelSize = fitText(ctx, content.purchaseLabel, INCOME_BUBBLE_CANVAS_LABEL_WIDTH, 9.5, 500);
    ctx.font = `500 ${purchaseLabelSize}px "Segoe UI", "Microsoft YaHei", sans-serif`;
    ctx.fillText(ellipsize(ctx, content.purchaseLabel, INCOME_BUBBLE_CANVAS_LABEL_WIDTH), labelX, top + 43);

    ctx.textAlign = 'right';
    ctx.fillStyle = theme.accent;
    const purchaseSize = fitText(ctx, content.purchase, valueWidth, 12, 750);
    ctx.font = `750 ${purchaseSize}px "Segoe UI", "Microsoft YaHei", sans-serif`;
    ctx.fillText(ellipsize(ctx, content.purchase, valueWidth), valueRight, top + 43);
  }
  ctx.restore();
}
