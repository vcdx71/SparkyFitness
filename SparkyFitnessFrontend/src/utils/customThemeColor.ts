import { normalizeCustomAccentHex } from '@workspace/shared';

interface RgbColor {
  r: number;
  g: number;
  b: number;
}

interface HslColor {
  h: number;
  s: number;
  l: number;
}

export interface CustomAccentTokens {
  primary: string;
  primaryForeground: string;
  ring: string;
  sidebarRing: string;
  contrastRatio: number;
}

const LIGHT_INK_HSL = '0 0% 100%';
const DARK_INK_HSL = '222 47% 9%';
const LIGHT_INK_LUM = 1.0;
// Approximate relative luminance of hsl(222 47% 9%) (#0c1322)
const DARK_INK_LUM = 0.0067;

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

function hexToRgb(hex: string): RgbColor {
  const clean = hex.slice(1);
  return {
    r: Number.parseInt(clean.slice(0, 2), 16),
    g: Number.parseInt(clean.slice(2, 4), 16),
    b: Number.parseInt(clean.slice(4, 6), 16),
  };
}

function rgbToHsl({ r, g, b }: RgbColor): HslColor {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;
  const l = (max + min) / 2;

  if (delta === 0) {
    return { h: 0, s: 0, l: Math.round(l * 100) };
  }

  const s = delta / (1 - Math.abs(2 * l - 1));
  let h: number;
  if (max === rn) {
    h = ((gn - bn) / delta) % 6;
  } else if (max === gn) {
    h = (bn - rn) / delta + 2;
  } else {
    h = (rn - gn) / delta + 4;
  }
  h = Math.round(h * 60);
  if (h < 0) h += 360;

  return {
    h,
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

function hslToRgb({ h, s, l }: HslColor): RgbColor {
  const sn = s / 100;
  const ln = l / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = ln - c / 2;

  let r1 = 0;
  let g1 = 0;
  let b1 = 0;
  if (h < 60) {
    r1 = c;
    g1 = x;
  } else if (h < 120) {
    r1 = x;
    g1 = c;
  } else if (h < 180) {
    g1 = c;
    b1 = x;
  } else if (h < 240) {
    g1 = x;
    b1 = c;
  } else if (h < 300) {
    r1 = x;
    b1 = c;
  } else {
    r1 = c;
    b1 = x;
  }

  return {
    r: Math.round((r1 + m) * 255),
    g: Math.round((g1 + m) * 255),
    b: Math.round((b1 + m) * 255),
  };
}

function relativeLuminance({ r, g, b }: RgbColor): number {
  const linearize = (channel: number) => {
    const c = channel / 255;
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b);
}

function contrastRatio(lumA: number, lumB: number): number {
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Derives WCAG-friendly HSL tokens for a user-picked hex accent color in either
 * light or dark mode. Gently clamps extreme lightness so buttons, focus rings,
 * and active icons remain legible against both light and dark surfaces, and
 * automatically picks high-contrast foreground text (white vs. deep ink).
 */
export function computeCustomAccentTokens(
  rawHex: string,
  mode: 'light' | 'dark'
): CustomAccentTokens | null {
  const hex = normalizeCustomAccentHex(rawHex);
  if (!hex) return null;

  const base = rgbToHsl(hexToRgb(hex));
  const tuned: HslColor =
    mode === 'dark'
      ? {
          h: base.h,
          s: base.s > 8 ? clamp(base.s, 45, 95) : base.s,
          l: clamp(base.l, 56, 76),
        }
      : {
          h: base.h,
          s: base.s,
          l: clamp(base.l, 18, 58),
        };

  const step = mode === 'dark' ? 2 : -2;
  let tunedLum = relativeLuminance(hslToRgb(tuned));
  let whiteContrast = contrastRatio(LIGHT_INK_LUM, tunedLum);
  let darkContrast = contrastRatio(tunedLum, DARK_INK_LUM);

  while (
    Math.max(whiteContrast, darkContrast) < 4.5 &&
    ((step > 0 && tuned.l < 82) || (step < 0 && tuned.l > 16))
  ) {
    tuned.l = clamp(tuned.l + step, 16, 82);
    tunedLum = relativeLuminance(hslToRgb(tuned));
    whiteContrast = contrastRatio(LIGHT_INK_LUM, tunedLum);
    darkContrast = contrastRatio(tunedLum, DARK_INK_LUM);
  }

  const useDarkInk = darkContrast > whiteContrast;

  const hslValue = `${tuned.h} ${tuned.s}% ${tuned.l}%`;
  return {
    primary: hslValue,
    primaryForeground: useDarkInk ? DARK_INK_HSL : LIGHT_INK_HSL,
    ring: hslValue,
    sidebarRing: hslValue,
    contrastRatio: Math.round(Math.max(whiteContrast, darkContrast) * 10) / 10,
  };
}
