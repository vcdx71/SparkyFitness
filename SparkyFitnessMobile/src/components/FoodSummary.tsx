import React from 'react';
import { useTranslation } from 'react-i18next';
import { View, Text, Pressable } from 'react-native';
import { useCSSVariable } from 'uniwind';
import { SALT_NUTRIENT_KEY, sodiumMgToSaltGrams } from '@workspace/shared';
import type { FoodEntry } from '../types/foodEntries';
import type { DailyGoals } from '../types/goals';
import type { MealType } from '../types/mealTypes';
import type { UserCustomNutrient } from '../hooks/useCustomNutrients';
import Icon from './Icon';
import { MEAL_CONFIG } from '../constants/meals';
import {
  dashboardNutrientMeta,
  getNutrientLabel,
} from '../constants/nutrients';
import SwipeableFoodRow, { type FoodRowSelection } from './SwipeableFoodRow';
import {
  calculateEntryNutrition,
  calculateEntryValue,
  calculateMealNutrition,
  getMealGroupLabel,
  groupFoodEntriesByMealType,
  getMealTargetCalories,
  type MealGroup,
  type MealNutrition,
} from '../utils/mealNutrition';
import { useEnergyUnit } from '../hooks/useEnergyUnit';
import { usePreferences } from '../hooks/usePreferences';
import { formatLocalizedNumber } from '../localization';
import { formatTimeLabel } from '../utils/entryTimeDisplay';
import { energyUnitLabel, roundedEnergy } from '../utils/energyUnit';
import { diaryEntryImage } from '../utils/foodImages';

interface FoodSummaryProps {
  onAddToMeal?: (id: string) => void;
  renderMealActions?: (group: MealGroup) => React.ReactNode;
  foodEntries: FoodEntry[];
  mealTypes: MealType[];
  allMealTypes?: MealType[];
  goals?: DailyGoals;
  calorieGoal?: number;
  quickInfoNutrients?: string[];
  customNutrients?: UserCustomNutrient[];
  onAddFood?: () => void;
  onAdjustServing?: (entry: FoodEntry) => void;
  getRowSelection?: (entry: FoodEntry) => FoodRowSelection | undefined;
  onPressMealType?: (
    mealTypeId: string | null,
    mealTypeName: string,
    entries: FoodEntry[]
  ) => void;
}

const MEAL_EMOJIS: Record<string, string> = {
  breakfast: '☕',
  lunch: '🥪',
  snack: '🍏',
  snacks: '🍏',
  dinner: '🍽️',
};

const SUMMABLE_MEAL_NUTRIENTS = new Set<string>([
  'protein',
  'carbs',
  'fat',
  'dietary_fiber',
  'sugars',
  'sodium',
  'cholesterol',
  'saturated_fat',
  'monounsaturated_fat',
  'polyunsaturated_fat',
  'trans_fat',
  'potassium',
  'vitamin_a',
  'vitamin_c',
  'iron',
  'calcium',
  'caffeine_mg',
  'water_ml',
  'alcohol_g',
  'added_sugars',
  SALT_NUTRIENT_KEY,
]);

function sumOptionalEntryField(
  entries: FoodEntry[],
  field: 'monounsaturated_fat' | 'polyunsaturated_fat'
): number {
  return entries.reduce((sum, entry) => {
    const val = entry[field];
    return typeof val === 'number'
      ? sum + calculateEntryValue(val, entry)
      : sum;
  }, 0);
}

