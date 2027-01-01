import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View, Text, useWindowDimensions } from 'react-native';
import { useCSSVariable } from 'uniwind';
import Icon from './Icon';
import ProgressRing from './ProgressRing';
import { withAlpha } from '../utils/colors';
import { formatLocalizedNumber } from '../localization';
import { energyFromKcal } from '@workspace/shared';
import { useEnergyUnit } from '../hooks/useEnergyUnit';
import { energyUnitLabel, formatEnergyNumber } from '../utils/energyUnit';

interface SideStatProps {
  label: string;
  value: number;
  stacked: boolean;
  valueClassName?: string;
}

const SideStat: React.FC<SideStatProps> = ({
  label,
  value,
  stacked,
  valueClassName = 'text-text-primary',
}) => (
  <View
    className={
      stacked
        ? 'flex-row flex-wrap items-baseline gap-x-3 gap-y-1'
        : 'flex-1 items-center justify-center'
    }
  >
    <Text
      className={
        stacked
          ? `max-w-full text-base font-semibold tabular-nums ${valueClassName}`
          : `max-w-full text-xl font-bold tabular-nums ${valueClassName}`
      }
    >
      {formatLocalizedNumber(Math.round(value))}
    </Text>
    <Text className="mt-1 max-w-full text-xs text-text-secondary">{label}</Text>
  </View>
);

interface CalorieRingCardProps {
  caloriesConsumed: number;
  caloriesBurned: number;
  calorieGoal: number;
  remainingCalories: number;
  progressPercent: number;
  /** Optional macro totals (grams) to show the P / C / F percentage footer. */
  macroSplit?: { protein: number; carbs: number; fat: number };
  /** A short line under the ring, such as the breastfeeding extra. */
  note?: string | null;
}

const CalorieRingCard: React.FC<CalorieRingCardProps> = ({
  caloriesConsumed,
  caloriesBurned,
  calorieGoal,
  remainingCalories,
  progressPercent,
  macroSplit,
  note,
}) => {
  const { t } = useTranslation();
  const { width, fontScale } = useWindowDimensions();
  const [cardWidth, setCardWidth] = useState(0);
  const availableWidth = cardWidth || width - 32;
  // The 160 dp ring, 32 dp card padding and 16 dp ring margins stay fixed.
  const stacked = availableWidth < 208 + 2 * 60 * fontScale || fontScale > 1.25;
  const energyUnit = useEnergyUnit();
  const [progressTrackColor, progressFillColor] = useCSSVariable([
    '--color-progress-track',
    '--color-accent-primary',
  ]) as [string, string];

  const displayRemaining =
    Math.round(energyFromKcal(remainingCalories, energyUnit)) || 0;
  const consumed = (
    <SideStat
      label={t('dashboard.consumed', { defaultValue: 'Consumed' })}
      value={energyFromKcal(caloriesConsumed, energyUnit)}
      stacked={stacked}
    />
  );
  const burned = (
    <SideStat
      label={t('dashboard.burned', { defaultValue: 'Burned' })}
      value={energyFromKcal(caloriesBurned, energyUnit)}
      stacked={stacked}
      valueClassName={
        caloriesBurned > 0 ? 'text-exercise' : 'text-text-primary'
      }
    />
  );

  const macroPercents = (() => {
    if (!macroSplit) return null;
    const pKcal = Math.max(0, macroSplit.protein) * 4;
    const cKcal = Math.max(0, macroSplit.carbs) * 4;
    const fKcal = Math.max(0, macroSplit.fat) * 9;
    const total = pKcal + cKcal + fKcal;
    if (total <= 0) return null;
    const p = Math.round((pKcal / total) * 100);
    const c = Math.round((cKcal / total) * 100);
    const f = Math.max(0, 100 - p - c);
    return { p, c, f };
  })();
  const netCalories = caloriesConsumed - caloriesBurned;

  return (
    <View
      testID="calorie-ring-card"
      className="bg-surface border border-border-subtle rounded-2xl p-4 mb-3 shadow-sm"
      onLayout={({ nativeEvent }) => setCardWidth(nativeEvent.layout.width)}
    >
      <View className="flex-row items-center gap-2.5 mb-3">
        <View
          className="h-8 w-8 rounded-xl items-center justify-center"
          style={{ backgroundColor: withAlpha(progressFillColor, 0.14) }}
        >
          <Icon name="food" size={16} color={progressFillColor} />
        </View>
        <View>
          <Text className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
            {t('dashboard.energyEyebrow', { defaultValue: 'Energy' })}
          </Text>
          <Text className="text-base font-bold text-text-primary leading-tight">
            {t('dashboard.calories', { defaultValue: 'Calories' })}
          </Text>
        </View>
      </View>
      <View
        className={stacked ? 'gap-2' : 'flex-row items-center justify-center'}
      >
        {!stacked && consumed}
        <View
          className={
            stacked
              ? 'flex-row items-center gap-3'
              : 'relative mx-2 items-center justify-center'
          }
        >
          <View>
            <ProgressRing
              progress={progressPercent}
              size={stacked ? 60 : 160}
              strokeWidth={stacked ? 5 : 12}
              color={progressFillColor}
              backgroundColor={progressTrackColor}
            />
          </View>
          <View
            className={
              stacked
                ? 'min-w-0 flex-1'
                : 'absolute items-center justify-center'
            }
          >
            <Text className="text-2xl font-bold text-text-primary">
              {formatLocalizedNumber(displayRemaining)}
            </Text>
            <Text className="text-text-secondary text-xs">
              {t('dashboard.remaining', { defaultValue: 'remaining' })}
            </Text>
            <Text
              className={
                stacked
                  ? 'mt-0.5 text-xs text-text-secondary'
                  : 'mt-0.5 text-xs text-text-muted'
              }
            >
              {t('dashboard.ofCaloriesWithUnit', {
                defaultValue: 'of {{value}} {{unit}}',
                value: formatEnergyNumber(calorieGoal, energyUnit),
                unit: energyUnitLabel(energyUnit, t),
              })}
            </Text>
          </View>
        </View>

        {stacked && consumed}
        {burned}
      </View>
      {note ? (
        <Text className="text-text-muted text-xs text-center mt-2">{note}</Text>
      ) : null}
      {macroSplit ? (
        <View
          testID="calorie-ring-footer"
          className="mt-3.5 pt-3 border-t border-border-subtle flex-row flex-wrap items-center justify-between gap-2"
        >
          <Text className="text-xs text-text-secondary tabular-nums">
            {t('dashboard.netShort', {
              defaultValue: 'Net: {{value}} {{unit}}',
              value: formatEnergyNumber(netCalories, energyUnit),
              unit: energyUnitLabel(energyUnit, t),
            })}
          </Text>
          {macroPercents ? (
            <Text className="text-xs text-text-secondary tabular-nums">
              {t('dashboard.macroSplit', {
                defaultValue: 'P {{p}}% · C {{c}}% · F {{f}}%',
                p: macroPercents.p,
                c: macroPercents.c,
                f: macroPercents.f,
              })}
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
};

export default CalorieRingCard;
