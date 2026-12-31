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

export const WEB_THEME_MODES = ['light', 'dark', 'system'] as const;
export type WebThemeMode = (typeof WEB_THEME_MODES)[number];

export const WEB_THEME_PRESETS = [
  'compass',
  'classic',
  'whoop',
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

export const WEB_STREAK_BADGE_MODES = ['desktop', 'all', 'off'] as const;
export type WebStreakBadgeMode = (typeof WEB_STREAK_BADGE_MODES)[number];

export const webAppearanceSchema = z.object({
  navLayout: z.enum(WEB_NAV_LAYOUTS),
  themeMode: z.enum(WEB_THEME_MODES),
  themePreset: z.enum(WEB_THEME_PRESETS),
  themeAccent: z.enum(WEB_THEME_ACCENTS),
  reducedEffects: z.boolean(),
  streakBadge: z.enum(WEB_STREAK_BADGE_MODES).default('desktop'),
});

export type WebAppearance = z.infer<typeof webAppearanceSchema>;

export const DEFAULT_WEB_APPEARANCE: WebAppearance = {
  navLayout: 'sidebar',
  themeMode: 'system',
  themePreset: 'compass',
  themeAccent: 'ember',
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
  const themeMode = raw['themeMode'];
  const themePreset = raw['themePreset'];
  const themeAccent = raw['themeAccent'];
  const reducedEffects = raw['reducedEffects'];
  const streakBadge = raw['streakBadge'];
  return {
    navLayout: isMember(WEB_NAV_LAYOUTS, navLayout)
      ? navLayout
      : fallback.navLayout,
    themeMode: isMember(WEB_THEME_MODES, themeMode)
      ? themeMode
      : fallback.themeMode,
    themePreset: isMember(WEB_THEME_PRESETS, themePreset)
      ? themePreset
      : fallback.themePreset,
    themeAccent: isMember(WEB_THEME_ACCENTS, themeAccent)
      ? themeAccent
      : fallback.themeAccent,
    reducedEffects:
      typeof reducedEffects === 'boolean'
        ? reducedEffects
        : fallback.reducedEffects,
    streakBadge: isMember(WEB_STREAK_BADGE_MODES, streakBadge)
      ? streakBadge
      : fallback.streakBadge,
  };
}
