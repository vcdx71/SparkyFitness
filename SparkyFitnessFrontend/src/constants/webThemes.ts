import type {
  WebThemeAccent,
  WebThemeMode,
  WebThemePreset,
} from '@workspace/shared';

interface ThemePreviewPalette {
  bg: string;
  sidebar: string;
  card: string;
  accent: string;
}

interface WebThemePresetMeta {
  id: WebThemePreset;
  labelKey: string;
  defaultLabel: string;
  descriptionKey: string;
  defaultDescription: string;
  defaultAccent: WebThemeAccent;
  darkOnly?: boolean;
  preview: {
    light: ThemePreviewPalette;
    dark: ThemePreviewPalette;
  };
}

interface WebThemeAccentMeta {
  id: WebThemeAccent;
  labelKey: string;
  defaultLabel: string;
  swatch: string;
}

const DEFAULT_PRESET_META: WebThemePresetMeta = {
  id: 'compass',
  labelKey: 'settings.appearance.presets.compass.title',
  defaultLabel: 'Warm Compass',
  descriptionKey: 'settings.appearance.presets.compass.description',
  defaultDescription: 'Warm linen light & espresso dark',
  defaultAccent: 'ember',
  preview: {
    light: {
      bg: '#faf8f5',
      sidebar: '#f3eee6',
      card: '#ffffff',
      accent: '#d95d39',
    },
    dark: {
      bg: '#121413',
      sidebar: '#171918',
      card: '#1b1e1c',
      accent: '#f07d57',
    },
  },
};

export const WEB_THEME_PRESET_LIST: readonly WebThemePresetMeta[] = [
  DEFAULT_PRESET_META,
  {
    id: 'classic',
    labelKey: 'settings.appearance.presets.classic.title',
    defaultLabel: 'Sparky Classic',
    descriptionKey: 'settings.appearance.presets.classic.description',
    defaultDescription: 'Crisp slate white & midnight',
    defaultAccent: 'blue',
    preview: {
      light: {
        bg: '#f8fafc',
        sidebar: '#e2e8f0',
        card: '#ffffff',
        accent: '#2563eb',
      },
      dark: {
        bg: '#020817',
        sidebar: '#09111f',
        card: '#0c1526',
        accent: '#60a5fa',
      },
    },
  },
  {
    id: 'carbon',
    labelKey: 'settings.appearance.presets.carbon.title',
    defaultLabel: 'Carbon Dark',
    descriptionKey: 'settings.appearance.presets.carbon.description',
    defaultDescription: 'Performance charcoal & teal',
    defaultAccent: 'teal',
    darkOnly: true,
    preview: {
      light: {
        bg: '#101518',
        sidebar: '#151d21',
        card: '#1e282d',
        accent: '#00f19f',
      },
      dark: {
        bg: '#101518',
        sidebar: '#151d21',
        card: '#1e282d',
        accent: '#00f19f',
      },
    },
  },
  {
    id: 'ocean',
    labelKey: 'settings.appearance.presets.ocean.title',
    defaultLabel: 'Calm Ocean',
    descriptionKey: 'settings.appearance.presets.ocean.description',
    defaultDescription: 'Cool mist & deep navy',
    defaultAccent: 'blue',
    preview: {
      light: {
        bg: '#f3f7fb',
        sidebar: '#e4eef8',
        card: '#ffffff',
        accent: '#2563eb',
      },
      dark: {
        bg: '#0a1420',
        sidebar: '#0e1927',
        card: '#122132',
        accent: '#60a5fa',
      },
    },
  },
  {
    id: 'forest',
    labelKey: 'settings.appearance.presets.forest.title',
    defaultLabel: 'Sage Botanical',
    descriptionKey: 'settings.appearance.presets.forest.description',
    defaultDescription: 'Soft eucalyptus & pine',
    defaultAccent: 'emerald',
    preview: {
      light: {
        bg: '#f3f7f4',
        sidebar: '#e2ede5',
        card: '#ffffff',
        accent: '#15803d',
      },
      dark: {
        bg: '#0c1510',
        sidebar: '#101b14',
        card: '#14221a',
        accent: '#22c55e',
      },
    },
  },
];

export const WEB_THEME_ACCENT_LIST: readonly WebThemeAccentMeta[] = [
  {
    id: 'ember',
    labelKey: 'settings.appearance.accents.ember',
    defaultLabel: 'Ember',
    swatch: '#d95d39',
  },
  {
    id: 'emerald',
    labelKey: 'settings.appearance.accents.emerald',
    defaultLabel: 'Emerald',
    swatch: '#16a34a',
  },
  {
    id: 'blue',
    labelKey: 'settings.appearance.accents.blue',
    defaultLabel: 'Ocean Blue',
    swatch: '#2563eb',
  },
  {
    id: 'violet',
    labelKey: 'settings.appearance.accents.violet',
    defaultLabel: 'Violet',
    swatch: '#7c3aed',
  },
  {
    id: 'rose',
    labelKey: 'settings.appearance.accents.rose',
    defaultLabel: 'Rose',
    swatch: '#e11d48',
  },
  {
    id: 'teal',
    labelKey: 'settings.appearance.accents.teal',
    defaultLabel: 'Mint Teal',
    swatch: '#00c482',
  },
];

export function presetMeta(preset: WebThemePreset): WebThemePresetMeta {
  return (
    WEB_THEME_PRESET_LIST.find((p) => p.id === preset) ?? DEFAULT_PRESET_META
  );
}

export function resolveEffectiveThemeMode(
  mode: WebThemeMode,
  preset: WebThemePreset,
  systemPrefersDark: boolean
): 'light' | 'dark' {
  if (preset === 'carbon') return 'dark';
  if (mode === 'system') return systemPrefersDark ? 'dark' : 'light';
  return mode;
}
