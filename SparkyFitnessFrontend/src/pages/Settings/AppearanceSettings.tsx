import { useTranslation } from 'react-i18next';
import {
  Check,
  EyeOff,
  Flame,
  Monitor,
  Moon,
  Palette,
  PanelLeft,
  PanelLeftClose,
  PanelTop,
  RotateCcw,
  Sun,
} from 'lucide-react';
import type {
  WebNavLayout,
  WebStreakBadgeMode,
  WebThemeMode,
} from '@workspace/shared';
import { AccordionContent, AccordionTrigger } from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useActiveUser } from '@/contexts/ActiveUserContext';
import { useTheme } from '@/contexts/ThemeContext';
import {
  WEB_THEME_ACCENT_LIST,
  WEB_THEME_PRESET_LIST,
} from '@/constants/webThemes';
import { cn } from '@/lib/utils';

export const AppearanceSettings = () => {
  const { t } = useTranslation();
  const { isActingOnBehalf } = useActiveUser();
  const {
    appearance,
    resolvedTheme,
    setThemeMode,
    setThemePreset,
    setThemeAccent,
    setNavLayout,
    setReducedEffects,
    setStreakBadge,
    resetAppearance,
  } = useTheme();

  const modes: { id: WebThemeMode; label: string; icon: typeof Sun }[] = [
    {
      id: 'light',
      label: t('settings.appearance.modes.light', 'Light'),
      icon: Sun,
    },
    {
      id: 'dark',
      label: t('settings.appearance.modes.dark', 'Dark'),
      icon: Moon,
    },
    {
      id: 'system',
      label: t('settings.appearance.modes.system', 'System'),
      icon: Monitor,
    },
  ];

  const streakModes: {
    id: WebStreakBadgeMode;
    label: string;
    icon: typeof Flame;
  }[] = [
    {
      id: 'desktop',
      label: t('settings.appearance.streakModes.desktop', 'Desktop only'),
      icon: Monitor,
    },
    {
      id: 'all',
      label: t('settings.appearance.streakModes.all', 'Desktop & mobile'),
      icon: Flame,
    },
    {
      id: 'off',
      label: t('settings.appearance.streakModes.off', 'Hidden'),
      icon: EyeOff,
    },
  ];

  const layouts: {
    id: WebNavLayout;
    label: string;
    description: string;
    icon: typeof PanelLeft;
  }[] = [
    {
      id: 'sidebar',
      label: t('settings.appearance.layouts.sidebar', 'Left Sidebar'),
      description: t(
        'settings.appearance.layouts.sidebarDesc',
        'Grouped sections on the left'
      ),
      icon: PanelLeft,
    },
    {
      id: 'collapsed',
      label: t('settings.appearance.layouts.collapsed', 'Icon Rail'),
      description: t(
        'settings.appearance.layouts.collapsedDesc',
        'Compact icons with tooltips'
      ),
      icon: PanelLeftClose,
    },
    {
      id: 'topbar',
      label: t('settings.appearance.layouts.topbar', 'Classic Top Bar'),
      description: t(
        'settings.appearance.layouts.topbarDesc',
        'Original horizontal tab bar'
      ),
      icon: PanelTop,
    },
  ];

  return (
    <>
      <AccordionTrigger
        className="flex items-center gap-2 p-4 hover:no-underline"
        description={t(
          'settings.appearance.description',
          'Customize color theme, accent color, and desktop navigation layout'
        )}
      >
        <Palette className="h-5 w-5" />
        {t('settings.appearance.title', 'Appearance & Navigation')}
      </AccordionTrigger>
      <AccordionContent className="space-y-6 p-4 pt-0">
        {isActingOnBehalf && (
          <p className="text-sm text-muted-foreground">
            {t(
              'settings.appearance.actingOnBehalf',
              'Appearance settings belong to your signed-in account and stay personal while viewing another profile.'
            )}
          </p>
        )}

        {/* Color Mode */}
        <div className="space-y-2">
          <Label
            id="appearance-mode-label"
            className="text-xs uppercase tracking-wider text-muted-foreground"
          >
            {t('settings.appearance.colorMode', 'Color mode')}
          </Label>
          <div
            role="group"
            aria-labelledby="appearance-mode-label"
            className="flex flex-wrap gap-2"
          >
            {modes.map((m) => {
              const Icon = m.icon;
              const active =
                appearance.themePreset === 'whoop'
                  ? m.id === 'dark'
                  : appearance.themeMode === m.id;
              return (
                <Button
                  key={m.id}
                  type="button"
                  size="sm"
                  variant={active ? 'default' : 'outline'}
                  disabled={isActingOnBehalf}
                  onClick={() => setThemeMode(m.id)}
                  className="gap-2 rounded-full px-4"
                >
                  <Icon className="h-4 w-4" />
                  {m.label}
                </Button>
              );
            })}
          </div>
        </div>

        {/* Curated Theme Presets */}
        <div className="space-y-2">
          <Label
            id="appearance-preset-label"
            className="text-xs uppercase tracking-wider text-muted-foreground"
          >
            {t('settings.appearance.themePreset', 'Theme preset')}
          </Label>
          <div
            role="group"
            aria-labelledby="appearance-preset-label"
            className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
          >
            {WEB_THEME_PRESET_LIST.map((preset) => {
              const active = appearance.themePreset === preset.id;
              const isDarkPreview =
                resolvedTheme === 'dark' || Boolean(preset.darkOnly);
              const palette = isDarkPreview
                ? preset.preview.dark
                : preset.preview.light;
              const borderClass = isDarkPreview
                ? 'border-white/10'
                : 'border-black/10';
              return (
                <button
                  key={preset.id}
                  type="button"
                  disabled={isActingOnBehalf}
                  onClick={() => setThemePreset(preset.id)}
                  aria-pressed={active}
                  className={cn(
                    'rounded-xl border p-2.5 text-left transition-all disabled:opacity-50',
                    active
                      ? 'border-primary ring-2 ring-primary/25 bg-accent/40'
                      : 'border-border bg-card hover:border-primary/40'
                  )}
                >
                  <div
                    className={cn(
                      'mb-2 flex h-11 gap-1.5 rounded-lg border p-1.5',
                      borderClass
                    )}
                    style={{ backgroundColor: palette.bg }}
                    aria-hidden="true"
                  >
                    <div
                      className="w-[28%] rounded"
                      style={{ backgroundColor: palette.sidebar }}
                    />
                    <div className="flex flex-1 flex-col gap-1">
                      <div
                        className={cn('flex-1 rounded border', borderClass)}
                        style={{ backgroundColor: palette.card }}
                      />
                      <div
                        className="h-1.5 w-3/5 rounded-full"
                        style={{ backgroundColor: palette.accent }}
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-sm font-semibold text-foreground">
                      {t(preset.labelKey, preset.defaultLabel)}
                    </span>
                    {active && <Check className="h-3.5 w-3.5 text-primary" />}
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {t(preset.descriptionKey, preset.defaultDescription)}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Accent Swatches */}
        <div className="space-y-2">
          <Label
            id="appearance-accent-label"
            className="text-xs uppercase tracking-wider text-muted-foreground"
          >
            {t('settings.appearance.accentColor', 'Accent color')}
          </Label>
          <div
            role="group"
            aria-labelledby="appearance-accent-label"
            className="flex flex-wrap gap-2"
          >
            {WEB_THEME_ACCENT_LIST.map((accent) => {
              const active = appearance.themeAccent === accent.id;
              return (
                <button
                  key={accent.id}
                  type="button"
                  disabled={isActingOnBehalf}
                  onClick={() => setThemeAccent(accent.id)}
                  aria-pressed={active}
                  className={cn(
                    'inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-all disabled:opacity-50',
                    active
                      ? 'border-primary bg-primary/10 text-foreground'
                      : 'border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground'
                  )}
                >
                  <span
                    className="h-3.5 w-3.5 rounded-full"
                    style={{ backgroundColor: accent.swatch }}
                    aria-hidden="true"
                  />
                  {t(accent.labelKey, accent.defaultLabel)}
                </button>
              );
            })}
          </div>
        </div>

        {/* Desktop Navigation Layout */}
        <div className="space-y-2">
          <Label
            id="appearance-nav-layout-label"
            className="text-xs uppercase tracking-wider text-muted-foreground"
          >
            {t('settings.appearance.navLayout', 'Desktop navigation layout')}
          </Label>
          <div
            role="group"
            aria-labelledby="appearance-nav-layout-label"
            className="grid grid-cols-1 gap-2.5 sm:grid-cols-3"
          >
            {layouts.map((layout) => {
              const Icon = layout.icon;
              const active = appearance.navLayout === layout.id;
              return (
                <button
                  key={layout.id}
                  type="button"
                  disabled={isActingOnBehalf}
                  onClick={() => setNavLayout(layout.id)}
                  aria-pressed={active}
                  className={cn(
                    'flex items-start gap-3 rounded-xl border p-3 text-left transition-all disabled:opacity-50',
                    active
                      ? 'border-primary bg-primary/10 ring-1 ring-primary/30'
                      : 'border-border bg-card hover:border-primary/40'
                  )}
                >
                  <Icon
                    className={cn(
                      'mt-0.5 h-4 w-4 shrink-0',
                      active ? 'text-primary' : 'text-muted-foreground'
                    )}
                  />
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-foreground">
                      {layout.label}
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      {layout.description}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Logging Streak Badge Visibility */}
        <div className="space-y-2 border-t pt-4">
          <div className="space-y-0.5">
            <Label
              id="appearance-streak-badge-label"
              className="text-xs uppercase tracking-wider text-muted-foreground"
            >
              {t('settings.appearance.streakBadge', 'Logging streak badge')}
            </Label>
            <p className="text-xs text-muted-foreground">
              {t(
                'settings.appearance.streakBadgeHint',
                'Show your current logging streak card in the navigation sidebar or mobile menu.'
              )}
            </p>
          </div>
          <div
            role="group"
            aria-labelledby="appearance-streak-badge-label"
            className="flex flex-wrap gap-2"
          >
            {streakModes.map((option) => {
              const Icon = option.icon;
              const active = appearance.streakBadge === option.id;
              return (
                <Button
                  key={option.id}
                  type="button"
                  size="sm"
                  variant={active ? 'default' : 'outline'}
                  disabled={isActingOnBehalf}
                  onClick={() => setStreakBadge(option.id)}
                  className="gap-2 rounded-full px-4"
                >
                  <Icon className="h-4 w-4" />
                  {option.label}
                </Button>
              );
            })}
          </div>
        </div>

        {/* Hover Glow & Motion Toggle */}
        <div className="flex items-center justify-between gap-4 border-t pt-4">
          <Label htmlFor="appearance-hover-effects" className="space-y-0.5">
            <span className="block text-sm font-medium">
              {t(
                'settings.appearance.hoverEffects',
                'Subtle card hover glow & micro-animations'
              )}
            </span>
            <span className="block text-xs font-normal text-muted-foreground">
              {t(
                'settings.appearance.hoverEffectsHint',
                'Automatically turns off when your system prefers reduced motion.'
              )}
            </span>
          </Label>
          <Switch
            id="appearance-hover-effects"
            checked={!appearance.reducedEffects}
            disabled={isActingOnBehalf}
            onCheckedChange={(enabled) => setReducedEffects(!enabled)}
          />
        </div>

        <div className="flex items-center justify-between gap-4 border-t pt-3">
          <p className="text-xs text-muted-foreground">
            {t(
              'settings.appearance.footnote',
              'Saved to your account for this website. The mobile app keeps its own device theme.'
            )}
          </p>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={isActingOnBehalf}
            onClick={resetAppearance}
            className="shrink-0 gap-1.5"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {t('settings.appearance.reset', 'Reset defaults')}
          </Button>
        </div>
      </AccordionContent>
    </>
  );
};
