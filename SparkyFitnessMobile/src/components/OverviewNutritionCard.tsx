import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, useWindowDimensions, View } from 'react-native';
import { useCSSVariable } from 'uniwind';
import {
  NUTRIENT_DISPLAY_MODES,
  energyFromKcal,
  toDisplayCarbs,
  type NutrientDisplayMode,
} from '@workspace/shared';

import {
  dashboardNutrientMeta,
  getNutrientLabel,
} from '../constants/nutrients';
import type { UserCustomNutrient } from '../hooks/useCustomNutrients';
import { useEnergyUnit } from '../hooks/useEnergyUnit';
import { useFoodLoggingPreferences } from '../hooks/useFoodLoggingPreferences';
import { formatLocalizedNumber } from '../localization';
import type { DailySummary } from '../types/dailySummary';
import { withAlpha } from '../utils/colors';
import { energyUnitLabel, formatEnergyNumber } from '../utils/energyUnit';
import { formatNutrientAmount } from '../utils/nutrientLocalization';
import { dayNutrient, getNetCarbsValue } from '../utils/nutrientUtils';
import Icon from './Icon';
import ProgressRing from './ProgressRing';

const DEFAULT_OVERVIEW_NUTRIENTS = [
  'protein',
  'carbs',
  'fat',
  'dietary_fiber',
] as const;

