import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Pressable,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCSSVariable } from 'uniwind';

import { useScreenHeader } from '../hooks/useScreenHeader';
import { useDailySummary } from '../hooks/useDailySummary';
import { useEnergyUnit } from '../hooks/useEnergyUnit';
import { useNutrientDisplayPreferences } from '../hooks/useNutrientDisplayPreferences';
import { useCustomNutrients } from '../hooks/useCustomNutrients';
import { useServerConnection } from '../hooks/useServerConnection';
import { usePreferences } from '../hooks/usePreferences';
import { useFoodLoggingPreferences } from '../hooks/useFoodLoggingPreferences';
import {
  NUTRIENT_DISPLAY_MODES,
  toDisplayCarbs,
  type NutrientDisplayMode,
} from '@workspace/shared';
import { useActiveWorkoutBarPadding } from '../components/ActiveWorkoutBar';
import { NUTRIENT_META, getNutrientLabel } from '../constants/nutrients';
import NutritionMacroCard from '../components/NutritionMacroCard';
import { VIVID_NUTRIENT_COLORS } from '../components/OverviewNutritionCard';
import StatusView from '../components/StatusView';
import WeeklyCalorieBudgetCard from '../components/WeeklyCalorieBudgetCard';
import Icon from '../components/Icon';
import { withAlpha } from '../utils/colors';
import { energyUnitLabel, formatEnergyNumber } from '../utils/energyUnit';
import {
  formatNutrientAmount,
  formatNutrientGoalProgress,
} from '../utils/nutrientLocalization';
import { dayCustomNutrient, dayStandardNutrient } from '../utils/nutrientUtils';
import type { RootStackScreenProps } from '../types/navigation';

type DailyNutritionDetailsScreenProps =
  RootStackScreenProps<'DailyNutritionDetails'>;

type GlycemicIndexValue =
  'None' | 'Very Low' | 'Low' | 'Medium' | 'High' | 'Very High';

/**
 * The API/database constrains glycemic_index to a controlled classification enum.
 * Keep the persisted value unchanged and localize only its presentation label.
 * Unknown future values remain readable rather than leaking an i18n key.
 */
export function getGlycemicIndexLabel(
  t: (key: string, options: { defaultValue: string }) => string,
  value: string
): string {
  switch (value as GlycemicIndexValue) {
    case 'None':
      return t('nutrients.glycemicIndexNone', { defaultValue: 'None' });
    case 'Very Low':
      return t('nutrients.glycemicIndexVeryLow', { defaultValue: 'Very Low' });
    case 'Low':
      return t('nutrients.glycemicIndexLow', { defaultValue: 'Low' });
    case 'Medium':
      return t('nutrients.glycemicIndexMedium', { defaultValue: 'Medium' });
    case 'High':
      return t('nutrients.glycemicIndexHigh', { defaultValue: 'High' });
    case 'Very High':
      return t('nutrients.glycemicIndexVeryHigh', {
        defaultValue: 'Very High',
      });
    default:
      return value;
  }
}

const DailyNutritionDetailsScreen: React.FC<
  DailyNutritionDetailsScreenProps
