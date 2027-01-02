import React, { useEffect, useState } from 'react';
import {
  BackHandler,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import Constants from 'expo-constants';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useQuery } from '@tanstack/react-query';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useCSSVariable } from 'uniwind';
import { loggingStreakResponseSchema } from '@workspace/shared';
import {
  useMobileNavDrawer,
  type ShellTabName,
} from '../contexts/MobileNavDrawerContext';
import { useServerConnection, useProfile } from '../hooks';
import { useAchievementsStatus } from '../hooks/useAchievements';
import { useCoachUnread } from '../hooks/useCoaches';
import { useDiscreetMode } from '../hooks/useDiscreetMode';
import { useMobileFeatures, useRecipesTabOn } from '../hooks/useMobileFeatures';
import { useSocialStatus } from '../hooks/useSocial';
import { apiFetch } from '../services/api/apiClient';
import { useThemeAppearance } from '../services/themeService';
import type { RootStackParamList } from '../types/navigation';
import { withAlpha } from '../utils/colors';
import Icon, { type IconName } from './Icon';

interface DrawerItem {
  key: string;
  label: string;
  icon: IconName;
  active?: boolean;
  badge?: string;
  onPress: () => void;
}

interface DrawerSection {
  key: string;
  title: string;
  items: DrawerItem[];
}

interface MobileNavDrawerProps {
  onSelectTab: (tab: ShellTabName) => void;
  /** Bottom sheet keeps every destination in one-handed thumb reach; drawer slides from the left edge. */
  presentation?: 'sheet' | 'drawer';
}

const ANIMATION_MS = 220;