export const VIVID_NUTRIENT_COLORS: Record<string, string> = {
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

interface OverviewNutritionCardProps {
  summary: DailySummary;
  nutrientKeys: readonly string[];
  customNutrients: readonly UserCustomNutrient[];
  showNetCarbs: boolean;
  /** Optional short line for breastfeeding / workout refuel adjustments. */
  note?: string | null;
  onOpenDetails: () => void;
}

/**
 * Unified Calories & Macros overview card mirroring Web Overview's top-left
 * hero card: ring, Eaten / Exercise / Budget metrics, View mode cycle pill,
 * vivid 2-column macro/nutrient bars, and Net + P/C/F % footer. Tapping opens
 * the mobile Nutrition Summary details screen.
 */
const OverviewNutritionCard: React.FC<OverviewNutritionCardProps> = ({
  summary,
  nutrientKeys,
  customNutrients,
  showNetCarbs,
  note,
  onOpenDetails,
}) => {
  const { t } = useTranslation();
  const energyUnit = useEnergyUnit();
  const { width, fontScale } = useWindowDimensions();
  const [cardWidth, setCardWidth] = useState(0);
  const { nutrientDisplayMode, setNutrientDisplayMode } =
    useFoodLoggingPreferences();
  const [localMode, setLocalMode] = useState<NutrientDisplayMode | null>(null);
  const activeMode = localMode ?? nutrientDisplayMode;

  const [progressTrackColor, accentColor, dangerColor] = useCSSVariable([
    '--color-progress-track',
    '--color-accent-primary',
    '--color-icon-danger',
  ]) as [string, string, string];

  const cycleDisplayMode = () => {
    const idx = NUTRIENT_DISPLAY_MODES.indexOf(activeMode);
    const next =
      NUTRIENT_DISPLAY_MODES[(idx + 1) % NUTRIENT_DISPLAY_MODES.length] ??
      'consumed';
    setLocalMode(next);
    setNutrientDisplayMode(next);
  };

  const displayModeLabel =
    activeMode === 'remaining'
      ? t('dashboard.viewLeft', { defaultValue: 'View: Left' })
      : activeMode === 'both'
        ? t('dashboard.viewBoth', { defaultValue: 'View: Both' })
        : t('dashboard.viewEaten', { defaultValue: 'View: Eaten' });

  const { eaten, burned, remaining } = summary.calorieBalance;
  const budget = eaten + remaining;
  const unitLabel = energyUnitLabel(energyUnit, t);

  const ringProgress =
    budget > 0 ? Math.min(1, Math.max(0, eaten / budget)) : 0;
  const ringColor =
    remaining < 0 ? dangerColor || '#ef4444' : accentColor || '#3b82f6';

  const ringHeadline =
    activeMode === 'consumed'
      ? formatEnergyNumber(eaten, energyUnit)
      : formatEnergyNumber(Math.abs(remaining), energyUnit);
  const ringSubLabel =
    activeMode === 'consumed'
      ? t('dashboard.unitEaten', {
          defaultValue: '{{unit}} eaten',
          unit: unitLabel,
        })
      : remaining < 0
        ? t('dashboard.unitOver', {
            defaultValue: '{{unit}} over',
            unit: unitLabel,
          })
        : t('dashboard.unitLeft', {
            defaultValue: '{{unit}} left',
            unit: unitLabel,
          });

  const effectiveKeys =
    nutrientKeys.length > 0 ? nutrientKeys : DEFAULT_OVERVIEW_NUTRIENTS;

  const macroBars = useMemo(() => {
    return effectiveKeys.flatMap((key) => {
      if (key === 'calories' || key === 'glycemic_index') return [];
      const meta = dashboardNutrientMeta(key);
      const custom = meta
        ? undefined
        : customNutrients.find((nutrient) => nutrient.name === key);
      if (!meta && !custom) return [];

      const isNetCarbs = key === 'carbs' && showNetCarbs;
      const base = dayNutrient(summary, key);
      const consumed = isNetCarbs
        ? getNetCarbsValue(base.consumed, summary.fiber.consumed)
        : base.consumed;
      const goal =
        isNetCarbs && base.goal !== undefined
          ? toDisplayCarbs(
              base.goal,
              summary.fiber.goal ?? 0,
              'excluding_fiber'
            )
          : base.goal;
      const unit = meta?.unit ?? (custom?.unit || 'g');
      const label = isNetCarbs
        ? t('nutrients.netCarbs', {
            context: 'short',
            defaultValue: 'Net Carbs',
          })
        : meta
          ? getNutrientLabel(t, key)
          : key;

      const hasGoal = goal != null && goal > 0;
      const pct = hasGoal
        ? Math.min(100, Math.max(0, Math.round((consumed / goal) * 100)))
        : 0;
      const leftVal = hasGoal ? Math.max(0, goal - consumed) : 0;

      const amountText =
        activeMode === 'remaining' && hasGoal
          ? t('dashboard.amountLeft', {
              defaultValue: '{{value}}{{unit}} left',
              value: formatNutrientAmount(leftVal),
              unit,
            })
          : activeMode === 'both' && hasGoal
            ? `${formatNutrientAmount(consumed)} / ${formatNutrientAmount(goal)}${unit}`
            : `${formatNutrientAmount(consumed)}${unit}`;

      const color =
        key === 'protein'
          ? accentColor || '#3b82f6'
          : (VIVID_NUTRIENT_COLORS[key] ?? accentColor ?? '#3b82f6');

      return [{ key, label, amountText, pct, hasGoal, color }];
    });
  }, [
    effectiveKeys,
    customNutrients,
    showNetCarbs,
    summary,
    activeMode,
    accentColor,
    t,
  ]);

  const macroPercents = useMemo(() => {
    const pKcal = Math.max(0, summary.protein.consumed) * 4;
    const cKcal = Math.max(0, summary.carbs.consumed) * 4;
    const fKcal = Math.max(0, summary.fat.consumed) * 9;
    const total = pKcal + cKcal + fKcal;
    if (total <= 0) return null;
    const p = Math.round((pKcal / total) * 100);
    const c = Math.round((cKcal / total) * 100);
    const f = Math.max(0, 100 - p - c);
    return { p, c, f };
  }, [summary.protein.consumed, summary.carbs.consumed, summary.fat.consumed]);

  const netCalories = eaten - burned;
  const availableWidth = cardWidth || width - 32;
  const isWide = availableWidth >= 460 && fontScale <= 1.15;
  const stackTop = availableWidth < 310 || fontScale > 1.25;
  const ringSize = isWide ? 126 : stackTop ? 124 : 112;

  const statsStrip = (
    <View className="flex-row items-start justify-between gap-2">
      <View className="flex-1 min-w-0">
        <Text className="text-[11px] text-text-muted" numberOfLines={1}>
          {t('dashboard.eaten', { defaultValue: 'Eaten' })}
        </Text>
        <Text
          className="text-lg font-bold tabular-nums text-text-primary mt-0.5"
          numberOfLines={1}
        >
          {formatLocalizedNumber(Math.round(energyFromKcal(eaten, energyUnit)))}
        </Text>
      </View>
      <View className="flex-1 min-w-0">
        <Text className="text-[11px] text-text-muted" numberOfLines={1}>
          {t('dashboard.exercise', { defaultValue: 'Exercise' })}
        </Text>
        <Text
          className="text-lg font-bold tabular-nums mt-0.5"
          style={{ color: '#10b981' }}
          numberOfLines={1}
        >
          +
          {formatLocalizedNumber(
            Math.round(energyFromKcal(burned, energyUnit))
          )}
        </Text>
      </View>
      <View className="flex-1 min-w-0">
        <Text className="text-[11px] text-text-muted" numberOfLines={1}>
          {t('dashboard.budget', { defaultValue: 'Budget' })}
        </Text>
        <Text
          className="text-lg font-bold tabular-nums text-text-primary mt-0.5"
          numberOfLines={1}
        >
          {formatLocalizedNumber(
            Math.round(energyFromKcal(budget, energyUnit))
          )}
        </Text>
      </View>
    </View>
  );

  const macroGrid =
    macroBars.length > 0 ? (
      <View
        testID="overview-nutrition-bars"
        className="flex-row flex-wrap justify-between gap-y-3"
      >
        {macroBars.map((item) => (
          <View
            key={item.key}
            className={fontScale > 1.3 ? 'w-full' : 'w-[47.5%]'}
          >
            <View className="flex-row items-baseline justify-between gap-1 mb-1.5">
              <Text
                className="text-xs font-medium text-text-secondary shrink"
                numberOfLines={1}
              >
                {item.label}
              </Text>
              <Text
                className="text-xs font-semibold tabular-nums text-text-primary"
                numberOfLines={1}
              >
                {item.amountText}
              </Text>
            </View>
            <View
              className="h-1.5 w-full rounded-full overflow-hidden"
              style={{ backgroundColor: progressTrackColor || '#1e293b' }}
            >
              {item.hasGoal && item.pct > 0 ? (
                <View
                  className="h-full rounded-full"
                  style={{
                    width: `${item.pct}%`,
                    backgroundColor: item.color,
                  }}
                />
              ) : null}
            </View>
          </View>
        ))}
      </View>
    ) : null;

  return (
    <Pressable
      testID="overview-nutrition-card"
      onPress={onOpenDetails}
      accessibilityRole="button"
      accessibilityLabel={t('dashboard.openNutritionSummaryA11y', {
        defaultValue: 'Open nutrition summary',
      })}
      onLayout={({ nativeEvent }) => setCardWidth(nativeEvent.layout.width)}
      style={({ pressed }) => (pressed ? { opacity: 0.92 } : null)}
      className="bg-surface border border-border-subtle rounded-2xl p-4 mb-3 shadow-sm"
    >
      {/* Header: Icon pill + NUTRITION SUMMARY / Calories & macros + View cycle pill + Details */}
      <View className="flex-row items-center justify-between gap-2 mb-4">
        <View className="flex-row items-center gap-2.5 flex-1 min-w-0">
          <View
            className="h-9 w-9 rounded-xl items-center justify-center"
            style={{
              backgroundColor: withAlpha(accentColor || '#3b82f6', 0.16),
            }}
          >
            <Icon name="food" size={17} color={accentColor || '#3b82f6'} />
          </View>
          <View className="min-w-0 flex-1">
            <Text
              className="text-[10px] font-bold uppercase tracking-wider text-text-muted"
              numberOfLines={1}
            >
              {t('dashboard.nutritionSummaryEyebrow', {
                defaultValue: 'Nutrition Summary',
              })}
            </Text>
            <Text
              className="text-base font-bold text-text-primary leading-tight"
              numberOfLines={1}
            >
              {t('dashboard.caloriesAndMacros', {
                defaultValue: 'Calories & macros',
              })}
            </Text>
          </View>
        </View>

        <View className="flex-row items-center gap-2">
          <Pressable
            testID="overview-nutrition-view-mode"
            onPress={(e) => {
              e?.stopPropagation?.();
              cycleDisplayMode();
            }}
            accessibilityRole="button"
            hitSlop={4}
            className="rounded-full bg-raised border border-border-subtle px-2.5 py-1"
            style={({ pressed }) => (pressed ? { opacity: 0.7 } : null)}
          >
            <Text className="text-[11px] font-semibold text-text-primary">
              {displayModeLabel}
            </Text>
          </Pressable>
          <Pressable
            testID="overview-nutrition-details-btn"
            onPress={(e) => {
              e?.stopPropagation?.();
              onOpenDetails();
            }}
            accessibilityRole="button"
            hitSlop={6}
          >
            <Text className="text-xs font-semibold text-text-secondary">
              {t('common.details', { defaultValue: 'Details' })}
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Main Content: Ring + Eaten/Exercise/Budget + Vivid Macro Bars */}
      {isWide ? (
        <View className="flex-row items-center gap-5">
          <View
            className="relative items-center justify-center"
            style={{ width: ringSize, height: ringSize }}
          >
            <ProgressRing
              progress={ringProgress}
              size={ringSize}
              strokeWidth={11}
              color={ringColor}
              backgroundColor={progressTrackColor}
            />
            <View className="absolute items-center justify-center px-2">
              <Text
                className="text-2xl font-bold tabular-nums text-text-primary leading-none"
                numberOfLines={1}
              >
                {ringHeadline}
              </Text>
              <Text
                className="text-[11px] text-text-muted mt-1"
                numberOfLines={1}
              >
                {ringSubLabel}
              </Text>
            </View>
          </View>
          <View className="flex-1 min-w-0 gap-4">
            {statsStrip}
            {macroGrid}
          </View>
        </View>
      ) : (
        <View className="gap-4">
          <View
            className={
              stackTop ? 'items-center gap-4' : 'flex-row items-center gap-4'
            }
          >
            <View
              className="relative items-center justify-center"
              style={{ width: ringSize, height: ringSize }}
            >
              <ProgressRing
                progress={ringProgress}
                size={ringSize}
                strokeWidth={10}
                color={ringColor}
                backgroundColor={progressTrackColor}
              />
              <View className="absolute items-center justify-center px-2">
                <Text
                  className="text-xl font-bold tabular-nums text-text-primary leading-none"
                  numberOfLines={1}
                >
                  {ringHeadline}
                </Text>
                <Text
                  className="text-[11px] text-text-muted mt-1"
                  numberOfLines={1}
                >
                  {ringSubLabel}
                </Text>
              </View>
            </View>
            <View className={stackTop ? 'w-full' : 'flex-1 min-w-0'}>
              {statsStrip}
            </View>
          </View>
          {macroGrid}
        </View>
      )}

      {note ? (
        <Text className="text-text-muted text-xs text-center mt-3">{note}</Text>
      ) : null}

      {/* Footer: Net + P/C/F % */}
      <View
        testID="overview-nutrition-footer"
        className="mt-4 pt-3 border-t border-border-subtle flex-row flex-wrap items-center justify-between gap-2"
      >
        <Text className="text-xs text-text-muted tabular-nums">
          {t('dashboard.netShort', {
            defaultValue: 'Net: {{value}} {{unit}}',
            value: formatEnergyNumber(netCalories, energyUnit),
            unit: unitLabel,
          })}
        </Text>
        {macroPercents ? (
          <Text className="text-xs text-text-muted tabular-nums">
            {t('dashboard.macroSplit', {
              defaultValue: 'P {{p}}% · C {{c}}% · F {{f}}%',
              p: macroPercents.p,
              c: macroPercents.c,
              f: macroPercents.f,
            })}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
};

export default OverviewNutritionCard;
