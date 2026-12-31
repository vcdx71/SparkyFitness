import React, { useContext, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  Text,
  View,
  useColorScheme,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { QueryClientContext, useQuery } from '@tanstack/react-query';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Svg, { Circle } from 'react-native-svg';
import { useCSSVariable } from 'uniwind';
import { addDays } from '@workspace/shared';
import { fetchCoreReports } from '../../services/api/reportsApi';
import { fetchGoalsRange } from '../../services/api/goalsApi';
import { fetchMoodEntries } from '../../services/api/moodApi';
import { useEnergyUnit } from '../../hooks/useEnergyUnit';
import { useMobileFeatures } from '../../hooks/useMobileFeatures';
import { usePreferences } from '../../hooks/usePreferences';
import { useServerConnection } from '../../hooks/useServerConnection';
import { useToday } from '../../hooks/useDeviceClock';
import { useThemeAppearance } from '../../services/themeService';
import { formatLocalizedNumber } from '../../localization';
import { energyUnitLabel } from '../../utils/energyUnit';
import {
  buildWeeklyReportSummary,
  type WeeklyAreaScore,
} from '../../utils/weeklyReportSummary';
import { withAlpha } from '../../utils/colors';
import type { RootStackParamList } from '../../types/navigation';
import Icon from '../Icon';
import SegmentedControl, { type Segment } from '../SegmentedControl';
import SparkyStarIcon from '../SparkyStarIcon';

type WeeklyRangeKey = '7d' | '14d' | '30d';

const RANGE_DAYS: Record<WeeklyRangeKey, number> = {
  '7d': 7,
  '14d': 14,
  '30d': 30,
};

interface WeeklyReportSectionProps {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Reports'>;
}

const AreaScoreRing: React.FC<{
  score: number | null;
  label: string;
  ringColor: string;
  trackColor: string;
  onPress: () => void;
}> = ({ score, label, ringColor, trackColor, onPress }) => {
  const size = 72;
  const strokeWidth = 6.5;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const pct = score != null ? Math.min(100, Math.max(0, score)) : 0;
  const offset = circumference * (1 - pct / 100);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      className="w-[31%] items-center rounded-2xl py-2.5 px-1"
      style={({ pressed }) => (pressed ? { opacity: 0.7 } : null)}
    >
      <View className="relative h-[72px] w-[72px] items-center justify-center">
        <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={trackColor}
            strokeWidth={strokeWidth}
          />
          {score != null ? (
            <Circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={ringColor}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={`${circumference} ${circumference}`}
              strokeDashoffset={offset}
              rotation={-90}
              origin={`${size / 2}, ${size / 2}`}
            />
          ) : null}
        </Svg>
        <View className="absolute inset-0 items-center justify-center">
          <Text className="text-base font-bold text-text-primary tabular-nums">
            {score != null ? formatLocalizedNumber(Math.round(score)) : '—'}
          </Text>
        </View>
      </View>
      <Text
        className="mt-1.5 text-xs font-medium text-text-secondary text-center"
        numberOfLines={1}
      >
        {label}
      </Text>
    </Pressable>
  );
};