function resolveMealNutrientValue(
  key: string,
  nutrition: MealNutrition,
  entries: FoodEntry[],
  showNetCarbs: boolean
): number | undefined {
  const { values, customNutrients } = nutrition;
  switch (key) {
    case 'protein':
      return values.protein;
    case 'carbs':
      return showNetCarbs
        ? Math.max(0, values.carbs - (values.fiber ?? 0))
        : values.carbs;
    case 'fat':
      return values.fat;
    case 'dietary_fiber':
      return values.fiber ?? 0;
    case 'sugars':
      return values.sugars ?? 0;
    case 'sodium':
      return values.sodium ?? 0;
    case SALT_NUTRIENT_KEY:
      return sodiumMgToSaltGrams(values.sodium ?? 0) ?? 0;
    case 'cholesterol':
      return values.cholesterol ?? 0;
    case 'saturated_fat':
      return values.saturatedFat ?? 0;
    case 'monounsaturated_fat':
      return sumOptionalEntryField(entries, 'monounsaturated_fat');
    case 'polyunsaturated_fat':
      return sumOptionalEntryField(entries, 'polyunsaturated_fat');
    case 'trans_fat':
      return values.transFat ?? 0;
    case 'potassium':
      return values.potassium ?? 0;
    case 'vitamin_a':
      return values.vitaminA ?? 0;
    case 'vitamin_c':
      return values.vitaminC ?? 0;
    case 'iron':
      return values.iron ?? 0;
    case 'calcium':
      return values.calcium ?? 0;
    case 'caffeine_mg':
      return values.caffeineMg ?? 0;
    case 'water_ml':
      return values.waterMl ?? 0;
    case 'alcohol_g':
      return values.alcoholG ?? 0;
    case 'added_sugars':
      return values.addedSugars ?? 0;
    default:
      return customNutrients[key] ?? 0;
  }
}

interface MealSectionProps {
  onAdd?: () => void;
  actions?: React.ReactNode;
  group: MealGroup;
  goals?: DailyGoals;
  calorieGoal?: number;
  quickInfoNutrients?: string[];
  customNutrients?: UserCustomNutrient[];
  getRowSelection?: FoodSummaryProps['getRowSelection'];
  onAdjustServing?: (entry: FoodEntry) => void;
  onPressMealType?: (
    mealTypeId: string | null,
    mealTypeName: string,
    entries: FoodEntry[]
  ) => void;
  isFirst?: boolean;
  isLast?: boolean;
}

const EmptyState: React.FC<{ onAddFood?: () => void }> = ({ onAddFood }) => {
  const { t } = useTranslation();
  return (
    <Pressable
      onPress={onAddFood}
      accessibilityRole="button"
      accessibilityLabel={t('foodSummary.tapToAddFood', {
        defaultValue: 'Tap to add food',
      })}
      className="rounded-xl p-4 mb-2 items-center py-6 border border-dashed border-border-strong"
    >
      <Text className="text-text-muted text-base">
        {t('foodSummary.tapToAddFood', { defaultValue: 'Tap to add food' })}
      </Text>
    </Pressable>
  );
};

