import type { TFunction } from 'i18next';
import {
  WEB_THEME_ACCENTS,
  WEB_THEME_PRESETS,
  type WebThemeAccent,
  type WebThemePreset,
} from '@workspace/shared';
import {
  computeMobileAccentVars,
  type MobileAccentVariableMap,
  type MobileColorMode,
} from '../utils/mobileThemeColors';

export type MobileThemePreset = WebThemePreset;
export type MobileThemeAccent = WebThemeAccent;

export const MOBILE_THEME_PRESETS = WEB_THEME_PRESETS;
export const MOBILE_THEME_ACCENTS = WEB_THEME_ACCENTS;

export interface MobileThemePreviewPalette {
  bg: string;
  surface: string;
  card: string;
  accent: string;
}

export type MobileSurfaceVariableMap = Record<string, string>;

export interface MobileThemePresetMeta {
  id: MobileThemePreset;
  label: (t: TFunction) => string;
  description: (t: TFunction) => string;
  defaultAccent: MobileThemeAccent;
  darkOnly?: boolean;
  preview: {
    light: MobileThemePreviewPalette;
    dark: MobileThemePreviewPalette;
    amoled: MobileThemePreviewPalette;
  };
  surfaces: Record<MobileColorMode, MobileSurfaceVariableMap>;
}

export interface MobileThemeAccentMeta {
  id: MobileThemeAccent;
  label: (t: TFunction) => string;
  swatch: string;
  vars: Record<MobileColorMode, MobileAccentVariableMap>;
}

export interface MobileCustomColorPreset {
  id: string;
  hex: string;
  label: (t: TFunction) => string;
}

const COMPASS_SURFACES: Record<MobileColorMode, MobileSurfaceVariableMap> = {
  light: {
    '--color-background': 'hsl(36, 33%, 96%)',
    '--color-surface': 'hsl(38, 30%, 98.5%)',
    '--color-raised': 'hsl(0, 0%, 100%)',
    '--color-control': 'hsl(36, 22%, 91%)',
    '--color-chrome': 'hsl(40, 33%, 99%)',
    '--color-border': 'hsl(36, 16%, 87%)',
    '--color-border-subtle': 'hsl(36, 16%, 90%)',
    '--color-border-strong': 'hsl(36, 16%, 80%)',
    '--color-chrome-border': 'hsl(36, 16%, 88%)',
    '--color-text-primary': 'hsl(150, 15%, 13%)',
    '--color-text-secondary': 'hsl(145, 7%, 38%)',
    '--color-text-muted': 'hsl(145, 6%, 54%)',
    '--color-icon-decorative': 'hsl(145, 7%, 38%)',
    '--color-tab-inactive': 'hsl(145, 8%, 45%)',
    '--color-progress-track': 'hsl(36, 20%, 89%)',
    '--color-progress-rail': 'hsl(36, 22%, 93%)',
  },
  dark: {
    '--color-background': 'hsl(150, 6%, 7.5%)',
    '--color-surface': 'hsl(140, 6%, 11%)',
    '--color-raised': 'hsl(135, 6%, 15%)',
    '--color-control': 'hsl(135, 6%, 19%)',
    '--color-chrome': 'hsl(140, 6%, 9%)',
    '--color-border': 'hsl(140, 6%, 19%)',
    '--color-border-subtle': 'hsl(140, 6%, 15%)',
    '--color-border-strong': 'hsl(140, 6%, 25%)',
    '--color-chrome-border': 'hsl(140, 6%, 17%)',
    '--color-text-primary': 'hsl(36, 26%, 93%)',
    '--color-text-secondary': 'hsl(36, 12%, 75%)',
    '--color-text-muted': 'hsl(142, 6%, 56%)',
    '--color-icon-decorative': 'hsl(142, 6%, 56%)',
    '--color-tab-inactive': 'hsl(142, 6%, 56%)',
    '--color-progress-track': 'hsl(140, 8%, 22%)',
    '--color-progress-rail': 'hsl(140, 8%, 16%)',
  },
  amoled: {
    '--color-background': 'hsl(0, 0%, 0%)',
    '--color-surface': 'hsl(140, 6%, 5%)',
    '--color-raised': 'hsl(135, 6%, 9.5%)',
    '--color-control': 'hsl(135, 6%, 14%)',
    '--color-chrome': 'hsla(0, 0%, 0%, 0.92)',
    '--color-border': 'hsl(140, 6%, 14%)',
    '--color-border-subtle': 'hsl(140, 6%, 10%)',
    '--color-border-strong': 'hsl(140, 6%, 19%)',
    '--color-chrome-border': 'hsl(140, 6%, 12%)',
    '--color-text-primary': 'hsl(36, 26%, 94%)',
    '--color-text-secondary': 'hsl(36, 10%, 72%)',
    '--color-text-muted': 'hsl(142, 6%, 52%)',
    '--color-icon-decorative': 'hsl(142, 6%, 52%)',
    '--color-tab-inactive': 'hsl(142, 6%, 54%)',
    '--color-progress-track': 'hsl(140, 8%, 16%)',
    '--color-progress-rail': 'hsl(140, 8%, 10%)',
  },
};

