import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';
import { useCSSVariable } from 'uniwind';
import { useEnergyUnit } from '../hooks/useEnergyUnit';
import { useFoodImageSource } from '../hooks/useFoodImageSource';
import { useMealTypes } from '../hooks/useMealTypes';
import type { FoodEntry } from '../types/foodEntries';
import { withAlpha } from '../utils/colors';
import { energyUnitLabel, formatEnergyNumber } from '../utils/energyUnit';
import { diaryEntryImage } from '../utils/foodImages';
import {
  calculateMealNutrition,
  getHistoricalMealTypeLabel,
  getMealTypeDisplayLabel,
  type MealTypeKey,
} from '../utils/mealNutrition';
import Icon, { type IconName } from './Icon';
import SafeImage from './SafeImage';

interface OverviewMealsCardProps {
  entries: readonly FoodEntry[];
  onOpenDiary: () => void;
  onOpenMeal: (params: {
    mealTypeId?: string;
    mealType?: MealTypeKey;
    mealLabel: string;
  }) => void;
  onAddFood: (mealTypeId?: string) => void;
}

interface MealGroup {
  key: string;
  mealTypeId?: string;
  mealType?: MealTypeKey;
  label: string;
  entryCount: number;
  calories: number;
  summary: string;
  images: string[];
  icon: IconName;
  tint: string;
  canAdd: boolean;
}

const KNOWN_MEAL_KEYS = new Set<string>([
  'breakfast',
  'lunch',
  'dinner',
  'snacks',
]);

function mealStyleFor(nameOrKey: string): { icon: IconName; tint: string } {
  const lower = nameOrKey.toLowerCase();
  if (lower.includes('breakfast')) {
    return { icon: 'meal-breakfast', tint: '#f59e0b' };
  }
  if (lower.includes('lunch')) {
    return { icon: 'meal-lunch', tint: '#f97316' };
  }
  if (lower.includes('dinner')) {
    return { icon: 'meal-dinner', tint: '#818cf8' };
  }
  if (lower.includes('snack')) {
    return { icon: 'meal-snack', tint: '#10b981' };
  }
  return { icon: 'food', tint: '#94a3b8' };
}

/**
 * Compact Food Diary summary for Mobile Overview matching Web Overview's
 * right-column Meals card: circular food thumbnails (stacked duo when multiple
 * foods have photos), truncated food list, calorie total, and quick `+` button.
 */