const MealSection: React.FC<MealSectionProps> = ({
  group,
  actions,
  onAdd,
  goals,
  calorieGoal,
  quickInfoNutrients,
  customNutrients = [],
  onAdjustServing,
  onPressMealType,
  getRowSelection,
  isFirst = false,
  isLast = false,
}: MealSectionProps) => {
  const { t } = useTranslation();
  const [accentPrimary, proteinColor, carbsColor, fatColor, fiberColor] =
    useCSSVariable([
      '--color-accent-primary',
      '--color-macro-protein',
      '--color-macro-carbs',
      '--color-macro-fat',
      '--color-macro-fiber',
    ]) as [string, string, string, string, string];

  const emoji = group.isSystem
    ? MEAL_EMOJIS[group.name.toLowerCase()]
    : undefined;

  const label = getMealGroupLabel(group, t);
  // Single canonical MEAL_CONFIG lookup (read once, reuse both fields). A
  // custom category named "breakfast" still gets the neutral icon, never the
  // system one — ownership is decided by isSystem, not by the name.
  const systemConfig = group.isSystem
    ? MEAL_CONFIG[group.name.toLowerCase()]
    : undefined;
  const icon = systemConfig?.icon ?? 'meal-snack';

  const energyUnit = useEnergyUnit();
  const { preferences } = usePreferences();
  const showNetCarbs =
    preferences?.show_net_carbs === true ||
    preferences?.carb_display_basis === 'excluding_fiber';
  const startTime = formatTimeLabel(
    group.defaultTime,
    preferences?.time_format
  );
  const mealNutrition = calculateMealNutrition(group.entries);
  const totalCalories = mealNutrition.values.calories;
  const mealHasImages = group.entries.some(
    (entry) => diaryEntryImage(entry) !== null
  );
  const targetCalories = React.useMemo(
    () => getMealTargetCalories(group.name, group.isSystem, goals, calorieGoal),
    [group.isSystem, group.name, goals, calorieGoal]
  );

  const showCaloriesBadge =
    !quickInfoNutrients ||
    quickInfoNutrients.includes('calories') ||
    targetCalories > 0;

  const mealNutrientPills = React.useMemo(() => {
    if (group.entries.length === 0 || !quickInfoNutrients?.length) return [];
    const customByName = new Map(customNutrients.map((cn) => [cn.name, cn]));
    const keys = quickInfoNutrients.filter(
      (key) =>
        key !== 'calories' &&
        (SUMMABLE_MEAL_NUTRIENTS.has(key) || customByName.has(key))
    );
    const dotColors: Record<string, string> = {
      protein: proteinColor,
      carbs: carbsColor,
      fat: fatColor,
      dietary_fiber: fiberColor,
    };

    return keys.map((key) => {
      const value =
        resolveMealNutrientValue(
          key,
          mealNutrition,
          group.entries,
          showNetCarbs
        ) ?? 0;
      const customDef = customByName.get(key);
      const meta = dashboardNutrientMeta(key);
      const unit = customDef?.unit ?? meta?.unit ?? '';
      const nutrientLabel =
        key === 'carbs' && showNetCarbs
          ? t('nutrients.netCarbs', { defaultValue: 'Net Carbs' })
          : key === SALT_NUTRIENT_KEY
            ? t('nutrients.salt', { defaultValue: 'Salt' })
            : customDef
              ? customDef.name
              : getNutrientLabel(t, key);
      const decimals =
        key === SALT_NUTRIENT_KEY
          ? 2
          : unit === 'mg' || unit === 'µg' || unit === 'ml'
            ? 0
            : 1;
      const formatted = formatLocalizedNumber(value, {
        maximumFractionDigits: decimals,
      });
      return {
        key,
        label: nutrientLabel,
        amount: unit ? `${formatted}${unit}` : formatted,
        dotColor: dotColors[key] ?? accentPrimary,
      };
    });
  }, [
    group.entries,
    quickInfoNutrients,
    customNutrients,
    mealNutrition,
    showNetCarbs,
    t,
    proteinColor,
    carbsColor,
    fatColor,
    fiberColor,
    accentPrimary,
  ]);

  const headerContent = (
    <>
      {/* The meal icon sits on the timeline rail that runs past its entries. */}
      <View className="w-9 h-9 rounded-full bg-surface items-center justify-center">
        <View className="w-full h-full rounded-full bg-accent-primary/10 items-center justify-center">
          {emoji ? (
            <Text className="text-xl leading-none">{emoji}</Text>
          ) : (
            <Icon name={icon} size={18} color={accentPrimary} />
          )}
        </View>
      </View>
      <View className="flex-1">
        <Text className="text-base font-bold text-text-secondary">{label}</Text>
        {startTime && (
          <Text className="text-xs text-text-muted">
            {t('foodSummary.fromTime', {
              defaultValue: 'from {{time}}',
              time: startTime,
            })}
          </Text>
        )}
      </View>
      {showCaloriesBadge && (totalCalories > 0 || targetCalories > 0) && (
        <View className="bg-accent-primary/5 rounded-full px-2.5 py-0.5">
          <Text className="text-xs text-accent-primary font-semibold">
            {roundedEnergy(totalCalories, energyUnit)}
            {targetCalories > 0
              ? ` / ${roundedEnergy(targetCalories, energyUnit)}`
              : ''}{' '}
            {energyUnitLabel(energyUnit, t)}
          </Text>
        </View>
      )}
      {onPressMealType && (
        <Icon name="chevron-forward" size={14} color={accentPrimary} />
      )}
    </>
  );

  return (
    <View className="bg-surface border border-border-subtle rounded-2xl px-4 py-2.5 shadow-sm relative">
      {/* Timeline vertical rail: runs through the header and entries, bridging across the gap to the next meal card */}
      <View
        className="absolute bg-border"
        style={{
          left: 33.5,
          width: 1,
          top: isFirst ? 34 : -8,
          bottom: isLast ? 28 : -8,
        }}
      />
      <View className="flex-row items-center gap-2">
        {onPressMealType ? (
          <Pressable
            onPress={() =>
              onPressMealType(group.mealTypeId, group.name, group.entries)
            }
            className="flex-1 flex-row gap-2 items-center"
            accessibilityRole="button"
            accessibilityLabel={t('foodSummary.nutritionBreakdown', {
              defaultValue: '{{label}} nutrition breakdown',
              label,
            })}
          >
            {headerContent}
          </Pressable>
        ) : (
          <View className="flex-1 flex-row gap-2 items-center">
            {headerContent}
          </View>
        )}
        {onAdd && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              label + ', ' + t('diary.addFood', { defaultValue: 'Add Food' })
            }
            hitSlop={8}
            onPress={onAdd}
            className="w-11 h-11 items-center justify-center"
          >
            <View className="h-7 w-7 rounded-full bg-accent-primary/10 items-center justify-center">
              <Icon name="add" size={19} color={accentPrimary} />
            </View>
          </Pressable>
        )}
      </View>
      {mealNutrientPills.length > 0 && (
        <View
          testID={`meal-nutrients-${group.mealTypeId ?? group.name}`}
          className="ml-11 mt-1 mb-1 flex-row flex-wrap items-center gap-x-3 gap-y-1"
        >
          {mealNutrientPills.map((pill) => (
            <View key={pill.key} className="flex-row items-center gap-1">
              <View
                className="w-1.5 h-1.5 rounded-full"
                style={{ backgroundColor: pill.dotColor }}
              />
              <Text className="text-[11px] text-text-muted">
                {pill.label}{' '}
                <Text className="font-semibold text-text-secondary">
                  {pill.amount}
                </Text>
              </Text>
            </View>
          ))}
        </View>
      )}
      <View>
        {group.entries.map((entry, index) => {
          const nutrition = calculateEntryNutrition(entry);
          return (
            <View key={entry.id || index} className="flex-row items-center">
              <View className="w-9 items-center">
                <View className="w-2.5 h-2.5 rounded-full border-2 border-accent-primary bg-surface" />
              </View>
              <View className="flex-1 ml-2">
                <SwipeableFoodRow
                  entry={entry}
                  nutrition={nutrition}
                  onAdjustServing={onAdjustServing}
                  selection={getRowSelection?.(entry)}
                  reserveThumbnailSpace={mealHasImages}
                />
              </View>
            </View>
          );
        })}
        {actions}
      </View>
    </View>
  );
};