const CLASSIC_SURFACES: Record<MobileColorMode, MobileSurfaceVariableMap> = {
  light: {
    '--color-background': 'hsl(220, 25%, 96%)',
    '--color-surface': 'hsl(220, 20%, 98%)',
    '--color-raised': 'hsl(0, 0%, 100%)',
    '--color-control': 'hsl(220, 20%, 93%)',
    '--color-chrome': 'hsl(0, 0%, 100%)',
    '--color-border': 'hsl(213, 16%, 90%)',
    '--color-border-subtle': 'hsl(213, 16%, 90%)',
    '--color-border-strong': 'hsl(212, 18%, 83%)',
    '--color-chrome-border': 'hsl(220, 20%, 88%)',
    '--color-text-primary': 'hsl(222, 47%, 11%)',
    '--color-text-secondary': 'hsl(215, 19%, 40%)',
    '--color-text-muted': 'hsl(215, 20%, 60%)',
    '--color-icon-decorative': 'hsl(215, 19%, 40%)',
    '--color-tab-inactive': 'hsl(220, 16%, 47%)',
    '--color-progress-track': 'hsl(218, 29%, 92%)',
    '--color-progress-rail': 'hsl(218, 29%, 95%)',
  },
  dark: {
    '--color-background': 'hsl(220, 20%, 6%)',
    '--color-surface': 'hsl(220, 18%, 9%)',
    '--color-raised': 'hsl(220, 16%, 13%)',
    '--color-control': 'hsl(220, 14%, 19%)',
    '--color-chrome': 'hsl(220, 22%, 7%)',
    '--color-border': 'hsl(220, 15%, 18%)',
    '--color-border-subtle': 'hsl(220, 15%, 14%)',
    '--color-border-strong': 'hsl(220, 15%, 22%)',
    '--color-chrome-border': 'hsl(220, 18%, 16%)',
    '--color-text-primary': 'hsl(220, 15%, 92%)',
    '--color-text-secondary': 'hsl(220, 10%, 80%)',
    '--color-text-muted': 'hsl(220, 10%, 50%)',
    '--color-icon-decorative': 'hsl(220, 10%, 50%)',
    '--color-tab-inactive': 'hsl(215, 15%, 55%)',
    '--color-progress-track': 'hsl(218, 41%, 23%)',
    '--color-progress-rail': 'hsl(218, 41%, 16%)',
  },
  amoled: {
    '--color-background': 'hsl(0, 0%, 0%)',
    '--color-surface': 'hsl(220, 18%, 4%)',
    '--color-raised': 'hsl(220, 16%, 8%)',
    '--color-control': 'hsl(220, 14%, 14%)',
    '--color-chrome': 'hsla(0, 0%, 0%, 0.9)',
    '--color-border': 'hsl(220, 15%, 13%)',
    '--color-border-subtle': 'hsl(220, 15%, 10%)',
    '--color-border-strong': 'hsl(220, 15%, 17%)',
    '--color-chrome-border': 'hsl(220, 18%, 11%)',
    '--color-text-primary': 'hsl(220, 15%, 92%)',
    '--color-text-secondary': 'hsl(220, 10%, 70%)',
    '--color-text-muted': 'hsl(220, 10%, 50%)',
    '--color-icon-decorative': 'hsl(220, 10%, 50%)',
    '--color-tab-inactive': 'hsl(215, 15%, 55%)',
    '--color-progress-track': 'hsl(218, 41%, 15%)',
    '--color-progress-rail': 'hsl(218, 41%, 9%)',
  },
};

