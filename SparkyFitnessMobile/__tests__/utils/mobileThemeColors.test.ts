import AsyncStorage from '@react-native-async-storage/async-storage';
import { Uniwind } from 'uniwind';
import {
  MOBILE_THEME_ACCENTS,
  MOBILE_THEME_ACCENT_LIST,
  MOBILE_THEME_PRESETS,
  MOBILE_THEME_PRESET_LIST,
  buildMobileThemeVariables,
  mobilePresetMeta,
} from '../../src/constants/mobileThemes';
import {
  DEFAULT_MOBILE_APPEARANCE,
  initializeTheme,
  parseMobileAppearance,
  resetThemeAppearance,
  setCustomAccentColor,
  setFloatingSparkyButton,
  setNavigationStyle,
  setShowStreakInDrawer,
  setThemeAccent,
  setThemePreference,
  setThemePreset,
} from '../../src/services/themeService';
import { computeMobileAccentVars } from '../../src/utils/mobileThemeColors';

describe('mobile themes and custom accent colors', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await AsyncStorage.clear();
    await resetThemeAppearance();
    jest.clearAllMocks();
  });

  it('covers every shared theme preset and accent swatch', () => {
    expect(MOBILE_THEME_PRESET_LIST.map((p) => p.id)).toEqual([
      ...MOBILE_THEME_PRESETS,
    ]);
    expect(MOBILE_THEME_ACCENT_LIST.map((a) => a.id)).toEqual([
      ...MOBILE_THEME_ACCENTS,
    ]);
  });

  it('guarantees WCAG AA >= 4.5:1 button label contrast across light, dark, and AMOLED extremes', () => {
    for (const hex of [
      '#facc15',
      '#0f172a',
      '#ffffff',
      '#000000',
      '#2563eb',
      '#d95d39',
      '#00f19f',
      '#c026d3',
    ]) {
      for (const mode of ['light', 'dark', 'amoled'] as const) {
        const result = computeMobileAccentVars(hex, mode);
        expect(result).not.toBeNull();
        expect(result?.contrastRatio).toBeGreaterThanOrEqual(4.5);
        expect(result?.vars['--color-accent-fill']).toMatch(/^hsl\(/);
        expect(result?.vars['--color-on-accent']).toMatch(/^hsl\(/);
      }
    }
    expect(computeMobileAccentVars('not-a-hex', 'light')).toBeNull();
  });

  it('keeps pure black background in AMOLED mode across every preset', () => {
    for (const preset of MOBILE_THEME_PRESETS) {
      const vars = buildMobileThemeVariables({
        preset,
        accent: mobilePresetMeta(preset).defaultAccent,
        customAccentColor: null,
      });
      expect(vars.amoled['--color-background']).toBe('hsl(0, 0%, 0%)');
    }
  });

  it('parses partial/unknown payloads safely and migrates legacy whoop preset to carbon', () => {
    expect(parseMobileAppearance(null)).toEqual(DEFAULT_MOBILE_APPEARANCE);
    expect(
      parseMobileAppearance({
        mode: 'Dark',
        preset: 'whoop',
        accent: 'teal',
        customAccentColor: '#AABBCC',
        navigationStyle: 'drawer',
        showStreakInDrawer: true,
      })
    ).toEqual({
      mode: 'Dark',
      preset: 'carbon',
      accent: 'teal',
      customAccentColor: '#aabbcc',
      navigationStyle: 'floating',
      showStreakInDrawer: true,
      floatingSparkyButton: true,
    });
    expect(
      parseMobileAppearance({
        schemaVersion: 2,
        mode: 'Dark',
        preset: 'carbon',
        accent: 'teal',
        customAccentColor: null,
        navigationStyle: 'drawer',
        showStreakInDrawer: false,
        floatingSparkyButton: false,
      })
    ).toEqual({
      mode: 'Dark',
      preset: 'carbon',
      accent: 'teal',
      customAccentColor: null,
      navigationStyle: 'drawer',
      showStreakInDrawer: false,
      floatingSparkyButton: false,
    });
    expect(
      parseMobileAppearance({
        mode: 'Invalid',
        preset: 'neon',
        accent: 'rainbow',
        customAccentColor: 'red',
        navigationStyle: 'unknown',
        showStreakInDrawer: 'yes',
      })
    ).toEqual(DEFAULT_MOBILE_APPEARANCE);
  });

  it('updates Uniwind CSS variables and switches dark-only Carbon Dark cleanly', async () => {
    await setThemePreset('carbon');
    expect(Uniwind.updateCSSVariables).toHaveBeenCalledWith(
      'dark',
      expect.objectContaining({
        '--color-background': 'hsl(195, 26%, 8%)',
      })
    );
    expect(Uniwind.setTheme).toHaveBeenCalledWith('dark');

    // Switching to Light while on dark-only Carbon moves to Warm Compass
    jest.clearAllMocks();
    await setThemePreference('Light');
    expect(Uniwind.setTheme).toHaveBeenCalledWith('light');
    expect(Uniwind.updateCSSVariables).toHaveBeenCalledWith(
      'light',
      expect.objectContaining({
        '--color-background': 'hsl(36, 33%, 96%)',
      })
    );

    // Setting a custom accent applies it and choosing a curated swatch clears custom
    jest.clearAllMocks();
    await setCustomAccentColor('#c026d3');
    expect(Uniwind.updateCSSVariables).toHaveBeenCalledTimes(3);

    jest.clearAllMocks();
    await setThemeAccent('emerald');
    expect(Uniwind.updateCSSVariables).toHaveBeenCalledTimes(3);

    // Persisted appearance reloads on initializeTheme
    jest.clearAllMocks();
    await setNavigationStyle('floating');
    await setShowStreakInDrawer(true);
    await setFloatingSparkyButton(false);
    jest.clearAllMocks();
    await initializeTheme();
    expect(Uniwind.updateCSSVariables).toHaveBeenCalledTimes(3);
  });
});