const OverviewMealsCard: React.FC<OverviewMealsCardProps> = ({
  entries,
  onOpenDiary,
  onOpenMeal,
  onAddFood,
}) => {
  const { t } = useTranslation();
  const energyUnit = useEnergyUnit();
  const { getImageSource } = useFoodImageSource();
  const { mealTypes } = useMealTypes();
  const [accentPrimary, textMuted, surfaceColor] = useCSSVariable([
    '--color-accent-primary',
    '--color-text-muted',
    '--color-surface',
  ]) as [string, string, string];

  const groups = useMemo<MealGroup[]>(() => {
    const bySlot = new Map<string, FoodEntry[]>();
    const byId = new Map<string, FoodEntry[]>();

    for (const entry of entries) {
      if (entry.meal_type_id) {
        const list = byId.get(entry.meal_type_id) ?? [];
        list.push(entry);
        byId.set(entry.meal_type_id, list);
      } else {
        const norm = (entry.meal_type || 'snacks').toLowerCase();
        const list = bySlot.get(norm) ?? [];
        list.push(entry);
        bySlot.set(norm, list);
      }
    }

    const result: MealGroup[] = [];
    const consumedEntryIds = new Set<string>();

    const buildGroup = (
      key: string,
      label: string,
      slotEntries: FoodEntry[],
      mealTypeId: string | undefined,
      mealType: MealTypeKey | undefined,
      canAdd: boolean
    ): MealGroup => {
      const calories = calculateMealNutrition(slotEntries).values.calories;
      const names: string[] = [];
      const seenImages = new Set<string>();
      const images: string[] = [];

      for (const item of slotEntries) {
        consumedEntryIds.add(item.id);
        if (item.food_name) names.push(item.food_name);
        const img = diaryEntryImage(item);
        if (img && !seenImages.has(img)) {
          seenImages.add(img);
          images.push(img);
        }
      }

      const style = mealStyleFor(mealType ?? label);
      return {
        key,
        mealTypeId,
        mealType,
        label,
        entryCount: slotEntries.length,
        calories,
        summary: names.join(', '),
        images: images.slice(0, 2),
        icon: style.icon,
        tint: style.tint,
        canAdd,
      };
    };

    if (mealTypes.length > 0) {
      for (const mt of mealTypes) {
        const normName = mt.name.toLowerCase();
        const candidates = [
          ...(byId.get(mt.id) ?? []),
          ...(bySlot.get(normName) ?? []),
        ];
        const matched: FoodEntry[] = [];
        for (const entry of candidates) {
          if (consumedEntryIds.has(entry.id)) continue;
          consumedEntryIds.add(entry.id);
          matched.push(entry);
        }
        const label = getMealTypeDisplayLabel(mt, t);
        const canonicalKey = KNOWN_MEAL_KEYS.has(normName)
          ? (normName as MealTypeKey)
          : undefined;
        result.push(
          buildGroup(mt.id, label, matched, mt.id, canonicalKey, true)
        );
      }
    }

    // Include any logged entries whose meal type wasn't in visible mealTypes.
    const extras = new Map<string, FoodEntry[]>();
    for (const entry of entries) {
      if (consumedEntryIds.has(entry.id)) continue;
      const rawName = entry.meal_type || 'snacks';
      const list = extras.get(rawName) ?? [];
      list.push(entry);
      extras.set(rawName, list);
    }
    for (const [rawName, slotEntries] of extras) {
      const lower = rawName.toLowerCase();
      const canonicalKey = KNOWN_MEAL_KEYS.has(lower)
        ? (lower as MealTypeKey)
        : undefined;
      const label = canonicalKey
        ? getMealTypeDisplayLabel({ name: canonicalKey, user_id: null }, t)
        : getHistoricalMealTypeLabel(rawName, t);
      result.push(
        buildGroup(
          `extra-${rawName}`,
          label,
          slotEntries,
          slotEntries[0]?.meal_type_id,
          canonicalKey ?? rawName,
          false
        )
      );
    }

    // Never drop any meal with logged entries; pad with empty slots only up to 6 rows total.
    const withFood = result.filter((g) => g.entryCount > 0);
    if (withFood.length >= 6) return withFood;
    let remainingEmptySlots = 6 - withFood.length;
    return result.filter((g) => {
      if (g.entryCount > 0) return true;
      if (remainingEmptySlots > 0) {
        remainingEmptySlots -= 1;
        return true;
      }
      return false;
    });
  }, [entries, mealTypes, t]);

  if (groups.length === 0) return null;

  const unitLabel = energyUnitLabel(energyUnit, t);

  return (
    <View
      testID="overview-meals-card"
      className="bg-surface border border-border-subtle rounded-2xl p-4 mb-3 shadow-sm"
    >
      <Pressable
        onPress={onOpenDiary}
        accessibilityRole="button"
        className="flex-row items-center justify-between gap-2 mb-2"
      >
        <View className="flex-row items-center gap-2.5 flex-1 min-w-0">
          <View
            className="h-8 w-8 rounded-xl items-center justify-center"
            style={{ backgroundColor: withAlpha('#10b981', 0.15) }}
          >
            <Icon name="food" size={16} color="#10b981" />
          </View>
          <View className="min-w-0 flex-1">
            <Text className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
              {t('dashboard.foodDiaryEyebrow', { defaultValue: 'Food Diary' })}
            </Text>
            <Text
              className="text-base font-bold text-text-primary leading-tight"
              numberOfLines={1}
            >
              {t('dashboard.mealsTitle', { defaultValue: 'Meals' })}
            </Text>
          </View>
        </View>
        <View className="rounded-full bg-raised border border-border-subtle px-2.5 py-1 flex-row items-center gap-0.5">
          <Text className="text-xs font-semibold text-accent-primary">
            {t('navigation.diary', { defaultValue: 'Diary' })}
          </Text>
          <Icon name="chevron-forward" size={13} color={accentPrimary} />
        </View>
      </Pressable>

      <View>
        {groups.map((group, index) => {
          const primarySrc = group.images[0]
            ? getImageSource(group.images[0])
            : null;
          const secondarySrc = group.images[1]
            ? getImageSource(group.images[1])
            : null;

          return (
            <View
              key={group.key}
              className={`flex-row items-center gap-3 py-2.5 ${
                index > 0 ? 'border-t border-border-subtle' : ''
              }`}
            >
              <Pressable
                onPress={() =>
                  onOpenMeal({
                    mealTypeId: group.mealTypeId,
                    mealType: group.mealType,
                    mealLabel: group.label,
                  })
                }
                accessibilityRole="button"
                className="flex-row items-center gap-3 flex-1 min-w-0"
                style={({ pressed }) => (pressed ? { opacity: 0.7 } : null)}
              >
                {/* Circular photo thumb(s) or tinted circular icon badge */}
                {primarySrc && secondarySrc ? (
                  <View className="w-10 h-9 justify-center">
                    <SafeImage
                      source={primarySrc}
                      style={{
                        position: 'absolute',
                        left: 0,
                        top: 2,
                        width: 28,
                        height: 28,
                        borderRadius: 14,
                        borderWidth: 1.5,
                        borderColor: surfaceColor || '#181c1a',
                      }}
                      contentFit="cover"
                    />
                    <SafeImage
                      source={secondarySrc}
                      style={{
                        position: 'absolute',
                        right: 0,
                        bottom: 2,
                        width: 28,
                        height: 28,
                        borderRadius: 14,
                        borderWidth: 1.5,
                        borderColor: surfaceColor || '#181c1a',
                      }}
                      contentFit="cover"
                    />
                  </View>
                ) : primarySrc ? (
                  <SafeImage
                    source={primarySrc}
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 19,
                    }}
                    contentFit="cover"
                  />
                ) : (
                  <View
                    className="w-[38px] h-[38px] rounded-full items-center justify-center"
                    style={{ backgroundColor: withAlpha(group.tint, 0.14) }}
                  >
                    <Icon name={group.icon} size={18} color={group.tint} />
                  </View>
                )}

                <View className="flex-1 min-w-0">
                  <Text
                    className="text-sm font-bold text-text-primary"
                    numberOfLines={1}
                  >
                    {group.label}
                  </Text>
                  <Text
                    className="text-xs text-text-muted mt-0.5"
                    numberOfLines={1}
                  >
                    {group.summary ||
                      t('dashboard.noItemsLogged', {
                        defaultValue: 'Nothing logged yet',
                      })}
                  </Text>
                </View>

                {group.calories > 0 ? (
                  <Text className="text-xs font-bold tabular-nums text-text-primary">
                    {formatEnergyNumber(group.calories, energyUnit)}{' '}
                    <Text className="font-normal text-text-muted">
                      {unitLabel}
                    </Text>
                  </Text>
                ) : null}
              </Pressable>

              {group.canAdd ? (
                <Pressable
                  onPress={() => onAddFood(group.mealTypeId)}
                  accessibilityRole="button"
                  accessibilityLabel={t('dashboard.addFoodToMeal', {
                    defaultValue: 'Add food to {{meal}}',
                    meal: group.label,
                  })}
                  hitSlop={6}
                  className="h-7 w-7 rounded-full items-center justify-center bg-raised border border-border-subtle"
                  style={({ pressed }) => (pressed ? { opacity: 0.65 } : null)}
                >
                  <Icon name="add" size={15} color={textMuted || '#94a3b8'} />
                </Pressable>
              ) : null}
            </View>
          );
        })}
      </View>
    </View>
  );
};

export default OverviewMealsCard;