const CARBON_DARK_SURFACE: MobileSurfaceVariableMap = {
  '--color-background': 'hsl(195, 26%, 8%)',
  '--color-surface': 'hsl(198, 22%, 11%)',
  '--color-raised': 'hsl(195, 19%, 15%)',
  '--color-control': 'hsl(195, 16%, 20%)',
  '--color-chrome': 'hsl(198, 24%, 9%)',
  '--color-border': 'hsl(198, 18%, 22%)',
  '--color-border-subtle': 'hsl(198, 18%, 17%)',
  '--color-border-strong': 'hsl(198, 18%, 27%)',
  '--color-chrome-border': 'hsl(198, 18%, 19%)',
  '--color-text-primary': 'hsl(0, 0%, 100%)',
  '--color-text-secondary': 'hsl(200, 20%, 78%)',
  '--color-text-muted': 'hsl(200, 18%, 58%)',
  '--color-icon-decorative': 'hsl(200, 18%, 58%)',
  '--color-tab-inactive': 'hsl(200, 18%, 58%)',
  '--color-progress-track': 'hsl(198, 20%, 22%)',
  '--color-progress-rail': 'hsl(198, 20%, 16%)',
};

const CARBON_SURFACES: Record<MobileColorMode, MobileSurfaceVariableMap> = {
  light: CARBON_DARK_SURFACE,
  dark: CARBON_DARK_SURFACE,
  amoled: {
    ...CARBON_DARK_SURFACE,
    '--color-background': 'hsl(0, 0%, 0%)',
    '--color-surface': 'hsl(198, 22%, 5%)',
    '--color-raised': 'hsl(195, 19%, 9.5%)',
    '--color-control': 'hsl(195, 16%, 14%)',
    '--color-chrome': 'hsla(0, 0%, 0%, 0.92)',
    '--color-border': 'hsl(198, 18%, 15%)',
    '--color-border-subtle': 'hsl(198, 18%, 11%)',
    '--color-chrome-border': 'hsl(198, 18%, 13%)',
  },
};

