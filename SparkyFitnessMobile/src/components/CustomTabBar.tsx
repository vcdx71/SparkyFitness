import React from 'react';
import {
  View,
  TouchableOpacity,
  Text,
  Platform,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCSSVariable } from 'uniwind';
import { useTranslation } from 'react-i18next';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { withAlpha } from '../utils/colors';
import Icon, { type IconName } from './Icon';

export const TAB_BAR_HEIGHT = 56;

const TAB_ICONS: Record<string, IconName> = {
  Dashboard: 'tab-dashboard',
  Diary: 'book',
  Library: 'tab-library',
  Settings: 'settings',
};

type CustomTabBarProps = BottomTabBarProps & {
  /** Icons that replace the usual ones by route name (the Library route shows
   * the Recipes tab while that feature is on). */
  iconOverrides?: Partial<Record<string, IconName>>;
  /** Visual presentation of the bottom bar. */
  variant?: 'floating' | 'classic';
};

const CustomTabBar: React.FC<CustomTabBarProps> = ({
  state,
  descriptors,
  navigation,
  iconOverrides,
  variant = 'classic',
}) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [chrome, chromeBorder, tabActive, tabInactive, accentFill, onAccent] =
    useCSSVariable([
      '--color-chrome',
      '--color-chrome-border',
      '--color-tab-active',
      '--color-tab-inactive',
      '--color-accent-fill',
      '--color-on-accent',
    ]) as [string, string, string, string, string, string];

  const isFloating = variant === 'floating';

  const barContent = state.routes.map((route, index) => {
    const { options } = descriptors[route.key];
    const isFocused = state.index === index;
    const isAddButton = route.name === 'Add';

    const onPress = () => {
      const event = navigation.emit({
        type: 'tabPress',
        target: route.key,
        canPreventDefault: true,
      });

      if (isAddButton) {
        return;
      }

      if (!event.defaultPrevented && !isFocused) {
        navigation.navigate(route.name, route.params);
      }
    };

    const onLongPress = () => {
      navigation.emit({
        type: 'tabLongPress',
        target: route.key,
      });
    };

    if (isAddButton) {
      return (
        <View
          key={route.key}
          className={`flex-1 items-center ${isFloating ? 'justify-center' : 'justify-end pb-1'}`}
        >
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={
              options.tabBarAccessibilityLabel ??
              t('navigation.add', { defaultValue: 'Add' })
            }
            onPress={onPress}
            onLongPress={onLongPress}
            activeOpacity={0.8}
            className={
              isFloating
                ? 'w-12 h-12 rounded-full items-center justify-center'
                : 'w-14 h-14 rounded-full items-center justify-center -mt-5'
            }
            style={{
              backgroundColor: accentFill,
              ...Platform.select({
                ios: {
                  shadowColor: '#000',
                  shadowOffset: { width: 2, height: 4 },
                  shadowOpacity: 0.25,
                  shadowRadius: 6,
                },
                android: {
                  elevation: 4,
                },
              }),
            }}
          >
            <Icon
              name="add"
              size={isFloating ? 24 : 28}
              color={onAccent}
              weight="bold"
            />
          </TouchableOpacity>
        </View>
      );
    }

    const label =
      typeof options.tabBarLabel === 'string'
        ? options.tabBarLabel
        : (options.title ?? route.name);
    const iconName = iconOverrides?.[route.name] ?? TAB_ICONS[route.name];
    const tintColor = isFocused ? tabActive : tabInactive;

    return (
      <TouchableOpacity
        key={route.key}
        accessibilityRole="button"
        accessibilityState={isFocused ? { selected: true } : undefined}
        accessibilityLabel={options.tabBarAccessibilityLabel ?? label}
        onPress={onPress}
        onLongPress={onLongPress}
        className={`flex-1 items-center justify-center ${isFloating ? 'py-2' : 'pt-1.5 pb-1'} gap-0.5`}
      >
        {iconName && (
          <View
            className="px-3.5 py-1 rounded-full items-center justify-center"
            style={
              isFocused
                ? { backgroundColor: withAlpha(tabActive, 0.14) }
                : undefined
            }
          >
            <Icon
              name={iconName}
              size={isFloating ? 20 : 22}
              color={tintColor}
              weight={isFocused ? 'bold' : 'regular'}
            />
          </View>
        )}
        <Text
          className={`text-[11px] ${isFocused ? 'font-semibold' : 'font-medium'}`}
          style={{ color: tintColor }}
          numberOfLines={1}
        >
          {label}
        </Text>
      </TouchableOpacity>
    );
  });

  if (isFloating) {
    return (
      <View
        pointerEvents="box-none"
        className="px-3 bg-background"
        style={{
          paddingBottom: Math.max(insets.bottom, 10),
          paddingTop: 6,
        }}
      >
        <View
          className="flex-row items-center rounded-full px-1.5"
          style={{
            backgroundColor: chrome,
            borderColor: chromeBorder,
            borderWidth: 1,
            ...Platform.select({
              ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 6 },
                shadowOpacity: 0.14,
                shadowRadius: 12,
              },
              android: {
                elevation: 8,
              },
            }),
          }}
        >
          {barContent}
        </View>
      </View>
    );
  }

  return (
    <View
      className="flex-row items-end overflow-visible"
      style={{
        backgroundColor: chrome,
        borderTopColor: chromeBorder,
        borderTopWidth: StyleSheet.hairlineWidth,
        paddingBottom: Math.max(insets.bottom, 4),
      }}
    >
      {barContent}
    </View>
  );
};

export default CustomTabBar;
