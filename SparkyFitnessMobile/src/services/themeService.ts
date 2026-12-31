import { useSyncExternalStore } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Uniwind } from 'uniwind';
import { normalizeCustomAccentHex } from '@workspace/shared';
import {
  MOBILE_THEME_ACCENTS,
  MOBILE_THEME_PRESETS,
  buildMobileThemeVariables,
  mobilePresetMeta,
  type MobileThemeAccent,
  type MobileThemePreset,
} from '../constants/mobileThemes';
import { getErrorMessage } from '../utils/errors';
import { addLog } from './LogService';

const THEME_KEY = '@HealthConnect:appTheme';
const APPEARANCE_KEY = '@HealthConnect:appAppearance';
const APPEARANCE_SCHEMA_VERSION = 2;

export type ThemePreference = 'System' | 'Light' | 'Dark' | 'Amoled';
export type MobileNavigationStyle = 'drawer' | 'floating' | 'classic';

export const MOBILE_NAVIGATION_STYLES: readonly MobileNavigationStyle[] = [
  'drawer',
  'floating',
  'classic',
];

export interface MobileThemeAppearance {
  mode: ThemePreference;
  preset: MobileThemePreset;
  accent: MobileThemeAccent;
  customAccentColor: string | null;
  navigationStyle: MobileNavigationStyle;
  showStreakInDrawer: boolean;
  floatingSparkyButton: boolean;
}

export const DEFAULT_MOBILE_APPEARANCE: MobileThemeAppearance = {
  mode: 'System',
  preset: 'compass',
  accent: 'ember',
  customAccentColor: null,
  navigationStyle: 'floating',
  showStreakInDrawer: false,
  floatingSparkyButton: true,
};

const VALID_MODES: readonly ThemePreference[] = [
  'System',
  'Light',
  'Dark',
  'Amoled',
];

let currentAppearance: MobileThemeAppearance = { ...DEFAULT_MOBILE_APPEARANCE };
const listeners = new Set<() => void>();

function emitAppearanceChange(): void {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): MobileThemeAppearance {
  return currentAppearance;
}

function isMember<T extends string>(
  list: readonly T[],
  value: unknown
): value is T {
  return (
    typeof value === 'string' && (list as readonly string[]).includes(value)
  );
}

export function parseMobileAppearance(
  raw: unknown,
  fallback: MobileThemeAppearance = DEFAULT_MOBILE_APPEARANCE
): MobileThemeAppearance {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return { ...fallback };
  }
  const obj = raw as Record<string, unknown>;
  const mode = isMember(VALID_MODES, obj.mode) ? obj.mode : fallback.mode;
  const rawPreset = obj.preset === 'whoop' ? 'carbon' : obj.preset;
  const preset = isMember(MOBILE_THEME_PRESETS, rawPreset)
    ? rawPreset
    : fallback.preset;
  const accent = isMember(MOBILE_THEME_ACCENTS, obj.accent)
    ? obj.accent
    : fallback.accent;
  const customAccentColor =
    obj.customAccentColor === null
      ? null
      : (normalizeCustomAccentHex(obj.customAccentColor) ??
        fallback.customAccentColor);
  const rawNavStyle =
    obj.schemaVersion === APPEARANCE_SCHEMA_VERSION
      ? obj.navigationStyle
      : obj.navigationStyle === 'drawer'
        ? 'floating'
        : obj.navigationStyle;
  const navigationStyle = isMember(MOBILE_NAVIGATION_STYLES, rawNavStyle)
    ? rawNavStyle
    : fallback.navigationStyle;
  const showStreakInDrawer =
    typeof obj.showStreakInDrawer === 'boolean'
      ? obj.showStreakInDrawer
      : fallback.showStreakInDrawer;
  const floatingSparkyButton =
    typeof obj.floatingSparkyButton === 'boolean'
      ? obj.floatingSparkyButton
      : fallback.floatingSparkyButton;
  return {
    mode,
    preset,
    accent,
    customAccentColor,
    navigationStyle,
    showStreakInDrawer,
    floatingSparkyButton,
  };
}

/**
 * Convert user-facing theme preference + preset to Uniwind theme string.
 * Dark-only presets (Carbon Dark) stay in dark mode unless AMOLED is active.
 */
function toUniwindTheme(
  appearance: MobileThemeAppearance
): 'system' | 'light' | 'dark' | 'amoled' {
  if (appearance.mode === 'Amoled') return 'amoled';
  if (mobilePresetMeta(appearance.preset).darkOnly) return 'dark';
  return appearance.mode === 'System'
    ? 'system'
    : (appearance.mode.toLowerCase() as 'light' | 'dark');
}