const OCEAN_SURFACES: Record<MobileColorMode, MobileSurfaceVariableMap> = {
  light: {
    '--color-background': 'hsl(210, 40%, 96.5%)',
    '--color-surface': 'hsl(210, 46%, 98.5%)',
    '--color-raised': 'hsl(0, 0%, 100%)',
    '--color-control': 'hsl(210, 34%, 92%)',
    '--color-chrome': 'hsl(210, 45%, 99%)',
    '--color-border': 'hsl(210, 28%, 87%)',
    '--color-border-subtle': 'hsl(210, 28%, 90%)',
    '--color-border-strong': 'hsl(210, 26%, 80%)',
    '--color-chrome-border': 'hsl(210, 28%, 88%)',
    '--color-text-primary': 'hsl(209, 58%, 14%)',
    '--color-text-secondary': 'hsl(209, 22%, 40%)',
    '--color-text-muted': 'hsl(209, 18%, 58%)',
    '--color-icon-decorative': 'hsl(209, 22%, 40%)',
    '--color-tab-inactive': 'hsl(209, 20%, 46%)',
    '--color-progress-track': 'hsl(210, 30%, 90%)',
    '--color-progress-rail': 'hsl(210, 32%, 94%)',
  },
  dark: {
    '--color-background': 'hsl(211, 51%, 8%)',
    '--color-surface': 'hsl(211, 48%, 11.5%)',
    '--color-raised': 'hsl(210, 45%, 15.5%)',
    '--color-control': 'hsl(210, 42%, 20%)',
    '--color-chrome': 'hsl(211, 50%, 9.5%)',
    '--color-border': 'hsl(210, 38%, 22%)',
    '--color-border-subtle': 'hsl(210, 38%, 17%)',
    '--color-border-strong': 'hsl(210, 36%, 27%)',
    '--color-chrome-border': 'hsl(210, 38%, 19%)',
    '--color-text-primary': 'hsl(210, 60%, 96%)',
    '--color-text-secondary': 'hsl(211, 30%, 74%)',
    '--color-text-muted': 'hsl(211, 24%, 56%)',
    '--color-icon-decorative': 'hsl(211, 24%, 56%)',
    '--color-tab-inactive': 'hsl(211, 24%, 56%)',
    '--color-progress-track': 'hsl(210, 40%, 22%)',
    '--color-progress-rail': 'hsl(210, 40%, 16%)',
  },
  amoled: {
    '--color-background': 'hsl(0, 0%, 0%)',
    '--color-surface': 'hsl(211, 46%, 5.5%)',
    '--color-raised': 'hsl(210, 42%, 10%)',
    '--color-control': 'hsl(210, 38%, 15%)',
    '--color-chrome': 'hsla(0, 0%, 0%, 0.92)',
    '--color-border': 'hsl(210, 34%, 15%)',
    '--color-border-subtle': 'hsl(210, 34%, 11%)',
    '--color-border-strong': 'hsl(210, 34%, 20%)',
    '--color-chrome-border': 'hsl(210, 34%, 13%)',
    '--color-text-primary': 'hsl(210, 60%, 96%)',
    '--color-text-secondary': 'hsl(211, 28%, 72%)',
    '--color-text-muted': 'hsl(211, 22%, 54%)',
    '--color-icon-decorative': 'hsl(211, 22%, 54%)',
    '--color-tab-inactive': 'hsl(211, 22%, 54%)',
    '--color-progress-track': 'hsl(210, 36%, 16%)',
    '--color-progress-rail': 'hsl(210, 36%, 10%)',
  },
};

