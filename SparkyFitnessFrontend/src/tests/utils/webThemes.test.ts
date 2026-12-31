import {
  DEFAULT_WEB_APPEARANCE,
  WEB_THEME_ACCENTS,
  WEB_THEME_PRESETS,
  parseWebAppearance,
} from '@workspace/shared';
import {
  WEB_THEME_ACCENT_LIST,
  WEB_THEME_PRESET_LIST,
  presetMeta,
  resolveEffectiveThemeMode,
} from '@/constants/webThemes';

describe('web appearance and themes', () => {
  it('covers every shared theme preset and accent swatch', () => {
    expect(WEB_THEME_PRESET_LIST.map((p) => p.id)).toEqual([
      ...WEB_THEME_PRESETS,
    ]);
    expect(WEB_THEME_ACCENT_LIST.map((a) => a.id)).toEqual([
      ...WEB_THEME_ACCENTS,
    ]);
  });

  it('resolves dark mode automatically for WHOOP and system preferences', () => {
    expect(resolveEffectiveThemeMode('light', 'whoop', false)).toBe('dark');
    expect(resolveEffectiveThemeMode('system', 'compass', true)).toBe('dark');
    expect(resolveEffectiveThemeMode('system', 'compass', false)).toBe('light');
    expect(resolveEffectiveThemeMode('dark', 'classic', false)).toBe('dark');
    expect(resolveEffectiveThemeMode('light', 'ocean', true)).toBe('light');
  });

  it('falls back cleanly when parsing partial or unknown appearance payloads', () => {
    expect(parseWebAppearance(null)).toEqual(DEFAULT_WEB_APPEARANCE);
    expect(parseWebAppearance(['not-an-object'])).toEqual(
      DEFAULT_WEB_APPEARANCE
    );
    expect(
      parseWebAppearance({
        navLayout: 'topbar',
        themeMode: 'dark',
        themePreset: 'unknown-future-preset',
        themeAccent: 'violet',
        reducedEffects: true,
        streakBadge: 'all',
      })
    ).toEqual({
      navLayout: 'topbar',
      themeMode: 'dark',
      themePreset: DEFAULT_WEB_APPEARANCE.themePreset,
      themeAccent: 'violet',
      reducedEffects: true,
      streakBadge: 'all',
    });
    expect(
      parseWebAppearance({
        navLayout: 'sidebar',
        themeMode: 'light',
        themePreset: 'compass',
        themeAccent: 'ember',
        reducedEffects: false,
        streakBadge: 'invalid',
      }).streakBadge
    ).toBe('desktop');
  });

  it('returns metadata with both light and dark preview palettes for each preset', () => {
    expect(presetMeta('whoop').darkOnly).toBe(true);
    expect(presetMeta('compass').defaultAccent).toBe('ember');
    expect(presetMeta('forest').defaultAccent).toBe('emerald');
    for (const preset of WEB_THEME_PRESET_LIST) {
      expect(preset.preview.light.bg).toMatch(/^#/);
      expect(preset.preview.dark.bg).toMatch(/^#/);
      if (!preset.darkOnly) {
        expect(preset.preview.dark.bg).not.toBe(preset.preview.light.bg);
      }
    }
  });
});
