import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  useColorScheme,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useCSSVariable } from 'uniwind';
import { normalizeCustomAccentHex } from '@workspace/shared';
import {
  MOBILE_CUSTOM_COLOR_SWATCHES,
  MOBILE_THEME_ACCENT_LIST,
  MOBILE_THEME_PRESET_LIST,
  mobilePresetMeta,
} from '../constants/mobileThemes';
import {
  DEFAULT_MOBILE_APPEARANCE,
  resetThemeAppearance,
  setCustomAccentColor,
  setFloatingSparkyButton,
  setNavigationStyle,
  setShowStreakInDrawer,
  setThemeAccent,
  setThemePreference,
  setThemePreset,
  useThemeAppearance,
  type MobileNavigationStyle,
  type ThemePreference,
} from '../services/themeService';
import { withAlpha } from '../utils/colors';
import Icon, { type IconName } from './Icon';
import { NotSearchable, SettingsTarget } from './SettingsTarget';

const AppearanceThemeSection: React.FC = () => {
  const { t } = useTranslation();
  const systemScheme = useColorScheme();
  const appearance = useThemeAppearance();

  const [
    accentPrimary,
    accentFill,
    onAccent,
    borderColor,
    textPrimary,
    textSecondary,
    textMuted,
    surfaceColor,
    raisedColor,
  ] = useCSSVariable([
    '--color-accent-primary',
    '--color-accent-fill',
    '--color-on-accent',
    '--color-border',
    '--color-text-primary',
    '--color-text-secondary',
    '--color-text-muted',
    '--color-surface',
    '--color-raised',
  ]) as [
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
  ];

  const currentSwatchHex =
    MOBILE_THEME_ACCENT_LIST.find((a) => a.id === appearance.accent)?.swatch ??
    '#d95d39';
  const [lastCustomHex, setLastCustomHex] = useState<string>(
    () => appearance.customAccentColor ?? currentSwatchHex
  );
  const [hexDraft, setHexDraft] = useState<string | null>(null);

  const activeCustomHex = appearance.customAccentColor;
  const displayedHex = (
    hexDraft ??
    activeCustomHex ??
    lastCustomHex
  ).toUpperCase();

  const previewMode: 'light' | 'dark' | 'amoled' =
    appearance.mode === 'Amoled'
      ? 'amoled'
      : appearance.mode === 'Dark' ||
          (appearance.mode === 'System' && systemScheme === 'dark')
        ? 'dark'
        : 'light';

  const isCustomized =
    appearance.mode !== DEFAULT_MOBILE_APPEARANCE.mode ||
    appearance.preset !== DEFAULT_MOBILE_APPEARANCE.preset ||
    appearance.accent !== DEFAULT_MOBILE_APPEARANCE.accent ||
    appearance.customAccentColor !==
      DEFAULT_MOBILE_APPEARANCE.customAccentColor ||
    appearance.navigationStyle !== DEFAULT_MOBILE_APPEARANCE.navigationStyle ||
    appearance.showStreakInDrawer !==
      DEFAULT_MOBILE_APPEARANCE.showStreakInDrawer ||
    appearance.floatingSparkyButton !==
      DEFAULT_MOBILE_APPEARANCE.floatingSparkyButton;

  const navigationOptions: { id: MobileNavigationStyle; label: string }[] = [
    {
      id: 'floating',
      label: t('settings.theme.navigationStyles.floating', {
        defaultValue: 'Floating dock',
      }),
    },
    {
      id: 'classic',
      label: t('settings.theme.navigationStyles.classic', {
        defaultValue: 'Classic bar',
      }),
    },
    {
      id: 'drawer',
      label: t('settings.theme.navigationStyles.drawer', {
        defaultValue: 'Top drawer',
      }),
    },
  ];

  const isCarbonPreset = mobilePresetMeta(appearance.preset).darkOnly === true;

  const modeOptions: {
    id: ThemePreference;
    label: string;
    icon: IconName;
  }[] = [
    {
      id: 'Light',
      label: t('settings.theme.light', { defaultValue: 'Light' }),
      icon: 'theme-light',
    },
    {
      id: 'Dark',
      label: t('settings.theme.dark', { defaultValue: 'Dark' }),
      icon: 'theme-dark',
    },
    {
      id: 'Amoled',
      label: t('settings.theme.amoled', { defaultValue: 'AMOLED' }),
      icon: 'sparkles',
    },
    {
      id: 'System',
      label: t('settings.theme.system', { defaultValue: 'System' }),
      icon: 'theme-system',
    },
  ];

  const handleSelectCustom = () => {
    const startHex = activeCustomHex ?? lastCustomHex ?? currentSwatchHex;
    setLastCustomHex(startHex);
    setHexDraft(null);
    void setCustomAccentColor(startHex);
  };

  const handlePickCustomSwatch = (hex: string) => {
    setLastCustomHex(hex);
    setHexDraft(null);
    void setCustomAccentColor(hex);
  };

  const handleHexChange = (raw: string) => {
    setHexDraft(raw);
    const trimmed = raw.trim();
    const withHash = trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
    if (/^#[0-9a-fA-F]{6}$/.test(withHash)) {
      const normalized = withHash.toLowerCase();
      setLastCustomHex(normalized);
      void setCustomAccentColor(normalized);
    }
  };

  const handleHexSubmit = () => {
    if (hexDraft === null) return;
    const normalized = normalizeCustomAccentHex(hexDraft);
    setHexDraft(null);
    if (normalized) {
      setLastCustomHex(normalized);
      void setCustomAccentColor(normalized);
    }
  };

  return (
    <View className="bg-surface border border-border-subtle rounded-2xl p-4 mb-4 shadow-sm gap-5">
      {/* Color Mode */}
      <SettingsTarget id="theme">
        <View className="gap-2.5">
          <Text className="text-xs font-bold uppercase tracking-wider text-text-secondary">
            {t('settings.theme.colorMode', { defaultValue: 'Color mode' })}
          </Text>
          <View className="flex-row flex-wrap gap-2">
            {modeOptions.map((option) => {
              const active =
                isCarbonPreset && appearance.mode !== 'Amoled'
                  ? option.id === 'Dark'
                  : appearance.mode === option.id;
              return (
                <Pressable
                  key={option.id}
                  testID={`theme-mode-${option.id.toLowerCase()}`}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    void setThemePreference(option.id);
                  }}
                  className="flex-row items-center gap-1.5 rounded-full px-3.5 py-2"
                  style={{
                    backgroundColor: active ? accentFill : raisedColor,
                    borderWidth: 1,
                    borderColor: active ? accentFill : borderColor,
                  }}
                >
                  <Icon
                    name={option.icon}
                    size={15}
                    color={active ? onAccent : textSecondary}
                  />
                  <Text
                    className="text-sm font-semibold"
                    style={{ color: active ? onAccent : textPrimary }}
                  >
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </SettingsTarget>

      {/* Curated Theme Presets */}
      <SettingsTarget id="themePreset">
        <View className="gap-2.5">
          <Text className="text-xs font-bold uppercase tracking-wider text-text-secondary">
            {t('settings.theme.presetTitle', { defaultValue: 'Theme preset' })}
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 10, paddingRight: 4 }}
          >
            {MOBILE_THEME_PRESET_LIST.map((preset) => {
              const active = appearance.preset === preset.id;
              const paletteMode =
                preset.darkOnly && previewMode === 'light'
                  ? 'dark'
                  : previewMode;
              const palette = preset.preview[paletteMode];
              const isDarkCard = paletteMode !== 'light';
              const miniBorder = isDarkCard
                ? 'rgba(255,255,255,0.12)'
                : 'rgba(0,0,0,0.08)';
              return (
                <Pressable
                  key={preset.id}
                  testID={`theme-preset-${preset.id}`}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    setHexDraft(null);
                    void setThemePreset(preset.id);
                  }}
                  className="w-36 rounded-xl p-2.5"
                  style={{
                    backgroundColor: active
                      ? withAlpha(accentPrimary, 0.1)
                      : raisedColor,
                    borderWidth: active ? 2 : 1,
                    borderColor: active ? accentPrimary : borderColor,
                  }}
                >
                  {/* Mini phone preview */}
                  <View
                    className="mb-2 h-12 rounded-lg p-1.5 flex-row gap-1.5"
                    style={{
                      backgroundColor: palette.bg,
                      borderWidth: 1,
                      borderColor: miniBorder,
                    }}
                  >
                    <View
                      className="w-5 rounded"
                      style={{ backgroundColor: palette.surface }}
                    />
                    <View className="flex-1 gap-1">
                      <View
                        className="flex-1 rounded"
                        style={{
                          backgroundColor: palette.card,
                          borderWidth: 1,
                          borderColor: miniBorder,
                        }}
                      />
                      <View
                        className="h-1.5 w-3/5 rounded-full"
                        style={{ backgroundColor: palette.accent }}
                      />
                    </View>
                  </View>

                  <View className="flex-row items-center justify-between gap-1">
                    <Text
                      className="text-sm font-semibold text-text-primary flex-1"
                      numberOfLines={1}
                    >
                      {preset.label(t)}
                    </Text>
                    {active && (
                      <Icon name="checkmark" size={14} color={accentPrimary} />
                    )}
                  </View>
                  <Text
                    className="text-xs text-text-secondary mt-0.5"
                    numberOfLines={2}
                  >
                    {preset.description(t)}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      </SettingsTarget>

      {/* Accent Swatches & Custom Color Picker */}
      <SettingsTarget id="themeAccent">
        <View className="gap-2.5">
          <View>
            <Text className="text-xs font-bold uppercase tracking-wider text-text-secondary">
              {t('settings.theme.accentTitle', {
                defaultValue: 'Accent color',
              })}
            </Text>
            <Text className="text-xs text-text-secondary mt-0.5">
              {t('settings.theme.accentSubtitle', {
                defaultValue:
                  'Applies to buttons, active tabs, and highlights. Daily score and health chart colors stay semantic.',
              })}
            </Text>
          </View>

          <View className="flex-row flex-wrap gap-2">
            {MOBILE_THEME_ACCENT_LIST.map((accent) => {
              const active =
                !activeCustomHex && appearance.accent === accent.id;
              return (
                <Pressable
                  key={accent.id}
                  testID={`theme-accent-${accent.id}`}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    setHexDraft(null);
                    void setThemeAccent(accent.id);
                  }}
                  className="flex-row items-center gap-2 rounded-full px-3 py-1.5"
                  style={{
                    backgroundColor: active
                      ? withAlpha(accentPrimary, 0.14)
                      : raisedColor,
                    borderWidth: 1,
                    borderColor: active ? accentPrimary : borderColor,
                  }}
                >
                  <View
                    className="h-3.5 w-3.5 rounded-full"
                    style={{ backgroundColor: accent.swatch }}
                  />
                  <Text
                    className="text-sm font-medium"
                    style={{ color: active ? textPrimary : textSecondary }}
                  >
                    {accent.label(t)}
                  </Text>
                </Pressable>
              );
            })}

            <Pressable
              testID="theme-accent-custom"
              accessibilityRole="button"
              accessibilityState={{ selected: Boolean(activeCustomHex) }}
              onPress={handleSelectCustom}
              className="flex-row items-center gap-2 rounded-full px-3 py-1.5"
              style={{
                backgroundColor: activeCustomHex
                  ? withAlpha(accentPrimary, 0.14)
                  : raisedColor,
                borderWidth: 1,
                borderColor: activeCustomHex ? accentPrimary : borderColor,
              }}
            >
              <Icon
                name="palette"
                size={15}
                color={activeCustomHex ?? accentPrimary}
              />
              <Text
                className="text-sm font-medium"
                style={{ color: activeCustomHex ? textPrimary : textSecondary }}
              >
                {t('settings.theme.customAccent', { defaultValue: 'Custom' })}
              </Text>
            </Pressable>
          </View>

          {activeCustomHex && (
            <View
              className="rounded-xl p-3 gap-3 mt-1"
              style={{
                backgroundColor: raisedColor,
                borderWidth: 1,
                borderColor,
              }}
            >
              <View className="flex-row flex-wrap gap-2.5">
                {MOBILE_CUSTOM_COLOR_SWATCHES.map((swatch) => {
                  const selected =
                    activeCustomHex.toLowerCase() === swatch.hex.toLowerCase();
                  return (
                    <Pressable
                      key={swatch.id}
                      testID={`theme-custom-swatch-${swatch.id}`}
                      accessibilityRole="button"
                      accessibilityLabel={swatch.label(t)}
                      accessibilityState={{ selected }}
                      onPress={() => handlePickCustomSwatch(swatch.hex)}
                      className="h-8 w-8 rounded-full items-center justify-center"
                      style={{
                        backgroundColor: swatch.hex,
                        borderWidth: selected ? 2.5 : 1,
                        borderColor: selected ? textPrimary : borderColor,
                      }}
                    >
                      {selected && (
                        <Icon name="checkmark" size={14} color="#FFFFFF" />
                      )}
                    </Pressable>
                  );
                })}
              </View>

              <View className="flex-row items-center gap-2.5">
                <View
                  className="h-9 w-9 rounded-full"
                  style={{
                    backgroundColor: activeCustomHex,
                    borderWidth: 1,
                    borderColor,
                  }}
                />
                <TextInput
                  testID="theme-custom-hex-input"
                  value={displayedHex}
                  onChangeText={handleHexChange}
                  onBlur={handleHexSubmit}
                  onSubmitEditing={handleHexSubmit}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  maxLength={7}
                  returnKeyType="done"
                  accessibilityLabel={t('settings.theme.customAccentHex', {
                    defaultValue: 'Hex color',
                  })}
                  placeholderTextColor={textMuted}
                  className="h-9 w-28 rounded-lg px-2.5 text-sm font-semibold"
                  style={{
                    backgroundColor: surfaceColor,
                    color: textPrimary,
                    borderWidth: 1,
                    borderColor,
                  }}
                />
                <View
                  className="rounded-full px-3.5 py-2"
                  style={{ backgroundColor: accentFill }}
                >
                  <Text
                    className="text-xs font-semibold"
                    style={{ color: onAccent }}
                  >
                    {t('settings.theme.customPreview', {
                      defaultValue: 'Preview',
                    })}
                  </Text>
                </View>
              </View>

              <Text className="text-xs text-text-secondary">
                {t('settings.theme.customAccentHint', {
                  defaultValue:
                    'Button text contrast adapts automatically across light, dark, and AMOLED modes.',
                })}
              </Text>
            </View>
          )}
        </View>
      </SettingsTarget>

      {/* Navigation Style */}
      <SettingsTarget id="navigationStyle">
        <View
          className="gap-2.5 pt-4"
          style={{ borderTopWidth: 1, borderTopColor: borderColor }}
        >
          <View>
            <Text className="text-xs font-bold uppercase tracking-wider text-text-secondary">
              {t('settings.theme.navigationStyleTitle', {
                defaultValue: 'Navigation style',
              })}
            </Text>
            <Text className="text-xs text-text-secondary mt-0.5">
              {t('settings.theme.navigationStyleSubtitle', {
                defaultValue:
                  'Floating dock keeps tabs, menu, and quick log within one-handed thumb reach. Classic bar uses a full-width bottom bar, and Top drawer moves navigation to the top.',
              })}
            </Text>
          </View>
          <View className="flex-row flex-wrap gap-2">
            {navigationOptions.map((option) => {
              const active = appearance.navigationStyle === option.id;
              return (
                <Pressable
                  key={option.id}
                  testID={`nav-style-${option.id}`}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    void setNavigationStyle(option.id);
                  }}
                  className="rounded-full px-3.5 py-2"
                  style={{
                    backgroundColor: active ? accentFill : raisedColor,
                    borderWidth: 1,
                    borderColor: active ? accentFill : borderColor,
                  }}
                >
                  <Text
                    className="text-sm font-semibold"
                    style={{ color: active ? onAccent : textPrimary }}
                  >
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </SettingsTarget>

      {/* Streak Badge in Drawer */}
      <SettingsTarget id="drawerStreak">
        <View className="gap-2.5">
          <View>
            <Text className="text-xs font-bold uppercase tracking-wider text-text-secondary">
              {t('settings.theme.drawerStreakTitle', {
                defaultValue: 'Streak badge in menu',
              })}
            </Text>
            <Text className="text-xs text-text-secondary mt-0.5">
              {t('settings.theme.drawerStreakSubtitle', {
                defaultValue:
                  'Show your current logging streak in the navigation menu.',
              })}
            </Text>
          </View>
          <View className="flex-row flex-wrap gap-2">
            {[
              {
                id: 'hidden',
                value: false,
                label: t('settings.theme.drawerStreakHidden', {
                  defaultValue: 'Hidden',
                }),
              },
              {
                id: 'shown',
                value: true,
                label: t('settings.theme.drawerStreakShown', {
                  defaultValue: 'Show in menu',
                }),
              },
            ].map((option) => {
              const active = appearance.showStreakInDrawer === option.value;
              return (
                <Pressable
                  key={option.id}
                  testID={`drawer-streak-${option.id}`}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    void setShowStreakInDrawer(option.value);
                  }}
                  className="rounded-full px-3.5 py-2"
                  style={{
                    backgroundColor: active ? accentFill : raisedColor,
                    borderWidth: 1,
                    borderColor: active ? accentFill : borderColor,
                  }}
                >
                  <Text
                    className="text-sm font-semibold"
                    style={{ color: active ? onAccent : textPrimary }}
                  >
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </SettingsTarget>

      {/* Floating Sparky AI Button */}
      <SettingsTarget id="floatingSparkyButton">
        <View className="gap-2.5">
          <View>
            <Text className="text-xs font-bold uppercase tracking-wider text-text-secondary">
              {t('settings.theme.floatingSparkyTitle', {
                defaultValue: 'Floating Sparky button',
              })}
            </Text>
            <Text className="text-xs text-text-secondary mt-0.5">
              {t('settings.theme.floatingSparkySubtitle', {
                defaultValue:
                  'Float the Sparky AI chat button at the bottom of the screen for one-handed access.',
              })}
            </Text>
          </View>
          <View className="flex-row flex-wrap gap-2">
            {[
              {
                id: 'shown',
                value: true,
                label: t('settings.theme.floatingSparkyShown', {
                  defaultValue: 'Show',
                }),
              },
              {
                id: 'hidden',
                value: false,
                label: t('settings.theme.floatingSparkyHidden', {
                  defaultValue: 'Hide',
                }),
              },
            ].map((option) => {
              const active = appearance.floatingSparkyButton === option.value;
              return (
                <Pressable
                  key={option.id}
                  testID={`floating-sparky-${option.id}`}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    void setFloatingSparkyButton(option.value);
                  }}
                  className="rounded-full px-3.5 py-2"
                  style={{
                    backgroundColor: active ? accentFill : raisedColor,
                    borderWidth: 1,
                    borderColor: active ? accentFill : borderColor,
                  }}
                >
                  <Text
                    className="text-sm font-semibold"
                    style={{ color: active ? onAccent : textPrimary }}
                  >
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </SettingsTarget>

      {isCustomized && (
        <NotSearchable reason="reset button for the appearance controls above">
          <View
            className="flex-row justify-end pt-2"
            style={{ borderTopWidth: 1, borderTopColor: borderColor }}
          >
            <Pressable
              testID="theme-reset-defaults"
              accessibilityRole="button"
              onPress={() => {
                setHexDraft(null);
                void resetThemeAppearance();
              }}
              className="flex-row items-center gap-1.5 rounded-full px-3 py-1.5"
            >
              <Icon name="replay" size={14} color={textSecondary} />
              <Text className="text-xs font-semibold text-text-secondary">
                {t('settings.theme.reset', { defaultValue: 'Reset defaults' })}
              </Text>
            </Pressable>
          </View>
        </NotSearchable>
      )}
    </View>
  );
};

export default AppearanceThemeSection;