const FOREST_SURFACES: Record<MobileColorMode, MobileSurfaceVariableMap> = {
  light: {
    '--color-background': 'hsl(140, 25%, 96%)',
    '--color-surface': 'hsl(140, 28%, 98.5%)',
    '--color-raised': 'hsl(0, 0%, 100%)',
    '--color-control': 'hsl(138, 22%, 91%)',
    '--color-chrome': 'hsl(140, 28%, 99%)',
    '--color-border': 'hsl(138, 18%, 86%)',
    '--color-border-subtle': 'hsl(138, 18%, 89%)',
    '--color-border-strong': 'hsl(138, 18%, 79%)',
    '--color-chrome-border': 'hsl(138, 18%, 87%)',
    '--color-text-primary': 'hsl(147, 31%, 11%)',
    '--color-text-secondary': 'hsl(143, 13%, 36%)',
    '--color-text-muted': 'hsl(143, 11%, 54%)',
    '--color-icon-decorative': 'hsl(143, 13%, 36%)',
    '--color-tab-inactive': 'hsl(143, 13%, 44%)',
    '--color-progress-track': 'hsl(138, 20%, 89%)',
    '--color-progress-rail': 'hsl(138, 22%, 93%)',
  },
  dark: {
    '--color-background': 'hsl(147, 27%, 6.5%)',
    '--color-surface': 'hsl(146, 26%, 10%)',
    '--color-raised': 'hsl(146, 25%, 14%)',
    '--color-control': 'hsl(146, 23%, 18.5%)',
    '--color-chrome': 'hsl(146, 27%, 8%)',
    '--color-border': 'hsl(145, 22%, 20%)',
    '--color-border-subtle': 'hsl(145, 22%, 15.5%)',
    '--color-border-strong': 'hsl(145, 22%, 25%)',
    '--color-chrome-border': 'hsl(145, 22%, 17.5%)',
    '--color-text-primary': 'hsl(138, 38%, 95%)',
    '--color-text-secondary': 'hsl(140, 18%, 72%)',
    '--color-text-muted': 'hsl(140, 14%, 54%)',
    '--color-icon-decorative': 'hsl(140, 14%, 54%)',
    '--color-tab-inactive': 'hsl(140, 14%, 54%)',
    '--color-progress-track': 'hsl(145, 24%, 20%)',
    '--color-progress-rail': 'hsl(145, 24%, 14%)',
  },
  amoled: {
    '--color-background': 'hsl(0, 0%, 0%)',
    '--color-surface': 'hsl(146, 26%, 5%)',
    '--color-raised': 'hsl(146, 24%, 9%)',
    '--color-control': 'hsl(146, 22%, 14%)',
    '--color-chrome': 'hsla(0, 0%, 0%, 0.92)',
    '--color-border': 'hsl(145, 20%, 14.5%)',
    '--color-border-subtle': 'hsl(145, 20%, 10.5%)',
    '--color-border-strong': 'hsl(145, 20%, 19%)',
    '--color-chrome-border': 'hsl(145, 20%, 12.5%)',
    '--color-text-primary': 'hsl(138, 38%, 95%)',
    '--color-text-secondary': 'hsl(140, 16%, 70%)',
    '--color-text-muted': 'hsl(140, 12%, 52%)',
    '--color-icon-decorative': 'hsl(140, 12%, 52%)',
    '--color-tab-inactive': 'hsl(140, 12%, 52%)',
    '--color-progress-track': 'hsl(145, 22%, 15%)',
    '--color-progress-rail': 'hsl(145, 22%, 10%)',
  },
};

const DEFAULT_PRESET_META: MobileThemePresetMeta = {
  id: 'compass',
  label: (t) =>
    t('settings.theme.presets.compass.title', { defaultValue: 'Warm Compass' }),
  description: (t) =>
    t('settings.theme.presets.compass.description', {
      defaultValue: 'Warm linen light & espresso dark',
    }),
  defaultAccent: 'ember',
  preview: {
    light: {
      bg: '#faf8f5',
      surface: '#f3eee6',
      card: '#ffffff',
      accent: '#d95d39',
    },
    dark: {
      bg: '#121413',
      surface: '#171918',
      card: '#1b1e1c',
      accent: '#f07d57',
    },
    amoled: {
      bg: '#000000',
      surface: '#0c0e0d',
      card: '#171a18',
      accent: '#f07d57',
    },
  },
  surfaces: COMPASS_SURFACES,
};

