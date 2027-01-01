import {
  DEFAULT_WEB_APPEARANCE,
  WEB_THEME_ACCENTS,
  WEB_THEME_PRESETS,
  normalizeCustomAccentHex,
  parseWebAppearance,
} from '@workspace/shared';
import {
  WEB_THEME_ACCENT_LIST,
  WEB_THEME_PRESET_LIST,
  presetMeta,
  resolveEffectiveThemeMode,
} from '@/constants/webThemes';
import { computeCustomAccentTokens } from '@/utils/customThemeColor';

describe('web appearance and themes', () => {
  it('covers every shared theme preset and accent swatch', () => {
    expect(WEB_THEME_PRESET_LIST.map((p) => p.id)).toEqual([
      ...WEB_THEME_PRESETS,
    ]);
    expect(WEB_THEME_ACCENT_LIST.map((a) => a.id)).toEqual([
      ...WEB_THEME_ACCENTS,
    ]);
  });

  it('resolves dark mode automatically for Carbon Dark and system preferences', () => {
    expect(resolveEffectiveThemeMode('light', 'carbon', false)).toBe('dark');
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
        mobileNavStyle: 'classic',
        mobileFloatingSparky: false,
        themeMode: 'dark',
        themePreset: 'unknown-future-preset',
        themeAccent: 'violet',
        customAccentColor: '#AABBCC',
        backgroundStyle: 'gradient',
        reducedEffects: true,
        streakBadge: 'all',
      })
    ).toEqual({
      navLayout: 'topbar',
      mobileNavStyle: 'classic',
      mobileFloatingSparky: false,
      themeMode: 'dark',
      themePreset: DEFAULT_WEB_APPEARANCE.themePreset,
      themeAccent: 'violet',
      customAccentColor: '#aabbcc',
      backgroundStyle: 'gradient',
      reducedEffects: true,
      streakBadge: 'all',
    });
    const sanitized = parseWebAppearance({
      navLayout: 'sidebar',
      mobileNavStyle: 'invalid-style',
      mobileFloatingSparky: 'nope',
      themeMode: 'light',
      themePreset: 'compass',
      themeAccent: 'ember',
      customAccentColor: 'not-a-color',
      backgroundStyle: 'wallpaper',
      reducedEffects: false,
      streakBadge: 'invalid',
    });
    expect(sanitized.mobileNavStyle).toBe('floating');
    expect(sanitized.mobileFloatingSparky).toBe(true);
    expect(sanitized.customAccentColor).toBeNull();
    expect(sanitized.backgroundStyle).toBe('ambient');
    expect(sanitized.streakBadge).toBe('desktop');
    // Legacy saved preset migrates seamlessly to carbon
    expect(parseWebAppearance({ themePreset: 'whoop' }).themePreset).toBe(
      'carbon'
    );
  });

  it('normalizes valid hex strings and rejects invalid custom accent values', () => {
    expect(normalizeCustomAccentHex('#F0A')).toBe('#ff00aa');
    expect(normalizeCustomAccentHex('2563EB')).toBe('#2563eb');
    expect(normalizeCustomAccentHex(' #d95d39 ')).toBe('#d95d39');
    expect(normalizeCustomAccentHex('red')).toBeNull();
    expect(normalizeCustomAccentHex('#12345')).toBeNull();
    expect(normalizeCustomAccentHex('url(javascript:alert(1))')).toBeNull();
  });

  it('computes WCAG-readable custom accent tokens for light and dark extremes', () => {
    const brightYellowLight = computeCustomAccentTokens('#facc15', 'light');
    expect(brightYellowLight).not.toBeNull();
    expect(brightYellowLight?.primaryForeground).toBe('222 47% 9%');
    expect(brightYellowLight?.contrastRatio).toBeGreaterThanOrEqual(4.5);

    const deepNavyDark = computeCustomAccentTokens('#0f172a', 'dark');
    expect(deepNavyDark).not.toBeNull();
    expect(deepNavyDark?.contrastRatio).toBeGreaterThanOrEqual(4.5);
    // Lightness should be lifted in dark mode so it remains visible on dark cards
    const darkLightness = Number.parseInt(
      deepNavyDark?.primary.split(' ')[2] ?? '0',
      10
    );
    expect(darkLightness).toBeGreaterThanOrEqual(56);

    const pureWhiteLight = computeCustomAccentTokens('#ffffff', 'light');
    expect(pureWhiteLight).not.toBeNull();
    const lightLightness = Number.parseInt(
      pureWhiteLight?.primary.split(' ')[2] ?? '100',
      10
    );
    expect(lightLightness).toBeLessThanOrEqual(58);

    expect(computeCustomAccentTokens('invalid', 'light')).toBeNull();
  });

  it('returns metadata with both light and dark preview palettes for each preset', () => {
    expect(presetMeta('carbon').darkOnly).toBe(true);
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
