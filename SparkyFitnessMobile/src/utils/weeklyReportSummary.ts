import type { TFunction } from 'i18next';
import {
  addDays,
  dailyMoodSeries,
  energyFromKcal,
  type EnergyUnit,
} from '@workspace/shared';
import type {
  CoreReportResponse,
  CoreReportSleepRow,
} from '../services/api/reportsApi';
import type { MoodEntry } from '../services/api/moodApi';
import type { DailyGoals } from '../types/goals';
import { formatLocalizedNumber } from '../localization';
import { weightFromKg } from './unitConversions';

export type WeeklyReportAreaRoute =
  | 'NutritionReport'
  | 'ExerciseStatistics'
  | 'SleepAnalytics'
  | 'MoodReport'
  | 'MedicationAdherence';

export interface WeeklyAreaScore {
  id: 'nutrition' | 'training' | 'sleep' | 'mood' | 'medications';
  label: string;
  score: number | null;
  route: WeeklyReportAreaRoute;
}

export interface WeeklyMacroChartRow {
  date: string;
  shortLabel: string;
  fullLabel: string;
  proteinEnergy: number;
  carbsEnergy: number;
  fatEnergy: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
  totalEnergy: number;
}

export interface WeeklyComparisonMetric {
  id: string;
  label: string;
  valueText: string;
  unitText?: string;
  delta: number | null;
  deltaFormatted: string | null;
  higherIsBetter: boolean | null;
}

export interface WeeklyReportSummary {
  overallScore: number | null;
  heroTakeaway: string;
  areas: WeeklyAreaScore[];
  macroChartData: WeeklyMacroChartRow[];
  hasMacroData: boolean;
  comparisons: WeeklyComparisonMetric[];
  wins: string[];
  focuses: string[];
}

export interface BuildWeeklyReportSummaryInput {
  startDate: string;
  endDate: string;
  rangeDays: number;
  currentData?: CoreReportResponse;
  priorData?: CoreReportResponse;
  goalData?: Record<string, DailyGoals>;
  moodData?: MoodEntry[];
  showMedications: boolean;
  energyUnit: EnergyUnit;
  energyLabel: string;
  weightUnit: 'kg' | 'lbs';
  locale: string;
  t: TFunction;
}

function sleepRowHours(row: CoreReportSleepRow): number | null {
  const timeAsleepSec = Number(row.timeAsleep);
  if (Number.isFinite(timeAsleepSec) && timeAsleepSec > 0) {
    return timeAsleepSec / 3600;
  }
  const totalDurationSec = Number(row.totalSleepDuration);
  if (Number.isFinite(totalDurationSec) && totalDurationSec > 0) {
    return totalDurationSec / 3600;
  }
  const legacyHours = Number(row.total_sleep_hours);
  if (Number.isFinite(legacyHours) && legacyHours > 0) {
    return legacyHours;
  }
  return null;
}

function sleepRowScore(row: CoreReportSleepRow): number | null {
  const score = Number(
    row.sleepScore ?? row.sparkySleepScore ?? row.sleep_score
  );
  return Number.isFinite(score) && score > 0 ? score : null;
}