export const MOBILE_THEME_PRESET_LIST: readonly MobileThemePresetMeta[] = [
  DEFAULT_PRESET_META,
  {
    id: 'classic',
    label: (t) =>
      t('settings.theme.presets.classic.title', {
        defaultValue: 'Sparky Classic',
      }),
    description: (t) =>
      t('settings.theme.presets.classic.description', {
        defaultValue: 'Crisp slate white & midnight',
      }),
    defaultAccent: 'blue',
    preview: {
      light: {
        bg: '#f2f5fa',
        surface: '#e8eef7',
        card: '#ffffff',
        accent: '#2563eb',
      },
      dark: {
        bg: '#0c0e12',
        surface: '#12161d',
        card: '#1c2028',
        accent: '#60a5fa',
      },
      amoled: {
        bg: '#000000',
        surface: '#080a0d',
        card: '#111419',
        accent: '#60a5fa',
      },
    },
    surfaces: CLASSIC_SURFACES,
  },
  {
    id: 'carbon',
    label: (t) =>
      t('settings.theme.presets.carbon.title', { defaultValue: 'Carbon Dark' }),
    description: (t) =>
      t('settings.theme.presets.carbon.description', {
        defaultValue: 'Performance charcoal & teal',
      }),
    defaultAccent: 'teal',
    darkOnly: true,
    preview: {
      light: {
        bg: '#101518',
        surface: '#151d21',
        card: '#1e282d',
        accent: '#00f19f',
      },
      dark: {
        bg: '#101518',
        surface: '#151d21',
        card: '#1e282d',
        accent: '#00f19f',
      },
      amoled: {
        bg: '#000000',
        surface: '#0a0f11',
        card: '#141c20',
        accent: '#00f19f',
      },
    },
    surfaces: CARBON_SURFACES,
  },
  {
    id: 'ocean',
    label: (t) =>
      t('settings.theme.presets.ocean.title', { defaultValue: 'Calm Ocean' }),
    description: (t) =>
      t('settings.theme.presets.ocean.description', {
        defaultValue: 'Cool mist & deep navy',
      }),
    defaultAccent: 'blue',
    preview: {
      light: {
        bg: '#f3f7fb',
        surface: '#e4eef8',
        card: '#ffffff',
        accent: '#2563eb',
      },
      dark: {
        bg: '#0a1420',
        surface: '#0f1d2e',
        card: '#16273c',
        accent: '#60a5fa',
      },
      amoled: {
        bg: '#000000',
        surface: '#080f18',
        card: '#101c2a',
        accent: '#60a5fa',
      },
    },
    surfaces: OCEAN_SURFACES,
  },
  {
    id: 'forest',
    label: (t) =>
      t('settings.theme.presets.forest.title', {
        defaultValue: 'Sage Botanical',
      }),
    description: (t) =>
      t('settings.theme.presets.forest.description', {
        defaultValue: 'Soft eucalyptus & pine',
      }),
    defaultAccent: 'emerald',
    preview: {
      light: {
        bg: '#f3f7f4',
        surface: '#e2ede5',
        card: '#ffffff',
        accent: '#15803d',
      },
      dark: {
        bg: '#0c1510',
        surface: '#132018',
        card: '#1a2c21',
        accent: '#22c55e',
      },
      amoled: {
        bg: '#000000',
        surface: '#09100c',
        card: '#121f17',
        accent: '#22c55e',
      },
    },
    surfaces: FOREST_SURFACES,
  },
];

function makeAccentMeta(
  id: MobileThemeAccent,
  swatch: string,
  label: (t: TFunction) => string,
  lightHex: string,
  darkHex: string
): MobileThemeAccentMeta {
  const light = computeMobileAccentVars(lightHex, 'light')!.vars;
  const dark = computeMobileAccentVars(darkHex, 'dark')!.vars;
  const amoled = computeMobileAccentVars(darkHex, 'amoled')!.vars;
  return {
    id,
    label,
    swatch,
    vars: { light, dark, amoled },
  };
}

export const MOBILE_THEME_ACCENT_LIST: readonly MobileThemeAccentMeta[] = [
  makeAccentMeta(
    'ember',
    '#d95d39',
    (t) => t('settings.theme.accents.ember', { defaultValue: 'Ember' }),
    '#c84b28',
    '#f07d57'
  ),
  makeAccentMeta(
    'emerald',
    '#16a34a',
    (t) => t('settings.theme.accents.emerald', { defaultValue: 'Emerald' }),
    '#15803d',
    '#22c55e'
  ),
  makeAccentMeta(
    'blue',
    '#2563eb',
    (t) => t('settings.theme.accents.blue', { defaultValue: 'Ocean Blue' }),
    '#2563eb',
    '#60a5fa'
  ),
  makeAccentMeta(
    'violet',
    '#7c3aed',
    (t) => t('settings.theme.accents.violet', { defaultValue: 'Violet' }),
    '#7c3aed',
    '#a78bfa'
  ),
  makeAccentMeta(
    'rose',
    '#e11d48',
    (t) => t('settings.theme.accents.rose', { defaultValue: 'Rose' }),
    '#e11d48',
    '#fb7185'
  ),
  makeAccentMeta(
    'teal',
    '#00c482',
    (t) => t('settings.theme.accents.teal', { defaultValue: 'Mint Teal' }),
    '#0f766e',
    '#00f19f'
  ),
];

