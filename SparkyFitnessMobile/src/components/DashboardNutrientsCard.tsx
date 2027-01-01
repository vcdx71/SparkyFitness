import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, useWindowDimensions, View } from 'react-native';
import { useCSSVariable } from 'uniwind';
import { toDisplayCarbs } from '@workspace/shared';

import Icon from './Icon';
import MacroCard from './MacroCard';
import {
  dashboardNutrientMeta,
  getNutrientLabel,
} from '../constants/nutrients';
import type { UserCustomNutrient } from '../hooks/useCustomNutrients';
import type { DailySummary } from '../types/dailySummary';
import type { RootStackParamList } from '../types/navigation';
import { fromExerciseNote } from '../utils/breastfeedingLabel';
import { withAlpha } from '../utils/colors';
import { dayNutrient, getNetCarbsValue } from '../utils/nutrientUtils';

interface DashboardNutrientsCardProps {
  summary: DailySummary;
  /** The picked nutrients, in the order they show. */
  nutrientKeys: readonly string[];
  customNutrients: readonly UserCustomNutrient[];
  showNetCarbs: boolean;
  onOpenDetails: () => void;
  onOpenNutrient: (params: RootStackParamList['NutrientTrends']) => void;
}

const MIN_TWO_COLUMN_WIDTH = 260;
// The Dashboard and the card add 16 dp and 16 dp of padding on each side.
const HORIZONTAL_PADDING = 2 * (16 + 16);

/** The Dashboard's Nutrients card: the picked nutrients, each opening its day. */
const DashboardNutrientsCard: React.FC<DashboardNutrientsCardProps> = ({
  summary,
  nutrientKeys,
  customNutrients,
  showNetCarbs,
  onOpenDetails,
  onOpenNutrient,
}) => {
  const { t } = useTranslation();
  const { width, fontScale } = useWindowDimensions();
  const [gridWidth, setGridWidth] = useState(0);
  const stackNutrients =
    (gridWidth || width - HORIZONTAL_PADDING) / fontScale <
    MIN_TWO_COLUMN_WIDTH;
  const [accentColor, overfillColor] = useCSSVariable([
    '--color-accent-primary',
    '--color-progress-overfill',
  ]) as [string, string];
  // Vivid editorial palette matching Web Overview's summary bars.
  const nutrientColors: Record<string, string> = {
    protein: accentColor || '#3b82f6',
    carbs: '#f59e0b',
    fat: '#8b5cf6',
    dietary_fiber: '#10b981',
    sugars: '#ec4899',
    added_sugars: '#ec4899',
    sodium: '#a855f7',
    salt_g: '#a855f7',
    caffeine_mg: '#d97706',
    potassium: '#06b6d4',
    iron: '#ef4444',
    calcium: '#14b8a6',
    cholesterol: '#f97316',
    saturated_fat: '#a855f7',
    monounsaturated_fat: '#0ea5e9',
    polyunsaturated_fat: '#14b8a6',
    trans_fat: '#ef4444',
    vitamin_a: '#f97316',
    vitamin_c: '#eab308',
    water_ml: '#38bdf8',
    alcohol_g: '#f43f5e',
  };

  // A picked key that is neither built in nor one of the person's own (a custom
  // nutrient since deleted, or the glycemic index, which is no amount) is left out.
  const items = nutrientKeys.flatMap((key) => {
    if (key === 'calories' || key === 'glycemic_index') return [];
    const meta = dashboardNutrientMeta(key);
    const custom = meta
      ? undefined
      : customNutrients.find((nutrient) => nutrient.name === key);
    if (!meta && !custom) return [];
    return [
      {
        key,
        label: meta ? getNutrientLabel(t, key) : key,
        unit: meta?.unit ?? (custom?.unit || 'g'),
        ...dayNutrient(summary, key),
      },
    ];
  });
  if (items.length === 0) return null;

  return (
    <View className="bg-surface border border-border-subtle rounded-2xl p-4 mb-3 shadow-sm">
      <Pressable
        onPress={onOpenDetails}
        className="flex-row items-center justify-between gap-2 mb-3"
      >
        <View className="flex-row items-center gap-2.5 flex-1 min-w-0">
          <View
            className="h-8 w-8 rounded-xl items-center justify-center"
            style={{
              backgroundColor: withAlpha(accentColor || '#3b82f6', 0.14),
            }}
          >
            <Icon name="food" size={16} color={accentColor || '#3b82f6'} />
          </View>
          <View className="min-w-0 flex-1">
            <Text className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
              {t('dashboard.nutrientsEyebrow', {
                defaultValue: 'Macros & Micros',
              })}
            </Text>
            <Text
              className="text-base font-bold text-text-primary leading-tight"
              numberOfLines={1}
            >
              {t('dashboard.nutrients', { defaultValue: 'Nutrients' })}
            </Text>
          </View>
        </View>
        <View className="rounded-full bg-raised border border-border-subtle px-2.5 py-1 flex-row items-center gap-0.5">
          <Text className="text-xs font-semibold text-accent-primary">
            {t('common.details', { defaultValue: 'Details' })}
          </Text>
          <Icon name="chevron-forward" size={13} color={accentColor} />
        </View>
      </Pressable>
      <View
        testID="dashboard-nutrients-grid"
        className="flex-row flex-wrap justify-between"
        onLayout={({ nativeEvent }) => setGridWidth(nativeEvent.layout.width)}
      >
        {items.map(({ key, label, unit, consumed, goal }) => {
          const isNetCarbs = key === 'carbs' && showNetCarbs;
          return (
            <MacroCard
              key={key}
              widthClassName={stackNutrients ? 'w-full' : undefined}
              testID={`dashboard-nutrient-${key}`}
              label={
                isNetCarbs
                  ? t('nutrients.netCarbs', {
                      context: 'short',
                      defaultValue: 'Net Carbs',
                    })
                  : label
              }
              consumed={
                isNetCarbs
                  ? getNetCarbsValue(consumed, summary.fiber.consumed)
                  : consumed
              }
              goal={
                isNetCarbs && goal !== undefined
                  ? toDisplayCarbs(
                      goal,
                      summary.fiber.goal ?? 0,
                      'excluding_fiber'
                    )
                  : goal
              }
              color={nutrientColors[key] ?? accentColor ?? '#3b82f6'}
              overfillColor={overfillColor}
              unit={unit}
              note={
                key === 'protein' || key === 'carbs' || key === 'fat'
                  ? fromExerciseNote(summary.exerciseMacroAdded?.[key], t)
                  : undefined
              }
              // Trends hold total carbs, so a net carbs card opens them under
              // their own name and goal.
              onPress={() =>
                onOpenNutrient({
                  nutrientKey: key,
                  nutrientLabel: label,
                  unit,
                  goal,
                  initialDay: summary.date,
                })
              }
            />
          );
        })}
      </View>
    </View>
  );
};

export default DashboardNutrientsCard;