function mean(values: number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((acc, v) => acc + v, 0) / values.length;
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function formatInt(n: number): string {
  return formatLocalizedNumber(Math.round(n));
}

function formatDecimal1(n: number): string {
  return formatLocalizedNumber(round1(n), {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
}

function listDateRange(start: string, end: string): string[] {
  const days: string[] = [];
  let cursor = start;
  let guard = 0;
  while (cursor <= end && guard < 120) {
    days.push(cursor);
    cursor = addDays(cursor, 1);
    guard += 1;
  }
  return days;
}

function formatChartDayLabels(
  isoDate: string,
  endDate: string,
  locale: string,
  t: TFunction
): { shortLabel: string; fullLabel: string } {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dateObj = new Date(y, (m || 1) - 1, d || 1);
  if (isoDate === endDate) {
    const todayText = t('date.today', { defaultValue: 'Today' });
    return {
      shortLabel: new Intl.DateTimeFormat(locale, { weekday: 'narrow' }).format(
        dateObj
      ),
      fullLabel: todayText,
    };
  }
  return {
    shortLabel: new Intl.DateTimeFormat(locale, { day: 'numeric' }).format(
      dateObj
    ),
    fullLabel: new Intl.DateTimeFormat(locale, {
      month: 'short',
      day: 'numeric',
    }).format(dateObj),
  };
}

export function buildWeeklyReportSummary({
  startDate,
  endDate,
  rangeDays,
  currentData,
  priorData,
  goalData,
  moodData = [],
  showMedications,
  energyUnit,
  energyLabel,
  weightUnit,
  locale,
  t,
}: BuildWeeklyReportSummaryInput): WeeklyReportSummary {
  const nutrition = currentData?.nutritionData ?? [];
  const priorNutrition = priorData?.nutritionData ?? [];
  const exercises = currentData?.exerciseEntries ?? [];
  const priorExercises = priorData?.exerciseEntries ?? [];
  const measurements = currentData?.measurementData ?? [];
  const priorMeasurements = priorData?.measurementData ?? [];
  const sleep = currentData?.sleepAnalyticsData ?? [];
  const priorSleep = priorData?.sleepAnalyticsData ?? [];
  const medEntries = currentData?.medicationEntries ?? [];

  // --- 1. Nutrition averages & score ---
  const loggedNutrition = nutrition.filter((d) => Number(d.calories) > 0);
  const priorLoggedNutrition = priorNutrition.filter(
    (d) => Number(d.calories) > 0
  );

  const avgCaloriesKcal = mean(loggedNutrition.map((d) => Number(d.calories)));
  const priorAvgCaloriesKcal = mean(
    priorLoggedNutrition.map((d) => Number(d.calories))
  );
  const avgProtein = mean(loggedNutrition.map((d) => Number(d.protein) || 0));
  const priorAvgProtein = mean(
    priorLoggedNutrition.map((d) => Number(d.protein) || 0)
  );

  let proteinGoalHitDays = 0;
  let proteinGoalDaysChecked = 0;
  const proteinGoals: number[] = [];
  const dayNutritionScores: number[] = [];

  for (const day of loggedNutrition) {
    const g = goalData?.[day.date];
    const calGoal = Number(g?.calories ?? 0);
    const proGoal = Number(g?.protein ?? 0);
    let dayScore = 82;
    if (calGoal > 0) {
      const diffRatio = Math.abs(Number(day.calories) - calGoal) / calGoal;
      const calScore = Math.max(
        25,
        Math.min(100, Math.round(100 - Math.max(0, diffRatio - 0.08) * 140))
      );
      if (proGoal > 0) {
        proteinGoals.push(proGoal);
        proteinGoalDaysChecked += 1;
        if (Number(day.protein) >= proGoal * 0.92) proteinGoalHitDays += 1;
        const proScore = Math.min(
          100,
          Math.round((Number(day.protein) / proGoal) * 100)
        );
        dayScore = Math.round(calScore * 0.6 + proScore * 0.4);
      } else {
        dayScore = calScore;
      }
    } else if (proGoal > 0) {
      proteinGoals.push(proGoal);
      proteinGoalDaysChecked += 1;
      if (Number(day.protein) >= proGoal * 0.92) proteinGoalHitDays += 1;
      dayScore = Math.min(
        100,
        Math.round((Number(day.protein) / proGoal) * 100)
      );
    }
    dayNutritionScores.push(dayScore);
  }

  const avgProteinGoal = mean(proteinGoals);
  const nutritionScore =
    dayNutritionScores.length > 0
      ? Math.round(
          (mean(dayNutritionScores) ?? 0) *
            (0.75 + 0.25 * Math.min(1, loggedNutrition.length / rangeDays))
        )
      : null;

  // --- 2. Training sessions & score ---
  const activeWorkoutDays = new Set(exercises.map((e) => e.entry_date));
  const priorWorkoutDays = new Set(priorExercises.map((e) => e.entry_date));
  const targetWorkoutDays = Math.max(1, Math.round((rangeDays / 7) * 4));
  const stepsValues = measurements
    .map((m) =>
      m.steps != null && Number(m.steps) > 0 ? Number(m.steps) : null
    )
    .filter((v): v is number => v !== null);
  const priorStepsValues = priorMeasurements
    .map((m) =>
      m.steps != null && Number(m.steps) > 0 ? Number(m.steps) : null
    )
    .filter((v): v is number => v !== null);
  const avgSteps = mean(stepsValues);
  const priorAvgSteps = mean(priorStepsValues);

  let trainingScore: number | null = null;
  if (exercises.length > 0 || stepsValues.length > 0) {
    const workoutPart = Math.min(
      100,
      Math.round((activeWorkoutDays.size / targetWorkoutDays) * 100)
    );
    const stepsPart =
      avgSteps != null
        ? Math.min(100, Math.round((avgSteps / 8000) * 100))
        : null;
    trainingScore =
      stepsPart != null
        ? Math.round(workoutPart * 0.7 + stepsPart * 0.3)
        : workoutPart;
  }

  // --- 3. Sleep averages & score ---
  const sleepHoursValues = sleep
    .map(sleepRowHours)
    .filter((v): v is number => v !== null);
  const priorSleepHoursValues = priorSleep
    .map(sleepRowHours)
    .filter((v): v is number => v !== null);
  const avgSleepHours = mean(sleepHoursValues);
  const priorAvgSleepHours = mean(priorSleepHoursValues);
  const sleepScoreValues = sleep
    .map(sleepRowScore)
    .filter((v): v is number => v !== null);
  const sleepScore =
    sleepScoreValues.length > 0
      ? Math.round(mean(sleepScoreValues) ?? 0)
      : avgSleepHours != null
        ? Math.min(100, Math.round((avgSleepHours / 7.75) * 100))
        : null;

  // --- 4. Mood score ---
  const moodSeries = dailyMoodSeries(moodData);
  const moodScore =
    moodSeries.length > 0
      ? Math.round(mean(moodSeries.map((d) => d.mood_value)) ?? 0)
      : null;

  // --- 5. Medications adherence score ---
  const takenDoses = medEntries.filter(
    (e) => e.status === 'taken' || e.status === 'prn_taken'
  ).length;
  const missedOrSkippedDoses = medEntries.filter(
    (e) => e.status === 'skipped' || e.status === 'snoozed'
  ).length;
  const evaluatedDoses = takenDoses + missedOrSkippedDoses;
  const medicationScore =
    evaluatedDoses > 0 ? Math.round((takenDoses / evaluatedDoses) * 100) : null;

  // --- Weight & Resting HR ---
  const weightValues = measurements
    .filter((m) => m.weight != null && Number(m.weight) > 0)
    .sort((a, b) => a.entry_date.localeCompare(b.entry_date))
    .map((m) => Number(m.weight));
  const priorWeightValues = priorMeasurements
    .filter((m) => m.weight != null && Number(m.weight) > 0)
    .map((m) => Number(m.weight));
  const avgWeightKg = mean(weightValues);
  const priorAvgWeightKg = mean(priorWeightValues);
  const firstWeight = weightValues[0];
  const lastWeight = weightValues[weightValues.length - 1];
  const weightDeltaWithinKg =
    weightValues.length >= 2 && firstWeight != null && lastWeight != null
      ? lastWeight - firstWeight
      : null;

  const rhrValues = measurements
    .map((m) =>
      m.resting_heart_rate != null && Number(m.resting_heart_rate) > 0
        ? Number(m.resting_heart_rate)
        : null
    )
    .filter((v): v is number => v !== null);
  const priorRhrValues = priorMeasurements
    .map((m) =>
      m.resting_heart_rate != null && Number(m.resting_heart_rate) > 0
        ? Number(m.resting_heart_rate)
        : null
    )
    .filter((v): v is number => v !== null);
  const avgRhr = mean(rhrValues);
  const priorAvgRhr = mean(priorRhrValues);

  const areas: WeeklyAreaScore[] = [
    {
      id: 'nutrition',
      label: t('reports.weekly.areaNutrition', { defaultValue: 'Nutrition' }),
      score: nutritionScore,
      route: 'NutritionReport',
    },
    {
      id: 'training',
      label: t('reports.weekly.areaTraining', { defaultValue: 'Training' }),
      score: trainingScore,
      route: 'ExerciseStatistics',
    },
    {
      id: 'sleep',
      label: t('reports.weekly.areaSleep', { defaultValue: 'Sleep' }),
      score: sleepScore,
      route: 'SleepAnalytics',
    },
    {
      id: 'mood',
      label: t('reports.weekly.areaMood', { defaultValue: 'Mood' }),
      score: moodScore,
      route: 'MoodReport',
    },
    ...(showMedications
      ? [
          {
            id: 'medications' as const,
            label: t('reports.weekly.areaMedications', {
              defaultValue: 'Medications',
            }),
            score: medicationScore,
            route: 'MedicationAdherence' as const,
          },
        ]
      : []),
  ];

  const scoredAreas = areas.filter(
    (a): a is WeeklyAreaScore & { score: number } => a.score !== null
  );
  const overallScore =
    scoredAreas.length > 0
      ? Math.round(mean(scoredAreas.map((a) => a.score)) ?? 0)
      : null;

  let heroTakeaway: string;
  const onlyArea = scoredAreas[0];
  if (scoredAreas.length === 0 || !onlyArea) {
    heroTakeaway = t('reports.weekly.emptyTakeaway', {
      defaultValue:
        'Log meals, workouts, sleep, or check-ins to build your period score.',
    });
  } else if (scoredAreas.length === 1) {
    heroTakeaway = t('reports.weekly.singleTakeaway', {
      defaultValue: '{{area}} scored {{score}} across this period.',
      area: onlyArea.label,
      score: formatInt(onlyArea.score),
    });
  } else {
    const sorted = [...scoredAreas].sort((a, b) => b.score - a.score);
    const leader = sorted[0] ?? onlyArea;
    const trailing = sorted[sorted.length - 1] ?? onlyArea;
    heroTakeaway =
      leader.id === trailing.id || leader.score === trailing.score
        ? t('reports.weekly.balancedTakeaway', {
            defaultValue:
              'Balanced consistency across your tracked areas at {{score}}.',
            score: formatInt(leader.score),
          })
        : t('reports.weekly.leaderTrailingTakeaway', {
            defaultValue:
              '{{leader}} led at {{leaderScore}}. {{trailing}} has the most room to grow.',
            leader: leader.label,
            leaderScore: formatInt(leader.score),
            trailing: trailing.label,
          });
  }

  // --- Macro stacked bar chart rows (last 14 days max for mobile readability) ---
  const nutritionByDate = new Map(nutrition.map((n) => [n.date, n]));
  const rangeDateList = listDateRange(startDate, endDate);
  const chartDates =
    rangeDateList.length > 14 ? rangeDateList.slice(-14) : rangeDateList;
  const macroChartData: WeeklyMacroChartRow[] = chartDates.map((d) => {
    const row = nutritionByDate.get(d);
    const proteinGrams = Math.round(Number(row?.protein ?? 0));
    const carbsGrams = Math.round(Number(row?.carbs ?? 0));
    const fatGrams = Math.round(Number(row?.fat ?? 0));
    const proteinEnergy = Math.round(
      energyFromKcal(proteinGrams * 4, energyUnit)
    );
    const carbsEnergy = Math.round(energyFromKcal(carbsGrams * 4, energyUnit));
    const fatEnergy = Math.round(energyFromKcal(fatGrams * 9, energyUnit));
    const labels = formatChartDayLabels(d, endDate, locale, t);
    return {
      date: d,
      shortLabel: labels.shortLabel,
      fullLabel: labels.fullLabel,
      proteinEnergy,
      carbsEnergy,
      fatEnergy,
      proteinGrams,
      carbsGrams,
      fatGrams,
      totalEnergy: proteinEnergy + carbsEnergy + fatEnergy,
    };
  });

  // --- This period vs prior comparisons ---
  const comparisons: WeeklyComparisonMetric[] = [];
  if (avgCaloriesKcal != null) {
    const cur = Math.round(energyFromKcal(avgCaloriesKcal, energyUnit));
    const prev =
      priorAvgCaloriesKcal != null
        ? Math.round(energyFromKcal(priorAvgCaloriesKcal, energyUnit))
        : null;
    const diff = prev != null ? cur - prev : null;
    comparisons.push({
      id: 'calories',
      label: t('reports.weekly.metricCalories', {
        defaultValue: 'Calories per day',
      }),
      valueText: formatInt(cur),
      unitText: energyLabel,
      delta: diff,
      deltaFormatted:
        diff != null && diff !== 0 ? formatInt(Math.abs(diff)) : null,
      higherIsBetter: null,
    });
  }
  if (avgProtein != null) {
    const cur = Math.round(avgProtein);
    const diff =
      priorAvgProtein != null ? round1(avgProtein - priorAvgProtein) : null;
    comparisons.push({
      id: 'protein',
      label: t('reports.weekly.metricProtein', {
        defaultValue: 'Protein per day',
      }),
      valueText: formatInt(cur),
      unitText: t('reports.weekly.unitGrams', { defaultValue: 'g' }),
      delta: diff,
      deltaFormatted:
        diff != null && Math.abs(diff) >= 0.1
          ? formatDecimal1(Math.abs(diff))
          : null,
      higherIsBetter: true,
    });
  }
  if (avgSleepHours != null) {
    const diff =
      priorAvgSleepHours != null
        ? round1(avgSleepHours - priorAvgSleepHours)
        : null;
    comparisons.push({
      id: 'sleep',
      label: t('reports.weekly.metricSleep', {
        defaultValue: 'Sleep per night',
      }),
      valueText: formatDecimal1(avgSleepHours),
      unitText: t('reports.weekly.unitHours', { defaultValue: 'h' }),
      delta: diff,
      deltaFormatted:
        diff != null && Math.abs(diff) >= 0.1
          ? formatDecimal1(Math.abs(diff))
          : null,
      higherIsBetter: true,
    });
  }
  if (avgSteps != null) {
    const cur = Math.round(avgSteps);
    const diff =
      priorAvgSteps != null ? Math.round(avgSteps - priorAvgSteps) : null;
    comparisons.push({
      id: 'steps',
      label: t('reports.weekly.metricSteps', { defaultValue: 'Steps per day' }),
      valueText: formatInt(cur),
      delta: diff,
      deltaFormatted:
        diff != null && diff !== 0 ? formatInt(Math.abs(diff)) : null,
      higherIsBetter: true,
    });
  }
  if (avgWeightKg != null) {
    const cur = round1(weightFromKg(avgWeightKg, weightUnit));
    const prev =
      priorAvgWeightKg != null
        ? round1(weightFromKg(priorAvgWeightKg, weightUnit))
        : null;
    const diff = prev != null ? round1(cur - prev) : null;
    comparisons.push({
      id: 'weight',
      label: t('reports.weekly.metricWeight', { defaultValue: 'Weight' }),
      valueText: formatDecimal1(cur),
      unitText: weightUnit,
      delta: diff,
      deltaFormatted:
        diff != null && Math.abs(diff) >= 0.1
          ? formatDecimal1(Math.abs(diff))
          : null,
      higherIsBetter: null,
    });
  }
  if (avgRhr != null) {
    const diff = priorAvgRhr != null ? round1(avgRhr - priorAvgRhr) : null;
    comparisons.push({
      id: 'rhr',
      label: t('reports.weekly.metricRhr', {
        defaultValue: 'Resting heart rate',
      }),
      valueText: formatInt(avgRhr),
      unitText: t('reports.weekly.unitBpm', { defaultValue: 'bpm' }),
      delta: diff,
      deltaFormatted:
        diff != null && Math.abs(diff) >= 0.1
          ? formatDecimal1(Math.abs(diff))
          : null,
      higherIsBetter: false,
    });
  }
  if (exercises.length > 0 || comparisons.length < 4) {
    const cur = activeWorkoutDays.size;
    const diff = priorExercises.length > 0 ? cur - priorWorkoutDays.size : null;
    comparisons.push({
      id: 'workouts',
      label: t('reports.weekly.metricWorkouts', {
        defaultValue: 'Active training days',
      }),
      valueText: formatInt(cur),
      unitText: t('reports.weekly.unitDays', { defaultValue: 'days' }),
      delta: diff,
      deltaFormatted:
        diff != null && diff !== 0 ? formatInt(Math.abs(diff)) : null,
      higherIsBetter: true,
    });
  }

  // --- Wins ---
  const wins: string[] = [];
  if (activeWorkoutDays.size >= 2) {
    const totalMins = exercises.reduce(
      (sum, e) => sum + (Number(e.duration_minutes) || 0),
      0
    );
    wins.push(
      totalMins > 0
        ? t('reports.weekly.winWorkoutsWithMins', {
            defaultValue:
              '{{days}} active training days logged ({{minutes}} total minutes).',
            days: formatInt(activeWorkoutDays.size),
            minutes: formatInt(totalMins),
          })
        : t('reports.weekly.winWorkouts', {
            defaultValue:
              '{{days}} active training days completed in this period.',
            days: formatInt(activeWorkoutDays.size),
          })
    );
  }
  if (
    proteinGoalDaysChecked >= 2 &&
    proteinGoalHitDays >= Math.ceil(proteinGoalDaysChecked * 0.6)
  ) {
    wins.push(
      t('reports.weekly.winProtein', {
        defaultValue:
          'Hit your protein goal on {{hit}} of {{total}} logged days.',
        hit: formatInt(proteinGoalHitDays),
        total: formatInt(proteinGoalDaysChecked),
      })
    );
  }
  if (avgSleepHours != null && avgSleepHours >= 7.2) {
    wins.push(
      t('reports.weekly.winSleep', {
        defaultValue:
          'Averaged {{hours}} h of sleep per night across {{nights}} tracked nights.',
        hours: formatDecimal1(avgSleepHours),
        nights: formatInt(sleepHoursValues.length),
      })
    );
  }
  if (avgRhr != null && priorAvgRhr != null && avgRhr <= priorAvgRhr - 0.5) {
    wins.push(
      t('reports.weekly.winRhr', {
        defaultValue:
          'Resting heart rate averaged {{rhr}} bpm ({{diff}} bpm lower than the prior period).',
        rhr: formatInt(avgRhr),
        diff: formatDecimal1(priorAvgRhr - avgRhr),
      })
    );
  }
  if (medicationScore != null && medicationScore >= 85) {
    wins.push(
      t('reports.weekly.winMedications', {
        defaultValue:
          'Medication adherence held strong at {{pct}}% across {{count}} logged doses.',
        defaultValue_one:
          'Medication adherence held strong at {{pct}}% across {{count}} logged dose.',
        defaultValue_other:
          'Medication adherence held strong at {{pct}}% across {{count}} logged doses.',
        pct: formatInt(medicationScore),
        count: evaluatedDoses,
      })
    );
  }
  if (avgSteps != null && avgSteps >= 7500) {
    wins.push(
      t('reports.weekly.winSteps', {
        defaultValue: 'Averaged {{steps}} steps per day across tracked days.',
        steps: formatInt(avgSteps),
      })
    );
  }
  if (
    wins.length < 3 &&
    weightDeltaWithinKg != null &&
    Math.abs(weightDeltaWithinKg) <= 1.2
  ) {
    wins.push(
      t('reports.weekly.winWeightSteady', {
        defaultValue:
          'Weight stayed steady across {{count}} check-ins without big swings.',
        defaultValue_one:
          'Weight stayed steady across {{count}} check-in without big swings.',
        defaultValue_other:
          'Weight stayed steady across {{count}} check-ins without big swings.',
        count: weightValues.length,
      })
    );
  }
  if (wins.length === 0 && loggedNutrition.length > 0) {
    wins.push(
      t('reports.weekly.winLogging', {
        defaultValue:
          'Logged nutrition on {{logged}} of {{total}} days in this window.',
        logged: formatInt(loggedNutrition.length),
        total: formatInt(rangeDays),
      })
    );
  }

  // --- Focus for next week ---
  const focuses: string[] = [];
  if (
    avgProtein != null &&
    avgProteinGoal != null &&
    avgProtein < avgProteinGoal * 0.92
  ) {
    focuses.push(
      t('reports.weekly.focusProtein', {
        defaultValue:
          'Bring protein up toward your {{goal}} g target (currently averaging {{current}} g/day).',
        goal: formatInt(avgProteinGoal),
        current: formatInt(avgProtein),
      })
    );
  }
  if (avgSleepHours != null && avgSleepHours < 7.2) {
    focuses.push(
      t('reports.weekly.focusSleep', {
        defaultValue:
          'Aim for two more nights of 7.5 h sleep or longer (averaging {{hours}} h).',
        hours: formatDecimal1(avgSleepHours),
      })
    );
  }
  if (avgSteps != null && avgSteps < 7500) {
    focuses.push(
      t('reports.weekly.focusSteps', {
        defaultValue:
          'Add one short daily walk to lift steps above {{steps}}/day.',
        steps: formatInt(avgSteps),
      })
    );
  }
  if (
    activeWorkoutDays.size < Math.max(2, Math.floor(targetWorkoutDays * 0.7))
  ) {
    focuses.push(
      t('reports.weekly.focusTraining', {
        defaultValue:
          'Schedule one extra training session next week to build steady momentum.',
      })
    );
  }
  if (
    medicationScore != null &&
    medicationScore < 90 &&
    missedOrSkippedDoses > 0
  ) {
    focuses.push(
      t('reports.weekly.focusMedications', {
        defaultValue:
          'Pair evening or afternoon doses with a routine cue ({{missed}} missed or skipped in this period).',
        missed: formatInt(missedOrSkippedDoses),
      })
    );
  }
  if (loggedNutrition.length > 0 && loggedNutrition.length < rangeDays * 0.75) {
    focuses.push(
      t('reports.weekly.focusLogging', {
        defaultValue:
          'Log meals on {{more}} more days next period for sharper calorie averages.',
        more: formatInt(
          Math.max(1, Math.ceil(rangeDays * 0.75 - loggedNutrition.length))
        ),
      })
    );
  }

  return {
    overallScore,
    heroTakeaway,
    areas,
    macroChartData,
    hasMacroData: macroChartData.some((d) => d.totalEnergy > 0),
    comparisons,
    wins: wins.slice(0, 3),
    focuses: focuses.slice(0, 3),
  };
}
