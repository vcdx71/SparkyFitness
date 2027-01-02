import type React from 'react';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  normalizeCustomAccentHex,
  type WebAppearance,
  type WebBackgroundStyle,
  type WebMobileNavStyle,
  type WebNavLayout,
  type WebStreakBadgeMode,
  type WebThemeAccent,
  type WebThemeMode,
  type WebThemePreset,
} from '@workspace/shared';
import { presetMeta, resolveEffectiveThemeMode } from '@/constants/webThemes';
import {
  useWebAppearanceSync,
  writeCachedAppearance,
} from '@/hooks/Settings/useWebAppearance';
import { useAuth } from '@/hooks/useAuth';
import { computeCustomAccentTokens } from '@/utils/customThemeColor';
import { info } from '@/utils/logging';
import { usePreferences } from './PreferencesContext';

type ThemeSetting = 'light' | 'dark' | 'carbon' | 'system';
type ResolvedTheme = 'light' | 'dark';

interface ThemeContextType {
  theme: ThemeSetting;
  resolvedTheme: ResolvedTheme;
  setTheme: (theme: ThemeSetting) => void;
  toggleTheme: () => void;
  appearance: WebAppearance;
  updateAppearance: (
    patch: Partial<WebAppearance>,
    options?: { debounceMs?: number }
  ) => void;
  resetAppearance: () => void;
  setNavLayout: (navLayout: WebNavLayout) => void;
  setMobileNavStyle: (mobileNavStyle: WebMobileNavStyle) => void;
  setMobileFloatingSparky: (mobileFloatingSparky: boolean) => void;
  setThemeMode: (mode: WebThemeMode) => void;
  setThemePreset: (preset: WebThemePreset) => void;
  setThemeAccent: (accent: WebThemeAccent) => void;
  setCustomAccentColor: (
    hex: string | null,
    options?: { debounceMs?: number }
  ) => void;
  setBackgroundStyle: (style: WebBackgroundStyle) => void;
  setReducedEffects: (reduced: boolean) => void;
  setStreakBadge: (mode: WebStreakBadgeMode) => void;
  isSavingAppearance: boolean;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

const getSystemPrefersDark = (): boolean => {
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  return false;
};

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { user } = useAuth();
  const { loggingLevel } = usePreferences();
  const userId = user?.id ?? null;

  const {
    appearance,
    appearanceRef,
    updateAppearance,
    resetAppearance,
    isSavingAppearance,
  } = useWebAppearanceSync(userId);
  const [systemPrefersDark, setSystemPrefersDark] =
    useState<boolean>(getSystemPrefersDark);

  // Listen for OS light/dark changes
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (e: MediaQueryListEvent) => {
      setSystemPrefersDark(e.matches);
    };
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  const resolvedTheme: ResolvedTheme = useMemo(
    () =>
      resolveEffectiveThemeMode(
        appearance.themeMode,
        appearance.themePreset,
        systemPrefersDark
      ),
    [appearance.themeMode, appearance.themePreset, systemPrefersDark]
  );

  // Legacy theme string for existing callers/tests compatibility
  const theme: ThemeSetting =
    appearance.themePreset === 'carbon' ? 'carbon' : appearance.themeMode;

  // Apply semantic DOM attributes & dark class
  useEffect(() => {
    const root = document.documentElement;
    info(
      loggingLevel,
      'ThemeProvider: Applying web appearance:',
      appearance,
      'resolved:',
      resolvedTheme
    );

    if (resolvedTheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }

    root.setAttribute('data-theme-preset', appearance.themePreset);
    root.setAttribute('data-theme-bg', appearance.backgroundStyle);
    root.setAttribute(
      'data-theme-motion',
      appearance.reducedEffects ? 'minimal' : 'rich'
    );

    const customTokens = appearance.customAccentColor
      ? computeCustomAccentTokens(appearance.customAccentColor, resolvedTheme)
      : null;

    if (customTokens) {
      root.setAttribute('data-theme-accent', 'custom');
      root.style.setProperty('--primary', customTokens.primary);
      root.style.setProperty(
        '--primary-foreground',
        customTokens.primaryForeground
      );
      root.style.setProperty('--ring', customTokens.ring);
      root.style.setProperty('--sidebar-ring', customTokens.sidebarRing);
    } else {
      root.setAttribute('data-theme-accent', appearance.themeAccent);
      root.style.removeProperty('--primary');
      root.style.removeProperty('--primary-foreground');
      root.style.removeProperty('--ring');
      root.style.removeProperty('--sidebar-ring');
    }

    root.style.colorScheme = resolvedTheme;

    writeCachedAppearance(userId, appearance);
  }, [appearance, resolvedTheme, userId, loggingLevel]);

  // Scoped rAF-throttled subtle card hover spotlight (mouse only, disabled
  // when reducedEffects or OS prefers-reduced-motion is enabled).
  useEffect(() => {
    if (appearance.reducedEffects) return;
    if (
      typeof window === 'undefined' ||
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    let rafId = 0;
    let pendingTarget: HTMLElement | null = null;
    let pendingX = 0;
    let pendingY = 0;

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const card =
        e.target instanceof Element
          ? (e.target.closest('.sf-card') as HTMLElement | null)
          : null;
      if (!card) return;
      pendingTarget = card;
      pendingX = e.clientX;
      pendingY = e.clientY;
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        if (!pendingTarget) return;
        const rect = pendingTarget.getBoundingClientRect();
        pendingTarget.style.setProperty('--mx', `${pendingX - rect.left}px`);
        pendingTarget.style.setProperty('--my', `${pendingY - rect.top}px`);
      });
    };

