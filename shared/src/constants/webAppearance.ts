import { z } from 'zod';

/**
 * Per-user web navigation and theme customization stored as a
 * `user_dashboard_layouts` row under WEB_APPEARANCE_PAGE_KEY (`layout` holds
 * the object below; `hidden` is always `[]`). Web-only: mobile keeps its own
 * device appearance settings.
 */
export const WEB_APPEARANCE_PAGE_KEY = 'web-appearance';

export const WEB_NAV_LAYOUTS = ['sidebar', 'collapsed', 'topbar'] as const;
export type WebNavLayout = (typeof WEB_NAV_LAYOUTS)[number];

export const WEB_MOBILE_NAV_STYLES = ['floating', 'classic', 'drawer'] as const;
export type WebMobileNavStyle = (typeof WEB_MOBILE_NAV_STYLES)[number];

export const WEB_THEME_MODES = ['light', 'dark', 'system'] as const;
export type WebThemeMode = (typeof WEB_THEME_MODES)[number];

export const WEB_THEME_PRESETS = [
  'compass',
  'classic',
  'carbon',
  'ocean',
  'forest',
] as const;
export type WebThemePreset = (typeof WEB_THEME_PRESETS)[number];

export const WEB_THEME_ACCENTS = [
  'ember',
  'emerald',
  'blue',
  'violet',
  'rose',
  'teal',
] as const;
export type WebThemeAccent = (typeof WEB_THEME_ACCENTS)[number];

export const WEB_BACKGROUND_STYLES = ['ambient', 'solid', 'gradient'] as const;
export type WebBackgroundStyle = (typeof WEB_BACKGROUND_STYLES)[number];

export const WEB_CUSTOM_ACCENT_HEX_REGEX = /^#[0-9a-f]{6}$/;

export function normalizeCustomAccentHex(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim().toLowerCase();
  const withHash = trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
  if (/^#[0-9a-f]{3}$/.test(withHash)) {
    const r = withHash[1];
    const g = withHash[2];
    const b = withHash[3];
    return `#${r}${r}${g}${g}${b}${b}`;
  }
  return WEB_CUSTOM_ACCENT_HEX_REGEX.test(withHash) ? withHash : null;
}

export const WEB_STREAK_BADGE_MODES = ['desktop', 'all', 'off'] as const;
export type WebStreakBadgeMode = (typeof WEB_STREAK_BADGE_MODES)[number];

export const webAppearanceSchema = z.object({
  navLayout: z.enum(WEB_NAV_LAYOUTS),
  mobileNavStyle: z.enum(WEB_MOBILE_NAV_STYLES).default('floating'),
  mobileFloatingSparky: z.boolean().default(true),
  themeMode: z.enum(WEB_THEME_MODES),
  themePreset: z.enum(WEB_THEME_PRESETS),
  themeAccent: z.enum(WEB_THEME_ACCENTS),
  customAccentColor: z
    .string()
    .regex(WEB_CUSTOM_ACCENT_HEX_REGEX)
    .nullable()
    .default(null),
  backgroundStyle: z.enum(WEB_BACKGROUND_STYLES).default('ambient'),
  reducedEffects: z.boolean(),
  streakBadge: z.enum(WEB_STREAK_BADGE_MODES).default('desktop'),
});

export type WebAppearance = z.infer<typeof webAppearanceSchema>;

export const DEFAULT_WEB_APPEARANCE: WebAppearance = {
  navLayout: 'sidebar',
  mobileNavStyle: 'floating',
  mobileFloatingSparky: true,
  themeMode: 'system',
  themePreset: 'compass',
  themeAccent: 'ember',
  customAccentColor: null,
  backgroundStyle: 'ambient',
  reducedEffects: false,
  streakBadge: 'desktop',
};

const isMember = <T extends string>(
  list: readonly T[],
  value: unknown
): value is T =>
  typeof value === 'string' && (list as readonly string[]).includes(value);

/**
 * Safely reads a stored appearance payload, falling back field-by-field to
 * defaults so an older or newer client's unknown values never break rendering.
 */
export function parseWebAppearance(
  value: unknown,
  fallback: WebAppearance = DEFAULT_WEB_APPEARANCE
): WebAppearance {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return { ...fallback };
  }
  const raw = value as Record<string, unknown>;
  const navLayout = raw['navLayout'];
  const mobileNavStyle = raw['mobileNavStyle'];
  const mobileFloatingSparky = raw['mobileFloatingSparky'];
  const themeMode = raw['themeMode'];
  const themePreset = raw['themePreset'];
  const themeAccent = raw['themeAccent'];
  const customAccentColor = raw['customAccentColor'];
  const backgroundStyle = raw['backgroundStyle'];
  const reducedEffects = raw['reducedEffects'];
  const streakBadge = raw['streakBadge'];
  const rawPreset = themePreset === 'whoop' ? 'carbon' : themePreset;
  const parsedCustomHex =
    customAccentColor === null
      ? null
      : (normalizeCustomAccentHex(customAccentColor) ??
        fallback.customAccentColor);
  return {
    navLayout: isMember(WEB_NAV_LAYOUTS, navLayout)
      ? navLayout
      : fallback.navLayout,
    mobileNavStyle: isMember(WEB_MOBILE_NAV_STYLES, mobileNavStyle)
      ? mobileNavStyle
      : fallback.mobileNavStyle,
    mobileFloatingSparky:
      typeof mobileFloatingSparky === 'boolean'
        ? mobileFloatingSparky
        : fallback.mobileFloatingSparky,
    themeMode: isMember(WEB_THEME_MODES, themeMode)
      ? themeMode
      : fallback.themeMode,
    themePreset: isMember(WEB_THEME_PRESETS, rawPreset)
      ? rawPreset
      : fallback.themePreset,
    themeAccent: isMember(WEB_THEME_ACCENTS, themeAccent)
      ? themeAccent
      : fallback.themeAccent,
    customAccentColor: parsedCustomHex,
    backgroundStyle: isMember(WEB_BACKGROUND_STYLES, backgroundStyle)
      ? backgroundStyle
      : fallback.backgroundStyle,
    reducedEffects:
      typeof reducedEffects === 'boolean'
        ? reducedEffects
        : fallback.reducedEffects,
    streakBadge: isMember(WEB_STREAK_BADGE_MODES, streakBadge)
      ? streakBadge
      : fallback.streakBadge,
  };
}
