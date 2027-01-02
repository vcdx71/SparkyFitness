import { Canvas, LinearGradient, Path, vec } from '@shopify/react-native-skia';
import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import type { HealthTrendKey } from '../constants/healthTrends';
import { useCurrentFast, useFastingHistory } from '../hooks/useFasting';
import { useFastingTimer } from '../hooks/useFastingTimer';
import type {
  HeartRateTrendSeries,
  SleepTrendSeries,
  StepsTrendSeries,
} from '../hooks/useHealthTrends';
import type { WeightDataPoint } from '../hooks/useMeasurementsRange';
import { formatLocalizedNumber } from '../localization';
import type { HealthTrendSeries } from '../types/healthTrends';
import { withAlpha } from '../utils/colors';
import Icon, { type IconName } from './Icon';

interface OverviewVitalsGridProps {
  sleep?: SleepTrendSeries;
  steps?: StepsTrendSeries;
  weight?: HealthTrendSeries<WeightDataPoint>;
  heartRate?: HeartRateTrendSeries;
  weightUnit: 'kg' | 'lbs';
  showFasting: boolean;
  /** Respects Settings -> Health Trends visibility switches when provided. */
  visibleTrends?: readonly HealthTrendKey[];
  onPressSleep: () => void;
  onPressSteps: () => void;
  onPressWeight: () => void;
  onPressFasting: () => void;
  onPressHeartRate: () => void;
}

const SPARK_HEIGHT = 44;

/** Smooth quadratic-bezier SVG path + closed area fill for compact vital tiles. */
function buildSparklinePaths(
  values: readonly number[],
  width: number,
  height: number
): { line: string; area: string } | null {
  if (values.length < 2 || width <= 4) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const padY = 4;
  const usableH = height - padY * 2;
  const stepX = width / (values.length - 1);

  const pts = values.map((v, idx) => ({
    x: idx * stepX,
    y: padY + usableH * (1 - (v - min) / span),
  }));

  const first = pts[0];
  const last = pts[pts.length - 1];
  if (!first || !last) return null;

  let line = `M ${first.x.toFixed(1)} ${first.y.toFixed(1)}`;
  for (let i = 1; i < pts.length; i += 1) {
    const prev = pts[i - 1]!;
    const curr = pts[i]!;
    const midX = ((prev.x + curr.x) / 2).toFixed(1);
    const midY = ((prev.y + curr.y) / 2).toFixed(1);
    line += ` Q ${prev.x.toFixed(1)} ${prev.y.toFixed(1)}, ${midX} ${midY}`;
  }
  line += ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;

  const area = `${line} L ${last.x.toFixed(1)} ${height} L ${first.x.toFixed(1)} ${height} Z`;
  return { line, area };
}

interface SparklineProps {
  values: readonly number[];
  color: string;
}

const MiniSparkline: React.FC<SparklineProps> = ({ values, color }) => {
  const [width, setWidth] = useState(0);
  const paths = useMemo(
    () => buildSparklinePaths(values, width, SPARK_HEIGHT),
    [values, width]
  );

  return (
    <View
      className="mt-2.5 w-full"
      style={{ height: SPARK_HEIGHT }}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
    >
      {paths && width > 0 ? (
        <Canvas style={{ width, height: SPARK_HEIGHT }}>
          <Path path={paths.area} style="fill">
            <LinearGradient
              start={vec(0, 0)}
              end={vec(0, SPARK_HEIGHT)}
              colors={[withAlpha(color, 0.32), withAlpha(color, 0)]}
            />
          </Path>
          <Path
            path={paths.line}
            style="stroke"
            strokeWidth={2}
            strokeCap="round"
            strokeJoin="round"
            color={color}
          />
        </Canvas>
      ) : null}
    </View>
  );
};

interface VitalTileProps {
  icon: IconName;
  color: string;
  eyebrow: string;
  headline: string;
  subtitle: string;
  onPress: () => void;
  children: React.ReactNode;
}

const VitalTile: React.FC<VitalTileProps> = ({
  icon,
  color,
  eyebrow,
  headline,
  subtitle,
  onPress,
  children,
}) => (
  <Pressable
    onPress={onPress}
    accessibilityRole="button"
    style={({ pressed }) => (pressed ? { opacity: 0.75 } : null)}
    className="w-[48.5%] rounded-2xl border border-border-subtle bg-surface p-3.5 shadow-sm"
  >
    <View className="flex-row items-center gap-2.5">
      <View
        className="h-8 w-8 rounded-xl items-center justify-center"
        style={{ backgroundColor: withAlpha(color, 0.16) }}
      >
        <Icon name={icon} size={16} color={color} />
      </View>
      <View className="min-w-0 flex-1">
        <Text
          className="text-[10px] font-bold uppercase tracking-wider text-text-muted"
          numberOfLines={1}
        >
          {eyebrow}
        </Text>
        <Text
          className="text-lg font-bold tabular-nums text-text-primary leading-tight"
          numberOfLines={1}
        >
          {headline}
        </Text>
      </View>
    </View>
    {children}
    <Text className="mt-1.5 text-[11px] text-text-muted" numberOfLines={1}>
      {subtitle}
    </Text>
  </Pressable>
);