const MobileNavDrawer: React.FC<MobileNavDrawerProps> = ({
  onSelectTab,
  presentation = 'sheet',
}) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const drawerWidth = Math.min(312, Math.round(windowWidth * 0.84));
  const sheetMaxHeight = Math.round(windowHeight * 0.78);
  const isSheet = presentation === 'sheet';
  const reducedMotion = useReducedMotion();
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { isOpen, activeTab, closeDrawer } = useMobileNavDrawer();
  const { showStreakInDrawer } = useThemeAppearance();
  const { isConnected } = useServerConnection();
  const { profile } = useProfile();
  const { isEnabled: isFeatureOn } = useMobileFeatures();
  const recipesTabOn = useRecipesTabOn();
  const { discreetMode } = useDiscreetMode();
  const achievements = useAchievementsStatus();
  const social = useSocialStatus();
  const { data: coachUnread } = useCoachUnread();
  const coachUnreadTotal = coachUnread?.total ?? 0;
  const newestCoachId = [...(coachUnread?.by_coach ?? [])].sort((a, b) =>
    b.latest_at.localeCompare(a.latest_at)
  )[0]?.coach_id;

  const { data: streakData } = useQuery({
    queryKey: ['drawer', 'logging-streak'],
    enabled: isOpen && showStreakInDrawer && isConnected,
    staleTime: 1000 * 60 * 10,
    queryFn: async () =>
      loggingStreakResponseSchema.parse(
        await apiFetch<unknown>({
          endpoint: '/api/v2/reports/logging-streak',
          serviceName: 'Reports API',
          operation: 'fetch logging streak',
        })
      ),
  });

  const [
    accentPrimary,
    accentFill,
    onAccent,
    textPrimary,
    textSecondary,
    textMuted,
    borderSubtle,
    surfaceColor,
    raisedColor,
  ] = useCSSVariable([
    '--color-accent-primary',
    '--color-accent-fill',
    '--color-on-accent',
    '--color-text-primary',
    '--color-text-secondary',
    '--color-text-muted',
    '--color-border-subtle',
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

  // Keep mounted while animating closed so the slide-out transition finishes cleanly.
  const [rendered, setRendered] = useState(isOpen);
  const progress = useSharedValue(isOpen ? 1 : 0);

  useEffect(() => {
    if (isOpen) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setRendered(true);
      progress.value = withTiming(1, {
        duration: reducedMotion ? 0 : ANIMATION_MS,
        easing: Easing.out(Easing.cubic),
      });
      return undefined;
    }

    progress.value = withTiming(0, {
      duration: reducedMotion ? 0 : ANIMATION_MS,
      easing: Easing.in(Easing.cubic),
    });
    const timer = setTimeout(
      () => setRendered(false),
      reducedMotion ? 0 : ANIMATION_MS + 20
    );
    return () => clearTimeout(timer);
  }, [isOpen, progress, reducedMotion]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        closeDrawer();
        return true;
      }
    );
    return () => subscription.remove();
  }, [isOpen, closeDrawer]);

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: progress.value * 0.48,
  }));

  const panelStyle = useAnimatedStyle(() => {
    if (isSheet) {
      return {
        transform: [{ translateY: (1 - progress.value) * sheetMaxHeight }],
      };
    }
    return {
      transform: [{ translateX: (progress.value - 1) * drawerWidth }],
    };
  });

  if (!rendered) return null;

  const goTab = (tab: ShellTabName) => {
    closeDrawer();
    onSelectTab(tab);
  };

  const goRoute = (
    route:
      | 'Chat'
      | 'FastingDetail'
      | 'MindfulnessDetail'
      | 'FoodsLibrary'
      | 'MealsLibrary'
      | 'MealPlans'
      | 'ShoppingList'
      | 'ExercisesLibrary'
      | 'WorkoutPresetsLibrary'
      | 'WorkoutPlans'
      | 'MedicationsList'
      | 'BloodPressure'
      | 'LabResults'
      | 'Immunizations'
      | 'Injuries'
      | 'Bowel'
      | 'CycleHub'
      | 'Reports'
      | 'Races'
      | 'CompareReport'
      | 'PersonalRecords'
      | 'Achievements'
      | 'Social'
      | 'Challenges'
      | 'WhatsNew'
  ) => {
    closeDrawer();
    navigation.navigate(route as never);
  };

  const dailyItems: DrawerItem[] = [
    {
      key: 'overview',
      label: t('navigation.overview', { defaultValue: 'Overview' }),
      icon: 'tab-dashboard',
      active: activeTab === 'Dashboard',
      onPress: () => goTab('Dashboard'),
    },
    {
      key: 'diary',
      label: t('navigation.diary', { defaultValue: 'Diary' }),
      icon: 'book',
      active: activeTab === 'Diary',
      onPress: () => goTab('Diary'),
    },
    ...(isConnected
      ? [
          {
            key: 'chat',
            label: t('navigation.drawer.askSparky', {
              defaultValue: 'Ask Sparky',
            }),
            icon: 'sparkles' as IconName,
            badge:
              coachUnreadTotal > 0
                ? coachUnreadTotal > 9
                  ? '9+'
                  : String(coachUnreadTotal)
                : undefined,
            onPress: () => {
              closeDrawer();
              navigation.navigate(
                'Chat',
                newestCoachId ? { coachId: newestCoachId } : undefined
              );
            },
          },
        ]
      : []),
    ...(isConnected && isFeatureOn('fasting')
      ? [
          {
            key: 'fasting',
            label: t('navigation.drawer.fasting', { defaultValue: 'Fasting' }),
            icon: 'timer' as IconName,
            onPress: () => goRoute('FastingDetail'),
          },
        ]
      : []),
    ...(isConnected && isFeatureOn('mindfulness')
      ? [
          {
            key: 'mindfulness',
            label: t('navigation.drawer.mindfulness', {
              defaultValue: 'Mindfulness',
            }),
            icon: 'mood' as IconName,
            onPress: () => goRoute('MindfulnessDetail'),
          },
        ]
      : []),
  ];

  const libraryItems: DrawerItem[] = [
    {
      key: 'libraryHub',
      label: recipesTabOn
        ? t('recipes.tab.title', { defaultValue: 'Recipes' })
        : t('navigation.library', { defaultValue: 'Library' }),
      icon: recipesTabOn ? 'food' : 'tab-library',
      active: activeTab === 'Library',
      onPress: () => goTab('Library'),
    },
    ...(isConnected
      ? [
          {
            key: 'foods',
            label: t('screens.library.foods', { defaultValue: 'Foods' }),
            icon: 'food' as IconName,
            onPress: () => goRoute('FoodsLibrary'),
          },
          {
            key: 'meals',
            label: t('navigation.drawer.mealsAndRecipes', {
              defaultValue: 'Meals & Recipes',
            }),
            icon: 'meal' as IconName,
            onPress: () => goRoute('MealsLibrary'),
          },
          {
            key: 'mealPlans',
            label: t('screens.library.mealPlans', {
              defaultValue: 'Meal plans',
            }),
            icon: 'calendar' as IconName,
            onPress: () => goRoute('MealPlans'),
          },
          {
            key: 'shoppingList',
            label: t('screens.library.shoppingList', {
              defaultValue: 'Shopping list',
            }),
            icon: 'list' as IconName,
            onPress: () => goRoute('ShoppingList'),
          },
          {
            key: 'exercises',
            label: t('screens.library.exercises', {
              defaultValue: 'Exercises',
            }),
            icon: 'exercise-weights' as IconName,
            onPress: () => goRoute('ExercisesLibrary'),
          },
          {
            key: 'workoutPresets',
            label: t('screens.library.workoutPresets', {
              defaultValue: 'Workout presets',
            }),
            icon: 'bookmark-filled' as IconName,
            onPress: () => goRoute('WorkoutPresetsLibrary'),
          },
          {
            key: 'workoutPlans',
            label: t('screens.library.workoutPlans', {
              defaultValue: 'Workout plans',
            }),
            icon: 'workout-settings' as IconName,
            onPress: () => goRoute('WorkoutPlans'),
          },
        ]
      : []),
  ];

  const healthItems: DrawerItem[] = isConnected
    ? [
        ...(isFeatureOn('medications')
          ? [
              {
                key: 'medications',
                label: t('screens.library.medications', {
                  defaultValue: 'Medications',
                }),
                icon: 'medication' as IconName,
                onPress: () => goRoute('MedicationsList'),
              },
            ]
          : []),
        ...(isFeatureOn('bloodPressure')
          ? [
              {
                key: 'bloodPressure',
                label: t('screens.library.bloodPressure', {
                  defaultValue: 'Blood pressure',
                }),
                icon: 'blood-pressure' as IconName,
                onPress: () => goRoute('BloodPressure'),
              },
            ]
          : []),
        ...(isFeatureOn('labResults')
          ? [
              {
                key: 'labResults',
                label: t('screens.library.labResults', {
                  defaultValue: 'Lab results',
                }),
                icon: 'lab-results' as IconName,
                onPress: () => goRoute('LabResults'),
              },
            ]
          : []),
        ...(isFeatureOn('immunizations')
          ? [
              {
                key: 'immunizations',
                label: t('screens.library.immunizations', {
                  defaultValue: 'Immunizations',
                }),
                icon: 'immunizations' as IconName,
                onPress: () => goRoute('Immunizations'),
              },
            ]
          : []),
        ...(isFeatureOn('injuries')
          ? [
              {
                key: 'injuries',
                label: t('injuries.title', { defaultValue: 'Injuries' }),
                icon: 'injuries' as IconName,
                onPress: () => goRoute('Injuries'),
              },
            ]
          : []),
        ...(isFeatureOn('bowelTracking')
          ? [
              {
                key: 'bowel',
                label: t('bowel.title', { defaultValue: 'Bowel movements' }),
                icon: 'bowel' as IconName,
                onPress: () => goRoute('Bowel'),
              },
            ]
          : []),
        ...(isFeatureOn('cycle')
          ? [
              {
                key: 'cycle',
                label: discreetMode
                  ? t('settings.rows.wellness', { defaultValue: 'Wellness' })
                  : t('settings.rows.cyclePregnancy', {
                      defaultValue: 'Cycle & Pregnancy',
                    }),
                icon: 'wellness' as IconName,
                onPress: () => goRoute('CycleHub'),
              },
            ]
          : []),
      ]
    : [];

  const insightItems: DrawerItem[] = isConnected
    ? [
        {
          key: 'reports',
          label: t('screens.library.reports', { defaultValue: 'Reports' }),
          icon: 'chart-bar',
          onPress: () => goRoute('Reports'),
        },
        {
          key: 'compare',
          label: t('reports.compare', { defaultValue: 'Compare' }),
          icon: 'swap-vertical',
          onPress: () => goRoute('CompareReport'),
        },
        {
          key: 'personalRecords',
          label: t('screens.library.personalRecords', {
            defaultValue: 'Personal records',
          }),
          icon: 'trophy',
          onPress: () => goRoute('PersonalRecords'),
        },
        {
          key: 'races',
          label: t('screens.library.races', { defaultValue: 'Races' }),
          icon: 'page-fitness',
          onPress: () => goRoute('Races'),
        },
        ...(achievements.isAvailable
          ? [
              {
                key: 'achievements',
                label: t('achievements.title', {
                  defaultValue: 'Achievements',
                }),
                icon: 'medal' as IconName,
                onPress: () => goRoute('Achievements'),
              },
            ]
          : []),
        ...(social.isAvailable
          ? [
              {
                key: 'social',
                label: t('social.title', { defaultValue: 'Social' }),
                icon: 'people' as IconName,
                onPress: () => goRoute('Social'),
              },
            ]
          : []),
        {
          key: 'challenges',
          label: t('screens.library.challenges', {
            defaultValue: 'Challenges',
          }),
          icon: 'trophy-outline',
          onPress: () => goRoute('Challenges'),
        },
      ]
    : [];

  const sections: DrawerSection[] = [
    {
      key: 'daily',
      title: t('navigation.drawer.sections.daily', { defaultValue: 'Daily' }),
      items: dailyItems,
    },
    {
      key: 'library',
      title: t('navigation.drawer.sections.library', {
        defaultValue: 'Library',
      }),
      items: libraryItems,
    },
    ...(healthItems.length > 0
      ? [
          {
            key: 'health',
            title: t('navigation.drawer.sections.health', {
              defaultValue: 'Health',
            }),
            items: healthItems,
          },
        ]
      : []),
    ...(insightItems.length > 0
      ? [
          {
            key: 'insights',
            title: t('navigation.drawer.sections.insights', {
              defaultValue: 'Insights',
            }),
            items: insightItems,
          },
        ]
      : []),
  ];

  const appVersion = Constants.expoConfig?.version ?? '';
  const currentStreak = streakData?.current ?? 0;
  const userSubtitle =
    profile?.full_name?.trim() ||
    t('navigation.drawer.subtitle', { defaultValue: 'Health & Diary' });

  // In bottom-sheet mode, Overview/Diary/Library are already pinned on the dock
  // below, so only show destinations that aren't already one tap away.
  const sheetSections: DrawerSection[] = [
    ...(dailyItems.filter(
      (item) => item.key !== 'overview' && item.key !== 'diary'
    ).length > 0
      ? [
          {
            key: 'daily',
            title: t('navigation.drawer.sections.daily', {
              defaultValue: 'Daily',
            }),
            items: dailyItems.filter(
              (item) => item.key !== 'overview' && item.key !== 'diary'
            ),
          },
        ]
      : []),
    ...(healthItems.length > 0
      ? [
          {
            key: 'health',
            title: t('navigation.drawer.sections.health', {
              defaultValue: 'Health',
            }),
            items: healthItems,
          },
        ]
      : []),
    ...(insightItems.length > 0
      ? [
          {
            key: 'insights',
            title: t('navigation.drawer.sections.insights', {
              defaultValue: 'Insights',
            }),
            items: insightItems,
          },
        ]
      : []),
    ...(libraryItems.filter((item) => item.key !== 'libraryHub').length > 0
      ? [
          {
            key: 'library',
            title: t('navigation.drawer.sections.library', {
              defaultValue: 'Library',
            }),
            items: libraryItems.filter((item) => item.key !== 'libraryHub'),
          },
        ]
      : []),
  ];

  if (isSheet) {
    return (
      <View
        testID="mobile-nav-drawer"
        pointerEvents={isOpen ? 'auto' : 'none'}
        style={[StyleSheet.absoluteFill, { zIndex: 90 }]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('navigation.closeMenu', {
            defaultValue: 'Close navigation menu',
          })}
          onPress={closeDrawer}
          style={StyleSheet.absoluteFill}
        >
          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              { backgroundColor: '#000000' },
              backdropStyle,
            ]}
          />
        </Pressable>

        <Animated.View
          style={[
            {
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              maxHeight: sheetMaxHeight,
              backgroundColor: surfaceColor,
              borderTopLeftRadius: 28,
              borderTopRightRadius: 28,
              borderTopWidth: 1,
              borderTopColor: borderSubtle,
              paddingBottom: Math.max(insets.bottom, 12),
            },
            panelStyle,
          ]}
        >
          {/* Grab handle */}
          <View className="items-center pt-2.5 pb-1">
            <View
              className="h-1 w-10 rounded-full"
              style={{ backgroundColor: borderSubtle }}
            />
          </View>

          {/* Compact header */}
          <View
            className="flex-row items-center justify-between px-4 pt-1 pb-3"
            style={{ borderBottomWidth: 1, borderBottomColor: borderSubtle }}
          >
            <View className="flex-row items-center gap-2.5 flex-1 min-w-0">
              <View
                className="h-9 w-9 rounded-xl items-center justify-center"
                style={{ backgroundColor: accentFill }}
              >
                <Icon
                  name="exercise"
                  size={18}
                  color={onAccent}
                  weight="bold"
                />
              </View>
              <View className="flex-1 min-w-0">
                <Text
                  className="text-base font-bold text-text-primary"
                  numberOfLines={1}
                >
                  {/* i18n-audit-ignore-next-line hardcoded-ui-text -- Brand name */}
                  SparkyFitness
                </Text>
                <Text
                  className="text-xs font-medium text-text-secondary"
                  numberOfLines={1}
                >
                  {userSubtitle}
                </Text>
              </View>
            </View>

            <View className="flex-row items-center gap-2 shrink-0">
              {showStreakInDrawer && isConnected && currentStreak > 0 ? (
                <Pressable
                  testID="drawer-streak-card"
                  accessibilityRole="button"
                  onPress={() => {
                    closeDrawer();
                    navigation.navigate('ShareCard', {
                      request: { kind: 'streak' },
                    });
                  }}
                  className="flex-row items-center gap-1 rounded-full px-2.5 py-1.5"
                  style={{
                    backgroundColor: withAlpha(accentPrimary, 0.14),
                    borderWidth: 1,
                    borderColor: withAlpha(accentPrimary, 0.25),
                  }}
                >
                  <Icon name="exercise" size={14} color={accentPrimary} />
                  <Text
                    className="text-xs font-bold"
                    style={{ color: accentPrimary }}
                  >
                    {t('navigation.drawer.streakDays', {
                      count: currentStreak,
                      defaultValue: '{{count}} day streak',
                      defaultValue_one: '{{count}} day streak',
                      defaultValue_other: '{{count}} day streak',
                    })}
                  </Text>
                </Pressable>
              ) : null}

              <Pressable
                testID="mobile-nav-drawer-close"
                accessibilityRole="button"
                accessibilityLabel={t('navigation.closeMenu', {
                  defaultValue: 'Close navigation menu',
                })}
                onPress={closeDrawer}
                className="h-9 w-9 rounded-full items-center justify-center"
                style={{ backgroundColor: raisedColor }}
              >
                <Icon name="close" size={18} color={textSecondary} />
              </Pressable>
            </View>
          </View>

          {/* Thumb-reachable 2-column destination grid */}
          <ScrollView
            contentContainerStyle={{
              paddingHorizontal: 16,
              paddingVertical: 14,
              gap: 16,
            }}
            showsVerticalScrollIndicator={false}
          >
            {sheetSections.map((section) => (
              <View key={section.key} className="gap-2">
                <Text className="px-1 text-[11px] font-bold uppercase tracking-wider text-text-muted">
                  {section.title}
                </Text>
                <View className="flex-row flex-wrap justify-between gap-y-2">
                  {section.items.map((item) => (
                    <Pressable
                      key={item.key}
                      testID={`drawer-item-${item.key}`}
                      accessibilityRole="button"
                      onPress={item.onPress}
                      className="w-[48.8%] flex-row items-center gap-2.5 rounded-2xl px-3 py-3"
                      style={({ pressed }) => ({
                        backgroundColor: pressed
                          ? withAlpha(accentPrimary, 0.12)
                          : raisedColor,
                        borderWidth: 1,
                        borderColor: borderSubtle,
                      })}
                    >
                      <View
                        className="h-8 w-8 rounded-xl items-center justify-center shrink-0"
                        style={{
                          backgroundColor: withAlpha(accentPrimary, 0.12),
                        }}
                      >
                        <Icon
                          name={item.icon}
                          size={17}
                          color={accentPrimary}
                        />
                      </View>
                      <Text
                        className="flex-1 text-sm font-semibold text-text-primary"
                        numberOfLines={1}
                      >
                        {item.label}
                      </Text>
                      {item.badge ? (
                        <View
                          className="h-5 min-w-5 rounded-full items-center justify-center px-1.5"
                          style={{ backgroundColor: accentFill }}
                        >
                          <Text
                            className="text-[11px] font-bold"
                            style={{ color: onAccent }}
                          >
                            {item.badge}
                          </Text>
                        </View>
                      ) : null}
                    </Pressable>
                  ))}
                </View>
              </View>
            ))}
          </ScrollView>

          {/* Pinned thumb footer: Settings + What's New */}
          <View
            className="px-4 pt-3 gap-2.5"
            style={{ borderTopWidth: 1, borderTopColor: borderSubtle }}
          >
            <Pressable
              testID="drawer-item-settings"
              accessibilityRole="button"
              accessibilityState={
                activeTab === 'Settings' ? { selected: true } : undefined
              }
              onPress={() => goTab('Settings')}
              className="flex-row items-center justify-between rounded-2xl px-4 py-3"
              style={({ pressed }) => ({
                backgroundColor:
                  activeTab === 'Settings'
                    ? withAlpha(accentPrimary, 0.14)
                    : pressed
                      ? withAlpha(accentPrimary, 0.08)
                      : raisedColor,
                borderWidth: 1,
                borderColor:
                  activeTab === 'Settings' ? accentPrimary : borderSubtle,
              })}
            >
              <View className="flex-row items-center gap-3">
                <Icon
                  name="settings"
                  size={20}
                  color={
                    activeTab === 'Settings' ? accentPrimary : textSecondary
                  }
                  weight={activeTab === 'Settings' ? 'semibold' : 'regular'}
                />
                <Text
                  className="text-base font-semibold"
                  style={{
                    color:
                      activeTab === 'Settings' ? accentPrimary : textPrimary,
                  }}
                >
                  {t('navigation.settings', { defaultValue: 'Settings' })}
                </Text>
              </View>
              <Icon
                name="chevron-forward"
                size={18}
                color={activeTab === 'Settings' ? accentPrimary : textMuted}
              />
            </Pressable>

            <View className="flex-row items-center justify-between px-1">
              {appVersion ? (
                <Text className="text-xs text-text-muted">
                  {t('navigation.drawer.version', {
                    version: appVersion,
                    defaultValue: 'v{{version}}',
                  })}
                </Text>
              ) : (
                <View />
              )}
              <Pressable
                accessibilityRole="button"
                onPress={() => goRoute('WhatsNew')}
                className="flex-row items-center gap-1.5 rounded-full px-3 py-1 shrink-0"
                style={{ backgroundColor: raisedColor }}
              >
                <Icon name="whats-new" size={12} color={textMuted} />
                <Text
                  className="text-xs font-medium text-text-secondary"
                  numberOfLines={1}
                >
                  {t('settings.rows.whatsNew', { defaultValue: "What's New" })}
                </Text>
              </Pressable>
            </View>
          </View>
        </Animated.View>
      </View>
    );
  }

  return (
    <View
      testID="mobile-nav-drawer"
      pointerEvents={isOpen ? 'auto' : 'none'}
      style={[StyleSheet.absoluteFill, { zIndex: 90 }]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('navigation.closeMenu', {
          defaultValue: 'Close navigation menu',
        })}
        onPress={closeDrawer}
        style={StyleSheet.absoluteFill}
      >
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: '#000000' },
            backdropStyle,
          ]}
        />
      </Pressable>

      <Animated.View
        style={[
          {
            position: 'absolute',
            top: 0,
            bottom: 0,
            left: 0,
            width: drawerWidth,
            backgroundColor: surfaceColor,
            borderRightWidth: 1,
            borderRightColor: borderSubtle,
            paddingTop: insets.top + 12,
            paddingBottom: Math.max(insets.bottom, 12),
          },
          panelStyle,
        ]}
      >
        {/* Brand header */}
        <View
          className="flex-row items-center justify-between px-4 pb-3.5"
          style={{ borderBottomWidth: 1, borderBottomColor: borderSubtle }}
        >
          <View className="flex-row items-center gap-3 flex-1 min-w-0">
            <View
              className="h-10 w-10 rounded-xl items-center justify-center"
              style={{ backgroundColor: accentFill }}
            >
              <Icon name="exercise" size={20} color={onAccent} weight="bold" />
            </View>
            <View className="flex-1 min-w-0">
              <Text
                className="text-base font-bold text-text-primary"
                numberOfLines={1}
              >
                {/* i18n-audit-ignore-next-line hardcoded-ui-text -- Brand name */}
                SparkyFitness
              </Text>
              <Text
                className="text-xs font-medium text-text-secondary"
                numberOfLines={1}
              >
                {userSubtitle}
              </Text>
            </View>
          </View>
          <Pressable
            testID="mobile-nav-drawer-close"
            accessibilityRole="button"
            accessibilityLabel={t('navigation.closeMenu', {
              defaultValue: 'Close navigation menu',
            })}
            onPress={closeDrawer}
            className="h-9 w-9 rounded-full items-center justify-center"
            style={{ backgroundColor: raisedColor }}
          >
            <Icon name="close" size={18} color={textSecondary} />
          </Pressable>
        </View>

        {/* Scrollable nav groups */}
        <ScrollView
          className="flex-1"
          contentContainerStyle={{
            paddingHorizontal: 12,
            paddingVertical: 12,
            gap: 16,
          }}
          showsVerticalScrollIndicator={false}
        >
          {sections.map((section) => (
            <View key={section.key} className="gap-1">
              <Text className="px-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-text-muted">
                {section.title}
              </Text>
              {section.items.map((item) => {
                const active = Boolean(item.active);
                return (
                  <Pressable
                    key={item.key}
                    testID={`drawer-item-${item.key}`}
                    accessibilityRole="button"
                    accessibilityState={active ? { selected: true } : undefined}
                    onPress={item.onPress}
                    className="flex-row items-center gap-3 rounded-xl px-3 py-2.5"
                    style={({ pressed }) => ({
                      backgroundColor: active
                        ? withAlpha(accentPrimary, 0.14)
                        : pressed
                          ? raisedColor
                          : 'transparent',
                    })}
                  >
                    <Icon
                      name={item.icon}
                      size={20}
                      color={active ? accentPrimary : textSecondary}
                      weight={active ? 'semibold' : 'regular'}
                    />
                    <Text
                      className={`flex-1 text-[15px] ${
                        active ? 'font-semibold' : 'font-medium'
                      }`}
                      style={{ color: active ? accentPrimary : textPrimary }}
                      numberOfLines={1}
                    >
                      {item.label}
                    </Text>
                    {item.badge ? (
                      <View
                        className="h-5 min-w-5 rounded-full items-center justify-center px-1.5"
                        style={{ backgroundColor: accentFill }}
                      >
                        <Text
                          className="text-[11px] font-bold"
                          style={{ color: onAccent }}
                        >
                          {item.badge}
                        </Text>
                      </View>
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
          ))}
        </ScrollView>

        {/* Pinned footer */}
        <View
          className="px-3 pt-2.5 gap-2"
          style={{ borderTopWidth: 1, borderTopColor: borderSubtle }}
        >
          {showStreakInDrawer && isConnected && currentStreak > 0 ? (
            <Pressable
              testID="drawer-streak-card"
              accessibilityRole="button"
              onPress={() => {
                closeDrawer();
                navigation.navigate('ShareCard', {
                  request: { kind: 'streak' },
                });
              }}
              className="flex-row items-center gap-2.5 rounded-xl px-3 py-2"
              style={{
                backgroundColor: withAlpha(accentPrimary, 0.12),
                borderWidth: 1,
                borderColor: withAlpha(accentPrimary, 0.25),
              }}
            >
              <Icon name="exercise" size={18} color={accentPrimary} />
              <View className="flex-1 min-w-0">
                <Text
                  className="text-xs font-bold"
                  style={{ color: accentPrimary }}
                  numberOfLines={1}
                >
                  {t('navigation.drawer.streakDays', {
                    count: currentStreak,
                    defaultValue: '{{count}} day streak',
                    defaultValue_one: '{{count}} day streak',
                    defaultValue_other: '{{count}} day streak',
                  })}
                </Text>
                <Text
                  className="text-[11px] text-text-secondary"
                  numberOfLines={1}
                >
                  {t('navigation.drawer.streakLabel', {
                    defaultValue: 'Logging streak',
                  })}
                </Text>
              </View>
              <Icon name="chevron-forward" size={14} color={accentPrimary} />
            </Pressable>
          ) : null}

          <Pressable
            testID="drawer-item-settings"
            accessibilityRole="button"
            accessibilityState={
              activeTab === 'Settings' ? { selected: true } : undefined
            }
            onPress={() => goTab('Settings')}
            className="flex-row items-center gap-3 rounded-xl px-3 py-2.5"
            style={({ pressed }) => ({
              backgroundColor:
                activeTab === 'Settings'
                  ? withAlpha(accentPrimary, 0.14)
                  : pressed
                    ? raisedColor
                    : 'transparent',
            })}
          >
            <Icon
              name="settings"
              size={20}
              color={activeTab === 'Settings' ? accentPrimary : textSecondary}
              weight={activeTab === 'Settings' ? 'semibold' : 'regular'}
            />
            <Text
              className={`flex-1 text-[15px] ${
                activeTab === 'Settings' ? 'font-semibold' : 'font-medium'
              }`}
              style={{
                color: activeTab === 'Settings' ? accentPrimary : textPrimary,
              }}
            >
              {t('navigation.settings', { defaultValue: 'Settings' })}
            </Text>
          </Pressable>

          <View className="flex-row items-center justify-between px-3 pt-0.5">
            {appVersion ? (
              <Text className="text-xs text-text-muted">
                {t('navigation.drawer.version', {
                  version: appVersion,
                  defaultValue: 'v{{version}}',
                })}
              </Text>
            ) : (
              <View />
            )}
            <Pressable
              accessibilityRole="button"
              onPress={() => goRoute('WhatsNew')}
              className="flex-row items-center gap-1.5 rounded-full px-3 py-1 shrink-0"
              style={{ backgroundColor: raisedColor }}
            >
              <Icon name="whats-new" size={12} color={textMuted} />
              <Text
                className="text-xs font-medium text-text-secondary"
                numberOfLines={1}
              >
                {t('settings.rows.whatsNew', { defaultValue: "What's New" })}
              </Text>
            </Pressable>
          </View>
        </View>
      </Animated.View>
    </View>
  );
};

export default MobileNavDrawer;