> = ({ route, navigation }) => {
  const { t } = useTranslation();
  const { date } = route.params;
  const insets = useSafeAreaInsets();
  const activeWorkoutBarPadding = useActiveWorkoutBarPadding('stack');
  const { isConnected } = useServerConnection();

  const { preferences: userPreferences } = usePreferences();
  const {
    carbDisplayBasis,
    nutrientDisplayMode = 'consumed',
    setNutrientDisplayMode,
  } = useFoodLoggingPreferences();
  const [prevDisplayMode, setPrevDisplayMode] = useState(nutrientDisplayMode);
  const [modeOverride, setModeOverride] = useState<NutrientDisplayMode | null>(
    null
  );
  if (prevDisplayMode !== nutrientDisplayMode) {
    setPrevDisplayMode(nutrientDisplayMode);
    setModeOverride(null);
  }
  const activeMode = modeOverride ?? nutrientDisplayMode;
  const energyUnit = useEnergyUnit();
  const showNetCarbs =
    userPreferences?.show_net_carbs === true ||
    carbDisplayBasis === 'excluding_fiber';
  const { summary, isLoading, isError } = useDailySummary({ date });
  const { preferences } = useNutrientDisplayPreferences({
    enabled: isConnected,
  });
  const { customNutrients: customDefs } = useCustomNutrients({
    enabled: isConnected,
  });

  const [accentColor, progressTrackColor, dangerColor] = useCSSVariable([
    '--color-accent-primary',
    '--color-progress-track',
    '--color-icon-danger',
  ]) as [string, string, string];
  const fiberColor = useCSSVariable('--color-macro-fiber') as string;

  const cycleDisplayMode = () => {
    const idx = NUTRIENT_DISPLAY_MODES.indexOf(activeMode);
    const next =
      NUTRIENT_DISPLAY_MODES[(idx + 1) % NUTRIENT_DISPLAY_MODES.length] ??
      'consumed';
    setModeOverride(next);
    setNutrientDisplayMode?.(next);
  };

  const displayModeLabel =
    activeMode === 'remaining'
      ? t('dashboard.viewLeft', { defaultValue: 'View: Left' })
      : activeMode === 'both'
        ? t('dashboard.viewBoth', { defaultValue: 'View: Both' })
        : t('dashboard.viewEaten', { defaultValue: 'View: Eaten' });

  // Configure screen header
  const header = useScreenHeader({
    topInset: 'android-only',
    title: t('dailyNutritionDetails.summaryTitle', {
      defaultValue: 'Nutrition Summary',
    }),
    left: { kind: 'back' },
  });

  // Determine standard and custom display items ordered and filtered by report_tabular preference
  const displayGroups = useMemo(() => {
    if (!summary) return null;

    const reportPref =
      preferences.find(
        (p) => p.view_group === 'report_tabular' && p.platform === 'mobile'
      ) ||
      preferences.find(
        (p) => p.view_group === 'report_tabular' && p.platform === 'web'
      );

    // Default visible keys in a logical fallback order if no report preferences are found
    const visibleKeys = reportPref
      ? (reportPref.visible_nutrients as string[])
      : [
          'dietary_fiber',
          'sugars',
          'saturated_fat',
          'trans_fat',
          'cholesterol',
          'sodium',
          'potassium',
          'vitamin_a',
          'vitamin_c',
          'calcium',
          'iron',
          'caffeine_mg',
          'alcohol_g',
          'added_sugars',
        ];

    // Build lists of nutrients grouped into categories for a clean dashboard view
    const standardItems: {
      key: string;
      label: string;
      unit: string;
      consumed: number;
      goal?: number;
    }[] = [];

    const customItems: {
      key: string;
      label: string;
      unit: string;
      consumed: number;
      goal?: number;
    }[] = [];

    // Filter and compute standard nutrients in order of visibleKeys
    for (const key of visibleKeys) {
      // Exclude base macros from the detailed breakdown if they are already visible in top card
      if (['calories', 'protein', 'carbs', 'fat'].includes(key)) {
        continue;
      }

      if (key === 'glycemic_index') {
        standardItems.push({
          key,
          label: getNutrientLabel(t, key),
          unit: '',
          consumed: 0, // categorical, handled specifically in render
          goal: undefined,
        });
        continue;
      }

      const meta = NUTRIENT_META[key];
      if (meta) {
        standardItems.push({
          key,
          label: getNutrientLabel(t, key),
          unit: meta.unit,
          ...dayStandardNutrient(summary, key),
        });
      }
    }

    // Process custom user-defined nutrients
    const seenCustom = new Set<string>();
    for (const def of customDefs) {
      const isVisible = !reportPref || visibleKeys.includes(def.name);
      if (isVisible) {
        customItems.push({
          key: def.name,
          label: def.name,
          unit: def.unit || 'g',
          ...dayCustomNutrient(summary, def.name),
        });
        seenCustom.add(def.name);
      }
    }

    // Add any logged custom nutrients not in current custom definitions
    for (const name of Object.keys(summary.customNutrientTotals)) {
      if (seenCustom.has(name)) continue;
      const isVisible = !reportPref || visibleKeys.includes(name);
      if (isVisible) {
        customItems.push({
          key: name,
          label: name,
          unit: 'g',
          ...dayCustomNutrient(summary, name),
        });
      }
    }

    return { standardItems, customItems };
  }, [summary, preferences, customDefs, t]);

  if (isLoading) {
    return <StatusView loading className="bg-background" />;
  }

  if (isError || !summary) {
    return (
      <View className="flex-1 bg-background justify-center items-center p-4">
        <Text className="text-text-primary text-base font-semibold mb-2">
          {t('dailyNutritionDetails.loadFailed', {
            defaultValue: 'Failed to load nutrition details',
          })}
        </Text>
        <Text className="text-text-secondary text-sm text-center">
          {t('dailyNutritionDetails.tryAgain', {
            defaultValue: 'Please check your connection and try again.',
          })}
        </Text>
      </View>
    );
  }

  const calorieBudget =
    summary.calorieBalance.eaten + summary.calorieBalance.remaining;
  const carbsConsumedDisplay = showNetCarbs
    ? toDisplayCarbs(
        summary.carbs.consumed,
        summary.fiber.consumed,
        'excluding_fiber'
      )
    : summary.carbs.consumed;
  const carbsGoalDisplay =
    showNetCarbs && summary.carbs.goal > 0
      ? toDisplayCarbs(
          summary.carbs.goal,
          summary.fiber.goal ?? 0,
          'excluding_fiber'
        )
      : summary.carbs.goal;
  const goalPercentages = {
    calories: calorieBudget > 0 ? summary.calorieBalance.progress : null,
    protein:
      summary.protein.goal > 0
        ? Math.round((summary.protein.consumed / summary.protein.goal) * 100)
        : null,
    carbs:
      carbsGoalDisplay > 0
        ? Math.round((carbsConsumedDisplay / carbsGoalDisplay) * 100)
        : null,
    fat:
      summary.fat.goal > 0
        ? Math.round((summary.fat.consumed / summary.fat.goal) * 100)
        : null,
  };

  const renderNutrientRow = (item: {
    key: string;
    label: string;
    unit: string;
    consumed: number;
    goal?: number;
  }) => {
    if (item.key === 'glycemic_index') {
      const giValues = summary.foodEntries
        .map((e) => e.glycemic_index)
        .filter((gi) => gi && gi !== 'None');
      const giValue = giValues[0] ?? 'None';
      const giDisplayValue = getGlycemicIndexLabel(t, giValue);

      return (
        <View key={item.key} className="py-3 border-b border-border-subtle">
          <View className="flex-row justify-between items-center">
            <Text className="text-text-secondary text-sm font-medium">
              {item.label}
            </Text>
            <Text className="text-text-primary text-sm font-semibold">
              {giDisplayValue}
            </Text>
          </View>
        </View>
      );
    }

    const goal = item.goal;
    const hasGoal = goal !== undefined && goal > 0;
    const progressPercent = hasGoal
      ? Math.min(Math.round((item.consumed / goal) * 100), 100)
      : 0;
    const barColor =
      item.key === 'dietary_fiber'
        ? fiberColor || VIVID_NUTRIENT_COLORS.dietary_fiber
        : (VIVID_NUTRIENT_COLORS[item.key] ?? accentColor ?? '#3b82f6');
    const leftVal = hasGoal ? Math.max(0, goal - item.consumed) : 0;

    return (
      <TouchableOpacity
        key={item.key}
        activeOpacity={0.7}
        onPress={() =>
          navigation.navigate('NutrientTrends', {
            nutrientKey: item.key,
            nutrientLabel: item.label,
            unit: item.unit,
            goal: item.goal,
            initialDay: date,
          })
        }
        className="py-3 border-b border-border-subtle"
      >
        <View className="flex-row justify-between items-center mb-1.5">
          <Text className="text-text-secondary text-sm font-medium">
            {item.label}
          </Text>
          <View className="flex-row items-center gap-1.5">
            <Text className="text-text-primary text-sm font-semibold tabular-nums">
              {formatNutrientAmount(item.consumed)}
              {item.unit}
              {hasGoal && ` / ${formatNutrientAmount(goal)}${item.unit}`}
            </Text>
            <Icon name="chevron-forward" size={14} color={progressTrackColor} />
          </View>
        </View>
        {hasGoal && (
          <>
            <View
              className="h-1.5 bg-progress-track rounded-full overflow-hidden"
              style={{ backgroundColor: progressTrackColor }}
            >
              <View
                className="h-full rounded-full"
                style={{
                  backgroundColor: barColor,
                  width: `${progressPercent}%`,
                }}
              />
            </View>
            <View className="flex-row items-center justify-between mt-1">
              <Text className="text-[11px] text-text-muted tabular-nums">
                {formatNutrientGoalProgress(t, item.consumed, goal, item.unit)}
              </Text>
              {activeMode === 'remaining' && leftVal > 0 ? (
                <Text className="text-[11px] font-semibold text-accent-primary tabular-nums">
                  {t('dashboard.amountLeft', {
                    defaultValue: '{{value}}{{unit}} left',
                    value: formatNutrientAmount(leftVal),
                    unit: item.unit,
                  })}
                </Text>
              ) : null}
            </View>
          </>
        )}
      </TouchableOpacity>
    );
  };

  const unitLabel = energyUnitLabel(energyUnit, t);
  const eatenKcal = summary.calorieBalance.eaten ?? summary.caloriesConsumed;
  const burnedKcal =
    summary.calorieBalance.burned ?? summary.caloriesBurned ?? 0;
  const remainingKcal =
    summary.calorieBalance.remaining ?? summary.remainingCalories ?? 0;
  const netKcal = summary.calorieBalance.net ?? summary.netCalories ?? 0;
  const bmrKcal = summary.calorieBalance.bmr ?? 0;
  const workoutsKcal = summary.otherExerciseCalories ?? 0;
  const activeKcal = summary.activeCalories ?? 0;
  const stepKcal = summary.stepCalories ?? 0;

  return (
    <View className="flex-1 bg-background">
      {header}
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          padding: 16,
          paddingBottom: insets.bottom + 80 + activeWorkoutBarPadding,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Daily Progress / Energy Balance Card (mobile-optimized Web panel) */}
        <View
          testID="daily-nutrition-energy-card"
          className="bg-surface border border-border-subtle rounded-2xl p-4 mb-3.5 shadow-sm"
        >
          <View className="flex-row items-center justify-between gap-2 mb-3.5">
            <View className="flex-row items-center gap-2.5 flex-1 min-w-0">
              <View
                className="h-8 w-8 rounded-xl items-center justify-center"
                style={{
                  backgroundColor: withAlpha(accentColor || '#3b82f6', 0.16),
                }}
              >
                <Icon name="flame" size={16} color={accentColor || '#3b82f6'} />
              </View>
              <View className="min-w-0 flex-1">
                <Text className="text-[10px] font-bold uppercase tracking-wider text-text-muted">
                  {t('dailyNutritionDetails.dailyProgressEyebrow', {
                    defaultValue: 'Daily Progress',
                  })}
                </Text>
                <Text
                  className="text-base font-bold text-text-primary leading-tight"
                  numberOfLines={1}
                >
                  {t('dailyNutritionDetails.energyBalance', {
                    defaultValue: 'Energy Balance',
                  })}
                </Text>
              </View>
            </View>
            <View className="flex-row items-center gap-1.5">
              <Pressable
                onPress={cycleDisplayMode}
                accessibilityRole="button"
                className="rounded-full bg-raised border border-border-subtle px-2.5 py-1"
                style={({ pressed }) => (pressed ? { opacity: 0.7 } : null)}
              >
                <Text className="text-[11px] font-semibold text-text-primary">
                  {displayModeLabel}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => navigation.navigate('Goals')}
                accessibilityRole="button"
                className="rounded-full bg-raised border border-border-subtle px-2.5 py-1 flex-row items-center gap-0.5"
                style={({ pressed }) => (pressed ? { opacity: 0.7 } : null)}
              >
                <Text className="text-[11px] font-semibold text-accent-primary">
                  {t('dailyNutritionDetails.goalsButton', {
                    defaultValue: 'Goals',
                  })}
                </Text>
                <Icon name="chevron-forward" size={12} color={accentColor} />
              </Pressable>
            </View>
          </View>

          {/* Top 3 Headline Metrics */}
          <View className="flex-row gap-2 mb-3">
            <View className="flex-1 rounded-xl border border-border-subtle bg-raised px-3 py-2.5">
              <Text className="text-[11px] text-text-muted">
                {t('dashboard.eaten', { defaultValue: 'Eaten' })}
              </Text>
              <Text className="text-base font-bold tabular-nums text-text-primary mt-0.5">
                {formatEnergyNumber(eatenKcal, energyUnit)}
              </Text>
              <Text className="text-[10px] text-text-muted">{unitLabel}</Text>
            </View>
            <View className="flex-1 rounded-xl border border-border-subtle bg-raised px-3 py-2.5">
              <Text className="text-[11px] text-text-muted">
                {t('dashboard.exercise', { defaultValue: 'Exercise' })}
              </Text>
              <Text
                className="text-base font-bold tabular-nums mt-0.5"
                style={{ color: '#10b981' }}
              >
                +{formatEnergyNumber(burnedKcal, energyUnit)}
              </Text>
              <Text className="text-[10px] text-text-muted">{unitLabel}</Text>
            </View>
            <View className="flex-1 rounded-xl border border-border-subtle bg-raised px-3 py-2.5">
              <Text className="text-[11px] text-text-muted">
                {t('dashboard.budget', { defaultValue: 'Budget' })}
              </Text>
              <Text className="text-base font-bold tabular-nums text-text-primary mt-0.5">
                {formatEnergyNumber(calorieBudget, energyUnit)}
              </Text>
              <Text className="text-[10px] text-text-muted">{unitLabel}</Text>
            </View>
          </View>

          {/* Energy Equation Breakdown */}
          <View className="rounded-xl border border-border-subtle bg-raised px-3.5 py-2.5 gap-2">
            {summary.calorieGoal > 0 ? (
              <View className="flex-row items-center justify-between">
                <Text className="text-xs text-text-secondary">
                  {t('dailyNutritionDetails.baseTarget', {
                    defaultValue: 'Base Goal',
                  })}
                </Text>
                <Text className="text-xs font-semibold tabular-nums text-text-primary">
                  {formatEnergyNumber(summary.calorieGoal, energyUnit)}{' '}
                  {unitLabel}
                </Text>
              </View>
            ) : null}
            {bmrKcal > 0 ? (
              <View className="flex-row items-center justify-between">
                <Text className="text-xs text-text-secondary">
                  {t('dailyNutritionDetails.bmrLabel', {
                    defaultValue: 'Resting Burn (BMR)',
                  })}
                </Text>
                <Text className="text-xs font-semibold tabular-nums text-text-primary">
                  {formatEnergyNumber(bmrKcal, energyUnit)} {unitLabel}
                </Text>
              </View>
            ) : null}
            {workoutsKcal > 0 ? (
              <View className="flex-row items-center justify-between">
                <Text className="text-xs text-text-secondary">
                  {t('dailyNutritionDetails.workoutsBurn', {
                    defaultValue: 'Workouts',
                  })}
                </Text>
                <Text
                  className="text-xs font-semibold tabular-nums"
                  style={{ color: '#10b981' }}
                >
                  +{formatEnergyNumber(workoutsKcal, energyUnit)} {unitLabel}
                </Text>
              </View>
            ) : null}
            {activeKcal > 0 ? (
              <View className="flex-row items-center justify-between">
                <Text className="text-xs text-text-secondary">
                  {t('dailyNutritionDetails.activeBurn', {
                    defaultValue: 'Active Calories',
                  })}
                </Text>
                <Text
                  className="text-xs font-semibold tabular-nums"
                  style={{ color: '#10b981' }}
                >
                  +{formatEnergyNumber(activeKcal, energyUnit)} {unitLabel}
                </Text>
              </View>
            ) : null}
            {stepKcal > 0 ? (
              <View className="flex-row items-center justify-between">
                <Text className="text-xs text-text-secondary">
                  {t('dailyNutritionDetails.stepsBurn', {
                    defaultValue: 'Steps',
                  })}
                </Text>
                <Text
                  className="text-xs font-semibold tabular-nums"
                  style={{ color: '#10b981' }}
                >
                  +{formatEnergyNumber(stepKcal, energyUnit)} {unitLabel}
                </Text>
              </View>
            ) : null}
            <View className="flex-row items-center justify-between pt-2 border-t border-border-subtle">
              <Text className="text-xs font-semibold text-text-secondary">
                {t('dailyNutritionDetails.netEnergy', {
                  defaultValue: 'Net Energy',
                })}
              </Text>
              <Text className="text-xs font-bold tabular-nums text-text-primary">
                {formatEnergyNumber(netKcal, energyUnit)} {unitLabel}
              </Text>
            </View>
            <View className="flex-row items-center justify-between">
              <Text className="text-xs font-semibold text-text-secondary">
                {remainingKcal < 0
                  ? t('dailyNutritionDetails.overBudget', {
                      defaultValue: 'Over Budget',
                    })
                  : t('dailyNutritionDetails.remainingBudget', {
                      defaultValue: 'Remaining',
                    })}
              </Text>
              <Text
                className="text-xs font-bold tabular-nums"
                style={{
                  color:
                    remainingKcal < 0 ? dangerColor || '#ef4444' : '#10b981',
                }}
              >
                {formatEnergyNumber(Math.abs(remainingKcal), energyUnit)}{' '}
                {unitLabel}
              </Text>
            </View>
          </View>
        </View>

        {summary.weeklyCalorieBudget ? (
          <WeeklyCalorieBudgetCard
            budget={summary.weeklyCalorieBudget}
            eatenToday={eatenKcal}
          />
        ) : null}

        {/* Macronutrients Card */}
        <NutritionMacroCard
          calories={summary.caloriesConsumed}
          protein={summary.protein.consumed}
          carbs={summary.carbs.consumed}
          fat={summary.fat.consumed}
          fiber={summary.fiber.consumed}
          goalPercentages={goalPercentages}
          showNetCarbs={showNetCarbs}
          calorieGoal={calorieBudget}
          proteinGoal={summary.protein.goal}
          carbsGoal={carbsGoalDisplay}
          fatGoal={summary.fat.goal}
          onMacroPress={(macro) =>
            navigation.navigate('NutrientTrends', {
              nutrientKey: macro.key,
              nutrientLabel: macro.label,
              unit: 'g',
              goal: macro.goal,
              initialDay: date,
            })
          }
        />

        {/* Predefined Nutrients Section */}
        {displayGroups && displayGroups.standardItems.length > 0 && (
          <View className="bg-surface border border-border-subtle rounded-2xl p-4 mt-3.5 shadow-sm">
            <View className="flex-row items-center gap-2.5 mb-2">
              <View
                className="h-8 w-8 rounded-xl items-center justify-center"
                style={{ backgroundColor: withAlpha('#10b981', 0.15) }}
              >
                <Icon name="food" size={16} color="#10b981" />
              </View>
              <View>
                <Text className="text-[10px] font-bold uppercase tracking-wider text-text-muted">
                  {t('dailyNutritionDetails.fullSpectrumEyebrow', {
                    defaultValue: 'Full Spectrum',
                  })}
                </Text>
                <Text className="text-text-primary text-base font-bold leading-tight">
                  {t('dailyNutritionDetails.nutrientBreakdown', {
                    defaultValue: 'Nutrient Breakdown',
                  })}
                </Text>
              </View>
            </View>
            {displayGroups.standardItems.map(renderNutrientRow)}
          </View>
        )}

        {/* Custom Nutrients Section */}
        {displayGroups && displayGroups.customItems.length > 0 && (
          <View className="bg-surface border border-border-subtle rounded-2xl p-4 mt-3.5 shadow-sm">
            <View className="flex-row items-center gap-2.5 mb-2">
              <View
                className="h-8 w-8 rounded-xl items-center justify-center"
                style={{ backgroundColor: withAlpha('#8b5cf6', 0.15) }}
              >
                <Icon name="sparkles" size={16} color="#8b5cf6" />
              </View>
              <View>
                <Text className="text-[10px] font-bold uppercase tracking-wider text-text-muted">
                  {t('dailyNutritionDetails.customEyebrow', {
                    defaultValue: 'Custom',
                  })}
                </Text>
                <Text className="text-text-primary text-base font-bold leading-tight">
                  {t('dailyNutritionDetails.customTracked', {
                    defaultValue: 'Custom Tracked Nutrients',
                  })}
                </Text>
              </View>
            </View>
            {displayGroups.customItems.map(renderNutrientRow)}
          </View>
        )}
      </ScrollView>
    </View>
  );
};

export default DailyNutritionDetailsScreen;