    document.addEventListener('pointermove', handlePointerMove, {
      passive: true,
    });
    return () => {
      document.removeEventListener('pointermove', handlePointerMove);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [appearance.reducedEffects]);

  const setNavLayout = useCallback(
    (navLayout: WebNavLayout) => updateAppearance({ navLayout }),
    [updateAppearance]
  );

  const setMobileNavStyle = useCallback(
    (mobileNavStyle: WebMobileNavStyle) => updateAppearance({ mobileNavStyle }),
    [updateAppearance]
  );

  const setMobileFloatingSparky = useCallback(
    (mobileFloatingSparky: boolean) =>
      updateAppearance({ mobileFloatingSparky }),
    [updateAppearance]
  );

  const previousDarkPresetRef = useRef<WebThemePreset | null>(null);

  const setThemeMode = useCallback(
    (themeMode: WebThemeMode) => {
      const current = appearanceRef.current;
      // Switching to light or system mode while on dark-only Carbon moves to Warm Compass,
      // remembering Carbon so toggling back to dark restores it cleanly.
      if (themeMode !== 'dark' && current.themePreset === 'carbon') {
        previousDarkPresetRef.current = 'carbon';
        updateAppearance({ themeMode, themePreset: 'compass' });
        return;
      }
      if (
        themeMode === 'dark' &&
        previousDarkPresetRef.current === 'carbon' &&
        current.themePreset === 'compass'
      ) {
        previousDarkPresetRef.current = null;
        updateAppearance({ themeMode: 'dark', themePreset: 'carbon' });
        return;
      }
      updateAppearance({ themeMode });
    },
    [appearanceRef, updateAppearance]
  );

  const setThemePreset = useCallback(
    (themePreset: WebThemePreset) => {
      previousDarkPresetRef.current = null;
      const meta = presetMeta(themePreset);
      const patch: Partial<WebAppearance> = {
        themePreset,
        themeAccent: meta.defaultAccent,
        customAccentColor: null,
      };
      if (meta.darkOnly) {
        patch.themeMode = 'dark';
      }
      updateAppearance(patch);
    },
    [updateAppearance]
  );

  const setThemeAccent = useCallback(
    (themeAccent: WebThemeAccent) =>
      updateAppearance({ themeAccent, customAccentColor: null }),
    [updateAppearance]
  );

  const setCustomAccentColor = useCallback(
    (hex: string | null, options?: { debounceMs?: number }) => {
      if (hex === null) {
        updateAppearance({ customAccentColor: null }, options);
        return;
      }
      const normalized = normalizeCustomAccentHex(hex);
      if (!normalized) return;
      updateAppearance({ customAccentColor: normalized }, options);
    },
    [updateAppearance]
  );

  const setBackgroundStyle = useCallback(
    (backgroundStyle: WebBackgroundStyle) =>
      updateAppearance({ backgroundStyle }),
    [updateAppearance]
  );

  const setReducedEffects = useCallback(
    (reducedEffects: boolean) => updateAppearance({ reducedEffects }),
    [updateAppearance]
  );

  const setStreakBadge = useCallback(
    (streakBadge: WebStreakBadgeMode) => updateAppearance({ streakBadge }),
    [updateAppearance]
  );

  const setTheme = useCallback(
    (newTheme: ThemeSetting) => {
      if (newTheme === 'carbon') {
        setThemePreset('carbon');
      } else {
        setThemeMode(newTheme);
      }
    },
    [setThemeMode, setThemePreset]
  );

  const toggleTheme = useCallback(() => {
    const nextMode: WebThemeMode = resolvedTheme === 'dark' ? 'light' : 'dark';
    setThemeMode(nextMode);
  }, [resolvedTheme, setThemeMode]);

  const contextValue = useMemo<ThemeContextType>(
    () => ({
      theme,
      resolvedTheme,
      setTheme,
      toggleTheme,
      appearance,
      updateAppearance,
      resetAppearance,
      setNavLayout,
      setMobileNavStyle,
      setMobileFloatingSparky,
      setThemeMode,
      setThemePreset,
      setThemeAccent,
      setCustomAccentColor,
      setBackgroundStyle,
      setReducedEffects,
      setStreakBadge,
      isSavingAppearance,
    }),
    [
      theme,
      resolvedTheme,
      setTheme,
      toggleTheme,
      appearance,
      updateAppearance,
      resetAppearance,
      setNavLayout,
      setMobileNavStyle,
      setMobileFloatingSparky,
      setThemeMode,
      setThemePreset,
      setThemeAccent,
      setCustomAccentColor,
      setBackgroundStyle,
      setReducedEffects,
      setStreakBadge,
      isSavingAppearance,
    ]
  );

  return (
    <ThemeContext.Provider value={contextValue}>
      {children}
    </ThemeContext.Provider>
  );
};
