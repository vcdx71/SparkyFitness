import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Sparkles, Target, TrendingUp } from 'lucide-react';
import { addDays, dailyMoodSeries } from '@workspace/shared';
import { Card, CardContent } from '@/components/ui/card';
import { SectionHeader } from '@/components/PageHeader';
import { usePreferences } from '@/contexts/PreferencesContext';
import { useWebFeatures } from '@/hooks/Settings/useWebFeatures';
import type { ReportResponse, SleepAnalyticsData } from '@/types/reports';
import type { MoodEntry } from '@/types/mood';
import { cn } from '@/lib/utils';

interface GoalDay {
  calories?: number | null;
  protein?: number | null;
  carbs?: number | null;
  fat?: number | null;
}

interface WeeklyReportTabProps {
  startDate: string;
  endDate: string;
  rangeDays: number;
  currentData?: ReportResponse;
  priorData?: ReportResponse;
  goalData?: Record<string, GoalDay>;
  moodData: MoodEntry[];
  onSelectTab: (tab: string) => void;
}

interface AreaScore {
  id: string;
  label: string;
  score: number | null;
  tab: string;
  ringColor: string;
}

interface ComparisonMetric {
  id: string;
  label: string;
  valueText: string;
  unitText?: string;
  delta: number | null;
  deltaFormatted: string | null;
  /** True when higher values are favorable, false when lower is favorable, null when neutral. */
  higherIsBetter: boolean | null;
}

interface MacroChartRow {
  date: string;
  label: string;
  proteinEnergy: number;
  carbsEnergy: number;
  fatEnergy: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
  totalEnergy: number;
}