const FoodSummary: React.FC<FoodSummaryProps> = ({
  renderMealActions,
  onAddToMeal,
  foodEntries,
  mealTypes,
  allMealTypes,
  goals,
  calorieGoal,
  quickInfoNutrients,
  customNutrients,
  onAddFood,
  onAdjustServing,
  onPressMealType,
  getRowSelection,
}) => {
  const groups = groupFoodEntriesByMealType(
    foodEntries,
    mealTypes,
    Boolean(renderMealActions),
    allMealTypes
  );

  if (groups.length === 0) {
    return <EmptyState onAddFood={onAddFood} />;
  }

  return (
    <View className="gap-2 mb-2">
      {groups.map((group, index) => (
        <MealSection
          key={
            group.mealTypeId
              ? `meal:${group.mealTypeId}`
              : `historical:${group.name.toLowerCase()}`
          }
          group={group}
          goals={goals}
          calorieGoal={calorieGoal}
          quickInfoNutrients={quickInfoNutrients}
          customNutrients={customNutrients}
          onAdjustServing={onAdjustServing}
          onPressMealType={group.entries.length ? onPressMealType : undefined}
          getRowSelection={getRowSelection}
          onAdd={
            onAddToMeal &&
            group.mealTypeId &&
            mealTypes.some((meal) => meal.id === group.mealTypeId)
              ? () => onAddToMeal(group.mealTypeId!)
              : undefined
          }
          actions={renderMealActions?.(group)}
          isFirst={index === 0}
          isLast={index === groups.length - 1}
        />
      ))}
    </View>
  );
};

export default FoodSummary;
