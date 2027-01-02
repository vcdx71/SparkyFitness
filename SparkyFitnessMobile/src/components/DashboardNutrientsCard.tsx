import React from 'react';
import { useTranslation } from 'react-i18next';
import { useCSSVariable } from 'uniwind';
import { toDisplayCarbs } from '@workspace/shared';

import DashboardNutrientsFrame from './dashboard/DashboardNutrientsFrame';
import MacroCard from './MacroCard';
import {
  dashboardNutrientMeta,
  getNutrientLabel,
} from '../constants/nutrients';
import type { UserCustomNutrient } from '../hooks/useCustomNutrients';
import type { DailySummary } from '../types/dailySummary';
import type { RootStackParamList } from '../types/navigation';
import { fromExerciseNote } from '../utils/breastfeedingLabel';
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
  const [
    accentColor,
    overfillColor,
    proteinColor,
    carbsColor,
    fatColor,
    fiberColor,
  ] = useCSSVariable([
    '--color-accent-primary',
    '--color-progress-overfill',
    '--color-macro-protein',
    '--color-macro-carbs',
    '--color-macro-fat',
    '--color-macro-fiber',
  ]) as [string, string, string, string, string, string];
  // Theme macro tokens for Protein/Carbs/Fat/Fiber; vivid palette for secondary nutrients.
  const nutrientColors: Record<string, string> = {
    protein: proteinColor || accentColor || '#3b82f6',
    carbs: carbsColor || '#f59e0b',
    fat: fatColor || '#8b5cf6',
    dietary_fiber: fiberColor || '#10b981',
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
    <DashboardNutrientsFrame onPressDetails={onOpenDetails}>
      {(widthClassName) =>
        items.map(({ key, label, unit, consumed, goal }) => {
          const isNetCarbs = key === 'carbs' && showNetCarbs;
          return (
            <MacroCard
              key={key}
              widthClassName={widthClassName}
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
        })
      }
    </DashboardNutrientsFrame>
  );
};

export default DashboardNutrientsCard;