function sleepRowHours(row: SleepAnalyticsData): number | null {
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

function sleepRowScore(row: SleepAnalyticsData): number | null {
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

function ScoreRing({
  score,
  label,
  ringColor,
  onClick,
}: {
  score: number | null;
  label: string;
  ringColor: string;
  onClick: () => void;
}) {
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const pct = score != null ? Math.min(100, Math.max(0, score)) : 0;
  const offset = circumference * (1 - pct / 100);

  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex flex-col items-center gap-2 rounded-2xl p-2.5 text-center transition-colors hover:bg-muted/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="relative grid h-[84px] w-[84px] place-items-center">
        <svg
          viewBox="0 0 84 84"
          className="h-[84px] w-[84px] -rotate-90"
          aria-hidden="true"
        >
          <circle
            cx="42"
            cy="42"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth="7"
            className="text-muted/60"
          />
          {score != null && (
            <circle
              cx="42"
              cy="42"
              r={radius}
              fill="none"
              stroke={ringColor}
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              className="transition-all duration-500"
            />
          )}
        </svg>
        <span className="absolute inset-0 grid place-items-center text-lg font-bold tabular-nums text-foreground">
          {score != null ? Math.round(score) : '—'}
        </span>
      </div>
      <span className="text-xs font-medium text-muted-foreground group-hover:text-foreground transition-colors">
        {label}
      </span>
    </button>
  );
}

export default function WeeklyReportTab({
  startDate,
  endDate,
  rangeDays,
  currentData,
  priorData,
  goalData,
  moodData,
  onSelectTab,
}: WeeklyReportTabProps) {
  const { t } = useTranslation();
  const {
    energyUnit,
    convertEnergy,
    getEnergyUnitString,
    weightUnit,
    convertWeight,
    formatDateInUserTimezone,
  } = usePreferences();
  const { isShown } = useWebFeatures();
  const showMedications = isShown('medications');
  const energyLabel = getEnergyUnitString(energyUnit);
  const isWeekWindow = rangeDays <= 8;

  const summary = useMemo(() => {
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

    const avgCaloriesKcal = mean(
      loggedNutrition.map((d) => Number(d.calories))
    );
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
      .map((m) => (m.steps != null && m.steps > 0 ? Number(m.steps) : null))
      .filter((v): v is number => v !== null);
    const priorStepsValues = priorMeasurements
      .map((m) => (m.steps != null && m.steps > 0 ? Number(m.steps) : null))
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
      evaluatedDoses > 0
        ? Math.round((takenDoses / evaluatedDoses) * 100)
        : null;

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

    // --- Area ring objects ---
    const areas: AreaScore[] = [
      {
        id: 'nutrition',
        label: t('reports.weekly.areaNutrition', 'Nutrition'),
        score: nutritionScore,
        tab: 'charts',
        ringColor: '#3889b5',
      },
      {
        id: 'training',
        label: t('reports.weekly.areaTraining', 'Training'),
        score: trainingScore,
        tab: 'exercise-charts',
        ringColor: 'hsl(var(--primary))',
      },
      {
        id: 'sleep',
        label: t('reports.weekly.areaSleep', 'Sleep'),
        score: sleepScore,
        tab: 'sleep-analytics',
        ringColor: '#8b5cf6',
      },
      {
        id: 'mood',
        label: t('reports.weekly.areaMood', 'Mood'),
        score: moodScore,
        tab: 'stress-analytics',
        ringColor: '#d97706',
      },
      ...(showMedications
        ? [
            {
              id: 'medications',
              label: t('reports.weekly.areaMedications', 'Medications'),
              score: medicationScore,
              tab: 'medications-reports',
              ringColor: '#10b981',
            },
          ]
        : []),
    ];

    const scoredAreas = areas.filter(
      (a): a is AreaScore & { score: number } => a.score !== null
    );
    const overallScore =
      scoredAreas.length > 0
        ? Math.round(mean(scoredAreas.map((a) => a.score)) ?? 0)
        : null;

    let heroTakeaway: string;
    const onlyArea = scoredAreas[0];
    if (scoredAreas.length === 0 || !onlyArea) {
      heroTakeaway = t(
        'reports.weekly.emptyTakeaway',
        'Log meals, workouts, sleep, or check-ins to build your period score.'
      );
    } else if (scoredAreas.length === 1) {
      heroTakeaway = t(
        'reports.weekly.singleTakeaway',
        '{{area}} scored {{score}} across this period.',
        { area: onlyArea.label, score: onlyArea.score }
      );
    } else {
      const sorted = [...scoredAreas].sort((a, b) => b.score - a.score);
      const leader = sorted[0] ?? onlyArea;
      const trailing = sorted[sorted.length - 1] ?? onlyArea;
      heroTakeaway =
        leader.id === trailing.id || leader.score === trailing.score
          ? t(
              'reports.weekly.balancedTakeaway',
              'Balanced consistency across your tracked areas at {{score}}.',
              { score: leader.score }
            )
          : t(
              'reports.weekly.leaderTrailingTakeaway',
              '{{leader}} led at {{leaderScore}}. {{trailing}} has the most room to grow.',
              {
                leader: leader.label,
                leaderScore: leader.score,
                trailing: trailing.label,
              }
            );
    }

    // --- Macro stacked bar chart data ---
    const nutritionByDate = new Map(nutrition.map((n) => [n.date, n]));
    const rangeDateList = listDateRange(startDate, endDate);
    // If the user selected a long range (> 21 days), show the most recent 14 days
    // so stacked bars stay crisp and readable like the mockup.
    const chartDates =
      rangeDateList.length > 21 ? rangeDateList.slice(-14) : rangeDateList;
    const macroChartData: MacroChartRow[] = chartDates.map((d) => {
      const row = nutritionByDate.get(d);
      const proteinGrams = Math.round(Number(row?.protein ?? 0));
      const carbsGrams = Math.round(Number(row?.carbs ?? 0));
      const fatGrams = Math.round(Number(row?.fat ?? 0));
      const proteinEnergy = Math.round(
        convertEnergy(proteinGrams * 4, 'kcal', energyUnit)
      );
      const carbsEnergy = Math.round(
        convertEnergy(carbsGrams * 4, 'kcal', energyUnit)
      );
      const fatEnergy = Math.round(
        convertEnergy(fatGrams * 9, 'kcal', energyUnit)
      );
      return {
        date: d,
        label:
          d === endDate
            ? t('common.today', 'Today')
            : formatDateInUserTimezone(d, 'MMM d'),
        proteinEnergy,
        carbsEnergy,
        fatEnergy,
        proteinGrams,
        carbsGrams,
        fatGrams,
        totalEnergy: proteinEnergy + carbsEnergy + fatEnergy,
      };
    });

    // --- This period vs prior comparison metrics ---
    const comparisons: ComparisonMetric[] = [];
    if (avgCaloriesKcal != null) {
      const cur = Math.round(
        convertEnergy(avgCaloriesKcal, 'kcal', energyUnit)
      );
      const prev =
        priorAvgCaloriesKcal != null
          ? Math.round(convertEnergy(priorAvgCaloriesKcal, 'kcal', energyUnit))
          : null;
      const diff = prev != null ? cur - prev : null;
      comparisons.push({
        id: 'calories',
        label: t('reports.weekly.metricCalories', 'Calories per day'),
        valueText: cur.toLocaleString(),
        unitText: energyLabel,
        delta: diff,
        deltaFormatted:
          diff != null && diff !== 0 ? Math.abs(diff).toLocaleString() : null,
        higherIsBetter: null,
      });
    }
    if (avgProtein != null) {
      const cur = Math.round(avgProtein);
      const prev = priorAvgProtein != null ? Math.round(priorAvgProtein) : null;
      const diff = prev != null ? round1(avgProtein - priorAvgProtein!) : null;
      comparisons.push({
        id: 'protein',
        label: t('reports.weekly.metricProtein', 'Protein per day'),
        valueText: String(cur),
        unitText: 'g',
        delta: diff,
        deltaFormatted:
          diff != null && Math.abs(diff) >= 0.1
            ? String(round1(Math.abs(diff)))
            : null,
        higherIsBetter: true,
      });
    }
    if (avgSleepHours != null) {
      const cur = round1(avgSleepHours);
      const diff =
        priorAvgSleepHours != null
          ? round1(avgSleepHours - priorAvgSleepHours)
          : null;
      comparisons.push({
        id: 'sleep',
        label: t('reports.weekly.metricSleep', 'Sleep per night'),
        valueText: cur.toFixed(1),
        unitText: 'h',
        delta: diff,
        deltaFormatted:
          diff != null && Math.abs(diff) >= 0.1
            ? Math.abs(diff).toFixed(1)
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
        label: t('reports.weekly.metricSteps', 'Steps per day'),
        valueText: cur.toLocaleString(),
        delta: diff,
        deltaFormatted:
          diff != null && diff !== 0 ? Math.abs(diff).toLocaleString() : null,
        higherIsBetter: true,
      });
    }
    if (avgWeightKg != null) {
      const cur = round1(convertWeight(avgWeightKg, 'kg', weightUnit));
      const prev =
        priorAvgWeightKg != null
          ? round1(convertWeight(priorAvgWeightKg, 'kg', weightUnit))
          : null;
      const diff = prev != null ? round1(cur - prev) : null;
      comparisons.push({
        id: 'weight',
        label: t('reports.weekly.metricWeight', 'Weight'),
        valueText: cur.toFixed(1),
        unitText: weightUnit,
        delta: diff,
        deltaFormatted:
          diff != null && Math.abs(diff) >= 0.1
            ? Math.abs(diff).toFixed(1)
            : null,
        higherIsBetter: null,
      });
    }
    if (avgRhr != null) {
      const cur = Math.round(avgRhr);
      const diff = priorAvgRhr != null ? round1(avgRhr - priorAvgRhr) : null;
      comparisons.push({
        id: 'rhr',
        label: t('reports.weekly.metricRhr', 'Resting heart rate'),
        valueText: String(cur),
        unitText: 'bpm',
        delta: diff,
        deltaFormatted:
          diff != null && Math.abs(diff) >= 0.1
            ? Math.abs(diff).toFixed(1)
            : null,
        higherIsBetter: false,
      });
    }
    if (exercises.length > 0 || comparisons.length < 4) {
      const cur = activeWorkoutDays.size;
      const diff =
        priorExercises.length > 0 ? cur - priorWorkoutDays.size : null;
      comparisons.push({
        id: 'workouts',
        label: t('reports.weekly.metricWorkouts', 'Active training days'),
        valueText: String(cur),
        unitText: t('common.days', 'days'),
        delta: diff,
        deltaFormatted:
          diff != null && diff !== 0 ? String(Math.abs(diff)) : null,
        higherIsBetter: true,
      });
    }

    // --- Wins (real data observations) ---
    const wins: string[] = [];
    if (activeWorkoutDays.size >= 2) {
      const totalMins = exercises.reduce(
        (sum, e) => sum + (Number(e.duration_minutes) || 0),
        0
      );
      wins.push(
        totalMins > 0
          ? t(
              'reports.weekly.winWorkoutsWithMins',
              '{{days}} active training days logged ({{minutes}} total minutes).',
              { days: activeWorkoutDays.size, minutes: Math.round(totalMins) }
            )
          : t(
              'reports.weekly.winWorkouts',
              '{{days}} active training days completed in this period.',
              { days: activeWorkoutDays.size }
            )
      );
    }
    if (
      proteinGoalDaysChecked >= 2 &&
      proteinGoalHitDays >= Math.ceil(proteinGoalDaysChecked * 0.6)
    ) {
      wins.push(
        t(
          'reports.weekly.winProtein',
          'Hit your protein goal on {{hit}} of {{total}} logged days.',
          { hit: proteinGoalHitDays, total: proteinGoalDaysChecked }
        )
      );
    }
    if (avgSleepHours != null && avgSleepHours >= 7.2) {
      wins.push(
        t(
          'reports.weekly.winSleep',
          'Averaged {{hours}} h of sleep per night across {{nights}} tracked nights.',
          { hours: avgSleepHours.toFixed(1), nights: sleepHoursValues.length }
        )
      );
    }
    if (avgRhr != null && priorAvgRhr != null && avgRhr <= priorAvgRhr - 0.5) {
      wins.push(
        t(
          'reports.weekly.winRhr',
          'Resting heart rate averaged {{rhr}} bpm ({{diff}} bpm lower than the prior period).',
          {
            rhr: Math.round(avgRhr),
            diff: round1(priorAvgRhr - avgRhr).toFixed(1),
          }
        )
      );
    }
    if (medicationScore != null && medicationScore >= 85) {
      wins.push(
        t(
          'reports.weekly.winMedications',
          'Medication adherence held strong at {{pct}}% across {{count}} logged doses.',
          { pct: medicationScore, count: evaluatedDoses }
        )
      );
    }
    if (avgSteps != null && avgSteps >= 7500) {
      wins.push(
        t(
          'reports.weekly.winSteps',
          'Averaged {{steps}} steps per day across tracked days.',
          { steps: Math.round(avgSteps).toLocaleString() }
        )
      );
    }
    if (
      wins.length < 3 &&
      weightDeltaWithinKg != null &&
      Math.abs(weightDeltaWithinKg) <= 1.2
    ) {
      wins.push(
        t(
          'reports.weekly.winWeightSteady',
          'Weight stayed steady across {{count}} check-ins without big swings.',
          { count: weightValues.length }
        )
      );
    }
    if (wins.length === 0 && loggedNutrition.length > 0) {
      wins.push(
        t(
          'reports.weekly.winLogging',
          'Logged nutrition on {{logged}} of {{total}} days in this window.',
          { logged: loggedNutrition.length, total: rangeDays }
        )
      );
    }

    // --- Focus for next week (real data opportunities) ---
    const focuses: string[] = [];
    if (
      avgProtein != null &&
      avgProteinGoal != null &&
      avgProtein < avgProteinGoal * 0.92
    ) {
      focuses.push(
        t(
          'reports.weekly.focusProtein',
          'Bring protein up toward your {{goal}} g target (currently averaging {{current}} g/day).',
          { goal: Math.round(avgProteinGoal), current: Math.round(avgProtein) }
        )
      );
    }
    if (avgSleepHours != null && avgSleepHours < 7.2) {
      focuses.push(
        t(
          'reports.weekly.focusSleep',
          'Aim for two more nights of 7.5 h sleep or longer (averaging {{hours}} h).',
          { hours: avgSleepHours.toFixed(1) }
        )
      );
    }
    if (avgSteps != null && avgSteps < 7500) {
      focuses.push(
        t(
          'reports.weekly.focusSteps',
          'Add one short daily walk to lift steps above {{steps}}/day.',
          { steps: Math.round(avgSteps).toLocaleString() }
        )
      );
    }
    if (
      activeWorkoutDays.size < Math.max(2, Math.floor(targetWorkoutDays * 0.7))
    ) {
      focuses.push(
        t(
          'reports.weekly.focusTraining',
          'Schedule one extra training session next week to build steady momentum.'
        )
      );
    }
    if (
      medicationScore != null &&
      medicationScore < 90 &&
      missedOrSkippedDoses > 0
    ) {
      focuses.push(
        t(
          'reports.weekly.focusMedications',
          'Pair evening or afternoon doses with a routine cue ({{missed}} missed or skipped in this period).',
          { missed: missedOrSkippedDoses }
        )
      );
    }
    if (
      loggedNutrition.length > 0 &&
      loggedNutrition.length < rangeDays * 0.75
    ) {
      focuses.push(
        t(
          'reports.weekly.focusLogging',
          'Log meals on {{more}} more days next period for sharper calorie averages.',
          {
            more: Math.max(
              1,
              Math.ceil(rangeDays * 0.75 - loggedNutrition.length)
            ),
          }
        )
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
  }, [
    currentData,
    priorData,
    goalData,
    moodData,
    startDate,
    endDate,
    rangeDays,
    showMedications,
    energyUnit,
    energyLabel,
    weightUnit,
    convertEnergy,
    convertWeight,
    formatDateInUserTimezone,
    t,
  ]);

  return (
    <div className="space-y-5">
      {/* Row 1: Hero Score Card + Scores by Area */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
        {/* Dark editorial spotlight card */}
        <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-border/80 bg-[#171a18] p-6 text-white shadow-sm dark:bg-card dark:bg-gradient-to-br dark:from-primary/20 dark:via-card dark:to-card dark:text-foreground">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-primary/30 blur-3xl"
          />
          <div className="relative">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-white/65 dark:text-muted-foreground">
              {isWeekWindow
                ? t('reports.weekly.yourWeekEyebrow', 'Your week')
                : t('reports.weekly.thisPeriodEyebrow', 'Last {{days}} days', {
                    days: rangeDays,
                  })}
            </p>
            <div className="mt-4 flex items-baseline gap-2">
              <span className="text-6xl font-bold leading-none tracking-tight tabular-nums">
                {summary.overallScore != null ? summary.overallScore : '—'}
              </span>
              <span className="text-base font-medium text-white/55 dark:text-muted-foreground">
                / 100
              </span>
            </div>
          </div>

          <div className="relative mt-6 flex items-start gap-2.5 text-sm leading-relaxed text-white/85 dark:text-foreground/85">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <p>{summary.heroTakeaway}</p>
          </div>
        </div>

        {/* Scores by Area rings */}
        <Card>
          <CardContent className="p-5 sm:p-6 space-y-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                {t('reports.weekly.outOf100', 'Out of 100')}
              </p>
              <h2 className="mt-0.5 text-lg font-bold tracking-tight text-foreground">
                {t('reports.weekly.scoresByArea', 'Scores by area')}
              </h2>
            </div>

            <div
              className={cn(
                'grid grid-cols-2 gap-2 sm:grid-cols-3',
                summary.areas.length >= 5 ? 'lg:grid-cols-5' : 'lg:grid-cols-4'
              )}
            >
              {summary.areas.map((area) => (
                <ScoreRing
                  key={area.id}
                  score={area.score}
                  label={area.label}
                  ringColor={area.ringColor}
                  onClick={() => onSelectTab(area.tab)}
                />
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Row 2: Where your calories came from + This week vs last */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        {/* Stacked Macros per day */}
        <Card>
          <CardContent className="p-5 sm:p-6 space-y-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                {t('reports.weekly.macrosEyebrow', 'Macros per day')}
              </p>
              <h2 className="mt-0.5 text-lg font-bold tracking-tight text-foreground">
                {t(
                  'reports.weekly.whereCaloriesCameFrom',
                  'Where your calories came from'
                )}
              </h2>
            </div>

            {!summary.hasMacroData ? (
              <div className="flex h-[240px] flex-col items-center justify-center rounded-xl border border-dashed border-border/60 bg-muted/15 p-6 text-center text-sm text-muted-foreground">
                {t(
                  'reports.weekly.noMacroData',
                  'No logged meals in this period yet.'
                )}
              </div>
            ) : (
              <>
                <div className="h-[240px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={summary.macroChartData}
                      margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
                      barCategoryGap="24%"
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke="hsl(var(--border))"
                        strokeOpacity={0.5}
                      />
                      <XAxis
                        dataKey="label"
                        tick={{
                          fontSize: 11,
                          fill: 'hsl(var(--muted-foreground))',
                        }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{
                          fontSize: 11,
                          fill: 'hsl(var(--muted-foreground))',
                        }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        cursor={{
                          fill: 'hsl(var(--foreground))',
                          fillOpacity: 0.06,
                          stroke: 'none',
                        }}
                        wrapperStyle={{ zIndex: 40 }}
                        content={({ active, payload }) => {
                          if (!active || !payload?.length) return null;
                          const row = payload[0]?.payload as
                            MacroChartRow | undefined;
                          if (!row) return null;
                          return (
                            <div className="rounded-xl border border-border bg-popover px-3.5 py-2.5 text-xs text-popover-foreground shadow-lg space-y-1.5">
                              <div className="flex items-center justify-between gap-4 border-b border-border/60 pb-1">
                                <span className="font-semibold">
                                  {row.label}
                                </span>
                                <span className="font-bold tabular-nums">
                                  {row.totalEnergy.toLocaleString()}{' '}
                                  {energyLabel}
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-4 tabular-nums">
                                <span className="flex items-center gap-1.5 text-muted-foreground">
                                  <span className="h-2 w-2 rounded-full bg-[#3889b5]" />
                                  {t('nutrition.protein', 'Protein')}
                                </span>
                                <span className="font-semibold">
                                  {row.proteinGrams} g ({row.proteinEnergy}{' '}
                                  {energyLabel})
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-4 tabular-nums">
                                <span className="flex items-center gap-1.5 text-muted-foreground">
                                  <span className="h-2 w-2 rounded-full bg-[#c88d2c]" />
                                  {t('nutrition.carbs', 'Carbs')}
                                </span>
                                <span className="font-semibold">
                                  {row.carbsGrams} g ({row.carbsEnergy}{' '}
                                  {energyLabel})
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-4 tabular-nums">
                                <span className="flex items-center gap-1.5 text-muted-foreground">
                                  <span className="h-2 w-2 rounded-full bg-[#c25279]" />
                                  {t('nutrition.fat', 'Fat')}
                                </span>
                                <span className="font-semibold">
                                  {row.fatGrams} g ({row.fatEnergy}{' '}
                                  {energyLabel})
                                </span>
                              </div>
                            </div>
                          );
                        }}
                      />
                      <Bar
                        dataKey="proteinEnergy"
                        stackId="macros"
                        fill="#3889b5"
                        radius={[0, 0, 4, 4]}
                      />
                      <Bar
                        dataKey="carbsEnergy"
                        stackId="macros"
                        fill="#c88d2c"
                      />
                      <Bar
                        dataKey="fatEnergy"
                        stackId="macros"
                        fill="#c25279"
                        radius={[6, 6, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#3889b5]" />
                    {t('nutrition.protein', 'Protein')}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#c88d2c]" />
                    {t('nutrition.carbs', 'Carbs')}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#c25279]" />
                    {t('nutrition.fat', 'Fat')}
                  </span>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* This period vs prior comparison */}
        <Card>
          <CardContent className="p-5 sm:p-6 space-y-4">
            <SectionHeader
              icon={TrendingUp}
              tone="sky"
              eyebrow={t('reports.weekly.changeEyebrow', 'Change')}
              title={
                isWeekWindow
                  ? t('reports.weekly.thisWeekVsLast', 'This week vs last')
                  : t(
                      'reports.weekly.thisPeriodVsPrior',
                      'This period vs prior'
                    )
              }
            />

            {summary.comparisons.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border/60 bg-muted/15 py-10 text-center text-sm text-muted-foreground">
                {t(
                  'reports.weekly.noComparisonData',
                  'Log data across your range to compare against the prior period.'
                )}
              </div>
            ) : (
              <div className="divide-y divide-border/55">
                {summary.comparisons.map((row) => {
                  const isUp = row.delta != null && row.delta > 0;
                  const isDown = row.delta != null && row.delta < 0;
                  let deltaColor = 'text-muted-foreground';
                  if (row.delta != null && row.delta !== 0) {
                    if (row.higherIsBetter === true) {
                      deltaColor = isUp
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-500 dark:text-rose-400';
                    } else if (row.higherIsBetter === false) {
                      deltaColor = isDown
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-500 dark:text-rose-400';
                    } else {
                      deltaColor = isUp
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-emerald-600 dark:text-emerald-400';
                    }
                  }

                  return (
                    <div
                      key={row.id}
                      className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
                    >
                      <span className="text-sm text-muted-foreground">
                        {row.label}
                      </span>
                      <div className="flex items-baseline gap-3 tabular-nums">
                        <span className="text-base font-bold text-foreground">
                          {row.valueText}
                          {row.unitText && (
                            <span className="ml-1 text-xs font-normal text-muted-foreground">
                              {row.unitText}
                            </span>
                          )}
                        </span>
                        <span
                          className={cn(
                            'min-w-[60px] text-right text-xs font-semibold',
                            deltaColor
                          )}
                        >
                          {row.deltaFormatted
                            ? `${isUp ? '↗' : '↘'} ${row.deltaFormatted}`
                            : '—'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Row 3: Wins + Focus for next week */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <Card>
          <CardContent className="p-5 sm:p-6 space-y-4">
            <SectionHeader
              icon={Sparkles}
              tone="emerald"
              eyebrow={t('reports.weekly.winsEyebrow', 'Keep doing this')}
              title={t('reports.weekly.winsTitle', 'Wins')}
            />
            <div className="space-y-2.5">
              {summary.wins.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border/60 bg-muted/15 px-4 py-3.5 text-sm text-muted-foreground">
                  {t(
                    'reports.weekly.noWinsYet',
                    'Keep logging consistently — wins will appear here as patterns emerge.'
                  )}
                </div>
              ) : (
                summary.wins.map((win, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-emerald-500/15 bg-emerald-500/10 px-4 py-3 text-sm leading-relaxed text-foreground/90"
                  >
                    {win}
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 sm:p-6 space-y-4">
            <SectionHeader
              icon={Target}
              tone="primary"
              eyebrow={t('reports.weekly.focusEyebrow', 'Small changes')}
              title={t('reports.weekly.focusTitle', 'Focus for next week')}
            />
            <div className="space-y-2.5">
              {summary.focuses.length === 0 ? (
                <div className="rounded-xl border border-primary/15 bg-primary/[0.08] px-4 py-3.5 text-sm leading-relaxed text-foreground/90">
                  {t(
                    'reports.weekly.noFocusesNeeded',
                    'All tracked areas are right on rhythm — keep this momentum going next week.'
                  )}
                </div>
              ) : (
                summary.focuses.map((item, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-primary/15 bg-primary/[0.09] px-4 py-3 text-sm leading-relaxed text-foreground/90"
                  >
                    {item}
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