const WeeklyReportContent: React.FC<WeeklyReportSectionProps> = ({
  navigation,
}) => {
  const { t, i18n } = useTranslation();
  const locale = i18n.language.startsWith('pl') ? 'pl-PL' : 'en-US';
  const today = useToday();
  const systemScheme = useColorScheme();
  const appearance = useThemeAppearance();
  const isLightTheme =
    appearance.mode === 'Light' ||
    (appearance.mode === 'System' && systemScheme !== 'dark');

  const [rangeKey, setRangeKey] = useState<WeeklyRangeKey>('7d');
  const [selectedDayIndex, setSelectedDayIndex] = useState<number | null>(null);
  const rangeDays = RANGE_DAYS[rangeKey];
  const endDate = today;
  const startDate = addDays(endDate, -(rangeDays - 1));
  const priorEndDate = addDays(startDate, -1);
  const priorStartDate = addDays(priorEndDate, -(rangeDays - 1));

  const energyUnit = useEnergyUnit();
  const energyLabel = energyUnitLabel(energyUnit, t);
  const { preferences } = usePreferences();
  const weightUnit: 'kg' | 'lbs' =
    (preferences?.default_weight_unit ?? 'kg') === 'kg' ? 'kg' : 'lbs';
  const { isEnabled: isFeatureOn } = useMobileFeatures();
  const showMedications = isFeatureOn('medications');

  const [
    accentPrimary,
    progressTrack,
    macroProtein,
    macroCarbs,
    macroFat,
    successColor,
    dangerColor,
    warningColor,
    catViolet,
    catBlue,
    catTeal,
    borderSubtle,
    surfaceColor,
    raisedColor,
  ] = useCSSVariable([
    '--color-accent-primary',
    '--color-progress-track',
    '--color-macro-protein',
    '--color-macro-carbs',
    '--color-macro-fat',
    '--color-icon-success',
    '--color-bg-danger',
    '--color-date-past',
    '--color-cat-violet',
    '--color-cat-blue',
    '--color-cat-teal',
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
    string,
    string,
    string,
    string,
    string,
  ];

  const currentQuery = useQuery({
    queryKey: ['weeklyReport', 'core', startDate, endDate],
    queryFn: () => fetchCoreReports(startDate, endDate),
    staleTime: 1000 * 60 * 5,
  });

  const priorQuery = useQuery({
    queryKey: ['weeklyReport', 'core', priorStartDate, priorEndDate],
    queryFn: () => fetchCoreReports(priorStartDate, priorEndDate),
    staleTime: 1000 * 60 * 10,
  });

  const goalsQuery = useQuery({
    queryKey: ['weeklyReport', 'goals', startDate, endDate],
    queryFn: () => fetchGoalsRange(startDate, endDate, false),
    staleTime: 1000 * 60 * 10,
  });

  const moodQuery = useQuery({
    queryKey: ['weeklyReport', 'mood', startDate, endDate],
    queryFn: () => fetchMoodEntries(startDate, endDate),
    staleTime: 1000 * 60 * 5,
  });

  const summary = useMemo(
    () =>
      buildWeeklyReportSummary({
        startDate,
        endDate,
        rangeDays,
        currentData: currentQuery.data,
        priorData: priorQuery.data,
        goalData: goalsQuery.data,
        moodData: moodQuery.data,
        showMedications,
        energyUnit,
        energyLabel,
        weightUnit,
        locale,
        t,
      }),
    [
      startDate,
      endDate,
      rangeDays,
      currentQuery.data,
      priorQuery.data,
      goalsQuery.data,
      moodQuery.data,
      showMedications,
      energyUnit,
      energyLabel,
      weightUnit,
      locale,
      t,
    ]
  );

  const rangeSegments: Segment<WeeklyRangeKey>[] = [
    {
      key: '7d',
      label: t('reports.weekly.range7d', { defaultValue: '7d' }),
    },
    {
      key: '14d',
      label: t('reports.weekly.range14d', { defaultValue: '14d' }),
    },
    {
      key: '30d',
      label: t('reports.weekly.range30d', { defaultValue: '30d' }),
    },
  ];

  const areaColors: Record<WeeklyAreaScore['id'], string> = {
    nutrition: macroProtein,
    training: accentPrimary,
    sleep: catViolet,
    mood: warningColor,
    medications: catTeal,
  };

  const maxMacroEnergy = Math.max(
    1,
    ...summary.macroChartData.map((row) => row.totalEnergy)
  );
  const clampedDayIndex =
    selectedDayIndex !== null &&
    selectedDayIndex < summary.macroChartData.length
      ? selectedDayIndex
      : null;
  const inspectedRow =
    clampedDayIndex !== null ? summary.macroChartData[clampedDayIndex] : null;
  const isWeekWindow = rangeDays <= 8;

  return (
    <View testID="weekly-report-section" className="gap-4 mb-6">
      <SegmentedControl
        segments={rangeSegments}
        activeKey={rangeKey}
        onSelect={(key) => {
          setRangeKey(key);
          setSelectedDayIndex(null);
        }}
      />

      {currentQuery.isLoading && !currentQuery.data ? (
        <View className="bg-surface border border-border-subtle rounded-2xl p-6 items-center justify-center shadow-sm">
          <ActivityIndicator color={accentPrimary} />
          <Text className="text-sm text-text-secondary mt-3">
            {t('reports.weekly.loading', {
              defaultValue: 'Loading weekly report…',
            })}
          </Text>
        </View>
      ) : currentQuery.isError && !currentQuery.data ? (
        <View className="bg-surface border border-border-subtle rounded-2xl p-5 items-center shadow-sm">
          <Text className="text-sm text-text-secondary text-center">
            {t('reports.weekly.loadFailed', {
              defaultValue: 'Could not load your weekly report.',
            })}
          </Text>
          <Pressable
            onPress={() => void currentQuery.refetch()}
            className="mt-3 rounded-full px-4 py-1.5"
            style={{ backgroundColor: withAlpha(accentPrimary, 0.14) }}
          >
            <Text
              className="text-xs font-semibold"
              style={{ color: accentPrimary }}
            >
              {t('common.retry', { defaultValue: 'Retry' })}
            </Text>
          </Pressable>
        </View>
      ) : (
        <>
          {/* Hero Score Card */}
          <View
            className="rounded-2xl p-5 overflow-hidden shadow-sm"
            style={{
              backgroundColor: isLightTheme ? '#171a18' : surfaceColor,
              borderWidth: 1,
              borderColor: isLightTheme
                ? 'rgba(255,255,255,0.08)'
                : borderSubtle,
            }}
          >
            <Text
              className={`text-[11px] font-bold uppercase tracking-widest ${
                isLightTheme ? '' : 'text-text-muted'
              }`}
              style={
                isLightTheme ? { color: 'rgba(255,255,255,0.65)' } : undefined
              }
            >
              {isWeekWindow
                ? t('reports.weekly.yourWeekEyebrow', {
                    defaultValue: 'Your week',
                  })
                : t('reports.weekly.thisPeriodEyebrow', {
                    defaultValue: 'Last {{days}} days',
                    days: formatLocalizedNumber(rangeDays),
                  })}
            </Text>

            <View className="mt-3 flex-row items-baseline gap-2">
              <Text
                className={`text-5xl font-bold tracking-tight tabular-nums ${
                  isLightTheme ? '' : 'text-text-primary'
                }`}
                style={isLightTheme ? { color: '#FFFFFF' } : undefined}
              >
                {summary.overallScore != null
                  ? formatLocalizedNumber(summary.overallScore)
                  : '—'}
              </Text>
              <Text
                className={`text-base font-medium ${
                  isLightTheme ? '' : 'text-text-muted'
                }`}
                style={
                  isLightTheme ? { color: 'rgba(255,255,255,0.55)' } : undefined
                }
              >
                {t('reports.weekly.scoreSuffix', { defaultValue: '/ 100' })}
              </Text>
            </View>

            <View className="mt-4 flex-row items-start gap-2.5">
              <View className="mt-0.5">
                <SparkyStarIcon size={16} color={accentPrimary} />
              </View>
              <Text
                className={`flex-1 text-sm leading-5 ${isLightTheme ? '' : 'text-text-secondary'}`}
                style={
                  isLightTheme ? { color: 'rgba(255,255,255,0.88)' } : undefined
                }
              >
                {summary.heroTakeaway}
              </Text>
            </View>
          </View>

          {/* Scores by Area Rings */}
          <View className="bg-surface border border-border-subtle rounded-2xl p-4 shadow-sm">
            <Text className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
              {t('reports.weekly.outOf100', { defaultValue: 'Out of 100' })}
            </Text>
            <Text className="text-lg font-bold text-text-primary mt-0.5 mb-3">
              {t('reports.weekly.scoresByArea', {
                defaultValue: 'Scores by area',
              })}
            </Text>
            <View className="flex-row flex-wrap justify-center gap-x-2 gap-y-2">
              {summary.areas.map((area) => (
                <AreaScoreRing
                  key={area.id}
                  score={area.score}
                  label={area.label}
                  ringColor={areaColors[area.id]}
                  trackColor={progressTrack}
                  onPress={() => navigation.navigate(area.route)}
                />
              ))}
            </View>
          </View>

          {/* Stacked Macros Per Day */}
          <View className="bg-surface border border-border-subtle rounded-2xl p-4 shadow-sm">
            <Text className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
              {t('reports.weekly.macrosEyebrow', {
                defaultValue: 'Macros per day',
              })}
            </Text>
            <Text className="text-lg font-bold text-text-primary mt-0.5 mb-3">
              {t('reports.weekly.whereCaloriesCameFrom', {
                defaultValue: 'Where your calories came from',
              })}
            </Text>

            {!summary.hasMacroData ? (
              <View className="h-32 items-center justify-center rounded-xl border border-dashed border-border-subtle px-4">
                <Text className="text-sm text-text-secondary text-center">
                  {t('reports.weekly.noMacroData', {
                    defaultValue: 'No logged meals in this period yet.',
                  })}
                </Text>
              </View>
            ) : (
              <>
                <View className="h-44 flex-row items-end justify-between gap-1 pt-2 px-1">
                  {summary.macroChartData.map((row, idx) => {
                    const selected = clampedDayIndex === idx;
                    const barHeight = Math.round(
                      (row.totalEnergy / maxMacroEnergy) * 136
                    );
                    const total = Math.max(1, row.totalEnergy);
                    const proteinH = Math.round(
                      (row.proteinEnergy / total) * barHeight
                    );
                    const carbsH = Math.round(
                      (row.carbsEnergy / total) * barHeight
                    );
                    const fatH = Math.max(0, barHeight - proteinH - carbsH);
                    return (
                      <Pressable
                        key={row.date}
                        onPress={() =>
                          setSelectedDayIndex((prev) =>
                            prev === idx ? null : idx
                          )
                        }
                        className="flex-1 items-center justify-end"
                      >
                        <View
                          className="w-full max-w-[22px] rounded-md overflow-hidden justify-end"
                          style={{
                            height: 136,
                            opacity:
                              clampedDayIndex === null || selected ? 1 : 0.45,
                          }}
                        >
                          {row.totalEnergy > 0 ? (
                            <View className="w-full rounded-md overflow-hidden">
                              {fatH > 0 ? (
                                <View
                                  style={{
                                    height: fatH,
                                    backgroundColor: macroFat,
                                  }}
                                />
                              ) : null}
                              {carbsH > 0 ? (
                                <View
                                  style={{
                                    height: carbsH,
                                    backgroundColor: macroCarbs,
                                  }}
                                />
                              ) : null}
                              {proteinH > 0 ? (
                                <View
                                  style={{
                                    height: proteinH,
                                    backgroundColor: macroProtein,
                                  }}
                                />
                              ) : null}
                            </View>
                          ) : (
                            <View
                              className="h-1 w-full rounded-full"
                              style={{ backgroundColor: progressTrack }}
                            />
                          )}
                        </View>
                        <Text
                          className={`mt-1.5 text-[10px] ${
                            selected
                              ? 'font-bold text-text-primary'
                              : 'text-text-muted'
                          }`}
                          numberOfLines={1}
                        >
                          {row.shortLabel}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                {inspectedRow ? (
                  <View
                    className="mt-3 rounded-xl p-3 gap-1.5"
                    style={{
                      backgroundColor: raisedColor,
                      borderWidth: 1,
                      borderColor: borderSubtle,
                    }}
                  >
                    <View className="flex-row items-center justify-between pb-1 border-b border-border-subtle">
                      <Text className="text-xs font-bold text-text-primary">
                        {inspectedRow.fullLabel}
                      </Text>
                      <Text className="text-xs font-bold text-text-primary tabular-nums">
                        {`${formatLocalizedNumber(inspectedRow.totalEnergy)} ${energyLabel}`}
                      </Text>
                    </View>
                    <View className="flex-row items-center justify-between">
                      <View className="flex-row items-center gap-1.5">
                        <View
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: macroProtein }}
                        />
                        <Text className="text-xs text-text-secondary">
                          {t('nutrients.protein', { defaultValue: 'Protein' })}
                        </Text>
                      </View>
                      <Text className="text-xs font-semibold text-text-primary tabular-nums">
                        {t('reports.weekly.macroDetail', {
                          defaultValue: '{{grams}} g ({{energy}} {{unit}})',
                          grams: formatLocalizedNumber(
                            inspectedRow.proteinGrams
                          ),
                          energy: formatLocalizedNumber(
                            inspectedRow.proteinEnergy
                          ),
                          unit: energyLabel,
                        })}
                      </Text>
                    </View>
                    <View className="flex-row items-center justify-between">
                      <View className="flex-row items-center gap-1.5">
                        <View
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: macroCarbs }}
                        />
                        <Text className="text-xs text-text-secondary">
                          {t('nutrients.carbs', { defaultValue: 'Carbs' })}
                        </Text>
                      </View>
                      <Text className="text-xs font-semibold text-text-primary tabular-nums">
                        {t('reports.weekly.macroDetail', {
                          defaultValue: '{{grams}} g ({{energy}} {{unit}})',
                          grams: formatLocalizedNumber(inspectedRow.carbsGrams),
                          energy: formatLocalizedNumber(
                            inspectedRow.carbsEnergy
                          ),
                          unit: energyLabel,
                        })}
                      </Text>
                    </View>
                    <View className="flex-row items-center justify-between">
                      <View className="flex-row items-center gap-1.5">
                        <View
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: macroFat }}
                        />
                        <Text className="text-xs text-text-secondary">
                          {t('nutrients.fat', { defaultValue: 'Fat' })}
                        </Text>
                      </View>
                      <Text className="text-xs font-semibold text-text-primary tabular-nums">
                        {t('reports.weekly.macroDetail', {
                          defaultValue: '{{grams}} g ({{energy}} {{unit}})',
                          grams: formatLocalizedNumber(inspectedRow.fatGrams),
                          energy: formatLocalizedNumber(inspectedRow.fatEnergy),
                          unit: energyLabel,
                        })}
                      </Text>
                    </View>
                  </View>
                ) : (
                  <Text className="mt-2 text-xs text-text-muted">
                    {t('reports.weekly.tapBarHint', {
                      defaultValue: 'Tap a day bar to inspect macros',
                    })}
                  </Text>
                )}

                <View className="flex-row flex-wrap items-center gap-4 mt-3">
                  <View className="flex-row items-center gap-1.5">
                    <View
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: macroProtein }}
                    />
                    <Text className="text-xs text-text-secondary">
                      {t('nutrients.protein', { defaultValue: 'Protein' })}
                    </Text>
                  </View>
                  <View className="flex-row items-center gap-1.5">
                    <View
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: macroCarbs }}
                    />
                    <Text className="text-xs text-text-secondary">
                      {t('nutrients.carbs', { defaultValue: 'Carbs' })}
                    </Text>
                  </View>
                  <View className="flex-row items-center gap-1.5">
                    <View
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: macroFat }}
                    />
                    <Text className="text-xs text-text-secondary">
                      {t('nutrients.fat', { defaultValue: 'Fat' })}
                    </Text>
                  </View>
                </View>
              </>
            )}
          </View>

          {/* This week vs last */}
          <View className="bg-surface border border-border-subtle rounded-2xl p-4 shadow-sm">
            <View className="flex-row items-center gap-2.5 mb-3">
              <View
                className="h-9 w-9 rounded-xl items-center justify-center"
                style={{ backgroundColor: withAlpha(catBlue, 0.14) }}
              >
                <Icon name="chart-bar" size={18} color={catBlue} />
              </View>
              <View>
                <Text className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
                  {t('reports.weekly.changeEyebrow', {
                    defaultValue: 'Change',
                  })}
                </Text>
                <Text className="text-base font-bold text-text-primary leading-tight">
                  {isWeekWindow
                    ? t('reports.weekly.thisWeekVsLast', {
                        defaultValue: 'This week vs last',
                      })
                    : t('reports.weekly.thisPeriodVsPrior', {
                        defaultValue: 'This period vs prior',
                      })}
                </Text>
              </View>
            </View>

            {summary.comparisons.length === 0 ? (
              <Text className="text-sm text-text-secondary py-2">
                {t('reports.weekly.noComparisonData', {
                  defaultValue:
                    'Log data across your range to compare against the prior period.',
                })}
              </Text>
            ) : (
              <View>
                {summary.comparisons.map((row, idx) => {
                  const isUp = row.delta != null && row.delta > 0;
                  const isDown = row.delta != null && row.delta < 0;
                  let deltaColor = warningColor;
                  if (row.delta != null && row.delta !== 0) {
                    if (row.higherIsBetter === true) {
                      deltaColor = isUp ? successColor : dangerColor;
                    } else if (row.higherIsBetter === false) {
                      deltaColor = isDown ? successColor : dangerColor;
                    } else {
                      deltaColor = isUp ? warningColor : successColor;
                    }
                  }
                  return (
                    <View
                      key={row.id}
                      className={`flex-row items-center justify-between py-2.5 ${
                        idx > 0 ? 'border-t border-border-subtle' : ''
                      }`}
                    >
                      <Text className="text-sm text-text-secondary flex-1 mr-2">
                        {row.label}
                      </Text>
                      <View className="flex-row items-baseline gap-2.5">
                        <Text className="text-base font-bold text-text-primary tabular-nums">
                          {row.valueText}
                          {row.unitText ? (
                            <Text className="text-xs font-normal text-text-secondary">
                              {` ${row.unitText}`}
                            </Text>
                          ) : null}
                        </Text>
                        <Text
                          className="min-w-[54px] text-right text-xs font-semibold tabular-nums"
                          style={
                            row.deltaFormatted
                              ? { color: deltaColor }
                              : undefined
                          }
                        >
                          {row.deltaFormatted
                            ? `${isUp ? '↗' : '↘'} ${row.deltaFormatted}`
                            : '—'}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </View>

          {/* Wins */}
          <View className="bg-surface border border-border-subtle rounded-2xl p-4 shadow-sm gap-2.5">
            <View className="flex-row items-center gap-2.5">
              <View
                className="h-9 w-9 rounded-xl items-center justify-center"
                style={{ backgroundColor: withAlpha(successColor, 0.14) }}
              >
                <Icon name="sparkles" size={18} color={successColor} />
              </View>
              <View>
                <Text className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
                  {t('reports.weekly.winsEyebrow', {
                    defaultValue: 'Keep doing this',
                  })}
                </Text>
                <Text className="text-base font-bold text-text-primary leading-tight">
                  {t('reports.weekly.winsTitle', { defaultValue: 'Wins' })}
                </Text>
              </View>
            </View>
            {summary.wins.length === 0 ? (
              <Text className="text-sm text-text-secondary">
                {t('reports.weekly.noWinsYet', {
                  defaultValue:
                    'Keep logging consistently — wins will appear here as patterns emerge.',
                })}
              </Text>
            ) : (
              summary.wins.map((win, idx) => (
                <View
                  key={idx}
                  className="rounded-xl px-3.5 py-2.5"
                  style={{
                    backgroundColor: withAlpha(successColor, 0.1),
                    borderWidth: 1,
                    borderColor: withAlpha(successColor, 0.2),
                  }}
                >
                  <Text className="text-sm leading-5 text-text-primary">
                    {win}
                  </Text>
                </View>
              ))
            )}
          </View>

          {/* Focus for next week */}
          <View className="bg-surface border border-border-subtle rounded-2xl p-4 shadow-sm gap-2.5">
            <View className="flex-row items-center gap-2.5">
              <View
                className="h-9 w-9 rounded-xl items-center justify-center"
                style={{ backgroundColor: withAlpha(accentPrimary, 0.14) }}
              >
                <Icon name="trophy-outline" size={18} color={accentPrimary} />
              </View>
              <View>
                <Text className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
                  {t('reports.weekly.focusEyebrow', {
                    defaultValue: 'Small changes',
                  })}
                </Text>
                <Text className="text-base font-bold text-text-primary leading-tight">
                  {t('reports.weekly.focusTitle', {
                    defaultValue: 'Focus for next week',
                  })}
                </Text>
              </View>
            </View>
            {summary.focuses.length === 0 ? (
              <View
                className="rounded-xl px-3.5 py-2.5"
                style={{
                  backgroundColor: withAlpha(accentPrimary, 0.08),
                  borderWidth: 1,
                  borderColor: withAlpha(accentPrimary, 0.18),
                }}
              >
                <Text className="text-sm leading-5 text-text-primary">
                  {t('reports.weekly.noFocusesNeeded', {
                    defaultValue:
                      'All tracked areas are right on rhythm — keep this momentum going next week.',
                  })}
                </Text>
              </View>
            ) : (
              summary.focuses.map((item, idx) => (
                <View
                  key={idx}
                  className="rounded-xl px-3.5 py-2.5"
                  style={{
                    backgroundColor: withAlpha(accentPrimary, 0.09),
                    borderWidth: 1,
                    borderColor: withAlpha(accentPrimary, 0.2),
                  }}
                >
                  <Text className="text-sm leading-5 text-text-primary">
                    {item}
                  </Text>
                </View>
              ))
            )}
          </View>
        </>
      )}
    </View>
  );
};

const WeeklyReportSection: React.FC<WeeklyReportSectionProps> = ({
  navigation,
}) => {
  const queryClient = useContext(QueryClientContext);
  const { isConnected } = useServerConnection();
  if (!queryClient || !isConnected) return null;
  return <WeeklyReportContent navigation={navigation} />;
};

export default WeeklyReportSection;