function applyAppearanceToUniwind(appearance: MobileThemeAppearance): void {
  const varsByMode = buildMobileThemeVariables({
    preset: appearance.preset,
    accent: appearance.accent,
    customAccentColor: appearance.customAccentColor,
  });
  if (typeof Uniwind.updateCSSVariables === 'function') {
    Uniwind.updateCSSVariables('light', varsByMode.light);
    Uniwind.updateCSSVariables('dark', varsByMode.dark);
    Uniwind.updateCSSVariables('amoled', varsByMode.amoled);
  }
  Uniwind.setTheme(toUniwindTheme(appearance));
}

async function persistAppearance(next: MobileThemeAppearance): Promise<void> {
  currentAppearance = next;
  applyAppearanceToUniwind(next);
  emitAppearanceChange();
  try {
    await Promise.all([
      AsyncStorage.setItem(
        APPEARANCE_KEY,
        JSON.stringify({ ...next, schemaVersion: APPEARANCE_SCHEMA_VERSION })
      ),
      AsyncStorage.setItem(THEME_KEY, next.mode),
    ]);
  } catch (error) {
    addLog(
      `Failed to save theme preference: ${getErrorMessage(error)}`,
      'ERROR'
    );
  }
}

/**
 * Load saved appearance preference and apply it via Uniwind.
 * Call this once on app startup.
 */
export async function initializeTheme(): Promise<void> {
  try {
    const [savedAppearance, savedLegacyTheme] = await Promise.all([
      AsyncStorage.getItem(APPEARANCE_KEY),
      AsyncStorage.getItem(THEME_KEY),
    ]);
    let next: MobileThemeAppearance;
    if (savedAppearance) {
      next = parseMobileAppearance(JSON.parse(savedAppearance));
    } else if (isMember(VALID_MODES, savedLegacyTheme)) {
      next = { ...DEFAULT_MOBILE_APPEARANCE, mode: savedLegacyTheme };
    } else {
      next = { ...DEFAULT_MOBILE_APPEARANCE };
    }
    currentAppearance = next;
    applyAppearanceToUniwind(next);
    emitAppearanceChange();
  } catch (error) {
    addLog(
      `Failed to load theme preference: ${getErrorMessage(error)}`,
      'ERROR'
    );
    currentAppearance = { ...DEFAULT_MOBILE_APPEARANCE };
    applyAppearanceToUniwind(currentAppearance);
    emitAppearanceChange();
  }
}

/**
 * Set color mode (System/Light/Dark/Amoled). Switching to Light or System while
 * on dark-only Carbon Dark moves back to Warm Compass.
 */
export async function setThemePreference(
  preference: ThemePreference
): Promise<void> {
  const meta = mobilePresetMeta(currentAppearance.preset);
  const nextPreset =
    meta.darkOnly && (preference === 'Light' || preference === 'System')
      ? 'compass'
      : currentAppearance.preset;
  await persistAppearance({
    ...currentAppearance,
    mode: preference,
    preset: nextPreset,
  });
}

export async function setThemePreset(preset: MobileThemePreset): Promise<void> {
  const meta = mobilePresetMeta(preset);
  const nextMode: ThemePreference =
    meta.darkOnly &&
    currentAppearance.mode !== 'Dark' &&
    currentAppearance.mode !== 'Amoled'
      ? 'Dark'
      : currentAppearance.mode;
  await persistAppearance({
    ...currentAppearance,
    mode: nextMode,
    preset,
    accent: meta.defaultAccent,
    customAccentColor: null,
  });
}

export async function setThemeAccent(accent: MobileThemeAccent): Promise<void> {
  await persistAppearance({
    ...currentAppearance,
    accent,
    customAccentColor: null,
  });
}

export async function setCustomAccentColor(hex: string | null): Promise<void> {
  if (hex === null) {
    await persistAppearance({
      ...currentAppearance,
      customAccentColor: null,
    });
    return;
  }
  const normalized = normalizeCustomAccentHex(hex);
  if (!normalized) return;
  await persistAppearance({
    ...currentAppearance,
    customAccentColor: normalized,
  });
}

export async function setNavigationStyle(
  navigationStyle: MobileNavigationStyle
): Promise<void> {
  await persistAppearance({
    ...currentAppearance,
    navigationStyle,
  });
}

export async function setShowStreakInDrawer(
  showStreakInDrawer: boolean
): Promise<void> {
  await persistAppearance({
    ...currentAppearance,
    showStreakInDrawer,
  });
}

export async function setFloatingSparkyButton(
  floatingSparkyButton: boolean
): Promise<void> {
  await persistAppearance({
    ...currentAppearance,
    floatingSparkyButton,
  });
}

export async function resetThemeAppearance(): Promise<void> {
  await persistAppearance({ ...DEFAULT_MOBILE_APPEARANCE });
}

export function useThemeAppearance(): MobileThemeAppearance {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
