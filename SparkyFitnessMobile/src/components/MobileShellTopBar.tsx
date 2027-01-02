import React from 'react';
import {
  Pressable,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useCSSVariable } from 'uniwind';
import { useMobileNavDrawer } from '../contexts/MobileNavDrawerContext';
import { useThemeAppearance } from '../services/themeService';
import { formatDateLabel, getDateRelationToToday } from '../utils/dateUtils';
import { withAlpha } from '../utils/colors';
import Icon, { type IconName } from './Icon';

export interface ShellDateNavConfig {
  selectedDate: string;
  onPreviousDay: () => void;
  onNextDay: () => void;
  onToday: () => void;
  onDatePress?: () => void;
}

export interface ShellSecondaryAction {
  icon: IconName;
  accessibilityLabel: string;
  onPress: () => void;
  active?: boolean;
}

interface MobileShellTopBarProps {
  title?: string;
  dateNav?: ShellDateNavConfig;
  secondaryAction?: ShellSecondaryAction;
  /** Skip insets.top when already mounted inside HideableHeader (which owns the status-bar spacer). */
  skipTopInset?: boolean;
  hideQuickLog?: boolean;
}

/**
 * Editorial top navigation bar for the custom (non-Liquid-Glass) mobile shell.
 * Pairs a menu button (opening MobileNavDrawer), either a compact date switcher
 * or the screen title, an optional secondary icon action, and the rounded
 * `+ Log` quick-entry pill.
 */