export const MOBILE_CUSTOM_COLOR_SWATCHES: readonly MobileCustomColorPreset[] =
  [
    {
      id: 'sunset',
      hex: '#f97316',
      label: (t) =>
        t('settings.theme.customSwatches.sunset', { defaultValue: 'Sunset' }),
    },
    {
      id: 'gold',
      hex: '#eab308',
      label: (t) =>
        t('settings.theme.customSwatches.gold', { defaultValue: 'Gold' }),
    },
    {
      id: 'lime',
      hex: '#65a30d',
      label: (t) =>
        t('settings.theme.customSwatches.lime', { defaultValue: 'Lime' }),
    },
    {
      id: 'jade',
      hex: '#059669',
      label: (t) =>
        t('settings.theme.customSwatches.jade', { defaultValue: 'Jade' }),
    },
    {
      id: 'cyan',
      hex: '#0891b2',
      label: (t) =>
        t('settings.theme.customSwatches.cyan', { defaultValue: 'Cyan' }),
    },
    {
      id: 'sky',
      hex: '#0284c7',
      label: (t) =>
        t('settings.theme.customSwatches.sky', { defaultValue: 'Sky' }),
    },
    {
      id: 'indigo',
      hex: '#4f46e5',
      label: (t) =>
        t('settings.theme.customSwatches.indigo', { defaultValue: 'Indigo' }),
    },
    {
      id: 'purple',
      hex: '#9333ea',
      label: (t) =>
        t('settings.theme.customSwatches.purple', { defaultValue: 'Purple' }),
    },
    {
      id: 'fuchsia',
      hex: '#c026d3',
      label: (t) =>
        t('settings.theme.customSwatches.fuchsia', { defaultValue: 'Fuchsia' }),
    },
    {
      id: 'pink',
      hex: '#db2777',
      label: (t) =>
        t('settings.theme.customSwatches.pink', { defaultValue: 'Pink' }),
    },
    {
      id: 'crimson',
      hex: '#dc2626',
      label: (t) =>
        t('settings.theme.customSwatches.crimson', { defaultValue: 'Crimson' }),
    },
    {
      id: 'slate',
      hex: '#475569',
      label: (t) =>
        t('settings.theme.customSwatches.slate', { defaultValue: 'Slate' }),
    },
  ];

export function mobilePresetMeta(
  preset: MobileThemePreset
): MobileThemePresetMeta {
  return (
    MOBILE_THEME_PRESET_LIST.find((p) => p.id === preset) ?? DEFAULT_PRESET_META
  );
}

export function mobileAccentMeta(
  accent: MobileThemeAccent
): MobileThemeAccentMeta {
  return (
    MOBILE_THEME_ACCENT_LIST.find((a) => a.id === accent) ??
    MOBILE_THEME_ACCENT_LIST[0]
  );
}

export function buildMobileThemeVariables(params: {
  preset: MobileThemePreset;
  accent: MobileThemeAccent;
  customAccentColor: string | null;
}): Record<MobileColorMode, Record<string, string>> {
  const presetInfo = mobilePresetMeta(params.preset);
  const accentInfo = mobileAccentMeta(params.accent);
  const modes: MobileColorMode[] = ['light', 'dark', 'amoled'];
  const result = {} as Record<MobileColorMode, Record<string, string>>;

  for (const mode of modes) {
    const customAccent = params.customAccentColor
      ? computeMobileAccentVars(params.customAccentColor, mode)?.vars
      : undefined;
    result[mode] = {
      ...presetInfo.surfaces[mode],
      ...(customAccent ?? accentInfo.vars[mode]),
    };
  }
  return result;
}
