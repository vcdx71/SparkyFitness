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

export type MobileColorMode = 'light' | 'dark' | 'amoled';

export interface MobileAccentVariableMap {
  '--color-accent-primary': string;
  '--color-accent-fill': string;
  '--color-accent-muted': string;
  '--color-accent-ink': string;
  '--color-accent-text': string;
  '--color-on-accent': string;
  '--color-text-link': string;
  '--color-tab-active': string;
}

const LIGHT_INK = 'hsl(0, 0%, 100%)';
const DARK_INK = 'hsl(222, 47%, 9%)';
const LIGHT_INK_LUM = 1.0;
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

const hslStr = ({ h, s, l }: HslColor): string => `hsl(${h}, ${s}%, ${l}%)`;

/**
 * Derives WCAG-readable mobile Uniwind CSS variable values for a user-picked
 * hex accent in light, dark, or AMOLED mode. Guarantees >= 4.5:1 button label
 * contrast (`--color-on-accent` on `--color-accent-fill`) across the gamut.
 */
export function computeMobileAccentVars(
  rawHex: string,
  mode: MobileColorMode
): { vars: MobileAccentVariableMap; contrastRatio: number } | null {
  const hex = normalizeCustomAccentHex(rawHex);
  if (!hex) return null;

  const base = rgbToHsl(hexToRgb(hex));
  const isDark = mode === 'dark' || mode === 'amoled';

  const fill: HslColor = isDark
    ? {
        h: base.h,
        s: base.s > 8 ? clamp(base.s, 48, 95) : base.s,
        l: clamp(base.l, 56, 74),
      }
    : {
        h: base.h,
        s: base.s,
        l: clamp(base.l, 18, 56),
      };

  const step = isDark ? 2 : -2;
  let fillLum = relativeLuminance(hslToRgb(fill));
  let whiteContrast = contrastRatio(LIGHT_INK_LUM, fillLum);
  let darkContrast = contrastRatio(fillLum, DARK_INK_LUM);

  while (
    Math.max(whiteContrast, darkContrast) < 4.5 &&
    ((step > 0 && fill.l < 82) || (step < 0 && fill.l > 16))
  ) {
    fill.l = clamp(fill.l + step, 16, 82);
    fillLum = relativeLuminance(hslToRgb(fill));
    whiteContrast = contrastRatio(LIGHT_INK_LUM, fillLum);
    darkContrast = contrastRatio(fillLum, DARK_INK_LUM);
  }

  const useDarkInk = darkContrast > whiteContrast;
  const fillStr = hslStr(fill);

  const ink: HslColor = isDark
    ? { h: fill.h, s: fill.s, l: clamp(fill.l + 4, 62, 82) }
    : { h: fill.h, s: fill.s, l: clamp(fill.l - 10, 18, 42) };
  const muted: HslColor = isDark
    ? { h: fill.h, s: clamp(fill.s - 18, 25, 72), l: clamp(fill.l + 4, 58, 76) }
    : {
        h: fill.h,
        s: clamp(fill.s - 20, 20, 65),
        l: clamp(fill.l + 6, 38, 60),
      };
  const chipBg: HslColor = isDark
    ? { h: fill.h, s: clamp(fill.s, 45, 92), l: 94 }
    : { h: fill.h, s: clamp(fill.s, 45, 92), l: 94 };

  return {
    vars: {
      '--color-accent-primary': fillStr,
      '--color-accent-fill': fillStr,
      '--color-accent-muted': hslStr(muted),
      '--color-accent-ink': hslStr(ink),
      '--color-accent-text': hslStr(chipBg),
      '--color-on-accent': useDarkInk ? DARK_INK : LIGHT_INK,
      '--color-text-link': isDark ? hslStr(ink) : fillStr,
      '--color-tab-active': fillStr,
    },
    contrastRatio: Math.round(Math.max(whiteContrast, darkContrast) * 10) / 10,
  };
}