const MobileShellTopBar: React.FC<MobileShellTopBarProps> = ({
  title,
  dateNav,
  secondaryAction,
  skipTopInset = false,
  hideQuickLog = false,
}) => {
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const { fontScale } = useWindowDimensions();
  const { openDrawer, openQuickLog } = useMobileNavDrawer();
  const { navigationStyle } = useThemeAppearance();
  const isTopDrawerMode = navigationStyle === 'drawer';
  const locale = i18n.language.startsWith('pl') ? 'pl-PL' : 'en-US';

  const [
    surfaceColor,
    borderSubtle,
    textPrimary,
    textSecondary,
    accentPrimary,
    accentFill,
    onAccent,
    datePastColor,
    dateFutureColor,
  ] = useCSSVariable([
    '--color-surface',
    '--color-border-subtle',
    '--color-text-primary',
    '--color-text-secondary',
    '--color-accent-primary',
    '--color-accent-fill',
    '--color-on-accent',
    '--color-date-past',
    '--color-date-future',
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

  const resolvedPast = datePastColor || '#f97316';
  const resolvedFuture = dateFutureColor || '#0ea5e9';
  const dateRelation = dateNav
    ? getDateRelationToToday(dateNav.selectedDate)
    : 'today';
  const dateTextColor =
    dateRelation === 'past'
      ? resolvedPast
      : dateRelation === 'future'
        ? resolvedFuture
        : textPrimary;
  const datePillStyle =
    dateRelation === 'past'
      ? {
          backgroundColor: withAlpha(resolvedPast, 0.14),
          borderColor: withAlpha(resolvedPast, 0.35),
          borderWidth: 1,
        }
      : dateRelation === 'future'
        ? {
            backgroundColor: withAlpha(resolvedFuture, 0.14),
            borderColor: withAlpha(resolvedFuture, 0.35),
            borderWidth: 1,
          }
        : {
            backgroundColor: surfaceColor,
            borderColor: borderSubtle,
            borderWidth: 1,
          };

  const compactLabel = fontScale > 1.3;
  const stackHeader = Boolean(title && dateNav && fontScale > 1.15);
  const paddingTop = skipTopInset ? 10 : insets.top + 10;

  const dateControl = dateNav ? (
    <View
      testID="date-navigator"
      className={`flex-row items-center ${isTopDrawerMode && !title ? 'flex-1 min-w-0' : 'shrink'}`}
    >
      <TouchableOpacity
        onPress={dateNav.onPreviousDay}
        hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
        accessibilityRole="button"
        accessibilityLabel={t('familyDiary.previousDay', {
          defaultValue: 'Previous day',
        })}
        accessibilityHint={t('familyDiary.previousDayHint', {
          defaultValue: 'Shows the previous day',
        })}
        className="h-9 w-8 items-center justify-center shrink-0"
      >
        <Icon name="chevron-back" size={17} color={textSecondary} />
      </TouchableOpacity>
      <TouchableOpacity
        onPress={dateNav.onDatePress ?? dateNav.onToday}
        hitSlop={{ top: 5, bottom: 5, left: 4, right: 4 }}
        accessibilityRole="button"
        accessibilityLabel={
          dateNav.onDatePress
            ? t('familyDiary.chooseDate', {
                defaultValue: 'Choose date',
              })
            : t('familyDiary.goToToday', {
                defaultValue: 'Go to today',
              })
        }
        accessibilityHint={
          dateNav.onDatePress
            ? t('familyDiary.chooseDateHint', {
                defaultValue: 'Opens the date picker',
              })
            : t('familyDiary.goToTodayHint', {
                defaultValue: 'Returns to today',
              })
        }
        className="flex-row items-center justify-center rounded-full px-3 h-9 shrink"
        style={datePillStyle}
      >
        <Text
          numberOfLines={1}
          className="text-sm font-semibold shrink"
          style={{ color: dateTextColor }}
        >
          {formatDateLabel(dateNav.selectedDate, t, locale)}
        </Text>
        {dateNav.onDatePress ? (
          <Icon
            name="chevron-down"
            size={13}
            color={dateTextColor}
            style={{ marginLeft: 4 }}
          />
        ) : null}
      </TouchableOpacity>
      <TouchableOpacity
        onPress={dateNav.onNextDay}
        hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
        accessibilityRole="button"
        accessibilityLabel={t('familyDiary.nextDay', {
          defaultValue: 'Next day',
        })}
        accessibilityHint={t('familyDiary.nextDayHint', {
          defaultValue: 'Shows the next day',
        })}
        className="h-9 w-8 items-center justify-center shrink-0"
      >
        <Icon name="chevron-forward" size={17} color={textSecondary} />
      </TouchableOpacity>
    </View>
  ) : null;

  if (!isTopDrawerMode) {
    return (
      <View
        className={`bg-background px-4 pb-3 ${
          stackHeader ? 'gap-2' : 'flex-row items-center justify-between gap-2'
        }`}
        style={{ paddingTop }}
      >
        <View
          className={
            stackHeader
              ? 'flex-row items-center justify-between gap-2'
              : 'shrink'
          }
        >
          {title ? (
            <Text
              numberOfLines={1}
              className="text-2xl font-bold text-text-primary shrink"
            >
              {title}
            </Text>
          ) : (
            <View />
          )}
          {stackHeader && secondaryAction ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={secondaryAction.accessibilityLabel}
              onPress={secondaryAction.onPress}
              hitSlop={6}
              className="h-9 w-9 rounded-full items-center justify-center"
              style={({ pressed }) => ({
                backgroundColor: secondaryAction.active
                  ? withAlpha(accentPrimary, 0.14)
                  : surfaceColor,
                borderWidth: 1,
                borderColor: secondaryAction.active
                  ? accentPrimary
                  : borderSubtle,
                opacity: pressed ? 0.72 : 1,
              })}
            >
              <Icon
                name={secondaryAction.icon}
                size={18}
                color={secondaryAction.active ? accentPrimary : textPrimary}
              />
            </Pressable>
          ) : null}
        </View>

        <View
          className={`flex-row items-center gap-1.5 ${
            stackHeader ? 'justify-center' : 'shrink-0'
          }`}
        >
          {dateControl}
          {!stackHeader && secondaryAction ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={secondaryAction.accessibilityLabel}
              onPress={secondaryAction.onPress}
              hitSlop={6}
              className="h-9 w-9 rounded-full items-center justify-center"
              style={({ pressed }) => ({
                backgroundColor: secondaryAction.active
                  ? withAlpha(accentPrimary, 0.14)
                  : surfaceColor,
                borderWidth: 1,
                borderColor: secondaryAction.active
                  ? accentPrimary
                  : borderSubtle,
                opacity: pressed ? 0.72 : 1,
              })}
            >
              <Icon
                name={secondaryAction.icon}
                size={18}
                color={secondaryAction.active ? accentPrimary : textPrimary}
              />
            </Pressable>
          ) : null}
        </View>
      </View>
    );
  }

  return (
    <View className="bg-background px-4 pb-3 gap-2" style={{ paddingTop }}>
      <View className="flex-row items-center justify-between gap-2">
        {/* Left: Drawer menu trigger + Screen Title or Date Switcher */}
        <View className="flex-row items-center gap-2 flex-1 min-w-0">
          <Pressable
            testID="mobile-nav-drawer-button"
            accessibilityRole="button"
            accessibilityLabel={t('navigation.openMenu', {
              defaultValue: 'Open navigation menu',
            })}
            onPress={openDrawer}
            hitSlop={4}
            className="h-10 w-10 rounded-full items-center justify-center shrink-0"
            style={({ pressed }) => ({
              backgroundColor: surfaceColor,
              borderWidth: 1,
              borderColor: borderSubtle,
              opacity: pressed ? 0.72 : 1,
            })}
          >
            <Icon name="menu" size={20} color={textPrimary} />
          </Pressable>

          {title ? (
            <Text
              numberOfLines={1}
              className="text-xl font-bold text-text-primary flex-1 ml-1"
            >
              {title}
            </Text>
          ) : (
            dateControl
          )}
        </View>

        {/* Right: Optional secondary action + Quick "+ Log" pill */}
        <View className="flex-row items-center gap-2 shrink-0">
          {secondaryAction ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={secondaryAction.accessibilityLabel}
              onPress={secondaryAction.onPress}
              hitSlop={4}
              className="h-10 w-10 rounded-full items-center justify-center"
              style={({ pressed }) => ({
                backgroundColor: secondaryAction.active
                  ? withAlpha(accentPrimary, 0.14)
                  : surfaceColor,
                borderWidth: 1,
                borderColor: secondaryAction.active
                  ? accentPrimary
                  : borderSubtle,
                opacity: pressed ? 0.72 : 1,
              })}
            >
              <Icon
                name={secondaryAction.icon}
                size={19}
                color={secondaryAction.active ? accentPrimary : textPrimary}
              />
            </Pressable>
          ) : null}

          {!hideQuickLog ? (
            <Pressable
              testID="mobile-shell-quick-log"
              accessibilityRole="button"
              accessibilityLabel={t('navigation.log', { defaultValue: 'Log' })}
              onPress={openQuickLog}
              hitSlop={4}
              className="h-10 rounded-full flex-row items-center justify-center gap-1"
              style={({ pressed }) => ({
                backgroundColor: accentFill,
                paddingHorizontal: compactLabel ? 11 : 14,
                opacity: pressed ? 0.85 : 1,
              })}
            >
              <Icon name="add" size={17} color={onAccent} weight="bold" />
              {!compactLabel ? (
                <Text
                  className="text-sm font-semibold"
                  style={{ color: onAccent }}
                >
                  {t('navigation.log', { defaultValue: 'Log' })}
                </Text>
              ) : null}
            </Pressable>
          ) : null}
        </View>
      </View>

      {title && dateControl ? (
        <View className="flex-row justify-center">{dateControl}</View>
      ) : null}
    </View>
  );
};

export default MobileShellTopBar;
