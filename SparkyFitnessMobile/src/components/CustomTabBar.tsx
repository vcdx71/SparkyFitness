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
import SparkyStarIcon from './SparkyStarIcon';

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
  /** Opens the bottom-anchored navigation menu sheet in floating mode. */
  onOpenMenu?: () => void;
  /** Highlights the Menu slot while the navigation sheet is open. */
  menuOpen?: boolean;
  /** Optional floating Sparky AI button stacked cleanly above the + FAB. */
  floatingSparky?: {
    onPress: () => void;
    unreadCount?: number;
  };
};

const CustomTabBar: React.FC<CustomTabBarProps> = ({
  state,
  descriptors,
  navigation,
  iconOverrides,
  variant = 'classic',
  onOpenMenu,
  menuOpen = false,
  floatingSparky,
}) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [
    chrome,
    chromeBorder,
    tabActive,
    tabInactive,
    accentPrimary,
    accentFill,
    onAccent,
  ] = useCSSVariable([
    '--color-chrome',
    '--color-chrome-border',
    '--color-tab-active',
    '--color-tab-inactive',
    '--color-accent-primary',
    '--color-accent-fill',
    '--color-on-accent',
  ]) as [string, string, string, string, string, string, string];

  const isFloating = variant === 'floating';

  if (isFloating) {
    const addRoute = state.routes.find((route) => route.name === 'Add');
    const navRoutes = state.routes.filter((route) => route.name !== 'Add');

    const renderFloatingTab = (route: (typeof state.routes)[number]) => {
      const routeIndex = state.routes.findIndex((r) => r.key === route.key);
      const { options } = descriptors[route.key];
      const isMenuSlot = route.name === 'Settings' && Boolean(onOpenMenu);
      const isFocused = isMenuSlot
        ? menuOpen || state.index === routeIndex
        : !menuOpen && state.index === routeIndex;

      const onPress = () => {
        if (isMenuSlot && onOpenMenu) {
          onOpenMenu();
          return;
        }
        const event = navigation.emit({
          type: 'tabPress',
          target: route.key,
          canPreventDefault: true,
        });
        if (!event.defaultPrevented && state.index !== routeIndex) {
          navigation.navigate(route.name, route.params);
        }
      };

      const onLongPress = () => {
        if (isMenuSlot) {
          navigation.navigate(route.name, route.params);
          return;
        }
        navigation.emit({
          type: 'tabLongPress',
          target: route.key,
        });
      };

      const label = isMenuSlot
        ? t('navigation.menu', { defaultValue: 'Menu' })
        : typeof options.tabBarLabel === 'string'
          ? options.tabBarLabel
          : (options.title ?? route.name);
      const iconName: IconName | undefined = isMenuSlot
        ? 'menu'
        : (iconOverrides?.[route.name] ?? TAB_ICONS[route.name]);
      const tintColor = isFocused ? tabActive : tabInactive;

      return (
        <TouchableOpacity
          key={route.key}
          testID={
            isMenuSlot
              ? 'floating-tab-menu'
              : `floating-tab-${route.name.toLowerCase()}`
          }
          accessibilityRole="button"
          accessibilityState={isFocused ? { selected: true } : undefined}
          accessibilityLabel={
            isMenuSlot
              ? t('navigation.openMenu', {
                  defaultValue: 'Open navigation menu',
                })
              : (options.tabBarAccessibilityLabel ?? label)
          }
          onPress={onPress}
          onLongPress={onLongPress}
          activeOpacity={0.75}
          className="flex-1 items-center justify-center py-2.5 gap-1"
        >
          {iconName && (
            <Icon
              name={iconName}
              size={22}
              color={tintColor}
              weight={isFocused ? 'bold' : 'regular'}
            />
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
    };

    const addDescriptor = addRoute ? descriptors[addRoute.key] : undefined;
    const handleAddPress = () => {
      if (!addRoute) return;
      navigation.emit({
        type: 'tabPress',
        target: addRoute.key,
        canPreventDefault: true,
      });
    };
    const handleAddLongPress = () => {
      if (!addRoute) return;
      navigation.emit({
        type: 'tabLongPress',
        target: addRoute.key,
      });
    };

    return (
      <View
        pointerEvents="box-none"
        className="px-3 flex-row items-end gap-2.5"
        style={{
          paddingBottom: Math.max(insets.bottom, 12),
          paddingTop: 6,
        }}
      >
        <View
          className="flex-1 flex-row items-center rounded-full px-1.5"
          style={{
            backgroundColor: chrome,
            borderColor: chromeBorder,
            borderWidth: 1,
            ...Platform.select({
              ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 8 },
                shadowOpacity: 0.16,
                shadowRadius: 14,
              },
              android: {
                elevation: 8,
              },
            }),
          }}
        >
          {navRoutes.map(renderFloatingTab)}
        </View>

        {addRoute || floatingSparky ? (
          <View pointerEvents="box-none" className="items-center shrink-0">
            {floatingSparky ? (
              <TouchableOpacity
                testID="floating-sparky-button"
                accessibilityRole="button"
                accessibilityLabel={t('navigation.drawer.askSparky', {
                  defaultValue: 'Ask Sparky',
                })}
                onPress={floatingSparky.onPress}
                activeOpacity={0.85}
                className="w-12 h-12 rounded-full items-center justify-center mb-2.5"
                style={{
                  backgroundColor: chrome,
                  borderWidth: 1.5,
                  borderColor: withAlpha(accentPrimary, 0.45),
                  ...Platform.select({
                    ios: {
                      shadowColor: '#000',
                      shadowOffset: { width: 0, height: 6 },
                      shadowOpacity: 0.18,
                      shadowRadius: 10,
                    },
                    android: {
                      elevation: 6,
                    },
                  }),
                }}
              >
                <SparkyStarIcon size={22} color={accentPrimary} />
                {(floatingSparky.unreadCount ?? 0) > 0 ? (
                  <View className="absolute -top-1 -right-1 h-5 min-w-5 rounded-full bg-red-500 items-center justify-center px-1">
                    <Text className="text-[10px] font-bold text-white">
                      {(floatingSparky.unreadCount ?? 0) > 9
                        ? '9+'
                        : floatingSparky.unreadCount}
                    </Text>
                  </View>
                ) : null}
              </TouchableOpacity>
            ) : null}

            {addRoute ? (
              <TouchableOpacity
                testID="floating-tab-add"
                accessibilityRole="button"
                accessibilityLabel={
                  addDescriptor?.options.tabBarAccessibilityLabel ??
                  t('navigation.add', { defaultValue: 'Add' })
                }
                onPress={handleAddPress}
                onLongPress={handleAddLongPress}
                activeOpacity={0.85}
                className="w-14 h-14 rounded-full items-center justify-center"
                style={{
                  backgroundColor: accentFill,
                  ...Platform.select({
                    ios: {
                      shadowColor: '#000',
                      shadowOffset: { width: 0, height: 8 },
                      shadowOpacity: 0.24,
                      shadowRadius: 12,
                    },
                    android: {
                      elevation: 8,
                    },
                  }),
                }}
              >
                <Icon name="add" size={26} color={onAccent} weight="bold" />
              </TouchableOpacity>
            ) : null}
          </View>
        ) : null}
      </View>
    );
  }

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
        <View key={route.key} className="flex-1 items-center justify-end pb-1">
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={
              options.tabBarAccessibilityLabel ??
              t('navigation.add', { defaultValue: 'Add' })
            }
            onPress={onPress}
            onLongPress={onLongPress}
            activeOpacity={0.8}
            className="w-14 h-14 rounded-full items-center justify-center -mt-5"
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
            <Icon name="add" size={28} color={onAccent} weight="bold" />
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
        className="flex-1 items-center justify-center pt-2 pb-1 gap-1"
      >
        {iconName && (
          <Icon
            name={iconName}
            size={23}
            color={tintColor}
            weight={isFocused ? 'bold' : 'regular'}
          />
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