const FastingVitalTile: React.FC<{ onPress: () => void }> = ({ onPress }) => {
  const { t } = useTranslation();
  const { data: currentFast } = useCurrentFast();
  const { data: history } = useFastingHistory(1);

  const isActive = !!currentFast && currentFast.status === 'ACTIVE';
  const timer = useFastingTimer(
    currentFast?.start_time,
    currentFast?.target_end_time,
    isActive
  );

  const latest = history?.[0];
  const color = '#f59e0b';

  const elapsedMinutes = isActive
    ? Math.floor(timer.elapsedMs / 60_000)
    : (latest?.duration_minutes ?? null);
  const headline =
    elapsedMinutes != null
      ? t('dashboard.vitalsHoursMins', {
          defaultValue: '{{h}}h {{m}}m',
          h: Math.floor(elapsedMinutes / 60),
          m: String(Math.round(elapsedMinutes % 60)).padStart(2, '0'),
        })
      : '—';

  const pct = isActive ? Math.min(100, Math.round(timer.progress * 100)) : 0;
  const subtitle = isActive
    ? t('dashboard.vitalsActiveFast', {
        defaultValue: '{{pct}}% of fast',
        pct: formatLocalizedNumber(pct),
      })
    : latest
      ? t('dashboard.vitalsLastFast', { defaultValue: 'Last completed fast' })
      : t('dashboard.vitalsNoFast', { defaultValue: 'No active fast' });

  return (
    <VitalTile
      icon="timer"
      color={color}
      eyebrow={t('dashboard.vitalsFastingEyebrow', { defaultValue: 'Fasting' })}
      headline={headline}
      subtitle={subtitle}
      onPress={onPress}
    >
      <View className="mt-2.5 justify-center" style={{ height: SPARK_HEIGHT }}>
        <View
          className="h-2 w-full rounded-full overflow-hidden"
          style={{ backgroundColor: withAlpha(color, 0.18) }}
        >
          <View
            className="h-full rounded-full"
            style={{
              width: `${isActive ? Math.max(4, pct) : latest ? 100 : 0}%`,
              backgroundColor: color,
              opacity: isActive ? 1 : 0.45,
            }}
          />
        </View>
      </View>
    </VitalTile>
  );
};

/**
 * 2x2 sparkline vitals grid matching Web Overview's bottom Sleep, Steps,
 * Weight, and Fasting (or Resting HR) bento tiles.
 */
