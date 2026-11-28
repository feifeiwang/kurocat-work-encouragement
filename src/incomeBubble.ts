import type { CatSkinConfig } from './catSkins.js';

export interface IncomeBubbleTheme {
  surface: string;
  border: string;
  text: string;
  muted: string;
  accent: string;
  shadow: string;
}

type BubbleCat = Pick<CatSkinConfig, 'id' | 'furColor' | 'accentColor' | 'accentSideColor'>;

function parseHex(color: string | undefined, fallback: string): [number, number, number] {
  const value = color?.trim() || fallback;
  const match = value.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!match) return parseHex(fallback, '#141314');
  const hex = match[1].length === 3
    ? match[1].split('').map((char) => char + char).join('')
    : match[1];
  return [
    Number.parseInt(hex.slice(0, 2), 16),
    Number.parseInt(hex.slice(2, 4), 16),
    Number.parseInt(hex.slice(4, 6), 16),
  ];
}

function mix(a: [number, number, number], b: [number, number, number], weight: number): string {
  const values = a.map((value, index) => Math.round(value + (b[index] - value) * weight));
  return `rgb(${values.join(', ')})`;
}

function alpha(color: string | undefined, fallback: string, opacity: number): string {
  const [r, g, b] = parseHex(color, fallback);
  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
}

/** Match the bubble to the active built-in or custom cat without sacrificing readability. */
export function getIncomeBubbleTheme(cat?: BubbleCat | null): IncomeBubbleTheme {
  const fur = parseHex(cat?.furColor, '#141314');
  const accent = cat?.accentColor || (cat?.id === 'ragdoll' ? '#7ac7ff' : '#d2f244');
  const accentSide = cat?.accentSideColor || '#8cb014';
  const luminance = (0.299 * fur[0] + 0.587 * fur[1] + 0.114 * fur[2]) / 255;
  const light = luminance > 0.58;

  return {
    surface: light ? mix(fur, [255, 255, 255], 0.3) : mix(fur, [15, 17, 22], 0.84),
    border: alpha(accent, '#d2f244', light ? 0.82 : 0.68),
    text: light ? '#252830' : '#f5f8ed',
    muted: light ? '#626a76' : '#aeb6c4',
    accent: light ? accentSide : accent,
    shadow: light
      ? '0 5px 16px rgba(30, 35, 45, 0.22), 0 0 0 1px rgba(255, 255, 255, 0.32)'
      : '0 5px 16px rgba(0, 0, 0, 0.36), 0 0 0 1px rgba(0, 0, 0, 0.12)',
  };
}

/** Keep the whole bubble inside the shrunken desktop-pet window. */
export function getIncomeBubbleBottom(windowHeight: number, bubbleHeight: number): number {
  const gap = 4;
  const desired = Math.max(gap, windowHeight - bubbleHeight - gap);
  return Math.max(gap, Math.min(desired, windowHeight - bubbleHeight - gap));
}