const OverviewVitalsGrid: React.FC<OverviewVitalsGridProps> = ({
  sleep,
  steps,
  weight,
  heartRate,
  weightUnit,
  showFasting,
  visibleTrends,
  onPressSleep,
  onPressSteps,
  onPressWeight,
  onPressFasting,
  onPressHeartRate,
}) => {
  const { t } = useTranslation();
  const isTrendVisible = (key: HealthTrendKey) =>
    visibleTrends === undefined || visibleTrends.includes(key);
  const showSleepTile = isTrendVisible('sleep');
  const showStepsTile = isTrendVisible('steps');
  const showWeightTile = isTrendVisible('weight');
  const showHeartRateTile = !showFasting && isTrendVisible('heartRate');

  const sleepSeries = useMemo(
    () =>
      (sleep?.data ?? [])
        .map((d) =>
          d.timeAsleepSeconds != null
            ? d.timeAsleepSeconds / 3600
            : d.timeInBedSeconds > 0
              ? d.timeInBedSeconds / 3600
              : null
        )
        .filter((v): v is number => v !== null && v > 0)
        .slice(-14),
    [sleep?.data]
  );

  const stepsSeries = useMemo(
    () =>
      (steps?.data ?? [])
        .map((d) => d.steps)
        .filter((v) => v > 0)
        .slice(-14),
    [steps?.data]
  );

  const weightSeries = useMemo(
    () =>
      (weight?.data ?? [])
        .map((d) => d.weight)
        .filter((v) => v > 0)
        .slice(-14),
    [weight?.data]
  );

  const rhrSeries = useMemo(
    () =>
      (heartRate?.data ?? [])
        .map((d) => d.restingHr)
        .filter((v): v is number => typeof v === 'number' && v > 0)
        .slice(-14),
    [heartRate?.data]
  );

  const hasVisibleTile =
    showSleepTile ||
    showStepsTile ||
    showWeightTile ||
    showFasting ||
    showHeartRateTile;
  const hasAnyData =
    (showSleepTile && sleepSeries.length > 0) ||
    (showStepsTile && stepsSeries.length > 0) ||
    (showWeightTile && weightSeries.length > 0) ||
    (showHeartRateTile && rhrSeries.length > 0) ||
    (showFasting &&
      (sleepSeries.length > 0 ||
        stepsSeries.length > 0 ||
        weightSeries.length > 0 ||
        rhrSeries.length > 0));

  if (!hasVisibleTile || !hasAnyData) return null;

  const latestSleep = sleepSeries[sleepSeries.length - 1];
  const avgSleep =
    sleepSeries.length > 0
      ? sleepSeries.reduce((s, v) => s + v, 0) / sleepSeries.length
      : null;

  const latestSteps = stepsSeries[stepsSeries.length - 1];
  const avgSteps =
    stepsSeries.length > 0
      ? Math.round(stepsSeries.reduce((s, v) => s + v, 0) / stepsSeries.length)
      : null;

  const latestWeight = weightSeries[weightSeries.length - 1];
  const weightDelta =
    weightSeries.length >= 2
      ? (latestWeight ?? 0) - (weightSeries[0] ?? 0)
      : null;

  const latestRhr = rhrSeries[rhrSeries.length - 1];

  return (
    <View
      testID="overview-vitals-grid"
      className="flex-row flex-wrap justify-between gap-y-3 mb-3"
    >
      {showSleepTile ? (
        <VitalTile
          icon="sleep-nap"
          color="#8b5cf6"
          eyebrow={t('dashboard.vitalsSleepEyebrow', { defaultValue: 'Sleep' })}
          headline={
            latestSleep != null
              ? t('dashboard.vitalsHoursShort', {
                  defaultValue: '{{value}} h',
                  value: formatLocalizedNumber(latestSleep, {
                    maximumFractionDigits: 1,
                  }),
                })
              : '—'
          }
          subtitle={
            avgSleep != null
              ? t('dashboard.vitalsAvgHours', {
                  defaultValue: 'Avg {{value}} h',
                  value: formatLocalizedNumber(avgSleep, {
                    maximumFractionDigits: 1,
                  }),
                })
              : t('dashboard.vitalsNoData', { defaultValue: 'No data yet' })
          }
          onPress={onPressSleep}
        >
          <MiniSparkline values={sleepSeries} color="#8b5cf6" />
        </VitalTile>
      ) : null}

      {showStepsTile ? (
        <VitalTile
          icon="footprints"
          color="#10b981"
          eyebrow={t('dashboard.vitalsStepsEyebrow', { defaultValue: 'Steps' })}
          headline={
            latestSteps != null
              ? formatLocalizedNumber(Math.round(latestSteps))
              : '—'
          }
          subtitle={
            avgSteps != null
              ? t('dashboard.vitalsAvgSteps', {
                  defaultValue: 'Avg {{value}}/day',
                  value: formatLocalizedNumber(avgSteps),
                })
              : t('dashboard.vitalsNoData', { defaultValue: 'No data yet' })
          }
          onPress={onPressSteps}
        >
          <MiniSparkline values={stepsSeries} color="#10b981" />
        </VitalTile>
      ) : null}

      {showWeightTile ? (
        <VitalTile
          icon="scale"
          color="#d95d39"
          eyebrow={t('dashboard.vitalsWeightEyebrow', {
            defaultValue: 'Weight',
          })}
          headline={
            latestWeight != null
              ? `${formatLocalizedNumber(latestWeight, { maximumFractionDigits: 1 })} ${weightUnit}`
              : '—'
          }
          subtitle={
            weightDelta != null
              ? `${weightDelta > 0 ? '+' : ''}${formatLocalizedNumber(weightDelta, { maximumFractionDigits: 1 })} ${weightUnit}`
              : t('dashboard.vitalsNoData', { defaultValue: 'No data yet' })
          }
          onPress={onPressWeight}
        >
          <MiniSparkline values={weightSeries} color="#d95d39" />
        </VitalTile>
      ) : null}

      {showFasting ? (
        <FastingVitalTile onPress={onPressFasting} />
      ) : showHeartRateTile ? (
        <VitalTile
          icon="heart-rate"
          color="#ef4444"
          eyebrow={t('dashboard.vitalsRhrEyebrow', {
            defaultValue: 'Resting HR',
          })}
          headline={
            latestRhr != null
              ? t('dashboard.vitalsBpmShort', {
                  defaultValue: '{{value}} bpm',
                  value: formatLocalizedNumber(Math.round(latestRhr)),
                })
              : '—'
          }
          subtitle={
            heartRate?.averageRestingHr != null
              ? t('dashboard.vitalsAvgBpm', {
                  defaultValue: 'Avg {{value}} bpm',
                  value: formatLocalizedNumber(
                    Math.round(heartRate.averageRestingHr)
                  ),
                })
              : t('dashboard.vitalsNoData', { defaultValue: 'No data yet' })
          }
          onPress={onPressHeartRate}
        >
          <MiniSparkline values={rhrSeries} color="#ef4444" />
        </VitalTile>
      ) : null}
    </View>
  );
};

export default OverviewVitalsGrid;
